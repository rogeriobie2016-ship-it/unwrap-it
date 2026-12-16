// Everything about music on the page: the jukebox behind the note button, the little player for a real song,
// and the field to put a song in a gift. Spotify, Apple Music and YouTube are only contacted after somebody
// asks for a song.
import { jukebox, PLAYLISTS } from '../music';
import { checkSong, isShort, LISTS, readSong, SERVICE, SONGS, spotifyName, tune, type Option, type Service } from '../songs';
import { btn, h, store } from './dom';
import { ICON, icon } from './icons';

const player = document.getElementById('player')!;
const box = document.getElementById('jukebox')!;
/** The page calls this when the player opens or closes, to make room for it. */
export const onPlayer = { changed: () => {} };

let current: { code: string; service: Service } | null = null;

// Spotify's player only starts by itself when it is asked through Spotify's own script.
interface SpotifyPlayer {
  addListener(type: string, fn: (e: { data: { isPaused?: boolean; isBuffering?: boolean; position?: number } }) => void): void;
  play(): void;
  destroy(): void;
}
interface SpotifyApi {
  createController(el: HTMLElement, options: { uri: string; width: string; height: number }, ready: (c: SpotifyPlayer) => void): void;
}
let spotifyApi: Promise<SpotifyApi> | null = null;
let spotify: SpotifyPlayer | null = null;

function loadSpotify() {
  spotifyApi ??= new Promise<SpotifyApi>((ok, no) => {
    Object.assign(window, { onSpotifyIframeApiReady: ok });
    setTimeout(no, 8000);
    document.head.append(h('script', { src: 'https://open.spotify.com/embed/iframe-api/v1', async: true, onerror: no }));
  });
  spotifyApi.catch(() => (spotifyApi = null));
  return spotifyApi;
}

function frame(o: Option, title: string) {
  return h('iframe', {
    src: o.embed,
    title,
    height: o.height,
    allow: 'autoplay; encrypted-media; fullscreen; clipboard-write',
    referrerpolicy: 'strict-origin-when-cross-origin',
  });
}

/** The cabin keeps playing until Spotify really makes a sound: some browsers want one more tap first. */
function spotifyFrame(o: Option, title: string) {
  const slot = h('div');
  const holder = h('div', { class: 'spotify', style: `height:${o.height}px` }, slot);
  loadSpotify()
    .then((api) => {
      if (!holder.isConnected) return;
      api.createController(slot, { uri: o.uri!, width: '100%', height: o.height }, (c) => {
        if (!holder.isConnected) return;
        spotify = c;
        holder.querySelector('iframe')?.setAttribute('title', title);
        c.addListener('ready', () => c.play());
        c.addListener('playback_update', ({ data }) => {
          if (spotify === c && !data.isPaused && (data.position ?? 0) > 0) jukebox.hold(true);
        });
      });
    })
    .catch(() => {
      if (holder.isConnected) holder.replaceChildren(frame(o, title));
    });
  return holder;
}

function endSpotify() {
  try {
    spotify?.destroy();
  } catch {
    /* its frame is already gone */
  }
  spotify = null;
}

export function stopSong() {
  current = null;
  endSpotify();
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
  endSpotify();
  jukebox.hold(!o.uri);
  const title = `${t.title} on ${SERVICE[o.service]}`;
  player.replaceChildren(
    h(
      'div',
      { class: 'head' },
      h('span', {}, t.title),
      h('a', { href: o.open, target: '_blank', rel: 'noopener' }, 'Open app'),
      h('button', { class: 'iconbtn fold', type: 'button', onclick: () => foldPlayer(!player.classList.contains('folded')) }, icon(ICON.fold)),
      h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Stop the song', onclick: stopSong }, icon(ICON.close)),
    ),
    o.uri ? spotifyFrame(o, title) : frame(o, title),
    o.uri ? h('p', { class: 'note' }, 'Short previews? Log in to Spotify in this browser, or tap Open app.') : '',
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
  const own = !!value && ![...SONGS, ...LISTS].some((s) => s.id === value);
  const select = h(
    'select',
    {},
    h('option', { value: '' }, none),
    h('option', { value: 'own', selected: own }, 'Paste my own song or playlist…'),
    h('optgroup', { label: 'Playlists' }, ...LISTS.map((l) => h('option', { value: l.id, selected: l.id === value }, `${l.title} – Spotify`))),
    h('optgroup', { label: 'Songs' }, ...SONGS.map((s) => h('option', { value: s.id, selected: s.id === value }, `${s.title} – ${s.by}`))),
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
    if (!code) {
      const text = input.value.trim();
      return say(isShort(text) ? 'That’s a short link. Open it once, then paste the long address it takes you to.' : text ? 'That doesn’t look like a song, album or playlist link yet.' : '');
    }
    say(`Got it: ${tune(code)!.title}.`);
    void spotifyName(code).then((name) => {
      if (readSong(input.value) !== code || name === undefined) return;
      say(name ? `Got it: ${name}, on Spotify.` : 'Spotify won’t show this one to other people. If it’s your playlist, make it public first.');
    });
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
