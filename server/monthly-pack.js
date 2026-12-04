"use strict";
// Builds the monthly workbook: every report in the app, produced by the app's own report code.
const XLSX = require("xlsx");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n) => String(n).padStart(2, "0");

// The association is in India (UTC+5:30): "today" and "this month" are judged there.
function istParts(date) { const d = new Date(date.getTime() + 5.5 * 3600 * 1000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() }; }
function currentMonthIST(now) { const p = istParts(now); return p.y + "-" + pad(p.m); }
function isLastDayOfMonthIST(now) { return istParts(new Date(now.getTime() + 86400000)).d === 1; }
function financialYear(month) { const [y, m] = month.split("-").map(Number); const start = m >= 4 ? y : y - 1; return { from: start + "-04", to: (start + 1) + "-03", label: start + "-" + String(start + 1).slice(2) }; }
function monthName(month) { const [y, m] = month.split("-").map(Number); return MONTHS[m - 1] + " " + y; }
function stampIST(now) { const p = istParts(now); return p.d + " " + MONTHS[p.m - 1].slice(0, 3) + " " + p.y + ", " + pad(p.hh) + ":" + pad(p.mm) + " IST"; }

async function pool(items, size, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

function sheetName(base, used) {
  let n = base.replace(/[\[\]:*?\/\\]/g, "-").slice(0, 31), k = 2;
  while (used.has(n.toLowerCase())) { const suffix = " (" + k++ + ")"; n = (base.replace(/[\[\]:*?\/\\]/g, "-").slice(0, 31 - suffix.length)) + suffix; }
  used.add(n.toLowerCase()); return n;
}
function toSheet(aoa) {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const widths = []; aoa.forEach((row) => row.forEach((c, i) => { const l = String(c == null ? "" : c).length; widths[i] = Math.max(widths[i] || 8, Math.min(l + 2, 40)); }));
  ws["!cols"] = widths.map((w) => ({ wch: w })); return ws;
}

async function buildPack({ engine, client, now = new Date(), concurrency = 6 }) {
  const month = currentMonthIST(now), fy = financialYear(month);
  globalThis.__PALLAZO_CLIENT = client;

  const [slabs, eb, emp, apt, flats] = await Promise.all([
    client.from("maintenance_slabs").select("*").order("start_month"),
    client.from("eb_details").select("*").order("block_name"),
    client.from("employee_details").select("*").order("name"),
    client.from("apartment_info").select("*"),
    client.from("flats").select("*").order("block").order("flat_no"),
  ]);
  const ctx = { maintenanceSlabs: slabs.data || [], ebDetails: eb.data || [], employeeDetails: emp.data || [] };
  const aptInfo = {}; (apt.data || []).forEach((r) => { aptInfo[r.key] = r.value; });
  const flatRows = flats.data || [];
  const flatIds = flatRows.length ? flatRows.map((f) => f.id) : Object.keys(engine.FLAT_BHK);

  // financial year to date, the same period for every report that takes a period
  const baseFilters = { fromMonth: fy.from, toMonth: month, flatId: "" };

  async function run(reportId, flatId) {
    const filters = Object.assign({}, baseFilters, { flatId: flatId || "" });
    const data = await engine.fetchReportData(reportId, filters, ctx);
    const sheetsOut = [];
    renderToStaticMarkup(React.createElement(engine.ReportViewer, {
      reportId, data, loading: false, filters, setFilters() {}, onReload() {}, onBack() {}, onPrint() {},
      flatsList: Object.keys(engine.FLAT_BHK), flats: flatRows, aptInfo, sheetsOut,
    }));
    return sheetsOut.filter((s) => s.rows.length);
  }

  const reports = engine.REPORT_LIST;
  const results = await pool(reports, concurrency, async (rep) => {
    try {
      if (rep.id !== "flat_ledger") return { rep, sheets: await run(rep.id) };
      // Flat-wise Ledger: all flats, merged into one Bills sheet and one Payments sheet with a Flat column
      const per = await pool(flatIds, concurrency, async (id) => ({ id, sheets: await run(rep.id, id) }));
      const merged = {};
      per.forEach(({ id, sheets }) => sheets.forEach((s) => {
        const m = merged[s.title] || (merged[s.title] = { title: s.title, headers: ["Flat"].concat(s.headers), rows: [] });
        s.rows.forEach((r) => m.rows.push([id].concat(r)));
      }));
      return { rep, sheets: Object.values(merged).filter((s) => s.rows.length) };
    } catch (e) { return { rep, sheets: [], error: String((e && e.message) || e).slice(0, 200) }; }
  });

  const used = new Set(["contents"]); const wb = XLSX.utils.book_new(); const contents = [];
  let totalSheets = 0, totalRows = 0; const failed = [];
  results.forEach(({ rep, sheets, error }, i) => {
    const num = pad(i + 1);
    if (error) { failed.push({ id: rep.id, name: rep.name, error }); contents.push([num, rep.name, "— could not be generated: " + error, ""]); return; }
    if (!sheets.length) { contents.push([num, rep.name, "— no data for this period", 0]); return; }
    sheets.forEach((s) => {
      const name = sheetName(num + " " + s.title, used), aoa = [s.headers].concat(s.rows);
      XLSX.utils.book_append_sheet(wb, toSheet(aoa), name);
      contents.push([num, rep.name, name, s.rows.length]); totalSheets++; totalRows += s.rows.length;
    });
  });

  const head = [
    [(aptInfo.name || "Antony Pallazo") + " — monthly report pack"], ["Month", monthName(month)],
    ["Financial year", fy.label + "  (" + fy.from + " to " + month + ", year to date)"], ["Generated", stampIST(now)], [],
    ["#", "Report", "Sheet", "Rows"],
  ];
  wb.SheetNames.unshift("Contents"); wb.Sheets["Contents"] = toSheet(head.concat(contents));
  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return {
    buffer, month, monthLabel: monthName(month), fy, failed,
    filename: "Antony_Pallazo_Reports_" + month + ".xlsx",
    counts: { reports: reports.length, sheets: totalSheets, rows: totalRows },
  };
}

module.exports = { buildPack, currentMonthIST, isLastDayOfMonthIST, financialYear, monthName };
