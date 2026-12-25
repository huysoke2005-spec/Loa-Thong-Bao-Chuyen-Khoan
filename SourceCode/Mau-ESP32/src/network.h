#pragma once
#include <Arduino.h>
#include <WiFi.h>
#include <time.h>
#include <atomic>
#include <mqtt_client.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include "wifi_profile.h"
#include "broker_config.h"
#include "sample.h"

namespace Demo {
enum class Phase : uint8_t { Wait, Starting, Listening, Offline, Failed };
std::atomic<Phase> phase{Phase::Wait};
std::atomic<uint32_t> lost{0};
QueueHandle_t inbox = nullptr;
esp_mqtt_client_handle_t client = nullptr;
bool needConfig = false;
bool clockStarted = false;
uint32_t lastJoin = 0;
bool hasTime() { return time(nullptr) > 1735689600; }

void onEvent(void *, esp_event_base_t, int32_t kind, void *eventData) {
  auto e = static_cast<esp_mqtt_event_handle_t>(eventData);
  switch (kind) {
    case MQTT_EVENT_CONNECTED:
      phase = Phase::Starting;
      phase = Phase::Listening;
      Serial.println("[LUX] MQTT connected, telemetry only.");
      break;
    case MQTT_EVENT_DISCONNECTED:
      phase = Phase::Offline;
      Serial.println("[MQTT] Mat ket noi. Dang thu lai.");
      break;
    case MQTT_EVENT_ERROR:
      phase = Phase::Failed;
      Serial.println("[MQTT] Loi ket noi. Kiem tra Internet, gio va cong 8886.");
      break;
    default: break;
  }
}

bool startClient() {
  esp_mqtt_client_config_t cfg = {};
  cfg.uri = BROKER_URI;
  cfg.cert_pem = TRUST_ROOTS;
  cfg.keepalive = 45;
  cfg.buffer_size = 1024;
  cfg.task_stack = 6144;
  cfg.reconnect_timeout_ms = 6000;
  client = esp_mqtt_client_init(&cfg);
  if (!client) return false;
  phase = Phase::Starting;
  if (esp_mqtt_client_register_event(client, static_cast<esp_mqtt_event_id_t>(ESP_EVENT_ANY_ID),
                                     onEvent, nullptr) == ESP_OK &&
      esp_mqtt_client_start(client) == ESP_OK) return true;
  esp_mqtt_client_destroy(client);
  client = nullptr;
  phase = Phase::Failed;
  return false;
}

void begin() {
  inbox = xQueueCreate(32, sizeof(Sample));
  if (!inbox) {
    Serial.println("Thieu RAM cho hang doi.");
    return;
  }
  needConfig = !WifiSetup::ssid()[0] || !strcmp(WifiSetup::ssid(),"TEN_WIFI") ||
               !strcmp(WifiSetup::password(),"MAT_KHAU_WIFI");
  if (needConfig) {
    Serial.println("Kiem tra ho so Wi-Fi va include/wifi_config.h.");
    return;
  }
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WifiSetup::ssid(), WifiSetup::password());
  lastJoin = millis();
}

const char *poll() {
  if (!inbox) return "LOI RAM";
  if (needConfig) return "KIEM TRA WI-FI";
  const uint32_t now = millis();
  if (WiFi.status() != WL_CONNECTED) {
    if (now - lastJoin >= 20000) {
      lastJoin = now;
      Serial.println("[Wi-Fi] Chua ket noi. Kiem tra ten, mat khau va Wi-Fi 2.4 GHz.");
      WiFi.reconnect();
    }
    return "DANG NOI WI-FI";
  }
  if (!clockStarted) {
    clockStarted = true;
    Serial.println("[Wi-Fi] OK. Dang dong bo gio Viet Nam (UTC+7).");
    configTime(7 * 3600, 0, "pool.ntp.org", "time.google.com", "time.cloudflare.com");
  }
  if (!hasTime()) return "DANG DONG BO GIO";
  if (!client) {
    static uint32_t lastAttempt = 0;
    if (!lastAttempt || now - lastAttempt >= 10000) {
      lastAttempt = now;
      if (!startClient()) Serial.println("Loi khoi tao MQTT.");
    }
  }
  switch (phase.load()) {
    case Phase::Listening: return "MQTT SAN SANG";
    case Phase::Failed: return "LOI MQTT";
    case Phase::Offline: return "DANG NOI LAI";
    default: return "DANG NOI MQTT";
  }
}
} // namespace Demo
