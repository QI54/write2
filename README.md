<div align="center">

# ✒️ RealInk — Photo-Realistic Handwritten Document Synthesizer

**Turn digital text & LaTeX math into photo-realistic handwritten pages on any real-world paper photo — 100% in your browser, zero installation, mobile & desktop ready.**

[![Live Demo (GitHub Pages)](https://img.shields.io/badge/🌐_Live_Demo-GitHub_Pages-2563EB?style=for-the-badge)](https://crh2007530.github.io/RealInk/)
[![CN Fast Mirror](https://img.shields.io/badge/⚡_国内直连体验-8.137.101.90%2Fink-10B981?style=for-the-badge)](http://8.137.101.90/ink/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

<br/>

![RealInk Studio Live Preview](docs/studio-preview.jpg)

</div>

---

## ✨ Why RealInk?

Unlike traditional flat white-background handwriting generators that look obviously synthetic at a glance, **RealInk** renders directly onto **real smartphone photos of blank paper** with physics-inspired ink synthesis:

- **📐 Interactive 4-Corner Perspective Calibration (`8-DOF Homography`)**: Upload any photo of blank paper and drag 4 corner handles (or click **Auto-Detect Paper**) so ink aligns naturally along real ruled lines and gentle paper curvature.
- **✍️ Plotter-Style Multi-Font Mixing (`🔀 混合字体`)**: Mix 2–3 similar handwriting fonts per character so repeated characters (`的`, `一`, `是`) never look like copy-pasted glyphs.
- **📸 1-Photo Personal Handwriting Extractor (`📸 拍我的字`)**: No need to build a 3,000-char `.ttf`! Write just the **48 highest-frequency Chinese characters** (~40% text coverage), snap 1 photo, and RealInk extracts your real ink strokes locally in the browser.
- **🧮 Native Handwritten LaTeX Math & Diagram Blending**: Paste answers directly from Doubao / ChatGPT / DeepSeek (`\(...\)`, `\[...\]`, `$...$`, `$$...$$`, `\frac`, `\sqrt`, `\int`, Greek symbols, `\underline`) — rendered natively in your active handwriting font. Upload white-background circuit/waveform sketches and blend them as real ink.
- **✨ Hyper-Realistic Ink Physics**: Per-character Gaussian variations, authentic 2-stroke mistake cross-outs, multiply light/shadow compositing, lens softness, and multi-page photo-turn variations.
- **📄 100% Client-Side Privacy & Multi-Page PDF Export**: Zero backend, zero sign-up. Supports `.txt`, `.md`, `.docx` import, 12 lazy-loaded open-source fonts + custom `.ttf/.otf` drop, and instant multi-page high-res **PDF / JPG** export on both Desktop & Mobile.

---

## 🚀 Quick Start (Self-Host or Local)

Zero build step required — pure HTML5 / ES Modules / Canvas:

```bash
git clone https://github.com/crh2007530/RealInk.git
cd RealInk
python -m http.server 8765
# Open http://127.0.0.1:8765
```

Or deploy directly to **GitHub Pages / Cloudflare Pages / Vercel / Nginx** with zero configuration.

---

## ⚠️ Disclaimer

RealInk is built for creative handwritten typography, personalized letters/greeting cards, aesthetic study notes, and generating photo-realistic synthetic datasets for OCR research. Please use responsibly and comply with academic integrity policies.

## 📄 License

MIT License
