// Antony Pallazo — monthly report e-mail (Vercel serverless function).
//
// Builds ONE Excel workbook containing every report in the app (produced by the app's own report
// code) and e-mails it from the association's Gmail.
//
// Vercel → Settings → Environment Variables (all server-side; none may start with "VITE_"):
//   SUPABASE_SERVICE_ROLE_KEY  (already added)
//   GMAIL_USER                 the Gmail address that sends, e.g. pallazo.assn@gmail.com
//   GMAIL_APP_PASSWORD         a Google "App password" (needs 2-step verification) — NOT the normal password
//   REPORT_RECIPIENTS          optional, comma-separated; defaults to GMAIL_USER
//   CRON_SECRET                any long random string; Vercel sends it with scheduled calls
//
//   GET  /api/monthly-report?check=1        → shows which settings are present (no secrets)
//   GET  /api/monthly-report  (scheduled)   → runs only on the LAST DAY of the month (India time), once
//   POST /api/monthly-report {action:"send-now"}  → admin button: sends this month's pack right now

const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");
const { buildPack, isLastDayOfMonthIST, currentMonthIST } = require("../server/monthly-pack.js");
const { requireAdmin } = require("./auth.js");

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const LAST_SENT_KEY = "monthly_report_last_sent";

function send(res, status, body) { res.statusCode = status; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(body)); }
function safeEqual(a, b) { const A = Buffer.from(String(a)), B = Buffer.from(String(b)); return A.length === B.length && crypto.timingSafeEqual(A, B); }
function recipientsOf(env) { return String(env.REPORT_RECIPIENTS || env.GMAIL_USER || "").split(",").map((s) => s.trim()).filter(Boolean); }

function realAdmin(env) {
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("not configured");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
function realTransport(env) {
  return require("nodemailer").createTransport({ service: "gmail", auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD } });
}

function makeHandler(deps) {
  const d = Object.assign({
    env: process.env, now: () => new Date(),
    getAdmin: realAdmin, getEngine: () => require("../server/report-engine.cjs"), getTransport: realTransport,
  }, deps || {});

  return async function handler(req, res) {
    const env = d.env;
    const url = String(req.url || "");

    if (req.method === "GET" && (url.includes("check=1") || (req.query && req.query.check))) {
      return send(res, 200, { ok: true, serviceKey: !!env.SUPABASE_SERVICE_ROLE_KEY, gmail: !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD), cronSecret: !!env.CRON_SECRET, recipients: recipientsOf(env).length });
    }

    let admin; try { admin = d.getAdmin(env); } catch (e) { return send(res, 503, { ok: false, error: "not_configured" }); }

    let mode;
    if (req.method === "GET") {                                   // scheduled call from Vercel
      if (!env.CRON_SECRET) return send(res, 503, { ok: false, error: "not_configured" });
      if (!safeEqual(req.headers.authorization || "", "Bearer " + env.CRON_SECRET)) return send(res, 401, { ok: false, error: "unauthorized" });
      mode = "cron";
    } else if (req.method === "POST") {                           // admin pressed the button
      let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
      if (!body || body.action !== "send-now") return send(res, 400, { ok: false, error: "bad_request" });
      const gate = await requireAdmin(admin, req);
      if (gate.error) return send(res, gate.error[0], { ok: false, error: gate.error[1] });
      mode = "manual";
    } else return send(res, 405, { ok: false, error: "method_not_allowed" });

    try {
      const now = d.now(), month = currentMonthIST(now);
      if (mode === "cron") {
        if (!isLastDayOfMonthIST(now)) return send(res, 200, { ok: true, skipped: "not the last day of the month" });
        const last = await admin.from("account_settings").select("value").eq("key", LAST_SENT_KEY).single();
        if (last && last.data && last.data.value === month) return send(res, 200, { ok: true, skipped: "already sent for " + month });
      }
      if (!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD)) return send(res, 503, { ok: false, error: "email_not_configured" });
      const to = recipientsOf(env);

      const pack = await buildPack({ engine: d.getEngine(), client: admin, now });
      const lines = [
        "Monthly report pack — " + pack.monthLabel, "",
        "Attached: one Excel workbook with " + pack.counts.reports + " reports (" + pack.counts.sheets + " sheets, " + pack.counts.rows + " rows).",
        "Period: financial year " + pack.fy.label + " to date (" + pack.fy.from + " to " + pack.month + "). Start with the 'Contents' sheet.",
      ];
      if (pack.failed.length) lines.push("", "Could not be generated: " + pack.failed.map((f) => f.name).join(", "));
      lines.push("", "Sent automatically by the Antony Pallazo app.");

      try {
        await d.getTransport(env).sendMail({
          from: '"Antony Pallazo" <' + env.GMAIL_USER + ">", to: to.join(", "),
          subject: "Antony Pallazo — Monthly reports — " + pack.monthLabel, text: lines.join("\n"),
          attachments: [{ filename: pack.filename, content: pack.buffer, contentType: XLSX_TYPE }],
        });
      } catch (e) { return send(res, 502, { ok: false, error: "email_failed", detail: String((e && e.message) || e).slice(0, 160) }); }

      if (mode === "cron") await admin.from("account_settings").upsert({ key: LAST_SENT_KEY, value: month });
      return send(res, 200, { ok: true, mode, sent_to: to.length, month: pack.month, reports: pack.counts.reports, sheets: pack.counts.sheets, rows: pack.counts.rows, failed: pack.failed.map((f) => f.name) });
    } catch (e) {
      return send(res, 500, { ok: false, error: "report_error", detail: String((e && e.message) || e).slice(0, 200) });
    }
  };
}

module.exports = makeHandler();
module.exports.makeHandler = makeHandler; // exported for tests
