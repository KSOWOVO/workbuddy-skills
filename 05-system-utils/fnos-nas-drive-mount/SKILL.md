---
name: fnos-nas-drive-mount
description: 把 NAS（飞牛 fnOS / 任意 SMB 服务器）的共享文件夹映射成 Windows 盘符（如 E:），并配 robocopy 做增量备份；含 WebDAV 备份通道与故障速查。触发词：NAS 挂成硬盘、映射网络驱动器、E 盘就是 NAS、飞牛挂载、fnOS 共享、\\192.168 映射、网络位置变盘符、SMB 映射、net use 语法错误、系统错误 1219、错误 5 拒绝访问、cmdkey 凭据、WebDAV 挂 NAS、把文件备份到 NAS。
agent_created: true
---

# NAS 共享 → Windows 盘符映射 + 备份

## 0. 什么时候用 / 不用

**用**：用户想让 NAS 在「此电脑」里当本地盘用（"我想要一个 E 盘，那个 E 盘就是 NAS"）；或要批量备份 PC 文件到 NAS。

**不用**：
- 想让 AI **零散操作** NAS（查文件、管相册、装应用）→ 走厂商官方 AI 通道（飞牛是「飞牛 Skills + OAuth」，需 fnOS ≥ 1.2.0800）
- **批量备份别用官方 CLI**。CLI 把系统能力拆成几百个原子操作逐个调用，没有增量/断点续传，搬几十 GB 会很难受。**备份正解 = SMB 挂载 + `robocopy /MIR /Z`**

---

## 1. 🔴 第一坑：Git Bash 会改写你的命令参数

**症状**：`net use X: \\host\share /delete /y` 报「此命令的语法是:」+ 打印帮助文本；
或报 `无效开关 - "/"`。

**根因**：MSYS2/Git Bash 的路径转换把**以 `/` 开头的参数**当成路径改写了 —
`/delete` 变成 `C:/Program Files/Git/delete`，`/y` 同理，`/b` 也会中招。
Windows 原生工具（net / cmd / dir / robocopy / icacls）**全都会踩**。

**根治（首选）**：用 Python 以**列表形式**传参，完全绕开 shell：
```python
import subprocess
def win(args, enc='gbk'):
    p = subprocess.run(args, capture_output=True)
    return p.returncode, ((p.stdout or b'') + (p.stderr or b'')).decode(enc, 'ignore').strip()

win(['net','use','E:', r'\\192.168.1.10\文档', '/persistent:yes'])
```
列表传参走 `CreateProcessW`，**中文共享名也不会乱码**（PowerShell 调中文路径反而会乱）。

**备选**：加环境变量 `MSYS_NO_PATHCONV=1`，或 `MSYS2_ARG_CONV_EXCL="*"`。

---

## 2. 五分钟速通（主路径）

```python
# ① 存凭据（避免每次弹窗，也让开机自动重连有凭据可用）
win(['cmdkey','/add:192.168.1.10','/user:你的账号','/pass:你的密码'])

# ② 清理可能存在的旧会话（新手最容易卡在这）
win(['net','use','*','/delete','/y'])
win(['net','use', r'\\192.168.1.10\IPC$', '/delete','/y'])

# ③ 挂载
win(['net','use','E:', r'\\192.168.1.10\共享名', '/persistent:yes'])

# ④ 验证（只看文件是否列得出来，别只看返回码）
import os; print(os.listdir('E:/'))
```

**选盘符**：先扫一遍已占用，别覆盖用户现有的盘。只有 C:/D: 存在时，E: 起跳最安全。

**持久化**：`/persistent:yes` 写进用户映射，重启自动恢复。要判断驱动器类型：
`ctypes.windll.kernel32.GetDriveTypeW('E:\\')` → **4 = 网络驱动器**，3 = 本地磁盘。

---

## 3. 先验证凭据，再谈映射

不要一上来就 `net use` 试（失败信息不指向真实原因）。先做两件事：

**a. 端口层**：确认 445（SMB）开着。扫一段常见候选：
`22, 80, 111, 139, 443, 445, 2049, 3000, 5000, 5005, 5006, 5666, 5667, 6690, 8080, 8443, 9000`

**b. WebDAV 层验证凭据（最干净的手段）**——
很多 NAS 的 WebDAV 与 SMB 共用同一套账号，`PROPFIND` 返回 **207** 就说明账号密码没问题：
```python
import urllib.request, base64, ssl
ctx = ssl.create_default_context(); ctx.check_hostname=False; ctx.verify_mode=ssl.CERT_NONE
tok = base64.b64encode(b'account:password').decode()
body = b'<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:displayname/><d:resourcetype/></d:prop></d:propfind>'
req = urllib.request.Request('http://HOST:5005/', data=body, method='PROPFIND')
req.add_header('Authorization','Basic '+tok); req.add_header('Depth','1')
req.add_header('Content-Type','application/xml')
print(urllib.request.urlopen(req, timeout=8, context=ctx).status)   # 207 = 凭据 OK
```
飞牛的 WebDAV 端口常见 **5005**（root 即"该用户可见的共享文件夹列表"），
**5005 的目录名 ≈ SMB 共享名**，可以拿来直接推断共享名，省掉一次瞎试。

---

## 4. 故障速查

| 现象 | 原因 | 处理 |
|---|---|---|
| 打印 `NET USE` 帮助文本 / `无效开关 - "/"` | **Git Bash 改写参数** | 走 Python 列表传参（见 §1） |
| **系统错误 1219** 多重连接 | 该服务器已有**其他用户名**的会话 | `net use \\host\IPC$ /delete` → 再 `net use * /delete /y` |
| **系统错误 5** 拒绝访问（`net view`） | 服务端禁匿名列举。**这是正常行为，不代表凭据错** | 别用 `net view` 判断；**直连具体共享名**试 |
| **系统错误 67** 找不到网络名 | 共享名不存在 / 拼错 / 该文件夹未启用 SMB | 核对共享名；去 NAS 后台确认该文件夹已开 SMB |
| 53 找不到网络路径 | 不在同一网段 / 445 被防火墙挡 | 确认与 NAS 同一局域网 |
| 86 密码错误 | 凭据不对 | 用 §3-b 的 PROPFIND 复验 |
| 1311 无可用的登录服务器 | 域控不可达（家用 NAS 一般不会） | —— |
| 中文共享名乱码 | 用了 PowerShell 传参 | 改 Python 列表传参 |

**核对凭据是否已存**：`cmdkey /list`，找 `目标: Domain:target=192.168.1.10`。

---

## 5. 清理 / 撤销

```python
win(['net','use','E:','/delete','/y'])                      # 断开单个盘
win(['net','use','*','/delete','/y'])                       # 断开全部
win(['cmdkey','/delete:192.168.1.10'])                      # 删凭据
```
`/persistent:no` 挂载 = 重启即失效，适合临时用。

---

## 6. 批量备份：robocopy 才是正解

```bat
robocopy "C:\源目录" "E:\目标目录" /MIR /Z /R:2 /W:5 /XD 排除1 排除2 /NP /TEE /LOG:备份.log
```

| 开关 | 作用 |
|---|---|
| `/MIR` | 镜像同步 = **增量**，只传变化的（等价 `/E /PURGE`，会删目标端多余文件） |
| `/E` | 只补不删（更保守，首次备份建议先用它） |
| `/Z` | **断点续传**（大文件必开） |
| `/R:2 /W:5` | 重试 2 次、间隔 5 秒（默认 100 万次重试会挂死） |
| `/XD` | 排除目录（游戏目录、缓存目录） |
| `/XF` | 排除文件（`*.tmp`、`desktop.ini`） |
| `/NP /TEE /LOG:` | 不显示进度行、屏幕+文件双输出、落日志 |

**退出码是位掩码**：`0` 无变化 / `1` 有文件复制成功 / `>=8` 有失败 —— **别用 `if errorlevel 1` 判失败**，要用 `>= 8`。

**定时无人值守**：`schtasks /Create /SC DAILY /ST 03:00 /TN "NAS备份" /TR "robocopy ..."`

### ⚠️ 备份前必须做的一件事：排除游戏/缓存
Windows 的 `Documents` 里常常藏着一堆游戏目录（`Battlefield V`、`Overwatch`、`qq飞车`…），
动辄几十 GB，**重装就能下回来，备份纯属浪费**。先算体量再定范围，别闷头全传。

### 🔴 吞吐异常先算链路，别急着换工具（2026-10-03 实测）

**症状**：SMB 复制只有 8 MB/s，用户以为"自动化太慢"，想改手动拖。

**诊断顺序**（先证伪链路，再怀疑方法）：
1. **量本机无线链路**：`netsh wlan show interfaces` → 看「接收/传输速率」「信号」
   （本次：802.11ax / 1201 Mbps / 信号 77% —— 链路本身没问题）
2. **量真实吞吐**：`robocopy <大文件源> <NAS目录>` 计时，或传 30 秒测增量
3. **对照**：换参数再测一遍（下面第 4 条）
4. **算数**：`MB/s × 8 = Mbps`。
   - **8 MB/s ≈ 64 Mbps → 几乎肯定是 100BASE-TX 的实际上限**
     （百兆口理论 94 Mbps ≈ 11 MB/s，扣 SMB 开销后 8~9 MB/s）
     → 瓶颈在**对端网线/交换机口协商成了 100M**（线芯接触不良最常见），
       让用户去 NAS 后台看网络状态、换 CAT5e/6 线、换交换口
   - 若只有 1~3 MB/s → 才是 Wi-Fi 干扰 / 2.4GHz / 双跳
5. ⚠️ **别默认"手动拖更快"**。资源管理器拖拽是单线程，**通常比 robocopy /MT 更慢**。
   链路不行时，手动和自动一样慢。

**参数对吞吐的影响（同一文件实测）**：

| 参数 | 实测 | 结论 |
|---|---|---|
| `/MT:8 /Z` | 5.5 MB/s | ✗ **`/Z` 明显拖慢** |
| 无 `/Z` 无 `/MT` | 8.3 MB/s | 基准 |
| 无 `/Z` `/MT:16` | 7.9 MB/s | 与大文件场景几乎无差（`/MT` 是多小文件才划算） |

→ **长距离传输别用 `/Z`**。`/Z` 的价值是断点续传，但 `/E` 重跑本身就会跳过已完成文件，
   性价比不划算。真需要续传再开。

---

## 7. fnOS（飞牛）专属注意点

- **地址**：局域网 `http://<IP>:5666`（HTTPS 5667）；SMB 走标准 445
- **`net view \\<IP>` 一定报"拒绝访问"**——fnOS 默认不给匿名列举。**这不是故障**
- **共享 = 文件管理里建的那一层共享文件夹**，一层一个盘符；**无法把整机根目录挂成一个盘**
- 想要专用备份盘 → 在 NAS 后台新建共享（如 `PC-Backup`）并给账号读写权限；
  不想动后台就退一步：在已有共享里建子目录（`E:\PC-Backup`）
- 服务端无 SSH 也能干活（**SSH 常态关闭，不必开**）
- **只在局域网有效**：换到别的网络（学校/外网），映射盘会显示"已断开"。
  异地要访问 → 走 FN Connect / DDNS，或用「飞牛同步」客户端（纯 GUI，无 CLI）

---

## 8. 快速自检

- [ ] 用 Python 列表传参跑的，不是 Git Bash 直调？
- [ ] 挂载前清了 1219 残留会话？
- [ ] 盘符没撞用户现有盘？挂完 `os.listdir` 验证过？
- [ ] `/persistent:yes` + `cmdkey` 都配了（能扛重启）？
- [ ] 备份范围排除了游戏目录/缓存？算过体量？
- [ ] robocopy 用 `>=8` 判失败，不是 `errorlevel 1`？
