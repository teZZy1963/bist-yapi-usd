import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_WATCHLIST,
  BIST_STOCKS,
  BIST_30,
  BIST_100,
  BIST_INDICES,
  cleanSymbolName,
  getCurrency
} from "./lib/bistSymbols.js";
import {
  normalizeTimeframe,
  fetchChartData,
  fetchFxSeries,
  alignFxToBars,
  convertBarsToUsd,
  fetchIndexDaily
} from "./lib/yahooData.js";
import {
  DEFAULT_CONFIG,
  computeIndicator,
  computeScannerRank,
  rankText,
  rankColor
} from "./lib/indicatorEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const STORAGE_FILE = path.join(DATA_DIR, "storage.json");
const STORAGE_BACKUP_FILE = path.join(DATA_DIR, "storage.backup.json");
const PORT = Number(process.env.PORT) || 3456;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function parseBool(val, fallback) {
  if (val == null || val === "") return fallback;
  return val === "true" || val === "1";
}

function parseNum(val, fallback, min = -Infinity, max = Infinity) {
  if (val == null || val === "") return fallback;
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function parseIntParam(val, fallback, min = 1, max = 10000) {
  return Math.round(parseNum(val, fallback, min, max));
}

function parseConfigFromQuery(searchParams) {
  const rawMode = searchParams.get("teyitConfirmMode");
  const teyitConfirmMode =
    rawMode === "Klasik" || rawMode === "Dengeli" || rawMode === "Sıkı"
      ? rawMode
      : DEFAULT_CONFIG.teyitConfirmMode;

  const rawChartCurrency = String(searchParams.get("chartCurrency") || "TRY").trim().toUpperCase();
  const chartCurrency = rawChartCurrency === "USD" ? "USD" : "TRY";

  return {
    chartCurrency,
    useUsd: parseBool(searchParams.get("useUsd"), DEFAULT_CONFIG.useUsd),
    fxSymbol: searchParams.get("fxSymbol") || DEFAULT_CONFIG.fxSymbol,
    n1: parseIntParam(searchParams.get("n1"), DEFAULT_CONFIG.n1, 1, 500),
    n2: parseIntParam(searchParams.get("n2"), DEFAULT_CONFIG.n2, 1, 500),
    n3: parseIntParam(searchParams.get("n3"), DEFAULT_CONFIG.n3, 1, 500),
    n4: parseIntParam(searchParams.get("n4"), DEFAULT_CONFIG.n4, 1, 500),
    n5: parseIntParam(searchParams.get("n5"), DEFAULT_CONFIG.n5, 1, 500),
    swing: parseIntParam(searchParams.get("swing"), DEFAULT_CONFIG.swing, 1, 25),
    catWindow: parseIntParam(searchParams.get("catWindow"), DEFAULT_CONFIG.catWindow, 0, 20),
    zoneCap: parseIntParam(searchParams.get("zoneCap"), DEFAULT_CONFIG.zoneCap, 2, 25),
    obCount: parseIntParam(searchParams.get("obCount"), DEFAULT_CONFIG.obCount, 1, 25),
    fvgCount: parseIntParam(searchParams.get("fvgCount"), DEFAULT_CONFIG.fvgCount, 1, 40),
    ifvgCount: parseIntParam(searchParams.get("ifvgCount"), DEFAULT_CONFIG.ifvgCount, 1, 20),
    idx: searchParams.get("idx") || DEFAULT_CONFIG.idx,
    qualifiedOnly: parseBool(searchParams.get("qualifiedOnly"), DEFAULT_CONFIG.qualifiedOnly),
    stopLen: parseIntParam(searchParams.get("stopLen"), DEFAULT_CONFIG.stopLen, 2, 100),
    stopPct: parseNum(searchParams.get("stopPct"), DEFAULT_CONFIG.stopPct, 0, 10),
    capital: parseNum(searchParams.get("capital"), DEFAULT_CONFIG.capital, 1, 1e12),
    riskPct: parseNum(searchParams.get("riskPct"), DEFAULT_CONFIG.riskPct, 0.01, 100),
    teyitConfirmMode,
    teyitFisherLen: parseIntParam(searchParams.get("teyitFisherLen"), DEFAULT_CONFIG.teyitFisherLen, 2, 100)
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

async function runWithConcurrency(tasks, concurrency = 5) {
  const results = new Array(tasks.length);
  let nextIdx = 0;
  async function worker() {
    while (nextIdx < tasks.length) {
      const idx = nextIdx++;
      results[idx] = await tasks[idx]();
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function handleChartRequest(searchParams, res) {
  const rawSymbol = searchParams.get("symbol") || "FROTO";
  const symbol = cleanSymbolName(rawSymbol);
  const tf = normalizeTimeframe(searchParams.get("tf") || "1h");
  const cfg = parseConfigFromQuery(searchParams);

  const tf1 = normalizeTimeframe(searchParams.get("tf1") || "15m");
  const tf2 = normalizeTimeframe(searchParams.get("tf2") || "1h");
  const tf3 = normalizeTimeframe(searchParams.get("tf3") || "5h");

  let mainData;
  try {
    mainData = await fetchChartData(rawSymbol, tf);
  } catch (err) {
    return sendJson(res, 502, {
      error: `${symbol} (${tf}) verisi alınamadı: ${err.message}`
    });
  }

  if (!mainData.bars || mainData.bars.length === 0) {
    return sendJson(res, 404, {
      error: `${symbol} için ${tf} zaman diliminde mum verisi bulunamadı.`
    });
  }

  const baseCurrency =
    mainData.symbol?.endsWith(".IS") || mainData.meta?.currency === "TRY"
      ? "TRY"
      : getCurrency(rawSymbol);
  const convertChartToUsd = cfg.chartCurrency === "USD" && baseCurrency === "TRY";
  const needFx = (cfg.useUsd || convertChartToUsd) && baseCurrency === "TRY";

  const [
    fxChart,
    dailyRes,
    fxDaily,
    weeklyRes,
    monthlyRes,
    fxWeekly,
    fxMonthly,
    indexRes
  ] = await Promise.all([
    needFx ? fetchFxSeries(cfg.fxSymbol, tf).catch(() => ({ bars: [] })) : Promise.resolve({ bars: [] }),
    tf === "1d"
      ? Promise.resolve(mainData)
      : fetchChartData(rawSymbol, "1d").catch(() => ({ bars: [] })),
    (needFx || cfg.idx) ? fetchFxSeries(cfg.fxSymbol, "1d").catch(() => ({ bars: [] })) : Promise.resolve({ bars: [] }),
    tf === "1wk"
      ? Promise.resolve(mainData)
      : tf === "1mo"
      ? Promise.resolve({ bars: [] })
      : fetchChartData(rawSymbol, "1wk").catch(() => ({ bars: [] })),
    tf === "1mo"
      ? Promise.resolve(mainData)
      : fetchChartData(rawSymbol, "1mo").catch(() => ({ bars: [] })),
    convertChartToUsd && tf !== "1wk" && tf !== "1mo"
      ? fetchFxSeries(cfg.fxSymbol, "1wk").catch(() => ({ bars: [] }))
      : Promise.resolve({ bars: [] }),
    convertChartToUsd && tf !== "1mo"
      ? fetchFxSeries(cfg.fxSymbol, "1mo").catch(() => ({ bars: [] }))
      : Promise.resolve({ bars: [] }),
    fetchIndexDaily(cfg.idx).catch(() => ({ bars: [], resolvedSymbol: cleanSymbolName(cfg.idx), fallbackUsed: false }))
  ]);

  let fxClose = [];
  let chartBars = mainData.bars;
  let dailyBars = dailyRes.bars || [];
  let dailyFxClose = [];
  let weeklyBars = weeklyRes.bars || [];
  let monthlyBars = monthlyRes.bars || [];
  const indexBars = indexRes.bars || [];
  const indexFxClose = (cfg.useUsd || convertChartToUsd) ? alignFxToBars(indexBars, fxDaily.bars, "1d") : [];
  const effectiveCfg = convertChartToUsd ? { ...cfg, useUsd: true } : cfg;
  const effectiveCurrency = convertChartToUsd ? "USD" : baseCurrency;

  if (convertChartToUsd) {
    const effectiveFxChartBars = fxChart.bars.length ? fxChart.bars : fxDaily.bars;
    const effectiveFxChartTf = fxChart.bars.length ? tf : "1d";
    if (!effectiveFxChartBars.length) {
      return sendJson(res, 502, {
        error: "USD/TRY kur verisi alınamadığı için dolar bazlı grafik hesaplanamadı."
      });
    }
    fxClose = alignFxToBars(mainData.bars, effectiveFxChartBars, effectiveFxChartTf);
    chartBars = convertBarsToUsd(mainData.bars, fxClose);
    if (!chartBars.length) {
      return sendJson(res, 502, {
        error: "USD/TRY kur verisi ile bar dönüşümü yapılamadı."
      });
    }

    const rawDailyBars = dailyRes.bars || [];
    dailyFxClose = fxDaily.bars.length ? alignFxToBars(rawDailyBars, fxDaily.bars, "1d") : [];
    dailyBars = fxDaily.bars.length ? convertBarsToUsd(rawDailyBars, dailyFxClose) : [];

    const rawWeeklyBars = weeklyRes.bars || [];
    const wFxSource = tf === "1wk" ? effectiveFxChartBars : (fxWeekly.bars.length ? fxWeekly.bars : fxDaily.bars);
    const wFxTf = fxWeekly.bars.length || tf === "1wk" ? "1wk" : "1d";
    const wFxClose = wFxSource.length ? alignFxToBars(rawWeeklyBars, wFxSource, wFxTf) : [];
    weeklyBars = wFxSource.length ? convertBarsToUsd(rawWeeklyBars, wFxClose) : [];

    const rawMonthlyBars = monthlyRes.bars || [];
    const mFxSource = tf === "1mo"
      ? effectiveFxChartBars
      : fxMonthly.bars.length
      ? fxMonthly.bars
      : fxWeekly.bars.length
      ? fxWeekly.bars
      : fxDaily.bars;
    const mFxTf = fxMonthly.bars.length || tf === "1mo" ? "1mo" : fxWeekly.bars.length ? "1wk" : "1d";
    const mFxClose = mFxSource.length ? alignFxToBars(rawMonthlyBars, mFxSource, mFxTf) : [];
    monthlyBars = mFxSource.length ? convertBarsToUsd(rawMonthlyBars, mFxClose) : [];
  } else {
    fxClose = needFx ? alignFxToBars(mainData.bars, fxChart.bars, tf) : [];
    dailyFxClose = needFx ? alignFxToBars(dailyBars, fxDaily.bars, "1d") : [];
  }

  // Compute positiveCount across tf1, tf2, tf3 for the current chart symbol (Classic + Teyit)
  let positiveCount = 0;
  let teyitPositiveCount = 0;
  try {
    const scanTfs = Array.from(new Set([tf1, tf2, tf3]));
    const tfRankMap = new Map();
    await Promise.all(
      scanTfs.map(async (stf) => {
        try {
          const [sData, sFx] = await Promise.all([
            stf === tf ? Promise.resolve(mainData) : fetchChartData(rawSymbol, stf),
            needFx
              ? stf === tf
                ? Promise.resolve(fxChart)
                : fetchFxSeries(cfg.fxSymbol, stf).catch(() => ({ bars: [] }))
              : Promise.resolve({ bars: [] })
          ]);
          const sFxBars = needFx ? (sFx.bars.length ? sFx.bars : fxDaily.bars) : [];
          const sFxTf = sFx.bars.length ? stf : "1d";
          const alignedFx = needFx && sFxBars.length ? alignFxToBars(sData.bars, sFxBars, sFxTf) : [];
          if (convertChartToUsd && !alignedFx.length) {
            tfRankMap.set(stf, { rank: 0, teyitRank: 0 });
            return;
          }
          const sBarsForRank = convertChartToUsd ? convertBarsToUsd(sData.bars, alignedFx) : sData.bars;
          const rank = computeScannerRank(sBarsForRank, alignedFx, effectiveCurrency, effectiveCfg, false);
          const teyitRank = computeScannerRank(sBarsForRank, alignedFx, effectiveCurrency, effectiveCfg, true);
          tfRankMap.set(stf, { rank, teyitRank });
        } catch {
          tfRankMap.set(stf, { rank: 0, teyitRank: 0 });
        }
      })
    );
    for (const stf of [tf1, tf2, tf3]) {
      const pair = tfRankMap.get(stf) ?? { rank: 0, teyitRank: 0 };
      if (pair.rank >= 1 && pair.rank <= 3) positiveCount++;
      if (pair.teyitRank >= 1 && pair.teyitRank <= 3) teyitPositiveCount++;
    }
  } catch {
    positiveCount = 0;
    teyitPositiveCount = 0;
  }

  const result = computeIndicator({
    bars: chartBars,
    fxClose,
    currency: effectiveCurrency,
    baseCurrency,
    convertedToUsd: convertChartToUsd,
    tf,
    symbol,
    dailyBars,
    dailyFxClose,
    weeklyBars,
    monthlyBars,
    indexBars,
    indexFxClose,
    indexSymbolResolved: indexRes.resolvedSymbol || cleanSymbolName(cfg.idx),
    indexFallbackUsed: Boolean(indexRes.fallbackUsed),
    positiveCount,
    teyitPositiveCount,
    config: effectiveCfg
  });

  return sendJson(res, 200, {
    ...result,
    yahooSymbol: mainData.symbol,
    meta: mainData.meta
  });
}

function getPoolByMode(mode, watchlistParam) {
  const m = String(mode || "custom").toLowerCase();
  if (m === "stocks" || m === "bist hisseleri") {
    return { mode: "stocks", pool: BIST_STOCKS };
  }
  if (m === "indices" || m === "bist endeksleri") {
    return { mode: "indices", pool: BIST_INDICES };
  }
  if (watchlistParam == null) {
    return { mode: "custom", pool: DEFAULT_WATCHLIST };
  }
  const customList = Array.from(
    new Set(
      String(watchlistParam)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => cleanSymbolName(s))
        .filter(Boolean)
    )
  );
  return { mode: "custom", pool: customList };
}

async function scoreSymbolTimeframes(symbols, tf1, tf2, tf3, cfg, withConfirmation = false) {
  const uniqueTfs = Array.from(new Set([tf1, tf2, tf3]));
  const needAnyFx = cfg.useUsd || cfg.chartCurrency === "USD";

  // Pre-fetch USDTRY once per unique timeframe (prevents redundant FX calls & Yahoo rate limits)
  const fxByTf = new Map();
  let fxDailyFallback = [];
  if (needAnyFx) {
    await Promise.all([
      ...uniqueTfs.map(async (stf) => {
        try {
          const fxRes = await fetchFxSeries(cfg.fxSymbol, stf);
          fxByTf.set(stf, fxRes.bars || []);
        } catch {
          fxByTf.set(stf, []);
        }
      }),
      ...(cfg.chartCurrency === "USD" && !uniqueTfs.includes("1d")
        ? [
            fetchFxSeries(cfg.fxSymbol, "1d")
              .then((r) => {
                fxDailyFallback = r.bars || [];
              })
              .catch(() => {})
          ]
        : [])
    ]);
    if (cfg.chartCurrency === "USD" && uniqueTfs.includes("1d")) {
      fxDailyFallback = fxByTf.get("1d") || [];
    }
  }

  const tasks = [];
  for (let rowIdx = 0; rowIdx < symbols.length; rowIdx++) {
    const sym = symbols[rowIdx];
    for (const stf of uniqueTfs) {
      tasks.push(async () => {
        try {
          const data = await fetchChartData(sym, stf);
          const currency =
            data.symbol?.endsWith(".IS") || data.meta?.currency === "TRY"
              ? "TRY"
              : getCurrency(sym);
          const rawFxBars = needAnyFx && currency === "TRY" ? fxByTf.get(stf) || [] : [];
          const fxBars = rawFxBars.length ? rawFxBars : needAnyFx && currency === "TRY" ? fxDailyFallback : [];
          const fxSourceTf = rawFxBars.length ? stf : "1d";
          const alignedFx = fxBars.length ? alignFxToBars(data.bars, fxBars, fxSourceTf) : [];
          const symConvertUsd = cfg.chartCurrency === "USD" && currency === "TRY";
          if (symConvertUsd && !alignedFx.length) {
            return { sym, stf, rank: 0, lastClose: null };
          }
          const evalBars = symConvertUsd ? convertBarsToUsd(data.bars, alignedFx) : data.bars;
          const evalCurrency = symConvertUsd ? "USD" : currency;
          const rank = computeScannerRank(evalBars, alignedFx, evalCurrency, cfg, withConfirmation);
          const lastClose = evalBars.length ? evalBars[evalBars.length - 1].close : null;
          return { sym, stf, rank, lastClose };
        } catch {
          return { sym, stf, rank: 0, lastClose: null };
        }
      });
    }
  }

  const results = await runWithConcurrency(tasks, 6);
  const bySymTf = new Map();
  for (const item of results) {
    bySymTf.set(`${item.sym}|${item.stf}`, item);
  }
  return bySymTf;
}

async function handleScannerRequest(searchParams, res) {
  const { mode, pool } = getPoolByMode(searchParams.get("mode"), searchParams.get("watchlist"));
  const defaultPageSize = mode === "custom" ? 12 : 10;
  const pageSize = parseIntParam(searchParams.get("pageSize"), defaultPageSize, 1, 12);
  const totalPages = Math.max(1, Math.ceil(pool.length / pageSize));
  const reqPage = parseIntParam(searchParams.get("page"), 1, 1, 500);
  const actualPage = Math.min(reqPage, totalPages);

  const tf1 = normalizeTimeframe(searchParams.get("tf1") || "15m");
  const tf2 = normalizeTimeframe(searchParams.get("tf2") || "1h");
  const tf3 = normalizeTimeframe(searchParams.get("tf3") || "5h");
  const chartSymbol = cleanSymbolName(searchParams.get("chartSymbol") || "FROTO");
  const cfg = parseConfigFromQuery(searchParams);
  const withConfirmation = searchParams.get("scannerEngine") === "yapi_teyit";

  const symbols = [chartSymbol];
  const startAt = (actualPage - 1) * pageSize;
  for (let j = startAt; j < Math.min(startAt + pageSize, pool.length); j++) {
    const sym = cleanSymbolName(pool[j]);
    if (!symbols.includes(sym)) symbols.push(sym);
  }

  const bySymTf = await scoreSymbolTimeframes(symbols, tf1, tf2, tf3, cfg, withConfirmation);

  let positiveCount = 0;
  const rows = symbols.map((sym, idx) => {
    const d1 = bySymTf.get(`${sym}|${tf1}`) || { rank: 0, lastClose: null };
    const d2 = bySymTf.get(`${sym}|${tf2}`) || { rank: 0, lastClose: null };
    const d3 = bySymTf.get(`${sym}|${tf3}`) || { rank: 0, lastClose: null };
    if (idx === 0) {
      for (const r of [d1.rank, d2.rank, d3.rank]) {
        if (r >= 1 && r <= 3) positiveCount++;
      }
    }
    return {
      symbol: sym,
      isChart: idx === 0,
      lastClose: d1.lastClose ?? d2.lastClose ?? d3.lastClose,
      r1: d1.rank,
      t1: rankText(d1.rank),
      c1: rankColor(d1.rank),
      r2: d2.rank,
      t2: rankText(d2.rank),
      c2: rankColor(d2.rank),
      r3: d3.rank,
      t3: rankText(d3.rank),
      c3: rankColor(d3.rank)
    };
  });

  return sendJson(res, 200, {
    mode,
    page: reqPage,
    actualPage,
    totalPages,
    pageSize,
    tf1,
    tf2,
    tf3,
    chartSymbol,
    chartCurrency: cfg.chartCurrency,
    scannerEngine: withConfirmation ? "yapi_teyit" : "yapi_usd",
    positiveCount,
    rows
  });
}

async function handleOpportunityBatchRequest(searchParams, res) {
  const rawSymbols = searchParams.get("symbols") || "";
  const symbols = Array.from(
    new Set(
      rawSymbols
        .split(",")
        .map((s) => cleanSymbolName(s))
        .filter(Boolean)
    )
  ).slice(0, 15);

  const tf1 = normalizeTimeframe(searchParams.get("tf1") || "15m");
  const tf2 = normalizeTimeframe(searchParams.get("tf2") || "1h");
  const tf3 = normalizeTimeframe(searchParams.get("tf3") || "4h");
  const cfg = parseConfigFromQuery(searchParams);
  const withConfirmation = searchParams.get("scannerEngine") === "yapi_teyit";

  if (symbols.length === 0) {
    return sendJson(res, 200, {
      tf1,
      tf2,
      tf3,
      chartCurrency: cfg.chartCurrency,
      scannerEngine: withConfirmation ? "yapi_teyit" : "yapi_usd",
      rows: []
    });
  }

  const bySymTf = await scoreSymbolTimeframes(symbols, tf1, tf2, tf3, cfg, withConfirmation);
  const rows = symbols.map((sym) => {
    const d1 = bySymTf.get(`${sym}|${tf1}`) || { rank: 0, lastClose: null };
    const d2 = bySymTf.get(`${sym}|${tf2}`) || { rank: 0, lastClose: null };
    const d3 = bySymTf.get(`${sym}|${tf3}`) || { rank: 0, lastClose: null };
    const ranks = [d1.rank, d2.rank, d3.rank];
    const bullCount = ranks.filter((x) => x >= 1 && x <= 3).length;
    const bearCount = ranks.filter((x) => x <= -1 && x >= -3).length;
    const scoreSum = ranks.reduce((acc, x) => acc + (x === 4 || x === 5 ? 0 : x), 0);

    let group = "neutral";
    if (bullCount === 3) {
      group = "all_al";
    } else if (bearCount === 3) {
      group = "all_sat";
    } else if (bullCount > bearCount || (bullCount > 0 && bullCount === bearCount && scoreSum > 0)) {
      group = "al";
    } else if (bearCount > bullCount || (bearCount > 0 && bearCount === bullCount && scoreSum <= 0)) {
      group = "sat";
    }

    return {
      symbol: sym,
      lastClose: d1.lastClose ?? d2.lastClose ?? d3.lastClose,
      r1: d1.rank,
      t1: rankText(d1.rank),
      c1: rankColor(d1.rank),
      r2: d2.rank,
      t2: rankText(d2.rank),
      c2: rankColor(d2.rank),
      r3: d3.rank,
      t3: rankText(d3.rank),
      c3: rankColor(d3.rank),
      bullCount,
      bearCount,
      scoreSum,
      group
    };
  });

  return sendJson(res, 200, {
    tf1,
    tf2,
    tf3,
    chartCurrency: cfg.chartCurrency,
    scannerEngine: withConfirmation ? "yapi_teyit" : "yapi_usd",
    rows
  });
}

function readJsonBody(req, maxBytes = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error("İstek gövdesi 5 MB sınırını aştı"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf-8");
        resolve(JSON.parse(text || "{}"));
      } catch (err) {
        reject(new Error(`Geçersiz JSON: ${err.message}`));
      }
    });
    req.on("error", reject);
  });
}

const DRAWING_BUCKET_KEYS = ["trendlines", "hlines", "rects", "fibs", "positions", "brushes", "texts"];

function countDrawingsInPayload(obj) {
  const map = obj?.drawingsBySymbol;
  if (!map || typeof map !== "object") return 0;
  let total = 0;
  for (const sym of Object.keys(map)) {
    const bucket = map[sym];
    if (!bucket || typeof bucket !== "object") continue;
    for (const key of DRAWING_BUCKET_KEYS) {
      if (Array.isArray(bucket[key])) total += bucket[key].length;
    }
  }
  return total;
}

async function handleGetStorage(res) {
  for (const filePath of [STORAGE_FILE, STORAGE_BACKUP_FILE]) {
    try {
      const raw = await fs.readFile(filePath, "utf-8");
      return sendJson(res, 200, { exists: true, data: JSON.parse(raw) });
    } catch (err) {
      if (err?.code === "ENOENT" || err instanceof SyntaxError) continue;
      throw err;
    }
  }
  return sendJson(res, 200, { exists: false, data: null });
}

async function handlePostStorage(req, res) {
  const payload = await readJsonBody(req);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return sendJson(res, 400, { error: "Geçersiz kayıt nesnesi" });
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  const savedAt = new Date().toISOString();
  const out = { ...payload, savedAt };
  const tmpFile = `${STORAGE_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(out, null, 2), "utf-8");
  try {
    const prevRaw = await fs.readFile(STORAGE_FILE, "utf-8");
    const prevParsed = JSON.parse(prevRaw);
    if (countDrawingsInPayload(prevParsed) > 0) {
      await fs.copyFile(STORAGE_FILE, STORAGE_BACKUP_FILE).catch(() => {});
    }
  } catch {
    // ignore missing or corrupt prior file
  }
  await fs.rename(tmpFile, STORAGE_FILE);
  return sendJson(res, 200, { ok: true, savedAt });
}

async function serveStatic(pathname, res) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const resolved = path.resolve(PUBLIC_DIR, `.${safePath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  try {
    const content = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const { pathname, searchParams } = reqUrl;

    if (pathname === "/api/health") {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
    }
    if (pathname === "/api/symbols") {
      return sendJson(res, 200, {
        defaultWatchlist: DEFAULT_WATCHLIST,
        stocks: BIST_STOCKS,
        bist30: BIST_30,
        bist100: BIST_100,
        indices: BIST_INDICES
      });
    }
    if (pathname === "/api/storage") {
      if (req.method === "GET") return await handleGetStorage(res);
      if (req.method === "POST") return await handlePostStorage(req, res);
      return sendJson(res, 405, { error: "Method not allowed" });
    }
    if (pathname === "/api/chart") {
      return await handleChartRequest(searchParams, res);
    }
    if (pathname === "/api/scanner") {
      return await handleScannerRequest(searchParams, res);
    }
    if (pathname === "/api/opportunity-batch") {
      return await handleOpportunityBatchRequest(searchParams, res);
    }

    return await serveStatic(pathname, res);
  } catch (err) {
    console.error("Server error:", err);
    return sendJson(res, 500, { error: err?.message || "Sunucu hatası" });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`BIST Yapı + USD sunucusu hazır: http://localhost:${PORT}`);
});
