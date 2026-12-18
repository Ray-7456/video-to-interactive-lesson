# 实现与真实浏览器验证

## 技术骨架（可借用；结构与内容按原型重设计）

下面的文件布局来自「网线那头」这个**工作台仿真**站，是一种好维护的拆法，不是每课必用。选了预测—实验、调参沙盒、工单队列、情景分支、拼装运行、改稿台等其它原型时，按该原型拆数据模块与界面模块：例如 `data/cases.js` + `assets/queue.js`（工单）、`data/scenarios.js` + `assets/branch.js`（情景分支）、`data/drafts.js` + `assets/editor.js`（改稿台）。沿用同一条原则即可：**元数据、状态/规则、界面渲染、样式分开；不引入构建依赖；所有资源本地相对路径。**

```text
<project>/
  index.html                 首页
  lesson.html                课时页壳（只放 header/main#labRoot + 脚本引用）
  deploy-basics.html         加餐页（名字按主题）
  assets/
    styles.css               全部样式；顶部 :root 设计令牌，分区 + 响应式断点 + reduced-motion
    store.js                 localStorage 读写（带版本 key）；所有页面共用
    home.js                  首页课程卡 + 加餐卡渲染 + 进度环
    lab.js                   实验台状态机、判断逻辑、文案、渲染、事件
    deploy.js                加餐判断题 + 解锁
  data/lessons.js            课程/加餐元数据 window.WEBLAB
  tools/
    cdp-harness.mjs          从本技能 scripts/ 复制
    verify.mjs               针对本主题的断言 + 截图
  README.md / progress.md    给维护者：来源、结构、验证、边界、部署
  deploy/                    以后正式上线的配置示例（不发布）
```

- 纯静态：无 package.json/构建/第三方库/外部请求。所有资源用相对路径，产出可直接放任何静态托管；不依赖 `fetch`，本地 file:// 也能看基本内容（但 localStorage 的测试用本地 HTTP）。
- 页面外壳由学习原型决定：可以单页工作区、双栏对比、工单队列、时间线或画布；不必每次都做“首页 + 课时页 + 独立加餐页”。如果做多课站点再放首页/导航。
- 页面文案尽量从 `data/lessons.js` 与 `lab.js` 的常量/模板生成；首页与课时页共用同一份 `window.WEBLAB`。
- `store.js`：`var KEY = "wxnt.progress.v2"`（下次换版本号）；`get/set/clear/countDone`；读写异常静默降级，不阻塞；没有任何完成标记就删除该课记录。`normalize` 防旧数据脏类型。
- 若新主题完全不同，可换名字和字段，但保持“元数据 / 存储 / 逻辑 / 样式 / 验证”拆分，不把所有 JS 堆在 HTML。

### 如果选了原型 A：工作台仿真的 `lab.js` 实现清单（第 01 课提炼）

以下是“配置类三栏工作台 + 三幕任务”这一个配方的实现要点。选了别的原型（B–G）请跳过这一节，按你的状态机实现；但“状态由数据计算、完成只认验证、改坏撤销、清旧结果”的纪律可迁移。

- 单一 `state` 对象 + `renderAll(syncForm)`：所有显示由 state 计算，事件只改 state →（必要时 persist）→ render。不要一处 click 手工只改部分 DOM 导致不同步。
- `prepPhase2/prepPhase3/healthyDone/freshTask1` 纯函数式重设状态，不要复制粘贴多份初始化逻辑；`resetTask` 按当前 phase 调对应函数并 `flashReset("已重置本关")`（`aria-live`，2.4s 清空）；`restartAll` 清 localStorage 后回任务 1。
- 计算属性 `faults()` / `healthy()` 从配置算出，别单独维护一个“故障数”变量；`computeVisit()` 按固定排查顺序返回 `{ok,title,detail}`。
- 表单处理：`formOpen / formHost / formPort / error` 与已保存快照分开；`onConfirmMap` 校验（空、非数字/超范围、含协议、含空格、range 1–65535）→ 保存 → `renderAll(false)`；编辑不改变已有启用状态；按键 Enter 在表单内可确认。
- 任何会改变结果的配置操作都要把 `phoneResult`（以及本机 `localResult`，若相关）置 null，失效已完成任务；防止旧成功结论残留。
- `onVisit()`：置 `visiting=true` 渲染加载态 → `setTimeout(finishVisit, 480)`；结束再算结果。不要用同步假加载。
- 成功时结果条出现后 `scrollIntoView({block:"nearest"})`；由于页面 `html{scroll-behavior:smooth}`，在脚本里需要瞬时滚动时显式 `behavior:"instant"`（或 `auto`）。
- 测试要同时看 ARIA 属性（`aria-checked`）而不只 class。
- 文案/代码分离：错误和成功都拼出真实数值（如 `127.0.0.1:90`、实际 `livePort`），避免写死测试看不到的分支；但测试必须覆盖不同数字以确认非写死。

## 可访问性/移动落地检查表

- 按钮、开关、root 选项、编辑/重置：高度 ≥44px；输入框 `font-size:16px`、`min-height:44px`。
- 开关 `role="switch"` + `aria-checked`；选项组 `role="radiogroup"` + 子项 `role="radio"`；结果容器/分数/故障 chip/重置提示加 `aria-live`；错误提示用 `role="alert"`。
- 阶段切换后 `h2#taskTitle`（`tabindex="-1"`）获得焦点；确认 `document.activeElement.id`；不要自动滚到中间导致用户错过新任务。
- 只用 `transform` 改变运动属性；`@media (prefers-reduced-motion: reduce)` 关闭动画/平滑滚动；`@media (hover:none)` 重置 hover 样式，防手机点后粘住。
- 色板用计算验证对比度（4.5:1 文本、3:1 大文本/UI 图形）；不要用低透明度提高“设计感”导致读不清。禁用态至少仍可辨读（或删除/换文案而不是全糊）。
- 手机 390×844：单列堆叠、三面板顺序=1/2/3；按钮全宽；文案不引用“左/右”。360 起不横溢。

## 用 cdp-harness.mjs 写验证脚本

1. 复制 `scripts/cdp-harness.mjs` 到 `<project>/tools/cdp-harness.mjs`；参考 `templates/verify-example.mjs` 新建 `tools/verify.mjs`。
2. 启动本地静态服务（另开后台任务）：`python -m http.server 8788 --bind 127.0.0.1`；脚本用 `BASE` 环境变量默认本地、可切公网：
   ```powershell
   node tools/verify.mjs
   $env:BASE='https://<公网域名>'; node tools/verify.mjs
   ```
3. 在 `verify.mjs` 里按主题写 `check(name, cond, detail)` 断言；使用 harness 异步 API：
   - `goto(pathOrUrl)`、`viewport(w,h,{mobile,dpr})`、`click(sel)`（真实鼠标 down/up）、`type(sel,text)`（先聚焦+select 再 `Input.insertText`）、`clear(sel)`（select + Backspace）、`pressEnter()`、`focus(sel)`。
   - `text(sel)`（去多余空白）、`compact(sel)`（去所有空白便于比对带 `<br>` 的文案）、`attr(sel,name)`、`value(sel)`、`hidden(sel)`、`disabled(sel)`、`exists(sel)`、`count(sel)`、`eval(js)`。
   - `shot(name,{full:true})`：截图到 `shotDir/name.png`；`overflow()`；`errors` 数组收集 `Runtime.exceptionThrown` 与 `Log.entryAdded` error。
   - `createChecks()` 返回 `{check, summary}`；最后打印原始结果行 `RESULT  passed=…  failed=…` 并设置 `process.exitCode`。
4. 验证脚本要可重复、无随机性、不依赖运行顺序的 localStorage 残留：每个流程开始前清 localStorage（或每次从新页面初始态继续走完整流程）；结束用 `viewport` 回到桌面再测响应式。
5. 如果失败，单独检查 `hidden`/可见性，别猜 class；断言报错就贴详细值（`text("#localView")`），方便定位。

## 先按你的原型列“必须证明什么”

不要直接复制 123 条断言。开始写 `verify.mjs` 前，用 5 行说明：
1. 这次学习目标/主场原型是什么；哪几个界面状态能证明它成立？
2. 学员最可能做错的 2–3 个动作，各自的反馈是什么？对应哪个选择器/文字？
3. 什么情况下算完成、什么情况下完成应撤销/重置？
4. 若学员刷新或换场景，应该看到什么？
5. 手机 390 宽走完主场原型的路径是哪条？

按原型写的例子：
- **B 预测—实验—对比**：提交前结果区隐藏/锁定；提交后出现“你的预测 vs 实际”；改预设后结果与解释变；换场景后预测清空；一个常见迷思的解释文案在对照中出现。
- **C 调参沙盒**：初始指标数值；每个参数边界/预设的结果（读真实数值/图形）；不合法组合提示；提交方案后的约束检查；切换场景重置；键盘操作下拉/滑杆。
- **D 故障工单**：每张工单的初始症状与候选；选择不同检查得到不同证据；用尽机会仍能继续/有出口；错根因解释为什么不符；修复后验证；下一张解锁；刷新后现场保留（若设计有）。
- **E 情景决策**：每个主要分支可达；不同选择到不同节点并更新状态；重玩重置；复盘展示依据；没有“点了就自动过关”。
- **F 拼装—排序—运行**：正确顺序成功；两种常见错序得到具体失败步骤；点击/键盘替代拖拽能完成；重置。
- **G 案例对比/改稿台**：揭示前不泄露依据；接受/拒绝修改反馈不同且有理由；前后文本差异可见；清单计数准确；新例子迁移。

共性验证（所有原型都测）：关键页面/状态有学习证据对应；每个错误分支有具体反馈；完成判定不可被“乱点”绕过；有状态撤销则测撤销与重新完成；有刷新/重置则测；键盘可达；1440→360 八个宽度无横向溢出；手机 390 完整走一遍；控制台 JS 异常/console error 为 0；若发布公网，`BASE=<公网>` 再跑同一套。可选加餐（若做）测先错再对/全对解锁/移动端无溢出。

## 参考范本：第 01 课工作台仿真的 123 条矩阵（不是通用模板）

下面全部对应「网线那头」这一站的页面与文案，**只在做同类配置工作台时参考**；不要为了凑“三幕/三处故障”去改你的知识设计。新站按上面的原型清单自己写断言。

**页面与初始态**
- 首页标题/主 CTA 指向第一课；课程卡数量、进度环 `0/3`；加餐卡存在且 href 正确。
- 课时页可见“在线模拟演练/不碰你的电脑账号”声明；初始任务标题、进度 0/3；外圈锁定、访客按钮 disabled、本机/访客初始占位文案；关键控件的 `aria-checked=false`、按钮高度/输入字号达标。
- 加餐页 6 题，初始分数 0/6，路线图隐藏。

**任务 1 的每个失败分支 + 成功**
- 服务未开点打开 → 具体报错（提示未启动）；
- 服务开了没选目录 → “还没选根目录”；
- 选错目录 → 提示空文件夹/没有 index.html；
- 非法数值 → 数值提示；合法但不同值（如 90）可成功，证明不是写死；
- 正确 → 成功文案、进度 1/3、状态徽标、结果条、下一关按钮出现、配置锁定（disabled + 可读）。重置后回到 0/3。

**任务 2 表单与访客**
- 未添加映射访客 → 没地址提示；进度不变。
- 添加表单：焦点到首字段；空提交 → `role=alert` 错误；只填部分；非法字符。
- 正确字段 → 卡片显示地址/内网地址/状态“已生效”等；外网域名示意；
- 访客失败分支：数值与实际不一致 → 提示“连接失败/内网连接失败”并点出两个端口；有主机字段的写错 → “找不到内网主机 …”；关闭开关 → 访客提示未生效。
- 编辑回填当前快照；取消/确认；主机留空按默认处理；正确后手机/访客显示成功视觉（成功标记+品牌）且进度 2/3、结果条、下一关按钮；旧的下一关按钮消失。

**任务 3 抢修与一致性**
- 进入时三处坏配置、访客清空、故障计数 3、旧结果条/旧按钮清掉。
- 按至少一条错误顺序测：没生效→修开关；端口错→报端口并指出实际值；服务停→报服务未启动；全对但未重验 → 进度仍 2/3，没有通关区。
- 逐项修：故障数实时减，0 时只提示“去验证”；访客一修好就成功 → 3/3，徽标/芯片/结果条；通关区出现（印章、4 条规则、按钮、加餐链接）。
- 刷新：3/3、通关区、成功视图保留；回首页进度环 3/3，CTA 文案变“再练一遍”。
- **撤销测试**：通关后修改一个配置（如停服务）→ 进度马上掉回 2/3，通关区和旧结果条消失、访客清空；只恢复配置不自动通关；必须重新访客成功才回 3/3。
- 重置本关：在任务 3 点重置 → 三处坏配置回来、提示“已重置本关”、进度 2/3；从头再来 → 0/3、localStorage 清空、任务 1 初始态。
- 键盘：聚焦自定义开关，Enter 切换后读 `aria-checked` 与状态文字。

**加餐页**
- 先点错 → 同行提示“再想想”，该选项划掉禁用、分数不变；再点对 → 正确项高亮、全选项禁用、解释含“对了/必须有”等、分数 +1。
- 逐题答完 6/6 → 路线图显示（不再 hidden）、滚动；检查路线步数/表格行数/术语数量及必含关键词（如 ICP 备案、HTTPS、以官方为准）。
- 刷新后回初始（加餐不持久化是合理默认；若产品要求持久化需另测）。

**响应式与移动端**
- 在 1440/1024/820/768/640/430/390/360 逐页检查 `document.documentElement.scrollWidth <= clientWidth+1`（首页/课时页/加餐页）；宽表格内部可横滚。
- 390×844 mobile dpr2：首页、课时初始完整截图；无障碍地完整走完任务 1→2→3 与加餐一题；检查无横溢、顶栏中段隐藏（如适用）、输入字号/触控高度。
- 全程 `browserErrors.length === 0`（JS 异常 / console error 零）。截图长短结合（桌面首屏/关键页 + 整页），使用带版本的新文件名，不覆盖用户已看过的截图。

## 容易踩的坑（来自实战）

- **本地 vs 公网**：`file://` 下 localStorage 行为各浏览器不同；测试用本地 HTTP。公网验证用 `BASE=...` 时要注意站点根路径带不带末尾斜杠（子路径 `/s/xxx/` 必须带 `/`，否则相对资源路径错）。
- **平滑滚动**：测试脚本里点击前 `scrollIntoView({behavior:'instant'})`；否则 smooth 滚动过程中点偏；页面脚本的“回到顶部”可保留 smooth（reduced-motion 用 auto）。
- **输入框输入**：CDP `Input.insertText` 前先 `element.focus(); element.select()`；清空用选中后发 Backspace；Enter 要 `rawKeyDown` + `char` + `keyUp`，只发 keyDown 可能不触发 click。
- **隐藏与禁用**：用真实 `hidden` 属性 + CSS `[hidden]{display:none!important}`；`isDisabled` 查真实 `element.disabled`，别只查 class。禁用时选中态仍要可见。
- **测试数字要变**：任务 1 例端口最好跑一个非 80 的值（如 90）证明 `livePort` 真的流到任务 2/3；否则写死 80 的 bug 测不出。对默认 80 和自定值都测。
- **编辑与新建**：编辑已有卡片不改变启用开关（已有状态）；新建默认生效；两种路径都要测。
- **别用整页截图当功能验证**；也别只靠 API/模拟 DOM 断言。必须有真实点击、真实键盘事件、可见文案与 ARIA 属性证据。
- **在报告里**：贴命令和原始输出关键行（`RESULT passed=… failed=…`）；明确哪些端没测（Safari、真实手机、微信内置浏览器）；别把“CDP 手机视口”说成真机实测。
- **依赖环境**：Chrome 路径可用 `CHROME` 环境变量覆盖；CDP 端口用 `CDP_PORT`（默认 9333）；同时跑两份验证会抢端口/目录，串行跑；脚本退出后清理 profile 临时目录（截屏目录保留，大 profile 删）。
