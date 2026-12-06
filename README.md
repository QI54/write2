<div align="center">

# ✒️ RealInk

**Pure Client-Side Photorealistic Handwriting & Engineering Math Synthesizer**  
**纯前端实拍级手写文档与工科公式物理合成引擎（零后端 / 打开即用）**

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Try_Now_in_Browser-2563eb?style=for-the-badge)](https://crh2007530.github.io/RealInk/)
[![Zero Dependencies](https://img.shields.io/badge/Zero_Dependencies-Pure_HTML5_Canvas-10b981?style=for-the-badge)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge)](./LICENSE)

<br/>

<img src="./public/hero-showcase.jpg" alt="RealInk Showcase" width="96%"/>

<br/>

**[🌐 Online Demo (GitHub Pages)](https://crh2007530.github.io/RealInk/) · [🇨🇳 国内加速预览](http://8.137.101.90/ink/) · [📖 中文说明](#-中文简介)**

</div>

---

## ✨ Why RealInk?

Most handwriting generators render uniform text onto flat white PNGs—making them look obviously computer-generated. **RealInk** runs **100% locally in your browser** (zero server uploads, zero build step, zero npm dependencies) and simulates real smartphone-photographed notebook pages:

- **📐 8-DOF Perspective Homography**: Upload *any* real photo of blank ruled paper, drag the 4 corner handles (or click **Auto-Detect Paper**), and ink warps seamlessly onto the exact perspective plane & ruled lines at **2K HD supersampling (`1534×2048`)**.
- **🧮 Full Engineering LaTeX Math Engine (Pure Canvas)**:
  - Native 2D handwritten **matrices & determinants** (`pmatrix`, `bmatrix`, `vmatrix`, `Bmatrix`), curly-brace **piecewise functions** (`cases`), stacked **limits / sums / products** (`\lim`, `\sum`, `\prod`), definite & **closed contour integrals** (`\int`, `\iint`, `\oint`).
  - Hand-drawn **vector arrows** (`\vec`), time derivatives (`\dot`, `\ddot`), unit hats (`\hat`), partial derivatives (`\partial`), gradients (`\nabla`), phasor angles (`\angle`), Ohms (`\Omega`), and hand-drawn **`\boxed{...}`** answer frames.
  - **Paste directly from ChatGPT / DeepSeek / Doubao**: automatically recognizes bare LaTeX without `$` delimiters and mixed CJK + math lines.
- **🔀 Plotter-Style Multi-Font Mixing & 26 Built-in Fonts**:
  - 14 natural Chinese handwriting fonts (`ChenYuluoyan 2.0`, `JasonHandwriting 1–5`, `LongCang`, `NaikaiFont`, `Bole`, `KleeOne`, etc.) + 12 casual English/math handwriting fonts (`Caveat`, `Kalam`, `NothingYouCouldDo`, `BadScript`, `ReenieBeanie`, etc.).
  - Supports **custom `.ttf / .otf` upload** and **1-Photo Personal Handwriting Extraction** (write 48 high-frequency characters on a sheet, snap 1 photo, and blend your own real handwriting into generated pages).
- **🔬 Physically-Inspired Ink & Human Cadence**:
  - Human wrist-reset baseline cadence, per-word kerning rhythm, organic slant & ink-flow variation, natural mistake cross-outs (slash, scribble & circular blot), multiply paper-fiber absorption, and multi-page camera micro-variation.
- **📄 One-Click Multi-Page PDF & 2K JPG Export** (pure JS, mobile & desktop responsive).

---

## 🚀 Quick Start

No Node.js, no Python backend, no build step required:

1. **Try Online**: Open **[https://crh2007530.github.io/RealInk/](https://crh2007530.github.io/RealInk/)** directly on desktop or mobile.
2. **Run Locally**:
   ```bash
   git clone https://github.com/crh2007530/RealInk.git
   cd RealInk
   python -m http.server 8765
   # Open http://127.0.0.1:8765/
   ```

---

## 📖 中文简介

**RealInk** 是一个完全运行在浏览器本地的**实拍级手写笔记与工科公式排版工具**（纯 HTML5 Canvas + 原生 ES Modules，无需安装、无后端、数据不上传服务器）：

- **实拍纸张透视贴合**：内置实拍信纸/本子/稿纸底图，支持上传你自己的空白纸照片，8 自由度单应透视变换 + **2K 超清输出**，字脚精准贴合横线。
- **全工科手写公式引擎**：原生支持高数极限/定积分/闭合环路积分、分段函数大括号、线代二维矩阵与行列式、大学物理向量箭头/时间导数/偏导梯度、电路相量与 `\boxed` 手绘答案框；**直接复制豆包 / DeepSeek / ChatGPT 解题内容即可自动识别裸 LaTeX 公式**。
- **26 款自然手写字库 + 写字机多字库混排**：内置辰宇落雁体 2.0、清松手写 1~5 号、龙藏体、内海手写体等 14 款中文字库 + 12 款随性英文/公式字库，支持上传自定义 `.ttf/.otf` 与「📸 拍我的字」个人高频字提取。
- **支持插入白底工科电路图/波形图**（自动去白底提墨迹并透视融合进纸面）与**纯前端多页 PDF / 批量 JPG 导出**。

---

## ⭐ Star History & Contributing

If RealInk saved you time or inspired your own Canvas / graphics project, please consider giving it a **⭐ Star**! Issues and PRs for new math symbols, paper templates, or open-source handwriting fonts are always welcome.
