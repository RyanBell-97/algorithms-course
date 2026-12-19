// Drawing primitives for course-authored SVG. Never interpolate learner input.
export const ink = 'var(--text)';
export const muted = 'var(--text-secondary)';
export const rule = 'var(--border)';
export const paper = 'var(--surface)';
export const idle = 'var(--surface-raised)';
export const teal = 'var(--accent)';
export const blue = 'var(--info)';
export const gold = 'var(--warning)';
export const coral = 'var(--danger)';
export const soft = 'var(--accent-soft)';
export const warm = 'var(--warning-soft)';
export const cool = 'var(--info-soft)';

export function panel(description: string, height: number, body: string) {
  const label = description.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 ${height}" role="img" aria-label="${label}">${body}</svg>`;
}

export function text(x: number, y: number, value: string | number, color = ink, size = 14, weight = 500, anchor = 'start') {
  const label = String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${label}</text>`;
}

export function center(x: number, y: number, value: string | number, color = ink, size = 14, weight = 600) {
  return text(x, y, value, color, size, weight, 'middle');
}

export function rect(x: number, y: number, w: number, h: number, fill: string, stroke = 'none', r = 5) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
}

export function path(d: string, stroke: string, width = 1.5, dash = '', fill = 'none') {
  return `<path d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"
    stroke-dasharray="${dash || 'none'}" fill="${fill}"/>`;
}

export function dot(x: number, y: number, radius: number, fill: string, stroke = 'none', width = 1.5) {
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}

export function repeat(n: number, draw: (i: number) => string) {
  return Array.from({ length: n }, (_, i) => draw(i)).join('');
}

export function cell(x: number, y: number, value: number | string, tone = muted, w = 36, h = w) {
  const bg = tone === gold ? warm : tone === teal ? soft : tone === blue ? cool : idle;
  return rect(x - w / 2, y - h / 2, w, h, bg, tone === muted ? rule : tone)
    + center(x, y + 5, value, tone, w > 30 ? 17 : 14, 650);
}

export function heading(value: string, aside = '') {
  return text(18, 28, value, ink, 16, 650) + text(302, 28, aside, muted, 13, 500, 'end');
}
