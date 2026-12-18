var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/App.jsx
var App_exports = {};
__export(App_exports, {
  FLAT_BHK: () => FLAT_BHK,
  REPORT_LIST: () => REPORT_LIST,
  ReportViewer: () => ReportViewer,
  default: () => App,
  fetchReportData: () => fetchReportData,
  getCurrentMonth: () => getCurrentMonth
});
module.exports = __toCommonJS(App_exports);
var import_react = require("react");

// stub:report-engine-supabase
var supabase = new Proxy({}, { get(_, k) {
  const c = globalThis.__PALLAZO_CLIENT;
  if (!c) throw new Error("report engine: no database client set");
  const v = c[k];
  return typeof v === "function" ? v.bind(c) : v;
} });

// src/App.jsx
var XLSX = __toESM(require("xlsx"));
var import_jsx_runtime = require("react/jsx-runtime");
function fmtRupee(n) {
  return "\u20B9" + Number(n || 0).toLocaleString("en-IN");
}
function catEmoji(c) {
  var m = { Cleaning: "\u{1F9F9}", Security: "\u{1F6E1}\uFE0F", Electricity: "\u26A1", Repairs: "\u{1F527}", Maintenance: "\u{1F3D7}\uFE0F", Admin: "\u{1F4C1}", Salary: "\u{1F477}", Sewage: "\u{1F6BF}", "Staff Welfare": "\u{1F381}", Other: "\u{1F4CC}", "Fixed Deposit": "\u{1F3E6}" };
  return m[c] || "\u{1F4CB}";
}
function monthLabel(bm) {
  if (!bm) return "";
  var parts = bm.split("-");
  var y = parts[0], m = parseInt(parts[1]);
  var names = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return names[m] + " " + y;
}
function getCurrentMonth() {
  var now = /* @__PURE__ */ new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
}
function lastDayOfMonth(ym) {
  var y = parseInt(ym.slice(0, 4)), m = parseInt(ym.slice(5, 7));
  return new Date(y, m, 0).getDate();
}
function monthEndDate(ym) {
  return ym + "-" + String(lastDayOfMonth(ym)).padStart(2, "0");
}
function buildMonthList() {
  var months = [];
  var y = 2022, m = 6;
  var now = /* @__PURE__ */ new Date();
  var endY = now.getFullYear(), endM = now.getMonth() + 2;
  if (endM > 12) {
    endM = 1;
    endY++;
  }
  while (true) {
    var bm = y + "-" + String(m).padStart(2, "0");
    months.push(bm);
    if (y > endY || y === endY && m >= endM) break;
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
    if (months.length > 120) break;
  }
  return months;
}
var ALL_MONTHS = buildMonthList();
var DUE_DAY = 10;
var FLAT_BHK = {
  "A1": "3BHK",
  "A2": "3BHK",
  "A3": "3BHK",
  "A4": "3BHK",
  "A5": "3BHK",
  "A6": "3BHK",
  "B1": "2BHK",
  "B2": "2BHK",
  "B3": "2BHK",
  "B4": "1BHK",
  "B5": "2BHK",
  "B6": "2BHK",
  "C1": "2BHK",
  "C2": "2BHK",
  "C3": "2BHK",
  "C4": "1BHK",
  "C5": "2BHK",
  "C6": "2BHK",
  "D1D2": "3BHK",
  "D3": "2BHK",
  "D4": "1BHK",
  "D5": "1BHK",
  "E1": "2BHK",
  "E2": "3BHK",
  "E3": "1BHK",
  "E4": "2BHK",
  "F1": "2BHK",
  "F2": "2BHK",
  "F3": "2BHK",
  "F4": "2BHK"
};
var CHARGES = { "3BHK": 2e3, "2BHK": 1800, "1BHK": 1600 };
var TOTAL_FLATS = Object.keys(FLAT_BHK).length;
var DEFAULT_UPI_ID = "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici";
var DEFAULT_UPI_MCC = "8641";
function upiAmount(n) {
  var v = Number(n);
  return isFinite(v) && v > 0 ? v.toFixed(2) : "";
}
function upiPayment(info, o) {
  info = info || {};
  o = o || {};
  var am = upiAmount(o.amount);
  if (!am) return null;
  var tr = String(o.tr || "PLZ" + String(o.flatId || "").replace(/[^A-Za-z0-9]/g, "") + String(o.month || "").replace(/[^0-9]/g, "") + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 10).toUpperCase()).replace(/[^A-Za-z0-9]/g, "").slice(0, 35);
  var monthText = /^\d{4}-\d{2}$/.test(String(o.month || "")) ? monthLabel(o.month) : String(o.month || "");
  var note = String(o.note || "Flat " + o.flatId + " " + monthText + " Maintenance").replace(/[^A-Za-z0-9 .,\-_\/]/g, "").trim().slice(0, 50);
  return {
    pa: String(info.upi_id || DEFAULT_UPI_ID).trim(),
    pn: String(info.upi_name || "Antony Pallazo").trim(),
    mc: String(info.upi_mcc || DEFAULT_UPI_MCC).replace(/[^0-9]/g, "").slice(0, 4),
    tr,
    tn: note,
    am,
    cu: "INR"
  };
}
function upiQuery(p) {
  return ["pa", "pn", "mc", "tr", "tn", "am", "cu"].filter(function(k) {
    return p[k];
  }).map(function(k) {
    return k + "=" + encodeURIComponent(p[k]);
  }).join("&");
}
function upiLinks(p, ua) {
  var q = upiQuery(p);
  ua = ua != null ? ua : typeof navigator !== "undefined" && navigator.userAgent || "";
  var android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua);
  function app(iosScheme, pkg) {
    return ios ? iosScheme + "://" + (iosScheme === "gpay" ? "upi/pay" : "pay") + "?" + q : android ? "intent://pay?" + q + "#Intent;scheme=upi;package=" + pkg + ";end" : "upi://pay?" + q;
  }
  return {
    any: "upi://pay?" + q,
    // generic link — every UPI app understands it (NPCI requires it)
    gpay: app("gpay", "com.google.android.apps.nbu.paisa.user"),
    phonepe: app("phonepe", "com.phonepe.app"),
    paytm: app("paytmmp", "net.one97.paytm")
  };
}
function UpiPayButtons(props) {
  var [attempt, setAttempt] = (0, import_react.useState)(0);
  var [salt] = (0, import_react.useState)(function() {
    return Math.random().toString(36).slice(2, 8).toUpperCase();
  });
  var [copied, setCopied] = (0, import_react.useState)(false);
  var light = props.variant === "light";
  var tr = "PLZ" + String(props.flatId || "").replace(/[^A-Za-z0-9]/g, "") + String(props.month || "").replace(/[^0-9]/g, "") + salt + attempt;
  var p = upiPayment(props.info, { flatId: props.flatId, month: props.month, amount: props.amount, tr });
  if (!p) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, color: light ? "rgba(255,255,255,.75)" : "var(--muted)", textAlign: "center", padding: "6px 0" }, children: "Enter the amount to see the UPI payment buttons" });
  var links = upiLinks(p);
  function tap() {
    setAttempt(function(n) {
      return n + 1;
    });
    if (props.onPay) props.onPay();
  }
  function copy() {
    var done = function() {
      setCopied(true);
      setTimeout(function() {
        setCopied(false);
      }, 2500);
    };
    try {
      navigator.clipboard.writeText(p.pa).then(done, function() {
        window.prompt("Copy this UPI ID", p.pa);
      });
    } catch (e) {
      window.prompt("Copy this UPI ID", p.pa);
    }
  }
  var main = { display: "block", background: light ? "#FFF" : "#1A9C3E", color: light ? "#1A9C3E" : "#FFF", textAlign: "center", padding: "13px", borderRadius: 12, fontWeight: 700, fontSize: 15, textDecoration: "none", marginTop: 10 };
  var small = { flex: 1, display: "block", background: light ? "rgba(255,255,255,.18)" : "var(--bg)", color: light ? "#FFF" : "var(--text)", textAlign: "center", padding: "9px 4px", borderRadius: 10, fontWeight: 600, fontSize: 12.5, textDecoration: "none", border: light ? "1px solid rgba(255,255,255,.35)" : "1px solid var(--border)" };
  var muted = light ? "rgba(255,255,255,.75)" : "var(--muted)";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", { href: links.gpay, onClick: tap, style: main, children: [
      "\u{1F4B3} Pay with Google Pay \u2014 ",
      fmtRupee(Number(p.am))
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 8, marginTop: 8 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: links.phonepe, onClick: tap, style: small, children: "PhonePe" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: links.paytm, onClick: tap, style: small, children: "Paytm" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: links.any, onClick: tap, style: small, children: "Other UPI app" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11.5, color: muted, marginTop: 10, lineHeight: 1.5, textAlign: "center" }, children: [
      "Paying to ",
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { wordBreak: "break-all" }, children: p.pa }),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: copy, style: { background: "none", border: "none", color: light ? "#FFF" : "var(--gold)", fontWeight: 700, fontSize: 11.5, cursor: "pointer", textDecoration: "underline", padding: 0 }, children: copied ? "Copied \u2713" : "Copy UPI ID" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: muted, marginTop: 4, lineHeight: 1.5, textAlign: "center" }, children: "If your app says the payment failed, pay this UPI ID from inside the app instead, then submit the payment details." })
  ] });
}
var ALL_FLAT_IDS = ["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3", "B4", "B5", "B6", "C1", "C2", "C3", "C4", "C5", "C6", "D1D2", "D3", "D4", "D5", "E1", "E2", "E3", "E4", "F1", "F2", "F3", "F4"];
var AUTH_EMAIL_DOMAIN = "pallazo.invalid";
function authEmail(identifier) {
  return String(identifier || "").trim().toLowerCase() + "@" + AUTH_EMAIL_DOMAIN;
}
var AUTH_PROBE_TABLES = [
  "flats",
  "bills",
  "payments",
  "payment_submissions",
  "notifications",
  "expenses",
  "notices",
  "other_income",
  "corpus_payments",
  "fixed_deposits",
  "account_settings",
  "maintenance_slabs",
  "apartment_info",
  "eb_details",
  "employee_details",
  "monthly_summary",
  "overdue_summary",
  "flat_month_status",
  "live_bank_balance",
  "pending_approvals_summary"
];
async function callAuthApi(body, token, url) {
  try {
    var headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    var res = await fetch(url || "/api/auth", { method: "POST", headers, body: JSON.stringify(body) });
    var json = {};
    try {
      json = await res.json();
    } catch (e) {
    }
    return { ok: res.ok && json.ok === true, status: res.status, body: json };
  } catch (e) {
    return { ok: false, status: 0, body: {} };
  }
}
async function endAuthSession() {
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch (e) {
  }
}
async function authSessionUsable() {
  var results = await Promise.all(AUTH_PROBE_TABLES.map(function(t) {
    return supabase.from(t).select("*").limit(1);
  }));
  var bad = AUTH_PROBE_TABLES.filter(function(t, i) {
    return results[i].error;
  });
  if (bad.length) console.warn("Auth session not used \u2014 no access to:", bad.join(", "));
  return bad.length === 0;
}
async function establishAuthSession(identifier, password, legacyOk, kind) {
  try {
    var email = authEmail(identifier);
    var s = await supabase.auth.signInWithPassword({ email, password });
    if ((s.error || !s.data || !s.data.session) && legacyOk) {
      var made = await callAuthApi({ action: "ensure-account", kind, identifier, password });
      if (made.ok) s = await supabase.auth.signInWithPassword({ email, password });
    }
    if (s.error || !s.data || !s.data.session) return false;
    if (!await authSessionUsable()) {
      await endAuthSession();
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}
async function syncOwnAuthPassword(newPassword) {
  try {
    var cur = await supabase.auth.getSession();
    if (cur.data && cur.data.session) {
      var u = await supabase.auth.updateUser({ password: newPassword });
      if (u.error) console.warn("Auth password sync failed:", u.error.message);
    }
  } catch (e) {
    console.warn("Auth password sync failed:", e);
  }
}
async function syncAccountFor(residentId) {
  try {
    var cur = await supabase.auth.getSession();
    var token = cur.data && cur.data.session ? cur.data.session.access_token : null;
    if (!token || !residentId) return false;
    var r = await callAuthApi({ action: "sync-account", resident_id: residentId }, token);
    return r.ok;
  } catch (e) {
    return false;
  }
}
function describeApiFailure(r) {
  if (r.status === 0) return "Could not reach the server function (/api/auth). It may not be deployed yet.";
  if (r.status === 401) return "Your login has expired \u2014 please log out and log in again.";
  if (r.status === 403) return "Only admins can use this.";
  if (r.status === 503) return "The server function is not fully set up (check the service key in Vercel).";
  return "Something went wrong (" + r.status + "). " + (r.body && r.body.detail || "");
}
function AuthAccountsSheet(props) {
  var [loading, setLoading] = (0, import_react.useState)(true);
  var [token, setToken] = (0, import_react.useState)(null);
  var [report, setReport] = (0, import_react.useState)(null);
  var [error, setError] = (0, import_react.useState)("");
  var [busy, setBusy] = (0, import_react.useState)(false);
  var [result, setResult] = (0, import_react.useState)(null);
  async function load(silent) {
    if (!silent) setLoading(true);
    setError("");
    try {
      var cur = await supabase.auth.getSession();
      var t = cur.data && cur.data.session ? cur.data.session.access_token : null;
      setToken(t);
      if (t) {
        var r = await callAuthApi({ action: "status" }, t);
        if (r.ok) setReport(r.body);
        else setError(describeApiFailure(r));
      }
    } catch (e) {
      setError("Could not check: " + (e.message || e));
    }
    setLoading(false);
  }
  (0, import_react.useEffect)(function() {
    load(false);
  }, []);
  async function createMissing() {
    setBusy(true);
    setResult(null);
    var r = await callAuthApi({ action: "sync-all" }, token);
    if (r.ok) setResult(r.body);
    else setError(describeApiFailure(r));
    await load(true);
    setBusy(false);
  }
  var missing = report ? report.missing : [];
  var allDone = report && missing.length === 0 && report.shared_admin_ready !== false;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: props.onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
    e.stopPropagation();
  }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "\u{1F510} Login accounts" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: "Secure sign-in for residents" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: props.onClose, children: "\u2715" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, color: "var(--muted)", marginBottom: 12, lineHeight: 1.5 }, children: "Each person's account is created automatically the first time they log in. Use this to create the rest in one go. Existing accounts are never changed." }),
      loading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { textAlign: "center", padding: "20px 0", color: "var(--muted)" }, children: "Checking\u2026" }),
      !loading && !token && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: "#FFF9E6", border: "1.5px solid #D4A853", borderRadius: 10, padding: "10px 12px", fontSize: 12, color: "#7A5C00", lineHeight: 1.5 }, children: "This device is using the older sign-in, so this panel can't talk to the server. Log out, log in again, then reopen it. If it still shows this, the server function may not be set up yet." }),
      !loading && error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: "#FDEDEC", borderRadius: 10, padding: "10px 12px", fontSize: 12, color: "var(--red)", marginBottom: 10 }, children: error }),
      !loading && report && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--bg)", borderRadius: 12, padding: "14px", textAlign: "center", marginBottom: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 26, fontWeight: 700 }, children: [
            report.ready,
            " of ",
            report.total
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: "residents have a secure login account" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, marginTop: 6 }, children: [
            "Shared admin login: ",
            report.shared_admin_ready === null ? "\u2014" : report.shared_admin_ready ? "\u2705 ready" : "\u23F3 not created yet"
          ] })
        ] }),
        missing.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginBottom: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }, children: "Not ready yet" }),
          missing.map(function(m, i) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 13, padding: "6px 0", borderBottom: "1px solid var(--border)" }, children: [
              "Flat ",
              m.flat_id,
              " \xB7 ",
              m.name,
              m.reason ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { color: "var(--red)", fontSize: 11 }, children: [
                " \u2014 ",
                m.reason
              ] }) : null
            ] }, i);
          })
        ] }),
        allDone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: "#E8F5EE", borderRadius: 10, padding: "10px 12px", fontSize: 13, color: "var(--green)", marginBottom: 12 }, children: "\u2705 Everyone is ready." }),
        result && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--bg)", borderRadius: 10, padding: "10px 12px", fontSize: 12, marginBottom: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontWeight: 700 }, children: [
            "Created ",
            result.created,
            " account",
            result.created === 1 ? "" : "s",
            "."
          ] }),
          (result.failed || []).map(function(f, i) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "var(--red)", marginTop: 4 }, children: [
              "Flat ",
              f.flat_id,
              " \xB7 ",
              f.name,
              " \u2014 ",
              f.reason
            ] }, i);
          })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: createMissing, disabled: busy || allDone, children: busy ? "Working\u2026" : "Create missing accounts" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: props.onClose, children: "Close" })
    ] })
  ] }) });
}
function InstallAppButton() {
  var [evt, setEvt] = (0, import_react.useState)(null);
  var [installed, setInstalled] = (0, import_react.useState)(false);
  var [help, setHelp] = (0, import_react.useState)(false);
  (0, import_react.useEffect)(function() {
    function onPrompt(e) {
      e.preventDefault();
      setEvt(e);
    }
    function onInstalled() {
      setInstalled(true);
      setEvt(null);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return function() {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  var standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  var ios = /iPhone|iPad|iPod/i.test(navigator && navigator.userAgent || "");
  if (standalone || installed || !evt && !ios) return null;
  async function install() {
    if (evt) {
      evt.prompt();
      try {
        await evt.userChoice;
      } catch (e) {
      }
      setEvt(null);
    } else setHelp(true);
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginTop: 16, textAlign: "center" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: install, style: { background: "transparent", border: "1.5px solid rgba(212,168,83,.7)", color: "#D4A853", borderRadius: 10, padding: "9px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer" }, children: "\u{1F4F2} Install this app on your phone" }),
    help && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginTop: 10, fontSize: 12, color: "rgba(255,255,255,.7)", lineHeight: 1.6 }, children: [
      "On iPhone: tap the ",
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Share" }),
      " button in Safari, then ",
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Add to Home Screen" }),
      "."
    ] })
  ] });
}
function LoginScreen(props) {
  var [loginRole, setLoginRole] = (0, import_react.useState)("");
  var [flatId, setFlatId] = (0, import_react.useState)("");
  var [phone, setPhone] = (0, import_react.useState)("");
  var [password, setPassword] = (0, import_react.useState)("");
  var [showPass, setShowPass] = (0, import_react.useState)(false);
  var [err, setErr] = (0, import_react.useState)("");
  var [busy, setBusy] = (0, import_react.useState)(false);
  var [screen, setScreen] = (0, import_react.useState)("login");
  var [resUsers, setResUsers] = (0, import_react.useState)(null);
  var [regData, setRegData] = (0, import_react.useState)({ name: "", phone: "", password: "", confirmPass: "", role: "owner", flatId: "" });
  var [regDone, setRegDone] = (0, import_react.useState)(false);
  (0, import_react.useEffect)(function() {
    if ((loginRole === "owner" || loginRole === "tenant") && flatId) {
      supabase.from("resident_users").select("*").eq("flat_id", flatId).eq("role", loginRole).eq("status", "active").then(function(r) {
        if (r.data && r.data.length > 0) {
          setResUsers(r.data);
          if (r.data.length === 1) setPhone(r.data[0].phone);
        } else {
          setResUsers(null);
          setPhone("");
        }
      });
    } else {
      setResUsers(null);
      setPhone("");
    }
  }, [loginRole, flatId]);
  async function doLogin() {
    setErr("");
    setBusy(true);
    if (loginRole === "admin") {
      var r = await supabase.from("resident_users").select("*,admin_group(*)").eq("phone", phone).eq("status", "active").single();
      if (!r.error && r.data && r.data.admin_group && r.data.admin_group.length > 0) {
        var legacyOkA = r.data.password_hash === password;
        var authOkA = await establishAuthSession(phone, password, legacyOkA, "resident");
        if (!legacyOkA && !authOkA) {
          setErr("Incorrect password");
          setBusy(false);
          return;
        }
        props.onLogin({ user: { id: r.data.id }, temp: true, authBacked: authOkA, profile: { role: "admin", name: r.data.name, flat_id: r.data.flat_id, id: r.data.id, is_super_admin: r.data.admin_group[0].is_super_admin } });
        return;
      }
      var sa = await supabase.from("super_admin_credentials").select("*").eq("id", 1).single();
      if (sa.error || !sa.data) {
        setErr("Could not verify admin credentials. Check your connection and try again.");
        setBusy(false);
        return;
      }
      if (phone === sa.data.username) {
        var legacyOkS = password === sa.data.password_hash;
        var authOkS = await establishAuthSession(sa.data.username, password, legacyOkS, "super");
        if (legacyOkS || authOkS) {
          props.onLogin({ user: { id: "super-admin" }, temp: true, authBacked: authOkS, profile: { role: "admin", name: "Committee Admin (Super Admin)", flat_id: null, id: "super-admin", is_super_admin: true } });
          return;
        }
      }
      setErr("Admin account not found or not authorised");
      setBusy(false);
      return;
    }
    if (!flatId || !loginRole) {
      setErr("Select role and flat");
      setBusy(false);
      return;
    }
    if (!phone || !password) {
      setErr("Enter phone and password");
      setBusy(false);
      return;
    }
    var r2 = await supabase.from("resident_users").select("*").eq("flat_id", flatId).eq("phone", phone).eq("status", "active").single();
    if (r2.error || !r2.data) {
      setErr("Account not found. Please register.");
      setBusy(false);
      return;
    }
    var legacyOkR = r2.data.password_hash === password;
    var authOkR = await establishAuthSession(phone, password, legacyOkR, "resident");
    if (!legacyOkR && !authOkR) {
      setErr("Incorrect password");
      setBusy(false);
      return;
    }
    props.onLogin({ user: { id: r2.data.id }, temp: true, authBacked: authOkR, profile: { role: r2.data.role, name: r2.data.name, flat_id: flatId, id: r2.data.id } });
  }
  async function doRegister() {
    setErr("");
    if (!regData.name || !regData.phone || !regData.password || !regData.flatId || !regData.role) {
      setErr("All fields required");
      return;
    }
    if (regData.password !== regData.confirmPass) {
      setErr("Passwords don't match");
      return;
    }
    if (regData.password.length < 6) {
      setErr("Password must be at least 6 characters");
      return;
    }
    setBusy(true);
    var chk = await supabase.from("resident_users").select("id").eq("phone", regData.phone).single();
    if (!chk.error) {
      setErr("Mobile number already registered");
      setBusy(false);
      return;
    }
    var chk2 = await supabase.from("registration_requests").select("id").eq("phone", regData.phone).eq("status", "pending").single();
    if (!chk2.error) {
      setErr("Registration already pending for this number");
      setBusy(false);
      return;
    }
    var res = await supabase.from("registration_requests").insert({ flat_id: regData.flatId, name: regData.name.trim(), phone: regData.phone.trim(), password_hash: regData.password, role: regData.role });
    if (res.error) {
      setErr(res.error.message);
      setBusy(false);
      return;
    }
    await supabase.from("notifications").insert({ user_id: null, type: "registration_request", title: "New Registration Request", body: regData.name + " (Flat " + regData.flatId + ") wants to join as " + regData.role, data: { flat_id: regData.flatId, role: regData.role, phone: regData.phone, name: regData.name } });
    setBusy(false);
    setRegDone(true);
  }
  if (regDone) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "login-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "login-logo", children: "\u2705" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "login-title", children: "Request Submitted!" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "login-sub", children: "Waiting for approval" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "login-card", style: { textAlign: "center" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 36, marginBottom: 12 }, children: "\u23F3" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 14, fontWeight: 600, marginBottom: 8 }, children: "Pending Approval" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 13, color: "var(--muted)", lineHeight: 1.7, marginBottom: 20 }, children: [
        "Your request has been sent to the Admin",
        regData.role === "tenant" ? " and the Flat Owner" : "",
        " for review."
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-primary", onClick: function() {
        setRegDone(false);
        setScreen("login");
        setRegData({ name: "", phone: "", password: "", confirmPass: "", role: "owner", flatId: "" });
      }, children: "\u2190 Back to Login" })
    ] })
  ] });
  if (screen === "register") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "login-wrap", style: { paddingTop: 28, justifyContent: "flex-start", overflowY: "auto", minHeight: "100vh" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 18, width: "100%", maxWidth: 400 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "login-logo", style: { width: 42, height: 42, fontSize: 20, flexShrink: 0 }, children: "\u{1F3DB}" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontSize: 16, fontWeight: 700 }, children: "Antony Pallazo" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 11 }, children: "New Resident Registration" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "login-card", style: { width: "100%", maxWidth: 400 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 15, fontWeight: 700, marginBottom: 4 }, children: "Create Account" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, color: "var(--muted)", marginBottom: 16 }, children: "Submit your details for admin approval" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Full Name *" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "Your full name", value: regData.name, onChange: function(e) {
          setRegData(function(p) {
            return Object.assign({}, p, { name: e.target.value });
          });
        } })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Flat No *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: regData.flatId, onChange: function(e) {
            setRegData(function(p) {
              return Object.assign({}, p, { flatId: e.target.value });
            });
          }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "Select" }),
            ALL_FLAT_IDS.map(function(f) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: f, children: f }, f);
            })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Role *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: regData.role, onChange: function(e) {
            setRegData(function(p) {
              return Object.assign({}, p, { role: e.target.value });
            });
          }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "owner", children: "Owner" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "tenant", children: "Tenant" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Mobile Number * (used as username)" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "tel", placeholder: "10-digit mobile", maxLength: 10, value: regData.phone, onChange: function(e) {
          setRegData(function(p) {
            return Object.assign({}, p, { phone: e.target.value.replace(/\D/g, "") });
          });
        } })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Password * (min 6 chars)" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "password", placeholder: "Letters + numbers", value: regData.password, onChange: function(e) {
          setRegData(function(p) {
            return Object.assign({}, p, { password: e.target.value });
          });
        } })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Confirm Password *" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "password", placeholder: "Re-enter password", value: regData.confirmPass, onChange: function(e) {
          setRegData(function(p) {
            return Object.assign({}, p, { confirmPass: e.target.value });
          });
        } })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: regData.role === "tenant" ? "#FFF9E6" : "#EEF4FF", borderRadius: 10, padding: "10px 12px", marginBottom: 14, fontSize: 12, color: regData.role === "tenant" ? "#7A5C00" : "#1A3A7A" }, children: regData.role === "tenant" ? "\u2139\uFE0F Tenant registration requires approval from the Flat Owner or Admin." : "\u2139\uFE0F Owner registration requires approval from Admin." }),
      err && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FDEDEC", color: "var(--red)", fontSize: 12, padding: "8px 12px", borderRadius: 8, marginBottom: 12 }, children: [
        "\u26A0\uFE0F ",
        err
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-primary", onClick: doRegister, disabled: busy, children: busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : "\u{1F4E4} Submit for Approval" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
        setScreen("login");
        setErr("");
      }, children: "\u2190 Back to Login" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { height: 40 } })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "login-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "login-logo", children: "\u{1F3DB}" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "login-title", children: "Antony Pallazo" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "login-sub", children: "Apartment Management" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "login-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 15, fontWeight: 700, marginBottom: 16 }, children: "Welcome back" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Login As" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: loginRole, onChange: function(e) {
          setLoginRole(e.target.value);
          setFlatId("");
          setPhone("");
          setPassword("");
          setErr("");
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "-- Select Role --" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "admin", children: "\u{1F511} Admin / Committee" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "owner", children: "\u{1F3E0} Resident Owner" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "tenant", children: "\u{1F464} Resident Tenant" })
        ] })
      ] }),
      (loginRole === "owner" || loginRole === "tenant") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Your Flat" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: flatId, onChange: function(e) {
          setFlatId(e.target.value);
          setPhone("");
          setErr("");
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "-- Select Flat --" }),
          ALL_FLAT_IDS.map(function(f) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: f, children: [
              "Flat ",
              f
            ] }, f);
          })
        ] })
      ] }),
      loginRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: loginRole === "admin" ? "Username / Mobile" : "Registered Mobile" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              type: loginRole === "admin" ? "text" : "tel",
              placeholder: loginRole === "admin" ? "admin or mobile" : "Auto-filled if registered",
              value: phone,
              readOnly: loginRole !== "admin" && resUsers && resUsers.length === 1,
              onChange: function(e) {
                if (loginRole === "admin" || !resUsers || resUsers.length !== 1) setPhone(e.target.value.trim());
                setErr("");
              }
            }
          ),
          (loginRole === "owner" || loginRole === "tenant") && flatId && resUsers === null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--red)", marginTop: 4 }, children: [
            "\u26A0\uFE0F No ",
            loginRole,
            " registered for Flat ",
            flatId
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Password" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { position: "relative" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                className: "form-input",
                type: showPass ? "text" : "password",
                placeholder: "Enter password",
                value: password,
                onChange: function(e) {
                  setPassword(e.target.value);
                  setErr("");
                },
                onKeyDown: function(e) {
                  if (e.key === "Enter") doLogin();
                },
                style: { paddingRight: 42 }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
              setShowPass(function(p) {
                return !p;
              });
            }, style: { position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 15, color: "var(--muted)" }, children: showPass ? "\u{1F648}" : "\u{1F441}" })
          ] })
        ] }),
        err && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FDEDEC", color: "var(--red)", fontSize: 12, padding: "8px 12px", borderRadius: 8, marginBottom: 12 }, children: [
          "\u26A0\uFE0F ",
          err
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-primary", onClick: doLogin, disabled: busy || !loginRole, children: busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : "\u{1F513} Login" }),
        (loginRole === "owner" || loginRole === "tenant") && flatId && resUsers === null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setScreen("register");
          setRegData(function(p) {
            return Object.assign({}, p, { flatId, role: loginRole });
          });
          setErr("");
        }, children: "\u{1F4DD} Register New Account" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InstallAppButton, {}),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.2)", fontSize: 11, marginTop: 18, textAlign: "center" }, children: "Antony Pallazo \xB7 Committee Management" })
  ] });
}
function LoadingScreen(props) {
  var [secs, setSecs] = (0, import_react.useState)(0);
  (0, import_react.useEffect)(function() {
    var t = setInterval(function() {
      setSecs(function(s) {
        return s + 1;
      });
    }, 1e3);
    return function() {
      clearInterval(t);
    };
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "loading-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 44 }, children: "\u{1F3DB}" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 13, marginTop: 8 }, children: props.msg || "Loading\u2026" }),
    props.dots && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { marginTop: 16, display: "flex", gap: 6 }, children: [0, 1, 2].map(function(i) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { width: 8, height: 8, borderRadius: "50%", background: "#D4A853", animation: "pulse 1.2s ease-in-out " + i * 0.2 + "s infinite" } }, i);
    }) }),
    secs >= 6 && props.retry && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginTop: 20, textAlign: "center" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.3)", fontSize: 12, marginBottom: 8 }, children: "Taking longer than usual\u2026" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: props.retry, style: { background: "var(--gold)", color: "#FFF", border: "none", borderRadius: 10, padding: "10px 24px", fontSize: 14, fontWeight: 600, cursor: "pointer" }, children: "\u{1F504} Retry" })
    ] })
  ] });
}
function statusLabel(st) {
  return {
    paid: "Paid",
    overdue: "Overdue",
    due: "Due",
    partial: "Partially Paid",
    advance_paid: "Advance Paid",
    not_due_yet: "Not Due Yet",
    pending: "Not Due Yet"
  }[st] || st;
}
function statusColor(st) {
  return {
    paid: "var(--green)",
    overdue: "var(--red)",
    due: "#D4A853",
    partial: "#E07B20",
    advance_paid: "#2563EB",
    not_due_yet: "var(--muted)",
    pending: "var(--muted)"
  }[st] || "var(--muted)";
}
function statusBg(st) {
  return {
    paid: "#E8F5EE",
    overdue: "#FDEDEC",
    due: "#FFF9E6",
    partial: "#FEF3E8",
    advance_paid: "#EFF6FF",
    not_due_yet: "var(--bg)",
    pending: "var(--bg)"
  }[st] || "var(--bg)";
}
function statusIcon(st) {
  return {
    paid: "\u2705",
    overdue: "\u{1F534}",
    due: "\u{1F7E1}",
    partial: "\u{1F7E0}",
    advance_paid: "\u{1F535}",
    not_due_yet: "\u26AA",
    pending: "\u26AA"
  }[st] || "\u26AA";
}
function App() {
  var [session, setSession] = (0, import_react.useState)(null);
  var [userProfile, setUserProfile] = (0, import_react.useState)(null);
  var [appLoading, setAppLoading] = (0, import_react.useState)(true);
  var [showAdminPass, setShowAdminPass] = (0, import_react.useState)(false);
  var [showAdminNotif, setShowAdminNotif] = (0, import_react.useState)(false);
  var [adminNotifs, setAdminNotifs] = (0, import_react.useState)([]);
  var [approvalInitSec, setApprovalInitSec] = (0, import_react.useState)("registrations");
  var [dataLoading, setDataLoading] = (0, import_react.useState)(false);
  var [tab, setTab] = (0, import_react.useState)("home");
  var [flats, setFlats] = (0, import_react.useState)([]);
  var [monthlySummaries, setMonthlySummaries] = (0, import_react.useState)([]);
  var [monthBillsData, setMonthBillsData] = (0, import_react.useState)([]);
  var [overdueBills, setOverdueBills] = (0, import_react.useState)([]);
  var [allPayments, setAllPayments] = (0, import_react.useState)([]);
  var [allExpenses, setAllExpenses] = (0, import_react.useState)([]);
  var [notices, setNotices] = (0, import_react.useState)([]);
  var [otherIncome, setOtherIncome] = (0, import_react.useState)([]);
  var [corpusData, setCorpusData] = (0, import_react.useState)([]);
  var [fdData, setFdData] = (0, import_react.useState)([]);
  var [acctSettings, setAcctSettings] = (0, import_react.useState)({});
  var [liveBalance, setLiveBalance] = (0, import_react.useState)(null);
  var [maintenanceSlabs, setMaintenanceSlabs] = (0, import_react.useState)([]);
  var [ebDetails, setEbDetails] = (0, import_react.useState)([]);
  var [employeeDetails, setEmployeeDetails] = (0, import_react.useState)([]);
  var [aptInfo, setAptInfo] = (0, import_react.useState)({});
  var [pendingCount, setPendingCount] = (0, import_react.useState)(0);
  var [selMonth, setSelMonth] = (0, import_react.useState)(getCurrentMonth());
  var [selFlat, setSelFlat] = (0, import_react.useState)(null);
  var [showFlatContacts, setShowFlatContacts] = (0, import_react.useState)(false);
  var [filter, setFilter] = (0, import_react.useState)("all");
  var [search, setSearch] = (0, import_react.useState)("");
  var [toast, setToast] = (0, import_react.useState)(null);
  var [payModal, setPayModal] = (0, import_react.useState)(false);
  var [noticePanel, setNoticePanel] = (0, import_react.useState)(null);
  var [payForm, setPayForm] = (0, import_react.useState)({ amount: "", mode: "Cash", ref: "", payDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0], payType: "current", months: [] });
  var autoGenBills = (0, import_react.useCallback)(async function(month) {
    var y = parseInt(month.slice(0, 4)), m = parseInt(month.slice(5, 7));
    var dueM = m === 12 ? "01" : String(m + 1).padStart(2, "0");
    var dueY = m === 12 ? y + 1 : y;
    var dueDate = dueY + "-" + dueM + "-10";
    var today = /* @__PURE__ */ new Date();
    var curMonth = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0");
    var isOverdue = month < curMonth || month === curMonth && today.getDate() > DUE_DAY;
    var rows = Object.entries(FLAT_BHK).map(function(e) {
      var charge = CHARGES[e[1]];
      return {
        flat_id: e[0],
        billing_month: month,
        total_amount: charge,
        arrears: isOverdue ? charge : 0,
        due_date: dueDate,
        status: "overdue"
      };
    });
    await supabase.from("bills").upsert(rows, { onConflict: "flat_id,billing_month", ignoreDuplicates: true });
    console.log("Auto-generated bills for " + month + " (isOverdue:" + isOverdue + ")");
  }, []);
  var loadMonthData = (0, import_react.useCallback)(async function(month) {
    var today = /* @__PURE__ */ new Date();
    var curMonth = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0");
    var isFuture = month > curMonth;
    var isCurrent = month === curMonth;
    var isAfterDue = today.getDate() > DUE_DAY;
    var result = await supabase.from("flat_month_status").select("*").eq("billing_month", month);
    if (!result.data || result.data.length < TOTAL_FLATS) {
      await autoGenBills(month);
      result = await supabase.from("flat_month_status").select("*").eq("billing_month", month);
      var s = await supabase.from("monthly_summary").select("*").order("billing_month", { ascending: false });
      if (s.data) setMonthlySummaries(s.data);
      var ovNew = await supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month");
      if (ovNew.data) setOverdueBills(ovNew.data);
    } else if (!isFuture) {
      if (isCurrent && isAfterDue) {
        var needsUpdate = result.data.filter(function(b) {
          return b.status === "overdue" && (!b.arrears || b.arrears === 0);
        });
        if (needsUpdate.length > 0) {
          await Promise.all(needsUpdate.map(function(b) {
            return supabase.from("bills").update({ arrears: b.total_amount }).eq("flat_id", b.flat_id).eq("billing_month", month);
          }));
          result = await supabase.from("flat_month_status").select("*").eq("billing_month", month);
          var ov = await supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month");
          if (ov.data) setOverdueBills(ov.data);
        }
      }
    } else if (isFuture) {
      var wrongBills = result.data.filter(function(b) {
        return (b.arrears || 0) > 0 && b.status === "overdue";
      });
      if (wrongBills.length > 0) {
        await Promise.all(wrongBills.map(function(b) {
          return supabase.from("bills").update({ arrears: 0 }).eq("flat_id", b.flat_id).eq("billing_month", month);
        }));
        result = await supabase.from("flat_month_status").select("*").eq("billing_month", month);
      }
    }
    if (result.data) setMonthBillsData(result.data);
  }, [autoGenBills]);
  var loadData = (0, import_react.useCallback)(async function() {
    setDataLoading(true);
    try {
      try {
        await Promise.race([
          Promise.resolve(supabase.rpc("refresh_overdue_arrears")),
          new Promise(function(resolve) {
            setTimeout(resolve, 4e3);
          })
        ]);
      } catch (eRepair) {
      }
      var results = await Promise.all([
        supabase.from("flats").select("*").order("block").order("flat_no"),
        // 0
        supabase.from("monthly_summary").select("*").order("billing_month", { ascending: false }),
        // 1
        supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month"),
        // 2
        supabase.from("expenses").select("*").order("expense_date", { ascending: false }).limit(500),
        // 3
        supabase.from("notices").select("*").order("posted_at", { ascending: false }),
        // 4
        supabase.from("other_income").select("*").order("received_date", { ascending: false }),
        // 5
        supabase.from("corpus_payments").select("*").order("paid_date", { ascending: false }),
        // 6
        supabase.from("fixed_deposits").select("*").order("invested_date", { ascending: false }),
        // 7
        supabase.from("account_settings").select("*"),
        // 8
        supabase.from("payments").select("flat_id,billing_month,amount_paid,mode,reference,payment_date").order("payment_date", { ascending: false })
        // 9
      ]);
      results.forEach(function(r, i) {
        if (r && r.error) console.error("loadData query #" + i + " failed:", r.error.message);
      });
      if (results[0].data) setFlats(results[0].data);
      if (results[1].data) setMonthlySummaries(results[1].data);
      if (results[2].data) setOverdueBills(results[2].data);
      if (results[3].data) setAllExpenses(results[3].data);
      if (results[4].data) setNotices(results[4].data);
      if (results[5].data) setOtherIncome(results[5].data);
      if (results[6].data) setCorpusData(results[6].data);
      if (results[7].data) setFdData(results[7].data);
      if (results[8].data) {
        var settings = {};
        results[8].data.forEach(function(row) {
          settings[row.key] = row.value;
        });
        setAcctSettings(settings);
      }
      if (results[9].data) setAllPayments(results[9].data);
      var pc = await supabase.from("pending_approvals_summary").select("*").single();
      if (pc.data) setPendingCount((pc.data.pending_registrations || 0) + (pc.data.pending_payments || 0));
      var [slabs, ebs, emps, info] = await Promise.all([
        supabase.from("maintenance_slabs").select("*").order("start_month"),
        supabase.from("eb_details").select("*").order("block_name"),
        supabase.from("employee_details").select("*").order("name"),
        supabase.from("apartment_info").select("*")
      ]);
      if (slabs.data) setMaintenanceSlabs(slabs.data);
      if (ebs.data) setEbDetails(ebs.data);
      if (emps.data) setEmployeeDetails(emps.data);
      if (info.data) {
        var ai = {};
        info.data.forEach(function(r) {
          ai[r.key] = r.value;
        });
        setAptInfo(ai);
      }
      try {
        var lb2 = await supabase.from("live_bank_balance").select("*").single();
        if (lb2.data) setLiveBalance(lb2.data);
      } catch (e2) {
        console.log("live_bank_balance not ready");
      }
    } catch (e) {
      console.error("loadData error:", e);
    }
    setDataLoading(false);
  }, []);
  async function loadUserProfile(uid) {
    var result = await supabase.from("users").select("*").eq("id", uid).single();
    setUserProfile(result.data);
    setAppLoading(false);
  }
  (0, import_react.useEffect)(function() {
    var cancelled = false;
    (async function() {
      var saved = localStorage.getItem("pallazo_temp_session");
      if (saved) {
        try {
          var parsed = JSON.parse(saved);
          if (parsed.authBacked) {
            var cur = await supabase.auth.getSession();
            if (!cur.data || !cur.data.session) {
              localStorage.removeItem("pallazo_temp_session");
              if (!cancelled) setAppLoading(false);
              return;
            }
          }
          if (cancelled) return;
          setSession(parsed);
          setUserProfile(parsed.profile);
          setAppLoading(false);
          loadData();
          return;
        } catch (e) {
          localStorage.removeItem("pallazo_temp_session");
        }
      }
      try {
        var orphan = await supabase.auth.getSession();
        if (orphan.data && orphan.data.session) await endAuthSession();
      } catch (e) {
      }
      if (!cancelled) setAppLoading(false);
    })();
    return function() {
      cancelled = true;
    };
  }, [loadData]);
  (0, import_react.useEffect)(function() {
    var sub = supabase.auth.onAuthStateChange(function(event) {
      if (event !== "SIGNED_OUT") return;
      var saved = localStorage.getItem("pallazo_temp_session");
      if (!saved) return;
      try {
        if (!JSON.parse(saved).authBacked) return;
      } catch (e) {
        return;
      }
      localStorage.removeItem("pallazo_temp_session");
      setSession(null);
      setUserProfile(null);
    });
    return function() {
      sub.data.subscription.unsubscribe();
    };
  }, []);
  (0, import_react.useEffect)(function() {
    if (session && !session.temp) loadData();
  }, [session, loadData]);
  (0, import_react.useEffect)(function() {
    if (session && flats.length > 0) loadMonthData(selMonth);
  }, [selMonth, session, flats.length, loadMonthData]);
  (0, import_react.useEffect)(function() {
    if (!session) return;
    var timer = setTimeout(function() {
      if (flats.length === 0 && !appLoading) {
        console.log("Data load timeout \u2014 retrying...");
        loadData();
      }
    }, 8e3);
    return function() {
      clearTimeout(timer);
    };
  }, [session, flats.length, appLoading, loadData]);
  function showToast(msg) {
    setToast(msg);
    setTimeout(function() {
      setToast(null);
    }, 2800);
  }
  async function handleLogout() {
    localStorage.removeItem("pallazo_temp_session");
    await endAuthSession();
    setSession(null);
    setUserProfile(null);
    showToast("Logged out");
  }
  async function handlePayment() {
    var flat = selFlat;
    var payDate = payForm.payDate || (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    var charge = flat.monthly_charge;
    if (payForm.payType === "current") {
      var amt = parseInt(payForm.amount, 10);
      if (!amt || amt <= 0) {
        showToast("\u26A0\uFE0F Enter a valid amount");
        return;
      }
      if (!payDate) {
        showToast("\u26A0\uFE0F Enter the payment received date");
        return;
      }
      var dupChk = await supabase.from("payments").select("id").eq("flat_id", flat.id).eq("billing_month", selMonth).single();
      if (!dupChk.error && dupChk.data) {
        showToast("\u26A0\uFE0F Payment already exists for " + monthLabel(selMonth));
        return;
      }
      var r = await supabase.from("payments").insert({
        flat_id: flat.id,
        billing_month: selMonth,
        amount_paid: amt,
        mode: payForm.mode,
        reference: payForm.ref || null,
        payment_date: payDate
      });
      if (r.error) {
        showToast("\u274C " + r.error.message);
        return;
      }
      var variance = amt - charge;
      var billStatus = amt >= charge ? "paid" : "overdue";
      var billArrears = amt >= charge ? 0 : charge - amt;
      var y2 = parseInt(selMonth.slice(0, 4)), m2 = parseInt(selMonth.slice(5, 7));
      var dueM2 = m2 === 12 ? "01" : String(m2 + 1).padStart(2, "0");
      var dueY2 = m2 === 12 ? y2 + 1 : y2;
      await supabase.from("bills").upsert({
        flat_id: flat.id,
        billing_month: selMonth,
        total_amount: charge,
        due_date: dueY2 + "-" + dueM2 + "-10",
        status: billStatus,
        arrears: billArrears,
        amount_paid: amt,
        variance
      }, { onConflict: "flat_id,billing_month" });
      if (variance < 0) {
        showToast("\u2705 Payment saved \u2014 \u26A0\uFE0F Shortfall of \u20B9" + Math.abs(variance).toLocaleString("en-IN") + " remains overdue");
      } else if (variance > 0) {
        showToast("\u2705 Payment saved \u2014 \u2191 Excess of \u20B9" + variance.toLocaleString("en-IN") + " recorded");
      } else {
        showToast("\u2705 Payment saved for " + monthLabel(selMonth));
      }
      var ownerPhone = flat.owner_phone || "";
      var ai = aptInfo || {};
      var receiptMsg = [
        "\u{1F3DB} Antony Pallazo \u2014 Payment Confirmation",
        "",
        "Flat: " + flat.flat_no + " (" + flat.bhk_type + ")",
        "Month: " + monthLabel(selMonth),
        "Amount: \u20B9" + amt.toLocaleString("en-IN"),
        "Mode: " + payForm.mode,
        "Date: " + payDate,
        payForm.ref ? "Ref: " + payForm.ref : "",
        "",
        "\u2705 Payment recorded successfully.",
        "Thank you! \u2014 Antony Pallazo Association"
      ].filter(Boolean).join("\n");
      if (ownerPhone) {
        if (window.confirm("Send payment receipt via WhatsApp to " + ownerPhone + "?")) {
          window.open("https://wa.me/91" + ownerPhone + "?text=" + encodeURIComponent(receiptMsg), "_blank");
        }
      }
    } else {
      if (!payForm.months || payForm.months.length === 0) {
        showToast("\u26A0\uFE0F Select at least one month");
        return;
      }
      if (!payDate) {
        showToast("\u26A0\uFE0F Enter the payment received date");
        return;
      }
      var inserts = payForm.months.map(function(bm2) {
        return {
          flat_id: flat.id,
          billing_month: bm2,
          amount_paid: charge,
          mode: payForm.mode,
          reference: payForm.ref || null,
          payment_date: payDate
        };
      });
      var r2 = await supabase.from("payments").insert(inserts);
      if (r2.error) {
        showToast("\u274C " + r2.error.message);
        return;
      }
      for (var i = 0; i < payForm.months.length; i++) {
        var bm = payForm.months[i];
        var y = parseInt(bm.slice(0, 4)), m = parseInt(bm.slice(5, 7));
        var dueM = m === 12 ? "01" : String(m + 1).padStart(2, "0");
        var dueY = m === 12 ? y + 1 : y;
        await supabase.from("bills").upsert(
          {
            flat_id: flat.id,
            billing_month: bm,
            total_amount: charge,
            arrears: 0,
            due_date: dueY + "-" + dueM + "-10",
            status: "paid",
            amount_paid: charge,
            variance: 0
          },
          { onConflict: "flat_id,billing_month" }
        );
      }
      showToast("\u2705 Advance payment saved for " + payForm.months.length + " month(s)!");
    }
    await loadData();
    await loadMonthData(selMonth);
    setPayModal(false);
    setPayForm({ amount: "", mode: "Cash", ref: "", payDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0], payType: "current", months: [] });
  }
  if (appLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingScreen, { msg: "Loading Antony Pallazo\u2026" });
  if (!session) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoginScreen, { onLogin: function(s) {
    if (s.temp) {
      localStorage.setItem("pallazo_temp_session", JSON.stringify(s));
      setUserProfile(s.profile);
    } else loadUserProfile(s.user.id);
    setSession(s);
    if (s.temp && s.profile && s.profile.role === "admin") loadData();
  } });
  if (userProfile && (userProfile.role === "owner" || userProfile.role === "tenant")) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      ResidentPortal,
      {
        profile: userProfile,
        sharedProps: null,
        onLogout: function() {
          localStorage.removeItem("pallazo_temp_session");
          endAuthSession();
          setSession(null);
          setUserProfile(null);
        }
      }
    );
  }
  if (dataLoading || flats.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingScreen, { msg: "Loading apartment data\u2026", dots: true, retry: function() {
    loadData();
  } });
  var mSummary = monthlySummaries.find(function(s) {
    return s.billing_month === selMonth;
  }) || {};
  var collected = mSummary.collected || 0;
  var totalDues = mSummary.dues || 0;
  var expected = mSummary.expected || flats.reduce(function(s, f) {
    return s + f.monthly_charge;
  }, 0);
  var paidCnt = mSummary.paid_count || 0;
  var overdCnt = mSummary.overdue_count || 0;
  var partCnt = monthBillsData.filter(function(b) {
    return b.status === "overdue" && b.arrears > 0 && b.arrears < b.total_amount;
  }).length;
  var collPct = expected > 0 ? Math.round(collected / expected * 100) : 0;
  var monthBills = monthBillsData;
  var monthExp = allExpenses.filter(function(e) {
    var bm = e.billing_month || (e.expense_date ? e.expense_date.slice(0, 7) : null);
    return bm === selMonth;
  });
  var monthlyExp = monthExp.reduce(function(s, e) {
    return s + e.amount;
  }, 0);
  var totalExp = allExpenses.reduce(function(s, e) {
    return s + e.amount;
  }, 0);
  function getBillForFlat(flatId) {
    return monthBills.find(function(b) {
      return b.flat_id === flatId;
    }) || null;
  }
  function getStatusForFlat(flatId) {
    var today = /* @__PURE__ */ new Date();
    var curMonth = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0");
    var b = getBillForFlat(flatId);
    if (selMonth > curMonth) {
      if (b && b.status === "paid") return "advance_paid";
      return "not_due_yet";
    }
    if (b) {
      if (b.status === "paid") return "paid";
      if (b.arrears > 0 && b.arrears < b.total_amount) return "partial";
    }
    if (selMonth === curMonth && today.getDate() <= DUE_DAY) return "due";
    return "overdue";
  }
  var overdueByFlat = {};
  overdueBills.forEach(function(b) {
    if (!overdueByFlat[b.flat_id]) overdueByFlat[b.flat_id] = [];
    overdueByFlat[b.flat_id].push({ month: b.billing_month, amount: b.arrears });
  });
  var totalOverdueAmt = overdueBills.reduce(function(s, b) {
    return s + (b.arrears || 0);
  }, 0);
  var overdueByYear = {};
  overdueBills.forEach(function(b) {
    var yr = b.billing_month.slice(0, 4);
    if (!overdueByYear[yr]) overdueByYear[yr] = { total: 0, flats: {} };
    overdueByYear[yr].total += b.arrears || 0;
    if (!overdueByYear[yr].flats[b.flat_id]) overdueByYear[yr].flats[b.flat_id] = 0;
    overdueByYear[yr].flats[b.flat_id] += b.arrears || 0;
  });
  var filteredFlats = flats.filter(function(f) {
    var st = getStatusForFlat(f.id);
    var okF = filter === "all" || filter === st || filter === "3bhk" && f.bhk_type === "3BHK" || filter === "2bhk" && f.bhk_type === "2BHK" || filter === "1bhk" && f.bhk_type === "1BHK";
    var okS = !search || f.flat_no.toLowerCase().includes(search.toLowerCase()) || f.block.toLowerCase().includes(search.toLowerCase());
    return okF && okS;
  });
  var lb = liveBalance || {};
  var bankBal = parseFloat(lb.net_bank_balance || acctSettings.net_bank_balance || 0);
  var activeFD = parseFloat(lb.active_fd_amount || acctSettings.active_fd_amount || 0);
  var totalMaint = parseFloat(lb.total_maintenance || acctSettings.total_maintenance || 0);
  var totalCorpus = parseFloat(lb.total_corpus || acctSettings.total_corpus || 0);
  var totalOtherInc = parseFloat(lb.total_other_income || acctSettings.total_other_income || 0);
  var fdMatured = parseFloat(lb.total_fd_matured || acctSettings.total_fd_matured || 0);
  var totalExpAmt = parseFloat(lb.total_expenses || acctSettings.total_expenses || 0);
  var openingBal = parseFloat(lb.opening_balance || acctSettings.opening_balance || 0);
  var totalIncome = openingBal + totalMaint + totalCorpus + totalOtherInc + fdMatured;
  var sharedProps = {
    flats,
    monthlySummaries,
    monthBillsData,
    overdueBills,
    allPayments,
    allExpenses,
    notices,
    showToast,
    setTab,
    userProfile,
    selMonth,
    setSelMonth,
    getBillForFlat,
    getStatusForFlat,
    monthBills,
    monthExp,
    collected,
    totalDues,
    expected,
    paidCnt,
    overdCnt,
    partCnt,
    monthlyExp,
    totalExp,
    collPct,
    overdueByFlat,
    overdueByYear,
    totalOverdueAmt,
    otherIncome,
    corpusData,
    fdData,
    acctSettings,
    bankBal,
    activeFD,
    totalMaint,
    totalCorpus,
    totalOtherInc,
    fdMatured,
    totalExpAmt,
    totalIncome,
    filteredFlats,
    filter,
    setFilter,
    search,
    setSearch,
    selFlat,
    setSelFlat,
    loadMonthData,
    setMonthlySummaries,
    maintenanceSlabs,
    ebDetails,
    employeeDetails,
    aptInfo,
    setMaintenanceSlabs,
    setEbDetails,
    setEmployeeDetails,
    setAptInfo,
    pendingCount
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "app", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "hdr-logo", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hdr-icon", children: "\u{1F3DB}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hdr-name", children: "Antony Pallazo" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "hdr-sub", children: [
            userProfile?.role === "admin" ? "Admin" : userProfile?.name,
            " \xB7 ",
            monthLabel(selMonth)
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "hdr-btns", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "icon-btn", onClick: function() {
          setShowAdminPass(true);
        }, title: "Change Password", children: "\u{1F512}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "icon-btn", style: { position: "relative" }, onClick: function() {
          setShowAdminNotif(true);
        }, title: "Notifications", children: [
          "\u{1F514}",
          pendingCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { position: "absolute", top: 2, right: 2, background: "var(--red)", color: "#FFF", borderRadius: 99, fontSize: 9, fontWeight: 700, padding: "1px 4px", minWidth: 14, textAlign: "center" }, children: pendingCount })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "icon-btn", onClick: handleLogout, title: "Logout", children: "\u{1F6AA}" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "content", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "home" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HomeTab, { ...sharedProps }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "flats" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlatsTab, { ...sharedProps }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "overdue" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OverdueTab, { ...sharedProps, reload: loadData }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "income" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IncomeTab, { ...sharedProps, reload: loadData }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "expenses" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExpensesTab, { ...sharedProps, reload: loadData }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "reports" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportsTab, { ...sharedProps, canEmail: true }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "info" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTab, { ...sharedProps, reload: loadData }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "approvals" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApprovalsTab, { ...sharedProps, reload: loadData, initSec: approvalInitSec }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "notices" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NoticesTab, { notices, showToast, reload: loadData }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "advance" ? "block" : "none" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdvancePaymentDashboard, { flats, allPayments }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", { className: "tabbar", style: { overflowX: "auto", justifyContent: "flex-start" }, children: [{ id: "home", icon: "\u{1F3E0}", label: "Home" }, { id: "approvals", icon: "\u2705", label: "Approvals", badge: true }, { id: "flats", icon: "\u{1F3E2}", label: "Flats" }, { id: "overdue", icon: "\u{1F6A8}", label: "Overdue" }, { id: "income", icon: "\u{1F4B0}", label: "Income" }, { id: "expenses", icon: "\u{1F4B3}", label: "Expenses" }, { id: "reports", icon: "\u{1F4CA}", label: "Reports" }, { id: "info", icon: "\u2139\uFE0F", label: "Info" }, { id: "notices", icon: "\u{1F4E2}", label: "Notices" }, { id: "advance", icon: "\u{1F4C5}", label: "Advance" }].map(function(t) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "tab-item" + (tab === t.id ? " active" : ""), onClick: function() {
        setTab(t.id);
      }, style: { position: "relative", minWidth: 64, flexShrink: 0 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "tab-icon", children: t.icon }),
        t.label,
        t.badge && sharedProps.pendingCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { position: "absolute", top: 6, right: 4, background: "var(--red)", color: "#FFF", borderRadius: 99, fontSize: 9, fontWeight: 700, padding: "1px 5px", minWidth: 16, textAlign: "center" }, children: sharedProps.pendingCount })
      ] }, t.id);
    }) }),
    selFlat && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setSelFlat(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-title", children: [
            "Flat ",
            selFlat.flat_no
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-sub", children: [
            selFlat.bhk_type,
            " \xB7 Block ",
            selFlat.block,
            " \xB7 ",
            selFlat.occupancy === "owner" ? "Owner" : "Rented"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setSelFlat(null);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "amt-block", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ab-label", children: "Total Outstanding (All Time)" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ab-value", children: fmtRupee(totalOverdueAmt && overdueByFlat[selFlat.id] ? overdueByFlat[selFlat.id].reduce(function(s, x) {
            return s + x.amount;
          }, 0) : 0) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ab-detail", children: [
            monthLabel(selMonth),
            " \xB7 ",
            statusIcon(getStatusForFlat(selFlat.id)),
            " ",
            statusLabel(getStatusForFlat(selFlat.id))
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card mb14", children: [
          [["Flat", selFlat.flat_no], ["Type", selFlat.bhk_type], ["Block", selFlat.block], ["Monthly Charge", fmtRupee(selFlat.monthly_charge)]].map(function(row) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", children: row[0] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-value", children: row[1] })
            ] }, row[0]);
          }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", children: "Occupancy" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "select",
              {
                className: "ir-value",
                style: { border: "none", background: "transparent", fontWeight: 600, cursor: "pointer", color: "var(--text)", textAlign: "right" },
                value: selFlat.occupancy || "owner",
                onChange: async function(e) {
                  var val = e.target.value;
                  await supabase.from("flats").update({ occupancy: val }).eq("id", selFlat.id);
                  setFlats(function(prev) {
                    return prev.map(function(f) {
                      return f.id === selFlat.id ? Object.assign({}, f, { occupancy: val }) : f;
                    });
                  });
                  setSelFlat(function(p) {
                    return Object.assign({}, p, { occupancy: val });
                  });
                  showToast("\u2705 Occupancy updated");
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "owner", children: "Owner Occupied" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "rented", children: "Rented / Tenant" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "vacant", children: "Vacant" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { borderTop: "1px solid var(--border)", marginTop: 8, paddingTop: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                onClick: function() {
                  setShowFlatContacts(function(p) {
                    return !p;
                  });
                },
                style: { background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "var(--muted)", fontWeight: 600, width: "100%", textAlign: "left", padding: "2px 0", display: "flex", justifyContent: "space-between" },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u{1F464} Contact Details" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showFlatContacts ? "\u25B2" : "\u25BC" })
                ]
              }
            ),
            showFlatContacts && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { margin: "8px 0 4px", fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)" }, children: "Owner" }),
              [["owner_name", "Name", "e.g. John Doe"], ["owner_phone", "Phone", "10-digit mobile"], ["owner_email", "Email", "email@example.com"]].map(function(fld) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", style: { alignItems: "center" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", children: fld[1] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "input",
                    {
                      style: { border: "none", background: "transparent", fontWeight: 600, color: "var(--text)", textAlign: "right", width: "55%", outline: "none", fontSize: 13 },
                      placeholder: fld[2],
                      defaultValue: selFlat[fld[0]] || "",
                      onBlur: async function(e) {
                        var val = e.target.value.trim();
                        if (val === (selFlat[fld[0]] || "")) return;
                        var upd = {};
                        upd[fld[0]] = val || null;
                        await supabase.from("flats").update(upd).eq("id", selFlat.id);
                        setFlats(function(prev) {
                          return prev.map(function(f) {
                            return f.id === selFlat.id ? Object.assign({}, f, upd) : f;
                          });
                        });
                        setSelFlat(function(p) {
                          return Object.assign({}, p, upd);
                        });
                        showToast("\u2705 " + fld[1] + " saved");
                      }
                    }
                  )
                ] }, fld[0]);
              }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { margin: "8px 0 4px", fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)" }, children: "Tenant" }),
              [["tenant_name", "Name", "e.g. Jane Doe"], ["tenant_phone", "Phone", "10-digit mobile"]].map(function(fld) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", style: { alignItems: "center" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", children: fld[1] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "input",
                    {
                      style: { border: "none", background: "transparent", fontWeight: 600, color: "var(--text)", textAlign: "right", width: "55%", outline: "none", fontSize: 13 },
                      placeholder: fld[2],
                      defaultValue: selFlat[fld[0]] || "",
                      onBlur: async function(e) {
                        var val = e.target.value.trim();
                        if (val === (selFlat[fld[0]] || "")) return;
                        var upd = {};
                        upd[fld[0]] = val || null;
                        await supabase.from("flats").update(upd).eq("id", selFlat.id);
                        setFlats(function(prev) {
                          return prev.map(function(f) {
                            return f.id === selFlat.id ? Object.assign({}, f, upd) : f;
                          });
                        });
                        setSelFlat(function(p) {
                          return Object.assign({}, p, upd);
                        });
                        showToast("\u2705 " + fld[1] + " saved");
                      }
                    }
                  )
                ] }, fld[0]);
              })
            ] })
          ] })
        ] }),
        overdueByFlat[selFlat.id] && overdueByFlat[selFlat.id].length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sec-title", style: { marginBottom: 8 }, children: "Overdue Breakdown" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card mb14", children: overdueByFlat[selFlat.id].sort(function(a, b) {
            return a.month.localeCompare(b.month);
          }).map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", children: monthLabel(m.month) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-value", style: { color: "var(--red)" }, children: fmtRupee(m.amount) })
            ] }, m.month);
          }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "btn-grid", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-primary", onClick: function() {
            setPayModal(true);
          }, children: "\u{1F4B8} Record Payment" }),
          getStatusForFlat(selFlat.id) === "paid" || getStatusForFlat(selFlat.id) === "advance_paid" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                className: "btn btn-secondary",
                style: { borderColor: "var(--red)", color: "var(--red)" },
                onClick: async function() {
                  if (!window.confirm("Revert Flat " + selFlat.flat_no + " to UNPAID for " + monthLabel(selMonth) + "?\n\nThis will:\n\u2022 Mark bill as overdue\n\u2022 Delete the payment record for this month")) return;
                  await supabase.from("bills").update({ status: "overdue", arrears: selFlat.monthly_charge }).eq("flat_id", selFlat.id).eq("billing_month", selMonth);
                  await supabase.from("payments").delete().eq("flat_id", selFlat.id).eq("billing_month", selMonth);
                  showToast("\u21A9\uFE0F Flat " + selFlat.flat_no + " reverted to unpaid for " + monthLabel(selMonth));
                  setSelFlat(null);
                  await loadMonthData(selMonth);
                  await loadData();
                },
                children: "\u21A9\uFE0F Revert Unpaid"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                className: "btn btn-secondary",
                style: { borderColor: "var(--gold)", color: "var(--gold)" },
                onClick: async function() {
                  var { data: existPay } = await supabase.from("payments").select("*").eq("flat_id", selFlat.id).eq("billing_month", selMonth).single();
                  if (!existPay) {
                    showToast("No payment record found");
                    return;
                  }
                  var newAmt = window.prompt("Edit payment amount for " + selFlat.flat_no + " " + monthLabel(selMonth) + ":\nCurrent: \u20B9" + existPay.amount_paid, existPay.amount_paid);
                  if (!newAmt) return;
                  var amt = parseInt(newAmt);
                  if (isNaN(amt) || amt <= 0) {
                    showToast("Invalid amount");
                    return;
                  }
                  await supabase.from("payments").update({ amount_paid: amt }).eq("id", existPay.id);
                  var vari = amt - selFlat.monthly_charge;
                  if (amt >= selFlat.monthly_charge) {
                    await supabase.from("bills").update({ status: "paid", arrears: 0, amount_paid: amt, variance: vari }).eq("flat_id", selFlat.id).eq("billing_month", selMonth);
                  } else {
                    await supabase.from("bills").update({ status: "overdue", arrears: selFlat.monthly_charge - amt, amount_paid: amt, variance: vari }).eq("flat_id", selFlat.id).eq("billing_month", selMonth);
                  }
                  showToast("\u2705 Updated to \u20B9" + amt + (vari < 0 ? " \u2014 Shortfall \u20B9" + Math.abs(vari) : vari > 0 ? " \u2014 Excess \u20B9" + vari : ""));
                  await loadMonthData(selMonth);
                  await loadData();
                },
                children: "\u270F\uFE0F Edit Amount"
              }
            )
          ] }) : (
            /* Not paid — show Mark Paid */
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: function() {
              setPayForm({
                amount: String(selFlat.monthly_charge),
                mode: "Cash",
                ref: "",
                payDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
                payType: "current",
                months: []
              });
              setPayModal(true);
            }, children: "\u2713 Mark Paid" })
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", onClick: function() {
            var phone = selFlat.owner_phone || "";
            var ai = aptInfo || {};
            var overdueMonths = (overdueByFlat || {})[selFlat.id] || [];
            if (overdueMonths.length === 0) {
              showToast("No overdue months for this flat");
              return;
            }
            var monthList = overdueMonths.map(function(m) {
              return "\u2022 " + monthLabel(m.month) + " \u2014 \u20B9" + m.amount.toLocaleString("en-IN");
            }).join("\n");
            var total = overdueMonths.reduce(function(s, m) {
              return s + m.amount;
            }, 0);
            var msg = ["Dear Flat " + selFlat.flat_no + " Owner,", "", "Friendly reminder from Antony Pallazo Apartment Association.", "", "\u{1F4CC} Outstanding Maintenance Dues:", monthList, "Total Due: \u20B9" + total.toLocaleString("en-IN"), "", "\u{1F3E6} Bank: " + (ai.bank_name || "ICICI BANK LTD") + ", Acc: " + (ai.acc_no || "270201000458"), "UPI: " + (ai.upi_id || "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"), "", "Please pay at the earliest. Thank you! \u{1F64F}"].join("\n");
            if (!phone) {
              alert("No owner phone saved for this flat.\nMessage:\n\n" + msg);
              return;
            }
            window.open("https://wa.me/91" + phone + "?text=" + encodeURIComponent(msg), "_blank");
          }, children: "\u{1F4F1} WA Reminder" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", onClick: async function() {
            var fy = window.prompt("Financial Year (e.g. 2025-2026):", (/* @__PURE__ */ new Date()).getFullYear() - 1 + "-" + (/* @__PURE__ */ new Date()).getFullYear());
            if (!fy) return;
            var fp = fy.split("-");
            var { data: pays } = await supabase.from("payments").select("*").eq("flat_id", selFlat.id).gte("billing_month", fp[0] + "-04").lte("billing_month", fp[1] + "-03").order("billing_month");
            var total = (pays || []).reduce(function(s, p) {
              return s + p.amount_paid;
            }, 0);
            var ai = aptInfo || {};
            var rows = (pays || []).map(function(p) {
              return "<tr><td>" + monthLabel(p.billing_month) + "</td><td>" + p.payment_date + "</td><td>" + p.mode + "</td><td style='text-align:right'>\u20B9" + p.amount_paid.toLocaleString("en-IN") + "</td></tr>";
            }).join("");
            var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Certificate</title><style>body{font-family:Arial,sans-serif;max-width:600px;margin:40px auto;padding:20px}.header{text-align:center;border-bottom:3px solid #1A1410;padding-bottom:16px;margin-bottom:24px}h1{margin:0;font-size:20px;color:#1A1410}h2{margin:4px 0 0;font-size:13px;font-weight:normal;color:#666}.cert{background:#F8F6F0;border:2px solid #1A1410;border-radius:8px;padding:20px;margin:20px 0;text-align:center;line-height:2}.bold{font-weight:bold;font-size:18px}table{width:100%;border-collapse:collapse;margin:16px 0}th{background:#1A1410;color:#FFF;padding:8px;text-align:left}td{padding:8px;border-bottom:1px solid #eee}.total{background:#F8F6F0;font-weight:bold}.footer{text-align:center;margin-top:24px;color:#999;font-size:11px;border-top:1px solid #eee;padding-top:16px}</style></head><body><div class="header"><h1>Antony Pallazo</h1><h2>' + (ai.address || "Gangai Amman Kovil Street, Medavakkam, Chennai-600100") + '</h2></div><div class="cert"><p>This is to certify that</p><p class="bold">Flat ' + selFlat.flat_no + " \u2014 " + selFlat.bhk_type + '</p><p>has paid maintenance for FY <span class="bold">' + fy + '</span></p><p>Total: <span class="bold">\u20B9' + total.toLocaleString("en-IN") + "</span></p></div><table><tr><th>Month</th><th>Date</th><th>Mode</th><th>Amount</th></tr>" + rows + '<tr class="total"><td colspan="3">Total</td><td style="text-align:right">\u20B9' + total.toLocaleString("en-IN") + '</td></tr></table><div class="footer">Issued by Antony Pallazo Apartment Residents Welfare Association \xB7 ' + (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN") + "</div></body></html>";
            var a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
            a.download = "Certificate_" + selFlat.flat_no + "_FY" + fy + ".html";
            a.click();
            showToast("\u2705 Certificate downloaded!");
          }, children: "\u{1F4DC} Annual Certificate" })
        ] })
      ] })
    ] }) }),
    payModal && selFlat && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setPayModal(false);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "Record Payment" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-sub", children: [
            "Flat ",
            selFlat.flat_no,
            " \xB7 ",
            fmtRupee(selFlat.monthly_charge),
            "/month"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setPayModal(false);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", gap: 0, marginBottom: 16, borderRadius: 10, overflow: "hidden", border: "1.5px solid var(--border)" }, children: [["current", "\u{1F4C5} Current Month"], ["advance", "\u23E9 Advance"]].map(function(x) {
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
            setPayForm(function(p) {
              return Object.assign({}, p, {
                payType: x[0],
                months: [],
                amount: x[0] === "current" ? String(selFlat.monthly_charge) : ""
              });
            });
          }, style: {
            flex: 1,
            padding: "10px 6px",
            border: "none",
            cursor: "pointer",
            fontSize: 12,
            fontWeight: 600,
            fontFamily: "'DM Sans',sans-serif",
            background: payForm.payType === x[0] ? "var(--gold)" : "var(--card)",
            color: payForm.payType === x[0] ? "#FFF" : "var(--muted)"
          }, children: x[1] }, x[0]);
        }) }),
        payForm.payType === "current" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--bg)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { color: "var(--muted)" }, children: "Month: " }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontWeight: 600 }, children: monthLabel(selMonth) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { color: "var(--muted)", marginLeft: 12 }, children: "Expected: " }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontWeight: 600, color: "var(--gold)" }, children: fmtRupee(selFlat.monthly_charge) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Amount Received (\u20B9)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                className: "form-input",
                type: "number",
                placeholder: "e.g. " + selFlat.monthly_charge,
                value: payForm.amount,
                onChange: function(e) {
                  setPayForm(function(p) {
                    return Object.assign({}, p, { amount: e.target.value });
                  });
                }
              }
            )
          ] })
        ] }),
        payForm.payType === "advance" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#E8F5EE", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "var(--green)", fontWeight: 500 }, children: [
            "\u2705 Select months to pay in advance \xB7 ",
            fmtRupee(selFlat.monthly_charge),
            " per month"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Select Months (current + next 18)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }, children: function() {
              var shown = [];
              var now = /* @__PURE__ */ new Date();
              var y = now.getFullYear(), m = now.getMonth() + 1;
              for (var i = 0; i < 19; i++) {
                shown.push(y + "-" + String(m).padStart(2, "0"));
                m++;
                if (m > 12) {
                  m = 1;
                  y++;
                }
              }
              return shown;
            }().map(function(bm) {
              var isSel = payForm.months.indexOf(bm) !== -1;
              return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { onClick: function() {
                setPayForm(function(p) {
                  var nm = isSel ? p.months.filter(function(x) {
                    return x !== bm;
                  }) : p.months.concat([bm]);
                  return Object.assign({}, p, { months: nm, amount: String(selFlat.monthly_charge * nm.length) });
                });
              }, style: {
                padding: "6px 12px",
                borderRadius: 99,
                border: "1.5px solid",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 600,
                fontFamily: "'DM Sans',sans-serif",
                borderColor: isSel ? "var(--green)" : "var(--border)",
                background: isSel ? "#E8F5EE" : "var(--card)",
                color: isSel ? "var(--green)" : "var(--muted)"
              }, children: [
                isSel ? "\u2713 " : "",
                monthLabel(bm)
              ] }, bm);
            }) })
          ] }),
          payForm.months.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--bg)", borderRadius: 10, padding: "10px 14px", marginBottom: 14 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { color: "var(--muted)" }, children: [
                payForm.months.length,
                " month(s)"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontWeight: 700, color: "var(--green)" }, children: fmtRupee(selFlat.monthly_charge * payForm.months.length) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 4 }, children: payForm.months.slice().sort().map(monthLabel).join(", ") })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Date Received *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              type: "date",
              value: payForm.payDate,
              max: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
              onChange: function(e) {
                setPayForm(function(p) {
                  return Object.assign({}, p, { payDate: e.target.value });
                });
              }
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Payment Mode" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "select",
            {
              className: "form-input",
              value: payForm.mode,
              onChange: function(e) {
                setPayForm(function(p) {
                  return Object.assign({}, p, { mode: e.target.value });
                });
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Cash" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "UPI" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "NEFT" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "IMPS" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Cheque" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Bank Transfer" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Reference / Transaction ID" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              placeholder: "Optional",
              value: payForm.ref,
              onChange: function(e) {
                setPayForm(function(p) {
                  return Object.assign({}, p, { ref: e.target.value });
                });
              }
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: handlePayment, children: payForm.payType === "advance" && payForm.months.length > 0 ? "\u2705 Save Advance \xB7 " + fmtRupee(selFlat.monthly_charge * payForm.months.length) : "\u2705 Save Payment \xB7 " + fmtRupee(parseInt(payForm.amount) || selFlat.monthly_charge) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setPayModal(false);
        }, children: "Cancel" })
      ] })
    ] }) }),
    noticePanel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setNoticePanel(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { flex: 1, paddingRight: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: noticePanel.title }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: noticePanel.target })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setNoticePanel(null);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { style: { fontSize: 14, lineHeight: 1.75 }, children: noticePanel.body }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "btn-grid mt14", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-primary", onClick: function() {
            showToast("\u{1F4E4} Resent");
            setNoticePanel(null);
          }, children: "\u{1F4E4} Resend" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", onClick: function() {
            setNoticePanel(null);
          }, children: "\u2715 Close" })
        ] })
      ] })
    ] }) }),
    showAdminNotif && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setShowAdminNotif(false);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "\u{1F514} Notifications" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: "Recent activity" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setShowAdminNotif(false);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", style: { padding: 0 }, children: [
        pendingCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px", background: "#FFF9E6", borderBottom: "1px solid var(--border)" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 13, fontWeight: 700, color: "var(--gold)" }, children: [
            "\u23F3 ",
            pendingCount,
            " pending approval",
            pendingCount > 1 ? "s" : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: async function() {
            setShowAdminNotif(false);
            var { data: pend } = await supabase.from("pending_approvals_summary").select("*").single();
            var targetSec = "registrations";
            if (pend && (pend.pending_payments || 0) > 0) targetSec = "payments";
            else if (pend && (pend.pending_registrations || 0) > 0) targetSec = "registrations";
            setApprovalInitSec(targetSec);
            setTab("approvals");
          }, style: { marginTop: 6, fontSize: 12, color: "var(--gold)", background: "none", border: "1.5px solid var(--gold)", borderRadius: 6, padding: "4px 12px", cursor: "pointer", fontWeight: 600 }, children: "View Approvals \u2192" })
        ] }),
        function() {
          var recentPay = (allPayments || []).slice(0, 5);
          return recentPay.map(function(p, i) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px", borderBottom: "1px solid var(--border)" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 13, fontWeight: 600 }, children: [
                "\u{1F4B0} Flat ",
                p.flat_id,
                " \u2014 ",
                monthLabel(p.billing_month)
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: [
                fmtRupee(p.amount_paid),
                " \xB7 ",
                p.mode,
                " \xB7 ",
                p.payment_date
              ] })
            ] }, i);
          });
        }(),
        (allPayments || []).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F514}" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No recent activity" })
        ] })
      ] })
    ] }) }),
    showAdminPass && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      AdminChangePasswordModal,
      {
        profile: userProfile,
        onClose: function() {
          setShowAdminPass(false);
        },
        showToast
      }
    ),
    toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "toast", children: toast })
  ] });
}
function AdminChangePasswordModal(props) {
  var [form, setForm] = (0, import_react.useState)({ current: "", next: "", confirm: "" });
  var [err, setErr] = (0, import_react.useState)("");
  var [saving, setSaving] = (0, import_react.useState)(false);
  var isSuperAdmin = props.profile && props.profile.id === "super-admin";
  async function save() {
    setErr("");
    if (!form.current || !form.next || !form.confirm) {
      setErr("Fill all fields");
      return;
    }
    if (form.next !== form.confirm) {
      setErr("New passwords don't match");
      return;
    }
    if (form.next.length < 6) {
      setErr("Password must be at least 6 characters");
      return;
    }
    setSaving(true);
    if (isSuperAdmin) {
      var sa = await supabase.from("super_admin_credentials").select("*").eq("id", 1).single();
      if (sa.error || !sa.data) {
        setErr("Could not verify the current admin password. Check your connection and try again.");
        setSaving(false);
        return;
      }
      if (form.current !== sa.data.password_hash) {
        setErr("Current password is incorrect");
        setSaving(false);
        return;
      }
      var upd = await supabase.from("super_admin_credentials").upsert({ id: 1, username: "admin", password_hash: form.next });
      setSaving(false);
      if (upd.error) {
        setErr(upd.error.message);
        return;
      }
      await syncOwnAuthPassword(form.next);
      props.showToast("\u2705 Admin password changed! Use the new password next time you login.");
      props.onClose();
      return;
    }
    var check = await supabase.from("resident_users").select("password_hash").eq("id", props.profile.id).single();
    if (check.error || check.data.password_hash !== form.current) {
      setErr("Current password is incorrect");
      setSaving(false);
      return;
    }
    var upd2 = await supabase.from("resident_users").update({ password_hash: form.next }).eq("id", props.profile.id);
    setSaving(false);
    if (upd2.error) {
      setErr(upd2.error.message);
      return;
    }
    await syncOwnAuthPassword(form.next);
    props.showToast("\u2705 Password changed successfully!");
    props.onClose();
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: props.onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
    e.stopPropagation();
  }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "Change Password" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: props.profile?.name })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: props.onClose, children: "\u2715" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
      isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FFF9E6", borderRadius: 10, padding: "10px 12px", marginBottom: 14, fontSize: 12, color: "#7A5C00", lineHeight: 1.6 }, children: [
        "\u26A0\uFE0F This is the shared super-admin account. Changing this password affects everyone who logs in as ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "admin" }),
        ". Make sure to share the new password with other committee members who need it."
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Current Password *" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            className: "form-input",
            type: "password",
            value: form.current,
            onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { current: e.target.value });
              });
              setErr("");
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "New Password * (min 6 chars)" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            className: "form-input",
            type: "password",
            value: form.next,
            onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { next: e.target.value });
              });
              setErr("");
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Confirm New Password *" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            className: "form-input",
            type: "password",
            value: form.confirm,
            onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { confirm: e.target.value });
              });
              setErr("");
            }
          }
        )
      ] }),
      err && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FDEDEC", color: "var(--red)", fontSize: 12, padding: "8px 12px", borderRadius: 8, marginBottom: 12 }, children: [
        "\u26A0\uFE0F ",
        err
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: save, disabled: saving, children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : "\u2705 Update Password" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: props.onClose, children: "Close" })
    ] })
  ] }) });
}
function MonthSelector(props) {
  var idx = ALL_MONTHS.indexOf(props.selMonth);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "month-selector", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "month-nav", onClick: function() {
      props.setSelMonth(ALL_MONTHS[idx - 1]);
    }, disabled: idx <= 0, children: "\u2039" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "month-select", value: props.selMonth, onChange: function(e) {
      props.setSelMonth(e.target.value);
    }, children: ALL_MONTHS.slice().reverse().map(function(m) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "month-nav", onClick: function() {
      props.setSelMonth(ALL_MONTHS[idx + 1]);
    }, disabled: idx >= ALL_MONTHS.length - 1, children: "\u203A" })
  ] });
}
function HomeTab(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "hero", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hero-greeting", children: "Committee Admin" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hero-name", children: "Antony Pallazo" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "hero-month", children: [
        monthLabel(props.selMonth),
        " \xB7 ",
        props.flats.length,
        " Flats"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hero-divider" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "hero-stats", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hs-val", children: fmtRupee(props.collected) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hs-label", children: "Collected" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hs-val orange", children: fmtRupee(props.totalOverdueAmt) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hs-label", children: "All-time Dues" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hs-val", style: { color: "#7DCEA0" }, children: fmtRupee(props.bankBal) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hs-label", children: "Bank Balance" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonthSelector, { selMonth: props.selMonth, setSelMonth: props.setSelMonth }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "0 16px 12px" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "13px 16px 11px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "coll-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
          monthLabel(props.selMonth),
          " Collection"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [
          fmtRupee(props.collected),
          " / ",
          fmtRupee(props.expected)
        ] })
      ] }),
      function() {
        var total = props.monthBills.length || 1;
        var advCnt = (props.monthBills || []).filter(function(b) {
          return b.status === "paid" && b.billing_month > props.selMonth;
        }).length;
        var dueCnt = (props.monthBills || []).filter(function(b) {
          var today = /* @__PURE__ */ new Date();
          return b.status === "overdue" && b.billing_month === props.selMonth && today.getDate() <= DUE_DAY;
        }).length;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "multi-bar", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bar-paid", style: { width: props.paidCnt / total * 100 + "%" } }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { height: "100%", background: "#2563EB", width: advCnt / total * 100 + "%", transition: "width .4s" } }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bar-partial", style: { width: props.partCnt / total * 100 + "%" } }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { height: "100%", background: "#D4A853", width: dueCnt / total * 100 + "%", transition: "width .4s" } }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bar-overdue", style: { width: props.overdCnt / total * 100 + "%" } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bar-legend", children: [["#2D7A4F", props.paidCnt + " Paid"], ["#2563EB", advCnt + " Advance"], ["#D4691E", props.partCnt + " Partial"], ["#D4A853", dueCnt + " Due"], ["#C0392B", props.overdCnt + " Overdue"]].filter(function(x) {
            return parseInt(x[1]) > 0;
          }).map(function(x) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "bar-dot", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dot", style: { background: x[0] } }),
              x[1]
            ] }, x[1]);
          }) })
        ] });
      }()
    ] }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "stat-grid", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "stat-card green", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-label", children: "Month Collected" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-value", children: fmtRupee(props.collected) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sc-sub", children: [
          props.paidCnt,
          " of ",
          props.monthBills.length,
          " flats"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "stat-card red", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-label", children: "All-Time Dues" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-value", children: fmtRupee(props.totalOverdueAmt) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-sub", children: "11 flats \xB7 22 months" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "stat-card gold", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-label", children: "Month Expected" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-value", children: fmtRupee(props.expected) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sc-sub", children: [
          props.monthBills.length,
          " flats"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "stat-card", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-label", children: "Month Expenses" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-value", children: fmtRupee(props.monthlyExp) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sc-sub", children: monthLabel(props.selMonth) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { margin: "0 16px 12px", background: "linear-gradient(135deg,#0D2B1F,#1A4A30)", borderRadius: 14, padding: "16px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 6 }, children: "Estimated Bank Balance (All-Time)" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#7DCEA0", fontSize: 26, fontWeight: 700, fontFamily: "'Playfair Display',serif" }, children: fmtRupee(props.bankBal) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 12 }, children: [["Total Income", fmtRupee(props.totalIncome), "#7DCEA0"], ["Total Expenses", fmtRupee(props.totalExpAmt), "#E08080"], ["FD Asset", fmtRupee(props.activeFD), "#D4A853"]].map(function(x) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.4)", fontSize: 9, marginBottom: 3 }, children: x[0] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: x[2], fontSize: 13, fontWeight: 700 }, children: x[1] })
        ] }, x[0]);
      }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginTop: 10, fontSize: 10, color: "rgba(255,255,255,.3)" }, children: [
        "Opening ",
        fmtRupee(parseFloat(props.acctSettings.opening_balance || 0)),
        " + Maint ",
        fmtRupee(props.totalMaint),
        " + Corpus ",
        fmtRupee(props.totalCorpus),
        " + Other ",
        fmtRupee(props.totalOtherInc + props.fdMatured),
        " \u2212 Exp ",
        fmtRupee(props.totalExpAmt)
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "section", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sec-title", children: "Quick Actions" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, padding: "0 16px 12px" }, children: [{ icon: "\u{1F3E2}", label: "All Flats", action: function() {
      props.setTab("flats");
    } }, { icon: "\u{1F6A8}", label: "Overdue", action: function() {
      props.setTab("overdue");
    } }, { icon: "\u{1F4B0}", label: "Income", action: function() {
      props.setTab("income");
    } }, { icon: "\u{1F4E4}", label: "Reminders", action: function() {
      props.showToast("\u{1F4E4} Reminders sent to " + props.overdCnt + " defaulters");
    } }].map(function(q) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer", background: "none", border: "none" }, onClick: q.action, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { width: 52, height: 52, borderRadius: 13, background: "var(--card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21 }, children: q.icon }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 10.5, fontWeight: 600, color: "var(--muted)", textAlign: "center" }, children: q.label })
      ] }, q.label);
    }) }),
    props.overdCnt > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "section", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sec-title", children: [
        "Not Paid \u2013 ",
        monthLabel(props.selMonth)
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "px16 mb14", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: props.monthBills.filter(function(b) {
        return b.status === "overdue";
      }).map(function(b) {
        var f = props.flats.find(function(x) {
          return x.id === b.flat_id;
        });
        if (!f) return null;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flat-item", onClick: function() {
          props.setSelFlat(f);
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-left", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fi-avatar overdue", children: f.flat_no }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-name", children: [
                "Flat ",
                f.flat_no
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-meta", children: [
                f.bhk_type,
                " \xB7 Block ",
                f.block
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-right", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fi-amount overdue", children: fmtRupee(b.arrears || b.total_amount) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "chip overdue", children: "Overdue" })
          ] })
        ] }, b.flat_id);
      }) }) })
    ] })
  ] });
}
function FlatsTab(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonthSelector, { selMonth: props.selMonth, setSelMonth: props.setSelMonth }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "search-wrap", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "search-icon", children: "\u{1F50D}" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "search-input", placeholder: "Search flat or block\u2026", value: props.search, onChange: function(e) {
        props.setSearch(e.target.value);
      } })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "filter-bar", children: [["all", "All"], ["paid", "Paid"], ["overdue", "Overdue"], ["3bhk", "3BHK"], ["2bhk", "2BHK"], ["1bhk", "1BHK"]].map(function(x) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "pill" + (props.filter === x[0] ? " active" : ""), onClick: function() {
        props.setFilter(x[0]);
      }, children: x[1] }, x[0]);
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "px16 mb14", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
      props.filteredFlats.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F3E2}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No flats match" })
      ] }),
      props.filteredFlats.map(function(f) {
        var st = props.getStatusForFlat(f.id);
        var bill = props.getBillForFlat(f.id);
        var displaySt = st === "pending" ? "pending" : st;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flat-item", onClick: function() {
          props.setSelFlat(f);
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-left", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fi-avatar " + (displaySt === "paid" || displaySt === "advance_paid" ? "paid" : displaySt === "overdue" || displaySt === "partial" ? "overdue" : "vacant"), children: f.flat_no }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-name", children: [
                "Flat ",
                f.flat_no,
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontSize: 11, color: "var(--muted)", fontWeight: 400 }, children: [
                  "\xB7 ",
                  f.bhk_type
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-meta", children: [
                "Block ",
                f.block,
                " \xB7 ",
                f.occupancy === "owner" ? "Owner Occupied" : "Rented"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-right", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fi-amount", style: { color: statusColor(displaySt) }, children: fmtRupee(displaySt === "overdue" || displaySt === "partial" ? bill && bill.arrears ? bill.arrears : f.monthly_charge : f.monthly_charge) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "chip", style: { background: statusBg(displaySt), color: statusColor(displaySt), border: "1.5px solid " + statusColor(displaySt), fontWeight: 600 }, children: [
              statusIcon(displaySt),
              " ",
              statusLabel(displaySt)
            ] })
          ] })
        ] }, f.id);
      })
    ] }) })
  ] });
}
function OverdueTab(props) {
  var [view, setView] = (0, import_react.useState)("flat");
  var [payingMonth, setPayingMonth] = (0, import_react.useState)(null);
  var [payForm, setPayForm] = (0, import_react.useState)({ amount: "", mode: "Cash", ref: "", payDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0] });
  var [saving, setSaving] = (0, import_react.useState)(false);
  var [waMsg, setWaMsg] = (0, import_react.useState)(null);
  var FLAT_ORDER = [
    "A1",
    "A2",
    "A3",
    "A4",
    "A5",
    "A6",
    "B1",
    "B2",
    "B3",
    "B4",
    "B5",
    "B6",
    "C1",
    "C2",
    "C3",
    "C4",
    "C5",
    "C6",
    "D1D2",
    "D3",
    "D4",
    "D5",
    "E1",
    "E2",
    "E3",
    "E4",
    "F1",
    "F2",
    "F3",
    "F4"
  ];
  var overdueFlats = (props.flats || []).filter(function(f) {
    return props.overdueByFlat[f.id] && props.overdueByFlat[f.id].length > 0;
  }).sort(function(a, b) {
    return FLAT_ORDER.indexOf(a.id) - FLAT_ORDER.indexOf(b.id);
  });
  var totalMonths = Object.values(props.overdueByFlat).reduce(function(s, arr) {
    return s + arr.length;
  }, 0);
  async function markPaid() {
    if (!payForm.payDate) {
      props.showToast("\u26A0\uFE0F Enter payment date");
      return;
    }
    var amt = parseInt(payForm.amount);
    if (!amt || amt <= 0) {
      props.showToast("\u26A0\uFE0F Enter valid amount");
      return;
    }
    setSaving(true);
    try {
      var dup = await supabase.from("payments").select("id").eq("flat_id", payingMonth.flat_id).eq("billing_month", payingMonth.month);
      if (!dup.error && dup.data && dup.data.length > 0) {
        await supabase.from("payments").update({ amount_paid: amt, mode: payForm.mode, reference: payForm.ref, payment_date: payForm.payDate }).eq("flat_id", payingMonth.flat_id).eq("billing_month", payingMonth.month);
      } else {
        await supabase.from("payments").insert({
          flat_id: payingMonth.flat_id,
          billing_month: payingMonth.month,
          amount_paid: amt,
          mode: payForm.mode,
          reference: payForm.ref || null,
          payment_date: payForm.payDate
        });
      }
      var variance = amt - payingMonth.amount;
      var isFullPaid = amt >= payingMonth.amount;
      var pm = payingMonth.month;
      var py = parseInt(pm.slice(0, 4)), pmo = parseInt(pm.slice(5, 7));
      var pdueM = pmo === 12 ? "01" : String(pmo + 1).padStart(2, "0");
      var pdueY = pmo === 12 ? py + 1 : py;
      await supabase.from("bills").upsert({
        flat_id: payingMonth.flat_id,
        billing_month: pm,
        total_amount: payingMonth.amount,
        due_date: pdueY + "-" + pdueM + "-10",
        status: isFullPaid ? "paid" : "overdue",
        arrears: isFullPaid ? 0 : payingMonth.amount - amt,
        amount_paid: amt,
        variance
      }, { onConflict: "flat_id,billing_month" });
      if (variance < 0) {
        props.showToast("\u2705 Recorded \u2014 \u26A0\uFE0F Shortfall \u20B9" + Math.abs(variance).toLocaleString("en-IN") + " still overdue");
      } else if (variance > 0) {
        props.showToast("\u2705 Recorded \u2014 \u2191 Excess \u20B9" + variance.toLocaleString("en-IN") + " noted for Flat " + payingMonth.flat_no);
      } else {
        props.showToast("\u2705 Payment recorded for Flat " + payingMonth.flat_no + " \u2014 " + monthLabel(payingMonth.month));
      }
      var flatObj = (props.flats || []).find(function(f) {
        return f.id === payingMonth.flat_id;
      });
      var ownerPhone = flatObj?.owner_phone || "";
      if (ownerPhone) {
        var rMsg = ["\u{1F3DB} Antony Pallazo \u2014 Payment Confirmation", "", "Flat: " + payingMonth.flat_no, "Month: " + monthLabel(payingMonth.month), "Amount: " + fmtRupee(parseInt(payForm.amount)), "Mode: " + payForm.mode, "Date: " + payForm.payDate, payForm.ref ? "Ref: " + payForm.ref : "", "\u2705 Payment recorded. Thank you!"].filter(Boolean).join("\n");
        if (window.confirm("Send receipt via WhatsApp to " + ownerPhone + "?"))
          window.open("https://wa.me/91" + ownerPhone + "?text=" + encodeURIComponent(rMsg), "_blank");
      }
      setPayingMonth(null);
      await props.reload();
    } catch (e) {
      props.showToast("\u274C " + e.message);
    }
    setSaving(false);
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    waMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setWaMsg(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "\u{1F4F1} WhatsApp Reminder" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-sub", children: [
            "Flat ",
            waMsg.flat_no,
            " \xB7 ",
            waMsg.months.length,
            " month(s) overdue"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setWaMsg(null);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: "#E8F5EE", borderRadius: 10, padding: "12px 14px", marginBottom: 14, fontSize: 12, color: "#1a7a3a", lineHeight: 1.6, whiteSpace: "pre-wrap", fontFamily: "monospace" }, children: waMsg.text }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "a",
          {
            href: "https://wa.me/91" + waMsg.phone + "?text=" + encodeURIComponent(waMsg.text),
            target: "_blank",
            rel: "noreferrer",
            style: { display: "block", background: "#25D366", color: "#FFF", textAlign: "center", padding: "12px", borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: "none", marginBottom: 10 },
            children: "\u{1F4F2} Open in WhatsApp"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", onClick: function() {
          navigator.clipboard.writeText(waMsg.text).then(function() {
            props.showToast("\u2705 Message copied!");
          });
        }, children: "\u{1F4CB} Copy Message" })
      ] })
    ] }) }),
    payingMonth && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setPayingMonth(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "Record Payment" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-sub", children: [
            "Flat ",
            payingMonth.flat_no,
            " \xB7 ",
            monthLabel(payingMonth.month),
            " \xB7 Overdue ",
            fmtRupee(payingMonth.amount)
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setPayingMonth(null);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Amount (\u20B9) *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              type: "number",
              value: payForm.amount,
              onChange: function(e) {
                setPayForm(function(p) {
                  return Object.assign({}, p, { amount: e.target.value });
                });
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 3 }, children: [
            "Overdue amount: ",
            fmtRupee(payingMonth.amount)
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Mode *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: payForm.mode, onChange: function(e) {
              setPayForm(function(p) {
                return Object.assign({}, p, { mode: e.target.value });
              });
            }, children: ["Cash", "UPI", "NEFT", "IMPS", "Cheque", "Bank Transfer"].map(function(m) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: m }, m);
            }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Payment Date *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                className: "form-input",
                type: "date",
                value: payForm.payDate,
                max: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
                onChange: function(e) {
                  setPayForm(function(p) {
                    return Object.assign({}, p, { payDate: e.target.value });
                  });
                }
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Reference / Transaction ID" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              placeholder: "UPI ref, cheque no etc.",
              value: payForm.ref,
              onChange: function(e) {
                setPayForm(function(p) {
                  return Object.assign({}, p, { ref: e.target.value });
                });
              }
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: markPaid, disabled: saving, children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : "\u2713 Record Payment" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setPayingMonth(null);
        }, children: "Cancel" })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "14px 16px 8px" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#C0392B,#E05B4E)", borderRadius: 14, padding: "14px 16px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.6)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 4 }, children: "Total All-Time Outstanding Dues" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontSize: 28, fontWeight: 700, fontFamily: "'Playfair Display',serif" }, children: fmtRupee(props.totalOverdueAmt) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "rgba(255,255,255,.7)", fontSize: 12, marginTop: 4 }, children: [
        overdueFlats.length,
        " flats \xB7 ",
        totalMonths,
        " months unpaid"
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-tabs", children: [["flat", "By Flat"], ["year", "By Year"], ["month", "By Month"]].map(function(x) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "income-tab" + (view === x[0] ? " active" : ""), onClick: function() {
        setView(x[0]);
      }, children: x[1] }, x[0]);
    }) }),
    view === "flat" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "10px 16px 24px" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
      overdueFlats.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u2705" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No outstanding dues!" })
      ] }),
      overdueFlats.map(function(f) {
        var months = props.overdueByFlat[f.id] || [];
        var tot = months.reduce(function(s, x) {
          return s + x.amount;
        }, 0);
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { borderBottom: "1px solid var(--border)" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flat-item", style: { borderBottom: "none" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-left", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fi-avatar overdue", children: f.flat_no }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-name", children: [
                  "Flat ",
                  f.flat_no,
                  " ",
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontSize: 11, color: "var(--muted)", fontWeight: 400 }, children: [
                    "\xB7 ",
                    f.bhk_type
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-meta", children: [
                  months.length,
                  " month",
                  months.length > 1 ? "s" : "",
                  " unpaid \xB7 Block ",
                  f.block
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fi-right", style: { flexDirection: "column", alignItems: "flex-end", gap: 6 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fi-amount overdue", children: fmtRupee(tot) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 6 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "chip overdue", children: [
                  months.length,
                  " Month",
                  months.length > 1 ? "s" : ""
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                  var ai = props.aptInfo || {};
                  var sortedMonths = months.slice().sort(function(a, b) {
                    return a.month.localeCompare(b.month);
                  });
                  var monthList = sortedMonths.map(function(m) {
                    return "\u2022 " + monthLabel(m.month) + " \u2014 " + fmtRupee(m.amount);
                  }).join("\n");
                  var totalDue = months.reduce(function(s, m) {
                    return s + m.amount;
                  }, 0);
                  var msg = [
                    "Dear Flat " + f.flat_no + " Owner,",
                    "",
                    "This is a friendly reminder from Antony Pallazo Apartment Association.",
                    "",
                    "\u{1F4CC} Outstanding Maintenance Dues:",
                    monthList,
                    "Total Due: " + fmtRupee(totalDue),
                    "",
                    "\u{1F3E6} Antony Pallazo Bank Details:",
                    "Account Name: " + (ai.acc_name || "PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION"),
                    "Account No: " + (ai.acc_no || "270201000458"),
                    "Bank: " + (ai.bank_name || "ICICI BANK LTD") + " | Branch: " + (ai.branch || "KOVILAMBAKKAM"),
                    "IFSC: " + (ai.ifsc || "ICIC0002702"),
                    "UPI: " + (ai.upi_id || "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"),
                    "",
                    "Please make the payment at the earliest and share the screenshot for confirmation.",
                    "Thank you! \u{1F64F}"
                  ].join("\n");
                  var phone = f.owner_phone || "";
                  setWaMsg({ flat_no: f.flat_no, months, text: msg, phone });
                }, style: { background: "#25D366", color: "#FFF", border: "none", borderRadius: 6, padding: "3px 8px", fontSize: 11, fontWeight: 600, cursor: "pointer" }, children: "\u{1F4F1} WA" })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "0 12px 10px" }, children: months.slice().sort(function(a, b) {
            return a.month.localeCompare(b.month);
          }).map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 4px", borderTop: "1px solid var(--border)" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { color: "var(--muted)", fontSize: 13 }, children: monthLabel(m.month) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontWeight: 600, color: "var(--red)" }, children: fmtRupee(m.amount) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                  setPayForm({ amount: String(m.amount), mode: "Cash", ref: "", payDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0] });
                  setPayingMonth({ flat_id: f.id, flat_no: f.flat_no, month: m.month, amount: m.amount, bhk: f.bhk_type });
                }, style: { background: "var(--green)", color: "#FFF", border: "none", borderRadius: 8, padding: "4px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }, children: "\u2713 Pay" })
              ] })
            ] }, m.month);
          }) })
        ] }, f.id);
      })
    ] }) }),
    view === "year" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "10px 16px 24px" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: Object.keys(props.overdueByYear).sort().reverse().map(function(yr) {
      var yd = props.overdueByYear[yr];
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { borderBottom: "1px solid var(--border)" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 15, fontWeight: 700 }, children: [
              "Year ",
              yr
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: [
              Object.keys(yd.flats).length,
              " flats overdue"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 16, fontWeight: 700, color: "var(--red)" }, children: fmtRupee(yd.total) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "0 16px 10px" }, children: Object.keys(yd.flats).sort(function(a, b) {
          return FLAT_ORDER.indexOf(a) - FLAT_ORDER.indexOf(b);
        }).map(function(flat) {
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "overdue-month-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              "Flat ",
              flat
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontWeight: 600, color: "var(--red)" }, children: fmtRupee(yd.flats[flat]) })
          ] }, flat);
        }) })
      ] }, yr);
    }) }) }),
    view === "month" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "10px 16px 24px" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: function() {
      var byMonth = {};
      Object.keys(props.overdueByFlat).forEach(function(flat) {
        (props.overdueByFlat[flat] || []).forEach(function(item) {
          if (!byMonth[item.month]) byMonth[item.month] = { total: 0, flats: [] };
          byMonth[item.month].total += item.amount;
          byMonth[item.month].flats.push({ flat, amount: item.amount });
        });
      });
      return Object.keys(byMonth).sort().reverse().map(function(m) {
        var md = byMonth[m];
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { borderBottom: "1px solid var(--border)" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 15, fontWeight: 700 }, children: monthLabel(m) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: [
                md.flats.length,
                " flat",
                md.flats.length > 1 ? "s" : "",
                " overdue"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 16, fontWeight: 700, color: "var(--red)" }, children: fmtRupee(md.total) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "0 12px 10px" }, children: md.flats.map(function(x) {
            var flatObj = (props.flats || []).find(function(f) {
              return f.id === x.flat;
            });
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 4px", borderTop: "1px solid var(--border)" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                "Flat ",
                x.flat
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontWeight: 600, color: "var(--red)" }, children: fmtRupee(x.amount) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                  setPayForm({ amount: String(x.amount), mode: "Cash", ref: "", payDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0] });
                  setPayingMonth({ flat_id: x.flat, flat_no: x.flat, month: m, amount: x.amount, bhk: flatObj?.bhk_type || "" });
                }, style: { background: "var(--green)", color: "#FFF", border: "none", borderRadius: 8, padding: "4px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }, children: "\u2713 Pay" })
              ] })
            ] }, x.flat);
          }) })
        ] }, m);
      });
    }() }) })
  ] });
}
function IncomeTab(props) {
  var [sec, setSec] = (0, import_react.useState)("other");
  var [showForm, setShowForm] = (0, import_react.useState)(false);
  var [editing, setEditing] = (0, import_react.useState)(null);
  var [saving, setSaving] = (0, import_react.useState)(false);
  var [formType, setFormType] = (0, import_react.useState)("other");
  var [form, setForm] = (0, import_react.useState)({});
  var totalFdMat = (props.fdData || []).filter(function(f) {
    return f.status === "matured";
  }).reduce(function(s, f) {
    return s + (f.matured_amount || 0);
  }, 0);
  var totalFdInv = (props.fdData || []).reduce(function(s, f) {
    return s + (f.invested_amount || 0);
  }, 0);
  function openAdd(type) {
    setFormType(type);
    setEditing(null);
    setForm({});
    setShowForm(true);
  }
  function openEdit(type, item) {
    setFormType(type);
    setEditing(item);
    setForm({ ...item });
    setShowForm(true);
  }
  async function saveForm() {
    setSaving(true);
    var result;
    if (formType === "other") {
      if (!form.source || !form.amount) {
        props.showToast("\u26A0\uFE0F Fill source and amount");
        setSaving(false);
        return;
      }
      var data = { source: form.source, amount: parseFloat(form.amount), received_date: form.received_date || null };
      result = editing ? await supabase.from("other_income").update(data).eq("id", editing.id) : await supabase.from("other_income").insert(data);
    } else if (formType === "corpus") {
      if (!form.flat_id || !form.amount) {
        props.showToast("\u26A0\uFE0F Fill flat and amount");
        setSaving(false);
        return;
      }
      var data = { flat_id: form.flat_id, amount: parseFloat(form.amount), paid_date: form.paid_date || null, mode: form.mode || "Bank Transfer" };
      result = editing ? await supabase.from("corpus_payments").update(data).eq("id", editing.id) : await supabase.from("corpus_payments").insert(data);
    } else if (formType === "fd") {
      if (!form.account_no || !form.invested_amount) {
        props.showToast("\u26A0\uFE0F Fill account no and amount");
        setSaving(false);
        return;
      }
      var data = { account_no: form.account_no, invested_amount: parseFloat(form.invested_amount), invested_date: form.invested_date || null, matured_amount: form.matured_amount ? parseFloat(form.matured_amount) : null, matured_date: form.matured_date || null, status: form.matured_amount ? "matured" : "active" };
      result = editing ? await supabase.from("fixed_deposits").update(data).eq("id", editing.id) : await supabase.from("fixed_deposits").insert(data);
    }
    setSaving(false);
    if (result && result.error) {
      props.showToast("\u274C " + result.error.message);
      return;
    }
    props.showToast(editing ? "\u2705 Updated!" : "\u2705 Added!");
    setShowForm(false);
    await props.reload();
  }
  async function deleteItem(table, id) {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    await supabase.from(table).delete().eq("id", id);
    props.showToast("\u{1F5D1} Deleted");
    await props.reload();
  }
  var ALL_FLATS_LIST = ["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3", "B4", "B5", "B6", "C1", "C2", "C3", "C4", "C5", "C6", "D1D2", "D3", "D4", "D5", "E1", "E2", "E3", "E4", "F1", "F2", "F3", "F4"];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#1A1410,#2C2018)", margin: "14px 16px 0", borderRadius: 16, padding: "16px 18px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 12 }, children: "All-Time Income Summary" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }, children: [["Maintenance", fmtRupee(props.totalMaint), "1,418 payments"], ["Other Income", fmtRupee(props.totalOtherInc), "Interest, rent & refunds"], ["Corpus Fund", fmtRupee(props.totalCorpus), "30 flats \xB7 one-time"], ["FD Matured", fmtRupee(props.fdMatured), "\u20B9" + totalFdInv.toLocaleString("en-IN") + " invested"]].map(function(x) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, marginBottom: 3 }, children: x[0] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontSize: 17, fontWeight: 700 }, children: x[1] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.4)", fontSize: 10, marginTop: 1 }, children: x[2] })
        ] }, x[0]);
      }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-tabs", children: [["other", "Other Income"], ["corpus", "Corpus Fund"], ["fd", "Fixed Deposits"]].map(function(x) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "income-tab" + (sec === x[0] ? " active" : ""), onClick: function() {
        setSec(x[0]);
      }, children: x[1] }, x[0]);
    }) }),
    sec === "other" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "10px 16px 24px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "row-between mb14", style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: [
          (props.otherIncome || []).filter(function(x) {
            return x.source !== "Opening Bank Balance";
          }).length,
          " records"
        ] }),
        !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
          openAdd("other");
        }, children: "\uFF0B Add Income" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: (props.otherIncome || []).filter(function(x) {
        return x.source !== "Opening Bank Balance";
      }).map(function(item, i) {
        var icon = item.source && (item.source.toLowerCase().includes("fd") || item.source.toLowerCase().includes("fixed")) ? "\u{1F3E6}" : item.source && item.source.toLowerCase().includes("interest") ? "\u{1F4C8}" : "\u{1F4B5}";
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "income-item", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-icon", style: { background: "#1A2A3A" }, children: icon }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "income-info", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-src", children: item.source }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-date", children: item.received_date || "Date not recorded" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-amt", children: fmtRupee(item.amount) }),
            !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 4, marginTop: 4 }, children: [
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                openEdit("other", item);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--gold)" }, children: "\u270F\uFE0F" }),
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                deleteItem("other_income", item.id);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--red)" }, children: "\u{1F5D1}" })
            ] })
          ] })
        ] }, item.id || i);
      }) })
    ] }),
    sec === "corpus" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "10px 16px 24px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#B8860B,#D4A853)", borderRadius: 12, padding: "14px 16px", marginBottom: 12 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.7)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase" }, children: "Total Corpus Fund" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontSize: 26, fontWeight: 700, fontFamily: "'Playfair Display',serif", marginTop: 4 }, children: fmtRupee(props.totalCorpus) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "rgba(255,255,255,.7)", fontSize: 12, marginTop: 4 }, children: [
          (props.corpusData || []).length,
          " of 30 flats paid"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "row-between", style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: [
          (props.corpusData || []).length,
          " entries"
        ] }),
        !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
          openAdd("corpus");
        }, children: "\uFF0B Add Entry" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: (props.corpusData || []).map(function(c, i) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "corpus-item", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "corpus-flat", children: [
              "Flat ",
              c.flat_id
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "corpus-date", children: [
              c.paid_date || "\u2014",
              " \xB7 ",
              c.mode || "\u2014"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "corpus-amt", children: fmtRupee(c.amount) }),
            !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 4, marginTop: 4 }, children: [
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                openEdit("corpus", c);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--gold)" }, children: "\u270F\uFE0F" }),
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                deleteItem("corpus_payments", c.id);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--red)" }, children: "\u{1F5D1}" })
            ] })
          ] })
        ] }, c.id || i);
      }) })
    ] }),
    sec === "fd" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "10px 16px 24px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "row-between", style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: [
          (props.fdData || []).length,
          " FD account",
          (props.fdData || []).length !== 1 ? "s" : ""
        ] }),
        !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
          openAdd("fd");
        }, children: "\uFF0B Add FD" })
      ] }),
      (props.fdData || []).map(function(fd, i) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fd-card", style: { marginBottom: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fd-header", style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fd-acc", children: [
                "A/c: ",
                fd.account_no
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fd-amt", children: fmtRupee(fd.invested_amount) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fd-status " + (fd.status === "matured" ? "fd-matured" : "fd-active"), children: fd.status === "matured" ? "\u2713 Matured" : "\u23F3 Active" })
            ] }),
            !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 6, marginTop: 4 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                openEdit("fd", fd);
              }, style: { border: "none", background: "rgba(255,255,255,.15)", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer", color: "#FFF" }, children: "\u270F\uFE0F Edit" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                deleteItem("fixed_deposits", fd.id);
              }, style: { border: "none", background: "rgba(255,255,255,.15)", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer", color: "#FFC0C0" }, children: "\u{1F5D1}" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: [["Invested", fmtRupee(fd.invested_amount)], ["Invested Date", fd.invested_date || "\u2014"], ["Matured Amount", fd.matured_amount ? fmtRupee(fd.matured_amount) : "Not yet matured"], ["Maturity Date", fd.matured_date || "\u2014"], fd.matured_amount && ["Interest Earned", fmtRupee(fd.matured_amount - fd.invested_amount)]].filter(Boolean).map(function(row) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", children: row[0] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-value", children: row[1] })
            ] }, row[0]);
          }) })
        ] }, fd.id || i);
      })
    ] }),
    showForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setShowForm(false);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-title", children: [
            editing ? "Edit" : "Add",
            " ",
            formType === "other" ? "Income" : formType === "corpus" ? "Corpus Entry" : "Fixed Deposit"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: "* required fields" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setShowForm(false);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        formType === "other" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Source *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. Bank Interest, Gym Rent", value: form.source || "", onChange: function(e) {
              setForm(function(p) {
                return { ...p, source: e.target.value };
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Amount (\u20B9) *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", placeholder: "0", value: form.amount || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, amount: e.target.value };
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Date Received" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "date", value: form.received_date || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, received_date: e.target.value };
                });
              } })
            ] })
          ] })
        ] }),
        formType === "corpus" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Flat *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: form.flat_id || "", onChange: function(e) {
              setForm(function(p) {
                return { ...p, flat_id: e.target.value };
              });
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "Select Flat" }),
              ALL_FLATS_LIST.map(function(f) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: f, children: f }, f);
              })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Amount (\u20B9) *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", placeholder: "5000", value: form.amount || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, amount: e.target.value };
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Date Paid" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "date", value: form.paid_date || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, paid_date: e.target.value };
                });
              } })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Mode" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: form.mode || "Bank Transfer", onChange: function(e) {
              setForm(function(p) {
                return { ...p, mode: e.target.value };
              });
            }, children: ["Cash", "UPI", "NEFT", "IMPS", "Cheque", "Bank Transfer"].map(function(m) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: m }, m);
            }) })
          ] })
        ] }),
        formType === "fd" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Account Number *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. 270213007407", value: form.account_no || "", onChange: function(e) {
              setForm(function(p) {
                return { ...p, account_no: e.target.value };
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Invested Amount *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", placeholder: "0", value: form.invested_amount || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, invested_amount: e.target.value };
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Invested Date" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "date", value: form.invested_date || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, invested_date: e.target.value };
                });
              } })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "10px 0 6px", fontSize: 12, fontWeight: 600, color: "var(--muted)", letterSpacing: ".5px", textTransform: "uppercase" }, children: "Maturity details (fill when FD matures)" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Matured Amount" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", placeholder: "Leave blank if active", value: form.matured_amount || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, matured_amount: e.target.value };
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Maturity Date" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "date", value: form.matured_date || "", onChange: function(e) {
                setForm(function(p) {
                  return { ...p, matured_date: e.target.value };
                });
              } })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: saveForm, disabled: saving, children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : editing ? "\u2705 Update" : "\u2705 Save" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setShowForm(false);
        }, children: "Cancel" })
      ] })
    ] }) })
  ] });
}
function ExpensesTab(props) {
  var [viewAll, setViewAll] = (0, import_react.useState)(false);
  var [showForm, setShowForm] = (0, import_react.useState)(false);
  var [editing, setEditing] = (0, import_react.useState)(null);
  var [saving, setSaving] = (0, import_react.useState)(false);
  var [deleting, setDeleting] = (0, import_react.useState)(null);
  var CATS = ["Salary", "Electricity", "Sewage", "Repairs", "Cleaning", "Maintenance", "Staff Welfare", "Admin", "Other"];
  var emptyForm = { vendor: "", category: "Salary", amount: "", expense_date: "", billing_month: props.selMonth, invoice_no: "" };
  var [form, setForm] = (0, import_react.useState)(emptyForm);
  var displayed = viewAll ? props.allExpenses || [] : props.monthExp || [];
  var total = displayed.reduce(function(s, e) {
    return s + e.amount;
  }, 0);
  var bycat = {};
  displayed.forEach(function(e) {
    bycat[e.category] = (bycat[e.category] || 0) + e.amount;
  });
  function openAdd() {
    setForm({ ...emptyForm, billing_month: props.selMonth });
    setEditing(null);
    setShowForm(true);
  }
  function openEdit(e) {
    setForm({ vendor: e.vendor || "", category: e.category || "Other", amount: String(e.amount || ""), expense_date: e.expense_date || "", billing_month: e.billing_month || props.selMonth, invoice_no: e.invoice_no || "" });
    setEditing(e);
    setShowForm(true);
  }
  async function saveExpense() {
    if (!form.vendor || !form.amount || !form.expense_date) {
      props.showToast("\u26A0\uFE0F Fill vendor, amount and date");
      return;
    }
    setSaving(true);
    var data = { vendor: form.vendor.trim(), category: form.category, amount: parseFloat(form.amount), expense_date: form.expense_date, billing_month: form.billing_month, invoice_no: form.invoice_no.trim() || null };
    var result;
    if (editing) result = await supabase.from("expenses").update(data).eq("id", editing.id);
    else result = await supabase.from("expenses").insert(data);
    setSaving(false);
    if (result.error) {
      props.showToast("\u274C " + result.error.message);
      return;
    }
    props.showToast(editing ? "\u2705 Expense updated!" : "\u2705 Expense added!");
    setShowForm(false);
    await props.reload();
  }
  async function deleteExpense(e) {
    if (!window.confirm("Delete this expense? This cannot be undone.")) return;
    setDeleting(e.id);
    await supabase.from("expenses").delete().eq("id", e.id);
    setDeleting(null);
    props.showToast("\u{1F5D1} Expense deleted");
    await props.reload();
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    !viewAll && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonthSelector, { selMonth: props.selMonth, setSelMonth: props.setSelMonth }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "0 16px 10px", marginTop: viewAll ? 14 : 0 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "14px 16px 12px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 10, letterSpacing: "1.2px", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6, fontWeight: 700 }, children: viewAll ? "All-Time Expenses" : "Expenses \u2013 " + monthLabel(props.selMonth) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 26, fontWeight: 700, fontFamily: "'Playfair Display',serif", color: "var(--red)" }, children: fmtRupee(total) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 7, marginTop: 10 }, children: Object.keys(bycat).sort(function(a, b) {
        return bycat[b] - bycat[a];
      }).map(function(c) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--bg)", borderRadius: 7, padding: "4px 10px", fontSize: 11, fontWeight: 600 }, children: [
          catEmoji(c),
          " ",
          c,
          ": ",
          fmtRupee(bycat[c])
        ] }, c);
      }) })
    ] }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "section row-between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sec-title", style: { marginBottom: 0 }, children: viewAll ? "All Expenses (" + (props.allExpenses || []).length + ")" : monthLabel(props.selMonth) + " (" + (props.monthExp || []).length + ")" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 8 }, children: [
        !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: openAdd, children: "\uFF0B Add" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", style: { background: viewAll ? "var(--muted)" : "var(--gold)" }, onClick: function() {
          setViewAll(function(v) {
            return !v;
          });
        }, children: viewAll ? "\u{1F4C5} Month" : "\u{1F4CB} All" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "px16 mb14 mt10", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
      displayed.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4B3}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          "No expenses for this ",
          viewAll ? "period" : "month"
        ] })
      ] }),
      displayed.map(function(e, i) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "exp-item", style: { position: "relative" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "exp-icon", children: catEmoji(e.category) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "exp-info", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "exp-vendor", children: e.vendor }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "exp-cat", children: [
              e.category,
              e.billing_month ? " \xB7 " + monthLabel(e.billing_month) : "",
              e.invoice_no ? " \xB7 " + e.invoice_no : ""
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "exp-right", style: { textAlign: "right" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "exp-amount", children: fmtRupee(e.amount) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "exp-date", children: e.expense_date }),
            !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 4, marginTop: 4, justifyContent: "flex-end" }, children: [
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                openEdit(e);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--gold)" }, children: "\u270F\uFE0F Edit" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                deleteExpense(e);
              }, disabled: deleting === e.id, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--red)" }, children: "\u{1F5D1}" })
            ] })
          ] })
        ] }, e.id || i);
      })
    ] }) }),
    showForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setShowForm(false);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: editing ? "Edit Expense" : "Add Expense" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: "All fields marked * are required" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setShowForm(false);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Vendor / Description *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. TNEB, CleanPro", value: form.vendor, onChange: function(e) {
            setForm(function(p) {
              return { ...p, vendor: e.target.value };
            });
          } })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Category *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: form.category, onChange: function(e) {
            setForm(function(p) {
              return { ...p, category: e.target.value };
            });
          }, children: CATS.map(function(c) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: c }, c);
          }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Amount (\u20B9) *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", placeholder: "0", value: form.amount, onChange: function(e) {
              setForm(function(p) {
                return { ...p, amount: e.target.value };
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Date *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "date", value: form.expense_date, onChange: function(e) {
              setForm(function(p) {
                return { ...p, expense_date: e.target.value };
              });
            } })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Billing Month" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: form.billing_month, onChange: function(e) {
              setForm(function(p) {
                return { ...p, billing_month: e.target.value };
              });
            }, children: ALL_MONTHS.slice().reverse().map(function(m) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
            }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Invoice No" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "Optional", value: form.invoice_no, onChange: function(e) {
              setForm(function(p) {
                return { ...p, invoice_no: e.target.value };
              });
            } })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: saveExpense, disabled: saving, children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : editing ? "\u2705 Update Expense" : "\u2705 Save Expense" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setShowForm(false);
        }, children: "Cancel" })
      ] })
    ] }) })
  ] });
}
function InfoTab(props) {
  var [sec, setSec] = (0, import_react.useState)("slabs");
  var [showForm, setShowForm] = (0, import_react.useState)(false);
  var [formType, setFormType] = (0, import_react.useState)("slab");
  var [editing, setEditing] = (0, import_react.useState)(null);
  var [saving, setSaving] = (0, import_react.useState)(false);
  var [form, setForm] = (0, import_react.useState)({});
  var [recalcResult, setRecalcResult] = (0, import_react.useState)(null);
  var [recalcRunning, setRecalcRunning] = (0, import_react.useState)(false);
  function openAdd(type) {
    setFormType(type);
    setEditing(null);
    setForm({});
    setShowForm(true);
    setRecalcResult(null);
  }
  function openEdit(type, item) {
    setFormType(type);
    setEditing(item);
    setForm(Object.assign({}, item));
    setShowForm(true);
    setRecalcResult(null);
  }
  async function saveForm() {
    setSaving(true);
    var result;
    if (formType === "slab") {
      if (!form.start_month || !form.charge_1bhk || !form.charge_2bhk || !form.charge_3bhk) {
        props.showToast("\u26A0\uFE0F Fill all fields");
        setSaving(false);
        return;
      }
      var data = {
        start_month: form.start_month,
        end_month: form.end_month || null,
        charge_1bhk: parseInt(form.charge_1bhk),
        charge_2bhk: parseInt(form.charge_2bhk),
        charge_3bhk: parseInt(form.charge_3bhk)
      };
      result = editing ? await supabase.from("maintenance_slabs").update(data).eq("id", editing.id) : await supabase.from("maintenance_slabs").insert(data);
    } else if (formType === "eb") {
      var data = { block_name: form.block_name, service_no: form.service_no, notes: form.notes || null };
      result = editing ? await supabase.from("eb_details").update(data).eq("id", editing.id) : await supabase.from("eb_details").insert(data);
    } else if (formType === "employee") {
      var data = {
        name: form.name,
        role: form.role || null,
        salary: parseInt(form.salary),
        joined_date: form.joined_date || null,
        active: form.active !== false
      };
      result = editing ? await supabase.from("employee_details").update(data).eq("id", editing.id) : await supabase.from("employee_details").insert(data);
    } else if (formType === "aptinfo" || formType === "bankinfo") {
      var keys = Object.keys(form);
      for (var i = 0; i < keys.length; i++) {
        await supabase.from("apartment_info").upsert({ key: keys[i], value: String(form[keys[i]]) }, { onConflict: "key" });
      }
      props.showToast("\u2705 Info saved!");
      setSaving(false);
      setShowForm(false);
      await props.reload();
      return;
    }
    setSaving(false);
    if (result && result.error) {
      props.showToast("\u274C " + result.error.message);
      return;
    }
    props.showToast(editing ? "\u2705 Updated!" : "\u2705 Added!");
    setShowForm(false);
    await props.reload();
  }
  async function deleteItem(table, id) {
    if (!window.confirm("Delete this entry?")) return;
    await supabase.from(table).delete().eq("id", id);
    props.showToast("\u{1F5D1} Deleted");
    await props.reload();
  }
  async function recalculateBills(slab) {
    setRecalcRunning(true);
    setRecalcResult(null);
    var endM = slab.end_month || (/* @__PURE__ */ new Date()).getFullYear() + "-" + String((/* @__PURE__ */ new Date()).getMonth() + 1).padStart(2, "0");
    var { data: bills } = await supabase.from("bills").select("*,flats(bhk_type)").gte("billing_month", slab.start_month).lte("billing_month", endM);
    if (!bills) {
      setRecalcRunning(false);
      return;
    }
    var { data: actualPayments } = await supabase.from("payments").select("flat_id,billing_month,amount_paid");
    var paidMap = {};
    (actualPayments || []).forEach(function(p) {
      paidMap[p.flat_id + "|" + p.billing_month] = p.amount_paid;
    });
    var changes = [];
    for (var i = 0; i < bills.length; i++) {
      var b = bills[i];
      var bhk = b.flats?.bhk_type;
      if (!bhk) continue;
      var newCharge = bhk === "1BHK" ? slab.charge_1bhk : bhk === "2BHK" ? slab.charge_2bhk : slab.charge_3bhk;
      if (newCharge === b.total_amount) continue;
      var diff = newCharge - b.total_amount;
      var paidAmt = paidMap[b.flat_id + "|" + b.billing_month] || 0;
      var newStatus, newArrears;
      if (paidAmt >= newCharge) {
        newStatus = "paid";
        newArrears = 0;
      } else if (paidAmt > 0) {
        newStatus = "overdue";
        newArrears = newCharge - paidAmt;
      } else {
        newStatus = "overdue";
        newArrears = newCharge;
      }
      if (newCharge !== b.total_amount || newStatus !== b.status || newArrears !== b.arrears) {
        changes.push({
          flat_id: b.flat_id,
          billing_month: b.billing_month,
          old: b.total_amount,
          newAmt: newCharge,
          diff,
          oldStatus: b.status,
          newStatus,
          newArrears,
          paidAmt
        });
      }
    }
    setRecalcResult(changes);
    setRecalcRunning(false);
  }
  async function applyRecalc(slab) {
    if (!recalcResult || recalcResult.length === 0) return;
    setRecalcRunning(true);
    for (var i = 0; i < recalcResult.length; i++) {
      var c = recalcResult[i];
      await supabase.from("bills").update({
        total_amount: c.newAmt,
        status: c.newStatus,
        arrears: c.newArrears,
        amount_paid: c.paidAmt || 0,
        variance: c.paidAmt ? c.paidAmt - c.newAmt : 0
      }).eq("flat_id", c.flat_id).eq("billing_month", c.billing_month);
    }
    props.showToast("\u2705 Bills recalculated \u2014 " + recalcResult.length + " bills updated");
    setRecalcResult(null);
    setRecalcRunning(false);
    await props.reload();
  }
  var G = { padding: "10px 16px 24px" };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#1A1410,#2C2018)", margin: "14px 16px 0", borderRadius: 16, padding: "16px 18px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 8 }, children: "Apartment Information" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontSize: 20, fontWeight: 700, fontFamily: "'Playfair Display',serif" }, children: props.aptInfo.name || "Antony Pallazo" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 12, marginTop: 4 }, children: props.aptInfo.address || "" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 16, marginTop: 10 }, children: [
        ["Total Flats", props.aptInfo.total_flats || 30],
        ["Due Day", props.aptInfo.due_day || "10"],
        ["3 BHK", (props.flats || []).filter(function(f) {
          return f.bhk_type === "3BHK";
        }).length || 6],
        ["2 BHK", (props.flats || []).filter(function(f) {
          return f.bhk_type === "2BHK";
        }).length || 17],
        ["1 BHK", (props.flats || []).filter(function(f) {
          return f.bhk_type === "1BHK";
        }).length || 7]
      ].map(function(x) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.4)", fontSize: 10 }, children: x[0] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontWeight: 700, fontSize: 14, marginTop: 2 }, children: x[1] })
        ] }, x[0]);
      }) }),
      !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          onClick: function() {
            openAdd("aptinfo");
            setForm(Object.assign({}, props.aptInfo));
          },
          style: { marginTop: 12, background: "rgba(255,255,255,.15)", color: "#FFF", border: "none", borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" },
          children: "\u270F\uFE0F Edit Info"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-tabs", children: [["slabs", "\u{1F3E0} Maintenance"], ["eb", "\u26A1 EB"], ["employees", "\u{1F477} Staff"], ["bank", "\u{1F3E6} Bank"]].map(function(x) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "income-tab" + (sec === x[0] ? " active" : ""), onClick: function() {
        setSec(x[0]);
      }, children: x[1] }, x[0]);
    }) }),
    sec === "slabs" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: G, children: [
      !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FFF9E6", border: "1.5px solid #D4A853", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontSize: 12, color: "#7A5C00", lineHeight: 1.7 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "\u26A0\uFE0F Important:" }),
        " When changing maintenance amount, set the ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "End Month" }),
        " on the old slab, then add a new slab with the new amount and ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Start Month" }),
        ". Then use ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Recalculate Bills" }),
        " to update all affected bills \u2014 flats that paid advance will show the difference as overdue."
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "row-between", style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: [
          (props.maintenanceSlabs || []).length,
          " slabs"
        ] }),
        !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
          openAdd("slab");
        }, children: "\uFF0B Add Slab" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: (props.maintenanceSlabs || []).map(function(s, i) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { borderBottom: "1px solid var(--border)" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontWeight: 700, fontSize: 14 }, children: [
                monthLabel(s.start_month),
                " \u2192 ",
                s.end_month ? monthLabel(s.end_month) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { color: "var(--green)", fontWeight: 700 }, children: "Present" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: "Active slab" })
            ] }),
            !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 6 }, children: [
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                openEdit("slab", s);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer", color: "var(--gold)" }, children: "\u270F\uFE0F" }),
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                deleteItem("maintenance_slabs", s.id);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer", color: "var(--red)" }, children: "\u{1F5D1}" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }, children: [["1 BHK", "\u20B9" + s.charge_1bhk], ["2 BHK", "\u20B9" + s.charge_2bhk], ["3 BHK", "\u20B9" + s.charge_3bhk]].map(function(x) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--bg)", borderRadius: 8, padding: "8px 10px", textAlign: "center" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 10, color: "var(--muted)" }, children: x[0] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 700, fontSize: 15, color: "var(--gold)", marginTop: 2 }, children: x[1] })
            ] }, x[0]);
          }) }),
          !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              onClick: function() {
                recalculateBills(s);
              },
              disabled: recalcRunning,
              style: { marginTop: 10, width: "100%", border: "1.5px solid var(--gold)", background: "#FFF9E6", color: "var(--gold)", borderRadius: 8, padding: "8px", fontSize: 12, fontWeight: 600, cursor: "pointer" },
              children: recalcRunning ? "\u23F3 Checking..." : "\u{1F504} Preview Bill Recalculation"
            }
          ),
          !props.readOnly && recalcResult && recalcResult.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { marginTop: 8, padding: "8px 10px", background: "#E8F5EE", borderRadius: 8, fontSize: 12, color: "var(--green)" }, children: "\u2705 All bills already correct for this slab" }),
          !props.readOnly && recalcResult && recalcResult.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginTop: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, fontWeight: 600, marginBottom: 6, color: "var(--red)" }, children: [
              recalcResult.length,
              " bills need updating:"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { maxHeight: 160, overflowY: "auto", borderRadius: 8, border: "1px solid var(--border)" }, children: recalcResult.map(function(c) {
              var isAdvancePaid = c.paidAmt > 0 && c.oldStatus === "paid";
              return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", padding: "6px 10px", borderBottom: "1px solid var(--border)", fontSize: 12 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                  "Flat ",
                  c.flat_id,
                  " \xB7 ",
                  monthLabel(c.billing_month),
                  isAdvancePaid && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 10, background: "#FFF9E6", color: "var(--gold)", borderRadius: 4, padding: "1px 5px", marginLeft: 6, fontWeight: 600 }, children: "advance" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { color: c.newStatus === "paid" ? "var(--green)" : c.diff > 0 ? "var(--red)" : "var(--gold)", fontWeight: 600 }, children: [
                  "\u20B9",
                  c.old,
                  "\u2192\u20B9",
                  c.newAmt,
                  c.newStatus === "paid" ? " \u2705 stays paid" : c.paidAmt > 0 ? " \u26A0\uFE0F short \u20B9" + (c.newAmt - c.paidAmt) : " +\u20B9" + c.diff + " owed"
                ] })
              ] }, c.flat_id + c.billing_month);
            }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                onClick: function() {
                  var paidCount = recalcResult.filter(function(c) {
                    return c.newStatus === "paid";
                  }).length;
                  var overdueCount = recalcResult.filter(function(c) {
                    return c.newStatus === "overdue";
                  }).length;
                  var msg = "You are about to update " + recalcResult.length + " bills:\n" + (paidCount > 0 ? "\u2022 " + paidCount + " bills restored to PAID\n" : "") + (overdueCount > 0 ? "\u2022 " + overdueCount + " bills marked OVERDUE\n" : "") + "\nThis cannot be undone. Continue?";
                  if (window.confirm(msg)) applyRecalc(s);
                },
                style: { marginTop: 8, width: "100%", border: "none", background: "var(--red)", color: "#FFF", borderRadius: 8, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer" },
                children: [
                  "\u26A1 Apply \u2014 Update ",
                  recalcResult.length,
                  " Bills"
                ]
              }
            )
          ] })
        ] }) }, s.id || i);
      }) })
    ] }),
    sec === "eb" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: G, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "row-between", style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: [
          (props.ebDetails || []).length,
          " blocks"
        ] }),
        !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
          openAdd("eb");
        }, children: "\uFF0B Add Block" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: (props.ebDetails || []).map(function(e, i) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 600, fontSize: 13 }, children: e.block_name }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: e.notes || "EB Service Number" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 700, fontSize: 14, fontFamily: "monospace" }, children: e.service_no }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 4, marginTop: 4, justifyContent: "flex-end" }, children: [
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                openEdit("eb", e);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--gold)" }, children: "\u270F\uFE0F" }),
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                deleteItem("eb_details", e.id);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--red)" }, children: "\u{1F5D1}" })
            ] })
          ] })
        ] }, e.id || i);
      }) })
    ] }),
    sec === "employees" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: G, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--card)", borderRadius: 12, padding: "14px 16px", border: "1px solid var(--border)", marginBottom: 14 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 10, color: "var(--muted)", letterSpacing: "1px", textTransform: "uppercase", marginBottom: 6 }, children: "Monthly Salary Total" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 24, fontWeight: 700, fontFamily: "'Playfair Display',serif", color: "var(--red)" }, children: fmtRupee((props.employeeDetails || []).filter(function(e) {
          return e.active;
        }).reduce(function(s, e) {
          return s + e.salary;
        }, 0)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 4 }, children: [
          (props.employeeDetails || []).filter(function(e) {
            return e.active;
          }).length,
          " active employees"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "row-between", style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: [
          (props.employeeDetails || []).length,
          " employees"
        ] }),
        !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
          openAdd("employee");
        }, children: "\uFF0B Add Employee" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: (props.employeeDetails || []).map(function(e, i) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 600, fontSize: 13 }, children: e.name }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: [
              e.role || "\u2014",
              " ",
              !e.active ? "\xB7 Inactive" : ""
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontWeight: 700, fontSize: 14, color: "var(--red)" }, children: [
              fmtRupee(e.salary),
              "/mo"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 4, marginTop: 4, justifyContent: "flex-end" }, children: [
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                openEdit("employee", e);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--gold)" }, children: "\u270F\uFE0F" }),
              !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                deleteItem("employee_details", e.id);
              }, style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontSize: 11, cursor: "pointer", color: "var(--red)" }, children: "\u{1F5D1}" })
            ] })
          ] })
        ] }, e.id || i);
      }) })
    ] }),
    sec === "bank" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: G, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#0A2A4A,#0D3B6E)", borderRadius: 14, padding: "18px 16px", marginBottom: 14 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 8 }, children: "Association Bank Account" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontSize: 15, fontWeight: 700, lineHeight: 1.5 }, children: props.aptInfo.acc_name || "PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION \u2013 MEDAVAKKAM" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", style: { marginBottom: 14 }, children: [
        ["Account Number", props.aptInfo.acc_no || "270201000458"],
        ["Bank", props.aptInfo.bank_name || "ICICI BANK LTD"],
        ["Branch", props.aptInfo.branch || "KOVILAMBAKKAM"],
        ["IFSC Code", props.aptInfo.ifsc || "ICIC0002702"],
        ["UPI ID", props.aptInfo.upi_id || "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"]
      ].map(function(row) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", style: { flexWrap: "wrap", gap: 4 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", style: { flexShrink: 0, minWidth: 110 }, children: row[0] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-value", style: { wordBreak: "break-all", fontFamily: row[0] === "Account Number" || row[0] === "IFSC Code" ? "monospace" : "inherit", letterSpacing: row[0] === "Account Number" ? "1.5px" : "inherit" }, children: row[1] })
        ] }, row[0]);
      }) }),
      !props.readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          onClick: function() {
            setFormType("bankinfo");
            setEditing(null);
            setForm(Object.assign({}, props.aptInfo));
            setShowForm(true);
          },
          className: "btn btn-secondary",
          children: "\u270F\uFE0F Edit Bank Details"
        }
      )
    ] }),
    showForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setShowForm(false);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-title", children: [
          editing ? "Edit" : "Add",
          " ",
          formType === "slab" ? "Maintenance Slab" : formType === "eb" ? "EB Details" : formType === "employee" ? "Employee" : "Apartment Info"
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setShowForm(false);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        formType === "slab" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FFF9E6", borderRadius: 8, padding: "10px 12px", marginBottom: 14, fontSize: 12, color: "#7A5C00" }, children: [
            "To change rates mid-year: set ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "End Month" }),
            " on this slab, then add a new slab with the new rates and correct Start Month."
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Start Month *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "month", value: form.start_month || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { start_month: e.target.value });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "End Month (blank = present)" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "month", value: form.end_month || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { end_month: e.target.value || null });
                });
              } })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "1 BHK (\u20B9) *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", value: form.charge_1bhk || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { charge_1bhk: e.target.value });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "2 BHK (\u20B9) *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", value: form.charge_2bhk || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { charge_2bhk: e.target.value });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "3 BHK (\u20B9) *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", value: form.charge_3bhk || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { charge_3bhk: e.target.value });
                });
              } })
            ] })
          ] })
        ] }),
        formType === "eb" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Block Name *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. A Block", value: form.block_name || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { block_name: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "EB Service Number *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. 9331118361", value: form.service_no || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { service_no: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Notes" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "Optional", value: form.notes || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { notes: e.target.value });
              });
            } })
          ] })
        ] }),
        formType === "employee" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Name *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", value: form.name || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { name: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Role" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. Security, Housekeeping", value: form.role || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { role: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Monthly Salary (\u20B9) *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", value: form.salary || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { salary: e.target.value });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Joined Date" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "date", value: form.joined_date || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { joined_date: e.target.value });
                });
              } })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "form-group", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: form.active !== false, onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { active: e.target.checked });
              });
            } }),
            " Active Employee"
          ] }) })
        ] }),
        formType === "aptinfo" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Apartment Name" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", value: form.name || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { name: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Address" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", value: form.address || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { address: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Total Flats" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", value: form.total_flats || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { total_flats: e.target.value });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Due Day of Month" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", min: "1", max: "31", value: form.due_day || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { due_day: e.target.value });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Corpus per Flat (\u20B9)" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", type: "number", value: form.corpus_per_flat || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { corpus_per_flat: e.target.value });
                });
              } })
            ] })
          ] })
        ] }),
        formType === "bankinfo" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Account Name" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", value: form.acc_name || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { acc_name: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Account Number" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. 270201000458", value: form.acc_no || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { acc_no: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Bank Name" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", value: form.bank_name || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { bank_name: e.target.value });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Branch" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", value: form.branch || "", onChange: function(e) {
                setForm(function(p) {
                  return Object.assign({}, p, { branch: e.target.value });
                });
              } })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "IFSC Code" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. ICIC0002702", value: form.ifsc || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { ifsc: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "UPI ID" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "e.g. name@icici", value: form.upi_id || "", onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { upi_id: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "UPI payee name" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "as registered with the bank", value: form.upi_name || "", onChange: function(e) {
                var v = e.target.value;
                setForm(function(p) {
                  return Object.assign({}, p, { upi_name: v });
                });
              } })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "UPI merchant code" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "4 digits, e.g. 8641", inputMode: "numeric", value: form.upi_mcc || "", onChange: function(e) {
                var v = e.target.value;
                setForm(function(p) {
                  return Object.assign({}, p, { upi_mcc: v });
                });
              } })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", margin: "-4px 0 12px", lineHeight: 1.5 }, children: "The merchant code (MCC) and payee name are in your bank's UPI QR code. Google Pay needs them for a business UPI ID. Leave blank to use the defaults." })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: saveForm, disabled: saving, children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : editing ? "\u2705 Update" : "\u2705 Save" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setShowForm(false);
        }, children: "Cancel" })
      ] })
    ] }) })
  ] });
}
function ResidentPortal(props) {
  var flatId = props.profile.flat_id;
  var isOwner = props.profile.role === "owner";
  var [tab, setTab] = (0, import_react.useState)("home");
  var [loading, setLoading] = (0, import_react.useState)(true);
  var [toast, setToast] = (0, import_react.useState)(null);
  var [bills, setBills] = (0, import_react.useState)([]);
  var [payments, setPayments] = (0, import_react.useState)([]);
  var [submissions, setSubmissions] = (0, import_react.useState)([]);
  var [notifications, setNotifications] = (0, import_react.useState)([]);
  var [file, setFile] = (0, import_react.useState)(null);
  var [showPayForm, setShowPayForm] = (0, import_react.useState)(false);
  var [saving, setSaving] = (0, import_react.useState)(false);
  var [payForm, setPayForm] = (0, import_react.useState)({
    billing_month: getCurrentMonth(),
    amount: "",
    mode: "UPI",
    reference: "",
    notes: "",
    transaction_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    payType: "single",
    months: []
  });
  var [showChangePass, setShowChangePass] = (0, import_react.useState)(false);
  var [passForm, setPassForm] = (0, import_react.useState)({ current: "", next: "", confirm: "" });
  var [passSaving, setPassSaving] = (0, import_react.useState)(false);
  var [passErr, setPassErr] = (0, import_react.useState)("");
  var [resSlabs, setResSlabs] = (0, import_react.useState)([]);
  var [resAptInfo, setResAptInfo] = (0, import_react.useState)({});
  var [ownerEB, setOwnerEB] = (0, import_react.useState)([]);
  var [ownerStaff, setOwnerStaff] = (0, import_react.useState)([]);
  var [ownerExpenses, setOwnerExpenses] = (0, import_react.useState)([]);
  var [ownerIncome, setOwnerIncome] = (0, import_react.useState)([]);
  var [ownerCorpus, setOwnerCorpus] = (0, import_react.useState)([]);
  var [ownerFD, setOwnerFD] = (0, import_react.useState)([]);
  var [ownerPayments, setOwnerPayments] = (0, import_react.useState)([]);
  var [ownerMonthlySummary, setOwnerMonthlySummary] = (0, import_react.useState)([]);
  var [ownerOverdue, setOwnerOverdue] = (0, import_react.useState)([]);
  var [ownerSelMonth, setOwnerSelMonth] = (0, import_react.useState)(getCurrentMonth());
  var [pendingCount, setPendingCount] = (0, import_react.useState)(0);
  function showToast(msg) {
    setToast(msg);
    setTimeout(function() {
      setToast(null);
    }, 2800);
  }
  async function loadResidentData() {
    setLoading(true);
    try {
      var [b, p, s, n] = await Promise.all([
        supabase.from("flat_month_status").select("*").eq("flat_id", flatId).order("billing_month", { ascending: false }),
        supabase.from("payments").select("*").eq("flat_id", flatId).order("payment_date", { ascending: false }),
        supabase.from("payment_submissions").select("*").eq("flat_id", flatId).order("created_at", { ascending: false }),
        supabase.from("notifications").select("*").eq("user_id", props.profile.id).order("created_at", { ascending: false }).limit(30)
      ]);
      if (b.data) setBills(b.data);
      if (p.data) setPayments(p.data);
      if (s.data) setSubmissions(s.data);
      if (n.data) setNotifications(n.data);
    } catch (e) {
      console.error("loadResidentData error:", e);
    }
    setLoading(false);
  }
  function loadOwnerData() {
    Promise.all([
      supabase.from("expenses").select("*").order("expense_date", { ascending: false }).limit(500),
      supabase.from("other_income").select("*").order("received_date", { ascending: false }),
      supabase.from("corpus_payments").select("*").order("paid_date", { ascending: false }),
      supabase.from("fixed_deposits").select("*").order("invested_date", { ascending: false }),
      supabase.from("monthly_summary").select("*").order("billing_month", { ascending: false }),
      supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month")
    ]).then(function(r) {
      if (r[0].data) setOwnerExpenses(r[0].data);
      if (r[1].data) setOwnerIncome(r[1].data);
      if (r[2].data) setOwnerCorpus(r[2].data);
      if (r[3].data) setOwnerFD(r[3].data);
      if (r[4].data) setOwnerMonthlySummary(r[4].data);
      if (r[5].data) setOwnerOverdue(r[5].data);
    }).catch(function(e) {
      console.error("loadOwnerData error:", e);
    });
  }
  function loadInfoData() {
    Promise.all([
      supabase.from("maintenance_slabs").select("*").order("start_month"),
      supabase.from("apartment_info").select("*"),
      supabase.from("eb_details").select("*").order("block_name"),
      supabase.from("employee_details").select("*").order("name"),
      supabase.from("pending_approvals_summary").select("*").single()
    ]).then(function(r) {
      if (r[0].data) setResSlabs(r[0].data);
      if (r[1].data) {
        var ai = {};
        r[1].data.forEach(function(x) {
          ai[x.key] = x.value;
        });
        setResAptInfo(ai);
      }
      if (r[2].data) setOwnerEB(r[2].data);
      if (r[3].data) setOwnerStaff(r[3].data);
      if (r[4].data) setPendingCount((r[4].data.pending_registrations || 0) + (r[4].data.pending_payments || 0));
    }).catch(function(e) {
      console.error("loadInfoData error:", e);
    });
  }
  (0, import_react.useEffect)(function() {
    loadResidentData();
    if (isOwner) {
      setTimeout(loadOwnerData, 500);
      setTimeout(loadInfoData, 1e3);
    } else {
      setTimeout(loadInfoData, 500);
    }
  }, []);
  (0, import_react.useEffect)(function() {
    if (tab === "info") loadInfoData();
    if (tab === "approvals" && isOwner) loadInfoData();
  }, [tab]);
  (0, import_react.useEffect)(function() {
    var t = setInterval(function() {
      Promise.all([
        supabase.from("payment_submissions").select("*").eq("flat_id", flatId).order("created_at", { ascending: false }),
        supabase.from("notifications").select("*").eq("user_id", props.profile.id).order("created_at", { ascending: false }).limit(30),
        supabase.from("flat_month_status").select("*").eq("flat_id", flatId).order("billing_month", { ascending: false })
      ]).then(function(r) {
        if (r[0].data) setSubmissions(r[0].data);
        if (r[1].data) setNotifications(r[1].data);
        if (r[2].data) setBills(r[2].data);
      });
    }, 15e3);
    return function() {
      clearInterval(t);
    };
  }, []);
  async function changePassword() {
    setPassErr("");
    if (!passForm.current || !passForm.next || !passForm.confirm) {
      setPassErr("Fill all fields");
      return;
    }
    if (passForm.next !== passForm.confirm) {
      setPassErr("Passwords don't match");
      return;
    }
    if (passForm.next.length < 6) {
      setPassErr("Min 6 characters");
      return;
    }
    setPassSaving(true);
    var chk = await supabase.from("resident_users").select("password_hash").eq("id", props.profile.id).single();
    if (chk.error || chk.data.password_hash !== passForm.current) {
      setPassErr("Current password incorrect");
      setPassSaving(false);
      return;
    }
    await supabase.from("resident_users").update({ password_hash: passForm.next }).eq("id", props.profile.id);
    await syncOwnAuthPassword(passForm.next);
    setPassSaving(false);
    showToast("\u2705 Password changed!");
    setShowChangePass(false);
    setPassForm({ current: "", next: "", confirm: "" });
  }
  async function submitPayment() {
    if (!payForm.transaction_date) {
      showToast("\u26A0\uFE0F Enter payment date");
      return;
    }
    setSaving(true);
    var screenshotUrl = null;
    if (file) {
      var fname = flatId + "-" + Date.now() + "." + file.name.split(".").pop();
      var up = await supabase.storage.from("payment-screenshots").upload(fname, file);
      if (!up.error) {
        screenshotUrl = supabase.storage.from("payment-screenshots").getPublicUrl(fname).data.publicUrl;
      }
    }
    if (payForm.payType === "advance") {
      var months = payForm.months || [];
      if (months.length === 0) {
        showToast("\u26A0\uFE0F Select at least one month");
        setSaving(false);
        return;
      }
      if (!payForm.amount || parseInt(payForm.amount) <= 0) {
        showToast("\u26A0\uFE0F Enter amount");
        setSaving(false);
        return;
      }
      var inserts = months.map(function(bm) {
        return {
          flat_id: flatId,
          billing_month: bm,
          amount: parseInt(payForm.amount),
          mode: payForm.mode,
          reference_no: payForm.reference || null,
          notes: payForm.notes || null,
          screenshot_url: screenshotUrl,
          submitted_by: props.profile.id,
          status: "pending",
          transaction_date: payForm.transaction_date || null
        };
      });
      await supabase.from("payment_submissions").insert(inserts);
      await supabase.from("notifications").insert({ user_id: null, type: "payment_submission", title: "Advance Payment Submitted", body: "Flat " + flatId + " submitted advance for " + months.length + " months", data: { flat_id: flatId } });
      showToast("\u2705 Advance payment submitted for " + months.length + " month(s)!");
    } else {
      if (!payForm.billing_month || !payForm.amount || !payForm.mode) {
        showToast("\u26A0\uFE0F Fill required fields");
        setSaving(false);
        return;
      }
      await supabase.from("payment_submissions").insert({ flat_id: flatId, billing_month: payForm.billing_month, amount: parseInt(payForm.amount), mode: payForm.mode, reference_no: payForm.reference || null, notes: payForm.notes || null, screenshot_url: screenshotUrl, submitted_by: props.profile.id, status: "pending", transaction_date: payForm.transaction_date || null });
      await supabase.from("notifications").insert({ user_id: null, type: "payment_submission", title: "Payment Submitted", body: "Flat " + flatId + " submitted \u20B9" + payForm.amount + " for " + monthLabel(payForm.billing_month), data: { flat_id: flatId, billing_month: payForm.billing_month } });
      showToast("\u2705 Payment submitted! Awaiting admin approval.");
    }
    setSaving(false);
    setShowPayForm(false);
    setPayForm({ billing_month: getCurrentMonth(), amount: "", mode: "UPI", reference: "", notes: "", transaction_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0], payType: "single", months: [] });
    setFile(null);
    await loadResidentData();
  }
  var today = /* @__PURE__ */ new Date();
  var curMonth = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0");
  var overdueBills = bills.filter(function(b) {
    return b.status === "overdue" && b.billing_month <= curMonth;
  });
  var paidBills = bills.filter(function(b) {
    return b.status === "paid";
  });
  var totalDue = overdueBills.reduce(function(s, b) {
    return s + (b.arrears || b.total_amount || 0);
  }, 0);
  var unreadNotif = notifications.filter(function(n) {
    return !n.is_read;
  }).length;
  if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingScreen, { msg: "Loading your flat details\u2026", dots: true });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: "\n.res-portal{max-width:430px;margin:0 auto;min-height:100vh;display:flex;flex-direction:column;background:var(--bg)}\n.res-header{background:linear-gradient(135deg,#1A1410 0%,#2C2018 100%);padding:0 20px;height:64px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:100}\n.res-tabs{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;height:68px;background:var(--card);border-top:1px solid var(--border);display:flex;align-items:stretch;justify-content:space-around;padding:0 4px 8px;z-index:100}\n" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "res-portal", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "res-header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { width: 36, height: 36, borderRadius: 9, background: "linear-gradient(135deg,var(--gold),var(--gold-lt))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }, children: "\u{1F3E0}" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "#FFF", fontWeight: 700, fontSize: 15 }, children: [
              "Flat ",
              flatId
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "rgba(255,255,255,.45)", fontSize: 10, textTransform: "uppercase", letterSpacing: 1 }, children: [
              props.profile.name,
              " \xB7 ",
              props.profile.role
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 8 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { style: { width: 36, height: 36, borderRadius: 9, border: "none", cursor: "pointer", background: "rgba(255,255,255,.1)", color: "#FFF", fontSize: 16 }, onClick: function() {
            setShowChangePass(true);
          }, children: "\u{1F512}" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { style: { position: "relative", width: 36, height: 36, borderRadius: 9, border: "none", cursor: "pointer", background: "rgba(255,255,255,.1)", color: "#FFF", fontSize: 16 }, onClick: async function() {
            setTab("notifications");
            var fresh = await supabase.from("notifications").select("*").eq("user_id", props.profile.id).order("created_at", { ascending: false }).limit(30);
            if (fresh.data) setNotifications(fresh.data);
            await supabase.from("notifications").update({ is_read: true }).eq("user_id", props.profile.id).eq("is_read", false);
            setNotifications(function(prev) {
              return prev.map(function(n) {
                return Object.assign({}, n, { is_read: true });
              });
            });
          }, children: [
            "\u{1F514}",
            unreadNotif > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { position: "absolute", top: 4, right: 4, background: "var(--red)", color: "#FFF", borderRadius: 99, fontSize: 8, fontWeight: 700, padding: "1px 4px" }, children: unreadNotif })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: props.onLogout, style: { width: 36, height: 36, borderRadius: 9, border: "none", cursor: "pointer", background: "rgba(255,255,255,.1)", color: "#FFF", fontSize: 16 }, children: "\u{1F6AA}" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { flex: 1, overflowY: "auto", paddingBottom: 76 }, children: [
        tab === "home" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#1A1410,#2C2018)", margin: "14px 16px 0", borderRadius: 16, padding: "16px 18px" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 6 }, children: "Your Flat Overview" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "#FFF", fontSize: 22, fontWeight: 700, fontFamily: "'Playfair Display',serif" }, children: [
              "Flat ",
              flatId
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 12 }, children: [["Pending Dues", fmtRupee(totalDue), "var(--red)"], ["Months Paid", paidBills.length, "var(--green)"], ["Submissions", submissions.filter(function(s) {
              return s.status === "pending";
            }).length, "var(--gold)"]].map(function(x) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.4)", fontSize: 10 }, children: x[0] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: x[2], fontWeight: 700, fontSize: 18, marginTop: 3 }, children: x[1] })
              ] }, x[0]);
            }) })
          ] }),
          overdueBills.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { margin: "14px 16px 0" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)" }, children: "Outstanding Dues" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, fontWeight: 700, color: "var(--red)" }, children: [
                overdueBills.length,
                " month",
                overdueBills.length > 1 ? "s" : "",
                " \xB7 ",
                fmtRupee(totalDue)
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
              overdueBills.slice().sort(function(a, b) {
                return a.billing_month.localeCompare(b.billing_month);
              }).map(function(b) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 16px", borderBottom: "1px solid var(--border)" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 13, fontWeight: 600 }, children: monthLabel(b.billing_month) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: b.billing_month < (/* @__PURE__ */ new Date()).getFullYear() + "-" + String((/* @__PURE__ */ new Date()).getMonth() + 1).padStart(2, "0") ? "Past due" : "Due by 15th" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 700, color: "var(--red)" }, children: fmtRupee(b.arrears || b.total_amount) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "chip overdue", children: "Overdue" })
                  ] })
                ] }, b.billing_month);
              }),
              overdueBills.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "11px 16px", background: "#FDF2F2", display: "flex", justifyContent: "space-between" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 13, fontWeight: 700, color: "var(--red)" }, children: "Total Outstanding" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 14, fontWeight: 700, color: "var(--red)" }, children: fmtRupee(totalDue) })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { margin: "14px 16px 0" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-primary", onClick: function() {
              var anyBill = bills.find(function(b) {
                return b.total_amount > 0;
              });
              var flatCharge = anyBill ? anyBill.total_amount : "";
              setPayForm(function(p) {
                return Object.assign({}, p, {
                  billing_month: getCurrentMonth(),
                  amount: String(flatCharge)
                });
              });
              setShowPayForm(true);
            }, children: "\u{1F4B8} Submit Payment" }),
            function() {
              var anyBill = bills.find(function(b) {
                return b.total_amount > 0;
              });
              var flatCharge = anyBill ? anyBill.total_amount : 0;
              var curBill = bills.find(function(b) {
                return b.billing_month === getCurrentMonth() && b.status === "overdue";
              });
              if (!curBill && overdueBills.length === 0) return null;
              var dueBill = curBill || overdueBills[0];
              var amount = dueBill ? dueBill.arrears || dueBill.total_amount || flatCharge : flatCharge;
              var dueMonth = dueBill ? dueBill.billing_month : getCurrentMonth();
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                UpiPayButtons,
                {
                  info: resAptInfo,
                  flatId,
                  month: dueMonth,
                  amount,
                  onPay: function() {
                    setTimeout(function() {
                      if (window.confirm("Did your UPI payment go through?\n\nTap OK to submit payment details for admin verification.")) {
                        setPayForm(function(p) {
                          return Object.assign({}, p, {
                            billing_month: dueMonth,
                            amount: String(amount),
                            mode: "UPI"
                          });
                        });
                        setShowPayForm(true);
                      }
                    }, 3e3);
                  }
                }
              );
            }()
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { margin: "14px 16px 0" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)" }, children: "Recent Activity" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: loadResidentData, style: { fontSize: 11, color: "var(--gold)", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }, children: "\u{1F504} Refresh" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
              submissions.slice(0, 5).map(function(s) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "11px 16px", borderBottom: "1px solid var(--border)" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 13, fontWeight: 600 }, children: monthLabel(s.billing_month) }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: [
                        s.mode,
                        " \xB7 ",
                        s.created_at?.slice(0, 10)
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 700 }, children: fmtRupee(s.amount) }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "chip " + (s.status === "approved" ? "paid" : s.status === "rejected" ? "overdue" : "vacant"), style: { background: s.status === "approved" ? "#E8F5EE" : s.status === "rejected" ? "#FDEDEC" : "#F0EDE9", color: s.status === "approved" ? "var(--green)" : s.status === "rejected" ? "var(--red)" : "var(--muted)" }, children: s.status })
                    ] })
                  ] }),
                  s.rejection_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--red)", marginTop: 4 }, children: [
                    "Rejected: ",
                    s.rejection_reason
                  ] })
                ] }, s.id);
              }),
              submissions.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4B3}" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No submissions yet" })
              ] })
            ] })
          ] })
        ] }),
        tab === "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "14px 16px 8px", fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)" }, children: "Payment History" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "0 16px 24px" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
            payments.map(function(p, i) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "11px 16px", borderBottom: "1px solid var(--border)" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 13, fontWeight: 600 }, children: monthLabel(p.billing_month) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: [
                    p.mode,
                    " \xB7 ",
                    p.payment_date
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 700, color: "var(--green)" }, children: fmtRupee(p.amount_paid) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "chip paid", children: "Paid" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
                    var ai = resAptInfo || {};
                    var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Receipt</title><style>body{font-family:Arial,sans-serif;max-width:500px;margin:40px auto;padding:20px;color:#333}.header{text-align:center;border-bottom:2px solid #1A1410;padding-bottom:16px;margin-bottom:20px}h1{margin:0;font-size:22px;color:#1A1410}h2{margin:4px 0;font-size:13px;color:#666;font-weight:normal}.stamp{background:#E8F5EE;color:#2D6A4F;border:2px solid #2D6A4F;border-radius:8px;padding:8px 16px;display:inline-block;font-weight:bold;font-size:18px;margin:16px 0}.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee}.label{color:#666;font-size:13px}.value{font-weight:600;font-size:13px}.total{font-size:16px;font-weight:bold;color:#1A1410}.footer{text-align:center;margin-top:20px;color:#999;font-size:11px}</style></head><body><div class="header"><h1>Antony Pallazo</h1><h2>' + (ai.address || "Gangai Amman Kovil Street, Medavakkam, Chennai-600100") + '</h2><div class="stamp">\u2713 PAYMENT RECEIPT</div></div><div class="row"><span class="label">Flat No</span><span class="value">' + flatId + '</span></div><div class="row"><span class="label">Resident</span><span class="value">' + (props.profile.name || "") + '</span></div><div class="row"><span class="label">For Month</span><span class="value">' + monthLabel(p.billing_month) + '</span></div><div class="row"><span class="label">Payment Date</span><span class="value">' + (p.payment_date || "") + '</span></div><div class="row"><span class="label">Mode</span><span class="value">' + (p.mode || "") + "</span></div>" + (p.reference ? '<div class="row"><span class="label">Reference</span><span class="value">' + (p.reference || p.ref || "") + "</span></div>" : "") + '<div class="row"><span class="label total">Amount Paid</span><span class="value total">\u20B9' + Number(p.amount_paid).toLocaleString("en-IN") + '</span></div><div class="footer">This is a computer-generated receipt.<br>Antony Pallazo Apartment Residents Welfare Association</div></body></html>';
                    var blob = new Blob([html], { type: "text/html" });
                    var a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = "Receipt_" + flatId + "_" + p.billing_month + ".html";
                    a.click();
                  }, style: { background: "none", border: "1px solid var(--border)", borderRadius: 6, padding: "2px 8px", fontSize: 10, color: "var(--muted)", cursor: "pointer" }, children: "\u2B07 Receipt" })
                ] })
              ] }) }, p.id || i);
            }),
            payments.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4DC}" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No payment history" })
            ] })
          ] }) })
        ] }),
        tab === "notifications" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "14px 16px 8px", display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)" }, children: "Notifications" }),
            notifications.some(function(n) {
              return !n.is_read;
            }) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: async function() {
              await supabase.from("notifications").update({ is_read: true }).eq("user_id", props.profile.id);
              setNotifications(function(prev) {
                return prev.map(function(n) {
                  return Object.assign({}, n, { is_read: true });
                });
              });
            }, style: { fontSize: 11, color: "var(--gold)", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }, children: "Mark all read" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "0 16px 24px" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
            notifications.map(function(n, i) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "12px 16px", borderBottom: "1px solid var(--border)", background: n.is_read ? "" : "#FFFBF0" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { flex: 1 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 13, fontWeight: 600, color: n.is_read ? "var(--text)" : "var(--gold)" }, children: n.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 4, lineHeight: 1.5 }, children: n.body }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 10, color: "var(--muted)", marginTop: 4 }, children: n.created_at?.slice(0, 16).replace("T", " ") })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 4, flexShrink: 0 }, children: [
                  !n.is_read && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: async function() {
                    await supabase.from("notifications").update({ is_read: true }).eq("id", n.id);
                    setNotifications(function(prev) {
                      return prev.map(function(x) {
                        return x.id === n.id ? Object.assign({}, x, { is_read: true }) : x;
                      });
                    });
                  }, style: { fontSize: 10, padding: "2px 8px", border: "1.5px solid var(--gold)", borderRadius: 6, background: "transparent", color: "var(--gold)", cursor: "pointer", fontWeight: 600, whiteSpace: "nowrap" }, children: "\u2713 Read" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: async function() {
                    await supabase.from("notifications").delete().eq("id", n.id);
                    setNotifications(function(prev) {
                      return prev.filter(function(x) {
                        return x.id !== n.id;
                      });
                    });
                  }, style: { fontSize: 10, padding: "2px 8px", border: "none", borderRadius: 6, background: "var(--bg)", color: "var(--red)", cursor: "pointer", fontWeight: 600 }, children: "\u{1F5D1}" })
                ] })
              ] }) }, n.id || i);
            }),
            notifications.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F514}" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No notifications" })
            ] })
          ] }) })
        ] }),
        tab === "income" && isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          IncomeTab,
          {
            otherIncome: ownerIncome || [],
            corpusData: ownerCorpus || [],
            fdData: ownerFD || [],
            allPayments: ownerPayments || [],
            monthlySummaries: ownerMonthlySummary || [],
            totalMaint: 0,
            totalOtherInc: (ownerIncome || []).filter(function(o) {
              return o.source !== "Opening Bank Balance";
            }).reduce(function(s, o) {
              return s + o.amount;
            }, 0),
            totalCorpus: (ownerCorpus || []).reduce(function(s, c) {
              return s + c.amount;
            }, 0),
            fdMatured: (ownerFD || []).filter(function(f) {
              return f.status === "matured";
            }).reduce(function(s, f) {
              return s + (f.matured_amount || 0);
            }, 0),
            selMonth: getCurrentMonth(),
            setSelMonth: function() {
            },
            showToast,
            reload: function() {
            },
            readOnly: true
          }
        ),
        tab === "expenses" && isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          ExpensesTab,
          {
            allExpenses: ownerExpenses || [],
            monthExp: (ownerExpenses || []).filter(function(e) {
              var bm = e.billing_month || (e.expense_date ? e.expense_date.slice(0, 7) : null);
              return bm === ownerSelMonth;
            }),
            selMonth: ownerSelMonth,
            setSelMonth: setOwnerSelMonth,
            showToast,
            reload: function() {
            },
            readOnly: true
          }
        ),
        tab === "reports" && isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          ReportsTab,
          {
            allExpenses: ownerExpenses || [],
            otherIncome: ownerIncome || [],
            corpusData: ownerCorpus || [],
            fdData: ownerFD || [],
            allPayments: ownerPayments || [],
            monthlySummaries: ownerMonthlySummary || [],
            overdueBills: ownerOverdue || [],
            flats: [],
            maintenanceSlabs: resSlabs || [],
            ebDetails: ownerEB || [],
            employeeDetails: ownerStaff || [],
            aptInfo: resAptInfo || {},
            acctSettings: {},
            selMonth: getCurrentMonth()
          }
        ),
        tab === "approvals" && isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          ApprovalsTab,
          {
            showToast,
            userProfile: props.profile,
            aptInfo: resAptInfo,
            flats: [],
            reload: function() {
              supabase.from("pending_approvals_summary").select("*").single().then(function(r) {
                if (r.data) setPendingCount((r.data.pending_registrations || 0) + (r.data.pending_payments || 0));
              });
            },
            ownerFlatId: flatId
          },
          "owner-approvals-" + flatId
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: tab === "info" ? "block" : "none" }, children: isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          InfoTab,
          {
            maintenanceSlabs: resSlabs,
            ebDetails: ownerEB,
            employeeDetails: ownerStaff,
            aptInfo: resAptInfo,
            showToast,
            reload: function() {
              Promise.all([
                supabase.from("maintenance_slabs").select("*").order("start_month"),
                supabase.from("apartment_info").select("*"),
                supabase.from("eb_details").select("*").order("block_name"),
                supabase.from("employee_details").select("*").order("name")
              ]).then(function(r) {
                if (r[0].data) setResSlabs(r[0].data);
                if (r[1].data) {
                  var ai = {};
                  r[1].data.forEach(function(x) {
                    ai[x.key] = x.value;
                  });
                  setResAptInfo(ai);
                }
                if (r[2].data) setOwnerEB(r[2].data);
                if (r[3].data) setOwnerStaff(r[3].data);
              });
            },
            readOnly: true
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TenantInfoTab, { aptInfo: resAptInfo, maintenanceSlabs: resSlabs, flatId, flatCharge: (bills.find(function(b) {
          return b.total_amount > 0;
        }) || {}).total_amount || 0 }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", { className: "res-tabs", style: { overflowX: "auto", justifyContent: "flex-start" }, children: function() {
        var baseTabs = [{ id: "home", icon: "\u{1F3E0}", label: "Home" }, { id: "history", icon: "\u{1F4DC}", label: "History" }, { id: "notifications", icon: "\u{1F514}", label: "Alerts", badge: unreadNotif }];
        var ownerTabs = [{ id: "income", icon: "\u{1F4B0}", label: "Income" }, { id: "expenses", icon: "\u{1F4B3}", label: "Expenses" }, { id: "reports", icon: "\u{1F4CA}", label: "Reports" }, { id: "info", icon: "\u2139\uFE0F", label: "Info" }, { id: "approvals", icon: "\u2705", label: "Approvals", badge: pendingCount }];
        var tenantTabs = [{ id: "info", icon: "\u2139\uFE0F", label: "Info" }];
        var allTabs = props.profile.role === "owner" ? baseTabs.concat(ownerTabs) : baseTabs.concat(tenantTabs);
        return allTabs.map(function(t) {
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "tab-item" + (tab === t.id ? " active" : ""), onClick: function() {
            setTab(t.id);
          }, style: { position: "relative", minWidth: 60, flexShrink: 0 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "tab-icon", children: t.icon }),
            t.label,
            t.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { position: "absolute", top: 6, right: 4, background: "var(--red)", color: "#FFF", borderRadius: 99, fontSize: 9, fontWeight: 700, padding: "1px 5px" }, children: t.badge })
          ] }, t.id);
        });
      }() }),
      showPayForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
        setShowPayForm(false);
      }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
        e.stopPropagation();
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "Submit Payment" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-sub", children: [
              "Flat ",
              flatId,
              " \xB7 Admin will verify and approve"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
            setShowPayForm(false);
          }, children: "\u2715" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#0F5C2A,#1A9C3E)", borderRadius: 14, padding: "14px 16px", marginBottom: 16 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.7)", fontSize: 11, marginBottom: 2, letterSpacing: "0.5px" }, children: "STEP 1 \u2014 PAY VIA UPI" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpiPayButtons, { info: resAptInfo, flatId, month: payForm.billing_month || getCurrentMonth(), amount: payForm.amount, variant: "light" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.6)", fontSize: 11, marginTop: 8, textAlign: "center" }, children: "After paying, fill details below and submit for admin verification" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, fontWeight: 700, color: "var(--muted)", letterSpacing: "1px", marginBottom: 10 }, children: "STEP 2 \u2014 FILL PAYMENT DETAILS" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", gap: 0, marginBottom: 14, borderRadius: 10, overflow: "hidden", border: "1.5px solid var(--border)" }, children: [["single", "\u{1F4C5} Current/Past"], ["advance", "\u23E9 Advance"]].map(function(x) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: function() {
                  var anyBill = bills.find(function(b) {
                    return b.total_amount > 0;
                  });
                  var flatCharge = anyBill ? String(anyBill.total_amount) : "";
                  setPayForm(function(p) {
                    return Object.assign({}, p, { payType: x[0], months: [], billing_month: getCurrentMonth(), amount: p.amount || flatCharge });
                  });
                },
                style: {
                  flex: 1,
                  padding: "9px 6px",
                  border: "none",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 600,
                  fontFamily: "'DM Sans',sans-serif",
                  background: payForm.payType === x[0] ? "var(--gold)" : "var(--card)",
                  color: payForm.payType === x[0] ? "#FFF" : "var(--muted)"
                },
                children: x[1]
              },
              x[0]
            );
          }) }),
          (payForm.payType === "single" || !payForm.payType) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Month *" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: payForm.billing_month, onChange: function(e) {
                setPayForm(function(p) {
                  return Object.assign({}, p, { billing_month: e.target.value });
                });
              }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "Select Month" }),
                ALL_MONTHS.slice().reverse().map(function(m) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
                })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Amount (\u20B9) *" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    className: "form-input",
                    type: "number",
                    value: payForm.amount,
                    onChange: function(e) {
                      setPayForm(function(p) {
                        return Object.assign({}, p, { amount: e.target.value });
                      });
                    }
                  }
                ),
                function() {
                  var anyBill = bills.find(function(b) {
                    return b.total_amount > 0;
                  });
                  return anyBill ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 3 }, children: [
                    "Monthly charge: ",
                    fmtRupee(anyBill.total_amount)
                  ] }) : null;
                }()
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Mode *" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: payForm.mode, onChange: function(e) {
                  setPayForm(function(p) {
                    return Object.assign({}, p, { mode: e.target.value });
                  });
                }, children: ["UPI", "NEFT", "IMPS", "Cash", "Cheque", "Bank Transfer"].map(function(m) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: m }, m);
                }) })
              ] })
            ] })
          ] }),
          payForm.payType === "advance" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: "#E8F5EE", borderRadius: 10, padding: "10px 12px", marginBottom: 12, fontSize: 12, color: "var(--green)", fontWeight: 500 }, children: "\u2705 Select months to pay in advance. Admin will verify and update each month." }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Select Months (current + next 18)" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }, children: function() {
                var shown = [];
                var now = /* @__PURE__ */ new Date();
                var y = now.getFullYear(), m = now.getMonth() + 1;
                for (var i = 0; i < 19; i++) {
                  shown.push(y + "-" + String(m).padStart(2, "0"));
                  m++;
                  if (m > 12) {
                    m = 1;
                    y++;
                  }
                }
                return shown;
              }().map(function(bm) {
                var isSel = (payForm.months || []).indexOf(bm) !== -1;
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { onClick: function() {
                  setPayForm(function(p) {
                    var nm = isSel ? (p.months || []).filter(function(x) {
                      return x !== bm;
                    }) : (p.months || []).concat([bm]);
                    return Object.assign({}, p, { months: nm, amount: String(nm.length > 0 ? nm.length + "x month" : "") });
                  });
                }, style: {
                  padding: "6px 12px",
                  borderRadius: 99,
                  border: "1.5px solid",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 600,
                  fontFamily: "'DM Sans',sans-serif",
                  borderColor: isSel ? "var(--green)" : "var(--border)",
                  background: isSel ? "#E8F5EE" : "var(--card)",
                  color: isSel ? "var(--green)" : "var(--muted)"
                }, children: [
                  isSel ? "\u2713 " : "",
                  monthLabel(bm)
                ] }, bm);
              }) })
            ] }),
            (payForm.months || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--bg)", borderRadius: 10, padding: "10px 14px", marginBottom: 10, fontSize: 13 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { color: "var(--muted)" }, children: [
                  payForm.months.length,
                  " month(s)"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontWeight: 700, color: "var(--green)" }, children: [
                  payForm.months.length,
                  " payment(s) pending approval"
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 4 }, children: (payForm.months || []).slice().sort().map(monthLabel).join(", ") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Amount per Month (\u20B9) *" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    className: "form-input",
                    type: "number",
                    value: payForm.amount,
                    onChange: function(e) {
                      setPayForm(function(p) {
                        return Object.assign({}, p, { amount: e.target.value });
                      });
                    }
                  }
                ),
                function() {
                  var anyBill = bills.find(function(b) {
                    return b.total_amount > 0;
                  });
                  return anyBill ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 3 }, children: [
                    "Monthly charge: ",
                    fmtRupee(anyBill.total_amount)
                  ] }) : null;
                }()
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Mode *" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: payForm.mode, onChange: function(e) {
                  setPayForm(function(p) {
                    return Object.assign({}, p, { mode: e.target.value });
                  });
                }, children: ["UPI", "NEFT", "IMPS", "Cash", "Cheque", "Bank Transfer"].map(function(m) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: m }, m);
                }) })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Payment / Transaction Date *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                className: "form-input",
                type: "date",
                value: payForm.transaction_date,
                max: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
                onChange: function(e) {
                  setPayForm(function(p) {
                    return Object.assign({}, p, { transaction_date: e.target.value });
                  });
                }
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Reference / Transaction ID" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "UPI ref, cheque no etc.", value: payForm.reference, onChange: function(e) {
              setPayForm(function(p) {
                return Object.assign({}, p, { reference: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Payment Screenshot" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                type: "file",
                accept: "image/*",
                className: "form-input",
                style: { padding: "6px 10px" },
                onChange: function(e) {
                  setFile(e.target.files[0]);
                }
              }
            ),
            file && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--green)", marginTop: 4 }, children: [
              "\u2713 ",
              file.name
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Notes (optional)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", placeholder: "Any additional info", value: payForm.notes, onChange: function(e) {
              setPayForm(function(p) {
                return Object.assign({}, p, { notes: e.target.value });
              });
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: submitPayment, disabled: saving, children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : "\u{1F4E4} Submit for Approval" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
            setShowPayForm(false);
          }, children: "Cancel" })
        ] })
      ] }) }),
      toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "toast", children: toast }),
      showChangePass && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
        setShowChangePass(false);
        setPassErr("");
        setPassForm({ current: "", next: "", confirm: "" });
      }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
        e.stopPropagation();
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "Change Password" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-sub", children: [
              "Flat ",
              flatId,
              " \xB7 ",
              props.profile.name
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
            setShowChangePass(false);
            setPassErr("");
            setPassForm({ current: "", next: "", confirm: "" });
          }, children: "\u2715" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Current Password *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                className: "form-input",
                type: "password",
                value: passForm.current,
                onChange: function(e) {
                  setPassForm(function(p) {
                    return Object.assign({}, p, { current: e.target.value });
                  });
                  setPassErr("");
                }
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "New Password * (min 6 chars)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                className: "form-input",
                type: "password",
                value: passForm.next,
                onChange: function(e) {
                  setPassForm(function(p) {
                    return Object.assign({}, p, { next: e.target.value });
                  });
                  setPassErr("");
                }
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Confirm New Password *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                className: "form-input",
                type: "password",
                value: passForm.confirm,
                onChange: function(e) {
                  setPassForm(function(p) {
                    return Object.assign({}, p, { confirm: e.target.value });
                  });
                  setPassErr("");
                }
              }
            )
          ] }),
          passErr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FDEDEC", color: "var(--red)", fontSize: 12, padding: "8px 12px", borderRadius: 8, marginBottom: 12 }, children: [
            "\u26A0\uFE0F ",
            passErr
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: changePassword, disabled: passSaving, children: passSaving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : "\u2705 Update Password" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
            setShowChangePass(false);
            setPassErr("");
            setPassForm({ current: "", next: "", confirm: "" });
          }, children: "Cancel" })
        ] })
      ] }) })
    ] })
  ] });
}
function ApprovalsTab(props) {
  var [sec, setSec] = (0, import_react.useState)(props.initSec || "registrations");
  var [requests, setRequests] = (0, import_react.useState)([]);
  var [payments, setPayments] = (0, import_react.useState)([]);
  var [residents, setResidents] = (0, import_react.useState)([]);
  var [loading, setLoading] = (0, import_react.useState)(true);
  var [rejectForm, setRejectForm] = (0, import_react.useState)(null);
  var [whatsappMsg, setWhatsappMsg] = (0, import_react.useState)(null);
  var [showAddUser, setShowAddUser] = (0, import_react.useState)(false);
  var [editUser, setEditUser] = (0, import_react.useState)(null);
  var [savingUser, setSavingUser] = (0, import_react.useState)(false);
  var [showAuthSheet, setShowAuthSheet] = (0, import_react.useState)(false);
  var emptyUserForm = { name: "", flat_id: "", role: "owner", phone: "", password: "", status: "active" };
  var [userForm, setUserForm] = (0, import_react.useState)(emptyUserForm);
  (0, import_react.useEffect)(function() {
    loadApprovals();
  }, []);
  (0, import_react.useEffect)(function() {
    if (props.initSec) setSec(props.initSec);
  }, [props.initSec]);
  (0, import_react.useEffect)(function() {
    if (editUser) setUserForm({ name: editUser.name, flat_id: editUser.flat_id, role: editUser.role, phone: editUser.phone, password: "", status: editUser.status });
    else if (showAddUser) setUserForm(emptyUserForm);
  }, [editUser, showAddUser]);
  async function saveUserForm() {
    if (!userForm.name || !userForm.flat_id || !userForm.phone) {
      props.showToast("\u26A0\uFE0F Fill all required fields");
      return;
    }
    if (!editUser && (!userForm.password || userForm.password.length < 6)) {
      props.showToast("\u26A0\uFE0F Password must be at least 6 characters");
      return;
    }
    setSavingUser(true);
    if (editUser) {
      var updateData = { name: userForm.name, flat_id: userForm.flat_id, role: userForm.role, status: userForm.status };
      if (userForm.password) updateData.password_hash = userForm.password;
      var r = await supabase.from("resident_users").update(updateData).eq("id", editUser.id);
      if (r.error) {
        props.showToast("\u274C " + r.error.message);
        setSavingUser(false);
        return;
      }
      await syncAccountFor(editUser.id);
      props.showToast("\u2705 User updated!");
    } else {
      var chk = await supabase.from("resident_users").select("id").eq("phone", userForm.phone).single();
      if (!chk.error) {
        props.showToast("\u26A0\uFE0F This mobile number is already registered");
        setSavingUser(false);
        return;
      }
      var r2 = await supabase.from("resident_users").insert({
        name: userForm.name,
        flat_id: userForm.flat_id,
        role: userForm.role,
        phone: userForm.phone,
        password_hash: userForm.password,
        status: "active"
      }).select("id").single();
      if (r2.error) {
        props.showToast("\u274C " + r2.error.message);
        setSavingUser(false);
        return;
      }
      await syncAccountFor(r2.data.id);
      props.showToast("\u2705 " + userForm.name + " added! Share their login: " + userForm.phone);
    }
    setSavingUser(false);
    setShowAddUser(false);
    setEditUser(null);
    await loadApprovals();
  }
  (0, import_react.useEffect)(function() {
    loadApprovals();
  }, []);
  async function loadApprovals() {
    setLoading(true);
    var rq = supabase.from("registration_requests").select("*").order("created_at", { ascending: false });
    var pq = supabase.from("payment_submissions").select("*").order("created_at", { ascending: false });
    var uq = supabase.from("resident_users").select("id,flat_id,name,phone,role,status,created_at").order("flat_id").order("role");
    if (props.ownerFlatId) {
      rq = rq.eq("flat_id", props.ownerFlatId).eq("role", "tenant");
      pq = pq.eq("flat_id", props.ownerFlatId);
      uq = uq.eq("flat_id", props.ownerFlatId).eq("role", "tenant");
    }
    var [r, p, u, ag] = await Promise.all([
      rq,
      pq,
      uq,
      // Load admin group separately
      supabase.from("admin_group").select("resident_user_id,is_super_admin")
    ]);
    if (r.data) setRequests(r.data);
    if (p.data) setPayments(p.data);
    if (u.data) {
      var adminIds = new Set((ag.data || []).map(function(a) {
        return a.resident_user_id;
      }));
      var usersWithAdmin = u.data.map(function(usr) {
        return Object.assign({}, usr, { is_admin: adminIds.has(usr.id) });
      });
      setResidents(usersWithAdmin);
    }
    setLoading(false);
  }
  async function approveRegistration(req) {
    var existing = await supabase.from("resident_users").select("id,name").eq("phone", req.phone).single();
    if (!existing.error && existing.data) {
      await supabase.from("registration_requests").update({ status: "approved", approved_by: props.userProfile?.id || null, approved_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", req.id);
      props.showToast("\u2705 User already exists - request marked approved");
      triggerWhatsApp(req);
      await loadApprovals();
      return;
    }
    var res = await supabase.from("resident_users").insert({
      flat_id: req.flat_id,
      name: req.name,
      phone: req.phone,
      password_hash: req.password_hash,
      role: req.role,
      status: "active"
    }).select("id").single();
    if (res.error) {
      props.showToast("\u274C " + res.error.message);
      return;
    }
    var newUserId = res.data.id;
    await syncAccountFor(newUserId);
    var upd = await supabase.from("registration_requests").update({ status: "approved", approved_by: props.userProfile?.id || null, approved_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", req.id);
    if (upd.error) {
      props.showToast("\u26A0\uFE0F User created but status update failed: " + upd.error.message);
    }
    await supabase.from("notifications").insert({
      user_id: newUserId,
      type: "welcome",
      title: "Welcome to Antony Pallazo! \u{1F389}",
      body: "Your account has been approved. Login at antony-pallazo.vercel.app with " + req.phone,
      data: { flat_id: req.flat_id }
    });
    props.showToast("\u2705 " + req.name + " approved successfully!");
    triggerWhatsApp(req);
    await loadApprovals();
    await props.reload();
  }
  function triggerWhatsApp(req) {
    var flatBHKMap = { "A1": "3BHK", "A2": "3BHK", "A3": "3BHK", "A4": "3BHK", "A5": "3BHK", "A6": "3BHK", "B1": "2BHK", "B2": "2BHK", "B3": "2BHK", "B4": "1BHK", "B5": "2BHK", "B6": "2BHK", "C1": "2BHK", "C2": "2BHK", "C3": "2BHK", "C4": "1BHK", "C5": "2BHK", "C6": "2BHK", "D1D2": "3BHK", "D3": "2BHK", "D4": "1BHK", "D5": "1BHK", "E1": "2BHK", "E2": "3BHK", "E3": "1BHK", "E4": "2BHK", "F1": "2BHK", "F2": "2BHK", "F3": "2BHK", "F4": "2BHK" };
    var bhkCharges = { "3BHK": "\u20B92,000", "2BHK": "\u20B91,800", "1BHK": "\u20B91,600" };
    var bhk = flatBHKMap[req.flat_id] || "2BHK";
    var charge = bhkCharges[bhk] || "\u20B91,800";
    var ai = props.aptInfo || {};
    var msg = [
      "Hello " + req.name + "! \u{1F44B}",
      "",
      "Welcome to Antony Pallazo Apartment! \u{1F3DB}",
      "Your resident account has been approved.",
      "",
      "\u{1F3E0} Flat: " + req.flat_id + " (" + bhk + ")",
      "\u{1F464} Role: " + (req.role === "owner" ? "Resident Owner" : "Resident Tenant"),
      "\u{1F4F1} App Login: antony-pallazo.vercel.app",
      "\u{1F511} Username (Mobile): " + req.phone,
      "",
      "\u{1F4B0} Monthly Maintenance: " + charge,
      "\u{1F4C5} Due by: " + (ai.due_day || "10") + "th of every month",
      "",
      "\u{1F3E6} Antony Pallazo Bank Details:",
      "Account Name: " + (ai.acc_name || "PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION \u2013 MEDAVAKKAM"),
      "Account No: " + (ai.acc_no || "270201000458"),
      "Bank: " + (ai.bank_name || "ICICI BANK LTD") + " | Branch: " + (ai.branch || "KOVILAMBAKKAM"),
      "IFSC Code: " + (ai.ifsc || "ICIC0002702"),
      "UPI ID: " + (ai.upi_id || "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"),
      "",
      "Please pay maintenance on time to avoid overdue charges.",
      "Welcome aboard! \u{1F389}"
    ].join("\n");
    setWhatsappMsg({ phone: req.phone, msg, name: req.name });
  }
  async function rejectRegistration(req, reason) {
    await supabase.from("registration_requests").update({ status: "rejected", rejection_reason: reason }).eq("id", req.id);
    props.showToast("Registration rejected");
    setRejectForm(null);
    await loadApprovals();
  }
  async function approvePayment(sub) {
    if (sub.status === "approved") {
      props.showToast("\u2139\uFE0F Already approved");
      return;
    }
    try {
      console.log("[approve] starting:", sub.flat_id, sub.billing_month, "sub.id:", sub.id);
      var billData = await supabase.from("bills").select("total_amount").eq("flat_id", sub.flat_id).eq("billing_month", sub.billing_month).single();
      var expectedAmt = billData.data ? billData.data.total_amount : sub.amount;
      var paidAmt = sub.amount;
      var variance = paidAmt - expectedAmt;
      var billStatus, billArrears;
      if (paidAmt >= expectedAmt) {
        billStatus = "paid";
        billArrears = 0;
      } else {
        billStatus = "overdue";
        billArrears = expectedAmt - paidAmt;
      }
      var billUpd = await supabase.from("bills").update({ status: billStatus, arrears: billArrears, amount_paid: paidAmt, variance }).eq("flat_id", sub.flat_id).eq("billing_month", sub.billing_month);
      console.log("[approve] bill update:", billUpd.error ? "ERR:" + billUpd.error.message : "OK", "status:" + billStatus, "variance:" + variance);
      if (billUpd.error) {
        props.showToast("\u274C Bill update failed: " + billUpd.error.message);
        return;
      }
      var dup = await supabase.from("payments").select("id").eq("flat_id", sub.flat_id).eq("billing_month", sub.billing_month);
      console.log("[approve] dup check:", dup.data?.length, "records");
      if (!dup.error && (!dup.data || dup.data.length === 0)) {
        var payIns = await supabase.from("payments").insert({
          flat_id: sub.flat_id,
          billing_month: sub.billing_month,
          amount_paid: sub.amount,
          mode: sub.mode,
          reference: sub.reference_no,
          payment_date: sub.transaction_date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
        });
        console.log("[approve] payment insert:", payIns.error ? "ERR:" + payIns.error.message : "OK");
      }
      var subUpd = await supabase.from("payment_submissions").update({ status: "approved", reviewed_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("flat_id", sub.flat_id).eq("billing_month", sub.billing_month).eq("status", "pending");
      console.log("[approve] submission update:", subUpd.error ? "ERR:" + subUpd.error.message : "OK");
      if (subUpd.error) {
        props.showToast("\u274C Submission update failed: " + subUpd.error.message);
        return;
      }
      var verify = await supabase.from("payment_submissions").select("status").eq("id", sub.id).single();
      console.log("[approve] verify status:", verify.data?.status);
      if (verify.data?.status !== "approved") {
        props.showToast("\u26A0\uFE0F DB did not persist! Status is still: " + verify.data?.status + " \u2014 check console");
        return;
      }
      if (sub.submitted_by) {
        await supabase.from("notifications").insert({
          user_id: sub.submitted_by,
          type: "payment_approved",
          title: "Payment Approved \u2705",
          body: "Your payment of \u20B9" + sub.amount + " for " + monthLabel(sub.billing_month) + " has been approved.",
          data: { flat_id: sub.flat_id, billing_month: sub.billing_month }
        });
      }
      props.showToast("\u2705 Payment approved for Flat " + sub.flat_id);
      setPayments(function(prev) {
        return prev.map(function(p) {
          return p.id === sub.id ? Object.assign({}, p, { status: "approved" }) : p;
        });
      });
      setTimeout(function() {
        loadApprovals();
      }, 500);
    } catch (e) {
      props.showToast("\u274C Error: " + e.message);
      console.error("[approve] exception:", e);
    }
  }
  async function rejectPayment(sub, reason) {
    var upd = await supabase.from("payment_submissions").update({ status: "rejected", rejection_reason: reason, reviewed_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", sub.id);
    if (upd.error) {
      props.showToast("\u274C Failed: " + upd.error.message);
      return;
    }
    if (sub.submitted_by) {
      await supabase.from("notifications").insert({
        user_id: sub.submitted_by,
        type: "payment_rejected",
        title: "Payment Rejected \u274C",
        body: "Your payment of \u20B9" + sub.amount + " for " + monthLabel(sub.billing_month) + " was rejected. Reason: " + reason,
        data: { flat_id: sub.flat_id }
      });
    }
    props.showToast("Payment rejected");
    setRejectForm(null);
    setPayments(function(prev) {
      return prev.map(function(p) {
        return p.id === sub.id ? Object.assign({}, p, { status: "rejected", rejection_reason: reason }) : p;
      });
    });
    setTimeout(function() {
      loadApprovals();
    }, 800);
  }
  async function toggleAdmin(user) {
    var isAdmin = user.admin_group && user.admin_group.length > 0;
    if (isAdmin) {
      await supabase.from("admin_group").delete().eq("resident_user_id", user.id);
      props.showToast("Admin access revoked for " + user.name);
    } else {
      await supabase.from("admin_group").insert({ resident_user_id: user.id, promoted_by_id: props.userProfile?.id || null });
      props.showToast("\u2705 " + user.name + " is now an Admin");
    }
    await loadApprovals();
  }
  function isUserAdmin(user) {
    return user.is_admin === true;
  }
  async function deleteResident(user) {
    if (!window.confirm("Delete " + user.name + "? All their data will be removed.")) return;
    await supabase.from("resident_users").delete().eq("id", user.id);
    props.showToast("User deleted");
    await loadApprovals();
  }
  var pendingRegs = requests.filter(function(r) {
    return r.status === "pending";
  });
  var pendingPays = payments.filter(function(p) {
    return p.status === "pending";
  });
  if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", style: { paddingTop: 60 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u23F3" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "Loading approvals\u2026" })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "income-tabs", children: (props.ownerFlatId ? [["registrations", "\u{1F4DD} Registrations" + (pendingRegs.length > 0 ? " (" + pendingRegs.length + ")" : "")], ["users", "\u{1F465} Users"]] : [["registrations", "\u{1F4DD} Registrations" + (pendingRegs.length > 0 ? " (" + pendingRegs.length + ")" : "")], ["payments", "\u{1F4B3} Payments" + (pendingPays.length > 0 ? " (" + pendingPays.length + ")" : "")], ["users", "\u{1F465} Users"]]).map(function(x) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "income-tab" + (sec === x[0] ? " active" : ""), onClick: function() {
        setSec(x[0]);
      }, children: x[1] }, x[0]);
    }) }),
    sec === "registrations" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "10px 16px 24px" }, children: [
      requests.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4DD}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No registration requests" })
      ] }),
      requests.map(function(r) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", style: { marginBottom: 12 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 14, fontWeight: 700 }, children: r.name }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: [
                "Flat ",
                r.flat_id,
                " \xB7 ",
                r.role,
                " \xB7 ",
                r.phone
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: r.created_at?.slice(0, 10) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "div",
              {
                className: "chip " + (r.status === "approved" ? "paid" : r.status === "rejected" ? "overdue" : "vacant"),
                style: { background: r.status === "approved" ? "#E8F5EE" : r.status === "pending" ? "#FFF9E6" : "#FDEDEC", color: r.status === "approved" ? "var(--green)" : r.status === "pending" ? "#7A5C00" : "var(--red)" },
                children: r.status
              }
            )
          ] }),
          r.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "btn-grid", style: { gridTemplateColumns: "1fr 1fr" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: function() {
              approveRegistration(r);
            }, children: "\u2705 Approve" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", style: { color: "var(--red)", borderColor: "var(--red)" }, onClick: function() {
              setRejectForm({ id: r.id, type: "registration", item: r, reason: "" });
            }, children: "\u274C Reject" })
          ] }),
          r.rejection_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--red)", marginTop: 6 }, children: [
            "Reason: ",
            r.rejection_reason
          ] })
        ] }) }, r.id);
      })
    ] }),
    sec === "payments" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "10px 16px 24px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#EEF2FF", border: "1.5px solid #818CF8", borderRadius: 12, padding: "12px 14px", marginBottom: 14 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, fontWeight: 700, color: "#3730A3", marginBottom: 6 }, children: "\u{1F9EA} Test DB Write Access" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "#3730A3", marginBottom: 8 }, children: "Verify Supabase UPDATE permissions are working." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: async function() {
          var testVal = "test_" + Date.now();
          var r = await supabase.from("account_settings").upsert({ key: "_write_test", value: testVal });
          if (r.error) {
            props.showToast("\u274C DB write FAILED: " + r.error.message);
          } else {
            var v = await supabase.from("account_settings").select("value").eq("key", "_write_test").single();
            if (v.data && v.data.value === testVal) {
              props.showToast("\u2705 DB writes working correctly!");
            } else {
              props.showToast("\u26A0\uFE0F Write silently failed - RLS may be blocking");
            }
            await supabase.from("account_settings").delete().eq("key", "_write_test");
          }
        }, style: { background: "#818CF8", color: "#FFF", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" }, children: "\u{1F9EA} Run Write Test" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FFF9E6", border: "1.5px solid #D4A853", borderRadius: 12, padding: "12px 14px", marginBottom: 14 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, fontWeight: 700, color: "#7A5C00", marginBottom: 6 }, children: "\u{1F527} Fix Duplicate Payments" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "#7A5C00", marginBottom: 8 }, children: "If a flat has multiple payment records for the same month, remove duplicates keeping only the first entry." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: async function() {
          var { data: allPays } = await supabase.from("payments").select("*").order("payment_date", { ascending: true });
          if (!allPays) {
            props.showToast("\u274C Could not load payments");
            return;
          }
          var seen = {};
          var toDelete = [];
          allPays.forEach(function(p) {
            var key = p.flat_id + "-" + p.billing_month;
            if (seen[key]) {
              toDelete.push(p.id);
            } else seen[key] = true;
          });
          if (toDelete.length === 0) {
            props.showToast("\u2705 No duplicates found!");
            return;
          }
          if (!window.confirm("Found " + toDelete.length + " duplicate payment(s). Delete them?")) return;
          await supabase.from("payments").delete().in("id", toDelete);
          props.showToast("\u2705 Removed " + toDelete.length + " duplicate payment(s)");
          await loadApprovals();
        }, style: { background: "#D4A853", color: "#FFF", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" }, children: "\u{1F50D} Scan & Fix Duplicates" })
      ] }),
      payments.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4B3}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No payment submissions" })
      ] }),
      pendingPays.length === 0 && payments.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: "#E8F5EE", borderRadius: 10, padding: "10px 14px", marginBottom: 10, fontSize: 12, color: "var(--green)" }, children: "\u2705 All payments have been processed" }),
      payments.filter(function(p) {
        return p.status === "pending";
      }).map(function(p) {
        var flatObj = (props.flats || []).find(function(f) {
          return f.id === p.flat_id;
        });
        var expectedAmt = flatObj ? flatObj.monthly_charge : 0;
        var variance = expectedAmt > 0 ? p.amount - expectedAmt : 0;
        var hasVariance = expectedAmt > 0 && variance !== 0;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", style: { marginBottom: 12, border: hasVariance ? "2px solid " + (variance > 0 ? "#2D6A4F" : "var(--red)") : "" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 14, fontWeight: 700 }, children: [
                "Flat ",
                p.flat_id,
                " \xB7 ",
                monthLabel(p.billing_month)
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: [
                p.mode,
                " \xB7 Ref: ",
                p.reference_no || "\u2014"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: [
                "Payment Date: ",
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { color: "var(--text)" }, children: p.transaction_date || "\u2014" }),
                " \xB7 Submitted: ",
                p.created_at?.slice(0, 10)
              ] }),
              p.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: [
                "Note: ",
                p.notes
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 16, fontWeight: 700, color: hasVariance ? variance > 0 ? "var(--green)" : "var(--red)" : "var(--green)" }, children: fmtRupee(p.amount) }),
              hasVariance && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, fontWeight: 600, color: variance > 0 ? "var(--green)" : "var(--red)", marginTop: 2 }, children: [
                variance > 0 ? "\u2191 Excess +" : "\u2193 Short ",
                fmtRupee(Math.abs(variance))
              ] }),
              expectedAmt > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 10, color: "var(--muted)", marginTop: 1 }, children: [
                "Expected: ",
                fmtRupee(expectedAmt)
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "div",
                {
                  className: "chip " + (p.status === "approved" ? "paid" : p.status === "rejected" ? "overdue" : "vacant"),
                  style: { background: p.status === "approved" ? "#E8F5EE" : p.status === "pending" ? "#FFF9E6" : "#FDEDEC", color: p.status === "approved" ? "var(--green)" : p.status === "pending" ? "#7A5C00" : "var(--red)" },
                  children: p.status
                }
              )
            ] })
          ] }),
          hasVariance && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: variance > 0 ? "#E8F5EE" : "#FDEDEC", borderRadius: 8, padding: "8px 12px", marginBottom: 8, fontSize: 12 }, children: variance > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { color: "var(--green)" }, children: [
            "\u2705 Overpaid by ",
            fmtRupee(variance),
            " \u2014 will be credited as advance"
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { color: "var(--red)" }, children: [
            "\u26A0\uFE0F Shortfall of ",
            fmtRupee(Math.abs(variance)),
            " \u2014 balance will remain overdue after approval"
          ] }) }),
          p.screenshot_url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { marginBottom: 8 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: p.screenshot_url, target: "_blank", rel: "noreferrer", style: { fontSize: 12, color: "var(--gold)" }, children: "\u{1F4F7} View Screenshot" }) }),
          p.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "btn-grid", style: { gridTemplateColumns: "1fr 1fr" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: function() {
              approvePayment(p);
            }, children: "\u2705 Approve" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", style: { color: "var(--red)", borderColor: "var(--red)" }, onClick: function() {
              setRejectForm({ id: p.id, type: "payment", item: p, reason: "" });
            }, children: "\u274C Reject" })
          ] }),
          p.rejection_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--red)", marginTop: 6 }, children: [
            "Reason: ",
            p.rejection_reason
          ] })
        ] }) }, p.id);
      }),
      payments.filter(function(p) {
        return p.status !== "pending";
      }).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginTop: 12 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 8, padding: "0 4px" }, children: "Recently Processed" }),
        payments.filter(function(p) {
          return p.status !== "pending";
        }).slice(0, 10).map(function(p) {
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "10px 14px", borderRadius: 10, background: "var(--card)", marginBottom: 8, border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", opacity: 0.8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, fontWeight: 600 }, children: [
                "Flat ",
                p.flat_id,
                " \xB7 ",
                monthLabel(p.billing_month)
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: [
                p.mode,
                " \xB7 ",
                p.transaction_date || p.created_at?.slice(0, 10)
              ] }),
              p.rejection_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--red)", marginTop: 2 }, children: [
                "Reason: ",
                p.rejection_reason
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 700, fontSize: 13 }, children: fmtRupee(p.amount) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "chip " + (p.status === "approved" ? "paid" : "overdue"), style: { fontSize: 10 }, children: p.status === "approved" ? "\u2705 Approved" : "\u274C Rejected" }),
              p.status === "rejected" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: async function() {
                if (!window.confirm("Delete this rejected submission?")) return;
                await supabase.from("payment_submissions").delete().eq("id", p.id);
                setPayments(function(prev) {
                  return prev.filter(function(x) {
                    return x.id !== p.id;
                  });
                });
                props.showToast("Deleted");
              }, style: { fontSize: 10, color: "var(--red)", background: "none", border: "none", cursor: "pointer", padding: 0 }, children: "\u{1F5D1} Delete" })
            ] })
          ] }, p.id);
        })
      ] })
    ] }),
    sec === "users" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "10px 16px 24px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "row-between", style: { marginBottom: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)" }, children: [
          residents.length,
          " registered residents"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 8 }, children: [
          !props.ownerFlatId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
            setShowAuthSheet(true);
          }, style: { fontSize: 11, padding: "4px 10px", border: "1.5px solid var(--gold)", borderRadius: 6, background: "transparent", color: "var(--gold)", cursor: "pointer", fontWeight: 600 }, children: "\u{1F510} Login accounts" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: function() {
            var XLSX2 = window.XLSX;
            if (!XLSX2) {
              props.showToast("\u274C Excel library not loaded");
              return;
            }
            var rows = residents.map(function(r) {
              return {
                "Flat": r.flat_id,
                "Name": r.name,
                "Phone": r.phone,
                "Role": r.role,
                "Status": r.status,
                "Registered": r.created_at?.slice(0, 10) || ""
              };
            });
            var ws = XLSX2.utils.json_to_sheet(rows);
            var wb = XLSX2.utils.book_new();
            XLSX2.utils.book_append_sheet(wb, ws, "Residents");
            XLSX2.writeFile(wb, "Antony_Pallazo_Residents.xlsx");
            props.showToast("\u2705 Residents exported!");
          }, style: { fontSize: 11, padding: "4px 10px", border: "1.5px solid var(--green)", borderRadius: 6, background: "transparent", color: "var(--green)", cursor: "pointer", fontWeight: 600 }, children: "\u{1F4E5} Export Excel" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
            setShowAddUser(true);
          }, children: "\uFF0B Add User" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
        residents.map(function(u) {
          var isAdmin = isUserAdmin(u);
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "12px 16px", borderBottom: "1px solid var(--border)" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 13, fontWeight: 600 }, children: u.name }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: [
                "Flat ",
                u.flat_id,
                " \xB7 ",
                u.role,
                " \xB7 ",
                u.phone
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 10, color: u.status === "active" ? "var(--green)" : "var(--red)", marginTop: 3, fontWeight: 600, textTransform: "uppercase" }, children: [
                u.status,
                isAdmin ? " \xB7 \u{1F511} Admin" : ""
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 6, flexDirection: "column", alignItems: "flex-end" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  onClick: function() {
                    setEditUser(u);
                  },
                  style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer", color: "var(--gold)" },
                  children: "\u270F\uFE0F Edit"
                }
              ),
              props.userProfile?.is_super_admin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  onClick: function() {
                    toggleAdmin(u);
                  },
                  style: { border: "1.5px solid", borderColor: isAdmin ? "var(--red)" : "var(--gold)", background: "transparent", color: isAdmin ? "var(--red)" : "var(--gold)", borderRadius: 8, padding: "3px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" },
                  children: isAdmin ? "Revoke Admin" : "Make Admin"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  onClick: function() {
                    deleteResident(u);
                  },
                  style: { border: "none", background: "var(--bg)", borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer", color: "var(--red)" },
                  children: "\u{1F5D1} Delete"
                }
              )
            ] })
          ] }) }, u.id);
        }),
        residents.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F465}" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No residents registered yet" })
        ] })
      ] })
    ] }),
    (showAddUser || editUser) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setShowAddUser(false);
      setEditUser(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: editUser ? "Edit User" : "Add New User" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: editUser ? "Update resident details" : "Directly create an active account \u2014 no approval needed" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setShowAddUser(false);
          setEditUser(null);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Full Name *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "form-input", value: userForm.name, onChange: function(e) {
            setUserForm(function(p) {
              return Object.assign({}, p, { name: e.target.value });
            });
          } })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Flat *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: userForm.flat_id, onChange: function(e) {
              setUserForm(function(p) {
                return Object.assign({}, p, { flat_id: e.target.value });
              });
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "Select" }),
              ALL_FLAT_IDS.map(function(f) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: f, children: f }, f);
              })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Role *" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: userForm.role, onChange: function(e) {
              setUserForm(function(p) {
                return Object.assign({}, p, { role: e.target.value });
              });
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "owner", children: "Owner" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "tenant", children: "Tenant" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "form-label", children: [
            "Mobile Number * (username) ",
            editUser ? "\u2014 read-only" : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              type: "tel",
              maxLength: 10,
              value: userForm.phone,
              readOnly: !!editUser,
              style: editUser ? { background: "var(--bg)", color: "var(--muted)" } : {},
              onChange: function(e) {
                setUserForm(function(p) {
                  return Object.assign({}, p, { phone: e.target.value.replace(/\D/g, "") });
                });
              }
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: editUser ? "New Password (leave blank to keep current)" : "Password * (min 6 chars)" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              type: "text",
              placeholder: editUser ? "Leave blank to keep unchanged" : "Set initial password",
              value: userForm.password,
              onChange: function(e) {
                setUserForm(function(p) {
                  return Object.assign({}, p, { password: e.target.value });
                });
              }
            }
          )
        ] }),
        editUser && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "form-group", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: userForm.status === "active", onChange: function(e) {
            setUserForm(function(p) {
              return Object.assign({}, p, { status: e.target.checked ? "active" : "inactive" });
            });
          } }),
          "Active Account"
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: saveUserForm, disabled: savingUser, children: savingUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : editUser ? "\u2705 Update User" : "\u2705 Create User" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setShowAddUser(false);
          setEditUser(null);
        }, children: "Cancel" })
      ] })
    ] }) }),
    rejectForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setRejectForm(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-title", children: [
            "Reject ",
            rejectForm.type === "registration" ? "Registration" : "Payment"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-sub", children: "Provide a reason" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setRejectForm(null);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Rejection Reason *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "form-input",
              placeholder: "e.g. Invalid proof, duplicate request...",
              value: rejectForm.reason,
              onChange: function(e) {
                setRejectForm(function(p) {
                  return Object.assign({}, p, { reason: e.target.value });
                });
              }
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-primary", style: { background: "var(--red)" }, onClick: function() {
          if (!rejectForm.reason) {
            props.showToast("\u26A0\uFE0F Enter a reason");
            return;
          }
          if (rejectForm.type === "registration") rejectRegistration(rejectForm.item, rejectForm.reason);
          else rejectPayment(rejectForm.item, rejectForm.reason);
        }, children: "\u274C Confirm Rejection" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setRejectForm(null);
        }, children: "Cancel" })
      ] })
    ] }) }),
    showAuthSheet && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthAccountsSheet, { onClose: function() {
      setShowAuthSheet(false);
    } }),
    whatsappMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overlay", onClick: function() {
      setWhatsappMsg(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet", onClick: function(e) {
      e.stopPropagation();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-handle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sheet-title", children: "Send Welcome Message" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-sub", children: [
            "Open WhatsApp to ",
            whatsappMsg.name
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "close-btn", onClick: function() {
          setWhatsappMsg(null);
        }, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sheet-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { background: "#E8F5EE", borderRadius: 12, padding: "14px", fontSize: 13, lineHeight: 1.7, marginBottom: 16, whiteSpace: "pre-wrap", color: "#1A3A1A" }, children: whatsappMsg.msg }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: function() {
          window.open("https://wa.me/91" + whatsappMsg.phone + "?text=" + encodeURIComponent(whatsappMsg.msg), "_blank");
          setWhatsappMsg(null);
        }, children: "\u{1F4F1} Open WhatsApp" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary mt10", onClick: function() {
          setWhatsappMsg(null);
        }, children: "Skip" })
      ] })
    ] }) })
  ] });
}
async function fetchReportData(reportId, filters, ctx) {
  ctx = ctx || {};
  var data = {};
  if (reportId === "monthly_collection") {
    var r = await supabase.from("monthly_summary").select("*").order("billing_month");
    data.rows = r.data || [];
  } else if (reportId === "monthly_expense") {
    var ex = await supabase.from("expenses").select("*").order("expense_date");
    data.rows = ex.data || [];
  } else if (reportId === "income_expenditure") {
    var fromDate = filters.fromMonth + "-01";
    var toDate = monthEndDate(filters.toMonth);
    var allPayments = [];
    var batchSize = 1e3;
    var offset = 0;
    while (true) {
      var batch = await supabase.from("payments").select("*").gte("billing_month", filters.fromMonth).lte("billing_month", filters.toMonth).order("payment_date", { ascending: true }).range(offset, offset + batchSize - 1);
      if (batch.data && batch.data.length > 0) {
        allPayments = allPayments.concat(batch.data);
        if (batch.data.length < batchSize) break;
        offset += batchSize;
      } else break;
    }
    var [exp, oi, cp, fd] = await Promise.all([
      supabase.from("expenses").select("*").gte("expense_date", fromDate).lte("expense_date", toDate),
      supabase.from("other_income").select("*").gte("received_date", fromDate).lte("received_date", toDate),
      supabase.from("corpus_payments").select("*").gte("paid_date", fromDate).lte("paid_date", toDate),
      supabase.from("fixed_deposits").select("*").gte("matured_date", fromDate).lte("matured_date", toDate)
    ]);
    data.payments = allPayments;
    data.expenses = exp.data || [];
    data.otherIncome = oi.data || [];
    data.corpus = cp.data || [];
    data.fd = fd.data || [];
  } else if (reportId === "bank_balance") {
    var lb = await supabase.from("live_bank_balance").select("*").single();
    data.balance = lb.data || {};
  } else if (reportId === "expense_category") {
    var e = await supabase.from("expenses").select("*").gte("expense_date", filters.fromMonth + "-01").lte("expense_date", monthEndDate(filters.toMonth));
    data.rows = e.data || [];
  } else if (reportId === "corpus_register") {
    var c = await supabase.from("corpus_payments").select("*").order("paid_date");
    data.rows = c.data || [];
  } else if (reportId === "fd_register") {
    var f = await supabase.from("fixed_deposits").select("*").order("invested_date");
    data.rows = f.data || [];
  } else if (reportId === "flat_ledger") {
    if (filters.flatId) {
      var [bills, pays] = await Promise.all([
        supabase.from("bills").select("*").eq("flat_id", filters.flatId).order("billing_month"),
        supabase.from("payments").select("*").eq("flat_id", filters.flatId).order("payment_date")
      ]);
      data.bills = bills.data || [];
      data.payments = pays.data || [];
    }
  } else if (reportId === "defaulter_list") {
    var ov = await supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month");
    data.rows = ov.data || [];
  } else if (reportId === "ageing_report") {
    var ov2 = await supabase.from("overdue_summary").select("*");
    data.rows = ov2.data || [];
  } else if (reportId === "payment_mode") {
    var allPmRows = [];
    var pmOff = 0;
    while (true) {
      var pmBatch = await supabase.from("payments").select("*").gte("billing_month", filters.fromMonth).lte("billing_month", filters.toMonth).range(pmOff, pmOff + 999);
      if (pmBatch.data && pmBatch.data.length > 0) {
        allPmRows = allPmRows.concat(pmBatch.data);
        if (pmBatch.data.length < 1e3) break;
        pmOff += 1e3;
      } else break;
    }
    data.rows = allPmRows;
  } else if (reportId === "advance_payment") {
    var bills2 = await supabase.from("bills").select("*").eq("status", "paid").gt("billing_month", getCurrentMonth());
    data.rows = bills2.data || [];
  } else if (reportId === "variance_report") {
    var [pays, bills3] = await Promise.all([
      supabase.from("payments").select("*").gte("billing_month", filters.fromMonth).lte("billing_month", filters.toMonth).order("billing_month", { ascending: false }),
      supabase.from("bills").select("flat_id,billing_month,total_amount,arrears,status").gte("billing_month", filters.fromMonth).lte("billing_month", filters.toMonth)
    ]);
    var billMap = {};
    (bills3.data || []).forEach(function(b) {
      billMap[b.flat_id + "|" + b.billing_month] = b;
    });
    var varRows = (pays.data || []).map(function(p) {
      var bill = billMap[p.flat_id + "|" + p.billing_month];
      var expected = bill ? bill.total_amount : 0;
      var variance = expected > 0 ? p.amount_paid - expected : 0;
      return Object.assign({}, p, { expected_amount: expected, variance, bill_status: bill ? bill.status : "unknown" });
    }).filter(function(r2) {
      return r2.expected_amount > 0 && r2.variance !== 0;
    });
    data.rows = varRows;
    data.allPayments = pays.data || [];
  } else if (reportId === "agm_report") {
    var fyFrom = filters.fromMonth, fyTo = filters.toMonth;
    var [pay2, exp2, ov3, lb2] = await Promise.all([
      supabase.from("payments").select("*").gte("billing_month", fyFrom).lte("billing_month", fyTo).range(0, 1999),
      supabase.from("expenses").select("*").gte("expense_date", fyFrom + "-01").lte("expense_date", monthEndDate(fyTo)),
      supabase.from("overdue_summary").select("*"),
      supabase.from("live_bank_balance").select("*").single()
    ]);
    data.payments = pay2.data || [];
    data.expenses = exp2.data || [];
    data.overdue = ov3.data || [];
    data.balance = lb2.data || {};
  } else if (reportId === "salary_register") {
    data.rows = ctx.employeeDetails || [];
  } else if (reportId === "slab_history") {
    data.rows = ctx.maintenanceSlabs || [];
  } else if (reportId === "eb_summary") {
    data.rows = ctx.ebDetails || [];
  }
  return data;
}
function ReportsTab(props) {
  var [activeReport, setActiveReport] = (0, import_react.useState)(null);
  var [reportData, setReportData] = (0, import_react.useState)(null);
  var [loadingReport, setLoadingReport] = (0, import_react.useState)(false);
  var [filters, setFilters] = (0, import_react.useState)({ fromMonth: "2022-06", toMonth: getCurrentMonth(), flatId: "" });
  var ALL_FLATS_LIST = ["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3", "B4", "B5", "B6", "C1", "C2", "C3", "C4", "C5", "C6", "D1D2", "D3", "D4", "D5", "E1", "E2", "E3", "E4", "F1", "F2", "F3", "F4"];
  var REPORT_CATEGORIES = [
    { cat: "Financial", reports: [
      { id: "monthly_collection", icon: "\u{1F4C5}", name: "Monthly Collection Summary", desc: "Billed vs collected vs outstanding, by month" },
      { id: "monthly_expense", icon: "\u{1F4C9}", name: "Monthly Expense Summary", desc: "Total expenses by month with category breakdown" },
      { id: "income_expenditure", icon: "\u{1F4C8}", name: "Income & Expenditure", desc: "Full income/expense statement for a period" },
      { id: "bank_balance", icon: "\u{1F3E6}", name: "Bank Balance Statement", desc: "Opening, inflows, outflows, closing balance" },
      { id: "expense_category", icon: "\u{1F967}", name: "Expense by Category", desc: "Category-wise expense breakdown with trend" },
      { id: "corpus_register", icon: "\u{1F48E}", name: "Corpus Fund Register", desc: "Who paid, who hasn't, running total" },
      { id: "fd_register", icon: "\u{1F3DB}", name: "Fixed Deposit Register", desc: "Investments, maturities, interest earned" }
    ] },
    { cat: "Collection & Dues", reports: [
      { id: "flat_ledger", icon: "\u{1F4D2}", name: "Flat-wise Ledger", desc: "Complete payment history for one flat" },
      { id: "defaulter_list", icon: "\u{1F6A8}", name: "Defaulter / Dues Report", desc: "Current & all-time overdue, sorted by severity" },
      { id: "ageing_report", icon: "\u23F3", name: "Arrear Ageing Report", desc: "0-30 / 31-60 / 61-90 / 90+ days overdue" },
      { id: "payment_mode", icon: "\u{1F4B3}", name: "Payment Mode Summary", desc: "Cash / UPI / NEFT / Cheque reconciliation" },
      { id: "advance_payment", icon: "\u23E9", name: "Advance Payment Report", desc: "Flats that have pre-paid future months" },
      { id: "variance_report", icon: "\u2696\uFE0F", name: "Payment Variance Report", desc: "Short / excess payments \u2014 mismatches between paid and expected amounts" }
    ] },
    { cat: "Resident & Operational", reports: [
      { id: "agm_report", icon: "\u{1F4CB}", name: "Annual General Report", desc: "Full year summary for AGM presentation" },
      { id: "salary_register", icon: "\u{1F477}", name: "Staff Salary Register", desc: "Monthly payslip-style summary" },
      { id: "slab_history", icon: "\u{1F3F7}", name: "Maintenance Slab History", desc: "When rates changed and by how much" },
      { id: "eb_summary", icon: "\u26A1", name: "EB / Utility Summary", desc: "Block-wise electricity service numbers" }
    ] }
  ];
  var [packBusy, setPackBusy] = (0, import_react.useState)(false);
  var [packMsg, setPackMsg] = (0, import_react.useState)(null);
  async function sendPackNow() {
    if (!window.confirm("E-mail this month's report pack now?\n\nIt goes to the association's report address(es).")) return;
    setPackBusy(true);
    setPackMsg(null);
    try {
      var cur = await supabase.auth.getSession();
      var token = cur.data && cur.data.session ? cur.data.session.access_token : null;
      if (!token) {
        setPackMsg({ ok: false, text: "This device is on the older sign-in. Log out, log in again, then try again." });
        setPackBusy(false);
        return;
      }
      var r = await callAuthApi({ action: "send-now" }, token, "/api/monthly-report");
      var e = r.body && r.body.error || "";
      if (r.ok) setPackMsg({ ok: true, text: "\u2705 Sent to " + r.body.sent_to + " address" + (r.body.sent_to === 1 ? "" : "es") + " \u2014 " + r.body.reports + " reports, " + r.body.sheets + " sheets." + (r.body.failed && r.body.failed.length ? " Could not generate: " + r.body.failed.join(", ") + "." : "") });
      else if (e === "email_not_configured") setPackMsg({ ok: false, text: "Gmail isn't set up yet. Add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel (Settings \u2192 Environment Variables), redeploy, then try again." });
      else if (e === "email_failed") setPackMsg({ ok: false, text: "Gmail refused to send: " + (r.body && r.body.detail || "unknown reason") });
      else setPackMsg({ ok: false, text: describeApiFailure(r) });
    } catch (err) {
      setPackMsg({ ok: false, text: "Could not send: " + (err.message || err) });
    }
    setPackBusy(false);
  }
  async function openReport(reportId) {
    setActiveReport(reportId);
    setLoadingReport(true);
    setReportData(null);
    if (reportId === "agm_report" && filters.fromMonth === "2022-06") {
      var now = /* @__PURE__ */ new Date();
      var fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      var fyFrom = fyStartYear + "-04";
      var fyTo = fyStartYear + 1 + "-03";
      if (fyTo > getCurrentMonth()) fyTo = getCurrentMonth();
      filters = Object.assign({}, filters, { fromMonth: fyFrom, toMonth: fyTo });
      setFilters(filters);
    }
    var data = await fetchReportData(reportId, filters, {
      employeeDetails: props.employeeDetails,
      maintenanceSlabs: props.maintenanceSlabs,
      ebDetails: props.ebDetails
    });
    setReportData(data);
    setLoadingReport(false);
  }
  function printReport() {
    window.print();
  }
  if (activeReport) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      ReportViewer,
      {
        reportId: activeReport,
        data: reportData,
        loading: loadingReport,
        filters,
        setFilters,
        onReload: function() {
          openReport(activeReport);
        },
        onBack: function() {
          setActiveReport(null);
          setReportData(null);
        },
        onPrint: printReport,
        flatsList: ALL_FLATS_LIST,
        flats: props.flats || [],
        aptInfo: props.aptInfo
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "14px 16px 24px" }, children: [
    props.canEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "var(--card)", border: "1.5px solid var(--border)", borderRadius: 12, padding: "12px 14px", marginBottom: 16 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 13, fontWeight: 700 }, children: "\u{1F4E7} Monthly report pack" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, color: "var(--muted)", margin: "4px 0 10px", lineHeight: 1.5 }, children: "All reports in one Excel file, e-mailed automatically on the last day of every month. You can also send this month's pack now." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", onClick: sendPackNow, disabled: packBusy, children: packBusy ? "Sending\u2026" : "Send this month's pack now" }),
      packMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { marginTop: 8, fontSize: 12, color: packMsg.ok ? "var(--green)" : "var(--red)", lineHeight: 1.5 }, children: packMsg.text })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)", marginBottom: 12 }, children: "Available Reports" }),
    REPORT_CATEGORIES.map(function(group) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { marginBottom: 18 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, fontWeight: 700, color: "var(--gold)", marginBottom: 8 }, children: group.cat }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "card", children: group.reports.map(function(r) {
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "rep-item", onClick: function() {
            openReport(r.id);
          }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "rep-left", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "rep-icon", children: r.icon }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "rep-name", children: r.name }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "rep-desc", children: r.desc })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 18, color: "var(--muted)" }, children: "\u203A" })
          ] }, r.id);
        }) })
      ] }, group.cat);
    })
  ] });
}
var REPORT_TITLES = {
  monthly_collection: "Monthly_Collection_Summary",
  monthly_expense: "Monthly_Expense_Summary",
  income_expenditure: "Income_Expenditure",
  bank_balance: "Bank_Balance_Statement",
  expense_category: "Expense_by_Category",
  corpus_register: "Corpus_Fund_Register",
  fd_register: "Fixed_Deposit_Register",
  flat_ledger: "Flat_Ledger",
  defaulter_list: "Defaulter_List",
  ageing_report: "Arrear_Ageing",
  payment_mode: "Payment_Mode_Summary",
  advance_payment: "Advance_Payment",
  agm_report: "AGM_Report",
  salary_register: "Salary_Register",
  slab_history: "Maintenance_Slab_History",
  eb_summary: "EB_Summary"
};
function ReportViewer(props) {
  var id = props.reportId;
  var d = props.data || {};
  var apt = props.aptInfo || {};
  function Header(title, sub) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "print-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 20, fontWeight: 700, fontFamily: "'Playfair Display',serif" }, children: apt.name || "Antony Pallazo" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 }, children: apt.address || "" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 15, fontWeight: 700, marginTop: 12 }, children: title }),
      sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: sub }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 10, color: "var(--muted)", marginTop: 6 }, children: [
        "Generated on ",
        (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
      ] })
    ] });
  }
  var exportSheetsRef = (0, import_react.useRef)([]);
  function extractText(node) {
    if (node == null) return "";
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(extractText).join("");
    if (node.props && node.props.children) return extractText(node.props.children);
    return "";
  }
  function Toolbar() {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-toolbar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-tb-btn rep-tb-back", onClick: props.onBack, children: "\u2190 Back" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-tb-btn rep-tb-excel", onClick: function() {
        exportExcel();
      }, children: "\u{1F4CA} Excel" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-tb-btn rep-tb-print", onClick: props.onPrint, children: "\u{1F5A8} PDF" })
    ] });
  }
  function exportExcel() {
    var sheets = exportSheetsRef.current;
    if (!sheets.length) {
      alert("No data to export");
      return;
    }
    var wb = XLSX.utils.book_new();
    sheets.forEach(function(s) {
      if (!s.rows.length) return;
      var ws = XLSX.utils.aoa_to_sheet([s.headers].concat(s.rows));
      var widths = s.headers.map(function(h, i) {
        var maxLen = Math.max(h.length, ...s.rows.map(function(r) {
          return String(r[i] || "").length;
        }));
        return { wch: Math.min(maxLen + 2, 45) };
      });
      ws["!cols"] = widths;
      XLSX.utils.book_append_sheet(wb, ws, s.title.slice(0, 31));
    });
    var fname = (REPORT_TITLES[id] || "report") + "_" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".xlsx";
    XLSX.writeFile(wb, fname);
  }
  exportSheetsRef.current = [];
  function Table(headers, rows, sectionTitle) {
    var rawRows = rows.map(function(tr) {
      var cells = Array.isArray(tr.props.children) ? tr.props.children : [tr.props.children];
      return cells.map(function(td) {
        if (!td) return "";
        var content = td.props ? td.props.children : td;
        return extractText(content);
      });
    });
    exportSheetsRef.current.push({
      title: sectionTitle || "Sheet" + (exportSheetsRef.current.length + 1),
      headers,
      rows: rawRows
    });
    if (props.sheetsOut) props.sheetsOut.push(exportSheetsRef.current[exportSheetsRef.current.length - 1]);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { className: "report-table", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: headers.map(function(h) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: h }, h);
      }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows })
    ] });
  }
  if (props.loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "40px 20px", textAlign: "center" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toolbar, {}),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { marginTop: 30 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "spinner", style: { borderTopColor: "var(--gold)", borderColor: "var(--border)" } }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "var(--muted)", marginTop: 12, fontSize: 13 }, children: "Loading report data\u2026" })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toolbar, {}),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-content", children: [
      id === "monthly_collection" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Monthly Collection Summary", "All months \xB7 " + (d.rows ? d.rows.length : 0) + " records"),
        Table(
          ["Month", "Flats", "Paid", "Overdue", "Collected", "Dues", "Expected"],
          (d.rows || []).map(function(r) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(r.billing_month) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: r.total_flats }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: r.paid_count }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--red)" }, children: r.overdue_count }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.collected) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.dues) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.expected) })
            ] }, r.billing_month);
          }),
          "Monthly Collection"
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
          "Total Collected: ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee((d.rows || []).reduce(function(s, r) {
            return s + (r.collected || 0);
          }, 0)) }),
          " \xB7 Total Dues: ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee((d.rows || []).reduce(function(s, r) {
            return s + (r.dues || 0);
          }, 0)) })
        ] })
      ] }),
      id === "monthly_expense" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Monthly Expense Summary", "All months \xB7 expense breakdown by month"),
        function() {
          var byMonth = {};
          (d.rows || []).forEach(function(e) {
            var bm = e.billing_month || (e.expense_date ? e.expense_date.slice(0, 7) : "Unknown");
            if (!byMonth[bm]) byMonth[bm] = { total: 0, cats: {} };
            byMonth[bm].total += e.amount;
            byMonth[bm].cats[e.category] = (byMonth[bm].cats[e.category] || 0) + e.amount;
          });
          var months = Object.keys(byMonth).sort();
          var grandTotal = months.reduce(function(s, m) {
            return s + byMonth[m].total;
          }, 0);
          var allCats = [...new Set((d.rows || []).map(function(e) {
            return e.category;
          }))].sort();
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            Table(
              ["Month", "Total", "Salary", "Electricity", "Sewage", "Repairs", "Cleaning", "Other"],
              months.map(function(m) {
                var mdata = byMonth[m];
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(m) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { fontWeight: 700 }, children: fmtRupee(mdata.total) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(mdata.cats["Salary"] || 0) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(mdata.cats["Electricity"] || 0) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(mdata.cats["Sewage"] || 0) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(mdata.cats["Repairs"] || 0) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(mdata.cats["Cleaning"] || 0) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(["Maintenance", "Admin", "Staff Welfare", "Other"].reduce(function(s, c) {
                    return s + (mdata.cats[c] || 0);
                  }, 0)) })
                ] }, m);
              }),
              "Monthly Expense Summary"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Grand Total: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee(grandTotal) }),
              " across ",
              months.length,
              " months \xB7 ",
              (d.rows || []).length,
              " transactions"
            ] })
          ] });
        }()
      ] }),
      id === "income_expenditure" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Income & Expenditure Statement", monthLabel(props.filters.fromMonth) + " \u2014 " + monthLabel(props.filters.toMonth)),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-filter-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.fromMonth, onChange: function(e) {
            var nf = e.target.value;
            props.setFilters(function(p) {
              return Object.assign({}, p, { fromMonth: nf, toMonth: p.toMonth < nf ? nf : p.toMonth });
            });
          }, children: ALL_MONTHS.map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { padding: "0 4px", color: "var(--muted)", fontSize: 12 }, children: "to" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.toMonth, onChange: function(e) {
            props.setFilters(function(p) {
              return Object.assign({}, p, { toMonth: e.target.value });
            });
          }, children: ALL_MONTHS.filter(function(m) {
            return m >= props.filters.fromMonth;
          }).map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-apply-btn", onClick: props.onReload, children: "Apply" })
        ] }),
        function() {
          var totalMaint = (d.payments || []).reduce(function(s, p) {
            return s + (p.amount_paid || 0);
          }, 0);
          var totalOther = (d.otherIncome || []).filter(function(o) {
            return o.source !== "Opening Bank Balance";
          }).reduce(function(s, o) {
            return s + (o.amount || 0);
          }, 0);
          var totalCorpus = (d.corpus || []).reduce(function(s, c) {
            return s + (c.amount || 0);
          }, 0);
          var totalFdMat = (d.fd || []).reduce(function(s, f) {
            return s + (f.matured_amount || 0);
          }, 0);
          var totalIncome = totalMaint + totalOther + totalCorpus + totalFdMat;
          var totalExp = (d.expenses || []).reduce(function(s, e) {
            return s + (e.amount || 0);
          }, 0);
          var hasAnyData = (d.payments || []).length + (d.otherIncome || []).length + (d.corpus || []).length + (d.fd || []).length + (d.expenses || []).length > 0;
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            !hasAnyData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4ED}" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No transactions found in this period" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", children: "Income Summary" }),
            Table(["Source", "Amount"], [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                  "Maintenance Collected (",
                  (d.payments || []).length,
                  " payments)"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(totalMaint) })
              ] }, "m"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                  "Other Income (",
                  (d.otherIncome || []).length,
                  " entries)"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(totalOther) })
              ] }, "o"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                  "Corpus Fund (",
                  (d.corpus || []).length,
                  " entries)"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(totalCorpus) })
              ] }, "c"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                  "FD Matured (",
                  (d.fd || []).length,
                  " entries)"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(totalFdMat) })
              ] }, "f")
            ], "Income Summary"),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total Income: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee(totalIncome) })
            ] }),
            (d.payments || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 18 }, children: "Maintenance Payments \u2014 Detail" }),
              Table(
                ["Date", "Flat", "Month Billed", "Mode", "Amount"],
                (d.payments || []).sort(function(a, b) {
                  return (a.payment_date || "").localeCompare(b.payment_date || "");
                }).map(function(p, i) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.payment_date }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.flat_id }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(p.billing_month) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.mode }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(p.amount_paid) })
                  ] }, p.id || i);
                }),
                "Maintenance Payments"
              )
            ] }),
            (d.otherIncome || []).filter(function(o) {
              return o.source !== "Opening Bank Balance";
            }).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 18 }, children: "Other Income \u2014 Detail" }),
              Table(
                ["Date", "Source", "Amount"],
                (d.otherIncome || []).filter(function(o) {
                  return o.source !== "Opening Bank Balance";
                }).sort(function(a, b) {
                  return (a.received_date || "").localeCompare(b.received_date || "");
                }).map(function(o, i) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: o.received_date || "\u2014" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: o.source }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(o.amount) })
                  ] }, o.id || i);
                }),
                "Other Income"
              )
            ] }),
            (d.corpus || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 18 }, children: "Corpus Fund \u2014 Detail" }),
              Table(
                ["Date", "Flat", "Mode", "Amount"],
                (d.corpus || []).sort(function(a, b) {
                  return (a.paid_date || "").localeCompare(b.paid_date || "");
                }).map(function(c, i) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: c.paid_date || "\u2014" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: c.flat_id }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: c.mode || "\u2014" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(c.amount) })
                  ] }, c.id || i);
                }),
                "Corpus Payments"
              )
            ] }),
            (d.fd || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 18 }, children: "Fixed Deposits Matured \u2014 Detail" }),
              Table(
                ["Account No", "Maturity Date", "Invested", "Matured Amount", "Interest"],
                (d.fd || []).map(function(f, i) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { fontFamily: "monospace" }, children: f.account_no }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f.matured_date }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(f.invested_amount) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(f.matured_amount) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: fmtRupee(f.matured_amount - f.invested_amount) })
                  ] }, f.id || i);
                }),
                "FD Matured"
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 18 }, children: "Expenditure \u2014 Category Summary" }),
            Table(
              ["Category", "Amount"],
              Object.entries((d.expenses || []).reduce(function(acc, e) {
                acc[e.category] = (acc[e.category] || 0) + e.amount;
                return acc;
              }, {})).sort(function(a, b) {
                return b[1] - a[1];
              }).map(function(c) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                    catEmoji(c[0]),
                    " ",
                    c[0]
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(c[1]) })
                ] }, c[0]);
              }),
              "Expense Category"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total Expenditure: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee(totalExp) })
            ] }),
            (d.expenses || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 18 }, children: "Expenditure \u2014 Detail" }),
              Table(
                ["Date", "Expense Description", "Category", "Amount"],
                (d.expenses || []).sort(function(a, b) {
                  return (a.expense_date || "").localeCompare(b.expense_date || "");
                }).map(function(e, i) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.expense_date }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.vendor }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.category }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(e.amount) })
                  ] }, e.id || i);
                }),
                "Expense Detail"
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", style: { borderTop: "2px solid var(--text)", paddingTop: 8, marginTop: 8 }, children: [
              "Net Surplus / Deficit for Period: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { color: totalIncome - totalExp >= 0 ? "var(--green)" : "var(--red)" }, children: fmtRupee(totalIncome - totalExp) })
            ] })
          ] });
        }()
      ] }),
      id === "bank_balance" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Bank Balance Statement", "As of " + (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN")),
        Table(["Item", "Amount"], [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Opening Balance (May 2022)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(d.balance?.opening_balance) })
          ] }, "o"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "(+) Maintenance Collected" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: fmtRupee(d.balance?.total_maintenance) })
          ] }, "m"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "(+) Corpus Fund" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: fmtRupee(d.balance?.total_corpus) })
          ] }, "c"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "(+) Other Income" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: fmtRupee(d.balance?.total_other_income) })
          ] }, "oi"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "(+) FD Matured" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: fmtRupee(d.balance?.total_fd_matured) })
          ] }, "fm"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "(\u2212) Total Expenses" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--red)" }, children: fmtRupee(d.balance?.total_expenses) })
          ] }, "e"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "(\u2212) FD Invested" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--red)" }, children: fmtRupee(d.balance?.total_fd_invested) })
          ] }, "fi")
        ], "Bank Balance"),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", style: { borderTop: "2px solid var(--text)", paddingTop: 8 }, children: [
          "Net Bank Balance: ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { color: "var(--green)" }, children: fmtRupee(d.balance?.net_bank_balance) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
          "Active FD (separate asset): ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee(d.balance?.active_fd_amount) })
        ] })
      ] }),
      id === "expense_category" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Expense by Category", monthLabel(props.filters.fromMonth) + " \u2014 " + monthLabel(props.filters.toMonth)),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-filter-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.fromMonth, onChange: function(e) {
            var nf = e.target.value;
            props.setFilters(function(p) {
              return Object.assign({}, p, { fromMonth: nf, toMonth: p.toMonth < nf ? nf : p.toMonth });
            });
          }, children: ALL_MONTHS.map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { padding: "0 4px", color: "var(--muted)", fontSize: 12 }, children: "to" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.toMonth, onChange: function(e) {
            props.setFilters(function(p) {
              return Object.assign({}, p, { toMonth: e.target.value });
            });
          }, children: ALL_MONTHS.filter(function(m) {
            return m >= props.filters.fromMonth;
          }).map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-apply-btn", onClick: props.onReload, children: "Apply" })
        ] }),
        function() {
          var bycat = (d.rows || []).reduce(function(acc, e) {
            acc[e.category] = (acc[e.category] || 0) + e.amount;
            return acc;
          }, {});
          var total = Object.values(bycat).reduce(function(a, b) {
            return a + b;
          }, 0);
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            Table(
              ["Category", "Amount", "% of Total"],
              Object.entries(bycat).sort(function(a, b) {
                return b[1] - a[1];
              }).map(function(c) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                    catEmoji(c[0]),
                    " ",
                    c[0]
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(c[1]) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                    total > 0 ? Math.round(c[1] / total * 100) : 0,
                    "%"
                  ] })
                ] }, c[0]);
              }),
              "Expense by Category"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total Expenses: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee(total) }),
              " across ",
              (d.rows || []).length,
              " transactions"
            ] })
          ] });
        }()
      ] }),
      id === "corpus_register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Corpus Fund Register", "All 30 flats"),
        function() {
          var paidFlats = (d.rows || []).map(function(r) {
            return r.flat_id;
          });
          var unpaid = (props.flatsList || []).filter(function(f) {
            return paidFlats.indexOf(f) === -1;
          });
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            Table(
              ["Flat", "Date Paid", "Mode", "Amount"],
              (d.rows || []).map(function(r) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: r.flat_id }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: r.paid_date || "\u2014" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: r.mode || "\u2014" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.amount) })
                ] }, r.id);
              }).concat(unpaid.map(function(f) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { style: { opacity: 0.5 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { colSpan: "2", children: "Not Paid" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "\u2014" })
                ] }, f);
              })),
              "Corpus Register"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total Collected: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee((d.rows || []).reduce(function(s, r) {
                return s + r.amount;
              }, 0)) }),
              " \xB7 Paid: ",
              (d.rows || []).length,
              "/30 flats"
            ] })
          ] });
        }()
      ] }),
      id === "fd_register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Fixed Deposit Register"),
        Table(
          ["Account No", "Invested", "Invested Date", "Matured", "Maturity Date", "Interest", "Status"],
          (d.rows || []).map(function(f) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { fontFamily: "monospace" }, children: f.account_no }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(f.invested_amount) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f.invested_date }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f.matured_amount ? fmtRupee(f.matured_amount) : "\u2014" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f.matured_date || "\u2014" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: f.matured_amount ? fmtRupee(f.matured_amount - f.invested_amount) : "\u2014" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f.status })
            ] }, f.id);
          }),
          "FD Register"
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
          "Total Invested: ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee((d.rows || []).reduce(function(s, f) {
            return s + f.invested_amount;
          }, 0)) }),
          " \xB7 Total Matured: ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee((d.rows || []).filter(function(f) {
            return f.matured_amount;
          }).reduce(function(s, f) {
            return s + f.matured_amount;
          }, 0)) })
        ] })
      ] }),
      id === "flat_ledger" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Flat-wise Ledger", props.filters.flatId ? "Flat " + props.filters.flatId : "Select a flat"),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-filter-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { className: "form-input", value: props.filters.flatId, onChange: function(e) {
            props.setFilters(function(p) {
              return Object.assign({}, p, { flatId: e.target.value });
            });
          }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "Select Flat" }),
            (props.flatsList || []).map(function(f) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: f, children: f }, f);
            })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-apply-btn", onClick: props.onReload, children: "Load" })
        ] }),
        props.filters.flatId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", children: "Bills" }),
          Table(
            ["Month", "Amount", "Status", "Arrears"],
            (d.bills || []).map(function(b) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(b.billing_month) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(b.total_amount) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: b.status === "paid" ? "var(--green)" : "var(--red)" }, children: b.status }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: b.arrears ? fmtRupee(b.arrears) : "\u2014" })
              ] }, b.billing_month);
            }),
            "Bills"
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 16 }, children: "Payments" }),
          Table(
            ["Date", "Month", "Amount", "Mode"],
            (d.payments || []).map(function(p, i) {
              return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.payment_date }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(p.billing_month) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(p.amount_paid) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.mode })
              ] }, p.id || i);
            }),
            "Payments"
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
            "Total Paid: ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee((d.payments || []).reduce(function(s, p) {
              return s + p.amount_paid;
            }, 0)) }),
            " \xB7 Total Outstanding: ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { color: "var(--red)" }, children: fmtRupee((d.bills || []).filter(function(b) {
              return b.status === "overdue";
            }).reduce(function(s, b) {
              return s + (b.arrears || 0);
            }, 0)) })
          ] })
        ] })
      ] }),
      id === "defaulter_list" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Defaulter / Dues Report", "All flats with outstanding dues"),
        function() {
          var byFlat = {};
          (d.rows || []).forEach(function(r) {
            if (!byFlat[r.flat_id]) byFlat[r.flat_id] = { months: [], total: 0 };
            byFlat[r.flat_id].months.push(r.billing_month);
            byFlat[r.flat_id].total += r.arrears;
          });
          var sorted = Object.entries(byFlat).sort(function(a, b) {
            return b[1].total - a[1].total;
          });
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            Table(
              ["Flat", "Months Unpaid", "Amount"],
              sorted.map(function(s) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: s[0] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                    s[1].months.length,
                    " (",
                    s[1].months.map(monthLabel).join(", "),
                    ")"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--red)" }, children: fmtRupee(s[1].total) })
                ] }, s[0]);
              }),
              "Defaulters"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total Outstanding: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { color: "var(--red)" }, children: fmtRupee(sorted.reduce(function(s, x) {
                return s + x[1].total;
              }, 0)) }),
              " \xB7",
              sorted.length,
              " flats in default"
            ] })
          ] });
        }()
      ] }),
      id === "ageing_report" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Arrear Ageing Report", "Days overdue based on due date"),
        function() {
          var today = /* @__PURE__ */ new Date();
          var buckets = { "0-30": 0, "31-60": 0, "61-90": 0, "90+": 0 };
          var bucketRows = { "0-30": [], "31-60": [], "61-90": [], "90+": [] };
          (d.rows || []).forEach(function(r) {
            var bm = r.billing_month;
            var y = parseInt(bm.slice(0, 4)), m = parseInt(bm.slice(5, 7));
            var dueDate = new Date(y, m, 10);
            var days = Math.floor((today - dueDate) / (1e3 * 60 * 60 * 24));
            var bucket = days <= 30 ? "0-30" : days <= 60 ? "31-60" : days <= 90 ? "61-90" : "90+";
            buckets[bucket] += r.arrears;
            bucketRows[bucket].push(r);
          });
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            Table(
              ["Ageing Bucket", "Flats", "Amount"],
              Object.keys(buckets).map(function(b) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                    b,
                    " days"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: bucketRows[b].length }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--red)" }, children: fmtRupee(buckets[b]) })
                ] }, b);
              }),
              "Ageing"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { color: "var(--red)" }, children: fmtRupee(Object.values(buckets).reduce(function(a, b) {
                return a + b;
              }, 0)) })
            ] })
          ] });
        }()
      ] }),
      id === "payment_mode" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Payment Mode Summary", monthLabel(props.filters.fromMonth) + " \u2014 " + monthLabel(props.filters.toMonth)),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-filter-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.fromMonth, onChange: function(e) {
            var nf = e.target.value;
            props.setFilters(function(p) {
              return Object.assign({}, p, { fromMonth: nf, toMonth: p.toMonth < nf ? nf : p.toMonth });
            });
          }, children: ALL_MONTHS.map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { padding: "0 4px", color: "var(--muted)", fontSize: 12 }, children: "to" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.toMonth, onChange: function(e) {
            props.setFilters(function(p) {
              return Object.assign({}, p, { toMonth: e.target.value });
            });
          }, children: ALL_MONTHS.filter(function(m) {
            return m >= props.filters.fromMonth;
          }).map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-apply-btn", onClick: props.onReload, children: "Apply" })
        ] }),
        function() {
          var byMode = (d.rows || []).reduce(function(acc, p) {
            acc[p.mode] = (acc[p.mode] || 0) + p.amount_paid;
            return acc;
          }, {});
          var counts = (d.rows || []).reduce(function(acc, p) {
            acc[p.mode] = (acc[p.mode] || 0) + 1;
            return acc;
          }, {});
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            Table(
              ["Mode", "Transactions", "Amount"],
              Object.entries(byMode).sort(function(a, b) {
                return b[1] - a[1];
              }).map(function(m) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: m[0] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: counts[m[0]] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(m[1]) })
                ] }, m[0]);
              }),
              "Payment Mode"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee(Object.values(byMode).reduce(function(a, b) {
                return a + b;
              }, 0)) }),
              " across ",
              (d.rows || []).length,
              " transactions"
            ] })
          ] });
        }()
      ] }),
      id === "advance_payment" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Advance Payment Report", "Flats paid for future months"),
        function() {
          var byFlat = {};
          (d.rows || []).forEach(function(b) {
            if (!byFlat[b.flat_id]) byFlat[b.flat_id] = { months: [], total: 0 };
            byFlat[b.flat_id].months.push(b.billing_month);
            byFlat[b.flat_id].total += b.total_amount;
          });
          var sorted = Object.entries(byFlat).sort(function(a, b) {
            return b[1].months.length - a[1].months.length;
          });
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            Table(
              ["Flat", "Months Pre-Paid", "Amount"],
              sorted.map(function(s) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: s[0] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                    s[1].months.length,
                    " (",
                    s[1].months.sort().map(monthLabel).join(", "),
                    ")"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--green)" }, children: fmtRupee(s[1].total) })
                ] }, s[0]);
              }),
              "Advance Payments"
            ),
            sorted.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u23E9" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No advance payments found" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
              "Total Advance: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { color: "var(--green)" }, children: fmtRupee(sorted.reduce(function(s, x) {
                return s + x[1].total;
              }, 0)) })
            ] })
          ] });
        }()
      ] }),
      id === "variance_report" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Payment Variance Report", monthLabel(props.filters.fromMonth) + " \u2014 " + monthLabel(props.filters.toMonth)),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-filter-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "rep-label", children: "From" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "rep-select", value: props.filters.fromMonth, onChange: function(e) {
            props.setFilters(function(f) {
              return Object.assign({}, f, { fromMonth: e.target.value });
            });
          }, children: ALL_MONTHS.map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "rep-label", children: "To" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "rep-select", value: props.filters.toMonth, onChange: function(e) {
            props.setFilters(function(f) {
              return Object.assign({}, f, { toMonth: e.target.value });
            });
          }, children: ALL_MONTHS.map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-apply-btn", onClick: props.onReload, children: "Apply" })
        ] }),
        function() {
          var rows = d.rows || [];
          var shortfalls = rows.filter(function(r) {
            return r.variance < 0;
          });
          var excesses = rows.filter(function(r) {
            return r.variance > 0;
          });
          var totalShortfall = shortfalls.reduce(function(s, r) {
            return s + Math.abs(r.variance);
          }, 0);
          var totalExcess = excesses.reduce(function(s, r) {
            return s + r.variance;
          }, 0);
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "0 16px 16px" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#FDEDEC", borderRadius: 12, padding: "12px 14px" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--red)", fontWeight: 700, marginBottom: 4 }, children: "\u2B07 SHORTFALL" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 20, fontWeight: 700, color: "var(--red)" }, children: fmtRupee(totalShortfall) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--red)", marginTop: 2 }, children: [
                  shortfalls.length,
                  " transaction",
                  shortfalls.length !== 1 ? "s" : ""
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "#E8F5EE", borderRadius: 12, padding: "12px 14px" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--green)", fontWeight: 700, marginBottom: 4 }, children: "\u2B06 EXCESS" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 20, fontWeight: 700, color: "var(--green)" }, children: fmtRupee(totalExcess) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11, color: "var(--green)", marginTop: 2 }, children: [
                  excesses.length,
                  " transaction",
                  excesses.length !== 1 ? "s" : ""
                ] })
              ] })
            ] }),
            rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u2696\uFE0F" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No payment variances found for this period" })
            ] }),
            shortfalls.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "8px 16px 4px", fontSize: 11, fontWeight: 700, letterSpacing: "1px", color: "var(--red)", textTransform: "uppercase" }, children: "\u2B07 Shortfall Payments" }),
              Table(
                ["Flat", "Month", "Paid", "Expected", "Shortfall", "Status"],
                shortfalls.map(function(r) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: r.flat_id }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(r.billing_month) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.amount_paid) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.expected_amount) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { style: { color: "var(--red)", fontWeight: 700 }, children: [
                      "-",
                      fmtRupee(Math.abs(r.variance))
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { color: r.bill_status === "paid" ? "var(--green)" : "var(--red)", fontWeight: 600 }, children: r.bill_status === "paid" ? "Cleared" : "Balance Due" }) })
                  ] }, r.id);
                }),
                "Shortfall"
              )
            ] }),
            excesses.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "8px 16px 4px", fontSize: 11, fontWeight: 700, letterSpacing: "1px", color: "var(--green)", textTransform: "uppercase" }, children: "\u2B06 Excess Payments" }),
              Table(
                ["Flat", "Month", "Paid", "Expected", "Excess"],
                excesses.map(function(r) {
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: r.flat_id }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(r.billing_month) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.amount_paid) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(r.expected_amount) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { style: { color: "var(--green)", fontWeight: 700 }, children: [
                      "+",
                      fmtRupee(r.variance)
                    ] })
                  ] }, r.id);
                }),
                "Excess"
              )
            ] })
          ] });
        }()
      ] }),
      id === "agm_report" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Annual General Report", "Financial Year: " + monthLabel(props.filters.fromMonth) + " \u2014 " + monthLabel(props.filters.toMonth)),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-filter-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.fromMonth, onChange: function(e) {
            var nf = e.target.value;
            props.setFilters(function(p) {
              return Object.assign({}, p, { fromMonth: nf, toMonth: p.toMonth < nf ? nf : p.toMonth });
            });
          }, children: ALL_MONTHS.map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { padding: "0 4px", color: "var(--muted)", fontSize: 12 }, children: "to" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: props.filters.toMonth, onChange: function(e) {
            props.setFilters(function(p) {
              return Object.assign({}, p, { toMonth: e.target.value });
            });
          }, children: ALL_MONTHS.filter(function(m) {
            return m >= props.filters.fromMonth;
          }).map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: m, children: monthLabel(m) }, m);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "rep-apply-btn", onClick: props.onReload, children: "Apply" })
        ] }),
        function() {
          var totalMaint = (d.payments || []).reduce(function(s, p) {
            return s + p.amount_paid;
          }, 0);
          var totalExp = (d.expenses || []).reduce(function(s, e) {
            return s + e.amount;
          }, 0);
          var totalOverdue = (d.overdue || []).reduce(function(s, o) {
            return s + o.arrears;
          }, 0);
          var defaultFlats = new Set((d.overdue || []).map(function(o) {
            return o.flat_id;
          })).size;
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", children: "Financial Year Summary" }),
            Table(["Metric", "Value"], [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Maintenance Collected (this period)" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(totalMaint) })
              ] }, "1"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Expenses Incurred (this period)" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(totalExp) })
              ] }, "2"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Net Surplus / Deficit (this period)" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: totalMaint - totalExp >= 0 ? "var(--green)" : "var(--red)" }, children: fmtRupee(totalMaint - totalExp) })
              ] }, "3"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Current Net Bank Balance (as of today)" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(d.balance?.net_bank_balance) })
              ] }, "4"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Active FD Investment (as of today)" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(d.balance?.active_fd_amount) })
              ] }, "5"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Total Outstanding Dues (as of today, all-time)" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { color: "var(--red)" }, children: fmtRupee(totalOverdue) })
              ] }, "6"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: "Flats Currently in Default" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                  defaultFlats,
                  " of 30"
                ] })
              ] }, "7")
            ], "AGM Summary"),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-section-title", style: { marginTop: 18 }, children: [
              "Maintenance Collected \u2014 Detail (",
              (d.payments || []).length,
              " payments)"
            ] }),
            (d.payments || []).length > 0 ? Table(
              ["Date", "Flat", "Billed Month", "Mode", "Amount"],
              (d.payments || []).sort(function(a, b) {
                return (a.payment_date || "").localeCompare(b.payment_date || "");
              }).map(function(p, i) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.payment_date }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.flat_id }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: monthLabel(p.billing_month) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: p.mode }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(p.amount_paid) })
                ] }, p.id || i);
              }),
              "AGM Maintenance"
            ) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4ED}" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No payments in this period" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "report-section-title", style: { marginTop: 18 }, children: "Expenses \u2014 Category Summary" }),
            Table(
              ["Category", "Amount"],
              Object.entries((d.expenses || []).reduce(function(acc, e) {
                acc[e.category] = (acc[e.category] || 0) + e.amount;
                return acc;
              }, {})).sort(function(a, b) {
                return b[1] - a[1];
              }).map(function(c) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                    catEmoji(c[0]),
                    " ",
                    c[0]
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(c[1]) })
                ] }, c[0]);
              }),
              "AGM Expense Category"
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-section-title", style: { marginTop: 18 }, children: [
              "Expenses \u2014 Detail (",
              (d.expenses || []).length,
              " transactions)"
            ] }),
            (d.expenses || []).length > 0 ? Table(
              ["Date", "Expense Description", "Category", "Amount"],
              (d.expenses || []).sort(function(a, b) {
                return (a.expense_date || "").localeCompare(b.expense_date || "");
              }).map(function(e, i) {
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.expense_date }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.vendor }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.category }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(e.amount) })
                ] }, e.id || i);
              }),
              "AGM Expense Detail"
            ) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4ED}" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No expenses in this period" })
            ] })
          ] });
        }()
      ] }),
      id === "salary_register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Staff Salary Register", monthLabel(getCurrentMonth())),
        Table(
          ["Name", "Role", "Monthly Salary", "Status"],
          (d.rows || []).map(function(e) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.name }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.role || "\u2014" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(e.salary) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.active ? "Active" : "Inactive" })
            ] }, e.id);
          }),
          "Staff Salary"
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "report-totals", children: [
          "Total Monthly Payroll: ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtRupee((d.rows || []).filter(function(e) {
            return e.active;
          }).reduce(function(s, e) {
            return s + e.salary;
          }, 0)) })
        ] })
      ] }),
      id === "slab_history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("Maintenance Slab History"),
        Table(
          ["Period", "1 BHK", "2 BHK", "3 BHK"],
          (d.rows || []).map(function(s) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
                monthLabel(s.start_month),
                " \u2014 ",
                s.end_month ? monthLabel(s.end_month) : "Present"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(s.charge_1bhk) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(s.charge_2bhk) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtRupee(s.charge_3bhk) })
            ] }, s.id);
          }),
          "Slab History"
        )
      ] }),
      id === "eb_summary" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        Header("EB / Utility Summary", "Block-wise electricity service numbers"),
        Table(
          ["Block", "EB Service Number", "Notes"],
          (d.rows || []).map(function(e) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.block_name }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { style: { fontFamily: "monospace" }, children: e.service_no }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: e.notes || "\u2014" })
            ] }, e.id);
          }),
          "EB Details"
        )
      ] })
    ] })
  ] });
}
function TenantInfoTab(props) {
  var slabs = props.maintenanceSlabs || [];
  var aptInfo = props.aptInfo || {};
  var curSlab = slabs.filter(function(s) {
    return !s.end_month;
  }).sort(function(a, b) {
    return b.start_month.localeCompare(a.start_month);
  })[0] || slabs[slabs.length - 1];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "14px 16px 24px" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#1A1410,#2C2018)", borderRadius: 16, padding: "16px 18px", marginBottom: 16 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 8 }, children: "Current Maintenance Charges" }),
      curSlab ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 8 }, children: [["1 BHK", "\u20B9" + curSlab.charge_1bhk.toLocaleString("en-IN")], ["2 BHK", "\u20B9" + curSlab.charge_2bhk.toLocaleString("en-IN")], ["3 BHK", "\u20B9" + curSlab.charge_3bhk.toLocaleString("en-IN")]].map(function(x) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.4)", fontSize: 10 }, children: x[0] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontWeight: 700, fontSize: 16, marginTop: 2 }, children: x[1] })
        ] }, x[0]);
      }) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 13 }, children: "Contact admin for current charges" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "rgba(255,255,255,.4)", fontSize: 11, marginTop: 10 }, children: [
        "Due by ",
        aptInfo.due_day || "10",
        "th of every month"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 12, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }, children: "Payment Details" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#0A2A4A,#0D3B6E)", borderRadius: 12, padding: "14px 16px", marginBottom: 2 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 6 }, children: "Association Bank Account" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "#FFF", fontSize: 13, fontWeight: 700, lineHeight: 1.5 }, children: aptInfo.acc_name || "PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION" })
      ] }),
      [["Account Number", aptInfo.acc_no || "270201000458"], ["Bank", aptInfo.bank_name || "ICICI BANK LTD"], ["Branch", aptInfo.branch || "KOVILAMBAKKAM"], ["IFSC Code", aptInfo.ifsc || "ICIC0002702"], ["UPI ID", aptInfo.upi_id || "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"]].map(function(row) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-row", style: { flexWrap: "wrap", gap: 4 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-label", style: { flexShrink: 0, minWidth: 110 }, children: row[0] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ir-value", style: { wordBreak: "break-all", fontFamily: row[0] === "Account Number" || row[0] === "IFSC Code" ? "monospace" : "inherit" }, children: row[1] })
        ] }, row[0]);
      }),
      props.flatCharge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpiPayButtons, { info: aptInfo, flatId: props.flatId, month: getCurrentMonth(), amount: props.flatCharge })
    ] })
  ] });
}
function NoticesTab(props) {
  var [showForm, setShowForm] = (0, import_react.useState)(false);
  var [form, setForm] = (0, import_react.useState)({ title: "", body: "", type: "general" });
  var [saving, setSaving] = (0, import_react.useState)(false);
  var TYPES = { general: "\u{1F4E2} General", maintenance: "\u{1F527} Maintenance", water: "\u{1F4A7} Water", power: "\u26A1 Power Outage", event: "\u{1F389} Event", urgent: "\u{1F6A8} Urgent" };
  async function postNotice() {
    if (!form.title.trim() || !form.body.trim()) {
      props.showToast("\u26A0\uFE0F Fill title and message");
      return;
    }
    setSaving(true);
    var res = await supabase.from("notices").insert({
      title: form.title.trim(),
      body: form.body.trim(),
      type: form.type,
      posted_at: (/* @__PURE__ */ new Date()).toISOString(),
      is_active: true
    });
    if (res.error) {
      props.showToast("\u274C " + res.error.message);
      setSaving(false);
      return;
    }
    var { data: residents } = await supabase.from("resident_users").select("id").eq("status", "active");
    if (residents && residents.length > 0) {
      var notifs = residents.map(function(r) {
        return { user_id: r.id, type: "notice", title: TYPES[form.type] + " " + form.title.trim(), body: form.body.trim(), data: { notice_type: form.type } };
      });
      await supabase.from("notifications").insert(notifs);
    }
    props.showToast("\u2705 Notice posted to all residents!");
    setForm({ title: "", body: "", type: "general" });
    setShowForm(false);
    setSaving(false);
    await props.reload();
  }
  async function deleteNotice(id) {
    if (!window.confirm("Delete this notice?")) return;
    await supabase.from("notices").delete().eq("id", id);
    props.showToast("Notice deleted");
    await props.reload();
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "14px 16px 24px" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: "var(--muted)" }, children: "Notice Board" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "add-btn", onClick: function() {
        setShowForm(true);
      }, children: "\uFF0B Post Notice" })
    ] }),
    showForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", style: { marginBottom: 16, padding: "16px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 14, fontWeight: 700, marginBottom: 12 }, children: "\u{1F4E2} New Notice" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Type" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: "form-input", value: form.type, onChange: function(e) {
          setForm(function(p) {
            return Object.assign({}, p, { type: e.target.value });
          });
        }, children: Object.entries(TYPES).map(function(x) {
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: x[0], children: x[1] }, x[0]);
        }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Title *" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            className: "form-input",
            placeholder: "e.g. Water supply disruption",
            value: form.title,
            onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { title: e.target.value });
              });
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "form-label", children: "Message *" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "textarea",
          {
            className: "form-input",
            rows: 4,
            placeholder: "Full notice details...",
            value: form.body,
            onChange: function(e) {
              setForm(function(p) {
                return Object.assign({}, p, { body: e.target.value });
              });
            },
            style: { resize: "vertical" }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-success", onClick: postNotice, disabled: saving, style: { flex: 1 }, children: saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "spinner" }) : "\u{1F4E2} Post to All Residents" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "btn btn-secondary", onClick: function() {
          setShowForm(false);
        }, children: "Cancel" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
      (props.notices || []).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4E2}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No notices posted yet" })
      ] }),
      (props.notices || []).map(function(n) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { padding: "14px 16px", borderBottom: "1px solid var(--border)" }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { flex: 1 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 11, background: "var(--bg)", borderRadius: 6, padding: "2px 8px", fontWeight: 600, color: "var(--muted)" }, children: TYPES[n.type] || n.type }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 10, color: "var(--muted)" }, children: n.posted_at?.slice(0, 16).replace("T", " ") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 14, fontWeight: 700, marginBottom: 4 }, children: n.title }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }, children: n.body })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              onClick: function() {
                deleteNotice(n.id);
              },
              style: { border: "none", background: "none", color: "var(--red)", cursor: "pointer", fontSize: 16, flexShrink: 0 },
              children: "\u{1F5D1}"
            }
          )
        ] }) }, n.id);
      })
    ] })
  ] });
}
function AdvancePaymentDashboard(props) {
  var today = /* @__PURE__ */ new Date();
  var curMonth = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0");
  var seenPay = {};
  var uniquePayments = (props.allPayments || []).filter(function(p) {
    var key = p.flat_id + "|" + p.billing_month;
    if (seenPay[key]) return false;
    seenPay[key] = true;
    return true;
  });
  var advanceFlats = [];
  (props.flats || []).forEach(function(f) {
    var futurePaid = uniquePayments.filter(function(p) {
      return p.flat_id === f.id && p.billing_month > curMonth;
    }).sort(function(a, b) {
      return a.billing_month.localeCompare(b.billing_month);
    });
    if (futurePaid.length > 0) advanceFlats.push({ flat: f, months: futurePaid });
  });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "14px 16px 24px" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { background: "linear-gradient(135deg,#0A2A4A,#0D3B6E)", borderRadius: 14, padding: "14px 16px", marginBottom: 14 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.6)", fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 4 }, children: "Advance Payments" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { color: "#FFF", fontSize: 26, fontWeight: 700, fontFamily: "'Playfair Display',serif" }, children: [
        advanceFlats.length,
        " Flats"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { color: "rgba(255,255,255,.6)", fontSize: 12, marginTop: 4 }, children: "have paid in advance" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "card", children: [
      advanceFlats.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "empty-icon", children: "\u{1F4C5}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "No advance payments recorded" })
      ] }),
      advanceFlats.map(function(af) {
        var lastMonth = af.months[af.months.length - 1].billing_month;
        var totalAmt = af.months.reduce(function(s, p) {
          return s + p.amount_paid;
        }, 0);
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px", borderBottom: "1px solid var(--border)" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 14, fontWeight: 700 }, children: [
                "Flat ",
                af.flat.flat_no,
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontSize: 11, color: "var(--muted)", fontWeight: 400 }, children: [
                  "\xB7 ",
                  af.flat.bhk_type
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 2 }, children: [
                af.months.length,
                " month",
                af.months.length > 1 ? "s" : "",
                " paid ahead \xB7 Paid till ",
                monthLabel(lastMonth)
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { textAlign: "right" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontWeight: 700, color: "#0D3B6E" }, children: fmtRupee(totalAmt) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "chip paid", children: [
                af.months.length,
                " Advance"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }, children: af.months.map(function(m) {
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 11, background: "#E8F0FE", color: "#0D3B6E", borderRadius: 6, padding: "2px 8px", fontWeight: 600 }, children: monthLabel(m.billing_month) }, m.billing_month);
          }) })
        ] }, af.flat.id);
      })
    ] })
  ] });
}
var REPORT_LIST = [{ "id": "monthly_collection", "name": "Monthly Collection Summary" }, { "id": "monthly_expense", "name": "Monthly Expense Summary" }, { "id": "income_expenditure", "name": "Income & Expenditure" }, { "id": "bank_balance", "name": "Bank Balance Statement" }, { "id": "expense_category", "name": "Expense by Category" }, { "id": "corpus_register", "name": "Corpus Fund Register" }, { "id": "fd_register", "name": "Fixed Deposit Register" }, { "id": "flat_ledger", "name": "Flat-wise Ledger" }, { "id": "defaulter_list", "name": "Defaulter / Dues Report" }, { "id": "ageing_report", "name": "Arrear Ageing Report" }, { "id": "payment_mode", "name": "Payment Mode Summary" }, { "id": "advance_payment", "name": "Advance Payment Report" }, { "id": "variance_report", "name": "Payment Variance Report" }, { "id": "agm_report", "name": "Annual General Report" }, { "id": "salary_register", "name": "Staff Salary Register" }, { "id": "slab_history", "name": "Maintenance Slab History" }, { "id": "eb_summary", "name": "EB / Utility Summary" }];
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  FLAT_BHK,
  REPORT_LIST,
  ReportViewer,
  fetchReportData,
  getCurrentMonth
});
