// Screen coordinate helpers. In "Authentic resolution" mode the desktop is drawn at 1280×800 and scaled,
// so pointer positions must be converted back into desktop pixels.
export const geom = { scale: 1, left: 0, top: 0 };
export function toScreen(clientX: number, clientY: number) {
  return { x: (clientX - geom.left) / geom.scale, y: (clientY - geom.top) / geom.scale };
}
export function screenSize() {
  const el = document.getElementById('fx-screen');
  return { w: el?.clientWidth ?? window.innerWidth, h: el?.clientHeight ?? window.innerHeight };
}
export function rectOf(el: Element) {
  const r = el.getBoundingClientRect();
  const a = toScreen(r.left, r.top);
  return { x: a.x, y: a.y, w: r.width / geom.scale, h: r.height / geom.scale };
}
