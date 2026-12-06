import {
  CANVAS_W,
  CANVAS_H,
  layoutDocument,
  renderHandwrittenPage,
  extractDiagramInkCanvas,
  solveHomography,
  mapPoint,
} from './engine.js?v=1.3.1';
import { exportCanvasesToPdf } from './pdfExport.js';
import {
  GRID_COLS,
  GRID_ROWS,
  SAMPLE_48_CHARS,
  downloadSamplingSheet,
  extractGlyphsFromPhoto,
  savePersonalGlyphs,
  loadPersonalGlyphs,
  clearPersonalGlyphs,
} from './personalFont.js';

// Built-in open-source handwriting fonts (lazy-loaded on click for instant page open!)
const BUILTIN_FONTS = [
  { id: 'LongCang', name: '榫欒棌浣?(Long Cang)', tag: '鑷劧纭瑪 路 鎺ㄨ崘', file: './public/fonts/LongCang-Regular.ttf', sample: '璧板ソ鎴戜滑杩欎竴浠ｄ汉鐨勯暱寰佽矾 2026', loaded: false },
  { id: 'BoleHandwriting', name: '浼箰鎵嬪啓浣?(Bole)', tag: '涓€х瑪鎵嬪啓 路 寮烘帹', file: './public/fonts/Bole-Handwriting.ttf', sample: '灏戝勾鏄撹€佸闅炬垚锛屼竴瀵稿厜闃翠笉鍙交', loaded: false },
  { id: 'KleeOne', name: '鍏嬭幈纭瑪 (Klee One)', tag: '瀛﹂湼纭瑪鎵嬪啓', file: './public/fonts/KleeOne-Regular.ttf', sample: '鑷姩鎺у埗鍘熺悊涓庣數璺垎鏋愪綔涓?123', loaded: false },
  { id: 'LXGWWenKai', name: '闇為箿鏂囨シ (LXGW WenKai)', tag: '娓呯宸ユ暣', file: './public/fonts/LXGWWenKai-Regular.ttf', sample: '娓呴寰愭潵锛屾按娉笉鍏达紝瀛楄抗娓呯', loaded: false },
  { id: 'ZhiMangXing', name: '鑺濋夯琛屼功 (Zhi Mang Xing)', tag: '娼囨磼琛屼功', file: './public/fonts/ZhiMangXing-Regular.ttf', sample: '钀介湠涓庡楣滈綈椋烇紝绉嬫按鍏遍暱澶╀竴鑹?, loaded: false },
  { id: 'MaShanZheng', name: '椹杽鏀挎シ涔?(Ma Shan Zheng)', tag: '澶ф皵绗旈攱', file: './public/fonts/MaShanZheng-Regular.ttf', sample: '鍗冮噷涔嬭锛屽浜庤冻涓嬶紝鍘氱Н钖勫彂', loaded: false },
  { id: 'LiuJianMaoCao', name: '娴佹睙姣涜崏 (Liu Jian Mao Cao)', tag: '鐙傛斁鑽変功', file: './public/fonts/LiuJianMaoCao-Regular.ttf', sample: '椋炴祦鐩翠笅涓夊崈灏猴紝鐤戞槸閾舵渤钀戒節澶?, loaded: false },
  { id: 'Caveat', name: 'Caveat', tag: 'English 路 Natural', file: './public/fonts/Caveat-Regular.ttf', sample: 'The quick brown fox jumps over 123', loaded: false },
  { id: 'Kalam', name: 'Kalam', tag: 'English 路 Ballpoint', file: './public/fonts/Kalam-Regular.ttf', sample: 'Handwritten study notes & Physics lab', loaded: false },
  { id: 'PatrickHand', name: 'Patrick Hand', tag: 'English 路 Neat', file: './public/fonts/PatrickHand-Regular.ttf', sample: 'Clean student notebook handwriting', loaded: false },
  { id: 'IndieFlower', name: 'Indie Flower', tag: 'English 路 Casual', file: './public/fonts/IndieFlower-Regular.ttf', sample: 'Dear friend, writing you a real letter', loaded: false },
  { id: 'HomemadeApple', name: 'Homemade Apple', tag: 'English 路 Cursive', file: './public/fonts/HomemadeApple-Regular.ttf', sample: 'Yours sincerely, RealInk Studio', loaded: false },
];

const BUILTIN_TEMPLATES = [
  {
    id: 'generic-letter',
    name: '閫氱敤瀹炴媿淇＄焊',
    src: './public/templates/generic-letter.jpg',
    rows: 20,
    arch: 11,
    baselineShift: -9,
    fontSize: 96,
    corners: [
      [154, 204],
      [624, 136],
      [719, 830],
      [130, 837],
    ],
    pageNumAnchor: [634, 852],
  },
  {
    id: 'desk-notebook',
    name: '鏆栧厜鏈ㄦ鏈瓙',
    src: './public/templates/desk-notebook.jpg',
    rows: 22,
    arch: 5,
    baselineShift: -10,
    fontSize: 88,
    corners: [
      [164, 224],
      [840, 240],
      [874, 1110],
      [144, 1094],
    ],
    pageNumAnchor: null,
  },
  {
    id: 'green-manuscript',
    name: '缁胯壊妯嚎绋跨焊',
    src: './public/templates/green-manuscript.jpg',
    rows: 20,
    arch: 4,
    baselineShift: -12,
    fontSize: 94,
    corners: [
      [148, 202],
      [818, 190],
      [834, 1112],
      [132, 1102],
    ],
    pageNumAnchor: null,
  },
];

const SAMPLE_ENG = `鑷姩鎺у埗鍘熺悊涓庣數璺垎鏋愪綔涓?
鈥斺€旈鍩熺ǔ瀹氳搴︿笌 RC 浣庨€氭护娉㈣绠?

涓€銆佸鏁扮浉棰戠壒鎬т笌绋冲畾瑁曞害姹傝В锛?
宸茬煡绯荤粺寮€鐜紶閫掑嚱鏁板搴旂殑瀵规暟鐩搁鏇茬嚎鏂圭▼涓猴細
$$\\varphi(\\omega) = -90^\\circ + \\arctan(0.2\\omega) - \\arctan(\\omega) - \\arctan(0.05\\omega)$$
褰?$\\omega \\to 0^+$ 鏃?$\\varphi(0^+) = -90^\\circ$锛屽綋 $\\omega \\to \\infty$ 鏃?$\\varphi(\\infty) = -180^\\circ$銆?

浜屻€佺浉瑙掕搴?$\\gamma$ 璁＄畻锛?
鐢卞箙棰戠┛瓒婃潯浠?$0 = 6.02 - 20\\lg\\left(\\frac{\\omega_c}{5}\\right)$锛岃В寰楀壀鍒囬鐜?$\\omega_c \\approx 10\\text{ rad/s}$銆?
灏?$\\omega_c = 10$ 浠ｅ叆鐩搁琛ㄨ揪寮忓彲寰楋細
$$\\varphi(10) = -90^\\circ + \\arctan 2 - \\arctan 10 - \\arctan 0.5 \\approx -137.42^\\circ$$
鏁呯浉瑙掕搴?$\\underline{\\gamma = 180^\\circ + \\varphi(\\omega_c) \\approx 42.6^\\circ}$锛屽箙鍊艰搴?$\\underline{h = \\infty\\text{ dB}}$锛岀郴缁熺ǔ瀹氥€?

涓夈€佷竴闃?RC 浣庨€氭护娉㈠櫒鎴棰戠巼涓庝紶閫掑嚱鏁帮細
鍙?$R = 1\\text{ k}\\Omega$锛?C = 100\\text{ nF}$锛屽叾骞呴澧炵泭涓庢埅姝㈤鐜囦负锛?
$$|H(j\\omega)| = \\frac{1}{\\sqrt{1 + (\\omega RC)^2}}, \\quad f_c = \\frac{1}{2\\pi RC} \\approx 1.59\\text{ kHz}$$`;

const SAMPLE_CN = `璧板ソ鎴戜滑杩欎竴浠ｄ汉鐨勯暱寰佽矾
鈥斺€旂邯蹇电孩鍐涢暱寰佽儨鍒?0鍛ㄥ勾瀛︿範蹇冨緱

杩欏鏈熼┈鍏嬫€濅富涔夊熀鏈師鐞嗚涓婏紝鑰佸笀璁插埌闀垮緛杩欐鍘嗗彶锛岄厤鍚堢邯褰曠墖閲岀殑鐢婚潰锛屾垜鎵嶇湡姝ｆ妸璇炬湰涓婄殑鈥滀袱涓囦簲鍗冮噷鈥濅粠涓€涓共宸村反鐨勬暟瀛楋紝鍙樻垚浜嗕竴娈佃兘璁╀汉鎻績鐨勫線浜嬨€備粖骞存槸绾㈠啗闀垮緛鑳滃埄90鍛ㄥ勾锛?936骞?0鏈堢孩鍐涗笁澶т富鍔涘湪鐢樿們浼氬畞浼氬笀锛屽埌浠婂ぉ姝ｅソ涔濆崄骞淬€傛椂闂磋繃鍘昏繖涔堜箙锛屽綋骞寸殑闆北鑽夊湴鏃╁氨琚悗鏉ヤ汉璧版垚浜嗚矾锛屼絾闀垮緛鐣欎笅鏉ョ殑閭ｈ偂鍔插ご锛岀洿鍒颁粖澶╄繕鍦ㄥ奖鍝嶇潃鎴戜滑銆傚€熺潃杩欐瀹炶返浣滀笟锛屾垜閲嶆柊缈讳簡涓€浜涘彶鏂欙紝涔熷鐓ц嚜宸辫繖澶у崐骞寸殑澶у鐢熸椿鎯充簡鎯筹紝涓嬮潰璋堝嚑鐐规瘮杈冨疄鍦ㄧ殑浣撲細銆?

闀垮緛骞朵笉鏄竴寮€濮嬪氨琚О浣滀紵澶у．涓剧殑锛屽嚭鍙戞椂鏇村鏄杩繘琛岀殑鎴樼暐杞Щ銆傛箻姹熸垬褰逛箣鍚庯紝闃熶紞浠庡叓涓囧浜洪攼鍑忓埌涓変竾锛屽悗闈㈣繕瑕佺炕闆北銆佽繃鑽夊湴锛岀己琛ｅ皯椋燂紝鍓嶆湁鍫垫埅銆佸悗鏈夎拷鍏点€傛垜鍗拌薄鏈€娣辩殑鏄繃鑽夊湴閭ｄ竴娈碉紝鑴氫笅鏄湅涓嶈搴曠殑娌兼辰锛屽ぉ涓婃槸闆ㄩ洩浜ゅ姞锛岀伯椋熷悆瀹屼簡灏辩叜鐨甫銆佹寲閲庤彍锛屽緢澶氭垬澹€掍笅涔嬪悗杩炲悕瀛楅兘娌℃湁鐣欎笅鏉ャ€傚氨鏄湪杩欐牱鐨勬潯浠朵笅锛岀孩鍐涗笉浣嗘病鏈夋暎鎺夛紝鍙嶈€屼竴璺蛋鍒颁簡闄曞寳銆傝繖閲岄潰鏈€鏍规湰鐨勬敮鎾戯紝鏄闈╁懡鍓嶉€斿缁堜笉鍔ㄦ憞鐨勪俊蹇点€俙;

const SAMPLE_EN = `Notes on Photorealistic Ink Synthesis
-- RealInk Studio Demo

When we write by hand on real paper, no two characters ever look identical. Every stroke carries tiny variations in pen pressure, slant angle, baseline wave, and occasional cross-outs when our thoughts move faster than our fingers.

Even mathematical formulas like $E = mc^2$ or $\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}$ render natively in your active handwriting font and merge directly into the photographed paper grain and shadows.`;

const state = {
  fonts: BUILTIN_FONTS.map((f) => ({ ...f })),
  activeFontId: 'LongCang',
  templates: [...BUILTIN_TEMPLATES],
  activeTemplateId: 'campus-letter',
  bgImage: null,
  corners: BUILTIN_TEMPLATES[0].corners.map((p) => [...p]),
  pageNumAnchor: BUILTIN_TEMPLATES[0].pageNumAnchor,
  diagrams: {}, // id -> { name, inkCanvas }
  diagramCounter: 0,
  personalGlyphs: {}, // char -> 128x128 white-ink canvas extracted from user's own photo!
  pages: [[]],
  currentPage: 0,
  showGrid: false,
  comparing: false,
  renderedCanvas: null,
  opts: {
    seed: 2026,
    fontSize: 96,
    numRows: 20,
    baselineShift: -9,
    arch: 11,
    hasTitle: true,
    indent: true,
    organicWarp: 0.0,
    jitter: 1.0,
    mistakeRate: 1.2,
    inkDensity: 96,
    blur: 0.35,
    dryInk: 8,
    inkRgb: [18, 20, 26],
    pageVariation: true,
    showPageNum: true,
    fontFamily: 'LongCang',
    mixMode: false,
    mixFonts: ['LongCang'],
    usePersonalGlyphs: true,
  },
};

const els = {
  textInput: document.getElementById('textInput'),
  charCount: document.getElementById('charCount'),
  pageInfo: document.getElementById('pageInfo'),
  fontList: document.getElementById('fontList'),
  fontDropZone: document.getElementById('fontDropZone'),
  fileFontInput: document.getElementById('fileFontInput'),
  fileDocInput: document.getElementById('fileDocInput'),
  fileDiagramInput: document.getElementById('fileDiagramInput'),
  fileBgInput: document.getElementById('fileBgInput'),
  templateList: document.getElementById('templateList'),
  previewCanvas: document.getElementById('previewCanvas'),
  overlayCanvas: document.getElementById('overlayCanvas'),
  renderToast: document.getElementById('renderToast'),
  renderStats: document.getElementById('renderStats'),
  pagerLabel: document.getElementById('pagerLabel'),
  btnPrevPage: document.getElementById('btnPrevPage'),
  btnNextPage: document.getElementById('btnNextPage'),
  btnToggleGrid: document.getElementById('btnToggleGrid'),
  btnCompare: document.getElementById('btnCompare'),
  btnRandomSeed: document.getElementById('btnRandomSeed'),
  btnExportCurrent: document.getElementById('btnExportCurrent'),
  btnExportPdf: document.getElementById('btnExportPdf'),
  btnExportAll: document.getElementById('btnExportAll'),
  btnAutoDetect: document.getElementById('btnAutoDetect'),
  btnSampleEng: document.getElementById('btnSampleEng'),
  btnSampleCN: document.getElementById('btnSampleCN'),
  btnSampleEN: document.getElementById('btnSampleEN'),
  btnMixMode: document.getElementById('btnMixMode'),
  btnPersonalFont: document.getElementById('btnPersonalFont'),
  personalStatus: document.getElementById('personalStatus'),
  personalStatusText: document.getElementById('personalStatusText'),
  ctrlUsePersonal: document.getElementById('ctrlUsePersonal'),
  personalModal: document.getElementById('personalModal'),
  btnClosePersonal: document.getElementById('btnClosePersonal'),
  btnDownloadSheet: document.getElementById('btnDownloadSheet'),
  filePersonalPhoto: document.getElementById('filePersonalPhoto'),
  personalGridCanvas: document.getElementById('personalGridCanvas'),
  personalEmptyTip: document.getElementById('personalEmptyTip'),
  personalExtractInfo: document.getElementById('personalExtractInfo'),
  personalThumbGrid: document.getElementById('personalThumbGrid'),
  btnClearPersonal: document.getElementById('btnClearPersonal'),
  btnApplyPersonal: document.getElementById('btnApplyPersonal'),
};

let renderTimer = null;
function scheduleRender(delay = 80) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(renderNow, delay);
}

// Lazy-load a font on demand
async function ensureFontLoaded(fontEntry) {
  if (fontEntry.loaded) return true;
  if (!fontEntry.file) return true;
  els.renderToast.textContent = `姝ｅ湪鍔犺浇瀛椾綋 ${fontEntry.name}...`;
  els.renderToast.classList.remove('hidden');
  try {
    const resp = await fetch(fontEntry.file);
    if (!resp.ok) return false;
    const buf = await resp.arrayBuffer();
    if (buf.byteLength < 8000) return false;
    const face = new FontFace(fontEntry.id, buf);
    await face.load();
    document.fonts.add(face);
    fontEntry.loaded = true;
    return true;
  } catch {
    return false;
  } finally {
    els.renderToast.textContent = '姝ｅ湪鐗╃悊娓叉煋...';
    els.renderToast.classList.add('hidden');
  }
}

async function selectFont(fontId) {
  const entry = state.fonts.find((f) => f.id === fontId);
  if (!entry) return;
  const ok = await ensureFontLoaded(entry);
  if (!ok) {
    alert(`瀛椾綋 ${entry.name} 鍔犺浇澶辫触`);
    return;
  }

  if (state.opts.mixMode) {
    const idx = state.opts.mixFonts.indexOf(entry.id);
    if (idx >= 0) {
      if (state.opts.mixFonts.length > 1) state.opts.mixFonts.splice(idx, 1);
    } else {
      state.opts.mixFonts.push(entry.id);
    }
    state.activeFontId = state.opts.mixFonts[0];
    state.opts.fontFamily = state.activeFontId;
  } else {
    state.activeFontId = entry.id;
    state.opts.fontFamily = entry.id;
    state.opts.mixFonts = [entry.id];
  }

  renderFontList();
  relayout();
  scheduleRender(20);
}

function renderFontList() {
  els.fontList.innerHTML = '';
  for (const f of state.fonts) {
    const isSelected = state.opts.mixMode ? state.opts.mixFonts.includes(f.id) : f.id === state.activeFontId;
    const div = document.createElement('div');
    div.className = 'font-item' + (isSelected ? ' active' : '');
    const statusBadge = f.loaded ? (state.opts.mixMode && isSelected ? '鉁?宸插弬涓庢贩鎺? : f.tag) : `${f.tag} 路 鐐瑰嚮鍔犺浇`;
    div.innerHTML = `
      <div class="font-item-top">
        <span class="font-name">${f.name}</span>
        <span class="font-tag">${statusBadge}</span>
      </div>
      <div class="font-preview" style="font-family: '${f.id}', serif">${f.sample}</div>
    `;
    div.addEventListener('click', () => selectFont(f.id));
    els.fontList.appendChild(div);
  }
}

async function handleCustomFonts(fileList) {
  for (const file of fileList) {
    try {
      const buf = await file.arrayBuffer();
      const id = 'CustomFont_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const face = new FontFace(id, buf);
      await face.load();
      document.fonts.add(face);
      const cleanName = file.name.replace(/\.(ttf|otf|woff2?)$/i, '');
      state.fonts.unshift({
        id,
        name: cleanName,
        tag: '鏈湴瀵煎叆',
        sample: '鑷畾涔夋墜鍐欏瓧浣?RealInk 2026',
        loaded: true,
      });
      state.activeFontId = id;
      state.opts.fontFamily = id;
    } catch (err) {
      alert(`瀛椾綋 ${file.name} 鍔犺浇澶辫触锛?{err.message}`);
    }
  }
  renderFontList();
  relayout();
  scheduleRender(20);
}

function renderTemplateList() {
  els.templateList.innerHTML = '';
  for (const tpl of state.templates) {
    const div = document.createElement('div');
    div.className = 'tpl-item' + (tpl.id === state.activeTemplateId ? ' active' : '');
    div.innerHTML = `
      <img class="tpl-thumb" src="${tpl.src}" alt="${tpl.name}" />
      <div class="tpl-name">${tpl.name}</div>
    `;
    div.addEventListener('click', () => selectTemplate(tpl.id));
    els.templateList.appendChild(div);
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function selectTemplate(tplId) {
  const tpl = state.templates.find((t) => t.id === tplId);
  if (!tpl) return;
  state.activeTemplateId = tpl.id;
  renderTemplateList();

  const img = await loadImage(tpl.src);
  state.bgImage = img;
  state.corners = tpl.corners.map((p) => [...p]);
  state.pageNumAnchor = tpl.pageNumAnchor ? [...tpl.pageNumAnchor] : null;

  state.opts.numRows = tpl.rows;
  state.opts.arch = tpl.arch;
  state.opts.baselineShift = tpl.baselineShift;
  state.opts.fontSize = tpl.fontSize;
  syncControlsFromState();

  relayout();
  renderNow();
}

async function handleCustomBgUpload(file) {
  const url = URL.createObjectURL(file);
  const img = await loadImage(url);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const id = 'custom-bg-' + Date.now();
  const tpl = {
    id,
    name: file.name.slice(0, 10),
    src: url,
    rows: state.opts.numRows,
    arch: 4,
    baselineShift: -8,
    fontSize: state.opts.fontSize,
    corners: [
      [Math.round(w * 0.14), Math.round(h * 0.16)],
      [Math.round(w * 0.86), Math.round(h * 0.16)],
      [Math.round(w * 0.88), Math.round(h * 0.86)],
      [Math.round(w * 0.12), Math.round(h * 0.86)],
    ],
    pageNumAnchor: null,
  };
  state.templates.unshift(tpl);
  state.showGrid = true;
  els.btnToggleGrid.classList.add('active');
  await selectTemplate(id);
}

// Upload engineering diagram / circuit / waveform -> extract dark ink & insert [img:figN:5]
async function handleDiagramUpload(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const inkCanvas = extractDiagramInkCanvas(img);
    state.diagramCounter++;
    const id = `fig${state.diagramCounter}`;
    state.diagrams[id] = { name: file.name, inkCanvas };

    const ta = els.textInput;
    const tag = `\n[img:${id}:5]\n`;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    ta.value = ta.value.slice(0, start) + tag + ta.value.slice(end);
    relayout();
    scheduleRender(20);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function parseDocx(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  const bytes = new Uint8Array(arrayBuffer);
  let offset = 0;
  while (offset + 30 < bytes.length) {
    if (view.getUint32(offset, true) !== 0x04034b50) break;
    const compMethod = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const name = new TextDecoder().decode(bytes.slice(offset + 30, offset + 30 + nameLen));
    const dataStart = offset + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compSize;

    if (name === 'word/document.xml') {
      const slice = bytes.slice(dataStart, dataEnd);
      let xmlText = '';
      if (compMethod === 0) {
        xmlText = new TextDecoder().decode(slice);
      } else if (compMethod === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(slice);
        writer.close();
        const outBuf = await new Response(ds.readable).arrayBuffer();
        xmlText = new TextDecoder().decode(outBuf);
      }
      const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
      const ps = Array.from(doc.getElementsByTagName('w:p'));
      return ps
        .map((p) =>
          Array.from(p.getElementsByTagName('w:t'))
            .map((t) => t.textContent || '')
            .join('')
            .trim()
        )
        .filter(Boolean)
        .join('\n\n');
    }
    offset = dataEnd;
    if (compSize === 0) break;
  }
  throw new Error('鏈兘瑙ｆ瀽璇?DOCX 鏂囦欢');
}

function relayout() {
  const txt = els.textInput.value || '';
  els.charCount.textContent = `${txt.replace(/\s/g, '').length} 瀛梎;
  state.pages = layoutDocument(txt, state.opts, state.diagrams);
  if (state.currentPage >= state.pages.length) {
    state.currentPage = Math.max(0, state.pages.length - 1);
  }
  updatePager();
}

function updatePager() {
  const total = state.pages.length;
  els.pageInfo.textContent = `鍏?${total} 椤礰;
  els.pagerLabel.textContent = `绗?${state.currentPage + 1} / ${total} 椤礰;
  els.btnPrevPage.disabled = state.currentPage <= 0;
  els.btnNextPage.disabled = state.currentPage >= total - 1;
}

function renderNow() {
  if (!state.bgImage) return;
  const t0 = performance.now();
  els.renderToast.classList.remove('hidden');

  requestAnimationFrame(() => {
    const pCanvas = els.previewCanvas;
    const bw = state.bgImage.naturalWidth;
    const bh = state.bgImage.naturalHeight;
    pCanvas.width = bw;
    pCanvas.height = bh;
    const pCtx = pCanvas.getContext('2d');

    if (state.comparing) {
      pCtx.drawImage(state.bgImage, 0, 0, bw, bh);
    } else {
      const pageLines = state.pages[state.currentPage] || [];
      const out = renderHandwrittenPage({
        bgImage: state.bgImage,
        pageLines,
        pageNum: state.currentPage + 1,
        corners: state.corners,
        opts: state.opts,
        pageNumAnchor: state.pageNumAnchor,
        diagrams: state.diagrams,
        personalGlyphs: state.personalGlyphs,
      });
      state.renderedCanvas = out;
      pCtx.drawImage(out, 0, 0);
    }

    drawOverlay();
    const dt = Math.round(performance.now() - t0);
    els.renderStats.textContent = `${bw}脳${bh} 路 ${dt}ms`;
    els.renderToast.classList.add('hidden');
  });
}

function drawOverlay() {
  const oCanvas = els.overlayCanvas;
  const pCanvas = els.previewCanvas;
  oCanvas.width = pCanvas.width;
  oCanvas.height = pCanvas.height;
  const ctx = oCanvas.getContext('2d');
  ctx.clearRect(0, 0, oCanvas.width, oCanvas.height);

  if (!state.showGrid || state.comparing) return;

  const c = state.corners;
  const flatQuad = [
    [0, 0],
    [CANVAS_W, 0],
    [CANVAS_W, CANVAS_H],
    [0, CANVAS_H],
  ];
  const Hfwd = solveHomography(c, flatQuad);

  ctx.save();
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.42)';
  ctx.lineWidth = Math.max(1, oCanvas.width / 750);
  const rows = state.opts.numRows;
  for (let r = 1; r < rows; r++) {
    const v = (r / rows) * CANVAS_H;
    const p1 = mapPoint(Hfwd, 0, v);
    const p2 = mapPoint(Hfwd, CANVAS_W, v);
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  }

  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = Math.max(2, oCanvas.width / 420);
  ctx.beginPath();
  ctx.moveTo(c[0][0], c[0][1]);
  ctx.lineTo(c[1][0], c[1][1]);
  ctx.lineTo(c[2][0], c[2][1]);
  ctx.lineTo(c[3][0], c[3][1]);
  ctx.closePath();
  ctx.stroke();

  const labels = ['TL', 'TR', 'BR', 'BL'];
  const rHandle = Math.max(9, oCanvas.width / 75);
  c.forEach(([x, y], idx) => {
    ctx.beginPath();
    ctx.arc(x, y, rHandle, 0, Math.PI * 2);
    ctx.fillStyle = draggingIdx === idx ? '#f59e0b' : '#2563eb';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(rHandle * 0.85)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[idx], x, y);
  });
  ctx.restore();
}

let draggingIdx = -1;
function getPointerPosOnCanvas(e) {
  const rect = els.overlayCanvas.getBoundingClientRect();
  return [
    (e.clientX - rect.left) * (els.overlayCanvas.width / rect.width),
    (e.clientY - rect.top) * (els.overlayCanvas.height / rect.height),
  ];
}

els.overlayCanvas.addEventListener('pointerdown', (e) => {
  if (!state.showGrid) return;
  const [x, y] = getPointerPosOnCanvas(e);
  const hitR = Math.max(24, els.overlayCanvas.width / 32);
  let best = -1;
  let bestDist = hitR;
  state.corners.forEach(([cx, cy], idx) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestDist) {
      bestDist = d;
      best = idx;
    }
  });
  if (best !== -1) {
    draggingIdx = best;
    els.overlayCanvas.setPointerCapture(e.pointerId);
    drawOverlay();
  }
});

els.overlayCanvas.addEventListener('pointermove', (e) => {
  if (draggingIdx === -1) return;
  const [x, y] = getPointerPosOnCanvas(e);
  state.corners[draggingIdx] = [
    Math.max(0, Math.min(els.overlayCanvas.width, x)),
    Math.max(0, Math.min(els.overlayCanvas.height, y)),
  ];
  drawOverlay();
});

els.overlayCanvas.addEventListener('pointerup', () => {
  if (draggingIdx !== -1) {
    draggingIdx = -1;
    drawOverlay();
    scheduleRender(30);
  }
});

function syncControlsFromState() {
  const set = (id, val, lblId, lblTxt) => {
    document.getElementById(id).value = val;
    if (lblId) document.getElementById(lblId).textContent = lblTxt;
  };
  set('ctrlFontSize', state.opts.fontSize, 'valFontSize', state.opts.fontSize);
  set('ctrlRows', state.opts.numRows, 'valRows', state.opts.numRows);
  set('ctrlBaseline', state.opts.baselineShift, 'valBaseline', state.opts.baselineShift);
  set('ctrlArch', state.opts.arch, 'valArch', state.opts.arch);
  set('ctrlWarp', Math.round(state.opts.organicWarp * 10), 'valWarp', `${state.opts.organicWarp.toFixed(1)}x`);
  set('ctrlJitter', Math.round(state.opts.jitter * 10), 'valJitter', `${state.opts.jitter.toFixed(1)}x`);
  set('ctrlMistake', Math.round(state.opts.mistakeRate * 10), 'valMistake', `${state.opts.mistakeRate.toFixed(1)}%`);
  set('ctrlInkDensity', state.opts.inkDensity, 'valInkDensity', `${state.opts.inkDensity}%`);
  set('ctrlBlur', state.opts.blur * 10, 'valBlur', `${state.opts.blur.toFixed(2)}px`);
  set('ctrlDryInk', state.opts.dryInk, 'valDryInk', `${state.opts.dryInk}%`);
  document.getElementById('ctrlHasTitle').checked = state.opts.hasTitle;
  document.getElementById('ctrlIndent').checked = state.opts.indent;
  document.getElementById('ctrlPageVar').checked = state.opts.pageVariation;
  document.getElementById('ctrlPageNum').checked = state.opts.showPageNum;
}

function bindControls() {
  const bindRange = (id, lblId, handler, needsRelayout = false) => {
    const el = document.getElementById(id);
    el.addEventListener('input', () => {
      const txt = handler(parseFloat(el.value));
      document.getElementById(lblId).textContent = txt;
      if (needsRelayout) relayout();
      scheduleRender(70);
    });
  };

  bindRange('ctrlFontSize', 'valFontSize', (v) => ((state.opts.fontSize = v), `${v}`), true);
  bindRange('ctrlRows', 'valRows', (v) => ((state.opts.numRows = v), `${v}`), true);
  bindRange('ctrlBaseline', 'valBaseline', (v) => ((state.opts.baselineShift = v), `${v}`));
  bindRange('ctrlArch', 'valArch', (v) => ((state.opts.arch = v), `${v}`));
  bindRange('ctrlWarp', 'valWarp', (v) => ((state.opts.organicWarp = v / 10), `${(v / 10).toFixed(1)}x`));
  bindRange('ctrlJitter', 'valJitter', (v) => ((state.opts.jitter = v / 10), `${(v / 10).toFixed(1)}x`));
  bindRange('ctrlMistake', 'valMistake', (v) => ((state.opts.mistakeRate = v / 10), `${(v / 10).toFixed(1)}%`), true);
  bindRange('ctrlInkDensity', 'valInkDensity', (v) => ((state.opts.inkDensity = v), `${v}%`));
  bindRange('ctrlBlur', 'valBlur', (v) => ((state.opts.blur = v / 10), `${(v / 10).toFixed(2)}px`));
  bindRange('ctrlDryInk', 'valDryInk', (v) => ((state.opts.dryInk = v), `${v}%`));

  document.getElementById('ctrlHasTitle').addEventListener('change', (e) => {
    state.opts.hasTitle = e.target.checked;
    relayout();
    scheduleRender(30);
  });
  document.getElementById('ctrlIndent').addEventListener('change', (e) => {
    state.opts.indent = e.target.checked;
    relayout();
    scheduleRender(30);
  });
  document.getElementById('ctrlPageVar').addEventListener('change', (e) => {
    state.opts.pageVariation = e.target.checked;
    scheduleRender(30);
  });
  document.getElementById('ctrlPageNum').addEventListener('change', (e) => {
    state.opts.showPageNum = e.target.checked;
    scheduleRender(30);
  });

  document.querySelectorAll('#inkSwatches .swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#inkSwatches .swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.opts.inkRgb = btn.dataset.rgb.split(',').map(Number);
      scheduleRender(20);
    });
  });

  els.textInput.addEventListener('input', () => {
    relayout();
    scheduleRender(120);
  });

  els.btnSampleEng.addEventListener('click', () => {
    els.textInput.value = SAMPLE_ENG;
    state.opts.hasTitle = true;
    state.opts.indent = false;
    syncControlsFromState();
    relayout();
    scheduleRender(20);
  });

  els.btnSampleCN.addEventListener('click', () => {
    els.textInput.value = SAMPLE_CN;
    state.opts.hasTitle = true;
    state.opts.indent = true;
    syncControlsFromState();
    relayout();
    scheduleRender(20);
  });

  els.btnSampleEN.addEventListener('click', async () => {
    els.textInput.value = SAMPLE_EN;
    state.opts.hasTitle = true;
    state.opts.indent = false;
    syncControlsFromState();
    await selectFont('Caveat');
  });

  els.fileFontInput.addEventListener('change', (e) => handleCustomFonts(e.target.files));
  els.fileBgInput.addEventListener('change', (e) => {
    if (e.target.files[0]) handleCustomBgUpload(e.target.files[0]);
  });
  els.fileDiagramInput.addEventListener('change', (e) => {
    if (e.target.files[0]) handleDiagramUpload(e.target.files[0]);
    e.target.value = '';
  });
  els.fileDocInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      els.textInput.value = file.name.toLowerCase().endsWith('.docx')
        ? await parseDocx(await file.arrayBuffer())
        : await file.text();
      relayout();
      scheduleRender(20);
    } catch (err) {
      alert(err.message);
    }
  });

  els.fontDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    els.fontDropZone.classList.add('dragover');
  });
  els.fontDropZone.addEventListener('dragleave', () => els.fontDropZone.classList.remove('dragover'));
  els.fontDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    els.fontDropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleCustomFonts(e.dataTransfer.files);
  });

  els.btnToggleGrid.addEventListener('click', () => {
    state.showGrid = !state.showGrid;
    els.btnToggleGrid.classList.toggle('active', state.showGrid);
    drawOverlay();
  });

  els.btnCompare.addEventListener('pointerdown', () => {
    state.comparing = true;
    renderNow();
  });
  const endCompare = () => {
    if (state.comparing) {
      state.comparing = false;
      renderNow();
    }
  };
  els.btnCompare.addEventListener('pointerup', endCompare);
  els.btnCompare.addEventListener('pointerleave', endCompare);

  els.btnRandomSeed.addEventListener('click', () => {
    state.opts.seed = Math.floor(Math.random() * 100000);
    relayout();
    scheduleRender(20);
  });

  els.btnPrevPage.addEventListener('click', () => {
    if (state.currentPage > 0) {
      state.currentPage--;
      updatePager();
      renderNow();
    }
  });

  els.btnNextPage.addEventListener('click', () => {
    if (state.currentPage < state.pages.length - 1) {
      state.currentPage++;
      updatePager();
      renderNow();
    }
  });

  els.btnExportCurrent.addEventListener('click', () => {
    if (!state.renderedCanvas) return;
    downloadCanvas(state.renderedCanvas, `RealInk_Page_${state.currentPage + 1}.jpg`);
  });

  // Export all pages as a single multi-page high-res PDF (pure JS, zero deps!)
  els.btnExportPdf.addEventListener('click', async () => {
    if (!state.bgImage) return;
    els.btnExportPdf.disabled = true;
    els.btnExportPdf.textContent = '鈴?鐢熸垚 PDF...';
    try {
      const canvases = [];
      for (let i = 0; i < state.pages.length; i++) {
        canvases.push(
          renderHandwrittenPage({
            bgImage: state.bgImage,
            pageLines: state.pages[i],
            pageNum: i + 1,
            corners: state.corners,
            opts: state.opts,
            pageNumAnchor: state.pageNumAnchor,
            diagrams: state.diagrams,
            personalGlyphs: state.personalGlyphs,
          })
        );
      }
      await exportCanvasesToPdf(canvases, `RealInk_${state.pages.length}Pages.pdf`);
    } finally {
      els.btnExportPdf.disabled = false;
      els.btnExportPdf.textContent = '馃搫 瀵煎嚭澶氶〉 PDF';
    }
  });

  // Auto-detect bright paper quad corners from uploaded smartphone photo
  els.btnAutoDetect.addEventListener('click', () => {
    if (!state.bgImage) return;
    const bw = state.bgImage.naturalWidth;
    const bh = state.bgImage.naturalHeight;
    const sw = 240;
    const sh = Math.round((bh / bw) * sw);
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(state.bgImage, 0, 0, sw, sh);
    const px = g.getImageData(0, 0, sw, sh).data;

    // Estimate paper brightness threshold from center 40% region
    let sumLum = 0;
    let cnt = 0;
    for (let y = Math.floor(sh * 0.3); y < Math.floor(sh * 0.7); y++) {
      for (let x = Math.floor(sw * 0.3); x < Math.floor(sw * 0.7); x++) {
        const idx = (y * sw + x) * 4;
        sumLum += 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
        cnt++;
      }
    }
    const avgCenter = sumLum / Math.max(1, cnt);
    const thresh = Math.max(110, avgCenter - 32);

    // Find extreme corners (min x+y, max x-y, max x+y, min x-y) among bright paper pixels
    let tl = [sw * 0.15, sh * 0.15], tr = [sw * 0.85, sh * 0.15];
    let br = [sw * 0.85, sh * 0.85], bl = [sw * 0.15, sh * 0.85];
    let minSum = Infinity, maxDiff = -Infinity, maxSum = -Infinity, minDiff = Infinity;

    for (let y = 4; y < sh - 4; y++) {
      for (let x = 4; x < sw - 4; x++) {
        const idx = (y * sw + x) * 4;
        const lum = 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
        if (lum >= thresh) {
          const s = x + y;
          const d = x - y;
          if (s < minSum) { minSum = s; tl = [x, y]; }
          if (d > maxDiff) { maxDiff = d; tr = [x, y]; }
          if (s > maxSum) { maxSum = s; br = [x, y]; }
          if (d < minDiff) { minDiff = d; bl = [x, y]; }
        }
      }
    }

    // Inset slightly inside paper margins for realistic writing bounds
    const scaleX = bw / sw;
    const scaleY = bh / sh;
    const cx = (tl[0] + tr[0] + br[0] + bl[0]) / 4;
    const cy = (tl[1] + tr[1] + br[1] + bl[1]) / 4;
    const inset = (pt, fx = 0.88, fy = 0.84) => [
      Math.round((cx + (pt[0] - cx) * fx) * scaleX),
      Math.round((cy + (pt[1] - cy) * fy) * scaleY),
    ];

    state.corners = [inset(tl), inset(tr), inset(br), inset(bl)];
    state.showGrid = true;
    els.btnToggleGrid.classList.add('active');
    renderNow();
  });

  els.btnExportAll.addEventListener('click', async () => {
    if (!state.bgImage) return;
    els.btnExportAll.disabled = true;
    els.btnExportAll.textContent = '鈴?姝ｅ湪娓叉煋鍏ㄩ儴椤?..';
    try {
      for (let i = 0; i < state.pages.length; i++) {
        const out = renderHandwrittenPage({
          bgImage: state.bgImage,
          pageLines: state.pages[i],
          pageNum: i + 1,
          corners: state.corners,
          opts: state.opts,
          pageNumAnchor: state.pageNumAnchor,
          diagrams: state.diagrams,
          personalGlyphs: state.personalGlyphs,
        });
        downloadCanvas(out, `RealInk_Page_${i + 1}.jpg`);
        await new Promise((r) => setTimeout(r, 250));
      }
    } finally {
      els.btnExportAll.disabled = false;
      els.btnExportAll.textContent = '馃摝 鍏ㄩ儴 JPG';
    }
  });

  // Plotter-style Multi-Font Mixing toggle
  els.btnMixMode.addEventListener('click', async () => {
    state.opts.mixMode = !state.opts.mixMode;
    els.btnMixMode.classList.toggle('active', state.opts.mixMode);
    if (state.opts.mixMode && state.opts.mixFonts.length < 2) {
      // Auto-select BoleHandwriting + LongCang as natural pair
      const second = state.fonts.find((f) => f.id !== state.activeFontId);
      if (second) {
        const ok = await ensureFontLoaded(second);
        if (ok && !state.opts.mixFonts.includes(second.id)) {
          state.opts.mixFonts.push(second.id);
        }
      }
    }
    renderFontList();
    scheduleRender(20);
  });

  // Personal 1-Photo Handwriting Extractor Modal logic
  let uploadedPersonalImg = null;
  let pendingGlyphs = {};

  function updatePersonalStatusUI() {
    const cnt = Object.keys(state.personalGlyphs).length;
    if (cnt > 0) {
      els.personalStatus.classList.remove('hidden');
      els.personalStatusText.textContent = `宸插姞杞芥垜鐨勪翰绗斿瓧搴?(${cnt}/${SAMPLE_48_CHARS.length} 楂橀瀛?`;
    } else {
      els.personalStatus.classList.add('hidden');
    }
  }

  function runPersonalExtractionPreview() {
    if (!uploadedPersonalImg) return;
    const crop = {
      left: parseFloat(document.getElementById('pLeft').value) / 100,
      right: parseFloat(document.getElementById('pRight').value) / 100,
      top: parseFloat(document.getElementById('pTop').value) / 100,
      bottom: parseFloat(document.getElementById('pBot').value) / 100,
    };
    const sens = parseFloat(document.getElementById('pSens').value);

    // Draw photo + red 8x6 alignment grid
    const gc = els.personalGridCanvas;
    const iw = uploadedPersonalImg.naturalWidth;
    const ih = uploadedPersonalImg.naturalHeight;
    const scale = Math.min(520 / iw, 430 / ih);
    gc.width = Math.round(iw * scale);
    gc.height = Math.round(ih * scale);
    const gctx = gc.getContext('2d');
    gctx.drawImage(uploadedPersonalImg, 0, 0, gc.width, gc.height);

    const x0 = crop.left * gc.width;
    const y0 = crop.top * gc.height;
    const gw = (crop.right - crop.left) * gc.width;
    const gh = (crop.bottom - crop.top) * gc.height;
    gctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    gctx.lineWidth = 1.5;
    gctx.strokeRect(x0, y0, gw, gh);
    for (let c = 1; c < GRID_COLS; c++) {
      const lx = x0 + (gw * c) / GRID_COLS;
      gctx.beginPath(); gctx.moveTo(lx, y0); gctx.lineTo(lx, y0 + gh); gctx.stroke();
    }
    for (let r = 1; r < GRID_ROWS; r++) {
      const ly = y0 + (gh * r) / GRID_ROWS;
      gctx.beginPath(); gctx.moveTo(x0, ly); gctx.lineTo(x0 + gw, ly); gctx.stroke();
    }

    // Run real extraction
    const { glyphs, count } = extractGlyphsFromPhoto(uploadedPersonalImg, crop, sens);
    pendingGlyphs = glyphs;
    els.personalExtractInfo.textContent = `宸茶嚜鍔ㄦ彁鍙?${count} / ${SAMPLE_48_CHARS.length} 涓翰绗斿瓧锛堢偣鍑讳繚瀛樺嵆鍙珛鍗崇敓鏁堬級`;
    els.btnApplyPersonal.disabled = count === 0;

    // Render preview thumbnails
    els.personalThumbGrid.innerHTML = '';
    for (const [ch, gCanvas] of Object.entries(glyphs)) {
      const cell = document.createElement('div');
      cell.className = 'thumb-cell';
      cell.title = ch;
      const tc = document.createElement('canvas');
      tc.width = 48;
      tc.height = 48;
      tc.getContext('2d').drawImage(gCanvas, 0, 0, 48, 48);
      cell.appendChild(tc);
      els.personalThumbGrid.appendChild(cell);
    }
  }

  els.btnPersonalFont.addEventListener('click', () => {
    els.personalModal.classList.remove('hidden');
  });
  els.btnClosePersonal.addEventListener('click', () => {
    els.personalModal.classList.add('hidden');
  });
  els.btnDownloadSheet.addEventListener('click', downloadSamplingSheet);

  els.filePersonalPhoto.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      uploadedPersonalImg = await loadImage(url);
      els.personalEmptyTip.classList.add('hidden');
      runPersonalExtractionPreview();
    } finally {
      URL.revokeObjectURL(url);
    }
  });

  ['pLeft', 'pRight', 'pTop', 'pBot', 'pSens'].forEach((id) => {
    const el = document.getElementById(id);
    const lblId = 'v' + id[0].toUpperCase() + id.slice(1);
    el.addEventListener('input', () => {
      document.getElementById(lblId).textContent = id === 'pSens' ? el.value : `${el.value}%`;
      runPersonalExtractionPreview();
    });
  });

  els.btnApplyPersonal.addEventListener('click', () => {
    state.personalGlyphs = pendingGlyphs;
    state.opts.usePersonalGlyphs = true;
    els.ctrlUsePersonal.checked = true;
    savePersonalGlyphs(state.personalGlyphs);
    updatePersonalStatusUI();
    els.personalModal.classList.add('hidden');
    scheduleRender(20);
  });

  els.btnClearPersonal.addEventListener('click', () => {
    state.personalGlyphs = {};
    pendingGlyphs = {};
    clearPersonalGlyphs();
    updatePersonalStatusUI();
    els.personalThumbGrid.innerHTML = '';
    els.personalExtractInfo.textContent = '宸叉竻绌轰釜浜轰翰绗斿瓧搴?;
    scheduleRender(20);
  });

  els.ctrlUsePersonal.addEventListener('change', (e) => {
    state.opts.usePersonalGlyphs = e.target.checked;
    scheduleRender(20);
  });

  // Expose status updater for init
  state._updatePersonalStatusUI = updatePersonalStatusUI;
}

function downloadCanvas(canvas, filename) {
  canvas.toBlob(
    (blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    'image/jpeg',
    0.93
  );
}

async function init() {
  // Default to the classic Chinese photorealistic essay + LongCang gel-pen settings (identical to the viral photo!)
  els.textInput.value = SAMPLE_CN;
  state.opts.indent = true;
  state.showGrid = false;
  els.btnToggleGrid.classList.remove('active');

  bindControls();
  renderTemplateList();
  renderFontList();

  // Restore saved personal handwriting glyphs if user extracted them previously
  state.personalGlyphs = await loadPersonalGlyphs();
  if (state._updatePersonalStatusUI) state._updatePersonalStatusUI();

  // Lazy-load ONLY the default font on startup (instant load!)
  await ensureFontLoaded(state.fonts[0]);
  renderFontList();
  await selectTemplate('generic-letter');
}

init();
