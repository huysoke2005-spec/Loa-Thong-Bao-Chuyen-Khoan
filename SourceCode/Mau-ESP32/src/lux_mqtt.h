#pragma once
// Dùng cùng phiên MQTT đã kết nối của V10. Không tạo kết nối thứ hai.
#include <esp_system.h>
#include <mbedtls/gcm.h>
#include "lux_config.h"

namespace AnhSang {
inline void pack32(uint8_t *dest, uint32_t v) {
  for (int i=0;i<4;i++) dest[i] = uint8_t(v >> (24-8*i));
}
inline void poll() {
  static uint32_t previous=0;
  const uint32_t now=millis();
  if (now-previous < 2000) return;
  previous=now;
  if (!sensorOK || !isfinite(lux) || lux<0 || lux>999999 || !Demo::hasTime()) return;
  if (!Demo::client || Demo::phase.load()!=Demo::Phase::Listening) return;
  if (esp_mqtt_client_get_outbox_size(Demo::client)>0 || ESP.getFreeHeap()<24576) return;

  // IV 12 byte | 8 byte dữ liệu mã hóa (giây UTC và lux) | thẻ xác thực 16 byte.
  uint8_t plain[8], wire[36];
  pack32(plain, uint32_t(time(nullptr)));
  pack32(plain+4, uint32_t(lux+0.5f));
  esp_fill_random(wire,12);
  mbedtls_gcm_context gcm;
  mbedtls_gcm_init(&gcm);
  int rc=mbedtls_gcm_setkey(&gcm,MBEDTLS_CIPHER_ID_AES,LUX_KEY,256);
  if (rc==0) rc=mbedtls_gcm_crypt_and_tag(&gcm,MBEDTLS_GCM_ENCRYPT,8,
      wire,12,reinterpret_cast<const uint8_t*>(LUX_TOPIC),strlen(LUX_TOPIC),
      plain,wire+12,16,wire+20);
  mbedtls_gcm_free(&gcm);
  if (rc!=0) return;
  // Đẩy sang tác vụ MQTT, bỏ qua mẫu nếu hàng gửi đang bận. QoS 0, không lưu giữ ở broker.
  esp_mqtt_client_enqueue(Demo::client,LUX_TOPIC,reinterpret_cast<const char*>(wire),sizeof(wire),0,0,true);
}
}
