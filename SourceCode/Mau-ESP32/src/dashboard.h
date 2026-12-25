#pragma once
// LAN V14. Tác vụ loop sở hữu toàn bộ trạng thái dưới đây.
// Gói dò mạng chỉ chứa nonce. Chỉ gửi dữ liệu sau khi xác thực máy tính.
#if !__has_include("dashboard_key.h")
#error "Chay 1-Chuan-bi.cmd cua V14 truoc khi Build."
#else
#include "dashboard_key.h"
namespace Dashboard {
static bool activeBank=false;
static_assert(sizeof(DASHBOARD_KEY)==65,"Sai khoa ghep doi V14");
constexpr uint16_t PORT = 19168;
static VoiceVI::FD sock;
static uint8_t challenge[16], nonce[16], result=0;
static uint32_t pc=0, lastIP=0, lastID=0, seq=0, sent=0, lastReply=0;
static bool joined=false, waiting=false, urgent=false, probeHint=true;
static bool storageIssue=false;
static Sample recent[3]={};
// Chờ ACK ghi SQLite. Giữ nguyên đầu hàng cho tới khi phản hồi đúng nonce.
constexpr unsigned CAP=48;
static Sample fifo[CAP]={};
static unsigned head=0, depth=0, flight=0;
static uint32_t lostSync=0, askedAt=0;
static bool asking=false, askSent=false;

inline bool sign(const uint8_t *p,size_t n,uint8_t *tag) {
  const auto *algo=mbedtls_md_info_from_type(MBEDTLS_MD_SHA256);
  return algo && !mbedtls_md_hmac(algo,reinterpret_cast<const unsigned char *>(DASHBOARD_KEY),
                                  sizeof(DASHBOARD_KEY)-1,p,n,tag);
}
inline bool verified(const uint8_t *p,size_t n) {
  uint8_t digest[32], diff=0;
  if (!sign(p,n,digest)) return false;
  for (unsigned k=0;k<32;k++) diff|=digest[k]^p[n+k];
  return diff==0;
}
inline void record(const Sample &s) {
  recent[2]=recent[1];recent[1]=recent[0];recent[0]=s;
  if(depth<CAP){fifo[(head+depth)%CAP]=s;++depth;}
  else ++lostSync;
  if(joined)urgent=true;
}
inline bool busy() {
  return speaking.load() || (voiceQueue && uxQueueMessagesWaiting(voiceQueue));
}
inline void askTotal(){
  if(!joined || millis()-lastReply>3200){wifiMessage("MO DASHBOARD");return;}
  if(!volumePercent.load()){wifiMessage("AM LUONG 0");return;}
  if(busy() || asking){wifiMessage("LOA DANG BAN");return;}
  asking=true;askedAt=millis();urgent=true;
  wifiMessage("DANG LAY TONG");
}
inline uint8_t readToday(const uint8_t *p){
  if(!joined || !p[43] || depth || (Demo::inbox && uxQueueMessagesWaiting(Demo::inbox)) ||
     !Demo::hasTime() || (uint32_t(time(nullptr))+25200u)/86400u!=VoiceVI::number(p+39))return 3;
  if(!volumePercent.load())return 4;
  if(busy())return 2;
  uint64_t total=(uint64_t(VoiceVI::number(p+31))<<32) | VoiceVI::number(p+35);
  return queueVoice(total,2)?1:5;
}
// 1 = đã nhận, 2 = đang đọc, 3 = lịch sử đổi, 4 = tắt tiếng, 5 = lỗi I2S.
inline uint8_t apply(uint8_t op,uint8_t value,const uint8_t *packet) {
  switch(op) {
    case 1:
      if (value>100) return 6;
      volumePercent=value;
      break;
    case 2:
      if (value>3) return 6;
      brightnessMode=value;
      updateBrightness();
      break;
    case 3:
      if(!VoiceVI::number(packet+26) || VoiceVI::number(packet+26)>999999999u)return 3;
      if (!volumePercent.load()) return 4;
      if (busy()) return 2;
      if (!queueVoice(VoiceVI::number(packet+26),1)) return 5;
      break;
    // Mã 4 để trống. Giữ mã 5 cho lệnh đọc tổng.
    case 5:return readToday(packet);
    default:return 6;
  }
  return 1;
}
inline void receive(uint32_t now) {
  // Không chờ socket. Giới hạn công việc mỗi lần lặp để dành thời gian cho các nút.
  for(int i=0;i<3;i++) {
    uint8_t buf[105];sockaddr_in src={};socklen_t len=sizeof(src);
    int n=::recvfrom(sock.id,buf,sizeof buf,0,reinterpret_cast<sockaddr*>(&src),&len);
    if(n<0)break;
    if(!waiting || now-sent>1600 || !VoiceVI::localPeer(src.sin_addr.s_addr)) continue;
    if(n!=(joined?104:68) || memcmp(buf+4,nonce,16) || !verified(buf,size_t(n)-32))continue;
    if(!joined) {
      if(memcmp(buf,"D14A",4))continue;
      pc=src.sin_addr.s_addr;
      memcpy(challenge,buf+20,16);
      joined=true;urgent=true;seq=0;
      Serial.println("[V14] Da ghep Dashboard tren LAN.");
    } else {
      if(src.sin_addr.s_addr!=pc || memcmp(buf,"S14A",4))continue;
      // S14A is bound to this request nonce, LAN peer and the V14 HMAC.
      activeBank=buf[65]==1;
      if(activeBank && buf[44]==1 && Demo::hasTime() && Demo::inbox){
        Sample tx={};
        tx.amount=int(VoiceVI::number(buf+45));
        tx.received=time_t(VoiceVI::number(buf+49));
        int64_t age=int64_t(time(nullptr))-int64_t(tx.received);
        if(age>=-30 && age<=120 && MoneyVI::valid(tx.amount)){
          memcpy(tx.id,"LIVE-",5);
          constexpr char hex[]="0123456789abcdef";
          for(int j=0;j<12;j++){
            tx.id[5+2*j]=hex[buf[53+j]>>4];
            tx.id[6+2*j]=hex[buf[53+j]&15];
          }
          if(xQueueSend(Demo::inbox,&tx,0)!=pdTRUE)++Demo::lost;
        }
      }
      if(buf[30]==1 && flight && flight<=depth){
        head=(head+flight)%CAP;depth-=flight;urgent=true;
      }
      if(asking && askSent && !depth){
        asking=false;
        auto code=readToday(buf);
        wifiMessage(code==1?"TONG HOM NAY":code==2?"LOA DANG BAN":code==4?"AM LUONG 0":code==5?"LOI AM THANH":"THU LAI SAU");
      }
      const uint32_t cmd=VoiceVI::number(buf+20);
      if(cmd && cmd!=lastID) {
        lastID=cmd;result=apply(buf[24],buf[25],buf);urgent=true;
      }
    }
    waiting=false;lastReply=now;
  }
}
inline bool liveReady(){ return joined && activeBank && millis()-lastReply<3500 && Demo::hasTime(); }
inline void poll() {
  uint32_t self=uint32_t(WiFi.localIP()), now=millis();
  if(asking && now-askedAt>3600){asking=false;wifiMessage("THU LAI SAU");}
  if(WiFi.status()!=WL_CONNECTED || !self || lastIP!=self) {
    sock.reset();activeBank=false;joined=false;waiting=false;lastIP=self;probeHint=true;urgent=true;
    return;
  }
  if(sock.id>=0)receive(now);
  if(joined && now-lastReply>4200) {activeBank=false;joined=false;probeHint=true;urgent=true;}
  if(waiting && joined && now-sent<180)return;
  if(!urgent && now-sent < (joined?600u:1400u))return;
  urgent=false; sent=now;waiting=false;
  if(sock.id<0){
    if(!sock.init(SOCK_DGRAM)){sock.reset();return;}
    int yes=1;
    ::setsockopt(sock.id,SOL_SOCKET,SO_BROADCAST,&yes,sizeof yes);
  }
  uint8_t packet[265]={};
  size_t n=20;
  uint32_t dest=pc;
  esp_fill_random(nonce,sizeof nonce);
  memcpy(packet+4,nonce,sizeof nonce);
  if(!joined){
    memcpy(packet,"D14Q",4);
    const uint32_t hint=inet_addr(VOICE_IP_HINT);
    if(probeHint && VoiceVI::localPeer(hint))dest=hint;
    else dest=self | ~uint32_t(WiFi.subnetMask());
    probeHint=!probeHint;
  } else {
    memcpy(packet,"S14Q",4);
    memcpy(packet+20,challenge,sizeof challenge);
    VoiceVI::number(packet+36,++seq);
    VoiceVI::number(packet+40,lastID);
    packet[44]=result;packet[45]=uint8_t(volumePercent.load());packet[46]=brightnessMode;
    packet[47]=(Demo::phase.load()==Demo::Phase::Listening ? 1:0) | (busy()?2:0)
             | (audioOK.load()?8:0) | (voiceLinkOK.load()?16:0) | (storageIssue?32:0) | (Demo::hasTime()?64:0);
    packet[48]=uint8_t(WiFi.RSSI());
    VoiceVI::number(packet+49,(sensorOK && isfinite(lux) && lux>=0 && lux<1000000)
                    ?uint32_t(lux+.5f):0xffffffffu);
    flight=depth>3?3:depth;
    askSent=asking;
    for(unsigned i=0;i<(flight?flight:3u);i++){
      const auto &s=flight?fifo[(head+flight-1-i)%CAP]:recent[i];uint8_t *entry=packet+53+i*54;
      VoiceVI::number(entry,uint32_t(s.received));
      VoiceVI::number(entry+4,uint32_t(s.amount));
      if(s.amount)memcpy(entry+8,s.id,strnlen(s.id,45));
    }
    packet[215]=voiceQueue?uxQueueMessagesWaiting(voiceQueue):0;
    packet[216]=depth;
    VoiceVI::number(packet+217,lostVoice.load());
    VoiceVI::number(packet+221,failedVoice.load());
    VoiceVI::number(packet+225,lostSync);
    VoiceVI::number(packet+229,Demo::lost.load());
    n=233;
  }
  if(!sign(packet,n,packet+n))return;
  sockaddr_in addr=VoiceVI::endpoint(dest);addr.sin_port=htons(PORT);
  waiting=::sendto(sock.id,packet,n+32,0,reinterpret_cast<sockaddr*>(&addr),sizeof addr)==int(n+32);
  if(!waiting)sock.reset();
}
}
#endif
