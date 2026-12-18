// Dev-only overlay tool: lay a reference screenshot over the screen to line components up.
// Ctrl+Alt+O toggles it. Images come from the git-ignored ./reference folder (or a file you pick).
const KEY = 'fruitx:overlay';
interface State { on: boolean; src: string; opacity: number; x: number; y: number; scale: number; diff: boolean }
export function installOverlay() {
  let st: State = { on: false, src: '', opacity: 0.5, x: 0, y: 0, scale: 1, diff: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  const save = () => localStorage.setItem(KEY, JSON.stringify({ ...st, src: st.src.startsWith('blob:') ? '' : st.src }));
  const img = document.createElement('img');
  Object.assign(img.style, { position: 'fixed', left: '0', top: '0', zIndex: '99998', pointerEvents: 'none', transformOrigin: '0 0', display: 'none' });
  const panel = document.createElement('div');
  Object.assign(panel.style, { position: 'fixed', right: '10px', bottom: '10px', zIndex: '99999', background: 'rgba(20,20,20,.9)', color: '#fff', font: '12px sans-serif', padding: '10px', borderRadius: '8px', display: 'none', width: '250px' });
  panel.innerHTML = `<b>Overlay</b> <span style="opacity:.6">(Ctrl+Alt+O)</span>
    <div style="margin:6px 0"><select id="ov-list" style="width:100%"><option value="">— reference/ —</option></select></div>
    <div><input id="ov-file" type="file" accept="image/*" style="width:100%"></div>
    <label>Opacity <input id="ov-op" type="range" min="0" max="1" step="0.05" style="width:100%"></label>
    <label>Scale <input id="ov-sc" type="range" min="0.25" max="2" step="0.01" style="width:100%"></label>
    <label><input id="ov-diff" type="checkbox"> Difference blend</label>
    <div style="opacity:.7;margin-top:4px">Drag with Alt held, or use arrow keys (Shift = 10px) while open.</div>`;
  document.body.append(img, panel);
  const $ = <T extends HTMLElement>(id: string) => panel.querySelector('#' + id) as T;
  const render = () => {
    img.style.display = st.on && st.src ? 'block' : 'none'; panel.style.display = st.on ? 'block' : 'none';
    img.src = st.src; img.style.opacity = String(st.opacity); img.style.transform = `translate(${st.x}px, ${st.y}px) scale(${st.scale})`;
    img.style.mixBlendMode = st.diff ? 'difference' : 'normal';
    $<HTMLInputElement>('ov-op').value = String(st.opacity); $<HTMLInputElement>('ov-sc').value = String(st.scale); $<HTMLInputElement>('ov-diff').checked = st.diff;
    save();
  };
  fetch('/__reference/').then((r) => r.json()).then((files: string[]) => {
    const sel = $<HTMLSelectElement>('ov-list');
    files.forEach((f) => { const o = document.createElement('option'); o.value = '/__reference/' + encodeURIComponent(f); o.textContent = f; sel.append(o); });
  }).catch(() => {});
  $<HTMLSelectElement>('ov-list').onchange = (e) => { st.src = (e.target as HTMLSelectElement).value; render(); };
  $<HTMLInputElement>('ov-file').onchange = (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) { st.src = URL.createObjectURL(f); render(); } };
  $<HTMLInputElement>('ov-op').oninput = (e) => { st.opacity = +(e.target as HTMLInputElement).value; render(); };
  $<HTMLInputElement>('ov-sc').oninput = (e) => { st.scale = +(e.target as HTMLInputElement).value; render(); };
  $<HTMLInputElement>('ov-diff').onchange = (e) => { st.diff = (e.target as HTMLInputElement).checked; render(); };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.altKey && e.code === 'KeyO') { e.preventDefault(); st.on = !st.on; render(); return; }
    if (!st.on || !st.src || !e.key.startsWith('Arrow') || (e.target as HTMLElement).closest('input, textarea, [contenteditable]')) return;
    const d = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') st.x -= d; if (e.key === 'ArrowRight') st.x += d; if (e.key === 'ArrowUp') st.y -= d; if (e.key === 'ArrowDown') st.y += d;
    e.preventDefault(); e.stopPropagation(); render();
  }, true);
  window.addEventListener('mousedown', (e) => {
    if (!st.on || !e.altKey || !st.src) return;
    e.preventDefault(); e.stopPropagation();
    const x0 = e.clientX - st.x, y0 = e.clientY - st.y;
    const mv = (ev: MouseEvent) => { st.x = ev.clientX - x0; st.y = ev.clientY - y0; render(); };
    const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  }, true);
  render();
}
