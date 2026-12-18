// A small RTF reader/writer covering what InText produces and what TextEdit-era files commonly contain:
// bold, italic, underline, font family and size, colour, alignment, tabs, line breaks and document info.

export interface RtfDoc { html: string; meta: { author?: string; title?: string; comments?: string }; deftab: number }

const CP1252: Record<number, number> = { 0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x192, 0x84: 0x201e, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021, 0x88: 0x2c6, 0x89: 0x2030, 0x8a: 0x160, 0x8b: 0x2039, 0x8c: 0x152, 0x8e: 0x17d, 0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014, 0x98: 0x2dc, 0x99: 0x2122, 0x9a: 0x161, 0x9b: 0x203a, 0x9c: 0x153, 0x9e: 0x17e, 0x9f: 0x178 };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const FONT_STACKS: Record<string, string> = {
  'Helvetica': 'Helvetica, Arial, Arimo, "Liberation Sans", sans-serif',
  'Helvetica Neue': '"Helvetica Neue", Helvetica, Arial, Arimo, sans-serif',
  'Lucida Grande': '"Lucida Grande", "Lucida Sans Unicode", "FX Sans", sans-serif',
  'Times': 'Times, "Times New Roman", Tinos, "Liberation Serif", serif',
  'Courier': 'Courier, "Courier New", Cousine, "Liberation Mono", monospace',
  'Monaco': 'Monaco, "DejaVu Sans Mono", "FX Mono", Menlo, monospace',
  'Georgia': 'Georgia, Tinos, serif',
  'Verdana': 'Verdana, "DejaVu Sans", "FX Sans", sans-serif',
  'Gill Sans': '"Gill Sans", "Gill Sans MT", Arimo, sans-serif',
  'Baskerville': 'Baskerville, "Baskerville Old Face", Tinos, serif',
  'Marker Felt': '"Marker Felt", "Comic Sans MS", "Chalkboard", cursive',
  'Futura': 'Futura, "Century Gothic", Arimo, sans-serif',
};
export const FONT_FAMILIES = Object.keys(FONT_STACKS);
export function normFont(name: string): string {
  const n = name.replace(/-(Roman|Regular|Bold|Italic|Oblique|BoldItalic|BoldOblique|Light|Book|Medium)$/i, '');
  if (/^TimesNewRoman|^Times New Roman/i.test(n)) return 'Times';
  if (/^ArialMT$|^Arial$/i.test(n)) return 'Helvetica';
  if (/^CourierNew/i.test(n)) return 'Courier';
  if (/^LucidaGrande/i.test(n)) return 'Lucida Grande';
  if (/^HelveticaNeue/i.test(n)) return 'Helvetica Neue';
  return n;
}
export function fontStack(family: string): string { return FONT_STACKS[family] ?? `"${family}", ${FONT_STACKS.Helvetica}`; }
export function familyFromCss(css: string): string {
  const first = css.split(',')[0].trim().replace(/^["']|["']$/g, '');
  return first || 'Helvetica';
}

interface St { b: boolean; i: boolean; ul: boolean; fs: number; f: number; cf: number; skip: boolean; dest: string | null; uc: number }

export function parseRtf(src: string): RtfDoc {
  const fonts: Record<number, string> = {}; const colors: string[] = [''];
  const meta: RtfDoc['meta'] = {};
  let deftab = 720;
  const paras: { align: string; html: string }[] = [];
  let cur = ''; let align = 'left';
  const stack: St[] = [];
  let st: St = { b: false, i: false, ul: false, fs: 24, f: 0, cf: 0, skip: false, dest: null, uc: 1 };
  let destText = ''; let colorBuf = { r: 0, g: 0, b: 0, set: false }; let fontNum = 0;
  let skipChars = 0;
  let runText = ''; let runKey = '';
  const styleKey = () => `${st.b}|${st.i}|${st.ul}|${st.fs}|${st.f}|${st.cf}`;
  const flushRun = () => {
    if (!runText) return;
    const [b, i, ul, fs, f, cf] = runKey.split('|');
    const css: string[] = [];
    const fam = fonts[+f]; if (fam) css.push(`font-family: ${fontStack(fam)}`);
    css.push(`font-size: ${(+fs / 2) * (4 / 3)}px`);
    const col = colors[+cf]; if (col) css.push(`color: ${col}`);
    let h = runText;
    if (b === 'true') h = `<b>${h}</b>`; if (i === 'true') h = `<i>${h}</i>`; if (ul === 'true') h = `<u>${h}</u>`;
    cur += `<span style="${css.join('; ')}">${h}</span>`;
    runText = '';
  };
  const emit = (t: string, raw = false) => {
    if (st.skip) return;
    if (st.dest) { destText += t; return; }
    const k = styleKey();
    if (k !== runKey) { flushRun(); runKey = k; }
    runText += raw ? t : esc(t);
  };
  const endPara = () => { flushRun(); paras.push({ align, html: cur || '<br>' }); cur = ''; };
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (skipChars > 0 && c !== '{' && c !== '}' && c !== '\\') { skipChars--; i++; continue; }
    if (c === '{') { stack.push({ ...st }); i++; continue; }
    if (c === '}') {
      if (st.dest === 'fonttbl-entry' || (st.dest === 'fonttbl' && destText.trim())) { const name = destText.replace(/;\s*$/, '').trim(); if (name) fonts[fontNum] = normFont(name); destText = ''; }
      if (st.dest && ['title', 'author', 'doccomm'].includes(st.dest)) { const v = destText.trim(); if (st.dest === 'title') meta.title = v; else if (st.dest === 'author') meta.author = v; else meta.comments = v; destText = ''; }
      st = stack.pop() ?? st; i++; continue;
    }
    if (c === '\\') {
      const nx = src[i + 1];
      if (nx === '\\' || nx === '{' || nx === '}') { emit(nx); i += 2; continue; }
      if (nx === "'") { const code = parseInt(src.substr(i + 2, 2), 16); if (skipChars > 0) skipChars--; else emit(String.fromCharCode(CP1252[code] ?? code)); i += 4; continue; }
      if (nx === '~') { emit('\u00a0'); i += 2; continue; }
      if (nx === '-') { i += 2; continue; }
      if (nx === '_') { emit('-'); i += 2; continue; }
      if (nx === '*') { st.skip = true; i += 2; continue; }
      if (nx === '\n' || nx === '\r') { if (!st.dest && !st.skip) endPara(); i += 2; continue; }
      const m = /^\\([a-zA-Z]+)(-?\d+)? ?/.exec(src.slice(i, i + 40));
      if (!m) { i++; continue; }
      const word = m[1]; const arg = m[2] != null ? parseInt(m[2], 10) : null;
      i += m[0].length;
      switch (word) {
        case 'fonttbl': st.dest = 'fonttbl'; destText = ''; break;
        case 'colortbl': st.dest = 'colortbl'; colorBuf = { r: 0, g: 0, b: 0, set: false }; break;
        case 'stylesheet': case 'listtable': case 'listoverridetable': case 'expandedcolortbl': case 'pict': case 'fldinst': st.skip = true; break;
        case 'info': st.dest = 'info'; break;
        case 'title': case 'author': case 'doccomm': st.dest = word; st.skip = false; destText = ''; break;
        case 'operator': case 'company': case 'creatim': case 'revtim': case 'keywords': case 'subject': st.skip = true; break;
        case 'f': if (st.dest === 'fonttbl' || st.dest === 'fonttbl-entry') { fontNum = arg ?? 0; st.dest = 'fonttbl-entry'; destText = ''; } else st.f = arg ?? 0; break;
        case 'red': colorBuf.r = arg ?? 0; colorBuf.set = true; break;
        case 'green': colorBuf.g = arg ?? 0; colorBuf.set = true; break;
        case 'blue': colorBuf.b = arg ?? 0; colorBuf.set = true; break;
        case 'b': st.b = arg !== 0; break;
        case 'i': st.i = arg !== 0; break;
        case 'ul': st.ul = arg !== 0; break;
        case 'ulnone': st.ul = false; break;
        case 'plain': st.b = false; st.i = false; st.ul = false; st.fs = 24; st.cf = 0; break;
        case 'fs': st.fs = arg ?? 24; break;
        case 'cf': st.cf = arg ?? 0; break;
        case 'ql': align = 'left'; break;
        case 'qc': align = 'center'; break;
        case 'qr': align = 'right'; break;
        case 'qj': align = 'justify'; break;
        case 'pard': align = 'left'; break;
        case 'par': if (!st.dest && !st.skip) endPara(); break;
        case 'line': emit('<br>', true); break;
        case 'tab': emit('\t'); break;
        case 'deftab': deftab = arg ?? 720; break;
        case 'uc': st.uc = arg ?? 1; break;
        case 'u': { let code = arg ?? 63; if (code < 0) code += 65536; emit(String.fromCharCode(code)); skipChars = st.uc; break; }
        case 'emdash': emit('—'); break; case 'endash': emit('–'); break;
        case 'lquote': emit('‘'); break; case 'rquote': emit('’'); break;
        case 'ldblquote': emit('“'); break; case 'rdblquote': emit('”'); break;
        case 'bullet': emit('•'); break;
        default: break;
      }
      continue;
    }
    if (c === '\n' || c === '\r') { i++; continue; }
    if (st.dest === 'colortbl') {
      if (c === ';') { colors.push(colorBuf.set ? `rgb(${colorBuf.r}, ${colorBuf.g}, ${colorBuf.b})` : ''); colorBuf = { r: 0, g: 0, b: 0, set: false }; }
      i++; continue;
    }
    if (st.dest === 'info') { i++; continue; }
    if (st.dest === 'fonttbl-entry' && c === ';') { const name = destText.trim(); if (name) fonts[fontNum] = normFont(name); destText = ''; st.dest = 'fonttbl'; i++; continue; }
    emit(c); i++;
  }
  flushRun();
  if (cur) paras.push({ align, html: cur });
  // drop the leading empty colour slot handling: colours[0] is "auto"
  const html = paras.map((p) => `<div${p.align !== 'left' ? ` style="text-align: ${p.align}"` : ''}>${p.html}</div>`).join('');
  return { html: html || '<div><br></div>', meta, deftab };
}

/** Serialise an InText rich-text editor DOM into RTF. */
export function htmlToRtf(root: HTMLElement, meta: RtfDoc['meta'], deftab = 560): string {
  const fonts: string[] = []; const colors: string[] = [];
  const fontIdx = (f: string) => { const n = familyFromCss(f); let i = fonts.indexOf(n); if (i < 0) { fonts.push(n); i = fonts.length - 1; } return i; };
  const colorIdx = (c: string) => { if (!c) return 0; let i = colors.indexOf(c); if (i < 0) { colors.push(c); i = colors.length - 1; } return i + 1; };
  fontIdx('Helvetica');
  let body = '';
  const escText = (t: string) => t.replace(/\\/g, '\\\\').replace(/{/g, '\\{').replace(/}/g, '\\}').replace(/\t/g, '\\tab ').replace(/\u00a0/g, '\\~').replace(/[^\x00-\x7f]/g, (ch) => `\\uc0\\u${ch.charCodeAt(0)} `);
  let lastKey = '';
  const run = (text: string, el: Element | null) => {
    const cs = el ? getComputedStyle(el) : null;
    const b = cs ? (parseInt(cs.fontWeight, 10) >= 600 || cs.fontWeight === 'bold') : false;
    const it = cs ? cs.fontStyle === 'italic' : false;
    const ul = cs ? /underline/.test(cs.textDecorationLine || (cs as any).textDecoration || '') || !!el?.closest('u') : false;
    const fs = cs ? Math.round(parseFloat(cs.fontSize) * 0.75 * 2) : 24;
    const f = cs ? fontIdx(cs.fontFamily) : 0;
    const col = cs ? cs.color : '';
    const cf = col && col !== 'rgb(0, 0, 0)' ? colorIdx(col) : 0;
    const key = `\\f${f}\\fs${fs}\\cf${cf}${b ? '\\b' : '\\b0'}${it ? '\\i' : '\\i0'}${ul ? '\\ul' : '\\ulnone'}`;
    if (key !== lastKey) { body += key + ' '; lastKey = key; }
    body += escText(text);
  };
  const walkInline = (n: Node) => {
    if (n.nodeType === 3) { if (n.textContent) run(n.textContent, n.parentElement); return; }
    if (!(n instanceof HTMLElement)) return;
    if (n.tagName === 'BR') { if (n.nextSibling || n.parentElement?.childNodes.length !== 1) body += '\\\n'; return; }
    if (n.tagName === 'DIV' || n.tagName === 'P') { para(n); return; }
    n.childNodes.forEach(walkInline);
  };
  const para = (el: HTMLElement) => {
    const a = getComputedStyle(el).textAlign;
    body += `\\pard\\tx${deftab}\\tx${deftab * 2}\\tx${deftab * 3}\\tx${deftab * 4}\\tx${deftab * 5}\\tx${deftab * 6}${a === 'center' ? '\\qc' : a === 'right' || a === 'end' ? '\\qr' : a === 'justify' ? '\\qj' : '\\ql'}\\qnatural\\pardirnatural\n`;
    lastKey = '';
    el.childNodes.forEach(walkInline);
    body += '\\\n';
  };
  const kids = Array.from(root.childNodes);
  let pendingInline: Node[] = [];
  const flushInline = () => {
    if (!pendingInline.length) return;
    body += `\\pard\\ql\\qnatural\n`; lastKey = '';
    pendingInline.forEach(walkInline); body += '\\\n'; pendingInline = [];
  };
  for (const k of kids) {
    if (k instanceof HTMLElement && (k.tagName === 'DIV' || k.tagName === 'P')) { flushInline(); para(k); }
    else pendingInline.push(k);
  }
  flushInline();
  body = body.replace(/\\\n$/, '');
  const ft = fonts.map((f, i) => `\\f${i}\\fnil\\fcharset0 ${f};`).join('');
  const ct = colors.map((c) => { const m = c.match(/\d+/g) ?? ['0', '0', '0']; return `\\red${m[0]}\\green${m[1]}\\blue${m[2]};`; }).join('');
  const info = meta.title || meta.author || meta.comments
    ? `{\\info${meta.title ? `{\\title ${escText(meta.title)}}` : ''}${meta.author ? `{\\author ${escText(meta.author)}}` : ''}${meta.comments ? `{\\doccomm ${escText(meta.comments)}}` : ''}}\n` : '';
  return `{\\rtf1\\ansi\\ansicpg1252\\cocoartf1038\\cocoasubrtf360\n{\\fonttbl${ft}}\n{\\colortbl;${ct}}\n${info}\\margl1440\\margr1440\\vieww9000\\viewh8400\\viewkind0\\deftab${deftab}\n${body}}`;
}

export function plainFromHtml(root: HTMLElement): string {
  return root.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, '');
}
export function htmlFromPlain(text: string): string {
  return text.split('\n').map((l) => `<div>${l ? esc(l) : '<br>'}</div>`).join('');
}
