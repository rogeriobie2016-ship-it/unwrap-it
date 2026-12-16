// Small helpers for building the page. Text always goes in as text nodes, never as HTML,
// so a letter that arrives inside a link cannot inject anything.

type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown> & { class?: string; onclick?: (e: MouseEvent) => void };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false || value === null) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, String(value));
  }
  for (const c of children) if (c) el.append(c);
  return el;
}

export function btn(label: string, kind: 'primary' | 'white' | 'line' | 'text' | 'line answer', onclick: (e: MouseEvent) => void) {
  return h('button', { class: `btn ${kind}`, type: 'button', onclick }, label);
}

/** A short confirmation that goes away by itself. */
export function toast(message: string) {
  const el = document.getElementById('toast')!;
  el.textContent = message;
  el.classList.add('on');
  clearTimeout(Number(el.dataset.timer));
  el.dataset.timer = String(setTimeout(() => el.classList.remove('on'), 2600));
}

export async function copy(text: string, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    const area = h('textarea', { class: 'sr' });
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    toast(ok ? message : 'Your browser blocked copying. Select the text and copy it by hand.');
  }
}

/** localStorage that shrugs when a browser blocks it. */
export const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem(`unwrap.${key}`);
      return v === null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(`unwrap.${key}`, JSON.stringify(value));
    } catch {
      /* private mode: the app works, it just forgets */
    }
  },
};
