#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>
#include <BH1750.h>
#include <driver/i2s.h>
#include <math.h>
#include "network.h"
#include "voice_vi.h"
#include <freertos/task.h>

// ESP32 DevKit V1, Arduino-ESP32 2.x (nhu project da test).
// TFT LED: GPIO5 -> dien tro 1k ohm -> LED tren TFT.
constexpr int TFT_CS = 27, TFT_DC = 25, TFT_RST = 26;
constexpr int TFT_SCK = 18, TFT_MISO = 19, TFT_MOSI = 23;
constexpr int TFT_LED = 5, PWM_CHANNEL = 0;
constexpr int BH_SDA = 21, BH_SCL = 22;
constexpr int AUDIO_BCLK = 32, AUDIO_LRC = 33, AUDIO_DIN = 14;

// V14.7. Nút thường hở nối GND. Mỗi cạnh nhấn ổn định chỉ tạo một lệnh.
constexpr uint8_t BUTTON_PINS[] = {13,16,17,4,15};
constexpr size_t REPLAY_BUTTON = 0, DAILY_BUTTON = 4;
constexpr size_t BUTTON_COUNT = sizeof(BUTTON_PINS) / sizeof(BUTTON_PINS[0]);
static_assert(BUTTON_COUNT == 5 && BUTTON_PINS[REPLAY_BUTTON] == 13 &&
              BUTTON_PINS[DAILY_BUTTON] == 15, "Kiem tra nut nghe lai va doc tong");
constexpr uint32_t DEBOUNCE_MS = 25;
bool lastReading[BUTTON_COUNT];
bool stableState[BUTTON_COUNT];
uint32_t lastChange[BUTTON_COUNT] = {};

Adafruit_ILI9341 tft(TFT_CS, TFT_DC, TFT_RST);
BH1750 lightMeter;
bool sensorOK = false;
float lux = -1.0f;
uint32_t lastLightRead = 0;


History history;
std::atomic<int> volumePercent{30};
uint8_t brightnessMode = 0; // 0 AUTO, 1 THAP, 2 VUA, 3 CAO
const char *const BRIGHTNESS_NAMES[] = {"AUTO", "THAP", "VUA", "CAO"};
int autoBrightness = 100;
int currentPWM = -1;

const char *lastAction = "San sang";

constexpr i2s_port_t AUDIO_PORT = I2S_NUM_0;
constexpr uint32_t SAMPLE_RATE = VoiceVI::RATE;
constexpr size_t AUDIO_FRAMES = 128;
std::atomic<bool> audioOK{false};
std::atomic<bool> voiceLinkOK{true};
std::atomic<bool> speaking{false};
// 0 = thông báo mới (0 đồng dùng cho tiếng báo âm lượng), 1 = nghe lại, 2 = tổng ngày.
struct VoiceJob {uint64_t amount; uint8_t kind;};
std::atomic<uint32_t> lostVoice{0}, failedVoice{0};
QueueHandle_t voiceQueue = nullptr;

// Gửi mỗi khối 8 ms. Hai kênh giống nhau để dùng được với MAX98357A ở chế độ mono.
// Khi pcm bằng nullptr, đệm các khung im lặng giữa hai phần của câu đọc.
bool sendPcm(const int16_t *pcm, size_t frames) {
  int16_t stereo[AUDIO_FRAMES * 2];
  // Chỉ tác vụ voiceTask gọi hàm này. Thay đổi âm lượng từ từ trong 8 ms.
  static int previous = volumePercent.load();
  while (frames) {
    const size_t n = frames < AUDIO_FRAMES ? frames : AUDIO_FRAMES;
    const int gain = volumePercent.load();
    for (size_t i = 0; i < n; ++i) {
      const int ramp = previous * (int(n)-int(i)-1) + gain * (int(i)+1);
      const int16_t s = pcm ? int16_t((int32_t(pcm[i])*ramp)/(int(n)*100)) : 0;
      stereo[2*i] = stereo[2*i + 1] = s;
    }
    size_t written = 0;
    const size_t bytes = n * 2 * sizeof(int16_t);
    esp_err_t err = i2s_write(AUDIO_PORT, stereo, bytes, &written, pdMS_TO_TICKS(200));
    if (err != ESP_OK || written != bytes) {
      Serial.printf("[LOA] Loi I2S %d, ghi %u byte\n", int(err), unsigned(written));
      return false;
    }
    previous=gain;
    if (pcm) pcm += n;
    frames -= n;
  }
  return true;
}

bool silenceMs(uint32_t ms) {
  return sendPcm(nullptr, SAMPLE_RATE * ms / 1000);
}

// Một tiếng ngắn khi chỉnh âm lượng lúc loa rảnh. Không cắt câu đang đọc.
bool volumeFeedback() {
  int16_t toneBlock[AUDIO_FRAMES];
  for (size_t k = 0; k < 8; ++k) {
    for (size_t i = 0; i < AUDIO_FRAMES; ++i) {
      float amp = 2800.0f;
      if (k == 0) amp *= float(i) / AUDIO_FRAMES;
      if (k == 7) amp *= float(AUDIO_FRAMES - 1 - i) / AUDIO_FRAMES;
      toneBlock[i] = int16_t(amp * sinf(6.28318531f * 750.0f * i / SAMPLE_RATE));
    }
    if (!sendPcm(toneBlock, AUDIO_FRAMES)) return false;
  }
  return silenceMs(48);
}

bool speakAmount(const VoiceJob &job) {
  Serial.println("[V14] Voice");
  const auto result=VoiceVI::announce(job.amount,sendPcm,silenceMs,job.kind);
  if(result!=VoiceVI::Result::Ok)++failedVoice;
  voiceLinkOK=(result==VoiceVI::Result::Ok);
  if(result==VoiceVI::Result::Network){
    Serial.println("[V14] Chua nhan du am thanh. Kiem tra Piper V14, kiem tra Wi-Fi va ghep doi. Nhan nut 1 de thu lai.");
    // Mất kết nối máy tính không phải lỗi phần cứng. Giữ tác vụ I2S sống.
    return silenceMs(120);
  }
  if(result==VoiceVI::Result::Ok)Serial.println("[V14] Da phat het cau.");
  return result!=VoiceVI::Result::Audio;
}

// Chỉ tác vụ này ghi I2S. Các giao dịch tới sát nhau được đọc theo thứ tự.
void voiceTask(void *) {
  for (;;) {
    VoiceJob job{};
    if (xQueueReceive(voiceQueue, &job, portMAX_DELAY) != pdTRUE) continue;
    speaking = true;
    bool ok = true;
    if (volumePercent.load() > 0) {
      ok = !job.amount && !job.kind ? volumeFeedback() : speakAmount(job);
    }
    speaking = false;
    if (!ok) {
      audioOK = false;
      i2s_zero_dma_buffer(AUDIO_PORT);
      i2s_driver_uninstall(AUDIO_PORT);
      vTaskDelete(nullptr);
      return;
    }
  }
}

bool queueVoice(uint64_t amount, uint8_t kind=0) {
  if (!audioOK.load() || !voiceQueue || volumePercent.load() == 0) return false;
  if (amount == 0 && (speaking.load() || uxQueueMessagesWaiting(voiceQueue))) return false;
  if(kind>2 || (kind!=2 && amount>999999999ULL) || amount>9007199254740991ULL) return false;
  VoiceJob job{amount,kind};
  if (xQueueSend(voiceQueue, &job, 0) == pdTRUE) return true;
  ++lostVoice;
  Serial.println("[LOA] Hang doi day. Bo qua am thanh.");
  return false;
}

bool initAudio() {
  i2s_config_t config = {};
  config.mode = static_cast<i2s_mode_t>(I2S_MODE_MASTER | I2S_MODE_TX);
  config.sample_rate = SAMPLE_RATE;
  config.bits_per_sample = I2S_BITS_PER_SAMPLE_16BIT;
  config.channel_format = I2S_CHANNEL_FMT_RIGHT_LEFT;
  config.communication_format = I2S_COMM_FORMAT_STAND_I2S;
  config.intr_alloc_flags = 0;
  config.dma_buf_count = 6;
  config.dma_buf_len = AUDIO_FRAMES;
  config.use_apll = false;
  config.tx_desc_auto_clear = true;
  config.fixed_mclk = 0;

  esp_err_t err = i2s_driver_install(AUDIO_PORT, &config, 0, nullptr);
  if (err != ESP_OK) {
    Serial.printf("Loi i2s_driver_install: %d\n", static_cast<int>(err));
    return false;
  }
  i2s_pin_config_t pins = {};
  pins.mck_io_num = I2S_PIN_NO_CHANGE;
  pins.bck_io_num = AUDIO_BCLK;
  pins.ws_io_num = AUDIO_LRC;
  pins.data_out_num = AUDIO_DIN;
  pins.data_in_num = I2S_PIN_NO_CHANGE;
  err = i2s_set_pin(AUDIO_PORT, &pins);
  if (err != ESP_OK) {
    Serial.printf("Loi i2s_set_pin: %d\n", static_cast<int>(err));
    i2s_driver_uninstall(AUDIO_PORT);
    return false;
  }
  i2s_zero_dma_buffer(AUDIO_PORT);
  voiceQueue = xQueueCreate(32, sizeof(VoiceJob));
  if (!voiceQueue || xTaskCreatePinnedToCore(voiceTask, "voice_vi", 8192, nullptr,
                                            3, nullptr, 1) != pdPASS) {
    if (voiceQueue) vQueueDelete(voiceQueue);
    voiceQueue = nullptr;
    i2s_driver_uninstall(AUDIO_PORT);
    Serial.println("[LOA] Khong tao duoc tac vu phat am thanh.");
    return false;
  }
  return true;
}

void updateBrightness() {
  // Hai nguong khac nhau de tranh nhap nhay gan diem chuyen muc.
  if (sensorOK && lux >= 0.0f) {
    if (autoBrightness == 25 && lux > 60.0f) autoBrightness = 100;
    else if (autoBrightness == 100) {
      if (lux < 40.0f) autoBrightness = 25;
      else if (lux > 350.0f) autoBrightness = 255;
    } else if (autoBrightness == 255 && lux < 250.0f) autoBrightness = 100;
  } else {
    autoBrightness = 100;
  }
  int target = autoBrightness;
  if (brightnessMode == 1) target = 25;
  if (brightnessMode == 2) target = 100;
  if (brightnessMode == 3) target = 255;
  if (target != currentPWM) {
    currentPWM = target;
    ledcWrite(PWM_CHANNEL, currentPWM);
  }
}

namespace Dashboard {
  inline bool busy();
  inline void askTotal();
}
static const char *wifiNotice=nullptr;
static uint32_t noticeAt=0;
void wifiMessage(const char *s) {
  wifiNotice=s;noticeAt=millis();Serial.println(s);
}
void handleButton(size_t index) {
  switch (index) {
    case REPLAY_BUTTON: {
      const int latest = history.recent[0].amount;
      if (!volumePercent.load()) lastAction = "Am luong dang bang 0";
      else if (speaking.load() || (voiceQueue && uxQueueMessagesWaiting(voiceQueue)))
        lastAction = "Cho doc xong roi bam lai";
      // Khi lịch sử trống, nút 1 không phát số tiền. Không tạo giao dịch hay thêm vào lịch sử.
      else if (!latest) lastAction = "Chua co giao dich";
      else lastAction = queueVoice(latest,1) ? "Doc lai giao dich moi nhat" : "Khong the doc lai";
      break;
    }
    case 1:
      volumePercent = min(100, volumePercent.load() + 10);
      lastAction = "Tang am luong";
      queueVoice(0);
      break;
    case 2:
      volumePercent = max(0, volumePercent.load() - 10);
      lastAction = "Giam am luong";
      queueVoice(0);
      break;
    case 3:
      // GPIO 4 chỉ chuyển mức sáng TFT: Tự động, Thấp, Vừa, Cao.
      brightnessMode = (brightnessMode + 1) % 4;
      lastAction = "Doi che do sang";
      updateBrightness();
      break;
    case DAILY_BUTTON:
      lastAction = "Yeu cau doc tong hom nay";
      Dashboard::askTotal();
      break;
  }

  Serial.printf("NUT %u: %s | Volume %d%% | Sang %s\n",
                static_cast<unsigned>(index + 1), lastAction,
                volumePercent.load(), BRIGHTNESS_NAMES[brightnessMode]);
}

void readButtons() {
  const uint32_t now = millis();
  bool pressed[BUTTON_COUNT] = {};
  for (size_t i = 0; i < BUTTON_COUNT; ++i) {
    const bool reading = digitalRead(BUTTON_PINS[i]);
    if (reading != lastReading[i]) {
      lastReading[i] = reading;
      lastChange[i] = now;
    }
    if ((now - lastChange[i] >= DEBOUNCE_MS) && reading != stableState[i]) {
      stableState[i] = reading;
      pressed[i] = (reading == LOW);
    }
  }
  // setup() đã lấy trạng thái ban đầu. Giữ hoặc nhả nút không gọi lại lệnh.
  for (size_t i = 0; i < BUTTON_COUNT; ++i) {
    if (pressed[i]) handleButton(i);
  }
}

void readLightSensor() {
  const uint32_t now = millis();
  if (now - lastLightRead < 500) return;
  lastLightRead = now;
  if (!sensorOK) {
    sensorOK = lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE, 0x23, &Wire);
    lux = -1.0f;
  } else if (lightMeter.measurementReady()) {
    lux = lightMeter.readLightLevel();
    if (!isfinite(lux) || lux < 0.0f) {
      sensorOK = false;
      lux = -1.0f;
    }
  }
}


const char *connection = "DANG KHOI DONG";
bool bankReady();
#include "display.h"

void drawScreen() {
  Panel::View v = {};
  if (Demo::hasTime()) {
    const time_t now = time(nullptr);
    struct tm local = {};
    localtime_r(&now, &local);
    strftime(v.date, sizeof v.date, "%d/%m/%Y", &local);
    strftime(v.clock, sizeof v.clock, "%H:%M:%S", &local);
  } else {
    strcpy(v.date, "--/--/----");
    strcpy(v.clock, "--:--:--");
  }
  v.status = bankReady() ? "MB LIVE" : "MB WAIT";
  const uint32_t tick = millis();
  if (wifiNotice && tick-noticeAt>=2600) wifiNotice=nullptr;
  if (wifiNotice) v.hint=wifiNotice;
  v.hasWifi = WiFi.status() == WL_CONNECTED;
  v.audio = audioOK.load();
  v.link = voiceLinkOK.load();
  v.volume = volumePercent.load();
  v.mode = brightnessMode;
  v.lux = sensorOK && isfinite(lux) && lux >= 0 ? int(lux + 0.5f) : -1;
  Panel::render(v, history);
}

#include "dashboard.h"
bool bankReady(){return Dashboard::liveReady();}
#include "memory_v10.h"
#include "lux_mqtt.h"

void setup() {
  Serial.begin(115200);
  Serial.printf("[V14.7] D13: NGHE LAI | D15: DOC TONG | %s\n", VoiceVI::NAME);
  ledcSetup(PWM_CHANNEL, 5000, 8);
  ledcAttachPin(TFT_LED, PWM_CHANNEL);
  ledcWrite(PWM_CHANNEL, 0);
  for (size_t i = 0; i < BUTTON_COUNT; ++i) {
    pinMode(BUTTON_PINS[i], INPUT_PULLUP);
    lastReading[i] = stableState[i] = digitalRead(BUTTON_PINS[i]);
    lastChange[i] = millis();
  }
  SPI.begin(TFT_SCK, TFT_MISO, TFT_MOSI, TFT_CS);
  tft.begin(10000000);
  tft.setRotation(1);
  tft.setTextWrap(false);
  // Đọc lại hồ sơ Wi-Fi từ NVS. Bỏ qua yêu cầu cấu hình còn sót của bản cũ.
  (void)WifiSetup::readAndConsumeRequest();
  Panel::begin();
  Wire.begin(BH_SDA, BH_SCL);
  Wire.setClock(100000);
  Wire.setTimeOut(50);
  sensorOK = lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE, 0x23, &Wire);
  MemoryV10::restore();
  audioOK = initAudio();
  updateBrightness();
  drawScreen();
  Serial.println("[V14] MB / LAN");
  Demo::begin();
}

void loop() {
  readButtons();
  readLightSensor();
  updateBrightness();
  connection = Demo::poll();
  Dashboard::poll();
  AnhSang::poll();
  MemoryV10::poll();

  static uint32_t lastDraw = 0;
  static uint32_t lastLog = 0;
  const uint32_t ms = millis();
  if (ms - lastLog >= 10000) {
    lastLog = ms;
    Serial.printf("[LUX] %s\n", connection);
  }

  // Màn hình cập nhật khi nhận. Phần phát tiếng có hàng đợi riêng.
  if (Demo::inbox) {
    Sample tx = {};
    if (xQueueReceive(Demo::inbox, &tx, 0) == pdTRUE) {
      struct tm t = {};
      localtime_r(&tx.received, &t);
      char clock[9];
      strftime(clock, sizeof clock, "%H:%M:%S", &t);
      if (history.add(tx, clock)) {
        Serial.println("[LIVE] Received incoming transfer.");
        Dashboard::record(tx);
        MemoryV10::poll(true);
        drawScreen();
        queueVoice(tx.amount);
      }
    }
  }
  if (ms - lastDraw >= 200) {
    drawScreen();
    lastDraw = ms;
  }
  delay(5);
}
