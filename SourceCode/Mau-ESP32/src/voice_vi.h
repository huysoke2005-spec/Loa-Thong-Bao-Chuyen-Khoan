#pragma once
#include <Arduino.h>
#include <WiFi.h>
#include <esp_system.h>
#include <mbedtls/md.h>
#include <lwip/sockets.h>
#include <lwip/inet.h>
#include <fcntl.h>
#include <errno.h>
#include <unistd.h>
#include <stdint.h>
#include <string.h>
#include "money_vi.h"

#if !__has_include("giong_lan.h")
#error "Chay 1-Chuan-bi.cmd cua V14 de chep giong_lan.h."
#else
#include "giong_lan.h"
namespace VoiceVI {
constexpr uint32_t RATE=16000;
constexpr char NAME[]="V14 | Nguyen cau VAIS1000";
constexpr uint16_t PORT=19167;
constexpr unsigned BLOCK=2048, COUNT=8, MAX_SIZE=RATE*2*25;
enum class Result { Ok, Network, Audio };
static_assert(sizeof(LOCAL_VOICE_KEY)==65,"Sai cau hinh ghep doi V14");

struct FD {
  int id;
  FD():id(-1){}
  ~FD(){reset();}
  FD(const FD&)=delete;
  FD& operator=(const FD&)=delete;
  void reset(){if(id>=0){::close(id); id=-1;}}
  bool init(int type) {
    reset();
    id=::socket(AF_INET,type,0);
    return id>=0 && ::fcntl(id,F_SETFL,O_NONBLOCK)>=0;
  }
};
inline bool blocked() {return errno==EAGAIN || errno==EWOULDBLOCK || errno==EINTR;}
inline bool waitFd(int fd,bool writing,uint32_t timeout) {
  if(fd<0)return false;
#if !defined(ESP_PLATFORM)
  if(fd>=FD_SETSIZE)return false;
#endif
  fd_set fds; FD_ZERO(&fds); FD_SET(fd,&fds);
  timeval tv={}; tv.tv_sec=timeout/1000; tv.tv_usec=(timeout%1000)*1000;
  return ::select(fd+1,writing?nullptr:&fds,writing?&fds:nullptr,nullptr,&tv)>0;
}
inline bool exact(int fd,void *data,size_t n,bool writing,uint32_t limit) {
  uint8_t *p=static_cast<uint8_t *>(data);
  uint32_t start=millis();
  while(n){
    uint32_t dt=millis()-start;
    if(dt>=limit || !waitFd(fd,writing,limit-dt))return false;
    int r=writing ? ::send(fd,p,n,0) : ::recv(fd,p,n,0);
    if(r<0 && blocked())continue;
    if(r<=0)return false;
    n-=size_t(r); p+=r;
  }
  return true;
}
inline bool mac(const uint8_t *p,size_t n,uint8_t *out) {
  const mbedtls_md_info_t *algo=mbedtls_md_info_from_type(MBEDTLS_MD_SHA256);
  return algo && mbedtls_md_hmac(algo,reinterpret_cast<const unsigned char *>(LOCAL_VOICE_KEY),
                                sizeof(LOCAL_VOICE_KEY)-1,p,n,out)==0;
}
inline bool validTag(const uint8_t *p,size_t size) {
  uint8_t tag[32];
  if(!mac(p,size,tag))return false;
  uint8_t diff=0;
  for(unsigned j=0;j<32;j++)diff|=tag[j]^p[size+j];
  return diff==0;
}
inline void number(uint8_t *p,uint32_t n){
  p[0]=n>>24;p[1]=n>>16;p[2]=n>>8;p[3]=n;
}
inline uint32_t number(const uint8_t *p){
  return (uint32_t(p[0])<<24)|(uint32_t(p[1])<<16)|(uint32_t(p[2])<<8)|uint32_t(p[3]);
}
inline sockaddr_in endpoint(uint32_t ip) {
  sockaddr_in a={};
  a.sin_family=AF_INET; a.sin_addr.s_addr=ip; a.sin_port=htons(PORT);
  return a;
}
inline bool localPeer(uint32_t ip) {
  uint32_t self=uint32_t(WiFi.localIP()), mask=uint32_t(WiFi.subnetMask());
  return ip && ip!=self && ip!=0xffffffffu && mask && (ip & mask)==(self & mask);
}
inline bool dial(FD &fd,uint32_t ip){
  if(!localPeer(ip) || !fd.init(SOCK_STREAM))return false;
  sockaddr_in addr=endpoint(ip);
  int r=::connect(fd.id,reinterpret_cast<sockaddr*>(&addr),sizeof addr);
  if(!r)return true;
  if(errno!=EINPROGRESS || !waitFd(fd.id,true,1300))return false;
  int err=-1; socklen_t len=sizeof(err);
  return ::getsockopt(fd.id,SOL_SOCKET,SO_ERROR,&err,&len)==0 && err==0;
}
// Khi địa chỉ laptop thay đổi, chỉ dùng phản hồi gắn với câu hỏi hiện tại.
// Gói dò mạng không chứa số tiền, tài khoản, mã Wi-Fi hay khóa.
inline uint32_t findPC() {
  FD s;
  if(!s.init(SOCK_DGRAM))return 0;
  int yes=1;
  if(::setsockopt(s.id,SOL_SOCKET,SO_BROADCAST,&yes,sizeof yes)<0)return 0;
  const uint32_t broadcast=uint32_t(WiFi.localIP())|~uint32_t(WiFi.subnetMask());
  for(int pass=0;pass<2;pass++){
    sockaddr_in dst=endpoint(pass?0xffffffffu:broadcast);
    uint8_t req[52]={};
    memcpy(req,"D14V",4);esp_fill_random(req+4,16);
    if(!mac(req,20,req+20))return 0;
    if(::sendto(s.id,req,sizeof req,0,reinterpret_cast<sockaddr*>(&dst),sizeof dst)!=int(sizeof req))continue;
    uint32_t start=millis();
    while(true) {
      const uint32_t dt=millis()-start;
      if(dt>=750 || !waitFd(s.id,false,750-dt))break;
      sockaddr_in peer={};socklen_t len=sizeof peer;
      uint8_t ans[53];
      int n=::recvfrom(s.id,ans,sizeof ans,0,reinterpret_cast<sockaddr*>(&peer),&len);
      if(n==52 && peer.sin_port==htons(PORT) && localPeer(peer.sin_addr.s_addr) &&
         !memcmp(ans,"A14V",4) && !memcmp(ans+4,req+4,16) && validTag(ans,20))
        return peer.sin_addr.s_addr;
    }
  }
  return 0;
}
inline bool connectPC(FD& sock){
  static uint32_t last=0;
  if(WiFi.status()!=WL_CONNECTED)return false;
  uint32_t hint=last?last:inet_addr(VOICE_IP_HINT);
  if(dial(sock,hint)){last=hint;return true;}
  sock.reset();
  last=findPC();
  return last && dial(sock,last);
}

struct Slot {
  uint8_t prefix[32];
  int16_t pcm[BLOCK/2];
  uint8_t sig[32];
};
static_assert(sizeof(Slot)==BLOCK+64,"Sai cau truc PCM");
static Slot ring[COUNT]; // 0,512 giây PCM. Không cần PSRAM hay ghi flash trong lúc phát.
struct Stream {
  FD sock;
  uint8_t prefix[32]={};
  uint32_t size=0,pages=0,got=0,used=0,partial=0;
  bool begin(uint64_t amount,uint8_t kind) {
    if(!connectPC(sock))return false;
    uint8_t req[56]={};
    memcpy(req,kind==2?"V14T":kind==1?"V14R":"V14N",4);
    esp_fill_random(req+4,12);
    number(req+16,uint32_t(amount>>32));
    number(req+20,uint32_t(amount));
    if(!mac(req,24,req+24) || !exact(sock.id,req,sizeof req,true,1500))return false;
    memcpy(prefix,req,24);
    if(!exact(sock.id,prefix+24,4,false,20000))return false;
    size=number(prefix+24);
    if(size<1800 || size>MAX_SIZE || (size&1))return false;
    pages=(size+BLOCK-1)/BLOCK;
    return true;
  }
  // HMAC trên mã phiên, số tiền, độ dài, thứ tự và cả dữ liệu của từng khối.
  bool pump() {
    while(got<pages && got-used<COUNT) {
      Slot &s=ring[got%COUNT];
      uint8_t *p=reinterpret_cast<uint8_t*>(&s);
      int n=::recv(sock.id,p+32+partial,BLOCK+32-partial,0);
      if(n<0)return blocked();
      if(!n)return false;
      partial+=unsigned(n);
      if(partial<BLOCK+32)continue;
      memcpy(s.prefix,prefix,28); number(s.prefix+28,got);
      if(!validTag(p,32+BLOCK))return false;
      partial=0; got++;
    }
    return true;
  }
  bool fill(unsigned need) {
    uint32_t start=millis();
    while(got<need) {
      if(!pump())return false;
      if(got>=need)break;
      uint32_t dt=millis()-start;
      if(dt>=4500 || !waitFd(sock.id,false,4500-dt))return false;
    }
    return true;
  }
};
template<class Sink,class Pause> inline Result announce(uint64_t amount,Sink sink,Pause pause,uint8_t kind=0) {
  Stream st;
  if(!st.begin(amount,kind) || !st.fill(st.pages<COUNT?st.pages:COUNT))return Result::Network;
  if(!pause(48))return Result::Audio;
  while(st.used<st.pages){
    if(!st.fill(st.used+1))return Result::Network;
    const Slot &s=ring[st.used%COUNT];
    uint32_t remaining=st.size-st.used*BLOCK;
    size_t frames=(remaining>BLOCK?BLOCK:remaining)/2;
    for(size_t off=0;off<frames;off+=128) {
      if(!st.pump())return Result::Network;
      if(!sink(s.pcm+off,frames-off>128?128:frames-off))return Result::Audio;
    }
    ++st.used;
  }
  return pause(240)?Result::Ok:Result::Audio;
}
} // namespace VoiceVI
#endif
