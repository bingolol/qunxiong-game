import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import net from "node:net";
import path from "node:path";

const CANDIDATES = [
  path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe"),
  path.join(process.env.ProgramFiles || "C:\\Program Files", "Microsoft", "Edge", "Application", "msedge.exe"),
  path.join(process.env.ProgramFiles || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
  path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Google", "Chrome", "Application", "chrome.exe"),
  path.join(process.env.LOCALAPPDATA || "", "Microsoft", "Edge", "Application", "msedge.exe"),
  path.join(process.env.LOCALAPPDATA || "", "Google", "Chrome", "Application", "chrome.exe"),
];

export function resolveBrowser() {
  for (const p of CANDIDATES) {
    if (p && existsSync(p)) return p;
  }
  throw new Error("No Edge/Chrome executable found");
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitVersion(port, proc, deadline) {
  let lastErr = "";
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error("browser exited early with code " + proc.exitCode + " :: " + lastErr);
    }
    try {
      const res = await fetch("http://127.0.0.1:" + port + "/json/version", { signal: AbortSignal.timeout(1500) });
      if (res.ok) return await res.json();
    } catch (e) {
      lastErr = String(e && e.message ? e.message : e);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("devtools endpoint not ready: " + lastErr);
}

export async function launch({ headless = true, width = 1600, height = 1000, profileDir } = {}) {
  const exe = resolveBrowser();
  const port = await freePort();
  const base = path.join(tmpdir(), "opencode");
  mkdirSync(base, { recursive: true });

  let dir = profileDir || path.join(base, "qx-qa-demo-acceptance-profile");
  if (existsSync(dir)) {
    const marker = path.join(dir, "qx-qa-profile.marker");
    if (existsSync(marker)) {
      rmSync(dir, { recursive: true, force: true });
    } else {
      dir = path.join(base, "qx-qa-demo-acceptance-profile-" + Date.now());
    }
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "qx-qa-profile.marker"), "owned by qa/demo-acceptance, safe to delete\r\n");

  const args = [
    "--remote-debugging-port=" + port,
    "--user-data-dir=" + dir,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-gpu",
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-domain-reliability",
    "--disable-sync",
    "--metrics-recording-only",
    "--no-service-control",
    "--disable-features=Translate,MediaRouter,OptimizationHints",
    "--allow-file-access-from-files",
    "--remote-allow-origins=*",
    "--window-size=" + width + "," + height,
    "about:blank",
  ];
  if (headless) args.unshift("--headless=new");

  const proc = spawn(exe, args, { stdio: ["ignore", "pipe", "pipe"] });
  const errBuf = [];
  proc.stderr.on("data", (d) => errBuf.push(String(d)));
  proc.stdout.resume();

  let versionInfo;
  try {
    versionInfo = await waitVersion(port, proc, Date.now() + 40000);
  } catch (e) {
    try { proc.kill(); } catch { }
    throw new Error(String(e.message || e) + " | stderr: " + errBuf.join("").slice(-800));
  }

  let stopped = false;
  async function stop() {
    if (stopped) return;
    stopped = true;
    if (proc.exitCode !== null) return;
    const exited = new Promise((resolve) => proc.once("exit", resolve));
    const timer = setTimeout(() => {
      try { spawnSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"]); } catch { }
    }, 3000);
    if (typeof timer.unref === "function") timer.unref();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 6000))]);
    clearTimeout(timer);
  }

  return { exe, port, pid: proc.pid, proc, versionInfo, profileDir: dir, stop, stderr: () => errBuf.join("") };
}
