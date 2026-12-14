import { toYahooSymbol, cleanSymbolName } from "./bistSymbols.js";

const CACHE = new Map();
const IN_FLIGHT = new Map();

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const istanbulDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

export function toIstanbulDate(unixSec) {
  return istanbulDateFormatter.format(new Date(unixSec * 1000));
}

export function normalizeTimeframe(tf) {
  const s = String(tf || "1h").trim();
  const low = s.toLowerCase();
  if (s === "5" || low === "5m") return "5m";
  if (s === "15" || low === "15m") return "15m";
  if (s === "30" || low === "30m") return "30m";
  if (s === "60" || low === "1h" || low === "60m") return "1h";
  if (s === "240" || low === "4h") return "4h";
  if (s === "300" || low === "5h") return "5h";
  if (s === "D" || s === "1D" || low === "1d" || low === "d") return "1d";
  if (s === "W" || s === "1W" || low === "1w" || low === "1wk" || low === "w") return "1wk";
  if (s === "M" || s === "1M" || low === "1mo" || low === "mo") return "1mo";
  return "1h";
}

export function timeframeSeconds(tf) {
  const norm = normalizeTimeframe(tf);
  switch (norm) {
    case "5m": return 300;
    case "15m": return 900;
    case "30m": return 1800;
    case "1h": return 3600;
    case "4h": return 14400;
    case "5h": return 18000;
    case "1d": return 86400;
    case "1wk": return 604800;
    case "1mo": return 2592000;
    default: return 3600;
  }
}

export function isIntradayTimeframe(tf) {
  const norm = normalizeTimeframe(tf);
  return norm === "5m" || norm === "15m" || norm === "30m" || norm === "1h" || norm === "4h" || norm === "5h";
}

function getBaseConfig(tf) {
  switch (tf) {
    case "5m": return { baseTf: "5m", ttlMs: 60_000, resampleN: 1 };
    case "15m": return { baseTf: "15m", ttlMs: 60_000, resampleN: 1 };
    case "30m": return { baseTf: "30m", ttlMs: 60_000, resampleN: 1 };
    case "1h": return { baseTf: "1h", ttlMs: 60_000, resampleN: 1 };
    case "4h": return { baseTf: "1h", ttlMs: 60_000, resampleN: 4 };
    case "5h": return { baseTf: "1h", ttlMs: 60_000, resampleN: 5 };
    case "1d": return { baseTf: "1d", ttlMs: 300_000, resampleN: 1 };
    case "1wk": return { baseTf: "1wk", ttlMs: 300_000, resampleN: 1 };
    case "1mo": return { baseTf: "1mo", ttlMs: 300_000, resampleN: 1 };
    default: return { baseTf: "1h", ttlMs: 60_000, resampleN: 1 };
  }
}

function buildYahooAttempts(baseTf) {
  const now = Math.floor(Date.now() / 1000);
  if (baseTf === "1h") {
    const p720 = now - 720 * 86400;
    const p58 = now - 58 * 86400;
    return [
      { query: `interval=1h&period1=${p720}&period2=${now}`, resample30mTo1h: false },
      { query: "interval=1h&range=1y", resample30mTo1h: false },
      { query: "interval=1h&range=6mo", resample30mTo1h: false },
      { query: "interval=1h&range=60d", resample30mTo1h: false },
      { query: `interval=30m&period1=${p58}&period2=${now}`, resample30mTo1h: true }
    ];
  }
  if (baseTf === "5m" || baseTf === "15m" || baseTf === "30m") {
    const p58 = now - 58 * 86400;
    return [
      { query: `interval=${baseTf}&period1=${p58}&period2=${now}`, resample30mTo1h: false },
      { query: `interval=${baseTf}&range=1mo`, resample30mTo1h: false },
      { query: `interval=${baseTf}&range=5d`, resample30mTo1h: false }
    ];
  }
  if (baseTf === "1d") {
    return [
      { query: "interval=1d&range=5y", resample30mTo1h: false },
      { query: "interval=1d&range=2y", resample30mTo1h: false },
      { query: "interval=1d&range=1y", resample30mTo1h: false }
    ];
  }
  if (baseTf === "1wk") {
    return [
      { query: "interval=1wk&range=10y", resample30mTo1h: false },
      { query: "interval=1wk&range=2y", resample30mTo1h: false },
      { query: "interval=1wk&range=1y", resample30mTo1h: false }
    ];
  }
  return [
    { query: "interval=1mo&range=max", resample30mTo1h: false },
    { query: "interval=1mo&range=5y", resample30mTo1h: false },
    { query: "interval=1mo&range=2y", resample30mTo1h: false }
  ];
}

async function fetchFromYahooHost(host, yahooSymbol, queryString) {
  const encoded = encodeURIComponent(yahooSymbol);
  const url = `https://${host}/v8/finance/chart/${encoded}?${queryString}&includePrePost=false`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(15_000)
  });

  if (!res.ok) {
    const err = new Error(`Yahoo HTTP ${res.status} for ${yahooSymbol}`);
    err.status = res.status;
    throw err;
  }

  const json = await res.json();
  const chart = json?.chart;
  if (chart?.error) {
    const err = new Error(chart.error.description || `Yahoo chart error for ${yahooSymbol}`);
    err.code = chart.error.code;
    throw err;
  }
  const result = chart?.result?.[0];
  if (!result) {
    throw new Error(`No chart result for ${yahooSymbol}`);
  }
  return result;
}

function sanitizeYahooBars(result) {
  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const opens = quote.open || [];
  const highs = quote.high || [];
  const lows = quote.low || [];
  const closes = quote.close || [];
  const volumes = quote.volume || [];

  const byTime = new Map();
  for (let i = 0; i < timestamps.length; i++) {
    const t = Number(timestamps[i]);
    const o = opens[i];
    const h = highs[i];
    const l = lows[i];
    const c = closes[i];
    const v = volumes[i];
    if (
      !Number.isFinite(t) ||
      o == null || h == null || l == null || c == null ||
      !Number.isFinite(o) || !Number.isFinite(h) || !Number.isFinite(l) || !Number.isFinite(c) ||
      o <= 0 || h <= 0 || l <= 0 || c <= 0
    ) {
      continue;
    }
    const fixedHigh = Math.max(h, o, c);
    const fixedLow = Math.min(l, o, c);
    byTime.set(Math.floor(t), {
      time: Math.floor(t),
      open: Number(o),
      high: Number(fixedHigh),
      low: Number(fixedLow),
      close: Number(c),
      volume: Number.isFinite(v) ? Number(v) : 0
    });
  }

  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
}

/**
 * Collapses 30-minute bars into 1-hour bars aligned by clock hour (UTC+3 is an integer hour offset).
 */
function resample30mToHourly(bars30m) {
  if (!bars30m.length) return [];
  const out = [];
  let currentHourBucket = null;
  let group = [];

  const flush = (slice) => {
    if (!slice.length) return;
    let hi = -Infinity;
    let lo = Infinity;
    let vol = 0;
    for (const b of slice) {
      if (b.high > hi) hi = b.high;
      if (b.low < lo) lo = b.low;
      vol += b.volume || 0;
    }
    out.push({
      time: slice[0].time,
      fxTime: slice[slice.length - 1].time,
      open: slice[0].open,
      high: hi,
      low: lo,
      close: slice[slice.length - 1].close,
      volume: vol
    });
  };

  for (const bar of bars30m) {
    const hourBucket = Math.floor(bar.time / 3600);
    if (hourBucket !== currentHourBucket) {
      if (group.length) flush(group);
      currentHourBucket = hourBucket;
      group = [bar];
    } else {
      group.push(bar);
    }
  }
  if (group.length) flush(group);
  return out;
}

/**
 * Resamples hourly bars into session-aligned N-hour bars grouped by Europe/Istanbul trading date.
 */
function resampleSessionHourlyBars(hourlyBars, bucketSize) {
  if (!hourlyBars.length || bucketSize <= 1) return hourlyBars;
  const out = [];
  let currentDay = null;
  let dayBars = [];

  const flushDay = (bars) => {
    for (let i = 0; i < bars.length; i += bucketSize) {
      const slice = bars.slice(i, i + bucketSize);
      if (!slice.length) continue;
      let hi = -Infinity;
      let lo = Infinity;
      let vol = 0;
      for (const b of slice) {
        if (b.high > hi) hi = b.high;
        if (b.low < lo) lo = b.low;
        vol += b.volume || 0;
      }
      const first = slice[0];
      const last = slice[slice.length - 1];
      out.push({
        time: first.time,
        fxTime: last.fxTime ?? last.time,
        open: first.open,
        high: hi,
        low: lo,
        close: last.close,
        volume: vol
      });
    }
  };

  for (const bar of hourlyBars) {
    const day = toIstanbulDate(bar.time);
    if (day !== currentDay) {
      if (dayBars.length) flushDay(dayBars);
      currentDay = day;
      dayBars = [bar];
    } else {
      dayBars.push(bar);
    }
  }
  if (dayBars.length) flushDay(dayBars);
  return out;
}

async function fetchRawBase(yahooSymbol, baseTf, ttlMs) {
  const cacheKey = `${yahooSymbol}|${baseTf}`;
  const cached = CACHE.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < ttlMs) {
    return cached.data;
  }

  if (IN_FLIGHT.has(cacheKey)) {
    return IN_FLIGHT.get(cacheKey);
  }

  const promise = (async () => {
    const attempts = buildYahooAttempts(baseTf);
    let lastError = null;

    for (const attempt of attempts) {
      let result = null;
      try {
        result = await fetchFromYahooHost("query1.finance.yahoo.com", yahooSymbol, attempt.query);
      } catch (err1) {
        lastError = err1;
        // On 404 Not Found (invalid symbol), no need to try other range queries for the same symbol
        if (err1?.status === 404) {
          throw err1;
        }
        try {
          result = await fetchFromYahooHost("query2.finance.yahoo.com", yahooSymbol, attempt.query);
        } catch (err2) {
          lastError = err2;
          if (err2?.status === 404) {
            throw err2;
          }
          continue;
        }
      }

      let bars = sanitizeYahooBars(result);
      if (attempt.resample30mTo1h && bars.length > 0) {
        bars = resample30mToHourly(bars);
      }

      if (bars.length > 0) {
        const meta = result.meta || {};
        const payload = {
          symbol: yahooSymbol,
          meta: {
            currency: meta.currency || null,
            exchangeName: meta.exchangeName || null,
            regularMarketPrice: meta.regularMarketPrice ?? null,
            previousClose: meta.chartPreviousClose ?? meta.previousClose ?? null,
            timezone: meta.timezone || null,
            tradingPeriodEnd: meta.currentTradingPeriod?.regular?.end ?? null
          },
          bars
        };
        CACHE.set(cacheKey, { fetchedAt: Date.now(), data: payload });
        return payload;
      }
    }

    if (cached) return cached.data;
    throw lastError || new Error(`No chart data returned for ${yahooSymbol} (${baseTf})`);
  })();

  IN_FLIGHT.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    IN_FLIGHT.delete(cacheKey);
  }
}

/**
 * Fetches OHLC bars for any symbol and timeframe (with session-aligned 4h/5h resampling
 * and automatic `.IS` retry for unlisted BIST symbols).
 */
export async function fetchChartData(rawSymbol, rawTf) {
  const tf = normalizeTimeframe(rawTf);
  const yahooSymbol = toYahooSymbol(rawSymbol);
  const cfg = getBaseConfig(tf);

  let raw;
  let resolvedYahoo = yahooSymbol;
  try {
    raw = await fetchRawBase(yahooSymbol, cfg.baseTf, cfg.ttlMs);
  } catch (err) {
    const isBareTicker =
      !yahooSymbol.includes(".") &&
      !yahooSymbol.includes("=") &&
      !yahooSymbol.includes("^") &&
      !yahooSymbol.includes("-");
    if (isBareTicker) {
      const bistCandidate = `${yahooSymbol}.IS`;
      raw = await fetchRawBase(bistCandidate, cfg.baseTf, cfg.ttlMs);
      resolvedYahoo = bistCandidate;
    } else {
      throw err;
    }
  }

  const bars = cfg.resampleN > 1 ? resampleSessionHourlyBars(raw.bars, cfg.resampleN) : raw.bars;
  return {
    symbol: resolvedYahoo,
    displaySymbol: cleanSymbolName(rawSymbol),
    tf,
    meta: raw.meta,
    bars
  };
}

/**
 * Fetches FX series at an appropriate granularity matching the target bars timeframe.
 */
export async function fetchFxSeries(fxRawSymbol, targetTf) {
  const tf = normalizeTimeframe(targetTf);
  const yahooFx = toYahooSymbol(fxRawSymbol || "FX_IDC:USDTRY");
  const fxTf = tf === "4h" || tf === "5h" ? "1h" : tf;
  const cfg = getBaseConfig(fxTf);
  const raw = await fetchRawBase(yahooFx, cfg.baseTf, cfg.ttlMs);
  return {
    symbol: yahooFx,
    tf: fxTf,
    bars: raw.bars
  };
}

/**
 * Step-forward FX alignment (fx.time <= bar.time, no lookahead).
 * For daily/weekly/monthly bars, matches Istanbul trading dates so midnight-UTC FX bars
 * align cleanly with 07:00-UTC BIST bars on the same day.
 */
export function alignFxToBars(bars, fxBars, tf) {
  const out = new Array(bars.length).fill(null);
  if (!bars.length || !fxBars || !fxBars.length) return out;

  const normTf = normalizeTimeframe(tf);
  if (!isIntradayTimeframe(normTf)) {
    const fxDates = fxBars.map((f) => toIstanbulDate(f.time));
    let j = 0;
    let lastClose = null;
    for (let i = 0; i < bars.length; i++) {
      const bDate = toIstanbulDate(bars[i].time);
      while (j < fxBars.length && fxDates[j] <= bDate) {
        lastClose = fxBars[j].close;
        j++;
      }
      out[i] = lastClose ?? fxBars[0].close;
    }
    return out;
  }

  let j = 0;
  let lastClose = null;
  for (let i = 0; i < bars.length; i++) {
    const t = bars[i].fxTime ?? bars[i].time;
    while (j < fxBars.length && fxBars[j].time <= t) {
      lastClose = fxBars[j].close;
      j++;
    }
    out[i] = lastClose ?? fxBars[0].close;
  }
  return out;
}

/**
 * Converts OHLC bars to USD using an aligned FX rate array (`fxClose[i]`), preserving
 * high/low envelopes and skipping bars without a valid positive rate.
 */
export function convertBarsToUsd(bars, fxClose) {
  if (!Array.isArray(bars) || !bars.length) return [];
  const out = [];
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const fx = fxClose?.[i];
    if (!b || !Number.isFinite(fx) || fx <= 0) continue;
    const o = b.open / fx;
    const h = b.high / fx;
    const l = b.low / fx;
    const c = b.close / fx;
    if (!Number.isFinite(o) || !Number.isFinite(h) || !Number.isFinite(l) || !Number.isFinite(c)) continue;
    out.push({
      ...b,
      open: o,
      high: Math.max(h, o, c),
      low: Math.min(l, o, c),
      close: c
    });
  }
  return out;
}

/**
 * Fetches daily index data, trying requested index (e.g. XU030.IS) and falling back to XU100.IS if unavailable.
 */
export async function fetchIndexDaily(idxRaw) {
  const requested = cleanSymbolName(idxRaw || "XU030");
  try {
    const res = await fetchChartData(idxRaw || "BIST:XU030", "1d");
    if (res.bars && res.bars.length >= 40) {
      return {
        ...res,
        requestedSymbol: requested,
        resolvedSymbol: cleanSymbolName(res.symbol),
        fallbackUsed: false
      };
    }
  } catch {
    // Fall through to XU100.IS fallback
  }

  if (requested !== "XU100") {
    try {
      const fallback = await fetchChartData("BIST:XU100", "1d");
      if (fallback.bars && fallback.bars.length > 0) {
        return {
          ...fallback,
          requestedSymbol: requested,
          resolvedSymbol: "XU100",
          fallbackUsed: true
        };
      }
    } catch {
      // Return empty gracefully
    }
  }

  return {
    symbol: toYahooSymbol(idxRaw || "BIST:XU030"),
    displaySymbol: requested,
    requestedSymbol: requested,
    resolvedSymbol: requested,
    fallbackUsed: false,
    tf: "1d",
    meta: {},
    bars: []
  };
}
