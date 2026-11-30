# HLTV Top 20 Card Generator (2025 / 2026)

一款纯前端、零构建依赖的 **HLTV Top 20 风格数据卡片生成器**，支持制作 CS2 选手 Top 20 卡片或二次元角色（内置《明日方舟：终末地》立绘与阵营徽章）二创卡片，最高支持 **4K 无损 PNG（`4320 × 5040`）** 导出。

## 功能特性

- **内置 HLTV Top 1–10 预设**：
  - HLTV 2026 TOP 1 默认黑金模板 & DONK 2026 冰蓝示例
  - HLTV Top 20 of 2025 **#2–#10** 真实数据预设（donk、ropz、m0NESY、sh1ro、molodoy、flameZ、frozen、KSCERATO、Spinx）
- **全模块实时可视化编辑**：
  - **基础 & 主题**：选手 ID、姓名、年龄、战队/阵营、国旗/Emoji、排名角标、品牌与底部年份、6 套主题配色及自定义取色器
  - **图片素材**：立绘/选手照上传与画布**拖拽位移 / `Shift + 滚轮` 缩放**（默认位于数据面板底层，永不遮挡文字）、全局背景图（模糊/亮度调节）、顶部战队/阵营水印、右上角署名水印
  - **奖项 & 荣誉**：`MVP AWARDS`、`EVP AWARDS`、`NOTABLE TEAM ACHIEVEMENTS`（1ST / 2ND / 3RD）
  - **个人数据**：动态增删指标条、调整百分比、金色高亮开关（如 `RATING`）、自定义 `AVERAGE` 基准线位置
  - **Notable Stats**：左右双栏自由编辑
- **自定义图片素材**：
  - 支持在界面直接上传任意透明 PNG 立绘 / 选手照片、自定义全局背景图与战队/阵营 Logo（本仓库不含版权图片素材，`assets/` 已通过 `.gitignore` 排除，你也可以在本地放入对应目录使用）。
- **无损导出与配置复用**：
  - 支持 `1x (1080×1260)`、`2x (2160×2520)`、`3x (3240×3780)`、`4x 4K 无损 (4320×5040)` PNG 导出
  - 支持 JSON 配置文件导入/导出与浏览器本地自动保存

## 快速开始

### 本地运行（推荐）

在项目根目录启动任意静态 HTTP 服务即可（避免浏览器本地 `file://` 跨源限制影响 Canvas 导出）：

```bash
python3 -m http.server 8765
```

然后在浏览器访问 `http://localhost:8765/`。

### 部署到 GitHub Pages

本项目为纯静态 HTML / CSS / JavaScript，无需构建步骤：

1. 将代码推送到 GitHub 仓库
2. 进入仓库 **Settings → Pages**
3. Source 选择 `Deploy from a branch`，Branch 选择 `main`（根目录 `/`），保存即可在线访问

## 目录结构

```text
.
├── index.html          # 生成器主页面
├── styles.css          # 暗黑电竞风格界面样式
├── renderer.js         # 高清 Canvas 渲染引擎（支持最高 4x 4K 输出）
├── presets.js          # HLTV Top 1–10 预设、主题与内置素材索引
├── app.js              # 表单联动、画布交互、JSON/PNG 导入导出
└── assets/
    ├── backgrounds/    # 电竞场馆背景图
    ├── factions/       # 明日方舟：终末地阵营 SVG 徽章
    ├── portraits/      # 明日方舟：终末地透明 PNG 立绘
    ├── teams/          # CS2 战队官方 SVG 队标
    └── x_hd/           # X 平台高清官方原画与二创插画
```

## 素材致谢与声明

- **设计风格**：卡片排版致敬 [HLTV.org](https://www.hltv.org/) Top 20 Players of the Year 视觉设计，仅用于个人学习与二创娱乐。
- **CS2 战队图标**：提取自公开 CS2 赛事矢量资源（`Juknum/counter-strike-icons`），版权归各自战队及 Valve 所有。
- **《明日方舟：终末地》素材**：官方角色立绘与宣传原画版权归鹰角网络（Hypergryph / Gryphline）所有；阵营徽章为参考游戏世界观绘制的矢量 SVG。
- **二创插画署名（`assets/x_hd/`）**：
  - `@yukinik4` — Laevatain & Rossi
  - `@lucadark_art` — Rossi
  - `@nhimuchan` — Rossi
  - `@QUASARCAKE` — Rossi
  - `@re0nnn` — Rossi & Endministrator
  - `@_yuelight` — Operator Portrait
  - 如需公开传播包含二创插画的成品图，请务必保留原作者署名；如版权方或画师不希望收录，请联系移除。
