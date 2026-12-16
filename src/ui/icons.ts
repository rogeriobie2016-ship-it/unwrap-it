export const ICON = {
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  muted: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
  note: '<path d="M9 18V5.5L20 3v12.5"/><circle cx="6.3" cy="18" r="2.7"/><circle cx="17.3" cy="15.5" r="2.7"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  next: '<path d="M5 5v14l10-7z" fill="currentColor"/><path d="M19 5v14"/>',
  fold: '<path d="m6 9 6 6 6-6"/>',
  walk: '<circle cx="13" cy="4" r="1.6"/><path d="m7.5 21 3-6.5L9 9l4-1.5 2.5 4 3 1M14 20.5l-1.5-4.5-2-2.5M9 9l-3 2v3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
} as const;

export function icon(path: string) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  return t.content.firstElementChild!;
}
