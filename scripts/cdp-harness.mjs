// cdp-harness.mjs — 真实 Chrome（CDP）验证工具，零 npm 依赖（Node 22+，Windows/macOS/Linux）。
// 用法：复制到项目 tools/cdp-harness.mjs，再写自己的 verify.mjs：
//   import { launch, createChecks, sleep } from "./cdp-harness.mjs";
//   const b = await launch({ base: process.env.BASE || "http://127.0.0.1:8788" });
// 为什么用真实浏览器：功能是否“生效”要看实际点击后的界面文字/ARIA 状态与浏览器报错，不能靠静态检查。
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import path from "node:path";

function defaultChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  if (process.platform === "win32") {
    return "C:/Program Files/Google/Chrome/Application/chrome.exe";
  }
  if (process.platform === "darwin") return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  return "google-chrome";
}

async function waitJson(url, tries = 80, chrome = null) {
  for (let i = 0; i < tries; i++) {
    if (chrome && chrome.exitCode !== null) throw new Error("Chrome exited early, code=" + chrome.exitCode);
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(250);
  }
  throw new Error("CDP not ready: " + url);
}

export async function launch(options = {}) {
  const chrome = options.chrome || defaultChrome();
  const port = Number(options.port || process.env.CDP_PORT || 9333);
  const headless = options.headless !== false;
  const shotDir = path.resolve(options.shotDir || path.join(process.cwd(), ".verify"));
  const keepProfile = options.keepProfile === true;
  const userDir = options.profileDir || path.join(shotDir, "_cdp-profile");
  mkdirSync(shotDir, { recursive: true });
  if (!options.keepProfile) rmSync(userDir, { recursive: true, force: true });

  const chromeProc = spawn(chrome, [
    ...(headless ? ["--headless=new"] : []),
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDir}`,
    "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
    "--disable-gpu", "--no-sandbox", "--disable-extensions", "about:blank"
  ], { stdio: "ignore", windowsHide: true });

  let ws = null;
  try {
    await waitJson(`http://127.0.0.1:${port}/json/version`, 80, chromeProc);
    const targetRes = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" });
    const target = await targetRes.json();
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = (e) => reject(new Error("WebSocket error: " + (e.message || e))); });
  } catch (err) {
    try { chromeProc.kill(); } catch {}
    throw err;
  }

  let msgId = 0;
  const pending = new Map();
  const listeners = new Map();
  const errors = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (!p) return;
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
      return;
    }
    if (msg.method === "Runtime.exceptionThrown") {
      const ex = msg.params.exceptionDetails;
      errors.push("exception: " + (ex?.exception?.description || ex?.text || "unknown"));
    }
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      errors.push("console.error: " + (msg.params.args || []).map((a) => a.value ?? a.description ?? "").join(" "));
    }
    if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
      errors.push("log: " + msg.params.entry.text + " " + (msg.params.entry.url || ""));
    }
    for (const fn of listeners.get(msg.method) || []) fn(msg.params);
  };

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++msgId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function once(method, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const arr = listeners.get(method) || [];
      const fn = (p) => {
        clearTimeout(timer);
        listeners.set(method, (listeners.get(method) || []).filter((f) => f !== fn));
        resolve(p);
      };
      arr.push(fn);
      listeners.set(method, arr);
      const timer = setTimeout(() => {
        listeners.set(method, (listeners.get(method) || []).filter((f) => f !== fn));
        reject(new Error("timeout waiting for " + method));
      }, timeout);
    });
  }

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");

  const base = String(options.base || "").replace(/\/+$/, "");
  function resolveUrl(input) {
    if (/^https?:\/\//i.test(input)) return input;
    if (!base) throw new Error("Relative path needs launch({base})");
    const s = String(input);
    return base + (s.startsWith("/") ? s : "/" + s);
  }

  async function ev(expression) {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      throw new Error("Eval failed: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    }
    return r.result.value;
  }

  async function goto(input) {
    const url = resolveUrl(input);
    const loaded = once("Page.loadEventFired", 30000);
    await send("Page.navigate", { url });
    await loaded;
    await sleep(160);
    return url;
  }

  async function reload() {
    const loaded = once("Page.loadEventFired", 30000);
    await send("Page.reload", { ignoreCache: true });
    await loaded;
    await sleep(160);
  }

  async function viewport(width = 1440, height = 1000, { mobile = false, dpr = 1 } = {}) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile });
    await sleep(80);
  }

  async function scrollTop() {
    await ev("window.scrollTo({ top: 0, left: 0, behavior: 'instant' })");
    await sleep(60);
  }

  async function shot(name, { full = false, maxHeight = 5200 } = {}) {
    const params = { format: "png" };
    if (full) {
      await scrollTop();
      const m = await send("Page.getLayoutMetrics");
      const s = m.cssContentSize || m.contentSize;
      params.clip = { x: 0, y: 0, width: s.width, height: Math.min(s.height, maxHeight), scale: 1 };
      params.captureBeyondViewport = true;
    }
    const { data } = await send("Page.captureScreenshot", params);
    const file = path.join(shotDir, name + ".png");
    writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }

  async function rectOf(sel) {
    return ev(`(() => {
      const e = document.querySelector(${JSON.stringify(sel)});
      if (!e) return null;
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    })()`);
  }

  async function click(sel) {
    let r = await rectOf(sel);
    if (!r) throw new Error("click target not found: " + sel);
    await sleep(50);
    r = await rectOf(sel);
    if (!r) throw new Error("click target disappeared: " + sel);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x, y: r.y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", buttons: 1, clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x, y: r.y, button: "left", buttons: 0, clickCount: 1 });
    await sleep(120);
  }

  async function focus(sel) {
    const ok = await ev(`(() => {
      const e = document.querySelector(${JSON.stringify(sel)});
      if (!e) return false;
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      e.focus();
      return document.activeElement === e;
    })()`);
    if (!ok) throw new Error("cannot focus: " + sel);
  }

  async function type(sel, text) {
    const ok = await ev(`(() => {
      const e = document.querySelector(${JSON.stringify(sel)});
      if (!e) return false;
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      e.focus();
      if (e.select) e.select();
      return document.activeElement === e;
    })()`);
    if (!ok) throw new Error("type target not focusable: " + sel);
    await send("Input.insertText", { text });
    await sleep(80);
  }

  async function clear(sel) {
    const ok = await ev(`(() => {
      const e = document.querySelector(${JSON.stringify(sel)});
      if (!e) return false;
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      e.focus();
      e.select();
      return document.activeElement === e;
    })()`);
    if (!ok) throw new Error("clear target not focusable: " + sel);
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 });
    await sleep(70);
  }

  async function pressEnter() {
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await send("Input.dispatchKeyEvent", { type: "char", key: "Enter", code: "Enter", text: "\r", unmodifiedText: "\r", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await sleep(120);
  }

  const text = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText || "").replace(/\\s+/g, " ").trim()`);
  const compact = async (sel) => (await text(sel)).replace(/\s+/g, "");
  const attr = (sel, name) => ev(`document.querySelector(${JSON.stringify(sel)})?.getAttribute(${JSON.stringify(name)})`);
  const value = (sel) => ev(`document.querySelector(${JSON.stringify(sel)})?.value ?? ""`);
  const exists = (sel) => ev(`!!document.querySelector(${JSON.stringify(sel)})`);
  const count = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
  const hidden = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !e || e.hidden || e.getClientRects().length === 0; })()`);
  const disabled = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !e || e.disabled === true || e.getAttribute('aria-disabled') === 'true'; })()`);
  const activeId = () => ev("document.activeElement && document.activeElement.id || ''");

  async function overflow() {
    return ev(`(() => {
      const doc = document.documentElement;
      const offenders = [];
      if (doc.scrollWidth > doc.clientWidth + 1) {
        document.querySelectorAll("body *").forEach((e) => {
          const r = e.getBoundingClientRect();
          if (r.width > 0 && r.right > doc.clientWidth + 1 && offenders.length < 8) {
            offenders.push({ tag: e.tagName, cls: String(e.className || "").slice(0, 40), right: Math.round(r.right) });
          }
        });
      }
      return { innerWidth: window.innerWidth, clientWidth: doc.clientWidth, scrollWidth: doc.scrollWidth, offenders };
    })()`);
  }

  async function close() {
    try { ws.close(); } catch {}
    try { chromeProc.kill(); } catch {}
    if (!keepProfile) {
      await sleep(350);
      try { rmSync(userDir, { recursive: true, force: true }); } catch {}
    }
  }

  return {
    base, shotDir, errors, send, eval: ev, goto, reload, viewport, scrollTop, shot, rectOf, click, focus,
    type, clear, pressEnter, text, compact, attr, value, exists, count, hidden, disabled, activeId, overflow,
    sleep, close
  };
}

export function createChecks() {
  let passed = 0;
  let failed = 0;
  function check(name, cond, detail = "") {
    if (cond) {
      passed++;
      console.log("PASS  " + name + (detail ? "  — " + detail : ""));
    } else {
      failed++;
      console.log("FAIL  " + name + (detail ? "  — " + detail : ""));
    }
    return !!cond;
  }
  function summary() { return { passed, failed, total: passed + failed }; }
  return { check, summary };
}

export { sleep };
