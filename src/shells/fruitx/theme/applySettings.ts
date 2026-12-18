import { highlightColor, type Settings } from '../../../core/settings';

/** Appearance settings that show up as classes and CSS variables on the root element. */
export function applySettingsToDom(s: Settings, root: HTMLElement = document.documentElement) {
  root.classList.toggle('graphite', s.appearance === 'Graphite');
  root.classList.toggle('arrows-together', s.scrollArrows === 'together');
  root.classList.toggle('arrows-ends', s.scrollArrows === 'ends');
  root.classList.toggle('smooth-scroll', s.smoothScroll);
  root.style.setProperty('--highlight', highlightColor(s));
  const sm = { auto: ['subpixel-antialiased', '0'], standard: ['antialiased', '0'], light: ['antialiased', '0'], medium: ['subpixel-antialiased', '0.15px'], strong: ['subpixel-antialiased', '0.3px'] }[s.fontSmoothing];
  root.style.setProperty('--smoothing', sm[0]);
  root.style.setProperty('--text-stroke', sm[1]);
  root.classList.toggle('font-light', s.fontSmoothing === 'light');
}
