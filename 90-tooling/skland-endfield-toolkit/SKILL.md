---
name: skland-endfield-toolkit
description: 终末地(MaaEnd)每日任务自动化 + 森空岛官方API数据工具箱。触发词：MaaEnd、终末地自动化、每日任务、森空岛签到、协议空间、基质刷取、账号面板、skland token、preaction、LaunchGamePC、自动开游戏、1.6版本。含 MaaEnd 配置安全修改五步流程、官方LaunchGamePC前置任务机制(pretask __MXU_PRETASK__前缀/序列化JSON/注册表Auto定位启动器)、森空岛API全链路(token→cred→签名→角色卡片→签到)、已知坑与诊断方法。
agent_created: true
---

# skland-endfield-toolkit

终末地日常自动化（MaaEnd）+ 森空岛官方数据 API，两合一套装。**生产环境已部署，勿重建，只维护。**

## 生产环境位置

| 项 | 路径 |
|---|---|
| MaaEnd 本体 | `D:\Hypergryph Launcher\maaend`（GUI=MFAAvalonia，v2.33.0+ / MXU 2.8.0，适配游戏 1.6）|
| 用户配置 | `maaend\config\mxu-MaaEnd.json`（instances[].tasks[].optionValues）|
| 永久工具目录 | `C:\Users\13662\.workbuddy\skland_tools\`（签到脚本/token/面板/修复/opt16三件套，**看它自带 README.md**）|
| 游戏/启动器 | `D:\Hypergryph Launcher\games\Endfield Game\Endfield.exe`；启动器 `D:\Hypergryph Launcher\Launcher.exe`（国服）|

## 流程 0：官方 LaunchGamePC 自动开游戏（v2.33.0 起，已取代自制方案）

- **地位**：MaaEnd v2.33.0（2026-10-15，PR #6487）新增官方 pretask，官方「日常全套/快速日常」预设自带。自制的「启动 Endfield.exe」前置动作已于 2026-10-17 删除，**勿再自制开游戏**。
- **配置持久化形式**：pretask 在 mxu-MaaEnd.json 里不是独立字段，而是 tasks 数组中一条 **taskName 带 `__MXU_PRETASK__` 前缀**的条目（如 `__MXU_PRETASK__LaunchGamePC`，GUI 显示在"前置任务"区）。置于 tasks[0]；执行顺序：pretask → preActions（签到）→ 连接游戏 → 任务。
- **选项序列化**（GUI optionValues → go-service JSON，还原自 MaaEnd.exe 的 dl/bf/yf 链）：select→caseName 字符串、switch→"Yes"/"No"、input→`{输入名:值}`、checkbox→`[caseNames]`；switch 的 cases 子选项仅 Yes 分支递归展开。LaunchGamePC 标准值：`{"LaunchGamePCRegion":"CN","LaunchGamePCLauncherPath":"Auto","LaunchGamePCGameSetting":"No"}`
- **go-service 行为**（`agent/go-service/pretask/launchgamepc/launchgamepc.go`）：Endfield.exe 在跑→直接成功跳过；GameSetting=Yes 时先写注册表游戏设置（失败不阻塞）；Auto 模式从注册表 `HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\33a0a6296a20400d503c59ac0fd6341e`（国服鹰角启动器）读 InstallLocation；启动 Launcher.exe（托盘最小化也会唤出窗口）→ 等"鹰角启动器"窗口（60s）→ 跑 pipeline `GameLauncherMain`（resource/pipeline/nodes.json）→ 等游戏窗口（120s）。退出码 0 成功 / 1 失败；失败会中断整个 F10 流程。
- **GameSetting=No 的理由**：画质/语言/分辨率由用户自己掌控，不写注册表。
- **opt16 三件套**（`skland_tools/opt16_*.py`）：apply_config（挂 pretask，幂等）/ add_tasks（插 1.6 新日常）/ verify（schema 比对+序列化模拟）。
- **1.6 新增日常任务**（2026-10-17 入「全套日常」）：BakerEntry（清 Baker 消息红点）、TrialOfSwordmancy（选剑演武·Daily 模式）、ReceiveProdManual（领生产手册）、ResourceRecycleStation（回收站·武陵+谷地）。未入日常的制造/搬运类（WeaponUpgrade/Crafting/ItemTransfer/StashBackpack/GiftOperator/BatchUseDetector/AeroSalvage）按用户偏好留手动。

## 流程 1：安全修改 MaaEnd 配置（五步，勿省）

1. 确认 `MaaEnd.exe` 已退出——GUI 运行中会覆写配置文件（日志可见每次焦点变化都触发保存）
2. 备份 config/mxu-MaaEnd.json（带时间戳，放 skland_tools）
3. 只改 `instances[].tasks[]`（含 `__MXU_PRETASK__` 前缀的 pretask 条目）、`preActions`、`controllerName`；**绝不碰 tasks/ 目录**（更新会整体替换）
4. 改完双重校验：JSON 语法 + 任务名/选项值对照 `tasks/**/*.json` schema 全量比对（注意 JSONC 注释、选项树递归与 RealTimeTask.json 公共池，见坑 3/4/11）；一键跑 `skland_tools\opt16_verify.py`
5. 更新持久性已验证：任务名/选项名是持久化键（官方刻意保留，PR #5513）；前置动作丢失 → 双击 `repair_preaction.bat`

## 流程 2：森空岛官方 API（复刻小黑盒数据通道）

已部署为 `skland_tools\skland_endfield.py`，命令：
`python skland_endfield.py --token-file skland_token.txt --sign --lenient`
- `--sign` 顺手签到；`--lenient` 任何失败退出 0（前置动作场景必加，不阻塞日常）
- token 获取：用户登录 skland.com 网页版 → 开 `https://web-api.skland.com/account/info/hg` → 复制 `content` 值（首尾空格 strip 安全）
- 完整端点链与签名算法 → `references/skland-api.md`（按需读）

## 流程 3：诊断

- **前置动作失败是静默的**（lenient 退出 0）——脚本自带 trace 写 `skland_tools\preaction_run.log`，读它定因
- GUI 日志：`maaend\debug\YYYY-MM-DD-N.log`（加载/提交/停止）；框架识别细节：`maafw.log`（约 5 分钟轮转 .bak）
- **LaunchGamePC 失败诊断**：F10 后看 `maaend\debug\` 下 go-service 日志里 `component=launchgamepc` 的行（找不到启动器/等窗口超时/pipeline 失败都会写明）；pretask 退出码非零时 GUI 也会弹"预任务退出码"警告
- 任务识别失败但无报错 → 先查游戏分辨率是否 16:9、语言是否简中（官方资源简中最佳）

## 关键坑（踩过，勿再踩）

0. **MaaEnd 前置动作 useCmd=false 时参数会被吞**——`program=python.exe args=...` 启动了 python 但 argv 为空（静默无操作）。正解：`program=<某.cmd> args="" useCmd=true`，参数全部硬编码在 .cmd 内；.cmd 用探针日志（echo >> probe.log）+ 脚本自带 trace 双重验证是否真的执行
1. 响应风格混用：`status` 与 `code` 两种都要兼容，否则把成功当失败
2. 签名串 JSON **键序必须** `platform,timestamp,dId,vName`——顺序错 → 10000 请求异常
3. MaaEnd 任务 JSON 是 JSONC：整行注释 + 行尾注释（`"enabled": false //xx`）都要剥，且要跳过字符串内的 `//`
4. AutoFight* 等公共选项定义在 `tasks/RealTimeTask.json`（v2.33 起；旧版在 `tasks/pretasks/GameSetting.json`，该文件已被 go-service 的 gamesetting 包取代而删除），不在 ProtocolSpace.json 本体
5. `tasklist` 输出 GBK：`decode("gbk", errors="ignore")`
6. 工具链（bash/命令层）会把反斜杠归一化成正斜杠——写 .cmd/配置路径后必须显式校验并 `replace("/", chr(92))` 还原
7. 上游已知问题：启动自动更新弹窗阻断无人值守（#5343）；协议空间勿配应急理智加强剂（#4999）；Agent start failed "status 0" 多为瞬态，重试即好
8. **LaunchGamePC Auto 模式依赖注册表**：从 `HKLM\SOFTWARE\WOW6432Node\...\Uninstall\33a0a6296a20400d503c59ac0fd6341e` 读 InstallLocation（32 位视图优先）。启动器换盘/绿色版/重装 → 读不到 → pretask 失败中断 F10，改 `LaunchGamePCLauncherPath=Manual` 手动指定 Launcher.exe
9. **pretask 的持久化形态是 tasks 数组里 `__MXU_PRETASK__` 前缀条目**（GUI"前置任务"区）——移除 pretask 要删这条目，与 preActions（自定义程序）是两套机制，别混
10. `install_preaction.py` 旧版注释的"直调 python.exe"方案已被坑 0 证伪，当前唯一正确方案是 `.cmd + useCmd=true`；该脚本 2026-10-17 已改正，勿照旧注释改回
11. 任务选项定义是**树**（task.option 顶层 + cases[].option 递归 + RealTimeTask.json 公共池）；升级后配置里会留下定义已消失的"死数据"选项（无害，GUI 忽略，想干净可删——opt16 时清了 ProtocolSpace 5 个旧 AutoFight 键）
