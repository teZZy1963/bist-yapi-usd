/* global LightweightCharts, PineRuntime */

const STORAGE_KEY = "bist_yapi_usd_state_v3";
const DRAWINGS_STORAGE_KEY = "bist_yapi_usd_drawings_v2";
const DRAWINGS_BACKUP_KEY = "bist_yapi_usd_drawings_backup_v1";
const DRAWINGS_TS_KEY = "bist_yapi_usd_drawings_ts_v1";
const PINESCRIPTS_STORAGE_KEY = "bist_yapi_usd_pinescripts_v1";
const DRAWING_BUCKETS = ["trendlines", "hlines", "rects", "fibs", "positions", "brushes", "texts"];
let drawingsUpdatedAt = (() => {
  try {
    return Number(localStorage.getItem(DRAWINGS_TS_KEY)) || 0;
  } catch {
    return 0;
  }
})();

const DEFAULT_THEME = {
  bgColor: "#131722",
  gridColor: "#1f2430",
  upColor: "#26a69a",
  downColor: "#ef5350",
  lineColor: "#2962ff",
  sigBuyColor: "#269764",
  sigWarnColor: "#8739a4",
  sigSellColor: "#d84352",
  sigNeutralColor: "#73808c"
};

const THEME_PRESETS = {
  "tv-dark": {
    bgColor: "#131722",
    gridColor: "#1f2430",
    upColor: "#26a69a",
    downColor: "#ef5350",
    lineColor: "#2962ff"
  },
  amoled: {
    bgColor: "#000000",
    gridColor: "#14171f",
    upColor: "#00e676",
    downColor: "#ff1744",
    lineColor: "#3b82f6"
  },
  light: {
    bgColor: "#ffffff",
    gridColor: "#edf0f5",
    upColor: "#089981",
    downColor: "#f23645",
    lineColor: "#2962ff"
  }
};

const DEFAULT_STATE = {
  symbol: "FROTO",
  tf: "1h",
  chartType: "candles",
  candleColorMode: "ohlc",
  // Visibility flags
  yapiUsdEnabled: true,
  yapiUsdName: "Yapı + USD",
  yapiTeyitEnabled: true,
  yapiTeyitName: "Yapı Teyit • Fisher & Bulut",
  teyitConfirmMode: "Dengeli",
  teyitFisherLen: 10,
  teyitDrawCloud: true,
  teyitShowSignals: true,
  teyitPaintBars: false,
  teyitShowPlan: true,
  teyitShowPanel: true,
  chartCurrency: "TRY",
  useUsd: true,
  baseLines: true,
  longLines: false,
  showSignals: true,
  paintBars: false,
  showStruct: true,
  showOb: true,
  showGap: false,
  showLiq: false,
  showPink: false,
  showSwings: false,
  showPotential: false,
  showSupport: false,
  showPlan: true,
  dailyRefs: false,
  weeklyRefs: false,
  showVolume: true,
  showPanel: true,
  showUserDrawings: true,
  showSidebar: true,
  scanSplit: true,
  logScale: false,
  autoScale: true,
  // Drawing tool style
  drawColor: "#2962ff",
  drawWidth: 2.5,
  drawLineStyle: "solid",
  magnetMode: false,
  // Theme colors
  ...DEFAULT_THEME,
  // Numeric / engine parameters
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
  // Scanner settings
  listMode: "custom",
  listPage: 1,
  scanEngine: "auto",
  tf1: "15m",
  tf2: "1h",
  tf3: "4h",
  watchlist: [
    "FROTO", "ASTOR", "THYAO", "ASELS", "BIMAS", "SISE",
    "TUPRS", "TOASO", "GUBRF", "AKBNK", "KCHOL", "GARAN"
  ],
  autoRefresh: false
};

const TF_OPTIONS = [
  { value: "5m", label: "5d", longLabel: "5 dk" },
  { value: "15m", label: "15d", longLabel: "15 dk" },
  { value: "30m", label: "30d", longLabel: "30 dk" },
  { value: "1h", label: "1s", longLabel: "1 sa" },
  { value: "4h", label: "4s", longLabel: "4 sa" },
  { value: "5h", label: "5s", longLabel: "5 sa" },
  { value: "1d", label: "1G", longLabel: "Günlük" },
  { value: "1wk", label: "1H", longLabel: "Haftalık" },
  { value: "1mo", label: "1A", longLabel: "Aylık" }
];

const INDICATOR_TOGGLES = [
  { key: "yapiUsdEnabled", label: "Yapı + USD (Ana İndikatör)" },
  { key: "yapiTeyitEnabled", label: "Yapı Teyit • Fisher & Bulut" },
  { key: "baseLines", label: "Takip 1-3 (EMA 5 / 14 / 34)" },
  { key: "longLines", label: "Takip 4-5 (EMA 89 / 200)" },
  { key: "teyitDrawCloud", label: "Ichimoku Teyit Bulutu (9 / 26 / 52)" },
  { key: "showSignals", label: "Sinyal Etiketleri & Mum Boyama" },
  { key: "showStruct", label: "CAT ve Yapı Kırılımları" },
  { key: "showOb", label: "Alış Emir Blokları" },
  { key: "showGap", label: "Fiyat Boşlukları (FVG / iFVG)" },
  { key: "showLiq", label: "Likidite Çizgileri ve X Süpürme" },
  { key: "showPink", label: "Pembe Noktalar (Tepeler)" },
  { key: "showSwings", label: "Tepe/Dip Sınıfları ve Zikzak" },
  { key: "showPotential", label: "Potansiyel Tepe ve Dip" },
  { key: "showSupport", label: "Haftalık / Aylık Ana Destekler" },
  { key: "showPlan", label: "İşlem Planı (Giriş / Stop / Hedef)" },
  { key: "dailyRefs", label: "Günlük EMA Seti (13-500)" },
  { key: "weeklyRefs", label: "Haftalık EMA Seti (34-144)" },
  { key: "showVolume", label: "Hacim (Volume)" },
  { key: "showPanel", label: "Trend ve Hazırlık Paneli" },
  { key: "showUserDrawings", label: "Kendi Çizimlerim (Göster / Gizle)" }
];

const SERVER_AFFECTING_KEYS = new Set([
  "chartCurrency", "useUsd", "fxSymbol", "n1", "n2", "n3", "n4", "n5",
  "swing", "catWindow", "zoneCap", "obCount", "fvgCount", "ifvgCount",
  "idx", "qualifiedOnly", "stopLen", "stopPct", "capital", "riskPct",
  "teyitConfirmMode", "teyitFisherLen"
]);

let suppressDiskSave = false;
let diskSaveTimer = null;

function uid(prefix = "d") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeWatchlistSymbol(raw) {
  let s = String(raw || "").trim().toUpperCase();
  if (!s) return "";
  if (s.includes(":")) {
    const [, ticker] = s.split(":", 2);
    s = (ticker || "").trim();
  }
  return s.replace(/\.IS$/i, "").replace(/=X$/i, "");
}

function normalizeWatchlist(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  const seen = new Set();
  for (const item of arr) {
    const clean = normalizeWatchlistSymbol(item);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function normalizeDrawingsMap(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const sym of Object.keys(raw)) {
    const bucket = raw[sym] || {};
    out[sym] = {
      trendlines: (bucket.trendlines || []).map((d) => ({ id: d.id || uid("tl"), color: d.color || "#2962ff", width: d.width || 2, lineStyle: d.lineStyle || "solid", locked: Boolean(d.locked), ...d })),
      hlines: (bucket.hlines || []).map((d) => ({ id: d.id || uid("hl"), color: d.color || "#2962ff", width: d.width || 2, lineStyle: d.lineStyle || "solid", locked: Boolean(d.locked), ...d })),
      rects: (bucket.rects || []).map((d) => ({ id: d.id || uid("rc"), color: d.color || "#2962ff", width: d.width || 1.5, lineStyle: d.lineStyle || "solid", locked: Boolean(d.locked), ...d })),
      fibs: (bucket.fibs || []).map((d) => ({ id: d.id || uid("fb"), color: d.color || "#2962ff", width: d.width || 1.5, lineStyle: d.lineStyle || "solid", locked: Boolean(d.locked), ...d })),
      positions: (bucket.positions || []).map((d) => ({ id: d.id || uid("pos"), color: d.color || "#2962ff", width: d.width || 1.5, lineStyle: d.lineStyle || "solid", locked: Boolean(d.locked), ...d })),
      brushes: (bucket.brushes || []).map((d) => ({ id: d.id || uid("br"), color: d.color || "#2962ff", width: d.width || 2.5, lineStyle: d.lineStyle || "solid", locked: Boolean(d.locked), ...d })),
      texts: (bucket.texts || []).map((d) => ({ id: d.id || uid("tx"), color: d.color || "#e2e8f0", width: d.width || 2, lineStyle: d.lineStyle || "solid", locked: Boolean(d.locked), ...d }))
    };
  }
  return out;
}

function countSymbolDrawings(sym, map = drawingsBySymbol) {
  const bucket = map?.[sym];
  if (!bucket) return 0;
  let n = 0;
  for (const k of DRAWING_BUCKETS) {
    if (Array.isArray(bucket[k])) n += bucket[k].length;
  }
  return n;
}

function countAllDrawings(map = drawingsBySymbol) {
  if (!map || typeof map !== "object") return 0;
  let n = 0;
  for (const sym of Object.keys(map)) {
    n += countSymbolDrawings(sym, map);
  }
  return n;
}

function mergeDrawingsMaps(primaryMap, secondaryMap) {
  const pNorm = normalizeDrawingsMap(primaryMap);
  const sNorm = normalizeDrawingsMap(secondaryMap);
  const syms = new Set([...Object.keys(pNorm), ...Object.keys(sNorm)]);
  const merged = {};
  for (const sym of syms) {
    const pB = pNorm[sym] || {};
    const sB = sNorm[sym] || {};
    merged[sym] = {};
    for (const k of DRAWING_BUCKETS) {
      const outArr = [];
      const seen = new Set();
      for (const d of pB[k] || []) {
        if (d && d.id && !seen.has(d.id)) {
          seen.add(d.id);
          outArr.push(d);
        } else if (d && !d.id) {
          outArr.push(d);
        }
      }
      for (const d of sB[k] || []) {
        if (d && d.id && !seen.has(d.id)) {
          seen.add(d.id);
          outArr.push(d);
        } else if (d && !d.id) {
          outArr.push(d);
        }
      }
      merged[sym][k] = outArr;
    }
  }
  return merged;
}

function buildDiskStoragePayload() {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    drawingsUpdatedAt,
    state,
    drawingsBySymbol,
    customScripts
  };
}

function setDiskStatus(text, kind = "") {
  if (!dom?.diskSaveStatus) return;
  dom.diskSaveStatus.textContent = text;
  dom.diskSaveStatus.className = kind ? `save-status-tag ${kind}` : "save-status-tag";
}

async function saveToDiskNow() {
  try {
    setDiskStatus("💾 Kaydediliyor...");
    const res = await fetch("/api/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildDiskStoragePayload())
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const hm = new Date().toLocaleTimeString("tr-TR", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit"
    });
    setDiskStatus(`💾 Kaydedildi ${hm}`, "ok");
  } catch {
    setDiskStatus("⚠ Yerel kayıt", "err");
  }
}

function scheduleDiskSave(delayMs = 500) {
  if (suppressDiskSave) return;
  if (diskSaveTimer) clearTimeout(diskSaveTimer);
  diskSaveTimer = setTimeout(() => {
    diskSaveTimer = null;
    saveToDiskNow();
  }, delayMs);
}

function flushDiskSaveBeacon() {
  if (suppressDiskSave || diskSaveTimer == null) return;
  clearTimeout(diskSaveTimer);
  diskSaveTimer = null;
  try {
    const json = JSON.stringify(buildDiskStoragePayload());
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const ok = navigator.sendBeacon("/api/storage", new Blob([json], { type: "application/json" }));
      if (ok) return;
    }
    fetch("/api/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: json,
      keepalive: true
    }).catch(() => {});
  } catch {
    // ignore unload errors
  }
}

function loadState() {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem("bist_yapi_usd_state_v2") ||
      localStorage.getItem("bist_yapi_usd_state_v1");
    if (!raw) return { ...DEFAULT_STATE, watchlist: [...DEFAULT_STATE.watchlist] };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      watchlist: Array.isArray(parsed.watchlist)
        ? normalizeWatchlist(parsed.watchlist)
        : [...DEFAULT_STATE.watchlist]
    };
  } catch {
    return { ...DEFAULT_STATE, watchlist: [...DEFAULT_STATE.watchlist] };
  }
}

function saveState(st) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {
    // ignore storage errors
  }
  scheduleDiskSave();
}

function loadAllDrawings() {
  try {
    const candidates = [
      localStorage.getItem(DRAWINGS_STORAGE_KEY),
      localStorage.getItem("bist_yapi_usd_drawings_v1"),
      localStorage.getItem(DRAWINGS_BACKUP_KEY)
    ];
    for (const raw of candidates) {
      if (!raw) continue;
      const norm = normalizeDrawingsMap(JSON.parse(raw));
      if (countAllDrawings(norm) > 0) return norm;
    }
    if (candidates[0]) return normalizeDrawingsMap(JSON.parse(candidates[0]));
  } catch {
    try {
      const bak = localStorage.getItem(DRAWINGS_BACKUP_KEY);
      if (bak) return normalizeDrawingsMap(JSON.parse(bak));
    } catch {
      // ignore
    }
  }
  return {};
}

function saveAllDrawings(map, opts = {}) {
  const now = opts.preserveTs ? drawingsUpdatedAt : Date.now();
  drawingsUpdatedAt = now;
  try {
    const serialized = JSON.stringify(map);
    localStorage.setItem(DRAWINGS_STORAGE_KEY, serialized);
    localStorage.setItem(DRAWINGS_TS_KEY, String(drawingsUpdatedAt));
    if (countAllDrawings(map) > 0) {
      localStorage.setItem(DRAWINGS_BACKUP_KEY, serialized);
    }
  } catch {
    // ignore
  }
  if (typeof syncDrawingsVisibilityUi === "function") syncDrawingsVisibilityUi();
  scheduleDiskSave(opts.delayMs ?? 150);
}

function loadPineScripts() {
  try {
    const raw = localStorage.getItem(PINESCRIPTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function savePineScripts(list) {
  try {
    localStorage.setItem(PINESCRIPTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
  scheduleDiskSave();
}

let state = loadState();
let drawingsBySymbol = loadAllDrawings();
let customScripts = loadPineScripts();
let activeEditScriptId = customScripts[0]?.id || null;

let catalog = { stocks: [], bist30: [], bist100: [], indices: [], defaultWatchlist: DEFAULT_STATE.watchlist };
let fullChartData = null;
let currentChartData = null;
let currentScannerData = null;
let timeToIndexMap = new Map();
let fullTimeToIndexMap = new Map();
let timelineProfile = null;
let autoRefreshTimer = null;
let hasOverlaySyncPrimitive = false;
let isDrawingOverlay = false;
let overlayRafId = null;
let overlayDrawnThisFrame = false;
let lastCanvasW = 0;
let lastCanvasH = 0;
let lastCanvasCssW = 0;
let lastCanvasCssH = 0;
let lastChartResizeW = 0;
let lastChartResizeH = 0;
let lastBrushPx = null;

// Interactive drawing state
const FIB_LEVELS = [
  { r: 0, col: "#787b86" },
  { r: 0.236, col: "#f44336" },
  { r: 0.382, col: "#ff9800" },
  { r: 0.5, col: "#4caf50" },
  { r: 0.618, col: "#00bcd4" },
  { r: 0.786, col: "#2196f3" },
  { r: 1, col: "#787b86" },
  { r: 1.618, col: "#ab47bc" }
];

let activeTool = "crosshair";
let draftPoint = null;
let draftPoints = [];
let hoverPoint = null;
let finishedRuler = null;
let brushDraftPoints = null;
let isBrushing = false;
let selectedDrawing = null; // { type: "trendlines"|"hlines"|"rects"|"fibs"|"positions"|"brushes"|"texts", id }
let hoveredDrawing = null;
let pendingTextAnchor = null;
let editingTextId = null;
let editingHlineId = null;
let pointerDownPos = null;
let dragState = null;
let justFinishedDrag = false;
let shiftKeyDown = false;
let ctrlKeyDown = false;
let activeSnapBadge = null;
const drawUndoStack = [];
const drawRedoStack = [];

// Bar Replay state
const replayState = {
  mode: "off", // "off" | "picking" | "active"
  cutIdx: null,
  playing: false,
  speed: 1,
  timer: null,
  hoverIdx: null
};

// Backtest & Opportunity Scanner state
let activeBacktestMode = "signalMode";
const oppState = {
  running: false,
  abortCtrl: null,
  filter: "all",
  rows: [],
  total: 0,
  done: 0,
  modeLabel: "",
  currency: "TRY"
};

// Modal state
let modalCat = "all";
let modalFocusIdx = 0;
let modalItems = [];
let watchlistScannerRefreshTimer = null;

// Main Chart & Series references
let chart = null;
let candleSeries = null;
let lineMainSeries = null;
let areaMainSeries = null;
let barMainSeries = null;
let volumeSeries = null;
let sFast = null;
let sMid = null;
let sSlow = null;
let sLong4 = null;
let sFloor5 = null;
let sPotHi = null;
let sPotLo = null;
let sWLo = null;
let sWHi = null;
let sWKey = null;
let sMKey = null;
let sEntry = null;
let sStop = null;
let sTarget = null;
let sDayRefs = {};
let sWeekRefs = {};
let sCloudA = null;
let sCloudB = null;
let sTeyitEntry = null;
let sTeyitStop = null;
let sTeyitTarget = null;

// Custom Pine Script Series & Oscillator Sub-Pane
let oscChart = null;
let isSyncingRange = false;
let customMainSeries = [];
let customMainPriceLines = [];
let customOscSeries = [];
let customMarkers = [];
let customScriptResults = new Map();
let lastLegendBarIdx = null;
let editingCustomSettingsId = null;
let renamingIndicatorId = null;
let activeBacktestSource = "auto";
let lastRenderedSymbol = null;
let lastRenderedCurrency = null;
let pendingTfViewport = null;
let autoScaleSyncTimer = null;
const populatedSeries = new WeakSet();

const dom = {
  symbolTrigger: document.getElementById("symbol-trigger"),
  triggerSymbolText: document.getElementById("trigger-symbol-text"),
  symbolStarBtn: document.getElementById("symbol-star-btn"),
  chartCurrencyGroup: document.getElementById("chart-currency-group"),
  tfGroup: document.getElementById("tf-group"),
  chartTypeGroup: document.getElementById("chart-type-group"),
  indicatorsBtn: document.getElementById("indicators-btn"),
  indicatorsMenu: document.getElementById("indicators-menu"),
  indicatorsList: document.getElementById("indicators-list"),
  quickPineList: document.getElementById("quick-pine-list"),
  popoverOpenPineBtn: document.getElementById("popover-open-pine-btn"),
  usdPillBtn: document.getElementById("usd-pill-btn"),
  themeBtn: document.getElementById("theme-btn"),
  themePopover: document.getElementById("theme-popover"),
  candleModeGroup: document.getElementById("candle-mode-group"),
  themeResetBtn: document.getElementById("theme-reset-btn"),
  pineToggleBtn: document.getElementById("pine-toggle-btn"),
  replayBtn: document.getElementById("replay-btn"),
  backtestBtn: document.getElementById("backtest-btn"),
  bottomPineBtn: document.getElementById("bottom-pine-btn"),
  bottomBacktestBtn: document.getElementById("bottom-backtest-btn"),
  diskSaveStatus: document.getElementById("disk-save-status"),
  headerFxBadge: document.getElementById("header-fx-badge"),
  autoRefreshBtn: document.getElementById("auto-refresh-btn"),
  refreshBtn: document.getElementById("refresh-btn"),
  settingsBtn: document.getElementById("settings-btn"),
  screenshotBtn: document.getElementById("screenshot-btn"),
  toggleSidebarBtn: document.getElementById("toggle-sidebar-btn"),
  leftRail: document.getElementById("left-rail"),
  toggleDrawingsBtn: document.getElementById("toggle-drawings-btn"),
  clearDrawingsBtn: document.getElementById("clear-drawings-btn"),
  magnetBtn: document.getElementById("magnet-btn"),
  undoDrawBtn: document.getElementById("undo-draw-btn"),
  fitViewBtn: document.getElementById("fit-view-btn"),
  chartWrap: document.getElementById("chart-wrap"),
  chartEl: document.getElementById("chart"),
  canvas: document.getElementById("overlay-canvas"),
  legendRow1: document.getElementById("legend-row-1"),
  legendRow2: document.getElementById("legend-row-2"),
  legendRowCustom: document.getElementById("legend-row-custom"),
  drawToolbar: document.getElementById("draw-toolbar"),
  drawSwatches: document.getElementById("draw-swatches"),
  drawWidths: document.getElementById("draw-widths"),
  drawStyles: document.getElementById("draw-styles"),
  editSelectedBtn: document.getElementById("edit-selected-btn"),
  cloneSelectedBtn: document.getElementById("clone-selected-btn"),
  lockSelectedBtn: document.getElementById("lock-selected-btn"),
  deleteSelectedBtn: document.getElementById("delete-selected-btn"),
  textInputFloat: document.getElementById("text-input-float"),
  textInputBox: document.getElementById("text-input-box"),
  drawHint: document.getElementById("draw-hint"),
  loadingOverlay: document.getElementById("loading-overlay"),
  loadingText: document.getElementById("loading-text"),
  errorBanner: document.getElementById("error-banner"),
  replayBar: document.getElementById("replay-bar"),
  replayRepickBtn: document.getElementById("replay-repick-btn"),
  replayPrevBtn: document.getElementById("replay-prev-btn"),
  replayPlayBtn: document.getElementById("replay-play-btn"),
  replayNextBtn: document.getElementById("replay-next-btn"),
  replaySpeed: document.getElementById("replay-speed"),
  replayInfo: document.getElementById("replay-info"),
  replayExitBtn: document.getElementById("replay-exit-btn"),
  panelWidget: document.getElementById("panel-widget"),
  panelTbody: document.getElementById("panel-tbody"),
  oscWrap: document.getElementById("osc-wrap"),
  oscChartEl: document.getElementById("osc-chart"),
  oscLegend: document.getElementById("osc-legend"),
  pineDrawer: document.getElementById("pine-drawer"),
  pineScriptsChips: document.getElementById("pine-scripts-chips"),
  pineTemplateSelect: document.getElementById("pine-template-select"),
  pineNewBtn: document.getElementById("pine-new-btn"),
  pineApplyBtn: document.getElementById("pine-apply-btn"),
  pineCloseBtn: document.getElementById("pine-close-btn"),
  pineCodeInput: document.getElementById("pine-code-input"),
  pineStatusBar: document.getElementById("pine-status-bar"),
  rangeGroup: document.getElementById("range-group"),
  istanbulClock: document.getElementById("istanbul-clock"),
  scaleLogBtn: document.getElementById("scale-log-btn"),
  scaleAutoBtn: document.getElementById("scale-auto-btn"),
  rightSidebar: document.getElementById("right-sidebar"),
  tabScanner: document.getElementById("tab-scanner"),
  tabWatchlist: document.getElementById("tab-watchlist"),
  tabOpportunity: document.getElementById("tab-opportunity"),
  tabList: document.getElementById("tab-list"),
  watchlistTabCount: document.getElementById("watchlist-tab-count"),
  watchlistAddInput: document.getElementById("watchlist-add-input"),
  watchlistAddBtn: document.getElementById("watchlist-add-btn"),
  watchlistSuggestBox: document.getElementById("watchlist-suggest-box"),
  watchlistSummaryText: document.getElementById("watchlist-summary-text"),
  watchlistScanBtn: document.getElementById("watchlist-scan-btn"),
  watchlistClearBtn: document.getElementById("watchlist-clear-btn"),
  sidebarWatchlistItems: document.getElementById("sidebar-watchlist-items"),
  symModalWlCount: document.getElementById("sym-modal-wl-count"),
  oppScan30: document.getElementById("opp-scan-30"),
  oppScan100: document.getElementById("opp-scan-100"),
  oppScanStop: document.getElementById("opp-scan-stop"),
  oppTfInfo: document.getElementById("opp-tf-info"),
  oppProgressWrap: document.getElementById("opp-progress-wrap"),
  oppProgressFill: document.getElementById("opp-progress-fill"),
  oppProgressText: document.getElementById("opp-progress-text"),
  oppFilters: document.getElementById("opp-filters"),
  oppTbody: document.getElementById("opp-tbody"),
  scanMode: document.getElementById("scan-mode"),
  scanSplitBtn: document.getElementById("scan-split-btn"),
  scanPrev: document.getElementById("scan-prev"),
  scanNext: document.getElementById("scan-next"),
  scanPageLabel: document.getElementById("scan-page-label"),
  scanRefresh: document.getElementById("scan-refresh"),
  scanTf1: document.getElementById("scan-tf1"),
  scanTf2: document.getElementById("scan-tf2"),
  scanTf3: document.getElementById("scan-tf3"),
  scanEngine: document.getElementById("scan-engine"),
  scannerSplitWrap: document.getElementById("scanner-split-wrap"),
  scannerUnifiedWrap: document.getElementById("scanner-unified-wrap"),
  satCount: document.getElementById("sat-count"),
  alCount: document.getElementById("al-count"),
  neutralCount: document.getElementById("neutral-count"),
  scannerSatTbody: document.getElementById("scanner-sat-tbody"),
  scannerAlTbody: document.getElementById("scanner-al-tbody"),
  scannerNeutralSection: document.getElementById("scanner-neutral-section"),
  scannerNeutralTbody: document.getElementById("scanner-neutral-tbody"),
  scanCol0: document.getElementById("scan-col-0"),
  scannerTbody: document.getElementById("scanner-tbody"),
  sumSignalBadge: document.getElementById("sum-signal-badge"),
  summaryBody: document.getElementById("summary-body"),
  sidebarListSearch: document.getElementById("sidebar-list-search"),
  sidebarBistList: document.getElementById("sidebar-bist-list"),
  symbolModal: document.getElementById("symbol-modal"),
  symbolModalInput: document.getElementById("symbol-modal-input"),
  symbolModalClose: document.getElementById("symbol-modal-close"),
  symbolModalTabs: document.getElementById("symbol-modal-tabs"),
  symbolModalResults: document.getElementById("symbol-modal-results"),
  settingsModal: document.getElementById("settings-modal"),
  settingsClose: document.getElementById("settings-close"),
  settingsSave: document.getElementById("settings-save"),
  settingsReset: document.getElementById("settings-reset"),
  backupExportBtn: document.getElementById("backup-export-btn"),
  backupImportBtn: document.getElementById("backup-import-btn"),
  backupImportFile: document.getElementById("backup-import-file"),
  backtestModal: document.getElementById("backtest-modal"),
  btSubtitle: document.getElementById("bt-subtitle"),
  btClose: document.getElementById("bt-close"),
  btIndicatorTabs: document.getElementById("bt-indicator-tabs"),
  btModeTabs: document.getElementById("bt-mode-tabs"),
  btRuleBadge: document.getElementById("bt-rule-badge"),
  btKpiGrid: document.getElementById("bt-kpi-grid"),
  btEquityCanvas: document.getElementById("bt-equity-canvas"),
  btTradesTbody: document.getElementById("bt-trades-tbody"),
  indSettingsModal: document.getElementById("ind-settings-modal"),
  indSetTitle: document.getElementById("ind-set-title"),
  indSetClose: document.getElementById("ind-set-close"),
  indSetNameInput: document.getElementById("ind-set-name-input"),
  indSetInputsSection: document.getElementById("ind-set-inputs-section"),
  indSetInputsList: document.getElementById("ind-set-inputs-list"),
  indSetStyleSection: document.getElementById("ind-set-style-section"),
  indSetStyleList: document.getElementById("ind-set-style-list"),
  indSetCodeBtn: document.getElementById("ind-set-code-btn"),
  indSetResetBtn: document.getElementById("ind-set-reset-btn"),
  indSetDoneBtn: document.getElementById("ind-set-done-btn"),
  teyitSettingsModal: document.getElementById("teyit-settings-modal"),
  teyitSetTitle: document.getElementById("teyit-set-title"),
  teyitSetClose: document.getElementById("teyit-set-close"),
  teyitSetReset: document.getElementById("teyit-set-reset"),
  teyitSetSave: document.getElementById("teyit-set-save"),
  renameIndModal: document.getElementById("rename-ind-modal"),
  renameIndTitle: document.getElementById("rename-ind-title"),
  renameIndClose: document.getElementById("rename-ind-close"),
  renameIndInput: document.getElementById("rename-ind-input"),
  renameIndDefault: document.getElementById("rename-ind-default"),
  renameIndCancel: document.getElementById("rename-ind-cancel"),
  renameIndSave: document.getElementById("rename-ind-save")
};

function tfLabel(tf, longForm = false) {
  const f = TF_OPTIONS.find((o) => o.value === tf);
  if (!f) return tf;
  return longForm ? f.longLabel : f.label;
}

function fmtPrice(v, currency = currentChartData?.currency) {
  if (v == null || !Number.isFinite(v)) return "—";
  if (currency === "USD") {
    const abs = Math.abs(v);
    const dec = abs < 1 ? 4 : abs < 10 ? 3 : 2;
    return `$${v.toFixed(dec)}`;
  }
  return v.toFixed(2);
}

function fmtPriceDiff(diff, currency = currentChartData?.currency) {
  if (diff == null || !Number.isFinite(diff)) return "—";
  const sign = diff >= 0 ? "+" : "-";
  const abs = Math.abs(diff);
  if (currency === "USD") {
    const dec = abs < 1 ? 4 : abs < 10 ? 3 : 2;
    return `${sign}$${abs.toFixed(dec)}`;
  }
  return `${diff >= 0 ? "+" : ""}${diff.toFixed(2)}`;
}

function fmtPricePlain(v, currency = currentChartData?.currency) {
  if (v == null || !Number.isFinite(v)) return "";
  if (currency === "USD") {
    const abs = Math.abs(v);
    const dec = abs < 1 ? 4 : abs < 10 ? 3 : 2;
    return String(Number(v.toFixed(dec)));
  }
  return String(Number(v.toFixed(2)));
}

function fmtIstanbulDateTime(unixSec) {
  if (!Number.isFinite(unixSec)) return "—";
  return new Date(unixSec * 1000).toLocaleString("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function isLightHex(hex) {
  if (!hex || !hex.startsWith("#")) return false;
  const clean = hex.slice(1);
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55;
}

function hexToRgba(hex, alpha) {
  const clean = (hex || "#2962ff").replace("#", "");
  if (clean.length !== 6) return `rgba(41, 98, 255, ${alpha})`;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getActiveDrawingKey(data = currentChartData) {
  const sym = data?.symbol || state.symbol;
  const isConvertedUsd = data ? Boolean(data.convertedToUsd) : state.chartCurrency === "USD";
  return isConvertedUsd ? `${sym}:USD` : sym;
}

function getSymbolDrawings(sym = getActiveDrawingKey()) {
  if (!drawingsBySymbol[sym]) {
    drawingsBySymbol[sym] = { trendlines: [], hlines: [], rects: [], fibs: [], positions: [], brushes: [], texts: [] };
  }
  const b = drawingsBySymbol[sym];
  if (!b.fibs) b.fibs = [];
  if (!b.positions) b.positions = [];
  if (!b.brushes) b.brushes = [];
  if (!b.texts) b.texts = [];
  return b;
}

function activeMainSeries() {
  switch (state.chartType) {
    case "line": return lineMainSeries;
    case "area": return areaMainSeries;
    case "bars": return barMainSeries;
    default: return candleSeries;
  }
}

function showLoading(flag, text = "Yükleniyor...") {
  dom.loadingText.textContent = text;
  dom.loadingOverlay.classList.toggle("hidden", !flag);
}

function showError(msg) {
  if (!msg) {
    dom.errorBanner.classList.add("hidden");
    dom.errorBanner.textContent = "";
  } else {
    dom.errorBanner.textContent = msg;
    dom.errorBanner.classList.remove("hidden");
  }
}

function buildLineSeriesData(bars, values) {
  const out = [];
  for (let i = 0; i < bars.length; i++) {
    const v = values?.[i];
    if (v != null && Number.isFinite(v)) {
      out.push({ time: bars[i].time, value: v });
    } else {
      out.push({ time: bars[i].time });
    }
  }
  return out;
}

function mapSignalColor(serverColor) {
  if (!serverColor) return state.sigNeutralColor;
  const c = serverColor.toLowerCase();
  if (c === "#269764") return state.sigBuyColor;
  if (c === "#8739a4") return state.sigWarnColor;
  if (c === "#d84352") return state.sigSellColor;
  if (c === "#73808c") return state.sigNeutralColor;
  return serverColor;
}

function applyThemeToUi() {
  const lightBg = isLightHex(state.bgColor);
  const root = document.documentElement.style;
  root.setProperty("--tv-bg", state.bgColor);
  root.setProperty("--tv-elev", lightBg ? "#f3f5f8" : "#1e222d");
  root.setProperty("--tv-hover", lightBg ? "#e6e9ef" : "#2a2e39");
  root.setProperty("--tv-sep", lightBg ? "#dde1e8" : "#2a2e39");
  root.setProperty("--tv-border", lightBg ? "#cfd5df" : "#363a45");
  root.setProperty("--tv-text", lightBg ? "#131722" : "#d1d4dc");
  root.setProperty("--tv-dim", lightBg ? "#5d6574" : "#787b86");

  const LC = window.LightweightCharts;
  const textCol = lightBg ? "#131722" : "#b2b5be";
  const scaleBorder = lightBg ? "#d0d5dd" : "#2a2e39";
  const watermarkCol = lightBg ? "rgba(19, 23, 34, 0.055)" : "rgba(209, 212, 220, 0.045)";

  if (chart && LC) {
    chart.applyOptions({
      layout: {
        background: { type: LC.ColorType.Solid, color: state.bgColor },
        textColor: textCol
      },
      grid: {
        vertLines: { color: state.gridColor },
        horzLines: { color: state.gridColor }
      },
      rightPriceScale: { borderColor: scaleBorder },
      timeScale: { borderColor: scaleBorder },
      watermark: { color: watermarkCol }
    });
  }

  if (oscChart && LC) {
    oscChart.applyOptions({
      layout: {
        background: { type: LC.ColorType.Solid, color: state.bgColor },
        textColor: textCol
      },
      grid: {
        vertLines: { color: state.gridColor },
        horzLines: { color: state.gridColor }
      },
      rightPriceScale: { borderColor: scaleBorder },
      timeScale: { borderColor: scaleBorder }
    });
  }

  if (candleSeries) {
    candleSeries.applyOptions({
      upColor: state.upColor,
      downColor: state.downColor,
      borderUpColor: state.upColor,
      borderDownColor: state.downColor,
      wickUpColor: state.upColor,
      wickDownColor: state.downColor
    });
  }
  if (barMainSeries) {
    barMainSeries.applyOptions({
      upColor: state.upColor,
      downColor: state.downColor
    });
  }
  if (lineMainSeries) {
    lineMainSeries.applyOptions({ color: state.lineColor });
  }
  if (areaMainSeries) {
    areaMainSeries.applyOptions({
      lineColor: state.lineColor,
      topColor: hexToRgba(state.lineColor, 0.28),
      bottomColor: hexToRgba(state.lineColor, 0.02)
    });
  }
}

function initChart() {
  const LC = window.LightweightCharts;
  if (!LC) {
    showError("Lightweight Charts kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edin.");
    return;
  }

  chart = LC.createChart(dom.chartEl, {
    layout: {
      background: { type: LC.ColorType.Solid, color: state.bgColor },
      textColor: "#b2b5be",
      fontFamily: '"Trebuchet MS", -apple-system, BlinkMacSystemFont, Roboto, sans-serif'
    },
    grid: {
      vertLines: { color: state.gridColor },
      horzLines: { color: state.gridColor }
    },
    crosshair: {
      mode: LC.CrosshairMode.Normal,
      vertLine: { color: "#758696", width: 1, style: LC.LineStyle.Dashed, labelBackgroundColor: "#363a45" },
      horzLine: { color: "#758696", width: 1, style: LC.LineStyle.Dashed, labelBackgroundColor: "#363a45" }
    },
    rightPriceScale: {
      borderColor: "#2a2e39",
      mode: state.logScale ? LC.PriceScaleMode.Logarithmic : LC.PriceScaleMode.Normal,
      autoScale: state.autoScale
    },
    timeScale: {
      borderColor: "#2a2e39",
      timeVisible: true,
      secondsVisible: false,
      rightOffset: 20,
      fixLeftEdge: false,
      fixRightEdge: false,
      shiftVisibleRangeOnNewBar: false
    },
    watermark: {
      visible: true,
      fontSize: 46,
      horzAlign: "center",
      vertAlign: "center",
      color: "rgba(209, 212, 220, 0.045)",
      text: `${state.symbol} · ${tfLabel(state.tf, true)}`
    },
    localization: {
      locale: "tr-TR",
      timeFormatter: (time) => {
        const d = new Date(time * 1000);
        return d.toLocaleString("tr-TR", {
          timeZone: "Europe/Istanbul",
          day: "2-digit",
          month: "2-digit",
          year: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        });
      }
    }
  });

  volumeSeries = chart.addHistogramSeries({
    priceFormat: { type: "volume" },
    priceScaleId: "volume"
  });
  chart.priceScale("volume").applyOptions({
    scaleMargins: { top: 0.84, bottom: 0 }
  });

  candleSeries = chart.addCandlestickSeries({
    upColor: state.upColor,
    downColor: state.downColor,
    borderVisible: false,
    wickUpColor: state.upColor,
    wickDownColor: state.downColor,
    priceLineVisible: true
  });

  lineMainSeries = chart.addLineSeries({
    color: state.lineColor,
    lineWidth: 2,
    visible: false,
    priceLineVisible: true
  });

  areaMainSeries = chart.addAreaSeries({
    lineColor: state.lineColor,
    topColor: hexToRgba(state.lineColor, 0.28),
    bottomColor: hexToRgba(state.lineColor, 0.02),
    lineWidth: 2,
    visible: false,
    priceLineVisible: true
  });

  barMainSeries = chart.addBarSeries({
    upColor: state.upColor,
    downColor: state.downColor,
    visible: false,
    priceLineVisible: true
  });

  const makeLine = (opts) =>
    chart.addLineSeries({
      lastValueVisible: false,
      priceLineVisible: false,
      crosshairMarkerVisible: false,
      ...opts
    });

  // Main Trails (EMA 5/14/34/89/200)
  sFast = makeLine({ color: "#269764", lineWidth: 2, title: "Takip 1" });
  sMid = makeLine({
    color: "#e2e8f0",
    lineWidth: 1,
    lineVisible: false,
    pointMarkersVisible: true,
    pointMarkersRadius: 2,
    title: "Takip 2"
  });
  sSlow = makeLine({
    color: "#8739a4",
    lineWidth: 2,
    lineType: LC.LineType.WithSteps,
    title: "Takip stopu"
  });
  sLong4 = makeLine({
    color: "#d17c12",
    lineWidth: 1,
    lineStyle: LC.LineStyle.Dashed,
    title: "Takip 4"
  });
  sFloor5 = makeLine({
    color: "#4f76c5",
    lineWidth: 1,
    lineStyle: LC.LineStyle.Dotted,
    title: "Takip 5"
  });

  // Potential levels
  sPotHi = makeLine({ color: "#73808c", lineWidth: 1, title: "Potansiyel tepe" });
  sPotLo = makeLine({ color: "#73808c", lineWidth: 1, title: "Potansiyel dip" });

  // Weekly / Monthly support
  sWLo = makeLine({ color: "#4f76c5", lineWidth: 1, lineType: LC.LineType.WithSteps });
  sWHi = makeLine({ color: "#4f76c5", lineWidth: 1, lineType: LC.LineType.WithSteps });
  sWKey = makeLine({ color: "#237f81", lineWidth: 2, lineType: LC.LineType.WithSteps });
  sMKey = makeLine({ color: "#8739a4", lineWidth: 2, lineType: LC.LineType.WithSteps });

  // Trade Plan
  sEntry = makeLine({ color: "#94a3b8", lineWidth: 1, lineStyle: LC.LineStyle.Dotted });
  sStop = makeLine({ color: "#d84352", lineWidth: 1, lineStyle: LC.LineStyle.Dashed });
  sTarget = makeLine({ color: "#237f81", lineWidth: 1, lineStyle: LC.LineStyle.Dashed });

  // Daily & Weekly Reference EMAs
  sDayRefs = {
    e13: makeLine({ color: "rgba(38, 151, 100, 0.65)", lineWidth: 1 }),
    e34: makeLine({ color: "rgba(35, 127, 129, 0.65)", lineWidth: 1 }),
    e89: makeLine({ color: "rgba(79, 118, 197, 0.65)", lineWidth: 1 }),
    e200: makeLine({ color: "rgba(209, 124, 18, 0.65)", lineWidth: 1 }),
    e500: makeLine({ color: "rgba(135, 57, 164, 0.65)", lineWidth: 1 })
  };
  sWeekRefs = {
    e34: makeLine({ color: "rgba(35, 127, 129, 0.55)", lineWidth: 1, lineType: LC.LineType.WithSteps }),
    e55: makeLine({ color: "rgba(38, 151, 100, 0.55)", lineWidth: 1, lineType: LC.LineType.WithSteps }),
    e89: makeLine({ color: "rgba(79, 118, 197, 0.55)", lineWidth: 1, lineType: LC.LineType.WithSteps }),
    e144: makeLine({ color: "rgba(135, 57, 164, 0.55)", lineWidth: 1, lineType: LC.LineType.WithSteps })
  };

  // Yapı Teyit (Ichimoku Bulutu + Teyitli İşlem Planı)
  sCloudA = makeLine({ color: "rgba(35, 127, 129, 0.65)", lineWidth: 1, title: "Bulut A" });
  sCloudB = makeLine({ color: "rgba(135, 57, 164, 0.65)", lineWidth: 1, title: "Bulut B" });
  sTeyitEntry = makeLine({ color: "#a5b4fc", lineWidth: 1, lineStyle: LC.LineStyle.Dotted, title: "Teyit Giriş" });
  sTeyitStop = makeLine({ color: "#f43f5e", lineWidth: 1, lineStyle: LC.LineStyle.Dashed, title: "Teyit Stop" });
  sTeyitTarget = makeLine({ color: "#14b8a6", lineWidth: 1, lineStyle: LC.LineStyle.Dashed, title: "Teyit Hedef" });

  attachOverlaySyncPrimitive(candleSeries);
  attachOverlaySyncPrimitive(lineMainSeries);
  attachOverlaySyncPrimitive(areaMainSeries);
  attachOverlaySyncPrimitive(barMainSeries);

  chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
    scheduleOverlayFallbackSync();
    if (oscChart && range && !isSyncingRange) {
      isSyncingRange = true;
      try {
        oscChart.timeScale().setVisibleLogicalRange(range);
      } catch {
        // ignore if oscChart empty
      } finally {
        isSyncingRange = false;
      }
    }
  });
  chart.timeScale().subscribeVisibleTimeRangeChange(() => scheduleOverlayFallbackSync());
  chart.subscribeCrosshairMove((param) => updateLegend(param));

  const resizeObserver = new ResizeObserver(() => {
    resizeAllCharts();
  });
  resizeObserver.observe(dom.chartEl);
  syncCanvasSize();
  applyThemeToUi();
}

function initOscChart() {
  if (oscChart) return;
  const LC = window.LightweightCharts;
  const lightBg = isLightHex(state.bgColor);
  oscChart = LC.createChart(dom.oscChartEl, {
    layout: {
      background: { type: LC.ColorType.Solid, color: state.bgColor },
      textColor: lightBg ? "#131722" : "#b2b5be",
      fontFamily: '"Trebuchet MS", -apple-system, BlinkMacSystemFont, Roboto, sans-serif'
    },
    grid: {
      vertLines: { color: state.gridColor },
      horzLines: { color: state.gridColor }
    },
    rightPriceScale: { borderColor: lightBg ? "#d0d5dd" : "#2a2e39" },
    timeScale: {
      borderColor: lightBg ? "#d0d5dd" : "#2a2e39",
      timeVisible: true,
      secondsVisible: false,
      rightOffset: 20,
      fixLeftEdge: false,
      fixRightEdge: false,
      shiftVisibleRangeOnNewBar: false
    }
  });

  oscChart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
    if (chart && range && !isSyncingRange) {
      isSyncingRange = true;
      try {
        chart.timeScale().setVisibleLogicalRange(range);
      } catch {
        // ignore
      } finally {
        isSyncingRange = false;
      }
    }
  });

  oscChart.subscribeCrosshairMove((param) => updateLegend(param));
}

function syncLiveAutoScaleUi() {
  if (!chart) return;
  try {
    const liveAuto = chart.priceScale("right")?.options?.()?.autoScale;
    if (typeof liveAuto === "boolean" && liveAuto !== state.autoScale) {
      state.autoScale = liveAuto;
      saveState(state);
      dom.scaleAutoBtn?.classList.toggle("active", liveAuto);
    }
  } catch {
    // ignore
  }
}

function getChartPaneMetrics() {
  if (!chart || !dom.chartEl) return null;
  const rect = dom.chartEl.getBoundingClientRect();
  const cssW = Math.max(0, rect.width);
  const cssH = Math.max(0, rect.height);
  const priceScaleW = chart.priceScale("right").width();
  const ts = chart.timeScale();
  const timeScaleH = typeof ts.height === "function" ? ts.height() : 26;
  const paneSize = typeof chart.paneSize === "function" ? chart.paneSize() : null;
  const paneW =
    paneSize && Number.isFinite(paneSize.width) && paneSize.width > 0
      ? paneSize.width
      : Math.max(0, cssW - priceScaleW);
  const paneH =
    paneSize && Number.isFinite(paneSize.height) && paneSize.height > 0
      ? paneSize.height
      : Math.max(0, cssH - timeScaleH);
  return { rect, cssW, cssH, priceScaleW, timeScaleH, paneW, paneH };
}

function requestOverlayDraw() {
  if (overlayRafId != null) return;
  overlayRafId = requestAnimationFrame(() => {
    overlayRafId = null;
    drawOverlay();
  });
}

function scheduleOverlayFallbackSync() {
  overlayDrawnThisFrame = false;
  requestAnimationFrame(() => {
    if (!overlayDrawnThisFrame) {
      drawOverlay();
    }
  });
}

function attachOverlaySyncPrimitive(ser) {
  if (!ser || typeof ser.attachPrimitive !== "function") return;
  try {
    ser.attachPrimitive({
      updateAllViews() {},
      paneViews() {
        return [
          {
            renderer() {
              return {
                draw() {
                  if (ser === activeMainSeries() && !isDrawingOverlay) {
                    overlayDrawnThisFrame = true;
                    drawOverlay();
                  }
                }
              };
            }
          }
        ];
      }
    });
    hasOverlaySyncPrimitive = true;
  } catch (err) {
    console.warn("attachPrimitive unavailable:", err);
  }
}

function resizeAllCharts() {
  if (chart) {
    const rect = dom.chartEl.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w > 0 && h > 0 && (w !== lastChartResizeW || h !== lastChartResizeH)) {
      lastChartResizeW = w;
      lastChartResizeH = h;
      chart.resize(rect.width, rect.height);
    }
    syncCanvasSize();
    drawOverlay();
  }
  if (oscChart && !dom.oscWrap.classList.contains("hidden")) {
    isSyncingRange = true;
    try {
      const orect = dom.oscChartEl.getBoundingClientRect();
      if (orect.width > 0 && orect.height > 0) {
        oscChart.resize(orect.width, orect.height);
      }
      const mainRange = chart?.timeScale().getVisibleLogicalRange();
      if (mainRange) oscChart.timeScale().setVisibleLogicalRange(mainRange);
    } catch {
      // ignore
    } finally {
      isSyncingRange = false;
    }
  }
}

function syncCanvasSize() {
  const rect = dom.chartEl.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const cssW = Math.max(1, rect.width);
  const cssH = Math.max(1, rect.height);
  const targetW = Math.max(1, Math.round(cssW * dpr));
  const targetH = Math.max(1, Math.round(cssH * dpr));
  if (
    targetW === lastCanvasW &&
    targetH === lastCanvasH &&
    Math.abs(cssW - lastCanvasCssW) < 0.01 &&
    Math.abs(cssH - lastCanvasCssH) < 0.01
  ) {
    return false;
  }
  lastCanvasW = targetW;
  lastCanvasH = targetH;
  lastCanvasCssW = cssW;
  lastCanvasCssH = cssH;
  dom.canvas.width = targetW;
  dom.canvas.height = targetH;
  dom.canvas.style.width = `${cssW}px`;
  dom.canvas.style.height = `${cssH}px`;
  return true;
}

const TF_STEP_SEC = {
  "5m": 300,
  "15m": 900,
  "30m": 1800,
  "1h": 3600,
  "4h": 14400,
  "5h": 18000,
  "1d": 86400,
  "1wk": 604800,
  "1mo": 2592000
};

const ISTANBUL_OFFSET_SEC = 10800;
const BIST_SESSION_START_SEC = 34200; // 09:30 TRT (06:30 UTC)
const BIST_SESSION_SPAN_SEC = 30600; // 8.5h span (09:30 - 18:00 TRT)
const DEFAULT_BARS_PER_TRADING_DAY = {
  "5m": 97,
  "15m": 33,
  "30m": 17,
  "1h": 9,
  "4h": 3,
  "5h": 2,
  "1d": 1,
  "1wk": 0.2,
  "1mo": 12 / 260.8875
};

function istanbulEpochDay(unixSec) {
  return Math.floor((unixSec + ISTANBUL_OFFSET_SEC) / 86400);
}

function istanbulWeekIndex(unixSec) {
  return Math.floor((istanbulEpochDay(unixSec) + 3) / 7);
}

function istanbulTradingDayIndex(unixSec) {
  const day = istanbulEpochDay(unixSec);
  const monBased = day + 3;
  const fullWeeks = Math.floor(monBased / 7);
  const dow = monBased - fullWeeks * 7;
  return fullWeeks * 5 + Math.min(4, dow);
}

function istanbulMonthIndex(unixSec) {
  const d = new Date((unixSec + ISTANBUL_OFFSET_SEC) * 1000);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
}

function monthStartUnix(totalMonths) {
  const year = Math.floor(totalMonths / 12);
  const month = totalMonths - year * 12;
  return Date.UTC(year, month, 1, 0, 0, 0) / 1000 - ISTANBUL_OFFSET_SEC;
}

function addMonthsIstanbul(baseUnix, deltaMonths) {
  const baseIdx = istanbulMonthIndex(baseUnix);
  const startBase = monthStartUnix(baseIdx);
  const nextBase = monthStartUnix(baseIdx + 1);
  const baseFrac = Math.max(0, Math.min(1, (baseUnix - startBase) / (nextBase - startBase)));
  const target = baseIdx + baseFrac + deltaMonths;
  const targetFloor = Math.floor(target);
  const frac = target - targetFloor;
  const s0 = monthStartUnix(targetFloor);
  if (Math.abs(frac) <= 1e-9) return s0;
  const s1 = monthStartUnix(targetFloor + 1);
  return s0 + frac * (s1 - s0);
}

function diffMonthsIstanbul(unixSec, baseUnix) {
  const baseIdx = istanbulMonthIndex(baseUnix);
  const startBase = monthStartUnix(baseIdx);
  const nextBase = monthStartUnix(baseIdx + 1);
  const baseFrac = Math.max(0, Math.min(1, (baseUnix - startBase) / (nextBase - startBase)));

  const targetIdx = istanbulMonthIndex(unixSec);
  const s0 = monthStartUnix(targetIdx);
  const s1 = monthStartUnix(targetIdx + 1);
  const targetFrac = Math.max(0, Math.min(1, (unixSec - s0) / (s1 - s0)));

  return (targetIdx + targetFrac) - (baseIdx + baseFrac);
}

function unixToTradingDays(unixSec) {
  const local = unixSec + ISTANBUL_OFFSET_SEC;
  const day = Math.floor(local / 86400);
  const secOfDay = local - day * 86400;
  const monBased = day + 3;
  const fullWeeks = Math.floor(monBased / 7);
  const dow = monBased - fullWeeks * 7;
  if (dow >= 5) {
    return fullWeeks * 5 + 5;
  }
  const sessionFrac = Math.max(0, Math.min(1, (secOfDay - BIST_SESSION_START_SEC) / BIST_SESSION_SPAN_SEC));
  return fullWeeks * 5 + dow + sessionFrac;
}

function tradingDaysToUnix(tradingDays) {
  const fullWeeks = Math.floor(tradingDays / 5);
  const rem = tradingDays - fullWeeks * 5;
  const dow = Math.floor(rem);
  const frac = rem - dow;
  const day = fullWeeks * 7 + dow - 3;
  const secOfDay = BIST_SESSION_START_SEC + frac * BIST_SESSION_SPAN_SEC;
  return day * 86400 + secOfDay - ISTANBUL_OFFSET_SEC;
}

function buildTimelineProfile(bars, tf) {
  const normTf = tf || "1h";
  const len = bars?.length || 0;
  let bpd = DEFAULT_BARS_PER_TRADING_DAY[normTf] || 1;
  let is24x7 = false;
  if (normTf !== "1wk" && normTf !== "1mo" && len >= 10) {
    let weekendCount = 0;
    const sampleStart = Math.max(0, len - 400);
    for (let i = sampleStart; i < len; i++) {
      const day = istanbulEpochDay(bars[i].time);
      const dow = ((day + 3) % 7 + 7) % 7;
      if (dow >= 5) weekendCount++;
    }
    is24x7 = weekendCount >= 4;
  }
  if (!is24x7 && (TF_STEP_SEC[normTf] || 3600) < 86400 && len >= 10) {
    const countsByDay = new Map();
    for (let i = 0; i < len; i++) {
      const d = istanbulEpochDay(bars[i].time);
      countsByDay.set(d, (countsByDay.get(d) || 0) + 1);
    }
    const counts = Array.from(countsByDay.values());
    if (counts.length >= 5) {
      counts.pop();
      counts.shift();
    }
    counts.sort((a, b) => a - b);
    if (counts.length > 0) {
      const med = counts[Math.floor(counts.length / 2)];
      if (med > 0) bpd = med;
    }
  }
  return { tf: normTf, bpd, is24x7, len };
}

function getTimelineProfile() {
  const bars = getTimelineBars();
  const tf = fullChartData?.tf || currentChartData?.tf || state.tf;
  if (
    !timelineProfile ||
    timelineProfile.tf !== tf ||
    timelineProfile.len !== (bars?.length || 0)
  ) {
    timelineProfile = buildTimelineProfile(bars, tf);
  }
  return timelineProfile;
}

function rebuildFullTimeIndexMap() {
  fullTimeToIndexMap = new Map();
  const bars = fullChartData?.bars;
  if (!bars?.length) {
    timelineProfile = null;
    return;
  }
  for (let i = 0; i < bars.length; i++) {
    fullTimeToIndexMap.set(bars[i].time, i);
  }
  timelineProfile = buildTimelineProfile(bars, fullChartData?.tf || state.tf);
}

function getTimelineBars() {
  return fullChartData?.bars?.length ? fullChartData.bars : (currentChartData?.bars || []);
}

function getBarStepSec() {
  const tf = currentChartData?.tf || fullChartData?.tf || state.tf;
  if (TF_STEP_SEC[tf]) return TF_STEP_SEC[tf];
  const bars = getTimelineBars();
  if (bars && bars.length >= 2) {
    const d = bars[bars.length - 1].time - bars[bars.length - 2].time;
    if (d > 0) return d;
  }
  return 3600;
}

function logicalToTimestamp(logicalIdx) {
  const bars = getTimelineBars();
  if (!bars?.length || !Number.isFinite(logicalIdx)) return null;
  const step = getBarStepSec();
  const profile = getTimelineProfile();
  const lastIdx = bars.length - 1;
  if (Math.abs(logicalIdx) <= 1e-6) return bars[0].time;
  if (Math.abs(logicalIdx - lastIdx) <= 1e-6) return bars[lastIdx].time;
  if (logicalIdx < 0 || logicalIdx > lastIdx) {
    const edgeIdx = logicalIdx < 0 ? 0 : lastIdx;
    const delta = logicalIdx - edgeIdx;
    if (profile.is24x7) {
      return bars[edgeIdx].time + delta * step;
    }
    if (profile.tf === "1mo") {
      return addMonthsIstanbul(bars[edgeIdx].time, delta);
    }
    return tradingDaysToUnix(unixToTradingDays(bars[edgeIdx].time) + delta / profile.bpd);
  }
  const floorIdx = Math.floor(logicalIdx);
  const frac = logicalIdx - floorIdx;
  if (frac <= 1e-6 || floorIdx >= lastIdx) return bars[floorIdx].time;
  return bars[floorIdx].time + frac * (bars[floorIdx + 1].time - bars[floorIdx].time);
}

const BIST_15M_OPEN_SEC = 35100; // 09:45 TRT (first 15m candle open)

function secOfIstanbulDay(unixSec) {
  const local = unixSec + ISTANBUL_OFFSET_SEC;
  return local - Math.floor(local / 86400) * 86400;
}

function isPeriodOpenStamp(unixSec) {
  const s = secOfIstanbulDay(unixSec);
  return (
    s === 0 ||
    s === ISTANBUL_OFFSET_SEC ||
    s === BIST_SESSION_START_SEC ||
    s === BIST_15M_OPEN_SEC
  );
}

function isWeekendMidnightStamp(unixSec) {
  if (secOfIstanbulDay(unixSec) !== 0) return false;
  const day = istanbulEpochDay(unixSec);
  const dow = ((day + 3) % 7 + 7) % 7;
  return dow >= 5;
}

function findLogicalIndex(unixTime, opts = {}) {
  const bars = getTimelineBars();
  if (!bars?.length || !Number.isFinite(unixTime)) return null;
  if (fullTimeToIndexMap.has(unixTime)) return fullTimeToIndexMap.get(unixTime);
  if (!fullChartData?.bars?.length && timeToIndexMap.has(unixTime)) return timeToIndexMap.get(unixTime);

  const snapToBar = Boolean(opts.snapToBar);
  const profile = getTimelineProfile();
  const tf = profile.tf;
  const lastIdx = bars.length - 1;
  const step = getBarStepSec();
  const isFirstBarOfDay = (idx) =>
    idx === 0 || istanbulEpochDay(bars[idx - 1].time) !== istanbulEpochDay(bars[idx].time);

  if (unixTime < bars[0].time) {
    if (snapToBar) {
      const b0 = bars[0].time;
      if (tf === "1wk" && istanbulWeekIndex(unixTime) === istanbulWeekIndex(b0)) return 0;
      if (tf === "1mo" && istanbulMonthIndex(unixTime) === istanbulMonthIndex(b0)) return 0;
      if (tf === "1d" && istanbulEpochDay(unixTime) === istanbulEpochDay(b0)) return 0;
      if (step < 86400 && istanbulEpochDay(unixTime) === istanbulEpochDay(b0)) {
        const s = secOfIstanbulDay(unixTime);
        const isMidnightOpen = s === 0 || s === ISTANBUL_OFFSET_SEC;
        const isIntradaySessionOpen =
          (s === BIST_SESSION_START_SEC && (tf === "5m" || tf === "15m" || b0 - unixTime < step)) ||
          (s === BIST_15M_OPEN_SEC && tf === "5m");
        if (isMidnightOpen || isIntradaySessionOpen) return 0;
      }
    }
    if (profile.is24x7) return (unixTime - bars[0].time) / step;
    if (tf === "1mo") return diffMonthsIstanbul(unixTime, bars[0].time);
    return (unixToTradingDays(unixTime) - unixToTradingDays(bars[0].time)) * profile.bpd;
  }

  if (unixTime > bars[lastIdx].time) {
    if (snapToBar) {
      const bLast = bars[lastIdx].time;
      if (tf === "1d" && istanbulEpochDay(unixTime) === istanbulEpochDay(bLast)) {
        return lastIdx;
      }
      if (tf === "1wk" && istanbulWeekIndex(unixTime) === istanbulWeekIndex(bLast) && isPeriodOpenStamp(bLast)) {
        return lastIdx;
      }
      if (step < 86400) {
        const slotSec = profile.is24x7
          ? Math.max(1, step)
          : Math.max(1, Math.min(step, BIST_SESSION_SPAN_SEC / profile.bpd));
        if (unixTime < bLast + slotSec) return lastIdx;
      }
    }
    if (profile.is24x7) return lastIdx + (unixTime - bars[lastIdx].time) / step;
    if (tf === "1mo") return lastIdx + diffMonthsIstanbul(unixTime, bars[lastIdx].time);
    return lastIdx + (unixToTradingDays(unixTime) - unixToTradingDays(bars[lastIdx].time)) * profile.bpd;
  }

  if (lastIdx === 0) return 0;
  let lo = 0;
  let hi = lastIdx;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (bars[mid].time === unixTime) return mid;
    if (bars[mid].time < unixTime) lo = mid + 1;
    else hi = mid - 1;
  }
  const leftIdx = Math.max(0, Math.min(lastIdx - 1, hi));
  const rightIdx = leftIdx + 1;
  if (snapToBar) {
    const btL = bars[leftIdx].time;
    const btR = bars[rightIdx].time;
    if (tf === "1wk") {
      if (isWeekendMidnightStamp(unixTime) && istanbulEpochDay(unixTime) < istanbulEpochDay(btR)) {
        return rightIdx;
      }
      const wT = istanbulWeekIndex(unixTime);
      const wL = istanbulWeekIndex(btL);
      const wR = istanbulWeekIndex(btR);
      if (wL === wR && wT === wL) {
        return istanbulEpochDay(unixTime) >= istanbulEpochDay(btR) ? rightIdx : leftIdx;
      }
      if (wT === wL) return leftIdx;
      if (wT === wR) return rightIdx;
    } else if (tf === "1mo") {
      const mT = istanbulMonthIndex(unixTime);
      const mL = istanbulMonthIndex(btL);
      const mR = istanbulMonthIndex(btR);
      if (mL === mR && mT === mL) {
        return istanbulEpochDay(unixTime) >= istanbulEpochDay(btR) ? rightIdx : leftIdx;
      }
      if (mT === mL) return leftIdx;
      if (mT === mR) return rightIdx;
    } else if (tf === "1d") {
      const dT = istanbulEpochDay(unixTime);
      const dL = istanbulEpochDay(btL);
      const dR = istanbulEpochDay(btR);
      if (dT === dL) return leftIdx;
      if (dT === dR) return rightIdx;
      if (secOfIstanbulDay(unixTime) === 0 && dT > dL && dT < dR) return rightIdx;
    } else {
      const dT = istanbulEpochDay(unixTime);
      const dL = istanbulEpochDay(btL);
      const dR = istanbulEpochDay(btR);
      if (dT === dR && isFirstBarOfDay(rightIdx) && isPeriodOpenStamp(unixTime)) {
        return rightIdx;
      }
      if (secOfIstanbulDay(unixTime) === 0 && dT > dL && dT < dR && isFirstBarOfDay(rightIdx)) {
        return rightIdx;
      }
      if (unixTime >= btL && unixTime < Math.min(btR, btL + step)) {
        return leftIdx;
      }
    }
  }
  const dt = bars[rightIdx].time - bars[leftIdx].time;
  if (dt > 0) {
    return leftIdx + (unixTime - bars[leftIdx].time) / dt;
  }
  return leftIdx;
}

function getApproxBarSpacingPx() {
  if (!chart) return 8;
  const ts = chart.timeScale();
  const vis = ts.getVisibleLogicalRange();
  const refA = vis && Number.isFinite(vis.from) ? Math.round(vis.from) : 0;
  const x0 = ts.logicalToCoordinate(refA);
  const x1 = ts.logicalToCoordinate(refA + 1);
  if (x0 != null && x1 != null && Number.isFinite(x0) && Number.isFinite(x1) && Math.abs(x1 - x0) > 1e-3) {
    return Math.abs(x1 - x0);
  }
  return 8;
}

function logicalToX(logicalIdx) {
  if (!chart || !Number.isFinite(logicalIdx)) return null;
  const ts = chart.timeScale();
  const base = Math.floor(logicalIdx);
  const frac = logicalIdx - base;
  const x0 = ts.logicalToCoordinate(base);
  if (x0 != null && Number.isFinite(x0)) {
    if (Math.abs(frac) < 1e-6) return x0;
    const x1 = ts.logicalToCoordinate(base + 1);
    if (x1 != null && Number.isFinite(x1)) {
      return x0 + frac * (x1 - x0);
    }
    return x0 + frac * getApproxBarSpacingPx();
  }
  const vis = ts.getVisibleLogicalRange();
  const refA = vis && Number.isFinite(vis.from) ? Math.round(vis.from) : 0;
  const rxA = ts.logicalToCoordinate(refA);
  const rxB = ts.logicalToCoordinate(refA + 1);
  if (rxA != null && rxB != null && Number.isFinite(rxA) && Number.isFinite(rxB)) {
    return rxA + (logicalIdx - refA) * (rxB - rxA);
  }
  return null;
}

function xToFloatLogical(x) {
  if (!chart || !Number.isFinite(x)) return null;
  const ts = chart.timeScale();
  const raw = ts.coordinateToLogical(x);
  if (raw == null || !Number.isFinite(raw)) return null;
  const x0 = ts.logicalToCoordinate(raw);
  if (x0 == null || !Number.isFinite(x0)) return raw;
  const x1 = ts.logicalToCoordinate(raw + 1);
  if (x1 != null && Number.isFinite(x1) && Math.abs(x1 - x0) > 1e-6) {
    return raw + (x - x0) / (x1 - x0);
  }
  const xm1 = ts.logicalToCoordinate(raw - 1);
  if (xm1 != null && Number.isFinite(xm1) && Math.abs(x0 - xm1) > 1e-6) {
    return raw + (x - x0) / (x0 - xm1);
  }
  return raw;
}

function timeToX(unixTime, frac = 0) {
  const idx = findLogicalIndex(unixTime);
  if (idx == null) return null;
  return logicalToX(idx + (frac || 0));
}

function barTimeToX(unixTime) {
  const idx = findLogicalIndex(unixTime, { snapToBar: true });
  if (idx == null) return null;
  return logicalToX(idx);
}

function pointFromCoords(x, y) {
  const series = activeMainSeries();
  const visibleBars = currentChartData?.bars;
  const refBars = getTimelineBars();
  if (!chart || !series || !visibleBars?.length || !refBars?.length) return null;
  const rawLogical = xToFloatLogical(x);
  if (rawLogical == null || !Number.isFinite(rawLogical)) return null;
  const logical = Math.max(-500, Math.min(refBars.length - 1 + 2000, rawLogical));
  const discreteLogical = Math.round(logical);
  const clampedVisibleIndex = Math.max(0, Math.min(visibleBars.length - 1, discreteLogical));
  const inBars = logical >= -0.5 && logical <= visibleBars.length - 0.5;
  const time =
    discreteLogical >= 0 && discreteLogical < refBars.length
      ? refBars[discreteLogical].time
      : logicalToTimestamp(discreteLogical);
  const floorTime = logicalToTimestamp(logical);
  const snappedX = logicalToX(discreteLogical) ?? x;
  const price = series.coordinateToPrice(y);
  if (price == null || !Number.isFinite(price)) return null;
  return {
    index: clampedVisibleIndex,
    logical,
    discreteLogical,
    inBars,
    time,
    floorTime,
    frac: 0,
    price,
    x,
    snappedX,
    y
  };
}

function applyMagnetSnap(pt, forceActive = false) {
  const series = activeMainSeries();
  if (!pt || !series || !currentChartData?.bars?.length || pt.inBars === false) return pt;
  if (!(state.magnetMode || ctrlKeyDown || forceActive)) return pt;
  const bar = currentChartData.bars[pt.index];
  if (!bar) return pt;
  const candidates = [bar.open, bar.high, bar.low, bar.close];
  let bestPrice = pt.price;
  let bestY = pt.y;
  let bestDist = 28;
  for (const val of candidates) {
    if (!Number.isFinite(val)) continue;
    const cy = series.priceToCoordinate(val);
    if (cy == null) continue;
    const d = Math.abs(cy - pt.y);
    if (d < bestDist) {
      bestDist = d;
      bestPrice = val;
      bestY = cy;
    }
  }
  if (bestDist < 28) {
    return {
      ...pt,
      price: bestPrice,
      y: bestY,
      x: pt.snappedX ?? barTimeToX(pt.time) ?? pt.x,
      magnetSnapped: true
    };
  }
  return pt;
}

function pointFromMouse(evt, opts = {}) {
  const rect = dom.canvas.getBoundingClientRect();
  const pt = pointFromCoords(evt.clientX - rect.left, evt.clientY - rect.top);
  if (!pt || opts.noMagnet) return pt;
  return applyMagnetSnap(pt, Boolean(evt.ctrlKey));
}

function applyShiftSnap(anchorPt, targetPt, series, mode = "line") {
  if (!anchorPt || !targetPt || !series) return targetPt;
  const x1 = (anchorPt.frac ? timeToX(anchorPt.time, anchorPt.frac) : barTimeToX(anchorPt.time)) ?? anchorPt.x;
  const y1 = series.priceToCoordinate(anchorPt.price) ?? anchorPt.y;
  const x2 = (targetPt.frac ? timeToX(targetPt.time, targetPt.frac) : barTimeToX(targetPt.time)) ?? targetPt.x;
  const y2 = series.priceToCoordinate(targetPt.price) ?? targetPt.y;
  if (x1 == null || y1 == null || x2 == null || y2 == null) return targetPt;

  const dx = x2 - x1;
  const dy = y2 - y1;
  if (mode === "rect") {
    const sideY = y1 + (dy >= 0 ? Math.abs(dx) : -Math.abs(dx));
    const px = series.coordinateToPrice(sideY);
    if (px == null || !Number.isFinite(px)) return targetPt;
    return { ...targetPt, price: px, y: sideY, snapLabel: "Kare" };
  }

  const deg = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
  if (deg <= 22.5 || deg >= 157.5) {
    return {
      ...targetPt,
      price: anchorPt.price,
      y: y1,
      snapLabel: "0° Yatay"
    };
  }
  if (deg >= 67.5 && deg <= 112.5) {
    return {
      ...targetPt,
      index: anchorPt.index ?? findLogicalIndex(anchorPt.time, { snapToBar: true }),
      time: anchorPt.time,
      floorTime: anchorPt.floorTime ?? anchorPt.time,
      frac: anchorPt.frac ?? 0,
      x: x1,
      snapLabel: "90° Dikey"
    };
  }
  const snappedY = y1 + (dy >= 0 ? Math.abs(dx) : -Math.abs(dx));
  const snappedPrice = series.coordinateToPrice(snappedY);
  if (snappedPrice == null || !Number.isFinite(snappedPrice)) return targetPt;
  return {
    ...targetPt,
    price: snappedPrice,
    y: snappedY,
    snapLabel: "45°"
  };
}

function applyLineStyle(ctx, style = "solid") {
  if (style === "dashed") ctx.setLineDash([6, 4]);
  else if (style === "dotted") ctx.setLineDash([2, 3]);
  else ctx.setLineDash([]);
}

function shiftPriceByDrag(origPrice, startPrice, curPrice) {
  if (state.logScale && startPrice > 0 && curPrice > 0) {
    return origPrice * (curPrice / startPrice);
  }
  const next = origPrice + (curPrice - startPrice);
  return origPrice > 0 ? Math.max(0.0001, next) : next;
}

function computeClampedBarDelta(origTimes, rawDeltaBars, integerRound = true) {
  const bars = getTimelineBars();
  if (!bars?.length || !origTimes.length || !Number.isFinite(rawDeltaBars)) return 0;
  const minLogical = -500;
  const maxLogical = (bars.length - 1) + 2000;
  let minD = -Infinity;
  let maxD = Infinity;
  for (const t of origTimes) {
    const idx = findLogicalIndex(t, { snapToBar: integerRound }) ?? 0;
    minD = Math.max(minD, Math.min(0, minLogical - idx));
    maxD = Math.min(maxD, Math.max(0, maxLogical - idx));
  }
  const delta = integerRound ? Math.round(rawDeltaBars) : rawDeltaBars;
  return Math.max(minD, Math.min(maxD, delta));
}

function shiftTimeByBars(origTime, clampedDelta) {
  const bars = getTimelineBars();
  if (!bars?.length) return origTime;
  const idx = findLogicalIndex(origTime, { snapToBar: true }) ?? 0;
  const next = idx + clampedDelta;
  if (next >= 0 && next <= bars.length - 1 && Math.abs(next - Math.round(next)) < 1e-4) {
    return bars[Math.round(next)].time;
  }
  return logicalToTimestamp(next);
}

function shiftTimeByFloatBars(origTime, origFrac, deltaFloat) {
  const bars = getTimelineBars();
  if (!bars?.length) return origTime;
  const idx = (findLogicalIndex(origTime) ?? 0) + (origFrac || 0);
  const minAllowed = Math.min(-500, idx);
  const maxAllowed = Math.max((bars.length - 1) + 2000, idx);
  const next = Math.max(minAllowed, Math.min(maxAllowed, idx + deltaFloat));
  return logicalToTimestamp(next);
}

function pushDrawUndoSnapshot() {
  try {
    const snap = JSON.stringify(drawingsBySymbol);
    if (drawUndoStack.length && drawUndoStack[drawUndoStack.length - 1] === snap) return;
    drawUndoStack.push(snap);
    if (drawUndoStack.length > 40) drawUndoStack.shift();
    drawRedoStack.length = 0;
  } catch {
    // ignore snapshot error
  }
}

function undoDrawing() {
  if (!drawUndoStack.length) return;
  try {
    drawRedoStack.push(JSON.stringify(drawingsBySymbol));
    const prev = drawUndoStack.pop();
    drawingsBySymbol = normalizeDrawingsMap(JSON.parse(prev));
    if (selectedDrawing && !getDrawingObject(selectedDrawing)) {
      selectedDrawing = null;
    }
    saveAllDrawings(drawingsBySymbol);
    syncDrawToolbar();
    drawOverlay();
  } catch {
    // ignore
  }
}

function redoDrawing() {
  if (!drawRedoStack.length) return;
  try {
    drawUndoStack.push(JSON.stringify(drawingsBySymbol));
    const next = drawRedoStack.pop();
    drawingsBySymbol = normalizeDrawingsMap(JSON.parse(next));
    if (selectedDrawing && !getDrawingObject(selectedDrawing)) {
      selectedDrawing = null;
    }
    saveAllDrawings(drawingsBySymbol);
    syncDrawToolbar();
    drawOverlay();
  } catch {
    // ignore
  }
}

function cloneSelectedDrawing() {
  if (!selectedDrawing) return;
  const orig = getDrawingObject(selectedDrawing);
  if (!orig) return;
  const sym = getActiveDrawingKey();
  const drw = getSymbolDrawings(sym);
  const cloned = JSON.parse(JSON.stringify(orig));
  const prefixMap = {
    trendlines: "tl",
    hlines: "hl",
    rects: "rc",
    fibs: "fb",
    positions: "pos",
    brushes: "br",
    texts: "tx"
  };
  cloned.id = uid(prefixMap[selectedDrawing.type] || "dr");
  cloned.locked = false;

  const bars = currentChartData?.bars || [];
  const priceMult = 1.012;
  const barShift = 3;

  if (selectedDrawing.type === "hlines") {
    cloned.price = cloned.price * priceMult;
  } else if (selectedDrawing.type === "trendlines" || selectedDrawing.type === "rects" || selectedDrawing.type === "fibs") {
    const d = computeClampedBarDelta([cloned.p1.time, cloned.p2.time], barShift);
    cloned.p1.time = shiftTimeByBars(cloned.p1.time, d);
    cloned.p2.time = shiftTimeByBars(cloned.p2.time, d);
    cloned.p1.price *= priceMult;
    cloned.p2.price *= priceMult;
  } else if (selectedDrawing.type === "positions") {
    const d = computeClampedBarDelta([cloned.time1, cloned.time2], barShift);
    cloned.time1 = shiftTimeByBars(cloned.time1, d);
    cloned.time2 = shiftTimeByBars(cloned.time2, d);
    cloned.entry *= priceMult;
    cloned.stop *= priceMult;
    cloned.target *= priceMult;
  } else if (selectedDrawing.type === "texts") {
    const d = computeClampedBarDelta([cloned.time], barShift);
    cloned.time = shiftTimeByBars(cloned.time, d);
    cloned.price *= priceMult;
  } else if (selectedDrawing.type === "brushes" && cloned.points?.length) {
    const d = bars.length ? computeClampedBarDelta(cloned.points.map((p) => p.time), barShift) : 0;
    cloned.points = cloned.points.map((p) => ({
      ...p,
      time: shiftTimeByBars(p.time, d),
      price: p.price * priceMult
    }));
  }

  pushDrawUndoSnapshot();
  drw[selectedDrawing.type].push(cloned);
  saveAllDrawings(drawingsBySymbol);
  selectedDrawing = { type: selectedDrawing.type, id: cloned.id };
  syncDrawToolbar();
  drawOverlay();
}

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escAttr(str) {
  return escHtml(str);
}

function toColorPickerHex(val, fallback = "#2962ff") {
  if (typeof val !== "string") return fallback;
  const s = val.trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s;
  if (/^#[0-9a-f]{3}$/i.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  const m = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) {
    const toHex = (n) => Math.max(0, Math.min(255, Number(n) || 0)).toString(16).padStart(2, "0");
    return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`;
  }
  return fallback;
}

function fmtPineLegendVal(v) {
  if (v == null || !Number.isFinite(v)) return "—";
  const abs = Math.abs(v);
  if (abs > 0 && abs < 0.1) return v.toFixed(4);
  return v.toFixed(2);
}

function formatIndParamsLabel(res) {
  const vals = (res?.inputs || [])
    .filter((inp) => inp.kind === "int" || inp.kind === "float" || inp.kind === "string")
    .slice(0, 4)
    .map((inp) => String(inp.value));
  return vals.length ? ` (${vals.join(", ")})` : "";
}

function getIndicatorDisplayName(id, res = null) {
  if (id === "yapi_usd") {
    return (state.yapiUsdName || "").trim() || DEFAULT_STATE.yapiUsdName;
  }
  if (id === "yapi_teyit") {
    return (state.yapiTeyitName || "").trim() || DEFAULT_STATE.yapiTeyitName;
  }
  const script = customScripts.find((s) => s.id === id);
  if (!script) return res?.title || "Özel Gösterge";
  return (script.customName || "").trim() || res?.title || script.name || "Özel Gösterge";
}

function applyIndicatorRename(id, rawName) {
  const trimmed = String(rawName ?? "").trim();
  if (id === "yapi_usd") {
    state.yapiUsdName = trimmed || DEFAULT_STATE.yapiUsdName;
    saveState(state);
  } else if (id === "yapi_teyit") {
    state.yapiTeyitName = trimmed || DEFAULT_STATE.yapiTeyitName;
    saveState(state);
  } else {
    const script = customScripts.find((s) => s.id === id);
    if (!script) return;
    script.customName = trimmed;
    savePineScripts(customScripts);
  }
  syncToolbarUi();
  renderPineChips();
  const bars = currentChartData?.bars || [];
  const preserved =
    lastLegendBarIdx != null && lastLegendBarIdx < bars.length && bars[lastLegendBarIdx]
      ? { time: bars[lastLegendBarIdx].time }
      : null;
  updateLegend(preserved);
  if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
  if (editingCustomSettingsId === id && !dom.indSettingsModal.classList.contains("hidden")) {
    const res = customScriptResults.get(id)?.res || null;
    const disp = getIndicatorDisplayName(id, res);
    dom.indSetTitle.textContent = `${disp} — Ayarlar`;
    if (dom.indSetNameInput && document.activeElement !== dom.indSetNameInput) {
      dom.indSetNameInput.value = disp;
    }
  }
  if (id === "yapi_teyit" && !dom.teyitSettingsModal.classList.contains("hidden")) {
    dom.teyitSetTitle.textContent = `${getIndicatorDisplayName("yapi_teyit")} — Ayarlar`;
  }
}

function openRenameIndicatorModal(id) {
  if (!id) return;
  renamingIndicatorId = id;
  const res = customScriptResults.get(id)?.res || null;
  dom.renameIndTitle.textContent = "İndikatör Adını Değiştir";
  dom.renameIndInput.value = getIndicatorDisplayName(id, res);
  dom.renameIndModal.classList.remove("hidden");
  setTimeout(() => {
    dom.renameIndInput.focus();
    dom.renameIndInput.select();
  }, 10);
}

function openTeyitSettingsModal() {
  dom.teyitSetTitle.textContent = `${getIndicatorDisplayName("yapi_teyit")} — Ayarlar`;
  document.getElementById("teyit-cfg-name").value = getIndicatorDisplayName("yapi_teyit");
  document.getElementById("teyit-cfg-confirmMode").value = state.teyitConfirmMode || "Dengeli";
  document.getElementById("teyit-cfg-fisherLen").value = state.teyitFisherLen || 10;
  document.getElementById("teyit-cfg-drawCloud").checked = Boolean(state.teyitDrawCloud);
  document.getElementById("teyit-cfg-showSignals").checked = Boolean(state.teyitShowSignals);
  document.getElementById("teyit-cfg-paintBars").checked = state.candleColorMode === "signal" && Boolean(state.teyitPaintBars);
  document.getElementById("teyit-cfg-showPlan").checked = Boolean(state.teyitShowPlan);
  document.getElementById("teyit-cfg-showPanel").checked = Boolean(state.teyitShowPanel);
  dom.teyitSettingsModal.classList.remove("hidden");
}

function renderOscLegend(idx) {
  if (!currentChartData?.bars?.length || dom.oscWrap.classList.contains("hidden")) {
    dom.oscLegend.innerHTML = "";
    return;
  }
  const safeIdx = idx != null && idx >= 0 && idx < currentChartData.bars.length
    ? idx
    : currentChartData.bars.length - 1;
  const rows = [];
  for (const script of customScripts) {
    if (!script.enabled) continue;
    const cached = customScriptResults.get(script.id)?.res;
    if (!cached || cached.overlay) continue;
    const dispName = getIndicatorDisplayName(script.id, cached);
    const valsHtml = cached.plots
      .filter((p) => p.visible !== false)
      .map((p) => {
        const v = p.values?.[safeIdx];
        const col = p.colors?.[safeIdx] || p.color || "#9bb8ff";
        return `<span style="color:${escAttr(col)}" title="${escAttr(p.title || "")}"><b>${fmtPineLegendVal(v)}</b></span>`;
      })
      .join("");
    rows.push(`
      <div class="osc-legend-row">
        <span class="legend-ind-name" data-ind-rename="${escAttr(script.id)}" title="İsmi değiştirmek için çift tıkla">${escHtml(dispName)}${escHtml(formatIndParamsLabel(cached))}</span>
        <span class="legend-inline-actions">
          <button class="legend-mini-btn" data-ind-action="toggle" data-ind-id="${escAttr(script.id)}" title="Gizle">👁</button>
          <button class="legend-mini-btn" data-ind-action="settings" data-ind-id="${escAttr(script.id)}" title="Ayarlar">⚙</button>
          <button class="legend-mini-btn" data-ind-action="rename" data-ind-id="${escAttr(script.id)}" title="İsmi Değiştir">✎</button>
          <button class="legend-mini-btn" data-ind-action="code" data-ind-id="${escAttr(script.id)}" title="Kodu Düzenle">{}</button>
          <button class="legend-mini-btn" data-ind-action="backtest" data-ind-id="${escAttr(script.id)}" title="Backtest Raporu">📊</button>
          <button class="legend-mini-btn" data-ind-action="remove" data-ind-id="${escAttr(script.id)}" title="Kaldır">✕</button>
        </span>
        ${valsHtml}
      </div>
    `);
  }
  dom.oscLegend.innerHTML = rows.join("");
}

function updateLegend(param) {
  if (!currentChartData?.bars?.length) {
    lastLegendBarIdx = null;
    dom.legendRow1.innerHTML = "";
    dom.legendRow2.innerHTML = "";
    dom.legendRowCustom.innerHTML = "";
    dom.oscLegend.innerHTML = "";
    return;
  }
  const bars = currentChartData.bars;
  let idx = bars.length - 1;
  if (param && param.time != null && timeToIndexMap.has(param.time)) {
    idx = timeToIndexMap.get(param.time);
  }
  lastLegendBarIdx = idx;
  const b = bars[idx];
  const prevClose = idx > 0 ? bars[idx - 1].close : b.open;
  const diff = b.close - prevClose;
  const pct = prevClose > 0 ? (diff / prevClose) * 100 : 0;
  const up = b.close >= b.open;
  const valColor = up ? state.upColor : state.downColor;
  const diffColor = diff >= 0 ? state.upColor : state.downColor;
  const sign = diff >= 0 ? "+" : "";

  const exchangeLabel = currentChartData.convertedToUsd
    ? "BIST · USD ($)"
    : currentChartData.currency === "TRY"
    ? "BIST"
    : "USD";
  const tr = currentChartData.trails;

  dom.legendRow1.innerHTML = `
    <span class="legend-title">${currentChartData.symbol} · ${tfLabel(currentChartData.tf, true)} · ${exchangeLabel}</span>
    <span class="legend-live-dot" title="Aktif Veri"></span>
    <span class="legend-ohlc-val">A<b style="color:${valColor};margin-left:3px">${fmtPrice(b.open)}</b></span>
    <span class="legend-ohlc-val">Y<b style="color:${valColor};margin-left:3px">${fmtPrice(b.high)}</b></span>
    <span class="legend-ohlc-val">D<b style="color:${valColor};margin-left:3px">${fmtPrice(b.low)}</b></span>
    <span class="legend-ohlc-val">K<b style="color:${valColor};margin-left:3px">${fmtPrice(b.close)}</b></span>
    <span class="legend-ohlc-val" style="color:${diffColor}">${fmtPriceDiff(diff, currentChartData.currency)} (${sign}${pct.toFixed(2)}%)</span>
  `;

  const yapiOn = state.yapiUsdEnabled;
  const yapiName = getIndicatorDisplayName("yapi_usd");
  const yapiValsHtml = yapiOn
    ? `
      ${state.baseLines ? `<span style="color:#269764"><b>${fmtPrice(tr.fast[idx])}</b></span><span style="color:var(--tv-text)"><b>${fmtPrice(tr.mid[idx])}</b></span><span style="color:#b774d8"><b>${fmtPrice(tr.slow[idx])}</b></span>` : ""}
      ${state.longLines ? `<span style="color:#d17c12"><b>${fmtPrice(tr.long4[idx])}</b></span><span style="color:#4f76c5"><b>${fmtPrice(tr.floor5[idx])}</b></span>` : ""}
    `
    : `<span class="legend-alt-tag">Gizli</span>`;

  const teyitOn = state.yapiTeyitEnabled;
  const teyitName = getIndicatorDisplayName("yapi_teyit");
  const teyitData = currentChartData.teyit;
  let teyitValsHtml = `<span class="legend-alt-tag">Gizli</span>`;
  if (teyitOn) {
    if (teyitData?.fisher?.length) {
      const fVal = teyitData.fisher[idx];
      const fUp = Boolean(teyitData.fisherRising?.[idx]);
      const fCol = fUp ? "#269764" : "#94a3b8";
      const cA = teyitData.cloudA?.[idx];
      const cB = teyitData.cloudB?.[idx];
      let cloudTag = "Bulut bekleniyor";
      let cloudCol = "#73808c";
      if (cA != null && cB != null) {
        if (b.close > Math.max(cA, cB)) {
          cloudTag = "Bulut üstü";
          cloudCol = "#269764";
        } else if (b.close < Math.min(cA, cB)) {
          cloudTag = "Bulut altı";
          cloudCol = "#d84352";
        } else {
          cloudTag = "Bulut içi";
          cloudCol = "#d17c12";
        }
      }
      const fStr = fVal != null && Number.isFinite(fVal) ? `${fVal >= 0 ? "+" : ""}${fVal.toFixed(2)}` : "—";
      teyitValsHtml = `
        <span style="color:${fCol}"><b>F ${fStr} ${fUp ? "↑" : "↓"}</b></span>
        <span style="color:${cloudCol}"><b>${cloudTag}</b></span>
      `;
    } else {
      teyitValsHtml = `<span class="legend-alt-tag">Veri yenileyin</span>`;
    }
  }

  dom.legendRow2.innerHTML = `
    <div class="legend-ind-row ${yapiOn ? "" : "is-hidden"}">
      <span class="legend-ind-name" data-ind-rename="yapi_usd" title="İsmi değiştirmek için çift tıkla">${escHtml(yapiName)} (${state.n1}, ${state.n2}, ${state.n3}, ${state.n4}, ${state.n5})</span>
      <span class="legend-inline-actions">
        <button class="legend-mini-btn" data-ind-action="toggle" data-ind-id="yapi_usd" title="${yapiOn ? "İndikatörü Gizle" : "İndikatörü Göster"}">${yapiOn ? "👁" : "✕"}</button>
        <button class="legend-mini-btn" data-ind-action="settings" data-ind-id="yapi_usd" title="Gösterge Ayarları">⚙</button>
        <button class="legend-mini-btn" data-ind-action="rename" data-ind-id="yapi_usd" title="İsmi Değiştir">✎</button>
        <button class="legend-mini-btn" data-ind-action="backtest" data-ind-id="yapi_usd" title="Backtest Raporu">📊</button>
      </span>
      ${yapiValsHtml}
    </div>
    <div class="legend-ind-row ${teyitOn ? "" : "is-hidden"}">
      <span class="legend-ind-name legend-teyit-name" data-ind-rename="yapi_teyit" title="İsmi değiştirmek için çift tıkla">${escHtml(teyitName)} (${escHtml(state.teyitConfirmMode)}, F:${state.teyitFisherLen})</span>
      <span class="legend-inline-actions">
        <button class="legend-mini-btn" data-ind-action="toggle" data-ind-id="yapi_teyit" title="${teyitOn ? "İndikatörü Gizle" : "İndikatörü Göster"}">${teyitOn ? "👁" : "✕"}</button>
        <button class="legend-mini-btn" data-ind-action="settings" data-ind-id="yapi_teyit" title="Teyit & Bulut Ayarları">⚙</button>
        <button class="legend-mini-btn" data-ind-action="rename" data-ind-id="yapi_teyit" title="İsmi Değiştir">✎</button>
        <button class="legend-mini-btn" data-ind-action="backtest" data-ind-id="yapi_teyit" title="Backtest Raporu">📊</button>
      </span>
      ${teyitValsHtml}
    </div>
  `;

  const customRows = [];
  for (const script of customScripts) {
    const cached = customScriptResults.get(script.id)?.res;
    const dispName = getIndicatorDisplayName(script.id, cached);
    if (script.enabled && cached) {
      if (!cached.overlay) continue;
      const valsHtml = cached.plots
        .filter((p) => p.visible !== false)
        .map((p) => {
          const v = p.values?.[idx];
          const col = p.colors?.[idx] || p.color || "#9bb8ff";
          return `<span style="color:${escAttr(col)}" title="${escAttr(p.title || "")}"><b>${fmtPineLegendVal(v)}</b></span>`;
        })
        .join("");
      customRows.push(`
        <div class="legend-ind-row">
          <span class="legend-ind-name" style="color:#9bb8ff" data-ind-rename="${escAttr(script.id)}" title="İsmi değiştirmek için çift tıkla">ƒx ${escHtml(dispName)}${escHtml(formatIndParamsLabel(cached))}</span>
          <span class="legend-inline-actions">
            <button class="legend-mini-btn" data-ind-action="toggle" data-ind-id="${escAttr(script.id)}" title="Gizle">👁</button>
            <button class="legend-mini-btn" data-ind-action="settings" data-ind-id="${escAttr(script.id)}" title="Ayarlar">⚙</button>
            <button class="legend-mini-btn" data-ind-action="rename" data-ind-id="${escAttr(script.id)}" title="İsmi Değiştir">✎</button>
            <button class="legend-mini-btn" data-ind-action="code" data-ind-id="${escAttr(script.id)}" title="Kodu Düzenle">{}</button>
            <button class="legend-mini-btn" data-ind-action="backtest" data-ind-id="${escAttr(script.id)}" title="Backtest Raporu">📊</button>
            <button class="legend-mini-btn" data-ind-action="remove" data-ind-id="${escAttr(script.id)}" title="Kaldır">✕</button>
          </span>
          ${valsHtml}
        </div>
      `);
    } else if (!script.enabled) {
      const altTag = script.overlay === false ? "Alt Panel · Gizli" : "Gizli";
      customRows.push(`
        <div class="legend-ind-row is-hidden">
          <span class="legend-ind-name" data-ind-rename="${escAttr(script.id)}" title="İsmi değiştirmek için çift tıkla">ƒx ${escHtml(dispName)}</span>
          <span class="legend-alt-tag">${altTag}</span>
          <span class="legend-inline-actions">
            <button class="legend-mini-btn" data-ind-action="toggle" data-ind-id="${escAttr(script.id)}" title="Göster">👁</button>
            <button class="legend-mini-btn" data-ind-action="settings" data-ind-id="${escAttr(script.id)}" title="Ayarlar">⚙</button>
            <button class="legend-mini-btn" data-ind-action="rename" data-ind-id="${escAttr(script.id)}" title="İsmi Değiştir">✎</button>
            <button class="legend-mini-btn" data-ind-action="code" data-ind-id="${escAttr(script.id)}" title="Kodu Düzenle">{}</button>
            <button class="legend-mini-btn" data-ind-action="remove" data-ind-id="${escAttr(script.id)}" title="Kaldır">✕</button>
          </span>
        </div>
      `);
    }
  }
  dom.legendRowCustom.innerHTML = customRows.join("");
  renderOscLegend(idx);
}

function clearCustomSeries() {
  for (const s of customMainSeries) {
    try { chart.removeSeries(s); } catch { /* ignore */ }
  }
  customMainSeries = [];

  for (const item of customMainPriceLines) {
    try { item.series.removePriceLine(item.line); } catch { /* ignore */ }
  }
  customMainPriceLines = [];

  if (oscChart) {
    isSyncingRange = true;
    try {
      for (const s of customOscSeries) {
        try { oscChart.removeSeries(s); } catch { /* ignore */ }
      }
    } finally {
      isSyncingRange = false;
    }
  }
  customOscSeries = [];
  customMarkers = [];
  customScriptResults.clear();
  dom.legendRowCustom.innerHTML = "";
  dom.oscLegend.innerHTML = "";
}

function createPlotSeriesOnChart(targetChart, p, isHist = false) {
  const LC = window.LightweightCharts;
  if (isHist || p.style === "histogram") {
    return targetChart.addHistogramSeries({
      color: p.color,
      lastValueVisible: false,
      priceLineVisible: false
    });
  }
  const opts = {
    color: p.color,
    lineWidth: p.linewidth || 2,
    lastValueVisible: false,
    priceLineVisible: false
  };
  if (p.style === "stepline") opts.lineType = LC.LineType.WithSteps;
  if (p.style === "circles") {
    opts.lineVisible = false;
    opts.pointMarkersVisible = true;
    opts.pointMarkersRadius = 2.5;
  }
  return targetChart.addLineSeries(opts);
}

function runAllCustomScripts() {
  clearCustomSeries();
  if (!chart || !currentChartData?.bars?.length || typeof PineRuntime === "undefined") {
    dom.oscWrap.classList.add("hidden");
    updateLegend(null);
    resizeAllCharts();
    return;
  }

  const bars = currentChartData.bars;
  const enabled = customScripts.filter((s) => s.enabled);
  const oscResults = [];
  const mainSer = activeMainSeries();

  for (const script of enabled) {
    try {
      const res = PineRuntime.runPineScript(script.code, bars, {
        inputOverrides: script.inputOverrides || {},
        plotOverrides: script.plotOverrides || {}
      });
      customScriptResults.set(script.id, { res });
      script.overlay = res.overlay;
      if (res.title) script.name = res.title;

      if (res.overlay) {
        for (const p of res.plots) {
          if (p.visible === false) continue;
          const ser = createPlotSeriesOnChart(chart, p);
          const data = [];
          for (let i = 0; i < bars.length; i++) {
            const v = p.values[i];
            if (v != null && Number.isFinite(v)) {
              data.push({ time: bars[i].time, value: v, color: p.colors?.[i] || p.color });
            } else {
              data.push({ time: bars[i].time });
            }
          }
          ser.setData(data);
          customMainSeries.push(ser);
        }
        for (const hl of res.hlines) {
          const pl = mainSer.createPriceLine({
            price: hl.price,
            color: hl.color,
            lineWidth: 1,
            lineStyle: window.LightweightCharts.LineStyle.Dashed,
            axisLabelVisible: true,
            title: hl.title || ""
          });
          customMainPriceLines.push({ series: mainSer, line: pl });
        }
        if (res.markers?.length) {
          customMarkers.push(...res.markers);
        }
      } else {
        oscResults.push({ id: script.id, res });
      }
    } catch (err) {
      console.error(`Pine script error (${script.name}):`, err);
    }
  }

  if (oscResults.length > 0) {
    dom.oscWrap.classList.remove("hidden");
    initOscChart();
    isSyncingRange = true;
    try {
      for (const { res } of oscResults) {
        let scriptFirstSeries = null;
        for (const p of res.plots) {
          if (p.visible === false) continue;
          const ser = createPlotSeriesOnChart(oscChart, p);
          const data = [];
          for (let i = 0; i < bars.length; i++) {
            const v = p.values[i];
            if (v != null && Number.isFinite(v)) {
              data.push({ time: bars[i].time, value: v, color: p.colors?.[i] || p.color });
            } else {
              data.push({ time: bars[i].time });
            }
          }
          ser.setData(data);
          customOscSeries.push(ser);
          if (!scriptFirstSeries) scriptFirstSeries = ser;
        }
        if (scriptFirstSeries) {
          for (const hl of res.hlines) {
            scriptFirstSeries.createPriceLine({
              price: hl.price,
              color: hl.color,
              lineWidth: 1,
              lineStyle: window.LightweightCharts.LineStyle.Dashed,
              axisLabelVisible: true,
              title: hl.title || ""
            });
          }
        }
      }
    } finally {
      isSyncingRange = false;
    }
    setTimeout(() => {
      resizeAllCharts();
      const mainRange = chart.timeScale().getVisibleLogicalRange();
      if (mainRange && oscChart) {
        isSyncingRange = true;
        try { oscChart.timeScale().setVisibleLogicalRange(mainRange); } catch { /* ignore */ } finally { isSyncingRange = false; }
      }
    }, 10);
  } else {
    isSyncingRange = true;
    try {
      dom.oscWrap.classList.add("hidden");
      resizeAllCharts();
    } finally {
      isSyncingRange = false;
    }
  }

  applyCombinedMarkers();
  const preservedParam =
    lastLegendBarIdx != null && lastLegendBarIdx < bars.length && bars[lastLegendBarIdx]
      ? { time: bars[lastLegendBarIdx].time }
      : null;
  updateLegend(preservedParam);
}

function handleIndicatorLegendAction(action, id) {
  if (!id) return;
  if (id === "yapi_usd") {
    if (action === "toggle") toggleLayerKey("yapiUsdEnabled");
    else if (action === "settings") openSettingsModal();
    else if (action === "rename") openRenameIndicatorModal("yapi_usd");
    else if (action === "backtest") openBacktestModal("yapi_usd");
    return;
  }
  if (id === "yapi_teyit") {
    if (action === "toggle") toggleLayerKey("yapiTeyitEnabled");
    else if (action === "settings") openTeyitSettingsModal();
    else if (action === "rename") openRenameIndicatorModal("yapi_teyit");
    else if (action === "backtest") openBacktestModal("yapi_teyit");
    return;
  }

  const script = customScripts.find((s) => s.id === id);
  if (!script) return;

  if (action === "toggle") {
    script.enabled = !script.enabled;
    savePineScripts(customScripts);
    renderPineChips();
    renderIndicatorsMenu();
    runAllCustomScripts();
    if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
  } else if (action === "settings") {
    openCustomSettingsModal(id);
  } else if (action === "rename") {
    openRenameIndicatorModal(id);
  } else if (action === "code") {
    activeEditScriptId = id;
    togglePineDrawer(true);
  } else if (action === "backtest") {
    openBacktestModal(id);
  } else if (action === "remove") {
    customScripts = customScripts.filter((x) => x.id !== id);
    if (activeEditScriptId === id) activeEditScriptId = customScripts[0]?.id || null;
    if (editingCustomSettingsId === id) {
      editingCustomSettingsId = null;
      dom.indSettingsModal.classList.add("hidden");
    }
    savePineScripts(customScripts);
    renderPineChips();
    renderIndicatorsMenu();
    if (!dom.pineDrawer.classList.contains("hidden")) loadActiveScriptIntoEditor();
    runAllCustomScripts();
    if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
  }
}

function renderCustomSettingsModal() {
  const script = customScripts.find((s) => s.id === editingCustomSettingsId);
  if (!script || typeof PineRuntime === "undefined") {
    dom.indSettingsModal.classList.add("hidden");
    return;
  }
  let res = null;
  try {
    res = PineRuntime.runPineScript(script.code, currentChartData?.bars || [], {
      inputOverrides: script.inputOverrides || {},
      plotOverrides: script.plotOverrides || {}
    });
  } catch (err) {
    dom.indSetTitle.textContent = `${getIndicatorDisplayName(script.id)} — Ayarlar`;
    if (dom.indSetNameInput) dom.indSetNameInput.value = getIndicatorDisplayName(script.id);
    dom.indSetInputsSection.classList.remove("hidden");
    dom.indSetInputsList.innerHTML = `<div style="color:#ef5350;font-size:12px">${escHtml(err.message || "Script okunamadı")}</div>`;
    dom.indSetStyleSection.classList.add("hidden");
    return;
  }

  const dispName = getIndicatorDisplayName(script.id, res);
  dom.indSetTitle.textContent = `${dispName} — Ayarlar`;
  if (dom.indSetNameInput) dom.indSetNameInput.value = dispName;

  const inputs = res.inputs || [];
  const plots = res.plots || [];

  if (inputs.length > 0) {
    dom.indSetInputsSection.classList.remove("hidden");
    dom.indSetInputsList.innerHTML = inputs
      .map((inp) => {
        const label = escHtml(inp.title || inp.key);
        const keyAttr = escAttr(inp.key);
        let ctrlHtml = "";
        if (inp.kind === "bool") {
          ctrlHtml = `<label class="ind-set-check"><input type="checkbox" data-inp-key="${keyAttr}" data-inp-kind="bool" ${inp.value ? "checked" : ""} /> <span>${inp.value ? "Açık" : "Kapalı"}</span></label>`;
        } else if (inp.kind === "color") {
          ctrlHtml = `<input type="color" class="ind-set-color" data-inp-key="${keyAttr}" data-inp-kind="color" value="${toColorPickerHex(inp.value, "#2962ff")}" />`;
        } else if (inp.kind === "source") {
          const opts = Array.isArray(inp.options) && inp.options.length
            ? inp.options
            : ["close", "open", "high", "low", "hl2", "hlc3", "ohlc4"];
          const srcNames = {
            close: "close (Kapanış)",
            open: "open (Açılış)",
            high: "high (Yüksek)",
            low: "low (Düşük)",
            hl2: "hl2",
            hlc3: "hlc3",
            ohlc4: "ohlc4"
          };
          ctrlHtml = `<select class="ind-set-select" data-inp-key="${keyAttr}" data-inp-kind="source">${opts
            .map((o) => `<option value="${escAttr(o)}" ${o === inp.value ? "selected" : ""}>${escHtml(srcNames[o] || o)}</option>`)
            .join("")}</select>`;
        } else if (inp.kind === "string" && Array.isArray(inp.options) && inp.options.length) {
          ctrlHtml = `<select class="ind-set-select" data-inp-key="${keyAttr}" data-inp-kind="string">${inp.options
            .map((o) => `<option value="${escAttr(o)}" ${o === inp.value ? "selected" : ""}>${escHtml(o)}</option>`)
            .join("")}</select>`;
        } else if (inp.kind === "int" || inp.kind === "float") {
          const step = inp.step != null ? inp.step : inp.kind === "int" ? 1 : 0.1;
          const minAttr = inp.minval != null ? `min="${inp.minval}"` : "";
          const maxAttr = inp.maxval != null ? `max="${inp.maxval}"` : "";
          ctrlHtml = `<input type="number" class="ind-set-input" data-inp-key="${keyAttr}" data-inp-kind="${inp.kind}" value="${escAttr(String(inp.value))}" step="${step}" ${minAttr} ${maxAttr} />`;
        } else {
          ctrlHtml = `<input type="text" class="ind-set-input" data-inp-key="${keyAttr}" data-inp-kind="string" value="${escAttr(String(inp.value ?? ""))}" />`;
        }
        return `<div class="ind-set-row"><label class="ind-set-lbl">${label}</label>${ctrlHtml}</div>`;
      })
      .join("");
  } else if (plots.length === 0) {
    dom.indSetInputsSection.classList.remove("hidden");
    dom.indSetInputsList.innerHTML = `<div style="color:var(--tv-dim);font-size:12px">Bu scriptte input.* veya plot() ayarı bulunamadı.</div>`;
  } else {
    dom.indSetInputsSection.classList.add("hidden");
    dom.indSetInputsList.innerHTML = "";
  }

  if (plots.length > 0) {
    dom.indSetStyleSection.classList.remove("hidden");
    dom.indSetStyleList.innerHTML = plots
      .map((p) => {
        const keyAttr = escAttr(p.key);
        const w = Number(p.linewidth || 2);
        return `
          <div class="ind-set-style-row" data-plot-key="${keyAttr}">
            <label class="ind-set-style-left">
              <input type="checkbox" class="ind-plot-vis" data-plot-key="${keyAttr}" ${p.visible !== false ? "checked" : ""} />
              <span class="ind-set-plot-name" title="${escAttr(p.title || p.key)}">${escHtml(p.title || p.key)}</span>
            </label>
            <div class="ind-set-style-controls">
              <input type="color" class="ind-set-color ind-plot-color" data-plot-key="${keyAttr}" value="${toColorPickerHex(p.color, "#2962ff")}" title="Çizgi Rengi" />
              <select class="ind-set-select ind-set-width ind-plot-width" data-plot-key="${keyAttr}" title="Kalınlık">
                <option value="1" ${w === 1 ? "selected" : ""}>1px</option>
                <option value="2" ${w === 2 ? "selected" : ""}>2px</option>
                <option value="3" ${w === 3 ? "selected" : ""}>3px</option>
                <option value="4" ${w === 4 ? "selected" : ""}>4px</option>
              </select>
            </div>
          </div>
        `;
      })
      .join("");
  } else {
    dom.indSetStyleSection.classList.add("hidden");
    dom.indSetStyleList.innerHTML = "";
  }
}

function openCustomSettingsModal(scriptId) {
  const script = customScripts.find((s) => s.id === scriptId);
  if (!script) return;
  editingCustomSettingsId = scriptId;
  if (!script.inputOverrides) script.inputOverrides = {};
  if (!script.plotOverrides) script.plotOverrides = {};
  renderCustomSettingsModal();
  dom.indSettingsModal.classList.remove("hidden");
}

function applyCombinedMarkers() {
  if (!currentChartData) return;
  const showBoth = state.yapiUsdEnabled && state.yapiTeyitEnabled;
  const builtIn1 = state.yapiUsdEnabled
    ? (currentChartData.markers || []).filter((m) => {
        if (m.kind === "signal") return state.showSignals;
        if (m.kind === "plan") return state.showPlan;
        return false;
      })
    : [];
  const builtIn2 = state.yapiTeyitEnabled
    ? (currentChartData.teyit?.markers || [])
        .filter((m) => {
          if (m.kind === "signal") return state.teyitShowSignals;
          if (m.kind === "plan") return state.teyitShowPlan;
          return false;
        })
        .map((m) =>
          showBoth
            ? { ...m, text: `T·${m.text === "RİSKLİ AL" ? "RİSKLİ" : m.text}` }
            : m
        )
    : [];
  const combined = [...builtIn1, ...builtIn2, ...customMarkers].sort((a, b) => a.time - b.time);

  for (const ser of [candleSeries, lineMainSeries, areaMainSeries, barMainSeries]) {
    if (ser) ser.setMarkers(ser === activeMainSeries() ? combined : []);
  }
}

function applyChartRender(fitContent = false, explicitLogicalRange = null) {
  if (!chart || !currentChartData || currentChartData.empty) return;
  const data = currentChartData;
  const bars = data.bars;
  const LC = window.LightweightCharts;
  const prevLogicalRange = !fitContent && !explicitLogicalRange && chart ? chart.timeScale().getVisibleLogicalRange() : null;
  const symbolChanged = lastRenderedSymbol === null || lastRenderedSymbol !== data.symbol;
  const currencyChanged = lastRenderedCurrency !== null && lastRenderedCurrency !== data.currency;

  if (fullChartData?.bars?.length && fullTimeToIndexMap.size !== fullChartData.bars.length) {
    rebuildFullTimeIndexMap();
  }

  applyThemeToUi();

  const rightPriceOpts = {
    mode: state.logScale ? LC.PriceScaleMode.Logarithmic : LC.PriceScaleMode.Normal
  };
  if (symbolChanged || currencyChanged) {
    rightPriceOpts.autoScale = true;
    state.autoScale = true;
    dom.scaleAutoBtn?.classList.toggle("active", true);
  }

  chart.applyOptions({
    watermark: {
      text: `${data.symbol} · ${tfLabel(data.tf, true)}${data.convertedToUsd ? " · USD" : ""}${replayState.mode === "active" ? " · REPLAY" : ""}`
    },
    rightPriceScale: rightPriceOpts
  });
  lastRenderedSymbol = data.symbol;
  lastRenderedCurrency = data.currency;

  timeToIndexMap = new Map();
  const useCandles = state.chartType === "candles";
  const useLine = state.chartType === "line";
  const useArea = state.chartType === "area";
  const useBars = state.chartType === "bars";
  const candleData = useCandles ? [] : null;
  const barData = useBars ? [] : null;
  const lineData = (useLine || useArea) ? [] : null;

  const useSignalBars = state.candleColorMode === "signal";

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    timeToIndexMap.set(b.time, i);
    const barRawColor = !useSignalBars
      ? null
      : state.yapiUsdEnabled && state.showSignals && state.paintBars
      ? b.barColor
      : state.yapiTeyitEnabled && state.teyitShowSignals && state.teyitPaintBars
      ? data.teyit?.barColors?.[i]
      : state.yapiUsdEnabled
      ? b.barColor
      : state.yapiTeyitEnabled
      ? data.teyit?.barColors?.[i]
      : null;
    const sigCol = barRawColor ? mapSignalColor(barRawColor) : null;

    if (candleData) {
      candleData.push(
        sigCol
          ? { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, color: sigCol, borderColor: sigCol, wickColor: sigCol }
          : { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }
      );
    }
    if (barData) {
      barData.push(
        sigCol
          ? { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, color: sigCol }
          : { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }
      );
    }
    if (lineData) {
      lineData.push({ time: b.time, value: b.close });
    }
  }

  let mainPriceFormat = { type: "price", precision: 2, minMove: 0.01 };
  if (data.currency === "USD") {
    const refPx = bars[bars.length - 1]?.close ?? 10;
    const prec = refPx < 1 ? 4 : refPx < 10 ? 3 : 2;
    const minMove = refPx < 1 ? 0.0001 : refPx < 10 ? 0.001 : 0.01;
    mainPriceFormat = {
      type: "custom",
      minMove,
      formatter: (p) => (Number.isFinite(p) ? `$${p.toFixed(prec)}` : "")
    };
  }

  const syncSeriesData = (ser, visible, seriesData, extraOpts = null) => {
    ser.applyOptions(extraOpts ? { visible, ...extraOpts } : { visible });
    if (visible && seriesData) {
      ser.setData(seriesData);
      populatedSeries.add(ser);
    } else if (!visible && populatedSeries.has(ser)) {
      ser.setData([]);
      populatedSeries.delete(ser);
    }
  };

  syncSeriesData(candleSeries, useCandles, candleData, { priceFormat: mainPriceFormat });
  syncSeriesData(barMainSeries, useBars, barData, { priceFormat: mainPriceFormat });
  syncSeriesData(lineMainSeries, useLine, lineData, { priceFormat: mainPriceFormat });
  syncSeriesData(areaMainSeries, useArea, lineData, { priceFormat: mainPriceFormat });

  // Volume histogram
  syncSeriesData(
    volumeSeries,
    state.showVolume,
    state.showVolume
      ? bars.map((b) => ({
          time: b.time,
          value: b.volume || 0,
          color: b.close >= b.open ? hexToRgba(state.upColor, 0.35) : hexToRgba(state.downColor, 0.35)
        }))
      : null
  );

  const setSeriesIfVisible = (ser, visible, values) => {
    syncSeriesData(ser, visible, visible ? buildLineSeriesData(bars, values) : null);
  };

  const yapiOn = state.yapiUsdEnabled;
  const teyitOn = state.yapiTeyitEnabled;
  const anyBuiltIn = yapiOn || teyitOn;

  // Trails
  const baseVis = anyBuiltIn && state.baseLines;
  const longVis = anyBuiltIn && state.longLines;
  setSeriesIfVisible(sFast, baseVis, data.trails.fast);
  setSeriesIfVisible(sMid, baseVis, data.trails.mid);
  setSeriesIfVisible(sSlow, baseVis, data.trails.slow);
  setSeriesIfVisible(sLong4, longVis, data.trails.long4);
  setSeriesIfVisible(sFloor5, longVis, data.trails.floor5);

  // Potential
  const potVis = anyBuiltIn && state.showPotential;
  setSeriesIfVisible(sPotHi, potVis, data.potentialHigh);
  setSeriesIfVisible(sPotLo, potVis, data.potentialLow);

  // Weekly & Monthly Support
  const sup = data.support || {};
  const wVis = anyBuiltIn && state.showSupport && Boolean(sup.belowWeek);
  const mVis = anyBuiltIn && state.showSupport && Boolean(sup.belowMonth);
  setSeriesIfVisible(sWLo, wVis, sup.wLo);
  setSeriesIfVisible(sWHi, wVis, sup.wHi);
  setSeriesIfVisible(sWKey, wVis, sup.wKey);
  setSeriesIfVisible(sMKey, mVis, sup.mKey);

  // Classic Trade plan
  const pl = data.plan || {};
  const planVis = yapiOn && state.showPlan;
  setSeriesIfVisible(sEntry, planVis, pl.entry);
  setSeriesIfVisible(sStop, planVis, pl.stop);
  setSeriesIfVisible(sTarget, planVis, pl.target);

  // Daily & Weekly Reference EMAs
  for (const key of ["e13", "e34", "e89", "e200", "e500"]) {
    const vis = anyBuiltIn && state.dailyRefs && (data.dailyRefs[key]?.length > 0);
    setSeriesIfVisible(sDayRefs[key], vis, data.dailyRefs[key] || []);
  }
  for (const key of ["e34", "e55", "e89", "e144"]) {
    const vis = anyBuiltIn && state.weeklyRefs && (data.weeklyRefs[key]?.length > 0);
    setSeriesIfVisible(sWeekRefs[key], vis, data.weeklyRefs[key] || []);
  }

  // Yapı Teyit (Ichimoku Bulutu + Teyitli İşlem Planı)
  const td = data.teyit || {};
  const tPl = td.plan || {};
  if (sCloudA && sCloudB) {
    const cloudVis = teyitOn && state.teyitDrawCloud;
    setSeriesIfVisible(sCloudA, cloudVis, td.cloudA || []);
    setSeriesIfVisible(sCloudB, cloudVis, td.cloudB || []);
  }
  if (sTeyitEntry && sTeyitStop && sTeyitTarget) {
    const tPlanVis = teyitOn && state.teyitShowPlan;
    setSeriesIfVisible(sTeyitEntry, tPlanVis, tPl.entry || []);
    setSeriesIfVisible(sTeyitStop, tPlanVis, tPl.stop || []);
    setSeriesIfVisible(sTeyitTarget, tPlanVis, tPl.target || []);
  }

  if (fitContent) lastLegendBarIdx = null;
  runAllCustomScripts();

  if (pendingTfViewport && !symbolChanged) {
    isSyncingRange = true;
    try {
      if (pendingTfViewport.atLiveEdge) {
        const to = (bars.length - 1) + pendingTfViewport.rightPad;
        chart.timeScale().setVisibleLogicalRange({
          from: to - pendingTfViewport.span,
          to
        });
      } else {
        const centerIdx = findLogicalIndex(pendingTfViewport.centerTime) ?? (bars.length - 1);
        const half = pendingTfViewport.span / 2;
        chart.timeScale().setVisibleLogicalRange({
          from: centerIdx - half,
          to: centerIdx + half
        });
      }
      const syncedRange = chart.timeScale().getVisibleLogicalRange();
      if (syncedRange && oscChart && !dom.oscWrap.classList.contains("hidden")) {
        oscChart.timeScale().setVisibleLogicalRange(syncedRange);
      }
    } catch {
      // ignore
    } finally {
      isSyncingRange = false;
    }
    pendingTfViewport = null;
  } else if (explicitLogicalRange) {
    isSyncingRange = true;
    try {
      chart.timeScale().setVisibleLogicalRange(explicitLogicalRange);
      const syncedRange = chart.timeScale().getVisibleLogicalRange();
      if (syncedRange && oscChart && !dom.oscWrap.classList.contains("hidden")) {
        oscChart.timeScale().setVisibleLogicalRange(syncedRange);
      }
    } catch {
      // ignore
    } finally {
      isSyncingRange = false;
    }
  } else if (fitContent) {
    pendingTfViewport = null;
    const visibleBars = Math.min(180, bars.length);
    isSyncingRange = true;
    try {
      const targetRange = {
        from: Math.max(0, bars.length - visibleBars),
        to: bars.length + 18
      };
      chart.timeScale().setVisibleLogicalRange(targetRange);
      if (oscChart && !dom.oscWrap.classList.contains("hidden")) {
        oscChart.timeScale().setVisibleLogicalRange(targetRange);
      }
    } finally {
      isSyncingRange = false;
    }
  } else if (prevLogicalRange) {
    isSyncingRange = true;
    try {
      chart.timeScale().setVisibleLogicalRange(prevLogicalRange);
      if (oscChart && !dom.oscWrap.classList.contains("hidden")) {
        oscChart.timeScale().setVisibleLogicalRange(prevLogicalRange);
      }
    } catch {
      // ignore
    } finally {
      isSyncingRange = false;
    }
  }

  dom.triggerSymbolText.textContent = data.symbol;
  dom.headerFxBadge.textContent = data.panel?.usdTry != null
    ? `USD/TRY: ${data.panel.usdTry.toFixed(4)}`
    : "USD/TRY: —";

  updateLegend(null);
  renderPanel();
  renderSummaryCard();
  syncDrawingsVisibilityUi();
  drawOverlay();
  scheduleOverlayFallbackSync();
  if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
}

// Geometry & clipping helpers for hit-testing and crisp canvas rendering
function clipSegmentToRect(x1, y1, x2, y2, minX, minY, maxX, maxY) {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks = [
    [-dx, x1 - minX],
    [dx, maxX - x1],
    [-dy, y1 - minY],
    [dy, maxY - y1]
  ];
  for (let i = 0; i < 4; i++) {
    const p = checks[i][0];
    const q = checks[i][1];
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }
  return [x1 + t0 * dx, y1 + t0 * dy, x1 + t1 * dx, y1 + t1 * dy];
}

function clampBoxToPane(left, top, right, bot, paneW, paneH, pad = 40) {
  if (right < -pad || left > paneW + pad || bot < -pad || top > paneH + pad) {
    return null;
  }
  return {
    left: Math.max(-pad, left),
    top: Math.max(-pad, top),
    right: Math.min(paneW + pad, right),
    bot: Math.min(paneH + pad, bot)
  };
}

function distPointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function getDrawingPixelCoords() {
  const series = activeMainSeries();
  const metrics = getChartPaneMetrics();
  if (!chart || !series || !metrics) return null;
  const drw = getSymbolDrawings(getActiveDrawingKey());
  return { series, paneW: metrics.paneW, paneH: metrics.paneH, drw };
}

function hitTestDrawing(mx, my) {
  if (!state.showUserDrawings) return null;
  const ctxInfo = getDrawingPixelCoords();
  if (!ctxInfo) return null;
  const { series, paneW, drw } = ctxInfo;
  const ctx = dom.canvas.getContext("2d");

  // 1. Texts
  for (let i = drw.texts.length - 1; i >= 0; i--) {
    const tx = drw.texts[i];
    const x = timeToX(tx.time, tx.frac || 0);
    const y = series.priceToCoordinate(tx.price);
    if (x == null || y == null) continue;
    const fontSize = tx.width >= 4 ? 15 : tx.width >= 2.5 ? 13 : 11.5;
    ctx.font = `700 ${fontSize}px Trebuchet MS, sans-serif`;
    const displayTxt = (tx.locked ? "🔒 " : "") + tx.text;
    const w = ctx.measureText(displayTxt).width + 12;
    const h = fontSize + 10;
    if (mx >= x - 6 && mx <= x - 6 + w && my >= y - h / 2 && my <= y + h / 2) {
      return { type: "texts", id: tx.id };
    }
  }

  // 2. Trendlines
  for (let i = drw.trendlines.length - 1; i >= 0; i--) {
    const tl = drw.trendlines[i];
    const x1 = barTimeToX(tl.p1.time);
    const y1 = series.priceToCoordinate(tl.p1.price);
    const x2 = barTimeToX(tl.p2.time);
    const y2 = series.priceToCoordinate(tl.p2.price);
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    const collapsed = Math.hypot(x2 - x1, y2 - y1) < 2;
    const tickHalf = Math.max(4, getApproxBarSpacingPx() * 0.35);
    const hitX1 = collapsed ? x1 - tickHalf : x1;
    const hitX2 = collapsed ? x1 + tickHalf : x2;
    if (distPointToSegment(mx, my, hitX1, y1, hitX2, y2) <= 9) {
      return { type: "trendlines", id: tl.id };
    }
  }

  // 3. Horizontal lines
  for (let i = drw.hlines.length - 1; i >= 0; i--) {
    const hl = drw.hlines[i];
    const y = series.priceToCoordinate(hl.price);
    if (y == null) continue;
    if (mx >= 0 && mx <= paneW && Math.abs(my - y) <= 8) {
      return { type: "hlines", id: hl.id };
    }
  }

  // 4. Brushes
  for (let i = drw.brushes.length - 1; i >= 0; i--) {
    const br = drw.brushes[i];
    const pts = br.points || [];
    for (let j = 1; j < pts.length; j++) {
      const x1 = timeToX(pts[j - 1].time, pts[j - 1].frac || 0);
      const y1 = series.priceToCoordinate(pts[j - 1].price);
      const x2 = timeToX(pts[j].time, pts[j].frac || 0);
      const y2 = series.priceToCoordinate(pts[j].price);
      if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
      if (distPointToSegment(mx, my, x1, y1, x2, y2) <= 10) {
        return { type: "brushes", id: br.id };
      }
    }
  }

  // 5. Rectangles
  for (let i = drw.rects.length - 1; i >= 0; i--) {
    const rc = drw.rects[i];
    const x1 = barTimeToX(rc.p1.time);
    const y1 = series.priceToCoordinate(rc.p1.price);
    const x2 = barTimeToX(rc.p2.time);
    const y2 = series.priceToCoordinate(rc.p2.price);
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    let left = Math.min(x1, x2);
    let right = Math.max(x1, x2);
    if (right - left < 2) {
      const halfW = Math.max(4, getApproxBarSpacingPx() * 0.35);
      left = x1 - halfW;
      right = x1 + halfW;
    }
    const top = Math.min(y1, y2);
    const bot = Math.max(y1, y2);
    if (mx >= left - 6 && mx <= right + 6 && my >= top - 6 && my <= bot + 6) {
      return { type: "rects", id: rc.id };
    }
  }

  // 6. Long / Short Positions
  for (let i = (drw.positions || []).length - 1; i >= 0; i--) {
    const pos = drw.positions[i];
    const x1 = barTimeToX(pos.time1);
    const x2Raw = barTimeToX(pos.time2);
    if (x1 == null) continue;
    const left = Math.min(x1, x2Raw ?? x1);
    const right = Math.max(Math.max(x1, x2Raw ?? x1), left + 140);
    const yE = series.priceToCoordinate(pos.entry);
    const yS = series.priceToCoordinate(pos.stop);
    const yT = series.priceToCoordinate(pos.target);
    if (yE == null || yS == null || yT == null) continue;
    const top = Math.min(yE, yS, yT);
    const bot = Math.max(yE, yS, yT);
    if (mx >= left - 6 && mx <= right + 6 && my >= top - 6 && my <= bot + 6) {
      return { type: "positions", id: pos.id };
    }
  }

  // 7. Fibonacci Retracements
  for (let i = (drw.fibs || []).length - 1; i >= 0; i--) {
    const fb = drw.fibs[i];
    const x1 = barTimeToX(fb.p1.time);
    const y1 = series.priceToCoordinate(fb.p1.price);
    const x2 = barTimeToX(fb.p2.time);
    const y2 = series.priceToCoordinate(fb.p2.price);
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    if (distPointToSegment(mx, my, x1, y1, x2, y2) <= 9) {
      return { type: "fibs", id: fb.id };
    }
    const xStart = Math.min(x1, x2);
    const xEnd = Math.max(Math.max(x1, x2), xStart + 120);
    if (mx >= xStart - 8 && mx <= xEnd + 8) {
      const span = fb.p1.price - fb.p2.price;
      for (const lvl of FIB_LEVELS) {
        const py = series.priceToCoordinate(fb.p2.price + span * lvl.r);
        if (py != null && Math.abs(my - py) <= 7) {
          return { type: "fibs", id: fb.id };
        }
      }
    }
  }

  return null;
}

function getDrawingObject(ref) {
  if (!ref) return null;
  const drw = getSymbolDrawings(getActiveDrawingKey());
  return (drw[ref.type] || []).find((d) => d.id === ref.id) || null;
}

function getDrawingHandles(ref, obj, series, paneW) {
  if (!ref || !obj || !series) return [];
  if (ref.type === "trendlines" || ref.type === "fibs") {
    const x1 = barTimeToX(obj.p1.time);
    const y1 = series.priceToCoordinate(obj.p1.price);
    const x2 = barTimeToX(obj.p2.time);
    const y2 = series.priceToCoordinate(obj.p2.price);
    const out = [];
    if (x1 != null && y1 != null) out.push({ handle: "p1", x: x1, y: y1, cursor: "grab" });
    if (x2 != null && y2 != null) out.push({ handle: "p2", x: x2, y: y2, cursor: "grab" });
    return out;
  }
  if (ref.type === "hlines") {
    const y = series.priceToCoordinate(obj.price);
    return y == null ? [] : [{ handle: "price", x: paneW * 0.5, y, cursor: "ns-resize" }];
  }
  if (ref.type === "rects") {
    const x1 = barTimeToX(obj.p1.time);
    const y1 = series.priceToCoordinate(obj.p1.price);
    const x2 = barTimeToX(obj.p2.time);
    const y2 = series.priceToCoordinate(obj.p2.price);
    if (x1 == null || y1 == null || x2 == null || y2 == null) return [];
    const diagCursor = (ax, ay, bx, by) => ((ax - bx) * (ay - by) >= 0 ? "nwse-resize" : "nesw-resize");
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    return [
      { handle: "p1", x: x1, y: y1, cursor: diagCursor(x1, y1, x2, y2) },
      { handle: "p2", x: x2, y: y2, cursor: diagCursor(x2, y2, x1, y1) },
      { handle: "p1x_p2y", x: x1, y: y2, cursor: diagCursor(x1, y2, x2, y1) },
      { handle: "p2x_p1y", x: x2, y: y1, cursor: diagCursor(x2, y1, x1, y2) },
      { handle: "edge_p1x", x: x1, y: midY, cursor: "ew-resize" },
      { handle: "edge_p2x", x: x2, y: midY, cursor: "ew-resize" },
      { handle: "edge_p1y", x: midX, y: y1, cursor: "ns-resize" },
      { handle: "edge_p2y", x: midX, y: y2, cursor: "ns-resize" }
    ];
  }
  if (ref.type === "positions") {
    const x1 = barTimeToX(obj.time1);
    const x2Raw = barTimeToX(obj.time2);
    if (x1 == null) return [];
    const left = Math.min(x1, x2Raw ?? x1);
    const right = Math.max(Math.max(x1, x2Raw ?? x1), left + 140);
    const midX = (left + right) / 2;
    const yEntry = series.priceToCoordinate(obj.entry);
    const yStop = series.priceToCoordinate(obj.stop);
    const yTarget = series.priceToCoordinate(obj.target);
    const out = [];
    if (yTarget != null) out.push({ handle: "target", x: midX, y: yTarget, cursor: "ns-resize", color: "#26a69a" });
    if (yStop != null) out.push({ handle: "stop", x: midX, y: yStop, cursor: "ns-resize", color: "#ef5350" });
    if (yEntry != null) {
      out.push({ handle: "entry", x: left, y: yEntry, cursor: "ns-resize", color: "#2962ff" });
      out.push({ handle: "rightEdge", x: right, y: yEntry, cursor: "ew-resize", color: "#2962ff" });
    }
    return out;
  }
  return [];
}

function hitTestHandle(mx, my) {
  if (!state.showUserDrawings || !selectedDrawing) return null;
  const obj = getDrawingObject(selectedDrawing);
  if (!obj || obj.locked) return null;
  const ctxInfo = getDrawingPixelCoords();
  if (!ctxInfo) return null;
  const handles = getDrawingHandles(selectedDrawing, obj, ctxInfo.series, ctxInfo.paneW);
  for (const h of handles) {
    if (Math.hypot(mx - h.x, my - h.y) <= 9) {
      return h;
    }
  }
  return null;
}

function drawControlHandles(ctx, handles, fallbackColor, locked = false) {
  if (locked) return;
  ctx.save();
  for (const h of handles) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = h.color || fallbackColor || "#2962ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function syncDrawingsVisibilityUi() {
  const btn = dom?.toggleDrawingsBtn;
  if (!btn) return;
  const visible = state.showUserDrawings !== false;
  btn.classList.toggle("active", visible);
  btn.classList.toggle("drawings-hidden", !visible);
  btn.querySelector(".eye-open-icon")?.classList.toggle("hidden", !visible);
  btn.querySelector(".eye-off-icon")?.classList.toggle("hidden", visible);

  const sym = getActiveDrawingKey();
  const cnt = countSymbolDrawings(sym);
  const usdTag = currentChartData?.convertedToUsd ? " (USD)" : "";
  btn.title = visible
    ? `Çizimleri Gizle (Alt+H) · ${cnt} çizim kayıtlı${usdTag}`
    : `Çizimler Gizli (Göster: Alt+H) · ${cnt} çizim güvende${usdTag}`;
}

function toggleUserDrawingsVisibility() {
  state.showUserDrawings = !(state.showUserDrawings !== false);
  if (!state.showUserDrawings) {
    selectedDrawing = null;
    hoveredDrawing = null;
    draftPoint = null;
    draftPoints = [];
    isBrushing = false;
    lastBrushPx = null;
    brushDraftPoints = null;
    closeInlineTextInput();
    if (activeTool !== "crosshair" && activeTool !== "ruler") {
      setDrawingTool("crosshair");
    }
  }
  saveState(state);
  syncToolbarUi();
  syncDrawToolbar();
  drawOverlay();
}

function deleteDrawing(ref) {
  if (!ref) return;
  const target = getDrawingObject(ref);
  if (target?.locked) {
    dom.drawHint.textContent = "🔒 Bu çizim kilitli! Silmek için önce araç çubuğundan kilidi açın.";
    dom.drawHint.classList.remove("hidden");
    return;
  }
  pushDrawUndoSnapshot();
  const sym = getActiveDrawingKey();
  const drw = getSymbolDrawings(sym);
  drw[ref.type] = (drw[ref.type] || []).filter((d) => d.id !== ref.id);
  saveAllDrawings(drawingsBySymbol);
  if (selectedDrawing?.id === ref.id) selectedDrawing = null;
  if (hoveredDrawing?.id === ref.id) hoveredDrawing = null;
  syncDrawToolbar();
  drawOverlay();
}

function syncDrawToolbar() {
  const showBar =
    activeTool === "trendline" ||
    activeTool === "hline" ||
    activeTool === "rect" ||
    activeTool === "fib" ||
    activeTool === "longPos" ||
    activeTool === "shortPos" ||
    activeTool === "brush" ||
    activeTool === "text" ||
    selectedDrawing != null;

  dom.drawToolbar.classList.toggle("hidden", !showBar);

  const selObj = getDrawingObject(selectedDrawing);
  const curColor = selObj?.color || state.drawColor;
  const curWidth = selObj?.width || state.drawWidth;
  const curStyle = selObj?.lineStyle || state.drawLineStyle || "solid";

  for (const sw of dom.drawSwatches.querySelectorAll(".swatch")) {
    sw.classList.toggle("active", sw.dataset.color.toLowerCase() === curColor.toLowerCase());
  }
  for (const wb of dom.drawWidths.querySelectorAll(".width-btn")) {
    wb.classList.toggle("active", Number(wb.dataset.width) === Number(curWidth));
  }
  if (dom.drawStyles) {
    for (const sb of dom.drawStyles.querySelectorAll(".style-btn")) {
      sb.classList.toggle("active", sb.dataset.style === curStyle);
    }
  }

  dom.deleteSelectedBtn.classList.toggle("hidden", !selObj);
  dom.editSelectedBtn.classList.toggle("hidden", !(selObj && selectedDrawing?.type === "texts"));
  if (dom.cloneSelectedBtn) dom.cloneSelectedBtn.classList.toggle("hidden", !selObj);
  if (dom.lockSelectedBtn) {
    dom.lockSelectedBtn.classList.toggle("hidden", !selObj);
    const locked = Boolean(selObj?.locked);
    dom.lockSelectedBtn.classList.toggle("active", locked);
    dom.lockSelectedBtn.textContent = locked ? "🔒 Kilitli" : "🔓 Kilitle";
  }
  if (dom.magnetBtn) {
    dom.magnetBtn.classList.toggle("magnet-on", Boolean(state.magnetMode));
  }
}

function drawFibObject(ctx, series, paneW, paneH, fib, highlight = false) {
  const x1 = barTimeToX(fib.p1.time);
  const y1 = series.priceToCoordinate(fib.p1.price);
  const x2 = barTimeToX(fib.p2.time);
  const y2 = series.priceToCoordinate(fib.p2.price);
  if (x1 == null || y1 == null || x2 == null || y2 == null) return;

  const xStart = Math.min(x1, x2);
  const xEnd = Math.max(Math.max(x1, x2), xStart + 120);
  if (xEnd < -40 || xStart > paneW + 40) return;
  const drawXStart = Math.max(-40, xStart);
  const drawXEnd = Math.min(paneW + 40, xEnd);
  const span = fib.p1.price - fib.p2.price;
  const eraserRed = highlight && activeTool === "eraser";

  ctx.save();
  // Diagonal anchor line
  const diagSeg = clipSegmentToRect(x1, y1, x2, y2, -40, -40, paneW + 40, paneH + 40);
  if (diagSeg) {
    ctx.strokeStyle = eraserRed ? "#ef5350" : "rgba(148, 163, 184, 0.7)";
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(diagSeg[0], diagSeg[1]);
    ctx.lineTo(diagSeg[2], diagSeg[3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Translucent fills between 0..1 levels
  const coreLevels = FIB_LEVELS.filter((l) => l.r <= 1);
  for (let i = 0; i < coreLevels.length - 1; i++) {
    const a = coreLevels[i];
    const b = coreLevels[i + 1];
    const ya = series.priceToCoordinate(fib.p2.price + span * a.r);
    const yb = series.priceToCoordinate(fib.p2.price + span * b.r);
    if (ya == null || yb == null) continue;
    const box = clampBoxToPane(xStart, Math.min(ya, yb), xEnd, Math.max(ya, yb), paneW, paneH, 40);
    if (!box) continue;
    ctx.fillStyle = hexToRgba(eraserRed ? "#ef5350" : b.col, highlight ? 0.12 : 0.065);
    ctx.fillRect(box.left, box.top, box.right - box.left, box.bot - box.top);
  }

  // Horizontal level lines & ratio/price tags
  ctx.font = "600 10.5px Trebuchet MS, sans-serif";
  for (const lvl of FIB_LEVELS) {
    const px = fib.p2.price + span * lvl.r;
    const py = series.priceToCoordinate(px);
    if (py == null || py < -25 || py > paneH + 25) continue;
    const ink = eraserRed ? "#ef5350" : lvl.col;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lvl.r === 0.618 || lvl.r === 0.5 ? (highlight ? 2.4 : 1.7) : (highlight ? 1.8 : 1.15);
    if (lvl.r === 1.618) ctx.setLineDash([5, 3]);
    else applyLineStyle(ctx, fib.lineStyle || "solid");
    ctx.beginPath();
    ctx.moveTo(drawXStart, py);
    ctx.lineTo(drawXEnd, py);
    ctx.stroke();
    ctx.setLineDash([]);

    const lbl = `${lvl.r} (${fmtPrice(px)})`;
    ctx.fillStyle = ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    const lblX = Math.min(paneW - 92, xStart + 4);
    ctx.fillText(lbl, Math.max(4, lblX), py - 2);
  }
  ctx.restore();
}

function drawPositionObject(ctx, series, paneW, paneH, pos, highlight = false, draftTag = "") {
  const x1 = barTimeToX(pos.time1);
  const x2Raw = barTimeToX(pos.time2);
  if (x1 == null) return;
  const rawLeft = Math.min(x1, x2Raw ?? x1);
  const rawRight = Math.max(Math.max(x1, x2Raw ?? x1), rawLeft + 140);
  if (rawRight < -40 || rawLeft > paneW + 40) return;
  const drawLeft = Math.max(-40, rawLeft);
  const drawRight = Math.min(paneW + 40, rawRight);

  const yEntry = series.priceToCoordinate(pos.entry);
  const yStop = pos.stop != null ? series.priceToCoordinate(pos.stop) : null;
  const yTarget = pos.target != null ? series.priceToCoordinate(pos.target) : null;
  if (yEntry == null) return;

  const eraserRed = highlight && activeTool === "eraser";
  ctx.save();
  ctx.font = "700 10.5px Trebuchet MS, sans-serif";

  const drawLabelPill = (text, bg, yCenter) => {
    const tw = ctx.measureText(text).width + 12;
    const pillX = Math.max(4, Math.min(paneW - tw - 4, rawLeft + 6));
    ctx.fillStyle = bg;
    ctx.fillRect(pillX, yCenter - 9, tw, 18);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, pillX + 6, yCenter);
  };

  if (yTarget != null) {
    const tTop = Math.min(yEntry, yTarget);
    const tH = Math.max(2, Math.abs(yTarget - yEntry));
    const tBox = clampBoxToPane(rawLeft, tTop, rawRight, tTop + tH, paneW, paneH, 40);
    if (tBox) {
      ctx.fillStyle = eraserRed ? "rgba(239, 83, 80, 0.25)" : `rgba(38, 166, 154, ${highlight ? 0.3 : 0.2})`;
      ctx.strokeStyle = eraserRed ? "#ef5350" : "#26a69a";
      ctx.lineWidth = highlight ? 1.8 : 1.1;
      const bw = Math.max(2, tBox.right - tBox.left);
      const bh = Math.max(2, tBox.bot - tBox.top);
      ctx.fillRect(tBox.left, tBox.top, bw, bh);
      ctx.strokeRect(tBox.left, tBox.top, bw, bh);

      const tgtPct = pos.entry > 0 ? Math.abs((pos.target - pos.entry) / pos.entry) * 100 : 0;
      const tPillY = pos.side === "long" ? Math.max(12, tTop - 11) : Math.min(yTarget + 11, tTop + tH + 11);
      drawLabelPill(`Hedef: ${fmtPrice(pos.target)} (+${tgtPct.toFixed(2)}%)`, "#1f8c7d", tPillY);
    }
  }

  if (yStop != null) {
    const sTop = Math.min(yEntry, yStop);
    const sH = Math.max(2, Math.abs(yStop - yEntry));
    const sBox = clampBoxToPane(rawLeft, sTop, rawRight, sTop + sH, paneW, paneH, 40);
    if (sBox) {
      ctx.fillStyle = eraserRed ? "rgba(239, 83, 80, 0.32)" : `rgba(239, 83, 80, ${highlight ? 0.3 : 0.2})`;
      ctx.strokeStyle = "#ef5350";
      ctx.lineWidth = highlight ? 1.8 : 1.1;
      const bw = Math.max(2, sBox.right - sBox.left);
      const bh = Math.max(2, sBox.bot - sBox.top);
      ctx.fillRect(sBox.left, sBox.top, bw, bh);
      ctx.strokeRect(sBox.left, sBox.top, bw, bh);

      const stpPct = pos.entry > 0 ? Math.abs((pos.entry - pos.stop) / pos.entry) * 100 : 0;
      const sPillY = pos.side === "long" ? sTop + sH + 11 : Math.max(12, sTop - 11);
      drawLabelPill(`Stop: ${fmtPrice(pos.stop)} (-${stpPct.toFixed(2)}%)`, "#c93b48", sPillY);
    }
  }

  // Entry horizontal divider
  if (yEntry >= -20 && yEntry <= paneH + 20) {
    ctx.strokeStyle = eraserRed ? "#ef5350" : "#e2e8f0";
    ctx.lineWidth = highlight ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(drawLeft, yEntry);
    ctx.lineTo(drawRight, yEntry);
    ctx.stroke();

    const riskAbs = pos.stop != null ? Math.abs(pos.entry - pos.stop) : 0;
    const rewardAbs = pos.target != null ? Math.abs(pos.target - pos.entry) : 0;
    const rr = riskAbs > 0 && rewardAbs > 0 ? rewardAbs / riskAbs : 0;
    const sideLabel = pos.side === "long" ? "LONG" : "SHORT";
    const midText = draftTag || `${sideLabel} ${fmtPrice(pos.entry)}${rr > 0 ? ` • R:R 1:${rr.toFixed(2)}` : ""}`;
    drawLabelPill(midText, "#2962ff", yEntry);
  }

  ctx.restore();
}

function drawSavedUserDrawings(ctx, series, paneW, paneH, drw, isHighlighted) {
  // 1. Horizontal lines
  for (const hl of drw.hlines) {
    const y = series.priceToCoordinate(hl.price);
    if (y == null || y < 0 || y > paneH) continue;
    const hi = isHighlighted("hlines", hl.id);
    const col = hl.color || "#2962ff";
    ctx.save();
    ctx.strokeStyle = hi && activeTool === "eraser" ? "#ef5350" : col;
    ctx.lineWidth = (hl.width || 2) + (hi ? 1.5 : 0);
    applyLineStyle(ctx, hl.lineStyle || "solid");
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(paneW, y);
    ctx.stroke();
    ctx.setLineDash([]);

    const txt = (hl.locked ? "🔒 " : "") + fmtPrice(hl.price);
    ctx.font = "700 10.5px Trebuchet MS, sans-serif";
    const tw = ctx.measureText(txt).width + 10;
    ctx.fillStyle = col;
    ctx.fillRect(paneW - tw, y - 9, tw, 18);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, paneW - tw / 2, y);
    ctx.restore();
  }

  // 2. Trendlines
  for (const tl of drw.trendlines) {
    const x1 = barTimeToX(tl.p1.time);
    const y1 = series.priceToCoordinate(tl.p1.price);
    const x2 = barTimeToX(tl.p2.time);
    const y2 = series.priceToCoordinate(tl.p2.price);
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    const collapsed = Math.hypot(x2 - x1, y2 - y1) < 2;
    const tickHalf = Math.max(4, getApproxBarSpacingPx() * 0.35);
    const drawX1 = collapsed ? x1 - tickHalf : x1;
    const drawX2 = collapsed ? x1 + tickHalf : x2;
    const seg = clipSegmentToRect(drawX1, y1, drawX2, y2, -40, -40, paneW + 40, paneH + 40);
    if (!seg) continue;
    const hi = isHighlighted("trendlines", tl.id);
    const col = tl.color || "#2962ff";
    ctx.save();
    ctx.strokeStyle = hi && activeTool === "eraser" ? "#ef5350" : col;
    ctx.lineWidth = (tl.width || 2) + (hi ? 1.5 : 0);
    applyLineStyle(ctx, tl.lineStyle || "solid");
    ctx.beginPath();
    ctx.moveTo(seg[0], seg[1]);
    ctx.lineTo(seg[2], seg[3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 3. Rectangles
  for (const rc of drw.rects) {
    const x1 = barTimeToX(rc.p1.time);
    const y1 = series.priceToCoordinate(rc.p1.price);
    const x2 = barTimeToX(rc.p2.time);
    const y2 = series.priceToCoordinate(rc.p2.price);
    if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
    let rLeft = Math.min(x1, x2);
    let rRight = Math.max(x1, x2);
    if (rRight - rLeft < 2) {
      const halfW = Math.max(4, getApproxBarSpacingPx() * 0.35);
      rLeft = x1 - halfW;
      rRight = x1 + halfW;
    }
    const box = clampBoxToPane(rLeft, Math.min(y1, y2), rRight, Math.max(y1, y2), paneW, paneH, 40);
    if (!box) continue;
    const w = Math.max(2, box.right - box.left);
    const h = Math.max(2, box.bot - box.top);
    const hi = isHighlighted("rects", rc.id);
    const col = rc.color || "#2962ff";
    ctx.save();
    ctx.fillStyle = hexToRgba(col, hi ? 0.24 : 0.14);
    ctx.strokeStyle = hi && activeTool === "eraser" ? "#ef5350" : col;
    ctx.lineWidth = (rc.width || 1.5) + (hi ? 1.2 : 0);
    applyLineStyle(ctx, rc.lineStyle || "solid");
    ctx.fillRect(box.left, box.top, w, h);
    ctx.strokeRect(box.left, box.top, w, h);
    ctx.restore();
  }

  // 4. Brushes (Freehand strokes)
  const renderStroke = (pts, col, w, highlight = false, lineStyle = "solid") => {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = highlight && activeTool === "eraser" ? "#ef5350" : col;
    ctx.lineWidth = w + (highlight ? 1.6 : 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    applyLineStyle(ctx, lineStyle);
    ctx.beginPath();
    let started = false;
    for (const pt of pts) {
      const x = timeToX(pt.time, pt.frac || 0);
      const y = series.priceToCoordinate(pt.price);
      if (x == null || y == null) continue;
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.restore();
  };

  for (const br of drw.brushes) {
    renderStroke(br.points, br.color || "#2962ff", br.width || 2.5, isHighlighted("brushes", br.id), br.lineStyle || "solid");
  }
  if (isBrushing && brushDraftPoints?.length > 1) {
    renderStroke(brushDraftPoints, state.drawColor, state.drawWidth, false, state.drawLineStyle || "solid");
  }

  // 5. Texts
  for (const tx of drw.texts) {
    const x = timeToX(tx.time, tx.frac || 0);
    const y = series.priceToCoordinate(tx.price);
    if (x == null || y == null) continue;
    const hi = isHighlighted("texts", tx.id);
    const col = tx.color || "#e2e8f0";
    const fontSize = tx.width >= 4 ? 15 : tx.width >= 2.5 ? 13 : 11.5;
    ctx.save();
    ctx.font = `700 ${fontSize}px Trebuchet MS, sans-serif`;
    const displayTxt = (tx.locked ? "🔒 " : "") + tx.text;
    const tw = ctx.measureText(displayTxt).width;
    const padX = 6;
    const boxW = tw + padX * 2;
    const boxH = fontSize + 10;

    ctx.fillStyle = "rgba(19, 23, 34, 0.78)";
    ctx.fillRect(x - padX, y - boxH / 2, boxW, boxH);
    if (hi) {
      ctx.strokeStyle = activeTool === "eraser" ? "#ef5350" : "#2962ff";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x - padX, y - boxH / 2, boxW, boxH);
    }

    ctx.fillStyle = col;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(displayTxt, x, y);
    ctx.restore();
  }

  // 6. Fibonacci Retracements
  for (const fb of drw.fibs || []) {
    drawFibObject(ctx, series, paneW, paneH, fb, isHighlighted("fibs", fb.id));
  }

  // 7. Long / Short Position R:R Boxes
  for (const pos of drw.positions || []) {
    drawPositionObject(ctx, series, paneW, paneH, pos, isHighlighted("positions", pos.id));
  }

  // 7b. Active Selection Handles
  if (selectedDrawing) {
    const selObj = getDrawingObject(selectedDrawing);
    if (selObj) {
      const handles = getDrawingHandles(selectedDrawing, selObj, series, paneW);
      drawControlHandles(ctx, handles, selObj.color || "#2962ff", Boolean(selObj.locked));
    }
  }
}

function drawUserDrawings(ctx, paneW, paneH) {
  const series = activeMainSeries();
  if (!series) return;
  const drw = getSymbolDrawings(getActiveDrawingKey());

  const isHighlighted = (type, id) =>
    (selectedDrawing?.type === type && selectedDrawing?.id === id) ||
    (activeTool === "eraser" && hoveredDrawing?.type === type && hoveredDrawing?.id === id);

  if (state.showUserDrawings !== false) {
    drawSavedUserDrawings(ctx, series, paneW, paneH, drw, isHighlighted);
  }

  // 8. Draft preview / Active ruler
  const rulerPair = activeTool === "ruler"
    ? (draftPoint && hoverPoint ? [draftPoint, hoverPoint] : finishedRuler)
    : null;

  if (rulerPair) {
    const [p1, p2] = rulerPair;
    const x1 = barTimeToX(p1.time);
    const y1 = series.priceToCoordinate(p1.price);
    const x2 = barTimeToX(p2.time);
    const y2 = series.priceToCoordinate(p2.price);
    if (x1 != null && y1 != null && x2 != null && y2 != null) {
      const up = p2.price >= p1.price;
      const col = up ? "#2962ff" : "#ef5350";
      const left = Math.min(x1, x2);
      const top = Math.min(y1, y2);
      const w = Math.max(1, Math.abs(x2 - x1));
      const h = Math.max(1, Math.abs(y2 - y1));

      ctx.save();
      ctx.fillStyle = hexToRgba(col, 0.16);
      ctx.strokeStyle = hexToRgba(col, 0.85);
      ctx.lineWidth = 1.2;
      ctx.fillRect(left, top, w, h);
      ctx.strokeRect(left, top, w, h);

      const diff = p2.price - p1.price;
      const pct = p1.price > 0 ? (diff / p1.price) * 100 : 0;
      const idx1 = findLogicalIndex(p1.time, { snapToBar: true }) ?? p1.discreteLogical ?? p1.index ?? 0;
      const idx2 = findLogicalIndex(p2.time, { snapToBar: true }) ?? p2.discreteLogical ?? p2.index ?? 0;
      const barCount = Math.round(Math.abs(idx2 - idx1));
      const sign = diff >= 0 ? "+" : "";
      const label = `${fmtPriceDiff(diff)} (${sign}${pct.toFixed(2)}%) • ${barCount} mum`;

      ctx.font = "700 11px Trebuchet MS, sans-serif";
      const tw = ctx.measureText(label).width + 16;
      const badgeX = Math.max(6, Math.min(paneW - tw - 6, left + w / 2 - tw / 2));
      const badgeY = up ? Math.max(6, top - 26) : Math.min(paneH - 26, top + h + 6);
      ctx.fillStyle = col;
      ctx.fillRect(badgeX, badgeY, tw, 20);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, badgeX + tw / 2, badgeY + 10);
      ctx.restore();
    }
  } else if (draftPoint && hoverPoint && activeTool === "fib") {
    const snapPt = shiftKeyDown ? applyShiftSnap(draftPoint, hoverPoint, series, "line") : hoverPoint;
    drawFibObject(ctx, series, paneW, paneH, {
      p1: { time: draftPoint.time, price: draftPoint.price },
      p2: { time: snapPt.time, price: snapPt.price },
      color: state.drawColor,
      width: state.drawWidth,
      lineStyle: state.drawLineStyle || "solid"
    }, false);
  } else if ((activeTool === "longPos" || activeTool === "shortPos") && draftPoints.length >= 1 && hoverPoint) {
    const isLong = activeTool === "longPos";
    const entryPt = draftPoints[0];
    if (draftPoints.length === 1) {
      const ePx = entryPt.price;
      const hPx = hoverPoint.price;
      const minStep = ePx < 2 ? 0.0005 : 0.01;
      const stopPx = isLong ? Math.min(ePx * 0.99, hPx) : Math.max(ePx * 1.01, hPx);
      const tgtPx = isLong ? ePx + 2 * Math.max(minStep, ePx - stopPx) : Math.max(minStep, ePx - 2 * Math.max(minStep, stopPx - ePx));
      drawPositionObject(ctx, series, paneW, paneH, {
        side: isLong ? "long" : "short",
        time1: entryPt.time,
        time2: hoverPoint.time,
        entry: ePx,
        stop: stopPx,
        target: tgtPx
      }, true, `${isLong ? "LONG" : "SHORT"} Giriş: ${fmtPrice(ePx)} (Stop seçin)`);
    } else {
      const stopPt = draftPoints[1];
      drawPositionObject(ctx, series, paneW, paneH, {
        side: isLong ? "long" : "short",
        time1: entryPt.time,
        time2: hoverPoint.time,
        entry: entryPt.price,
        stop: stopPt.price,
        target: hoverPoint.price
      }, true);
    }
  } else if (draftPoint && hoverPoint && (activeTool === "trendline" || activeTool === "rect")) {
    const effPt = shiftKeyDown
      ? applyShiftSnap(draftPoint, hoverPoint, series, activeTool === "rect" ? "rect" : "line")
      : hoverPoint;
    const x1 = barTimeToX(draftPoint.time);
    const y1 = series.priceToCoordinate(draftPoint.price);
    const x2 = barTimeToX(effPt.time) ?? effPt.x;
    const y2 = series.priceToCoordinate(effPt.price) ?? effPt.y;
    if (x1 != null && y1 != null && x2 != null && y2 != null) {
      ctx.save();
      ctx.strokeStyle = state.drawColor;
      ctx.lineWidth = state.drawWidth;
      ctx.setLineDash([4, 4]);
      if (activeTool === "trendline") {
        const seg = clipSegmentToRect(x1, y1, x2, y2, -40, -40, paneW + 40, paneH + 40);
        if (seg) {
          ctx.beginPath();
          ctx.moveTo(seg[0], seg[1]);
          ctx.lineTo(seg[2], seg[3]);
          ctx.stroke();
        }
      } else {
        const box = clampBoxToPane(Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2), paneW, paneH, 40);
        if (box) {
          const bw = Math.max(2, box.right - box.left);
          const bh = Math.max(2, box.bot - box.top);
          ctx.fillStyle = hexToRgba(state.drawColor, 0.14);
          ctx.fillRect(box.left, box.top, bw, bh);
          ctx.strokeRect(box.left, box.top, bw, bh);
        }
      }
      ctx.restore();
      if (effPt.snapLabel) {
        ctx.save();
        ctx.font = "700 10.5px Trebuchet MS, sans-serif";
        const tw = ctx.measureText(effPt.snapLabel).width + 12;
        const bx = Math.max(6, Math.min(paneW - tw - 6, x2 + 10));
        const by = Math.max(6, Math.min(paneH - 22, y2 - 22));
        ctx.fillStyle = "#2962ff";
        ctx.fillRect(bx, by, tw, 18);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(effPt.snapLabel, bx + tw / 2, by + 9);
        ctx.restore();
      }
    }
  }

  // Magnet OHLC ring indicator
  if (hoverPoint?.magnetSnapped) {
    const mxRing = barTimeToX(hoverPoint.time) ?? hoverPoint.x;
    const myRing = series.priceToCoordinate(hoverPoint.price) ?? hoverPoint.y;
    if (mxRing != null && myRing != null) {
      ctx.save();
      ctx.strokeStyle = "#00bcd4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mxRing, myRing, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Active drag snap badge
  if (activeSnapBadge) {
    ctx.save();
    ctx.font = "700 10.5px Trebuchet MS, sans-serif";
    const tw = ctx.measureText(activeSnapBadge.text).width + 12;
    const bx = Math.max(6, Math.min(paneW - tw - 6, activeSnapBadge.x + 12));
    const by = Math.max(6, Math.min(paneH - 22, activeSnapBadge.y - 24));
    ctx.fillStyle = "#2962ff";
    ctx.fillRect(bx, by, tw, 18);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(activeSnapBadge.text, bx + tw / 2, by + 9);
    ctx.restore();
  }
}

function drawIchimokuCloud(ctx, series, bars, teyitData, paneW) {
  if (!state.yapiTeyitEnabled || !state.teyitDrawCloud || !teyitData?.cloudA || !teyitData?.cloudB) return;
  const cA = teyitData.cloudA;
  const cB = teyitData.cloudB;
  const GREEN_FILL = "rgba(38, 151, 100, 0.14)";
  const RED_FILL = "rgba(216, 67, 82, 0.14)";

  const visRange = chart?.timeScale().getVisibleLogicalRange();
  const startBar = visRange ? Math.max(1, Math.floor(visRange.from) - 2) : 1;
  const endBar = visRange ? Math.min(bars.length - 1, Math.ceil(visRange.to) + 2) : bars.length - 1;

  for (let i = startBar; i <= endBar; i++) {
    const a0 = cA[i - 1], b0 = cB[i - 1];
    const a1 = cA[i], b1 = cB[i];
    if (a0 == null || b0 == null || a1 == null || b1 == null) continue;

    const x0 = timeToX(bars[i - 1].time);
    const x1 = timeToX(bars[i].time);
    if (x0 == null || x1 == null || x1 < -20 || x0 > paneW + 20) continue;

    const yA0 = series.priceToCoordinate(a0);
    const yB0 = series.priceToCoordinate(b0);
    const yA1 = series.priceToCoordinate(a1);
    const yB1 = series.priceToCoordinate(b1);
    if (yA0 == null || yB0 == null || yA1 == null || yB1 == null) continue;

    const d0 = a0 - b0;
    const d1 = a1 - b1;
    if ((d0 >= 0 && d1 >= 0) || (d0 <= 0 && d1 <= 0)) {
      ctx.fillStyle = (d0 + d1) >= 0 ? GREEN_FILL : RED_FILL;
      ctx.beginPath();
      ctx.moveTo(x0, yA0);
      ctx.lineTo(x1, yA1);
      ctx.lineTo(x1, yB1);
      ctx.lineTo(x0, yB0);
      ctx.closePath();
      ctx.fill();
    } else {
      const t = d0 / (d0 - d1);
      const xm = x0 + (x1 - x0) * t;
      const ym = yA0 + (yA1 - yA0) * t;

      ctx.fillStyle = d0 >= 0 ? GREEN_FILL : RED_FILL;
      ctx.beginPath();
      ctx.moveTo(x0, yA0);
      ctx.lineTo(xm, ym);
      ctx.lineTo(x0, yB0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = d1 >= 0 ? GREEN_FILL : RED_FILL;
      ctx.beginPath();
      ctx.moveTo(xm, ym);
      ctx.lineTo(x1, yA1);
      ctx.lineTo(x1, yB1);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawOverlay() {
  const series = activeMainSeries();
  if (!chart || !series || !currentChartData?.bars?.length) return;
  if (isDrawingOverlay) return;
  isDrawingOverlay = true;
  try {
    syncCanvasSize();
    const metrics = getChartPaneMetrics();
    if (!metrics || metrics.cssW <= 0 || metrics.cssH <= 0) return;

    const ctx = dom.canvas.getContext("2d");
    const scaleX = dom.canvas.width / metrics.cssW;
    const scaleY = dom.canvas.height / metrics.cssH;

    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.clearRect(0, 0, metrics.cssW, metrics.cssH);

    const { paneW, paneH } = metrics;
    ctx.beginPath();
    ctx.rect(0, 0, paneW, paneH);
    ctx.clip();

    const { drawings } = currentChartData;
    const bars = currentChartData.bars;
    const lastX = timeToX(bars[bars.length - 1].time) ?? paneW;
    const extendX = Math.max(paneW, lastX + 60);

    drawIchimokuCloud(ctx, series, bars, currentChartData.teyit, paneW);

    if (drawings && (state.yapiUsdEnabled || state.yapiTeyitEnabled)) {
      // 1. Order Blocks
      if (state.showOb && drawings.orderBlocks?.length) {
        for (const ob of drawings.orderBlocks) {
          const x1 = timeToX(ob.startTime);
          const yTop = series.priceToCoordinate(ob.hi);
          const yBot = series.priceToCoordinate(ob.lo);
          if (x1 == null || yTop == null || yBot == null) continue;
          const rawTop = Math.min(yTop, yBot);
          const rawH = Math.max(2, Math.abs(yBot - yTop));
          const box = clampBoxToPane(x1, rawTop, Math.max(x1 + 4, extendX), rawTop + rawH, paneW, paneH, 40);
          if (!box) continue;
          const w = Math.max(4, box.right - box.left);
          const h = Math.max(2, box.bot - box.top);

          ctx.fillStyle = "rgba(35, 127, 129, 0.14)";
          ctx.strokeStyle = "rgba(35, 127, 129, 0.58)";
          ctx.lineWidth = 1;
          ctx.fillRect(box.left, box.top, w, h);
          ctx.strokeRect(box.left, box.top, w, h);

          ctx.fillStyle = "#4fd1c5";
          ctx.font = "600 10px Trebuchet MS, sans-serif";
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(ob.text, Math.min(paneW - 8, extendX - 8), rawTop + rawH / 2);
        }
      }

      // 2. FVGs & Inverted FVGs
      if (state.showGap && drawings.gaps?.length) {
        for (const g of drawings.gaps) {
          const x1 = timeToX(g.startTime);
          const yTop = series.priceToCoordinate(g.hi);
          const yBot = series.priceToCoordinate(g.lo);
          if (x1 == null || yTop == null || yBot == null) continue;
          const rawTop = Math.min(yTop, yBot);
          const rawH = Math.max(2, Math.abs(yBot - yTop));
          const box = clampBoxToPane(x1, rawTop, Math.max(x1 + 4, extendX), rawTop + rawH, paneW, paneH, 40);
          if (!box) continue;
          const w = Math.max(4, box.right - box.left);
          const h = Math.max(2, box.bot - box.top);

          const baseColor = g.inverted
            ? g.dir === 1
              ? "#269764"
              : "#d84352"
            : g.dir === 1
            ? "#4f76c5"
            : "#d17c12";

          ctx.fillStyle = hexToRgba(baseColor, g.inverted ? 0.16 : 0.1);
          ctx.strokeStyle = hexToRgba(baseColor, g.inverted ? 0.55 : 0.35);
          ctx.lineWidth = 1;
          ctx.fillRect(box.left, box.top, w, h);
          ctx.strokeRect(box.left, box.top, w, h);

          ctx.fillStyle = baseColor;
          ctx.font = "600 10px Trebuchet MS, sans-serif";
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(g.text, Math.min(paneW - 8, extendX - 8), rawTop + rawH / 2);
        }
      }

      // 3. Liquidity & Pink Lines
      if (state.showLiq || state.showPink) {
        const levelPack =
          state.showLiq && state.showPink
            ? drawings.liqAndPink
            : state.showLiq
            ? drawings.liqOnly
            : drawings.pinkOnly;

        if (levelPack?.levels?.length) {
          for (const lev of levelPack.levels) {
            const x1 = timeToX(lev.startTime);
            const y = series.priceToCoordinate(lev.price);
            if (x1 == null || y == null || y < -20 || y > paneH + 20) continue;
            if (x1 > paneW + 40 || extendX < -40) continue;
            const ink = lev.upper && state.showPink ? "#e040fb" : "#73808c";
            ctx.save();
            ctx.strokeStyle = hexToRgba(ink, 0.72);
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(Math.max(-40, x1), y);
            ctx.lineTo(Math.min(paneW + 40, extendX), y);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (state.showLiq && levelPack?.sweeps?.length) {
          ctx.font = "700 11px Trebuchet MS, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          for (const sw of levelPack.sweeps) {
            const x = timeToX(sw.time);
            const y = series.priceToCoordinate(sw.price);
            if (x == null || y == null || x < -20 || x > paneW + 20) continue;
            ctx.fillStyle = sw.color;
            ctx.fillText("X", x, y);
          }
        }
      }

      // 4. ZigZag & Swing labels
      if (state.showSwings) {
        if (drawings.zigzagLines?.length) {
          ctx.save();
          ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (const leg of drawings.zigzagLines) {
            const x1 = timeToX(leg.startTime);
            const y1 = series.priceToCoordinate(leg.startPrice);
            const x2 = timeToX(leg.endTime);
            const y2 = series.priceToCoordinate(leg.endPrice);
            if (x1 == null || y1 == null || x2 == null || y2 == null) continue;
            const seg = clipSegmentToRect(x1, y1, x2, y2, -40, -40, paneW + 40, paneH + 40);
            if (!seg) continue;
            ctx.moveTo(seg[0], seg[1]);
            ctx.lineTo(seg[2], seg[3]);
          }
          ctx.stroke();
          ctx.restore();
        }

        if (drawings.swingLabels?.length) {
          ctx.font = "600 10px Trebuchet MS, sans-serif";
          ctx.textAlign = "center";
          for (const sl of drawings.swingLabels) {
            const x = timeToX(sl.time);
            const y = series.priceToCoordinate(sl.price);
            if (x == null || y == null || x < -40 || x > paneW + 40) continue;
            const padX = 5;
            const tw = ctx.measureText(sl.text).width;
            const boxW = tw + padX * 2;
            const boxH = 15;
            const boxY = sl.isHigh ? y - boxH - 4 : y + 4;
            ctx.fillStyle = "rgba(115, 128, 140, 0.25)";
            ctx.fillRect(x - boxW / 2, boxY, boxW, boxH);
            ctx.fillStyle = "#e2e8f0";
            ctx.textBaseline = "middle";
            ctx.fillText(sl.text, x, boxY + boxH / 2);
          }
        }
      }

      // 5. Structure marks (CAT, Yapı kırılımı, Yön değişimi)
      if (state.showStruct && drawings.structureMarks?.length) {
        ctx.font = "700 10px Trebuchet MS, sans-serif";
        for (const m of drawings.structureMarks) {
          const x1 = timeToX(m.startTime);
          const x2 = timeToX(m.endTime);
          const y = series.priceToCoordinate(m.price);
          if (x1 == null || x2 == null || y == null) continue;
          if (x2 < -40 || x1 > paneW + 40) continue;

          ctx.strokeStyle = m.color;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.stroke();

          ctx.fillStyle = m.color;
          ctx.textAlign = "left";
          ctx.textBaseline = "bottom";
          ctx.fillText(m.caption, x2 + 3, y - 2);
        }
      }
    }

    // 6. User Drawings & Ruler
    drawUserDrawings(ctx, paneW, paneH);

    // 7. Bar Replay Cut Line Preview
    if (replayState.mode === "picking" && replayState.hoverIdx != null && bars[replayState.hoverIdx]) {
      const cutX = timeToX(bars[replayState.hoverIdx].time);
      if (cutX != null) {
        ctx.save();
        ctx.fillStyle = "rgba(19, 23, 34, 0.58)";
        ctx.fillRect(cutX, 0, Math.max(0, paneW - cutX), paneH);

        ctx.strokeStyle = "#2962ff";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(cutX, 0);
        ctx.lineTo(cutX, paneH);
        ctx.stroke();

        const lbl = `✂ Buradan Kes (${fmtIstanbulDateTime(bars[replayState.hoverIdx].time)})`;
        ctx.font = "700 11px Trebuchet MS, sans-serif";
        const tw = ctx.measureText(lbl).width + 14;
        const bx = Math.max(6, Math.min(paneW - tw - 6, cutX - tw / 2));
        ctx.fillStyle = "#2962ff";
        ctx.fillRect(bx, 10, tw, 22);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(lbl, bx + tw / 2, 21);
        ctx.restore();
      }
    }

    ctx.restore();
  } finally {
    isDrawingOverlay = false;
  }
}

function renderPanel() {
  const useTeyit = state.yapiTeyitEnabled && state.teyitShowPanel && Boolean(currentChartData?.teyit?.panel);
  const useClassic = state.yapiUsdEnabled && state.showPanel && Boolean(currentChartData?.panel);
  const show = useTeyit || useClassic;
  dom.panelWidget.classList.toggle("hidden", !show);
  if (!show) return;

  const p = useTeyit ? currentChartData.teyit.panel : currentChartData.panel;
  const targetEngine = useTeyit ? "yapi_teyit" : "yapi_usd";
  const scannerMatchesEngine = (currentScannerData?.scannerEngine || "yapi_usd") === targetEngine;
  const posCount =
    scannerMatchesEngine && currentScannerData?.chartSymbol === currentChartData.symbol
      ? currentScannerData.positiveCount
      : p.positiveCount;
  const posLabel = `Olumlu dönem · ${posCount ?? 0}/3`;
  const posColor = (posCount ?? 0) >= 2 ? "#269764" : "#73808c";

  const rows = [
    [
      { text: `${p.ticker} · ${p.signal}`, bg: p.signalColor },
      { text: p.chartAlignLabel, bg: p.chartAlignColor },
      { text: p.dayAlignLabel, bg: p.dayAlignColor }
    ],
    [
      { text: p.indexLabel, bg: p.indexColor },
      { text: posLabel, bg: posColor },
      { text: p.groundLabel, bg: p.groundColor }
    ],
    [
      { text: p.supportLabel, bg: p.supportColor },
      { text: p.wKeyLabel, bg: "#223244" },
      { text: p.mKeyLabel, bg: "#223244" }
    ]
  ];

  const showPlanRows = useTeyit ? state.teyitShowPlan : state.showPlan;
  if (showPlanRows) {
    rows.push(
      [
        { text: p.modelLabel, bg: "#223244" },
        { text: p.entryLabel, bg: "#223244" },
        { text: p.quantityLabel, bg: "#223244" }
      ],
      [
        { text: p.stopLabel, bg: "#223244" },
        { text: p.targetLabel, bg: "#223244" },
        { text: p.statusLabel, bg: "#223244" }
      ]
    );
  }

  if (useTeyit && p.confirmModeLabel) {
    rows.push([
      { text: p.confirmModeLabel, bg: "#223244" },
      { text: p.fisherLabel, bg: p.fisherColor },
      { text: p.cloudLabel, bg: p.cloudColor }
    ]);
  }

  dom.panelTbody.innerHTML = rows
    .map(
      (r) =>
        `<tr>${r
          .map((c) => `<td style="background:${c.bg}">${c.text}</td>`)
          .join("")}</tr>`
    )
    .join("");
}

function renderSummaryCard() {
  if (!currentChartData?.panel) {
    dom.sumSignalBadge.textContent = "—";
    dom.summaryBody.innerHTML = "";
    return;
  }
  const useTeyit = state.yapiTeyitEnabled && !state.yapiUsdEnabled && Boolean(currentChartData.teyit?.panel);
  const p = useTeyit ? currentChartData.teyit.panel : currentChartData.panel;
  dom.sumSignalBadge.textContent = p.signal;
  dom.sumSignalBadge.style.background = p.signalColor;

  const tp = currentChartData.teyit?.panel;
  const extraTeyitBox =
    state.yapiTeyitEnabled && tp?.confirmModeLabel
      ? `<div class="sum-box" style="grid-column: 1 / -1">
           <div class="sum-box-label">${escHtml(tp.confirmModeLabel)}</div>
           <div class="sum-box-val">${escHtml(tp.fisherLabel)} • ${escHtml(tp.cloudLabel)}</div>
         </div>`
      : "";

  dom.summaryBody.innerHTML = `
    <div class="sum-grid">
      <div class="sum-box">
        <div class="sum-box-label">Grafik &amp; Gün Hizası</div>
        <div class="sum-box-val">${p.chartAlignLabel.replace("Grafik · ", "")} / ${p.dayAlignLabel.replace("Gün · ", "")}</div>
      </div>
      <div class="sum-box">
        <div class="sum-box-label">Endeks &amp; Zemin</div>
        <div class="sum-box-val">${p.indexLabel.replace("Endeks · ", "")} • ${p.groundLabel}</div>
      </div>
      <div class="sum-box">
        <div class="sum-box-label">Haftalık / Aylık Destek</div>
        <div class="sum-box-val">${p.wKeyLabel} | ${p.mKeyLabel}</div>
      </div>
      <div class="sum-box">
        <div class="sum-box-label">İşlem Planı (${p.modelLabel})</div>
        <div class="sum-box-val">${p.model !== 0 ? `${p.entryLabel} / ${p.stopLabel}` : "Açık plan yok"}</div>
      </div>
      ${extraTeyitBox}
    </div>
  `;
}

function makeScannerRowHtml(r, priceCurrency = currentScannerData?.chartCurrency || "TRY") {
  const starred = isWatchlistSymbol(r.symbol);
  return `
    <tr class="scanner-row" data-sym="${escAttr(r.symbol)}">
      <td class="scanner-sym-cell">
        <div class="scanner-sym-top">
          <button
            type="button"
            class="star-toggle-btn compact ${starred ? "starred" : ""}"
            data-star-sym="${escAttr(r.symbol)}"
            title="${starred ? "Özel takip listesinden çıkar" : "Özel takip listesine ekle"}"
          >${starred ? "★" : "☆"}</button>
          <span>${r.isChart ? `${escHtml(r.symbol)} •` : escHtml(r.symbol)}</span>
        </div>
        ${r.lastClose != null ? `<span class="scanner-sym-price">${fmtPrice(r.lastClose, priceCurrency)}</span>` : ""}
      </td>
      <td style="background:${r.c1}">${r.t1}</td>
      <td style="background:${r.c2}">${r.t2}</td>
      <td style="background:${r.c3}">${r.t3}</td>
    </tr>
  `;
}

function renderScanner() {
  if (!currentScannerData) return;
  const s = currentScannerData;
  const priceCurrency = s.chartCurrency || "TRY";

  dom.scanPageLabel.textContent = `${s.actualPage}/${s.totalPages}`;
  dom.scanCol0.textContent = `SEMBOL · ${s.actualPage}`;

  for (const el of document.querySelectorAll(".col-tf1")) el.textContent = tfLabel(s.tf1);
  for (const el of document.querySelectorAll(".col-tf2")) el.textContent = tfLabel(s.tf2);
  for (const el of document.querySelectorAll(".col-tf3")) el.textContent = tfLabel(s.tf3);

  dom.scannerSplitWrap.classList.toggle("hidden", !state.scanSplit);
  dom.scannerUnifiedWrap.classList.toggle("hidden", state.scanSplit);

  if (!state.scanSplit) {
    dom.scannerTbody.innerHTML = s.rows.map((r) => makeScannerRowHtml(r, priceCurrency)).join("");
    return;
  }

  const satRows = [];
  const alRows = [];
  const neutralRows = [];

  for (const r of s.rows) {
    const ranks = [r.r1, r.r2, r.r3];
    const bull = ranks.filter((x) => x >= 1 && x <= 3).length;
    const bear = ranks.filter((x) => x <= -1 && x >= -3).length;
    const scoreSum = ranks.reduce((acc, x) => acc + (x === 4 || x === 5 ? 0 : x), 0);

    if (bear > bull || (bear > 0 && bear === bull && scoreSum <= 0)) {
      satRows.push({ ...r, scoreSum });
    } else if (bull > bear || (bull > 0 && bull === bear && scoreSum > 0)) {
      alRows.push({ ...r, scoreSum });
    } else {
      neutralRows.push({ ...r, scoreSum });
    }
  }

  satRows.sort((a, b) => a.scoreSum - b.scoreSum);
  alRows.sort((a, b) => b.scoreSum - a.scoreSum);

  dom.satCount.textContent = String(satRows.length);
  dom.alCount.textContent = String(alRows.length);
  dom.neutralCount.textContent = String(neutralRows.length);

  dom.scannerSatTbody.innerHTML = satRows.length
    ? satRows.map((r) => makeScannerRowHtml(r, priceCurrency)).join("")
    : `<tr><td colspan="4" style="color:var(--tv-dim);background:var(--tv-bg)">SAT sinyali yok</td></tr>`;

  dom.scannerAlTbody.innerHTML = alRows.length
    ? alRows.map((r) => makeScannerRowHtml(r, priceCurrency)).join("")
    : `<tr><td colspan="4" style="color:var(--tv-dim);background:var(--tv-bg)">AL sinyali yok</td></tr>`;

  dom.scannerNeutralSection.classList.toggle("hidden", neutralRows.length === 0);
  dom.scannerNeutralTbody.innerHTML = neutralRows.map((r) => makeScannerRowHtml(r, priceCurrency)).join("");
  renderSidebarWatchlist();
}

function renderIndicatorsMenu() {
  dom.indicatorsList.innerHTML = INDICATOR_TOGGLES.map((item) => {
    const label =
      item.key === "yapiUsdEnabled"
        ? `${getIndicatorDisplayName("yapi_usd")} (Ana İndikatör)`
        : item.key === "yapiTeyitEnabled"
        ? getIndicatorDisplayName("yapi_teyit")
        : item.label;
    return `
      <div class="ind-row ${state[item.key] ? "active" : ""}" data-toggle="${item.key}">
        <span>${escHtml(label)}</span>
        <span class="ind-switch"></span>
      </div>
    `;
  }).join("");

  if (dom.quickPineList && typeof PineRuntime !== "undefined") {
    dom.quickPineList.innerHTML = PineRuntime.PINE_TEMPLATES.map((tpl) => {
      const added = customScripts.some((s) => s.templateId === tpl.id || s.name === tpl.name);
      const isOsc = /overlay\s*=\s*false/.test(tpl.code);
      return `
        <div class="quick-pine-row" data-tpl-id="${escAttr(tpl.id)}">
          <span>${escHtml(tpl.name)}${added ? " ✓" : ""}</span>
          <span class="quick-pine-badge">${isOsc ? "Alt Panel" : "Grafik"}</span>
        </div>
      `;
    }).join("");
  }
}

function isWatchlistSymbol(sym) {
  const clean = normalizeWatchlistSymbol(sym);
  return Boolean(clean && Array.isArray(state.watchlist) && state.watchlist.includes(clean));
}

function getSymbolCategoryTag(sym) {
  const clean = normalizeWatchlistSymbol(sym);
  if ((catalog.indices || []).includes(clean)) return "Endeks";
  if ((catalog.stocks || []).includes(clean)) return "BIST";
  return "Özel";
}

function scheduleCustomScannerRefresh() {
  if (state.listMode !== "custom" || !state.showSidebar) return;
  if (watchlistScannerRefreshTimer) clearTimeout(watchlistScannerRefreshTimer);
  watchlistScannerRefreshTimer = setTimeout(() => {
    watchlistScannerRefreshTimer = null;
    const wlLen = Array.isArray(state.watchlist) ? state.watchlist.length : 0;
    const maxPage = Math.max(1, Math.ceil(wlLen / 12));
    if (state.listPage > maxPage) {
      state.listPage = maxPage;
      saveState(state);
    }
    fetchAndRenderScanner();
  }, 350);
}

function addWatchlistSymbol(rawSym) {
  const sym = normalizeWatchlistSymbol(rawSym);
  if (!sym) return false;
  if (!Array.isArray(state.watchlist)) state.watchlist = [];
  if (state.watchlist.includes(sym)) return false;
  state.watchlist = [...state.watchlist, sym];
  saveState(state);
  syncWatchlistUi({ refreshScanner: true });
  return true;
}

function removeWatchlistSymbol(rawSym) {
  const sym = normalizeWatchlistSymbol(rawSym);
  if (!sym || !Array.isArray(state.watchlist)) return false;
  const next = state.watchlist.filter((s) => s !== sym);
  if (next.length === state.watchlist.length) return false;
  state.watchlist = next;
  saveState(state);
  syncWatchlistUi({ refreshScanner: true });
  return true;
}

function toggleWatchlistSymbol(rawSym) {
  const sym = normalizeWatchlistSymbol(rawSym);
  if (!sym) return false;
  if (isWatchlistSymbol(sym)) {
    removeWatchlistSymbol(sym);
    return false;
  }
  addWatchlistSymbol(sym);
  return true;
}

function moveWatchlistSymbol(rawSym, delta) {
  const sym = normalizeWatchlistSymbol(rawSym);
  if (!sym || !Array.isArray(state.watchlist) || !delta) return false;
  const idx = state.watchlist.indexOf(sym);
  if (idx < 0) return false;
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= state.watchlist.length) return false;
  const next = [...state.watchlist];
  [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
  state.watchlist = next;
  saveState(state);
  syncWatchlistUi({ refreshScanner: true });
  return true;
}

function clearWatchlist() {
  if (!Array.isArray(state.watchlist) || state.watchlist.length === 0) return;
  if (!window.confirm("Özel takip listenizdeki tüm semboller kaldırılsın mı?")) return;
  state.watchlist = [];
  saveState(state);
  syncWatchlistUi({ refreshScanner: true });
}

function classifyRanksBadge(ranks) {
  const bull = ranks.filter((x) => x >= 1 && x <= 3).length;
  const bear = ranks.filter((x) => x <= -1 && x >= -3).length;
  const scoreSum = ranks.reduce((acc, x) => acc + (x === 4 || x === 5 ? 0 : x), 0);
  if (bear > bull || (bear > 0 && bear === bull && scoreSum <= 0)) {
    return { label: "SAT", color: "#d84352" };
  }
  if (bull > bear || (bull > 0 && bull === bear && scoreSum > 0)) {
    return { label: "AL", color: "#269764" };
  }
  return { label: "NÖTR", color: "#64748b" };
}

function getCachedWatchlistQuote(sym) {
  const scannerRow = currentScannerData?.rows?.find((r) => r.symbol === sym);
  if (scannerRow) {
    const badge = classifyRanksBadge([scannerRow.r1, scannerRow.r2, scannerRow.r3]);
    return {
      price: scannerRow.lastClose,
      currency: currentScannerData.chartCurrency || "TRY",
      label: badge.label,
      color: badge.color
    };
  }
  const oppRow = oppState?.rows?.find((r) => r.symbol === sym);
  if (oppRow) {
    const badge = classifyRanksBadge([oppRow.r1, oppRow.r2, oppRow.r3]);
    return {
      price: oppRow.lastClose,
      currency: oppState.currency || state.chartCurrency || "TRY",
      label: badge.label,
      color: badge.color
    };
  }
  if (sym === state.symbol && currentChartData?.bars?.length) {
    const lastBar = currentChartData.bars[currentChartData.bars.length - 1];
    const useTeyit = state.yapiTeyitEnabled && !state.yapiUsdEnabled && Boolean(currentChartData.teyit?.panel);
    const p = useTeyit ? currentChartData.teyit.panel : currentChartData.panel;
    const sigStr = String(p?.signal || "");
    const label = sigStr.includes("AL") ? "AL" : sigStr.includes("SAT") ? "SAT" : sigStr ? "NÖTR" : "";
    return {
      price: lastBar?.close ?? null,
      currency: currentChartData.currency || state.chartCurrency || "TRY",
      label,
      color: p?.signalColor || "#64748b"
    };
  }
  return null;
}

function renderSidebarWatchlist() {
  const list = Array.isArray(state.watchlist) ? state.watchlist : [];
  if (dom.watchlistTabCount) dom.watchlistTabCount.textContent = String(list.length);
  if (dom.symModalWlCount) dom.symModalWlCount.textContent = String(list.length);
  if (dom.watchlistSummaryText) dom.watchlistSummaryText.textContent = `${list.length} sembol`;
  if (dom.watchlistClearBtn) dom.watchlistClearBtn.disabled = list.length === 0;
  if (!dom.sidebarWatchlistItems) return;

  if (list.length === 0) {
    dom.sidebarWatchlistItems.innerHTML = `
      <div class="wl-empty-state">
        Özel takip listeniz boş.<br />
        Üst bardaki <strong>☆</strong> yıldızına, sembol arama penceresine veya BIST listesine tıklayarak takip listenize hisse ekleyebilirsiniz.
      </div>
    `;
    return;
  }

  dom.sidebarWatchlistItems.innerHTML = list
    .map((sym, idx) => {
      const tag = getSymbolCategoryTag(sym);
      const q = getCachedWatchlistQuote(sym);
      const priceHtml =
        q && q.price != null ? `<span class="wl-price">${escHtml(fmtPrice(q.price, q.currency))}</span>` : "";
      const sigHtml =
        q && q.label
          ? `<span class="wl-sig-pill" style="background:${escAttr(q.color)}">${escHtml(q.label)}</span>`
          : "";
      return `
        <div class="watchlist-item ${sym === state.symbol ? "active" : ""}" data-sym="${escAttr(sym)}">
          <div class="wl-item-left">
            <button
              type="button"
              class="star-toggle-btn starred"
              data-star-sym="${escAttr(sym)}"
              title="Özel takip listesinden çıkar"
            >★</button>
            <span class="wl-sym-name">${escHtml(sym)}</span>
            <span class="wl-sym-tag">${escHtml(tag)}</span>
          </div>
          <div class="wl-item-right">
            ${priceHtml}
            ${sigHtml}
            <div class="wl-move-group">
              <button
                type="button"
                class="wl-move-btn"
                data-sym="${escAttr(sym)}"
                data-move="-1"
                title="Yukarı taşı"
                ${idx === 0 ? "disabled" : ""}
              >▲</button>
              <button
                type="button"
                class="wl-move-btn"
                data-sym="${escAttr(sym)}"
                data-move="1"
                title="Aşağı taşı"
                ${idx === list.length - 1 ? "disabled" : ""}
              >▼</button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderWatchlistSuggestions() {
  if (!dom.watchlistSuggestBox || !dom.watchlistAddInput) return;
  const q = dom.watchlistAddInput.value.trim().toUpperCase();
  if (!q) {
    dom.watchlistSuggestBox.classList.add("hidden");
    dom.watchlistSuggestBox.innerHTML = "";
    return;
  }

  const results = [];
  const pushUnique = (sym, tag) => {
    if (!isWatchlistSymbol(sym) && !results.some((x) => x.sym === sym)) {
      results.push({ sym, tag });
    }
  };

  for (const sym of catalog.indices || []) {
    if (sym.includes(q)) pushUnique(sym, "Endeks");
    if (results.length >= 8) break;
  }
  for (const sym of catalog.stocks || []) {
    if (sym.includes(q)) pushUnique(sym, "BIST");
    if (results.length >= 8) break;
  }
  const cleanQ = normalizeWatchlistSymbol(q);
  if (cleanQ && !isWatchlistSymbol(cleanQ) && !results.some((x) => x.sym === cleanQ)) {
    results.unshift({ sym: cleanQ, tag: "Özel ekle" });
  }

  if (results.length === 0) {
    dom.watchlistSuggestBox.classList.add("hidden");
    dom.watchlistSuggestBox.innerHTML = "";
    return;
  }

  dom.watchlistSuggestBox.innerHTML = results
    .slice(0, 8)
    .map(
      (r) => `
      <div class="wl-suggest-item" data-sym="${escAttr(r.sym)}">
        <span class="wl-suggest-sym">${escHtml(r.sym)}</span>
        <span class="wl-suggest-tag">${escHtml(r.tag)}</span>
      </div>
    `
    )
    .join("");
  dom.watchlistSuggestBox.classList.remove("hidden");
}

function syncWatchlistUi({ refreshScanner = false } = {}) {
  if (dom.symbolStarBtn) {
    const activeStarred = isWatchlistSymbol(state.symbol);
    dom.symbolStarBtn.textContent = activeStarred ? "★" : "☆";
    dom.symbolStarBtn.classList.toggle("starred", activeStarred);
    dom.symbolStarBtn.title = activeStarred
      ? `${state.symbol} — Özel takip listesinden çıkar`
      : `${state.symbol} — Özel takip listesine ekle`;
  }

  renderSidebarWatchlist();
  renderSidebarBistList(dom.sidebarListSearch?.value || "");

  for (const tbody of [
    dom.scannerSatTbody,
    dom.scannerAlTbody,
    dom.scannerNeutralTbody,
    dom.scannerTbody,
    dom.oppTbody
  ]) {
    for (const btn of tbody?.querySelectorAll?.(".star-toggle-btn[data-star-sym]") || []) {
      const sym = btn.dataset.starSym;
      const starred = isWatchlistSymbol(sym);
      btn.textContent = starred ? "★" : "☆";
      btn.classList.toggle("starred", starred);
      btn.title = starred ? "Özel takip listesinden çıkar" : "Özel takip listesine ekle";
    }
  }

  if (dom.symbolModal && !dom.symbolModal.classList.contains("hidden")) {
    renderSymbolModalResults();
  }
  if (refreshScanner) {
    scheduleCustomScannerRefresh();
  }
}

function activateSidebarTab(targetTab) {
  for (const t of dom.rightSidebar?.querySelectorAll?.(".sidebar-tab") || []) {
    t.classList.toggle("active", t.dataset.tab === targetTab);
  }
  dom.tabScanner?.classList.toggle("hidden", targetTab !== "scanner");
  dom.tabWatchlist?.classList.toggle("hidden", targetTab !== "watchlist");
  dom.tabOpportunity?.classList.toggle("hidden", targetTab !== "opportunity");
  dom.tabList?.classList.toggle("hidden", targetTab !== "list");
  if (targetTab === "opportunity") syncOpportunityTfLabel();
  if (targetTab === "watchlist") renderSidebarWatchlist();
}

function renderSidebarBistList(filter = "") {
  const q = filter.trim().toUpperCase();
  const items = [];
  for (const sym of catalog.indices) {
    if (!q || sym.includes(q)) items.push({ sym, tag: "Endeks" });
  }
  for (const sym of catalog.stocks) {
    if (!q || sym.includes(q)) items.push({ sym, tag: "BIST" });
  }
  dom.sidebarBistList.innerHTML = items
    .slice(0, 200)
    .map((it) => {
      const starred = isWatchlistSymbol(it.sym);
      return `
      <div class="bist-list-item ${it.sym === state.symbol ? "active" : ""}" data-sym="${escAttr(it.sym)}">
        <div class="bist-list-left">
          <button
            type="button"
            class="star-toggle-btn ${starred ? "starred" : ""}"
            data-star-sym="${escAttr(it.sym)}"
            title="${starred ? "Özel takip listesinden çıkar" : "Özel takip listesine ekle"}"
          >${starred ? "★" : "☆"}</button>
          <span class="name">${escHtml(it.sym)}</span>
        </div>
        <span class="tag">${escHtml(it.tag)}</span>
      </div>
    `;
    })
    .join("");
}

// Pine Editor UI
function renderPineChips() {
  dom.pineScriptsChips.innerHTML = customScripts
    .map(
      (s) => `
      <div class="pine-chip ${s.id === activeEditScriptId ? "active" : ""}" data-id="${s.id}">
        <button class="pine-chip-btn pine-chip-eye" data-id="${s.id}" title="Göster/Gizle">${s.enabled ? "👁" : "✕"}</button>
        <span class="pine-chip-name">${escHtml(getIndicatorDisplayName(s.id))}</span>
        <button class="pine-chip-btn pine-chip-del" data-id="${s.id}" title="Kaldır">🗑</button>
      </div>
    `
    )
    .join("");
}

function loadActiveScriptIntoEditor() {
  const found = customScripts.find((s) => s.id === activeEditScriptId);
  if (found) {
    dom.pineCodeInput.value = found.code;
  } else if (!dom.pineCodeInput.value.trim() && typeof PineRuntime !== "undefined") {
    dom.pineCodeInput.value = PineRuntime.PINE_TEMPLATES[0].code;
  }
  renderPineChips();
}

function populatePineTemplates() {
  if (typeof PineRuntime === "undefined") return;
  dom.pineTemplateSelect.innerHTML =
    `<option value="">Şablon Yükle...</option>` +
    PineRuntime.PINE_TEMPLATES.map((t) => `<option value="${t.id}">${t.name}</option>`).join("");
}

function syncThemeInputs() {
  for (const key of Object.keys(DEFAULT_THEME)) {
    const el = document.getElementById(`clr-${key}`);
    if (el) el.value = state[key] || DEFAULT_THEME[key];
  }
  const activeMode = state.candleColorMode === "signal" ? "signal" : "ohlc";
  if (dom.candleModeGroup) {
    for (const btn of dom.candleModeGroup.querySelectorAll(".cmode-btn")) {
      btn.classList.toggle("active", btn.dataset.cmode === activeMode);
    }
  }
}

function getEffectiveScannerEngine() {
  if (state.scanEngine === "yapi_usd" || state.scanEngine === "yapi_teyit") {
    return state.scanEngine;
  }
  return state.yapiTeyitEnabled && !state.yapiUsdEnabled ? "yapi_teyit" : "yapi_usd";
}

function buildEngineQueryParams() {
  const qs = new URLSearchParams();
  qs.set("chartCurrency", state.chartCurrency || "TRY");
  qs.set("useUsd", String(state.useUsd));
  qs.set("fxSymbol", state.fxSymbol);
  qs.set("n1", String(state.n1));
  qs.set("n2", String(state.n2));
  qs.set("n3", String(state.n3));
  qs.set("n4", String(state.n4));
  qs.set("n5", String(state.n5));
  qs.set("swing", String(state.swing));
  qs.set("catWindow", String(state.catWindow));
  qs.set("zoneCap", String(state.zoneCap));
  qs.set("obCount", String(state.obCount));
  qs.set("fvgCount", String(state.fvgCount));
  qs.set("ifvgCount", String(state.ifvgCount));
  qs.set("idx", state.idx);
  qs.set("qualifiedOnly", String(state.qualifiedOnly));
  qs.set("stopLen", String(state.stopLen));
  qs.set("stopPct", String(state.stopPct));
  qs.set("capital", String(state.capital));
  qs.set("riskPct", String(state.riskPct));
  qs.set("teyitConfirmMode", state.teyitConfirmMode || "Dengeli");
  qs.set("teyitFisherLen", String(state.teyitFisherLen || 10));
  qs.set("scannerEngine", getEffectiveScannerEngine());
  qs.set("tf1", state.tf1);
  qs.set("tf2", state.tf2);
  qs.set("tf3", state.tf3);
  return qs;
}

async function hydrateFromDiskStorage() {
  try {
    const res = await fetch("/api/storage");
    if (!res.ok) return;
    const json = await res.json();
    if (json.exists && json.data) {
      suppressDiskSave = true;
      let needFlushToDisk = false;
      if (json.data.state && typeof json.data.state === "object") {
        const diskState = json.data.state;
        state = {
          ...DEFAULT_STATE,
          ...diskState,
          watchlist: Array.isArray(diskState.watchlist)
            ? normalizeWatchlist(diskState.watchlist)
            : [...DEFAULT_STATE.watchlist]
        };
        saveState(state);
      }
      if (json.data.drawingsBySymbol && typeof json.data.drawingsBySymbol === "object") {
        const diskDrawings = normalizeDrawingsMap(json.data.drawingsBySymbol);
        const diskTs = Number(json.data.drawingsUpdatedAt) || 0;
        const localDrawings = drawingsBySymbol;
        const localTs = drawingsUpdatedAt;
        const diskCnt = countAllDrawings(diskDrawings);
        const localCnt = countAllDrawings(localDrawings);

        if (localTs > 0 && diskTs > 0) {
          if (localTs > diskTs) {
            needFlushToDisk = true;
          } else {
            drawingsBySymbol = diskDrawings;
            drawingsUpdatedAt = diskTs;
          }
        } else {
          const merged = mergeDrawingsMaps(localDrawings, diskDrawings);
          const mergedCnt = countAllDrawings(merged);
          drawingsBySymbol = merged;
          if (mergedCnt > diskCnt || localCnt > 0) {
            drawingsUpdatedAt = Date.now();
            if (mergedCnt > diskCnt) needFlushToDisk = true;
          }
        }
        saveAllDrawings(drawingsBySymbol, { preserveTs: true });
      } else if (countAllDrawings(drawingsBySymbol) > 0) {
        needFlushToDisk = true;
      }
      if (Array.isArray(json.data.customScripts)) {
        customScripts = json.data.customScripts;
        activeEditScriptId = customScripts[0]?.id || null;
        savePineScripts(customScripts);
      }
      suppressDiskSave = false;
      if (needFlushToDisk) {
        await saveToDiskNow();
      } else {
        setDiskStatus("💾 Diskten yüklendi", "ok");
      }
    } else if (!json.exists) {
      await saveToDiskNow();
    }
  } catch {
    suppressDiskSave = false;
  }
}

function exportBackupJson() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    state,
    drawingsBySymbol,
    customScripts
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bist_yapi_usd_yedek_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

async function handleImportBackupFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Geçersiz yedek dosyası formatı.");
    }
    suppressDiskSave = true;
    if (parsed.state && typeof parsed.state === "object") {
      state = {
        ...DEFAULT_STATE,
        ...parsed.state,
        watchlist: Array.isArray(parsed.state.watchlist)
          ? normalizeWatchlist(parsed.state.watchlist)
          : [...DEFAULT_STATE.watchlist]
      };
      saveState(state);
    }
    if (parsed.drawingsBySymbol && typeof parsed.drawingsBySymbol === "object") {
      drawingsBySymbol = normalizeDrawingsMap(parsed.drawingsBySymbol);
      saveAllDrawings(drawingsBySymbol);
    }
    if (Array.isArray(parsed.customScripts)) {
      customScripts = parsed.customScripts;
      activeEditScriptId = customScripts[0]?.id || null;
      savePineScripts(customScripts);
    }
    suppressDiskSave = false;
    await saveToDiskNow();
    renderPineChips();
    loadActiveScriptIntoEditor();
    syncToolbarUi();
    await loadAll(true);
    alert("Yedek başarıyla yüklendi ve diske kaydedildi.");
  } catch (err) {
    suppressDiskSave = false;
    alert(`Yedek yükleme hatası: ${err.message}`);
  }
}

/* ================================
 * BAR REPLAY (GEÇMİŞTEN OYNATMA)
 * ================================ */
function stopReplayTimer() {
  if (replayState.timer) {
    clearTimeout(replayState.timer);
    replayState.timer = null;
  }
  replayState.playing = false;
  if (dom.replayPlayBtn) dom.replayPlayBtn.textContent = "▶ Oynat";
}

function scheduleNextReplayTick() {
  if (!replayState.playing) return;
  const speedMap = { 0.5: 1600, 1: 850, 2: 420, 4: 180 };
  const ms = speedMap[replayState.speed] || 850;
  replayState.timer = setTimeout(() => {
    replayState.timer = null;
    if (!replayState.playing) return;
    if (!dragState && !isBrushing) {
      stepReplay(1);
    }
    if (replayState.playing) {
      scheduleNextReplayTick();
    }
  }, ms);
}

function rebuildReplayLevels(bars, pivByConfirmTime, zoneCap, includeUpper, includeLower, keepSweptUpper) {
  const levels = [];
  const sweeps = [];
  for (let i = 0; i < bars.length; i++) {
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
          color: lev.upper ? "#d84352" : "#269764"
        });
      }
      if (lost || (lev.swept && !(lev.upper && keepSweptUpper))) {
        levels.splice(k, 1);
      }
    }
    const piv = pivByConfirmTime.get(time);
    if (piv) {
      if (includeUpper && piv.newHi != null) {
        levels.push({ startTime: piv.pivTime, price: piv.newHi, upper: true, swept: false });
        if (levels.length > zoneCap * 2) levels.shift();
      }
      if (includeLower && piv.newLo != null) {
        levels.push({ startTime: piv.pivTime, price: piv.newLo, upper: false, swept: false });
        if (levels.length > zoneCap * 2) levels.shift();
      }
    }
  }
  return { levels, sweeps };
}

function buildReplayView(full, cutIdx) {
  if (!full?.bars?.length) return full;
  const clampedIdx = Math.max(0, Math.min(full.bars.length - 1, cutIdx));
  const sliceLen = clampedIdx + 1;
  const bars = full.bars.slice(0, sliceLen);
  const cutTime = bars[clampedIdx].time;
  const rp = full.replay || {};

  const trails = {
    fast: (full.trails?.fast || []).slice(0, sliceLen),
    mid: (full.trails?.mid || []).slice(0, sliceLen),
    slow: (full.trails?.slow || []).slice(0, sliceLen),
    long4: (full.trails?.long4 || []).slice(0, sliceLen),
    floor5: (full.trails?.floor5 || []).slice(0, sliceLen)
  };
  const potentialHigh = (full.potentialHigh || []).slice(0, sliceLen);
  const potentialLow = (full.potentialLow || []).slice(0, sliceLen);
  const support = {
    belowWeek: Boolean(full.support?.belowWeek),
    belowMonth: Boolean(full.support?.belowMonth),
    wLo: (full.support?.wLo || []).slice(0, sliceLen),
    wHi: (full.support?.wHi || []).slice(0, sliceLen),
    wKey: (full.support?.wKey || []).slice(0, sliceLen),
    mKey: (full.support?.mKey || []).slice(0, sliceLen)
  };
  const plan = {
    entry: (full.plan?.entry || []).slice(0, sliceLen),
    stop: (full.plan?.stop || []).slice(0, sliceLen),
    target: (full.plan?.target || []).slice(0, sliceLen)
  };

  const sliceRefObj = (obj) => {
    const out = {};
    for (const k of Object.keys(obj || {})) {
      out[k] = obj[k]?.length ? obj[k].slice(0, sliceLen) : [];
    }
    return out;
  };
  const dailyRefs = sliceRefObj(full.dailyRefs);
  const weeklyRefs = sliceRefObj(full.weeklyRefs);
  const markers = (full.markers || []).filter((m) => m.time <= cutTime);

  const structureMarks = (rp.allStructureMarks || full.drawings?.structureMarks || [])
    .filter((m) => m.endTime <= cutTime)
    .slice(-250);

  // Reconstruct causal swings & zigzag up to cutTime
  const pivots = (rp.swingPivots || []).filter((p) => p.confirmTime <= cutTime);
  const pivByConfirmTime = new Map();
  const swingLabels = [];
  const zigzagLines = [];
  let lastHigh = null;
  let lastLow = null;
  let zigTime = null;
  let zigPrice = null;
  let zigSide = 0;

  for (const p of pivots) {
    pivByConfirmTime.set(p.confirmTime, p);
    const higherHigh = p.newHi != null && lastHigh != null && p.newHi > lastHigh;
    const lowerLow = p.newLo != null && lastLow != null && p.newLo < lastLow;
    if (p.newHi != null) {
      swingLabels.push({
        time: p.pivTime,
        price: p.newHi,
        text: lastHigh == null ? "Tepe" : higherHigh ? "Yüksek tepe" : "Alçak tepe",
        isHigh: true
      });
    }
    if (p.newLo != null) {
      swingLabels.push({
        time: p.pivTime,
        price: p.newLo,
        text: lastLow == null ? "Dip" : lowerLow ? "Alçak dip" : "Yüksek dip",
        isHigh: false
      });
    }
    const side = p.newHi != null && p.newLo != null ? (zigSide === 1 ? -1 : 1) : p.newHi != null ? 1 : -1;
    const point = side === 1 ? p.newHi : p.newLo;
    if (side !== zigSide) {
      if (zigTime != null) {
        zigzagLines.push({ startTime: zigTime, startPrice: zigPrice, endTime: p.pivTime, endPrice: point });
      }
      zigTime = p.pivTime;
      zigPrice = point;
      zigSide = side;
    } else if ((side === 1 && point > zigPrice) || (side === -1 && point < zigPrice)) {
      if (zigzagLines.length > 0) {
        const curLeg = zigzagLines[zigzagLines.length - 1];
        curLeg.endTime = p.pivTime;
        curLeg.endPrice = point;
      }
      zigPrice = point;
      zigTime = p.pivTime;
    }
    if (p.newHi != null) lastHigh = p.newHi;
    if (p.newLo != null) lastLow = p.newLo;
  }

  // Reconstruct causal active Order Blocks at cutTime
  const orderBlocks = (rp.allOrderBlocks || []).filter(
    (ob) => ob.createdTime <= cutTime && (!ob.brokenTime || ob.brokenTime > cutTime) && (!ob.evictedTime || ob.evictedTime > cutTime)
  );

  // Reconstruct causal active FVGs / iFVGs at cutTime
  const gaps = (rp.allGaps || [])
    .filter((g) => g.createdTime <= cutTime && (!g.brokenTime || g.brokenTime > cutTime) && (!g.evictedTime || g.evictedTime > cutTime))
    .map((g) => {
      const inv = g.invertedTime != null && g.invertedTime <= cutTime;
      const dir = inv ? -g.origDir : g.origDir;
      return {
        startTime: inv ? g.invertedTime : g.origStartTime,
        endTime: inv ? g.invertedTime : g.createdTime,
        lo: g.lo,
        hi: g.hi,
        dir,
        inverted: inv,
        text: inv ? (dir === 1 ? "Ters boşluk ↑" : "Ters boşluk ↓") : (dir === 1 ? "Boşluk ↑" : "Boşluk ↓")
      };
    });

  const zCap = rp.zoneCap || state.zoneCap || 12;
  const emptyPack = { levels: [], sweeps: [] };
  const needBoth = state.showLiq && state.showPink;
  const liqOnly = state.showLiq && !state.showPink
    ? rebuildReplayLevels(bars, pivByConfirmTime, zCap, true, true, false)
    : emptyPack;
  const pinkOnly = !state.showLiq && state.showPink
    ? rebuildReplayLevels(bars, pivByConfirmTime, zCap, true, false, true)
    : emptyPack;
  const liqAndPink = needBoth
    ? rebuildReplayLevels(bars, pivByConfirmTime, zCap, true, true, true)
    : emptyPack;

  // Reconstruct Trend Panel at clampedIdx
  const lastBar = bars[clampedIdx];
  const st = rp.displayStates?.[clampedIdx] ?? 0;
  const rb = Boolean(rp.riskBuy?.[clampedIdx]);
  const sigText = rb ? "RİSKLİ AL" : st === 1 ? "AL" : st === 2 ? "UYARI" : st === -1 ? "SAT" : "BEKLE";
  const sigColor = rb ? "#d17c12" : st === 1 ? "#269764" : st === 2 ? "#8739a4" : st === -1 ? "#d84352" : "#73808c";

  const f = trails.fast[clampedIdx];
  const m = trails.mid[clampedIdx];
  const s = trails.slow[clampedIdx];
  const fl = trails.floor5[clampedIdx];
  const alignCode = f != null && m != null && s != null ? (f > m && m > s ? 1 : f < m && m < s ? -1 : 0) : 0;
  const alignLabel = (c) => (c === 1 ? "Yukarı" : c === -1 ? "Aşağı" : "Karışık");
  const alignColor = (c) => (c === 1 ? "#269764" : c === -1 ? "#d84352" : "#73808c");

  const dAlign = rp.dayAlignSeries?.[clampedIdx] ?? 0;
  const vIdx = rp.indexStateSeries?.[clampedIdx] ?? null;
  const idxOk = vIdx != null && vIdx > 0;
  const ground = fl != null && lastBar.close > fl;
  const supOk = Boolean(rp.supportOkSeries?.[clampedIdx]);
  const wKeyVal = support.wKey[clampedIdx];
  const mKeyVal = support.mKey[clampedIdx];
  const mod = rp.modelSeries?.[clampedIdx] ?? 0;
  const qty = rp.quantitySeries?.[clampedIdx] ?? 0;
  const stCode = rp.statusSeries?.[clampedIdx] ?? 0;
  const eVal = plan.entry[clampedIdx];
  const stVal = plan.stop[clampedIdx];
  const tgVal = plan.target[clampedIdx];
  const fmt2 = (v) => fmtPrice(v, full.currency);

  const panel = {
    ticker: full.symbol,
    signal: sigText,
    signalColor: sigColor,
    chartAlignLabel: `Grafik · ${alignLabel(alignCode)}`,
    chartAlignColor: alignColor(alignCode),
    dayAlignLabel: `Gün · ${alignLabel(dAlign)}`,
    dayAlignColor: alignColor(dAlign),
    indexLabel:
      `Endeks${rp.indexFallbackUsed ? ` (${rp.indexSymbolResolved})` : ""} · ` +
      (vIdx == null ? "Veri yok" : vIdx === 2 ? "Uyarı" : idxOk ? "AL" : vIdx === -1 ? "SAT" : "Bekle"),
    indexColor: vIdx == null ? "#73808c" : vIdx === 2 ? "#8739a4" : idxOk ? "#269764" : "#d84352",
    positiveCount: full.panel?.positiveCount ?? 0,
    positiveLabel: `Olumlu dönem · ${full.panel?.positiveCount ?? 0}/3`,
    positiveColor: (full.panel?.positiveCount ?? 0) >= 2 ? "#269764" : "#73808c",
    groundLabel: fl == null ? "Zemin · Veri yok" : ground ? "Zemin üstü" : "Zemin altı",
    groundColor: fl != null && ground ? "#269764" : "#73808c",
    supportLabel: rp.shortChart ? (supOk ? "Destek teması var" : "Destek teması yok") : "Ana destek",
    supportColor: rp.shortChart && supOk ? "#269764" : "#223244",
    wKeyLabel: support.belowWeek && wKeyVal != null ? `H · ${fmt2(wKeyVal)}` : "Haftalık · —",
    mKeyLabel: support.belowMonth && mKeyVal != null ? `A · ${fmt2(mKeyVal)}` : "Aylık · —",
    model: mod,
    modelLabel: mod === 1 ? "Model A" : mod === 2 ? "Model B" : "Açık plan yok",
    entryLabel: mod !== 0 ? `Giriş · ${fmt2(eVal)}` : "Giriş · —",
    quantityLabel: mod !== 0 ? `Başlangıç · ${qty} adet` : "Adet · —",
    stopLabel: mod !== 0 ? `Stop · ${fmt2(stVal)}` : "Stop · —",
    targetLabel: mod !== 0 && tgVal != null ? `Hedef · ${fmt2(tgVal)}` : "Hedef · —",
    statusLabel: mod === 0 ? "—" : stCode === 2 ? "Hedef görüldü" : stCode === 1 ? "Kârda uyarı" : "İzleniyor",
    usdTry: rp.fxClose?.[clampedIdx] ?? full.panel?.usdTry ?? null,
    lastClose: lastBar.close,
    lastTime: lastBar.time
  };

  let teyitReplay = null;
  if (full.teyit) {
    const ft = full.teyit;
    const trp = ft.replay || {};
    const cA = (ft.cloudA || []).slice(0, sliceLen);
    const cB = (ft.cloudB || []).slice(0, sliceLen);
    const fArr = (ft.fisher || []).slice(0, sliceLen);
    const fRise = (ft.fisherRising || []).slice(0, sliceLen);
    const bCols = (ft.barColors || []).slice(0, sliceLen);
    const tPlan = {
      entry: (ft.plan?.entry || []).slice(0, sliceLen),
      stop: (ft.plan?.stop || []).slice(0, sliceLen),
      target: (ft.plan?.target || []).slice(0, sliceLen)
    };
    const tMarkers = (ft.markers || []).filter((m) => m.time <= cutTime);

    const tst = trp.displayStates?.[clampedIdx] ?? 0;
    const trb = Boolean(trp.riskBuy?.[clampedIdx]);
    const tSigText = trb ? "RİSKLİ AL" : tst === 1 ? "AL" : tst === 2 ? "UYARI" : tst === -1 ? "SAT" : "BEKLE";
    const tSigColor = trb ? "#d17c12" : tst === 1 ? "#269764" : tst === 2 ? "#8739a4" : tst === -1 ? "#d84352" : "#73808c";
    const tMod = trp.modelSeries?.[clampedIdx] ?? 0;
    const tQty = trp.quantitySeries?.[clampedIdx] ?? 0;
    const tStCode = trp.statusSeries?.[clampedIdx] ?? 0;
    const tPosCount = ft.panel?.positiveCount ?? panel.positiveCount;
    const rNow = Boolean(fRise[clampedIdx]);
    const pA = cA[clampedIdx];
    const pB = cB[clampedIdx];
    const aboveC = pA != null && pB != null && lastBar.close > Math.max(pA, pB);
    const belowC = pA != null && pB != null && lastBar.close < Math.min(pA, pB);

    const teyitPanel = {
      ...panel,
      signal: tSigText,
      signalColor: tSigColor,
      positiveCount: tPosCount,
      positiveLabel: `Olumlu dönem · ${tPosCount}/3`,
      positiveColor: tPosCount >= 2 ? "#269764" : "#73808c",
      model: tMod,
      modelLabel: tMod === 1 ? "Model A" : tMod === 2 ? "Model B" : "Açık plan yok",
      entryLabel: tMod !== 0 ? `Giriş · ${fmt2(tPlan.entry[clampedIdx])}` : "Giriş · —",
      quantityLabel: tMod !== 0 ? `Başlangıç · ${tQty} adet` : "Adet · —",
      stopLabel: tMod !== 0 ? `Stop · ${fmt2(tPlan.stop[clampedIdx])}` : "Stop · —",
      targetLabel: tMod !== 0 && tPlan.target[clampedIdx] != null ? `Hedef · ${fmt2(tPlan.target[clampedIdx])}` : "Hedef · —",
      statusLabel: tMod === 0 ? "—" : tStCode === 2 ? "Hedef görüldü" : tStCode === 1 ? "Kârda uyarı" : "İzleniyor",
      confirmModeLabel: `Teyit · ${ft.confirmMode || state.teyitConfirmMode || "Dengeli"}`,
      fisherLabel: rNow ? "Fisher ↑" : "Fisher yatay / ↓",
      fisherColor: rNow ? "#269764" : "#73808c",
      cloudLabel:
        pA == null
          ? "Bulut · veri bekleniyor"
          : aboveC
          ? "Bulut üstü"
          : belowC
          ? "Bulut altı"
          : "Bulut içi",
      cloudColor: aboveC ? "#269764" : "#73808c",
      fisherValue: fArr[clampedIdx]
    };

    teyitReplay = {
      confirmMode: ft.confirmMode,
      fisherLen: ft.fisherLen,
      cloudA: cA,
      cloudB: cB,
      fisher: fArr,
      fisherRising: fRise,
      barColors: bCols,
      plan: tPlan,
      markers: tMarkers,
      panel: teyitPanel,
      backtest: ft.backtest
    };
  }

  return {
    empty: false,
    symbol: full.symbol,
    tf: full.tf,
    currency: full.currency,
    baseCurrency: full.baseCurrency,
    convertedToUsd: full.convertedToUsd,
    bars,
    trails,
    potentialHigh,
    potentialLow,
    support,
    plan,
    dailyRefs,
    weeklyRefs,
    markers,
    drawings: {
      structureMarks,
      swingLabels: swingLabels.slice(-250),
      zigzagLines: zigzagLines.slice(-250),
      orderBlocks,
      gaps,
      liqOnly,
      pinkOnly,
      liqAndPink
    },
    panel,
    backtest: full.backtest,
    teyit: teyitReplay
  };
}

function updateReplayUiStatus() {
  if (replayState.mode === "active" && fullChartData?.bars?.length && replayState.cutIdx != null) {
    const bar = fullChartData.bars[replayState.cutIdx];
    dom.replayInfo.textContent = `${fmtIstanbulDateTime(bar.time)} (${replayState.cutIdx + 1}/${fullChartData.bars.length})`;
    dom.replayBar.classList.remove("hidden");
  } else {
    dom.replayBar.classList.add("hidden");
  }
  dom.replayBtn.classList.toggle("active", replayState.mode !== "off");
}

function enterReplayPickMode() {
  if (!fullChartData?.bars?.length || fullChartData.bars.length < 15) {
    showError("Replay başlatmak için grafikte yeterli mum yok.");
    return;
  }
  stopReplayTimer();
  setDrawingTool("crosshair");
  replayState.mode = "picking";
  replayState.hoverIdx = fullChartData.bars.length - 1;
  currentChartData = fullChartData;
  applyChartRender(false);
  dom.canvas.classList.add("replay-picking");
  dom.drawHint.textContent = "Bar Replay: Geçmişte kesmek istediğiniz mumun üzerine tıklayın (İptal: Esc)";
  dom.drawHint.classList.remove("hidden");
  updateReplayUiStatus();
}

function cancelReplayPickMode() {
  if (replayState.mode !== "picking") return;
  replayState.hoverIdx = null;
  dom.canvas.classList.remove("replay-picking");
  if (activeTool === "crosshair") dom.drawHint.classList.add("hidden");
  if (replayState.cutIdx != null && fullChartData?.bars?.length) {
    replayState.mode = "active";
    currentChartData = buildReplayView(fullChartData, replayState.cutIdx);
    applyChartRender(false);
  } else {
    replayState.mode = "off";
    drawOverlay();
  }
  updateReplayUiStatus();
}

function startReplayAt(cutIdx) {
  if (!fullChartData?.bars?.length) return;
  stopReplayTimer();
  const prevRange = chart?.timeScale().getVisibleLogicalRange();
  const clamped = Math.max(10, Math.min(fullChartData.bars.length - 2, cutIdx));
  const span =
    prevRange && Number.isFinite(prevRange.to - prevRange.from)
      ? Math.max(15, prevRange.to - prevRange.from)
      : 105;
  const rightPad = prevRange
    ? Math.max(8, Math.min(span * 0.45, Math.max(8, prevRange.to - clamped)))
    : Math.min(20, span * 0.2);

  replayState.mode = "active";
  replayState.cutIdx = clamped;
  replayState.hoverIdx = null;
  dom.canvas.classList.remove("replay-picking");
  dom.drawHint.classList.add("hidden");

  currentChartData = buildReplayView(fullChartData, clamped);
  applyChartRender(false, {
    from: clamped + rightPad - span,
    to: clamped + rightPad
  });
  updateReplayUiStatus();
}

function stepReplay(delta) {
  if (replayState.mode !== "active" || !fullChartData?.bars?.length) return;
  const maxIdx = fullChartData.bars.length - 1;
  const nextIdx = Math.max(10, Math.min(maxIdx, (replayState.cutIdx ?? 10) + delta));
  if (nextIdx === replayState.cutIdx) {
    if (nextIdx >= maxIdx) stopReplayTimer();
    return;
  }
  const prevRange = chart.timeScale().getVisibleLogicalRange();
  let targetRange = prevRange;
  if (prevRange && Number.isFinite(prevRange.from) && Number.isFinite(prevRange.to)) {
    const span = Math.max(10, prevRange.to - prevRange.from);
    if (delta > 0 && nextIdx >= prevRange.to - 4) {
      const nextTo = Math.max(prevRange.to + delta, nextIdx + Math.min(12, span * 0.15));
      targetRange = { from: nextTo - span, to: nextTo };
    } else if (delta < 0 && nextIdx <= prevRange.from + 4) {
      const nextFrom = Math.min(prevRange.from + delta, nextIdx - Math.min(12, span * 0.15));
      targetRange = { from: nextFrom, to: nextFrom + span };
    }
  }
  replayState.cutIdx = nextIdx;
  currentChartData = buildReplayView(fullChartData, nextIdx);
  applyChartRender(false, targetRange);
  updateReplayUiStatus();
  if (nextIdx >= maxIdx) stopReplayTimer();
}

function toggleReplayPlay() {
  if (replayState.mode !== "active" || !fullChartData?.bars?.length) return;
  if (replayState.playing) {
    stopReplayTimer();
    return;
  }
  if (replayState.cutIdx >= fullChartData.bars.length - 1) {
    startReplayAt(Math.max(10, Math.floor(fullChartData.bars.length * 0.5)));
  }
  replayState.playing = true;
  dom.replayPlayBtn.textContent = "⏸ Duraklat";
  scheduleNextReplayTick();
}

function exitReplay(rerender = true) {
  const prevRange = rerender ? chart?.timeScale().getVisibleLogicalRange() : null;
  stopReplayTimer();
  replayState.mode = "off";
  replayState.cutIdx = null;
  replayState.hoverIdx = null;
  dom.canvas.classList.remove("replay-picking");
  if (activeTool === "crosshair") dom.drawHint.classList.add("hidden");
  updateReplayUiStatus();
  if (rerender && fullChartData) {
    const span =
      prevRange && Number.isFinite(prevRange.to - prevRange.from)
        ? Math.max(15, prevRange.to - prevRange.from)
        : 180;
    currentChartData = fullChartData;
    const lastIdx = fullChartData.bars.length - 1;
    applyChartRender(false, {
      from: lastIdx + 18 - span,
      to: lastIdx + 18
    });
  }
}

/* ================================
 * BACKTEST RAPORU (#6)
 * ================================ */
function drawBacktestEquityCurve(curve) {
  const canvas = dom.btEquityCanvas;
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(300, rect.width || 780);
  const h = 96;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  if (!curve || curve.length < 2) {
    ctx.fillStyle = "#787b86";
    ctx.font = "12px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Eğri çizmek için yeterli kapalı işlem yok.", w / 2, h / 2);
    ctx.restore();
    return;
  }

  const vals = curve.map((c) => c.value);
  let minV = Math.min(...vals, 100);
  let maxV = Math.max(...vals, 100);
  if (maxV === minV) { maxV += 5; minV -= 5; }
  const pad = (maxV - minV) * 0.12;
  minV -= pad;
  maxV += pad;
  const toY = (v) => h - 10 - ((v - minV) / (maxV - minV)) * (h - 20);
  const toX = (idx) => 12 + (idx / (curve.length - 1)) * (w - 24);

  // Baseline 100
  const y100 = toY(100);
  ctx.strokeStyle = "rgba(120, 123, 134, 0.45)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(12, y100);
  ctx.lineTo(w - 12, y100);
  ctx.stroke();
  ctx.setLineDash([]);

  const finalEq = vals[vals.length - 1];
  const lineCol = finalEq >= 100 ? "#26a69a" : "#ef5350";

  ctx.beginPath();
  for (let i = 0; i < curve.length; i++) {
    const x = toX(i);
    const y = toY(curve[i].value);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.lineTo(toX(curve.length - 1), h - 8);
  ctx.lineTo(toX(0), h - 8);
  ctx.closePath();
  ctx.fillStyle = finalEq >= 100 ? "rgba(38, 166, 154, 0.16)" : "rgba(239, 83, 80, 0.16)";
  ctx.fill();
  ctx.restore();
}

function getVisibleBacktestSources() {
  const sources = [];
  if (state.yapiUsdEnabled) {
    sources.push({
      id: "yapi_usd",
      kind: "yapi_usd",
      name: `${getIndicatorDisplayName("yapi_usd")} (${state.n1},${state.n2},${state.n3})`
    });
  }
  if (state.yapiTeyitEnabled) {
    sources.push({
      id: "yapi_teyit",
      kind: "yapi_teyit",
      name: getIndicatorDisplayName("yapi_teyit")
    });
  }
  for (const script of customScripts) {
    if (!script.enabled) continue;
    const cached = customScriptResults.get(script.id)?.res;
    sources.push({
      id: script.id,
      kind: "pine",
      name: getIndicatorDisplayName(script.id, cached),
      script
    });
  }
  return sources;
}

function renderBacktestModal() {
  const data = fullChartData || currentChartData;
  if (!data?.bars?.length) return;

  const sources = getVisibleBacktestSources();
  if (!sources.length) {
    dom.btIndicatorTabs.innerHTML = "";
    dom.btModeTabs.classList.add("hidden");
    dom.btRuleBadge.textContent = "Görünür indikatör yok (👁 ile açın)";
    dom.btRuleBadge.classList.remove("hidden");
    dom.btSubtitle.textContent = `${data.symbol} · ${tfLabel(data.tf, true)} · ${data.bars.length} Mum`;
    dom.btKpiGrid.innerHTML = "";
    setTimeout(() => drawBacktestEquityCurve([]), 15);
    dom.btTradesTbody.innerHTML = `<tr><td colspan="9" style="color:var(--tv-dim);padding:14px">Backtest görmek için sol üstten en az bir indikatörü görünür yapın (👁).</td></tr>`;
    return;
  }

  const activeSrc = sources.find((s) => s.id === activeBacktestSource) || sources[0];
  activeBacktestSource = activeSrc.id;

  dom.btIndicatorTabs.innerHTML = sources
    .map(
      (s) =>
        `<button class="bt-ind-btn ${s.id === activeSrc.id ? "active" : ""}" data-ind-id="${escAttr(s.id)}">${s.kind === "pine" ? "ƒx " : ""}${escHtml(s.name)}</button>`
    )
    .join("");

  let m = null;
  const btCurrTag = data.convertedToUsd ? " · USD ($)" : "";
  if (activeSrc.kind === "yapi_usd") {
    const btRoot = data.backtest;
    if (!btRoot) return;
    m = btRoot[activeBacktestMode] || btRoot.signalMode;
    dom.btModeTabs.classList.remove("hidden");
    dom.btRuleBadge.classList.add("hidden");
    dom.btSubtitle.textContent = `${data.symbol} · ${tfLabel(data.tf, true)}${btCurrTag} · ${activeSrc.name} · ${btRoot.barCount} Mum (${fmtIstanbulDateTime(btRoot.fromTime)} → ${fmtIstanbulDateTime(btRoot.toTime)})`;
    for (const btn of dom.btModeTabs.querySelectorAll(".bt-mode-btn")) {
      btn.classList.toggle("active", btn.dataset.mode === activeBacktestMode);
    }
  } else if (activeSrc.kind === "yapi_teyit") {
    const btRoot = data.teyit?.backtest;
    if (!btRoot) {
      dom.btModeTabs.classList.add("hidden");
      dom.btRuleBadge.textContent = "Teyit backtest verisi yok — grafiği yenileyin";
      dom.btRuleBadge.classList.remove("hidden");
      dom.btKpiGrid.innerHTML = "";
      setTimeout(() => drawBacktestEquityCurve([]), 15);
      dom.btTradesTbody.innerHTML = `<tr><td colspan="9" style="color:var(--tv-dim);padding:14px">Veriyi yenileyin (↻).</td></tr>`;
      return;
    }
    m = btRoot[activeBacktestMode] || btRoot.signalMode;
    dom.btModeTabs.classList.remove("hidden");
    dom.btRuleBadge.textContent = `Teyit Modu: ${data.teyit.confirmMode} · Fisher(${data.teyit.fisherLen}) + Ichimoku(9/26/52)`;
    dom.btRuleBadge.classList.remove("hidden");
    dom.btSubtitle.textContent = `${data.symbol} · ${tfLabel(data.tf, true)}${btCurrTag} · ${activeSrc.name} · ${btRoot.barCount} Mum (${fmtIstanbulDateTime(btRoot.fromTime)} → ${fmtIstanbulDateTime(btRoot.toTime)})`;
    for (const btn of dom.btModeTabs.querySelectorAll(".bt-mode-btn")) {
      btn.classList.toggle("active", btn.dataset.mode === activeBacktestMode);
    }
  } else {
    dom.btModeTabs.classList.add("hidden");
    if (typeof PineRuntime === "undefined" || typeof PineRuntime.computePineBacktest !== "function") return;
    try {
      const pineRes =
        data === currentChartData && customScriptResults.get(activeSrc.script.id)?.res
          ? customScriptResults.get(activeSrc.script.id).res
          : PineRuntime.runPineScript(activeSrc.script.code, data.bars, {
              inputOverrides: activeSrc.script.inputOverrides || {},
              plotOverrides: activeSrc.script.plotOverrides || {}
            });
      m = PineRuntime.computePineBacktest(pineRes, data.bars);
      dom.btRuleBadge.textContent = `Kural: ${m.ruleLabel}`;
      dom.btRuleBadge.classList.remove("hidden");
      dom.btSubtitle.textContent = `${data.symbol} · ${tfLabel(data.tf, true)}${btCurrTag} · ƒx ${activeSrc.name} · ${m.barCount} Mum (${fmtIstanbulDateTime(m.fromTime)} → ${fmtIstanbulDateTime(m.toTime)})`;
    } catch (err) {
      dom.btRuleBadge.textContent = `Hata: ${err.message || "Script hesaplanamadı"}`;
      dom.btRuleBadge.classList.remove("hidden");
      dom.btKpiGrid.innerHTML = "";
      setTimeout(() => drawBacktestEquityCurve([]), 15);
      dom.btTradesTbody.innerHTML = `<tr><td colspan="9" style="color:#ef5350;padding:14px">${escHtml(err.message || "Pine Script hatası")}</td></tr>`;
      return;
    }
  }

  const fmtSign = (v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
  const retCls = m.totalReturnWithOpenPct >= 0 ? "pos" : "neg";
  const wrCls = m.winRate >= 50 ? "pos" : "neg";
  const pfCls = m.profitFactor >= 1.2 ? "pos" : m.profitFactor < 1 ? "neg" : "";

  dom.btKpiGrid.innerHTML = `
    <div class="bt-kpi-card">
      <div class="bt-kpi-label">Birikimli Net Getiri</div>
      <div class="bt-kpi-val ${retCls}">${fmtSign(m.totalReturnWithOpenPct)}</div>
      <div class="bt-kpi-sub">Kapalı: ${fmtSign(m.totalReturnPct)}</div>
    </div>
    <div class="bt-kpi-card">
      <div class="bt-kpi-label">Kazanma Oranı</div>
      <div class="bt-kpi-val ${wrCls}">%${m.winRate.toFixed(1)}</div>
      <div class="bt-kpi-sub">${m.wins} Kâr / ${m.losses} Zarar</div>
    </div>
    <div class="bt-kpi-card">
      <div class="bt-kpi-label">Toplam İşlem</div>
      <div class="bt-kpi-val">${m.totalTrades}</div>
      <div class="bt-kpi-sub">Ort. süre: ${m.avgBarsHeld.toFixed(1)} mum</div>
    </div>
    <div class="bt-kpi-card">
      <div class="bt-kpi-label">Kâr Faktörü (PF)</div>
      <div class="bt-kpi-val ${pfCls}">${m.profitFactor.toFixed(2)}</div>
      <div class="bt-kpi-sub">En iyi: ${fmtSign(m.bestTradePct)}</div>
    </div>
    <div class="bt-kpi-card">
      <div class="bt-kpi-label">Maksimum Düşüş (DD)</div>
      <div class="bt-kpi-val neg">-${m.maxDrawdownPct.toFixed(2)}%</div>
      <div class="bt-kpi-sub">En kötü: ${fmtSign(m.worstTradePct)}</div>
    </div>
    <div class="bt-kpi-card">
      <div class="bt-kpi-label">Ort. Kâr / Zarar</div>
      <div class="bt-kpi-val">${fmtSign(m.avgWinPct)} / ${fmtSign(m.avgLossPct)}</div>
      <div class="bt-kpi-sub">${m.openTrade ? "1 açık pozisyon var" : "Tüm pozisyonlar kapalı"}</div>
    </div>
  `;

  setTimeout(() => drawBacktestEquityCurve(m.equityCurve), 15);

  if (!m.trades.length) {
    const emptyMsg = activeSrc.kind === "pine" && m.ruleLabel
      ? `İşlem bulunamadı (${m.ruleLabel}).`
      : "Bu grafik aralığında tamamlanmış işlem bulunamadı.";
    dom.btTradesTbody.innerHTML = `<tr><td colspan="9" style="color:var(--tv-dim);padding:14px">${escHtml(emptyMsg)}</td></tr>`;
    return;
  }

  dom.btTradesTbody.innerHTML = m.trades
    .map((tr, i) => {
      const cls = tr.pnlPct >= 0 ? "bt-pos" : "bt-neg";
      const num = m.trades.length - i;
      return `
        <tr class="bt-trade-row" data-entry="${tr.entryIdx}" data-exit="${tr.exitIdx}">
          <td>${num}</td>
          <td>${escHtml(tr.modelLabel || "—")}</td>
          <td>${fmtIstanbulDateTime(tr.entryTime)}</td>
          <td>${tr.open ? "Açık" : fmtIstanbulDateTime(tr.exitTime)}</td>
          <td>${fmtPrice(tr.entryPrice, data.currency)}</td>
          <td>${fmtPrice(tr.exitPrice, data.currency)}</td>
          <td class="${cls}">${fmtSign(tr.pnlPct)}</td>
          <td>${tr.barsHeld}</td>
          <td>${escHtml(tr.reason || "—")}</td>
        </tr>
      `;
    })
    .join("");
}

function openBacktestModal(preferredSource = null) {
  const data = fullChartData || currentChartData;
  if (!data?.bars?.length) {
    showError("Backtest raporu için önce grafik verisi yüklenmelidir.");
    return;
  }
  const sources = getVisibleBacktestSources();
  if (!sources.length) {
    showError("Backtest görmek için sol üstten en az bir indikatörü görünür yapın (👁).");
    return;
  }
  if (typeof preferredSource === "string" && sources.some((s) => s.id === preferredSource)) {
    activeBacktestSource = preferredSource;
  } else if (!sources.some((s) => s.id === activeBacktestSource)) {
    activeBacktestSource = sources[0].id;
  }
  dom.backtestModal.classList.remove("hidden");
  renderBacktestModal();
}

/* ================================
 * BIST 30 / 100 FIRSAT TARAYICISI (#5)
 * ================================ */
function syncOpportunityTfLabel() {
  if (dom.oppTfInfo) {
    dom.oppTfInfo.textContent = `Zaman dilimleri: ${tfLabel(state.tf1)} / ${tfLabel(state.tf2)} / ${tfLabel(state.tf3)}`;
  }
}

function renderOpportunityTable() {
  const rows = oppState.rows || [];
  const counts = {
    all: rows.length,
    all_al: rows.filter((r) => r.group === "all_al").length,
    al: rows.filter((r) => r.group === "all_al" || r.group === "al").length,
    sat: rows.filter((r) => r.group === "all_sat" || r.group === "sat").length,
    all_sat: rows.filter((r) => r.group === "all_sat").length
  };
  for (const k of Object.keys(counts)) {
    const el = document.getElementById(`opp-cnt-${k}`);
    if (el) el.textContent = String(counts[k]);
  }
  for (const ch of dom.oppFilters.querySelectorAll(".opp-chip")) {
    ch.classList.toggle("active", ch.dataset.filter === oppState.filter);
  }

  if (!rows.length) {
    dom.oppTbody.innerHTML = `<tr><td colspan="4" style="color:var(--tv-dim);background:var(--tv-bg);padding:14px 8px">Tarama başlatmak için BIST 30 veya BIST 100 butonuna basın.</td></tr>`;
    return;
  }

  let filtered = rows;
  if (oppState.filter === "all_al") filtered = rows.filter((r) => r.group === "all_al");
  else if (oppState.filter === "al") filtered = rows.filter((r) => r.group === "all_al" || r.group === "al");
  else if (oppState.filter === "sat") filtered = rows.filter((r) => r.group === "all_sat" || r.group === "sat");
  else if (oppState.filter === "all_sat") filtered = rows.filter((r) => r.group === "all_sat");

  const sorted = [...filtered].sort((a, b) => {
    if (oppState.filter === "sat" || oppState.filter === "all_sat") {
      return a.scoreSum - b.scoreSum;
    }
    return b.scoreSum - a.scoreSum;
  });

  if (!sorted.length) {
    dom.oppTbody.innerHTML = `<tr><td colspan="4" style="color:var(--tv-dim);background:var(--tv-bg);padding:12px">Bu filtreye uyan hisse bulunamadı.</td></tr>`;
    return;
  }

  const oppCurrency = oppState.currency || state.chartCurrency || "TRY";
  dom.oppTbody.innerHTML = sorted
    .map((r) => makeScannerRowHtml({ ...r, isChart: r.symbol === state.symbol }, oppCurrency))
    .join("");
  renderSidebarWatchlist();
}

function stopOpportunityScan() {
  if (oppState.abortCtrl) {
    oppState.abortCtrl.abort();
    oppState.abortCtrl = null;
  }
  oppState.running = false;
  dom.oppScanStop.classList.add("hidden");
  dom.oppScan30.disabled = false;
  dom.oppScan100.disabled = false;
}

async function startOpportunityScan(universe) {
  stopOpportunityScan();
  const list = universe === "bist30"
    ? (catalog.bist30?.length ? catalog.bist30 : catalog.stocks.slice(0, 30))
    : (catalog.bist100?.length ? catalog.bist100 : catalog.stocks.slice(0, 100));

  if (!list.length) {
    showError("Sembol listesi henüz yüklenemedi.");
    return;
  }

  oppState.running = true;
  oppState.abortCtrl = new AbortController();
  oppState.rows = [];
  oppState.done = 0;
  oppState.total = list.length;
  oppState.modeLabel = universe === "bist30" ? "BIST 30" : "BIST 100";
  oppState.currency = state.chartCurrency || "TRY";

  dom.oppScanStop.classList.remove("hidden");
  dom.oppScan30.disabled = true;
  dom.oppScan100.disabled = true;
  dom.oppProgressWrap.classList.remove("hidden");
  dom.oppProgressFill.style.width = "0%";
  dom.oppProgressText.textContent = `${oppState.modeLabel} taranıyor: 0 / ${list.length}`;
  syncOpportunityTfLabel();
  renderOpportunityTable();

  const chunkSize = 10;
  try {
    for (let i = 0; i < list.length; i += chunkSize) {
      if (!oppState.running) break;
      const chunk = list.slice(i, i + chunkSize);
      const qs = buildEngineQueryParams();
      qs.set("symbols", chunk.join(","));

      const res = await fetch(`/api/opportunity-batch?${qs.toString()}`, {
        signal: oppState.abortCtrl.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.chartCurrency) oppState.currency = json.chartCurrency;
      oppState.rows.push(...(json.rows || []));
      oppState.done = Math.min(list.length, i + chunk.length);

      const pct = Math.round((oppState.done / oppState.total) * 100);
      dom.oppProgressFill.style.width = `${pct}%`;
      dom.oppProgressText.textContent = `${oppState.modeLabel}: ${oppState.done} / ${oppState.total} (%${pct})`;
      renderOpportunityTable();
    }
    dom.oppProgressText.textContent = `${oppState.modeLabel} tamamlandı (${oppState.done} hisse)`;
  } catch (err) {
    if (err.name === "AbortError") {
      dom.oppProgressText.textContent = `Durduruldu (${oppState.done} / ${oppState.total})`;
    } else {
      dom.oppProgressText.textContent = `Tarama hatası: ${err.message}`;
    }
  } finally {
    stopOpportunityScan();
  }
}

async function fetchAndRenderChart(fitContent = false) {
  showError("");
  showLoading(true, `${state.symbol} (${tfLabel(state.tf, true)}) yükleniyor...`);
  try {
    const qs = buildEngineQueryParams();
    qs.set("symbol", state.symbol);
    qs.set("tf", state.tf);

    const res = await fetch(`/api/chart?${qs.toString()}`);
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new Error(json.error || `HTTP ${res.status}`);
    }
    exitReplay(false);
    fullChartData = json;
    rebuildFullTimeIndexMap();
    currentChartData = json;
    applyChartRender(fitContent);
    renderSidebarBistList(dom.sidebarListSearch.value);
    renderSidebarWatchlist();
  } catch (err) {
    showError(err.message || "Grafik verisi alınırken hata oluştu.");
  } finally {
    showLoading(false);
  }
}

async function fetchAndRenderScanner() {
  if (!state.showSidebar) return;
  try {
    const qs = buildEngineQueryParams();
    qs.set("mode", state.listMode);
    qs.set("page", String(state.listPage));
    qs.set("pageSize", state.listMode === "custom" ? "12" : "10");
    qs.set("chartSymbol", state.symbol);
    qs.set("watchlist", state.watchlist.join(","));

    const res = await fetch(`/api/scanner?${qs.toString()}`);
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new Error(json.error || `HTTP ${res.status}`);
    }
    currentScannerData = json;
    state.listPage = json.actualPage;
    saveState(state);
    renderScanner();
    renderPanel();
  } catch (err) {
    console.error("Scanner error:", err);
  }
}

async function loadAll(fitContent = false) {
  await fetchAndRenderChart(fitContent);
  fetchAndRenderScanner();
}

function syncToolbarUi() {
  dom.triggerSymbolText.textContent = state.symbol;

  for (const btn of dom.tfGroup.querySelectorAll(".tv-tf-btn")) {
    btn.classList.toggle("active", btn.dataset.tf === state.tf);
  }
  for (const btn of dom.chartTypeGroup.querySelectorAll(".tv-ct-btn")) {
    btn.classList.toggle("active", btn.dataset.ctype === state.chartType);
  }
  for (const btn of dom.leftRail.querySelectorAll(".rail-quick")) {
    btn.classList.toggle("active", Boolean(state[btn.dataset.toggle]));
  }

  const chartCurr = state.chartCurrency === "USD" ? "USD" : "TRY";
  if (dom.chartCurrencyGroup) {
    for (const btn of dom.chartCurrencyGroup.querySelectorAll(".tv-curr-btn")) {
      btn.classList.toggle("active", btn.dataset.curr === chartCurr);
    }
  }
  dom.usdPillBtn.classList.toggle("active", Boolean(state.useUsd));
  dom.usdPillBtn.classList.toggle("is-chart-usd", chartCurr === "USD");
  dom.usdPillBtn.title = chartCurr === "USD"
    ? "Grafik zaten doğrudan Dolar ($) bazlı — TL moduna geçince EMA hesaplaması bu ayara göre yapılır"
    : "Takip EMA'larını Dolar (USD/TRY) bazlı hesapla";
  dom.autoRefreshBtn.classList.toggle("active", Boolean(state.autoRefresh));
  dom.toggleSidebarBtn.classList.toggle("active", Boolean(state.showSidebar));
  dom.rightSidebar.classList.toggle("hidden", !state.showSidebar);
  dom.scanSplitBtn.classList.toggle("active", Boolean(state.scanSplit));
  dom.scaleLogBtn.classList.toggle("active", Boolean(state.logScale));
  dom.scaleAutoBtn.classList.toggle("active", Boolean(state.autoScale));
  dom.replayBtn.classList.toggle("active", replayState.mode !== "off");

  const pineOpen = !dom.pineDrawer.classList.contains("hidden");
  dom.pineToggleBtn.classList.toggle("active", pineOpen);

  dom.scanMode.value = state.listMode;
  dom.scanTf1.value = state.tf1;
  dom.scanTf2.value = state.tf2;
  dom.scanTf3.value = state.tf3;
  if (dom.scanEngine) {
    const uOpt = dom.scanEngine.querySelector('option[value="yapi_usd"]');
    const tOpt = dom.scanEngine.querySelector('option[value="yapi_teyit"]');
    if (uOpt) uOpt.textContent = getIndicatorDisplayName("yapi_usd");
    if (tOpt) tOpt.textContent = getIndicatorDisplayName("yapi_teyit");
    dom.scanEngine.value = state.scanEngine || "auto";
  }

  syncOpportunityTfLabel();
  renderIndicatorsMenu();
  syncThemeInputs();
  syncDrawToolbar();
  syncDrawingsVisibilityUi();
  syncWatchlistUi();
}

function toggleLayerKey(key) {
  state[key] = !state[key];
  saveState(state);
  syncToolbarUi();

  if (SERVER_AFFECTING_KEYS.has(key)) {
    loadAll(false);
  } else {
    if (replayState.mode === "active" && fullChartData && replayState.cutIdx != null) {
      currentChartData = buildReplayView(fullChartData, replayState.cutIdx);
    }
    applyChartRender(false);
    if ((key === "yapiUsdEnabled" || key === "yapiTeyitEnabled") && state.scanEngine === "auto") {
      fetchAndRenderScanner();
    }
  }
}

function setDrawingTool(tool) {
  if (replayState.mode === "picking" && tool !== "crosshair") {
    cancelReplayPickMode();
  }
  if (tool !== "crosshair" && tool !== "ruler" && state.showUserDrawings === false) {
    state.showUserDrawings = true;
    saveState(state);
    syncToolbarUi();
  }
  activeTool = tool;
  draftPoint = null;
  draftPoints = [];
  hoverPoint = null;
  brushDraftPoints = null;
  isBrushing = false;
  lastBrushPx = null;
  hoveredDrawing = null;
  if (tool !== "ruler") finishedRuler = null;
  if (tool !== "crosshair") selectedDrawing = null;
  closeInlineTextInput();

  for (const b of dom.leftRail.querySelectorAll(".rail-btn[data-tool]")) {
    b.classList.toggle("active", b.dataset.tool === tool);
  }

  dom.canvas.classList.toggle("drawing-active", tool !== "crosshair" && tool !== "eraser");
  dom.canvas.classList.toggle("eraser-active", tool === "eraser");

  const hints = {
    trendline: "Trend Çizgisi: Başlangıç ve bitiş noktasına tıklayın (İptal: Esc)",
    hline: "Yatay Çizgi: Fiyat seviyesine tıklayın (İptal: Esc)",
    rect: "Dikdörtgen / Bölge: İki köşeye tıklayın (İptal: Esc)",
    fib: "Fibonacci Düzeltme: Başlangıç (1) ve bitiş (0) noktasına tıklayın (İptal: Esc)",
    longPos: "Alış Pozisyonu (Long): 1. Giriş → 2. Stop → 3. Hedef noktasına tıklayın (İptal: Esc)",
    shortPos: "Satış Pozisyonu (Short): 1. Giriş → 2. Stop → 3. Hedef noktasına tıklayın (İptal: Esc)",
    brush: "Kalem / Fırça: Sol tuşu basılı tutarak serbest çizin (İptal: Esc)",
    text: "Yazı Ekle: Grafikte yazmak istediğiniz yere tıklayın (İptal: Esc)",
    ruler: "Ölçüm Cetveli: İki nokta seçin (İptal: Esc)",
    eraser: "Silgi: Silmek istediğiniz çizimin üzerine tıklayın (Çıkış: Esc)"
  };
  if (hints[tool]) {
    dom.drawHint.textContent = hints[tool];
    dom.drawHint.classList.remove("hidden");
  } else {
    dom.drawHint.classList.add("hidden");
  }

  syncDrawToolbar();
  drawOverlay();
}

function openInlineTextInput(x, y, initialText = "", editId = null, editHlineId = null) {
  const wrapRect = dom.chartWrap.getBoundingClientRect();
  const clampedX = Math.max(10, Math.min(wrapRect.width - 240, x));
  const clampedY = Math.max(10, Math.min(wrapRect.height - 40, y - 16));
  editingTextId = editId;
  editingHlineId = editHlineId;
  dom.textInputBox.placeholder = editHlineId ? "Fiyat seviyesi yazıp Enter'a basın..." : "Notunuzu yazıp Enter'a basın...";
  dom.textInputFloat.style.left = `${clampedX}px`;
  dom.textInputFloat.style.top = `${clampedY}px`;
  dom.textInputBox.value = initialText;
  dom.textInputFloat.classList.remove("hidden");
  setTimeout(() => {
    dom.textInputBox.focus();
    dom.textInputBox.select();
  }, 10);
}

function closeInlineTextInput() {
  dom.textInputFloat.classList.add("hidden");
  dom.textInputBox.value = "";
  pendingTextAnchor = null;
  editingTextId = null;
  editingHlineId = null;
}

function commitInlineTextInput() {
  const val = dom.textInputBox.value.trim();
  const sym = getActiveDrawingKey();
  const drw = getSymbolDrawings(sym);

  if (editingHlineId) {
    const num = parseFloat(val.replace(/[$₺\s]/g, "").replace(",", "."));
    if (Number.isFinite(num) && num > 0) {
      const target = drw.hlines.find((h) => h.id === editingHlineId);
      if (target && !target.locked) {
        pushDrawUndoSnapshot();
        target.price = num;
        saveAllDrawings(drawingsBySymbol);
      }
    }
    closeInlineTextInput();
    drawOverlay();
    return;
  }

  if (editingTextId) {
    if (val) {
      const target = drw.texts.find((t) => t.id === editingTextId);
      if (target && !target.locked && target.text !== val) {
        pushDrawUndoSnapshot();
        target.text = val;
        saveAllDrawings(drawingsBySymbol);
      }
    }
    closeInlineTextInput();
    drawOverlay();
    return;
  }

  if (val && pendingTextAnchor) {
    pushDrawUndoSnapshot();
    const newId = uid("tx");
    drw.texts.push({
      id: newId,
      time: pendingTextAnchor.floorTime || pendingTextAnchor.time,
      frac: pendingTextAnchor.frac || 0,
      price: pendingTextAnchor.price,
      text: val,
      color: state.drawColor,
      width: state.drawWidth,
      lineStyle: "solid",
      locked: false
    });
    saveAllDrawings(drawingsBySymbol);
    closeInlineTextInput();
    setDrawingTool("crosshair");
    selectedDrawing = { type: "texts", id: newId };
    syncDrawToolbar();
    drawOverlay();
    return;
  }
  closeInlineTextInput();
}

function switchSymbol(newSym) {
  const clean = (newSym || "").trim().toUpperCase();
  if (!clean) return;
  exitReplay(false);
  pendingTfViewport = null;
  state.symbol = clean;
  finishedRuler = null;
  draftPoint = null;
  draftPoints = [];
  selectedDrawing = null;
  saveState(state);
  syncToolbarUi();
  closeSymbolModal();
  loadAll(true);
}

// Symbol Search Modal
function renderSymbolModalResults() {
  const q = dom.symbolModalInput.value.trim().toUpperCase();
  const list = [];
  const pushUnique = (sym, tag, desc) => {
    if (!list.some((x) => x.sym === sym)) list.push({ sym, tag, desc });
  };

  if (modalCat === "all" || modalCat === "watchlist") {
    for (const s of state.watchlist) {
      if (!q || s.includes(q)) pushUnique(s, "İzleme", "Özel İzleme Listesi");
    }
  }
  if (modalCat === "all" || modalCat === "indices") {
    for (const s of catalog.indices) {
      if (!q || s.includes(q)) pushUnique(s, "Endeks", "BIST Endeksi");
    }
  }
  if (modalCat === "all" || modalCat === "stocks") {
    for (const s of catalog.stocks) {
      if (!q || s.includes(q)) pushUnique(s, "BIST", "Borsa İstanbul Pay Senedi");
      if (list.length >= 45) break;
    }
  }
  if (q && !list.some((x) => x.sym === q)) {
    list.unshift({ sym: q, tag: "Özel", desc: `"${q}" sembolünü doğrudan aç` });
  }

  modalItems = list.slice(0, 45);
  modalFocusIdx = Math.min(modalFocusIdx, Math.max(0, modalItems.length - 1));

  dom.symbolModalResults.innerHTML = modalItems
    .map((item, idx) => {
      const starred = isWatchlistSymbol(item.sym);
      return `
      <div class="sym-modal-row ${idx === modalFocusIdx ? "focused" : ""}" data-sym="${escAttr(item.sym)}">
        <div class="sym-modal-left">
          <button
            type="button"
            class="star-toggle-btn ${starred ? "starred" : ""}"
            data-star-sym="${escAttr(item.sym)}"
            title="${starred ? "Özel takip listesinden çıkar" : "Özel takip listesine ekle"}"
          >${starred ? "★" : "☆"}</button>
          <span class="sym-modal-ticker">${escHtml(item.sym)}</span>
          <span class="sym-modal-desc">${escHtml(item.desc)}</span>
        </div>
        <span class="sym-modal-badge">${escHtml(item.tag)}</span>
      </div>
    `;
    })
    .join("");
}

function openSymbolModal() {
  dom.symbolModal.classList.remove("hidden");
  dom.symbolModalInput.value = "";
  modalFocusIdx = 0;
  renderSymbolModalResults();
  setTimeout(() => dom.symbolModalInput.focus(), 20);
}

function closeSymbolModal() {
  dom.symbolModal.classList.add("hidden");
}

function populateTfSelects() {
  const html = TF_OPTIONS.map((o) => `<option value="${o.value}">${o.label}</option>`).join("");
  dom.scanTf1.innerHTML = html;
  dom.scanTf2.innerHTML = html;
  dom.scanTf3.innerHTML = html;
}

function openSettingsModal() {
  document.getElementById("cfg-yapiUsdName").value = getIndicatorDisplayName("yapi_usd");
  document.getElementById("cfg-fxSymbol").value = state.fxSymbol;
  document.getElementById("cfg-n1").value = state.n1;
  document.getElementById("cfg-n2").value = state.n2;
  document.getElementById("cfg-n3").value = state.n3;
  document.getElementById("cfg-n4").value = state.n4;
  document.getElementById("cfg-n5").value = state.n5;
  document.getElementById("cfg-paintBars").checked = state.candleColorMode === "signal" && Boolean(state.paintBars);
  document.getElementById("cfg-swing").value = state.swing;
  document.getElementById("cfg-catWindow").value = state.catWindow;
  document.getElementById("cfg-zoneCap").value = state.zoneCap;
  document.getElementById("cfg-obCount").value = state.obCount;
  document.getElementById("cfg-fvgCount").value = state.fvgCount;
  document.getElementById("cfg-ifvgCount").value = state.ifvgCount;
  document.getElementById("cfg-idx").value = state.idx;
  document.getElementById("cfg-qualifiedOnly").checked = state.qualifiedOnly;
  document.getElementById("cfg-stopLen").value = state.stopLen;
  document.getElementById("cfg-stopPct").value = state.stopPct;
  document.getElementById("cfg-capital").value = state.capital;
  document.getElementById("cfg-riskPct").value = state.riskPct;
  document.getElementById("cfg-watchlist").value = state.watchlist.join(", ");
  dom.settingsModal.classList.remove("hidden");
}

function updateAutoRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
  if (state.autoRefresh) {
    autoRefreshTimer = setInterval(() => {
      if (replayState.mode === "off") loadAll(false);
    }, 60_000);
  }
}

function applyVisibleRangeDays(days) {
  if (!chart || !currentChartData?.bars?.length) return;
  const bars = currentChartData.bars;
  if (days === "ALL") {
    chart.timeScale().setVisibleLogicalRange({ from: 0, to: bars.length + 8 });
    return;
  }
  const cutoff = bars[bars.length - 1].time - days * 86400;
  let fromIdx = 0;
  for (let i = bars.length - 1; i >= 0; i--) {
    if (bars[i].time < cutoff) {
      fromIdx = i;
      break;
    }
  }
  chart.timeScale().setVisibleLogicalRange({ from: fromIdx, to: bars.length + 8 });
}

function takeCombinedScreenshot() {
  if (!chart) return;
  try {
    const baseCanvas = chart.takeScreenshot();
    const outCanvas = document.createElement("canvas");
    outCanvas.width = baseCanvas.width;
    outCanvas.height = baseCanvas.height;
    const ctx = outCanvas.getContext("2d");
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.drawImage(dom.canvas, 0, 0, baseCanvas.width, baseCanvas.height);

    const a = document.createElement("a");
    a.download = `${state.symbol}${currentChartData?.convertedToUsd ? "_USD" : ""}_${state.tf}.png`;
    a.href = outCanvas.toDataURL("image/png");
    a.click();
  } catch (err) {
    console.error("Screenshot failed:", err);
  }
}

function togglePineDrawer(forceOpen = null) {
  const isHidden = dom.pineDrawer.classList.contains("hidden");
  const open = forceOpen != null ? forceOpen : isHidden;
  dom.pineDrawer.classList.toggle("hidden", !open);
  syncToolbarUi();
  if (open) loadActiveScriptIntoEditor();
  setTimeout(resizeAllCharts, 20);
}

function startClock() {
  const tick = () => {
    dom.istanbulClock.textContent =
      new Date().toLocaleTimeString("tr-TR", {
        timeZone: "Europe/Istanbul",
        hour12: false
      }) + " (UTC+3)";
  };
  tick();
  setInterval(tick, 1000);
}

function bindEvents() {
  // Symbol search modal & topbar star button
  dom.symbolTrigger.addEventListener("click", openSymbolModal);
  dom.symbolStarBtn?.addEventListener("click", () => toggleWatchlistSymbol(state.symbol));
  dom.symbolModalClose.addEventListener("click", closeSymbolModal);
  dom.symbolModal.addEventListener("click", (e) => {
    if (e.target === dom.symbolModal) closeSymbolModal();
  });

  dom.symbolModalInput.addEventListener("input", () => {
    modalFocusIdx = 0;
    renderSymbolModalResults();
  });

  dom.symbolModalInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSymbolModal();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      modalFocusIdx = Math.min(modalItems.length - 1, modalFocusIdx + 1);
      renderSymbolModalResults();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      modalFocusIdx = Math.max(0, modalFocusIdx - 1);
      renderSymbolModalResults();
    } else if (e.key === "Enter") {
      const target = modalItems[modalFocusIdx]?.sym || dom.symbolModalInput.value;
      switchSymbol(target);
    }
  });

  dom.symbolModalTabs.addEventListener("click", (e) => {
    const tab = e.target.closest(".sym-tab");
    if (!tab) return;
    modalCat = tab.dataset.cat;
    for (const t of dom.symbolModalTabs.querySelectorAll(".sym-tab")) {
      t.classList.toggle("active", t === tab);
    }
    modalFocusIdx = 0;
    renderSymbolModalResults();
  });

  dom.symbolModalResults.addEventListener("click", (e) => {
    const starBtn = e.target.closest(".star-toggle-btn");
    if (starBtn?.dataset.starSym) {
      e.stopPropagation();
      toggleWatchlistSymbol(starBtn.dataset.starSym);
      return;
    }
    const row = e.target.closest(".sym-modal-row");
    if (row?.dataset.sym) switchSymbol(row.dataset.sym);
  });

  // Chart currency (TRY / USD) switcher
  dom.chartCurrencyGroup?.addEventListener("click", (e) => {
    const btn = e.target.closest(".tv-curr-btn");
    if (!btn) return;
    const nextCurr = btn.dataset.curr === "USD" ? "USD" : "TRY";
    if (nextCurr === (state.chartCurrency || "TRY")) return;
    state.chartCurrency = nextCurr;
    selectedDrawing = null;
    hoveredDrawing = null;
    draftPoint = null;
    draftPoints = [];
    finishedRuler = null;
    closeInlineTextInput();
    saveState(state);
    syncToolbarUi();
    loadAll(false);
  });

  // Timeframe buttons
  dom.tfGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".tv-tf-btn");
    if (!btn || btn.dataset.tf === state.tf) return;
    const curRange = chart?.timeScale().getVisibleLogicalRange();
    const oldBars = currentChartData?.bars;
    if (curRange && oldBars?.length) {
      const span = Math.max(12, curRange.to - curRange.from);
      const lastIdx = oldBars.length - 1;
      const atLiveEdge = curRange.to >= lastIdx - 3;
      const rightPad = Math.max(4, Math.min(span * 0.8, curRange.to - lastIdx));
      const midLogical = (curRange.from + curRange.to) / 2;
      const centerTime = logicalToTimestamp(midLogical);
      pendingTfViewport = { span, rightPad, atLiveEdge, centerTime };
    }
    state.tf = btn.dataset.tf;
    saveState(state);
    syncToolbarUi();
    loadAll(false);
  });

  // Chart type switcher
  dom.chartTypeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".tv-ct-btn");
    if (!btn) return;
    state.chartType = btn.dataset.ctype;
    saveState(state);
    syncToolbarUi();
    applyChartRender(false);
  });

  // Indicators popover
  dom.indicatorsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dom.themePopover.classList.add("hidden");
    renderIndicatorsMenu();
    dom.indicatorsMenu.classList.toggle("hidden");
  });

  dom.indicatorsList.addEventListener("click", (e) => {
    const row = e.target.closest(".ind-row");
    if (!row) return;
    toggleLayerKey(row.dataset.toggle);
  });

  dom.quickPineList?.addEventListener("click", (e) => {
    const row = e.target.closest(".quick-pine-row");
    if (!row || typeof PineRuntime === "undefined") return;
    const tpl = PineRuntime.PINE_TEMPLATES.find((t) => t.id === row.dataset.tplId);
    if (!tpl) return;
    try {
      const testBars = currentChartData?.bars || [];
      const res = PineRuntime.runPineScript(tpl.code, testBars);
      const newId = uid("pine");
      customScripts.push({
        id: newId,
        templateId: tpl.id,
        name: res.title || tpl.name,
        code: tpl.code,
        enabled: true,
        overlay: res.overlay,
        inputOverrides: {},
        plotOverrides: {}
      });
      activeEditScriptId = newId;
      savePineScripts(customScripts);
      renderPineChips();
      renderIndicatorsMenu();
      runAllCustomScripts();
    } catch (err) {
      console.error("Quick Pine template error:", err);
    }
    dom.indicatorsMenu.classList.add("hidden");
  });

  dom.popoverOpenPineBtn?.addEventListener("click", () => {
    dom.indicatorsMenu.classList.add("hidden");
    togglePineDrawer(true);
  });

  // Top-left & oscillator legend delegated actions
  const handleLegendClick = (e) => {
    const btn = e.target.closest("[data-ind-action]");
    if (!btn) return;
    e.stopPropagation();
    handleIndicatorLegendAction(btn.dataset.indAction, btn.dataset.indId);
  };
  const handleLegendDblClick = (e) => {
    const lbl = e.target.closest("[data-ind-rename]");
    if (!lbl) return;
    e.stopPropagation();
    openRenameIndicatorModal(lbl.dataset.indRename);
  };
  dom.legendRow2.addEventListener("click", handleLegendClick);
  dom.legendRowCustom.addEventListener("click", handleLegendClick);
  dom.oscLegend.addEventListener("click", handleLegendClick);
  dom.legendRow2.addEventListener("dblclick", handleLegendDblClick);
  dom.legendRowCustom.addEventListener("dblclick", handleLegendDblClick);
  dom.oscLegend.addEventListener("dblclick", handleLegendDblClick);

  // Dynamic Custom Indicator Settings Modal
  const closeIndSettingsModal = () => {
    dom.indSettingsModal.classList.add("hidden");
  };
  dom.indSetClose.addEventListener("click", closeIndSettingsModal);
  dom.indSetDoneBtn.addEventListener("click", closeIndSettingsModal);
  dom.indSettingsModal.addEventListener("click", (e) => {
    if (e.target === dom.indSettingsModal) closeIndSettingsModal();
  });
  const onCustomNameEdit = (e) => {
    if (!editingCustomSettingsId) return;
    applyIndicatorRename(editingCustomSettingsId, e.target.value);
  };
  dom.indSetNameInput?.addEventListener("input", onCustomNameEdit);
  dom.indSetNameInput?.addEventListener("change", onCustomNameEdit);

  // Yapı Teyit (Fisher + Bulut) Settings Modal
  const closeTeyitSettingsModal = () => {
    dom.teyitSettingsModal.classList.add("hidden");
  };
  dom.teyitSetClose.addEventListener("click", closeTeyitSettingsModal);
  dom.teyitSettingsModal.addEventListener("click", (e) => {
    if (e.target === dom.teyitSettingsModal) closeTeyitSettingsModal();
  });
  dom.teyitSetReset.addEventListener("click", () => {
    const needReload =
      state.teyitConfirmMode !== DEFAULT_STATE.teyitConfirmMode ||
      state.teyitFisherLen !== DEFAULT_STATE.teyitFisherLen;
    state.yapiTeyitName = DEFAULT_STATE.yapiTeyitName;
    state.teyitConfirmMode = DEFAULT_STATE.teyitConfirmMode;
    state.teyitFisherLen = DEFAULT_STATE.teyitFisherLen;
    state.teyitDrawCloud = DEFAULT_STATE.teyitDrawCloud;
    state.teyitShowSignals = DEFAULT_STATE.teyitShowSignals;
    state.teyitPaintBars = DEFAULT_STATE.teyitPaintBars;
    if (!state.teyitPaintBars && !state.paintBars) state.candleColorMode = "ohlc";
    state.teyitShowPlan = DEFAULT_STATE.teyitShowPlan;
    state.teyitShowPanel = DEFAULT_STATE.teyitShowPanel;
    saveState(state);
    syncToolbarUi();
    openTeyitSettingsModal();
    if (needReload) loadAll(false);
    else {
      applyChartRender(false);
      if (state.scanEngine === "auto") fetchAndRenderScanner();
    }
  });
  dom.teyitSetSave.addEventListener("click", () => {
    const nextMode = document.getElementById("teyit-cfg-confirmMode").value || "Dengeli";
    const nextFisher = Math.max(2, Math.min(100, Math.round(Number(document.getElementById("teyit-cfg-fisherLen").value) || 10)));
    const needReload = nextMode !== state.teyitConfirmMode || nextFisher !== state.teyitFisherLen;

    state.yapiTeyitName = document.getElementById("teyit-cfg-name").value.trim() || DEFAULT_STATE.yapiTeyitName;
    state.teyitConfirmMode = nextMode;
    state.teyitFisherLen = nextFisher;
    state.teyitDrawCloud = document.getElementById("teyit-cfg-drawCloud").checked;
    state.teyitShowSignals = document.getElementById("teyit-cfg-showSignals").checked;
    state.teyitPaintBars = document.getElementById("teyit-cfg-paintBars").checked;
    if (state.teyitPaintBars) state.candleColorMode = "signal";
    else if (!state.paintBars) state.candleColorMode = "ohlc";
    state.teyitShowPlan = document.getElementById("teyit-cfg-showPlan").checked;
    state.teyitShowPanel = document.getElementById("teyit-cfg-showPanel").checked;

    saveState(state);
    closeTeyitSettingsModal();
    syncToolbarUi();
    if (needReload) {
      loadAll(false);
    } else {
      if (replayState.mode === "active" && fullChartData && replayState.cutIdx != null) {
        currentChartData = buildReplayView(fullChartData, replayState.cutIdx);
      }
      applyChartRender(false);
      if (state.scanEngine === "auto") fetchAndRenderScanner();
    }
  });

  // Indicator Rename Modal
  const closeRenameModal = () => {
    dom.renameIndModal.classList.add("hidden");
    renamingIndicatorId = null;
  };
  dom.renameIndClose.addEventListener("click", closeRenameModal);
  dom.renameIndCancel.addEventListener("click", closeRenameModal);
  dom.renameIndModal.addEventListener("click", (e) => {
    if (e.target === dom.renameIndModal) closeRenameModal();
  });
  dom.renameIndSave.addEventListener("click", () => {
    if (renamingIndicatorId) applyIndicatorRename(renamingIndicatorId, dom.renameIndInput.value);
    closeRenameModal();
  });
  dom.renameIndDefault.addEventListener("click", () => {
    if (renamingIndicatorId) applyIndicatorRename(renamingIndicatorId, "");
    closeRenameModal();
  });
  dom.renameIndInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (renamingIndicatorId) applyIndicatorRename(renamingIndicatorId, dom.renameIndInput.value);
      closeRenameModal();
    }
  });
  dom.indSetCodeBtn.addEventListener("click", () => {
    if (editingCustomSettingsId) activeEditScriptId = editingCustomSettingsId;
    closeIndSettingsModal();
    togglePineDrawer(true);
  });
  dom.indSetResetBtn.addEventListener("click", () => {
    const script = customScripts.find((s) => s.id === editingCustomSettingsId);
    if (!script) return;
    script.inputOverrides = {};
    script.plotOverrides = {};
    savePineScripts(customScripts);
    runAllCustomScripts();
    renderCustomSettingsModal();
    if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
  });

  const onCustomInputEdit = (e) => {
    const el = e.target.closest("[data-inp-key]");
    if (!el) return;
    const script = customScripts.find((s) => s.id === editingCustomSettingsId);
    if (!script) return;
    const key = el.dataset.inpKey;
    const kind = el.dataset.inpKind;
    let val;
    if (kind === "bool") {
      val = Boolean(el.checked);
      const lbl = el.parentElement?.querySelector("span");
      if (lbl) lbl.textContent = val ? "Açık" : "Kapalı";
    } else if (kind === "int") {
      if (e.type === "input" && (el.value === "" || el.value === "-")) return;
      const n = parseInt(el.value, 10);
      if (!Number.isFinite(n)) return;
      val = n;
    } else if (kind === "float") {
      if (e.type === "input" && (el.value === "" || el.value === "-" || el.value.endsWith("."))) return;
      const n = parseFloat(el.value);
      if (!Number.isFinite(n)) return;
      val = n;
    } else {
      val = el.value;
    }
    script.inputOverrides = script.inputOverrides || {};
    script.inputOverrides[key] = val;
    savePineScripts(customScripts);
    runAllCustomScripts();
    if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
  };
  dom.indSetInputsList.addEventListener("input", onCustomInputEdit);
  dom.indSetInputsList.addEventListener("change", onCustomInputEdit);

  const onCustomStyleEdit = (e) => {
    const el = e.target.closest("[data-plot-key]");
    if (!el) return;
    const script = customScripts.find((s) => s.id === editingCustomSettingsId);
    if (!script) return;
    const plotKey = el.dataset.plotKey;
    script.plotOverrides = script.plotOverrides || {};
    const cur = script.plotOverrides[plotKey] || {};
    if (el.classList.contains("ind-plot-vis")) cur.visible = Boolean(el.checked);
    else if (el.classList.contains("ind-plot-color")) cur.color = el.value;
    else if (el.classList.contains("ind-plot-width")) cur.linewidth = Number(el.value) || 2;
    script.plotOverrides[plotKey] = cur;
    savePineScripts(customScripts);
    runAllCustomScripts();
  };
  dom.indSetStyleList.addEventListener("input", onCustomStyleEdit);
  dom.indSetStyleList.addEventListener("change", onCustomStyleEdit);

  // Theme / Colors popover
  dom.themeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dom.indicatorsMenu.classList.add("hidden");
    dom.themePopover.classList.toggle("hidden");
  });

  dom.themePopover.addEventListener("click", (e) => {
    e.stopPropagation();
    const cmodeBtn = e.target.closest(".cmode-btn");
    if (cmodeBtn) {
      const nextMode = cmodeBtn.dataset.cmode === "signal" ? "signal" : "ohlc";
      state.candleColorMode = nextMode;
      state.paintBars = nextMode === "signal";
      state.teyitPaintBars = nextMode === "signal";
      saveState(state);
      syncToolbarUi();
      applyChartRender(false);
      return;
    }
    const presetBtn = e.target.closest(".preset-btn");
    if (presetBtn) {
      const p = THEME_PRESETS[presetBtn.dataset.preset];
      if (p) {
        Object.assign(state, p);
        saveState(state);
        syncToolbarUi();
        applyChartRender(false);
      }
    }
  });

  for (const key of Object.keys(DEFAULT_THEME)) {
    const inp = document.getElementById(`clr-${key}`);
    if (inp) {
      inp.addEventListener("input", (e) => {
        state[key] = e.target.value;
        saveState(state);
        applyChartRender(false);
      });
    }
  }

  dom.themeResetBtn.addEventListener("click", () => {
    Object.assign(state, DEFAULT_THEME);
    state.candleColorMode = "ohlc";
    state.paintBars = false;
    state.teyitPaintBars = false;
    saveState(state);
    syncToolbarUi();
    applyChartRender(false);
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".tv-dropdown-wrap")) {
      dom.indicatorsMenu.classList.add("hidden");
      dom.themePopover.classList.add("hidden");
    }
  });

  // USD/TL pill
  dom.usdPillBtn.addEventListener("click", () => toggleLayerKey("useUsd"));

  // Topbar right controls
  dom.refreshBtn.addEventListener("click", () => loadAll(false));
  dom.autoRefreshBtn.addEventListener("click", () => {
    state.autoRefresh = !state.autoRefresh;
    saveState(state);
    syncToolbarUi();
    updateAutoRefresh();
  });
  dom.settingsBtn.addEventListener("click", openSettingsModal);
  dom.screenshotBtn.addEventListener("click", takeCombinedScreenshot);

  dom.toggleSidebarBtn.addEventListener("click", () => {
    state.showSidebar = !state.showSidebar;
    saveState(state);
    syncToolbarUi();
    setTimeout(resizeAllCharts, 20);
    if (state.showSidebar && !currentScannerData) {
      fetchAndRenderScanner();
    }
  });

  dom.pineToggleBtn.addEventListener("click", () => togglePineDrawer());
  dom.bottomPineBtn.addEventListener("click", () => togglePineDrawer());
  dom.pineCloseBtn.addEventListener("click", () => togglePineDrawer(false));

  // Replay & Backtest triggers
  dom.replayBtn.addEventListener("click", () => {
    if (replayState.mode === "picking") {
      cancelReplayPickMode();
    } else {
      enterReplayPickMode();
    }
  });
  dom.replayRepickBtn.addEventListener("click", enterReplayPickMode);
  dom.replayPrevBtn.addEventListener("click", () => stepReplay(-1));
  dom.replayNextBtn.addEventListener("click", () => stepReplay(1));
  dom.replayPlayBtn.addEventListener("click", toggleReplayPlay);
  dom.replaySpeed.addEventListener("change", () => {
    replayState.speed = Number(dom.replaySpeed.value) || 1;
    if (replayState.playing) {
      if (replayState.timer) {
        clearTimeout(replayState.timer);
        replayState.timer = null;
      }
      scheduleNextReplayTick();
    }
  });
  dom.replayExitBtn.addEventListener("click", () => exitReplay(true));

  dom.backtestBtn.addEventListener("click", () => openBacktestModal(null));
  dom.bottomBacktestBtn.addEventListener("click", () => openBacktestModal(null));
  dom.btClose.addEventListener("click", () => dom.backtestModal.classList.add("hidden"));
  dom.backtestModal.addEventListener("click", (e) => {
    if (e.target === dom.backtestModal) dom.backtestModal.classList.add("hidden");
  });
  dom.btIndicatorTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".bt-ind-btn");
    if (!btn) return;
    activeBacktestSource = btn.dataset.indId;
    renderBacktestModal();
  });
  dom.btModeTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".bt-mode-btn");
    if (!btn) return;
    activeBacktestMode = btn.dataset.mode;
    renderBacktestModal();
  });
  dom.btTradesTbody.addEventListener("click", (e) => {
    const row = e.target.closest(".bt-trade-row");
    if (!row || !chart) return;
    const entryIdx = Number(row.dataset.entry);
    const exitIdx = Number(row.dataset.exit);
    dom.backtestModal.classList.add("hidden");
    if (replayState.mode !== "off") exitReplay(true);
    const total = currentChartData?.bars?.length || 0;
    if (Number.isFinite(entryIdx) && total > 0) {
      chart.timeScale().setVisibleLogicalRange({
        from: Math.max(0, entryIdx - 12),
        to: Math.min(total + 6, Math.max(entryIdx, exitIdx) + 18)
      });
    }
  });

  // Left drawing rail
  dom.leftRail.addEventListener("click", (e) => {
    const toolBtn = e.target.closest(".rail-btn[data-tool]");
    if (toolBtn) {
      setDrawingTool(toolBtn.dataset.tool);
      return;
    }
    const quickBtn = e.target.closest(".rail-quick[data-toggle]");
    if (quickBtn) {
      toggleLayerKey(quickBtn.dataset.toggle);
    }
  });

  dom.toggleDrawingsBtn?.addEventListener("click", toggleUserDrawingsVisibility);

  dom.clearDrawingsBtn.addEventListener("click", () => {
    const sym = getActiveDrawingKey();
    const displaySym = currentChartData?.symbol || state.symbol;
    const label = currentChartData?.convertedToUsd ? `${displaySym} ($ USD)` : displaySym;
    const cnt = countSymbolDrawings(sym);
    if (cnt === 0) return;
    const confirmed = window.confirm(
      `${label} üzerindeki ${cnt} çizimin tamamı silinsin mi?\n\n(Sadece gizlemek için göz ikonunu kullanabilirsiniz; silinen çizimler Ctrl+Z ile geri alınabilir.)`
    );
    if (!confirmed) return;
    pushDrawUndoSnapshot();
    drawingsBySymbol[sym] = { trendlines: [], hlines: [], rects: [], fibs: [], positions: [], brushes: [], texts: [] };
    saveAllDrawings(drawingsBySymbol);
    finishedRuler = null;
    draftPoint = null;
    draftPoints = [];
    selectedDrawing = null;
    syncDrawToolbar();
    drawOverlay();
  });

  if (dom.magnetBtn) {
    dom.magnetBtn.addEventListener("click", () => {
      state.magnetMode = !state.magnetMode;
      saveState(state);
      syncDrawToolbar();
    });
  }

  if (dom.undoDrawBtn) {
    dom.undoDrawBtn.addEventListener("click", undoDrawing);
  }

  dom.fitViewBtn.addEventListener("click", () => {
    if (!chart || !currentChartData?.bars?.length) return;
    state.autoScale = true;
    saveState(state);
    syncToolbarUi();
    chart.priceScale("right").applyOptions({ autoScale: true });
    const n = currentChartData.bars.length;
    isSyncingRange = true;
    try {
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 180), to: n + 18 });
    } finally {
      isSyncingRange = false;
    }
    scheduleOverlayFallbackSync();
  });

  // Floating draw toolbar (color, width, style, edit, clone, lock, delete)
  dom.drawSwatches.addEventListener("click", (e) => {
    const sw = e.target.closest(".swatch");
    if (!sw) return;
    const col = sw.dataset.color;
    const selObj = getDrawingObject(selectedDrawing);
    if (selObj) {
      pushDrawUndoSnapshot();
      selObj.color = col;
      saveAllDrawings(drawingsBySymbol);
    } else {
      state.drawColor = col;
      saveState(state);
    }
    syncDrawToolbar();
    drawOverlay();
  });

  dom.drawWidths.addEventListener("click", (e) => {
    const wb = e.target.closest(".width-btn");
    if (!wb) return;
    const w = Number(wb.dataset.width);
    const selObj = getDrawingObject(selectedDrawing);
    if (selObj) {
      pushDrawUndoSnapshot();
      selObj.width = w;
      saveAllDrawings(drawingsBySymbol);
    } else {
      state.drawWidth = w;
      saveState(state);
    }
    syncDrawToolbar();
    drawOverlay();
  });

  if (dom.drawStyles) {
    dom.drawStyles.addEventListener("click", (e) => {
      const sb = e.target.closest(".style-btn");
      if (!sb) return;
      const st = sb.dataset.style || "solid";
      const selObj = getDrawingObject(selectedDrawing);
      if (selObj) {
        pushDrawUndoSnapshot();
        selObj.lineStyle = st;
        saveAllDrawings(drawingsBySymbol);
      } else {
        state.drawLineStyle = st;
        saveState(state);
      }
      syncDrawToolbar();
      drawOverlay();
    });
  }

  if (dom.cloneSelectedBtn) {
    dom.cloneSelectedBtn.addEventListener("click", cloneSelectedDrawing);
  }

  if (dom.lockSelectedBtn) {
    dom.lockSelectedBtn.addEventListener("click", () => {
      const selObj = getDrawingObject(selectedDrawing);
      if (!selObj) return;
      pushDrawUndoSnapshot();
      selObj.locked = !selObj.locked;
      saveAllDrawings(drawingsBySymbol);
      syncDrawToolbar();
      drawOverlay();
    });
  }

  dom.deleteSelectedBtn.addEventListener("click", () => {
    if (selectedDrawing) deleteDrawing(selectedDrawing);
  });

  dom.editSelectedBtn.addEventListener("click", () => {
    if (!selectedDrawing || selectedDrawing.type !== "texts") return;
    const tx = getDrawingObject(selectedDrawing);
    const series = activeMainSeries();
    if (!tx || !series) return;
    const x = timeToX(tx.time, tx.frac || 0) ?? 120;
    const y = series.priceToCoordinate(tx.price) ?? 120;
    openInlineTextInput(x, y, tx.text, tx.id);
  });

  // Inline text / price box events
  dom.textInputBox.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitInlineTextInput();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeInlineTextInput();
    }
  });
  dom.textInputBox.addEventListener("blur", () => {
    setTimeout(() => {
      if (!dom.textInputFloat.classList.contains("hidden")) {
        commitInlineTextInput();
      }
    }, 100);
  });

  // Capture-phase direct manipulation: select, resize handles, or drag-move drawings in crosshair mode
  dom.chartEl.addEventListener("mousedown", (e) => {
    if (activeTool !== "crosshair" || replayState.mode === "picking" || e.button !== 0) {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      return;
    }
    const ctxInfo = getDrawingPixelCoords();
    const rect = dom.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (ctxInfo && mx >= 0 && mx <= ctxInfo.paneW && my >= 0 && my <= ctxInfo.paneH) {
      const hHit = hitTestHandle(mx, my);
      if (hHit) {
        const obj = getDrawingObject(selectedDrawing);
        const startPt = pointFromCoords(mx, my);
        if (obj && !obj.locked && startPt) {
          e.stopImmediatePropagation();
          e.preventDefault();
          dragState = {
            ref: { ...selectedDrawing },
            handle: hHit.handle,
            startPt,
            startLogical: xToFloatLogical(mx) ?? startPt.logical,
            startX: mx,
            startY: my,
            origSnapshot: JSON.parse(JSON.stringify(obj)),
            moved: false,
            snapshotPushed: false
          };
          dom.chartEl.style.cursor = hHit.cursor;
          return;
        }
      }

      const dHit = hitTestDrawing(mx, my);
      if (dHit) {
        selectedDrawing = dHit;
        syncDrawToolbar();
        drawOverlay();
        const obj = getDrawingObject(dHit);
        const startPt = pointFromCoords(mx, my);
        if (obj && !obj.locked && startPt) {
          e.stopImmediatePropagation();
          e.preventDefault();
          dragState = {
            ref: { ...dHit },
            handle: "body",
            startPt,
            startLogical: xToFloatLogical(mx) ?? startPt.logical,
            startX: mx,
            startY: my,
            origSnapshot: JSON.parse(JSON.stringify(obj)),
            moved: false,
            snapshotPushed: false
          };
          dom.chartEl.style.cursor = "grabbing";
          return;
        }
        pointerDownPos = null;
        return;
      }
    }

    pointerDownPos = { x: e.clientX, y: e.clientY };
  }, { capture: true });

  dom.chartEl.addEventListener("mousemove", (e) => {
    if (activeTool !== "crosshair" || dragState || replayState.mode === "picking") {
      if (dom.chartEl.style.cursor && !dragState) dom.chartEl.style.cursor = "";
      return;
    }
    const ctxInfo = getDrawingPixelCoords();
    const rect = dom.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    if (!ctxInfo || mx < 0 || mx > ctxInfo.paneW || my < 0 || my > ctxInfo.paneH) {
      dom.chartEl.style.cursor = "";
      return;
    }
    const hHit = hitTestHandle(mx, my);
    if (hHit) {
      dom.chartEl.style.cursor = hHit.cursor;
      return;
    }
    const dHit = hitTestDrawing(mx, my);
    if (dHit) {
      const obj = getDrawingObject(dHit);
      dom.chartEl.style.cursor = obj?.locked ? "default" : "move";
      return;
    }
    dom.chartEl.style.cursor = "";
  });

  dom.chartEl.addEventListener("dblclick", (e) => {
    if (activeTool !== "crosshair" || replayState.mode === "picking") return;
    const rect = dom.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = hitTestDrawing(mx, my);
    if (!hit) return;
    const obj = getDrawingObject(hit);
    if (!obj || obj.locked) return;
    const series = activeMainSeries();
    if (!series) return;
    selectedDrawing = hit;
    syncDrawToolbar();
    if (hit.type === "texts") {
      const x = timeToX(obj.time, obj.frac || 0) ?? mx;
      const y = series.priceToCoordinate(obj.price) ?? my;
      openInlineTextInput(x, y, obj.text, obj.id);
    } else if (hit.type === "hlines") {
      const y = series.priceToCoordinate(obj.price) ?? my;
      openInlineTextInput(Math.max(40, mx - 80), y, fmtPricePlain(obj.price), null, obj.id);
    }
  });

  window.addEventListener("mousemove", (evt) => {
    if (!dragState) return;
    shiftKeyDown = Boolean(evt.shiftKey);
    ctrlKeyDown = Boolean(evt.ctrlKey);
    const rect = dom.canvas.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const my = evt.clientY - rect.top;
    const dist = Math.hypot(mx - dragState.startX, my - dragState.startY);
    if (!dragState.moved && dist < 2) return;
    dragState.moved = true;

    if (!dragState.snapshotPushed) {
      pushDrawUndoSnapshot();
      dragState.snapshotPushed = true;
    }

    const obj = getDrawingObject(dragState.ref);
    const series = activeMainSeries();
    if (!obj || !series) return;

    const metrics = getChartPaneMetrics();
    const clampedMy = metrics ? Math.max(1, Math.min(metrics.paneH - 1, my)) : my;
    const rawPt = pointFromCoords(mx, clampedMy);
    if (!rawPt) return;
    const isHandleSnap = dragState.handle !== "body";
    const pt = isHandleSnap ? applyMagnetSnap(rawPt, Boolean(evt.ctrlKey)) : rawPt;
    const orig = dragState.origSnapshot;
    const startPt = dragState.startPt;
    const logicalNow = xToFloatLogical(mx) ?? pt.logical;
    const logicalStart = dragState.startLogical ?? startPt.logical;
    const rawBarDelta = logicalNow - logicalStart;
    activeSnapBadge = null;

    if (dragState.handle === "body") {
      let useBars = true;
      let usePrice = true;
      if (evt.shiftKey && dragState.ref.type !== "hlines") {
        if (Math.abs(mx - dragState.startX) >= Math.abs(my - dragState.startY)) {
          usePrice = false;
          activeSnapBadge = { text: "Yatay Taşıma", x: mx, y: my };
        } else {
          useBars = false;
          activeSnapBadge = { text: "Dikey Taşıma", x: mx, y: my };
        }
      }
      const pTarget = usePrice ? pt.price : startPt.price;
      const bDeltaRaw = useBars ? rawBarDelta : 0;

      if (dragState.ref.type === "hlines") {
        obj.price = shiftPriceByDrag(orig.price, startPt.price, pt.price);
      } else if (dragState.ref.type === "trendlines" || dragState.ref.type === "rects" || dragState.ref.type === "fibs") {
        const d = useBars ? computeClampedBarDelta([orig.p1.time, orig.p2.time], bDeltaRaw, true) : 0;
        obj.p1.time = shiftTimeByBars(orig.p1.time, d);
        obj.p2.time = shiftTimeByBars(orig.p2.time, d);
        obj.p1.price = shiftPriceByDrag(orig.p1.price, startPt.price, pTarget);
        obj.p2.price = shiftPriceByDrag(orig.p2.price, startPt.price, pTarget);
      } else if (dragState.ref.type === "positions") {
        const d = useBars ? computeClampedBarDelta([orig.time1, orig.time2], bDeltaRaw, true) : 0;
        obj.time1 = shiftTimeByBars(orig.time1, d);
        obj.time2 = shiftTimeByBars(orig.time2, d);
        obj.entry = shiftPriceByDrag(orig.entry, startPt.price, pTarget);
        obj.stop = shiftPriceByDrag(orig.stop, startPt.price, pTarget);
        obj.target = shiftPriceByDrag(orig.target, startPt.price, pTarget);
      } else if (dragState.ref.type === "texts") {
        const d = useBars ? computeClampedBarDelta([orig.time], bDeltaRaw, false) : 0;
        obj.time = shiftTimeByFloatBars(orig.time, orig.frac || 0, d);
        obj.frac = 0;
        obj.price = shiftPriceByDrag(orig.price, startPt.price, pTarget);
      } else if (dragState.ref.type === "brushes" && orig.points?.length) {
        const d = useBars ? computeClampedBarDelta(orig.points.map((p) => p.time), bDeltaRaw, false) : 0;
        obj.points = orig.points.map((p) => ({
          ...p,
          time: shiftTimeByFloatBars(p.time, p.frac || 0, d),
          frac: 0,
          price: shiftPriceByDrag(p.price, startPt.price, pTarget)
        }));
      }
      hoverPoint = isHandleSnap ? pt : null;
      requestOverlayDraw();
      return;
    }

    // Endpoint / Edge / Corner handle dragging
    if (dragState.ref.type === "hlines") {
      obj.price = pt.price;
    } else if (dragState.ref.type === "trendlines" || dragState.ref.type === "fibs") {
      const anchor = dragState.handle === "p1" ? orig.p2 : orig.p1;
      const eff = evt.shiftKey ? applyShiftSnap(anchor, pt, series, "line") : pt;
      if (eff.snapLabel) activeSnapBadge = { text: eff.snapLabel, x: mx, y: my };
      const targetKey = dragState.handle === "p1" ? "p1" : "p2";
      obj[targetKey].time = eff.time;
      obj[targetKey].price = eff.price;
    } else if (dragState.ref.type === "rects") {
      const h = dragState.handle;
      if (h === "p1" || h === "p2" || h === "p1x_p2y" || h === "p2x_p1y") {
        const anchorTime = (h === "p1" || h === "p1x_p2y") ? orig.p2.time : orig.p1.time;
        const anchorPrice = (h === "p1" || h === "p2x_p1y") ? orig.p2.price : orig.p1.price;
        const eff = evt.shiftKey ? applyShiftSnap({ time: anchorTime, price: anchorPrice }, pt, series, "rect") : pt;
        if (eff.snapLabel) activeSnapBadge = { text: eff.snapLabel, x: mx, y: my };
        if (h === "p1") { obj.p1.time = eff.time; obj.p1.price = eff.price; }
        else if (h === "p2") { obj.p2.time = eff.time; obj.p2.price = eff.price; }
        else if (h === "p1x_p2y") { obj.p1.time = eff.time; obj.p2.price = eff.price; }
        else { obj.p2.time = eff.time; obj.p1.price = eff.price; }
      } else if (h === "edge_p1x") { obj.p1.time = pt.time; }
      else if (h === "edge_p2x") { obj.p2.time = pt.time; }
      else if (h === "edge_p1y") { obj.p1.price = pt.price; }
      else if (h === "edge_p2y") { obj.p2.price = pt.price; }
    } else if (dragState.ref.type === "positions") {
      const gap = Math.max(0.0002, obj.entry * 0.001);
      if (dragState.handle === "target") {
        obj.target = obj.side === "long" ? Math.max(obj.entry + gap, pt.price) : Math.min(obj.entry - gap, pt.price);
      } else if (dragState.handle === "stop") {
        obj.stop = obj.side === "long" ? Math.min(obj.entry - gap, pt.price) : Math.max(obj.entry + gap, pt.price);
      } else if (dragState.handle === "entry") {
        const lo = obj.side === "long" ? obj.stop + gap : obj.target + gap;
        const hi = obj.side === "long" ? obj.target - gap : obj.stop - gap;
        obj.entry = Math.max(lo, Math.min(hi, pt.price));
      } else if (dragState.handle === "rightEdge") {
        const leftTime = Math.min(orig.time1, orig.time2 ?? orig.time1);
        obj.time1 = leftTime;
        obj.time2 = pt.time >= leftTime ? pt.time : leftTime;
      }
    }

    hoverPoint = pt;
    requestOverlayDraw();
  });

  window.addEventListener("mouseup", () => {
    if (!dragState) return;
    if (dragState.moved) {
      saveAllDrawings(drawingsBySymbol);
    }
    dragState = null;
    activeSnapBadge = null;
    hoverPoint = null;
    dom.chartEl.style.cursor = "";
    justFinishedDrag = true;
    setTimeout(() => { justFinishedDrag = false; }, 0);
    syncDrawToolbar();
    drawOverlay();
  });

  dom.chartEl.addEventListener("mouseup", (e) => {
    if (activeTool !== "crosshair" || !pointerDownPos || justFinishedDrag) {
      pointerDownPos = null;
      return;
    }
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (moved >= 5) return;
    const rect = dom.canvas.getBoundingClientRect();
    const hit = hitTestDrawing(e.clientX - rect.left, e.clientY - rect.top);
    selectedDrawing = hit;
    syncDrawToolbar();
    drawOverlay();
  });

  dom.chartEl.addEventListener("mouseup", () => {
    syncLiveAutoScaleUi();
  });
  dom.chartEl.addEventListener("wheel", () => {
    if (autoScaleSyncTimer) clearTimeout(autoScaleSyncTimer);
    autoScaleSyncTimer = setTimeout(syncLiveAutoScaleUi, 80);
  }, { passive: true });

  // Interactive canvas drawing & eraser mouse events
  dom.canvas.addEventListener("mousedown", (evt) => {
    if (activeTool !== "brush") return;
    const metrics = getChartPaneMetrics();
    const rect = dom.canvas.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const my = evt.clientY - rect.top;
    if (!metrics || mx < 0 || mx > metrics.paneW || my < 0 || my > metrics.paneH) return;
    const pt = pointFromCoords(mx, my);
    if (!pt) return;
    isBrushing = true;
    lastBrushPx = { x: mx, y: my };
    brushDraftPoints = [{ time: pt.floorTime || pt.time, frac: 0, price: pt.price }];
    requestOverlayDraw();
  });

  dom.canvas.addEventListener("mousemove", (evt) => {
    shiftKeyDown = Boolean(evt.shiftKey);
    ctrlKeyDown = Boolean(evt.ctrlKey);
    const metrics = getChartPaneMetrics();
    const rect = dom.canvas.getBoundingClientRect();
    const rawMx = evt.clientX - rect.left;
    const rawMy = evt.clientY - rect.top;

    if (replayState.mode === "picking") {
      if (metrics && rawMx >= 0 && rawMx <= metrics.paneW && rawMy >= 0 && rawMy <= metrics.paneH) {
        const pt = pointFromCoords(rawMx, rawMy);
        replayState.hoverIdx = pt?.index ?? null;
      } else {
        replayState.hoverIdx = null;
      }
      requestOverlayDraw();
      return;
    }
    if (activeTool === "eraser") {
      hoveredDrawing = hitTestDrawing(rawMx, rawMy);
      requestOverlayDraw();
      return;
    }
    if (activeTool === "brush" && isBrushing) {
      if (!metrics) return;
      const mx = Math.max(0, Math.min(metrics.paneW, rawMx));
      const my = Math.max(1, Math.min(metrics.paneH - 1, rawMy));
      if (!lastBrushPx || Math.hypot(mx - lastBrushPx.x, my - lastBrushPx.y) >= 2.5) {
        const pt = pointFromCoords(mx, my);
        if (pt) {
          brushDraftPoints.push({ time: pt.floorTime || pt.time, frac: 0, price: pt.price });
          lastBrushPx = { x: mx, y: my };
          requestOverlayDraw();
        }
      }
      return;
    }
    if (activeTool === "crosshair") return;
    if (!metrics || rawMx < 0 || rawMx > metrics.paneW || rawMy < 0 || rawMy > metrics.paneH) {
      if (hoverPoint) {
        hoverPoint = null;
        requestOverlayDraw();
      }
      return;
    }
    hoverPoint = pointFromMouse(evt);
    requestOverlayDraw();
  });

  const finishBrush = () => {
    if (!isBrushing) return;
    isBrushing = false;
    lastBrushPx = null;
    if (brushDraftPoints && brushDraftPoints.length >= 2) {
      pushDrawUndoSnapshot();
      const drw = getSymbolDrawings(getActiveDrawingKey());
      const id = uid("br");
      drw.brushes.push({
        id,
        points: brushDraftPoints,
        color: state.drawColor,
        width: state.drawWidth,
        lineStyle: state.drawLineStyle || "solid",
        locked: false
      });
      saveAllDrawings(drawingsBySymbol);
    }
    brushDraftPoints = null;
    drawOverlay();
  };

  dom.canvas.addEventListener("mouseup", finishBrush);
  dom.canvas.addEventListener("mouseleave", () => {
    finishBrush();
    let dirty = false;
    if (hoverPoint) { hoverPoint = null; dirty = true; }
    if (hoveredDrawing) { hoveredDrawing = null; dirty = true; }
    if (replayState.mode === "picking" && replayState.hoverIdx != null) {
      replayState.hoverIdx = null;
      dirty = true;
    }
    if (dirty) requestOverlayDraw();
  });

  dom.canvas.addEventListener("click", (evt) => {
    const metrics = getChartPaneMetrics();
    const rect = dom.canvas.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const my = evt.clientY - rect.top;
    if (!metrics || mx < 0 || mx > metrics.paneW || my < 0 || my > metrics.paneH) return;

    if (replayState.mode === "picking") {
      const pt = pointFromCoords(mx, my);
      if (pt) startReplayAt(pt.index);
      return;
    }

    if (activeTool === "crosshair" || activeTool === "brush") return;

    if (activeTool === "eraser") {
      const rect = dom.canvas.getBoundingClientRect();
      const hit = hitTestDrawing(evt.clientX - rect.left, evt.clientY - rect.top);
      if (hit) deleteDrawing(hit);
      return;
    }

    const pt = pointFromMouse(evt);
    if (!pt) return;

    if (activeTool === "text") {
      pendingTextAnchor = pt;
      openInlineTextInput(pt.x, pt.y);
      return;
    }

    if (activeTool === "hline") {
      pushDrawUndoSnapshot();
      const drw = getSymbolDrawings(getActiveDrawingKey());
      const id = uid("hl");
      drw.hlines.push({
        id,
        price: pt.price,
        color: state.drawColor,
        width: state.drawWidth,
        lineStyle: state.drawLineStyle || "solid",
        locked: false
      });
      saveAllDrawings(drawingsBySymbol);
      setDrawingTool("crosshair");
      selectedDrawing = { type: "hlines", id };
      syncDrawToolbar();
      drawOverlay();
      return;
    }

    if (activeTool === "trendline" || activeTool === "rect" || activeTool === "fib") {
      if (!draftPoint) {
        draftPoint = pt;
      } else {
        const series = activeMainSeries();
        const effPt = evt.shiftKey && series
          ? applyShiftSnap(draftPoint, pt, series, activeTool === "rect" ? "rect" : "line")
          : pt;
        pushDrawUndoSnapshot();
        const drw = getSymbolDrawings(getActiveDrawingKey());
        const type = activeTool === "trendline" ? "trendlines" : activeTool === "fib" ? "fibs" : "rects";
        const id = uid(activeTool === "trendline" ? "tl" : activeTool === "fib" ? "fb" : "rc");
        drw[type].push({
          id,
          p1: { time: draftPoint.time, price: draftPoint.price },
          p2: { time: effPt.time, price: effPt.price },
          color: state.drawColor,
          width: state.drawWidth,
          lineStyle: state.drawLineStyle || "solid",
          locked: false
        });
        saveAllDrawings(drawingsBySymbol);
        setDrawingTool("crosshair");
        selectedDrawing = { type, id };
        syncDrawToolbar();
        drawOverlay();
      }
      return;
    }

    if (activeTool === "longPos" || activeTool === "shortPos") {
      const isLong = activeTool === "longPos";
      if (draftPoints.length === 0) {
        draftPoints = [pt];
        dom.drawHint.textContent = `${isLong ? "Long" : "Short"} Pozisyon — 2. Tık: Stop seviyesine tıklayın (İptal: Esc)`;
      } else if (draftPoints.length === 1) {
        draftPoints.push(pt);
        dom.drawHint.textContent = `${isLong ? "Long" : "Short"} Pozisyon — 3. Tık: Hedef seviyesine tıklayın (İptal: Esc)`;
      } else {
        const entry = draftPoints[0].price;
        let stop = draftPoints[1].price;
        let target = pt.price;
        if (isLong) {
          if (stop > entry && target < entry) [stop, target] = [target, stop];
          if (stop >= entry) stop = entry * 0.97;
          if (target <= entry) target = entry * 1.06;
        } else {
          if (stop < entry && target > entry) [stop, target] = [target, stop];
          if (stop <= entry) stop = entry * 1.03;
          if (target >= entry) target = entry * 0.94;
        }
        pushDrawUndoSnapshot();
        const drw = getSymbolDrawings(getActiveDrawingKey());
        const id = uid("pos");
        drw.positions.push({
          id,
          side: isLong ? "long" : "short",
          time1: draftPoints[0].time,
          time2: pt.time,
          entry,
          stop,
          target,
          color: state.drawColor,
          width: state.drawWidth,
          lineStyle: "solid",
          locked: false
        });
        saveAllDrawings(drawingsBySymbol);
        setDrawingTool("crosshair");
        selectedDrawing = { type: "positions", id };
        syncDrawToolbar();
        drawOverlay();
      }
      return;
    }

    if (activeTool === "ruler") {
      if (!draftPoint) {
        finishedRuler = null;
        draftPoint = pt;
      } else {
        finishedRuler = [draftPoint, pt];
        draftPoint = null;
      }
      drawOverlay();
    }
  });

  // Bottom bar range & scales
  dom.rangeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".tv-range-btn[data-range]");
    if (!btn) return;
    const r = btn.dataset.range;
    const map = { "5D": 5, "1M": 30, "3M": 90, "6M": 180, "1Y": 365, ALL: "ALL" };
    applyVisibleRangeDays(map[r]);
  });

  dom.scaleLogBtn.addEventListener("click", () => {
    state.logScale = !state.logScale;
    saveState(state);
    syncToolbarUi();
    if (chart) {
      chart.priceScale("right").applyOptions({
        mode: state.logScale ? window.LightweightCharts.PriceScaleMode.Logarithmic : window.LightweightCharts.PriceScaleMode.Normal
      });
      scheduleOverlayFallbackSync();
    }
  });

  dom.scaleAutoBtn.addEventListener("click", () => {
    state.autoScale = !state.autoScale;
    saveState(state);
    syncToolbarUi();
    if (chart) {
      chart.priceScale("right").applyOptions({ autoScale: state.autoScale });
      scheduleOverlayFallbackSync();
    }
  });

  // Right sidebar tabs (4 tabs: scanner, watchlist, opportunity, list)
  for (const tab of dom.rightSidebar.querySelectorAll(".sidebar-tab")) {
    tab.addEventListener("click", () => activateSidebarTab(tab.dataset.tab));
  }

  // Custom Watchlist events
  const commitWatchlistInput = (rawSym) => {
    const target = rawSym != null ? rawSym : dom.watchlistAddInput?.value;
    if (!target) return;
    addWatchlistSymbol(target);
    if (dom.watchlistAddInput) dom.watchlistAddInput.value = "";
    if (dom.watchlistSuggestBox) {
      dom.watchlistSuggestBox.classList.add("hidden");
      dom.watchlistSuggestBox.innerHTML = "";
    }
  };

  dom.watchlistAddInput?.addEventListener("input", () => renderWatchlistSuggestions());
  dom.watchlistAddInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitWatchlistInput(dom.watchlistAddInput.value);
    } else if (e.key === "Escape") {
      dom.watchlistSuggestBox?.classList.add("hidden");
      dom.watchlistAddInput.blur();
    }
  });
  dom.watchlistAddInput?.addEventListener("blur", () => {
    setTimeout(() => dom.watchlistSuggestBox?.classList.add("hidden"), 150);
  });
  dom.watchlistAddBtn?.addEventListener("click", () => commitWatchlistInput(dom.watchlistAddInput?.value));
  dom.watchlistSuggestBox?.addEventListener("mousedown", (e) => {
    const item = e.target.closest(".wl-suggest-item");
    if (item?.dataset.sym) {
      e.preventDefault();
      commitWatchlistInput(item.dataset.sym);
    }
  });
  dom.watchlistScanBtn?.addEventListener("click", () => {
    activateSidebarTab("scanner");
    state.listMode = "custom";
    state.listPage = 1;
    if (dom.scanMode) dom.scanMode.value = "custom";
    saveState(state);
    fetchAndRenderScanner();
  });
  dom.watchlistClearBtn?.addEventListener("click", clearWatchlist);
  dom.sidebarWatchlistItems?.addEventListener("click", (e) => {
    const starBtn = e.target.closest(".star-toggle-btn");
    if (starBtn?.dataset.starSym) {
      e.stopPropagation();
      removeWatchlistSymbol(starBtn.dataset.starSym);
      return;
    }
    const moveBtn = e.target.closest(".wl-move-btn");
    if (moveBtn?.dataset.sym) {
      e.stopPropagation();
      moveWatchlistSymbol(moveBtn.dataset.sym, Number(moveBtn.dataset.move));
      return;
    }
    const item = e.target.closest(".watchlist-item");
    if (item?.dataset.sym) switchSymbol(item.dataset.sym);
  });

  // Opportunity Scanner events
  dom.oppScan30.addEventListener("click", () => startOpportunityScan("bist30"));
  dom.oppScan100.addEventListener("click", () => startOpportunityScan("bist100"));
  dom.oppScanStop.addEventListener("click", stopOpportunityScan);
  dom.oppFilters.addEventListener("click", (e) => {
    const chip = e.target.closest(".opp-chip");
    if (!chip) return;
    oppState.filter = chip.dataset.filter;
    renderOpportunityTable();
  });
  dom.oppTbody.addEventListener("click", (e) => {
    const starBtn = e.target.closest(".star-toggle-btn");
    if (starBtn?.dataset.starSym) {
      e.stopPropagation();
      toggleWatchlistSymbol(starBtn.dataset.starSym);
      return;
    }
    const row = e.target.closest(".scanner-row");
    if (row?.dataset.sym) switchSymbol(row.dataset.sym);
  });

  dom.sidebarListSearch.addEventListener("input", () => renderSidebarBistList(dom.sidebarListSearch.value));

  dom.sidebarBistList.addEventListener("click", (e) => {
    const starBtn = e.target.closest(".star-toggle-btn");
    if (starBtn?.dataset.starSym) {
      e.stopPropagation();
      toggleWatchlistSymbol(starBtn.dataset.starSym);
      return;
    }
    const item = e.target.closest(".bist-list-item");
    if (item?.dataset.sym) switchSymbol(item.dataset.sym);
  });

  // Scanner controls
  dom.scanSplitBtn.addEventListener("click", () => {
    state.scanSplit = !state.scanSplit;
    saveState(state);
    syncToolbarUi();
    renderScanner();
  });

  dom.scanMode.addEventListener("change", () => {
    state.listMode = dom.scanMode.value;
    state.listPage = 1;
    saveState(state);
    fetchAndRenderScanner();
  });

  dom.scanPrev.addEventListener("click", () => {
    if (state.listPage > 1) {
      state.listPage -= 1;
      saveState(state);
      fetchAndRenderScanner();
    }
  });

  dom.scanNext.addEventListener("click", () => {
    const total = currentScannerData?.totalPages || 105;
    if (state.listPage < total) {
      state.listPage += 1;
      saveState(state);
      fetchAndRenderScanner();
    }
  });

  dom.scanRefresh.addEventListener("click", () => fetchAndRenderScanner());

  const onScanTfChange = () => {
    state.tf1 = dom.scanTf1.value;
    state.tf2 = dom.scanTf2.value;
    state.tf3 = dom.scanTf3.value;
    saveState(state);
    fetchAndRenderChart(false);
    fetchAndRenderScanner();
  };
  dom.scanTf1.addEventListener("change", onScanTfChange);
  dom.scanTf2.addEventListener("change", onScanTfChange);
  dom.scanTf3.addEventListener("change", onScanTfChange);
  dom.scanEngine?.addEventListener("change", () => {
    state.scanEngine = dom.scanEngine.value || "auto";
    saveState(state);
    fetchAndRenderScanner();
  });

  for (const tbody of [dom.scannerSatTbody, dom.scannerAlTbody, dom.scannerNeutralTbody, dom.scannerTbody]) {
    tbody.addEventListener("click", (e) => {
      const starBtn = e.target.closest(".star-toggle-btn");
      if (starBtn?.dataset.starSym) {
        e.stopPropagation();
        toggleWatchlistSymbol(starBtn.dataset.starSym);
        return;
      }
      const row = e.target.closest(".scanner-row");
      if (row?.dataset.sym) switchSymbol(row.dataset.sym);
    });
  }

  // Pine Script Editor events
  dom.pineTemplateSelect.addEventListener("change", () => {
    const id = dom.pineTemplateSelect.value;
    if (!id || typeof PineRuntime === "undefined") return;
    const tpl = PineRuntime.PINE_TEMPLATES.find((t) => t.id === id);
    if (tpl) {
      activeEditScriptId = null;
      dom.pineCodeInput.value = tpl.code;
      renderPineChips();
    }
    dom.pineTemplateSelect.value = "";
  });

  dom.pineNewBtn.addEventListener("click", () => {
    activeEditScriptId = null;
    dom.pineCodeInput.value = `//@version=6\nindicator("Yeni Gösterge", overlay=true)\nfloat e = ta.ema(close, 21)\nplot(e, title="EMA 21", color=color.yellow, linewidth=2)`;
    renderPineChips();
    dom.pineStatusBar.className = "pine-status-bar";
    dom.pineStatusBar.textContent = "Yeni script oluşturuldu. Düzenleyip 'Grafiğe Ekle / Güncelle' butonuna basın.";
  });

  dom.pineCodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const s = dom.pineCodeInput.selectionStart;
      const end = dom.pineCodeInput.selectionEnd;
      dom.pineCodeInput.value = dom.pineCodeInput.value.slice(0, s) + "    " + dom.pineCodeInput.value.slice(end);
      dom.pineCodeInput.selectionStart = dom.pineCodeInput.selectionEnd = s + 4;
    }
  });

  dom.pineApplyBtn.addEventListener("click", () => {
    const code = dom.pineCodeInput.value.trim();
    if (!code || typeof PineRuntime === "undefined") return;
    try {
      const testBars = currentChartData?.bars || [];
      const existing = customScripts.find((s) => s.id === activeEditScriptId);
      const res = PineRuntime.runPineScript(code, testBars, {
        inputOverrides: existing?.inputOverrides || {},
        plotOverrides: existing?.plotOverrides || {}
      });
      if (existing) {
        existing.name = res.title;
        existing.code = code;
        existing.enabled = true;
        existing.overlay = res.overlay;
      } else {
        const newId = uid("pine");
        customScripts.push({
          id: newId,
          name: res.title,
          code,
          enabled: true,
          overlay: res.overlay,
          inputOverrides: {},
          plotOverrides: {}
        });
        activeEditScriptId = newId;
      }
      savePineScripts(customScripts);
      renderPineChips();
      renderIndicatorsMenu();
      runAllCustomScripts();
      if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
      dom.pineStatusBar.className = "pine-status-bar ok";
      dom.pineStatusBar.textContent = `Başarılı: "${res.title}" (${res.overlay ? "Grafik üstü" : "Alt panel"}) grafiğe eklendi — ${res.plots.length} çizgi, ${res.markers.length} işaret.`;
    } catch (err) {
      dom.pineStatusBar.className = "pine-status-bar err";
      dom.pineStatusBar.textContent = err.message || "Pine Script derleme hatası";
    }
  });

  dom.pineScriptsChips.addEventListener("click", (e) => {
    const eye = e.target.closest(".pine-chip-eye");
    if (eye) {
      e.stopPropagation();
      const s = customScripts.find((x) => x.id === eye.dataset.id);
      if (s) {
        s.enabled = !s.enabled;
        savePineScripts(customScripts);
        renderPineChips();
        renderIndicatorsMenu();
        runAllCustomScripts();
        if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
      }
      return;
    }
    const del = e.target.closest(".pine-chip-del");
    if (del) {
      e.stopPropagation();
      customScripts = customScripts.filter((x) => x.id !== del.dataset.id);
      if (activeEditScriptId === del.dataset.id) activeEditScriptId = customScripts[0]?.id || null;
      if (editingCustomSettingsId === del.dataset.id) {
        editingCustomSettingsId = null;
        dom.indSettingsModal.classList.add("hidden");
      }
      savePineScripts(customScripts);
      loadActiveScriptIntoEditor();
      renderIndicatorsMenu();
      runAllCustomScripts();
      if (!dom.backtestModal.classList.contains("hidden")) renderBacktestModal();
      return;
    }
    const chip = e.target.closest(".pine-chip");
    if (chip) {
      activeEditScriptId = chip.dataset.id;
      loadActiveScriptIntoEditor();
    }
  });

  // Settings modal
  dom.settingsClose.addEventListener("click", () => dom.settingsModal.classList.add("hidden"));
  dom.settingsModal.addEventListener("click", (e) => {
    if (e.target === dom.settingsModal) dom.settingsModal.classList.add("hidden");
  });

  dom.settingsReset.addEventListener("click", () => {
    state = { ...DEFAULT_STATE, watchlist: [...DEFAULT_STATE.watchlist] };
    saveState(state);
    syncToolbarUi();
    openSettingsModal();
    loadAll(true);
  });

  dom.settingsSave.addEventListener("click", () => {
    state.yapiUsdName = document.getElementById("cfg-yapiUsdName").value.trim() || DEFAULT_STATE.yapiUsdName;
    state.fxSymbol = document.getElementById("cfg-fxSymbol").value.trim() || "FX_IDC:USDTRY";
    state.n1 = Math.max(1, Number(document.getElementById("cfg-n1").value) || 5);
    state.n2 = Math.max(1, Number(document.getElementById("cfg-n2").value) || 14);
    state.n3 = Math.max(1, Number(document.getElementById("cfg-n3").value) || 34);
    state.n4 = Math.max(1, Number(document.getElementById("cfg-n4").value) || 89);
    state.n5 = Math.max(1, Number(document.getElementById("cfg-n5").value) || 200);
    state.paintBars = document.getElementById("cfg-paintBars").checked;
    if (state.paintBars) state.candleColorMode = "signal";
    else if (!state.teyitPaintBars) state.candleColorMode = "ohlc";
    state.swing = Math.max(1, Number(document.getElementById("cfg-swing").value) || 3);
    state.catWindow = Math.max(0, Number(document.getElementById("cfg-catWindow").value) || 0);
    state.zoneCap = Math.max(2, Number(document.getElementById("cfg-zoneCap").value) || 12);
    state.obCount = Math.max(1, Number(document.getElementById("cfg-obCount").value) || 1);
    state.fvgCount = Math.max(1, Number(document.getElementById("cfg-fvgCount").value) || 15);
    state.ifvgCount = Math.max(1, Number(document.getElementById("cfg-ifvgCount").value) || 3);
    state.idx = document.getElementById("cfg-idx").value.trim() || "BIST:XU030";
    state.qualifiedOnly = document.getElementById("cfg-qualifiedOnly").checked;
    state.stopLen = Math.max(2, Number(document.getElementById("cfg-stopLen").value) || 11);
    state.stopPct = Math.max(0, Number(document.getElementById("cfg-stopPct").value) || 0);
    state.capital = Math.max(1, Number(document.getElementById("cfg-capital").value) || 200000);
    state.riskPct = Math.max(0.01, Number(document.getElementById("cfg-riskPct").value) || 1);

    const wl = normalizeWatchlist(document.getElementById("cfg-watchlist").value.split(","));
    state.watchlist = wl;

    saveState(state);
    dom.settingsModal.classList.add("hidden");
    syncToolbarUi();
    loadAll(false);
  });

  // Backup Export / Import inside Settings Modal
  dom.backupExportBtn.addEventListener("click", exportBackupJson);
  dom.backupImportBtn.addEventListener("click", () => dom.backupImportFile.click());
  dom.backupImportFile.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) handleImportBackupFile(file);
    e.target.value = "";
  });

  // Global keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    const prevShift = shiftKeyDown;
    const prevCtrl = ctrlKeyDown;
    shiftKeyDown = Boolean(e.shiftKey);
    ctrlKeyDown = Boolean(e.ctrlKey);
    if ((prevShift !== shiftKeyDown || prevCtrl !== ctrlKeyDown) && (draftPoint || dragState)) {
      drawOverlay();
    }

    const tag = document.activeElement?.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "Escape") {
      closeSymbolModal();
      closeInlineTextInput();
      dom.settingsModal.classList.add("hidden");
      dom.indSettingsModal.classList.add("hidden");
      dom.teyitSettingsModal.classList.add("hidden");
      dom.renameIndModal.classList.add("hidden");
      renamingIndicatorId = null;
      dom.backtestModal.classList.add("hidden");
      dom.indicatorsMenu.classList.add("hidden");
      dom.themePopover.classList.add("hidden");
      if (replayState.mode === "picking") {
        cancelReplayPickMode();
      }
      selectedDrawing = null;
      setDrawingTool("crosshair");
      return;
    }
    if (!typing && e.ctrlKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redoDrawing();
      else undoDrawing();
      return;
    }
    if (!typing && e.ctrlKey && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redoDrawing();
      return;
    }
    if (!typing && e.ctrlKey && e.key.toLowerCase() === "d" && selectedDrawing) {
      e.preventDefault();
      cloneSelectedDrawing();
      return;
    }
    if (!typing && replayState.mode === "active") {
      if (e.code === "Space") {
        e.preventDefault();
        toggleReplayPlay();
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepReplay(1);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepReplay(-1);
        return;
      }
    }
    if (!typing && (e.key === "Delete" || e.key === "Backspace") && selectedDrawing) {
      e.preventDefault();
      deleteDrawing(selectedDrawing);
      return;
    }
    if (!typing && ((e.ctrlKey && e.key.toLowerCase() === "k") || e.key === "/")) {
      e.preventDefault();
      openSymbolModal();
    } else if (!typing && e.altKey && e.key.toLowerCase() === "h") {
      e.preventDefault();
      toggleUserDrawingsVisibility();
    } else if (!typing && e.altKey && e.key.toLowerCase() === "r") {
      e.preventDefault();
      dom.fitViewBtn.click();
    }
  });

  window.addEventListener("pagehide", flushDiskSaveBeacon);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushDiskSaveBeacon();
  });

  document.addEventListener("keyup", (e) => {
    const prevShift = shiftKeyDown;
    const prevCtrl = ctrlKeyDown;
    shiftKeyDown = Boolean(e.shiftKey);
    ctrlKeyDown = Boolean(e.ctrlKey);
    if ((prevShift !== shiftKeyDown || prevCtrl !== ctrlKeyDown) && (draftPoint || dragState)) {
      if (!shiftKeyDown) activeSnapBadge = null;
      drawOverlay();
    }
  });
}

async function bootstrap() {
  populateTfSelects();
  populatePineTemplates();
  await hydrateFromDiskStorage();
  renderPineChips();
  syncToolbarUi();
  bindEvents();
  initChart();
  startClock();
  updateAutoRefresh();

  try {
    const symRes = await fetch("/api/symbols");
    if (symRes.ok) {
      catalog = await symRes.json();
      renderSidebarBistList();
      renderSidebarWatchlist();
    }
  } catch {
    // ignore catalog fetch error
  }

  await loadAll(true);
}

bootstrap();
