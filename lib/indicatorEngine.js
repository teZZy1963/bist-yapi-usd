import { toIstanbulDate, normalizeTimeframe, isIntradayTimeframe } from "./yahooData.js";

export const COLORS = {
  green: "#269764",
  red: "#d84352",
  purple: "#8739a4",
  amber: "#d17c12",
  gray: "#73808c",
  dark: "#223244",
  teal: "#237f81",
  blue: "#4f76c5",
  fuchsia: "#e040fb",
  strongGreen: "#146441",
  strongRed: "#992c39"
};

export const DEFAULT_CONFIG = {
  chartCurrency: "TRY",
  useUsd: true,
  fxSymbol: "FX_IDC:USDTRY",
  n1: 5,
  n2: 14,
  n3: 34,
  n4: 89,
  n5: 200,
  swing: 3,
  catWindow: 3,
  zoneCap: 12,
  obCount: 1,
  fvgCount: 15,
  ifvgCount: 3,
  idx: "BIST:XU030",
  qualifiedOnly: false,
  stopLen: 11,
  stopPct: 1.0,
  capital: 200000,
  riskPct: 1.0,
  teyitConfirmMode: "Dengeli",
  teyitFisherLen: 10
};

export function getMintick(price, currency = "TRY") {
  if (currency !== "TRY") {
    if (!Number.isFinite(price) || price <= 0) return 0.01;
    if (price < 1) return 0.0001;
    if (price < 10) return 0.001;
    return 0.01;
  }
  if (!Number.isFinite(price) || price <= 0) return 0.01;
  if (price < 20) return 0.01;
  if (price < 50) return 0.02;
  if (price < 100) return 0.05;
  if (price < 250) return 0.1;
  if (price < 500) return 0.25;
  if (price < 1000) return 0.5;
  if (price < 2500) return 1.0;
  return 2.5;
}

export function roundToMintick(value, priceRef, currency = "TRY") {
  if (!Number.isFinite(value)) return null;
  const tick = getMintick(priceRef ?? value, currency);
  return Math.round(value / tick) * tick;
}

/**
 * Standard TradingView ta.ema(src, len):
 * Seeds with SMA of the first `len` non-null values, then recurses with alpha = 2 / (len + 1).
 */
export function calcEma(values, len) {
  const n = values.length;
  const out = new Array(n).fill(null);
  if (len <= 0 || n === 0) return out;
  if (len === 1) {
    for (let i = 0; i < n; i++) {
      out[i] = Number.isFinite(values[i]) ? values[i] : null;
    }
    return out;
  }

  const alpha = 2 / (len + 1);
  let sum = 0;
  let count = 0;
  let prevEma = null;

  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (!Number.isFinite(v)) continue;
    if (prevEma == null) {
      sum += v;
      count++;
      if (count === len) {
        prevEma = sum / len;
        out[i] = prevEma;
      }
    } else {
      prevEma = alpha * v + (1 - alpha) * prevEma;
      out[i] = prevEma;
    }
  }
  return out;
}

export function calcLowest(values, len) {
  const n = values.length;
  const out = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - len + 1);
    let minVal = Infinity;
    for (let j = start; j <= i; j++) {
      if (values[j] < minVal) minVal = values[j];
    }
    out[i] = Number.isFinite(minVal) ? minVal : null;
  }
  return out;
}

export function calcHighestExact(values, len) {
  const n = values.length;
  const out = new Array(n).fill(null);
  if (len <= 0) return out;
  for (let i = len - 1; i < n; i++) {
    let maxVal = -Infinity;
    let valid = true;
    for (let j = i - len + 1; j <= i; j++) {
      const v = values[j];
      if (!Number.isFinite(v)) {
        valid = false;
        break;
      }
      if (v > maxVal) maxVal = v;
    }
    out[i] = valid && Number.isFinite(maxVal) ? maxVal : null;
  }
  return out;
}

export function calcLowestExact(values, len) {
  const n = values.length;
  const out = new Array(n).fill(null);
  if (len <= 0) return out;
  for (let i = len - 1; i < n; i++) {
    let minVal = Infinity;
    let valid = true;
    for (let j = i - len + 1; j <= i; j++) {
      const v = values[j];
      if (!Number.isFinite(v)) {
        valid = false;
        break;
      }
      if (v < minVal) minVal = v;
    }
    out[i] = valid && Number.isFinite(minVal) ? minVal : null;
  }
  return out;
}

export function calcConfirmation(bars, fisherLen = 10, confirmMode = "Dengeli") {
  const n = bars.length;
  const hl2 = bars.map((b) => (b.high + b.low) * 0.5);
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);

  const top = calcHighestExact(hl2, fisherLen);
  const bottom = calcLowestExact(hl2, fisherLen);

  const fisher = new Array(n).fill(0);
  const rising = new Array(n).fill(false);
  let prevX = 0.0;
  let prevFisher = 0.0;

  for (let i = 0; i < n; i++) {
    const centered =
      top[i] != null && bottom[i] != null && top[i] > bottom[i]
        ? (hl2[i] - bottom[i]) / (top[i] - bottom[i]) - 0.5
        : 0.0;
    const x = Math.max(-0.999, Math.min(0.999, 0.66 * centered + 0.67 * prevX));
    const f = 0.5 * Math.log((1.0 + x) / (1.0 - x)) + 0.5 * prevFisher;
    fisher[i] = f;
    rising[i] = i >= fisherLen && f > prevFisher;
    prevX = x;
    prevFisher = f;
  }

  const midrange = (len) => {
    const h = calcHighestExact(highs, len);
    const l = calcLowestExact(lows, len);
    const out = new Array(n).fill(null);
    for (let i = 0; i < n; i++) {
      if (h[i] != null && l[i] != null) out[i] = (h[i] + l[i]) * 0.5;
    }
    return out;
  };

  const tenkan = midrange(9);
  const kijun = midrange(26);
  const spanA = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (tenkan[i] != null && kijun[i] != null) spanA[i] = (tenkan[i] + kijun[i]) * 0.5;
  }
  const spanB = midrange(52);

  const cloudA = new Array(n).fill(null);
  const cloudB = new Array(n).fill(null);
  const trendOk = new Array(n).fill(false);
  const pullbackOk = new Array(n).fill(false);

  for (let i = 0; i < n; i++) {
    const ready = i >= 77 && spanA[i - 26] != null && spanB[i - 26] != null;
    cloudA[i] = ready ? spanA[i - 26] : null;
    cloudB[i] = ready ? spanB[i - 26] : null;
    const above = ready && bars[i].close > Math.max(cloudA[i], cloudB[i]);
    const strict =
      rising[i] &&
      fisher[i] > 0 &&
      above &&
      cloudA[i] > cloudB[i] &&
      tenkan[i] != null &&
      kijun[i] != null &&
      tenkan[i] > kijun[i];

    trendOk[i] = confirmMode === "Klasik" ? true : confirmMode === "Sıkı" ? strict : (rising[i] && above);
    pullbackOk[i] =
      confirmMode === "Klasik"
        ? true
        : confirmMode === "Sıkı"
        ? strict
        : (rising[i] && i >= 8 && tenkan[i] != null && bars[i].close > tenkan[i]);
  }

  return { fisher, rising, cloudA, cloudB, tenkan, kijun, trendOk, pullbackOk };
}

/**
 * Equivalent to Pine Script `-ta.lowestbars(low, len)` (returns offset >= 0 from i).
 */
function lowestOffset(lows, i, len) {
  const start = Math.max(0, i - len + 1);
  let bestVal = lows[i];
  let bestOff = 0;
  for (let j = i - 1; j >= start; j--) {
    if (lows[j] < bestVal) {
      bestVal = lows[j];
      bestOff = i - j;
    }
  }
  return bestOff;
}

/**
 * Pine Script ta.pivothigh(src, left, right) placed at confirmation bar i (pivot bar = i - right).
 */
export function calcPivotHigh(src, left, right) {
  const n = src.length;
  const out = new Array(n).fill(null);
  for (let i = left + right; i < n; i++) {
    const p = i - right;
    const val = src[p];
    if (!Number.isFinite(val)) continue;
    let isPivot = true;
    for (let j = p - left; j < p; j++) {
      if (src[j] > val) {
        isPivot = false;
        break;
      }
    }
    if (!isPivot) continue;
    for (let j = p + 1; j <= p + right; j++) {
      if (src[j] >= val) {
        isPivot = false;
        break;
      }
    }
    if (isPivot) out[i] = val;
  }
  return out;
}

/**
 * Pine Script ta.pivotlow(src, left, right) placed at confirmation bar i (pivot bar = i - right).
 */
export function calcPivotLow(src, left, right) {
  const n = src.length;
  const out = new Array(n).fill(null);
  for (let i = left + right; i < n; i++) {
    const p = i - right;
    const val = src[p];
    if (!Number.isFinite(val)) continue;
    let isPivot = true;
    for (let j = p - left; j < p; j++) {
      if (src[j] < val) {
        isPivot = false;
        break;
      }
    }
    if (!isPivot) continue;
    for (let j = p + 1; j <= p + right; j++) {
      if (src[j] <= val) {
        isPivot = false;
        break;
      }
    }
    if (isPivot) out[i] = val;
  }
  return out;
}

export function calcTrails(bars, fxClose, currency, cfg) {
  const n = bars.length;
  const rates = new Array(n).fill(1);
  const usdCloses = new Array(n).fill(null);
  const convert = cfg.useUsd && currency === "TRY";

  for (let i = 0; i < n; i++) {
    if (convert) {
      const fx = fxClose?.[i];
      if (fx != null && fx > 0) {
        rates[i] = 1 / fx;
        usdCloses[i] = bars[i].close * rates[i];
      } else {
        rates[i] = null;
        usdCloses[i] = null;
      }
    } else {
      rates[i] = 1;
      usdCloses[i] = bars[i].close;
    }
  }

  const ema1 = calcEma(usdCloses, cfg.n1);
  const ema2 = calcEma(usdCloses, cfg.n2);
  const ema3 = calcEma(usdCloses, cfg.n3);
  const ema4 = calcEma(usdCloses, cfg.n4);
  const ema5 = calcEma(usdCloses, cfg.n5);

  const fast = new Array(n).fill(null);
  const mid = new Array(n).fill(null);
  const slow = new Array(n).fill(null);
  const long4 = new Array(n).fill(null);
  const floor5 = new Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    const r = rates[i];
    if (r == null || r <= 0) continue;
    fast[i] = ema1[i] != null ? ema1[i] / r : null;
    mid[i] = ema2[i] != null ? ema2[i] / r : null;
    slow[i] = ema3[i] != null ? ema3[i] / r : null;
    long4[i] = ema4[i] != null ? ema4[i] / r : null;
    floor5[i] = ema5[i] != null ? ema5[i] / r : null;
  }

  return { fast, mid, slow, long4, floor5 };
}

export function calcAlign(a, b, c) {
  if (a == null || b == null || c == null) return 0;
  if (a > b && b > c) return 1;
  if (a < b && b < c) return -1;
  return 2;
}

export function calcRank(close, a, b, c, e) {
  const align = calcAlign(a, b, c);
  if (align === 0) return 0;
  const above = close > Math.max(a, b, c);
  const below = close < Math.min(a, b, c);
  if (below) return align === -1 ? -3 : -2;
  if (align === 1 && close < a && close < b) return -1;
  if (align === 1) return e != null && close > e ? 3 : 2;
  if (above) return 1;
  return 4;
}

export function rankText(r) {
  switch (r) {
    case 3: return "GÜÇLÜ AL";
    case 2: return "AL";
    case 1: return "KIRILIM";
    case -1: return "UYARI";
    case -2: return "SAT";
    case -3: return "GÜÇLÜ SAT";
    case 4: return "KARIŞIK";
    case 5: return "TEYİT BEKLE";
    default: return "VERİ YOK";
  }
}

export function rankColor(r) {
  switch (r) {
    case 3: return COLORS.strongGreen;
    case 2: return COLORS.green;
    case 1: return COLORS.teal;
    case -1: return COLORS.purple;
    case -2: return COLORS.red;
    case -3: return COLORS.strongRed;
    default: return COLORS.gray;
  }
}

export function alignmentLabel(a) {
  if (a === 1) return "YÜKSELİŞ";
  if (a === -1) return "DÜŞÜŞ";
  if (a === 2) return "KARIŞIK";
  return "VERİ YOK";
}

export function alignmentColor(a) {
  if (a === 1) return COLORS.green;
  if (a === -1) return COLORS.red;
  if (a === 2) return COLORS.purple;
  return COLORS.gray;
}

export function calcStructure(bars, swing) {
  const n = bars.length;
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const phArr = calcPivotHigh(highs, swing, swing);
  const plArr = calcPivotLow(lows, swing, swing);

  const up = new Array(n).fill(false);
  const down = new Array(n).fill(false);
  const priorDir = new Array(n).fill(0);
  const swingHi = new Array(n).fill(null);
  const swingLo = new Array(n).fill(null);
  const highTime = new Array(n).fill(null);
  const lowTime = new Array(n).fill(null);
  const obLo = new Array(n).fill(null);
  const obHi = new Array(n).fill(null);
  const obTime = new Array(n).fill(null);

  let top = null;
  let bot = null;
  let tTime = null;
  let bTime = null;
  let topLive = false;
  let botLive = false;
  let direction = 0;
  let originLow = null;
  let originHigh = null;
  let originTime = null;

  for (let i = 0; i < n; i++) {
    const ph = phArr[i];
    const pl = plArr[i];
    const off = lowestOffset(lows, i, swing + 1);
    if (ph != null) {
      top = ph;
      tTime = bars[i - swing].time;
      topLive = true;
      originLow = bars[i - off].low;
      originHigh = bars[i - off].high;
      originTime = bars[i - off].time;
    }
    if (pl != null) {
      bot = pl;
      bTime = bars[i - swing].time;
      botLive = true;
    }

    const isUp = topLive && top != null && bars[i].close > top;
    const isDn = botLive && bot != null && bars[i].close < bot;
    const before = direction;

    if (isUp) {
      topLive = false;
      direction = 1;
    }
    if (isDn) {
      botLive = false;
      direction = -1;
    }
    if (topLive && (originLow == null || bars[i].low <= originLow)) {
      originLow = bars[i].low;
      originHigh = bars[i].high;
      originTime = bars[i].time;
    }

    up[i] = isUp;
    down[i] = isDn;
    priorDir[i] = before;
    swingHi[i] = top;
    swingLo[i] = bot;
    highTime[i] = tTime;
    lowTime[i] = bTime;
    obLo[i] = originLow;
    obHi[i] = originHigh;
    obTime[i] = originTime;
  }

  return { up, down, priorDir, swingHi, swingLo, highTime, lowTime, obLo, obHi, obTime, newHi: phArr, newLo: plArr };
}

export function calcCat(bars, swing) {
  const n = bars.length;
  const closes = bars.map((b) => b.close);
  const peaks = calcPivotHigh(closes, swing, swing);

  const crossed = new Array(n).fill(false);
  const levelArr = new Array(n).fill(null);
  const sinceArr = new Array(n).fill(null);

  let level = null;
  let since = null;
  let live = false;

  for (let i = 0; i < n; i++) {
    if (peaks[i] != null) {
      level = peaks[i];
      since = bars[i - swing].time;
      live = true;
    }
    const isCrossed = live && level != null && closes[i] > level;
    if (isCrossed) live = false;

    crossed[i] = isCrossed;
    levelArr[i] = level;
    sinceArr[i] = since;
  }

  return { crossed, level: levelArr, since: sinceArr };
}

export function calcRegime(bars, fast, mid, slow, catArr, dnArr, catWindow, entryOkArr = null) {
  const n = bars.length;
  const stateArr = new Array(n).fill(0);
  const prevStateArr = new Array(n).fill(0);

  let state = 0;
  let catBar = null;

  for (let i = 0; i < n; i++) {
    const previous = state;
    const c = bars[i].close;
    const f = fast[i];
    const m = mid[i];
    const s = slow[i];
    const validEma = f != null && m != null && s != null;
    const above = validEma && c > Math.max(f, m, s);
    const below = validEma && c < Math.min(f, m, s);

    if (catArr[i]) catBar = i;
    if (dnArr[i] || (catBar != null && i - catBar > catWindow)) {
      catBar = null;
    }

    if (below) {
      state = -1;
      if (previous > 0) catBar = null;
    } else if (previous > 0) {
      if (validEma && c < f && c < m) {
        state = 2;
      } else if (above) {
        state = 1;
      }
    } else if (above && catBar != null && (!entryOkArr || entryOkArr[i])) {
      state = 1;
      catBar = null;
    }

    stateArr[i] = state;
    prevStateArr[i] = previous;
  }

  return { state: stateArr, prevState: prevStateArr };
}

export function calcMarketStateSeries(bars, fxClose, currency, cfg) {
  const trails = calcTrails(bars, fxClose, currency, cfg);
  const lows = bars.map((b) => b.low);
  const plArr = calcPivotLow(lows, cfg.swing, cfg.swing);
  const dnArr = new Array(bars.length).fill(false);
  let bot = null;
  let botLive = false;
  for (let i = 0; i < bars.length; i++) {
    if (plArr[i] != null) {
      bot = plArr[i];
      botLive = true;
    }
    if (botLive && bot != null && bars[i].close < bot) {
      dnArr[i] = true;
      botLive = false;
    }
  }
  const cat = calcCat(bars, cfg.swing);
  const regime = calcRegime(bars, trails.fast, trails.mid, trails.slow, cat.crossed, dnArr, cfg.catWindow);
  return regime.state;
}

export function calcBlocks(bars, upArr, obLoArr, obHiArr, zoneCap) {
  const n = bars.length;
  const blocks = [];

  const contactArr = new Array(n).fill(false);
  const brokenArr = new Array(n).fill(false);
  const firstLoArr = new Array(n).fill(null);
  const firstTargetArr = new Array(n).fill(null);
  const latestLoArr = new Array(n).fill(null);
  const latestHiArr = new Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    const { open, high, low, close } = bars[i];
    let contact = false;
    let broken = false;
    let firstLo = null;
    let firstTarget = null;

    for (let k = blocks.length - 1; k >= 0; k--) {
      const z = blocks[k];
      if (close < z.lo) {
        broken = true;
        blocks.splice(k, 1);
      } else {
        const hit = low <= z.hi && high >= z.lo;
        const wasPending = z.nextConfirm != null && i === z.nextConfirm;
        if (hit && !z.touched) {
          contact = true;
          z.touched = true;
          z.nextConfirm = close > open ? i : i + 1;
        }
        if ((wasPending || z.nextConfirm === i) && close > open && firstLo == null) {
          firstLo = z.lo;
          firstTarget = z.peak;
        }
        if (!z.touched) {
          z.peak = Math.max(z.peak, high);
        }
      }
    }

    if (upArr[i] && obLoArr[i] != null && obHiArr[i] != null && obHiArr[i] >= obLoArr[i]) {
      blocks.push({ lo: obLoArr[i], hi: obHiArr[i], peak: high, touched: false, nextConfirm: null });
      if (blocks.length > zoneCap) blocks.shift();
    }

    contactArr[i] = contact;
    brokenArr[i] = broken;
    firstLoArr[i] = firstLo;
    firstTargetArr[i] = firstTarget;
    if (blocks.length > 0) {
      latestLoArr[i] = blocks[blocks.length - 1].lo;
      latestHiArr[i] = blocks[blocks.length - 1].hi;
    }
  }

  return {
    contact: contactArr,
    broken: brokenArr,
    firstLo: firstLoArr,
    firstTarget: firstTargetArr,
    latestLo: latestLoArr,
    latestHi: latestHiArr
  };
}

export function calcKeySupport(bars, swing) {
  const n = bars.length;
  const closes = bars.map((b) => b.close);
  const pivots = calcPivotHigh(closes, swing, swing);
  const out = new Array(n).fill(null);

  let waiting = null;
  let support = null;
  for (let i = 0; i < n; i++) {
    if (pivots[i] != null) waiting = pivots[i];
    if (waiting != null && closes[i] > waiting) {
      support = waiting;
      waiting = null;
    }
    if (support != null && closes[i] < support) {
      support = null;
    }
    out[i] = support;
  }
  return out;
}

export function calcWeekSupport(bars, swing, zoneCap) {
  const struct = calcStructure(bars, swing);
  const blk = calcBlocks(bars, struct.up, struct.obLo, struct.obHi, zoneCap);
  const n = bars.length;
  const loShifted = new Array(n).fill(null);
  const hiShifted = new Array(n).fill(null);
  for (let i = 1; i < n; i++) {
    loShifted[i] = blk.latestLo[i - 1];
    hiShifted[i] = blk.latestHi[i - 1];
  }
  return { lo: loShifted, hi: hiShifted };
}

/**
 * Aligns a higher-timeframe series (e.g. 1W or 1M) with `[1]` non-repainting shift
 * to chart bars using Istanbul calendar periods (mirrors lookahead_on + [1] in Pine Script).
 */
function alignShiftedHtfToChart(chartBars, htfBars, htfSeries) {
  const out = new Array(chartBars.length).fill(null);
  if (!chartBars.length || !htfBars.length) return out;
  const htfDates = htfBars.map((b) => toIstanbulDate(b.time));

  let j = 0;
  for (let i = 0; i < chartBars.length; i++) {
    const cDate = toIstanbulDate(chartBars[i].time);
    while (j + 1 < htfBars.length && htfDates[j + 1] <= cDate) {
      j++;
    }
    if (htfDates[j] <= cDate && j >= 1) {
      out[i] = htfSeries[j - 1];
    } else {
      out[i] = null;
    }
  }
  return out;
}

/**
 * Aligns daily series (`lookahead_off` equivalent) to chart bars:
 * - On intraday charts: uses last daily bar strictly before current Istanbul trading day.
 * - On daily+ charts: uses daily bar on or before current trading day.
 */
function alignDailyToChart(chartBars, dailyBars, dailySeries, isIntraday) {
  const out = new Array(chartBars.length).fill(null);
  if (!chartBars.length || !dailyBars.length) return out;
  const dDates = dailyBars.map((b) => toIstanbulDate(b.time));

  let j = -1;
  for (let i = 0; i < chartBars.length; i++) {
    const cDate = toIstanbulDate(chartBars[i].time);
    if (isIntraday) {
      while (j + 1 < dailyBars.length && dDates[j + 1] < cDate) {
        j++;
      }
    } else {
      while (j + 1 < dailyBars.length && dDates[j + 1] <= cDate) {
        j++;
      }
    }
    out[i] = j >= 0 ? dailySeries[j] : null;
  }
  return out;
}

/**
 * Aligns reference HTF EMAs `[1]` (`lookahead_on` + `[1]` equivalent) to chart bars.
 */
function alignHtfRefEmas(chartBars, htfBars, emaArrays) {
  const len = chartBars.length;
  const result = {};
  for (const key of Object.keys(emaArrays)) {
    result[key] = alignShiftedHtfToChart(chartBars, htfBars, emaArrays[key]);
  }
  if (!len) return result;
  return result;
}

/**
 * Computes scanner rank for a single symbol + timeframe using the same logic as Pine `f_rank()`.
 */
export function computeScannerRank(bars, fxClose, currency, cfg, withConfirmation = false) {
  if (!bars || bars.length === 0) return 0;
  const trails = calcTrails(bars, fxClose, currency, cfg);
  const last = bars.length - 1;
  // Use last completed/available bar
  const rNow = calcRank(bars[last].close, trails.fast[last], trails.mid[last], trails.slow[last], trails.floor5[last]);
  if (withConfirmation && rNow >= 1 && rNow <= 3) {
    const conf = calcConfirmation(bars, cfg.teyitFisherLen ?? 10, cfg.teyitConfirmMode ?? "Dengeli");
    if (!conf.trendOk[last]) return 5;
  }
  return rNow;
}

/**
 * Summarizes backtest trade metrics, equity curve, and drawdown.
 */
export function summarizeBacktest(closedTrades, openTrade, bars) {
  const closedCount = closedTrades.length;
  const wins = closedTrades.filter((t) => t.pnlPct > 0).length;
  const losses = closedTrades.filter((t) => t.pnlPct <= 0).length;
  const winRate = closedCount > 0 ? (wins / closedCount) * 100 : 0;

  let equity = 100;
  let peak = 100;
  let maxDrawdownPct = 0;
  const equityCurve = bars?.length ? [{ time: bars[0].time, value: 100 }] : [];

  let grossProfit = 0;
  let grossLoss = 0;
  let sumWins = 0;
  let sumLosses = 0;
  let bestTradePct = closedCount > 0 ? -Infinity : 0;
  let worstTradePct = closedCount > 0 ? Infinity : 0;
  let sumBars = 0;

  for (const tr of closedTrades) {
    equity *= 1 + tr.pnlPct / 100;
    if (equity > peak) peak = equity;
    const dd = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;
    equityCurve.push({ time: tr.exitTime, value: Number(equity.toFixed(2)) });

    if (tr.pnlPct > 0) {
      grossProfit += tr.pnlPct;
      sumWins += tr.pnlPct;
    } else {
      grossLoss += Math.abs(tr.pnlPct);
      sumLosses += tr.pnlPct;
    }
    if (tr.pnlPct > bestTradePct) bestTradePct = tr.pnlPct;
    if (tr.pnlPct < worstTradePct) worstTradePct = tr.pnlPct;
    sumBars += tr.barsHeld || 0;
  }

  const totalReturnPct = equity - 100;
  const totalReturnWithOpenPct = openTrade
    ? equity * (1 + openTrade.pnlPct / 100) - 100
    : totalReturnPct;

  const combinedTrades = [...closedTrades];
  if (openTrade) {
    combinedTrades.push(openTrade);
    const mtmEq = equity * (1 + openTrade.pnlPct / 100);
    if (equityCurve.length) {
      equityCurve.push({ time: openTrade.exitTime, value: Number(mtmEq.toFixed(2)) });
    }
  }

  return {
    closedCount,
    totalTrades: combinedTrades.length,
    wins,
    losses,
    winRate,
    totalReturnPct,
    totalReturnWithOpenPct,
    maxDrawdownPct,
    grossProfit,
    grossLoss,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0,
    avgWinPct: wins > 0 ? sumWins / wins : 0,
    avgLossPct: losses > 0 ? sumLosses / losses : 0,
    bestTradePct: closedCount > 0 ? bestTradePct : 0,
    worstTradePct: closedCount > 0 ? worstTradePct : 0,
    avgBarsHeld: closedCount > 0 ? sumBars / closedCount : 0,
    openTrade: openTrade || null,
    equityCurve,
    trades: combinedTrades.slice(-300).reverse()
  };
}

/**
 * Runs the full Pine Script indicator engine on a chart dataset + auxiliary HTF datasets.
 */
export function computeIndicator({
  bars,
  fxClose,
  currency = "TRY",
  baseCurrency = currency,
  convertedToUsd = false,
  tf = "1h",
  symbol = "FROTO",
  dailyBars = [],
  dailyFxClose = [],
  weeklyBars = [],
  monthlyBars = [],
  indexBars = [],
  indexFxClose = [],
  indexSymbolResolved = "XU030",
  indexFallbackUsed = false,
  positiveCount = 0,
  teyitPositiveCount = null,
  config = {}
}) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const n = bars.length;
  const normTf = normalizeTimeframe(tf);
  const intraday = isIntradayTimeframe(normTf);
  const isDay = normTf === "1d";
  const weekly = normTf === "1wk";
  const belowWeek = normTf !== "1wk" && normTf !== "1mo";
  const belowMonth = normTf !== "1mo";
  const shortChart = normTf === "15m" || normTf === "1h";

  if (n === 0) {
    return { bars: [], empty: true };
  }

  // 1. Trails & Structure & CAT & Regime (Classic + Teyit) & Blocks
  const trails = calcTrails(bars, fxClose, currency, cfg);
  const struct = calcStructure(bars, cfg.swing);
  const cat = calcCat(bars, cfg.swing);
  const regime = calcRegime(bars, trails.fast, trails.mid, trails.slow, cat.crossed, struct.down, cfg.catWindow);
  const conf = calcConfirmation(bars, cfg.teyitFisherLen, cfg.teyitConfirmMode);
  const teyitRegime = calcRegime(
    bars,
    trails.fast,
    trails.mid,
    trails.slow,
    cat.crossed,
    struct.down,
    cfg.catWindow,
    conf.trendOk
  );
  const blocks = calcBlocks(bars, struct.up, struct.obLo, struct.obHi, cfg.zoneCap);

  // 3. Potential close high/low
  const closes = bars.map((b) => b.close);
  const closeLowArr = calcPivotLow(closes, cfg.swing, cfg.swing);
  const potentialLow = new Array(n).fill(null);
  const potentialHigh = new Array(n).fill(null);
  let potLo = null;
  let potHi = null;
  for (let i = 0; i < n; i++) {
    if (closeLowArr[i] != null) potLo = closeLowArr[i];
    if (cat.level[i] != null && (i === 0 || cat.since[i - 1] == null || cat.since[i] !== cat.since[i - 1])) {
      potHi = cat.level[i];
    }
    if (cat.crossed[i]) potHi = null;
    if (potLo != null && bars[i].close < potLo) potLo = null;
    potentialLow[i] = potLo;
    potentialHigh[i] = potHi;
  }

  // 4. Structure marks (CAT, BoS, CHoCH), Swings + ZigZag
  const structureMarks = [];
  const swingLabels = [];
  const zigzagLines = [];
  const swingPivots = [];

  let lastHigh = null;
  let lastLow = null;
  let zigTime = null;
  let zigPrice = null;
  let zigSide = 0;

  for (let i = 0; i < n; i++) {
    const t = bars[i].time;
    if (cat.crossed[i] && cat.since[i] != null && cat.level[i] != null) {
      structureMarks.push({
        startTime: cat.since[i],
        endTime: t,
        price: cat.level[i],
        caption: "CAT",
        color: COLORS.red
      });
    }
    if (struct.up[i] && struct.highTime[i] != null && struct.swingHi[i] != null) {
      structureMarks.push({
        startTime: struct.highTime[i],
        endTime: t,
        price: struct.swingHi[i],
        caption: struct.priorDir[i] < 0 ? "Yön değişimi ↑" : "Yapı kırılımı ↑",
        color: COLORS.teal
      });
    }
    if (struct.down[i] && struct.lowTime[i] != null && struct.swingLo[i] != null) {
      structureMarks.push({
        startTime: struct.lowTime[i],
        endTime: t,
        price: struct.swingLo[i],
        caption: struct.priorDir[i] > 0 ? "Yön değişimi ↓" : "Yapı kırılımı ↓",
        color: COLORS.purple
      });
    }

    const newHi = struct.newHi[i];
    const newLo = struct.newLo[i];
    if (newHi != null || newLo != null) {
      const pivTime = bars[i - cfg.swing].time;
      swingPivots.push({
        confirmTime: t,
        confirmIdx: i,
        pivTime,
        newHi: newHi ?? null,
        newLo: newLo ?? null
      });
      const higherHigh = newHi != null && lastHigh != null && newHi > lastHigh;
      const lowerLow = newLo != null && lastLow != null && newLo < lastLow;

      if (newHi != null) {
        swingLabels.push({
          time: pivTime,
          confirmTime: t,
          price: newHi,
          text: lastHigh == null ? "Tepe" : higherHigh ? "Yüksek tepe" : "Alçak tepe",
          isHigh: true
        });
      }
      if (newLo != null) {
        swingLabels.push({
          time: pivTime,
          confirmTime: t,
          price: newLo,
          text: lastLow == null ? "Dip" : lowerLow ? "Alçak dip" : "Yüksek dip",
          isHigh: false
        });
      }

      const side = newHi != null && newLo != null ? (zigSide === 1 ? -1 : 1) : newHi != null ? 1 : -1;
      const point = side === 1 ? newHi : newLo;
      if (side !== zigSide) {
        if (zigTime != null) {
          zigzagLines.push({ startTime: zigTime, startPrice: zigPrice, endTime: pivTime, endPrice: point, confirmTime: t });
        }
        zigTime = pivTime;
        zigPrice = point;
        zigSide = side;
      } else if ((side === 1 && point > zigPrice) || (side === -1 && point < zigPrice)) {
        if (zigzagLines.length > 0) {
          const curLeg = zigzagLines[zigzagLines.length - 1];
          curLeg.endTime = pivTime;
          curLeg.endPrice = point;
          curLeg.confirmTime = t;
        }
        zigPrice = point;
        zigTime = pivTime;
      }

      if (newHi != null) lastHigh = newHi;
      if (newLo != null) lastLow = newLo;
    }
  }

  // 5. Liquidity Levels & Pink Dots (computed independently so toggles work instantly on frontend)
  function buildLevels(includeUpper, includeLower, keepSweptUpper) {
    const levels = [];
    const sweeps = [];
    for (let i = 0; i < n; i++) {
      const { high, low, close, time } = bars[i];
      for (let k = levels.length - 1; k >= 0; k--) {
        const lev = levels[k];
        const lost = lev.upper ? close > lev.price : close < lev.price;
        const sweptNow = lev.upper ? high > lev.price && close < lev.price : low < lev.price && close > lev.price;
        if (!lost && sweptNow && !lev.swept) {
          lev.swept = true;
          sweeps.push({
            time,
            price: lev.price,
            upper: lev.upper,
            color: lev.upper ? COLORS.red : COLORS.green
          });
        }
        if (lost || (lev.swept && !(lev.upper && keepSweptUpper))) {
          levels.splice(k, 1);
        }
      }
      if (includeUpper && struct.newHi[i] != null) {
        levels.push({ startTime: bars[i - cfg.swing].time, price: struct.newHi[i], upper: true, swept: false });
        if (levels.length > cfg.zoneCap * 2) levels.shift();
      }
      if (includeLower && struct.newLo[i] != null) {
        levels.push({ startTime: bars[i - cfg.swing].time, price: struct.newLo[i], upper: false, swept: false });
        if (levels.length > cfg.zoneCap * 2) levels.shift();
      }
    }
    return { levels, sweeps };
  }

  const liqOnly = buildLevels(true, true, false);
  const pinkOnly = buildLevels(true, false, true);
  const liqAndPink = buildLevels(true, true, true);

  // 6. Drawn Order Blocks (with full causal lifecycle for Bar Replay)
  const drawnBlocks = [];
  const allOrderBlocks = [];
  for (let i = 0; i < n; i++) {
    const close = bars[i].close;
    const t = bars[i].time;
    for (let k = drawnBlocks.length - 1; k >= 0; k--) {
      if (close < drawnBlocks[k].lo) {
        drawnBlocks[k].brokenTime = t;
        drawnBlocks.splice(k, 1);
      }
    }
    if (struct.up[i] && struct.obLo[i] != null && struct.obHi[i] != null && struct.obHi[i] >= struct.obLo[i]) {
      const ob = {
        startTime: struct.obTime[i],
        endTime: t,
        createdTime: t,
        brokenTime: null,
        evictedTime: null,
        hi: struct.obHi[i],
        lo: struct.obLo[i],
        text: "Alış bloğu"
      };
      drawnBlocks.push(ob);
      allOrderBlocks.push(ob);
      const maxOb = Math.min(cfg.zoneCap, cfg.obCount);
      while (drawnBlocks.length > maxOb) {
        const evicted = drawnBlocks.shift();
        if (evicted) evicted.evictedTime = t;
      }
    }
  }

  // 7. FVGs & Inverted FVGs (iFVG) (with full causal lifecycle for Bar Replay)
  const gaps = [];
  const allGaps = [];
  for (let i = 0; i < n; i++) {
    const { high, low, close, time } = bars[i];
    for (let k = gaps.length - 1; k >= 0; k--) {
      const g = gaps[k];
      const flipped = g.dir === 1 ? close < g.lo : close > g.hi;
      if (!flipped && g.inverted && !g.retested && low <= g.hi && high >= g.lo) {
        if (g.dir === 1 ? close > g.hi : close < g.lo) {
          g.retested = true;
        }
      }
      if (flipped) {
        if (g.inverted) {
          g.brokenTime = time;
          gaps.splice(k, 1);
        } else {
          g.inverted = true;
          g.invertedTime = time;
          g.dir = -g.dir;
          g.startTime = time;
          g.endTime = time;
          g.text = g.dir === 1 ? "Ters boşluk ↑" : "Ters boşluk ↓";
        }
      }
    }

    if (i >= 2) {
      const gapDir = low > bars[i - 2].high ? 1 : high < bars[i - 2].low ? -1 : 0;
      if (gapDir !== 0) {
        const lo = gapDir === 1 ? bars[i - 2].high : high;
        const hi = gapDir === 1 ? low : bars[i - 2].low;
        const gapObj = {
          startTime: bars[i - 2].time,
          endTime: time,
          origStartTime: bars[i - 2].time,
          createdTime: time,
          origDir: gapDir,
          invertedTime: null,
          brokenTime: null,
          evictedTime: null,
          lo,
          hi,
          dir: gapDir,
          inverted: false,
          retested: false,
          text: gapDir === 1 ? "Boşluk ↑" : "Boşluk ↓"
        };
        gaps.push(gapObj);
        allGaps.push(gapObj);
      }
    }

    let nNormal = 0;
    let nInverse = 0;
    for (let j = gaps.length - 1; j >= 0; j--) {
      const z = gaps[j];
      if (z.inverted) nInverse++;
      else nNormal++;
      if (z.inverted ? nInverse > cfg.ifvgCount : nNormal > cfg.fvgCount) {
        z.evictedTime = time;
        gaps.splice(j, 1);
      }
    }
  }

  // 8. HTF Alignment (1D align, Index state, 1W support, 1M support)
  let dayAlignSeries = new Array(n).fill(0);
  if (isDay) {
    for (let i = 0; i < n; i++) {
      dayAlignSeries[i] = calcAlign(trails.fast[i], trails.mid[i], trails.slow[i]);
    }
  } else if (dailyBars.length > 0) {
    const dTrails = calcTrails(dailyBars, dailyFxClose, currency, cfg);
    const dAlign = dailyBars.map((_, idx) => calcAlign(dTrails.fast[idx], dTrails.mid[idx], dTrails.slow[idx]));
    dayAlignSeries = alignDailyToChart(bars, dailyBars, dAlign, intraday);
  }

  let indexStateSeries = new Array(n).fill(null);
  if (indexBars.length > 0) {
    // BIST index is denominated in TRY
    const idxStates = calcMarketStateSeries(indexBars, indexFxClose, "TRY", cfg);
    indexStateSeries = alignDailyToChart(bars, indexBars, idxStates, intraday);
  }

  let wLo = new Array(n).fill(null);
  let wHi = new Array(n).fill(null);
  let wKey = new Array(n).fill(null);
  if (belowWeek && weeklyBars.length > 0) {
    const wStruct = calcStructure(weeklyBars, cfg.swing);
    const wBlk = calcBlocks(weeklyBars, wStruct.up, wStruct.obLo, wStruct.obHi, cfg.zoneCap);
    const wKeyRaw = calcKeySupport(weeklyBars, cfg.swing);
    wLo = alignShiftedHtfToChart(bars, weeklyBars, wBlk.latestLo);
    wHi = alignShiftedHtfToChart(bars, weeklyBars, wBlk.latestHi);
    wKey = alignShiftedHtfToChart(bars, weeklyBars, wKeyRaw);
  }

  let mKey = new Array(n).fill(null);
  if (belowMonth && monthlyBars.length > 0) {
    const mKeyRaw = calcKeySupport(monthlyBars, cfg.swing);
    mKey = alignShiftedHtfToChart(bars, monthlyBars, mKeyRaw);
  }

  // 9. Intraday support proximity (shared between Classic & Teyit)
  let sessionLow = null;
  let priorSessionLow = null;
  let prevDayStr = null;
  let obTouchDay = null;
  let dayCount = 0;

  const dipArr = calcLowest(bars.map((b) => b.low), cfg.stopLen);
  const supportOkSeries = new Array(n).fill(0);
  const planAllowedArr = new Array(n).fill(true);
  let lastSupportOk = false;

  const nearKey = (key, recentLow) =>
    key != null && recentLow >= key * 0.97 && recentLow <= key * 1.01 && closeRef > key && closeRef <= key * 1.05;

  let closeRef = 0;
  for (let i = 0; i < n; i++) {
    const { low, high, close, time } = bars[i];
    closeRef = close;
    const dayStr = toIstanbulDate(time);
    const newDay = prevDayStr !== null && dayStr !== prevDayStr;
    if (newDay) dayCount++;

    if (newDay || sessionLow == null) {
      priorSessionLow = sessionLow;
      sessionLow = low;
    } else {
      sessionLow = Math.min(sessionLow, low);
    }
    prevDayStr = dayStr;

    const twoDayLow = Math.min(sessionLow, priorSessionLow ?? sessionLow);
    const prevWLo = i > 0 ? wLo[i - 1] : null;
    const prevWHi = i > 0 ? wHi[i - 1] : null;
    if (wLo[i] == null || wHi[i] == null || wLo[i] !== prevWLo || wHi[i] !== prevWHi) {
      obTouchDay = null;
    }
    if (wLo[i] != null && wHi[i] != null && low <= wHi[i] && high >= wLo[i]) {
      obTouchDay = dayCount;
    }
    const obNear =
      obTouchDay != null &&
      dayCount - obTouchDay <= 1 &&
      wLo[i] != null &&
      wHi[i] != null &&
      close > wLo[i] &&
      close <= wHi[i] * 1.05;

    const supportOk = nearKey(wKey[i], twoDayLow) || nearKey(mKey[i], twoDayLow) || obNear;
    lastSupportOk = supportOk;
    supportOkSeries[i] = supportOk ? 1 : 0;

    const idxState = indexStateSeries[i];
    const indexOk = idxState != null && idxState > 0;
    planAllowedArr[i] = !cfg.qualifiedOnly || (indexOk && (!shortChart || supportOk));
  }

  // 10. Optional Reference EMAs (dailyRefs: 13/34/89/200/500, weeklyRefs: 34/55/89/144)
  const dailyRefSeries = { e13: [], e34: [], e89: [], e200: [], e500: [] };
  if (intraday || isDay) {
    if (isDay) {
      dailyRefSeries.e13 = calcEma(closes, 13);
      dailyRefSeries.e34 = calcEma(closes, 34);
      dailyRefSeries.e89 = calcEma(closes, 89);
      dailyRefSeries.e200 = calcEma(closes, 200);
      dailyRefSeries.e500 = calcEma(closes, 500);
    } else if (dailyBars.length > 0) {
      const dc = dailyBars.map((b) => b.close);
      const aligned = alignHtfRefEmas(bars, dailyBars, {
        e13: calcEma(dc, 13),
        e34: calcEma(dc, 34),
        e89: calcEma(dc, 89),
        e200: calcEma(dc, 200),
        e500: calcEma(dc, 500)
      });
      dailyRefSeries.e13 = aligned.e13;
      dailyRefSeries.e34 = aligned.e34;
      dailyRefSeries.e89 = aligned.e89;
      dailyRefSeries.e200 = aligned.e200;
      dailyRefSeries.e500 = aligned.e500;
    }
  }

  const weeklyRefSeries = { e34: [], e55: [], e89: [], e144: [] };
  if (belowWeek || weekly) {
    if (weekly) {
      weeklyRefSeries.e34 = calcEma(closes, 34);
      weeklyRefSeries.e55 = calcEma(closes, 55);
      weeklyRefSeries.e89 = calcEma(closes, 89);
      weeklyRefSeries.e144 = calcEma(closes, 144);
    } else if (weeklyBars.length > 0) {
      const wc = weeklyBars.map((b) => b.close);
      const aligned = alignHtfRefEmas(bars, weeklyBars, {
        e34: calcEma(wc, 34),
        e55: calcEma(wc, 55),
        e89: calcEma(wc, 89),
        e144: calcEma(wc, 144)
      });
      weeklyRefSeries.e34 = aligned.e34;
      weeklyRefSeries.e55 = aligned.e55;
      weeklyRefSeries.e89 = aligned.e89;
      weeklyRefSeries.e144 = aligned.e144;
    }
  }

  const computePlanPnlPct = (trade, exitPrice) => {
    if (!trade || !(trade.entryPrice > 0)) return 0;
    if (trade.hitTarget && trade.initialTarget != null && trade.initialTarget > trade.entryPrice) {
      const part1 = ((trade.initialTarget - trade.entryPrice) / trade.entryPrice) * 100;
      const part2 = ((exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
      return 0.5 * part1 + 0.5 * part2;
    }
    return ((exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
  };

  const lastIdx = n - 1;
  const lastBar = bars[lastIdx];
  const tAlign = calcAlign(trails.fast[lastIdx], trails.mid[lastIdx], trails.slow[lastIdx]);
  const dAlign = dayAlignSeries[lastIdx] ?? 0;
  const visibleIndex = indexStateSeries[lastIdx];
  const indexOk = visibleIndex != null && visibleIndex > 0;
  const lastFloor5 = trails.floor5[lastIdx];
  const ground = lastFloor5 != null && lastBar.close > lastFloor5;
  const lastWKey = wKey[lastIdx];
  const lastMKey = mKey[lastIdx];
  const lastFx = fxClose?.[lastIdx] ?? null;
  const fmtNum = (v) => {
    if (v == null || !Number.isFinite(v)) return "—";
    if (currency === "USD") {
      const abs = Math.abs(v);
      const dec = abs < 1 ? 4 : abs < 10 ? 3 : 2;
      return `$${v.toFixed(dec)}`;
    }
    return v.toFixed(2);
  };

  function buildVariant(regimeObj, pullbackOkArr, confirmation, posCount) {
    const buy = new Array(n).fill(false);
    const warn = new Array(n).fill(false);
    const sell = new Array(n).fill(false);
    const riskBuy = new Array(n).fill(false);
    const barColors = new Array(n).fill(COLORS.gray);
    const displayStates = new Array(n).fill(0);

    for (let i = 0; i < n; i++) {
      const st = regimeObj.state[i];
      const pst = regimeObj.prevState[i];
      buy[i] = st === 1 && pst <= 0;
      warn[i] = st === 2 && pst === 1;
      sell[i] = st === -1 && pst > 0;
      riskBuy[i] =
        weekly &&
        pst <= 0 &&
        st <= 0 &&
        blocks.firstLo[i] != null &&
        (!pullbackOkArr || pullbackOkArr[i]);
      displayStates[i] = st;
      barColors[i] = riskBuy[i]
        ? COLORS.amber
        : st === 1
        ? COLORS.green
        : st === 2
        ? COLORS.purple
        : st === -1
        ? COLORS.red
        : COLORS.gray;
    }

    const entryArr = new Array(n).fill(null);
    const stopArr = new Array(n).fill(null);
    const targetArr = new Array(n).fill(null);
    const hitTargetArr = new Array(n).fill(false);
    const hitStopArr = new Array(n).fill(false);
    const trimWarnArr = new Array(n).fill(false);
    const modelSeries = new Array(n).fill(0);
    const quantitySeries = new Array(n).fill(null);
    const statusSeries = new Array(n).fill(0);

    let model = 0;
    let entry = null;
    let activeStop = null;
    let target = null;
    let blockFloor = null;
    let quantity = null;
    let tookTarget = false;
    let tookWarn = false;

    const planClosedTrades = [];
    let openPlanTrade = null;

    for (let i = 0; i < n; i++) {
      const { low, high, close, time } = bars[i];
      const planAllowed = planAllowedArr[i];
      let hitStop = false;
      let hitTarget = false;
      let trimWarn = false;

      if (model !== 0) {
        const stopBeforeExit = activeStop;
        hitStop = low <= activeStop;
        if (hitStop) {
          model = 0;
          if (openPlanTrade) {
            const exitPx = stopBeforeExit;
            planClosedTrades.push({
              entryIdx: openPlanTrade.entryIdx,
              exitIdx: i,
              entryTime: openPlanTrade.entryTime,
              exitTime: time,
              entryPrice: openPlanTrade.entryPrice,
              exitPrice: exitPx,
              pnlPct: computePlanPnlPct(openPlanTrade, exitPx),
              barsHeld: Math.max(1, i - openPlanTrade.entryIdx),
              modelLabel: openPlanTrade.modelLabel,
              reason: openPlanTrade.hitTarget ? "Hedef + Başabaş" : "Stop",
              open: false
            });
            openPlanTrade = null;
          }
        } else {
          if (!tookTarget && target != null && high >= target) {
            tookTarget = true;
            hitTarget = true;
            activeStop = Math.max(activeStop, entry);
            if (openPlanTrade) openPlanTrade.hitTarget = true;
          }
          if (warn[i] && close > entry && !tookWarn) {
            tookWarn = true;
            trimWarn = true;
          }
          if ((model === 1 && sell[i]) || (model === 2 && blockFloor != null && close < blockFloor)) {
            const wasModel2 = model === 2;
            model = 0;
            if (openPlanTrade) {
              planClosedTrades.push({
                entryIdx: openPlanTrade.entryIdx,
                exitIdx: i,
                entryTime: openPlanTrade.entryTime,
                exitTime: time,
                entryPrice: openPlanTrade.entryPrice,
                exitPrice: close,
                pnlPct: computePlanPnlPct(openPlanTrade, close),
                barsHeld: Math.max(1, i - openPlanTrade.entryIdx),
                modelLabel: openPlanTrade.modelLabel,
                reason: wasModel2 ? "Blok Kırılımı" : (openPlanTrade.hitTarget ? "Hedef + SAT" : "SAT"),
                open: false
              });
              openPlanTrade = null;
            }
          } else if (model === 2 && buy[i]) {
            model = 1;
            if (openPlanTrade) openPlanTrade.modelLabel = "Model B→A";
          }
        }
      }

      if (model === 0 && ((buy[i] && planAllowed) || riskBuy[i])) {
        const tick = getMintick(close, currency);
        const initial = riskBuy[i]
          ? blocks.firstLo[i] - tick
          : dipArr[i] * (1 - cfg.stopPct / 100);
        const stopPrice = roundToMintick(initial, close, currency);
        if (stopPrice != null && stopPrice < close && stopPrice > 0) {
          model = riskBuy[i] ? 2 : 1;
          entry = close;
          activeStop = stopPrice;
          target = riskBuy[i]
            ? blocks.firstTarget[i] != null && blocks.firstTarget[i] > close
              ? blocks.firstTarget[i]
              : null
            : roundToMintick(entry + 2 * (entry - activeStop), entry, currency);
          blockFloor = riskBuy[i] ? blocks.firstLo[i] : null;
          const fxAtEntry = fxClose?.[i];
          const effectiveCapital =
            convertedToUsd && fxAtEntry != null && Number.isFinite(fxAtEntry) && fxAtEntry > 0
              ? cfg.capital / fxAtEntry
              : cfg.capital;
          quantity = Math.floor((effectiveCapital * (cfg.riskPct / 100) * (riskBuy[i] ? 0.5 : 1)) / (entry - activeStop));
          tookTarget = false;
          tookWarn = false;
          openPlanTrade = {
            entryIdx: i,
            entryTime: time,
            entryPrice: entry,
            initialStop: activeStop,
            initialTarget: target,
            modelLabel: model === 1 ? "Model A" : "Model B",
            hitTarget: false
          };
        }
      }

      entryArr[i] = model !== 0 ? entry : null;
      stopArr[i] = model !== 0 ? activeStop : null;
      targetArr[i] = model !== 0 ? target : null;
      hitTargetArr[i] = hitTarget;
      hitStopArr[i] = hitStop;
      trimWarnArr[i] = trimWarn;
      modelSeries[i] = model;
      quantitySeries[i] = model !== 0 ? (quantity ?? 0) : null;
      statusSeries[i] = model === 0 ? 0 : tookTarget ? 2 : tookWarn ? 1 : 3;
    }

    let planOpenMark = null;
    if (openPlanTrade) {
      const lastPx = bars[n - 1].close;
      planOpenMark = {
        entryIdx: openPlanTrade.entryIdx,
        exitIdx: n - 1,
        entryTime: openPlanTrade.entryTime,
        exitTime: bars[n - 1].time,
        entryPrice: openPlanTrade.entryPrice,
        exitPrice: lastPx,
        pnlPct: computePlanPnlPct(openPlanTrade, lastPx),
        barsHeld: Math.max(0, (n - 1) - openPlanTrade.entryIdx),
        modelLabel: openPlanTrade.modelLabel,
        reason: openPlanTrade.hitTarget ? "Açık (Hedef Görüldü)" : "Açık Pozisyon",
        open: true
      };
    }

    const sigClosedTrades = [];
    let openSigTrade = null;
    for (let i = 0; i < n; i++) {
      if (!openSigTrade && buy[i]) {
        openSigTrade = {
          entryIdx: i,
          entryTime: bars[i].time,
          entryPrice: bars[i].close,
          modelLabel: "AL → SAT"
        };
      } else if (openSigTrade && sell[i]) {
        const exitPx = bars[i].close;
        const pnlPct = openSigTrade.entryPrice > 0
          ? ((exitPx - openSigTrade.entryPrice) / openSigTrade.entryPrice) * 100
          : 0;
        sigClosedTrades.push({
          entryIdx: openSigTrade.entryIdx,
          exitIdx: i,
          entryTime: openSigTrade.entryTime,
          exitTime: bars[i].time,
          entryPrice: openSigTrade.entryPrice,
          exitPrice: exitPx,
          pnlPct,
          barsHeld: Math.max(1, i - openSigTrade.entryIdx),
          modelLabel: "AL → SAT",
          reason: "SAT",
          open: false
        });
        openSigTrade = null;
      }
    }
    let sigOpenMark = null;
    if (openSigTrade) {
      const lastPx = bars[n - 1].close;
      const pnlPct = openSigTrade.entryPrice > 0
        ? ((lastPx - openSigTrade.entryPrice) / openSigTrade.entryPrice) * 100
        : 0;
      sigOpenMark = {
        entryIdx: openSigTrade.entryIdx,
        exitIdx: n - 1,
        entryTime: openSigTrade.entryTime,
        exitTime: bars[n - 1].time,
        entryPrice: openSigTrade.entryPrice,
        exitPrice: lastPx,
        pnlPct,
        barsHeld: Math.max(0, (n - 1) - openSigTrade.entryIdx),
        modelLabel: "AL → SAT",
        reason: "Açık Pozisyon",
        open: true
      };
    }

    const backtest = {
      signalMode: summarizeBacktest(sigClosedTrades, sigOpenMark, bars),
      planMode: summarizeBacktest(planClosedTrades, planOpenMark, bars),
      barCount: n,
      fromTime: bars[0].time,
      toTime: bars[n - 1].time
    };

    const markers = [];
    for (let i = 0; i < n; i++) {
      const t = bars[i].time;
      if (buy[i]) {
        markers.push({ time: t, position: "belowBar", color: COLORS.green, shape: "arrowUp", text: "AL", kind: "signal" });
      }
      if (warn[i]) {
        markers.push({ time: t, position: "aboveBar", color: COLORS.purple, shape: "arrowDown", text: "UYARI", kind: "signal" });
      }
      if (sell[i]) {
        markers.push({ time: t, position: "aboveBar", color: COLORS.red, shape: "arrowDown", text: "SAT", kind: "signal" });
      }
      if (riskBuy[i]) {
        markers.push({ time: t, position: "belowBar", color: COLORS.amber, shape: "arrowUp", text: "RİSKLİ AL", kind: "signal" });
      }
      if (hitTargetArr[i]) {
        markers.push({ time: t, position: "aboveBar", color: COLORS.teal, shape: "circle", text: "HEDEF", kind: "plan" });
      }
      if (hitStopArr[i]) {
        markers.push({ time: t, position: "belowBar", color: COLORS.red, shape: "circle", text: "STOP", kind: "plan" });
      }
    }

    const lastState = displayStates[lastIdx];
    const lastRiskBuy = riskBuy[lastIdx];
    const lastSig = lastRiskBuy
      ? "RİSKLİ AL"
      : lastState === 1
      ? "AL"
      : lastState === 2
      ? "UYARI"
      : lastState === -1
      ? "SAT"
      : "BEKLE";
    const lastSigColor = lastRiskBuy
      ? COLORS.amber
      : lastState === 1
      ? COLORS.green
      : lastState === 2
      ? COLORS.purple
      : lastState === -1
      ? COLORS.red
      : COLORS.gray;

    let localRank = calcRank(lastBar.close, trails.fast[lastIdx], trails.mid[lastIdx], trails.slow[lastIdx], trails.floor5[lastIdx]);
    if (confirmation && localRank >= 1 && localRank <= 3 && !confirmation.trendOk[lastIdx]) {
      localRank = 5;
    }

    const panel = {
      ticker: symbol,
      signal: lastSig,
      signalColor: lastSigColor,
      chartAlignLabel: `Grafik · ${alignmentLabel(tAlign)}`,
      chartAlignColor: alignmentColor(tAlign),
      dayAlignLabel: `Gün · ${alignmentLabel(dAlign)}`,
      dayAlignColor: alignmentColor(dAlign),
      indexLabel:
        `Endeks${indexFallbackUsed ? ` (${indexSymbolResolved})` : ""} · ` +
        (visibleIndex == null
          ? "Veri yok"
          : visibleIndex === 2
          ? "Uyarı"
          : indexOk
          ? "AL"
          : visibleIndex === -1
          ? "SAT"
          : "Bekle"),
      indexColor:
        visibleIndex == null
          ? COLORS.gray
          : visibleIndex === 2
          ? COLORS.purple
          : indexOk
          ? COLORS.green
          : COLORS.red,
      positiveCount: posCount,
      positiveLabel: `Olumlu dönem · ${posCount}/3`,
      positiveColor: posCount >= 2 ? COLORS.green : COLORS.gray,
      groundLabel: lastFloor5 == null ? "Zemin · Veri yok" : ground ? "Zemin üstü" : "Zemin altı",
      groundColor: lastFloor5 != null && ground ? COLORS.green : COLORS.gray,
      supportLabel: shortChart ? (lastSupportOk ? "Destek teması var" : "Destek teması yok") : "Ana destek",
      supportColor: shortChart && lastSupportOk ? COLORS.green : COLORS.dark,
      wKeyLabel: belowWeek && lastWKey != null ? `H · ${fmtNum(lastWKey)}` : "Haftalık · —",
      mKeyLabel: belowMonth && lastMKey != null ? `A · ${fmtNum(lastMKey)}` : "Aylık · —",
      model,
      modelLabel: model === 1 ? "Model A" : model === 2 ? "Model B" : "Açık plan yok",
      entryLabel: model !== 0 ? `Giriş · ${fmtNum(entry)}` : "Giriş · —",
      quantityLabel: model !== 0 ? `Başlangıç · ${quantity ?? 0} adet` : "Adet · —",
      stopLabel: model !== 0 ? `Stop · ${fmtNum(activeStop)}` : "Stop · —",
      targetLabel: model !== 0 && target != null ? `Hedef · ${fmtNum(target)}` : "Hedef · —",
      statusLabel:
        model === 0
          ? "—"
          : tookTarget
          ? "Hedef görüldü"
          : tookWarn
          ? "Kârda uyarı"
          : "İzleniyor",
      usdTry: lastFx,
      lastClose: lastBar.close,
      lastTime: lastBar.time,
      localRank
    };

    if (confirmation) {
      const risingNow = confirmation.rising[lastIdx];
      const panelA = confirmation.cloudA[lastIdx];
      const panelB = confirmation.cloudB[lastIdx];
      const aboveCloud = panelA != null && panelB != null && lastBar.close > Math.max(panelA, panelB);
      const belowCloud = panelA != null && panelB != null && lastBar.close < Math.min(panelA, panelB);
      panel.confirmModeLabel = `Teyit · ${cfg.teyitConfirmMode}`;
      panel.fisherLabel = risingNow ? "Fisher ↑" : "Fisher yatay / ↓";
      panel.fisherColor = risingNow ? COLORS.green : COLORS.gray;
      panel.cloudLabel =
        panelA == null
          ? "Bulut · veri bekleniyor"
          : aboveCloud
          ? "Bulut üstü"
          : belowCloud
          ? "Bulut altı"
          : "Bulut içi";
      panel.cloudColor = aboveCloud ? COLORS.green : COLORS.gray;
      panel.fisherValue = confirmation.fisher[lastIdx];
    }

    return {
      barColors,
      displayStates,
      riskBuyFlags: riskBuy.map((v) => (v ? 1 : 0)),
      modelSeries,
      quantitySeries,
      statusSeries,
      plan: {
        entry: entryArr,
        stop: stopArr,
        target: targetArr
      },
      markers,
      panel,
      backtest
    };
  }

  const effectiveTeyitPosCount = teyitPositiveCount ?? positiveCount;
  const classicOut = buildVariant(regime, null, null, positiveCount);
  const teyitOut = buildVariant(teyitRegime, conf.pullbackOk, conf, effectiveTeyitPosCount);

  return {
    empty: false,
    symbol,
    tf: normTf,
    currency,
    baseCurrency,
    convertedToUsd: Boolean(convertedToUsd),
    bars: bars.map((b, i) => ({
      time: b.time,
      open: b.open,
      high: b.high,
      low: b.low,
      close: b.close,
      volume: b.volume,
      barColor: classicOut.barColors[i]
    })),
    trails,
    potentialHigh,
    potentialLow,
    support: {
      belowWeek,
      belowMonth,
      wLo,
      wHi,
      wKey,
      mKey
    },
    plan: classicOut.plan,
    dailyRefs: dailyRefSeries,
    weeklyRefs: weeklyRefSeries,
    markers: classicOut.markers,
    drawings: {
      structureMarks: structureMarks.slice(-250),
      swingLabels: swingLabels.slice(-250),
      zigzagLines: zigzagLines.slice(-250),
      orderBlocks: drawnBlocks,
      gaps,
      liqOnly,
      pinkOnly,
      liqAndPink
    },
    panel: classicOut.panel,
    backtest: classicOut.backtest,
    replay: {
      displayStates: classicOut.displayStates,
      riskBuy: classicOut.riskBuyFlags,
      dayAlignSeries,
      indexStateSeries,
      supportOkSeries,
      modelSeries: classicOut.modelSeries,
      quantitySeries: classicOut.quantitySeries,
      statusSeries: classicOut.statusSeries,
      fxClose: fxClose || [],
      shortChart,
      indexSymbolResolved,
      indexFallbackUsed,
      zoneCap: cfg.zoneCap,
      obCount: cfg.obCount,
      fvgCount: cfg.fvgCount,
      ifvgCount: cfg.ifvgCount,
      swing: cfg.swing,
      swingPivots,
      allStructureMarks: structureMarks,
      allOrderBlocks,
      allGaps
    },
    teyit: {
      confirmMode: cfg.teyitConfirmMode,
      fisherLen: cfg.teyitFisherLen,
      cloudA: conf.cloudA,
      cloudB: conf.cloudB,
      fisher: conf.fisher,
      fisherRising: conf.rising,
      barColors: teyitOut.barColors,
      plan: teyitOut.plan,
      markers: teyitOut.markers,
      panel: teyitOut.panel,
      backtest: teyitOut.backtest,
      replay: {
        displayStates: teyitOut.displayStates,
        riskBuy: teyitOut.riskBuyFlags,
        modelSeries: teyitOut.modelSeries,
        quantitySeries: teyitOut.quantitySeries,
        statusSeries: teyitOut.statusSeries
      }
    }
  };
}
