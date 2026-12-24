# Skill 全局索引

> 路由不确定时先查本表，或跑打分脚本：
> `python 90-tooling/skill-router/scripts/skill_match.py "<需求>" --top 3`
> 新增/修改 skill 后**必须**更新本文件。

## 体积预算

| 层级 | 预算 | 说明 |
|---|---|---|
| `description` | **≤ 400 字（硬约束）** | **常驻上下文**，每次会话都要付 token，最贵 —— 只有这条必须死守 |
| `SKILL.md` 正文 | **≤ 12 KB（软约束，好用就加）** | **命中时才加载**，只在用到那一刻付一次。别为省这点而牺牲信息量 |
| `references/` | 不限 | 按需 Read，禁止一次性全读 |
| `scripts/` | 不限 | 直接执行，不读源码 |

> **别把正文当省 token 的对象**——真正贵的是 description。正文只要"结构清晰、不灌水"就行，
> 实测 7~8KB 的 skill（如 data-fabrication-audit、skill-github-backup）完全正常。
> 只有当某一节内容**只对特定子场景有用**时才拆去 references（目的是"按需读"而不是"省体积"）。

## 自创 skill（`agent_created: true`，需同步 GitHub）

| Skill | 一句话 | 关键触发词 | 正文 | 备注 |
|---|---|---|---|---|
| `03-data-analysis/pilot-survey-clean` | 问卷/量表数据清洗 + 信效度 + 可视化 | α 信度、KMO、EFA、CITC、SEM、预调查、清洗、直线作答、Likert、题项分析 | 3.9K | 正大杯/佛山IP论文同流程 |
| `03-data-analysis/data-fabrication-audit` | 核验一份数据（问卷/实验/统计表）**是否伪造/篡改/非真人填写**（只读不改） | 数据造假、数据真实性、是不是真人填的、数据指纹、数据有没有问题、校验这份数据、数据清洗痕迹、AI 生成的数据 | 7.1K | 支持 Excel/CSV；**只读不改**；与 survey-forensic-reliability 分工：本 skill 是"体检"，那个是"治疗" |
| `03-data-analysis/file-content-inspection` | 判断文件能否删之前**先真正打开看内容**（禁止只看文件名） | 打开看看、里面是什么、这文件是什么、能不能删、哈希名文件、Download (1).mp4 是什么、帮我看看这批文件 | 7.5K | 覆盖 PDF(乱码 CMap)/Office/HTML/视频/压缩包/未知扩展名；**用户「文件名看着没用」几乎总是误判**（哈希名 xlsx 其实是问卷原始数据） |
| `03-data-analysis/qdii-quota-check` | 查 QDII/跨境基金当日申购状态与单日上限，按"每天 N 元"筛选能买哪只 | QDII 限购、暂停申购、买不进去、还有哪里能买、单日限额、标普500/纳指/恒生科技 定投额度、跨境额度 | 2.6K | 含 `scripts/quota.py`（跑时加 `PYTHONIOENCODING=utf-8`）；已固化三大坑：节假日误判/额度动态收紧/份额分开算 |
| `03-data-analysis/index-valuation-percentile` | 指数 PE/PB/股息率历史序列 → 3/5/10 年估值分位 + 定投判定 | 指数估值分位、PE分位、估值百分位、指数贵不贵、3年5年10年分位、估值历史分位 | 12.7K | 覆盖 A股/港股/美股宽基+行业；按《指数基金投资指南》方法判定 |
| `03-data-analysis/safe-duplicate-cleanup` | **安全清理重复文件**：MD5 扫真重复 → 避开程序必需文件 → 一律移入回收站 | 重复文件、去重、删重复、同样的文件存了两份、微信占空间、C盘满了、清理冗余、MD5 相同 | 10.0K | Windows 向、偏保守：**绝不永久删除**；跨文件名重复识别；避开运行中程序的依赖 |
| `03-data-analysis/survey-forensic-reliability` | **提升 α 同时让数据通过取证检验**（不像机器刷的）：20 项体检 + 指纹健康分 + 找 PA 悬崖点取最小改动 | 信度太低、α 不达标、数据指纹、像机器刷的、数据造假检测、反取证、平行分析、CITC 参差、离群者 | 3.9K | 含 `scripts/forensic_suite.py`、`scripts/evaluate_tiers.py`；**核心：改动量是健康度唯一主导因素**；保护名单+弱题项配额+禁重复改格 |
| `02-knowledge-management/ima-knowledge-upload` | 本地文件写进 ima 知识库 / 读 ima | 存进 ima、入库、同步到 ima、知识库搜索 | 4.5K | 含 `scripts/cos_upload.py`（禁代理） |
| `02-knowledge-management/obsidian-vault-digest` | 扫描 Obsidian vault → 生成单文件 HTML 全景解读页（知识地图 SVG + 板块配比 + 体系拆解 + 库体检报告） | 总结知识库、Obsidian 可视化、vault 有什么、知识库体检、做个知识库主页给别人看 | 4.4K | 含 `scripts/scan_vault.py`（全库元数据）、`scripts/extract_points.py`（**转写稿无小标题时必须抽关键句**）；references/design-spec.md（配色/动效/SVG 画法） |
| `02-knowledge-management/learning-workbench-sync` | 工作台「同步数据」操作手册 + 转写稿→结构化学习资产；**自更新契约**（随知识库/数据/功能演化） | 同步数据、更新工作台、拉新资料、加工视频、整理转写稿、做进工作台 | 4.7K | 三种模式决策 + references/sync-playbook.md（数据源快照）+ references/workbench-details.md（设计系统/后端） |
| `01-browser-automation/browser-ocr` | 浏览器自动化 + **双引擎 OCR（PaddleOCR 优先 + RapidOCR 兜底）**；模型不识图时的本地 OCR 兜底 | 打开网页、点击、截图、验证码、表格图识别、识别截图、OCR 兜底 | 4.9K | 含 `scripts/agent-browser.sh`、`ocr.py`；**paddle 必须 3.1.0**（3.3.x 有 oneDNN bug） |
| `01-browser-automation/cnki-institutional-download` | **知网机构权限批量下载 + 题录复核**：Playwright 驱动系统 Edge（不下载浏览器）+ 六大坑规避 | 知网下载、CNKI、批量下文献、下载全文、查知网、题录核验、校园网、机构权限、图书馆权限、下不动文献 | 4.3K | 核心：**校园网 IP 已认证就不用登录**；`korder=TI` 篇名精确检索；`downloads_path`+等 `.crdownload` 消失；每篇独立开页+保活页；文件名 sanitize；**不写滑块破解** |
| `04-content-generation/daily-intel-briefing` | 英文日报 **v6**（宏观·AI·硬件·游戏）IELTS 6.5/高中3500词，PE分位 BUY/HOLD/TRIM | 日报、简报、英文 briefing、智库日报 | 5.0K | 模板已拆 `references/` |
| `04-content-generation/docx-paper-audit-revision` | 已有论文 DOCX 的**定稿审计与批改**：数据复算 + 引用链体检 + AI 味量化改写 + 内嵌图替换 | 改论文、论文定稿、帮我核一下论文、引用有没有问题、AI 味、去 AI 腔、参考文献核验、幻影引用、孤儿文献、论文体检、图换掉 | 6.1K | 四项审计；**只改不改写观点**，每条改动留备份链；与 survey-to-journal-paper 分工：那个是「写」，这个是「审」 |
| `04-content-generation/exam-wordbank-workspace` | 备考工作台**内置大词库**合成（KyleBing 词表 + ECDict + ipa-dict → 数千词带音标/词性/释义/搭配）+ 单文件 HTML + 资料库分片双向同步 | 背词台、备考台、单词工作台、内置词库、艾宾浩斯、四级/六级/考研/雅思词汇表、词表要带音标、塞 3500 个词 | 3.6K | 含 `scripts/build_words.py`（--kb-file/--target 可调）+ `references/library-sync.md`（page 上传 + database 分片同步 SDK 契约）|
| `04-content-generation/svg-to-animated-gif` | 矢量插画 → **无缝循环 GIF**（无头 Edge 一次截「N 帧网格」+ 整数周期法） | 做成 GIF、生成动图、让插画动起来、animate this SVG、循环动画、动图帧 | 2.4K | 含 `scripts/grid_to_gif.py`（改 CONFIG + `frame(t)` 即可复用）+ `references/loop_math.md`（无缝循环周期对齐）；**别装 cairosvg/playwright，用现成 Edge** |
| `04-content-generation/video-to-obsidian-cuda` | 视频/音频 → **CUDA 转录 → Obsidian 笔记 + ima 备份**；含全篇校对与手写小标题 | 转录、转写、转录这个视频、视频转文字、用 CUDA 转录、丢视频、课程视频整理、转写稿、把视频存进 Obsidian | 14.4K | faster-whisper large-v3 + CUDA；**强制两步整理**：①全篇通读改同音错词（重聚→从句、编语→宾语…）②小标题必须手写（词频法只出草稿）；截图默认关（`--shots` 开启） |
| `04-content-generation/survey-to-journal-paper` | 问卷统计结果 + 文风底座 + 期刊模板 → **中文核心期刊格式实证论文 DOCX**（三线表/模型图/中英摘要） | 写论文、把数据写成论文、实证论文、期刊格式、三线表、SEM 论文、按这个模板写、文风仿写、投稿初稿、**把数据加进已有文章/文章不能改只加数据**、**只留第X部分/只汇报数据分析/按那篇论文格式排版/汇报稿打印稿** | 6.4K | **三模式**：A 写新论文 / B 融进既有论文（原文只增不改）/ C 抽取章节重排汇报稿（**正文一字不改 + 表号绝不重编**）；含 `scripts/docx_kit.py`（字体/三线表/引号修复）+ `references/docx-cn-typesetting.md`（中文引号转直引号、禁对 py 源码做引号替换、列宽反算齐版心）+ `references/merge-into-existing-paper.md`（**模式B**：md5 锁源文件 / 章号顺延 run 拆分坑 / 附录版"后文"指代漂移 / 双版本交付 / **分号必须为 0** / 池化SD 与 CR-AVE 口径）+ `references/extract-chapters-rebuild.md`（**模式C**：body 顺序抽取 / 文字列左对齐判据只看数据行 / **表格校验必须走 XML——row.cells 合并展开会虚报差异**） |
| `04-content-generation/live2d-texture-restyle` | **Live2D 皮套改造 + 画风对齐**：贴图分区 → 画风量化 → 约束式提示词 → 批量筛查 → 拼回贴图 | 皮套改造、换皮、改模型、OC 改造、Live2D 改图、贴图重绘、画风对齐、AI 画风和原画不一致、风格统一、虚拟形象改造 | 10.1K | 含 `scripts/part_segment.py`、`style_probe.py`、`reassemble.py`、`batch_scan.py`（**四个均已实测跑通**）；**五大核心：① moc3 锁死几何只能换贴图 ② 新部件剪影受网格 UV 限制（外套做不出 oversized） ③ 要保留原脸就直接不碰脸的分区 ④ 画风必须先量化（V/S/线条占比/主色）再写 prompt ⑤ 大件底色必须浅色，深色会砸明度触发"油画感"**；素材：`style_study/mesh_uv_overview.png`（网格 UV 岛总览） |
| `04-content-generation/docx-template-injection` | **作业/课程报告模板 docx 注入**（保留封面/信息表/分工表/页眉）+ 自制图表 + 案例素材图 | 填进模板、按模板做、作业模板、课程作业、保留封面、小组分工表、图文并茂、老师发的模板、填进去、交作业 | 16.5K | **两个致命坑**：① python-docx 搬运 XML 元素 → 图片关系留临时文档，Word 里全部显示不出来（必须直接在目标文档创建段落/图片）；② 模板说明文字要连 `w:highlight yellow` 一起清。含 `scripts/`：inject_docx / fill_members / clean_highlight / verify / make_figs_v2 / download_assets（B站封面+Steam截图）/ compress_assets |
| `04-content-generation/single-file-dashboard-audit` | **多板块单文件 HTML 看板的数据完整性自检**：防「数据写了但进不了卡片/筛选/搜索」+ 去重合并规范 | 没看到你放进去、数据没显示、筛选里没有、搜不到、卡片缺了、数据遗漏巡检、看板自检、字段规范化、去重合并 | 7.0K | 六大自检层（数据层/渲染层/属性层/标签层/格式层/覆盖层）；含三大去重坑（`&`≡`and`、方向后缀不参与裸名匹配、裸名撞方向族改名）；**大文件 HTML 别靠截图验证，用静态字符串分析** |
| `04-content-generation/grammar-sentence-diagnostic` | 雅思机考形态语法诊断卷：英语兔 27 篇 × 3 层全景矩阵 | 出语法测试题、英语诊断卷、测我的语法、机考模拟、语法摸底、Set N、作文前先测句子 | 28.7K | 含 `assets/template.html`、`scripts/verify.js`；在线作答+自动评分+逐题精讲，成绩单/进度码可回传 |
| `90-tooling/skill-github-backup` | 自创 skill 同步 GitHub | skill 备份、同步、开源、上 GitHub | 5.1K | 含 `scripts/sync_to_github.py` |
| `90-tooling/skill-router` | 路由元决策 + **同类 skill 权重仲裁** + **复合任务编排（6 条管道）** | 该用哪个 skill、要不要建 skill、该自己写脚本吗、同类撞车选谁、写论文/做数据该串哪几个 | 3.2K | 含 `scripts/skill_match.py` + `weights.json`（**调路由改这个，不动脚本**）+ **`references/combos.md`（C1 论文生产 / C2 问卷数据 / C3 知识库 / C4 跨会话 / C5 skill 运维 / C6 浏览器取证，含交接物与坑）** |
| `90-tooling/antigravity-headless-bridge` | 无头调用 Antigravity CLI（agy），把编码/文件任务派给 Gemini/Claude | 用 agy、调用 antigravity、agy headless、派活给 gemini、agy 报权限错、denied_actions | 21.8K | 多 `--add-dir` 时产出可能落任意目录，验收需全量 ls；response 字段含完整答案 |
| `90-tooling/homework-report-pipeline` | 作业/实训报告成品流水线：Word 模板 + Jupyter 预执行截图 + 答案与知识点 | 实训报告、作业报告、填进模板交作业、Python 实训、Jupyter 截图、notebook 预执行 | 20.6K | 产出「答案+运行截图+解释+知识点」；含 doc_replace_text / insert_markdown 坑 |
| `90-tooling/nova-xiaoA-collab` | Nova（WorkBuddy）× 小A（Antigravity 多模型）任务分工总纲 | 用小A、派给小A、小A来做、分工、谁来做、省 credit、小A额度 | 11.5K | 与 antigravity-headless-bridge 配套：本技能决定「派不派/派什么」 |
| `90-tooling/context-continuity-handoff` | **跨模型/跨会话不丢信息**：项目根 HANDOFF.md 全量状态书（9 节）+ 工作区记忆锚点 + 追加式变更日志 | 切模型、换模型、压缩上下文、上下文丢了、别丢信息、全部保留、交接、接手、继续上次的任务、HANDOFF、跨会话 | 3.6K | 核心：**状态落到文件而不是对话**；HANDOFF 是全量不是摘要；追加式不删改；反模式与开场 checklist |
| `05-system-utils/phone-audio-to-pc` | **手机声音 → Windows 电脑（纯音频，不投屏）**：scrcpy `--no-video` 道 + 方向坑 + bat 编码坑 | 手机声音到电脑、手机音频转发、听不到手机声音、手机声音进耳机、电脑当手机音箱、音频流转、scrcpy | 4.5K | **先判方向**：AudioRelay/SoundWire 等全是反方向（PC→手机），传不了手机系统音频；`--no-window` ≠ 不传视频 |
| `05-system-utils/windows-app-official-download` | 取 Windows 软件官方正版包（含地区限制绕过）+ 签名/Defender 双校验 | 下载 Windows/电脑/PC 版、地区问题下不了、商店区域限制、官方无毒包、第三方站不放心、有没有原生 Win 版 | 4.6K | **只下载不代装、不改系统设置**；references/store-forensics.md（判读 `installer.type`）+ verify-playbook.md（Defender ExitCode 2 是权限失败非检出） |
| `05-system-utils/fnos-nas-drive-mount` | NAS 共享 → Windows 盘符映射 + robocopy 增量备份 | NAS 挂成硬盘、映射网络驱动器、E 盘就是 NAS、飞牛挂载、fnOS 共享、\\192.168 映射、网络位置变盘符、SMB 映射、net use 语法错误、系统错误 1219、cmdkey 凭据、WebDAV 挂 NAS、备份到 NAS | 6.4K | 🔴 头号坑：**Git Bash 会把 `/delete /y /b` 当路径改写** → 必须用 Python 列表传参；`net view` 报错误 5 是 fnOS 正常行为；**批量备份别用官方 CLI，用 SMB + robocopy /MIR /Z** |
| `90-tooling/skland-endfield-toolkit` | 终末地 MaaEnd 每日自动化 + 森空岛官方 API（签到/账号面板/协议空间精调） | MaaEnd、终末地自动化、每日任务、森空岛签到、协议空间、账号面板、skland token、preaction | 2.7K | 生产已部署于 `~\.workbuddy\skland_tools\`（含 README 与修复入口）；references/skland-api.md（端点链+签名算法+数据结构） |

## 预装 skill（只读，不改不同步）

| Skill | 一句话 | 正文 | 何时用 |
|---|---|---|---|
| `market-query` | A股行情/板块/资金流/K线 | 11.6K | 行情类**默认入口**，最轻 |
| `westock-data` | 全品类金融数据（财报/股东/ETF/龙虎榜/产业链/宏观） | 10.1K | 行情之外的一切，先读其 `references/routing-guide.md` |
| `news-search` | 新闻快讯检索 | 5.9K | 只要"消息/新闻"时 |
| `neodata-financial-search` | 自然语言金融搜索 | 17.1K | 自然语言提问、研报舆情 |
| `ifind-finance-data` | 同花顺 iFinD | 8.1K | 智能选股/宏观指标搜索 |

## 目录分类约定

```
01-browser-automation/   浏览器、网页自动化、截图识别
02-knowledge-management/ 知识库、笔记、内容加工
03-data-analysis/        数据清洗、统计、问卷、可视化
04-content-generation/   简报、写作、日报、插画动图（GIF）、看板自检
05-system-utils/         系统工具：软件下载取证、官方包校验、安装器安全核验
10- ~ 80-/               预留新功能域（两位数前缀）
90-tooling/              工具、基础设施、元技能（router/backup）
```

新 skill 按功能归入对应分类目录；不在正确目录时先 `git mv` 再同步。

## 路由原则（跨模型、跨会话生效）

1. **目标明确 → 直接加载，不走 router。**
2. **一次性脚本 → 直接写 py，不建 skill。** 这是默认路径。
3. **不确定 → 跑本地打分脚本**（零 LLM 成本），不要凭感觉硬读大文件。
4. **命中后渐进式读取**：正文 → 按需 references → scripts 只执行不读。
5. **金融需求优先级**：market-query > westock-data > neodata > news-search，不用 WebSearch 替代。
