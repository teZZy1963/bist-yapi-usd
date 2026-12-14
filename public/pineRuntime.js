(function (root) {
  "use strict";

  const PINE_TEMPLATES = [
    {
      id: "ema_cross",
      name: "EMA 20 / 50 Kesişimi (AL/SAT)",
      code: `//@version=6
indicator("EMA 20 / 50 Kesişimi", overlay=true)
int len1 = input.int(20, "Hızlı EMA")
int len2 = input.int(50, "Yavaş EMA")
float ema1 = ta.ema(close, len1)
float ema2 = ta.ema(close, len2)
bool al = ta.crossover(ema1, ema2)
bool sat = ta.crossunder(ema1, ema2)
plot(ema1, title="EMA 20", color=color.aqua, linewidth=2)
plot(ema2, title="EMA 50", color=color.orange, linewidth=2)
plotshape(al, title="AL", style=shape.labelup, location=location.belowbar, color=color.green, text="AL")
plotshape(sat, title="SAT", style=shape.labeldown, location=location.abovebar, color=color.red, text="SAT")`
    },
    {
      id: "bb",
      name: "Bollinger Bantları (20, 2)",
      code: `//@version=6
indicator("Bollinger Bantları", overlay=true)
int len = input.int(20, "Periyot")
float mult = input.float(2.0, "Çarpan")
[mid, upper, lower] = ta.bb(close, len, mult)
plot(upper, title="Üst Bant", color=color.red, linewidth=1)
plot(mid, title="Orta Bant", color=color.yellow, linewidth=1)
plot(lower, title="Alt Bant", color=color.green, linewidth=1)`
    },
    {
      id: "supertrend",
      name: "Supertrend (10, 3)",
      code: `//@version=6
indicator("Supertrend", overlay=true)
float factor = input.float(3.0, "Faktör")
int atrLen = input.int(10, "ATR Periyot")
[st, dir] = ta.supertrend(factor, atrLen)
color stColor = dir < 0 ? color.green : color.red
bool al = dir < 0 and dir[1] > 0
bool sat = dir > 0 and dir[1] < 0
plot(st, title="Supertrend", color=stColor, linewidth=2)
plotshape(al, title="ST AL", style=shape.labelup, location=location.belowbar, color=color.green, text="ST AL")
plotshape(sat, title="ST SAT", style=shape.labeldown, location=location.abovebar, color=color.red, text="ST SAT")`
    },
    {
      id: "rsi",
      name: "RSI (14)",
      code: `//@version=6
indicator("RSI (14)", overlay=false)
int len = input.int(14, "Periyot")
float r = ta.rsi(close, len)
plot(r, title="RSI", color=color.purple, linewidth=2)
hline(70, title="Aşırı Alım", color=color.red)
hline(50, title="Orta", color=color.gray)
hline(30, title="Aşırı Satım", color=color.green)`
    },
    {
      id: "macd",
      name: "MACD (12, 26, 9)",
      code: `//@version=6
indicator("MACD", overlay=false)
[macdLine, signalLine, histLine] = ta.macd(close, 12, 26, 9)
color histCol = histLine >= 0 ? color.teal : color.red
plot(histLine, title="Histogram", color=histCol, style=plot.style_histogram)
plot(macdLine, title="MACD", color=color.blue, linewidth=2)
plot(signalLine, title="Sinyal", color=color.orange, linewidth=2)
hline(0, title="Sıfır", color=color.gray)`
    },
    {
      id: "vwap",
      name: "VWAP (Günlük)",
      code: `//@version=6
indicator("Günlük VWAP", overlay=true)
float v = ta.vwap(hlc3)
plot(v, title="VWAP", color=color.yellow, linewidth=2)`
    }
  ];

  const COLOR_MAP = {
    green: "#26a69a",
    red: "#ef5350",
    blue: "#2962ff",
    orange: "#ff9800",
    yellow: "#fbc02d",
    purple: "#ab47bc",
    aqua: "#00bcd4",
    teal: "#26a69a",
    white: "#ffffff",
    gray: "#787b86",
    silver: "#b2b5be",
    lime: "#00e676",
    fuchsia: "#e040fb",
    maroon: "#880e4f",
    black: "#000000",
    navy: "#1e3a8a",
    olive: "#808000"
  };

  const istanbulDayFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  function isNaVal(v) {
    return v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));
  }

  function nzVal(v, replacement = 0) {
    return isNaVal(v) ? replacement : v;
  }

  function toHexColor(c, transp) {
    if (!c || typeof c !== "string") return "#2962ff";
    const resolved = COLOR_MAP[c.toLowerCase()] || c;
    if (transp == null || !Number.isFinite(transp)) return resolved;
    if (resolved.startsWith("#") && (resolved.length === 7 || resolved.length === 4)) {
      let hex = resolved.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const alpha = Math.max(0, Math.min(1, 1 - transp / 100));
      return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
    }
    return resolved;
  }

  const BUILTIN_CONSTS = {
    color: {
      ...COLOR_MAP,
      new: (c, transp = 0) => toHexColor(c, transp)
    },
    plot: {
      style_line: "line",
      style_linebr: "linebr",
      style_stepline: "stepline",
      style_histogram: "histogram",
      style_columns: "histogram",
      style_circles: "circles",
      style_cross: "circles",
      style_area: "area"
    },
    shape: {
      labelup: "arrowUp",
      labeldown: "arrowDown",
      triangleup: "arrowUp",
      triangledown: "arrowDown",
      arrowup: "arrowUp",
      arrowdown: "arrowDown",
      circle: "circle",
      square: "square",
      xcross: "circle",
      cross: "circle"
    },
    location: {
      abovebar: "aboveBar",
      belowbar: "belowBar",
      top: "aboveBar",
      bottom: "belowBar"
    },
    size: {
      tiny: "tiny",
      small: "small",
      normal: "normal",
      large: "large"
    },
    line: {
      style_solid: "solid",
      style_dashed: "dashed",
      style_dotted: "dotted"
    },
    hline: {
      style_solid: "solid",
      style_dashed: "dashed",
      style_dotted: "dotted"
    },
    strategy: {
      long: "long",
      short: "short"
    }
  };

  function stripCommentsAndJoin(source) {
    const rawLines = String(source || "").replace(/\r\n/g, "\n").split("\n");
    const stripped = [];

    for (let idx = 0; idx < rawLines.length; idx++) {
      const line = rawLines[idx];
      let out = "";
      let inStr = null;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        const next = line[i + 1];
        if (inStr) {
          out += ch;
          if (ch === "\\" && i + 1 < line.length) {
            out += next;
            i++;
          } else if (ch === inStr) {
            inStr = null;
          }
        } else {
          if (ch === '"' || ch === "'") {
            inStr = ch;
            out += ch;
          } else if (ch === "/" && next === "/") {
            break;
          } else {
            out += ch;
          }
        }
      }
      if (out.trim().length > 0) {
        stripped.push({ text: out, lineNo: idx + 1 });
      }
    }

    // Join multi-line statements when parens/brackets are open or line ends with comma/operator
    const joined = [];
    let current = null;
    let parenDepth = 0;
    let bracketDepth = 0;

    const updateDepths = (str) => {
      let inS = null;
      for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (inS) {
          if (c === "\\" && i + 1 < str.length) i++;
          else if (c === inS) inS = null;
        } else {
          if (c === '"' || c === "'") inS = c;
          else if (c === "(") parenDepth++;
          else if (c === ")") parenDepth = Math.max(0, parenDepth - 1);
          else if (c === "[") bracketDepth++;
          else if (c === "]") bracketDepth = Math.max(0, bracketDepth - 1);
        }
      }
    };

    for (const item of stripped) {
      if (!current) {
        current = { text: item.text, lineNo: item.lineNo };
        updateDepths(item.text);
      } else {
        current.text += " " + item.text.trim();
        updateDepths(item.text);
      }
      const trimmed = current.text.trimEnd();
      const endsWithCont = /[,+\-*/?]$|\b(and|or)$/.test(trimmed);
      if (parenDepth === 0 && bracketDepth === 0 && !endsWithCont) {
        joined.push(current);
        current = null;
      }
    }
    if (current) joined.push(current);
    return joined;
  }

  function findMatchingParen(str, openIdx) {
    let depth = 0;
    let inStr = null;
    for (let i = openIdx; i < str.length; i++) {
      const ch = str[i];
      if (inStr) {
        if (ch === "\\" && i + 1 < str.length) i++;
        else if (ch === inStr) inStr = null;
      } else {
        if (ch === '"' || ch === "'") inStr = ch;
        else if (ch === "(") depth++;
        else if (ch === ")") {
          depth--;
          if (depth === 0) return i;
        }
      }
    }
    return -1;
  }

  function splitTopLevelArgs(argStr) {
    const args = [];
    let cur = "";
    let p = 0;
    let b = 0;
    let c = 0;
    let inStr = null;
    for (let i = 0; i < argStr.length; i++) {
      const ch = argStr[i];
      if (inStr) {
        cur += ch;
        if (ch === "\\" && i + 1 < argStr.length) {
          cur += argStr[++i];
        } else if (ch === inStr) {
          inStr = null;
        }
      } else {
        if (ch === '"' || ch === "'") {
          inStr = ch;
          cur += ch;
        } else if (ch === "(") {
          p++;
          cur += ch;
        } else if (ch === ")") {
          p--;
          cur += ch;
        } else if (ch === "[") {
          b++;
          cur += ch;
        } else if (ch === "]") {
          b--;
          cur += ch;
        } else if (ch === "{") {
          c++;
          cur += ch;
        } else if (ch === "}") {
          c--;
          cur += ch;
        } else if (ch === "," && p === 0 && b === 0 && c === 0) {
          if (cur.trim()) args.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
    }
    if (cur.trim()) args.push(cur.trim());
    return args;
  }

  function splitKwarg(arg) {
    let p = 0;
    let b = 0;
    let c = 0;
    let inStr = null;
    for (let i = 0; i < arg.length; i++) {
      const ch = arg[i];
      if (inStr) {
        if (ch === "\\" && i + 1 < arg.length) i++;
        else if (ch === inStr) inStr = null;
      } else {
        if (ch === '"' || ch === "'") inStr = ch;
        else if (ch === "(") p++;
        else if (ch === ")") p--;
        else if (ch === "[") b++;
        else if (ch === "]") b--;
        else if (ch === "{") c++;
        else if (ch === "}") c--;
        else if (ch === "=" && p === 0 && b === 0 && c === 0) {
          const prev = arg[i - 1];
          const next = arg[i + 1];
          if (prev !== "!" && prev !== "<" && prev !== ">" && prev !== "=" && prev !== ":" && next !== "=") {
            const key = arg.slice(0, i).trim();
            const val = arg.slice(i + 1).trim();
            if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
              return { key, val };
            }
          }
        }
      }
    }
    return null;
  }

  function parseIndicatorHeader(lines) {
    let title = "Özel İndikatör";
    let overlay = false;
    const remaining = [];

    for (const item of lines) {
      const trimmed = item.text.trim();
      const match = /^(indicator|study|strategy)\s*\(/.exec(trimmed);
      if (match) {
        const openIdx = trimmed.indexOf("(");
        const closeIdx = findMatchingParen(trimmed, openIdx);
        if (closeIdx !== -1) {
          const inner = trimmed.slice(openIdx + 1, closeIdx);
          const args = splitTopLevelArgs(inner);
          const pos = [];
          const kw = {};
          for (const a of args) {
            const kv = splitKwarg(a);
            if (kv) kw[kv.key] = kv.val;
            else pos.push(a);
          }
          const rawTitle = kw.shorttitle || kw.title || pos[0];
          if (rawTitle) {
            const unq = rawTitle.trim().replace(/^["']|["']$/g, "");
            if (unq) title = unq;
          }
          if (kw.overlay != null) {
            overlay = kw.overlay.trim() === "true";
          }
        }
        continue;
      }
      remaining.push(item);
    }

    return { title, overlay, remaining };
  }

  function replaceLogicalKeywords(expr) {
    let out = "";
    let inStr = null;
    for (let i = 0; i < expr.length; ) {
      const ch = expr[i];
      if (inStr) {
        out += ch;
        if (ch === "\\" && i + 1 < expr.length) {
          out += expr[i + 1];
          i += 2;
        } else {
          if (ch === inStr) inStr = null;
          i++;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        inStr = ch;
        out += ch;
        i++;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i;
        while (j < expr.length && /[A-Za-z0-9_]/.test(expr[j])) j++;
        const word = expr.slice(i, j);
        const prevCh = i > 0 ? expr[i - 1] : "";
        if (prevCh !== ".") {
          if (word === "and") out += "&&";
          else if (word === "or") out += "||";
          else if (word === "not") out += "!";
          else if (word === "na") {
            // Check if used as function na(...) or value na
            let k = j;
            while (k < expr.length && /\s/.test(expr[k])) k++;
            out += expr[k] === "(" ? "__isNa" : "NaN";
          } else if (word === "nz") {
            out += "__nz";
          } else {
            out += word;
          }
        } else {
          out += word;
        }
        i = j;
        continue;
      }
      out += ch;
      i++;
    }
    return out;
  }

  const BUILTIN_SERIES_NAMES = new Set([
    "open", "high", "low", "close", "volume", "hl2", "hlc3", "ohlc4", "bar_index", "time"
  ]);

  function findExprStartBeforeBracket(str, closeBracketIdx) {
    // Walk backwards from matching '[' to find identifier or (...)
    return closeBracketIdx;
  }

  function rewriteCallsAndHistory(expr, stateCounter, declaredVars) {
    // Step 1: rewrite function calls recursively (converting kwargs and wrapping ta.*, input.*, plot, hline, plotshape, bgcolor)
    let result = "";
    let inStr = null;
    for (let i = 0; i < expr.length; ) {
      const ch = expr[i];
      if (inStr) {
        result += ch;
        if (ch === "\\" && i + 1 < expr.length) {
          result += expr[i + 1];
          i += 2;
        } else {
          if (ch === inStr) inStr = null;
          i++;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        inStr = ch;
        result += ch;
        i++;
        continue;
      }

      // Match dotted or simple identifier followed by '('
      if (/[A-Za-z_]/.test(ch)) {
        let j = i;
        while (j < expr.length && /[A-Za-z0-9_.]/.test(expr[j])) j++;
        const ident = expr.slice(i, j);
        let k = j;
        while (k < expr.length && /\s/.test(expr[k])) k++;
        if (expr[k] === "(") {
          const closeIdx = findMatchingParen(expr, k);
          if (closeIdx !== -1) {
            const inner = expr.slice(k + 1, closeIdx);
            const args = splitTopLevelArgs(inner);
            const posExprs = [];
            const kwEntries = [];

            for (const a of args) {
              const kv = splitKwarg(a);
              if (kv) {
                const rv = rewriteCallsAndHistory(kv.val, stateCounter, declaredVars);
                kwEntries.push(`${kv.key}: ${rv}`);
              } else {
                posExprs.push(rewriteCallsAndHistory(a, stateCounter, declaredVars));
              }
            }

            const posArrStr = `[${posExprs.join(", ")}]`;
            const kwObjStr = `{${kwEntries.join(", ")}}`;
            const callId = ++stateCounter.calls;

            if (ident.startsWith("ta.")) {
              const fnName = ident.slice(3);
              result += `__ta("${fnName}", ${callId}, ${posArrStr}, ${kwObjStr})`;
            } else if (ident.startsWith("input.") || ident === "input") {
              const fnName = ident === "input" ? "any" : ident.slice(6);
              let rawDefStr = null;
              if (fnName === "source") {
                const defKw = args.map((a) => splitKwarg(a)).find((kv) => kv && kv.key === "defval");
                const rawCand = (defKw ? defKw.val : (args.find((a) => !splitKwarg(a)) || "")).trim();
                if (/^(open|high|low|close|hl2|hlc3|ohlc4)$/.test(rawCand)) {
                  rawDefStr = rawCand;
                }
              }
              result += `__input("${fnName}", ${callId}, ${posArrStr}, ${kwObjStr}, ${JSON.stringify(rawDefStr)})`;
            } else if (ident.startsWith("strategy.")) {
              const fnName = ident.slice(9);
              result += `__strategy("${fnName}", ${callId}, ${posArrStr}, ${kwObjStr})`;
            } else if (ident === "plot" || ident === "hline" || ident === "plotshape" || ident === "bgcolor") {
              result += `__out("${ident}", ${callId}, ${posArrStr}, ${kwObjStr})`;
            } else if (ident.startsWith("math.")) {
              const fnName = ident.slice(5);
              result += `__math("${fnName}", ${posArrStr})`;
            } else if (ident.startsWith("color.")) {
              const fnName = ident.slice(6);
              result += `__colorFn("${fnName}", ${posArrStr}, ${kwObjStr})`;
            } else if (ident === "__isNa") {
              result += `__isNa(${posExprs.join(", ")})`;
            } else if (ident === "__nz") {
              result += `__nz(${posExprs.join(", ")})`;
            } else if (kwEntries.length > 0) {
              result += `${ident}(${posExprs.concat(kwObjStr).join(", ")})`;
            } else {
              result += `${ident}(${posExprs.join(", ")})`;
            }
            i = closeIdx + 1;
            continue;
          }
        }
        result += ident;
        i = j;
        continue;
      }

      result += ch;
      i++;
    }

    // Step 2: rewrite Pine series lookbacks `<ident>[<n>]` or `<call(...)>[<n>]`
    // Walk left-to-right; when seeing `[` preceded by identifier or `)` (not whitespace or `=`/`[`/`,`), transform to __hist...
    let histOut = "";
    inStr = null;
    for (let i = 0; i < result.length; ) {
      const ch = result[i];
      if (inStr) {
        histOut += ch;
        if (ch === "\\" && i + 1 < result.length) {
          histOut += result[i + 1];
          i += 2;
        } else {
          if (ch === inStr) inStr = null;
          i++;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        inStr = ch;
        histOut += ch;
        i++;
        continue;
      }

      if (ch === "[") {
        // Find matching ']'
        let bDepth = 0;
        let bInStr = null;
        let closeB = -1;
        for (let k = i; k < result.length; k++) {
          const kc = result[k];
          if (bInStr) {
            if (kc === "\\" && k + 1 < result.length) k++;
            else if (kc === bInStr) bInStr = null;
          } else {
            if (kc === '"' || kc === "'") bInStr = kc;
            else if (kc === "[") bDepth++;
            else if (kc === "]") {
              bDepth--;
              if (bDepth === 0) {
                closeB = k;
                break;
              }
            }
          }
        }

        if (closeB !== -1) {
          const prevChar = histOut.length > 0 ? histOut[histOut.length - 1] : "";
          if (/[A-Za-z0-9_)]/.test(prevChar)) {
            const indexExpr = result.slice(i + 1, closeB).trim();
            // Extract preceding identifier or balanced parens from histOut
            if (/[A-Za-z0-9_]/.test(prevChar)) {
              let start = histOut.length - 1;
              while (start >= 0 && /[A-Za-z0-9_]/.test(histOut[start])) start--;
              start++;
              const targetIdent = histOut.slice(start);
              const prefixChar = start > 0 ? histOut[start - 1] : "";
              if (prefixChar !== "." && (BUILTIN_SERIES_NAMES.has(targetIdent) || declaredVars.has(targetIdent))) {
                histOut = histOut.slice(0, start) +
                  (BUILTIN_SERIES_NAMES.has(targetIdent)
                    ? `__builtin("${targetIdent}", ${indexExpr})`
                    : `__varHist("${targetIdent}", ${indexExpr})`);
                i = closeB + 1;
                continue;
              }
            } else if (prevChar === ")") {
              let pDepth = 0;
              let pInStr = null;
              let openP = -1;
              for (let k = histOut.length - 1; k >= 0; k--) {
                const kc = histOut[k];
                if (pInStr) {
                  if (kc === pInStr && histOut[k - 1] !== "\\") pInStr = null;
                } else {
                  if (kc === '"' || kc === "'") pInStr = kc;
                  else if (kc === ")") pDepth++;
                  else if (kc === "(") {
                    pDepth--;
                    if (pDepth === 0) {
                      openP = k;
                      break;
                    }
                  }
                }
              }
              if (openP !== -1) {
                let fnStart = openP - 1;
                while (fnStart >= 0 && /[A-Za-z0-9_.]/.test(histOut[fnStart])) fnStart--;
                fnStart++;
                const fullExpr = histOut.slice(fnStart);
                const hId = ++stateCounter.hists;
                histOut = histOut.slice(0, fnStart) + `__exprHist(${hId}, ${fullExpr}, ${indexExpr})`;
                i = closeB + 1;
                continue;
              }
            }
          }
        }
      }

      histOut += ch;
      i++;
    }

    return histOut;
  }

  function stripTypePrefix(stmt) {
    let s = stmt.trim();
    let isVar = false;
    if (/^varip\s+/.test(s)) {
      isVar = true;
      s = s.replace(/^varip\s+/, "");
    } else if (/^var\s+/.test(s)) {
      isVar = true;
      s = s.replace(/^var\s+/, "");
    }
    s = s.replace(/^(series|simple|const)\s+/, "");
    s = s.replace(/^(float|int|bool|string|color|line|label|box|table)\s+/, "");
    return { isVar, text: s };
  }

  function splitAssignStatement(stmt) {
    // Detects tuple `[a, b] = expr` or single `name := expr` / `name = expr`
    let p = 0;
    let b = 0;
    let c = 0;
    let inStr = null;
    for (let i = 0; i < stmt.length; i++) {
      const ch = stmt[i];
      if (inStr) {
        if (ch === "\\" && i + 1 < stmt.length) i++;
        else if (ch === inStr) inStr = null;
      } else {
        if (ch === '"' || ch === "'") inStr = ch;
        else if (ch === "(") p++;
        else if (ch === ")") p--;
        else if (ch === "[") b++;
        else if (ch === "]") b--;
        else if (ch === "{") c++;
        else if (ch === "}") c--;
        else if (p === 0 && c === 0 && b === 0) {
          if (ch === ":" && stmt[i + 1] === "=") {
            return {
              op: ":=",
              lhs: stmt.slice(0, i).trim(),
              rhs: stmt.slice(i + 2).trim()
            };
          }
          if (ch === "=" && stmt[i + 1] !== "=" && stmt[i - 1] !== "!" && stmt[i - 1] !== "<" && stmt[i - 1] !== ">") {
            return {
              op: "=",
              lhs: stmt.slice(0, i).trim(),
              rhs: stmt.slice(i + 1).trim()
            };
          }
        }
      }
    }
    return null;
  }

  function transpilePine(source) {
    const rawLines = stripCommentsAndJoin(source);
    const { title, overlay, remaining } = parseIndicatorHeader(rawLines);

    const stateCounter = { calls: 0, hists: 0 };
    const persistentVars = new Set();
    const allVars = new Set();
    const scopeStack = [new Set()];
    const indentStack = [0];
    const bodyLines = [];
    const varInitLines = [];

    const closeBlocksToIndent = (targetIndent) => {
      while (indentStack.length > 1 && targetIndent <= indentStack[indentStack.length - 1]) {
        indentStack.pop();
        scopeStack.pop();
        bodyLines.push("}");
      }
    };

    const currentScopeHas = (name) => {
      for (let k = scopeStack.length - 1; k >= 0; k--) {
        if (scopeStack[k].has(name)) return true;
      }
      return false;
    };

    const declareInCurrentScope = (name) => {
      scopeStack[scopeStack.length - 1].add(name);
      allVars.add(name);
    };

    for (const item of remaining) {
      const indent = item.text.search(/\S/);
      const trimmed = item.text.trim();
      if (!trimmed) continue;

      closeBlocksToIndent(indent);

      // Control flow
      if (/^else\s+if\b/.test(trimmed)) {
        const condRaw = trimmed.replace(/^else\s+if\b/, "").trim();
        const condJs = rewriteCallsAndHistory(replaceLogicalKeywords(condRaw), stateCounter, allVars);
        bodyLines.push(`else if (__truthy(${condJs})) {`);
        indentStack.push(indent);
        scopeStack.push(new Set());
        continue;
      }
      if (/^else\b/.test(trimmed)) {
        bodyLines.push("else {");
        indentStack.push(indent);
        scopeStack.push(new Set());
        continue;
      }
      if (/^if\b/.test(trimmed)) {
        const condRaw = trimmed.replace(/^if\b/, "").trim();
        const condJs = rewriteCallsAndHistory(replaceLogicalKeywords(condRaw), stateCounter, allVars);
        bodyLines.push(`if (__truthy(${condJs})) {`);
        indentStack.push(indent);
        scopeStack.push(new Set());
        continue;
      }
      const forMatch = /^for\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+?)\s+to\s+(.+?)(?:\s+by\s+(.+))?$/.exec(trimmed);
      if (forMatch) {
        const [, loopVar, startRaw, endRaw, stepRaw] = forMatch;
        const sJs = rewriteCallsAndHistory(replaceLogicalKeywords(startRaw), stateCounter, allVars);
        const eJs = rewriteCallsAndHistory(replaceLogicalKeywords(endRaw), stateCounter, allVars);
        const stepJs = stepRaw ? rewriteCallsAndHistory(replaceLogicalKeywords(stepRaw), stateCounter, allVars) : "1";
        declareInCurrentScope(loopVar);
        bodyLines.push(`for (let ${loopVar} = ${sJs}; ${loopVar} <= ${eJs}; ${loopVar} += ${stepJs}) {`);
        indentStack.push(indent);
        scopeStack.push(new Set());
        continue;
      }

      const { isVar, text } = stripTypePrefix(trimmed);
      const assign = splitAssignStatement(text);

      if (assign) {
        const rhsJs = rewriteCallsAndHistory(replaceLogicalKeywords(assign.rhs), stateCounter, allVars);

        if (assign.lhs.startsWith("[") && assign.lhs.endsWith("]")) {
          const names = assign.lhs
            .slice(1, -1)
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);
          const allNew = names.every((n) => !currentScopeHas(n));
          for (const n of names) declareInCurrentScope(n);
          if (allNew) {
            bodyLines.push(`let [${names.join(", ")}] = ${rhsJs};`);
          } else {
            for (const n of names) {
              if (!currentScopeHas(n)) persistentVars.add(n);
            }
            bodyLines.push(`([${names.join(", ")}] = ${rhsJs});`);
          }
          continue;
        }

        const lhsName = assign.lhs;
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(lhsName)) {
          throw new Error(`Satır ${item.lineNo}: Geçersiz değişken adı "${lhsName}"`);
        }

        if (isVar) {
          persistentVars.add(lhsName);
          allVars.add(lhsName);
          bodyLines.push(`if (__i === 0) { ${lhsName} = ${rhsJs}; }`);
          continue;
        }

        if (assign.op === ":=") {
          bodyLines.push(`${lhsName} = ${rhsJs};`);
        } else if (currentScopeHas(lhsName) || persistentVars.has(lhsName)) {
          bodyLines.push(`${lhsName} = ${rhsJs};`);
        } else {
          declareInCurrentScope(lhsName);
          bodyLines.push(`let ${lhsName} = ${rhsJs};`);
        }
        continue;
      }

      // Expression statement (plot, hline, plotshape, bgcolor, etc.)
      const exprJs = rewriteCallsAndHistory(replaceLogicalKeywords(text), stateCounter, allVars);
      bodyLines.push(`${exprJs};`);
    }

    closeBlocksToIndent(-1);

    const persistDecls = Array.from(persistentVars).map((v) => `let ${v} = NaN;`).join("\n");
    const saveKeys = Array.from(allVars).filter((v) => scopeStack[0].has(v) || persistentVars.has(v));
    const saveLine = saveKeys.length
      ? `__saveVars({ ${saveKeys.join(", ")} });`
      : "";

    const fnSource = `
      const { color, plot, shape, location, size, line, hline, strategy } = __consts;
      ${persistDecls}
      for (let __i = 0; __i < __len; __i++) {
        const __b = __bars[__i];
        const open = __b.open;
        const high = __b.high;
        const low = __b.low;
        const close = __b.close;
        const volume = __b.volume || 0;
        const hl2 = (high + low) * 0.5;
        const hlc3 = (high + low + close) / 3;
        const ohlc4 = (open + high + low + close) * 0.25;
        const bar_index = __i;
        const time = __b.time;
        __beginBar(__i);
        ${bodyLines.join("\n")}
        ${saveLine}
      }
    `;

    return { title, overlay, fnSource };
  }

  function runPineScript(source, bars, options = {}) {
    if (!bars || !bars.length) {
      return {
        title: "Özel İndikatör",
        overlay: false,
        inputs: [],
        plots: [],
        hlines: [],
        markers: [],
        strategyEvents: [],
        bgColors: []
      };
    }

    const inputOverrides = options?.inputOverrides || {};
    const plotOverrides = options?.plotOverrides || {};

    const { title, overlay, fnSource } = transpilePine(source);
    let compiled;
    try {
      compiled = new Function(
        "__bars",
        "__len",
        "__consts",
        "__beginBar",
        "__saveVars",
        "__builtin",
        "__varHist",
        "__exprHist",
        "__ta",
        "__input",
        "__strategy",
        "__out",
        "__math",
        "__colorFn",
        "__isNa",
        "__nz",
        "__truthy",
        fnSource
      );
    } catch (err) {
      throw new Error(`Pine Script sözdizimi hatası: ${err.message}`);
    }

    const len = bars.length;
    let curIdx = 0;
    const varHistory = new Map();
    const exprHistory = new Map();
    const taStates = new Map();
    const inputsMap = new Map();
    const plotsMap = new Map();
    const hlinesMap = new Map();
    const markers = [];
    const strategyEvents = [];
    const bgColors = new Array(len).fill(null);

    const __beginBar = (i) => {
      curIdx = i;
    };

    const __saveVars = (obj) => {
      for (const [k, v] of Object.entries(obj)) {
        let arr = varHistory.get(k);
        if (!arr) {
          arr = new Array(len).fill(NaN);
          varHistory.set(k, arr);
        }
        arr[curIdx] = v;
      }
    };

    const __builtin = (name, off = 0) => {
      const targetIdx = curIdx - Math.floor(off);
      if (targetIdx < 0 || targetIdx >= len) return NaN;
      const b = bars[targetIdx];
      switch (name) {
        case "open": return b.open;
        case "high": return b.high;
        case "low": return b.low;
        case "close": return b.close;
        case "volume": return b.volume || 0;
        case "hl2": return (b.high + b.low) * 0.5;
        case "hlc3": return (b.high + b.low + b.close) / 3;
        case "ohlc4": return (b.open + b.high + b.low + b.close) * 0.25;
        case "bar_index": return targetIdx;
        case "time": return b.time;
        default: return NaN;
      }
    };

    const __varHist = (name, off = 0) => {
      const targetIdx = curIdx - Math.floor(off);
      if (targetIdx < 0 || targetIdx >= len) return NaN;
      const arr = varHistory.get(name);
      return arr ? arr[targetIdx] : NaN;
    };

    const __exprHist = (id, val, off = 0) => {
      let arr = exprHistory.get(id);
      if (!arr) {
        arr = new Array(len).fill(NaN);
        exprHistory.set(id, arr);
      }
      arr[curIdx] = val;
      const targetIdx = curIdx - Math.floor(off);
      if (targetIdx < 0 || targetIdx >= len) return NaN;
      return arr[targetIdx];
    };

    const getState = (id, initFn) => {
      let s = taStates.get(id);
      if (!s) {
        s = initFn();
        taStates.set(id, s);
      }
      return s;
    };

    const __ta = (fn, id, pos, kw) => {
      switch (fn) {
        case "sma": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 14));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > p) st.buf.shift();
          if (st.buf.length < p) return NaN;
          let sum = 0;
          for (const v of st.buf) {
            if (isNaVal(v)) return NaN;
            sum += v;
          }
          return sum / p;
        }
        case "ema": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 14));
          const st = getState(id, () => ({ sum: 0, count: 0, ema: NaN }));
          if (isNaVal(src)) return st.ema;
          if (p === 1) {
            st.ema = src;
            return src;
          }
          if (isNaVal(st.ema)) {
            st.sum += src;
            st.count++;
            if (st.count === p) {
              st.ema = st.sum / p;
            }
          } else {
            const alpha = 2 / (p + 1);
            st.ema = alpha * src + (1 - alpha) * st.ema;
          }
          return st.ema;
        }
        case "rma": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 14));
          const st = getState(id, () => ({ sum: 0, count: 0, rma: NaN }));
          if (isNaVal(src)) return st.rma;
          if (p === 1) {
            st.rma = src;
            return src;
          }
          if (isNaVal(st.rma)) {
            st.sum += src;
            st.count++;
            if (st.count === p) {
              st.rma = st.sum / p;
            }
          } else {
            const alpha = 1 / p;
            st.rma = alpha * src + (1 - alpha) * st.rma;
          }
          return st.rma;
        }
        case "wma": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 14));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > p) st.buf.shift();
          if (st.buf.length < p) return NaN;
          let num = 0;
          let den = 0;
          for (let k = 0; k < p; k++) {
            if (isNaVal(st.buf[k])) return NaN;
            const w = k + 1;
            num += st.buf[k] * w;
            den += w;
          }
          return num / den;
        }
        case "vwma": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 14));
          const st = getState(id, () => ({ buf: [], vbuf: [] }));
          st.buf.push(src);
          st.vbuf.push(bars[curIdx].volume || 0);
          if (st.buf.length > p) {
            st.buf.shift();
            st.vbuf.shift();
          }
          if (st.buf.length < p) return NaN;
          let pv = 0;
          let vs = 0;
          for (let k = 0; k < p; k++) {
            if (isNaVal(st.buf[k])) return NaN;
            pv += st.buf[k] * st.vbuf[k];
            vs += st.vbuf[k];
          }
          return vs > 0 ? pv / vs : NaN;
        }
        case "vwap": {
          const b = bars[curIdx];
          const src = pos[0] ?? (b.high + b.low + b.close) / 3;
          const vol = b.volume || 0;
          const day = istanbulDayFmt.format(new Date(b.time * 1000));
          const st = getState(id, () => ({ day: null, pv: 0, vs: 0 }));
          if (day !== st.day) {
            st.day = day;
            st.pv = 0;
            st.vs = 0;
          }
          if (!isNaVal(src)) {
            st.pv += src * vol;
            st.vs += vol;
          }
          return st.vs > 0 ? st.pv / st.vs : src;
        }
        case "tr": {
          const handleNa = kw.handle_na ?? pos[0] ?? false;
          const b = bars[curIdx];
          if (curIdx === 0) return handleNa ? b.high - b.low : NaN;
          const prevC = bars[curIdx - 1].close;
          return Math.max(b.high - b.low, Math.abs(b.high - prevC), Math.abs(b.low - prevC));
        }
        case "atr": {
          const p = Math.max(1, Math.floor(kw.length ?? pos[0] ?? 14));
          const tr = __ta("tr", `${id}_tr`, [true], {});
          return __ta("rma", `${id}_rma`, [tr, p], {});
        }
        case "rsi": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 14));
          const st = getState(id, () => ({ prev: NaN }));
          let up = NaN;
          let dn = NaN;
          if (!isNaVal(src) && !isNaVal(st.prev)) {
            const chg = src - st.prev;
            up = chg > 0 ? chg : 0;
            dn = chg < 0 ? -chg : 0;
          }
          st.prev = src;
          const rUp = __ta("rma", `${id}_u`, [up, p], {});
          const rDn = __ta("rma", `${id}_d`, [dn, p], {});
          if (isNaVal(rUp) || isNaVal(rDn)) return NaN;
          if (rDn === 0) return rUp === 0 ? 50 : 100;
          const rs = rUp / rDn;
          return 100 - 100 / (1 + rs);
        }
        case "macd": {
          const src = kw.source ?? pos[0];
          const f = Math.max(1, Math.floor(kw.fastlen ?? pos[1] ?? 12));
          const s = Math.max(1, Math.floor(kw.slowlen ?? pos[2] ?? 26));
          const sig = Math.max(1, Math.floor(kw.siglen ?? pos[3] ?? 9));
          const eFast = __ta("ema", `${id}_f`, [src, f], {});
          const eSlow = __ta("ema", `${id}_s`, [src, s], {});
          const macdLine = eFast - eSlow;
          const sigLine = __ta("ema", `${id}_sig`, [macdLine, sig], {});
          const hist = macdLine - sigLine;
          return [macdLine, sigLine, hist];
        }
        case "stdev": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 20));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > p) st.buf.shift();
          if (st.buf.length < p) return NaN;
          let sum = 0;
          for (const v of st.buf) {
            if (isNaVal(v)) return NaN;
            sum += v;
          }
          const mean = sum / p;
          let sq = 0;
          for (const v of st.buf) {
            const d = v - mean;
            sq += d * d;
          }
          return Math.sqrt(sq / p);
        }
        case "bb": {
          const src = kw.series ?? kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 20));
          const mult = Number(kw.mult ?? pos[2] ?? 2);
          const mid = __ta("sma", `${id}_mid`, [src, p], {});
          const dev = __ta("stdev", `${id}_sd`, [src, p], {}) * mult;
          return [mid, mid + dev, mid - dev];
        }
        case "supertrend": {
          const factor = Number(kw.factor ?? pos[0] ?? 3);
          const atrPeriod = Math.max(1, Math.floor(kw.atrPeriod ?? pos[1] ?? 10));
          const atr = __ta("atr", `${id}_atr`, [atrPeriod], {});
          const b = bars[curIdx];
          const src = (b.high + b.low) * 0.5;
          const st = getState(id, () => ({ upperBand: NaN, lowerBand: NaN, prevUpper: NaN, prevLower: NaN, stVal: NaN, dir: 1 }));
          if (isNaVal(atr)) return [NaN, NaN];

          let upperBand = src + factor * atr;
          let lowerBand = src - factor * atr;
          const prevC = curIdx > 0 ? bars[curIdx - 1].close : b.close;

          if (!isNaVal(st.prevLower)) {
            lowerBand = lowerBand > st.prevLower || prevC < st.prevLower ? lowerBand : st.prevLower;
          }
          if (!isNaVal(st.prevUpper)) {
            upperBand = upperBand < st.prevUpper || prevC > st.prevUpper ? upperBand : st.prevUpper;
          }

          let dir;
          if (isNaVal(st.stVal)) {
            dir = 1;
          } else if (st.stVal === st.prevUpper) {
            dir = b.close > upperBand ? -1 : 1;
          } else {
            dir = b.close < lowerBand ? 1 : -1;
          }

          const supertrend = dir === -1 ? lowerBand : upperBand;
          st.prevUpper = upperBand;
          st.prevLower = lowerBand;
          st.stVal = supertrend;
          st.dir = dir;
          return [supertrend, dir];
        }
        case "highest": {
          const hasTwo = pos.length >= 2 || kw.source != null;
          const src = hasTwo ? (kw.source ?? pos[0]) : bars[curIdx].high;
          const p = Math.max(1, Math.floor(kw.length ?? (hasTwo ? pos[1] : pos[0]) ?? 14));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > p) st.buf.shift();
          if (st.buf.length < p) return NaN;
          let mx = -Infinity;
          for (const v of st.buf) {
            if (isNaVal(v)) return NaN;
            if (v > mx) mx = v;
          }
          return mx;
        }
        case "lowest": {
          const hasTwo = pos.length >= 2 || kw.source != null;
          const src = hasTwo ? (kw.source ?? pos[0]) : bars[curIdx].low;
          const p = Math.max(1, Math.floor(kw.length ?? (hasTwo ? pos[1] : pos[0]) ?? 14));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > p) st.buf.shift();
          if (st.buf.length < p) return NaN;
          let mn = Infinity;
          for (const v of st.buf) {
            if (isNaVal(v)) return NaN;
            if (v < mn) mn = v;
          }
          return mn;
        }
        case "crossover": {
          const a = pos[0];
          const b = pos[1];
          const st = getState(id, () => ({ pa: NaN, pb: NaN }));
          const res = !isNaVal(st.pa) && !isNaVal(st.pb) && !isNaVal(a) && !isNaVal(b) && st.pa <= st.pb && a > b;
          st.pa = a;
          st.pb = b;
          return res;
        }
        case "crossunder": {
          const a = pos[0];
          const b = pos[1];
          const st = getState(id, () => ({ pa: NaN, pb: NaN }));
          const res = !isNaVal(st.pa) && !isNaVal(st.pb) && !isNaVal(a) && !isNaVal(b) && st.pa >= st.pb && a < b;
          st.pa = a;
          st.pb = b;
          return res;
        }
        case "cross": {
          const a = pos[0];
          const b = pos[1];
          const st = getState(id, () => ({ pa: NaN, pb: NaN }));
          const res =
            !isNaVal(st.pa) && !isNaVal(st.pb) && !isNaVal(a) && !isNaVal(b) &&
            ((st.pa <= st.pb && a > b) || (st.pa >= st.pb && a < b));
          st.pa = a;
          st.pb = b;
          return res;
        }
        case "change": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 1));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length <= p) return NaN;
          const prev = st.buf[st.buf.length - 1 - p];
          if (st.buf.length > p + 2) st.buf.shift();
          return src - prev;
        }
        case "mom": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 10));
          return __ta("change", id, [src, p], {});
        }
        case "roc": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 9));
          const chg = __ta("change", id, [src, p], {});
          const prev = src - chg;
          return prev !== 0 ? (100 * chg) / prev : NaN;
        }
        case "stoch": {
          const src = kw.source ?? pos[0];
          const hi = kw.high ?? pos[1];
          const lo = kw.low ?? pos[2];
          const p = Math.max(1, Math.floor(kw.length ?? pos[3] ?? 14));
          const hh = __ta("highest", `${id}_h`, [hi, p], {});
          const ll = __ta("lowest", `${id}_l`, [lo, p], {});
          return hh !== ll ? ((src - ll) / (hh - ll)) * 100 : 50;
        }
        case "cci": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 20));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > p) st.buf.shift();
          if (st.buf.length < p) return NaN;
          let sum = 0;
          for (const v of st.buf) {
            if (isNaVal(v)) return NaN;
            sum += v;
          }
          const mean = sum / p;
          let devSum = 0;
          for (const v of st.buf) devSum += Math.abs(v - mean);
          const meanDev = devSum / p;
          return meanDev !== 0 ? (src - mean) / (0.015 * meanDev) : 0;
        }
        case "mfi": {
          const src = kw.source ?? pos[0];
          const p = Math.max(1, Math.floor(kw.length ?? pos[1] ?? 14));
          const st = getState(id, () => ({ prev: NaN, posBuf: [], negBuf: [] }));
          const vol = bars[curIdx].volume || 0;
          let posFlow = 0;
          let negFlow = 0;
          if (!isNaVal(st.prev)) {
            if (src > st.prev) posFlow = src * vol;
            else if (src < st.prev) negFlow = src * vol;
          }
          st.prev = src;
          st.posBuf.push(posFlow);
          st.negBuf.push(negFlow);
          if (st.posBuf.length > p) {
            st.posBuf.shift();
            st.negBuf.shift();
          }
          if (st.posBuf.length < p) return NaN;
          const pSum = st.posBuf.reduce((a, b) => a + b, 0);
          const nSum = st.negBuf.reduce((a, b) => a + b, 0);
          if (nSum === 0) return pSum === 0 ? 50 : 100;
          return 100 - 100 / (1 + pSum / nSum);
        }
        case "pivothigh": {
          const hasSrc = pos.length >= 3 || kw.source != null;
          const src = hasSrc ? (kw.source ?? pos[0]) : bars[curIdx].high;
          const left = Math.max(1, Math.floor(kw.leftbars ?? (hasSrc ? pos[1] : pos[0]) ?? 3));
          const right = Math.max(1, Math.floor(kw.rightbars ?? (hasSrc ? pos[2] : pos[1]) ?? 3));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > left + right + 1) st.buf.shift();
          if (st.buf.length < left + right + 1) return NaN;
          const val = st.buf[left];
          if (isNaVal(val)) return NaN;
          for (let k = 0; k < left; k++) if (st.buf[k] > val) return NaN;
          for (let k = left + 1; k < st.buf.length; k++) if (st.buf[k] >= val) return NaN;
          return val;
        }
        case "pivotlow": {
          const hasSrc = pos.length >= 3 || kw.source != null;
          const src = hasSrc ? (kw.source ?? pos[0]) : bars[curIdx].low;
          const left = Math.max(1, Math.floor(kw.leftbars ?? (hasSrc ? pos[1] : pos[0]) ?? 3));
          const right = Math.max(1, Math.floor(kw.rightbars ?? (hasSrc ? pos[2] : pos[1]) ?? 3));
          const st = getState(id, () => ({ buf: [] }));
          st.buf.push(src);
          if (st.buf.length > left + right + 1) st.buf.shift();
          if (st.buf.length < left + right + 1) return NaN;
          const val = st.buf[left];
          if (isNaVal(val)) return NaN;
          for (let k = 0; k < left; k++) if (st.buf[k] < val) return NaN;
          for (let k = left + 1; k < st.buf.length; k++) if (st.buf[k] <= val) return NaN;
          return val;
        }
        default:
          throw new Error(`Desteklenmeyen ta.${fn}() fonksiyonu`);
      }
    };

    const __input = (kind, callId, pos, kw, rawSrcName = null) => {
      const key = `in_${callId}`;
      const defRaw = kind === "source"
        ? (rawSrcName || "close")
        : kw.defval !== undefined
        ? kw.defval
        : pos.length > 0
        ? pos[0]
        : kind === "bool"
        ? false
        : kind === "string"
        ? ""
        : 0;
      const inTitle = kw.title ?? (typeof pos[1] === "string" ? pos[1] : `Parametre ${inputsMap.size + 1}`);
      const hasOv = Object.prototype.hasOwnProperty.call(inputOverrides, key) && inputOverrides[key] !== undefined;
      const chosen = hasOv ? inputOverrides[key] : defRaw;

      let outVal = chosen;
      let storedVal = chosen;
      if (kind === "int") {
        const nVal = Math.round(Number(chosen));
        outVal = Number.isFinite(nVal) ? nVal : Math.round(Number(defRaw) || 0);
        storedVal = outVal;
      } else if (kind === "float") {
        const nVal = Number(chosen);
        outVal = Number.isFinite(nVal) ? nVal : (Number(defRaw) || 0);
        storedVal = outVal;
      } else if (kind === "bool") {
        outVal = Boolean(chosen);
        storedVal = outVal;
      } else if (kind === "color") {
        outVal = toHexColor(String(chosen));
        storedVal = outVal;
      } else if (kind === "source") {
        const srcKey = String(chosen || "close").toLowerCase();
        storedVal = srcKey;
        const b = bars[curIdx];
        if (srcKey === "open") outVal = b.open;
        else if (srcKey === "high") outVal = b.high;
        else if (srcKey === "low") outVal = b.low;
        else if (srcKey === "hl2") outVal = (b.high + b.low) * 0.5;
        else if (srcKey === "hlc3") outVal = (b.high + b.low + b.close) / 3;
        else if (srcKey === "ohlc4") outVal = (b.open + b.high + b.low + b.close) * 0.25;
        else outVal = b.close;
      } else {
        if (typeof defRaw === "number") {
          const nVal = Number(chosen);
          outVal = Number.isFinite(nVal) ? nVal : defRaw;
        } else if (typeof defRaw === "boolean") {
          outVal = Boolean(chosen);
        } else {
          outVal = String(chosen ?? "");
        }
        storedVal = outVal;
      }

      if (!inputsMap.has(key)) {
        inputsMap.set(key, {
          key,
          kind,
          title: String(inTitle),
          defval: defRaw,
          value: storedVal,
          minval: kw.minval ?? null,
          maxval: kw.maxval ?? null,
          step: kw.step ?? (kind === "int" ? 1 : kind === "float" ? 0.1 : null),
          options: Array.isArray(kw.options) ? kw.options : null
        });
      }
      return outVal;
    };

    const __strategy = (fnName, callId, pos, kw) => {
      if (fnName === "entry") {
        const idName = kw.id ?? pos[0] ?? "Giriş";
        const dir = kw.direction ?? pos[1] ?? "long";
        const side = String(dir).toLowerCase() === "short" ? "sell" : "buy";
        strategyEvents.push({
          idx: curIdx,
          time: bars[curIdx].time,
          side,
          label: String(idName)
        });
      } else if (fnName === "close" || fnName === "close_all" || fnName === "exit") {
        strategyEvents.push({
          idx: curIdx,
          time: bars[curIdx].time,
          side: "sell",
          label: String(kw.id ?? pos[0] ?? fnName)
        });
      }
      return null;
    };

    const __out = (kind, id, pos, kw) => {
      if (kind === "plot") {
        const seriesVal = kw.series ?? pos[0];
        const pTitle = kw.title ?? (typeof pos[1] === "string" ? pos[1] : `Çizgi ${plotsMap.size + 1}`);
        const pColor = toHexColor(kw.color ?? (typeof pos[2] === "string" ? pos[2] : "#2962ff"));
        const pWidth = Number(kw.linewidth ?? pos[3] ?? 2) || 2;
        const pStyle = kw.style ?? pos[4] ?? "line";
        const plotKey = `plot_${id}`;
        const ov = plotOverrides[plotKey] || null;

        let entry = plotsMap.get(id);
        if (!entry) {
          entry = {
            id,
            key: plotKey,
            title: pTitle,
            color: ov?.color || pColor,
            defaultColor: pColor,
            linewidth: ov?.linewidth != null ? Number(ov.linewidth) : pWidth,
            defaultLinewidth: pWidth,
            visible: ov?.visible !== false,
            style: pStyle,
            values: new Array(len).fill(null),
            colors: new Array(len).fill(null)
          };
          plotsMap.set(id, entry);
        }
        entry.values[curIdx] = isNaVal(seriesVal) ? null : Number(seriesVal);
        entry.colors[curIdx] = ov?.color || pColor;
        return null;
      }

      if (kind === "hline") {
        if (curIdx === len - 1) {
          const price = Number(kw.price ?? pos[0]);
          if (Number.isFinite(price)) {
            hlinesMap.set(id, {
              id,
              price,
              title: kw.title ?? (typeof pos[1] === "string" ? pos[1] : ""),
              color: toHexColor(kw.color ?? pos[2] ?? "#787b86"),
              linestyle: kw.linestyle ?? pos[3] ?? "dashed"
            });
          }
        }
        return null;
      }

      if (kind === "plotshape") {
        const cond = kw.series ?? pos[0];
        if (__truthy(cond)) {
          markers.push({
            time: bars[curIdx].time,
            position: kw.location ?? pos[3] ?? "aboveBar",
            color: toHexColor(kw.color ?? pos[4] ?? "#26a69a"),
            shape: kw.style ?? pos[2] ?? "arrowUp",
            title: String(kw.title ?? pos[1] ?? ""),
            text: String(kw.text ?? pos[6] ?? kw.title ?? pos[1] ?? "")
          });
        }
        return null;
      }

      if (kind === "bgcolor") {
        const col = kw.color ?? pos[0];
        if (col && typeof col === "string") {
          bgColors[curIdx] = col;
        }
        return null;
      }

      return null;
    };

    const __math = (fn, pos) => {
      if (fn === "max") return Math.max(...pos);
      if (fn === "min") return Math.min(...pos);
      if (fn === "avg") return pos.reduce((a, b) => a + b, 0) / Math.max(1, pos.length);
      if (typeof Math[fn] === "function") return Math[fn](...pos);
      throw new Error(`Desteklenmeyen math.${fn}() fonksiyonu`);
    };

    const __colorFn = (fn, pos, kw) => {
      if (fn === "new") {
        return toHexColor(kw.color ?? pos[0], kw.transp ?? pos[1] ?? 0);
      }
      if (fn === "rgb") {
        const r = pos[0] ?? 0;
        const g = pos[1] ?? 0;
        const b = pos[2] ?? 0;
        const transp = pos[3] ?? 0;
        const a = Math.max(0, Math.min(1, 1 - transp / 100));
        return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
      }
      return COLOR_MAP[fn] || "#2962ff";
    };

    const __truthy = (v) => Boolean(v) && !isNaVal(v);

    try {
      compiled(
        bars,
        len,
        BUILTIN_CONSTS,
        __beginBar,
        __saveVars,
        __builtin,
        __varHist,
        __exprHist,
        __ta,
        __input,
        __strategy,
        __out,
        __math,
        __colorFn,
        isNaVal,
        nzVal,
        __truthy
      );
    } catch (err) {
      throw new Error(`Pine Script çalışma hatası: ${err.message}`);
    }

    return {
      title,
      overlay,
      inputs: Array.from(inputsMap.values()),
      plots: Array.from(plotsMap.values()),
      hlines: Array.from(hlinesMap.values()),
      markers,
      strategyEvents,
      bgColors
    };
  }

  function summarizePineTrades(closedTrades, openTrade, bars) {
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

    const combined = [...closedTrades];
    if (openTrade) {
      combined.push(openTrade);
      const mtmEq = equity * (1 + openTrade.pnlPct / 100);
      if (equityCurve.length) {
        equityCurve.push({ time: openTrade.exitTime, value: Number(mtmEq.toFixed(2)) });
      }
    }

    return {
      closedCount,
      totalTrades: combined.length,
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
      trades: combined.slice(-300).reverse()
    };
  }

  function computePineBacktest(res, bars) {
    if (!bars || !bars.length || !res) {
      return {
        ...summarizePineTrades([], null, bars || []),
        ruleLabel: "Sinyal yok",
        barCount: 0,
        fromTime: 0,
        toTime: 0
      };
    }

    const n = bars.length;
    const buyArr = new Array(n).fill(false);
    const sellArr = new Array(n).fill(false);
    let ruleLabel = "Bu göstergede otomatik AL/SAT kuralı bulunamadı";

    if (res.strategyEvents?.length > 0) {
      for (const ev of res.strategyEvents) {
        if (ev.idx >= 0 && ev.idx < n) {
          if (ev.side === "buy") buyArr[ev.idx] = true;
          else sellArr[ev.idx] = true;
        }
      }
      ruleLabel = "Pine Strateji (strategy.entry / close)";
    } else if (res.markers?.length > 0) {
      const timeToIdx = new Map();
      for (let i = 0; i < n; i++) timeToIdx.set(bars[i].time, i);
      const buyRx = /\b(al|buy|long|giriş|giris|bull|alış|alis)\b|↑|▲/i;
      const sellRx = /\b(sat|sell|short|çıkış|cikis|exit|bear|satış|satis|stop)\b|↓|▼/i;
      for (const m of res.markers) {
        const idx = timeToIdx.get(m.time);
        if (idx == null) continue;
        const label = `${m.text || ""} ${m.title || ""}`.trim();
        if (buyRx.test(label) && !sellRx.test(label)) {
          buyArr[idx] = true;
        } else if (sellRx.test(label) && !buyRx.test(label)) {
          sellArr[idx] = true;
        } else if (m.position === "belowBar" || m.shape === "arrowUp") {
          buyArr[idx] = true;
        } else if (m.position === "aboveBar" || m.shape === "arrowDown") {
          sellArr[idx] = true;
        }
      }
      ruleLabel = "Sinyal Etiketleri (plotshape AL → SAT)";
    } else if (!res.overlay && res.hlines?.length >= 2 && res.plots?.length >= 1) {
      const sortedH = [...res.hlines].sort((a, b) => a.price - b.price);
      const loLine = sortedH[0].price;
      const hiLine = sortedH[sortedH.length - 1].price;
      const vals = res.plots[0].values || [];
      for (let i = 1; i < n; i++) {
        if (vals[i - 1] != null && vals[i] != null) {
          if (vals[i - 1] <= loLine && vals[i] > loLine) buyArr[i] = true;
          if (vals[i - 1] >= hiLine && vals[i] < hiLine) sellArr[i] = true;
        }
      }
      ruleLabel = `Osilatör Kesişimi (${loLine}↑ / ${hiLine}↓)`;
    } else if (!res.overlay && res.plots?.length >= 2) {
      const nonHist = res.plots.filter((p) => p.style !== "histogram");
      const linePair = nonHist.length >= 2 ? nonHist : res.plots;
      const a = linePair[0];
      const b = linePair[1];
      for (let i = 1; i < n; i++) {
        const pa = a.values[i - 1];
        const ca = a.values[i];
        const pb = b.values[i - 1];
        const cb = b.values[i];
        if (pa != null && ca != null && pb != null && cb != null) {
          if (pa <= pb && ca > cb) buyArr[i] = true;
          if (pa >= pb && ca < cb) sellArr[i] = true;
        }
      }
      ruleLabel = `${a.title} / ${b.title} Kesişimi`;
    } else if (res.overlay && res.plots?.length === 2) {
      const a = res.plots[0];
      const b = res.plots[1];
      for (let i = 1; i < n; i++) {
        const pa = a.values[i - 1];
        const ca = a.values[i];
        const pb = b.values[i - 1];
        const cb = b.values[i];
        if (pa != null && ca != null && pb != null && cb != null) {
          if (pa <= pb && ca > cb) buyArr[i] = true;
          if (pa >= pb && ca < cb) sellArr[i] = true;
        }
      }
      ruleLabel = `${a.title} / ${b.title} Kesişimi`;
    } else if (res.overlay && res.plots?.length === 3) {
      const avgVal = (p) => {
        let sum = 0;
        let cnt = 0;
        for (const v of p.values) {
          if (v != null && Number.isFinite(v)) { sum += v; cnt++; }
        }
        return cnt > 0 ? sum / cnt : 0;
      };
      const sortedPlots = [...res.plots].sort((p1, p2) => avgVal(p1) - avgVal(p2));
      const loPlot = sortedPlots[0];
      const hiPlot = sortedPlots[2];
      for (let i = 1; i < n; i++) {
        const pLo = loPlot.values[i - 1];
        const cLo = loPlot.values[i];
        const pHi = hiPlot.values[i - 1];
        const cHi = hiPlot.values[i];
        if (pLo != null && cLo != null && bars[i - 1].close <= pLo && bars[i].close > cLo) {
          buyArr[i] = true;
        }
        if (pHi != null && cHi != null && bars[i - 1].close >= pHi && bars[i].close < cHi) {
          sellArr[i] = true;
        }
      }
      ruleLabel = `Alt (${loPlot.title}) / Üst (${hiPlot.title}) Bant Kesişimi`;
    } else if (res.overlay && res.plots?.length === 1) {
      const p = res.plots[0];
      for (let i = 1; i < n; i++) {
        const prevV = p.values[i - 1];
        const curV = p.values[i];
        if (prevV != null && curV != null) {
          if (bars[i - 1].close <= prevV && bars[i].close > curV) buyArr[i] = true;
          if (bars[i - 1].close >= prevV && bars[i].close < curV) sellArr[i] = true;
        }
      }
      ruleLabel = `Fiyat / ${p.title} Kesişimi`;
    }

    const closedTrades = [];
    let openSig = null;
    for (let i = 0; i < n; i++) {
      if (!openSig && buyArr[i]) {
        openSig = {
          entryIdx: i,
          entryTime: bars[i].time,
          entryPrice: bars[i].close,
          modelLabel: res.title || "Özel İndikatör"
        };
      } else if (openSig && sellArr[i]) {
        const exitPx = bars[i].close;
        const pnlPct = openSig.entryPrice > 0 ? ((exitPx - openSig.entryPrice) / openSig.entryPrice) * 100 : 0;
        closedTrades.push({
          entryIdx: openSig.entryIdx,
          exitIdx: i,
          entryTime: openSig.entryTime,
          exitTime: bars[i].time,
          entryPrice: openSig.entryPrice,
          exitPrice: exitPx,
          pnlPct,
          barsHeld: Math.max(1, i - openSig.entryIdx),
          modelLabel: res.title || "Özel İndikatör",
          reason: "SAT",
          open: false
        });
        openSig = null;
      }
    }

    let openTrade = null;
    if (openSig) {
      const lastPx = bars[n - 1].close;
      const pnlPct = openSig.entryPrice > 0 ? ((lastPx - openSig.entryPrice) / openSig.entryPrice) * 100 : 0;
      openTrade = {
        entryIdx: openSig.entryIdx,
        exitIdx: n - 1,
        entryTime: openSig.entryTime,
        exitTime: bars[n - 1].time,
        entryPrice: openSig.entryPrice,
        exitPrice: lastPx,
        pnlPct,
        barsHeld: Math.max(0, (n - 1) - openSig.entryIdx),
        modelLabel: res.title || "Özel İndikatör",
        reason: "Açık Pozisyon",
        open: true
      };
    }

    return {
      ...summarizePineTrades(closedTrades, openTrade, bars),
      ruleLabel,
      barCount: n,
      fromTime: bars[0].time,
      toTime: bars[n - 1].time
    };
  }

  const PineRuntime = { runPineScript, computePineBacktest, PINE_TEMPLATES };
  root.PineRuntime = PineRuntime;
})(typeof globalThis !== "undefined" ? globalThis : window);
