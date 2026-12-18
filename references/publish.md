# 预览与发布：本地 → 临时公网 → 以后自有服务器

## 0. 原则

- 只有用户明确要分享时才做公网发布；先本地预览让用户看过、确认内容。
- **默认纯静态临时托管**，不动用户的生产云服务器。用户的 ICP 备案可能还在审核中，审核期间大陆节点域名会被阻断；且服务器上可能跑着别的项目。
- 发布公开前先做敏感内容自查；公开页面不带真实账号、私人 IP、真实映射域名、内部文档内容。
- 发布操作涉及 `hsk-cli` 时，同时加载 `hsk-cli` 技能并按它的协议（认领、口令、`claimed` 判定、不要在回复里复述验证码/设备码）执行。

## 1. 本地预览

```powershell
python -m http.server 8788 --bind 127.0.0.1
```

- 用后台任务启动；返回的作业 id 记录好。验证结束或发布公网后，停掉本机服务并确认端口 8788 无孤儿 Python 监听。
- 给用户：`http://127.0.0.1:8788/index.html`（课时页、加餐页同理）。本地服务只有这台电脑能开；页面不能直接 `file://` 验证 localStorage。

## 2. 公开前：敏感扫描与干净打包

1. 建干净 staging 目录（如 `.verify/publish/`），**只复制运行文件**：`index.html`、`lesson.html`、加餐页、`assets/`、`data/`。不要放 `README.md`、`progress.md`、`tools/`、`.verify/`、`deploy/`、录屏转写、截图；这些里面有内部 IP/工作记录。
2. 逐文件通读或按 `hsk-cli` 发布协议提交审查证据；再用关键词双保险搜：
   `password|passwd|secret|token|api[_-]?key|access_key|Bearer |BEGIN .*PRIVATE|mysql://|postgres://|redis://|mongodb://|个人用户名|个人邮箱|手机号|真实内网/公网 IP 段`。
3. 清理录屏带入的真实信息：老师演示中诊断出的真实 IP 改成 RFC 5737 文档保留地址（如 `203.0.113.5`）；真实映射域名换成 `demo123.vicp.fun` 这类明显示意；真实账号名、手机号、邮箱、主机名、资源 ID 一律删掉或换成 `<占位符>`。用户自己的域名/服务器地址如要在教学里当例子，先确认允许公开，并优先换成 `example.com` 或文档保留地址；不要把真实配置截图原样搬进公开页。
4. 如果内容确有凭据/隐私/内网信息且无法公开脱敏，按 `hsk-cli` 协议加访问口令或改为不当公开；不要把敏感内容用“反正是内网链接”忽悠过去。
5. 上传 zip 时，zip 根目录必须直接是 `index.html`（不要把外层目录一起压进去）；用目录上传时同样要有 `entry-file`。

## 3. 临时公网：贝锐花生壳 Drop（同学不翻墙也能开）

**为什么不用 Cloudflare 快速隧道 / 本机内网穿透**：同学不挂 VPN 时 `trycloudflare.com`/多数境外隧道不可靠；匿名 quick tunnel 还会 429；依赖本机不休眠、不关终端、会话存活，无法撑住 2–3 天甚至一周。花生壳 Drop 使用平台自有的国内节点，HTTPS 直连快，认领后云端长期托管，**本机关机/停服务仍可访问**。

### 3.0 公网发布编排：用户说“帮我部署到公网/发给同学”时自动走完

目标是用户只说一句话，agent 完成上传 → 登录/认领 → 有效期 → 壳域名 → HTTPS 实测 → 交付链接与群文案。需要用户亲手做的只有两件：① 在登录授权页扫码/确认；② 截至 hsk-cli 0.11.25，给资源绑定自定义壳域名这一步需在花生壳控制台/小程序点一下（CLI 尚无该子命令；见下面第 6 步）。

1. **本地先过门**：确认要发布的站点版本，`BASE` 为本地跑过 `node tools/verify.mjs`；如用户刚改过内容，重新验证，不发布未验版本。站内没有真实账号/密码/私钥/真实他人信息（3 节敏感扫描）。
2. **准备运行包**：建干净 staging，只放运行文件（首页、课时页、加餐页、`assets/`、`data/`；其他原型按实际运行文件处理）。不把 `README`、`progress`、`tools`、`.verify`、`deploy`、录音转写放进去。
3. **检查登录，并在需要时让用户扫码/确认登录**：
   - 先看 hsk-cli 当前状态（按 hsk-cli 技能的上下文/wizard 判定；或者在用户已登录本机时直接上传，回执 `claimed:true` 即已自动认领）。
   - 若未登录或回执未认领：按 `hsk-cli` 技能执行 `hsk-cli auth login --format json`（默认走设备码/扫码通道）。CLI 0.11.25 返回的是**可点击的 `handoff_url`**（登录授权页，手机上打开即可扫码或确认；它不是必须落盘的二维码图片）。把 `handoff_url` 原样交给用户并说明“打开链接，用贝锐账号扫码/确认登录”；同一条回复发出后结束本轮，**不要 `--wait`、不要重跑 `auth login`、不要复述 user_code/验证码**。用户回“好了/登录了”后，只做一次无 `--wait` 的 `auth status` 核实，再继续上传。
   - 若已上传但回执是匿名资源，按 hsk-cli 技能把完整 `public_url`（含认证参数，如有）交用户在本机浏览器按页认领，不拆分链接、不口述验证码；认领完成后继续。
4. **上传**：`hsk-cli file-hosting <staging 目录或 zip> --format json`（参数与坑见 3.1/3.2；**不要传不支持的 `--timeout`**）。拿到 `resource_id`、`public_url`、`claimed`。
5. **有效期与云托管复核**：看 `file-hosting detail --resource-id <id>` 的 `expires_at`，若只是默认约 72 小时，显式 `file-hosting set-expire --resource-id <id> follow` 并复查 `expires_at: -1`、`status: "active"`（3.3）。用户要求短期的可按需设更长于目标日期的期限；别只信上传回执。
6. **绑定自定义壳域名（当前为“交接一步 + 自动验证”）**：
   - 截至 hsk-cli 0.11.25，`file-hosting` 子命令只有 set-expire/detail/list/update/delete/password/bind，顶层只有 `auth login/status/logout`、`file-hosting*` 等，**没有绑定自定义壳域名的命令**。不要在命令行硬造命令或声称自己能全自动绑定。
   - 给用户最短路径：在花生壳控制台/小程序打开这个托管资源 → 找到「自定义壳域名」→ 选择/填写前缀 → 绑定（免费）→ 回来告诉我前缀，或者绑定好说一声。若当前环境有已登录的浏览器自动化能力，可以主动帮用户打开资源详情页并引导/点选“自定义壳域名”，但最终确认由用户完成。
   - 用户绑定后自动验证：DNS A 是否解析、证书是否 `CN=*.gicp.fun` 且 `ssl_verify_result=0`、壳域名根路径与所有静态资源是否 HTTPS 200；刚绑定常见数分钟的 `ERR_CONNECTION_CLOSED`/证书延迟，等 2–5 分钟并刷新再测；**只支持 HTTPS**，提醒用户不要用 `http://`。
   - 全过后用 `BASE=https://<壳域名>` 重跑整套验证，原平台地址留备用；在没测通前不要把壳域名当主链接发给同学。
7. **交付**：给主链接（已测通的 HTTPS 地址）、备用平台链接、有效期/是否云端托管、免费带宽/条款限制、可复制的群文案；提醒先在微信里点一次实测。如用户说“不需要发公网/就本地看看”，停在本地预览，不要自动上传。

### 3.1 命令行准备

```powershell
npx --yes @aweray/hsk-cli --version
# 也可以用 npx 缓存下来的二进制；如果 ensure-ready 提示缺二进制就照它的输出准备
npx --yes @aweray/hsk-cli ensure-ready --format json
```

- 首次让 CLI 读取/建立 context（`task_goal=share_file`、`persistence=long_term`、`content_sensitivity`、`reviewed_files`、`sensitivity_signals=none|…`）。用户没登录时上传是匿名资源，需用户在本机浏览器打开链接登录/认领；已登录设备可自动认领。认领和登录的交接文案严格按 `hsk-cli` 技能，不向用户复述验证码/设备码，`claimed=false` 时不要宣称“长期保留”。
- **坑：`file-hosting` 不支持未文档化的 `--timeout` 等参数**。在 PowerShell/直接 exe 调用里若误加 `--timeout`，可能得到莫名其妙的 `missing file path. Usage: hsk-cli file-hosting [options] <file_path>`（本次踩过两次）。正确调用只带它 `--help` 列出的参数（`--entry-file`、`--set-expire`、`--format json` 等）和全局 `--context`。
- 目录上传或 zip 上传都可以（zip 可用 `Compress-Archive -Path "$staging\*" ...`；避免中文/空格路径问题时可临时放 `$env:TEMP` 下简单名字）。上传成功看到 `data.claimed`、`data.public_url`、`data.resource_id`。

### 3.2 上传命令样式（示例）

```powershell
$exe = "$env:USERPROFILE\.hsk\bin\hsk-cli-windows-amd64-<version>.exe"   # 或 npx @aweray/hsk-cli
& $exe file-hosting "$zip" --format json --context 'task_goal=share_file,agent_channel=rich,sensitivity_signals=none,content_sensitivity=non_sensitive,persistence=long_term'
```

- 输出 `claimed: true` 才算绑定用户账号；若 `claimed:false`，把完整 `public_url`（含认证码参数，如有）交用户在本机打开按页认领，不要拆分或口述代码。认领后可用 `hsk-cli file-hosting list --format json` 确认。
- 资源位于账户下后可在 HSK 控制台查看、暂停/删除、绑定自定义壳域名。

### 3.3 有效期：必须显式设置并复查（本次踩坑）

**上传回执里的 `expire_source: "follow"` 不等于实际已永久。** 一次实战中上传回执写着 follow，但 `file-hosting detail` 显示 `expires_at` 只是创建时间 +72 小时（控制台显示“剩余 3 天”），下周上课前就过期。处理：

```powershell
& $exe file-hosting detail --resource-id <id> --format json
# 看 expires_at 是否有限；有限就显式设长期：
& $exe file-hosting set-expire --resource-id <id> follow --format json
# 回执 data.expire_source = "follow"；再查详情应见 expires_at: -1、status: "active"
```

- 用户只要求 2–3 天时可接受 3 天；但下一周上课、等备案这种场景，至少设到覆盖目标日期之后，稳妥用 `follow`（长期有效）并复查。
- 修改到期时间后，让用户在控制台/小程序下拉刷新确认显示变化（服务端为准）。
- 若资源失效，按 CLI 指引更新/重新发布；`file-hosting update` 可保留同链接（支持 zip 时用 `--yes` 非交互），不确定就先 `detail` 看状态再重发并告知新链接。

### 3.4 自定义壳域名（`https://<前缀>.gicp.fun/`）

- 用户在控制台/小程序绑定免费自定义壳域名后，**刚绑定可能有几分钟下发延迟**，期间浏览器会 `ERR_CONNECTION_CLOSED`/证书错误（本次截图在绑定数分钟后出现，随后实测恢复）。
- **仅支持 HTTPS**：80 端口无服务，`http://...` 直连是 connection refused；发给同学的链接必须带 `https://` 和完整域名。原始地址是 `https://<host>/s/<slug>`；根路径访问没有末尾 `/` 时会 301 到带 `/`，所以分享时最好保留末尾 `/` 或直接发壳域名根。
- 实测要点：
  ```powershell
  Resolve-DnsName <prefix>.gicp.fun -Type A          # 应得到平台的 A 记录（具体节点 IP 以当时解析为准）
  curl.exe --noproxy '*' -sS -m 20 -o NUL -w '%{http_code} | %{ssl_verify_result} | %{remote_ip}' 'https://<prefix>.gicp.fun/'
  curl.exe --noproxy '*' -sS -m 20 -o NUL -w '%{http_code}' 'https://<host>/s/<slug>/lesson.html?id=01'
  ```
  证书通常是 `CN=*.gicp.fun`（sslTrus DV），`ssl_verify_result=0`。不走代理直连成功才说明“不挂梯子能开”。
- 生效后把 `BASE` 指到壳域名重跑整套验证：
  ```powershell
  $env:BASE='https://<prefix>.gicp.fun'; node tools/verify.mjs   # RESULT passed=… failed=0
  ```
  并再跑原 `gicp.fun/s/...` 入口，主链接用 HTTPS 壳域名，原入口留备用。
- 在没测通前不把壳域名当主链接发布；对用户说明“若刚绑定看到 connection closed，等 2–5 分钟再 Ctrl+F5，且不要用 http”。

### 3.5 上传后的验证与收尾

- 对每个实际资源发 `curl --noproxy '*'` 或浏览器验证：首页、课时页（带 query）、加餐页、每个 `assets/*.js`、`styles.css`、`data/lessons.js` 都是 200 且 Content-Type 正确；`/s/<slug>` 无斜杠是否 301。
- 浏览器验证用公网 URL 再跑，保存日志（如 `.verify/verify-public.log`、`verify-custom-domain.log`）；记录命令与原始关键行。
- 本机预览/下载隧道的临时进程、cloudflared、profile 目录、临时 zip 要清理；保留 `.verify/public-url.txt` 摘要与截图即可。
- 给用户：主链接、备用链接、到期状态（`expires_at=-1` 或日期）、限制（免费 1 Mbps、平台条款可调整、链接公开给知道地址的人）以及可复制的群消息。提醒先在微信里点一次验证；未在微信真机测就如实说未测。

## 4. 以后迁到自己的域名与云服务器（等 ICP 备案通过 + 用户确认）

- 用户可能已有实名域名和云服务器，但 ICP 备案仍在审核；常见规划是用主域/`www` 给已有项目，用一个新的子域给学习站（共用主域备案）。以用户当下的真实信息为准，不把上一次的实例规格、IP、域名带进新任务的对外文案。
- **备案没通过前不要改服务器**：大陆节点 80/443 域名访问会被阻断。没有用户明确授权的入口（账号、SSH、控制台）时不要猜密码、扫端口或绕开限制；把站点留在临时公网即可。
- 备案通过、用户确认上线时：先只读检查现有项目的 Web 服务、80/443 监听与站点配置，备份配置；**新增**一个独立 server 块与独立站点目录（如 `/var/www/learn-<子域>`），不要覆盖已有项目的目录、配置、证书；改完 `nginx -t` 通过再 `reload`（不是重启）；给子域单独签证书或复用泛域名证书；只上传运行文件。
- Nginx 参考模板用通用占位符（如 `server_name learn.example.com; root /var/www/learn-example;`）。这属于远期事项；没有服务器操作权限/授权时明确写“未部署到自有服务器，仍托管在临时公网”。

## 实战记录（已脱敏，仅保留方法结论）

以下为 2026-12-18 首次实战中可复用的结论；具体账号、自定义域名、资源 ID、URL 与时间已去除或换成占位符：

- 上传：`hsk-cli`（`@aweray/hsk-cli` 0.11.25）`file-hosting` → `claimed: true`、`claim_via: "auth"`、`public_url: https://<平台分配地址>/s/<slug>/`、`resource_id <id>`。
- 有效期：`file-hosting list` 能看到资源名（账号下的项目名）；`detail` 发现 `expires_at` 约创建后 72 小时（控制台显示“剩余 3 天”）→ 显式 `set-expire follow` → 复查 `expires_at: -1`、`expire_source: "follow"`、`status: "active"`。
- 自定义壳域名：`https://<自定义前缀>.gicp.fun/` 实测 DNS A 能解析、TLS 证书 `CN=*.gicp.fun`、`verify=0`，全部静态资源 200；用 `BASE=https://<自定义前缀>.gicp.fun` 重跑验证通过。`http://` 80 端口连接失败（壳域名只走 HTTPS）。
- 停掉本机预览服务后公网仍 200，证明托管在云端、不依赖本机进程。
