// Checks the colour theme of the page: it follows the system setting, the toggle overrides it and remembers the choice.
// Usage: SITE_URL=https://secondchair.northstage.io/ node tests/theme.e2e.mjs   (default: the local index.html)
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
const url = process.env.SITE_URL ?? new URL("../index.html", import.meta.url).href;
const bg = (p) => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = "rgb(250, 249, 245)", DARK = "rgb(38, 38, 36)";
const fail = [];
const check = (name, ok) => { console.log((ok ? "ok   " : "FAIL ") + name); if (!ok) fail.push(name); };
const b = await chromium.launch();
for (const [scheme, want] of [["light", LIGHT], ["dark", DARK]]) {
  const c = await b.newContext({ colorScheme: scheme }); const p = await c.newPage(); await p.goto(url);
  check(`system ${scheme} -> ${scheme} page`, (await bg(p)) === want);
  const other = scheme === "light" ? DARK : LIGHT;
  await p.click("#theme"); // system -> light
  await p.click("#theme"); // light -> dark
  check(`toggle to a manual choice overrides the ${scheme} system setting`, (await bg(p)) === DARK);
  await p.reload();
  check("the manual choice is remembered after a reload", (await bg(p)) === DARK);
  await p.click("#theme"); // dark -> system
  check(`third click returns to following the system (${scheme})`, (await bg(p)) === want && !(await p.evaluate(() => localStorage.getItem("theme"))));
  void other; await c.close();
}
const c = await b.newContext({ colorScheme: "dark", viewport: { width: 390, height: 844 } }); const p = await c.newPage(); await p.goto(url);
check("no horizontal scroll at 390 px", !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
await b.close();
if (fail.length) { console.error(fail.length + " check(s) failed"); process.exit(1); }
