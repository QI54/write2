/**
 * RealInk Handwritten LaTeX Math Engine (Pure Canvas, Zero Dependencies)
 *
 * Parses LaTeX expressions ($...$ and $$...$$) into an AST and renders them
 * using the active handwriting font with organic human micro-variations:
 * - \frac{a}{b} with slightly curved hand-drawn fraction bar
 * - Superscripts (^), subscripts (_), and combined sub+sup
 * - \sqrt{...} with hand-drawn radical sign
 * - \int, \sum, \prod, \lim with limits
 * - \left( ... \right), \left[ ... \right], \left| ... \right|
 * - \underline{...} with natural hand-drawn pen underline
 * - Full Greek & engineering symbol dictionary
 */

const SYMBOLS = {
  // Greek lowercase
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'θ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ',
  tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  // Greek uppercase
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
  Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  // Operators & relations
  times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓',
  approx: '≈', neq: '≠', ne: '≠', le: '≤', leq: '≤', ge: '≥', geq: '≥',
  equiv: '≡', sim: '∼', propto: '∝', infty: '∞',
  partial: '∂', nabla: '∇', circ: '°', deg: '°', angle: '∠',
  to: '→', rightarrow: '→', Rightarrow: '⇒', leftarrow: '←', Leftarrow: '⇐',
  leftrightarrow: '↔', Leftrightarrow: '⇔', mapsto: '↦',
  therefore: '∴', because: '∵', forall: '∀', exists: '∃',
  in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', cup: '∪', cap: '∩',
  emptyset: '∅', varnothing: '∅', perp: '⊥', parallel: '∥', triangle: '△', cong: '≅',
  iff: '⇔', implies: '⇒', langle: '⟨', rangle: '⟩', prime: '′', '|': '‖',
  dots: '…', ldots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱',
  // Big ops
  int: '∫', iint: '∬', iiint: '∭', oint: '∮', sum: '∑', prod: '∏',
  // Standard functions
  sin: 'sin', cos: 'cos', tan: 'tan', cot: 'cot', sec: 'sec', csc: 'csc',
  arcsin: 'arcsin', arccos: 'arccos', arctan: 'arctan',
  sinh: 'sinh', cosh: 'cosh', tanh: 'tanh',
  lg: 'lg', ln: 'ln', log: 'log', exp: 'exp', lim: 'lim',
  max: 'max', min: 'min', sup: 'sup', inf: 'inf', det: 'det', dim: 'dim', arg: 'arg',
  // Spacing & punctuation
  ',': ' ', ';': ' ', ':': ' ', '!': '', quad: '  ', qquad: '   ', ' ': ' ',
  '%': '%', '{': '{', '}': '}', '&': ' ',
};

// Formatting-only LaTeX directives that should be silently ignored (never printed as literal words!)
const IGNORE_CMDS = new Set([
  'displaystyle', 'textstyle', 'scriptstyle', 'scriptscriptstyle',
  'limits', 'nolimits', 'big', 'Big', 'bigg', 'Bigg',
  'bigl', 'bigr', 'Bigl', 'Bigr', 'biggl', 'biggr', 'Biggl', 'Biggr',
  'rm', 'bf', 'it', 'sf', 'tt', 'sl', 'sc', 'nonumber', 'notag', 'hfill',
]);

const BIG_OPS = new Set(['int', 'iint', 'iiint', 'oint', 'sum', 'prod']);

// Tokenizer
function tokenizeLatex(input) {
  const tokens = [];
  let i = 0;
  const s = input.trim();
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '\\') {
      i++;
      if (i < s.length && /[a-zA-Z]/.test(s[i])) {
        let cmd = '';
        while (i < s.length && /[a-zA-Z]/.test(s[i])) {
          cmd += s[i++];
        }
        tokens.push({ type: 'cmd', value: cmd });
      } else if (i < s.length) {
        tokens.push({ type: 'cmd', value: s[i++] });
      }
    } else if (ch === '{' || ch === '}' || ch === '^' || ch === '_' || ch === '[' || ch === ']') {
      tokens.push({ type: ch, value: ch });
      i++;
    } else {
      tokens.push({ type: 'char', value: ch });
      i++;
    }
  }
  return tokens;
}

// Recursive Descent Parser
export function parseLatex(input) {
  const tokens = tokenizeLatex(input);
  let pos = 0;

  function peek() {
    return tokens[pos] || null;
  }
  function next() {
    return tokens[pos++] || null;
  }

  function parseGroupOrAtom() {
    const tok = peek();
    if (!tok) return { type: 'row', items: [] };
    if (tok.type === '{') {
      next();
      const items = [];
      while (peek() && peek().type !== '}') {
        items.push(parseTerm());
      }
      if (peek() && peek().type === '}') next();
      return { type: 'row', items };
    }
    return parseAtom();
  }

  function parseAtom() {
    const tok = next();
    if (!tok) return { type: 'text', value: '' };

    if (tok.type === 'cmd') {
      const cmd = tok.value;
      if (IGNORE_CMDS.has(cmd)) {
        return { type: 'text', value: '' };
      }
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'cfrac') {
        const num = parseGroupOrAtom();
        const den = parseGroupOrAtom();
        return { type: 'frac', num, den };
      }
      if (cmd === 'binom' || cmd === 'dbinom' || cmd === 'tbinom') {
        const top = parseGroupOrAtom();
        const bot = parseGroupOrAtom();
        return { type: 'delim', open: '(', close: ')', body: { type: 'frac', num: top, den: bot } };
      }
      if (cmd === 'sqrt') {
        let root = null;
        if (peek() && peek().type === '[') {
          next();
          const rItems = [];
          while (peek() && peek().type !== ']') rItems.push(parseTerm());
          if (peek() && peek().type === ']') next();
          root = { type: 'row', items: rItems };
        }
        const body = parseGroupOrAtom();
        return { type: 'sqrt', root, body };
      }
      if (cmd === 'underline' || cmd === 'overline' || cmd === 'bar') {
        const body = parseGroupOrAtom();
        return { type: cmd === 'bar' ? 'overline' : cmd, body };
      }
      if (cmd === 'vec' || cmd === 'overrightarrow' || cmd === 'hat' || cmd === 'tilde' || cmd === 'dot') {
        const body = parseGroupOrAtom();
        // Render cleanly as overline-style accent or inline symbol without leaking command name
        return { type: 'overline', body };
      }
      if (cmd === 'boxed') {
        const body = parseGroupOrAtom();
        return { type: 'underline', body };
      }
      if (cmd === 'text' || cmd === 'mathrm' || cmd === 'mathbf' || cmd === 'mathit' || cmd === 'boldsymbol' || cmd === 'bm' || cmd === 'mathbb' || cmd === 'mathcal' || cmd === 'operatorname' || cmd === 'ce' || cmd === 'textbf' || cmd === 'textit') {
        return parseGroupOrAtom();
      }
      if (cmd === 'color' || cmd === 'textcolor') {
        parseGroupOrAtom(); // skip color name
        return cmd === 'textcolor' ? parseGroupOrAtom() : { type: 'text', value: '' };
      }
      if (cmd === 'left') {
        const openTok = next();
        const open = openTok ? (openTok.type === 'cmd' ? (SYMBOLS[openTok.value] || openTok.value) : openTok.value) : '(';
        const items = [];
        while (peek() && !(peek().type === 'cmd' && peek().value === 'right')) {
          items.push(parseTerm());
        }
        let close = ')';
        if (peek() && peek().type === 'cmd' && peek().value === 'right') {
          next();
          const closeTok = next();
          close = closeTok ? (closeTok.type === 'cmd' ? (SYMBOLS[closeTok.value] || closeTok.value) : closeTok.value) : ')';
        }
        return { type: 'delim', open: open === '.' ? '' : open, close: close === '.' ? '' : close, body: { type: 'row', items } };
      }
      if (BIG_OPS.has(cmd)) {
        return { type: 'bigop', value: SYMBOLS[cmd] || cmd };
      }
      if (cmd in SYMBOLS) {
        return { type: 'text', value: SYMBOLS[cmd] };
      }
      return { type: 'text', value: cmd };
    }

    if (tok.type === '{') {
      const items = [];
      while (peek() && peek().type !== '}') items.push(parseTerm());
      if (peek() && peek().type === '}') next();
      return { type: 'row', items };
    }

    return { type: 'text', value: tok.value };
  }

  function parseTerm() {
    let base = parseAtom();
    let sup = null;
    let sub = null;
    while (peek() && (peek().type === '^' || peek().type === '_')) {
      const op = next().type;
      const arg = parseGroupOrAtom();
      if (op === '^') sup = arg;
      else sub = arg;
    }
    if (sup || sub) {
      return { type: 'script', base, sup, sub };
    }
    return base;
  }

  const items = [];
  while (peek()) {
    items.push(parseTerm());
  }
  return { type: 'row', items };
}

/**
 * Measure AST node layout box: { width, ascent, descent }
 */
export function measureMathNode(ctx, node, fontSize, fontFamily) {
  if (!node) return { width: 0, ascent: 0, descent: 0 };

  switch (node.type) {
    case 'text': {
      const val = node.value;
      ctx.font = `${fontSize.toFixed(1)}px "${fontFamily}", serif`;
      // Add subtle breathing room around binary operators
      const isOp = /^[=+\-<>≈≠≤≥±×÷→⇒]$/.test(val);
      const pad = isOp ? fontSize * 0.16 : 0;
      const w = ctx.measureText(val).width + pad * 2;
      return { width: w, ascent: fontSize * 0.72, descent: fontSize * 0.22 };
    }

    case 'bigop': {
      const bigSize = fontSize * 1.48;
      ctx.font = `${bigSize.toFixed(1)}px "${fontFamily}", serif`;
      const w = ctx.measureText(node.value).width + fontSize * 0.12;
      return { width: w, ascent: bigSize * 0.62, descent: bigSize * 0.34 };
    }

    case 'row': {
      let width = 0;
      let ascent = fontSize * 0.62;
      let descent = fontSize * 0.18;
      for (const item of node.items) {
        const m = measureMathNode(ctx, item, fontSize, fontFamily);
        width += m.width + fontSize * 0.025;
        if (m.ascent > ascent) ascent = m.ascent;
        if (m.descent > descent) descent = m.descent;
      }
      return { width, ascent, descent };
    }

    case 'script': {
      const b = measureMathNode(ctx, node.base, fontSize, fontFamily);
      const sSize = fontSize * 0.62;
      const supM = node.sup ? measureMathNode(ctx, node.sup, sSize, fontFamily) : null;
      const subM = node.sub ? measureMathNode(ctx, node.sub, sSize, fontFamily) : null;
      const extraW = Math.max(supM ? supM.width : 0, subM ? subM.width : 0);
      const supLift = b.ascent * 0.52;
      const subDrop = b.descent * 0.65 + sSize * 0.35;
      return {
        width: b.width + extraW + fontSize * 0.04,
        ascent: Math.max(b.ascent, supM ? supLift + supM.ascent : 0),
        descent: Math.max(b.descent, subM ? subDrop + subM.descent : 0),
      };
    }

    case 'frac': {
      const fSize = fontSize * 0.74;
      const numM = measureMathNode(ctx, node.num, fSize, fontFamily);
      const denM = measureMathNode(ctx, node.den, fSize, fontFamily);
      const barPad = fontSize * 0.16;
      const w = Math.max(numM.width, denM.width) + barPad * 2;
      const axis = fontSize * 0.3;
      const gap = fontSize * 0.12;
      return {
        width: w + fontSize * 0.12,
        ascent: axis + gap + numM.descent + numM.ascent,
        descent: Math.max(fontSize * 0.2, -axis + gap + denM.ascent + denM.descent),
      };
    }

    case 'sqrt': {
      const bodyM = measureMathNode(ctx, node.body, fontSize * 0.94, fontFamily);
      const hookW = fontSize * 0.48;
      const padTop = fontSize * 0.18;
      return {
        width: hookW + bodyM.width + fontSize * 0.12,
        ascent: bodyM.ascent + padTop,
        descent: bodyM.descent + fontSize * 0.05,
      };
    }

    case 'delim': {
      const bodyM = measureMathNode(ctx, node.body, fontSize, fontFamily);
      const dw = (node.open ? fontSize * 0.36 : 0) + (node.close ? fontSize * 0.36 : 0);
      return {
        width: bodyM.width + dw + fontSize * 0.08,
        ascent: bodyM.ascent + fontSize * 0.06,
        descent: bodyM.descent + fontSize * 0.06,
      };
    }

    case 'underline':
    case 'overline': {
      const bodyM = measureMathNode(ctx, node.body, fontSize, fontFamily);
      return {
        width: bodyM.width,
        ascent: bodyM.ascent + (node.type === 'overline' ? fontSize * 0.14 : 0),
        descent: bodyM.descent + (node.type === 'underline' ? fontSize * 0.22 : 0),
      };
    }

    default:
      return { width: 0, ascent: fontSize * 0.7, descent: fontSize * 0.2 };
  }
}

/**
 * Draw hand-drawn slightly wobbly line segment
 */
function drawHandLine(ctx, x1, y1, x2, y2, width, rng, alpha) {
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1 + rng.uniform(-1.5, 1.5));
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + rng.uniform(-2.2, 2.2);
  ctx.quadraticCurveTo(mx, my, x2, y2 + rng.uniform(-1.5, 1.5));
  ctx.stroke();
  ctx.restore();
}

/**
 * Render AST node onto mask canvas at (x, baselineY) with organic handwriting variation
 */
export function drawMathNode(ctx, node, x, baselineY, fontSize, fontFamily, rng, jitter, inkAlpha) {
  if (!node) return 0;

  switch (node.type) {
    case 'text': {
      const val = node.value;
      const isOp = /^[=+\-<>≈≠≤≥±×÷→⇒]$/.test(val);
      const pad = isOp ? fontSize * 0.16 : 0;
      const fsize = fontSize * Math.max(0.9, Math.min(1.1, rng.gauss(1.0, 0.03 * jitter)));
      ctx.save();
      ctx.font = `${fsize.toFixed(1)}px "${fontFamily}", serif`;
      ctx.textBaseline = 'alphabetic';
      const w = ctx.measureText(val).width;

      const angle = rng.gauss(0.3, 1.5 * jitter) * (Math.PI / 180);
      const shear = rng.gauss(-0.04, 0.022 * jitter);
      const dy = rng.gauss(0, 1.8 * jitter);
      const a = Math.max(0.78, Math.min(1.0, inkAlpha * rng.gauss(1.0, 0.03)));

      ctx.translate(x + pad + w / 2, baselineY + dy - fsize * 0.3);
      ctx.rotate(angle);
      ctx.transform(1, 0, shear, 1, 0, 0);
      ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
      ctx.fillText(val, -w / 2, fsize * 0.3);
      ctx.restore();
      return w + pad * 2;
    }

    case 'bigop': {
      const bigSize = fontSize * 1.48;
      ctx.save();
      ctx.font = `${bigSize.toFixed(1)}px "${fontFamily}", serif`;
      ctx.textBaseline = 'alphabetic';
      const w = ctx.measureText(node.value).width;
      ctx.translate(x + w / 2 + fontSize * 0.06, baselineY - fontSize * 0.25);
      ctx.rotate(rng.gauss(0, 1.5 * jitter) * (Math.PI / 180));
      ctx.fillStyle = `rgba(255, 255, 255, ${inkAlpha.toFixed(3)})`;
      ctx.fillText(node.value, -w / 2, bigSize * 0.26);
      ctx.restore();
      return w + fontSize * 0.12;
    }

    case 'row': {
      let curX = x;
      for (const item of node.items) {
        const adv = drawMathNode(ctx, item, curX, baselineY, fontSize, fontFamily, rng, jitter, inkAlpha);
        curX += adv + fontSize * 0.025;
      }
      return curX - x;
    }

    case 'script': {
      const bM = measureMathNode(ctx, node.base, fontSize, fontFamily);
      drawMathNode(ctx, node.base, x, baselineY, fontSize, fontFamily, rng, jitter, inkAlpha);
      const sSize = fontSize * 0.62;
      const sx = x + bM.width + fontSize * 0.02;
      let maxW = 0;
      if (node.sup) {
        const wSup = drawMathNode(ctx, node.sup, sx, baselineY - bM.ascent * 0.56, sSize, fontFamily, rng, jitter, inkAlpha);
        if (wSup > maxW) maxW = wSup;
      }
      if (node.sub) {
        const wSub = drawMathNode(ctx, node.sub, sx, baselineY + bM.descent * 0.55 + sSize * 0.36, sSize, fontFamily, rng, jitter, inkAlpha);
        if (wSub > maxW) maxW = wSub;
      }
      return bM.width + maxW + fontSize * 0.04;
    }

    case 'frac': {
      const fSize = fontSize * 0.74;
      const numM = measureMathNode(ctx, node.num, fSize, fontFamily);
      const denM = measureMathNode(ctx, node.den, fSize, fontFamily);
      const barPad = fontSize * 0.16;
      const boxW = Math.max(numM.width, denM.width) + barPad * 2;
      const axisY = baselineY - fontSize * 0.3;
      const gap = fontSize * 0.11;

      const numX = x + fontSize * 0.06 + (boxW - numM.width) / 2;
      const numBaseY = axisY - gap - numM.descent;
      drawMathNode(ctx, node.num, numX, numBaseY, fSize, fontFamily, rng, jitter, inkAlpha);

      const denX = x + fontSize * 0.06 + (boxW - denM.width) / 2;
      const denBaseY = axisY + gap + denM.ascent;
      drawMathNode(ctx, node.den, denX, denBaseY, fSize, fontFamily, rng, jitter, inkAlpha);

      // Hand-drawn fraction line
      drawHandLine(
        ctx,
        x + fontSize * 0.08,
        axisY,
        x + fontSize * 0.04 + boxW,
        axisY,
        Math.max(3.2, fontSize * 0.048),
        rng,
        inkAlpha * 0.96
      );
      return boxW + fontSize * 0.12;
    }

    case 'sqrt': {
      const bSize = fontSize * 0.94;
      const bodyM = measureMathNode(ctx, node.body, bSize, fontFamily);
      const hookW = fontSize * 0.48;
      const topY = baselineY - bodyM.ascent - fontSize * 0.12;
      const botY = baselineY + bodyM.descent * 0.5;
      const lw = Math.max(3.2, fontSize * 0.048);

      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${inkAlpha.toFixed(3)})`;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x + hookW * 0.08, baselineY - fontSize * 0.28);
      ctx.lineTo(x + hookW * 0.32, baselineY - fontSize * 0.34);
      ctx.lineTo(x + hookW * 0.56, botY);
      ctx.lineTo(x + hookW * 0.92, topY);
      ctx.lineTo(x + hookW + bodyM.width + fontSize * 0.08, topY + rng.uniform(-2, 2));
      ctx.stroke();
      ctx.restore();

      if (node.root) {
        drawMathNode(ctx, node.root, x, baselineY - fontSize * 0.46, fontSize * 0.48, fontFamily, rng, jitter, inkAlpha);
      }
      drawMathNode(ctx, node.body, x + hookW + fontSize * 0.02, baselineY, bSize, fontFamily, rng, jitter, inkAlpha);
      return hookW + bodyM.width + fontSize * 0.12;
    }

    case 'delim': {
      const bodyM = measureMathNode(ctx, node.body, fontSize, fontFamily);
      const totalH = bodyM.ascent + bodyM.descent;
      const scaleY = Math.max(1.0, totalH / (fontSize * 0.95));
      let curX = x + fontSize * 0.04;

      const drawBracket = (ch, bx) => {
        ctx.save();
        ctx.font = `${fontSize.toFixed(1)}px "${fontFamily}", serif`;
        ctx.textBaseline = 'middle';
        const midY = baselineY - (bodyM.ascent - bodyM.descent) / 2;
        ctx.translate(bx + fontSize * 0.16, midY);
        ctx.scale(1, Math.min(2.1, scaleY));
        ctx.fillStyle = `rgba(255, 255, 255, ${inkAlpha.toFixed(3)})`;
        ctx.fillText(ch, -fontSize * 0.14, 0);
        ctx.restore();
      };

      if (node.open) {
        drawBracket(node.open, curX);
        curX += fontSize * 0.36;
      }
      const bw = drawMathNode(ctx, node.body, curX, baselineY, fontSize, fontFamily, rng, jitter, inkAlpha);
      curX += bw;
      if (node.close) {
        drawBracket(node.close, curX);
        curX += fontSize * 0.36;
      }
      return curX - x + fontSize * 0.04;
    }

    case 'underline': {
      const bodyM = measureMathNode(ctx, node.body, fontSize, fontFamily);
      const w = drawMathNode(ctx, node.body, x, baselineY, fontSize, fontFamily, rng, jitter, inkAlpha);
      drawHandLine(
        ctx,
        x - 4,
        baselineY + bodyM.descent + fontSize * 0.1,
        x + w + 4,
        baselineY + bodyM.descent + fontSize * 0.12,
        Math.max(3.5, fontSize * 0.05),
        rng,
        inkAlpha * 0.92
      );
      return w;
    }

    case 'overline': {
      const bodyM = measureMathNode(ctx, node.body, fontSize, fontFamily);
      const w = drawMathNode(ctx, node.body, x, baselineY, fontSize, fontFamily, rng, jitter, inkAlpha);
      drawHandLine(
        ctx,
        x,
        baselineY - bodyM.ascent - fontSize * 0.06,
        x + w,
        baselineY - bodyM.ascent - fontSize * 0.06,
        Math.max(3.2, fontSize * 0.045),
        rng,
        inkAlpha * 0.92
      );
      return w;
    }

    default:
      return 0;
  }
}
