#pragma once
#include <Arduino.h>
#include <Preferences.h>
#include "wifi_config.h"

// Giữ bản đã xác minh trong một mục NVS. Không ghi lên cấu hình gốc.
namespace WifiSetup {
struct Profile { char name[33]; char pass[64]; };
static Profile current = {};
static bool saved = false;
inline const char *ssid() { return saved ? current.name : WIFI_NAME; }
inline const char *password() { return saved ? current.pass : WIFI_PASS; }
inline bool readAndConsumeRequest(){
  saved=false;
  Preferences store;
  if (!store.begin("loa-wifi8",false)) return false;
  if (store.getBytesLength("profile")==sizeof current &&
      store.getBytes("profile",&current,sizeof current)==sizeof current) {
    saved=current.name[0] && current.name[32]==0 && current.pass[63]==0 && strlen(current.pass)>=8;
  }
  bool requested=store.getBool("setup",false);
  if(requested)requested=store.remove("setup");
  store.end();
  return requested;
}
inline bool schedule(){
  Preferences store;
  if(!store.begin("loa-wifi8",false))return false;
  bool ok=store.putBool("setup",true)>0;
  store.end();return ok;
}
inline bool save(const Profile &p){
  Preferences store;
  if(!store.begin("loa-wifi8",false))return false;
  bool ok=store.putBytes("profile",&p,sizeof p)==sizeof p;
  store.end();return ok;
}
}
