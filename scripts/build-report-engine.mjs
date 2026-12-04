// Bundles the app's OWN report code (data queries + report rendering) for the server, so the
// monthly e-mailed workbook is produced by exactly the same code as the on-screen reports.
// Output: server/report-engine.cjs   (run:  npm run build:reports)
// Never fails the site build: if bundling fails, the previously committed engine is kept.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appPath = path.join(root, "src", "App.jsx");

try {
  const src = fs.readFileSync(appPath, "utf8");
  const reports = [...src.matchAll(/\{id:"([a-z_]+)", *icon:"[^"]*", *name:"([^"]*)"/g)].map((m) => ({ id: m[1], name: m[2] }));
  if (reports.length < 10) throw new Error("could not find the report list in App.jsx");

  await build({
    entryPoints: [appPath],
    bundle: true, platform: "node", format: "cjs", target: "node18", logLevel: "error",
    outfile: path.join(root, "server", "report-engine.cjs"),
    jsx: "automatic", loader: { ".jsx": "jsx", ".css": "empty" },
    external: ["react", "react/jsx-runtime", "react-dom", "react-dom/server", "@supabase/supabase-js", "xlsx"],
    plugins: [{
      name: "report-engine",
      setup(b) {
        // the app's database client -> whatever the server sets as globalThis.__PALLAZO_CLIENT
        b.onResolve({ filter: /^\.\/supabase$/ }, () => ({ path: "report-engine-supabase", namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
          loader: "js",
          contents: 'export const supabase = new Proxy({}, { get(_, k) { const c = globalThis.__PALLAZO_CLIENT; if (!c) throw new Error("report engine: no database client set"); const v = c[k]; return typeof v === "function" ? v.bind(c) : v; } });',
        }));
        // expose what the server needs, without changing App.jsx
        b.onLoad({ filter: /src[\\/]App\.jsx$/ }, async (args) => ({
          loader: "jsx",
          contents: (await fs.promises.readFile(args.path, "utf8")) +
            "\nexport { fetchReportData, ReportViewer, FLAT_BHK, getCurrentMonth };\nexport var REPORT_LIST = " + JSON.stringify(reports) + ";\n",
        }));
      },
    }],
  });
  console.log("report engine built (" + reports.length + " reports)");
} catch (e) {
  console.warn("WARNING: report engine NOT rebuilt (keeping the committed copy):", e.message);
}
