import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "./supabase";
import * as XLSX from "xlsx";
import "./app.css";

function fmtRupee(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }
function catEmoji(c) {
  var m = {Cleaning:"🧹",Security:"🛡️",Electricity:"⚡",Repairs:"🔧",Maintenance:"🏗️",Admin:"📁",Salary:"👷",Sewage:"🚿","Staff Welfare":"🎁",Other:"📌","Fixed Deposit":"🏦"};
  return m[c] || "📋";
}
function monthLabel(bm) {
  if (!bm) return "";
  var parts = bm.split("-");
  var y = parts[0], m = parseInt(parts[1]);
  var names = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return names[m] + " " + y;
}

// Dynamic month list — always includes current month + 1 future month
function getCurrentMonth() {
  var now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0");
}
function getNextMonth(bm) {
  var y = parseInt(bm.slice(0,4)), m = parseInt(bm.slice(5,7));
  if (m === 12) return (y+1) + "-01";
  return y + "-" + String(m+1).padStart(2,"0");
}
function lastDayOfMonth(ym) {
  var y=parseInt(ym.slice(0,4)), m=parseInt(ym.slice(5,7));
  return new Date(y, m, 0).getDate(); // day 0 of next month = last day of this month
}
function monthEndDate(ym) { return ym+"-"+String(lastDayOfMonth(ym)).padStart(2,"0"); }

function buildMonthList() {
  var months = [];
  var y = 2022, m = 6;
  // Always go up to next month from today (so current month is always included)
  var now = new Date();
  var endY = now.getFullYear(), endM = now.getMonth() + 2; // +2 = next month
  if (endM > 12) { endM = 1; endY++; }
  while (true) {
    var bm = y + "-" + String(m).padStart(2,"0");
    months.push(bm);
    if (y > endY || (y === endY && m >= endM)) break;
    m++; if (m > 12) { m = 1; y++; }
    if (months.length > 120) break;
  }
  return months;
}
var ALL_MONTHS = buildMonthList();
// Rent/maintenance is due by this day of the month; unpaid after it counts as overdue
var DUE_DAY = 10;
// Every flat in the complex and its type — used to create each month's bills
var FLAT_BHK = {
  "A1":"3BHK","A2":"3BHK","A3":"3BHK","A4":"3BHK","A5":"3BHK","A6":"3BHK",
  "B1":"2BHK","B2":"2BHK","B3":"2BHK","B4":"1BHK","B5":"2BHK","B6":"2BHK",
  "C1":"2BHK","C2":"2BHK","C3":"2BHK","C4":"1BHK","C5":"2BHK","C6":"2BHK",
  "D1D2":"3BHK","D3":"2BHK","D4":"1BHK","D5":"1BHK",
  "E1":"2BHK","E2":"3BHK","E3":"1BHK","E4":"2BHK",
  "F1":"2BHK","F2":"2BHK","F3":"2BHK","F4":"2BHK"
};
var CHARGES = {"3BHK":2000,"2BHK":1800,"1BHK":1600};
var TOTAL_FLATS = Object.keys(FLAT_BHK).length;

// ── UPI payment links ───────────────────────────────────────────────────────
// Google Pay / NPCI merchant link format: pa, pn, mc, tr, tn, am, cu.
// A link without the merchant code (mc) and a unique reference (tr) is what Google Pay
// refuses for a business UPI ID — even though paying the same ID by hand works.
var DEFAULT_UPI_ID = "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici";
var DEFAULT_UPI_MCC = "8641";   // civic / social / fraternal associations — admin can change it in Info
function upiAmount(n) { var v = Number(n); return isFinite(v) && v > 0 ? v.toFixed(2) : ""; }
function upiPayment(info, o) {
  info = info || {}; o = o || {};
  var am = upiAmount(o.amount);
  if (!am) return null;                                            // never build a link without a valid amount
  var tr = String(o.tr || ("PLZ" + String(o.flatId || "").replace(/[^A-Za-z0-9]/g, "") + String(o.month || "").replace(/[^0-9]/g, "") + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 10).toUpperCase())).replace(/[^A-Za-z0-9]/g, "").slice(0, 35);
  var monthText = /^\d{4}-\d{2}$/.test(String(o.month || "")) ? monthLabel(o.month) : String(o.month || "");
  var note = String(o.note || ("Flat " + o.flatId + " " + monthText + " Maintenance")).replace(/[^A-Za-z0-9 .,\-_\/]/g, "").trim().slice(0, 50);
  return {
    pa: String(info.upi_id || DEFAULT_UPI_ID).trim(),
    pn: String(info.upi_name || "Antony Pallazo").trim(),
    mc: String(info.upi_mcc || DEFAULT_UPI_MCC).replace(/[^0-9]/g, "").slice(0, 4),
    tr: tr, tn: note, am: am, cu: "INR",
  };
}
function upiQuery(p) { return ["pa", "pn", "mc", "tr", "tn", "am", "cu"].filter(function(k) { return p[k]; }).map(function(k) { return k + "=" + encodeURIComponent(p[k]); }).join("&"); }
function upiLinks(p, ua) {
  var q = upiQuery(p); ua = ua != null ? ua : ((typeof navigator !== "undefined" && navigator.userAgent) || "");
  var android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua);
  function app(iosScheme, pkg) { return ios ? iosScheme + "://" + (iosScheme === "gpay" ? "upi/pay" : "pay") + "?" + q : android ? "intent://pay?" + q + "#Intent;scheme=upi;package=" + pkg + ";end" : "upi://pay?" + q; }
  return {
    any: "upi://pay?" + q,                                          // generic link — every UPI app understands it (NPCI requires it)
    gpay: app("gpay", "com.google.android.apps.nbu.paisa.user"),
    phonepe: app("phonepe", "com.phonepe.app"),
    paytm: app("paytmmp", "net.one97.paytm"),
  };
}

function UpiPayButtons(props) {
  var [attempt, setAttempt] = useState(0);
  var [salt] = useState(function() { return Math.random().toString(36).slice(2, 8).toUpperCase(); });
  var [copied, setCopied] = useState(false);
  var light = props.variant === "light";
  // a fresh transaction reference for every mount and every tap (a reused reference can be refused)
  var tr = "PLZ" + String(props.flatId || "").replace(/[^A-Za-z0-9]/g, "") + String(props.month || "").replace(/[^0-9]/g, "") + salt + attempt;
  var p = upiPayment(props.info, { flatId: props.flatId, month: props.month, amount: props.amount, tr: tr });
  if (!p) return <div style={{fontSize:12,color:light?"rgba(255,255,255,.75)":"var(--muted)",textAlign:"center",padding:"6px 0"}}>Enter the amount to see the UPI payment buttons</div>;
  var links = upiLinks(p);
  function tap() { setAttempt(function(n) { return n + 1; }); if (props.onPay) props.onPay(); }
  function copy() {
    var done = function() { setCopied(true); setTimeout(function() { setCopied(false); }, 2500); };
    try { navigator.clipboard.writeText(p.pa).then(done, function() { window.prompt("Copy this UPI ID", p.pa); }); }
    catch (e) { window.prompt("Copy this UPI ID", p.pa); }
  }
  var main = {display:"block",background:light?"#FFF":"#1A9C3E",color:light?"#1A9C3E":"#FFF",textAlign:"center",padding:"13px",borderRadius:12,fontWeight:700,fontSize:15,textDecoration:"none",marginTop:10};
  var small = {flex:1,display:"block",background:light?"rgba(255,255,255,.18)":"var(--bg)",color:light?"#FFF":"var(--text)",textAlign:"center",padding:"9px 4px",borderRadius:10,fontWeight:600,fontSize:12.5,textDecoration:"none",border:light?"1px solid rgba(255,255,255,.35)":"1px solid var(--border)"};
  var muted = light ? "rgba(255,255,255,.75)" : "var(--muted)";
  return (
    <div>
      <a href={links.gpay} onClick={tap} style={main}>💳 Pay with Google Pay — {fmtRupee(Number(p.am))}</a>
      <div style={{display:"flex",gap:8,marginTop:8}}>
        <a href={links.phonepe} onClick={tap} style={small}>PhonePe</a>
        <a href={links.paytm} onClick={tap} style={small}>Paytm</a>
        <a href={links.any} onClick={tap} style={small}>Other UPI app</a>
      </div>
      <div style={{fontSize:11.5,color:muted,marginTop:10,lineHeight:1.5,textAlign:"center"}}>
        Paying to <b style={{wordBreak:"break-all"}}>{p.pa}</b>{" "}
        <button type="button" onClick={copy} style={{background:"none",border:"none",color:light?"#FFF":"var(--gold)",fontWeight:700,fontSize:11.5,cursor:"pointer",textDecoration:"underline",padding:0}}>{copied ? "Copied ✓" : "Copy UPI ID"}</button>
      </div>
      <div style={{fontSize:11,color:muted,marginTop:4,lineHeight:1.5,textAlign:"center"}}>If your app says the payment failed, pay this UPI ID from inside the app instead, then submit the payment details.</div>
    </div>
  );
}


var ALL_FLAT_IDS = ["A1","A2","A3","A4","A5","A6","B1","B2","B3","B4","B5","B6","C1","C2","C3","C4","C5","C6","D1D2","D3","D4","D5","E1","E2","E3","E4","F1","F2","F3","F4"];

// ── Supabase Auth bridge (stage 3) ─────────────────────────────────────────
// Residents and admins are mirrored as Supabase Auth accounts so the database can
// later tell WHO is asking. Until the old stored-password login is retired, every
// step here is best-effort: if anything fails, the app falls back to the old behaviour.
var AUTH_EMAIL_DOMAIN = "pallazo.invalid"; // must match AUTH_EMAIL_DOMAIN in api/auth.js
function authEmail(identifier) { return String(identifier || "").trim().toLowerCase() + "@" + AUTH_EMAIL_DOMAIN; }

// Tables/views the app reads at startup — a signed-in (authenticated) session must reach all of them
var AUTH_PROBE_TABLES = ["flats","bills","payments","payment_submissions","notifications","expenses","notices",
  "other_income","corpus_payments","fixed_deposits","account_settings","maintenance_slabs","apartment_info",
  "eb_details","employee_details","monthly_summary","overdue_summary","flat_month_status","live_bank_balance",
  "pending_approvals_summary"];

async function callAuthApi(body, token, url) {
  try {
    var headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    var res = await fetch(url || "/api/auth", { method: "POST", headers: headers, body: JSON.stringify(body) });
    var json = {};
    try { json = await res.json(); } catch (e) {}
    return { ok: res.ok && json.ok === true, status: res.status, body: json };
  } catch (e) { return { ok: false, status: 0, body: {} }; }
}

async function endAuthSession() {
  try { await supabase.auth.signOut({ scope: "local" }); } catch (e) {} // local = this device only
}

// If the signed-in role cannot read everything the anonymous role can, don't use it (self-protection)
async function authSessionUsable() {
  var results = await Promise.all(AUTH_PROBE_TABLES.map(function(t) { return supabase.from(t).select("*").limit(1); }));
  var bad = AUTH_PROBE_TABLES.filter(function(t, i) { return results[i].error; });
  if (bad.length) console.warn("Auth session not used — no access to:", bad.join(", "));
  return bad.length === 0;
}

// Returns true when this device now holds a valid Auth session for the identity.
// legacyOk = the old stored-password check already passed (allows creating the Auth account on first use).
async function establishAuthSession(identifier, password, legacyOk, kind) {
  try {
    var email = authEmail(identifier);
    var s = await supabase.auth.signInWithPassword({ email: email, password: password });
    if ((s.error || !s.data || !s.data.session) && legacyOk) {
      var made = await callAuthApi({ action: "ensure-account", kind: kind, identifier: identifier, password: password });
      if (made.ok) s = await supabase.auth.signInWithPassword({ email: email, password: password });
    }
    if (s.error || !s.data || !s.data.session) return false;
    if (!(await authSessionUsable())) { await endAuthSession(); return false; }
    return true;
  } catch (e) { return false; }
}

// Keep the user's own Auth password in step after they change it (only possible while signed in)
async function syncOwnAuthPassword(newPassword) {
  try {
    var cur = await supabase.auth.getSession();
    if (cur.data && cur.data.session) {
      var u = await supabase.auth.updateUser({ password: newPassword });
      if (u.error) console.warn("Auth password sync failed:", u.error.message);
    }
  } catch (e) { console.warn("Auth password sync failed:", e); }
}

// Admin action: ask the server to re-sync one resident's Auth account (needs the admin's own Auth session)
async function syncAccountFor(residentId) {
  try {
    var cur = await supabase.auth.getSession();
    var token = cur.data && cur.data.session ? cur.data.session.access_token : null;
    if (!token || !residentId) return false;
    var r = await callAuthApi({ action: "sync-account", resident_id: residentId }, token);
    return r.ok;
  } catch (e) { return false; }
}

// ── Admin panel: who has a secure login account, and create the missing ones ──
function describeApiFailure(r) {
  if (r.status === 0) return "Could not reach the server function (/api/auth). It may not be deployed yet.";
  if (r.status === 401) return "Your login has expired — please log out and log in again.";
  if (r.status === 403) return "Only admins can use this.";
  if (r.status === 503) return "The server function is not fully set up (check the service key in Vercel).";
  return "Something went wrong (" + r.status + "). " + ((r.body && r.body.detail) || "");
}

function AuthAccountsSheet(props) {
  var [loading, setLoading] = useState(true);
  var [token, setToken] = useState(null);
  var [report, setReport] = useState(null);
  var [error, setError] = useState("");
  var [busy, setBusy] = useState(false);
  var [result, setResult] = useState(null);

  async function load(silent) {
    if (!silent) setLoading(true);
    setError("");
    try {
      var cur = await supabase.auth.getSession();
      var t = cur.data && cur.data.session ? cur.data.session.access_token : null;
      setToken(t);
      if (t) {
        var r = await callAuthApi({ action: "status" }, t);
        if (r.ok) setReport(r.body); else setError(describeApiFailure(r));
      }
    } catch (e) { setError("Could not check: " + (e.message || e)); }
    setLoading(false);
  }
  useEffect(function() { load(false); }, []);

  async function createMissing() {
    setBusy(true); setResult(null);
    var r = await callAuthApi({ action: "sync-all" }, token);
    if (r.ok) setResult(r.body); else setError(describeApiFailure(r));
    await load(true);
    setBusy(false);
  }

  var missing = report ? report.missing : [];
  var allDone = report && missing.length === 0 && report.shared_admin_ready !== false;
  return (
    <div className="overlay" onClick={props.onClose}>
      <div className="sheet" onClick={function(e){e.stopPropagation();}}>
        <div className="sheet-head">
          <div><div className="sheet-title">🔐 Login accounts</div><div className="sheet-sub">Secure sign-in for residents</div></div>
          <button className="close-btn" onClick={props.onClose}>✕</button>
        </div>
        <div className="sheet-body">
          <div style={{fontSize:12,color:"var(--muted)",marginBottom:12,lineHeight:1.5}}>
            Each person's account is created automatically the first time they log in. Use this to create the rest in one go. Existing accounts are never changed.
          </div>
          {loading && <div style={{textAlign:"center",padding:"20px 0",color:"var(--muted)"}}>Checking…</div>}
          {!loading && !token && (
            <div style={{background:"#FFF9E6",border:"1.5px solid #D4A853",borderRadius:10,padding:"10px 12px",fontSize:12,color:"#7A5C00",lineHeight:1.5}}>
              This device is using the older sign-in, so this panel can't talk to the server. Log out, log in again, then reopen it. If it still shows this, the server function may not be set up yet.
            </div>
          )}
          {!loading && error && <div style={{background:"#FDEDEC",borderRadius:10,padding:"10px 12px",fontSize:12,color:"var(--red)",marginBottom:10}}>{error}</div>}
          {!loading && report && (<>
            <div style={{background:"var(--bg)",borderRadius:12,padding:"14px",textAlign:"center",marginBottom:12}}>
              <div style={{fontSize:26,fontWeight:700}}>{report.ready} of {report.total}</div>
              <div style={{fontSize:12,color:"var(--muted)"}}>residents have a secure login account</div>
              <div style={{fontSize:12,marginTop:6}}>Shared admin login: {report.shared_admin_ready === null ? "—" : report.shared_admin_ready ? "✅ ready" : "⏳ not created yet"}</div>
            </div>
            {missing.length > 0 && (
              <div style={{marginBottom:12}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)",marginBottom:6}}>Not ready yet</div>
                {missing.map(function(m, i) {
                  return <div key={i} style={{fontSize:13,padding:"6px 0",borderBottom:"1px solid var(--border)"}}>
                    Flat {m.flat_id} · {m.name}{m.reason ? <span style={{color:"var(--red)",fontSize:11}}> — {m.reason}</span> : null}
                  </div>;
                })}
              </div>
            )}
            {allDone && <div style={{background:"#E8F5EE",borderRadius:10,padding:"10px 12px",fontSize:13,color:"var(--green)",marginBottom:12}}>✅ Everyone is ready.</div>}
            {result && (
              <div style={{background:"var(--bg)",borderRadius:10,padding:"10px 12px",fontSize:12,marginBottom:12}}>
                <div style={{fontWeight:700}}>Created {result.created} account{result.created === 1 ? "" : "s"}.</div>
                {(result.failed || []).map(function(f, i) {
                  return <div key={i} style={{color:"var(--red)",marginTop:4}}>Flat {f.flat_id} · {f.name} — {f.reason}</div>;
                })}
              </div>
            )}
            <button className="btn btn-success" onClick={createMissing} disabled={busy || allDone}>{busy ? "Working…" : "Create missing accounts"}</button>
          </>)}
          <button className="btn btn-secondary mt10" onClick={props.onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// ── "Install this app" button (Android Chrome offers installation itself; iPhone needs two manual taps) ──
function InstallAppButton() {
  var [evt, setEvt] = useState(null);
  var [installed, setInstalled] = useState(false);
  var [help, setHelp] = useState(false);
  useEffect(function() {
    function onPrompt(e) { e.preventDefault(); setEvt(e); }
    function onInstalled() { setInstalled(true); setEvt(null); }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return function() { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  var ios = /iPhone|iPad|iPod/i.test((navigator && navigator.userAgent) || "");
  if (standalone || installed || (!evt && !ios)) return null;   // already installed, or this browser can't install it
  async function install() {
    if (evt) { evt.prompt(); try { await evt.userChoice; } catch (e) {} setEvt(null); }
    else setHelp(true);
  }
  return (
    <div style={{marginTop:16,textAlign:"center"}}>
      <button type="button" onClick={install} style={{background:"transparent",border:"1.5px solid rgba(212,168,83,.7)",color:"#D4A853",borderRadius:10,padding:"9px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>📲 Install this app on your phone</button>
      {help && <div style={{marginTop:10,fontSize:12,color:"rgba(255,255,255,.7)",lineHeight:1.6}}>On iPhone: tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.</div>}
    </div>
  );
}

function LoginScreen(props) {
  var [loginRole, setLoginRole] = useState("");
  var [flatId,    setFlatId]    = useState("");
  var [phone,     setPhone]     = useState("");
  var [password,  setPassword]  = useState("");
  var [showPass,  setShowPass]  = useState(false);
  var [err,       setErr]       = useState("");
  var [busy,      setBusy]      = useState(false);
  var [screen,    setScreen]    = useState("login");
  var [resUsers,  setResUsers]  = useState(null);
  var [regData,   setRegData]   = useState({name:"",phone:"",password:"",confirmPass:"",role:"owner",flatId:""});
  var [regDone,   setRegDone]   = useState(false);

  useEffect(function() {
    if ((loginRole==="owner"||loginRole==="tenant") && flatId) {
      supabase.from("resident_users")
        .select("*").eq("flat_id",flatId).eq("role",loginRole).eq("status","active")
        .then(function(r) {
          if (r.data && r.data.length > 0) {
            setResUsers(r.data);
            if (r.data.length===1) setPhone(r.data[0].phone);
          } else { setResUsers(null); setPhone(""); }
        });
    } else { setResUsers(null); setPhone(""); }
  }, [loginRole, flatId]);

  async function doLogin() {
    setErr(""); setBusy(true);
    if (loginRole==="admin") {
      // Try resident admin group first
      var r = await supabase.from("resident_users").select("*,admin_group(*)").eq("phone",phone).eq("status","active").single();
      if (!r.error && r.data && r.data.admin_group && r.data.admin_group.length>0) {
        var legacyOkA = r.data.password_hash===password;
        var authOkA = await establishAuthSession(phone, password, legacyOkA, "resident");
        if (!legacyOkA && !authOkA) { setErr("Incorrect password"); setBusy(false); return; }
        props.onLogin({user:{id:r.data.id},temp:true,authBacked:authOkA,profile:{role:"admin",name:r.data.name,flat_id:r.data.flat_id,id:r.data.id,is_super_admin:r.data.admin_group[0].is_super_admin}});
        return;
      }
      // Super admin account — credentials stored in DB, changeable
      var sa = await supabase.from("super_admin_credentials").select("*").eq("id",1).single();
      if (sa.error || !sa.data) { setErr("Could not verify admin credentials. Check your connection and try again."); setBusy(false); return; }
      if (phone===sa.data.username) {
        var legacyOkS = password===sa.data.password_hash;
        var authOkS = await establishAuthSession(sa.data.username, password, legacyOkS, "super");
        if (legacyOkS || authOkS) {
          props.onLogin({user:{id:"super-admin"},temp:true,authBacked:authOkS,profile:{role:"admin",name:"Committee Admin (Super Admin)",flat_id:null,id:"super-admin",is_super_admin:true}});
          return;
        }
      }
      setErr("Admin account not found or not authorised"); setBusy(false); return;
    }
    if (!flatId||!loginRole) { setErr("Select role and flat"); setBusy(false); return; }
    if (!phone||!password)   { setErr("Enter phone and password"); setBusy(false); return; }
    var r2 = await supabase.from("resident_users").select("*").eq("flat_id",flatId).eq("phone",phone).eq("status","active").single();
    if (r2.error||!r2.data) { setErr("Account not found. Please register."); setBusy(false); return; }
    var legacyOkR = r2.data.password_hash===password;
    var authOkR = await establishAuthSession(phone, password, legacyOkR, "resident");
    if (!legacyOkR && !authOkR) { setErr("Incorrect password"); setBusy(false); return; }
    props.onLogin({user:{id:r2.data.id},temp:true,authBacked:authOkR,profile:{role:r2.data.role,name:r2.data.name,flat_id:flatId,id:r2.data.id}});
  }

  async function doRegister() {
    setErr("");
    if (!regData.name||!regData.phone||!regData.password||!regData.flatId||!regData.role) { setErr("All fields required"); return; }
    if (regData.password!==regData.confirmPass) { setErr("Passwords don't match"); return; }
    if (regData.password.length<6) { setErr("Password must be at least 6 characters"); return; }
    setBusy(true);
    var chk = await supabase.from("resident_users").select("id").eq("phone",regData.phone).single();
    if (!chk.error) { setErr("Mobile number already registered"); setBusy(false); return; }
    var chk2 = await supabase.from("registration_requests").select("id").eq("phone",regData.phone).eq("status","pending").single();
    if (!chk2.error) { setErr("Registration already pending for this number"); setBusy(false); return; }
    var res = await supabase.from("registration_requests").insert({flat_id:regData.flatId,name:regData.name.trim(),phone:regData.phone.trim(),password_hash:regData.password,role:regData.role});
    if (res.error) { setErr(res.error.message); setBusy(false); return; }
    await supabase.from("notifications").insert({user_id:null,type:"registration_request",title:"New Registration Request",body:regData.name+" (Flat "+regData.flatId+") wants to join as "+regData.role,data:{flat_id:regData.flatId,role:regData.role,phone:regData.phone,name:regData.name}});
    setBusy(false); setRegDone(true);
  }

  if (regDone) return (
    <div className="login-wrap">
      <div className="login-logo">✅</div>
      <div className="login-title">Request Submitted!</div>
      <div className="login-sub">Waiting for approval</div>
      <div className="login-card" style={{textAlign:"center"}}>
        <div style={{fontSize:36,marginBottom:12}}>⏳</div>
        <div style={{fontSize:14,fontWeight:600,marginBottom:8}}>Pending Approval</div>
        <div style={{fontSize:13,color:"var(--muted)",lineHeight:1.7,marginBottom:20}}>Your request has been sent to the Admin{regData.role==="tenant"?" and the Flat Owner":""} for review.</div>
        <button className="btn btn-primary" onClick={function(){setRegDone(false);setScreen("login");setRegData({name:"",phone:"",password:"",confirmPass:"",role:"owner",flatId:""});}}>← Back to Login</button>
      </div>
    </div>
  );

  if (screen==="register") return (
    <div className="login-wrap" style={{paddingTop:28,justifyContent:"flex-start",overflowY:"auto",minHeight:"100vh"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18,width:"100%",maxWidth:400}}>
        <div className="login-logo" style={{width:42,height:42,fontSize:20,flexShrink:0}}>🏛</div>
        <div><div style={{color:"#FFF",fontSize:16,fontWeight:700}}>Antony Pallazo</div><div style={{color:"rgba(255,255,255,.5)",fontSize:11}}>New Resident Registration</div></div>
      </div>
      <div className="login-card" style={{width:"100%",maxWidth:400}}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:4}}>Create Account</div>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:16}}>Submit your details for admin approval</div>
        <div className="form-group"><label className="form-label">Full Name *</label><input className="form-input" placeholder="Your full name" value={regData.name} onChange={function(e){setRegData(function(p){return Object.assign({},p,{name:e.target.value});});}}/></div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <div className="form-group"><label className="form-label">Flat No *</label>
            <select className="form-input" value={regData.flatId} onChange={function(e){setRegData(function(p){return Object.assign({},p,{flatId:e.target.value});});}}>
              <option value="">Select</option>{ALL_FLAT_IDS.map(function(f){return <option key={f} value={f}>{f}</option>;})}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Role *</label>
            <select className="form-input" value={regData.role} onChange={function(e){setRegData(function(p){return Object.assign({},p,{role:e.target.value});});}}>
              <option value="owner">Owner</option><option value="tenant">Tenant</option>
            </select>
          </div>
        </div>
        <div className="form-group"><label className="form-label">Mobile Number * (used as username)</label><input className="form-input" type="tel" placeholder="10-digit mobile" maxLength={10} value={regData.phone} onChange={function(e){setRegData(function(p){return Object.assign({},p,{phone:e.target.value.replace(/\D/g,"")});});}}/></div>
        <div className="form-group"><label className="form-label">Password * (min 6 chars)</label><input className="form-input" type="password" placeholder="Letters + numbers" value={regData.password} onChange={function(e){setRegData(function(p){return Object.assign({},p,{password:e.target.value});});}}/></div>
        <div className="form-group"><label className="form-label">Confirm Password *</label><input className="form-input" type="password" placeholder="Re-enter password" value={regData.confirmPass} onChange={function(e){setRegData(function(p){return Object.assign({},p,{confirmPass:e.target.value});});}}/></div>
        <div style={{background:regData.role==="tenant"?"#FFF9E6":"#EEF4FF",borderRadius:10,padding:"10px 12px",marginBottom:14,fontSize:12,color:regData.role==="tenant"?"#7A5C00":"#1A3A7A"}}>
          {regData.role==="tenant"?"ℹ️ Tenant registration requires approval from the Flat Owner or Admin.":"ℹ️ Owner registration requires approval from Admin."}
        </div>
        {err && <div style={{background:"#FDEDEC",color:"var(--red)",fontSize:12,padding:"8px 12px",borderRadius:8,marginBottom:12}}>⚠️ {err}</div>}
        <button className="btn btn-primary" onClick={doRegister} disabled={busy}>{busy?<span className="spinner"/>:"📤 Submit for Approval"}</button>
        <button className="btn btn-secondary mt10" onClick={function(){setScreen("login");setErr("");}}>← Back to Login</button>
      </div>
      <div style={{height:40}}/>
    </div>
  );

  return (
    <div className="login-wrap">
      <div className="login-logo">🏛</div>
      <div className="login-title">Antony Pallazo</div>
      <div className="login-sub">Apartment Management</div>
      <div className="login-card">
        <div style={{fontSize:15,fontWeight:700,marginBottom:16}}>Welcome back</div>
        <div className="form-group"><label className="form-label">Login As</label>
          <select className="form-input" value={loginRole} onChange={function(e){setLoginRole(e.target.value);setFlatId("");setPhone("");setPassword("");setErr("");}}>
            <option value="">-- Select Role --</option>
            <option value="admin">🔑 Admin / Committee</option>
            <option value="owner">🏠 Resident Owner</option>
            <option value="tenant">👤 Resident Tenant</option>
          </select>
        </div>
        {(loginRole==="owner"||loginRole==="tenant") && (
          <div className="form-group"><label className="form-label">Your Flat</label>
            <select className="form-input" value={flatId} onChange={function(e){setFlatId(e.target.value);setPhone("");setErr("");}}>
              <option value="">-- Select Flat --</option>
              {ALL_FLAT_IDS.map(function(f){return <option key={f} value={f}>Flat {f}</option>;})}
            </select>
          </div>
        )}
        {loginRole && (<>
          <div className="form-group">
            <label className="form-label">{loginRole==="admin"?"Username / Mobile":"Registered Mobile"}</label>
            <input className="form-input" type={loginRole==="admin"?"text":"tel"} placeholder={loginRole==="admin"?"admin or mobile":"Auto-filled if registered"}
              value={phone} readOnly={loginRole!=="admin"&&resUsers&&resUsers.length===1}
              onChange={function(e){if(loginRole==="admin"||!resUsers||resUsers.length!==1)setPhone(e.target.value.trim());setErr("");}}/>
            {(loginRole==="owner"||loginRole==="tenant")&&flatId&&resUsers===null&&(<div style={{fontSize:11,color:"var(--red)",marginTop:4}}>⚠️ No {loginRole} registered for Flat {flatId}</div>)}
          </div>
          <div className="form-group"><label className="form-label">Password</label>
            <div style={{position:"relative"}}>
              <input className="form-input" type={showPass?"text":"password"} placeholder="Enter password"
                value={password} onChange={function(e){setPassword(e.target.value);setErr("");}}
                onKeyDown={function(e){if(e.key==="Enter")doLogin();}} style={{paddingRight:42}}/>
              <button onClick={function(){setShowPass(function(p){return !p;})}} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:15,color:"var(--muted)"}}>{showPass?"🙈":"👁"}</button>
            </div>
          </div>
          {err&&<div style={{background:"#FDEDEC",color:"var(--red)",fontSize:12,padding:"8px 12px",borderRadius:8,marginBottom:12}}>⚠️ {err}</div>}
          <button className="btn btn-primary" onClick={doLogin} disabled={busy||!loginRole}>{busy?<span className="spinner"/>:"🔓 Login"}</button>
          {(loginRole==="owner"||loginRole==="tenant")&&flatId&&resUsers===null&&(
            <button className="btn btn-secondary mt10" onClick={function(){setScreen("register");setRegData(function(p){return Object.assign({},p,{flatId:flatId,role:loginRole});});setErr("");}}>📝 Register New Account</button>
          )}
          
        </>)}
      </div>
      <InstallAppButton/>
      <div style={{color:"rgba(255,255,255,.2)",fontSize:11,marginTop:18,textAlign:"center"}}>Antony Pallazo · Committee Management</div>
    </div>
  );
}


function LoadingScreen(props) {
  var [secs, setSecs] = useState(0);
  useEffect(function(){
    var t = setInterval(function(){ setSecs(function(s){return s+1;}); },1000);
    return function(){ clearInterval(t); };
  },[]);
  return (
    <div className="loading-wrap">
      <div style={{fontSize:44}}>🏛</div>
      <div style={{color:"rgba(255,255,255,.5)",fontSize:13,marginTop:8}}>{props.msg || "Loading…"}</div>
      {props.dots && (
        <div style={{marginTop:16,display:"flex",gap:6}}>
          {[0,1,2].map(function(i){return(
            <div key={i} style={{width:8,height:8,borderRadius:"50%",background:"#D4A853",animation:"pulse 1.2s ease-in-out "+i*0.2+"s infinite"}}/>
          );})}
        </div>
      )}
      {secs >= 6 && props.retry && (
        <div style={{marginTop:20,textAlign:"center"}}>
          <div style={{color:"rgba(255,255,255,.3)",fontSize:12,marginBottom:8}}>Taking longer than usual…</div>
          <button onClick={props.retry} style={{background:"var(--gold)",color:"#FFF",border:"none",borderRadius:10,padding:"10px 24px",fontSize:14,fontWeight:600,cursor:"pointer"}}>
            🔄 Retry
          </button>
        </div>
      )}
    </div>
  );
}

// Helper: get bill for flat in a given month
function getBill(bills, flatId, month) {
  for (var i = 0; i < bills.length; i++) {
    if (bills[i].flat_id === flatId && bills[i].billing_month === month) return bills[i];
  }
  return null;
}

function getStatus(bill) {
  if (!bill) return "paid"; // no bill = treat as paid (data gap), not overdue
  return bill.status;
}

// ── Payment status display helpers (module scope: used by several components) ──
function statusLabel(st) {
  return {paid:"Paid", overdue:"Overdue", due:"Due", partial:"Partially Paid",
          advance_paid:"Advance Paid", not_due_yet:"Not Due Yet", pending:"Not Due Yet"}[st] || st;
}
function statusColor(st) {
  return {paid:"var(--green)", overdue:"var(--red)", due:"#D4A853",
          partial:"#E07B20", advance_paid:"#2563EB", not_due_yet:"var(--muted)",
          pending:"var(--muted)"}[st] || "var(--muted)";
}
function statusBg(st) {
  return {paid:"#E8F5EE", overdue:"#FDEDEC", due:"#FFF9E6",
          partial:"#FEF3E8", advance_paid:"#EFF6FF", not_due_yet:"var(--bg)",
          pending:"var(--bg)"}[st] || "var(--bg)";
}
function statusIcon(st) {
  return {paid:"✅", overdue:"🔴", due:"🟡", partial:"🟠",
          advance_paid:"🔵", not_due_yet:"⚪", pending:"⚪"}[st] || "⚪";
}

export default function App() {
  var [session, setSession] = useState(null);
  var [userProfile, setUserProfile] = useState(null);
  var [appLoading, setAppLoading] = useState(true);
  var [showAdminPass, setShowAdminPass] = useState(false);
  var [showAdminNotif, setShowAdminNotif] = useState(false);
  var [adminNotifs, setAdminNotifs] = useState([]);
  var [approvalInitSec, setApprovalInitSec] = useState("registrations");
  var [dataLoading, setDataLoading] = useState(false);
  var [tab, setTab] = useState("home");
  var [flats,            setFlats]            = useState([]);
  var [monthlySummaries, setMonthlySummaries] = useState([]);
  var [monthBillsData,   setMonthBillsData]   = useState([]);
  var [overdueBills,     setOverdueBills]     = useState([]);
  var [allPayments,      setAllPayments]      = useState([]);
  var [allExpenses,      setAllExpenses]      = useState([]);
  var [notices,          setNotices]          = useState([]);
  var [otherIncome,      setOtherIncome]      = useState([]);
  var [corpusData,       setCorpusData]       = useState([]);
  var [fdData,           setFdData]           = useState([]);
  var [acctSettings,     setAcctSettings]     = useState({});
  var [liveBalance,      setLiveBalance]      = useState(null);
  var [maintenanceSlabs, setMaintenanceSlabs] = useState([]);
  var [ebDetails,        setEbDetails]        = useState([]);
  var [employeeDetails,  setEmployeeDetails]  = useState([]);
  var [aptInfo,          setAptInfo]          = useState({});
  var [pendingCount,     setPendingCount]     = useState(0);
  var [selMonth, setSelMonth] = useState(getCurrentMonth());
  var [selFlat, setSelFlat] = useState(null);
  var [showFlatContacts, setShowFlatContacts] = useState(false);
  var [filter, setFilter] = useState("all");
  var [search, setSearch] = useState("");
  var [toast, setToast] = useState(null);
  var [payModal, setPayModal] = useState(false);
  var [noticePanel, setNoticePanel] = useState(null);
  var [payForm, setPayForm] = useState({amount:"",mode:"Cash",ref:"",payDate:new Date().toISOString().split("T")[0],payType:"current",months:[]});

  // Auto-generate bills for a new month when it doesn't exist yet
  var autoGenBills = useCallback(async function(month) {
    var y = parseInt(month.slice(0,4)), m = parseInt(month.slice(5,7));
    var dueM = m===12?"01":String(m+1).padStart(2,"0");
    var dueY = m===12?y+1:y;
    var dueDate = dueY+"-"+dueM+"-10";
    var today = new Date();
    var curMonth = today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0");
    // Only set arrears if this is a past/current month after 15th
    var isOverdue = (month < curMonth) || (month === curMonth && today.getDate() > DUE_DAY);
    var rows = Object.entries(FLAT_BHK).map(function(e){
      var charge = CHARGES[e[1]];
      return {flat_id:e[0], billing_month:month, total_amount:charge,
              arrears: isOverdue ? charge : 0,
              due_date:dueDate, status:"overdue"};
    });
    await supabase.from("bills").upsert(rows, {onConflict:"flat_id,billing_month", ignoreDuplicates:true});
    console.log("Auto-generated bills for "+month+" (isOverdue:"+isOverdue+")");
  }, []);

  // loadMonthData: fetch bills only for the selected month (30 rows max)
  var loadMonthData = useCallback(async function(month) {
    var today = new Date();
    var curMonth = today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0");
    var isFuture = month > curMonth;
    var isCurrent = month === curMonth;
    var isAfterDue = today.getDate() > DUE_DAY;

    var result = await supabase.from("flat_month_status").select("*").eq("billing_month", month);

    if (!result.data || result.data.length < TOTAL_FLATS) {
      // Some or all flats have no bill for this month (e.g. an early advance payment created just one):
      // generate the missing ones. Existing bills are never overwritten (ignoreDuplicates).
      await autoGenBills(month);
      result = await supabase.from("flat_month_status").select("*").eq("billing_month", month);
      var s = await supabase.from("monthly_summary").select("*").order("billing_month",{ascending:false});
      if (s.data) setMonthlySummaries(s.data);
      // Newly created bills can change who is overdue — refresh the Overdue list too
      var ovNew = await supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month");
      if (ovNew.data) setOverdueBills(ovNew.data);
    } else if (!isFuture) {
      // Bills exist — for current month after 15th, ensure arrears are set
      if (isCurrent && isAfterDue) {
        var needsUpdate = result.data.filter(function(b){
          return b.status==="overdue" && (!b.arrears || b.arrears===0);
        });
        if (needsUpdate.length > 0) {
          await Promise.all(needsUpdate.map(function(b){
            return supabase.from("bills").update({arrears:b.total_amount})
              .eq("flat_id",b.flat_id).eq("billing_month",month);
          }));
          result = await supabase.from("flat_month_status").select("*").eq("billing_month",month);
          // Refresh overdue summary
          var ov = await supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month");
          if (ov.data) setOverdueBills(ov.data);
        }
      }
      // For future months — clear any arrears (should never show as overdue)
    } else if (isFuture) {
      // Fix any future bills wrongly showing arrears
      var wrongBills = result.data.filter(function(b){return (b.arrears||0) > 0 && b.status==="overdue";});
      if (wrongBills.length > 0) {
        await Promise.all(wrongBills.map(function(b){
          return supabase.from("bills").update({arrears:0}).eq("flat_id",b.flat_id).eq("billing_month",month);
        }));
        result = await supabase.from("flat_month_status").select("*").eq("billing_month",month);
      }
    }

    if (result.data) setMonthBillsData(result.data);
  }, [autoGenBills]);

  var loadData = useCallback(async function() {
    setDataLoading(true);
    try {
      // Self-repair: unpaid bills of past months must carry an amount owed, or they vanish from the
      // Overdue tab. Best-effort — does nothing (and never blocks loading) if the function isn't installed.
      try {
        await Promise.race([
          Promise.resolve(supabase.rpc("refresh_overdue_arrears")),
          new Promise(function(resolve) { setTimeout(resolve, 4000); })
        ]);
      } catch (eRepair) { /* function not installed yet */ }
      var results = await Promise.all([
        supabase.from("flats").select("*").order("block").order("flat_no"),                              // 0
        supabase.from("monthly_summary").select("*").order("billing_month",{ascending:false}),           // 1
        supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month"),            // 2
        supabase.from("expenses").select("*").order("expense_date",{ascending:false}).limit(500),        // 3
        supabase.from("notices").select("*").order("posted_at",{ascending:false}),                      // 4
        supabase.from("other_income").select("*").order("received_date",{ascending:false}),             // 5
        supabase.from("corpus_payments").select("*").order("paid_date",{ascending:false}),              // 6
        supabase.from("fixed_deposits").select("*").order("invested_date",{ascending:false}),           // 7
        supabase.from("account_settings").select("*"),                                                   // 8
        supabase.from("payments").select("flat_id,billing_month,amount_paid,mode,reference,payment_date").order("payment_date",{ascending:false}), // 9
      ]);
      // Log which query failed (supabase returns {error} instead of throwing)
      results.forEach(function(r,i){ if (r && r.error) console.error("loadData query #"+i+" failed:", r.error.message); });
      if (results[0].data)  setFlats(results[0].data);
      if (results[1].data)  setMonthlySummaries(results[1].data);
      if (results[2].data)  setOverdueBills(results[2].data);
      if (results[3].data)  setAllExpenses(results[3].data);
      if (results[4].data)  setNotices(results[4].data);
      if (results[5].data)  setOtherIncome(results[5].data);
      if (results[6].data)  setCorpusData(results[6].data);
      if (results[7].data)  setFdData(results[7].data);
      if (results[8].data)  {
        var settings = {};
        results[8].data.forEach(function(row){ settings[row.key]=row.value; });
        setAcctSettings(settings);
      }
      if (results[9].data)  setAllPayments(results[9].data);

      // Pending approvals count
      var pc = await supabase.from("pending_approvals_summary").select("*").single();
      if (pc.data) setPendingCount((pc.data.pending_registrations||0)+(pc.data.pending_payments||0));

      // Info tables
      var [slabs, ebs, emps, info] = await Promise.all([
        supabase.from("maintenance_slabs").select("*").order("start_month"),
        supabase.from("eb_details").select("*").order("block_name"),
        supabase.from("employee_details").select("*").order("name"),
        supabase.from("apartment_info").select("*"),
      ]);
      if (slabs.data) setMaintenanceSlabs(slabs.data);
      if (ebs.data)   setEbDetails(ebs.data);
      if (emps.data)  setEmployeeDetails(emps.data);
      if (info.data)  { var ai={}; info.data.forEach(function(r){ai[r.key]=r.value;}); setAptInfo(ai); }

      // Live balance — separate so failure doesn't block everything
      try {
        var lb = await supabase.from("live_bank_balance").select("*").single();
        if (lb.data) setLiveBalance(lb.data);
      } catch(e2) { console.log("live_bank_balance not ready"); }

    } catch(e) { console.error("loadData error:",e); }
    setDataLoading(false);
  }, []);

  async function loadUserProfile(uid) {
    var result = await supabase.from("users").select("*").eq("id",uid).single();
    setUserProfile(result.data);
    setAppLoading(false);
  }

  useEffect(function() {
    var cancelled = false;
    (async function() {
      var saved = localStorage.getItem("pallazo_temp_session");
      if (saved) {
        try {
          var parsed = JSON.parse(saved);
          if (parsed.authBacked) {
            // This login was backed by a real Auth session — if that has expired, ask for a fresh login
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
          loadData(); // ← call directly, don't rely on the [session] effect
          return;
        } catch(e) { localStorage.removeItem("pallazo_temp_session"); }
      }
      // No app login: drop any orphaned Auth session so the two never disagree
      try {
        var orphan = await supabase.auth.getSession();
        if (orphan.data && orphan.data.session) await endAuthSession();
      } catch(e) {}
      if (!cancelled) setAppLoading(false);
    })();
    return function() { cancelled = true; };
  }, [loadData]);

  // If a real Auth session ends on its own (expired / revoked), return to the login screen
  useEffect(function() {
    var sub = supabase.auth.onAuthStateChange(function(event) {
      if (event !== "SIGNED_OUT") return;
      var saved = localStorage.getItem("pallazo_temp_session");
      if (!saved) return;
      try { if (!JSON.parse(saved).authBacked) return; } catch(e) { return; }
      localStorage.removeItem("pallazo_temp_session");
      setSession(null); setUserProfile(null);
    });
    return function() { sub.data.subscription.unsubscribe(); };
  }, []);

  useEffect(function() {
    // Only trigger for real Supabase sessions (not temp PIN sessions)
    if (session && !session.temp) loadData();
  }, [session, loadData]);

  // When selMonth changes, load that month's flat bills (30 rows)
  useEffect(function() {
    if (session && flats.length > 0) loadMonthData(selMonth);
  }, [selMonth, session, flats.length, loadMonthData]);

  // Safety timeout — if data doesn't load in 8 seconds, retry once
  useEffect(function() {
    if (!session) return;
    var timer = setTimeout(function() {
      if (flats.length === 0 && !appLoading) {
        console.log("Data load timeout — retrying...");
        loadData();
      }
    }, 8000);
    return function() { clearTimeout(timer); };
  }, [session, flats.length, appLoading, loadData]);

  function showToast(msg) { setToast(msg); setTimeout(function(){ setToast(null); }, 2800); }

  async function handleLogout() {
    localStorage.removeItem("pallazo_temp_session");
    await endAuthSession();
    setSession(null); setUserProfile(null);
    showToast("Logged out");
  }

  async function handlePayment() {
    var flat = selFlat;
    var payDate = payForm.payDate || new Date().toISOString().split("T")[0];
    var charge = flat.monthly_charge;

    if (payForm.payType === "current") {
      var amt = parseInt(payForm.amount, 10);
      if (!amt || amt <= 0) { showToast("⚠️ Enter a valid amount"); return; }
      if (!payDate) { showToast("⚠️ Enter the payment received date"); return; }
      // Duplicate check
      var dupChk = await supabase.from("payments").select("id").eq("flat_id",flat.id).eq("billing_month",selMonth).single();
      if (!dupChk.error && dupChk.data) {
        showToast("⚠️ Payment already exists for "+monthLabel(selMonth));
        return;
      }
      var r = await supabase.from("payments").insert({
        flat_id:flat.id, billing_month:selMonth, amount_paid:amt,
        mode:payForm.mode, reference:payForm.ref||null, payment_date:payDate
      });
      if (r.error) { showToast("❌ "+r.error.message); return; }
      // Variance logic — partial or excess payment handling
      var variance = amt - charge;
      var billStatus = amt >= charge ? "paid" : "overdue";
      var billArrears = amt >= charge ? 0 : charge - amt;
      // Use UPSERT — creates bill if it doesn't exist (e.g. future/advance month)
      var y2 = parseInt(selMonth.slice(0,4)), m2 = parseInt(selMonth.slice(5,7));
      var dueM2 = m2===12?"01":String(m2+1).padStart(2,"0");
      var dueY2 = m2===12?y2+1:y2;
      await supabase.from("bills").upsert({
        flat_id:flat.id, billing_month:selMonth,
        total_amount:charge, due_date:dueY2+"-"+dueM2+"-10",
        status:billStatus, arrears:billArrears, amount_paid:amt, variance:variance
      }, {onConflict:"flat_id,billing_month"});
      // Show variance toast
      if(variance < 0){
        showToast("✅ Payment saved — ⚠️ Shortfall of ₹"+Math.abs(variance).toLocaleString("en-IN")+" remains overdue");
      } else if(variance > 0){
        showToast("✅ Payment saved — ↑ Excess of ₹"+variance.toLocaleString("en-IN")+" recorded");
      } else {
        showToast("✅ Payment saved for "+monthLabel(selMonth));
      }
      // Offer WhatsApp receipt
      var ownerPhone = flat.owner_phone||"";
      var ai = aptInfo||{};
      var receiptMsg = [
        "🏛 Antony Pallazo — Payment Confirmation",
        "",
        "Flat: "+flat.flat_no+" ("+flat.bhk_type+")",
        "Month: "+monthLabel(selMonth),
        "Amount: ₹"+amt.toLocaleString("en-IN"),
        "Mode: "+payForm.mode,
        "Date: "+payDate,
        payForm.ref?"Ref: "+payForm.ref:"",
        "",
        "✅ Payment recorded successfully.",
        "Thank you! — Antony Pallazo Association"
      ].filter(Boolean).join("\n");
      if(ownerPhone) {
        if(window.confirm("Send payment receipt via WhatsApp to "+ownerPhone+"?")) {
          window.open("https://wa.me/91"+ownerPhone+"?text="+encodeURIComponent(receiptMsg),"_blank");
        }
      }

    } else {
      // Advance payment — multiple months
      if (!payForm.months || payForm.months.length === 0) {
        showToast("⚠️ Select at least one month"); return;
      }
      if (!payDate) { showToast("⚠️ Enter the payment received date"); return; }
      var inserts = payForm.months.map(function(bm) {
        return { flat_id:flat.id, billing_month:bm, amount_paid:charge,
                 mode:payForm.mode, reference:payForm.ref||null, payment_date:payDate };
      });
      var r2 = await supabase.from("payments").insert(inserts);
      if (r2.error) { showToast("❌ "+r2.error.message); return; }
      for (var i = 0; i < payForm.months.length; i++) {
        var bm = payForm.months[i];
        var y = parseInt(bm.slice(0,4)), m = parseInt(bm.slice(5,7));
        var dueM = m===12?"01":String(m+1).padStart(2,"0");
        var dueY = m===12?y+1:y;
        await supabase.from("bills").upsert(
          { flat_id:flat.id, billing_month:bm, total_amount:charge, arrears:0,
            due_date:dueY+"-"+dueM+"-10", status:"paid", amount_paid:charge, variance:0 },
          { onConflict:"flat_id,billing_month" }
        );
      }
      showToast("✅ Advance payment saved for "+payForm.months.length+" month(s)!");
    }

    await loadData();
    await loadMonthData(selMonth);
    setPayModal(false);
    setPayForm({amount:"",mode:"Cash",ref:"",payDate:new Date().toISOString().split("T")[0],payType:"current",months:[]});
  }

  // Render guards
  if (appLoading) return <LoadingScreen msg="Loading Antony Pallazo…"/>;
  if (!session) return <LoginScreen onLogin={function(s) {
    if (s.temp) { localStorage.setItem("pallazo_temp_session", JSON.stringify(s)); setUserProfile(s.profile); }
    else loadUserProfile(s.user.id);
    setSession(s);
    // Admin temp sessions skip the [session] effect, so start loading now
    // instead of waiting for the 8-second safety timer.
    if (s.temp && s.profile && s.profile.role === "admin") loadData();
  }}/>;

  // ── Resident portal (owner/tenant) ────────────────────────────
  if (userProfile && (userProfile.role==="owner"||userProfile.role==="tenant")) {
    return <ResidentPortal
      profile={userProfile}
      sharedProps={null}
      onLogout={function(){
        localStorage.removeItem("pallazo_temp_session");
        endAuthSession();
        setSession(null); setUserProfile(null);
      }}/>;
  }

  if (dataLoading || flats.length === 0) return <LoadingScreen msg="Loading apartment data…" dots retry={function(){ loadData(); }}/>;

  // ── Monthly summary from view (never hits row limits) ─────────
  var mSummary = monthlySummaries.find(function(s){ return s.billing_month === selMonth; }) || {};
  var collected  = mSummary.collected  || 0;
  var totalDues  = mSummary.dues       || 0;
  var expected   = mSummary.expected   || flats.reduce(function(s,f){return s+f.monthly_charge;},0);
  var paidCnt    = mSummary.paid_count   || 0;
  var overdCnt   = mSummary.overdue_count || 0;
  // Partial = overdue bills that have some payment (arrears < total_amount)
  var partCnt    = monthBillsData.filter(function(b){
    return b.status==="overdue" && b.arrears>0 && b.arrears<b.total_amount;
  }).length;
  var collPct    = expected > 0 ? Math.round((collected/expected)*100) : 0;

  // ── Month bills: 30 rows from flat_month_status view ─────────
  var monthBills = monthBillsData; // already filtered by selMonth in DB query
  var monthExp   = allExpenses.filter(function(e){
    // Check billing_month first, fall back to expense_date month
    var bm = e.billing_month || (e.expense_date ? e.expense_date.slice(0,7) : null);
    return bm === selMonth;
  });
  var monthlyExp = monthExp.reduce(function(s,e){return s+e.amount;},0);
  var totalExp   = allExpenses.reduce(function(s,e){return s+e.amount;},0);

  function getBillForFlat(flatId) {
    return monthBills.find(function(b){ return b.flat_id === flatId; }) || null;
  }
  function getStatusForFlat(flatId) {
    var today = new Date();
    var curMonth = today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0");
    var b = getBillForFlat(flatId);

    // ── FUTURE MONTHS ──────────────────────────────
    if (selMonth > curMonth) {
      if (b && b.status === "paid") return "advance_paid";
      return "not_due_yet";
    }

    // ── CURRENT & PAST MONTHS ──────────────────────
    if (b) {
      if (b.status === "paid") return "paid";
      // Partially paid: has arrears but also has some payment (arrears < total)
      if (b.arrears > 0 && b.arrears < b.total_amount) return "partial";
    }

    // Current month — check if still within due date
    if (selMonth === curMonth && today.getDate() <= DUE_DAY) return "due";

    // Past month or current month after 10th — overdue
    return "overdue";
  }

  // ── Overdue: from overdue_summary view (only overdue rows) ────
  var overdueByFlat = {};
  overdueBills.forEach(function(b) {
    if (!overdueByFlat[b.flat_id]) overdueByFlat[b.flat_id] = [];
    overdueByFlat[b.flat_id].push({ month: b.billing_month, amount: b.arrears });
  });

  var totalOverdueAmt = overdueBills.reduce(function(s,b){ return s+(b.arrears||0); }, 0);

  var overdueByYear = {};
  overdueBills.forEach(function(b) {
    var yr = b.billing_month.slice(0,4);
    if (!overdueByYear[yr]) overdueByYear[yr] = { total:0, flats:{} };
    overdueByYear[yr].total += (b.arrears||0);
    if (!overdueByYear[yr].flats[b.flat_id]) overdueByYear[yr].flats[b.flat_id] = 0;
    overdueByYear[yr].flats[b.flat_id] += (b.arrears||0);
  });

  var filteredFlats = flats.filter(function(f) {
    var st = getStatusForFlat(f.id);
    var okF = filter==="all"||filter===st||(filter==="3bhk"&&f.bhk_type==="3BHK")||(filter==="2bhk"&&f.bhk_type==="2BHK")||(filter==="1bhk"&&f.bhk_type==="1BHK");
    var okS = !search||f.flat_no.toLowerCase().includes(search.toLowerCase())||f.block.toLowerCase().includes(search.toLowerCase());
    return okF && okS;
  });

  // Use live calculated balance (updates instantly when payments/expenses added)
  var lb = liveBalance || {};
  var bankBal    = parseFloat(lb.net_bank_balance   || acctSettings.net_bank_balance   || 0);
  var activeFD   = parseFloat(lb.active_fd_amount   || acctSettings.active_fd_amount   || 0);
  var totalMaint = parseFloat(lb.total_maintenance  || acctSettings.total_maintenance  || 0);
  var totalCorpus= parseFloat(lb.total_corpus       || acctSettings.total_corpus       || 0);
  var totalOtherInc=parseFloat(lb.total_other_income|| acctSettings.total_other_income || 0);
  var fdMatured  = parseFloat(lb.total_fd_matured   || acctSettings.total_fd_matured   || 0);
  var totalExpAmt= parseFloat(lb.total_expenses     || acctSettings.total_expenses     || 0);
  var openingBal = parseFloat(lb.opening_balance    || acctSettings.opening_balance    || 0);
  var totalIncome= openingBal + totalMaint + totalCorpus + totalOtherInc + fdMatured;

  var sharedProps = {
    flats, monthlySummaries, monthBillsData, overdueBills, allPayments, allExpenses,
    notices, showToast, setTab, userProfile, selMonth, setSelMonth,
    getBillForFlat, getStatusForFlat,
    monthBills, monthExp, collected, totalDues, expected, paidCnt, overdCnt, partCnt,
    monthlyExp, totalExp, collPct, overdueByFlat, overdueByYear, totalOverdueAmt,
    otherIncome, corpusData, fdData, acctSettings,
    bankBal, activeFD, totalMaint, totalCorpus, totalOtherInc, fdMatured,
    totalExpAmt, totalIncome, filteredFlats, filter, setFilter, search, setSearch,
    selFlat: selFlat, setSelFlat: setSelFlat,
    loadMonthData: loadMonthData, setMonthlySummaries: setMonthlySummaries,
    maintenanceSlabs, ebDetails, employeeDetails, aptInfo,
    setMaintenanceSlabs, setEbDetails, setEmployeeDetails, setAptInfo,
    pendingCount
  };

  return (
    <div className="app">
      <header className="header">
        <div className="hdr-logo">
          <div className="hdr-icon">🏛</div>
          <div>
            <div className="hdr-name">Antony Pallazo</div>
            <div className="hdr-sub">{userProfile?.role==="admin"?"Admin":userProfile?.name} · {monthLabel(selMonth)}</div>
          </div>
        </div>
        <div className="hdr-btns">
          <button className="icon-btn" onClick={function(){setShowAdminPass(true);}} title="Change Password">🔒</button>
          <button className="icon-btn" style={{position:"relative"}} onClick={function(){setShowAdminNotif(true);}} title="Notifications">
            🔔
            {pendingCount>0&&<span style={{position:"absolute",top:2,right:2,background:"var(--red)",color:"#FFF",borderRadius:99,fontSize:9,fontWeight:700,padding:"1px 4px",minWidth:14,textAlign:"center"}}>{pendingCount}</span>}
          </button>
          <button className="icon-btn" onClick={handleLogout} title="Logout">🚪</button>
        </div>
      </header>

      <div className="content">
        <div style={{display:tab==="home"?"block":"none"}}><HomeTab {...sharedProps}/></div>
        <div style={{display:tab==="flats"?"block":"none"}}><FlatsTab {...sharedProps}/></div>
        <div style={{display:tab==="overdue"?"block":"none"}}><OverdueTab {...sharedProps} reload={loadData}/></div>
        <div style={{display:tab==="income"?"block":"none"}}><IncomeTab {...sharedProps} reload={loadData}/></div>
        <div style={{display:tab==="expenses"?"block":"none"}}><ExpensesTab {...sharedProps} reload={loadData}/></div>
        <div style={{display:tab==="reports"?"block":"none"}}><ReportsTab {...sharedProps} canEmail={true}/></div>
        <div style={{display:tab==="info"?"block":"none"}}><InfoTab {...sharedProps} reload={loadData}/></div>
        <div style={{display:tab==="approvals"?"block":"none"}}><ApprovalsTab {...sharedProps} reload={loadData} initSec={approvalInitSec}/></div>
        <div style={{display:tab==="notices"?"block":"none"}}><NoticesTab notices={notices} showToast={showToast} reload={loadData}/></div>
        <div style={{display:tab==="advance"?"block":"none"}}><AdvancePaymentDashboard flats={flats} allPayments={allPayments}/></div>
      </div>

      <nav className="tabbar" style={{overflowX:"auto",justifyContent:"flex-start"}}>
        {[{id:"home",icon:"🏠",label:"Home"},{id:"approvals",icon:"✅",label:"Approvals",badge:true},{id:"flats",icon:"🏢",label:"Flats"},{id:"overdue",icon:"🚨",label:"Overdue"},{id:"income",icon:"💰",label:"Income"},{id:"expenses",icon:"💳",label:"Expenses"},{id:"reports",icon:"📊",label:"Reports"},{id:"info",icon:"ℹ️",label:"Info"},{id:"notices",icon:"📢",label:"Notices"},{id:"advance",icon:"📅",label:"Advance"}].map(function(t){
          return (
            <button key={t.id} className={"tab-item"+(tab===t.id?" active":"")} onClick={function(){setTab(t.id);}} style={{position:"relative",minWidth:64,flexShrink:0}}>
              <span className="tab-icon">{t.icon}</span>{t.label}
              {t.badge && sharedProps.pendingCount>0 && (
                <span style={{position:"absolute",top:6,right:4,background:"var(--red)",color:"#FFF",borderRadius:99,fontSize:9,fontWeight:700,padding:"1px 5px",minWidth:16,textAlign:"center"}}>{sharedProps.pendingCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {selFlat && (
        <div className="overlay" onClick={function(){setSelFlat(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div>
                <div className="sheet-title">Flat {selFlat.flat_no}</div>
                <div className="sheet-sub">{selFlat.bhk_type} · Block {selFlat.block} · {selFlat.occupancy==="owner"?"Owner":"Rented"}</div>
              </div>
              <button className="close-btn" onClick={function(){setSelFlat(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div className="amt-block">
                <div className="ab-label">Total Outstanding (All Time)</div>
                <div className="ab-value">{fmtRupee(totalOverdueAmt && overdueByFlat[selFlat.id] ? overdueByFlat[selFlat.id].reduce(function(s,x){return s+x.amount;},0) : 0)}</div>
                <div className="ab-detail">{monthLabel(selMonth)} · {statusIcon(getStatusForFlat(selFlat.id))} {statusLabel(getStatusForFlat(selFlat.id))}</div>
              </div>
              <div className="card mb14">
                {[["Flat",selFlat.flat_no],["Type",selFlat.bhk_type],["Block",selFlat.block],["Monthly Charge",fmtRupee(selFlat.monthly_charge)]].map(function(row){
                  return (<div key={row[0]} className="info-row"><span className="ir-label">{row[0]}</span><span className="ir-value">{row[1]}</span></div>);
                })}
                <div className="info-row">
                  <span className="ir-label">Occupancy</span>
                  <select className="ir-value" style={{border:"none",background:"transparent",fontWeight:600,cursor:"pointer",color:"var(--text)",textAlign:"right"}}
                    value={selFlat.occupancy||"owner"}
                    onChange={async function(e){
                      var val=e.target.value;
                      await supabase.from("flats").update({occupancy:val}).eq("id",selFlat.id);
                      setFlats(function(prev){return prev.map(function(f){return f.id===selFlat.id?Object.assign({},f,{occupancy:val}):f;});});
                      setSelFlat(function(p){return Object.assign({},p,{occupancy:val});});
                      showToast("✅ Occupancy updated");
                    }}>
                    <option value="owner">Owner Occupied</option>
                    <option value="rented">Rented / Tenant</option>
                    <option value="vacant">Vacant</option>
                  </select>
                </div>
                {/* Owner/Tenant contact — collapsible */}
                <div style={{borderTop:"1px solid var(--border)",marginTop:8,paddingTop:8}}>
                  <button onClick={function(){setShowFlatContacts(function(p){return !p;});}}
                    style={{background:"none",border:"none",cursor:"pointer",fontSize:12,color:"var(--muted)",fontWeight:600,width:"100%",textAlign:"left",padding:"2px 0",display:"flex",justifyContent:"space-between"}}>
                    <span>👤 Contact Details</span>
                    <span>{showFlatContacts?"▲":"▼"}</span>
                  </button>
                  {showFlatContacts && (
                    <>
                      <div style={{margin:"8px 0 4px",fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)"}}>Owner</div>
                      {[["owner_name","Name","e.g. John Doe"],["owner_phone","Phone","10-digit mobile"],["owner_email","Email","email@example.com"]].map(function(fld){
                        return <div key={fld[0]} className="info-row" style={{alignItems:"center"}}>
                          <span className="ir-label">{fld[1]}</span>
                          <input style={{border:"none",background:"transparent",fontWeight:600,color:"var(--text)",textAlign:"right",width:"55%",outline:"none",fontSize:13}}
                            placeholder={fld[2]} defaultValue={selFlat[fld[0]]||""}
                            onBlur={async function(e){
                              var val=e.target.value.trim();
                              if(val===(selFlat[fld[0]]||"")) return;
                              var upd={}; upd[fld[0]]=val||null;
                              await supabase.from("flats").update(upd).eq("id",selFlat.id);
                              setFlats(function(prev){return prev.map(function(f){return f.id===selFlat.id?Object.assign({},f,upd):f;});});
                              setSelFlat(function(p){return Object.assign({},p,upd);});
                              showToast("✅ "+fld[1]+" saved");
                            }}/></div>;
                      })}
                      <div style={{margin:"8px 0 4px",fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)"}}>Tenant</div>
                      {[["tenant_name","Name","e.g. Jane Doe"],["tenant_phone","Phone","10-digit mobile"]].map(function(fld){
                        return <div key={fld[0]} className="info-row" style={{alignItems:"center"}}>
                          <span className="ir-label">{fld[1]}</span>
                          <input style={{border:"none",background:"transparent",fontWeight:600,color:"var(--text)",textAlign:"right",width:"55%",outline:"none",fontSize:13}}
                            placeholder={fld[2]} defaultValue={selFlat[fld[0]]||""}
                            onBlur={async function(e){
                              var val=e.target.value.trim();
                              if(val===(selFlat[fld[0]]||"")) return;
                              var upd={}; upd[fld[0]]=val||null;
                              await supabase.from("flats").update(upd).eq("id",selFlat.id);
                              setFlats(function(prev){return prev.map(function(f){return f.id===selFlat.id?Object.assign({},f,upd):f;});});
                              setSelFlat(function(p){return Object.assign({},p,upd);});
                              showToast("✅ "+fld[1]+" saved");
                            }}/></div>;
                      })}
                    </>
                  )}
                </div>
              </div>
              {overdueByFlat[selFlat.id] && overdueByFlat[selFlat.id].length > 0 && (
                <>
                  <div className="sec-title" style={{marginBottom:8}}>Overdue Breakdown</div>
                  <div className="card mb14">
                    {overdueByFlat[selFlat.id].sort(function(a,b){return a.month.localeCompare(b.month);}).map(function(m){
                      return (<div key={m.month} className="info-row"><span className="ir-label">{monthLabel(m.month)}</span><span className="ir-value" style={{color:"var(--red)"}}>{fmtRupee(m.amount)}</span></div>);
                    })}
                  </div>
                </>
              )}
              <div className="btn-grid">
                <button className="btn btn-primary" onClick={function(){setPayModal(true);}}>💸 Record Payment</button>

                {(getStatusForFlat(selFlat.id) === "paid" || getStatusForFlat(selFlat.id) === "advance_paid") ? (
                  <>
                  {/* Already paid — show Revert and Edit options */}
                  <button className="btn btn-secondary" style={{borderColor:"var(--red)",color:"var(--red)"}}
                    onClick={async function(){
                      if (!window.confirm("Revert Flat "+selFlat.flat_no+" to UNPAID for "+monthLabel(selMonth)+"?\n\nThis will:\n• Mark bill as overdue\n• Delete the payment record for this month")) return;
                      await supabase.from("bills")
                        .update({status:"overdue", arrears:selFlat.monthly_charge})
                        .eq("flat_id",selFlat.id).eq("billing_month",selMonth);
                      await supabase.from("payments")
                        .delete()
                        .eq("flat_id",selFlat.id).eq("billing_month",selMonth);
                      showToast("↩️ Flat "+selFlat.flat_no+" reverted to unpaid for "+monthLabel(selMonth));
                      setSelFlat(null);
                      await loadMonthData(selMonth);
                      await loadData();
                    }}>↩️ Revert Unpaid</button>
                  <button className="btn btn-secondary" style={{borderColor:"var(--gold)",color:"var(--gold)"}}
                    onClick={async function(){
                      var {data:existPay} = await supabase.from("payments").select("*")
                        .eq("flat_id",selFlat.id).eq("billing_month",selMonth).single();
                      if(!existPay){ showToast("No payment record found"); return; }
                      var newAmt = window.prompt("Edit payment amount for "+selFlat.flat_no+" "+monthLabel(selMonth)+":\nCurrent: ₹"+existPay.amount_paid, existPay.amount_paid);
                      if(!newAmt) return;
                      var amt = parseInt(newAmt);
                      if(isNaN(amt)||amt<=0){ showToast("Invalid amount"); return; }
                      await supabase.from("payments").update({amount_paid:amt}).eq("id",existPay.id);
                      var vari = amt - selFlat.monthly_charge;
                      if(amt >= selFlat.monthly_charge){
                        await supabase.from("bills").update({status:"paid",arrears:0,amount_paid:amt,variance:vari})
                          .eq("flat_id",selFlat.id).eq("billing_month",selMonth);
                      } else {
                        await supabase.from("bills").update({status:"overdue",arrears:selFlat.monthly_charge-amt,amount_paid:amt,variance:vari})
                          .eq("flat_id",selFlat.id).eq("billing_month",selMonth);
                      }
                      showToast("✅ Updated to ₹"+amt+(vari<0?" — Shortfall ₹"+Math.abs(vari):vari>0?" — Excess ₹"+vari:""));
                      await loadMonthData(selMonth);
                      await loadData();
                    }}>✏️ Edit Amount</button>
                  </>
                ) : (
                  /* Not paid — show Mark Paid */
                  <button className="btn btn-success" onClick={function(){
                    setPayForm({
                      amount:String(selFlat.monthly_charge),
                      mode:"Cash",
                      ref:"",
                      payDate:new Date().toISOString().split("T")[0],
                      payType:"current",
                      months:[]
                    });
                    setPayModal(true);
                  }}>✓ Mark Paid</button>
                )}

                <button className="btn btn-secondary" onClick={function(){
                  var phone = selFlat.owner_phone||"";
                  var ai = aptInfo||{};
                  var overdueMonths = (overdueByFlat||{})[selFlat.id]||[];
                  if(overdueMonths.length===0){ showToast("No overdue months for this flat"); return; }
                  var monthList = overdueMonths.map(function(m){return "• "+monthLabel(m.month)+" — ₹"+m.amount.toLocaleString("en-IN");}).join("\n");
                  var total = overdueMonths.reduce(function(s,m){return s+m.amount;},0);
                  var msg = ["Dear Flat "+selFlat.flat_no+" Owner,","","Friendly reminder from Antony Pallazo Apartment Association.","","📌 Outstanding Maintenance Dues:",monthList,"Total Due: ₹"+total.toLocaleString("en-IN"),"","🏦 Bank: "+(ai.bank_name||"ICICI BANK LTD")+", Acc: "+(ai.acc_no||"270201000458"),"UPI: "+(ai.upi_id||"pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"),"","Please pay at the earliest. Thank you! 🙏"].join("\n");
                  if(!phone){ alert("No owner phone saved for this flat.\nMessage:\n\n"+msg); return; }
                  window.open("https://wa.me/91"+phone+"?text="+encodeURIComponent(msg),"_blank");
                }}>📱 WA Reminder</button>
                <button className="btn btn-secondary" onClick={async function(){
                  var fy = window.prompt("Financial Year (e.g. 2025-2026):",new Date().getFullYear()-1+"-"+new Date().getFullYear());
                  if(!fy) return;
                  var fp=fy.split("-");
                  var {data:pays}=await supabase.from("payments").select("*").eq("flat_id",selFlat.id).gte("billing_month",fp[0]+"-04").lte("billing_month",fp[1]+"-03").order("billing_month");
                  var total=(pays||[]).reduce(function(s,p){return s+p.amount_paid;},0);
                  var ai=aptInfo||{};
                  var rows=(pays||[]).map(function(p){return "<tr><td>"+monthLabel(p.billing_month)+"</td><td>"+p.payment_date+"</td><td>"+p.mode+"</td><td style='text-align:right'>₹"+p.amount_paid.toLocaleString("en-IN")+"</td></tr>";}).join("");
                  var html='<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Certificate</title><style>body{font-family:Arial,sans-serif;max-width:600px;margin:40px auto;padding:20px}.header{text-align:center;border-bottom:3px solid #1A1410;padding-bottom:16px;margin-bottom:24px}h1{margin:0;font-size:20px;color:#1A1410}h2{margin:4px 0 0;font-size:13px;font-weight:normal;color:#666}.cert{background:#F8F6F0;border:2px solid #1A1410;border-radius:8px;padding:20px;margin:20px 0;text-align:center;line-height:2}.bold{font-weight:bold;font-size:18px}table{width:100%;border-collapse:collapse;margin:16px 0}th{background:#1A1410;color:#FFF;padding:8px;text-align:left}td{padding:8px;border-bottom:1px solid #eee}.total{background:#F8F6F0;font-weight:bold}.footer{text-align:center;margin-top:24px;color:#999;font-size:11px;border-top:1px solid #eee;padding-top:16px}</style></head><body><div class="header"><h1>Antony Pallazo</h1><h2>'+(ai.address||"Gangai Amman Kovil Street, Medavakkam, Chennai-600100")+'</h2></div><div class="cert"><p>This is to certify that</p><p class="bold">Flat '+selFlat.flat_no+' — '+selFlat.bhk_type+'</p><p>has paid maintenance for FY <span class="bold">'+fy+'</span></p><p>Total: <span class="bold">₹'+total.toLocaleString("en-IN")+'</span></p></div><table><tr><th>Month</th><th>Date</th><th>Mode</th><th>Amount</th></tr>'+rows+'<tr class="total"><td colspan="3">Total</td><td style="text-align:right">₹'+total.toLocaleString("en-IN")+'</td></tr></table><div class="footer">Issued by Antony Pallazo Apartment Residents Welfare Association · '+new Date().toLocaleDateString("en-IN")+'</div></body></html>';
                  var a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([html],{type:"text/html"}));
                  a.download="Certificate_"+selFlat.flat_no+"_FY"+fy+".html"; a.click();
                  showToast("✅ Certificate downloaded!");
                }}>📜 Annual Certificate</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {payModal && selFlat && (
        <div className="overlay" onClick={function(){setPayModal(false);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div>
                <div className="sheet-title">Record Payment</div>
                <div className="sheet-sub">Flat {selFlat.flat_no} · {fmtRupee(selFlat.monthly_charge)}/month</div>
              </div>
              <button className="close-btn" onClick={function(){setPayModal(false);}}>✕</button>
            </div>
            <div className="sheet-body">

              {/* Payment type toggle */}
              <div style={{display:"flex",gap:0,marginBottom:16,borderRadius:10,overflow:"hidden",border:"1.5px solid var(--border)"}}>
                {[["current","📅 Current Month"],["advance","⏩ Advance"]].map(function(x){
                  return (
                    <button key={x[0]} onClick={function(){
                      setPayForm(function(p){return Object.assign({},p,{payType:x[0],months:[],
                        amount:x[0]==="current"?String(selFlat.monthly_charge):"" });});
                    }} style={{flex:1,padding:"10px 6px",border:"none",cursor:"pointer",
                      fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",
                      background:payForm.payType===x[0]?"var(--gold)":"var(--card)",
                      color:payForm.payType===x[0]?"#FFF":"var(--muted)"}}>
                      {x[1]}
                    </button>
                  );
                })}
              </div>

              {/* Current month */}
              {payForm.payType==="current" && (
                <>
                  <div style={{background:"var(--bg)",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13}}>
                    <span style={{color:"var(--muted)"}}>Month: </span><span style={{fontWeight:600}}>{monthLabel(selMonth)}</span>
                    <span style={{color:"var(--muted)",marginLeft:12}}>Expected: </span><span style={{fontWeight:600,color:"var(--gold)"}}>{fmtRupee(selFlat.monthly_charge)}</span>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount Received (₹)</label>
                    <input className="form-input" type="number" placeholder={"e.g. "+selFlat.monthly_charge}
                      value={payForm.amount} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{amount:e.target.value});});}}/>
                  </div>
                </>
              )}

              {/* Advance payment */}
              {payForm.payType==="advance" && (
                <>
                  <div style={{background:"#E8F5EE",borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:12,color:"var(--green)",fontWeight:500}}>
                    ✅ Select months to pay in advance · {fmtRupee(selFlat.monthly_charge)} per month
                  </div>
                  <div className="form-group">
                    <label className="form-label">Select Months (current + next 18)</label>
                    <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:6}}>
                      {(function(){
                        var shown = [];
                        var now = new Date();
                        var y = now.getFullYear(), m = now.getMonth()+1;
                        for(var i=0;i<19;i++){
                          shown.push(y+"-"+String(m).padStart(2,"0"));
                          m++; if(m>12){m=1;y++;}
                        }
                        return shown;
                      })().map(function(bm){
                        var isSel = payForm.months.indexOf(bm)!==-1;
                        return (
                          <button key={bm} onClick={function(){
                            setPayForm(function(p){
                              var nm = isSel ? p.months.filter(function(x){return x!==bm;}) : p.months.concat([bm]);
                              return Object.assign({},p,{months:nm, amount:String(selFlat.monthly_charge*nm.length)});
                            });
                          }} style={{padding:"6px 12px",borderRadius:99,border:"1.5px solid",cursor:"pointer",
                            fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",
                            borderColor:isSel?"var(--green)":"var(--border)",
                            background:isSel?"#E8F5EE":"var(--card)",
                            color:isSel?"var(--green)":"var(--muted)"}}>
                            {isSel?"✓ ":""}{monthLabel(bm)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {payForm.months.length>0 && (
                    <div style={{background:"var(--bg)",borderRadius:10,padding:"10px 14px",marginBottom:14}}>
                      <div style={{display:"flex",justifyContent:"space-between",fontSize:13}}>
                        <span style={{color:"var(--muted)"}}>{payForm.months.length} month(s)</span>
                        <span style={{fontWeight:700,color:"var(--green)"}}>{fmtRupee(selFlat.monthly_charge*payForm.months.length)}</span>
                      </div>
                      <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>
                        {payForm.months.slice().sort().map(monthLabel).join(", ")}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Common fields */}
              <div className="form-group">
                <label className="form-label">Date Received *</label>
                <input className="form-input" type="date" value={payForm.payDate}
                  max={new Date().toISOString().split("T")[0]}
                  onChange={function(e){setPayForm(function(p){return Object.assign({},p,{payDate:e.target.value});});}}/>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Mode</label>
                <select className="form-input" value={payForm.mode}
                  onChange={function(e){setPayForm(function(p){return Object.assign({},p,{mode:e.target.value});});}}>
                  <option>Cash</option><option>UPI</option><option>NEFT</option>
                  <option>IMPS</option><option>Cheque</option><option>Bank Transfer</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reference / Transaction ID</label>
                <input className="form-input" placeholder="Optional"
                  value={payForm.ref} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{ref:e.target.value});});}}/>
              </div>

              <button className="btn btn-success" onClick={handlePayment}>
                {payForm.payType==="advance" && payForm.months.length>0
                  ? "✅ Save Advance · "+fmtRupee(selFlat.monthly_charge*payForm.months.length)
                  : "✅ Save Payment · "+fmtRupee(parseInt(payForm.amount)||selFlat.monthly_charge)}
              </button>
              <button className="btn btn-secondary mt10" onClick={function(){setPayModal(false);}}>Cancel</button>

            </div>
          </div>
        </div>
      )}

      {noticePanel && (
        <div className="overlay" onClick={function(){setNoticePanel(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div style={{flex:1,paddingRight:12}}><div className="sheet-title">{noticePanel.title}</div><div className="sheet-sub">{noticePanel.target}</div></div>
              <button className="close-btn" onClick={function(){setNoticePanel(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <p style={{fontSize:14,lineHeight:1.75}}>{noticePanel.body}</p>
              <div className="btn-grid mt14">
                <button className="btn btn-primary" onClick={function(){showToast("📤 Resent");setNoticePanel(null);}}>📤 Resend</button>
                <button className="btn btn-secondary" onClick={function(){setNoticePanel(null);}}>✕ Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Notification Feed */}
      {showAdminNotif && (
        <div className="overlay" onClick={function(){setShowAdminNotif(false);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-head">
              <div><div className="sheet-title">🔔 Notifications</div><div className="sheet-sub">Recent activity</div></div>
              <button className="close-btn" onClick={function(){setShowAdminNotif(false);}}>✕</button>
            </div>
            <div className="sheet-body" style={{padding:0}}>
              {pendingCount>0&&(
                <div style={{padding:"12px 16px",background:"#FFF9E6",borderBottom:"1px solid var(--border)"}}>
                  <div style={{fontSize:13,fontWeight:700,color:"var(--gold)"}}>⏳ {pendingCount} pending approval{pendingCount>1?"s":""}</div>
                  <button onClick={async function(){
                    setShowAdminNotif(false);
                    // Check what's pending to navigate to correct section
                    var {data:pend} = await supabase.from("pending_approvals_summary").select("*").single();
                    var targetSec = "registrations";
                    if(pend && (pend.pending_payments||0)>0) targetSec = "payments";
                    else if(pend && (pend.pending_registrations||0)>0) targetSec = "registrations";
                    setApprovalInitSec(targetSec);
                    setTab("approvals");
                  }} style={{marginTop:6,fontSize:12,color:"var(--gold)",background:"none",border:"1.5px solid var(--gold)",borderRadius:6,padding:"4px 12px",cursor:"pointer",fontWeight:600}}>
                    View Approvals →
                  </button>
                </div>
              )}
              {(function(){
                var recentPay = (allPayments||[]).slice(0,5);
                return recentPay.map(function(p,i){
                  return <div key={i} style={{padding:"12px 16px",borderBottom:"1px solid var(--border)"}}>
                    <div style={{fontSize:13,fontWeight:600}}>💰 Flat {p.flat_id} — {monthLabel(p.billing_month)}</div>
                    <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{fmtRupee(p.amount_paid)} · {p.mode} · {p.payment_date}</div>
                  </div>;
                });
              })()}
              {(allPayments||[]).length===0&&<div className="empty"><div className="empty-icon">🔔</div><div>No recent activity</div></div>}
            </div>
          </div>
        </div>
      )}

      {showAdminPass && (
        <AdminChangePasswordModal
          profile={userProfile}
          onClose={function(){setShowAdminPass(false);}}
          showToast={showToast}/>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

// ── AdminChangePasswordModal ─────────────────────────────────────
function AdminChangePasswordModal(props) {
  var [form, setForm] = useState({current:"",next:"",confirm:""});
  var [err, setErr]   = useState("");
  var [saving, setSaving] = useState(false);
  var isSuperAdmin = props.profile && (props.profile.id==="super-admin");

  async function save() {
    setErr("");
    if (!form.current||!form.next||!form.confirm) { setErr("Fill all fields"); return; }
    if (form.next !== form.confirm) { setErr("New passwords don't match"); return; }
    if (form.next.length < 6) { setErr("Password must be at least 6 characters"); return; }
    setSaving(true);

    if (isSuperAdmin) {
      // Verify against super_admin_credentials table
      var sa = await supabase.from("super_admin_credentials").select("*").eq("id",1).single();
      if (sa.error || !sa.data) { setErr("Could not verify the current admin password. Check your connection and try again."); setSaving(false); return; }
      if (form.current !== sa.data.password_hash) { setErr("Current password is incorrect"); setSaving(false); return; }
      var upd = await supabase.from("super_admin_credentials").upsert({id:1, username:"admin", password_hash:form.next});
      setSaving(false);
      if (upd.error) { setErr(upd.error.message); return; }
      await syncOwnAuthPassword(form.next);
      props.showToast("✅ Admin password changed! Use the new password next time you login.");
      props.onClose();
      return;
    }

    // Regular resident-based admin
    var check = await supabase.from("resident_users").select("password_hash").eq("id",props.profile.id).single();
    if (check.error || check.data.password_hash !== form.current) {
      setErr("Current password is incorrect"); setSaving(false); return;
    }
    var upd2 = await supabase.from("resident_users").update({password_hash:form.next}).eq("id",props.profile.id);
    setSaving(false);
    if (upd2.error) { setErr(upd2.error.message); return; }
    await syncOwnAuthPassword(form.next);
    props.showToast("✅ Password changed successfully!");
    props.onClose();
  }

  return (
    <div className="overlay" onClick={props.onClose}>
      <div className="sheet" onClick={function(e){e.stopPropagation();}}>
        <div className="sheet-handle"/>
        <div className="sheet-head">
          <div><div className="sheet-title">Change Password</div><div className="sheet-sub">{props.profile?.name}</div></div>
          <button className="close-btn" onClick={props.onClose}>✕</button>
        </div>
        <div className="sheet-body">
          {isSuperAdmin && (
            <div style={{background:"#FFF9E6",borderRadius:10,padding:"10px 12px",marginBottom:14,fontSize:12,color:"#7A5C00",lineHeight:1.6}}>
              ⚠️ This is the shared super-admin account. Changing this password affects everyone who logs in as <b>admin</b>. Make sure to share the new password with other committee members who need it.
            </div>
          )}
          <div className="form-group"><label className="form-label">Current Password *</label>
            <input className="form-input" type="password" value={form.current}
              onChange={function(e){setForm(function(p){return Object.assign({},p,{current:e.target.value});});setErr("");}}/>
          </div>
          <div className="form-group"><label className="form-label">New Password * (min 6 chars)</label>
            <input className="form-input" type="password" value={form.next}
              onChange={function(e){setForm(function(p){return Object.assign({},p,{next:e.target.value});});setErr("");}}/>
          </div>
          <div className="form-group"><label className="form-label">Confirm New Password *</label>
            <input className="form-input" type="password" value={form.confirm}
              onChange={function(e){setForm(function(p){return Object.assign({},p,{confirm:e.target.value});});setErr("");}}/>
          </div>
          {err && <div style={{background:"#FDEDEC",color:"var(--red)",fontSize:12,padding:"8px 12px",borderRadius:8,marginBottom:12}}>⚠️ {err}</div>}
          <button className="btn btn-success" onClick={save} disabled={saving}>{saving?<span className="spinner"/>:"✅ Update Password"}</button>
          <button className="btn btn-secondary mt10" onClick={props.onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function MonthSelector(props) {
  var idx = ALL_MONTHS.indexOf(props.selMonth);
  return (
    <div className="month-selector">
      <button className="month-nav" onClick={function(){props.setSelMonth(ALL_MONTHS[idx-1]);}} disabled={idx<=0}>‹</button>
      <select className="month-select" value={props.selMonth} onChange={function(e){props.setSelMonth(e.target.value);}}>
        {ALL_MONTHS.slice().reverse().map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
      </select>
      <button className="month-nav" onClick={function(){props.setSelMonth(ALL_MONTHS[idx+1]);}} disabled={idx>=ALL_MONTHS.length-1}>›</button>
    </div>
  );
}

function HomeTab(props) {
  return (
    <>
      <div className="hero">
        <div className="hero-greeting">Committee Admin</div>
        <div className="hero-name">Antony Pallazo</div>
        <div className="hero-month">{monthLabel(props.selMonth)} · {props.flats.length} Flats</div>
        <div className="hero-divider"/>
        <div className="hero-stats">
          <div><div className="hs-val">{fmtRupee(props.collected)}</div><div className="hs-label">Collected</div></div>
          <div><div className="hs-val orange">{fmtRupee(props.totalOverdueAmt)}</div><div className="hs-label">All-time Dues</div></div>
          <div><div className="hs-val" style={{color:"#7DCEA0"}}>{fmtRupee(props.bankBal)}</div><div className="hs-label">Bank Balance</div></div>
        </div>
      </div>

      <MonthSelector selMonth={props.selMonth} setSelMonth={props.setSelMonth}/>

      <div style={{padding:"0 16px 12px"}}>
        <div className="card">
          <div style={{padding:"13px 16px 11px"}}>
            <div className="coll-row"><span>{monthLabel(props.selMonth)} Collection</span><b>{fmtRupee(props.collected)} / {fmtRupee(props.expected)}</b></div>
            {(function(){
              var total = props.monthBills.length||1;
              var advCnt = (props.monthBills||[]).filter(function(b){return b.status==="paid"&&b.billing_month>props.selMonth;}).length;
              var dueCnt = (props.monthBills||[]).filter(function(b){
                var today=new Date(); return b.status==="overdue"&&b.billing_month===props.selMonth&&today.getDate()<=DUE_DAY;
              }).length;
              return (<>
                <div className="multi-bar">
                  <div className="bar-paid"    style={{width:(props.paidCnt/total*100)+"%"}}/>
                  <div style={{height:"100%",background:"#2563EB",width:(advCnt/total*100)+"%",transition:"width .4s"}}/>
                  <div className="bar-partial" style={{width:(props.partCnt/total*100)+"%"}}/>
                  <div style={{height:"100%",background:"#D4A853",width:(dueCnt/total*100)+"%",transition:"width .4s"}}/>
                  <div className="bar-overdue" style={{width:(props.overdCnt/total*100)+"%"}}/>
                </div>
                <div className="bar-legend">
                  {[["#2D7A4F",props.paidCnt+" Paid"],["#2563EB",advCnt+" Advance"],["#D4691E",props.partCnt+" Partial"],["#D4A853",dueCnt+" Due"],["#C0392B",props.overdCnt+" Overdue"]].filter(function(x){return parseInt(x[1])>0;}).map(function(x){
                    return <div key={x[1]} className="bar-dot"><div className="dot" style={{background:x[0]}}/>{x[1]}</div>;
                  })}
                </div>
              </>);
            })()}
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card green"><div className="sc-label">Month Collected</div><div className="sc-value">{fmtRupee(props.collected)}</div><div className="sc-sub">{props.paidCnt} of {props.monthBills.length} flats</div></div>
        <div className="stat-card red"><div className="sc-label">All-Time Dues</div><div className="sc-value">{fmtRupee(props.totalOverdueAmt)}</div><div className="sc-sub">11 flats · 22 months</div></div>
        <div className="stat-card gold"><div className="sc-label">Month Expected</div><div className="sc-value">{fmtRupee(props.expected)}</div><div className="sc-sub">{props.monthBills.length} flats</div></div>
        <div className="stat-card"><div className="sc-label">Month Expenses</div><div className="sc-value">{fmtRupee(props.monthlyExp)}</div><div className="sc-sub">{monthLabel(props.selMonth)}</div></div>
      </div>

      <div style={{margin:"0 16px 12px",background:"linear-gradient(135deg,#0D2B1F,#1A4A30)",borderRadius:14,padding:"16px"}}>
        <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:6}}>Estimated Bank Balance (All-Time)</div>
        <div style={{color:"#7DCEA0",fontSize:26,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{fmtRupee(props.bankBal)}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:12}}>
          {[["Total Income",fmtRupee(props.totalIncome),"#7DCEA0"],["Total Expenses",fmtRupee(props.totalExpAmt),"#E08080"],["FD Asset",fmtRupee(props.activeFD),"#D4A853"]].map(function(x){
            return <div key={x[0]}><div style={{color:"rgba(255,255,255,.4)",fontSize:9,marginBottom:3}}>{x[0]}</div><div style={{color:x[2],fontSize:13,fontWeight:700}}>{x[1]}</div></div>;
          })}
        </div>
        <div style={{marginTop:10,fontSize:10,color:"rgba(255,255,255,.3)"}}>
          Opening {fmtRupee(parseFloat(props.acctSettings.opening_balance||0))} + Maint {fmtRupee(props.totalMaint)} + Corpus {fmtRupee(props.totalCorpus)} + Other {fmtRupee(props.totalOtherInc+props.fdMatured)} − Exp {fmtRupee(props.totalExpAmt)}
        </div>
      </div>

      <div className="section"><div className="sec-title">Quick Actions</div></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,padding:"0 16px 12px"}}>
        {[{icon:"🏢",label:"All Flats",action:function(){props.setTab("flats");}},{icon:"🚨",label:"Overdue",action:function(){props.setTab("overdue");}},{icon:"💰",label:"Income",action:function(){props.setTab("income");}},{icon:"📤",label:"Reminders",action:function(){props.showToast("📤 Reminders sent to "+props.overdCnt+" defaulters");}}].map(function(q){
          return <button key={q.label} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,cursor:"pointer",background:"none",border:"none"}} onClick={q.action}><div style={{width:52,height:52,borderRadius:13,background:"var(--card)",border:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:21}}>{q.icon}</div><div style={{fontSize:10.5,fontWeight:600,color:"var(--muted)",textAlign:"center"}}>{q.label}</div></button>;
        })}
      </div>

      {props.overdCnt > 0 && (
        <>
          <div className="section"><div className="sec-title">Not Paid – {monthLabel(props.selMonth)}</div></div>
          <div className="px16 mb14">
            <div className="card">
              {props.monthBills.filter(function(b){return b.status==="overdue";}).map(function(b){
                var f = props.flats.find(function(x){return x.id===b.flat_id;});
                if (!f) return null;
                return (
                  <div key={b.flat_id} className="flat-item" onClick={function(){props.setSelFlat(f);}}>
                    <div className="fi-left"><div className="fi-avatar overdue">{f.flat_no}</div><div><div className="fi-name">Flat {f.flat_no}</div><div className="fi-meta">{f.bhk_type} · Block {f.block}</div></div></div>
                    <div className="fi-right"><div className="fi-amount overdue">{fmtRupee(b.arrears||b.total_amount)}</div><div className="chip overdue">Overdue</div></div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}

function FlatsTab(props) {
  return (
    <>
      <MonthSelector selMonth={props.selMonth} setSelMonth={props.setSelMonth}/>
      <div className="search-wrap"><span className="search-icon">🔍</span><input className="search-input" placeholder="Search flat or block…" value={props.search} onChange={function(e){props.setSearch(e.target.value);}}/></div>
      <div className="filter-bar">
        {[["all","All"],["paid","Paid"],["overdue","Overdue"],["3bhk","3BHK"],["2bhk","2BHK"],["1bhk","1BHK"]].map(function(x){
          return <button key={x[0]} className={"pill"+(props.filter===x[0]?" active":"")} onClick={function(){props.setFilter(x[0]);}}>{x[1]}</button>;
        })}
      </div>
      <div className="px16 mb14">
        <div className="card">
          {props.filteredFlats.length===0 && <div className="empty"><div className="empty-icon">🏢</div><div>No flats match</div></div>}
          {props.filteredFlats.map(function(f) {
            var st = props.getStatusForFlat(f.id);
            var bill = props.getBillForFlat(f.id);
            var displaySt = (st === "pending") ? "pending" : st;
            return (
              <div key={f.id} className="flat-item" onClick={function(){props.setSelFlat(f);}}>
                <div className="fi-left">
                  <div className={"fi-avatar "+(displaySt==="paid"||displaySt==="advance_paid"?"paid":displaySt==="overdue"||displaySt==="partial"?"overdue":"vacant")}>{f.flat_no}</div>
                  <div>
                    <div className="fi-name">Flat {f.flat_no} <span style={{fontSize:11,color:"var(--muted)",fontWeight:400}}>· {f.bhk_type}</span></div>
                    <div className="fi-meta">Block {f.block} · {f.occupancy==="owner"?"Owner Occupied":"Rented"}</div>
                  </div>
                </div>
                <div className="fi-right">
                  <div className="fi-amount" style={{color:statusColor(displaySt)}}>
                    {fmtRupee(displaySt==="overdue"||displaySt==="partial"?(bill&&bill.arrears?bill.arrears:f.monthly_charge):f.monthly_charge)}
                  </div>
                  <div className="chip" style={{background:statusBg(displaySt),color:statusColor(displaySt),border:"1.5px solid "+statusColor(displaySt),fontWeight:600}}>
                    {statusIcon(displaySt)} {statusLabel(displaySt)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function OverdueTab(props) {
  var [view, setView] = useState("flat");
  var [payingMonth, setPayingMonth] = useState(null);
  var [payForm, setPayForm] = useState({amount:"",mode:"Cash",ref:"",payDate:new Date().toISOString().split("T")[0]});
  var [saving, setSaving] = useState(false);
  var [waMsg, setWaMsg] = useState(null); // WhatsApp reminder sheet

  // Natural sort
  var FLAT_ORDER = ["A1","A2","A3","A4","A5","A6","B1","B2","B3","B4","B5","B6",
    "C1","C2","C3","C4","C5","C6","D1D2","D3","D4","D5","E1","E2","E3","E4","F1","F2","F3","F4"];

  var overdueFlats = (props.flats||[])
    .filter(function(f){ return props.overdueByFlat[f.id] && props.overdueByFlat[f.id].length > 0; })
    .sort(function(a,b){ return FLAT_ORDER.indexOf(a.id) - FLAT_ORDER.indexOf(b.id); });

  var totalMonths = Object.values(props.overdueByFlat).reduce(function(s,arr){return s+arr.length;},0);

  async function markPaid() {
    if(!payForm.payDate){ props.showToast("⚠️ Enter payment date"); return; }
    var amt = parseInt(payForm.amount);
    if(!amt||amt<=0){ props.showToast("⚠️ Enter valid amount"); return; }
    setSaving(true);
    try {
      // Check if payment already exists
      var dup = await supabase.from("payments").select("id").eq("flat_id",payingMonth.flat_id).eq("billing_month",payingMonth.month);
      if(!dup.error && dup.data && dup.data.length>0){
        // Update existing payment
        await supabase.from("payments").update({amount_paid:amt,mode:payForm.mode,reference:payForm.ref,payment_date:payForm.payDate})
          .eq("flat_id",payingMonth.flat_id).eq("billing_month",payingMonth.month);
      } else {
        // Insert new payment
        await supabase.from("payments").insert({flat_id:payingMonth.flat_id,billing_month:payingMonth.month,
          amount_paid:amt,mode:payForm.mode,reference:payForm.ref||null,payment_date:payForm.payDate});
      }
      // Update/create bill with variance tracking (upsert handles missing future month bills)
      var variance = amt - payingMonth.amount;
      var isFullPaid = amt >= payingMonth.amount;
      var pm = payingMonth.month;
      var py = parseInt(pm.slice(0,4)), pmo = parseInt(pm.slice(5,7));
      var pdueM = pmo===12?"01":String(pmo+1).padStart(2,"0");
      var pdueY = pmo===12?py+1:py;
      await supabase.from("bills").upsert({
        flat_id: payingMonth.flat_id, billing_month: pm,
        total_amount: payingMonth.amount, due_date: pdueY+"-"+pdueM+"-10",
        status: isFullPaid ? "paid" : "overdue",
        arrears: isFullPaid ? 0 : payingMonth.amount - amt,
        amount_paid: amt, variance: variance
      }, {onConflict:"flat_id,billing_month"});
      // Toast with variance info
      if(variance < 0){
        props.showToast("✅ Recorded — ⚠️ Shortfall ₹"+Math.abs(variance).toLocaleString("en-IN")+" still overdue");
      } else if(variance > 0){
        props.showToast("✅ Recorded — ↑ Excess ₹"+variance.toLocaleString("en-IN")+" noted for Flat "+payingMonth.flat_no);
      } else {
        props.showToast("✅ Payment recorded for Flat "+payingMonth.flat_no+" — "+monthLabel(payingMonth.month));
      }
      // Offer WhatsApp receipt
      var flatObj = (props.flats||[]).find(function(f){return f.id===payingMonth.flat_id;});
      var ownerPhone = flatObj?.owner_phone||"";
      if(ownerPhone){
        var rMsg = ["🏛 Antony Pallazo — Payment Confirmation","","Flat: "+payingMonth.flat_no,"Month: "+monthLabel(payingMonth.month),"Amount: "+fmtRupee(parseInt(payForm.amount)),"Mode: "+payForm.mode,"Date: "+payForm.payDate,payForm.ref?"Ref: "+payForm.ref:"","✅ Payment recorded. Thank you!"].filter(Boolean).join("\n");
        if(window.confirm("Send receipt via WhatsApp to "+ownerPhone+"?"))
          window.open("https://wa.me/91"+ownerPhone+"?text="+encodeURIComponent(rMsg),"_blank");
      }
      setPayingMonth(null);
      await props.reload();
    } catch(e) {
      props.showToast("❌ "+e.message);
    }
    setSaving(false);
  }

  return (
    <>
      {/* ── WhatsApp Reminder Sheet ── */}
      {waMsg && (
        <div className="overlay" onClick={function(){setWaMsg(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-head">
              <div><div className="sheet-title">📱 WhatsApp Reminder</div><div className="sheet-sub">Flat {waMsg.flat_no} · {waMsg.months.length} month(s) overdue</div></div>
              <button className="close-btn" onClick={function(){setWaMsg(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div style={{background:"#E8F5EE",borderRadius:10,padding:"12px 14px",marginBottom:14,fontSize:12,color:"#1a7a3a",lineHeight:1.6,whiteSpace:"pre-wrap",fontFamily:"monospace"}}>{waMsg.text}</div>
              <a href={"https://wa.me/91"+waMsg.phone+"?text="+encodeURIComponent(waMsg.text)} target="_blank" rel="noreferrer"
                style={{display:"block",background:"#25D366",color:"#FFF",textAlign:"center",padding:"12px",borderRadius:10,fontWeight:700,fontSize:14,textDecoration:"none",marginBottom:10}}>
                📲 Open in WhatsApp
              </a>
              <button className="btn btn-secondary" onClick={function(){
                navigator.clipboard.writeText(waMsg.text).then(function(){props.showToast("✅ Message copied!");});
              }}>📋 Copy Message</button>
            </div>
          </div>
        </div>
      )}
      {payingMonth && (
        <div className="overlay" onClick={function(){setPayingMonth(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-head">
              <div>
                <div className="sheet-title">Record Payment</div>
                <div className="sheet-sub">Flat {payingMonth.flat_no} · {monthLabel(payingMonth.month)} · Overdue {fmtRupee(payingMonth.amount)}</div>
              </div>
              <button className="close-btn" onClick={function(){setPayingMonth(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div className="form-group">
                <label className="form-label">Amount (₹) *</label>
                <input className="form-input" type="number" value={payForm.amount}
                  onChange={function(e){setPayForm(function(p){return Object.assign({},p,{amount:e.target.value});})}}/>
                <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>Overdue amount: {fmtRupee(payingMonth.amount)}</div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div className="form-group">
                  <label className="form-label">Mode *</label>
                  <select className="form-input" value={payForm.mode} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{mode:e.target.value});})}}>
                    {["Cash","UPI","NEFT","IMPS","Cheque","Bank Transfer"].map(function(m){return <option key={m}>{m}</option>;})}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Date *</label>
                  <input className="form-input" type="date" value={payForm.payDate} max={new Date().toISOString().split("T")[0]}
                    onChange={function(e){setPayForm(function(p){return Object.assign({},p,{payDate:e.target.value});})}}/>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reference / Transaction ID</label>
                <input className="form-input" placeholder="UPI ref, cheque no etc." value={payForm.ref}
                  onChange={function(e){setPayForm(function(p){return Object.assign({},p,{ref:e.target.value});})}}/>
              </div>
              <button className="btn btn-success" onClick={markPaid} disabled={saving}>
                {saving?<span className="spinner"/>:"✓ Record Payment"}
              </button>
              <button className="btn btn-secondary mt10" onClick={function(){setPayingMonth(null);}}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div style={{padding:"14px 16px 8px"}}>
        <div style={{background:"linear-gradient(135deg,#C0392B,#E05B4E)",borderRadius:14,padding:"14px 16px"}}>
          <div style={{color:"rgba(255,255,255,.6)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:4}}>Total All-Time Outstanding Dues</div>
          <div style={{color:"#FFF",fontSize:28,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{fmtRupee(props.totalOverdueAmt)}</div>
          <div style={{color:"rgba(255,255,255,.7)",fontSize:12,marginTop:4}}>{overdueFlats.length} flats · {totalMonths} months unpaid</div>
        </div>
      </div>

      <div className="income-tabs">
        {[["flat","By Flat"],["year","By Year"],["month","By Month"]].map(function(x){
          return <button key={x[0]} className={"income-tab"+(view===x[0]?" active":"")} onClick={function(){setView(x[0]);}}>{x[1]}</button>;
        })}
      </div>

      {view==="flat" && (
        <div style={{padding:"10px 16px 24px"}}>
          <div className="card">
            {overdueFlats.length===0 && <div className="empty"><div className="empty-icon">✅</div><div>No outstanding dues!</div></div>}
            {overdueFlats.map(function(f){
              var months = props.overdueByFlat[f.id] || [];
              var tot = months.reduce(function(s,x){return s+x.amount;},0);
              return (
                <div key={f.id} style={{borderBottom:"1px solid var(--border)"}}>
                  <div className="flat-item" style={{borderBottom:"none"}}>
                    <div className="fi-left">
                      <div className="fi-avatar overdue">{f.flat_no}</div>
                      <div>
                        <div className="fi-name">Flat {f.flat_no} <span style={{fontSize:11,color:"var(--muted)",fontWeight:400}}>· {f.bhk_type}</span></div>
                        <div className="fi-meta">{months.length} month{months.length>1?"s":""} unpaid · Block {f.block}</div>
                      </div>
                    </div>
                    <div className="fi-right" style={{flexDirection:"column",alignItems:"flex-end",gap:6}}>
                      <div className="fi-amount overdue">{fmtRupee(tot)}</div>
                      <div style={{display:"flex",gap:6}}>
                        <div className="chip overdue">{months.length} Month{months.length>1?"s":""}</div>
                        <button onClick={function(){
                          var ai = props.aptInfo||{};
                          var sortedMonths = months.slice().sort(function(a,b){return a.month.localeCompare(b.month);});
                          var monthList = sortedMonths.map(function(m){return "• "+monthLabel(m.month)+" — "+fmtRupee(m.amount);}).join("\n");
                          var totalDue = months.reduce(function(s,m){return s+m.amount;},0);
                          var msg = [
                            "Dear Flat "+f.flat_no+" Owner,",
                            "",
                            "This is a friendly reminder from Antony Pallazo Apartment Association.",
                            "",
                            "📌 Outstanding Maintenance Dues:",
                            monthList,
                            "Total Due: "+fmtRupee(totalDue),
                            "",
                            "🏦 Antony Pallazo Bank Details:",
                            "Account Name: "+(ai.acc_name||"PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION"),
                            "Account No: "+(ai.acc_no||"270201000458"),
                            "Bank: "+(ai.bank_name||"ICICI BANK LTD")+" | Branch: "+(ai.branch||"KOVILAMBAKKAM"),
                            "IFSC: "+(ai.ifsc||"ICIC0002702"),
                            "UPI: "+(ai.upi_id||"pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"),
                            "",
                            "Please make the payment at the earliest and share the screenshot for confirmation.",
                            "Thank you! 🙏"
                          ].join("\n");
                          var phone = f.owner_phone||"";
                          setWaMsg({flat_no:f.flat_no, months:months, text:msg, phone:phone});
                        }} style={{background:"#25D366",color:"#FFF",border:"none",borderRadius:6,padding:"3px 8px",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                          📱 WA
                        </button>
                      </div>
                    </div>
                  </div>
                  <div style={{padding:"0 12px 10px"}}>
                    {months.slice().sort(function(a,b){return a.month.localeCompare(b.month);}).map(function(m){
                      return (
                        <div key={m.month} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 4px",borderTop:"1px solid var(--border)"}}>
                          <span style={{color:"var(--muted)",fontSize:13}}>{monthLabel(m.month)}</span>
                          <div style={{display:"flex",alignItems:"center",gap:10}}>
                            <span style={{fontWeight:600,color:"var(--red)"}}>{fmtRupee(m.amount)}</span>
                            <button onClick={function(){
                              setPayForm({amount:String(m.amount),mode:"Cash",ref:"",payDate:new Date().toISOString().split("T")[0]});
                              setPayingMonth({flat_id:f.id,flat_no:f.flat_no,month:m.month,amount:m.amount,bhk:f.bhk_type});
                            }} style={{background:"var(--green)",color:"#FFF",border:"none",borderRadius:8,padding:"4px 12px",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}>
                              ✓ Pay
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view==="year" && (
        <div style={{padding:"10px 16px 24px"}}>
          <div className="card">
            {Object.keys(props.overdueByYear).sort().reverse().map(function(yr){
              var yd = props.overdueByYear[yr];
              return (
                <div key={yr} style={{borderBottom:"1px solid var(--border)"}}>
                  <div style={{padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div><div style={{fontSize:15,fontWeight:700}}>Year {yr}</div><div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{Object.keys(yd.flats).length} flats overdue</div></div>
                    <div style={{fontSize:16,fontWeight:700,color:"var(--red)"}}>{fmtRupee(yd.total)}</div>
                  </div>
                  <div style={{padding:"0 16px 10px"}}>
                    {Object.keys(yd.flats).sort(function(a,b){ return FLAT_ORDER.indexOf(a)-FLAT_ORDER.indexOf(b); }).map(function(flat){
                      return <div key={flat} className="overdue-month-row"><span>Flat {flat}</span><span style={{fontWeight:600,color:"var(--red)"}}>{fmtRupee(yd.flats[flat])}</span></div>;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view==="month" && (
        <div style={{padding:"10px 16px 24px"}}>
          <div className="card">
            {(function(){
              var byMonth = {};
              Object.keys(props.overdueByFlat).forEach(function(flat){
                (props.overdueByFlat[flat]||[]).forEach(function(item){
                  if (!byMonth[item.month]) byMonth[item.month] = {total:0,flats:[]};
                  byMonth[item.month].total += item.amount;
                  byMonth[item.month].flats.push({flat:flat, amount:item.amount});
                });
              });
              return Object.keys(byMonth).sort().reverse().map(function(m){
                var md = byMonth[m];
                return (
                  <div key={m} style={{borderBottom:"1px solid var(--border)"}}>
                    <div style={{padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div><div style={{fontSize:15,fontWeight:700}}>{monthLabel(m)}</div><div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{md.flats.length} flat{md.flats.length>1?"s":""} overdue</div></div>
                      <div style={{fontSize:16,fontWeight:700,color:"var(--red)"}}>{fmtRupee(md.total)}</div>
                    </div>
                    <div style={{padding:"0 12px 10px"}}>
                      {md.flats.map(function(x){
                        var flatObj = (props.flats||[]).find(function(f){return f.id===x.flat;});
                        return (
                          <div key={x.flat} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 4px",borderTop:"1px solid var(--border)"}}>
                            <span>Flat {x.flat}</span>
                            <div style={{display:"flex",alignItems:"center",gap:10}}>
                              <span style={{fontWeight:600,color:"var(--red)"}}>{fmtRupee(x.amount)}</span>
                              <button onClick={function(){
                                setPayForm({amount:String(x.amount),mode:"Cash",ref:"",payDate:new Date().toISOString().split("T")[0]});
                                setPayingMonth({flat_id:x.flat,flat_no:x.flat,month:m,amount:x.amount,bhk:flatObj?.bhk_type||""});
                              }} style={{background:"var(--green)",color:"#FFF",border:"none",borderRadius:8,padding:"4px 12px",fontSize:12,fontWeight:600,cursor:"pointer"}}>
                                ✓ Pay
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}
    </>
  );
}

function IncomeTab(props) {
  var [sec, setSec]           = useState("other");
  var [showForm, setShowForm] = useState(false);
  var [editing, setEditing]   = useState(null);
  var [saving, setSaving]     = useState(false);
  var [formType, setFormType] = useState("other"); // other | corpus | fd
  var [form, setForm]         = useState({});

  var totalFdMat = (props.fdData||[]).filter(function(f){return f.status==="matured";}).reduce(function(s,f){return s+(f.matured_amount||0);},0);
  var totalFdInv = (props.fdData||[]).reduce(function(s,f){return s+(f.invested_amount||0);},0);

  function openAdd(type) { setFormType(type); setEditing(null); setForm({}); setShowForm(true); }
  function openEdit(type, item) { setFormType(type); setEditing(item); setForm({...item}); setShowForm(true); }

  async function saveForm() {
    setSaving(true);
    var result;
    if (formType === "other") {
      if (!form.source || !form.amount) { props.showToast("⚠️ Fill source and amount"); setSaving(false); return; }
      var data = { source: form.source, amount: parseFloat(form.amount), received_date: form.received_date || null };
      result = editing ? await supabase.from("other_income").update(data).eq("id", editing.id) : await supabase.from("other_income").insert(data);
    } else if (formType === "corpus") {
      if (!form.flat_id || !form.amount) { props.showToast("⚠️ Fill flat and amount"); setSaving(false); return; }
      var data = { flat_id: form.flat_id, amount: parseFloat(form.amount), paid_date: form.paid_date || null, mode: form.mode || "Bank Transfer" };
      result = editing ? await supabase.from("corpus_payments").update(data).eq("id", editing.id) : await supabase.from("corpus_payments").insert(data);
    } else if (formType === "fd") {
      if (!form.account_no || !form.invested_amount) { props.showToast("⚠️ Fill account no and amount"); setSaving(false); return; }
      var data = { account_no: form.account_no, invested_amount: parseFloat(form.invested_amount), invested_date: form.invested_date || null, matured_amount: form.matured_amount ? parseFloat(form.matured_amount) : null, matured_date: form.matured_date || null, status: form.matured_amount ? "matured" : "active" };
      result = editing ? await supabase.from("fixed_deposits").update(data).eq("id", editing.id) : await supabase.from("fixed_deposits").insert(data);
    }
    setSaving(false);
    if (result && result.error) { props.showToast("❌ " + result.error.message); return; }
    props.showToast(editing ? "✅ Updated!" : "✅ Added!");
    setShowForm(false);
    await props.reload();
  }

  async function deleteItem(table, id) {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    await supabase.from(table).delete().eq("id", id);
    props.showToast("🗑 Deleted");
    await props.reload();
  }

  var ALL_FLATS_LIST = ["A1","A2","A3","A4","A5","A6","B1","B2","B3","B4","B5","B6","C1","C2","C3","C4","C5","C6","D1D2","D3","D4","D5","E1","E2","E3","E4","F1","F2","F3","F4"];

  return (
    <>
      <div style={{background:"linear-gradient(135deg,#1A1410,#2C2018)",margin:"14px 16px 0",borderRadius:16,padding:"16px 18px"}}>
        <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:12}}>All-Time Income Summary</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          {[["Maintenance",fmtRupee(props.totalMaint),"1,418 payments"],["Other Income",fmtRupee(props.totalOtherInc),"Interest, rent & refunds"],["Corpus Fund",fmtRupee(props.totalCorpus),"30 flats · one-time"],["FD Matured",fmtRupee(props.fdMatured),"₹"+totalFdInv.toLocaleString("en-IN")+" invested"]].map(function(x){
            return <div key={x[0]}><div style={{color:"rgba(255,255,255,.5)",fontSize:10,marginBottom:3}}>{x[0]}</div><div style={{color:"#FFF",fontSize:17,fontWeight:700}}>{x[1]}</div><div style={{color:"rgba(255,255,255,.4)",fontSize:10,marginTop:1}}>{x[2]}</div></div>;
          })}
        </div>
      </div>

      <div className="income-tabs">
        {[["other","Other Income"],["corpus","Corpus Fund"],["fd","Fixed Deposits"]].map(function(x){
          return <button key={x[0]} className={"income-tab"+(sec===x[0]?" active":"")} onClick={function(){setSec(x[0]);}}>{x[1]}</button>;
        })}
      </div>

      {/* ── Other Income ── */}
      {sec==="other" && (
        <div style={{padding:"10px 16px 24px"}}>
          <div className="row-between mb14" style={{marginBottom:10}}>
            <div style={{fontSize:12,color:"var(--muted)"}}>{(props.otherIncome||[]).filter(function(x){return x.source!=="Opening Bank Balance";}).length} records</div>
            {!props.readOnly && <button className="add-btn" onClick={function(){openAdd("other");}}>＋ Add Income</button>}
          </div>
          <div className="card">
            {(props.otherIncome||[]).filter(function(x){return x.source!=="Opening Bank Balance";}).map(function(item,i){
              var icon = item.source&&(item.source.toLowerCase().includes("fd")||item.source.toLowerCase().includes("fixed"))?"🏦":item.source&&item.source.toLowerCase().includes("interest")?"📈":"💵";
              return (
                <div key={item.id||i} className="income-item">
                  <div className="income-icon" style={{background:"#1A2A3A"}}>{icon}</div>
                  <div className="income-info"><div className="income-src">{item.source}</div><div className="income-date">{item.received_date||"Date not recorded"}</div></div>
                  <div style={{textAlign:"right"}}>
                    <div className="income-amt">{fmtRupee(item.amount)}</div>
                    {!props.readOnly && <div style={{display:"flex",gap:4,marginTop:4}}>
                      {!props.readOnly && <button onClick={function(){openEdit("other",item);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--gold)"}}>✏️</button>}
                      {!props.readOnly && <button onClick={function(){deleteItem("other_income",item.id);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--red)"}}>🗑</button>}
                    </div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Corpus Fund ── */}
      {sec==="corpus" && (
        <div style={{padding:"10px 16px 24px"}}>
          <div style={{background:"linear-gradient(135deg,#B8860B,#D4A853)",borderRadius:12,padding:"14px 16px",marginBottom:12}}>
            <div style={{color:"rgba(255,255,255,.7)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase"}}>Total Corpus Fund</div>
            <div style={{color:"#FFF",fontSize:26,fontWeight:700,fontFamily:"'Playfair Display',serif",marginTop:4}}>{fmtRupee(props.totalCorpus)}</div>
            <div style={{color:"rgba(255,255,255,.7)",fontSize:12,marginTop:4}}>{(props.corpusData||[]).length} of 30 flats paid</div>
          </div>
          <div className="row-between" style={{marginBottom:10}}>
            <div style={{fontSize:12,color:"var(--muted)"}}>{(props.corpusData||[]).length} entries</div>
            {!props.readOnly && <button className="add-btn" onClick={function(){openAdd("corpus");}}>＋ Add Entry</button>}
          </div>
          <div className="card">
            {(props.corpusData||[]).map(function(c,i){
              return (
                <div key={c.id||i} className="corpus-item">
                  <div><div className="corpus-flat">Flat {c.flat_id}</div><div className="corpus-date">{c.paid_date||"—"} · {c.mode||"—"}</div></div>
                  <div style={{textAlign:"right"}}>
                    <div className="corpus-amt">{fmtRupee(c.amount)}</div>
                    {!props.readOnly && <div style={{display:"flex",gap:4,marginTop:4}}>
                      {!props.readOnly && <button onClick={function(){openEdit("corpus",c);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--gold)"}}>✏️</button>}
                      {!props.readOnly && <button onClick={function(){deleteItem("corpus_payments",c.id);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--red)"}}>🗑</button>}
                    </div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Fixed Deposits ── */}
      {sec==="fd" && (
        <div style={{padding:"10px 16px 24px"}}>
          <div className="row-between" style={{marginBottom:10}}>
            <div style={{fontSize:12,color:"var(--muted)"}}>{(props.fdData||[]).length} FD account{(props.fdData||[]).length!==1?"s":""}</div>
            {!props.readOnly && <button className="add-btn" onClick={function(){openAdd("fd");}}>＋ Add FD</button>}
          </div>
          {(props.fdData||[]).map(function(fd,i){
            return (
              <div key={fd.id||i} className="fd-card" style={{marginBottom:12}}>
                <div className="fd-header" style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div>
                    <div className="fd-acc">A/c: {fd.account_no}</div>
                    <div className="fd-amt">{fmtRupee(fd.invested_amount)}</div>
                    <div className={"fd-status "+(fd.status==="matured"?"fd-matured":"fd-active")}>{fd.status==="matured"?"✓ Matured":"⏳ Active"}</div>
                  </div>
                  {!props.readOnly && <div style={{display:"flex",gap:6,marginTop:4}}>
                    <button onClick={function(){openEdit("fd",fd);}} style={{border:"none",background:"rgba(255,255,255,.15)",borderRadius:6,padding:"4px 10px",fontSize:12,cursor:"pointer",color:"#FFF"}}>✏️ Edit</button>
                    <button onClick={function(){deleteItem("fixed_deposits",fd.id);}} style={{border:"none",background:"rgba(255,255,255,.15)",borderRadius:6,padding:"4px 10px",fontSize:12,cursor:"pointer",color:"#FFC0C0"}}>🗑</button>
                  </div>}
                </div>
                <div>
                  {[["Invested",fmtRupee(fd.invested_amount)],["Invested Date",fd.invested_date||"—"],["Matured Amount",fd.matured_amount?fmtRupee(fd.matured_amount):"Not yet matured"],["Maturity Date",fd.matured_date||"—"],fd.matured_amount&&["Interest Earned",fmtRupee(fd.matured_amount-fd.invested_amount)]].filter(Boolean).map(function(row){
                    return <div key={row[0]} className="info-row"><span className="ir-label">{row[0]}</span><span className="ir-value">{row[1]}</span></div>;
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Add/Edit Sheet ── */}
      {showForm && (
        <div className="overlay" onClick={function(){setShowForm(false);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div>
                <div className="sheet-title">{editing?"Edit":"Add"} {formType==="other"?"Income":formType==="corpus"?"Corpus Entry":"Fixed Deposit"}</div>
                <div className="sheet-sub">* required fields</div>
              </div>
              <button className="close-btn" onClick={function(){setShowForm(false);}}>✕</button>
            </div>
            <div className="sheet-body">
              {formType==="other" && <>
                <div className="form-group"><label className="form-label">Source *</label><input className="form-input" placeholder="e.g. Bank Interest, Gym Rent" value={form.source||""} onChange={function(e){setForm(function(p){return{...p,source:e.target.value};});}}/></div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Amount (₹) *</label><input className="form-input" type="number" placeholder="0" value={form.amount||""} onChange={function(e){setForm(function(p){return{...p,amount:e.target.value};});}}/></div>
                  <div className="form-group"><label className="form-label">Date Received</label><input className="form-input" type="date" value={form.received_date||""} onChange={function(e){setForm(function(p){return{...p,received_date:e.target.value};});}}/></div>
                </div>
              </>}

              {formType==="corpus" && <>
                <div className="form-group"><label className="form-label">Flat *</label>
                  <select className="form-input" value={form.flat_id||""} onChange={function(e){setForm(function(p){return{...p,flat_id:e.target.value};});}}>
                    <option value="">Select Flat</option>
                    {ALL_FLATS_LIST.map(function(f){return <option key={f} value={f}>{f}</option>;})}
                  </select>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Amount (₹) *</label><input className="form-input" type="number" placeholder="5000" value={form.amount||""} onChange={function(e){setForm(function(p){return{...p,amount:e.target.value};});}}/></div>
                  <div className="form-group"><label className="form-label">Date Paid</label><input className="form-input" type="date" value={form.paid_date||""} onChange={function(e){setForm(function(p){return{...p,paid_date:e.target.value};});}}/></div>
                </div>
                <div className="form-group"><label className="form-label">Mode</label>
                  <select className="form-input" value={form.mode||"Bank Transfer"} onChange={function(e){setForm(function(p){return{...p,mode:e.target.value};});}}>
                    {["Cash","UPI","NEFT","IMPS","Cheque","Bank Transfer"].map(function(m){return <option key={m}>{m}</option>;})}
                  </select>
                </div>
              </>}

              {formType==="fd" && <>
                <div className="form-group"><label className="form-label">Account Number *</label><input className="form-input" placeholder="e.g. 270213007407" value={form.account_no||""} onChange={function(e){setForm(function(p){return{...p,account_no:e.target.value};});}}/></div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Invested Amount *</label><input className="form-input" type="number" placeholder="0" value={form.invested_amount||""} onChange={function(e){setForm(function(p){return{...p,invested_amount:e.target.value};});}}/></div>
                  <div className="form-group"><label className="form-label">Invested Date</label><input className="form-input" type="date" value={form.invested_date||""} onChange={function(e){setForm(function(p){return{...p,invested_date:e.target.value};});}}/></div>
                </div>
                <div style={{padding:"10px 0 6px",fontSize:12,fontWeight:600,color:"var(--muted)",letterSpacing:".5px",textTransform:"uppercase"}}>Maturity details (fill when FD matures)</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Matured Amount</label><input className="form-input" type="number" placeholder="Leave blank if active" value={form.matured_amount||""} onChange={function(e){setForm(function(p){return{...p,matured_amount:e.target.value};});}}/></div>
                  <div className="form-group"><label className="form-label">Maturity Date</label><input className="form-input" type="date" value={form.matured_date||""} onChange={function(e){setForm(function(p){return{...p,matured_date:e.target.value};});}}/></div>
                </div>
              </>}

              <button className="btn btn-success" onClick={saveForm} disabled={saving}>{saving?<span className="spinner"/>:(editing?"✅ Update":"✅ Save")}</button>
              <button className="btn btn-secondary mt10" onClick={function(){setShowForm(false);}}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ExpensesTab(props) {
  var [viewAll, setViewAll]   = useState(false);
  var [showForm, setShowForm] = useState(false);
  var [editing, setEditing]   = useState(null);
  var [saving, setSaving]     = useState(false);
  var [deleting, setDeleting] = useState(null);
  var CATS = ["Salary","Electricity","Sewage","Repairs","Cleaning","Maintenance","Staff Welfare","Admin","Other"];
  var emptyForm = {vendor:"",category:"Salary",amount:"",expense_date:"",billing_month:props.selMonth,invoice_no:""};
  var [form, setForm]         = useState(emptyForm);

  var displayed = viewAll ? (props.allExpenses||[]) : (props.monthExp||[]);
  var total = displayed.reduce(function(s,e){return s+e.amount;},0);
  var bycat = {};
  displayed.forEach(function(e){ bycat[e.category]=(bycat[e.category]||0)+e.amount; });

  function openAdd() { setForm({...emptyForm, billing_month:props.selMonth}); setEditing(null); setShowForm(true); }
  function openEdit(e) { setForm({vendor:e.vendor||"",category:e.category||"Other",amount:String(e.amount||""),expense_date:e.expense_date||"",billing_month:e.billing_month||props.selMonth,invoice_no:e.invoice_no||""}); setEditing(e); setShowForm(true); }

  async function saveExpense() {
    if (!form.vendor || !form.amount || !form.expense_date) { props.showToast("⚠️ Fill vendor, amount and date"); return; }
    setSaving(true);
    var data = { vendor:form.vendor.trim(), category:form.category, amount:parseFloat(form.amount), expense_date:form.expense_date, billing_month:form.billing_month, invoice_no:form.invoice_no.trim()||null };
    var result;
    if (editing) result = await supabase.from("expenses").update(data).eq("id", editing.id);
    else result = await supabase.from("expenses").insert(data);
    setSaving(false);
    if (result.error) { props.showToast("❌ "+result.error.message); return; }
    props.showToast(editing ? "✅ Expense updated!" : "✅ Expense added!");
    setShowForm(false);
    await props.reload();
  }

  async function deleteExpense(e) {
    if (!window.confirm("Delete this expense? This cannot be undone.")) return;
    setDeleting(e.id);
    await supabase.from("expenses").delete().eq("id", e.id);
    setDeleting(null);
    props.showToast("🗑 Expense deleted");
    await props.reload();
  }

  return (
    <>
      {!viewAll && <MonthSelector selMonth={props.selMonth} setSelMonth={props.setSelMonth}/>}
      <div style={{padding:"0 16px 10px",marginTop:viewAll?14:0}}>
        <div className="card">
          <div style={{padding:"14px 16px 12px"}}>
            <div style={{fontSize:10,letterSpacing:"1.2px",textTransform:"uppercase",color:"var(--muted)",marginBottom:6,fontWeight:700}}>{viewAll?"All-Time Expenses":"Expenses – "+monthLabel(props.selMonth)}</div>
            <div style={{fontSize:26,fontWeight:700,fontFamily:"'Playfair Display',serif",color:"var(--red)"}}>{fmtRupee(total)}</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:10}}>
              {Object.keys(bycat).sort(function(a,b){return bycat[b]-bycat[a];}).map(function(c){
                return <div key={c} style={{background:"var(--bg)",borderRadius:7,padding:"4px 10px",fontSize:11,fontWeight:600}}>{catEmoji(c)} {c}: {fmtRupee(bycat[c])}</div>;
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="section row-between">
        <div className="sec-title" style={{marginBottom:0}}>{viewAll?"All Expenses ("+(props.allExpenses||[]).length+")":monthLabel(props.selMonth)+" ("+(props.monthExp||[]).length+")"}</div>
        <div style={{display:"flex",gap:8}}>
          {!props.readOnly && <button className="add-btn" onClick={openAdd}>＋ Add</button>}
          <button className="add-btn" style={{background:viewAll?"var(--muted)":"var(--gold)"}} onClick={function(){setViewAll(function(v){return !v;});}}>
            {viewAll?"📅 Month":"📋 All"}
          </button>
        </div>
      </div>

      <div className="px16 mb14 mt10">
        <div className="card">
          {displayed.length===0 && <div className="empty"><div className="empty-icon">💳</div><div>No expenses for this {viewAll?"period":"month"}</div></div>}
          {displayed.map(function(e,i){
            return (
              <div key={e.id||i} className="exp-item" style={{position:"relative"}}>
                <div className="exp-icon">{catEmoji(e.category)}</div>
                <div className="exp-info"><div className="exp-vendor">{e.vendor}</div><div className="exp-cat">{e.category}{e.billing_month?" · "+monthLabel(e.billing_month):""}{e.invoice_no?" · "+e.invoice_no:""}</div></div>
                <div className="exp-right" style={{textAlign:"right"}}>
                  <div className="exp-amount">{fmtRupee(e.amount)}</div>
                  <div className="exp-date">{e.expense_date}</div>
                  {!props.readOnly && <div style={{display:"flex",gap:4,marginTop:4,justifyContent:"flex-end"}}>
                    {!props.readOnly && <button onClick={function(){openEdit(e);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--gold)"}}>✏️ Edit</button>}
                    <button onClick={function(){deleteExpense(e);}} disabled={deleting===e.id} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--red)"}}>🗑</button>
                  </div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showForm && (
        <div className="overlay" onClick={function(){setShowForm(false);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div><div className="sheet-title">{editing?"Edit Expense":"Add Expense"}</div><div className="sheet-sub">All fields marked * are required</div></div>
              <button className="close-btn" onClick={function(){setShowForm(false);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div className="form-group"><label className="form-label">Vendor / Description *</label><input className="form-input" placeholder="e.g. TNEB, CleanPro" value={form.vendor} onChange={function(e){setForm(function(p){return{...p,vendor:e.target.value};});}}/></div>
              <div className="form-group"><label className="form-label">Category *</label>
                <select className="form-input" value={form.category} onChange={function(e){setForm(function(p){return{...p,category:e.target.value};});}}>
                  {CATS.map(function(c){return <option key={c}>{c}</option>;})}
                </select>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div className="form-group"><label className="form-label">Amount (₹) *</label><input className="form-input" type="number" placeholder="0" value={form.amount} onChange={function(e){setForm(function(p){return{...p,amount:e.target.value};});}}/></div>
                <div className="form-group"><label className="form-label">Date *</label><input className="form-input" type="date" value={form.expense_date} onChange={function(e){setForm(function(p){return{...p,expense_date:e.target.value};});}}/></div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div className="form-group"><label className="form-label">Billing Month</label>
                  <select className="form-input" value={form.billing_month} onChange={function(e){setForm(function(p){return{...p,billing_month:e.target.value};});}}>
                    {ALL_MONTHS.slice().reverse().map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Invoice No</label><input className="form-input" placeholder="Optional" value={form.invoice_no} onChange={function(e){setForm(function(p){return{...p,invoice_no:e.target.value};});}}/></div>
              </div>
              <button className="btn btn-success" onClick={saveExpense} disabled={saving}>{saving?<span className="spinner"/>:(editing?"✅ Update Expense":"✅ Save Expense")}</button>
              <button className="btn btn-secondary mt10" onClick={function(){setShowForm(false);}}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── InfoTab ────────────────────────────────────────────────────
function InfoTab(props) {
  var [sec, setSec] = useState("slabs");
  var [showForm, setShowForm] = useState(false);
  var [formType, setFormType] = useState("slab");
  var [editing, setEditing] = useState(null);
  var [saving, setSaving] = useState(false);
  var [form, setForm] = useState({});
  var [recalcResult, setRecalcResult] = useState(null);
  var [recalcRunning, setRecalcRunning] = useState(false);

  function openAdd(type) { setFormType(type); setEditing(null); setForm({}); setShowForm(true); setRecalcResult(null); }
  function openEdit(type, item) { setFormType(type); setEditing(item); setForm(Object.assign({},item)); setShowForm(true); setRecalcResult(null); }

  async function saveForm() {
    setSaving(true);
    var result;
    if (formType==="slab") {
      if (!form.start_month||!form.charge_1bhk||!form.charge_2bhk||!form.charge_3bhk) {
        props.showToast("⚠️ Fill all fields"); setSaving(false); return;
      }
      var data = { start_month:form.start_month, end_month:form.end_month||null,
        charge_1bhk:parseInt(form.charge_1bhk), charge_2bhk:parseInt(form.charge_2bhk), charge_3bhk:parseInt(form.charge_3bhk) };
      result = editing
        ? await supabase.from("maintenance_slabs").update(data).eq("id",editing.id)
        : await supabase.from("maintenance_slabs").insert(data);
    } else if (formType==="eb") {
      var data = { block_name:form.block_name, service_no:form.service_no, notes:form.notes||null };
      result = editing
        ? await supabase.from("eb_details").update(data).eq("id",editing.id)
        : await supabase.from("eb_details").insert(data);
    } else if (formType==="employee") {
      var data = { name:form.name, role:form.role||null, salary:parseInt(form.salary),
        joined_date:form.joined_date||null, active:form.active!==false };
      result = editing
        ? await supabase.from("employee_details").update(data).eq("id",editing.id)
        : await supabase.from("employee_details").insert(data);
    } else if (formType==="aptinfo" || formType==="bankinfo") {
      // Both forms are stored as key/value rows in apartment_info (the Bank form used to have no save branch at all)
      var keys = Object.keys(form);
      for (var i=0;i<keys.length;i++) {
        await supabase.from("apartment_info").upsert({key:keys[i],value:String(form[keys[i]])},{onConflict:"key"});
      }
      props.showToast("✅ Info saved!"); setSaving(false); setShowForm(false); await props.reload(); return;
    }
    setSaving(false);
    if (result&&result.error) { props.showToast("❌ "+result.error.message); return; }
    props.showToast(editing?"✅ Updated!":"✅ Added!");
    setShowForm(false);
    await props.reload();
  }

  async function deleteItem(table, id) {
    if (!window.confirm("Delete this entry?")) return;
    await supabase.from(table).delete().eq("id",id);
    props.showToast("🗑 Deleted");
    await props.reload();
  }

  // Recalculate bills when slab changes
  async function recalculateBills(slab) {
    setRecalcRunning(true);
    setRecalcResult(null);
    var endM = slab.end_month || new Date().getFullYear()+"-"+String(new Date().getMonth()+1).padStart(2,"0");
    var {data:bills} = await supabase.from("bills").select("*,flats(bhk_type)")
      .gte("billing_month", slab.start_month).lte("billing_month", endM);
    if (!bills) { setRecalcRunning(false); return; }
    // Also fetch actual payments to know what was really paid
    var {data:actualPayments} = await supabase.from("payments").select("flat_id,billing_month,amount_paid");
    var paidMap = {};
    (actualPayments||[]).forEach(function(p){ paidMap[p.flat_id+"|"+p.billing_month] = p.amount_paid; });
    var changes = [];
    for (var i=0;i<bills.length;i++) {
      var b = bills[i];
      var bhk = b.flats?.bhk_type;
      if (!bhk) continue;
      var newCharge = bhk==="1BHK"?slab.charge_1bhk:bhk==="2BHK"?slab.charge_2bhk:slab.charge_3bhk;
      if (newCharge === b.total_amount) continue; // no change needed
      var diff = newCharge - b.total_amount;
      var paidAmt = paidMap[b.flat_id+"|"+b.billing_month] || 0;
      var newStatus, newArrears;
      if (paidAmt >= newCharge) {
        // Fully paid even at new price — mark as paid, no arrears
        newStatus = "paid"; newArrears = 0;
      } else if (paidAmt > 0) {
        // Partially paid — owe the difference
        newStatus = "overdue"; newArrears = newCharge - paidAmt;
      } else {
        // Not paid — overdue for full new amount
        newStatus = "overdue"; newArrears = newCharge;
      }
      // Only include if something actually changes
      if (newCharge !== b.total_amount || newStatus !== b.status || newArrears !== b.arrears) {
        changes.push({flat_id:b.flat_id,billing_month:b.billing_month,
          old:b.total_amount,newAmt:newCharge,diff,
          oldStatus:b.status,newStatus,newArrears,paidAmt});
      }
    }
    setRecalcResult(changes);
    setRecalcRunning(false);
  }

  async function applyRecalc(slab) {
    if (!recalcResult||recalcResult.length===0) return;
    setRecalcRunning(true);
    for (var i=0;i<recalcResult.length;i++) {
      var c = recalcResult[i];
      await supabase.from("bills").update({
        total_amount: c.newAmt,
        status: c.newStatus,
        arrears: c.newArrears,
        amount_paid: c.paidAmt||0,
        variance: c.paidAmt ? (c.paidAmt - c.newAmt) : 0
      }).eq("flat_id",c.flat_id).eq("billing_month",c.billing_month);
    }
    props.showToast("✅ Bills recalculated — "+recalcResult.length+" bills updated");
    setRecalcResult(null);
    setRecalcRunning(false);
    await props.reload();
  }

  var G = { padding:"10px 16px 24px" };

  return (
    <>
      <div style={{background:"linear-gradient(135deg,#1A1410,#2C2018)",margin:"14px 16px 0",borderRadius:16,padding:"16px 18px"}}>
        <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:8}}>Apartment Information</div>
        <div style={{color:"#FFF",fontSize:20,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{props.aptInfo.name||"Antony Pallazo"}</div>
        <div style={{color:"rgba(255,255,255,.5)",fontSize:12,marginTop:4}}>{props.aptInfo.address||""}</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:16,marginTop:10}}>
          {[
            ["Total Flats", props.aptInfo.total_flats||30],
            ["Due Day",     props.aptInfo.due_day||"10"],
            ["3 BHK",       (props.flats||[]).filter(function(f){return f.bhk_type==="3BHK";}).length||6],
            ["2 BHK",       (props.flats||[]).filter(function(f){return f.bhk_type==="2BHK";}).length||17],
            ["1 BHK",       (props.flats||[]).filter(function(f){return f.bhk_type==="1BHK";}).length||7],
          ].map(function(x){
            return <div key={x[0]}><div style={{color:"rgba(255,255,255,.4)",fontSize:10}}>{x[0]}</div><div style={{color:"#FFF",fontWeight:700,fontSize:14,marginTop:2}}>{x[1]}</div></div>;
          })}
        </div>
        {!props.readOnly && <button onClick={function(){openAdd("aptinfo");setForm(Object.assign({},props.aptInfo));}}
          style={{marginTop:12,background:"rgba(255,255,255,.15)",color:"#FFF",border:"none",borderRadius:8,padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer"}}>
          ✏️ Edit Info
        </button>}
      </div>

      <div className="income-tabs">
        {[["slabs","🏠 Maintenance"],["eb","⚡ EB"],["employees","👷 Staff"],["bank","🏦 Bank"]].map(function(x){
          return <button key={x[0]} className={"income-tab"+(sec===x[0]?" active":"")} onClick={function(){setSec(x[0]);}}>{x[1]}</button>;
        })}
      </div>

      {/* ── Maintenance Slabs ── */}
      {sec==="slabs" && (
        <div style={G}>
          {!props.readOnly && <div style={{background:"#FFF9E6",border:"1.5px solid #D4A853",borderRadius:12,padding:"12px 14px",marginBottom:14,fontSize:12,color:"#7A5C00",lineHeight:1.7}}>
            <b>⚠️ Important:</b> When changing maintenance amount, set the <b>End Month</b> on the old slab, then add a new slab with the new amount and <b>Start Month</b>. Then use <b>Recalculate Bills</b> to update all affected bills — flats that paid advance will show the difference as overdue.
          </div>}
          <div className="row-between" style={{marginBottom:10}}>
            <div style={{fontSize:12,color:"var(--muted)"}}>{(props.maintenanceSlabs||[]).length} slabs</div>
            {!props.readOnly && <button className="add-btn" onClick={function(){openAdd("slab");}}>＋ Add Slab</button>}
          </div>
          <div className="card">
            {(props.maintenanceSlabs||[]).map(function(s,i){
              return (
                <div key={s.id||i} style={{borderBottom:"1px solid var(--border)"}}>
                  <div style={{padding:"12px 16px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                      <div>
                        <div style={{fontWeight:700,fontSize:14}}>{monthLabel(s.start_month)} → {s.end_month?monthLabel(s.end_month):<span style={{color:"var(--green)",fontWeight:700}}>Present</span>}</div>
                        <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>Active slab</div>
                      </div>
                      {!props.readOnly && <div style={{display:"flex",gap:6}}>
                        {!props.readOnly && <button onClick={function(){openEdit("slab",s);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"4px 10px",fontSize:12,cursor:"pointer",color:"var(--gold)"}}>✏️</button>}
                        {!props.readOnly && <button onClick={function(){deleteItem("maintenance_slabs",s.id);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"4px 10px",fontSize:12,cursor:"pointer",color:"var(--red)"}}>🗑</button>}
                      </div>}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
                      {[["1 BHK","₹"+s.charge_1bhk],["2 BHK","₹"+s.charge_2bhk],["3 BHK","₹"+s.charge_3bhk]].map(function(x){
                        return <div key={x[0]} style={{background:"var(--bg)",borderRadius:8,padding:"8px 10px",textAlign:"center"}}>
                          <div style={{fontSize:10,color:"var(--muted)"}}>{x[0]}</div>
                          <div style={{fontWeight:700,fontSize:15,color:"var(--gold)",marginTop:2}}>{x[1]}</div>
                        </div>;
                      })}
                    </div>
                    {!props.readOnly && <button onClick={function(){recalculateBills(s);}}
                      disabled={recalcRunning}
                      style={{marginTop:10,width:"100%",border:"1.5px solid var(--gold)",background:"#FFF9E6",color:"var(--gold)",borderRadius:8,padding:"8px",fontSize:12,fontWeight:600,cursor:"pointer"}}>
                      {recalcRunning?"⏳ Checking...":"🔄 Preview Bill Recalculation"}
                    </button>}
                    {!props.readOnly && recalcResult && recalcResult.length===0 && (
                      <div style={{marginTop:8,padding:"8px 10px",background:"#E8F5EE",borderRadius:8,fontSize:12,color:"var(--green)"}}>✅ All bills already correct for this slab</div>
                    )}
                    {!props.readOnly && recalcResult && recalcResult.length>0 && (
                      <div style={{marginTop:8}}>
                        <div style={{fontSize:12,fontWeight:600,marginBottom:6,color:"var(--red)"}}>{recalcResult.length} bills need updating:</div>
                        <div style={{maxHeight:160,overflowY:"auto",borderRadius:8,border:"1px solid var(--border)"}}>
                          {recalcResult.map(function(c){
                            var isAdvancePaid = c.paidAmt > 0 && c.oldStatus==="paid";
                            return <div key={c.flat_id+c.billing_month} style={{display:"flex",justifyContent:"space-between",padding:"6px 10px",borderBottom:"1px solid var(--border)",fontSize:12}}>
                              <span>
                                Flat {c.flat_id} · {monthLabel(c.billing_month)}
                                {isAdvancePaid && <span style={{fontSize:10,background:"#FFF9E6",color:"var(--gold)",borderRadius:4,padding:"1px 5px",marginLeft:6,fontWeight:600}}>advance</span>}
                              </span>
                              <span style={{color:c.newStatus==="paid"?"var(--green)":c.diff>0?"var(--red)":"var(--gold)",fontWeight:600}}>
                                ₹{c.old}→₹{c.newAmt}
                                {c.newStatus==="paid" ? " ✅ stays paid"
                                  : c.paidAmt>0 ? " ⚠️ short ₹"+(c.newAmt-c.paidAmt)
                                  : " +₹"+c.diff+" owed"}
                              </span>
                            </div>;
                          })}
                        </div>
                        <button onClick={function(){
                          var paidCount = recalcResult.filter(function(c){return c.newStatus==="paid";}).length;
                          var overdueCount = recalcResult.filter(function(c){return c.newStatus==="overdue";}).length;
                          var msg = "You are about to update "+recalcResult.length+" bills:\n"+
                            (paidCount>0?"• "+paidCount+" bills restored to PAID\n":"")+
                            (overdueCount>0?"• "+overdueCount+" bills marked OVERDUE\n":"")+
                            "\nThis cannot be undone. Continue?";
                          if(window.confirm(msg)) applyRecalc(s);
                        }}
                          style={{marginTop:8,width:"100%",border:"none",background:"var(--red)",color:"#FFF",borderRadius:8,padding:"10px",fontSize:13,fontWeight:700,cursor:"pointer"}}>
                          ⚡ Apply — Update {recalcResult.length} Bills
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── EB Details ── */}
      {sec==="eb" && (
        <div style={G}>
          <div className="row-between" style={{marginBottom:10}}>
            <div style={{fontSize:12,color:"var(--muted)"}}>{(props.ebDetails||[]).length} blocks</div>
            {!props.readOnly && <button className="add-btn" onClick={function(){openAdd("eb");}}>＋ Add Block</button>}
          </div>
          <div className="card">
            {(props.ebDetails||[]).map(function(e,i){
              return (
                <div key={e.id||i} className="info-row">
                  <div>
                    <div style={{fontWeight:600,fontSize:13}}>{e.block_name}</div>
                    <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{e.notes||"EB Service Number"}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:700,fontSize:14,fontFamily:"monospace"}}>{e.service_no}</div>
                    <div style={{display:"flex",gap:4,marginTop:4,justifyContent:"flex-end"}}>
                      {!props.readOnly && <button onClick={function(){openEdit("eb",e);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--gold)"}}>✏️</button>}
                      {!props.readOnly && <button onClick={function(){deleteItem("eb_details",e.id);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--red)"}}>🗑</button>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Employees ── */}
      {sec==="employees" && (
        <div style={G}>
          <div style={{background:"var(--card)",borderRadius:12,padding:"14px 16px",border:"1px solid var(--border)",marginBottom:14}}>
            <div style={{fontSize:10,color:"var(--muted)",letterSpacing:"1px",textTransform:"uppercase",marginBottom:6}}>Monthly Salary Total</div>
            <div style={{fontSize:24,fontWeight:700,fontFamily:"'Playfair Display',serif",color:"var(--red)"}}>
              {fmtRupee((props.employeeDetails||[]).filter(function(e){return e.active;}).reduce(function(s,e){return s+e.salary;},0))}
            </div>
            <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{(props.employeeDetails||[]).filter(function(e){return e.active;}).length} active employees</div>
          </div>
          <div className="row-between" style={{marginBottom:10}}>
            <div style={{fontSize:12,color:"var(--muted)"}}>{(props.employeeDetails||[]).length} employees</div>
            {!props.readOnly && <button className="add-btn" onClick={function(){openAdd("employee");}}>＋ Add Employee</button>}
          </div>
          <div className="card">
            {(props.employeeDetails||[]).map(function(e,i){
              return (
                <div key={e.id||i} className="info-row">
                  <div>
                    <div style={{fontWeight:600,fontSize:13}}>{e.name}</div>
                    <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{e.role||"—"} {!e.active?"· Inactive":""}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:700,fontSize:14,color:"var(--red)"}}>{fmtRupee(e.salary)}/mo</div>
                    <div style={{display:"flex",gap:4,marginTop:4,justifyContent:"flex-end"}}>
                      {!props.readOnly && <button onClick={function(){openEdit("employee",e);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--gold)"}}>✏️</button>}
                      {!props.readOnly && <button onClick={function(){deleteItem("employee_details",e.id);}} style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontSize:11,cursor:"pointer",color:"var(--red)"}}>🗑</button>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}


      {/* ── Bank Account ── */}
      {sec==="bank" && (
        <div style={G}>
          <div style={{background:"linear-gradient(135deg,#0A2A4A,#0D3B6E)",borderRadius:14,padding:"18px 16px",marginBottom:14}}>
            <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:8}}>Association Bank Account</div>
            <div style={{color:"#FFF",fontSize:15,fontWeight:700,lineHeight:1.5}}>{props.aptInfo.acc_name||"PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION – MEDAVAKKAM"}</div>
          </div>
          <div className="card" style={{marginBottom:14}}>
            {[
              ["Account Number", props.aptInfo.acc_no    || "270201000458"],
              ["Bank",          props.aptInfo.bank_name  || "ICICI BANK LTD"],
              ["Branch",        props.aptInfo.branch     || "KOVILAMBAKKAM"],
              ["IFSC Code",     props.aptInfo.ifsc       || "ICIC0002702"],
              ["UPI ID",        props.aptInfo.upi_id     || "pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"],
            ].map(function(row){
              return (
                <div key={row[0]} className="info-row" style={{flexWrap:"wrap",gap:4}}>
                  <span className="ir-label" style={{flexShrink:0,minWidth:110}}>{row[0]}</span>
                  <span className="ir-value" style={{wordBreak:"break-all",fontFamily:row[0]==="Account Number"||row[0]==="IFSC Code"?"monospace":"inherit",letterSpacing:row[0]==="Account Number"?"1.5px":"inherit"}}>{row[1]}</span>
                </div>
              );
            })}
          </div>
          {!props.readOnly && <button onClick={function(){setFormType("bankinfo");setEditing(null);setForm(Object.assign({},props.aptInfo));setShowForm(true);}}
            className="btn btn-secondary">✏️ Edit Bank Details</button>}
        </div>
      )}

      {/* ── Add/Edit Sheet ── */}
      {showForm && (
        <div className="overlay" onClick={function(){setShowForm(false);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div><div className="sheet-title">{editing?"Edit":"Add"} {formType==="slab"?"Maintenance Slab":formType==="eb"?"EB Details":formType==="employee"?"Employee":"Apartment Info"}</div></div>
              <button className="close-btn" onClick={function(){setShowForm(false);}}>✕</button>
            </div>
            <div className="sheet-body">
              {formType==="slab" && <>
                <div style={{background:"#FFF9E6",borderRadius:8,padding:"10px 12px",marginBottom:14,fontSize:12,color:"#7A5C00"}}>
                  To change rates mid-year: set <b>End Month</b> on this slab, then add a new slab with the new rates and correct Start Month.
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Start Month *</label><input className="form-input" type="month" value={form.start_month||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{start_month:e.target.value});})}}/></div>
                  <div className="form-group"><label className="form-label">End Month (blank = present)</label><input className="form-input" type="month" value={form.end_month||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{end_month:e.target.value||null});})}}/></div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">1 BHK (₹) *</label><input className="form-input" type="number" value={form.charge_1bhk||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{charge_1bhk:e.target.value});})}}/></div>
                  <div className="form-group"><label className="form-label">2 BHK (₹) *</label><input className="form-input" type="number" value={form.charge_2bhk||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{charge_2bhk:e.target.value});})}}/></div>
                  <div className="form-group"><label className="form-label">3 BHK (₹) *</label><input className="form-input" type="number" value={form.charge_3bhk||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{charge_3bhk:e.target.value});})}}/></div>
                </div>
              </>}
              {formType==="eb" && <>
                <div className="form-group"><label className="form-label">Block Name *</label><input className="form-input" placeholder="e.g. A Block" value={form.block_name||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{block_name:e.target.value});})}}/></div>
                <div className="form-group"><label className="form-label">EB Service Number *</label><input className="form-input" placeholder="e.g. 9331118361" value={form.service_no||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{service_no:e.target.value});})}}/></div>
                <div className="form-group"><label className="form-label">Notes</label><input className="form-input" placeholder="Optional" value={form.notes||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{notes:e.target.value});})}}/></div>
              </>}
              {formType==="employee" && <>
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{name:e.target.value});})}}/></div>
                <div className="form-group"><label className="form-label">Role</label><input className="form-input" placeholder="e.g. Security, Housekeeping" value={form.role||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{role:e.target.value});})}}/></div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Monthly Salary (₹) *</label><input className="form-input" type="number" value={form.salary||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{salary:e.target.value});})}}/></div>
                  <div className="form-group"><label className="form-label">Joined Date</label><input className="form-input" type="date" value={form.joined_date||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{joined_date:e.target.value});})}}/></div>
                </div>
                <div className="form-group">
                  <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:13}}>
                    <input type="checkbox" checked={form.active!==false} onChange={function(e){setForm(function(p){return Object.assign({},p,{active:e.target.checked});});}}/> Active Employee
                  </label>
                </div>
              </>}
              {formType==="aptinfo" && <>
                <div className="form-group"><label className="form-label">Apartment Name</label><input className="form-input" value={form.name||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{name:e.target.value});})}}/></div>
                <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{address:e.target.value});})}}/></div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Total Flats</label><input className="form-input" type="number" value={form.total_flats||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{total_flats:e.target.value});})}}/></div>
                  <div className="form-group"><label className="form-label">Due Day of Month</label><input className="form-input" type="number" min="1" max="31" value={form.due_day||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{due_day:e.target.value});})}}/></div>
                  <div className="form-group"><label className="form-label">Corpus per Flat (₹)</label><input className="form-input" type="number" value={form.corpus_per_flat||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{corpus_per_flat:e.target.value});})}}/></div>
                </div>
              </>}
              {formType==="bankinfo" && <>
                <div className="form-group"><label className="form-label">Account Name</label><input className="form-input" value={form.acc_name||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{acc_name:e.target.value});})}}/></div>
                <div className="form-group"><label className="form-label">Account Number</label><input className="form-input" placeholder="e.g. 270201000458" value={form.acc_no||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{acc_no:e.target.value});})}}/></div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">Bank Name</label><input className="form-input" value={form.bank_name||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{bank_name:e.target.value});})}}/></div>
                  <div className="form-group"><label className="form-label">Branch</label><input className="form-input" value={form.branch||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{branch:e.target.value});})}}/></div>
                </div>
                <div className="form-group"><label className="form-label">IFSC Code</label><input className="form-input" placeholder="e.g. ICIC0002702" value={form.ifsc||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{ifsc:e.target.value});})}}/></div>
                <div className="form-group"><label className="form-label">UPI ID</label><input className="form-input" placeholder="e.g. name@icici" value={form.upi_id||""} onChange={function(e){setForm(function(p){return Object.assign({},p,{upi_id:e.target.value});})}}/></div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div className="form-group"><label className="form-label">UPI payee name</label><input className="form-input" placeholder="as registered with the bank" value={form.upi_name||""} onChange={function(e){var v=e.target.value;setForm(function(p){return Object.assign({},p,{upi_name:v});});}}/></div>
                  <div className="form-group"><label className="form-label">UPI merchant code</label><input className="form-input" placeholder="4 digits, e.g. 8641" inputMode="numeric" value={form.upi_mcc||""} onChange={function(e){var v=e.target.value;setForm(function(p){return Object.assign({},p,{upi_mcc:v});});}}/></div>
                </div>
                <div style={{fontSize:11,color:"var(--muted)",margin:"-4px 0 12px",lineHeight:1.5}}>The merchant code (MCC) and payee name are in your bank's UPI QR code. Google Pay needs them for a business UPI ID. Leave blank to use the defaults.</div>
              </>}
              <button className="btn btn-success" onClick={saveForm} disabled={saving}>{saving?<span className="spinner"/>:(editing?"✅ Update":"✅ Save")}</button>
              <button className="btn btn-secondary mt10" onClick={function(){setShowForm(false);}}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── ResidentPortal ─────────────────────────────────────────────
function ResidentPortal(props) {
  var flatId  = props.profile.flat_id;
  var isOwner = props.profile.role === "owner";

  // ── State ──────────────────────────────────────────────────
  var [tab, setTab]         = useState("home");
  var [loading, setLoading] = useState(true);
  var [toast, setToast]     = useState(null);
  var [bills, setBills]     = useState([]);
  var [payments, setPayments]     = useState([]);
  var [submissions, setSubmissions] = useState([]);
  var [notifications, setNotifications] = useState([]);
  var [file, setFile]       = useState(null);
  var [showPayForm, setShowPayForm] = useState(false);
  var [saving, setSaving]   = useState(false);
  var [payForm, setPayForm] = useState({
    billing_month:getCurrentMonth(), amount:"", mode:"UPI",
    reference:"", notes:"",
    transaction_date:new Date().toISOString().split("T")[0],
    payType:"single", months:[]
  });
  // Change password
  var [showChangePass, setShowChangePass] = useState(false);
  var [passForm, setPassForm] = useState({current:"",next:"",confirm:""});
  var [passSaving, setPassSaving] = useState(false);
  var [passErr, setPassErr] = useState("");
  // Info data (loaded when info tab clicked)
  var [resSlabs, setResSlabs]     = useState([]);
  var [resAptInfo, setResAptInfo] = useState({});
  var [ownerEB, setOwnerEB]       = useState([]);
  var [ownerStaff, setOwnerStaff] = useState([]);
  // Owner financial data
  var [ownerExpenses, setOwnerExpenses] = useState([]);
  var [ownerIncome, setOwnerIncome]     = useState([]);
  var [ownerCorpus, setOwnerCorpus]     = useState([]);
  var [ownerFD, setOwnerFD]             = useState([]);
  var [ownerPayments, setOwnerPayments] = useState([]);
  var [ownerMonthlySummary, setOwnerMonthlySummary] = useState([]);
  var [ownerOverdue, setOwnerOverdue]   = useState([]);
  var [ownerSelMonth, setOwnerSelMonth] = useState(getCurrentMonth());
  var [pendingCount, setPendingCount]   = useState(0);

  function showToast(msg) { setToast(msg); setTimeout(function(){ setToast(null); }, 2800); }

  // ── Load resident flat data ────────────────────────────────
  async function loadResidentData() {
    setLoading(true);
    try {
      var [b, p, s, n] = await Promise.all([
        supabase.from("flat_month_status").select("*").eq("flat_id",flatId).order("billing_month",{ascending:false}),
        supabase.from("payments").select("*").eq("flat_id",flatId).order("payment_date",{ascending:false}),
        supabase.from("payment_submissions").select("*").eq("flat_id",flatId).order("created_at",{ascending:false}),
        supabase.from("notifications").select("*").eq("user_id",props.profile.id).order("created_at",{ascending:false}).limit(30),
      ]);
      if(b.data) setBills(b.data);
      if(p.data) setPayments(p.data);
      if(s.data) setSubmissions(s.data);
      if(n.data) setNotifications(n.data);
    } catch(e) { console.error("loadResidentData error:", e); }
    setLoading(false);
  }

  // ── Load owner financial data (separate, non-blocking) ────
  function loadOwnerData() {
    Promise.all([
      supabase.from("expenses").select("*").order("expense_date",{ascending:false}).limit(500),
      supabase.from("other_income").select("*").order("received_date",{ascending:false}),
      supabase.from("corpus_payments").select("*").order("paid_date",{ascending:false}),
      supabase.from("fixed_deposits").select("*").order("invested_date",{ascending:false}),
      supabase.from("monthly_summary").select("*").order("billing_month",{ascending:false}),
      supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month"),
    ]).then(function(r){
      if(r[0].data) setOwnerExpenses(r[0].data);
      if(r[1].data) setOwnerIncome(r[1].data);
      if(r[2].data) setOwnerCorpus(r[2].data);
      if(r[3].data) setOwnerFD(r[3].data);
      if(r[4].data) setOwnerMonthlySummary(r[4].data);
      if(r[5].data) setOwnerOverdue(r[5].data);
    }).catch(function(e){ console.error("loadOwnerData error:", e); });
  }

  // ── Load info tab data ─────────────────────────────────────
  function loadInfoData() {
    Promise.all([
      supabase.from("maintenance_slabs").select("*").order("start_month"),
      supabase.from("apartment_info").select("*"),
      supabase.from("eb_details").select("*").order("block_name"),
      supabase.from("employee_details").select("*").order("name"),
      supabase.from("pending_approvals_summary").select("*").single(),
    ]).then(function(r){
      if(r[0].data) setResSlabs(r[0].data);
      if(r[1].data){ var ai={}; r[1].data.forEach(function(x){ai[x.key]=x.value;}); setResAptInfo(ai); }
      if(r[2].data) setOwnerEB(r[2].data);
      if(r[3].data) setOwnerStaff(r[3].data);
      if(r[4].data) setPendingCount((r[4].data.pending_registrations||0)+(r[4].data.pending_payments||0));
    }).catch(function(e){ console.error("loadInfoData error:", e); });
  }

  // ── Effects ────────────────────────────────────────────────
  useEffect(function(){
    loadResidentData();
    if(isOwner) {
      // Stagger owner data loads to avoid overwhelming connections
      setTimeout(loadOwnerData, 500);
      setTimeout(loadInfoData, 1000);
    } else {
      // Tenant: just load info (slabs + bank)
      setTimeout(loadInfoData, 500);
    }
  },[]);

  // When tab changes, reload relevant data
  useEffect(function(){
    if(tab==="info") loadInfoData();
    if(tab==="approvals" && isOwner) loadInfoData();
  },[tab]);

  // Poll every 15s for fresh submissions/notifications/bills
  useEffect(function(){
    var t = setInterval(function(){
      Promise.all([
        supabase.from("payment_submissions").select("*").eq("flat_id",flatId).order("created_at",{ascending:false}),
        supabase.from("notifications").select("*").eq("user_id",props.profile.id).order("created_at",{ascending:false}).limit(30),
        supabase.from("flat_month_status").select("*").eq("flat_id",flatId).order("billing_month",{ascending:false}),
      ]).then(function(r){
        if(r[0].data) setSubmissions(r[0].data);
        if(r[1].data) setNotifications(r[1].data);
        if(r[2].data) setBills(r[2].data);
      });
    }, 15000);
    return function(){ clearInterval(t); };
  },[]);

  // ── Change password ────────────────────────────────────────
  async function changePassword() {
    setPassErr("");
    if(!passForm.current||!passForm.next||!passForm.confirm){ setPassErr("Fill all fields"); return; }
    if(passForm.next!==passForm.confirm){ setPassErr("Passwords don't match"); return; }
    if(passForm.next.length<6){ setPassErr("Min 6 characters"); return; }
    setPassSaving(true);
    var chk = await supabase.from("resident_users").select("password_hash").eq("id",props.profile.id).single();
    if(chk.error||chk.data.password_hash!==passForm.current){ setPassErr("Current password incorrect"); setPassSaving(false); return; }
    await supabase.from("resident_users").update({password_hash:passForm.next}).eq("id",props.profile.id);
    await syncOwnAuthPassword(passForm.next);
    setPassSaving(false);
    showToast("✅ Password changed!");
    setShowChangePass(false);
    setPassForm({current:"",next:"",confirm:""});
  }

  // ── Submit payment ─────────────────────────────────────────
  async function submitPayment() {
    if(!payForm.transaction_date){ showToast("⚠️ Enter payment date"); return; }
    setSaving(true);
    var screenshotUrl = null;
    if(file){
      var fname = flatId+"-"+Date.now()+"."+file.name.split(".").pop();
      var up = await supabase.storage.from("payment-screenshots").upload(fname, file);
      if(!up.error){ screenshotUrl = supabase.storage.from("payment-screenshots").getPublicUrl(fname).data.publicUrl; }
    }
    if(payForm.payType==="advance"){
      var months = payForm.months||[];
      if(months.length===0){ showToast("⚠️ Select at least one month"); setSaving(false); return; }
      if(!payForm.amount||parseInt(payForm.amount)<=0){ showToast("⚠️ Enter amount"); setSaving(false); return; }
      var inserts = months.map(function(bm){
        return {flat_id:flatId,billing_month:bm,amount:parseInt(payForm.amount),mode:payForm.mode,
          reference_no:payForm.reference||null,notes:payForm.notes||null,
          screenshot_url:screenshotUrl,submitted_by:props.profile.id,status:"pending",
          transaction_date:payForm.transaction_date||null};
      });
      await supabase.from("payment_submissions").insert(inserts);
      await supabase.from("notifications").insert({user_id:null,type:"payment_submission",title:"Advance Payment Submitted",body:"Flat "+flatId+" submitted advance for "+months.length+" months",data:{flat_id:flatId}});
      showToast("✅ Advance payment submitted for "+months.length+" month(s)!");
    } else {
      if(!payForm.billing_month||!payForm.amount||!payForm.mode){ showToast("⚠️ Fill required fields"); setSaving(false); return; }
      await supabase.from("payment_submissions").insert({flat_id:flatId,billing_month:payForm.billing_month,amount:parseInt(payForm.amount),mode:payForm.mode,reference_no:payForm.reference||null,notes:payForm.notes||null,screenshot_url:screenshotUrl,submitted_by:props.profile.id,status:"pending",transaction_date:payForm.transaction_date||null});
      await supabase.from("notifications").insert({user_id:null,type:"payment_submission",title:"Payment Submitted",body:"Flat "+flatId+" submitted ₹"+payForm.amount+" for "+monthLabel(payForm.billing_month),data:{flat_id:flatId,billing_month:payForm.billing_month}});
      showToast("✅ Payment submitted! Awaiting admin approval.");
    }
    setSaving(false);
    setShowPayForm(false);
    setPayForm({billing_month:getCurrentMonth(),amount:"",mode:"UPI",reference:"",notes:"",transaction_date:new Date().toISOString().split("T")[0],payType:"single",months:[]});
    setFile(null);
    await loadResidentData();
  }

  // ── Derived state ──────────────────────────────────────────
  var today   = new Date();
  var curMonth = today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0");
  var overdueBills = bills.filter(function(b){ return b.status==="overdue" && b.billing_month <= curMonth; });
  var paidBills    = bills.filter(function(b){ return b.status==="paid"; });
  var totalDue     = overdueBills.reduce(function(s,b){ return s+(b.arrears||b.total_amount||0); },0);
  var unreadNotif  = notifications.filter(function(n){ return !n.is_read; }).length;

  if(loading) return <LoadingScreen msg="Loading your flat details…" dots/>;

  return (
    <>
      <style>{"\n.res-portal{max-width:430px;margin:0 auto;min-height:100vh;display:flex;flex-direction:column;background:var(--bg)}\n.res-header{background:linear-gradient(135deg,#1A1410 0%,#2C2018 100%);padding:0 20px;height:64px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:100}\n.res-tabs{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;height:68px;background:var(--card);border-top:1px solid var(--border);display:flex;align-items:stretch;justify-content:space-around;padding:0 4px 8px;z-index:100}\n"}</style>
      <div className="res-portal">
        <header className="res-header">
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:9,background:"linear-gradient(135deg,var(--gold),var(--gold-lt))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🏠</div>
            <div><div style={{color:"#FFF",fontWeight:700,fontSize:15}}>Flat {flatId}</div><div style={{color:"rgba(255,255,255,.45)",fontSize:10,textTransform:"uppercase",letterSpacing:1}}>{props.profile.name} · {props.profile.role}</div></div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button style={{width:36,height:36,borderRadius:9,border:"none",cursor:"pointer",background:"rgba(255,255,255,.1)",color:"#FFF",fontSize:16}} onClick={function(){setShowChangePass(true);}}>🔒</button>
            <button style={{position:"relative",width:36,height:36,borderRadius:9,border:"none",cursor:"pointer",background:"rgba(255,255,255,.1)",color:"#FFF",fontSize:16}} onClick={async function(){
              setTab("notifications");
              // Refresh from DB to get latest (including new approval notifications)
              var fresh = await supabase.from("notifications").select("*").eq("user_id",props.profile.id).order("created_at",{ascending:false}).limit(30);
              if(fresh.data) setNotifications(fresh.data);
              // Mark all as read
              await supabase.from("notifications").update({is_read:true}).eq("user_id",props.profile.id).eq("is_read",false);
              setNotifications(function(prev){return prev.map(function(n){return Object.assign({},n,{is_read:true});});});
            }}>
              🔔{unreadNotif>0&&<span style={{position:"absolute",top:4,right:4,background:"var(--red)",color:"#FFF",borderRadius:99,fontSize:8,fontWeight:700,padding:"1px 4px"}}>{unreadNotif}</span>}
            </button>
            <button onClick={props.onLogout} style={{width:36,height:36,borderRadius:9,border:"none",cursor:"pointer",background:"rgba(255,255,255,.1)",color:"#FFF",fontSize:16}}>🚪</button>
          </div>
        </header>

        <div style={{flex:1,overflowY:"auto",paddingBottom:76}}>
          {/* HOME TAB */}
          {tab==="home" && (<>
            <div style={{background:"linear-gradient(135deg,#1A1410,#2C2018)",margin:"14px 16px 0",borderRadius:16,padding:"16px 18px"}}>
              <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:6}}>Your Flat Overview</div>
              <div style={{color:"#FFF",fontSize:22,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>Flat {flatId}</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginTop:12}}>
                {[["Pending Dues",fmtRupee(totalDue),"var(--red)"],["Months Paid",paidBills.length,"var(--green)"],["Submissions",submissions.filter(function(s){return s.status==="pending";}).length,"var(--gold)"]].map(function(x){
                  return <div key={x[0]}><div style={{color:"rgba(255,255,255,.4)",fontSize:10}}>{x[0]}</div><div style={{color:x[2],fontWeight:700,fontSize:18,marginTop:3}}>{x[1]}</div></div>;
                })}
              </div>
            </div>

            {overdueBills.length>0&&(
              <div style={{margin:"14px 16px 0"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <div style={{fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)"}}>Outstanding Dues</div>
                  <div style={{fontSize:12,fontWeight:700,color:"var(--red)"}}>{overdueBills.length} month{overdueBills.length>1?"s":""} · {fmtRupee(totalDue)}</div>
                </div>
                <div className="card">
                  {overdueBills.slice().sort(function(a,b){return a.billing_month.localeCompare(b.billing_month);}).map(function(b){
                    return <div key={b.billing_month} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 16px",borderBottom:"1px solid var(--border)"}}>
                      <div><div style={{fontSize:13,fontWeight:600}}>{monthLabel(b.billing_month)}</div><div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{b.billing_month < new Date().getFullYear()+"-"+String(new Date().getMonth()+1).padStart(2,"0") ? "Past due" : "Due by 15th"}</div></div>
                      <div style={{textAlign:"right"}}><div style={{fontWeight:700,color:"var(--red)"}}>{fmtRupee(b.arrears||b.total_amount)}</div><div className="chip overdue">Overdue</div></div>
                    </div>;
                  })}
                  {overdueBills.length>1&&(
                    <div style={{padding:"11px 16px",background:"#FDF2F2",display:"flex",justifyContent:"space-between"}}>
                      <span style={{fontSize:13,fontWeight:700,color:"var(--red)"}}>Total Outstanding</span>
                      <span style={{fontSize:14,fontWeight:700,color:"var(--red)"}}>{fmtRupee(totalDue)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{margin:"14px 16px 0"}}>
              <button className="btn btn-primary" onClick={function(){
                // Get monthly charge from bills array (current or most recent bill)
                var anyBill = bills.find(function(b){ return b.total_amount > 0; });
                var flatCharge = anyBill ? anyBill.total_amount : "";
                setPayForm(function(p){return Object.assign({},p,{
                  billing_month:getCurrentMonth(),
                  amount: String(flatCharge)
                });});
                setShowPayForm(true);
              }}>💸 Submit Payment</button>
              {/* UPI Pay button - opens UPI app directly */}
              {(function(){
                var anyBill = bills.find(function(b){return b.total_amount>0;});
                var flatCharge = anyBill ? anyBill.total_amount : 0;
                var curBill = bills.find(function(b){return b.billing_month===getCurrentMonth()&&b.status==="overdue";});
                if(!curBill&&overdueBills.length===0) return null; // nothing due
                var dueBill = curBill||overdueBills[0];
                var amount = dueBill ? (dueBill.arrears||dueBill.total_amount||flatCharge) : flatCharge;
                var dueMonth = dueBill ? dueBill.billing_month : getCurrentMonth();
                return (
                  <UpiPayButtons info={resAptInfo} flatId={flatId} month={dueMonth} amount={amount}
                    onPay={function(){
                      // After UPI payment, remind resident to submit the payment details
                      setTimeout(function(){
                        if(window.confirm("Did your UPI payment go through?\n\nTap OK to submit payment details for admin verification.")){
                          setPayForm(function(p){return Object.assign({},p,{
                            billing_month:dueMonth,
                            amount:String(amount),
                            mode:"UPI"
                          });});
                          setShowPayForm(true);
                        }
                      }, 3000);
                    }}/>
                );
              })()}
            </div>

            <div style={{margin:"14px 16px 0"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)"}}>Recent Activity</div>
                <button onClick={loadResidentData} style={{fontSize:11,color:"var(--gold)",background:"none",border:"none",cursor:"pointer",fontWeight:600}}>🔄 Refresh</button>
              </div>
              <div className="card">
                {submissions.slice(0,5).map(function(s){
                  return <div key={s.id} style={{padding:"11px 16px",borderBottom:"1px solid var(--border)"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div><div style={{fontSize:13,fontWeight:600}}>{monthLabel(s.billing_month)}</div><div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{s.mode} · {s.created_at?.slice(0,10)}</div></div>
                      <div style={{textAlign:"right"}}><div style={{fontWeight:700}}>{fmtRupee(s.amount)}</div>
                        <div className={"chip "+(s.status==="approved"?"paid":s.status==="rejected"?"overdue":"vacant")} style={{background:s.status==="approved"?"#E8F5EE":s.status==="rejected"?"#FDEDEC":"#F0EDE9",color:s.status==="approved"?"var(--green)":s.status==="rejected"?"var(--red)":"var(--muted)"}}>{s.status}</div>
                      </div>
                    </div>
                    {s.rejection_reason&&<div style={{fontSize:11,color:"var(--red)",marginTop:4}}>Rejected: {s.rejection_reason}</div>}
                  </div>;
                })}
                {submissions.length===0&&<div className="empty"><div className="empty-icon">💳</div><div>No submissions yet</div></div>}
              </div>
            </div>
          </>)}

          {/* HISTORY TAB */}
          {tab==="history" && (<>
            <div style={{padding:"14px 16px 8px",fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)"}}>Payment History</div>
            <div style={{padding:"0 16px 24px"}}>
              <div className="card">
                {payments.map(function(p,i){
                  return <div key={p.id||i} style={{padding:"11px 16px",borderBottom:"1px solid var(--border)"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div><div style={{fontSize:13,fontWeight:600}}>{monthLabel(p.billing_month)}</div><div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{p.mode} · {p.payment_date}</div></div>
                      <div style={{textAlign:"right",display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                        <div style={{fontWeight:700,color:"var(--green)"}}>{fmtRupee(p.amount_paid)}</div>
                        <div className="chip paid">Paid</div>
                        <button onClick={function(){
                          var ai = resAptInfo||{};
                          var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Receipt</title><style>body{font-family:Arial,sans-serif;max-width:500px;margin:40px auto;padding:20px;color:#333}.header{text-align:center;border-bottom:2px solid #1A1410;padding-bottom:16px;margin-bottom:20px}h1{margin:0;font-size:22px;color:#1A1410}h2{margin:4px 0;font-size:13px;color:#666;font-weight:normal}.stamp{background:#E8F5EE;color:#2D6A4F;border:2px solid #2D6A4F;border-radius:8px;padding:8px 16px;display:inline-block;font-weight:bold;font-size:18px;margin:16px 0}.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee}.label{color:#666;font-size:13px}.value{font-weight:600;font-size:13px}.total{font-size:16px;font-weight:bold;color:#1A1410}.footer{text-align:center;margin-top:20px;color:#999;font-size:11px}</style></head><body><div class="header"><h1>Antony Pallazo</h1><h2>'+(ai.address||"Gangai Amman Kovil Street, Medavakkam, Chennai-600100")+'</h2><div class="stamp">✓ PAYMENT RECEIPT</div></div><div class="row"><span class="label">Flat No</span><span class="value">'+flatId+'</span></div><div class="row"><span class="label">Resident</span><span class="value">'+(props.profile.name||"")+'</span></div><div class="row"><span class="label">For Month</span><span class="value">'+monthLabel(p.billing_month)+'</span></div><div class="row"><span class="label">Payment Date</span><span class="value">'+(p.payment_date||"")+'</span></div><div class="row"><span class="label">Mode</span><span class="value">'+(p.mode||"")+'</span></div>'+(p.reference?'<div class="row"><span class="label">Reference</span><span class="value">'+(p.reference||p.ref||"")+'</span></div>':'')+'<div class="row"><span class="label total">Amount Paid</span><span class="value total">₹'+Number(p.amount_paid).toLocaleString("en-IN")+'</span></div><div class="footer">This is a computer-generated receipt.<br>Antony Pallazo Apartment Residents Welfare Association</div></body></html>';
                          var blob = new Blob([html], {type:"text/html"});
                          var a = document.createElement("a");
                          a.href = URL.createObjectURL(blob);
                          a.download = "Receipt_"+flatId+"_"+p.billing_month+".html";
                          a.click();
                        }} style={{background:"none",border:"1px solid var(--border)",borderRadius:6,padding:"2px 8px",fontSize:10,color:"var(--muted)",cursor:"pointer"}}>
                          ⬇ Receipt
                        </button>
                      </div>
                    </div>
                  </div>;
                })}
                {payments.length===0&&<div className="empty"><div className="empty-icon">📜</div><div>No payment history</div></div>}
              </div>
            </div>
          </>)}

          {/* NOTIFICATIONS TAB */}
          {tab==="notifications" && (<>
            <div style={{padding:"14px 16px 8px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)"}}>Notifications</div>
              {notifications.some(function(n){return !n.is_read;}) && (
                <button onClick={async function(){
                  await supabase.from("notifications").update({is_read:true}).eq("user_id",props.profile.id);
                  setNotifications(function(prev){return prev.map(function(n){return Object.assign({},n,{is_read:true});});});
                }} style={{fontSize:11,color:"var(--gold)",background:"none",border:"none",cursor:"pointer",fontWeight:600}}>
                  Mark all read
                </button>
              )}
            </div>
            <div style={{padding:"0 16px 24px"}}>
              <div className="card">
                {notifications.map(function(n,i){
                  return (
                    <div key={n.id||i} style={{padding:"12px 16px",borderBottom:"1px solid var(--border)",background:n.is_read?"":"#FFFBF0"}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:600,color:n.is_read?"var(--text)":"var(--gold)"}}>{n.title}</div>
                          <div style={{fontSize:12,color:"var(--muted)",marginTop:4,lineHeight:1.5}}>{n.body}</div>
                          <div style={{fontSize:10,color:"var(--muted)",marginTop:4}}>{n.created_at?.slice(0,16).replace("T"," ")}</div>
                        </div>
                        <div style={{display:"flex",flexDirection:"column",gap:4,flexShrink:0}}>
                          {!n.is_read && (
                            <button onClick={async function(){
                              await supabase.from("notifications").update({is_read:true}).eq("id",n.id);
                              setNotifications(function(prev){return prev.map(function(x){return x.id===n.id?Object.assign({},x,{is_read:true}):x;});});
                            }} style={{fontSize:10,padding:"2px 8px",border:"1.5px solid var(--gold)",borderRadius:6,background:"transparent",color:"var(--gold)",cursor:"pointer",fontWeight:600,whiteSpace:"nowrap"}}>
                              ✓ Read
                            </button>
                          )}
                          <button onClick={async function(){
                            await supabase.from("notifications").delete().eq("id",n.id);
                            setNotifications(function(prev){return prev.filter(function(x){return x.id!==n.id;});});
                          }} style={{fontSize:10,padding:"2px 8px",border:"none",borderRadius:6,background:"var(--bg)",color:"var(--red)",cursor:"pointer",fontWeight:600}}>
                            🗑
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {notifications.length===0&&<div className="empty"><div className="empty-icon">🔔</div><div>No notifications</div></div>}
              </div>
            </div>
          </>)}

          {/* OWNER EXTENDED TABS — uses directly loaded owner data */}
          {tab==="income" && isOwner && (
            <IncomeTab
              otherIncome={ownerIncome||[]} corpusData={ownerCorpus||[]} fdData={ownerFD||[]}
              allPayments={ownerPayments||[]} monthlySummaries={ownerMonthlySummary||[]}
              totalMaint={0}
              totalOtherInc={(ownerIncome||[]).filter(function(o){return o.source!=="Opening Bank Balance";}).reduce(function(s,o){return s+o.amount;},0)}
              totalCorpus={(ownerCorpus||[]).reduce(function(s,c){return s+c.amount;},0)}
              fdMatured={(ownerFD||[]).filter(function(f){return f.status==="matured";}).reduce(function(s,f){return s+(f.matured_amount||0);},0)}
              selMonth={getCurrentMonth()} setSelMonth={function(){}}
              showToast={showToast} reload={function(){}} readOnly
            />
          )}
          {tab==="expenses" && isOwner && (
            <ExpensesTab
              allExpenses={ownerExpenses||[]}
              monthExp={(ownerExpenses||[]).filter(function(e){var bm=e.billing_month||(e.expense_date?e.expense_date.slice(0,7):null);return bm===ownerSelMonth;})}
              selMonth={ownerSelMonth} setSelMonth={setOwnerSelMonth}
              showToast={showToast} reload={function(){}} readOnly
            />
          )}
          {tab==="reports" && isOwner && (
            <ReportsTab
              allExpenses={ownerExpenses||[]} otherIncome={ownerIncome||[]}
              corpusData={ownerCorpus||[]} fdData={ownerFD||[]} allPayments={ownerPayments||[]}
              monthlySummaries={ownerMonthlySummary||[]} overdueBills={ownerOverdue||[]}
              flats={[]} maintenanceSlabs={resSlabs||[]}
              ebDetails={ownerEB||[]} employeeDetails={ownerStaff||[]} aptInfo={resAptInfo||{}}
              acctSettings={{}} selMonth={getCurrentMonth()}
            />
          )}
          {tab==="approvals" && isOwner && (
            <ApprovalsTab
              key={"owner-approvals-"+flatId}
              showToast={showToast}
              userProfile={props.profile}
              aptInfo={resAptInfo}
              flats={[]}
              reload={function(){
                supabase.from("pending_approvals_summary").select("*").single()
                  .then(function(r){ if(r.data) setPendingCount((r.data.pending_registrations||0)+(r.data.pending_payments||0)); });
              }}
              ownerFlatId={flatId}
            />
          )}
          {/* Info tab - always mounted to prevent blank on first click */}
          <div style={{display:tab==="info"?"block":"none"}}>
            {isOwner
              ? <InfoTab
                  maintenanceSlabs={resSlabs}
                  ebDetails={ownerEB}
                  employeeDetails={ownerStaff}
                  aptInfo={resAptInfo}
                  showToast={showToast}
                  reload={function(){
                    Promise.all([
                      supabase.from("maintenance_slabs").select("*").order("start_month"),
                      supabase.from("apartment_info").select("*"),
                      supabase.from("eb_details").select("*").order("block_name"),
                      supabase.from("employee_details").select("*").order("name"),
                    ]).then(function(r){
                      if(r[0].data) setResSlabs(r[0].data);
                      if(r[1].data){var ai={};r[1].data.forEach(function(x){ai[x.key]=x.value;});setResAptInfo(ai);}
                      if(r[2].data) setOwnerEB(r[2].data);
                      if(r[3].data) setOwnerStaff(r[3].data);
                    });
                  }}
                  readOnly/>
              : <TenantInfoTab aptInfo={resAptInfo} maintenanceSlabs={resSlabs} flatId={flatId} flatCharge={(bills.find(function(b){return b.total_amount>0;})||{}).total_amount||0}/>
            }
          </div>
        </div>

        <nav className="res-tabs" style={{overflowX:"auto",justifyContent:"flex-start"}}>
          {(function(){
            var baseTabs = [{id:"home",icon:"🏠",label:"Home"},{id:"history",icon:"📜",label:"History"},{id:"notifications",icon:"🔔",label:"Alerts",badge:unreadNotif}];
            var ownerTabs = [{id:"income",icon:"💰",label:"Income"},{id:"expenses",icon:"💳",label:"Expenses"},{id:"reports",icon:"📊",label:"Reports"},{id:"info",icon:"ℹ️",label:"Info"},{id:"approvals",icon:"✅",label:"Approvals",badge:pendingCount}];
            var tenantTabs = [{id:"info",icon:"ℹ️",label:"Info"}];
            var allTabs = props.profile.role==="owner"
              ? baseTabs.concat(ownerTabs)
              : baseTabs.concat(tenantTabs);
            return allTabs.map(function(t){
              return <button key={t.id} className={"tab-item"+(tab===t.id?" active":"")} onClick={function(){setTab(t.id);}} style={{position:"relative",minWidth:60,flexShrink:0}}>
                <span className="tab-icon">{t.icon}</span>{t.label}
                {t.badge>0&&<span style={{position:"absolute",top:6,right:4,background:"var(--red)",color:"#FFF",borderRadius:99,fontSize:9,fontWeight:700,padding:"1px 5px"}}>{t.badge}</span>}
              </button>;
            });
          })()}
        </nav>

        {/* Pay submission sheet */}
        {showPayForm&&(
          <div className="overlay" onClick={function(){setShowPayForm(false);}}>
            <div className="sheet" onClick={function(e){e.stopPropagation();}}>
              <div className="sheet-handle"/>
              <div className="sheet-head">
                <div><div className="sheet-title">Submit Payment</div><div className="sheet-sub">Flat {flatId} · Admin will verify and approve</div></div>
                <button className="close-btn" onClick={function(){setShowPayForm(false);}}>✕</button>
              </div>
              <div className="sheet-body">
                {/* UPI Quick Pay Banner */}
                <div style={{background:"linear-gradient(135deg,#0F5C2A,#1A9C3E)",borderRadius:14,padding:"14px 16px",marginBottom:16}}>
                  <div style={{color:"rgba(255,255,255,.7)",fontSize:11,marginBottom:2,letterSpacing:"0.5px"}}>STEP 1 — PAY VIA UPI</div>
                  <UpiPayButtons info={resAptInfo} flatId={flatId} month={payForm.billing_month||getCurrentMonth()} amount={payForm.amount} variant="light"/>
                  <div style={{color:"rgba(255,255,255,.6)",fontSize:11,marginTop:8,textAlign:"center"}}>After paying, fill details below and submit for admin verification</div>
                </div>
                <div style={{fontSize:12,fontWeight:700,color:"var(--muted)",letterSpacing:"1px",marginBottom:10}}>STEP 2 — FILL PAYMENT DETAILS</div>

                {/* Payment type toggle */}
                <div style={{display:"flex",gap:0,marginBottom:14,borderRadius:10,overflow:"hidden",border:"1.5px solid var(--border)"}}>
                  {[["single","📅 Current/Past"],["advance","⏩ Advance"]].map(function(x){
                    return <button key={x[0]} onClick={function(){
                      var anyBill = bills.find(function(b){ return b.total_amount > 0; });
                      var flatCharge = anyBill ? String(anyBill.total_amount) : "";
                      setPayForm(function(p){return Object.assign({},p,{payType:x[0],months:[],billing_month:getCurrentMonth(),amount:p.amount||flatCharge});});
                    }}
                      style={{flex:1,padding:"9px 6px",border:"none",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",
                        background:payForm.payType===x[0]?"var(--gold)":"var(--card)",color:payForm.payType===x[0]?"#FFF":"var(--muted)"}}>
                      {x[1]}
                    </button>;
                  })}
                </div>

                {/* Single month payment */}
                {(payForm.payType==="single"||!payForm.payType) && <>
                  <div className="form-group"><label className="form-label">Month *</label>
                    <select className="form-input" value={payForm.billing_month} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{billing_month:e.target.value});});}}>
                      <option value="">Select Month</option>
                      {ALL_MONTHS.slice().reverse().map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
                    </select>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                    <div className="form-group">
                      <label className="form-label">Amount (₹) *</label>
                      <input className="form-input" type="number" value={payForm.amount}
                        onChange={function(e){setPayForm(function(p){return Object.assign({},p,{amount:e.target.value});})}}/>
                      {(function(){
                        var anyBill = bills.find(function(b){ return b.total_amount > 0; });
                        return anyBill ? <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>Monthly charge: {fmtRupee(anyBill.total_amount)}</div> : null;
                      })()}
                    </div>
                    <div className="form-group"><label className="form-label">Mode *</label>
                      <select className="form-input" value={payForm.mode} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{mode:e.target.value});});}}>
                        {["UPI","NEFT","IMPS","Cash","Cheque","Bank Transfer"].map(function(m){return <option key={m}>{m}</option>;})}
                      </select>
                    </div>
                  </div>
                </>}

                {/* Advance payment — multiple future months */}
                {payForm.payType==="advance" && <>
                  <div style={{background:"#E8F5EE",borderRadius:10,padding:"10px 12px",marginBottom:12,fontSize:12,color:"var(--green)",fontWeight:500}}>
                    ✅ Select months to pay in advance. Admin will verify and update each month.
                  </div>
                  <div className="form-group">
                    <label className="form-label">Select Months (current + next 18)</label>
                    <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:6}}>
                      {(function(){
                        var shown=[]; var now=new Date();
                        var y=now.getFullYear(),m=now.getMonth()+1;
                        for(var i=0;i<19;i++){
                          shown.push(y+"-"+String(m).padStart(2,"0"));
                          m++; if(m>12){m=1;y++;}
                        }
                        return shown;
                      })().map(function(bm){
                        var isSel=(payForm.months||[]).indexOf(bm)!==-1;
                        return <button key={bm} onClick={function(){
                          setPayForm(function(p){
                            var nm=isSel?(p.months||[]).filter(function(x){return x!==bm;}):(p.months||[]).concat([bm]);
                            return Object.assign({},p,{months:nm,amount:String(nm.length>0?nm.length+"x month":"")});
                          });
                        }} style={{padding:"6px 12px",borderRadius:99,border:"1.5px solid",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",
                          borderColor:isSel?"var(--green)":"var(--border)",background:isSel?"#E8F5EE":"var(--card)",color:isSel?"var(--green)":"var(--muted)"}}>
                          {isSel?"✓ ":""}{monthLabel(bm)}
                        </button>;
                      })}
                    </div>
                  </div>
                  {(payForm.months||[]).length>0&&<div style={{background:"var(--bg)",borderRadius:10,padding:"10px 14px",marginBottom:10,fontSize:13}}>
                    <div style={{display:"flex",justifyContent:"space-between"}}>
                      <span style={{color:"var(--muted)"}}>{payForm.months.length} month(s)</span>
                      <span style={{fontWeight:700,color:"var(--green)"}}>{payForm.months.length} payment(s) pending approval</span>
                    </div>
                    <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{(payForm.months||[]).slice().sort().map(monthLabel).join(", ")}</div>
                  </div>}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                    <div className="form-group">
                      <label className="form-label">Amount per Month (₹) *</label>
                      <input className="form-input" type="number" value={payForm.amount}
                        onChange={function(e){setPayForm(function(p){return Object.assign({},p,{amount:e.target.value});})}}/>
                      {(function(){
                        var anyBill = bills.find(function(b){ return b.total_amount > 0; });
                        return anyBill ? <div style={{fontSize:11,color:"var(--muted)",marginTop:3}}>Monthly charge: {fmtRupee(anyBill.total_amount)}</div> : null;
                      })()}
                    </div>
                    <div className="form-group"><label className="form-label">Mode *</label>
                      <select className="form-input" value={payForm.mode} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{mode:e.target.value});});}}>
                        {["UPI","NEFT","IMPS","Cash","Cheque","Bank Transfer"].map(function(m){return <option key={m}>{m}</option>;})}
                      </select>
                    </div>
                  </div>
                </>}

                {/* Common fields */}
                <div className="form-group">
                  <label className="form-label">Payment / Transaction Date *</label>
                  <input className="form-input" type="date" value={payForm.transaction_date}
                    max={new Date().toISOString().split("T")[0]}
                    onChange={function(e){setPayForm(function(p){return Object.assign({},p,{transaction_date:e.target.value});});}}/>
                </div>
                <div className="form-group"><label className="form-label">Reference / Transaction ID</label><input className="form-input" placeholder="UPI ref, cheque no etc." value={payForm.reference} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{reference:e.target.value});})}}/></div>
                <div className="form-group"><label className="form-label">Payment Screenshot</label>
                  <input type="file" accept="image/*" className="form-input" style={{padding:"6px 10px"}}
                    onChange={function(e){setFile(e.target.files[0]);}}/>
                  {file&&<div style={{fontSize:11,color:"var(--green)",marginTop:4}}>✓ {file.name}</div>}
                </div>
                <div className="form-group"><label className="form-label">Notes (optional)</label><input className="form-input" placeholder="Any additional info" value={payForm.notes} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{notes:e.target.value});})}}/></div>
                <button className="btn btn-success" onClick={submitPayment} disabled={saving}>{saving?<span className="spinner"/>:"📤 Submit for Approval"}</button>
                <button className="btn btn-secondary mt10" onClick={function(){setShowPayForm(false);}}>Cancel</button>
              </div>
            </div>
          </div>
        )}
        {toast&&<div className="toast">{toast}</div>}

        {/* Change Password modal */}
        {showChangePass && (
          <div className="overlay" onClick={function(){setShowChangePass(false);setPassErr("");setPassForm({current:"",next:"",confirm:""});}}>
            <div className="sheet" onClick={function(e){e.stopPropagation();}}>
              <div className="sheet-handle"/>
              <div className="sheet-head">
                <div><div className="sheet-title">Change Password</div><div className="sheet-sub">Flat {flatId} · {props.profile.name}</div></div>
                <button className="close-btn" onClick={function(){setShowChangePass(false);setPassErr("");setPassForm({current:"",next:"",confirm:""});}}>✕</button>
              </div>
              <div className="sheet-body">
                <div className="form-group"><label className="form-label">Current Password *</label>
                  <input className="form-input" type="password" value={passForm.current}
                    onChange={function(e){setPassForm(function(p){return Object.assign({},p,{current:e.target.value});});setPassErr("");}}/>
                </div>
                <div className="form-group"><label className="form-label">New Password * (min 6 chars)</label>
                  <input className="form-input" type="password" value={passForm.next}
                    onChange={function(e){setPassForm(function(p){return Object.assign({},p,{next:e.target.value});});setPassErr("");}}/>
                </div>
                <div className="form-group"><label className="form-label">Confirm New Password *</label>
                  <input className="form-input" type="password" value={passForm.confirm}
                    onChange={function(e){setPassForm(function(p){return Object.assign({},p,{confirm:e.target.value});});setPassErr("");}}/>
                </div>
                {passErr && <div style={{background:"#FDEDEC",color:"var(--red)",fontSize:12,padding:"8px 12px",borderRadius:8,marginBottom:12}}>⚠️ {passErr}</div>}
                <button className="btn btn-success" onClick={changePassword} disabled={passSaving}>{passSaving?<span className="spinner"/>:"✅ Update Password"}</button>
                <button className="btn btn-secondary mt10" onClick={function(){setShowChangePass(false);setPassErr("");setPassForm({current:"",next:"",confirm:""});}}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ── ApprovalsTab ───────────────────────────────────────────────
function ApprovalsTab(props) {
  var [sec, setSec] = useState(props.initSec||"registrations");
  var [requests, setRequests] = useState([]);
  var [payments, setPayments] = useState([]);
  var [residents, setResidents] = useState([]);
  var [loading, setLoading]  = useState(true);
  var [rejectForm, setRejectForm] = useState(null);
  var [whatsappMsg, setWhatsappMsg] = useState(null);
  var [showAddUser, setShowAddUser] = useState(false);
  var [editUser, setEditUser] = useState(null);
  var [savingUser, setSavingUser] = useState(false);
  var [showAuthSheet, setShowAuthSheet] = useState(false);
  var emptyUserForm = {name:"",flat_id:"",role:"owner",phone:"",password:"",status:"active"};
  var [userForm, setUserForm] = useState(emptyUserForm);
  // Keep sec in ref so remounts don't reset it
  useEffect(function(){
    loadApprovals();
  },[]);

  useEffect(function(){
    if(props.initSec) setSec(props.initSec);
  },[props.initSec]);

  useEffect(function(){
    if (editUser) setUserForm({name:editUser.name,flat_id:editUser.flat_id,role:editUser.role,phone:editUser.phone,password:"",status:editUser.status});
    else if (showAddUser) setUserForm(emptyUserForm);
  },[editUser, showAddUser]);


  async function saveUserForm() {
    if (!userForm.name || !userForm.flat_id || !userForm.phone) { props.showToast("⚠️ Fill all required fields"); return; }
    if (!editUser && (!userForm.password || userForm.password.length < 6)) { props.showToast("⚠️ Password must be at least 6 characters"); return; }
    setSavingUser(true);
    if (editUser) {
      var updateData = { name:userForm.name, flat_id:userForm.flat_id, role:userForm.role, status:userForm.status };
      if (userForm.password) updateData.password_hash = userForm.password;
      var r = await supabase.from("resident_users").update(updateData).eq("id", editUser.id);
      if (r.error) { props.showToast("❌ "+r.error.message); setSavingUser(false); return; }
      await syncAccountFor(editUser.id);
      props.showToast("✅ User updated!");
    } else {
      var chk = await supabase.from("resident_users").select("id").eq("phone",userForm.phone).single();
      if (!chk.error) { props.showToast("⚠️ This mobile number is already registered"); setSavingUser(false); return; }
      var r2 = await supabase.from("resident_users").insert({
        name:userForm.name, flat_id:userForm.flat_id, role:userForm.role,
        phone:userForm.phone, password_hash:userForm.password, status:"active"
      }).select("id").single();
      if (r2.error) { props.showToast("❌ "+r2.error.message); setSavingUser(false); return; }
      await syncAccountFor(r2.data.id);
      props.showToast("✅ "+userForm.name+" added! Share their login: "+userForm.phone);
    }
    setSavingUser(false);
    setShowAddUser(false);
    setEditUser(null);
    await loadApprovals();
  }

  useEffect(function(){ loadApprovals(); },[]);

  async function loadApprovals(){
    setLoading(true);
    var rq = supabase.from("registration_requests").select("*").order("created_at",{ascending:false});
    var pq = supabase.from("payment_submissions").select("*").order("created_at",{ascending:false});
    // Simple select without join - avoids empty results from failed joins
    var uq = supabase.from("resident_users").select("id,flat_id,name,phone,role,status,created_at").order("flat_id").order("role");
    // Owner mode — filter to own flat tenants only
    if (props.ownerFlatId) {
      rq = rq.eq("flat_id", props.ownerFlatId).eq("role","tenant");
      pq = pq.eq("flat_id", props.ownerFlatId);
      uq = uq.eq("flat_id", props.ownerFlatId).eq("role","tenant");
    }
    var [r, p, u, ag] = await Promise.all([
      rq, pq, uq,
      // Load admin group separately
      supabase.from("admin_group").select("resident_user_id,is_super_admin")
    ]);
    if(r.data) setRequests(r.data);
    if(p.data) setPayments(p.data);
    if(u.data){
      // Merge admin_group data into users
      var adminIds = new Set((ag.data||[]).map(function(a){return a.resident_user_id;}));
      var usersWithAdmin = u.data.map(function(usr){
        return Object.assign({},usr,{is_admin: adminIds.has(usr.id)});
      });
      setResidents(usersWithAdmin);
    }
    setLoading(false);
  }

  async function approveRegistration(req){
    // Prevent duplicate - check if already approved
    var existing = await supabase.from("resident_users").select("id,name").eq("phone",req.phone).single();
    if (!existing.error && existing.data) {
      // Already exists - just mark request approved and show WhatsApp
      await supabase.from("registration_requests")
        .update({status:"approved", approved_by:props.userProfile?.id||null, approved_at:new Date().toISOString()})
        .eq("id",req.id);
      props.showToast("✅ User already exists - request marked approved");
      triggerWhatsApp(req);
      await loadApprovals();
      return;
    }
    // Insert new user
    var res = await supabase.from("resident_users").insert({
      flat_id:req.flat_id, name:req.name, phone:req.phone,
      password_hash:req.password_hash, role:req.role, status:"active"
    }).select("id").single();
    if(res.error){ props.showToast("❌ "+res.error.message); return; }
    var newUserId = res.data.id;
    await syncAccountFor(newUserId);
    // Update request status
    var upd = await supabase.from("registration_requests")
      .update({status:"approved", approved_by:props.userProfile?.id||null, approved_at:new Date().toISOString()})
      .eq("id",req.id);
    if(upd.error){ props.showToast("⚠️ User created but status update failed: "+upd.error.message); }
    // Send in-app notification to new user
    await supabase.from("notifications").insert({
      user_id:newUserId, type:"welcome",
      title:"Welcome to Antony Pallazo! 🎉",
      body:"Your account has been approved. Login at antony-pallazo.vercel.app with "+req.phone,
      data:{flat_id:req.flat_id}
    });
    props.showToast("✅ "+req.name+" approved successfully!");
    triggerWhatsApp(req);
    await loadApprovals();
    await props.reload();
  }

  function triggerWhatsApp(req) {
    var flatBHKMap = {"A1":"3BHK","A2":"3BHK","A3":"3BHK","A4":"3BHK","A5":"3BHK","A6":"3BHK","B1":"2BHK","B2":"2BHK","B3":"2BHK","B4":"1BHK","B5":"2BHK","B6":"2BHK","C1":"2BHK","C2":"2BHK","C3":"2BHK","C4":"1BHK","C5":"2BHK","C6":"2BHK","D1D2":"3BHK","D3":"2BHK","D4":"1BHK","D5":"1BHK","E1":"2BHK","E2":"3BHK","E3":"1BHK","E4":"2BHK","F1":"2BHK","F2":"2BHK","F3":"2BHK","F4":"2BHK"};
    var bhkCharges = {"3BHK":"₹2,000","2BHK":"₹1,800","1BHK":"₹1,600"};
    var bhk = flatBHKMap[req.flat_id]||"2BHK";
    var charge = bhkCharges[bhk]||"₹1,800";
    var ai = props.aptInfo||{};
    var msg = [
      "Hello "+req.name+"! 👋",
      "",
      "Welcome to Antony Pallazo Apartment! 🏛",
      "Your resident account has been approved.",
      "",
      "🏠 Flat: "+req.flat_id+" ("+bhk+")",
      "👤 Role: "+(req.role==="owner"?"Resident Owner":"Resident Tenant"),
      "📱 App Login: antony-pallazo.vercel.app",
      "🔑 Username (Mobile): "+req.phone,
      "",
      "💰 Monthly Maintenance: "+charge,
      "📅 Due by: "+((ai.due_day)||"10")+"th of every month",
      "",
      "🏦 Antony Pallazo Bank Details:",
      "Account Name: "+(ai.acc_name||"PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION – MEDAVAKKAM"),
      "Account No: "+(ai.acc_no||"270201000458"),
      "Bank: "+(ai.bank_name||"ICICI BANK LTD")+" | Branch: "+(ai.branch||"KOVILAMBAKKAM"),
      "IFSC Code: "+(ai.ifsc||"ICIC0002702"),
      "UPI ID: "+(ai.upi_id||"pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"),
      "",
      "Please pay maintenance on time to avoid overdue charges.",
      "Welcome aboard! 🎉"
    ].join("\n");
    setWhatsappMsg({phone:req.phone, msg:msg, name:req.name});
  }

  async function rejectRegistration(req, reason){
    await supabase.from("registration_requests").update({status:"rejected",rejection_reason:reason}).eq("id",req.id);
    props.showToast("Registration rejected");
    setRejectForm(null);
    await loadApprovals();
  }

  async function approvePayment(sub){
    if(sub.status==="approved"){ props.showToast("ℹ️ Already approved"); return; }
    try {
      console.log("[approve] starting:", sub.flat_id, sub.billing_month, "sub.id:", sub.id);

      // Step 1: Get bill to compare amounts
      var billData = await supabase.from("bills").select("total_amount").eq("flat_id",sub.flat_id).eq("billing_month",sub.billing_month).single();
      var expectedAmt = billData.data ? billData.data.total_amount : sub.amount;
      var paidAmt = sub.amount;
      var variance = paidAmt - expectedAmt; // positive = excess, negative = shortfall
      // Update bill based on variance
      var billStatus, billArrears;
      if(paidAmt >= expectedAmt){
        billStatus = "paid"; billArrears = 0;
      } else {
        billStatus = "overdue"; billArrears = expectedAmt - paidAmt; // shortfall remains as arrears
      }
      var billUpd = await supabase.from("bills")
        .update({status:billStatus, arrears:billArrears, amount_paid:paidAmt, variance:variance})
        .eq("flat_id",sub.flat_id)
        .eq("billing_month",sub.billing_month);
      console.log("[approve] bill update:", billUpd.error?"ERR:"+billUpd.error.message:"OK", "status:"+billStatus, "variance:"+variance);
      if(billUpd.error){ props.showToast("❌ Bill update failed: "+billUpd.error.message); return; }

      // Step 2: Check for existing payment record
      var dup = await supabase.from("payments").select("id").eq("flat_id",sub.flat_id).eq("billing_month",sub.billing_month);
      console.log("[approve] dup check:", dup.data?.length, "records");
      if(!dup.error && (!dup.data || dup.data.length===0)){
        var payIns = await supabase.from("payments").insert({
          flat_id:sub.flat_id, billing_month:sub.billing_month,
          amount_paid:sub.amount, mode:sub.mode, reference:sub.reference_no,
          payment_date:sub.transaction_date||new Date().toISOString().split("T")[0]
        });
        console.log("[approve] payment insert:", payIns.error?"ERR:"+payIns.error.message:"OK");
      }

      // Step 3: Mark ALL submissions for this flat+month as approved (handles duplicates)
      var subUpd = await supabase.from("payment_submissions")
        .update({status:"approved", reviewed_at:new Date().toISOString()})
        .eq("flat_id",sub.flat_id)
        .eq("billing_month",sub.billing_month)
        .eq("status","pending");
      console.log("[approve] submission update:", subUpd.error?"ERR:"+subUpd.error.message:"OK");
      if(subUpd.error){ props.showToast("❌ Submission update failed: "+subUpd.error.message); return; }

      // Step 3b: Verify the update actually persisted
      var verify = await supabase.from("payment_submissions").select("status").eq("id",sub.id).single();
      console.log("[approve] verify status:", verify.data?.status);
      if(verify.data?.status !== "approved"){
        props.showToast("⚠️ DB did not persist! Status is still: "+verify.data?.status+" — check console");
        return;
      }

      // Step 4: Notify resident
      if(sub.submitted_by){
        await supabase.from("notifications").insert({
          user_id:sub.submitted_by, type:"payment_approved",
          title:"Payment Approved ✅",
          body:"Your payment of ₹"+sub.amount+" for "+monthLabel(sub.billing_month)+" has been approved.",
          data:{flat_id:sub.flat_id, billing_month:sub.billing_month}
        });
      }

      props.showToast("✅ Payment approved for Flat "+sub.flat_id);
      setPayments(function(prev){
        return prev.map(function(p){ return p.id===sub.id ? Object.assign({},p,{status:"approved"}) : p; });
      });
      setTimeout(function(){ loadApprovals(); }, 500);
    } catch(e) {
      props.showToast("❌ Error: "+e.message);
      console.error("[approve] exception:", e);
    }
  }

  async function rejectPayment(sub, reason){
    var upd = await supabase.from("payment_submissions")
      .update({status:"rejected", rejection_reason:reason, reviewed_at:new Date().toISOString()})
      .eq("id",sub.id);
    if(upd.error){ props.showToast("❌ Failed: "+upd.error.message); return; }
    if(sub.submitted_by){
      await supabase.from("notifications").insert({
        user_id:sub.submitted_by, type:"payment_rejected",
        title:"Payment Rejected ❌",
        body:"Your payment of ₹"+sub.amount+" for "+monthLabel(sub.billing_month)+" was rejected. Reason: "+reason,
        data:{flat_id:sub.flat_id}
      });
    }
    props.showToast("Payment rejected");
    setRejectForm(null);
    setPayments(function(prev){
      return prev.map(function(p){
        return p.id===sub.id ? Object.assign({},p,{status:"rejected",rejection_reason:reason}) : p;
      });
    });
    setTimeout(function(){ loadApprovals(); }, 800);
  }

  async function toggleAdmin(user){
    var isAdmin = user.admin_group && user.admin_group.length > 0;
    if(isAdmin){
      await supabase.from("admin_group").delete().eq("resident_user_id",user.id);
      props.showToast("Admin access revoked for "+user.name);
    } else {
      await supabase.from("admin_group").insert({resident_user_id:user.id,promoted_by_id:props.userProfile?.id||null});
      props.showToast("✅ "+user.name+" is now an Admin");
    }
    await loadApprovals();
  }

  function isUserAdmin(user) {
    return user.is_admin === true;
  }

  async function deleteResident(user){
    if(!window.confirm("Delete "+user.name+"? All their data will be removed.")) return;
    await supabase.from("resident_users").delete().eq("id",user.id);
    props.showToast("User deleted");
    await loadApprovals();
  }

  var pendingRegs = requests.filter(function(r){return r.status==="pending";});
  var pendingPays = payments.filter(function(p){return p.status==="pending";});

  if(loading) return <div className="empty" style={{paddingTop:60}}><div className="empty-icon">⏳</div><div>Loading approvals…</div></div>;

  return (
    <>
      <div className="income-tabs">
        {(props.ownerFlatId
          ? [["registrations","📝 Registrations"+(pendingRegs.length>0?" ("+pendingRegs.length+")":"")],["users","👥 Users"]]
          : [["registrations","📝 Registrations"+(pendingRegs.length>0?" ("+pendingRegs.length+")":"")],["payments","💳 Payments"+(pendingPays.length>0?" ("+pendingPays.length+")":"")],["users","👥 Users"]]
        ).map(function(x){
          return <button key={x[0]} className={"income-tab"+(sec===x[0]?" active":"")} onClick={function(){setSec(x[0]);}}>{x[1]}</button>;
        })}
      </div>

      {/* ── Registration Requests ── */}
      {sec==="registrations" && (
        <div style={{padding:"10px 16px 24px"}}>
          {requests.length===0&&<div className="empty"><div className="empty-icon">📝</div><div>No registration requests</div></div>}
          {requests.map(function(r){
            return (
              <div key={r.id} className="card" style={{marginBottom:12}}>
                <div style={{padding:"12px 16px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                    <div>
                      <div style={{fontSize:14,fontWeight:700}}>{r.name}</div>
                      <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>Flat {r.flat_id} · {r.role} · {r.phone}</div>
                      <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{r.created_at?.slice(0,10)}</div>
                    </div>
                    <div className={"chip "+(r.status==="approved"?"paid":r.status==="rejected"?"overdue":"vacant")}
                      style={{background:r.status==="approved"?"#E8F5EE":r.status==="pending"?"#FFF9E6":"#FDEDEC",color:r.status==="approved"?"var(--green)":r.status==="pending"?"#7A5C00":"var(--red)"}}>
                      {r.status}
                    </div>
                  </div>
                  {r.status==="pending" && (
                    <div className="btn-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
                      <button className="btn btn-success" onClick={function(){approveRegistration(r);}}>✅ Approve</button>
                      <button className="btn btn-secondary" style={{color:"var(--red)",borderColor:"var(--red)"}} onClick={function(){setRejectForm({id:r.id,type:"registration",item:r,reason:""});}}>❌ Reject</button>
                    </div>
                  )}
                  {r.rejection_reason&&<div style={{fontSize:11,color:"var(--red)",marginTop:6}}>Reason: {r.rejection_reason}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Payment Submissions ── */}
      {sec==="payments" && (
        <div style={{padding:"10px 16px 24px"}}>
          {/* Duplicate payment cleanup tool */}
          <div style={{background:"#EEF2FF",border:"1.5px solid #818CF8",borderRadius:12,padding:"12px 14px",marginBottom:14}}>
              <div style={{fontSize:12,fontWeight:700,color:"#3730A3",marginBottom:6}}>🧪 Test DB Write Access</div>
              <div style={{fontSize:11,color:"#3730A3",marginBottom:8}}>Verify Supabase UPDATE permissions are working.</div>
              <button onClick={async function(){
                var testVal = "test_"+Date.now();
                var r = await supabase.from("account_settings").upsert({key:"_write_test",value:testVal});
                if(r.error){ props.showToast("❌ DB write FAILED: "+r.error.message); }
                else {
                  var v = await supabase.from("account_settings").select("value").eq("key","_write_test").single();
                  if(v.data && v.data.value===testVal){ props.showToast("✅ DB writes working correctly!"); }
                  else { props.showToast("⚠️ Write silently failed - RLS may be blocking"); }
                  await supabase.from("account_settings").delete().eq("key","_write_test");
                }
              }} style={{background:"#818CF8",color:"#FFF",border:"none",borderRadius:8,padding:"7px 14px",fontSize:12,fontWeight:600,cursor:"pointer"}}>
                🧪 Run Write Test
              </button>
            </div>
          <div style={{background:"#FFF9E6",border:"1.5px solid #D4A853",borderRadius:12,padding:"12px 14px",marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:700,color:"#7A5C00",marginBottom:6}}>🔧 Fix Duplicate Payments</div>
            <div style={{fontSize:11,color:"#7A5C00",marginBottom:8}}>If a flat has multiple payment records for the same month, remove duplicates keeping only the first entry.</div>
            <button onClick={async function(){
              var {data:allPays} = await supabase.from("payments").select("*").order("payment_date",{ascending:true});
              if(!allPays){props.showToast("❌ Could not load payments"); return;}
              var seen = {};
              var toDelete = [];
              allPays.forEach(function(p){
                var key = p.flat_id+"-"+p.billing_month;
                if(seen[key]){ toDelete.push(p.id); }
                else seen[key]=true;
              });
              if(toDelete.length===0){props.showToast("✅ No duplicates found!"); return;}
              if(!window.confirm("Found "+toDelete.length+" duplicate payment(s). Delete them?")) return;
              await supabase.from("payments").delete().in("id",toDelete);
              props.showToast("✅ Removed "+toDelete.length+" duplicate payment(s)");
              await loadApprovals();
            }} style={{background:"#D4A853",color:"#FFF",border:"none",borderRadius:8,padding:"7px 14px",fontSize:12,fontWeight:600,cursor:"pointer"}}>
              🔍 Scan & Fix Duplicates
            </button>
          </div>
          {payments.length===0&&<div className="empty"><div className="empty-icon">💳</div><div>No payment submissions</div></div>}
          {pendingPays.length===0&&payments.length>0&&<div style={{background:"#E8F5EE",borderRadius:10,padding:"10px 14px",marginBottom:10,fontSize:12,color:"var(--green)"}}>✅ All payments have been processed</div>}
          {payments.filter(function(p){return p.status==="pending";}).map(function(p){
            // Get expected amount from flats data
            var flatObj = (props.flats||[]).find(function(f){return f.id===p.flat_id;});
            var expectedAmt = flatObj ? flatObj.monthly_charge : 0;
            var variance = expectedAmt > 0 ? (p.amount - expectedAmt) : 0;
            var hasVariance = expectedAmt > 0 && variance !== 0;
            return (
              <div key={p.id} className="card" style={{marginBottom:12,border:hasVariance?"2px solid "+(variance>0?"#2D6A4F":"var(--red)"):""}}>
                <div style={{padding:"12px 16px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                    <div>
                      <div style={{fontSize:14,fontWeight:700}}>Flat {p.flat_id} · {monthLabel(p.billing_month)}</div>
                      <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{p.mode} · Ref: {p.reference_no||"—"}</div>
                      <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>
                        Payment Date: <b style={{color:"var(--text)"}}>{p.transaction_date||"—"}</b> · Submitted: {p.created_at?.slice(0,10)}
                      </div>
                      {p.notes&&<div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>Note: {p.notes}</div>}
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontSize:16,fontWeight:700,color:hasVariance?(variance>0?"var(--green)":"var(--red)"):"var(--green)"}}>{fmtRupee(p.amount)}</div>
                      {hasVariance && (
                        <div style={{fontSize:11,fontWeight:600,color:variance>0?"var(--green)":"var(--red)",marginTop:2}}>
                          {variance>0?"↑ Excess +":"↓ Short "}{fmtRupee(Math.abs(variance))}
                        </div>
                      )}
                      {expectedAmt>0 && <div style={{fontSize:10,color:"var(--muted)",marginTop:1}}>Expected: {fmtRupee(expectedAmt)}</div>}
                      <div className={"chip "+(p.status==="approved"?"paid":p.status==="rejected"?"overdue":"vacant")}
                        style={{background:p.status==="approved"?"#E8F5EE":p.status==="pending"?"#FFF9E6":"#FDEDEC",color:p.status==="approved"?"var(--green)":p.status==="pending"?"#7A5C00":"var(--red)"}}>
                        {p.status}
                      </div>
                    </div>
                  </div>
                  {hasVariance && (
                    <div style={{background:variance>0?"#E8F5EE":"#FDEDEC",borderRadius:8,padding:"8px 12px",marginBottom:8,fontSize:12}}>
                      {variance>0
                        ? <span style={{color:"var(--green)"}}>✅ Overpaid by {fmtRupee(variance)} — will be credited as advance</span>
                        : <span style={{color:"var(--red)"}}>⚠️ Shortfall of {fmtRupee(Math.abs(variance))} — balance will remain overdue after approval</span>
                      }
                    </div>
                  )}
                  {p.screenshot_url&&<div style={{marginBottom:8}}><a href={p.screenshot_url} target="_blank" rel="noreferrer" style={{fontSize:12,color:"var(--gold)"}}>📷 View Screenshot</a></div>}
                  {p.status==="pending" && (
                    <div className="btn-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
                      <button className="btn btn-success" onClick={function(){approvePayment(p);}}>✅ Approve</button>
                      <button className="btn btn-secondary" style={{color:"var(--red)",borderColor:"var(--red)"}} onClick={function(){setRejectForm({id:p.id,type:"payment",item:p,reason:""});}}>❌ Reject</button>
                    </div>
                  )}
                  {p.rejection_reason&&<div style={{fontSize:11,color:"var(--red)",marginTop:6}}>Reason: {p.rejection_reason}</div>}
                </div>
              </div>
            );
          })}
          {/* Recently processed */}
          {payments.filter(function(p){return p.status!=="pending";}).length>0&&(
            <div style={{marginTop:12}}>
              <div style={{fontSize:11,color:"var(--muted)",fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",marginBottom:8,padding:"0 4px"}}>Recently Processed</div>
              {payments.filter(function(p){return p.status!=="pending";}).slice(0,10).map(function(p){
                return (
                  <div key={p.id} style={{padding:"10px 14px",borderRadius:10,background:"var(--card)",marginBottom:8,border:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center",opacity:0.8}}>
                    <div>
                      <div style={{fontSize:12,fontWeight:600}}>Flat {p.flat_id} · {monthLabel(p.billing_month)}</div>
                      <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{p.mode} · {p.transaction_date||p.created_at?.slice(0,10)}</div>
                      {p.rejection_reason&&<div style={{fontSize:11,color:"var(--red)",marginTop:2}}>Reason: {p.rejection_reason}</div>}
                    </div>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                      <div style={{fontWeight:700,fontSize:13}}>{fmtRupee(p.amount)}</div>
                      <div className={"chip "+(p.status==="approved"?"paid":"overdue")} style={{fontSize:10}}>
                        {p.status==="approved"?"✅ Approved":"❌ Rejected"}
                      </div>
                      {p.status==="rejected"&&(
                        <button onClick={async function(){
                          if(!window.confirm("Delete this rejected submission?")) return;
                          await supabase.from("payment_submissions").delete().eq("id",p.id);
                          setPayments(function(prev){return prev.filter(function(x){return x.id!==p.id;});});
                          props.showToast("Deleted");
                        }} style={{fontSize:10,color:"var(--red)",background:"none",border:"none",cursor:"pointer",padding:0}}>🗑 Delete</button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── User Management ── */}
      {sec==="users" && (
        <div style={{padding:"10px 16px 24px"}}>
          <div className="row-between" style={{marginBottom:10}}>
            <div style={{fontSize:12,color:"var(--muted)"}}>{residents.length} registered residents</div>
            <div style={{display:"flex",gap:8}}>
              {!props.ownerFlatId && <button onClick={function(){setShowAuthSheet(true);}} style={{fontSize:11,padding:"4px 10px",border:"1.5px solid var(--gold)",borderRadius:6,background:"transparent",color:"var(--gold)",cursor:"pointer",fontWeight:600}}>🔐 Login accounts</button>}
              <button onClick={function(){
                // Export residents to Excel
                var XLSX = window.XLSX;
                if(!XLSX){ props.showToast("❌ Excel library not loaded"); return; }
                var rows = residents.map(function(r){
                  return {
                    "Flat":r.flat_id, "Name":r.name, "Phone":r.phone,
                    "Role":r.role, "Status":r.status,
                    "Registered":r.created_at?.slice(0,10)||""
                  };
                });
                var ws = XLSX.utils.json_to_sheet(rows);
                var wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Residents");
                XLSX.writeFile(wb, "Antony_Pallazo_Residents.xlsx");
                props.showToast("✅ Residents exported!");
              }} style={{fontSize:11,padding:"4px 10px",border:"1.5px solid var(--green)",borderRadius:6,background:"transparent",color:"var(--green)",cursor:"pointer",fontWeight:600}}>
                📥 Export Excel
              </button>
              <button className="add-btn" onClick={function(){setShowAddUser(true);}}>＋ Add User</button>
            </div>
          </div>
          <div className="card">
            {residents.map(function(u){
              var isAdmin = isUserAdmin(u);
              return (
                <div key={u.id} style={{padding:"12px 16px",borderBottom:"1px solid var(--border)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div>
                      <div style={{fontSize:13,fontWeight:600}}>{u.name}</div>
                      <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>Flat {u.flat_id} · {u.role} · {u.phone}</div>
                      <div style={{fontSize:10,color:u.status==="active"?"var(--green)":"var(--red)",marginTop:3,fontWeight:600,textTransform:"uppercase"}}>{u.status}{isAdmin?" · 🔑 Admin":""}</div>
                    </div>
                    <div style={{display:"flex",gap:6,flexDirection:"column",alignItems:"flex-end"}}>
                      <button onClick={function(){setEditUser(u);}}
                        style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"3px 10px",fontSize:11,cursor:"pointer",color:"var(--gold)"}}>✏️ Edit</button>
                      {props.userProfile?.is_super_admin && (
                        <button onClick={function(){toggleAdmin(u);}}
                          style={{border:"1.5px solid",borderColor:isAdmin?"var(--red)":"var(--gold)",background:"transparent",color:isAdmin?"var(--red)":"var(--gold)",borderRadius:8,padding:"3px 10px",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                          {isAdmin?"Revoke Admin":"Make Admin"}
                        </button>
                      )}
                      <button onClick={function(){deleteResident(u);}}
                        style={{border:"none",background:"var(--bg)",borderRadius:6,padding:"3px 10px",fontSize:11,cursor:"pointer",color:"var(--red)"}}>🗑 Delete</button>
                    </div>
                  </div>
                </div>
              );
            })}
            {residents.length===0&&<div className="empty"><div className="empty-icon">👥</div><div>No residents registered yet</div></div>}
          </div>
        </div>
      )}

      {/* Add / Edit user sheet */}
      {(showAddUser || editUser) && (
        <div className="overlay" onClick={function(){setShowAddUser(false);setEditUser(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div><div className="sheet-title">{editUser?"Edit User":"Add New User"}</div><div className="sheet-sub">{editUser?"Update resident details":"Directly create an active account — no approval needed"}</div></div>
              <button className="close-btn" onClick={function(){setShowAddUser(false);setEditUser(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div className="form-group"><label className="form-label">Full Name *</label>
                <input className="form-input" value={userForm.name} onChange={function(e){setUserForm(function(p){return Object.assign({},p,{name:e.target.value});});}}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div className="form-group"><label className="form-label">Flat *</label>
                  <select className="form-input" value={userForm.flat_id} onChange={function(e){setUserForm(function(p){return Object.assign({},p,{flat_id:e.target.value});});}}>
                    <option value="">Select</option>
                    {ALL_FLAT_IDS.map(function(f){return <option key={f} value={f}>{f}</option>;})}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Role *</label>
                  <select className="form-input" value={userForm.role} onChange={function(e){setUserForm(function(p){return Object.assign({},p,{role:e.target.value});});}}>
                    <option value="owner">Owner</option><option value="tenant">Tenant</option>
                  </select>
                </div>
              </div>
              <div className="form-group"><label className="form-label">Mobile Number * (username) {editUser?"— read-only":""}</label>
                <input className="form-input" type="tel" maxLength={10} value={userForm.phone} readOnly={!!editUser}
                  style={editUser?{background:"var(--bg)",color:"var(--muted)"}:{}}
                  onChange={function(e){setUserForm(function(p){return Object.assign({},p,{phone:e.target.value.replace(/\D/g,"")});});}}/>
              </div>
              <div className="form-group"><label className="form-label">{editUser?"New Password (leave blank to keep current)":"Password * (min 6 chars)"}</label>
                <input className="form-input" type="text" placeholder={editUser?"Leave blank to keep unchanged":"Set initial password"}
                  value={userForm.password} onChange={function(e){setUserForm(function(p){return Object.assign({},p,{password:e.target.value});});}}/>
              </div>
              {editUser && (
                <div className="form-group">
                  <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:13}}>
                    <input type="checkbox" checked={userForm.status==="active"} onChange={function(e){setUserForm(function(p){return Object.assign({},p,{status:e.target.checked?"active":"inactive"});});}}/>
                    Active Account
                  </label>
                </div>
              )}
              <button className="btn btn-success" onClick={saveUserForm} disabled={savingUser}>
                {savingUser?<span className="spinner"/>:(editUser?"✅ Update User":"✅ Create User")}
              </button>
              <button className="btn btn-secondary mt10" onClick={function(){setShowAddUser(false);setEditUser(null);}}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject form sheet */}
      {rejectForm && (
        <div className="overlay" onClick={function(){setRejectForm(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div><div className="sheet-title">Reject {rejectForm.type==="registration"?"Registration":"Payment"}</div><div className="sheet-sub">Provide a reason</div></div>
              <button className="close-btn" onClick={function(){setRejectForm(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div className="form-group"><label className="form-label">Rejection Reason *</label>
                <input className="form-input" placeholder="e.g. Invalid proof, duplicate request..." value={rejectForm.reason}
                  onChange={function(e){setRejectForm(function(p){return Object.assign({},p,{reason:e.target.value});});}}/>
              </div>
              <button className="btn btn-primary" style={{background:"var(--red)"}} onClick={function(){
                if(!rejectForm.reason){props.showToast("⚠️ Enter a reason"); return;}
                if(rejectForm.type==="registration") rejectRegistration(rejectForm.item,rejectForm.reason);
                else rejectPayment(rejectForm.item,rejectForm.reason);
              }}>❌ Confirm Rejection</button>
              <button className="btn btn-secondary mt10" onClick={function(){setRejectForm(null);}}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp welcome message */}
      {showAuthSheet && <AuthAccountsSheet onClose={function(){setShowAuthSheet(false);}}/>}
      {whatsappMsg && (
        <div className="overlay" onClick={function(){setWhatsappMsg(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-handle"/>
            <div className="sheet-head">
              <div><div className="sheet-title">Send Welcome Message</div><div className="sheet-sub">Open WhatsApp to {whatsappMsg.name}</div></div>
              <button className="close-btn" onClick={function(){setWhatsappMsg(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div style={{background:"#E8F5EE",borderRadius:12,padding:"14px",fontSize:13,lineHeight:1.7,marginBottom:16,whiteSpace:"pre-wrap",color:"#1A3A1A"}}>{whatsappMsg.msg}</div>
              <button className="btn btn-success" onClick={function(){
                window.open("https://wa.me/91"+whatsappMsg.phone+"?text="+encodeURIComponent(whatsappMsg.msg),"_blank");
                setWhatsappMsg(null);
              }}>📱 Open WhatsApp</button>
              <button className="btn btn-secondary mt10" onClick={function(){setWhatsappMsg(null);}}>Skip</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── ReportsTab ─────────────────────────────────────────────────
// Fetches the rows a report needs. Shared by the Reports screen and the monthly e-mail job,
// so the e-mailed workbook always matches what the screen shows.
async function fetchReportData(reportId, filters, ctx) {
  ctx = ctx || {};
  var data = {};
    if (reportId==="monthly_collection") {
      var r = await supabase.from("monthly_summary").select("*").order("billing_month");
      data.rows = r.data || [];
    }
    else if (reportId==="monthly_expense") {
      var ex = await supabase.from("expenses").select("*").order("expense_date");
      data.rows = ex.data || [];
    }
    else if (reportId==="income_expenditure") {
      var fromDate = filters.fromMonth+"-01";
      var toDate   = monthEndDate(filters.toMonth);
      // Fetch payments in batches to bypass Supabase 1000-row limit
      var allPayments = [];
      var batchSize = 1000;
      var offset = 0;
      while(true) {
        var batch = await supabase.from("payments").select("*")
          .gte("billing_month",filters.fromMonth).lte("billing_month",filters.toMonth)
          .order("payment_date",{ascending:true})
          .range(offset, offset+batchSize-1);
        if(batch.data && batch.data.length>0) {
          allPayments = allPayments.concat(batch.data);
          if(batch.data.length < batchSize) break; // last batch
          offset += batchSize;
        } else break;
      }
      var [exp, oi, cp, fd] = await Promise.all([
        supabase.from("expenses").select("*").gte("expense_date",fromDate).lte("expense_date",toDate),
        supabase.from("other_income").select("*").gte("received_date",fromDate).lte("received_date",toDate),
        supabase.from("corpus_payments").select("*").gte("paid_date",fromDate).lte("paid_date",toDate),
        supabase.from("fixed_deposits").select("*").gte("matured_date",fromDate).lte("matured_date",toDate),
      ]);
      data.payments = allPayments; data.expenses = exp.data||[];
      data.otherIncome = oi.data||[]; data.corpus = cp.data||[]; data.fd = fd.data||[];
    }
    else if (reportId==="bank_balance") {
      var lb = await supabase.from("live_bank_balance").select("*").single();
      data.balance = lb.data || {};
    }
    else if (reportId==="expense_category") {
      var e = await supabase.from("expenses").select("*").gte("expense_date",filters.fromMonth+"-01").lte("expense_date",monthEndDate(filters.toMonth));
      data.rows = e.data || [];
    }
    else if (reportId==="corpus_register") {
      var c = await supabase.from("corpus_payments").select("*").order("paid_date");
      data.rows = c.data || [];
    }
    else if (reportId==="fd_register") {
      var f = await supabase.from("fixed_deposits").select("*").order("invested_date");
      data.rows = f.data || [];
    }
    else if (reportId==="flat_ledger") {
      if (filters.flatId) {
        var [bills, pays] = await Promise.all([
          supabase.from("bills").select("*").eq("flat_id",filters.flatId).order("billing_month"),
          supabase.from("payments").select("*").eq("flat_id",filters.flatId).order("payment_date"),
        ]);
        data.bills = bills.data||[]; data.payments = pays.data||[];
      }
    }
    else if (reportId==="defaulter_list") {
      var ov = await supabase.from("overdue_summary").select("*").order("flat_id").order("billing_month");
      data.rows = ov.data || [];
    }
    else if (reportId==="ageing_report") {
      var ov2 = await supabase.from("overdue_summary").select("*");
      data.rows = ov2.data || [];
    }
    else if (reportId==="payment_mode") {
      var allPmRows = [];
      var pmOff = 0;
      while(true){
        var pmBatch = await supabase.from("payments").select("*")
          .gte("billing_month",filters.fromMonth).lte("billing_month",filters.toMonth)
          .range(pmOff, pmOff+999);
        if(pmBatch.data&&pmBatch.data.length>0){allPmRows=allPmRows.concat(pmBatch.data);if(pmBatch.data.length<1000)break;pmOff+=1000;}else break;
      }
      data.rows = allPmRows;
    }
    else if (reportId==="advance_payment") {
      var bills2 = await supabase.from("bills").select("*").eq("status","paid").gt("billing_month",getCurrentMonth());
      data.rows = bills2.data || [];
    }
    else if (reportId==="variance_report") {
      // Fetch all payments and join with bills to find mismatches
      var [pays, bills3] = await Promise.all([
        supabase.from("payments").select("*").gte("billing_month",filters.fromMonth).lte("billing_month",filters.toMonth).order("billing_month",{ascending:false}),
        supabase.from("bills").select("flat_id,billing_month,total_amount,arrears,status").gte("billing_month",filters.fromMonth).lte("billing_month",filters.toMonth),
      ]);
      var billMap = {};
      (bills3.data||[]).forEach(function(b){ billMap[b.flat_id+"|"+b.billing_month]=b; });
      var varRows = (pays.data||[]).map(function(p){
        var bill = billMap[p.flat_id+"|"+p.billing_month];
        var expected = bill ? bill.total_amount : 0;
        var variance = expected > 0 ? (p.amount_paid - expected) : 0;
        return Object.assign({},p,{expected_amount:expected, variance:variance, bill_status:bill?bill.status:"unknown"});
      }).filter(function(r){ return r.expected_amount>0 && r.variance!==0; });
      data.rows = varRows;
      data.allPayments = pays.data||[];
    }
    else if (reportId==="agm_report") {
      var fyFrom = filters.fromMonth, fyTo = filters.toMonth;
      var [pay2, exp2, ov3, lb2] = await Promise.all([
        supabase.from("payments").select("*").gte("billing_month",fyFrom).lte("billing_month",fyTo).range(0,1999),
        supabase.from("expenses").select("*").gte("expense_date",fyFrom+"-01").lte("expense_date",monthEndDate(fyTo)),
        supabase.from("overdue_summary").select("*"),
        supabase.from("live_bank_balance").select("*").single(),
      ]);
      data.payments = pay2.data||[]; data.expenses = exp2.data||[];
      data.overdue = ov3.data||[]; data.balance = lb2.data||{};
    }
    else if (reportId==="salary_register") {
      data.rows = ctx.employeeDetails || [];
    }
    else if (reportId==="slab_history") {
      data.rows = ctx.maintenanceSlabs || [];
    }
    else if (reportId==="eb_summary") {
      data.rows = ctx.ebDetails || [];
    }
  return data;
}

function ReportsTab(props) {
  var [activeReport, setActiveReport] = useState(null);
  var [reportData, setReportData] = useState(null);
  var [loadingReport, setLoadingReport] = useState(false);
  var [filters, setFilters] = useState({fromMonth:"2022-06", toMonth:getCurrentMonth(), flatId:""});

  var ALL_FLATS_LIST = ["A1","A2","A3","A4","A5","A6","B1","B2","B3","B4","B5","B6","C1","C2","C3","C4","C5","C6","D1D2","D3","D4","D5","E1","E2","E3","E4","F1","F2","F3","F4"];

  var REPORT_CATEGORIES = [
    { cat:"Financial", reports:[
      {id:"monthly_collection",  icon:"📅", name:"Monthly Collection Summary",  desc:"Billed vs collected vs outstanding, by month"},
      {id:"monthly_expense",     icon:"📉", name:"Monthly Expense Summary",      desc:"Total expenses by month with category breakdown"},
      {id:"income_expenditure",  icon:"📈", name:"Income & Expenditure",         desc:"Full income/expense statement for a period"},
      {id:"bank_balance",        icon:"🏦", name:"Bank Balance Statement",       desc:"Opening, inflows, outflows, closing balance"},
      {id:"expense_category",    icon:"🥧", name:"Expense by Category",          desc:"Category-wise expense breakdown with trend"},
      {id:"corpus_register",     icon:"💎", name:"Corpus Fund Register",         desc:"Who paid, who hasn't, running total"},
      {id:"fd_register",         icon:"🏛", name:"Fixed Deposit Register",       desc:"Investments, maturities, interest earned"},
    ]},
    { cat:"Collection & Dues", reports:[
      {id:"flat_ledger",     icon:"📒", name:"Flat-wise Ledger",        desc:"Complete payment history for one flat"},
      {id:"defaulter_list",  icon:"🚨", name:"Defaulter / Dues Report", desc:"Current & all-time overdue, sorted by severity"},
      {id:"ageing_report",   icon:"⏳", name:"Arrear Ageing Report",    desc:"0-30 / 31-60 / 61-90 / 90+ days overdue"},
      {id:"payment_mode",    icon:"💳", name:"Payment Mode Summary",    desc:"Cash / UPI / NEFT / Cheque reconciliation"},
      {id:"advance_payment", icon:"⏩", name:"Advance Payment Report",  desc:"Flats that have pre-paid future months"},
      {id:"variance_report", icon:"⚖️", name:"Payment Variance Report", desc:"Short / excess payments — mismatches between paid and expected amounts"},
    ]},
    { cat:"Resident & Operational", reports:[
      {id:"agm_report",     icon:"📋", name:"Annual General Report",   desc:"Full year summary for AGM presentation"},
      {id:"salary_register",icon:"👷", name:"Staff Salary Register",   desc:"Monthly payslip-style summary"},
      {id:"slab_history",   icon:"🏷", name:"Maintenance Slab History",desc:"When rates changed and by how much"},
      {id:"eb_summary",     icon:"⚡", name:"EB / Utility Summary",    desc:"Block-wise electricity service numbers"},
    ]},
  ];

  var [packBusy, setPackBusy] = useState(false);
  var [packMsg, setPackMsg] = useState(null);

  // Admin button: e-mail this month's pack now (the same file that is sent automatically on the last day of each month)
  async function sendPackNow() {
    if (!window.confirm("E-mail this month's report pack now?\n\nIt goes to the association's report address(es).")) return;
    setPackBusy(true); setPackMsg(null);
    try {
      var cur = await supabase.auth.getSession();
      var token = cur.data && cur.data.session ? cur.data.session.access_token : null;
      if (!token) { setPackMsg({ ok: false, text: "This device is on the older sign-in. Log out, log in again, then try again." }); setPackBusy(false); return; }
      var r = await callAuthApi({ action: "send-now" }, token, "/api/monthly-report");
      var e = (r.body && r.body.error) || "";
      if (r.ok) setPackMsg({ ok: true, text: "✅ Sent to " + r.body.sent_to + " address" + (r.body.sent_to === 1 ? "" : "es") + " — " + r.body.reports + " reports, " + r.body.sheets + " sheets." + (r.body.failed && r.body.failed.length ? " Could not generate: " + r.body.failed.join(", ") + "." : "") });
      else if (e === "email_not_configured") setPackMsg({ ok: false, text: "Gmail isn't set up yet. Add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel (Settings → Environment Variables), redeploy, then try again." });
      else if (e === "email_failed") setPackMsg({ ok: false, text: "Gmail refused to send: " + ((r.body && r.body.detail) || "unknown reason") });
      else setPackMsg({ ok: false, text: describeApiFailure(r) });
    } catch (err) { setPackMsg({ ok: false, text: "Could not send: " + (err.message || err) }); }
    setPackBusy(false);
  }

  async function openReport(reportId) {
    setActiveReport(reportId);
    setLoadingReport(true);
    setReportData(null);

    // Default to current financial year (Apr–Mar) when opening AGM report for the first time
    if (reportId==="agm_report" && filters.fromMonth==="2022-06") {
      var now = new Date();
      var fyStartYear = now.getMonth()>=3 ? now.getFullYear() : now.getFullYear()-1; // FY starts April
      var fyFrom = fyStartYear+"-04";
      var fyTo   = (fyStartYear+1)+"-03";
      if (fyTo > getCurrentMonth()) fyTo = getCurrentMonth();
      filters = Object.assign({}, filters, {fromMonth:fyFrom, toMonth:fyTo});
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
    return (
      <ReportViewer
        reportId={activeReport}
        data={reportData}
        loading={loadingReport}
        filters={filters}
        setFilters={setFilters}
        onReload={function(){openReport(activeReport);}}
        onBack={function(){setActiveReport(null);setReportData(null);}}
        onPrint={printReport}
        flatsList={ALL_FLATS_LIST}
        flats={(props.flats||[])}
        aptInfo={props.aptInfo}
      />
    );
  }

  return (
    <div style={{padding:"14px 16px 24px"}}>
      {props.canEmail && (
        <div style={{background:"var(--card)",border:"1.5px solid var(--border)",borderRadius:12,padding:"12px 14px",marginBottom:16}}>
          <div style={{fontSize:13,fontWeight:700}}>📧 Monthly report pack</div>
          <div style={{fontSize:12,color:"var(--muted)",margin:"4px 0 10px",lineHeight:1.5}}>All reports in one Excel file, e-mailed automatically on the last day of every month. You can also send this month's pack now.</div>
          <button className="btn btn-secondary" onClick={sendPackNow} disabled={packBusy}>{packBusy ? "Sending…" : "Send this month's pack now"}</button>
          {packMsg && <div style={{marginTop:8,fontSize:12,color:packMsg.ok?"var(--green)":"var(--red)",lineHeight:1.5}}>{packMsg.text}</div>}
        </div>
      )}
      <div style={{fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)",marginBottom:12}}>Available Reports</div>
      {REPORT_CATEGORIES.map(function(group){
        return (
          <div key={group.cat} style={{marginBottom:18}}>
            <div style={{fontSize:12,fontWeight:700,color:"var(--gold)",marginBottom:8}}>{group.cat}</div>
            <div className="card">
              {group.reports.map(function(r){
                return (
                  <div key={r.id} className="rep-item" onClick={function(){openReport(r.id);}}>
                    <div className="rep-left">
                      <div className="rep-icon">{r.icon}</div>
                      <div><div className="rep-name">{r.name}</div><div className="rep-desc">{r.desc}</div></div>
                    </div>
                    <div style={{fontSize:18,color:"var(--muted)"}}>›</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

var REPORT_TITLES = {
  monthly_collection:"Monthly_Collection_Summary", monthly_expense:"Monthly_Expense_Summary",
  income_expenditure:"Income_Expenditure",
  bank_balance:"Bank_Balance_Statement", expense_category:"Expense_by_Category",
  corpus_register:"Corpus_Fund_Register", fd_register:"Fixed_Deposit_Register",
  flat_ledger:"Flat_Ledger", defaulter_list:"Defaulter_List", ageing_report:"Arrear_Ageing",
  payment_mode:"Payment_Mode_Summary", advance_payment:"Advance_Payment",
  agm_report:"AGM_Report", salary_register:"Salary_Register",
  slab_history:"Maintenance_Slab_History", eb_summary:"EB_Summary"
};

// ── ReportViewer ───────────────────────────────────────────────
function ReportViewer(props) {
  var id = props.reportId;
  var d  = props.data || {};
  var apt = props.aptInfo || {};

  function Header(title, sub) {
    return (
      <div className="print-header">
        <div style={{fontSize:20,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{apt.name||"Antony Pallazo"}</div>
        <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{apt.address||""}</div>
        <div style={{fontSize:15,fontWeight:700,marginTop:12}}>{title}</div>
        {sub && <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{sub}</div>}
        <div style={{fontSize:10,color:"var(--muted)",marginTop:6}}>Generated on {new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</div>
      </div>
    );
  }

  var exportSheetsRef = useRef([]);

  function extractText(node) {
    if (node==null) return "";
    if (typeof node==="string"||typeof node==="number") return String(node);
    if (Array.isArray(node)) return node.map(extractText).join("");
    if (node.props && node.props.children) return extractText(node.props.children);
    return "";
  }

  function Toolbar() {
    return (
      <div className="report-toolbar">
        <button className="rep-tb-btn rep-tb-back" onClick={props.onBack}>← Back</button>
        <button className="rep-tb-btn rep-tb-excel" onClick={function(){exportExcel();}}>📊 Excel</button>
        <button className="rep-tb-btn rep-tb-print" onClick={props.onPrint}>🖨 PDF</button>
      </div>
    );
  }

  function exportExcel() {
    var sheets = exportSheetsRef.current;
    if (!sheets.length) { alert("No data to export"); return; }
    var wb = XLSX.utils.book_new();
    sheets.forEach(function(s) {
      if (!s.rows.length) return;
      var ws = XLSX.utils.aoa_to_sheet([s.headers].concat(s.rows));
      var widths = s.headers.map(function(h,i){
        var maxLen = Math.max(h.length, ...s.rows.map(function(r){return String(r[i]||"").length;}));
        return { wch: Math.min(maxLen+2, 45) };
      });
      ws['!cols'] = widths;
      XLSX.utils.book_append_sheet(wb, ws, s.title.slice(0,31));
    });
    var fname = (REPORT_TITLES[id]||"report")+"_"+new Date().toISOString().slice(0,10)+".xlsx";
    XLSX.writeFile(wb, fname);
  }

  // Reset sheets before each render so they don't duplicate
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
      title: sectionTitle || ("Sheet"+(exportSheetsRef.current.length+1)),
      headers: headers,
      rows: rawRows
    });
    if (props.sheetsOut) props.sheetsOut.push(exportSheetsRef.current[exportSheetsRef.current.length - 1]);
    return (
      <table className="report-table">
        <thead><tr>{headers.map(function(h){return <th key={h}>{h}</th>;})}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    );
  }

  if (props.loading) return (
    <div style={{padding:"40px 20px",textAlign:"center"}}>
      <Toolbar/>
      <div style={{marginTop:30}}><div className="spinner" style={{borderTopColor:"var(--gold)",borderColor:"var(--border)"}}/></div>
      <div style={{color:"var(--muted)",marginTop:12,fontSize:13}}>Loading report data…</div>
    </div>
  );

  return (
    <div className="report-wrap">
      <Toolbar/>
      <div className="report-content">

        {/* 1. Monthly Collection Summary */}
        {id==="monthly_collection" && (<>
          {Header("Monthly Collection Summary","All months · "+(d.rows?d.rows.length:0)+" records")}
          {Table(["Month","Flats","Paid","Overdue","Collected","Dues","Expected"],
            (d.rows||[]).map(function(r){
              return <tr key={r.billing_month}>
                <td>{monthLabel(r.billing_month)}</td><td>{r.total_flats}</td>
                <td style={{color:"var(--green)"}}>{r.paid_count}</td>
                <td style={{color:"var(--red)"}}>{r.overdue_count}</td>
                <td>{fmtRupee(r.collected)}</td><td>{fmtRupee(r.dues)}</td><td>{fmtRupee(r.expected)}</td>
              </tr>;
            })
          , "Monthly Collection")}
          <div className="report-totals">
            Total Collected: <b>{fmtRupee((d.rows||[]).reduce(function(s,r){return s+(r.collected||0);},0))}</b> ·
            Total Dues: <b>{fmtRupee((d.rows||[]).reduce(function(s,r){return s+(r.dues||0);},0))}</b>
          </div>
        </>)}

        {/* 2. Monthly Expense Summary */}
        {id==="monthly_expense" && (<>
          {Header("Monthly Expense Summary","All months · expense breakdown by month")}
          {(function(){
            // Group expenses by billing_month (use expense_date month)
            var byMonth = {};
            (d.rows||[]).forEach(function(e){
              var bm = e.billing_month || (e.expense_date ? e.expense_date.slice(0,7) : "Unknown");
              if (!byMonth[bm]) byMonth[bm] = {total:0, cats:{}};
              byMonth[bm].total += e.amount;
              byMonth[bm].cats[e.category] = (byMonth[bm].cats[e.category]||0) + e.amount;
            });
            var months = Object.keys(byMonth).sort();
            var grandTotal = months.reduce(function(s,m){return s+byMonth[m].total;},0);
            var allCats = [...new Set((d.rows||[]).map(function(e){return e.category;}))].sort();

            return (<>
              {Table(["Month","Total","Salary","Electricity","Sewage","Repairs","Cleaning","Other"],
                months.map(function(m){
                  var mdata = byMonth[m];
                  return <tr key={m}>
                    <td>{monthLabel(m)}</td>
                    <td style={{fontWeight:700}}>{fmtRupee(mdata.total)}</td>
                    <td>{fmtRupee(mdata.cats["Salary"]||0)}</td>
                    <td>{fmtRupee(mdata.cats["Electricity"]||0)}</td>
                    <td>{fmtRupee(mdata.cats["Sewage"]||0)}</td>
                    <td>{fmtRupee(mdata.cats["Repairs"]||0)}</td>
                    <td>{fmtRupee(mdata.cats["Cleaning"]||0)}</td>
                    <td>{fmtRupee(["Maintenance","Admin","Staff Welfare","Other"].reduce(function(s,c){return s+(mdata.cats[c]||0);},0))}</td>
                  </tr>;
                }), "Monthly Expense Summary"
              )}
              <div className="report-totals">
                Grand Total: <b>{fmtRupee(grandTotal)}</b> across {months.length} months · {(d.rows||[]).length} transactions
              </div>
            </>);
          })()}
        </>)}

        {/* 3. Income & Expenditure */}
        {id==="income_expenditure" && (<>
          {Header("Income & Expenditure Statement", monthLabel(props.filters.fromMonth)+" — "+monthLabel(props.filters.toMonth))}
          <div className="report-filter-row">
            <select className="form-input" value={props.filters.fromMonth} onChange={function(e){
              var nf = e.target.value;
              props.setFilters(function(p){return Object.assign({},p,{fromMonth:nf, toMonth: p.toMonth<nf?nf:p.toMonth});});
            }}>
              {ALL_MONTHS.map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <span style={{padding:"0 4px",color:"var(--muted)",fontSize:12}}>to</span>
            <select className="form-input" value={props.filters.toMonth} onChange={function(e){props.setFilters(function(p){return Object.assign({},p,{toMonth:e.target.value});});}}>
              {ALL_MONTHS.filter(function(m){return m>=props.filters.fromMonth;}).map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <button className="rep-apply-btn" onClick={props.onReload}>Apply</button>
          </div>
          {(function(){
            var totalMaint = (d.payments||[]).reduce(function(s,p){return s+(p.amount_paid||0);},0);
            var totalOther = (d.otherIncome||[]).filter(function(o){return o.source!=="Opening Bank Balance";}).reduce(function(s,o){return s+(o.amount||0);},0);
            var totalCorpus = (d.corpus||[]).reduce(function(s,c){return s+(c.amount||0);},0);
            var totalFdMat = (d.fd||[]).reduce(function(s,f){return s+(f.matured_amount||0);},0);
            var totalIncome = totalMaint+totalOther+totalCorpus+totalFdMat;
            var totalExp = (d.expenses||[]).reduce(function(s,e){return s+(e.amount||0);},0);
            var hasAnyData = (d.payments||[]).length+(d.otherIncome||[]).length+(d.corpus||[]).length+(d.fd||[]).length+(d.expenses||[]).length > 0;

            return (<>
              {!hasAnyData && <div className="empty"><div className="empty-icon">📭</div><div>No transactions found in this period</div></div>}

              {/* Income summary */}
              <div className="report-section-title">Income Summary</div>
              {Table(["Source","Amount"],[
                <tr key="m"><td>Maintenance Collected ({(d.payments||[]).length} payments)</td><td>{fmtRupee(totalMaint)}</td></tr>,
                <tr key="o"><td>Other Income ({(d.otherIncome||[]).length} entries)</td><td>{fmtRupee(totalOther)}</td></tr>,
                <tr key="c"><td>Corpus Fund ({(d.corpus||[]).length} entries)</td><td>{fmtRupee(totalCorpus)}</td></tr>,
                <tr key="f"><td>FD Matured ({(d.fd||[]).length} entries)</td><td>{fmtRupee(totalFdMat)}</td></tr>,
              ], "Income Summary")}
              <div className="report-totals">Total Income: <b>{fmtRupee(totalIncome)}</b></div>

              {/* Detailed Maintenance payments */}
              {(d.payments||[]).length>0 && <>
                <div className="report-section-title" style={{marginTop:18}}>Maintenance Payments — Detail</div>
                {Table(["Date","Flat","Month Billed","Mode","Amount"],
                  (d.payments||[]).sort(function(a,b){return (a.payment_date||"").localeCompare(b.payment_date||"");}).map(function(p,i){
                    return <tr key={p.id||i}><td>{p.payment_date}</td><td>{p.flat_id}</td><td>{monthLabel(p.billing_month)}</td><td>{p.mode}</td><td>{fmtRupee(p.amount_paid)}</td></tr>;
                  })
                , "Maintenance Payments")}
              </>}

              {/* Detailed Other Income */}
              {(d.otherIncome||[]).filter(function(o){return o.source!=="Opening Bank Balance";}).length>0 && <>
                <div className="report-section-title" style={{marginTop:18}}>Other Income — Detail</div>
                {Table(["Date","Source","Amount"],
                  (d.otherIncome||[]).filter(function(o){return o.source!=="Opening Bank Balance";}).sort(function(a,b){return (a.received_date||"").localeCompare(b.received_date||"");}).map(function(o,i){
                    return <tr key={o.id||i}><td>{o.received_date||"—"}</td><td>{o.source}</td><td>{fmtRupee(o.amount)}</td></tr>;
                  })
                , "Other Income")}
              </>}

              {/* Detailed Corpus */}
              {(d.corpus||[]).length>0 && <>
                <div className="report-section-title" style={{marginTop:18}}>Corpus Fund — Detail</div>
                {Table(["Date","Flat","Mode","Amount"],
                  (d.corpus||[]).sort(function(a,b){return (a.paid_date||"").localeCompare(b.paid_date||"");}).map(function(c,i){
                    return <tr key={c.id||i}><td>{c.paid_date||"—"}</td><td>{c.flat_id}</td><td>{c.mode||"—"}</td><td>{fmtRupee(c.amount)}</td></tr>;
                  })
                , "Corpus Payments")}
              </>}

              {/* Detailed FD Matured */}
              {(d.fd||[]).length>0 && <>
                <div className="report-section-title" style={{marginTop:18}}>Fixed Deposits Matured — Detail</div>
                {Table(["Account No","Maturity Date","Invested","Matured Amount","Interest"],
                  (d.fd||[]).map(function(f,i){
                    return <tr key={f.id||i}><td style={{fontFamily:"monospace"}}>{f.account_no}</td><td>{f.matured_date}</td><td>{fmtRupee(f.invested_amount)}</td><td>{fmtRupee(f.matured_amount)}</td><td style={{color:"var(--green)"}}>{fmtRupee(f.matured_amount-f.invested_amount)}</td></tr>;
                  })
                , "FD Matured")}
              </>}

              {/* Detailed Expenses */}
              <div className="report-section-title" style={{marginTop:18}}>Expenditure — Category Summary</div>
              {Table(["Category","Amount"],
                Object.entries((d.expenses||[]).reduce(function(acc,e){acc[e.category]=(acc[e.category]||0)+e.amount;return acc;},{}))
                  .sort(function(a,b){return b[1]-a[1];})
                  .map(function(c){return <tr key={c[0]}><td>{catEmoji(c[0])} {c[0]}</td><td>{fmtRupee(c[1])}</td></tr>;})
              , "Expense Category")}
              <div className="report-totals">Total Expenditure: <b>{fmtRupee(totalExp)}</b></div>

              {(d.expenses||[]).length>0 && <>
                <div className="report-section-title" style={{marginTop:18}}>Expenditure — Detail</div>
                {Table(["Date","Expense Description","Category","Amount"],
                  (d.expenses||[]).sort(function(a,b){return (a.expense_date||"").localeCompare(b.expense_date||"");}).map(function(e,i){
                    return <tr key={e.id||i}><td>{e.expense_date}</td><td>{e.vendor}</td><td>{e.category}</td><td>{fmtRupee(e.amount)}</td></tr>;
                  })
                , "Expense Detail")}
              </>}

              <div className="report-totals" style={{borderTop:"2px solid var(--text)",paddingTop:8,marginTop:8}}>
                Net Surplus / Deficit for Period: <b style={{color:totalIncome-totalExp>=0?"var(--green)":"var(--red)"}}>{fmtRupee(totalIncome-totalExp)}</b>
              </div>
            </>);
          })()}
        </>)}

        {/* 3. Bank Balance Statement */}
        {id==="bank_balance" && (<>
          {Header("Bank Balance Statement","As of "+new Date().toLocaleDateString("en-IN"))}
          {Table(["Item","Amount"],[
            <tr key="o"><td>Opening Balance (May 2022)</td><td>{fmtRupee(d.balance?.opening_balance)}</td></tr>,
            <tr key="m"><td>(+) Maintenance Collected</td><td style={{color:"var(--green)"}}>{fmtRupee(d.balance?.total_maintenance)}</td></tr>,
            <tr key="c"><td>(+) Corpus Fund</td><td style={{color:"var(--green)"}}>{fmtRupee(d.balance?.total_corpus)}</td></tr>,
            <tr key="oi"><td>(+) Other Income</td><td style={{color:"var(--green)"}}>{fmtRupee(d.balance?.total_other_income)}</td></tr>,
            <tr key="fm"><td>(+) FD Matured</td><td style={{color:"var(--green)"}}>{fmtRupee(d.balance?.total_fd_matured)}</td></tr>,
            <tr key="e"><td>(−) Total Expenses</td><td style={{color:"var(--red)"}}>{fmtRupee(d.balance?.total_expenses)}</td></tr>,
            <tr key="fi"><td>(−) FD Invested</td><td style={{color:"var(--red)"}}>{fmtRupee(d.balance?.total_fd_invested)}</td></tr>,
          ], "Bank Balance")}
          <div className="report-totals" style={{borderTop:"2px solid var(--text)",paddingTop:8}}>
            Net Bank Balance: <b style={{color:"var(--green)"}}>{fmtRupee(d.balance?.net_bank_balance)}</b><br/>
            Active FD (separate asset): <b>{fmtRupee(d.balance?.active_fd_amount)}</b>
          </div>
        </>)}

        {/* 4. Expense by Category */}
        {id==="expense_category" && (<>
          {Header("Expense by Category", monthLabel(props.filters.fromMonth)+" — "+monthLabel(props.filters.toMonth))}
          <div className="report-filter-row">
            <select className="form-input" value={props.filters.fromMonth} onChange={function(e){
              var nf = e.target.value;
              props.setFilters(function(p){return Object.assign({},p,{fromMonth:nf, toMonth: p.toMonth<nf?nf:p.toMonth});});
            }}>
              {ALL_MONTHS.map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <span style={{padding:"0 4px",color:"var(--muted)",fontSize:12}}>to</span>
            <select className="form-input" value={props.filters.toMonth} onChange={function(e){props.setFilters(function(p){return Object.assign({},p,{toMonth:e.target.value});});}}>
              {ALL_MONTHS.filter(function(m){return m>=props.filters.fromMonth;}).map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <button className="rep-apply-btn" onClick={props.onReload}>Apply</button>
          </div>
          {(function(){
            var bycat = (d.rows||[]).reduce(function(acc,e){acc[e.category]=(acc[e.category]||0)+e.amount;return acc;},{});
            var total = Object.values(bycat).reduce(function(a,b){return a+b;},0);
            return (<>
              {Table(["Category","Amount","% of Total"],
                Object.entries(bycat).sort(function(a,b){return b[1]-a[1];}).map(function(c){
                  return <tr key={c[0]}><td>{catEmoji(c[0])} {c[0]}</td><td>{fmtRupee(c[1])}</td><td>{total>0?Math.round(c[1]/total*100):0}%</td></tr>;
                })
              , "Expense by Category")}
              <div className="report-totals">Total Expenses: <b>{fmtRupee(total)}</b> across {(d.rows||[]).length} transactions</div>
            </>);
          })()}
        </>)}

        {/* 5. Corpus Register */}
        {id==="corpus_register" && (<>
          {Header("Corpus Fund Register","All 30 flats")}
          {(function(){
            var paidFlats = (d.rows||[]).map(function(r){return r.flat_id;});
            var unpaid = (props.flatsList||[]).filter(function(f){return paidFlats.indexOf(f)===-1;});
            return (<>
              {Table(["Flat","Date Paid","Mode","Amount"],
                (d.rows||[]).map(function(r){return <tr key={r.id}><td>{r.flat_id}</td><td>{r.paid_date||"—"}</td><td>{r.mode||"—"}</td><td>{fmtRupee(r.amount)}</td></tr>;})
                  .concat(unpaid.map(function(f){return <tr key={f} style={{opacity:.5}}><td>{f}</td><td colSpan="2">Not Paid</td><td>—</td></tr>;}))
              , "Corpus Register")}
              <div className="report-totals">
                Total Collected: <b>{fmtRupee((d.rows||[]).reduce(function(s,r){return s+r.amount;},0))}</b> ·
                Paid: {(d.rows||[]).length}/30 flats
              </div>
            </>);
          })()}
        </>)}

        {/* 6. FD Register */}
        {id==="fd_register" && (<>
          {Header("Fixed Deposit Register")}
          {Table(["Account No","Invested","Invested Date","Matured","Maturity Date","Interest","Status"],
            (d.rows||[]).map(function(f){
              return <tr key={f.id}>
                <td style={{fontFamily:"monospace"}}>{f.account_no}</td>
                <td>{fmtRupee(f.invested_amount)}</td><td>{f.invested_date}</td>
                <td>{f.matured_amount?fmtRupee(f.matured_amount):"—"}</td><td>{f.matured_date||"—"}</td>
                <td style={{color:"var(--green)"}}>{f.matured_amount?fmtRupee(f.matured_amount-f.invested_amount):"—"}</td>
                <td>{f.status}</td>
              </tr>;
            })
          , "FD Register")}
          <div className="report-totals">
            Total Invested: <b>{fmtRupee((d.rows||[]).reduce(function(s,f){return s+f.invested_amount;},0))}</b> ·
            Total Matured: <b>{fmtRupee((d.rows||[]).filter(function(f){return f.matured_amount;}).reduce(function(s,f){return s+f.matured_amount;},0))}</b>
          </div>
        </>)}

        {/* 7. Flat-wise Ledger */}
        {id==="flat_ledger" && (<>
          {Header("Flat-wise Ledger", props.filters.flatId?"Flat "+props.filters.flatId:"Select a flat")}
          <div className="report-filter-row">
            <select className="form-input" value={props.filters.flatId} onChange={function(e){props.setFilters(function(p){return Object.assign({},p,{flatId:e.target.value});});}}>
              <option value="">Select Flat</option>
              {(props.flatsList||[]).map(function(f){return <option key={f} value={f}>{f}</option>;})}
            </select>
            <button className="rep-apply-btn" onClick={props.onReload}>Load</button>
          </div>
          {props.filters.flatId && (<>
            <div className="report-section-title">Bills</div>
            {Table(["Month","Amount","Status","Arrears"],
              (d.bills||[]).map(function(b){return <tr key={b.billing_month}><td>{monthLabel(b.billing_month)}</td><td>{fmtRupee(b.total_amount)}</td><td style={{color:b.status==="paid"?"var(--green)":"var(--red)"}}>{b.status}</td><td>{b.arrears?fmtRupee(b.arrears):"—"}</td></tr>;})
            , "Bills")}
            <div className="report-section-title" style={{marginTop:16}}>Payments</div>
            {Table(["Date","Month","Amount","Mode"],
              (d.payments||[]).map(function(p,i){return <tr key={p.id||i}><td>{p.payment_date}</td><td>{monthLabel(p.billing_month)}</td><td>{fmtRupee(p.amount_paid)}</td><td>{p.mode}</td></tr>;})
            , "Payments")}
            <div className="report-totals">
              Total Paid: <b>{fmtRupee((d.payments||[]).reduce(function(s,p){return s+p.amount_paid;},0))}</b> ·
              Total Outstanding: <b style={{color:"var(--red)"}}>{fmtRupee((d.bills||[]).filter(function(b){return b.status==="overdue";}).reduce(function(s,b){return s+(b.arrears||0);},0))}</b>
            </div>
          </>)}
        </>)}

        {/* 8. Defaulter List */}
        {id==="defaulter_list" && (<>
          {Header("Defaulter / Dues Report","All flats with outstanding dues")}
          {(function(){
            var byFlat = {};
            (d.rows||[]).forEach(function(r){
              if(!byFlat[r.flat_id]) byFlat[r.flat_id]={months:[],total:0};
              byFlat[r.flat_id].months.push(r.billing_month);
              byFlat[r.flat_id].total += r.arrears;
            });
            var sorted = Object.entries(byFlat).sort(function(a,b){return b[1].total-a[1].total;});
            return (<>
              {Table(["Flat","Months Unpaid","Amount"],
                sorted.map(function(s){return <tr key={s[0]}><td>{s[0]}</td><td>{s[1].months.length} ({s[1].months.map(monthLabel).join(", ")})</td><td style={{color:"var(--red)"}}>{fmtRupee(s[1].total)}</td></tr>;})
              , "Defaulters")}
              <div className="report-totals">
                Total Outstanding: <b style={{color:"var(--red)"}}>{fmtRupee(sorted.reduce(function(s,x){return s+x[1].total;},0))}</b> ·
                {sorted.length} flats in default
              </div>
            </>);
          })()}
        </>)}

        {/* 9. Ageing Report */}
        {id==="ageing_report" && (<>
          {Header("Arrear Ageing Report","Days overdue based on due date")}
          {(function(){
            var today = new Date();
            var buckets = {"0-30":0,"31-60":0,"61-90":0,"90+":0};
            var bucketRows = {"0-30":[],"31-60":[],"61-90":[],"90+":[]};
            (d.rows||[]).forEach(function(r){
              var bm = r.billing_month;
              var y=parseInt(bm.slice(0,4)),m=parseInt(bm.slice(5,7));
              var dueDate = new Date(y,m,10); // due 10th of following month
              var days = Math.floor((today-dueDate)/(1000*60*60*24));
              var bucket = days<=30?"0-30":days<=60?"31-60":days<=90?"61-90":"90+";
              buckets[bucket]+=r.arrears;
              bucketRows[bucket].push(r);
            });
            return (<>
              {Table(["Ageing Bucket","Flats","Amount"],
                Object.keys(buckets).map(function(b){return <tr key={b}><td>{b} days</td><td>{bucketRows[b].length}</td><td style={{color:"var(--red)"}}>{fmtRupee(buckets[b])}</td></tr>;})
              , "Ageing")}
              <div className="report-totals">Total: <b style={{color:"var(--red)"}}>{fmtRupee(Object.values(buckets).reduce(function(a,b){return a+b;},0))}</b></div>
            </>);
          })()}
        </>)}

        {/* 10. Payment Mode Summary */}
        {id==="payment_mode" && (<>
          {Header("Payment Mode Summary", monthLabel(props.filters.fromMonth)+" — "+monthLabel(props.filters.toMonth))}
          <div className="report-filter-row">
            <select className="form-input" value={props.filters.fromMonth} onChange={function(e){
              var nf = e.target.value;
              props.setFilters(function(p){return Object.assign({},p,{fromMonth:nf, toMonth: p.toMonth<nf?nf:p.toMonth});});
            }}>
              {ALL_MONTHS.map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <span style={{padding:"0 4px",color:"var(--muted)",fontSize:12}}>to</span>
            <select className="form-input" value={props.filters.toMonth} onChange={function(e){props.setFilters(function(p){return Object.assign({},p,{toMonth:e.target.value});});}}>
              {ALL_MONTHS.filter(function(m){return m>=props.filters.fromMonth;}).map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <button className="rep-apply-btn" onClick={props.onReload}>Apply</button>
          </div>
          {(function(){
            var byMode = (d.rows||[]).reduce(function(acc,p){acc[p.mode]=(acc[p.mode]||0)+p.amount_paid;return acc;},{});
            var counts = (d.rows||[]).reduce(function(acc,p){acc[p.mode]=(acc[p.mode]||0)+1;return acc;},{});
            return (<>
              {Table(["Mode","Transactions","Amount"],
                Object.entries(byMode).sort(function(a,b){return b[1]-a[1];}).map(function(m){return <tr key={m[0]}><td>{m[0]}</td><td>{counts[m[0]]}</td><td>{fmtRupee(m[1])}</td></tr>;})
              , "Payment Mode")}
              <div className="report-totals">Total: <b>{fmtRupee(Object.values(byMode).reduce(function(a,b){return a+b;},0))}</b> across {(d.rows||[]).length} transactions</div>
            </>);
          })()}
        </>)}

        {/* 11. Advance Payment Report */}
        {id==="advance_payment" && (<>
          {Header("Advance Payment Report","Flats paid for future months")}
          {(function(){
            var byFlat = {};
            (d.rows||[]).forEach(function(b){
              if(!byFlat[b.flat_id]) byFlat[b.flat_id]={months:[],total:0};
              byFlat[b.flat_id].months.push(b.billing_month);
              byFlat[b.flat_id].total += b.total_amount;
            });
            var sorted = Object.entries(byFlat).sort(function(a,b){return b[1].months.length-a[1].months.length;});
            return (<>
              {Table(["Flat","Months Pre-Paid","Amount"],
                sorted.map(function(s){return <tr key={s[0]}><td>{s[0]}</td><td>{s[1].months.length} ({s[1].months.sort().map(monthLabel).join(", ")})</td><td style={{color:"var(--green)"}}>{fmtRupee(s[1].total)}</td></tr>;})
              , "Advance Payments")}
              {sorted.length===0&&<div className="empty"><div className="empty-icon">⏩</div><div>No advance payments found</div></div>}
              <div className="report-totals">Total Advance: <b style={{color:"var(--green)"}}>{fmtRupee(sorted.reduce(function(s,x){return s+x[1].total;},0))}</b></div>
            </>);
          })()}
        </>)}

        {/* 11b. Payment Variance Report */}
        {id==="variance_report" && (<>
          {Header("Payment Variance Report", monthLabel(props.filters.fromMonth)+" — "+monthLabel(props.filters.toMonth))}
          <div className="report-filter-row">
            <label className="rep-label">From</label>
            <select className="rep-select" value={props.filters.fromMonth} onChange={function(e){props.setFilters(function(f){return Object.assign({},f,{fromMonth:e.target.value});});}}>
              {ALL_MONTHS.map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <label className="rep-label">To</label>
            <select className="rep-select" value={props.filters.toMonth} onChange={function(e){props.setFilters(function(f){return Object.assign({},f,{toMonth:e.target.value});});}}>
              {ALL_MONTHS.map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <button className="rep-apply-btn" onClick={props.onReload}>Apply</button>
          </div>
          {(function(){
            var rows = d.rows||[];
            var shortfalls = rows.filter(function(r){return r.variance<0;});
            var excesses = rows.filter(function(r){return r.variance>0;});
            var totalShortfall = shortfalls.reduce(function(s,r){return s+Math.abs(r.variance);},0);
            var totalExcess = excesses.reduce(function(s,r){return s+r.variance;},0);
            return (<>
              {/* Summary cards */}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,margin:"0 16px 16px"}}>
                <div style={{background:"#FDEDEC",borderRadius:12,padding:"12px 14px"}}>
                  <div style={{fontSize:11,color:"var(--red)",fontWeight:700,marginBottom:4}}>⬇ SHORTFALL</div>
                  <div style={{fontSize:20,fontWeight:700,color:"var(--red)"}}>{fmtRupee(totalShortfall)}</div>
                  <div style={{fontSize:11,color:"var(--red)",marginTop:2}}>{shortfalls.length} transaction{shortfalls.length!==1?"s":""}</div>
                </div>
                <div style={{background:"#E8F5EE",borderRadius:12,padding:"12px 14px"}}>
                  <div style={{fontSize:11,color:"var(--green)",fontWeight:700,marginBottom:4}}>⬆ EXCESS</div>
                  <div style={{fontSize:20,fontWeight:700,color:"var(--green)"}}>{fmtRupee(totalExcess)}</div>
                  <div style={{fontSize:11,color:"var(--green)",marginTop:2}}>{excesses.length} transaction{excesses.length!==1?"s":""}</div>
                </div>
              </div>
              {rows.length===0&&<div className="empty"><div className="empty-icon">⚖️</div><div>No payment variances found for this period</div></div>}
              {shortfalls.length>0&&(<>
                <div style={{padding:"8px 16px 4px",fontSize:11,fontWeight:700,letterSpacing:"1px",color:"var(--red)",textTransform:"uppercase"}}>⬇ Shortfall Payments</div>
                {Table(["Flat","Month","Paid","Expected","Shortfall","Status"],
                  shortfalls.map(function(r){
                    return <tr key={r.id}>
                      <td>{r.flat_id}</td>
                      <td>{monthLabel(r.billing_month)}</td>
                      <td>{fmtRupee(r.amount_paid)}</td>
                      <td>{fmtRupee(r.expected_amount)}</td>
                      <td style={{color:"var(--red)",fontWeight:700}}>-{fmtRupee(Math.abs(r.variance))}</td>
                      <td><span style={{color:r.bill_status==="paid"?"var(--green)":"var(--red)",fontWeight:600}}>{r.bill_status==="paid"?"Cleared":"Balance Due"}</span></td>
                    </tr>;
                  })
                ,"Shortfall")}
              </>)}
              {excesses.length>0&&(<>
                <div style={{padding:"8px 16px 4px",fontSize:11,fontWeight:700,letterSpacing:"1px",color:"var(--green)",textTransform:"uppercase"}}>⬆ Excess Payments</div>
                {Table(["Flat","Month","Paid","Expected","Excess"],
                  excesses.map(function(r){
                    return <tr key={r.id}>
                      <td>{r.flat_id}</td>
                      <td>{monthLabel(r.billing_month)}</td>
                      <td>{fmtRupee(r.amount_paid)}</td>
                      <td>{fmtRupee(r.expected_amount)}</td>
                      <td style={{color:"var(--green)",fontWeight:700}}>+{fmtRupee(r.variance)}</td>
                    </tr>;
                  })
                ,"Excess")}
              </>)}
            </>);
          })()}
        </>)}

        {/* 12. AGM Report */}
        {id==="agm_report" && (<>
          {Header("Annual General Report", "Financial Year: "+monthLabel(props.filters.fromMonth)+" — "+monthLabel(props.filters.toMonth))}
          <div className="report-filter-row">
            <select className="form-input" value={props.filters.fromMonth} onChange={function(e){
              var nf = e.target.value;
              props.setFilters(function(p){return Object.assign({},p,{fromMonth:nf, toMonth: p.toMonth<nf?nf:p.toMonth});});
            }}>
              {ALL_MONTHS.map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <span style={{padding:"0 4px",color:"var(--muted)",fontSize:12}}>to</span>
            <select className="form-input" value={props.filters.toMonth} onChange={function(e){props.setFilters(function(p){return Object.assign({},p,{toMonth:e.target.value});});}}>
              {ALL_MONTHS.filter(function(m){return m>=props.filters.fromMonth;}).map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
            </select>
            <button className="rep-apply-btn" onClick={props.onReload}>Apply</button>
          </div>
          {(function(){
            var totalMaint = (d.payments||[]).reduce(function(s,p){return s+p.amount_paid;},0);
            var totalExp = (d.expenses||[]).reduce(function(s,e){return s+e.amount;},0);
            var totalOverdue = (d.overdue||[]).reduce(function(s,o){return s+o.arrears;},0);
            var defaultFlats = new Set((d.overdue||[]).map(function(o){return o.flat_id;})).size;
            return (<>
              <div className="report-section-title">Financial Year Summary</div>
              {Table(["Metric","Value"],[
                <tr key="1"><td>Maintenance Collected (this period)</td><td>{fmtRupee(totalMaint)}</td></tr>,
                <tr key="2"><td>Expenses Incurred (this period)</td><td>{fmtRupee(totalExp)}</td></tr>,
                <tr key="3"><td>Net Surplus / Deficit (this period)</td><td style={{color:totalMaint-totalExp>=0?"var(--green)":"var(--red)"}}>{fmtRupee(totalMaint-totalExp)}</td></tr>,
                <tr key="4"><td>Current Net Bank Balance (as of today)</td><td>{fmtRupee(d.balance?.net_bank_balance)}</td></tr>,
                <tr key="5"><td>Active FD Investment (as of today)</td><td>{fmtRupee(d.balance?.active_fd_amount)}</td></tr>,
                <tr key="6"><td>Total Outstanding Dues (as of today, all-time)</td><td style={{color:"var(--red)"}}>{fmtRupee(totalOverdue)}</td></tr>,
                <tr key="7"><td>Flats Currently in Default</td><td>{defaultFlats} of 30</td></tr>,
              ], "AGM Summary")}

              <div className="report-section-title" style={{marginTop:18}}>Maintenance Collected — Detail ({(d.payments||[]).length} payments)</div>
              {(d.payments||[]).length>0 ? Table(["Date","Flat","Billed Month","Mode","Amount"],
                (d.payments||[]).sort(function(a,b){return (a.payment_date||"").localeCompare(b.payment_date||"");}).map(function(p,i){
                  return <tr key={p.id||i}><td>{p.payment_date}</td><td>{p.flat_id}</td><td>{monthLabel(p.billing_month)}</td><td>{p.mode}</td><td>{fmtRupee(p.amount_paid)}</td></tr>;
                })
              , "AGM Maintenance") : <div className="empty"><div className="empty-icon">📭</div><div>No payments in this period</div></div>}

              <div className="report-section-title" style={{marginTop:18}}>Expenses — Category Summary</div>
              {Table(["Category","Amount"],
                Object.entries((d.expenses||[]).reduce(function(acc,e){acc[e.category]=(acc[e.category]||0)+e.amount;return acc;},{}))
                  .sort(function(a,b){return b[1]-a[1];})
                  .map(function(c){return <tr key={c[0]}><td>{catEmoji(c[0])} {c[0]}</td><td>{fmtRupee(c[1])}</td></tr>;})
              , "AGM Expense Category")}

              <div className="report-section-title" style={{marginTop:18}}>Expenses — Detail ({(d.expenses||[]).length} transactions)</div>
              {(d.expenses||[]).length>0 ? Table(["Date","Expense Description","Category","Amount"],
                (d.expenses||[]).sort(function(a,b){return (a.expense_date||"").localeCompare(b.expense_date||"");}).map(function(e,i){
                  return <tr key={e.id||i}><td>{e.expense_date}</td><td>{e.vendor}</td><td>{e.category}</td><td>{fmtRupee(e.amount)}</td></tr>;
                })
              , "AGM Expense Detail") : <div className="empty"><div className="empty-icon">📭</div><div>No expenses in this period</div></div>}
            </>);
          })()}
        </>)}

        {/* 13. Salary Register */}
        {id==="salary_register" && (<>
          {Header("Staff Salary Register",monthLabel(getCurrentMonth()))}
          {Table(["Name","Role","Monthly Salary","Status"],
            (d.rows||[]).map(function(e){return <tr key={e.id}><td>{e.name}</td><td>{e.role||"—"}</td><td>{fmtRupee(e.salary)}</td><td>{e.active?"Active":"Inactive"}</td></tr>;})
          , "Staff Salary")}
          <div className="report-totals">Total Monthly Payroll: <b>{fmtRupee((d.rows||[]).filter(function(e){return e.active;}).reduce(function(s,e){return s+e.salary;},0))}</b></div>
        </>)}

        {/* 14. Slab History */}
        {id==="slab_history" && (<>
          {Header("Maintenance Slab History")}
          {Table(["Period","1 BHK","2 BHK","3 BHK"],
            (d.rows||[]).map(function(s){return <tr key={s.id}><td>{monthLabel(s.start_month)} — {s.end_month?monthLabel(s.end_month):"Present"}</td><td>{fmtRupee(s.charge_1bhk)}</td><td>{fmtRupee(s.charge_2bhk)}</td><td>{fmtRupee(s.charge_3bhk)}</td></tr>;})
          , "Slab History")}
        </>)}

        {/* 15. EB Summary */}
        {id==="eb_summary" && (<>
          {Header("EB / Utility Summary","Block-wise electricity service numbers")}
          {Table(["Block","EB Service Number","Notes"],
            (d.rows||[]).map(function(e){return <tr key={e.id}><td>{e.block_name}</td><td style={{fontFamily:"monospace"}}>{e.service_no}</td><td>{e.notes||"—"}</td></tr>;})
          , "EB Details")}
        </>)}

      </div>
    </div>
  );
}

// ── TenantInfoTab — only maintenance + bank details ───────────
function TenantInfoTab(props) {
  var slabs = props.maintenanceSlabs || [];
  var aptInfo = props.aptInfo || {};
  // Current slab (no end_month)
  var curSlab = slabs.filter(function(s){return !s.end_month;}).sort(function(a,b){return b.start_month.localeCompare(a.start_month);})[0] || slabs[slabs.length-1];

  return (
    <div style={{padding:"14px 16px 24px"}}>
      <div style={{background:"linear-gradient(135deg,#1A1410,#2C2018)",borderRadius:16,padding:"16px 18px",marginBottom:16}}>
        <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:8}}>Current Maintenance Charges</div>
        {curSlab ? (
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginTop:8}}>
            {[["1 BHK","₹"+curSlab.charge_1bhk.toLocaleString("en-IN")],["2 BHK","₹"+curSlab.charge_2bhk.toLocaleString("en-IN")],["3 BHK","₹"+curSlab.charge_3bhk.toLocaleString("en-IN")]].map(function(x){
              return <div key={x[0]}><div style={{color:"rgba(255,255,255,.4)",fontSize:10}}>{x[0]}</div><div style={{color:"#FFF",fontWeight:700,fontSize:16,marginTop:2}}>{x[1]}</div></div>;
            })}
          </div>
        ) : <div style={{color:"rgba(255,255,255,.5)",fontSize:13}}>Contact admin for current charges</div>}
        <div style={{color:"rgba(255,255,255,.4)",fontSize:11,marginTop:10}}>Due by {aptInfo.due_day||"10"}th of every month</div>
      </div>

      <div style={{fontSize:12,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)",marginBottom:8}}>Payment Details</div>
      <div className="card">
        <div style={{background:"linear-gradient(135deg,#0A2A4A,#0D3B6E)",borderRadius:12,padding:"14px 16px",marginBottom:2}}>
          <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:6}}>Association Bank Account</div>
          <div style={{color:"#FFF",fontSize:13,fontWeight:700,lineHeight:1.5}}>{aptInfo.acc_name||"PALLAZO APARTMENT RESIDENTS WELFARE ASSOCIATION"}</div>
        </div>
        {[["Account Number",aptInfo.acc_no||"270201000458"],["Bank",aptInfo.bank_name||"ICICI BANK LTD"],["Branch",aptInfo.branch||"KOVILAMBAKKAM"],["IFSC Code",aptInfo.ifsc||"ICIC0002702"],["UPI ID",aptInfo.upi_id||"pallazoapartmentresidentswelfareassociationmedavakkam.ibz@icici"]].map(function(row){
          return (
            <div key={row[0]} className="info-row" style={{flexWrap:"wrap",gap:4}}>
              <span className="ir-label" style={{flexShrink:0,minWidth:110}}>{row[0]}</span>
              <span className="ir-value" style={{wordBreak:"break-all",fontFamily:row[0]==="Account Number"||row[0]==="IFSC Code"?"monospace":"inherit"}}>{row[1]}</span>
            </div>
          );
        })}
        {/* Quick UPI Pay button */}
        {props.flatCharge > 0 && <UpiPayButtons info={aptInfo} flatId={props.flatId} month={getCurrentMonth()} amount={props.flatCharge}/>}
      </div>
    </div>
  );
}

// ── NoticesTab — Admin posts notices, visible to all residents ─────────────
function NoticesTab(props) {
  var [showForm, setShowForm] = useState(false);
  var [form, setForm] = useState({title:"",body:"",type:"general"});
  var [saving, setSaving] = useState(false);

  var TYPES = {general:"📢 General",maintenance:"🔧 Maintenance",water:"💧 Water",power:"⚡ Power Outage",event:"🎉 Event",urgent:"🚨 Urgent"};

  async function postNotice() {
    if(!form.title.trim()||!form.body.trim()){props.showToast("⚠️ Fill title and message"); return;}
    setSaving(true);
    // Insert notice into notices table
    var res = await supabase.from("notices").insert({
      title:form.title.trim(), body:form.body.trim(),
      type:form.type, posted_at:new Date().toISOString(),
      is_active:true
    });
    if(res.error){props.showToast("❌ "+res.error.message); setSaving(false); return;}
    // Also push notification to all resident_users
    var {data:residents} = await supabase.from("resident_users").select("id").eq("status","active");
    if(residents && residents.length>0){
      var notifs = residents.map(function(r){
        return {user_id:r.id, type:"notice", title:TYPES[form.type]+" "+form.title.trim(), body:form.body.trim(), data:{notice_type:form.type}};
      });
      await supabase.from("notifications").insert(notifs);
    }
    props.showToast("✅ Notice posted to all residents!");
    setForm({title:"",body:"",type:"general"});
    setShowForm(false);
    setSaving(false);
    await props.reload();
  }

  async function deleteNotice(id) {
    if(!window.confirm("Delete this notice?")) return;
    await supabase.from("notices").delete().eq("id",id);
    props.showToast("Notice deleted");
    await props.reload();
  }

  return (
    <div style={{padding:"14px 16px 24px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div style={{fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:"var(--muted)"}}>Notice Board</div>
        <button className="add-btn" onClick={function(){setShowForm(true);}}>＋ Post Notice</button>
      </div>

      {showForm && (
        <div className="card" style={{marginBottom:16,padding:"16px"}}>
          <div style={{fontSize:14,fontWeight:700,marginBottom:12}}>📢 New Notice</div>
          <div className="form-group">
            <label className="form-label">Type</label>
            <select className="form-input" value={form.type} onChange={function(e){setForm(function(p){return Object.assign({},p,{type:e.target.value});})}}>
              {Object.entries(TYPES).map(function(x){return <option key={x[0]} value={x[0]}>{x[1]}</option>;})}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-input" placeholder="e.g. Water supply disruption" value={form.title}
              onChange={function(e){setForm(function(p){return Object.assign({},p,{title:e.target.value});})}}/>
          </div>
          <div className="form-group">
            <label className="form-label">Message *</label>
            <textarea className="form-input" rows={4} placeholder="Full notice details..." value={form.body}
              onChange={function(e){setForm(function(p){return Object.assign({},p,{body:e.target.value});})}}
              style={{resize:"vertical"}}/>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button className="btn btn-success" onClick={postNotice} disabled={saving} style={{flex:1}}>
              {saving?<span className="spinner"/>:"📢 Post to All Residents"}
            </button>
            <button className="btn btn-secondary" onClick={function(){setShowForm(false);}}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card">
        {(props.notices||[]).length===0 && <div className="empty"><div className="empty-icon">📢</div><div>No notices posted yet</div></div>}
        {(props.notices||[]).map(function(n){
          return (
            <div key={n.id} style={{padding:"14px 16px",borderBottom:"1px solid var(--border)"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                    <span style={{fontSize:11,background:"var(--bg)",borderRadius:6,padding:"2px 8px",fontWeight:600,color:"var(--muted)"}}>{TYPES[n.type]||n.type}</span>
                    <span style={{fontSize:10,color:"var(--muted)"}}>{n.posted_at?.slice(0,16).replace("T"," ")}</span>
                  </div>
                  <div style={{fontSize:14,fontWeight:700,marginBottom:4}}>{n.title}</div>
                  <div style={{fontSize:13,color:"var(--muted)",lineHeight:1.5}}>{n.body}</div>
                </div>
                <button onClick={function(){deleteNotice(n.id);}}
                  style={{border:"none",background:"none",color:"var(--red)",cursor:"pointer",fontSize:16,flexShrink:0}}>🗑</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Advance Payment Dashboard ──────────────────────────────────
function AdvancePaymentDashboard(props) {
  var today = new Date();
  var curMonth = today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0");
  // Find flats with future paid months
  // Deduplicate allPayments — keep one entry per flat+month
  var seenPay = {};
  var uniquePayments = (props.allPayments||[]).filter(function(p){
    var key = p.flat_id+"|"+p.billing_month;
    if(seenPay[key]) return false;
    seenPay[key] = true;
    return true;
  });
  var advanceFlats = [];
  (props.flats||[]).forEach(function(f){
    var futurePaid = uniquePayments.filter(function(p){
      return p.flat_id===f.id && p.billing_month > curMonth;
    }).sort(function(a,b){return a.billing_month.localeCompare(b.billing_month);});
    if(futurePaid.length>0) advanceFlats.push({flat:f, months:futurePaid});
  });
  return (
    <div style={{padding:"14px 16px 24px"}}>
      <div style={{background:"linear-gradient(135deg,#0A2A4A,#0D3B6E)",borderRadius:14,padding:"14px 16px",marginBottom:14}}>
        <div style={{color:"rgba(255,255,255,.6)",fontSize:10,letterSpacing:"1px",textTransform:"uppercase",marginBottom:4}}>Advance Payments</div>
        <div style={{color:"#FFF",fontSize:26,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{advanceFlats.length} Flats</div>
        <div style={{color:"rgba(255,255,255,.6)",fontSize:12,marginTop:4}}>have paid in advance</div>
      </div>
      <div className="card">
        {advanceFlats.length===0&&<div className="empty"><div className="empty-icon">📅</div><div>No advance payments recorded</div></div>}
        {advanceFlats.map(function(af){
          var lastMonth = af.months[af.months.length-1].billing_month;
          var totalAmt = af.months.reduce(function(s,p){return s+p.amount_paid;},0);
          return (
            <div key={af.flat.id} style={{padding:"12px 16px",borderBottom:"1px solid var(--border)"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:14,fontWeight:700}}>Flat {af.flat.flat_no} <span style={{fontSize:11,color:"var(--muted)",fontWeight:400}}>· {af.flat.bhk_type}</span></div>
                  <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{af.months.length} month{af.months.length>1?"s":""} paid ahead · Paid till {monthLabel(lastMonth)}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontWeight:700,color:"#0D3B6E"}}>{fmtRupee(totalAmt)}</div>
                  <div className="chip paid">{af.months.length} Advance</div>
                </div>
              </div>
              <div style={{marginTop:8,display:"flex",flexWrap:"wrap",gap:6}}>
                {af.months.map(function(m){
                  return <span key={m.billing_month} style={{fontSize:11,background:"#E8F0FE",color:"#0D3B6E",borderRadius:6,padding:"2px 8px",fontWeight:600}}>{monthLabel(m.billing_month)}</span>;
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Staff Salary Tracker ────────────────────────────────────────
function StaffSalaryTracker(props) {
  var [selMonth, setSelMonth] = useState(getCurrentMonth());
  var [salaries, setSalaries] = useState([]);
  var [loading, setLoading] = useState(false);
  var [paying, setPaying] = useState(null);
  var [payForm, setPayForm] = useState({amount:"",mode:"Cash",paid_date:new Date().toISOString().split("T")[0],reference:""});
  var [saving, setSaving] = useState(false);

  useEffect(function(){ loadSalaries(); },[selMonth]);

  async function loadSalaries() {
    setLoading(true);
    var [emp, paid] = await Promise.all([
      supabase.from("employee_details").select("*").order("name"),
      supabase.from("salary_payments").select("*").eq("payment_month",selMonth),
    ]);
    var paidMap = {};
    (paid.data||[]).forEach(function(p){ paidMap[p.employee_id]=p; });
    setSalaries((emp.data||[]).map(function(e){ return Object.assign({},e,{payment:paidMap[e.id]||null}); }));
    setLoading(false);
  }

  async function markPaid(emp) {
    if(!payForm.paid_date){ props.showToast("⚠️ Enter payment date"); return; }
    var amt = parseInt(payForm.amount)||emp.salary||0;
    if(!amt){ props.showToast("⚠️ Enter salary amount"); return; }
    setSaving(true);
    if(emp.payment){
      await supabase.from("salary_payments").update({amount:amt,mode:payForm.mode,paid_date:payForm.paid_date,reference:payForm.reference||null,status:"paid"}).eq("id",emp.payment.id);
    } else {
      await supabase.from("salary_payments").insert({employee_id:emp.id,payment_month:selMonth,amount:amt,mode:payForm.mode,paid_date:payForm.paid_date,reference:payForm.reference||null,status:"paid"});
    }
    props.showToast("✅ Salary paid for "+emp.name);
    setPaying(null);
    setSaving(false);
    await loadSalaries();
  }

  var totalPayroll = salaries.reduce(function(s,e){return s+(e.salary||0);},0);
  var totalPaid = salaries.filter(function(e){return e.payment;}).reduce(function(s,e){return s+(e.payment?.amount||0);},0);

  return (
    <div style={{padding:"14px 16px 24px"}}>
      {paying && (
        <div className="overlay" onClick={function(){setPaying(null);}}>
          <div className="sheet" onClick={function(e){e.stopPropagation();}}>
            <div className="sheet-head">
              <div><div className="sheet-title">Pay Salary</div><div className="sheet-sub">{paying.name} · {monthLabel(selMonth)}</div></div>
              <button className="close-btn" onClick={function(){setPaying(null);}}>✕</button>
            </div>
            <div className="sheet-body">
              <div className="form-group"><label className="form-label">Amount (₹)</label>
                <input className="form-input" type="number" value={payForm.amount} placeholder={String(paying.salary||"")}
                  onChange={function(e){setPayForm(function(p){return Object.assign({},p,{amount:e.target.value});})}}/></div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div className="form-group"><label className="form-label">Mode</label>
                  <select className="form-input" value={payForm.mode} onChange={function(e){setPayForm(function(p){return Object.assign({},p,{mode:e.target.value});})}}>
                    {["Cash","UPI","NEFT","Bank Transfer"].map(function(m){return <option key={m}>{m}</option>;})}
                  </select></div>
                <div className="form-group"><label className="form-label">Paid Date</label>
                  <input className="form-input" type="date" value={payForm.paid_date} max={new Date().toISOString().split("T")[0]}
                    onChange={function(e){setPayForm(function(p){return Object.assign({},p,{paid_date:e.target.value});})}}/></div>
              </div>
              <div className="form-group"><label className="form-label">Reference</label>
                <input className="form-input" placeholder="Transaction ref" value={payForm.reference}
                  onChange={function(e){setPayForm(function(p){return Object.assign({},p,{reference:e.target.value});})}}/></div>
              <button className="btn btn-success" onClick={function(){markPaid(paying);}} disabled={saving}>
                {saving?<span className="spinner"/>:"✓ Confirm Payment"}
              </button>
            </div>
          </div>
        </div>
      )}
      <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:14}}>
        <button style={{border:"none",background:"var(--card)",borderRadius:8,width:32,height:32,cursor:"pointer",fontSize:16}} onClick={function(){var d=new Date(selMonth+"-01");d.setMonth(d.getMonth()-1);setSelMonth(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"));}}>‹</button>
        <select className="form-input" style={{flex:1}} value={selMonth} onChange={function(e){setSelMonth(e.target.value);}}>
          {ALL_MONTHS.slice().reverse().map(function(m){return <option key={m} value={m}>{monthLabel(m)}</option>;})}
        </select>
        <button style={{border:"none",background:"var(--card)",borderRadius:8,width:32,height:32,cursor:"pointer",fontSize:16}} onClick={function(){var d=new Date(selMonth+"-01");d.setMonth(d.getMonth()+1);setSelMonth(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"));}}>›</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
        {[["Total Payroll",fmtRupee(totalPayroll),"var(--text)"],["Paid",fmtRupee(totalPaid),"var(--green)"],["Pending",fmtRupee(totalPayroll-totalPaid),"var(--red)"],["Staff",salaries.length+" members","var(--gold)"]].map(function(x){
          return <div key={x[0]} className="card" style={{padding:"10px 14px"}}>
            <div style={{fontSize:11,color:"var(--muted)"}}>{x[0]}</div>
            <div style={{fontSize:15,fontWeight:700,color:x[2],marginTop:2}}>{x[1]}</div>
          </div>;
        })}
      </div>
      <div className="card">
        {loading&&<div className="empty"><div className="empty-icon">⏳</div><div>Loading…</div></div>}
        {!loading&&salaries.length===0&&<div className="empty"><div className="empty-icon">👷</div><div>No staff records found</div></div>}
        {salaries.map(function(emp){
          var paid = emp.payment;
          return (
            <div key={emp.id} style={{padding:"12px 16px",borderBottom:"1px solid var(--border)"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:14,fontWeight:700}}>{emp.name}</div>
                  <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{emp.role} {paid?"· Paid "+paid.paid_date:"· Not paid"}</div>
                </div>
                <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
                  <div style={{fontWeight:700}}>{fmtRupee(paid?paid.amount:emp.salary||0)}</div>
                  {paid
                    ? <div style={{display:"flex",gap:6,alignItems:"center"}}>
                        <div className="chip paid">Paid</div>
                        <button onClick={function(){setPayForm({amount:String(paid.amount),mode:paid.mode||"Cash",paid_date:paid.paid_date,reference:paid.reference||""});setPaying(emp);}}
                          style={{fontSize:10,padding:"2px 8px",border:"1.5px solid var(--gold)",borderRadius:6,background:"transparent",color:"var(--gold)",cursor:"pointer",fontWeight:600}}>Edit</button>
                      </div>
                    : <button onClick={function(){setPayForm({amount:String(emp.salary||""),mode:"Cash",paid_date:new Date().toISOString().split("T")[0],reference:""});setPaying(emp);}}
                        style={{background:"var(--green)",color:"#FFF",border:"none",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:600,cursor:"pointer"}}>✓ Pay</button>
                  }
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
