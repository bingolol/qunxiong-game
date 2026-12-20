const { spawn } = require("child_process");
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const WebSocket = require("C:\\Users\\Administrator\\AppData\\Local\\Temp\\opencode\\pw\\node_modules\\ws");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9457;
const DIR = __dirname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJson = (u) => new Promise((res, rej) => http.get(u, (r) => { let d = ""; r.on("data", (c) => d += c); r.on("end", () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on("error", rej));

function decode(png) {
  let off = 8, w, h, ct, bd; const idat = [];
  while (off < png.length) {
    const len = png.readUInt32BE(off), type = png.toString("ascii", off + 4, off + 8);
    const d = png.slice(off + 8, off + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; }
    else if (type === "IDAT") idat.push(d); else if (type === "IEND") break;
    off += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 1;
  const stride = w * bpp, out = Buffer.alloc(h * stride);
  let p = 0;
  for (let y = 0; y < h; y++) {
    const ft = raw[p++]; const line = raw.slice(p, p + stride); p += stride;
    const cur = out.slice(y * stride, (y + 1) * stride), prev = y > 0 ? out.slice((y - 1) * stride, y * stride) : null;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev ? prev[i] : 0, c = prev && i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      cur[i] = v & 255;
    }
  }
  return { w, h, bpp, stride, out };
}
const px = (img, x, y) => { const i = y * img.stride + x * img.bpp; return [...img.out.slice(i, i + img.bpp)]; };

async function main() {
  const ud = path.join(process.env.TEMP, "ink-hl-profile");
  fs.rmSync(ud, { recursive: true, force: true });
  const proc = spawn(EDGE, ["--headless=new", "--disable-gpu", "--no-sandbox", `--user-data-dir=${ud}`,
    `--remote-debugging-port=${PORT}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
  let ver = null;
  for (let i = 0; i < 50; i++) { try { ver = await getJson(`http://127.0.0.1:${PORT}/json/version`); break; } catch (e) { await sleep(200); } }
  const list = await getJson(`http://127.0.0.1:${PORT}/json/list`);
  const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.on("open", r));
  let id = 0; const pend = {};
  ws.on("message", (m) => { const o = JSON.parse(m); if (o.id && pend[o.id]) { pend[o.id](o.result); delete pend[o.id]; } });
  const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; pend[i] = res; ws.send(JSON.stringify({ id: i, method: m, params: p })); setTimeout(() => rej(new Error("to " + m)), 30000); });
  await send("Page.enable"); await send("Runtime.enable");

  for (const file of ["a-suxuan.html", "b-xuanmo.html", "c-shiqing.html"]) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: "file:///" + path.join(DIR, file).replace(/\\/g, "/") + "?cb=" + Date.now() });
    await sleep(1600);
    const r = await send("Runtime.evaluate", {
      expression: `JSON.stringify({href:document.getElementById('hitHighlight').getAttribute('href')||'', nm:document.getElementById('pName').textContent, sel:document.querySelectorAll('.prow.is-sel,.prow.sel').length})`,
      returnByValue: true
    });
    const v = JSON.parse(r.result.value);
    console.log(`\n=== ${file}  dataURL=${v.href.length}  pName=${v.nm}  selRows=${v.sel}`);
    if (v.href.startsWith("data:image/png;base64,")) {
      const buf = Buffer.from(v.href.split(",")[1], "base64");
      const img = decode(buf);
      const pts = [[20, 20], [1500, 20], [20, 1000], [1500, 1000], [768, 512], [700, 460], [400, 300]];
      for (const p of pts) { const c = px(img, p[0], p[1]); console.log(`  (${p}) rgba=${c.join(",")}`); }
    } else console.log("  no png data url: " + v.href.slice(0, 60));
  }
  ws.close(); proc.kill(); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
