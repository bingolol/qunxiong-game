export async function connectCDP(wsUrl, { timeout = 20000, callTimeout = 60000 } = {}) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("CDP connect timeout: " + wsUrl)), timeout);
    ws.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener("error", (e) => {
      clearTimeout(timer);
      reject(new Error("CDP connect failed: " + (e && e.message ? e.message : wsUrl)));
    }, { once: true });
  });

  let seq = 0;
  const pending = new Map();
  const listeners = new Set();

  ws.addEventListener("message", (ev) => {
    let msg;
    try {
      const raw = typeof ev.data === "string" ? ev.data : String(ev.data);
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (typeof msg.id === "number" && pending.has(msg.id)) {
      const { resolve, reject, timer } = pending.get(msg.id);
      pending.delete(msg.id);
      clearTimeout(timer);
      if (msg.error) reject(new Error((msg.error.message || "CDP error") + (msg.error.data ? " :: " + msg.error.data : "")));
      else resolve(msg.result);
      return;
    }
    for (const fn of listeners) {
      try { fn(msg); } catch { }
    }
  });

  return {
    send(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        if (ws.readyState !== WebSocket.OPEN) {
          reject(new Error("CDP socket closed"));
          return;
        }
        const id = ++seq;
        const timer = setTimeout(() => {
          if (pending.has(id)) {
            pending.delete(id);
            reject(new Error("CDP call timeout: " + method));
          }
        }, callTimeout);
        if (typeof timer.unref === "function") timer.unref();
        pending.set(id, { resolve, reject, timer });
        const payload = { id, method, params };
        if (sessionId) payload.sessionId = sessionId;
        ws.send(JSON.stringify(payload));
      });
    },
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    close() {
      try { ws.close(); } catch { }
    },
    get open() {
      return ws.readyState === WebSocket.OPEN;
    },
  };
}
