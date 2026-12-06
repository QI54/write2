/**
 * RealInk Personal Handwriting Extractor (1-Photo 48 High-Frequency Chars)
 *
 * - Generates a clean printable / traceable 8x6 grid sheet of the 48 highest-frequency Chinese characters
 *   (covers ~35-40% of all characters in typical Chinese essays/notes!)
 * - Extracts crisp white-on-transparent ink glyph canvases directly from a single smartphone photo
 * - Persists extracted glyphs to localStorage so the user's handwriting stays ready across reloads
 */

export const GRID_COLS = 8;
export const GRID_ROWS = 6;
// 48 highest-frequency Chinese characters in essays & study notes
export const SAMPLE_48_CHARS = Array.from(
  '的一是不了在人有我他这个们中来上大为和国地到以说时要就出会可也你对生能而子那得于着下自之年过发后作'
);

const STORAGE_KEY = 'realink_personal_glyphs_v1';

/**
 * Generate a printable 1600x1320 PNG sheet (8x6 boxes) with faint character guides in top-left of each cell
 */
export function downloadSamplingSheet() {
  const W = 1600;
  const H = 1360;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
  ctx.fillText('RealInk 个人笔迹 5 分钟极速采样表（48 个最高频汉字）', 80, 74);
  ctx.fillStyle = '#4b5563';
  ctx.font = '22px "Microsoft YaHei", sans-serif';
  ctx.fillText('用法：用 0.5mm 黑色中性笔在每个方格中央写对应的字（不要压到边框），写完后垂直拍一张清晰照片上传即可！', 80, 114);

  const marginX = 80;
  const topY = 150;
  const gridW = W - marginX * 2;
  const gridH = H - topY - 80;
  const cellW = gridW / GRID_COLS;
  const cellH = gridH / GRID_ROWS;

  // Draw outer alignment markers (4 dark squares at corners)
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 2;
  ctx.strokeRect(marginX, topY, gridW, gridH);

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const idx = r * GRID_COLS + col;
      const ch = SAMPLE_48_CHARS[idx];
      const x = marginX + col * cellW;
      const y = topY + r * cellH;

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cellW, cellH);

      // Subtle guide label in top-left corner (outside center writing box)
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
      ctx.fillText(ch, x + 10, y + 28);
    }
  }

  c.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'RealInk_48字极速采样表.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, 'image/png');
}

/**
 * Extract 48 character ink masks from a photographed/scanned grid image.
 * cropRect: { left, top, right, bottom } in normalized 0..1 coordinates
 * sensitivity: 15..85 (ink darkness threshold below local cell paper background)
 */
export function extractGlyphsFromPhoto(img, cropRect, sensitivity = 42) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = iw;
  work.height = ih;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  wctx.drawImage(img, 0, 0);

  const gx0 = cropRect.left * iw;
  const gy0 = cropRect.top * ih;
  const gw = (cropRect.right - cropRect.left) * iw;
  const gh = (cropRect.bottom - cropRect.top) * ih;
  const cellW = gw / GRID_COLS;
  const cellH = gh / GRID_ROWS;

  const glyphs = {};
  let extractedCount = 0;

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const ch = SAMPLE_48_CHARS[r * GRID_COLS + col];
      // Crop interior of each cell (skip border lines & top-left printed guide label)
      const cx0 = Math.round(gx0 + col * cellW + cellW * 0.14);
      const cy0 = Math.round(gy0 + r * cellH + cellH * 0.20);
      const cw = Math.max(8, Math.round(cellW * 0.76));
      const chH = Math.max(8, Math.round(cellH * 0.70));

      const imgData = wctx.getImageData(cx0, cy0, cw, chH);
      const px = imgData.data;

      // Estimate local cell paper brightness (85th percentile approximation via bright mean)
      let brightSum = 0;
      let brightCnt = 0;
      for (let i = 0; i < px.length; i += 16) {
        const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        if (lum > 110) {
          brightSum += lum;
          brightCnt++;
        }
      }
      const paperLum = brightCnt > 0 ? brightSum / brightCnt : 225;
      const thresh = paperLum - sensitivity;

      let minX = cw, minY = chH, maxX = -1, maxY = -1;
      let inkPixels = 0;

      for (let y = 0; y < chH; y++) {
        for (let x = 0; x < cw; x++) {
          const i = (y * cw + x) * 4;
          const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
          if (lum < thresh) {
            const strength = Math.min(255, Math.round(((thresh - lum) / Math.max(25, sensitivity * 1.1)) * 255 + 90));
            px[i] = 255;
            px[i + 1] = 255;
            px[i + 2] = 255;
            px[i + 3] = strength;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            inkPixels++;
          } else {
            px[i + 3] = 0;
          }
        }
      }

      // Keep valid non-empty glyph
      if (inkPixels > 18 && maxX > minX + 3 && maxY > minY + 3) {
        const tmp = document.createElement('canvas');
        tmp.width = cw;
        tmp.height = chH;
        tmp.getContext('2d').putImageData(imgData, 0, 0);

        const pad = 3;
        const bx = Math.max(0, minX - pad);
        const by = Math.max(0, minY - pad);
        const bw = Math.min(cw - bx, maxX - minX + 1 + pad * 2);
        const bh = Math.min(chH - by, maxY - minY + 1 + pad * 2);

        // Normalize into clean 128x128 white-ink glyph canvas
        const out = document.createElement('canvas');
        out.width = 128;
        out.height = 128;
        const octx = out.getContext('2d');
        const scale = Math.min(112 / bw, 112 / bh);
        const dw = bw * scale;
        const dh = bh * scale;
        octx.drawImage(tmp, bx, by, bw, bh, (128 - dw) / 2, (128 - dh) / 2, dw, dh);

        glyphs[ch] = out;
        extractedCount++;
      }
    }
  }

  return { glyphs, count: extractedCount };
}

/**
 * Save extracted glyphs to localStorage (as lightweight PNG data URLs)
 */
export function savePersonalGlyphs(glyphs) {
  try {
    const serialized = {};
    for (const [ch, canvas] of Object.entries(glyphs)) {
      serialized[ch] = canvas.toDataURL('image/png');
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
    return true;
  } catch (e) {
    console.warn('localStorage save failed:', e);
    return false;
  }
}

export async function loadPersonalGlyphs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const map = JSON.parse(raw);
    const glyphs = {};
    await Promise.all(
      Object.entries(map).map(
        ([ch, dataUrl]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              const c = document.createElement('canvas');
              c.width = img.width;
              c.height = img.height;
              c.getContext('2d').drawImage(img, 0, 0);
              glyphs[ch] = c;
              resolve();
            };
            img.onerror = resolve;
            img.src = dataUrl;
          })
      )
    );
    return glyphs;
  } catch {
    return {};
  }
}

export function clearPersonalGlyphs() {
  localStorage.removeItem(STORAGE_KEY);
}
