# HLTV Top 20 Card Generator (2025 / 2026)

在线体验（GitHub Pages）：https://notactir.github.io/hltv-top20-generator/

一款纯前端、零构建依赖的 **HLTV Top 20 风格数据卡片生成器**，支持制作 CS2 选手 Top 20 卡片或任意二次元/自定义角色数据卡片，最高支持 **4K 无损 PNG（`4320 × 5040`）** 导出。

## 功能特性

- **内置 HLTV Top 1–10 数据预设**：
  - HLTV 2026 TOP 1 默认黑金模板 & DONK 2026 冰蓝示例
  - HLTV Top 20 of 2025 **#2–#10** 数据预设（donk、ropz、m0NESY、sh1ro、molodoy、flameZ、frozen、KSCERATO、Spinx）
- **全模块实时可视化编辑**：
  - **基础 & 主题**：选手 ID、姓名、年龄、战队/阵营、国旗/Emoji、排名角标、品牌与底部年份、6 套主题配色及自定义取色器
  - **图片素材**：在界面直接上传任意立绘/选手照（支持画布**拖拽位移 / `Shift + 滚轮` 缩放**，默认位于数据面板底层，永不遮挡文字）、自定义全局背景图（模糊/亮度调节）、顶部战队/阵营 Logo 水印及右上角署名水印
  - **奖项 & 荣誉**：`MVP AWARDS`、`EVP AWARDS`、`NOTABLE TEAM ACHIEVEMENTS`（1ST / 2ND / 3RD）
  - **个人数据**：动态增删指标条、调整百分比、金色高亮开关（如 `RATING`）、自定义 `AVERAGE` 基准线位置
  - **Notable Stats**：左右双栏自由编辑
- **无损导出与配置复用**：
  - 支持 `1x (1080×1260)`、`2x (2160×2520)`、`3x (3240×3780)`、`4x 4K 无损 (4320×5040)` PNG 导出
  - 支持 JSON 配置文件导入/导出与浏览器本地自动保存

## 快速开始

### 一键启动（最简单）

- **macOS**：直接双击项目根目录的 `启动生成器.command`，会自动启动本地服务并在浏览器打开页面（关闭终端窗口即停止）。
- **Windows**：直接双击项目根目录的 `start.bat`，会自动启动本地服务并在浏览器打开页面。

### 命令行手动启动

也可以在项目根目录手动运行：

```bash
python3 -m http.server 8765
```

然后在浏览器访问 `http://localhost:8765/`，在左侧 **「图片素材」** 上传你自己的立绘/选手照、背景图或队标即可开始制作。

### 部署到 GitHub Pages

本项目为纯静态 HTML / CSS / JavaScript，无需构建步骤：

1. 进入仓库 **Settings → Pages**
2. Source 选择 `Deploy from a branch`，Branch 选择 `main`（根目录 `/`），保存即可在线访问

## 目录结构

```text
.
├── index.html          # 生成器主页面
├── styles.css          # 暗黑电竞风格界面样式
├── renderer.js         # 高清 Canvas 渲染引擎（支持最高 4x 4K 输出）
├── presets.js          # HLTV Top 1–10 数据预设与配色主题
├── app.js              # 表单联动、画布交互、JSON/PNG 导入导出
├── .gitignore          # 忽略本地图片素材与系统临时文件
└── README.md           # 项目说明
```

## 声明

- 卡片排版致敬 [HLTV.org](https://www.hltv.org/) Top 20 Players of the Year 视觉设计，仅用于个人学习与二创娱乐。
- 为避免版权问题，本仓库**不包含**任何选手照片、角色立绘、战队 Logo 或背景图片素材，请通过页面上传本地素材使用。
