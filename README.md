# Video → Interactive Lesson

> **把一段讲课录屏，变成一个让人忍不住动手的交互式 HTML 学习站。**  
> An open-source Agent Skill that turns recorded lessons into hands-on, dependency-free interactive learning sites.

[![License: MIT](https://img.shields.io/badge/License-MIT-2ea44f.svg)](LICENSE)
[![Skill version](https://img.shields.io/badge/skill-v1.2.0-C23F14.svg)](CHANGELOG.md)
[![No build step](https://img.shields.io/badge/build-none-102C26.svg)](#随仓库附带)

很多人学完一节课，想做个网站分享给同学——最后做成了一篇“长文 + 文末小测”。读完还是不会做。  
这个技能让 AI Agent 换一种做法：**先看你的录屏，再把这次知识改造成一个可以乱点、马上有反馈、坏了还能修的小实验室。**

它从一次真实的实践课（phpStudy + 花生壳）里提炼出来，但**不是那一站的模板**：三栏实验台、三幕任务、故障抢修都只是可选配方。每次先按学习目标选交互原型，再动手做。

![首页预览](docs/screenshots/home.png)

<details>
<summary>更多截图（第 01 课实战示例：初始实验台 / 通关页 / 手机端）</summary>

![初始实验台](docs/screenshots/lesson-initial.png)

![通关回顾](docs/screenshots/lesson-complete.png)

<p><img src="docs/screenshots/lesson-mobile.png" alt="手机端完整流程" width="300"></p>

</details>

## Skill 场景示例

一段约 **1 分 45 秒** 的实录演示：从首页进入第 01 课，在本机建站、添加花生壳映射、抢修故障，直到通关回顾和加餐页判断题。原片 2 分 17 秒，这里做了 **1.3× 轻加速**（原音轨近乎静音，成品不带音轨），方便快速看完整个流程。

https://github.com/user-attachments/assets/49eb626e-2710-493c-9051-2b0eb6b3f6d5

<sub>点击播放。视频托管在 GitHub 的 user-attachments，不随仓库克隆增加体积；所演示的课程站由本技能生成，页面中的站点名、目录与 `demo123.vicp.fun` 均为教学示例。</sub>

## 它到底做什么

| 阶段 | 产出 | 关键点 |
| --- | --- | --- |
| 1 · 看懂录屏 | 带时间点的事实表 | 讲解转写 + 抽帧 OCR 互校；界面字段以帧为准；区分“真做了 / 只提了一嘴 / 没覆盖” |
| 2 · 选交互原型 | 一份几行的“设计押注” | 先写“学完能做什么”和真实误区，再从 7 种原型里选主场；做同质化自检 |
| 3 · 纯静态实现 | HTML + CSS + 原生 JS | 零构建、零外部请求、手机 390 宽可走完；状态由数据计算，不靠“点过就算会” |
| 4 · 真实浏览器验证 | 可复现的 `verify.mjs` + 截图 | 真 Chrome 点击/键盘输入/ARIA 读数；覆盖错误分支、撤销、重置、响应式、零控制台错误 |
| 5 ·（可选）公网发布 | 国内不用梯子能打开的链接 | 花生壳 Drop：登录交接 → 上传认领 → 有效期复查 → 壳域名验证 → 群分享文案 |

**固定的是学习闭环与质量底线；每次重新设计的是交互形态、任务结构、视觉和节奏。**

## 七种交互原型，选最适合这次的

| 学完能…… | 主场原型 | 学员的核心动作 |
| --- | --- | --- |
| 用某个工具/平台完成一件事 | **A · 仿真工作台** | 选、填、开、做，按真实流程做出结果 |
| 解释/预测某个现象怎么发生 | **B · 预测—实验—对比** | 先押预测和理由 → 运行 → 对照 → 改条件再试 |
| 在参数/方案间权衡 | **C · 调参沙盒** | 下拉预设调参，看多指标即时变化，解释取舍 |
| 出问题了怎么查、依据什么查 | **D · 故障工单** | 看症状证据 → 选下一步检查 → 定位 → 修复 → 复盘 |
| 这种情况该怎么做/怎么说 | **E · 情景决策** | 做选择 → 承担即时与延迟后果 → 重走复盘 |
| 流程/结构/顺序怎么排 | **F · 拼装—排序—运行** | 排步骤/连线 → 运行看哪一步断 → 修正 |
| 概念、写法、案例差别与改法 | **G · 案例对比 / 改稿台** | 先判断 → 看依据 → 自己改一处 → 前后对比 |

「基础打通 → 接入外圈 → 三处故障抢修」只是 **A 仿真工作台**的一个可选配方，而且只有在“配置/排错”本身就是学习目标时才用。完整适用条件、反例、混搭与同质化自检见 [`references/format-library.md`](references/format-library.md)。

## 安装

这是一个标准的 Agent Skill 文件夹（`SKILL.md` + 参考资料 + 脚本）。

1. 克隆或下载本仓库。
2. 把整个文件夹放进你的 Agent 的技能目录：
   - **DeepSeek Harness（DSH）**：`~/.agents/skills/video-to-interactive-lesson/`（Windows：`C:\Users\<你>\.agents\skills\video-to-interactive-lesson\`）
   - 其他支持 `SKILL.md` 的 Agent 工具：放到它文档指定的 skills 目录。
3. 新开一个会话即可，不需要安装 npm 依赖或构建。

**环境要求**（按需）：

- 生成站点与验证：桌面端 Chrome；Node.js 22+（只用于验证脚本，零 npm 包）。
- 本地分析录屏：推荐有现成的视频抽帧/转写工具；没有时可用 `ffmpeg` + Whisper（faster-whisper）+ 任一 OCR（脚本说明见 [`references/recording-analysis.md`](references/recording-analysis.md)）。
- **可选**公网发布：`@aweray/hsk-cli`（`npx --yes @aweray/hsk-cli ...`）与一个贝锐花生壳账号。不发布则完全不需要它。

## 怎么用

把录屏和一句话目标发给 Agent：

```text
把这段录屏做成交互学习站。
视频：D:\课堂录屏\xxx.mp4
主题：今天学的 ____
同学基础：零基础
特别想讲清：____
老师顺带提到的：____
```

或者更短：

```text
@录屏.mp4 把这段录屏做成交互学习站
```

技能描述里也包含这些触发语（“把这段录屏做成交互学习站”“按上次那样做”“老流程，新知识”等），通常不用手动点名；想最稳可以写“按 `video-to-interactive-lesson` 技能”。开工后 Agent 会先给你一份**设计押注**（学习目标、选的原型、为什么、这次与上次有什么不同），确认后再写代码。

**只在本机看**：让它起本地静态服务，给你 `http://127.0.0.1:8788/` 预览即可。  
**要发给同学**：再说一句：

```text
做好后帮我部署到公网，同学不翻墙也能打开；顺手帮我绑定一个花生壳壳域名。
```

## 可选能力：自动走完公网发布流程（花生壳 Drop）

公网发布在本技能里是**可选模块**，并且已经写成 Agent 可以直接执行的编排，而不是一段命令备忘。完整步骤见 [`references/publish.md`](references/publish.md) 的「3.0 公网发布编排」。当你说“帮我部署到公网 / 发给同学 / 登录花生壳扫码绑定域名”时，Agent 会：

1. 确认本地版本已通过验证；
2. 只打包**运行文件**（不含 README、工具、转写、内部日志等），先做敏感信息清洗；
3. 检查登录态：未登录就执行 `hsk-cli auth login --format json`，把返回的可点击**登录授权链接**交给你，在页面里用贝锐账号扫码/确认登录（Agent 不复述设备码，也不会反复重发链接）；
4. 用 `hsk-cli file-hosting` 上传并自动认领到你的花生壳账号，拿回资源 ID 和公开地址；
5. 查详情纠正有效期：CLI 回执说的不一定等于真的，若只给了默认约 3 天，会显式 `set-expire follow` 并复查 `expires_at: -1`、`status: active`；
6. 绑定自定义壳域名（`https://<前缀>.gicp.fun/`）：**截至 hsk-cli 0.11.25，CLI 还没有绑定自定义壳域名的子命令**，这一步需要你在花生壳控制台/小程序里点一下「自定义壳域名」；之后 Agent 自动测 DNS、TLS 证书、HTTPS 全资源，并用壳域名重跑整套验证；
7. 把通过实测的 HTTPS 链接、备用地址、有效期状态和可直接转发的群文案交给你。

**已经实测可用的自动化**：上传、账号认领链路、`detail`/`set-expire follow`、壳域名的 DNS/HTTPS/证书检查与全流程浏览器验证。  
**需要你亲手做的只有**：登录授权页扫码/确认；以及在当前 CLI 版本下点一下「自定义壳域名」绑定。  
**注意**：登录由 `hsk-cli` 返回可点击的 `handoff_url`（在浏览器/手机上打开扫码或确认），不是 Agent 在终端里画二维码；壳域名刚绑定可能几分钟才生效，而且**只支持 HTTPS**（80 端口没有服务）。花生壳 Drop、限时/流量/带宽等以贝锐官方为准；本仓库不内置 `hsk-cli`，也不替任何第三方服务作担保。

## 随仓库附带

```text
SKILL.md                          Agent 入口：流程、过门、触发与边界
references/
  format-library.md               7 类交互原型、选型表、混搭、同质化自检、设计押注模板
  lesson-design.md                学习闭环、反馈、进度/完成一致性、大白话、外观不撞脸
  build-and-verify.md             技术骨架、验证怎么按原型写、CDP 验证范本
  recording-analysis.md           录屏转写、抽帧 OCR、事实核对、隐私清洗
  publish.md                      本地预览、花生壳 Drop、登录交接、有效期、HTTPS 壳域名
scripts/
  cdp-harness.mjs                 零依赖真实 Chrome（CDP）验证工具
templates/
  verify-example.mjs              verify.mjs 的 API 用法演示
docs/screenshots/                 第 01 课实战示例截图（页面内无真实账号/服务器信息）
```

`scripts/cdp-harness.mjs` 提供 `launch()`、真实鼠标 `click()`、键盘输入 `type()/clear()/pressEnter()`、截图、溢出检查、控制台错误收集和 `createChecks()` 断言汇总；把两个文件复制到项目的 `tools/` 下即可起步。示例：

```js
import { launch, createChecks } from "./cdp-harness.mjs";
const b = await launch({ base: "http://127.0.0.1:8788" });
const { check, summary } = createChecks();
await b.viewport(1440, 1000);
await b.goto("/index.html");
check("标题可见", (await b.text("h1")).length > 0);
check("无浏览器错误", b.errors.length === 0, b.errors.join(" | "));
console.log(summary());
await b.close();
```

## 实战记录

这个技能不是纸上谈兵。v1.0 从一个真实培训实践课「把本地网页送到公网」的 8 分 34 秒录屏（phpStudy + 花生壳）沉淀：先做**仿真工作台**三幕课（本机建站 → 添加映射 → 故障抢修）和加餐页，再经过独立 UX 评审、可访问性修正与多轮迭代。

- 最终版本通过 **123 条**真实 Chrome 端到端断言（桌面 1440/1024/820/768/640/430/390/360 无横溢、390×844 手机完整流程、错误分支、通关后改坏配置撤销、刷新持久化、重置、键盘、加餐解锁、零控制台错误）。
- 同一套断言分别对本地、花生壳分配地址与 HTTPS 自定义壳域名运行通过；停掉本机预览服务后公网仍可访问。
- 发布时发现并写进技能的坑：`file-hosting` 回执 `expire_source: follow` 但详情实际只给 72 小时（需 `set-expire follow` 复查）；壳域名刚绑定会有短暂连接关闭，且只支持 HTTPS；`file-hosting` 不认 `--timeout`。
- 后来收到最重要的反馈——**“三幕任务会不会太同质化？”** 于是重写成 v1.1：交互原型库、学习目标→原型选型、设计押注与同质化自检，把三幕配方降级为可选项。这正是本仓库存在的方式：**沉淀方法，不批量复制皮肤。**

**已验证的环境**：Windows 11 + Chrome（headless CDP，Node 22）。**未验证**：Safari、Firefox、微信内置浏览器与真实手机（手机为 CDP 390×844 视口仿真）；不同 Agent 宿主对技能的自动触发表现可能有差异，写明技能名最稳。示例截图来自一次实战产出，截图内页面无真实账号、服务器 IP 或私有部署地址。

## 隐私与边界

- 录屏可能包含账号、私人域名、真实 IP、客户信息。技能要求先把这些清出公开页面：真实 IP 换成 RFC 5737 文档地址（如 `203.0.113.5`），真实映射域名换成 `demo123.vicp.fun` 这类明显示意；凭据/个人数据/内网信息不得公开。
- 只有用户明确要发公网时才发布，且先做敏感扫描、只上传运行文件。
- 不自动碰用户的云服务器（备案审核中或未授权时），不索取密码/Token；需要登录时只交官方登录授权链接。
- 本仓库自身已做脱敏：不含任何个人账号、真实服务器 IP、私有域名、资源 ID 或私有部署地址。
- 不内置第三方服务或凭据。花生壳 Drop、`hsk-cli`、Chrome、ffmpeg、Whisper 等由其各自许可证/服务条款约束。

## 贡献

欢迎 Issue / PR：新的交互原型、更好的反馈设计、验证工具增强、文档修正，或一份你用它做出来的课程案例（请附上录屏来源与脱敏说明，别上传未获授权的课堂原片、账号或学生个人信息）。改动请保持“技能是方法，不是模板”：新增约束时说明它解决什么问题，不要把所有课锁死成同一种页面。

## License

[MIT](LICENSE) © 2026 Ray-7456
