#pragma once
#include <stdint.h>
#include <time.h>
#include <stdio.h>
#include <string.h>

#include "money_vi.h"

struct Sample {
  char id[46];
  int amount;
  time_t received;
};

struct History {
  struct Entry { int amount; char clock[9]; };
  Entry recent[3] = {};
  char seen[64][46] = {};
  unsigned slot = 0;
  bool add(const Sample &tx, const char *receivedAt) {
    for (const auto &s : seen) if (strcmp(tx.id,s) == 0) return false;
    strcpy(seen[slot],tx.id);
    slot = (slot + 1) % 64;
    recent[2] = recent[1];
    recent[1] = recent[0];
    recent[0].amount = tx.amount;
    snprintf(recent[0].clock, sizeof recent[0].clock, "%.8s", receivedAt);
    return true;
  }
};
