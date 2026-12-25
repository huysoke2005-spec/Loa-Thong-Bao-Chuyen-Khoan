#pragma once
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>

namespace MoneyVI {
constexpr int MAX_VND = 999999999;
inline bool valid(int v) { return v > 0 && v <= MAX_VND; }

// Thứ tự tương ứng với bộ đọc số của V6 trên máy tính.
enum Word : uint8_t {
  KHONG, MOT, HAI, BA, BON, NAM, SAU, BAY, TAM, CHIN,
  MUOI_10, MUOI_CHUC, MOT_SAC, TU, LAM, TRAM, LINH, NGHIN, TRIEU, DONG,
  DA_NHAN, MO_DAU, MAU_50, MAU_100, MAU_200, COUNT
};

// Nhóm ba chữ số. Sau một nhóm cao hơn, 005 đọc là "không trăm linh năm".
template<class Emit> inline bool group(int v, bool full, Emit &emit) {
  const int h = v / 100, t = (v / 10) % 10, u = v % 10;
  if ((full || h) && (!emit(Word(h)) || !emit(TRAM))) return false;
  if (t == 0) {
    if (u && (full || h) && !emit(LINH)) return false;
  } else if (t == 1) {
    if (!emit(MUOI_10)) return false;
  } else if (!emit(Word(t)) || !emit(MUOI_CHUC)) return false;
  if (!u) return true;
  if (u == 1 && t >= 2) return emit(MOT_SAC);
  if (u == 4 && t >= 2) return emit(TU);
  if (u == 5 && t >= 1) return emit(LAM);
  return emit(Word(u));
}

template<class Emit> inline bool read(int v, Emit emit) {
  if (!valid(v)) return false;
  const int m = v / 1000000, k = (v / 1000) % 1000, d = v % 1000;
  if (m && (!group(m, false, emit) || !emit(TRIEU))) return false;
  if (k && (!group(k, m > 0, emit) || !emit(NGHIN))) return false;
  if (d && !group(d, m || k, emit)) return false;
  return emit(DONG);
}

// Chữ d dùng hình chữ đ trong phông của TFT. Chuỗi dài nhất 14 ký tự.
inline bool formatVnd(int v, char *out, size_t capacity) {
  if (!valid(v) || !out || capacity < 15) return false;
  const int m = v / 1000000, k = (v / 1000) % 1000, d = v % 1000;
  if (m) snprintf(out, capacity, "+%d.%03d.%03d d", m,k,d);
  else if (k) snprintf(out, capacity, "+%d.%03d d", k,d);
  else snprintf(out, capacity, "+%d d", d);
  return true;
}
} // namespace MoneyVI
