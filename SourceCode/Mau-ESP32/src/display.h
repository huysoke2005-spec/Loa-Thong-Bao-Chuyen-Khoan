#pragma once
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include "display_text.h"
#include "mb_qr.h"
#include "sample.h"

// Màn hình ILI9341 nằm ngang 320 × 240. Chỉ cập nhật vùng có dữ liệu thay đổi.
namespace Panel {
using namespace FontVI;
constexpr uint16_t rgb(int r,int g,int b) {
  return uint16_t(((r & 248)<<8) | ((g & 252)<<3) | (b>>3));
}
constexpr uint16_t bg=rgb(9,21,35), lineColor=rgb(39,62,81), light=rgb(247,251,255);
constexpr uint16_t sub=rgb(179,201,219), mint=rgb(66,240,177), sky=rgb(86,209,245);
constexpr uint16_t amber=rgb(255,198,82), dim=rgb(61,88,110);
struct View {
  char date[11], clock[9];
  const char *status, *hint;
  int progress;
  bool hasWifi, audio, link;
  int volume, mode, lux;
};

// Dùng lại bộ đệm 160 × 24 × 2 = 7680 byte cho từng vùng nhỏ.
static uint16_t buf[160*24];
static int bw,bh;
inline void tile(int w,int h) {
  bw=w; bh=h;
  for(int i=0;i<w*h;++i) buf[i]=bg;
}
inline void dot(int x,int y,uint16_t c) {
  if(x>=0 && y>=0 && x<bw && y<bh) buf[y*bw+x]=c;
}
inline void bar(int x,int y,int w,int h,uint16_t color) {
  for(int j=0;j<h;++j) for(int i=0;i<w;++i) dot(x+i,y+j,color);
}
inline void put(int x,int y) { tft.drawRGBBitmap(x,y,buf,bw,bh); }
inline uint16_t shade(uint16_t c,int a) {
  const int r=((c>>11)*a+(bg>>11)*(15-a)+7)/15;
  const int g=(((c>>5)&63)*a+((bg>>5)&63)*(15-a)+7)/15;
  const int b=((c&31)*a+(bg&31)*(15-a)+7)/15;
  return (r<<11)|(g<<5)|b;
}
inline void paint(int x,int y,const uint8_t *mask,int w,int h,uint16_t c) {
  for(int j=0,k=0;j<h;++j) for(int i=0;i<w;++i,++k) {
    const int a=(mask[k/2] >> (k%2 ? 0 : 4)) & 15;
    if(a) dot(x+i,y+j,shade(c,a));
  }
}
inline void label(int x,int y,const Mask &m,uint16_t c) {
  paint(x,y,m.alpha,m.w,m.h,c);
}
inline int digits(int x,int baseline,const char *str,const Typeface &f,uint16_t c,int fixed=0) {
  for(;*str;++str) {
    auto start=strchr(f.ascii,*str);
    if(!start) continue;
    const auto &g=f.data[start-f.ascii];
    const int advance=(*str>='0' && *str<='9' && fixed) ? fixed : g.step;
    paint(x+g.dx+(advance-g.step)/2,baseline+g.dy,g.alpha,g.w,g.h,c);
    x+=advance;
  }
  return x;
}
// Nén ngang theo độ phủ từng điểm ảnh khi số dài hơn ô 144 pixel.
// Giữ nguyên chiều cao và dùng cùng bộ nét chữ đ của bản trước.
inline void drawAmount(const char *s, uint16_t c) {
  const Typeface &f=moneyDigits;
  int width=0;
  for(const char *p=s;*p;++p) {
    auto a=strchr(f.ascii,*p);
    if(a) width+=f.data[a-f.ascii].step;
  }
  ++width; // nét của chữ đ kéo dài thêm 1 pixel
  if(width<=bw) { digits(0,20,s,f,c); return; }
  for(int row=0; row<bh; ++row) {
    uint16_t coverage[144]={};
    int x=0;
    for(const char *p=s;*p;++p) {
      auto a=strchr(f.ascii,*p);
      if(!a) continue;
      const auto &g=f.data[a-f.ascii];
      int y=row-20-g.dy;
      if(y>=0 && y<g.h) for(int i=0;i<g.w;++i) {
        int pos=y*g.w+i;
        int alpha=(g.alpha[pos/2] >> (pos%2 ? 0 : 4)) & 15;
        int start=(x+g.dx+i)*bw, col=start/width;
        int left=(col+1)*width-start;
        if(left>bw) left=bw;
        if(col>=0 && col<144) coverage[col]+=left*alpha;
        if(left<bw && col>=0 && col+1<144) coverage[col+1]+=(bw-left)*alpha;
      }
      x+=g.step;
    }
    for(int i=0;i<bw && i<144;++i) {
      int alpha=(coverage[i]+width/2)/width;
      if(alpha) dot(i,row,shade(c,alpha>15 ? 15 : alpha));
    }
  }
}
inline void icon(int x,int y,const uint16_t rows[],int h,uint16_t c) {
  for(int k=0;k<h;++k) for(int i=0;i<16;++i)
    if (rows[k]&(0x8000u>>i)) dot(x+i,y+k,c);
}
constexpr uint16_t waves[]={0x07e0,0x3ffc,0x781e,0xe007,0x07e0,0x1ff8,0x381c,0x1008,0x03c0,0x07e0,0x0180,0x0180};
constexpr uint16_t speaker[]={0x0080,0x0184,0x0382,0x0792,0xff99,0xff89,0xff89,0xff89,0xff99,0x0792,0x0382,0x0184,0x0080};
constexpr uint16_t sun[]={0x0180,0x0180,0x2004,0x13c8,0x0660,0x0c30,0x0810,0xc813,0xc813,0x0810,0x0c30,0x0660,0x13c8,0x2004,0x0180,0x0180};
constexpr uint16_t scan[]={0xf0f0,0x9090,0x9090,0xf0f0,0,0x7360,0,0xf0a0,0x90d0,0x9090,0xf060};
constexpr uint16_t watch[]={0x1f00,0x3180,0x60c0,0x4440,0xc460,0xc660,0xc320,0x41c0,0x60c0,0x3180,0x1f00};
// Mọi vạch giữa hai cột nằm trên cùng một trục. Chỉ kẻ khi khởi tạo.
constexpr int splitX=153, leftWidth=152, columnX=164;
constexpr int clockX=5, clockW=56, clockSep=67, dateX=73, dateW=74;
constexpr int titleX=splitX+1+(320-splitX-1-displayTitle.w)/2;
constexpr int soundX=11, brightnessX=163;
static_assert(clockX+clockW<clockSep && clockSep<dateX && dateX+dateW<splitX,
              "Ngay gio khong duoc che vach chia");
static_assert(titleX>splitX && titleX+displayTitle.w<=320 && displayTitle.h<=24,
              "Tieu de vuot khung");
static_assert(soundX+132<splitX && brightnessX>splitX && brightnessX+154<=320,
              "Kiem tra dong am luong va do sang");
// Cạnh QR gồm cả lề. Chia đều số điểm ảnh cho các ô, chỉ dùng đen và trắng.
// Làm tròn vị trí cạnh thay vì làm tròn kích thước từng ô để tránh sai số dồn.
constexpr int qrEdge=125, qrTop=32, qrLeft=(splitX-qrEdge)/2;
constexpr int qrN=ScreenQR::side;
constexpr int qrPad=(4*qrEdge+qrN+7)/(qrN+8);
constexpr int qrSpan=qrEdge-2*qrPad;
static_assert(qrSpan>=2*qrN && qrPad*qrN>=4*qrSpan, "Kiem tra kich thuoc QR");
static_assert(qrTop+qrEdge<=159 && qrLeft+qrEdge<splitX, "QR vuot khung");
inline int qrBound(int i) { return qrPad+(i*qrSpan+qrN/2)/qrN; }
inline void drawQR() {
  tft.fillRect(qrLeft,qrTop,qrEdge,qrEdge,0xffff);
  for(int y=0;y<qrN;++y) {
    const int y0=qrBound(y), height=qrBound(y+1)-y0;
    for(int x=0;x<qrN;) {
      if(!ScreenQR::dark(x,y)){++x;continue;}
      const int x0=qrBound(x++);
      while(x<qrN && ScreenQR::dark(x,y)) ++x;
      tft.fillRect(qrLeft+x0,qrTop+y0,qrBound(x)-x0,height,0);
    }
  }
}
inline void fixedLabel(int x,int y,const Mask &m,uint16_t color) {
  tile(m.w,m.h);
  label(0,0,m,color);
  put(x,y);
}
inline void centeredLabel(int y,const Mask &m,uint16_t color) {
  fixedLabel((leftWidth-m.w)/2,y,m,color);
}
inline void begin() {
  tft.fillScreen(bg);
  tft.drawFastHLine(0,29,320,lineColor);
  tft.drawFastVLine(clockSep,8,14,dim);
  tft.drawFastVLine(splitX,6,17,dim);
  tft.drawFastVLine(splitX,36,169,lineColor);
  tft.drawFastHLine(0,212,320,lineColor);
  fixedLabel(titleX,2,displayTitle,sky);
  drawQR();
  centeredLabel(159,ownerLabel,sub);
  centeredLabel(170,ownerValue,mint);
  centeredLabel(183,bankLabel,sub);
  centeredLabel(196,bankValue,sky);
  fixedLabel(columnX+2,34,FontVI::history,sub);
  for(int i=0;i<2;++i) tft.drawFastHLine(columnX,104+i*52,144,lineColor);
  tft.drawFastVLine(splitX,217,17,dim);
}
// Dùng cùng kiểu chữ, cỡ số, đường chân và màu sáng cho cả giờ và ngày.
inline void headerDigits(int pos,int width,const char *s) {
  tile(width,20);
  digits(0,15,s,headDigits,light);
  put(pos,5);
}
inline void render(const View &v,const History &h) {
  static View prev={};
  static History::Entry prevEntries[3]={};
  const bool first=!prev.status;
  if(first || strcmp(v.clock,prev.clock)) headerDigits(clockX,clockW,v.clock);
  if(first || strcmp(v.date,prev.date)) headerDigits(dateX,dateW,v.date);
  if(v.progress != prev.progress) {
    tft.fillRect(0,211,320,3,bg);
    tft.drawFastHLine(0,212,320,lineColor);
    if(v.progress) tft.fillRect(0,211,v.progress,3,v.progress==320?mint:amber);
  }
  // TFT chỉ hiện gợi ý giữ nút tạm thời. Xem kết nối trong CMD hoặc Dashboard.
  const bool hintChanged=first || v.hint!=prev.hint
     || ((v.progress==320)!=(prev.progress==320));
  for(int i=0;i<3;++i) {
    const auto &e=h.recent[i];
    bool changed=first || prevEntries[i].amount!=e.amount || strcmp(prevEntries[i].clock,e.clock);
    if(!changed && !(i==2 && hintChanged)) continue;
    const int y=56+i*52;
    if(changed) {
      tile(144,24);
      if(e.amount) {
        char amount[22];
        if(MoneyVI::formatVnd(e.amount,amount,sizeof amount))
          drawAmount(amount,i==0?mint:light);
      }
      put(columnX,y);
    }
    const char *hint=i==2 ? v.hint : nullptr;
    tile(144,20);
    if(!hint && e.amount) {
      icon(1,4,watch,11,sub);
      digits(19,14,e.clock,smallDigits,sub,8);
      if(i==0) label(121,3,recent,mint);
    }
    put(columnX,y+25);
    if(hint) {
      tft.setTextSize(1);
      tft.setTextColor(v.progress==320?mint:amber,bg);
      tft.setCursor(columnX+72-int(strlen(hint))*3,y+31);
      tft.print(hint);
    }
    prevEntries[i]=e;
  }
  if(first || v.volume!=prev.volume || v.audio!=prev.audio || v.link!=prev.link) {
    tile(132,24);
    icon(1,5,speaker,13,(v.audio && v.link)?(v.volume?sky:dim):amber);
    if(v.audio) {
      char str[10];snprintf(str,sizeof str,"%d%%",v.volume);
      digits(23,17,str,volumeDigits,light);
      for(int j=0;j<10;++j) bar(73+j*6,8,4,8,j*10<v.volume?sky:lineColor);
    } else label(24,5,speakerErr,amber);
    put(soundX,214);
  }
  if(first || v.mode!=prev.mode || v.lux!=prev.lux) {
    const Mask *modes[]={&autoLevel,&lowLevel,&midLevel,&highLevel};
    const auto &m=*modes[v.mode%4];
    tile(154,24);
    icon(1,4,sun,16,amber);
    label(24,(24-m.h)/2,m,light);
    char str[16];
    if (v.lux>=0) snprintf(str,sizeof str,"%d lx",v.lux);
    else strcpy(str,"-- lx");
    digits(88,17,str,smallDigits,sub);
    put(brightnessX,214);
  }
  prev=v;
}
}  // namespace Panel
