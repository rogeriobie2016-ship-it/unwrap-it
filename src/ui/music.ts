// Everything about music on the page: the jukebox behind the note button, the little player for a real song,
// and the field to put a song in a gift. Spotify, Apple Music and YouTube are only contacted after somebody
// asks for a song.
import { jukebox, PLAYLISTS } from '../music';
import { checkSong, readSong, SERVICE, SONGS, tune, type Option, type Service } from '../songs';
import { btn, h, store } from './dom';
import { ICON, icon } from './icons';

const player = document.getElementById('player')!;
const box = document.getElementById('jukebox')!;
/** The page calls this when the player opens or closes, to make room for it. */
export const onPlayer = { changed: () => {} };

let current: { code: string; service: Service } | null = null;

export function stopSong() {
  current = null;
  player.hidden = true;
  player.replaceChildren();
  jukebox.hold(false);
  onPlayer.changed();
}

/** On a phone the player covers the scene, so it folds down to its title while a gift opens. */
export function foldPlayer(yes = innerWidth < 860) {
  player.classList.toggle('folded', yes);
  const b = player.querySelector('.fold');
  b?.setAttribute('aria-expanded', String(!yes));
  b?.setAttribute('aria-label', yes ? 'Show the player' : 'Fold the player');
  onPlayer.changed();
}

/** Puts a real song in the corner, in whatever this person listens with. */
export function playSong(code: string, service?: Service) {
  const t = tune(code);
  if (!t) return;
  const mine = service ?? store.get<Service | ''>('service', '');
  const o: Option = t.options.find((x) => x.service === mine) ?? t.options[0]!;
  if (service) store.set('service', service);
  if (current?.code === code && current.service === o.service) return;
  current = { code, service: o.service };
  jukebox.hold(true);
  player.replaceChildren(
    h(
      'div',
      { class: 'head' },
      h('span', {}, t.title),
      h('a', { href: o.open, target: '_blank', rel: 'noopener' }, 'Open app'),
      h('button', { class: 'iconbtn fold', type: 'button', onclick: () => foldPlayer(!player.classList.contains('folded')) }, icon(ICON.fold)),
      h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Stop the song', onclick: stopSong }, icon(ICON.close)),
    ),
    h('iframe', {
      src: o.embed,
      title: `${t.title} on ${SERVICE[o.service]}`,
      height: o.height,
      allow: 'autoplay; encrypted-media; fullscreen; clipboard-write',
      referrerpolicy: 'strict-origin-when-cross-origin',
    }),
  );
  player.hidden = false;
  foldPlayer(false);
}

/** "Play it on…", one button per service. */
export function songButtons(code: string): HTMLElement {
  const t = tune(code)!;
  return h('div', { class: 'row' }, ...t.options.map((o) => btn(SERVICE[o.service], 'white', () => playSong(code, o.service))));
}

/** A list of songs, or a link of your own. */
export function songField(value: string, label: string, none: string, onPick: (code: string) => void) {
  const own = !!value && !SONGS.some((s) => s.id === value);
  const select = h(
    'select',
    {},
    h('option', { value: '' }, none),
    ...SONGS.map((s) => h('option', { value: s.id, selected: s.id === value }, `${s.title} – ${s.by}`)),
    h('option', { value: 'own', selected: own }, 'Paste my own link…'),
  );
  const input = h('input', { type: 'url', placeholder: 'Spotify, Apple Music or YouTube link', 'aria-label': 'Link to a song or a playlist', value: own ? (tune(value)?.options[0]?.open ?? '') : '' });
  const note = h('p', { class: 'small', role: 'status' });
  const out = h('div', { class: 'field' }, h('label', {}, label, select), input, note);
  input.hidden = !own;
  note.hidden = true;
  const say = (text: string) => {
    note.textContent = text;
    note.hidden = !text;
  };
  select.addEventListener('change', () => {
    input.hidden = select.value !== 'own';
    say('');
    if (select.value === 'own') {
      onPick('');
      input.focus();
    } else onPick(checkSong(select.value));
  });
  input.addEventListener('input', () => {
    const code = readSong(input.value);
    onPick(code);
    say(code ? `Got it: ${tune(code)!.title}.` : input.value.trim() ? 'That doesn’t look like a song, album or playlist link yet.' : '');
  });
  return out;
}

export function toggleJukebox(button: HTMLElement, open = box.hidden) {
  box.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
  if (open) drawJukebox();
}

function drawJukebox() {
  const now = h('p', { 'aria-live': 'polite' });
  const toggle = h('button', { class: 'iconbtn', type: 'button', onclick: () => jukebox.set(!jukebox.on) });
  const next = h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Next song', onclick: () => jukebox.next() }, icon(ICON.next));
  const lists = PLAYLISTS.map((p) =>
    h(
      'button',
      {
        type: 'button',
        onclick: () => {
          if (!player.hidden) stopSong();
          if (!jukebox.on) jukebox.set(true);
          jukebox.play(p.id);
          store.set('playlist', p.id);
        },
      },
      h('b', {}, p.name),
      h('span', {}, p.note),
    ),
  );
  const draw = () => {
    const song = !player.hidden;
    now.textContent = song ? 'Your song is playing' : jukebox.on ? jukebox.song : 'Silence. Suspicious.';
    toggle.replaceChildren(icon(jukebox.on ? ICON.pause : ICON.play));
    toggle.setAttribute('aria-label', jukebox.on ? 'Pause the music' : 'Play the music');
    toggle.hidden = next.hidden = song;
    lists.forEach((b, i) => b.setAttribute('aria-pressed', String(!song && jukebox.on && PLAYLISTS[i] === jukebox.list)));
  };
  jukebox.onChange(draw);
  draw();
  box.replaceChildren(
    h('div', { class: 'now' }, now, toggle, next),
    h('div', { class: 'lists', role: 'group', 'aria-label': 'Playlists' }, ...lists),
    songField(current?.code ?? '', 'Or play the real thing', 'Pick a song', (code) => {
      if (code) playSong(code);
      else if (!player.hidden) stopSong();
      draw();
    }),
  );
  if (!player.hidden && current) box.append(songButtons(current.code));
}
