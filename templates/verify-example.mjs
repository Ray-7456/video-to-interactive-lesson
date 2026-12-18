// verify-example.mjs — cdp-harness API 用法演示（选择器来自「网线那头」第 01 课的配置仿真范本）。
// 这不是所有新主题的必测流程：先按所选交互原型（见 references/format-library.md）列出学习证据与错误分支，再写自己的断言。
// 放到 <project>/tools/verify.mjs，并把 cdp-harness.mjs 复制到同目录：
//   node tools/verify.mjs
//   $env:BASE='https://你的公网地址'; node tools/verify.mjs
import { launch, createChecks } from "./cdp-harness.mjs";

const BASE = process.env.BASE || "http://127.0.0.1:8788";
const b = await launch({ base: BASE, shotDir: ".verify" });
const { check, summary } = createChecks();

try {
  // ---------- 桌面首页 ----------
  await b.viewport(1440, 1000);
  await b.goto("/index.html");
  check("首页标题与主标题", (await b.text("h1")).includes("网线那头"), await b.text("h1"));
  check("首页有 1 张课程卡", (await b.count(".lesson-card")) === 1);
  check("首页进度初始 0/3", (await b.compact(".lesson-card .ring")) === "0/3");
  await b.shot("example-home", { full: true });

  // ---------- 真实点击完成任务 1 ----------
  await b.goto("/lesson.html?id=01");
  check("模拟边界声明可见", (await b.text("#simChip")).includes("在线模拟演练"));
  check("任务 1 初始进度 0 / 3", (await b.text("#progressText")) === "0 / 3");
  check("访客按钮初始禁用", await b.disabled("#visitBtn"));

  await b.click("#localGo"); // 未开 Apache
  check("未开服务给出具体报错", (await b.text("#localView")).includes("Apache 还没启动"), await b.text("#localView"));

  await b.click("#apacheToggle");
  check("启动开关：aria-checked=true", (await b.attr("#apacheToggle", "aria-checked")) === "true");

  await b.click('.root-opt[data-root="siwangrufeng"]');
  await b.click("#localGo");
  check("打开成功：Hello 文案", (await b.compact("#localView")).includes("Hello，网线那头！"));
  check("任务 1 完成：进度 1 / 3", (await b.text("#progressText")) === "1 / 3");
  await b.shot("example-task1");

  // ---------- 输入 / 清空 / 状态读取演示（任务 2） ----------
  await b.click("#toTask2");
  await b.sleep(260);
  check("进入任务 2 后焦点在任务标题", (await b.activeId()) === "taskTitle", await b.activeId());
  await b.click("#addMap");
  await b.type("#mapHost", "127.0.0.1");
  await b.clear("#mapHost");
  check("清空后输入值为空", (await b.value("#mapHost")) === "");
  await b.type("#mapPort", "80");
  await b.click("#confirmMap");
  check("映射保存后内网地址正确", (await b.text("#mapInnerAddr")) === "127.0.0.1:80");

  // ---------- 响应式：手机视口不横溢 ----------
  await b.viewport(390, 844, { mobile: true, dpr: 2 });
  await b.goto("/lesson.html?id=01");
  check("手机输入框字号 >= 16px（防 iOS 自动放大）", (await b.eval("parseFloat(getComputedStyle(document.getElementById('sitePort')).fontSize)")) >= 16);
  await b.goto("/index.html");
  const o = await b.overflow();
  check("390 宽首页不横溢", o.scrollWidth <= o.clientWidth + 1, JSON.stringify(o));

  // ---------- 控制台异常 ----------
  check("浏览器无 JS 异常 / console error", b.errors.length === 0, b.errors.join(" | "));
} catch (err) {
  console.error("VERIFY CRASHED:", err);
  process.exitCode = 2;
} finally {
  const s = summary();
  console.log("\nRESULT  passed=" + s.passed + "  failed=" + s.failed);
  if (process.exitCode === undefined) process.exitCode = s.failed > 0 || b.errors.length > 0 ? 1 : 0;
  await b.close();
}
