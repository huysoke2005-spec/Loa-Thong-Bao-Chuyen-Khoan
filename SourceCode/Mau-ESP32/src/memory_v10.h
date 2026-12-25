#pragma once
#include <Preferences.h>
static const Sample START_SAMPLES[3]={};
// Chỉ loop() ghi. Cả âm lượng, chế độ sáng và ba mẫu nằm trong cùng một mục NVS.
// Mỗi hàng dùng 4 byte UTC, 4 byte VND và 46 byte mã như gói Dashboard.
namespace MemoryV10 {
constexpr size_t BODY=7+3*54, SIZE=BODY+32;
constexpr uint32_t SETTLE_MS=1200, RETRY_MS=10000;
static uint8_t savedVolume=30, savedMode=0, lastVolume=30, lastMode=0;
static uint32_t changed=0, attempt=0;
static bool newSample=false, failed=false;
inline bool valid(const Sample &s) {
  const size_t n=strnlen(s.id,sizeof s.id);
  return n==29 && !memcmp("LIVE-",s.id,5) &&
    strspn(s.id+5,"0123456789abcdef")==n-5 &&
    MoneyVI::valid(s.amount) && s.received>=1735689600;
}
inline bool unpack(const uint8_t *b,Sample *rows) {
  if(memcmp(b,"L4S1",4) || !Dashboard::verified(b,BODY) ||
     b[4]>100 || b[5]>3 || b[6]>3)return false;
  for(unsigned i=0;i<b[6];i++){
    const uint8_t *p=b+7+i*54;
    rows[i].received=time_t(VoiceVI::number(p));
    rows[i].amount=int(VoiceVI::number(p+4));
    memcpy(rows[i].id,p+8,46);
    if(!valid(rows[i]))return false;
    for(unsigned j=0;j<i;j++)if(!strcmp(rows[i].id,rows[j].id))return false;
  }
  return true;
}
inline void restore() {
  uint8_t b[SIZE]={};
  Sample rows[3]={};
  Preferences prefs;
  bool loaded=false;
  if(prefs.begin("loa-mb14",false)){
    const size_t n=prefs.getBytesLength("state");
    if(n==SIZE && prefs.getBytes("state",b,SIZE)==SIZE)loaded=unpack(b,rows);
    prefs.end();
    if(n && !loaded)Serial.println("[V14] Bo qua du lieu cu khac khoa hoac bi loi.");
  } else {
    Serial.println("[V14] Khong mo duoc NVS.");
    Dashboard::storageIssue=true;
  }
  bool settings=loaded;
  if(settings){
    volumePercent=b[4];
    brightnessMode=b[5];
  }
  savedVolume=lastVolume=uint8_t(volumePercent.load());
  savedMode=lastMode=brightnessMode;
  if(!loaded)newSample=true;
  const Sample *items=loaded?rows:START_SAMPLES;
  int restored=0;
  for(int i=2;i>=0;i--){
    const auto &s=items[i];
    if(!valid(s))continue;
    // Chưa đồng bộ NTP. Đổi UTC sang giờ Việt Nam trực tiếp.
    const uint32_t t=uint32_t(s.received);
    char clock[9];
    snprintf(clock,sizeof clock,"%02u:%02u:%02u",unsigned((t/3600+7)%24),
             unsigned(t/60%60),unsigned(t%60));
    if(history.add(s,clock)){Dashboard::record(s);restored++;}
  }
  Serial.printf("[V14] %s | %d mau | Volume %d%% | Sang %s\n",
    loaded?"NVS":"Khoi tao",restored,volumePercent.load(),BRIGHTNESS_NAMES[brightnessMode]);
}
inline bool write(uint8_t vol,uint8_t mode) {
  uint8_t b[SIZE]={'L','4','S','1',vol,mode,0};
  for(const auto &s:Dashboard::recent){
    if(!s.amount)break;
    if(!valid(s))return false;
    uint8_t *p=b+7+b[6]*54;
    VoiceVI::number(p,uint32_t(s.received));
    VoiceVI::number(p+4,uint32_t(s.amount));
    memcpy(p+8,s.id,strlen(s.id));b[6]++;
  }
  if(!Dashboard::sign(b,BODY,b+BODY))return false;
  Preferences prefs;
  if(!prefs.begin("loa-mb14",false))return false;
  bool ok=prefs.putBytes("state",b,SIZE)==SIZE;
  prefs.end();
  return ok;
}
inline void poll(bool incoming=false) {
  const auto vol=uint8_t(volumePercent.load()),mode=brightnessMode;
  const uint32_t now=millis();
  if(vol!=lastVolume || mode!=lastMode){
    lastVolume=vol;lastMode=mode;changed=now;
  }
  if(incoming)newSample=true;
  if(!newSample && !failed && ((vol==savedVolume && mode==savedMode) || now-changed<SETTLE_MS))return;
  if(failed && now-attempt<RETRY_MS)return;
  attempt=now;
  failed=!write(vol,mode);
  Dashboard::storageIssue=failed;
  if(failed){
    Serial.println("[V14] Chua luu duoc NVS. Se thu lai.");
    return;
  }
  newSample=false;savedVolume=vol;savedMode=mode;
  Serial.println("[V14] Da luu NVS.");
}
}
