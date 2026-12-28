# 铁翼苍穹 · IRON WINGS

> 仓库地址：https://github.com/FQM-0/culiu-Zaizai

## 项目简介

《铁翼苍穹 · IRON WINGS》是一款基于 **Three.js + Flask** 的 3D 街机空战网页游戏。玩家驾驶现代战机，在海洋与岛屿上空与敌机编队交战，通过击落敌机获取金币、解锁新战机与涂装、升级机炮/导弹/装甲/引擎/机动，逐关推进 100 个关卡。

项目特点：

- **Three.js 3D 画面**：战机模型、海面与岛屿、云层、爆炸粒子、追尾镜头均由代码程序化构建，离线可玩（本地 `three.min.js`）
- **完整成长系统**：12 架战机、7 种涂装、5 条改装线、消耗补给、双模式僚机与本地双人
- **Flask 账号与存档服务**：注册登录、云端存档、会话鉴权，部署适配 deploy-kit-v1（`DATA_DIR`、`/healthz`、`gunicorn app:app`）

## 主要功能

### 机库（主菜单）

- **12 架战机**：F-16、MiG-29、F/A-18、阵风、台风（初始解锁）+ Su-27、F-15、F-14、F-35、Su-57、F-22、歼-20（金币解锁），速度 / 机动 / 装甲 / 火力 / 导弹挂载各有差异，模型按单/双垂尾与鸭翼自动变化
- **7 种涂装**：经典灰、隐身黑、海军蓝、沙漠黄、假想敌绿、铬银、彩虹（动态变色；部分需金币解锁）
- **5 条改装线**：机炮、导弹、装甲、引擎、机动，每条 Lv.1–5
- **补给道具**：备用机（被击落后自动满血复活，最多 3 次）、近战飞刃（战斗中按 Q 秒杀范围内最近敌机，最多 3 把）
- **三种作战模式**
  - 单机：独自迎敌
  - 僚机：可选 0–2 架已拥有战机作为 AI 僚机自动编队开火
  - 双人：本地 2P 同屏，P1 键鼠 + P2 键盘协同

### 战斗玩法

- **操作**：机炮、锁定跟踪导弹（带溅射伤害与自动回充）、加力加速、飞刃、备用机
- **敌人 AI**：追踪、转向、瞄准射击、撞机；每 5 关出现精英敌机（高血量/高奖励）
- **关卡**：共 100 关，敌机数量、血量、速度、开火频率随关卡递增；通关获得击落奖励 + 通关奖励，失败可重试
- **HUD 与反馈**：血条、弹药/道具/速度/高度、击落进度、计时、准星、受击闪红、震屏、爆炸特效、WebAudio 合成音效
- **三个彩蛋**
  1. 主菜单输入 Konami 指令（↑↑↓↓←→←→BA）：金币 +1000 并解锁彩虹涂装
  2. 点击机库里的橡皮鸭：金币 +500
  3. 通关第 10 关后 UFO 造访机库：金币 +2000

### 账号与存档

- 支持注册 / 登录 / 登出（Flask session）以及「游客试玩」（本地 `localStorage` 存档）
- 存档字段：`coins`、`progress`、`cleared`、`selectedJet`、`jets`、`upgrades`、`skin`、`skins`、`muted`、`totalKills`、`mode`、`wingmen`、`reserves`、`knife`、`eggs`
- 购买、改装、模式切换、关卡结算自动同步服务端；服务端对存档做类型与范围清洗

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | 原生 HTML / CSS / JavaScript 单页应用、Three.js（全局构建，本地 `three.min.js`）、Web Audio API、localStorage |
| 后端 | Python 3、Flask 3、Werkzeug 密码哈希（PBKDF2-SHA256）、线程锁 + 原子替换写 JSON |
| 部署 | gunicorn（`gunicorn app:app`）、`requirements.txt`、`check.py` 自检 |

## 项目架构

```
Fighter jet./
├─ app.py                 # Flask 入口：页面、/healthz、账号与存档 API、静态资源托管
├─ requirements.txt       # flask==3.1.3 / gunicorn==23.0.0
├─ .gitignore             # 忽略 data/、__pycache__ 等
├─ check.py               # deploy-kit-v1 部署自检脚本
├─ templates/
│  └─ index.html          # SPA 骨架：画布 + 启动/登录/机库/HUD/暂停/结算 DOM
├─ static/
│  ├─ script.js           # 全部游戏逻辑（配置数据、Three.js 场景、战斗、音效、UI、存档同步）
│  ├─ style.css           # 界面与 HUD 样式
│  └─ three.min.js        # Three.js（本地，无需联网）
└─ data/                  # 运行时自动创建（已 gitignore，不提交）
   └─ users.json          # 注册账号与存档（PBKDF2 哈希密码）
```

### 前端结构（`static/script.js`）

1. **配置数据**：`JETS`（12 架战机属性/模型标志）、`SKINS`（7 种涂装）、`UPGRADES`（改装曲线）、`SUPPLIES`、关卡配置 `levelConfig()` 与关卡名
2. **网络与存档**：`Net` 封装 `/api/*` 请求、`mergeSave()` 存档合并清洗、`pushSave()` 防抖同步（游客写 localStorage）
3. **音效**：`Sound` 使用 WebAudio 振荡器/噪声程序化合成开火、导弹、爆炸、受击、购买、彩蛋等音效
4. **3D 公共层**：渲染器、共享几何体/材质、`buildJetModel()` 程序化战机建模（机身/机翼/鸭翼/垂尾/尾焰/航行灯）
5. **机库场景**：旋转展台、灯光、拖拽旋转、橡皮鸭/UFO 彩蛋与射线点击
6. **战斗引擎**：玩家（单/双人）、AI 僚机、敌机 AI、子弹、跟踪导弹、爆炸特效、云层循环、追尾/结算镜头、HUD 更新与胜负结算
7. **界面逻辑**：登录注册、机库面板（战机/涂装/改装/补给）、模式与关卡、暂停、结算、Toast、Konami 彩蛋检测

### 后端结构（`app.py`）

- **配置**：`DATA_DIR`（默认项目下 `data/`）、`USERS_FILE = DATA_DIR/users.json`、首次启动可从根目录旧 `users.json` 迁移
- **数据访问**：`load_users()` / `save_users()`（线程锁 + 唯一临时文件 `os.replace` 原子写）
- **校验**：`sanitize_save()` 对金币、进度、战机、涂装、僚机、改装等级、彩蛋等逐项清洗与范围限制
- **鉴权**：Flask session cookie；密码 `generate_password_hash(..., method='pbkdf2:sha256')`

### API 一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 游戏主页面（`templates/index.html`） |
| GET | `/healthz` | 健康检查，返回 `ok` |
| GET | `/api/me` | 当前登录状态与存档（未登录返回 `authenticated: false`） |
| POST | `/api/register` | 注册 `{callsign, password}`，代号 2–16 位中英文/数字/下划线/短横线，密码 4–32 位 |
| POST | `/api/login` | 登录 `{callsign, password}` |
| POST | `/api/logout` | 登出 |
| POST | `/api/save` | 保存存档 `{save: {...}}`（需登录，服务端清洗后写入） |

### 操作说明

| 玩家 | 操作 |
| --- | --- |
| P1 | 鼠标 / WASD 操纵，左键 / 空格 机炮，右键 / F 导弹，Shift 加力，Q 飞刃，Esc 暂停 |
| P2（双人模式） | 方向键 机动，Enter 机炮，右 Shift 加力，`/` 导弹 |

## 环境变量

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `DATA_DIR` | 运行数据目录（`users.json`） | 项目下 `data/` |
| `IRON_WINGS_SECRET` | Flask session 签名密钥（公网部署请设置为随机长字符串） | 代码内开发默认值 |

## 本地运行

```powershell
pip install -r requirements.txt
$env:IRON_WINGS_SECRET = "请换成随机长字符串"   # 可选，生产建议设置
python -m flask --app app run --port 8123
# 打开 http://127.0.0.1:8123/
```

> 注意：项目文件夹在 Windows 上名称末尾带一个点（`Fighter jet.`），命令行进入时可用 `cd "Fighter jet."` 或通过资源管理器打开；Flask 命令中的 `--app app` 不受影响。

## 部署

```bash
pip install -r requirements.txt
export IRON_WINGS_SECRET="随机长字符串"
gunicorn app:app
```

提交前可运行 `python check.py` 检查是否符合 deploy-kit-v1 规范。

## 备注

- 仓库中不提交 `data/` 与 `users.json`；首次线上启动为空账号库，用户重新注册即可。
- 游戏内 3D 场景、战机与音效全部由代码程序化生成，无外部美术资源依赖，断网环境可运行。
