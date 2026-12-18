// The flow: what is on screen, what each button does. Every screen is described twice, once as HTML for
// phones and computers and once as a panel for headsets, and both call the same functions.
import './ui/style.css';
import { setMuted, sfx, sleepAudio, wakeAudio } from './audio';
import { EVENT, HOUSE, logoSvg, SANS, type Tint } from './brand';
import { giftTag, photoCard, portrait, quizCard, RARITY_TINT, winCard, wishlistPoster, wishlistTitle } from './cards';
import { giftById, PRICE, type Gift } from './gifts/bank';
import { giftUrl, LIMITS, newChainId, nextInChain, parseHash, thanksUrl, wishUrl, type GiftLink, type ThanksLink, type WishLink } from './links';
import { canRecord, canShareFile, download, recordVoice, share, shrinkPhoto, toFile, VOICE_SECONDS, type Recording } from './media';
import { drawMovie, movieFor, MOVIES, photoRoom, type Movie } from './movies';
import { jukebox, PLAYLISTS } from './music';
import { PERSONAS, pickQuestions, score, type Answer, type Result } from './quiz';
import { BASE_ODDS, Bag, random } from './rng';
import type { PanelSpec } from './scene/Panel';
import type { Shape } from './scene/Package';
import { SECRETS } from './scene/secrets';
import { Cancelled, Stage } from './scene/Stage';
import { tune } from './songs';
import { btn, copy, h, store, toast } from './ui/dom';
import { ICON, icon } from './ui/icons';
import { isStep } from './scene/walk';
import { foldPlayer, onPlayer, songButtons, songField, stopSong, toggleJukebox } from './ui/music';
import { supportedModes, XRPlay, type XRMode } from './xr/xr';

type Mode = 'give' | 'receive';
type Chain = Pick<GiftLink, 'chain' | 'link' | 'trail'>;
interface Draft {
  from: string;
  to: string;
  letter: string;
  secret: boolean;
  song: string;
  photo: HTMLCanvasElement | null;
  voice: File | null;
}

const RARITY = { common: 'Common', rare: 'Rare', legendary: 'Legendary' };
const SECRET = 'a secret friend';
const BASE = location.origin + location.pathname;

const sheet = document.getElementById('sheet')!;
const bar = document.getElementById('bar')!;
const live = document.getElementById('live')!;
const player = document.getElementById('player')!;
const jukeboxEl = document.getElementById('jukebox')!;
const walkEl = document.getElementById('walk')!;
const dock = document.getElementById('dock')!;

const bag = new Bag();
let stage: Stage;
let xr: XRPlay;
let modes: XRMode[] = [];
let mode: Mode = 'give';
let weirder = 0;
/** Somebody touched everything they were told not to touch. */
let lucky = false;
let chain: Chain | null = null;
let busy = false;
let onBox: ((i: number) => void) | null = null;
let panelAction: Record<string, () => void> = {};
let leave: (() => void) | null = null;
let myName = store.get('name', '');
let wishes: string[] = store.get<string[]>('wishes', []).filter((id) => giftById(id));

const initialOf = (name: string) => (Array.from(name.trim())[0] ?? '').toUpperCase();
const others = (n: number) => (n === 1 ? '1 thing' : `${n} things`);

// ——— showing things ———

interface Screen {
  tint?: Tint;
  body: (Node | string | null | false)[];
  actions?: (Node | null | false)[];
  tall?: boolean;
  panel?: Omit<PanelSpec, 'buttons' | 'tint'> & { buttons: [label: string, kind: PanelSpec['buttons'][number]['kind'], run: () => void][] };
  /** Opening presents, one after the other: the sheet stays aside if that is how this person likes it, with this one button. */
  aside?: { name: string; quick: [label: string, run: () => void] };
  /** One of the two menus: nothing to hide, and no button back to itself. */
  menu?: boolean;
  /** Runs when the next screen replaces this one. */
  leave?: () => void;
}

/** People who want to look at the present and not at a form. */
let tidy = store.get('tidy', false);

/** Slides the sheet out of the picture. A button with its name brings it back. */
function putAside(s: Screen, yes: boolean, focus = true) {
  sheet.classList.toggle('away', yes);
  dock.hidden = !yes;
  if (yes) {
    const name = s.aside?.name ?? 'Menu';
    const back = h('button', { class: 'btn back', type: 'button', 'aria-label': `Show the menu: ${name}`, onclick: () => remember(s, false) }, h('span', {}, name), icon(ICON.fold));
    dock.dataset.tint = s.tint ?? 'gold';
    dock.replaceChildren(back, ...(s.aside ? [btn(s.aside.quick[0], 'white', s.aside.quick[1])] : []));
    if (focus) back.focus({ preventScroll: true });
  } else if (focus) sheet.querySelector<HTMLElement>('.scroll')?.focus({ preventScroll: true });
  measure();
}
function remember(s: Screen, yes: boolean) {
  if (s.aside) store.set('tidy', (tidy = yes));
  putAside(s, yes);
}

/** The buttons most people do not need, behind one that says so. */
function more(...buttons: HTMLElement[]) {
  buttons.forEach((b) => (b.hidden = true));
  const open = btn('More fun', 'line', () => {
    open.hidden = true;
    buttons.forEach((b) => (b.hidden = false));
    buttons[0]?.focus({ preventScroll: true });
  });
  open.setAttribute('aria-expanded', 'false');
  return [open, ...buttons];
}

function show(s: Screen | null) {
  leave?.();
  dock.hidden = true;
  const toMenu = document.getElementById('menubtn');
  if (toMenu) toMenu.hidden = !!s?.menu;
  leave = s?.leave ?? null;
  if (!s) {
    sheet.classList.add('away');
    stage.showPanel(null);
    panelAction = {};
    measure();
    return;
  }
  const scroll = h('div', { class: 'scroll', tabindex: '-1' }, ...s.body);
  const actions = s.actions?.some(Boolean) ? h('div', { class: 'actions' }, ...s.actions) : null;
  const tint = s.tint ?? 'gold';
  sheet.dataset.tint = tint;
  const hide = s.panel && !s.menu && h('button', { class: 'hide', type: 'button', 'aria-label': 'Hide the menu', onclick: () => remember(s, true) }, 'Hide', icon(ICON.fold));
  sheet.replaceChildren(...(hide ? [hide] : []), scroll, ...(actions ? [actions] : []));
  sheet.classList.toggle('tall', !!s.tall);
  sheet.classList.toggle('menu', !!s.menu);
  sheet.classList.remove('away');
  if (s.aside && tidy) putAside(s, true);
  else {
    scroll.focus({ preventScroll: true });
    measure();
  }
  panelAction = {};
  if (s.panel) {
    const { buttons, ...rest } = s.panel;
    const spec: PanelSpec = {
      ...rest,
      tint,
      folded: !!s.aside && tidy,
      buttons: buttons.map(([label, kind, run], i) => {
        panelAction[`b${i}`] = run;
        return { id: `b${i}`, label, kind };
      }),
    };
    if (s.aside) {
      panelAction.quick = s.aside.quick[1];
      spec.quick = { id: 'quick', label: s.aside.quick[0] };
    }
    panelAction.fold = () => {
      spec.folded = !spec.folded;
      if (s.aside) store.set('tidy', (tidy = spec.folded));
      stage.showPanel(spec);
    };
    stage.showPanel(spec);
  } else stage.showPanel(null);
  stage.panel.mesh.visible = !!s.panel && !!xr.active;
}

/** Tells the 3D scene how much of the canvas the page covers. */
function measure() {
  const top = !player.hidden && player.offsetWidth > innerWidth * 0.6 ? player.offsetHeight + 8 : 0;
  if (sheet.classList.contains('away')) return stage.setInset(0, 0, top);
  const side = sheet.offsetWidth < innerWidth * 0.75;
  stage.setInset(side ? sheet.offsetWidth + 24 : 0, side ? 0 : sheet.offsetHeight, top);
}

/** Wraps a button handler that plays an animation: one at a time, and quiet when interrupted. */
function play(fn: () => Promise<void>) {
  if (busy) return;
  busy = true;
  fn()
    .catch((e: unknown) => {
      if (!(e instanceof Cancelled)) throw e;
    })
    .finally(() => {
      busy = false;
    });
}

function goto(screen: () => void) {
  stage.cancel();
  busy = false;
  onBox = null;
  screen();
}

function wide<T extends HTMLElement>(el: T) {
  el.classList.add('wide');
  return el;
}

/** Typing, photos and share menus need the page, not the headset. */
function toPage() {
  if (xr.active) xr.exit();
}

// ——— home and the tree ———

let arrived = false;
/** They chose how to play: in the room, in the cabin, or on the screen. */
let greeted = false;
let redraw: (() => void) | null = null;

const UA = navigator.userAgent;
const onHeadset = /OculusBrowser|Quest|Pico|VisionOS/i.test(UA);
const onPhone = !onHeadset && /Android|iPhone|iPod/i.test(UA);

/** A row of a menu: what it is, and one line on what happens. */
function option(art: string, title: string, sub: string, run: (() => void) | null, primary = false) {
  const b = h('button', { class: primary ? 'opt primary' : 'opt', type: 'button' }, h('span', { class: 'ico' }, icon(art)), h('span', {}, h('b', {}, title), h('small', {}, sub)));
  if (run) b.addEventListener('click', run);
  else b.disabled = true;
  return b;
}

/** Straight from a click, and with no awaits before it: a headset only opens from a real press. */
function enterXR(m: XRMode) {
  xr.enter(m).catch((e: unknown) => {
    console.error(e);
    toast(m === 'immersive-ar' ? 'AR did not start. Allow the camera and try again.' : 'VR did not start. Check the headset and try again.');
  });
}

/** The first thing anybody sees: where do you want the tree? */
function welcome() {
  chain = null;
  mode = 'receive';
  if (location.hash) history.replaceState(null, '', BASE);
  stage.showTree();
  if (!arrived) void stage.intro();
  arrived = true;
  onBox = (i) => {
    greeted = true;
    openBox(i);
  };
  const go = (m?: XRMode) => () => {
    greeted = true;
    if (m) enterXR(m);
    goto(home);
  };
  const ar = modes.includes('immersive-ar');
  const vr = modes.includes('immersive-vr');
  const rows = [
    { on: ar, el: (first: boolean) => option(ICON.room, 'Play in AR', ar ? 'The tree grows in your own room.' : 'Open this link on a Quest or an Android phone.', ar ? go('immersive-ar') : null, first) },
    { on: vr, el: (first: boolean) => option(ICON.headset, 'Play in VR', vr ? 'Step inside the Christmas cabin.' : 'Open this link in a headset.', vr ? go('immersive-vr') : null, first) },
    { on: true, el: (first: boolean) => option(onPhone ? ICON.phone : ICON.screen, onPhone ? 'Play on this phone' : 'Play on this screen', 'Nothing to install. Nothing to wear.', go(), first) },
  ].sort((a, b) => Number(b.on) - Number(a.on));
  show({
    tint: 'gold',
    menu: true,
    leave: () => (redraw = null),
    body: [
      h('p', { class: 'house' }, logoSvg(), 'Christmas'),
      h('h1', {}, 'UNWRAP IT!'),
      h('p', { class: 'lead' }, 'A tree full of presents you didn’t know you wanted. Where do you want it?'),
      h('nav', { class: 'menu', 'aria-label': 'How to play' }, ...rows.map((r, i) => r.el(i === 0))),
    ],
  });
  redraw = welcome;
}

function home() {
  if (!greeted && !xr.active) return welcome();
  greeted = true;
  chain = null;
  weirder = 0;
  mode = 'receive';
  if (location.hash) history.replaceState(null, '', BASE);
  stage.showTree();
  if (!arrived) void stage.intro();
  arrived = true;
  const open = () => start('receive');
  const give = () => start('give');
  const quiz = () => goto(() => quizStart('me'));
  const handheld = onPhone && !!xr.active;
  onBox = (i) => openBox(i);
  const music = () => {
    jukebox.play(PLAYLISTS[(PLAYLISTS.indexOf(jukebox.list) + 1) % PLAYLISTS.length]!.id);
    goto(home);
  };
  show({
    tint: 'gold',
    menu: true,
    body: [
      h('p', { class: 'house' }, logoSvg(), 'Christmas'),
      h('h1', { class: 'small' }, 'UNWRAP IT!'),
      h(
        'nav',
        { class: 'menu', 'aria-label': 'What to do' },
        option(ICON.gift, 'Open a present', 'Pick one off the tree. See what jumps out.', open, true),
        option(ICON.send, 'Wrap one for a friend', 'Find a gift, write the card, send a link.', give),
        option(ICON.walk, 'Walk around', 'Explore the cabin. Don’t touch the socks.', walk),
        option(ICON.quiz, 'Who are you at Christmas?', 'A quick quiz, with a present at the end.', quiz),
        wishes.length > 0 && option(ICON.heart, 'My wishlist', `${capital(others(wishes.length))} you loved.`, () => goto(wishlist)),
      ),
      modes.length > 0 && btn(modes.length > 1 ? 'Play in AR or VR' : modes[0] === 'immersive-ar' ? 'Play in AR' : 'Play in VR', 'text', () => goto(welcome)),
    ],
    panel: {
      title: 'Unwrap it!',
      lines: [
        'Pick a present off the tree. Any present. Please don’t touch the socks.',
        handheld ? 'Walk around your room. Tap a present to open it.' : 'Walk with the thumbsticks. Hold the trigger to carry a present.',
      ],
      place: 'tree',
      buttons: [
        ['Open a present', 'primary', open],
        ['Wrap one for a friend', 'white', give],
        ['Who are you at Christmas?', 'line', quiz],
        [`Music: ${jukebox.list.name}`, 'line', music],
      ],
    },
  });
}

/** First person: the sheet steps aside, and every present and every bad idea is within reach. */
function walk() {
  greeted = true;
  const back = mode === 'give' ? pick : home;
  goto(() => {
    show(null);
    stage.walk(true);
    onBox = (i) => openBox(i);
    const knob = h('span', { class: 'knob' });
    const pad = h('div', { class: 'pad', role: 'img', 'aria-label': 'Drag to walk' }, knob);
    const { stick } = stage.walker;
    let finger: number | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      const b = pad.getBoundingClientRect();
      const reach = b.width * 0.36;
      const x = (e.clientX - b.x - b.width / 2) / reach;
      const y = (e.clientY - b.y - b.height / 2) / reach;
      const long = Math.max(1, Math.hypot(x, y));
      stick.x = x / long;
      stick.y = y / long;
      knob.style.transform = `translate(${stick.x * reach}px, ${stick.y * reach}px)`;
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      finger = null;
      stick.x = stick.y = 0;
      knob.style.transform = '';
    };
    pad.addEventListener('pointerdown', (e) => {
      finger = e.pointerId;
      pad.setPointerCapture(e.pointerId);
      move(e);
    });
    pad.addEventListener('pointermove', move);
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    walkEl.replaceChildren(pad, btn('Back to the tree', 'white', () => goto(back)));
    walkEl.hidden = false;
    leave = () => {
      stage.walk(false);
      walkEl.hidden = true;
      walkEl.replaceChildren();
    };
    toast(matchMedia('(pointer: coarse)').matches ? 'Drag to look. Tap a present to open it, or carry it.' : 'W A S D to walk, drag to look. Click a present, or carry it.');
  });
}

function start(m: Mode) {
  mode = m;
  weirder = 0;
  goto(pick);
}

function pick() {
  stage.showTree();
  onBox = (i) => openBox(i);
  const line = chain
    ? `Whatever jumps out becomes link #${chain.link} of the chain.`
    : mode === 'give'
      ? 'Think of the person. Then trust the tree.'
      : 'You don’t know what you want. The tree does.';
  const find = (...shapes: Shape[]) => () => openBox(stage.boxes.findIndex((b) => b && shapes.includes(b.shape)));
  const quiz = () => goto(() => quizStart('them'));
  show({
    tint: 'green',
    aside: { name: 'Pick a present', quick: ['Surprise me', () => openBox()] },
    body: [
      h('h2', {}, 'Pick a present'),
      h('p', {}, line),
      h('p', { class: 'small' }, `No empty boxes and nothing to buy: ${BASE_ODDS.common}% common, ${BASE_ODDS.rare}% rare, ${BASE_ODDS.legendary}% legendary.`),
    ],
    actions: [
      btn('Surprise me', 'primary', () => openBox()),
      btn('The biggest', 'white', find('giant')),
      btn('The tiniest', 'white', find('tiny')),
      btn('The weirdest', 'white', find('cactus', 'cat', 'broom', 'duck')),
      mode === 'give' && wide(btn('No idea what to send? Take the quiz', 'line', quiz)),
      mode === 'receive' && wishes.length > 0 && wide(btn(`My wishlist: ${others(wishes.length)}`, 'text', () => goto(wishlist))),
    ],
    panel: {
      title: 'Pick a present',
      lines: [line],
      place: 'tree',
      buttons: [
        ['Surprise me', 'primary', () => openBox()],
        ...(mode === 'give' ? [['Take the quiz instead', 'line', quiz] as [string, 'line', () => void]] : []),
        ...(mode === 'receive' && wishes.length ? [[`My wishlist (${wishes.length})`, 'line', () => goto(wishlist)] as [string, 'line', () => void]] : []),
        ['Back to the menu', 'line', () => goto(home)],
      ],
    },
  });
}

function rollGift(): Gift {
  if (!lucky) return bag.roll(weirder);
  lucky = false;
  let n = 0;
  return bag.roll(2, () => (n++ ? random() : 0.999));
}

/** Takes a present off the tree and opens it. Without a number, the tree decides. */
function openBox(i = -1) {
  if (busy) return;
  stage.cancel(); // in case the tree is still growing
  if (!stage.boxes[i]) {
    const full = stage.boxes.flatMap((b, j) => (b ? [j] : []));
    i = full[Math.floor(random() * full.length)]!;
  }
  play(async () => {
    onBox = null;
    show(null);
    stage.choose(i);
    const gift = rollGift();
    await unwrapGift(gift, '');
    giftScreen(gift);
  });
}

async function unwrapGift(gift: Gift, initial: string) {
  xr.rumble(0.4, 900);
  if (innerWidth < 860) foldPlayer();
  await stage.open(gift.id, { quote: gift.quote, rarity: gift.rarity, initial: initial || initialOf(myName) });
  live.textContent = `${gift.name}. It says: ${gift.quote}`;
}

function makeItWeirder() {
  weirder++;
  goto(() => {
    stage.surprise();
    play(async () => {
      show(null);
      const gift = rollGift();
      await unwrapGift(gift, '');
      giftScreen(gift);
    });
  });
}

const giftScreen = (g: Gift) => (mode === 'give' ? giveCard(g) : receiveCard(g));

const tags = (g: Gift) => h('div', { class: 'row' }, h('span', { class: 'rarity' }, RARITY[g.rarity]), h('span', { class: 'small' }, PRICE[g.price]));

const realGift = (g: Gift) => [
  h('div', {}, h('h3', {}, 'In real life'), h('p', {}, g.real)),
  g.diy ? h('div', {}, h('h3', {}, 'Make it yourself'), h('p', {}, g.diy)) : null,
];
/** The useful part is one tap away, so the joke has the stage to itself. */
const behindIt = (...parts: (Node | null)[]) => h('details', {}, h('summary', {}, 'The real gift behind it'), h('div', { class: 'real' }, ...parts));

const cardLine = (g: Gift) =>
  h(
    'div',
    {},
    h('h3', {}, 'What to write on the card'),
    h('div', { class: 'card-line' }, h('p', {}, g.card), btn('Copy', 'text', () => void copy(g.card, 'Card message copied'))),
  );

const another = () => {
  weirder = 0;
  goto(pick);
};

function giveCard(g: Gift) {
  const back = () => giveCard(g);
  const send = () => compose(g, back);
  show({
    tint: RARITY_TINT[g.rarity],
    aside: { name: g.name, quick: ['Open another', another] },
    body: [tags(g), h('h2', {}, g.name), behindIt(...realGift(g), cardLine(g))],
    actions: [
      wide(btn(chain ? `Wrap it as link #${chain.link}` : 'Wrap it and send it', 'primary', send)),
      btn('Open another', 'white', another),
      btn('Make it weirder', 'line', makeItWeirder),
    ],
    panel: {
      eyebrow: `${RARITY[g.rarity]}  ${PRICE[g.price]}`,
      title: g.name,
      lines: [g.real],
      place: 'side',
      buttons: [
        ['Wrap it and send it', 'primary', send],
        ['Make it weirder', 'white', makeItWeirder],
        ['Open another', 'line', another],
      ],
    },
  });
}

function receiveCard(g: Gift) {
  const back = () => receiveCard(g);
  const love = () => {
    if (!wishes.includes(g.id)) wishes = [...wishes, g.id].slice(-LIMITS.wishes);
    store.set('wishes', wishes);
    sfx.love();
    stage.party();
    toast(`On your wishlist: ${g.name}`);
    another();
  };
  const brag = () => winScreen(g, back);
  const star = () => posterScreen(movieFor(g.id), g, back);
  show({
    tint: RARITY_TINT[g.rarity],
    aside: { name: g.name, quick: ['Open another', another] },
    body: [tags(g), h('h2', {}, g.name), behindIt(...realGift(g))],
    actions: [
      wide(btn('Share what I won', 'primary', brag)),
      btn('Open another', 'white', another),
      ...more(btn('Put me in the movie', 'line', star), btn('Love it', 'line', love), btn('Make it weirder', 'line', makeItWeirder)),
    ],
    panel: {
      eyebrow: `${RARITY[g.rarity]}  ${PRICE[g.price]}`,
      title: g.name,
      lines: [g.real],
      place: 'side',
      buttons: [
        ['Love it', 'primary', love],
        ['Make it weirder', 'white', makeItWeirder],
        ['Open another', 'line', another],
        ['Exit and star in the movie', 'line', star],
      ],
    },
  });
}

// ——— cards to show off ———

interface Card {
  tint: Tint;
  title: string;
  lead: string;
  picture: HTMLCanvasElement;
  file: string;
  /** What goes next to the picture in the chat. */
  text: string;
  link?: string;
  back: () => void;
}

/** A picture, and every way to send it. */
function cardScreen(o: Card) {
  toPage();
  onBox = null;
  const url = o.link ?? BASE;
  o.picture.className = 'picture';
  o.picture.setAttribute('role', 'img');
  o.picture.setAttribute('aria-label', o.text);
  const send = () => void toFile(o.picture, o.file, 'image/png').then((f) => shareOrSave(f, 'Picture saved', `${o.text} ${url}`));
  show({
    tint: o.tint,
    tall: true,
    body: [h('h2', {}, o.title), o.picture, h('p', { class: 'small' }, o.lead)],
    actions: [
      wide(btn(sharesFiles() ? 'Share the picture' : 'Save the picture', 'primary', send)),
      btn('WhatsApp', 'white', () => openTab(`https://wa.me/?text=${encodeURIComponent(`${o.text} ${url}`)}`)),
      btn('Copy text and link', 'white', () => void copy(`${o.text} ${url}`, 'Copied. Paste it anywhere.')),
      wide(btn('Back', 'text', () => goto(o.back))),
    ],
  });
}

function winScreen(g: Gift, back: () => void, from?: string) {
  cardScreen({
    tint: RARITY_TINT[g.rarity],
    title: 'Show it off',
    lead: 'Whoever scans the code gets to unwrap one too, and send the next.',
    picture: winCard({ gift: g, initial: initialOf(myName), link: BASE, from }),
    file: 'i-just-won-this.png',
    text: `I just won ${g.name} at ${EVENT}. Unwrap yours and send one too:`,
    back,
  });
}

// ——— the Christmas movie you star in ———

let face: HTMLCanvasElement | null = null;

function posterScreen(movie: Movie, gift: Gift | null, back: () => void, name = myName) {
  toPage();
  onBox = null;
  let zoom = 1.2;
  let x = 0;
  let y = 0;
  const view = h('canvas', { class: 'picture', width: 1080, height: 1350, role: 'img' });
  const support = gift && !gift.id.startsWith('movie-') ? { name: gift.name, picture: portrait([gift.id], initialOf(name)).get(gift.id)! } : undefined;
  let poster = view;
  let queued = false;
  const draw = () => {
    queued = false;
    poster = drawMovie(movie, { name, photo: face, zoom, x, y, gift: support, link: BASE });
    view.getContext('2d')!.drawImage(poster, 0, 0);
    view.setAttribute('aria-label', `Movie poster: ${movie.title}. ${movie.tagline}`);
    view.classList.toggle('movable', !!face);
  };
  const soon = () => {
    if (!queued) requestAnimationFrame(draw);
    queued = true;
  };
  /** The same poster, framed, in the cabin. */
  const hang = () => {
    draw();
    stage.reveal(`movie-${movie.id}`, { quote: movie.tagline, rarity: 'rare', initial: '', poster });
  };

  view.addEventListener('pointerdown', (e) => {
    if (!face) return file.click();
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!face || !view.hasPointerCapture(e.pointerId)) return;
    const k = 1080 / view.clientWidth;
    const [rx, ry] = photoRoom(face, zoom);
    const slide = (v: number, d: number, room: number) => (room < 1 ? 0 : Math.max(-1, Math.min(1, v + (d * k) / room)));
    x = slide(x, e.movementX, rx);
    y = slide(y, e.movementY, ry);
    soon();
  });

  const file = h('input', { type: 'file', accept: 'image/*', class: 'sr', tabindex: '-1', 'aria-hidden': 'true' });
  const slider = h('input', { type: 'range', min: '1', max: '3', step: '0.01', value: String(zoom), 'aria-label': 'Photo size' });
  slider.addEventListener('input', () => {
    zoom = Number(slider.value);
    soon();
  });
  const size = h('label', { class: 'zoom' }, 'Zoom', slider);
  const hint = h('p', { class: 'small' });
  const who = h('input', { type: 'text', maxlength: LIMITS.name, autocomplete: 'given-name', value: name });
  who.addEventListener('input', () => {
    name = who.value;
    if (!myName || !gift) saveName(name);
    soon();
  });
  const add = btn('', 'primary', () => file.click());
  const send = btn(sharesFiles() ? 'Share my poster' : 'Save my poster', 'primary', () => {
    draw();
    void toFile(poster, 'my-christmas-movie.png', 'image/png').then((f) =>
      shareOrSave(f, 'Poster saved', `This Christmas I’m starring in “${movie.title}”, a ${HOUSE} production. Get your own poster: ${BASE}`),
    );
  });
  const refresh = () => {
    size.hidden = send.hidden = !face;
    add.textContent = face ? 'Change photo' : 'Add my photo';
    add.className = `btn ${face ? 'white' : 'primary wide'}`;
    hint.textContent = face ? 'Drag the photo to move it. It never leaves this device until you share the poster.' : 'Your photo stays on this device. Nothing is uploaded.';
    hang();
    measure();
  };
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    shrinkPhoto(f)
      .then((c) => {
        face = c;
        x = y = 0;
        sfx.fanfare();
        refresh();
        stage.party();
      })
      .catch(() => toast('That picture could not be opened. Try a JPG or PNG.'));
  });
  const next = () => {
    movie = MOVIES[(MOVIES.indexOf(movie) + 1) % MOVIES.length]!;
    refresh();
  };
  show({
    tint: 'blue',
    tall: true,
    body: [h('h2', {}, 'The Christmas movie you’d star in'), file, view, size, hint, h('label', {}, 'Name on the poster', who)],
    actions: [wide(send), add, btn('Another movie', 'white', next), wide(btn('Back', 'text', () => goto(back)))],
  });
  refresh();
}

// ——— who are you at Christmas? ———

type About = 'me' | 'them';

function quizStart(about: About) {
  stage.showTree();
  const questions = pickQuestions(random);
  const answers: Answer[] = [];
  const ask = () => {
    const q = questions[answers.length]!;
    const n = answers.length + 1;
    const choose = (a: Answer) => () => {
      answers.push(a);
      stage.boxes[Math.floor(random() * stage.boxes.length)]?.jump(1.1);
      sfx.plop();
      if (answers.length < questions.length) ask();
      else quizReveal(about, score(answers));
    };
    show({
      tint: (['pink', 'gold', 'blue', 'green'] as const)[answers.length % 4]!,
      body: [
        h('div', { class: 'steps', role: 'img', 'aria-label': `Question ${n} of ${questions.length}` }, ...questions.map((_, i) => h('i', { class: i < n ? 'on' : '' }))),
        h('h2', {}, about === 'me' ? q.me : q.them),
      ],
      actions: q.answers.map((a) => btn(a[0], 'line answer', choose(a))),
      panel: {
        eyebrow: `${n} of ${questions.length}`,
        title: about === 'me' ? q.me : q.them,
        place: 'tree',
        buttons: q.answers.map((a) => [a[0], 'white', choose(a)]),
      },
    });
  };
  onBox = (i) => {
    stage.boxes[i]?.jump(0.9);
    sfx.rattle();
  };
  ask();
}

function quizReveal(about: About, result: Result) {
  const p = PERSONAS[result.who];
  const gift = giftById(p.gifts[Math.floor(random() * p.gifts.length)])!;
  goto(() => {
    stage.surprise();
    play(async () => {
      show(null);
      await unwrapGift(gift, '');
      quizResult(about, result, gift);
    });
  });
}

function quizResult(about: About, result: Result, gift: Gift) {
  const p = PERSONAS[result.who];
  const back = () => quizResult(about, result, gift);
  const me = about === 'me';
  mode = me ? 'receive' : 'give';
  const song = tune(p.song)!;
  const brag = () =>
    cardScreen({
      tint: p.tint,
      title: 'Tell everybody',
      lead: 'The code opens the quiz’s front door. Their turn.',
      picture: quizCard(result, gift, { link: BASE, initial: initialOf(myName) }),
      file: 'who-am-i-at-christmas.png',
      text: `At Christmas I’m ${result.mix[0]![1]}% ${p.name}, and my gift is ${gift.name}. Who are you? ${EVENT}:`,
      back,
    });
  const star = () => posterScreen(movieFor(`movie-${p.movie}`), gift, back);
  const send = () => {
    draft = { ...emptyDraft(), song: p.song };
    compose(gift, back);
  };
  const again = () => goto(() => quizStart(about));
  const other = () => goto(() => quizStart('them'));
  const pct = result.mix.map(([who, n]) => `${n}% ${PERSONAS[who].name}`);
  show({
    tint: p.tint,
    tall: true,
    body: [
      h('p', { class: 'lead' }, me ? 'At Christmas, you are' : 'At Christmas, they are'),
      h('h2', {}, p.name),
      h('p', {}, me ? p.you : p.they),
      h('ul', { class: 'mix' }, ...result.mix.map(([who, n]) => h('li', { style: `--w:${n}%` }, h('span', {}, PERSONAS[who].name), h('span', {}, `${n}%`)))),
      h('div', {}, h('h3', {}, `${me ? 'Your' : 'Their'} gift: ${gift.name}`), h('p', {}, gift.real)),
      h('div', { class: 'song' }, h('p', {}, h('b', {}, `${me ? 'Your' : 'Their'} song: `), song.title), songButtons(p.song)),
    ],
    actions: me
      ? [
          wide(btn('Share my result', 'primary', brag)),
          btn('My movie poster', 'white', star),
          btn('Do it for a friend', 'white', other),
          wide(btn('Back to the tree', 'text', () => goto(home))),
        ]
      : [wide(btn('Wrap it and send it', 'primary', send)), btn('Pick from the tree', 'white', another), btn('Start again', 'line', again)],
    panel: {
      eyebrow: pct.slice(1).join(', ') || undefined,
      title: `${result.mix[0]![1]}% ${p.name}`,
      lines: [me ? p.you : p.they],
      place: 'side',
      buttons: me
        ? [
            ['Back to the tree', 'primary', () => goto(home)],
            ['Do it for a friend', 'white', other],
            ['Exit and share it', 'line', brag],
          ]
        : [
            ['Wrap it and send it', 'primary', send],
            ['Pick from the tree', 'white', another],
          ],
    },
  });
}

// ——— wishlist ———

function wishRow(g: Gift, side: HTMLElement) {
  const pic = portrait([g.id], initialOf(myName)).get(g.id)!;
  const canvas = h('canvas', { width: 160, height: 160, 'aria-hidden': 'true' });
  canvas.getContext('2d')!.drawImage(pic, 0, 0, 160, 160);
  return h('li', {}, canvas, h('div', {}, h('h3', {}, g.name), h('p', {}, g.real)), side);
}

function wishlist() {
  stage.empty();
  const gifts = wishes.map((id) => giftById(id)!);
  const more = () => start('receive');
  if (gifts.length === 0) {
    show({
      tint: 'blue',
      body: [h('h2', {}, 'Nothing here yet'), h('p', {}, 'Open a few presents and tap “Love it” on the ones that make you laugh.')],
      actions: [wide(btn('Open some presents', 'primary', more))],
      panel: { title: 'Nothing here yet', place: 'tree', buttons: [['Open some presents', 'primary', more]] },
    });
    return;
  }
  portrait(wishes, initialOf(myName)); // all at once: one trip to the photo studio
  const name = h('input', { type: 'text', maxlength: LIMITS.name, autocomplete: 'given-name', value: myName });
  name.addEventListener('input', () => saveName(name.value));
  const url = () => wishUrl(BASE, { name: myName, gifts: wishes });
  const text = () => `${wishlistTitle(myName)}. You asked what I want. This is what I want:`;
  show({
    tint: 'blue',
    tall: true,
    body: [
      h('h2', {}, 'Your absurd wishlist'),
      h(
        'ul',
        { class: 'wishes' },
        ...gifts.map((g) =>
          wishRow(
            g,
            h(
              'button',
              {
                class: 'iconbtn',
                type: 'button',
                'aria-label': `Remove ${g.name}`,
                onclick: () => {
                  wishes = wishes.filter((id) => id !== g.id);
                  store.set('wishes', wishes);
                  wishlist();
                },
              },
              icon(ICON.close),
            ),
          ),
        ),
      ),
      h('label', {}, 'Your name', name),
    ],
    actions: [...shareButtons(url, text, 'My absurd wishlist'), btn('As a picture', 'line', () => void savePoster(gifts, url())), btn('Open more', 'line', more)],
    panel: {
      title: 'Your absurd wishlist',
      lines: [...gifts.slice(0, 6).map((g) => `• ${g.name}`), 'Take off the headset to send it to your family.'],
      place: 'tree',
      buttons: [
        ['Open more presents', 'primary', more],
        ['Exit and share', 'white', () => xr.exit()],
      ],
    },
  });
}

function saveName(value: string) {
  myName = value.trim();
  store.set('name', myName);
}

async function savePoster(gifts: Gift[], url: string) {
  const file = await toFile(wishlistPoster(myName, gifts, initialOf(myName), url), 'absurd-wishlist.png', 'image/png');
  await shareOrSave(file, 'Wishlist picture saved');
}

/** On a computer a download is more useful than a share menu. */
const sharesFiles = () => matchMedia('(pointer: coarse)').matches && canShareFile(new File(['x'], 'x.png', { type: 'image/png' }));

async function shareOrSave(file: File, saved: string, text?: string) {
  if (matchMedia('(pointer: coarse)').matches && canShareFile(file)) {
    try {
      await share({ files: [file], ...(text && { text }) });
      return;
    } catch {
      /* fall through to a plain download */
    }
  }
  download(file);
  toast(saved);
}

/** Somebody sent me their wishlist. */
function openWish(w: WishLink) {
  const gifts = w.gifts.map((id) => giftById(id)!);
  stage.empty();
  const first = gifts[0]!;
  const see = (g: Gift) => stage.reveal(g.id, { quote: g.quote, rarity: g.rarity, initial: initialOf(w.name) });
  see(first);
  portrait(w.gifts, initialOf(w.name));
  const mine = () => start('receive');
  const title = w.name ? wishlistTitle(w.name) : 'An absurd wishlist';
  show({
    tint: 'blue',
    tall: true,
    body: [
      h('h2', {}, title),
      h('p', {}, 'You asked what to give. Here is the answer, with the real gift behind each one. Tap “Give” to send one now, still wrapped.'),
      h(
        'ul',
        { class: 'wishes' },
        ...gifts.map((g) =>
          wishRow(
            g,
            btn('Give', 'primary', () => {
              draft = { ...emptyDraft(), to: w.name };
              see(g);
              compose(g, () => openWish(w));
            }),
          ),
        ),
      ),
    ],
    actions: [wide(btn('Make my own wishlist', 'white', mine))],
    panel: { title, lines: gifts.slice(0, 6).map((g) => `• ${g.name}`), place: 'side', buttons: [['Make my own', 'primary', mine]] },
  });
}

// ——— putting a gift together ———

const emptyDraft = (): Draft => ({ from: myName, to: '', letter: '', secret: false, song: '', photo: null, voice: null });
let draft = emptyDraft();

/** Photo and voice, used both by gifts and by thank-you cards. Returns the field and a cleanup. */
function mediaField(d: Draft) {
  const out = h('div', { class: 'field' });
  let rec: Recording | null = null;
  let voiceUrl = '';
  let gone = false;
  const quiet = (yes: boolean) => jukebox.hold(yes || !player.hidden);

  const draw = () => {
    const file = h('input', { type: 'file', accept: 'image/*', class: 'sr', tabindex: '-1', 'aria-hidden': 'true' });
    file.addEventListener('change', () => {
      const f = file.files?.[0];
      if (!f) return;
      shrinkPhoto(f)
        .then((c) => {
          d.photo = c;
          draw();
        })
        .catch(() => toast('That picture could not be opened. Try a JPG or PNG.'));
    });
    const row = h('div', { class: 'row' }, file);
    if (d.photo) {
      const t = h('canvas', { class: 'thumb', width: 128, height: 128, role: 'img', 'aria-label': 'Your photo' });
      const side = Math.min(d.photo.width, d.photo.height);
      t.getContext('2d')!.drawImage(d.photo, (d.photo.width - side) / 2, (d.photo.height - side) / 2, side, side, 0, 0, 128, 128);
      row.append(
        t,
        btn('Remove photo', 'text', () => {
          d.photo = null;
          draw();
        }),
      );
    } else row.append(btn('Add a photo', 'line', () => file.click()));

    if (!d.voice && canRecord()) {
      const b = btn('Record your voice', 'line', () => {
        if (rec) return rec.stop();
        b.disabled = true;
        quiet(true);
        recordVoice((s) => (b.textContent = `Stop · ${VOICE_SECONDS - s}s left`))
          .then(async (r) => {
            if (gone) return r.cancel();
            rec = r;
            b.disabled = false;
            b.className = 'btn primary';
            b.textContent = `Stop · ${VOICE_SECONDS}s left`;
            const f = await r.done;
            rec = null;
            quiet(false);
            if (gone) return;
            d.voice = f;
            draw();
          })
          .catch(() => {
            quiet(false);
            b.disabled = false;
            toast('No microphone. Allow it in your browser, or send a voice note in the chat.');
          });
      });
      row.append(b);
    }
    out.replaceChildren('Photo and voice (optional)', row);
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    voiceUrl = '';
    if (d.voice) {
      voiceUrl = URL.createObjectURL(d.voice);
      const audio = h('audio', { controls: true, src: voiceUrl, 'aria-label': 'Your voice message' });
      audio.addEventListener('play', () => quiet(true));
      for (const e of ['pause', 'ended']) audio.addEventListener(e, () => quiet(false));
      out.append(
        h(
          'div',
          { class: 'row' },
          audio,
          btn('Remove voice', 'text', () => {
            d.voice = null;
            quiet(false);
            draw();
          }),
        ),
      );
    }
    if (d.photo || d.voice) {
      out.append(h('p', { class: 'small' }, 'These are too big to fit inside a link. You’ll send them in the same chat, right after it.'));
    }
  };
  draw();
  return {
    el: out,
    stop: () => {
      gone = true;
      rec?.cancel();
      quiet(false);
      if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    },
  };
}

function nameInput(value: string, key: 'given-name' | 'off', onInput: (v: string) => void) {
  const el = h('input', { type: 'text', maxlength: LIMITS.name, autocomplete: key, value });
  el.addEventListener('input', () => {
    onInput(el.value);
    el.removeAttribute('aria-invalid');
  });
  return el;
}

function compose(g: Gift, back: () => void) {
  toPage();
  onBox = null;
  // the suggested letter follows the gift, unless somebody already wrote their own
  if (!draft.letter || giftCards.has(draft.letter)) draft.letter = g.card;
  giftCards.add(g.card);
  draft.from ||= myName;
  const error = h('p', { class: 'error', role: 'alert' });
  const from = nameInput(draft.from, 'given-name', (v) => (draft.from = v));
  const to = nameInput(draft.to, 'off', (v) => (draft.to = v));
  const letter = h('textarea', { maxlength: LIMITS.letter, rows: 3 }, draft.letter);
  letter.addEventListener('input', () => (draft.letter = letter.value));
  const secret = h('input', { type: 'checkbox', checked: draft.secret });
  secret.addEventListener('change', () => (draft.secret = secret.checked));
  const media = mediaField(draft);
  show({
    tint: 'pink',
    tall: true,
    leave: media.stop,
    body: [
      h('h2', {}, 'Wrap it up'),
      h('p', { class: 'small' }, `Inside: ${g.name}. They won’t know until they open it.`),
      h('div', { class: 'two' }, h('label', {}, 'Your name', from), h('label', {}, 'Their name', to)),
      error,
      h('label', {}, 'Your letter', letter),
      songField(draft.song, 'The song they’ll hear', 'No song, just the cabin', (code) => (draft.song = code)),
      h('label', { class: 'check' }, secret, h('span', {}, 'Keep me secret until they say thank you')),
      media.el,
    ],
    actions: [
      wide(
        btn(chain ? `Wrap link #${chain.link}` : 'Wrap it', 'primary', () => {
          if (!draft.from.trim()) {
            error.textContent = draft.secret ? 'Add your name. It stays hidden until they thank you.' : 'Add your name, so they know who to thank.';
            from.setAttribute('aria-invalid', 'true');
            from.focus();
            return;
          }
          saveName(draft.from);
          goto(() => wrapped(g));
        }),
      ),
      wide(btn('Back', 'text', () => goto(back))),
    ],
  });
}
const giftCards = new Set<string>();

function wrapped(g: Gift) {
  const c: Chain = chain ?? { chain: newChainId(), link: 1, trail: [] };
  const data: GiftLink = {
    gift: g.id,
    from: draft.from,
    to: draft.to,
    letter: draft.letter,
    secret: draft.secret,
    ...c,
    photo: !!draft.photo,
    voice: !!draft.voice,
    song: draft.song,
  };
  const sent = draft;
  const url = giftUrl(BASE, data);
  const hi = data.to.trim() ? `${data.to.trim()}, there’s` : 'There’s';
  const sender = data.secret ? SECRET : data.from.trim();
  const text = `${hi} a gift for you from ${sender} 🎁 It’s still wrapped:`;
  const ready = () => {
    stage.surprise();
    stage.chosen?.jump(1.2);
    onBox = () => {
      stage.chosen?.jump(1.1);
      sfx.rattle();
    };
    show({
      tint: 'pink',
      tall: true,
      body: [
        h('h2', {}, 'Wrapped and ready'),
        h('p', {}, `This is link #${data.link} of ${data.link === 1 ? 'a brand new chain' : 'the chain'}. The gift, the letter${data.song ? ', the song' : ''} and the names travel inside the link, so it never expires.`),
        data.secret && h('p', { class: 'small' }, 'Your name stays hidden until they say thank you. To keep the mystery, ask a friend in common to pass the link on.'),
        ...shareButtons(() => url, () => text, 'A gift for you'),
        linkBox(url),
        ...mediaStep(sent, data.letter, data.secret ? '' : data.from),
      ],
      actions: [
        btn('See what they’ll see', 'line', () => openTab(url)),
        btn('Print a gift tag', 'line', () =>
          cardScreen({
            tint: 'pink',
            title: 'Stick it on a real one',
            lead: 'Print it and tie it to a real present. The code opens this gift, letter and all.',
            picture: giftTag(url, data.to.trim(), sender),
            file: 'gift-tag.png',
            text,
            link: url,
            back: ready,
          }),
        ),
        wide(
          btn('Done', 'text', () => {
            draft = emptyDraft();
            goto(home);
          }),
        ),
      ],
    });
  };
  sfx.rip();
  ready();
}

function linkBox(url: string) {
  const el = h('input', { type: 'text', class: 'linkbox', readonly: true, value: url, 'aria-label': 'Gift link' });
  el.addEventListener('focus', () => el.select());
  return el;
}

const openTab = (href: string) => window.open(href, '_blank', 'noopener');

function shareButtons(url: () => string, text: () => string, subject: string): HTMLElement[] {
  const full = () => `${text()}\n${url()}`;
  return [
    h(
      'div',
      { class: 'actions wide', style: 'padding:0' },
      btn('WhatsApp', 'primary', () => openTab(`https://wa.me/?text=${encodeURIComponent(full())}`)),
      btn('Copy link', 'white', () => void copy(url(), 'Link copied')),
      btn('Email', 'white', () => {
        location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(full())}`;
      }),
      'share' in navigator
        ? btn('More…', 'white', () => void share({ title: subject, text: text(), url: url() }).catch(() => copy(url(), 'Link copied')))
        : null,
    ),
  ];
}

/** Second step: the files that could not go in the link. */
function mediaStep(d: Draft, letter: string, from: string): HTMLElement[] {
  if (!d.photo && !d.voice) return [];
  const row = h('div', { class: 'row' });
  const add = (label: string, file: () => Promise<File>, saved: string) =>
    row.append(btn(label, 'line', () => void file().then((f) => shareOrSave(f, saved)).catch(() => toast('That did not work. Try again.'))));
  const { photo, voice } = d;
  if (photo) add('Send the photo', () => toFile(photoCard(photo, letter.trim(), from.trim()), 'photo-card.jpg'), 'Photo saved. Drop it in the same chat.');
  if (voice) add('Send the voice', () => Promise.resolve(voice), 'Voice saved. Drop it in the same chat.');
  return [h('div', {}, h('h3', {}, 'Now the part that didn’t fit in the link'), h('p', { class: 'small' }, 'Share these in the same chat as the link.')), row];
}

// ——— receiving ———

function trail(g: GiftLink) {
  const items = [...g.trail, g.secret ? '' : g.from].map((n) => h('li', {}, n || '???'));
  if (g.link > items.length) items.unshift(h('li', {}, '…'));
  return h('ol', { class: 'chain', 'aria-label': 'Who this chain went through' }, ...items, h('li', { class: 'you' }, 'You'));
}

const senderOf = (g: { secret?: boolean; from: string }) => (g.secret || !g.from ? SECRET : g.from);
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function songBox(g: GiftLink, opened = false) {
  const t = tune(g.song);
  if (!t) return null;
  return h(
    'div',
    { class: 'song' },
    h('p', {}, h('b', {}, `${capital(senderOf(g))} picked the music: `), t.title),
    songButtons(g.song),
    !opened && h('p', { class: 'small' }, t.options.length > 1 ? 'Press play where you listen to music, then open your gift.' : 'Press play, then open your gift.'),
  );
}

function received(g: GiftLink) {
  const gift = giftById(g.gift)!;
  const from = senderOf(g);
  const title = g.to ? `${g.to}, a gift for you` : 'A gift for you';
  stage.surprise();
  const open = () =>
    play(async () => {
      onBox = null;
      show(null);
      await unwrapGift(gift, initialOf(g.to));
      unwrapped(g, gift);
    });
  let shakes = 0;
  const heard = h('p', { class: 'lead', 'aria-live': 'polite' });
  const rattle = () => {
    const box = stage.chosen;
    if (!box || busy) return;
    shakes++;
    box.jump(0.8);
    box.shake = 1.2;
    sfx.rattle();
    setTimeout(sfx.rattle, 130);
    setTimeout(sfx.rattle, 270);
    xr.rumble(0.7, 250);
    void stage.wait(0.5).then(
      () => (box.shake = 0),
      () => {},
    );
    heard.textContent = shakes < 6 ? gift.shake : 'OK, now you’re just hurting it. Open it.';
    measure();
    if (xr.active && stage.panel.spec) {
      stage.showPanel({ ...stage.panel.spec, lines: [heard.textContent] });
      stage.panel.mesh.visible = true;
    }
  };
  onBox = open;
  const t = tune(g.song);
  show({
    tint: 'pink',
    body: [h('h2', {}, title), h('p', { class: 'lead' }, `From ${from}. No peeking.`), heard, songBox(g)],
    actions: [
      wide(btn('Unwrap it', 'primary', open)),
      btn('Shake it first', 'white', rattle),
      // in their own room if the device can, in the cabin if it can only do that
      modes[0] && btn(modes[0] === 'immersive-ar' ? 'Open it in AR' : 'Open it in VR', 'line', () => enterXR(modes[0]!)),
    ],
    panel: {
      title,
      lines: [`From ${from}. No peeking.`, ...(t ? [`The song they picked: ${t.title}. Press play on the page before you put the headset on.`] : [])],
      place: 'tree',
      buttons: [
        ['Unwrap it', 'primary', open],
        ['Shake it first', 'white', rattle],
      ],
    },
  });
}

function inChat(g: { photo: boolean; voice: boolean }, who: string) {
  if (!g.photo && !g.voice) return null;
  const what = g.photo && g.voice ? 'a photo and a voice message' : g.photo ? 'a photo' : 'a voice message';
  return h('p', { class: 'small' }, `${who} also has ${what} for you. Look in the chat where you got this link.`);
}

function letterBox(text: string, from: string) {
  if (!text) return null;
  return h('div', { class: 'letter' }, text, h('footer', {}, from));
}

function keepGoing(g: GiftLink, name: string) {
  chain = nextInChain(g);
  draft = { ...emptyDraft(), from: name };
  history.replaceState(null, '', BASE);
  start('give');
}

function unwrapped(g: GiftLink, gift: Gift) {
  const from = senderOf(g);
  const friend = from === SECRET ? 'Your secret friend' : from;
  const back = () => unwrapped(g, gift);
  const thank = () => thankForm(g, gift);
  const next = () => keepGoing(g, g.to || myName);
  const brag = () => winScreen(gift, back, from);
  const star = () => posterScreen(movieFor(gift.id), gift, back, g.to || myName);
  show({
    tint: RARITY_TINT[gift.rarity],
    body: [
      h('div', { class: 'row' }, h('span', { class: 'rarity' }, RARITY[gift.rarity]), h('span', { class: 'small' }, `Link #${g.link} in the chain`)),
      h('h2', {}, gift.name),
      letterBox(g.letter, friend),
      inChat(g, friend),
      h('details', {}, h('summary', {}, 'The real gift, the chain and the music'), h('div', { class: 'real' }, h('p', {}, `${gift.real} ${PRICE[gift.price]}.`), trail(g), player.hidden && songBox(g, true))),
    ],
    actions: [
      btn('Say thank you', 'primary', thank),
      btn('Keep the chain alive', 'primary', next),
      ...more(btn('Share what I got', 'white', brag), btn('Put me in the movie', 'white', star)),
    ],
    panel: {
      eyebrow: `Link #${g.link} in the chain`,
      title: gift.name,
      lines: [...(g.letter ? [`“${g.letter.length > 220 ? `${g.letter.slice(0, 219)}…` : g.letter}”`] : []), `From ${from}`],
      place: 'side',
      buttons: [
        ['Keep the chain alive', 'primary', next],
        ['Exit and say thank you', 'white', thank],
        ['Exit and star in the movie', 'line', star],
      ],
    },
  });
}

// ——— saying thank you ———

function thankForm(g: GiftLink, gift: Gift) {
  toPage();
  onBox = null;
  const hidden = g.secret && !!g.from;
  const d: Draft = { ...emptyDraft(), from: g.to || myName, letter: '' };
  const error = h('p', { class: 'error', role: 'alert' });
  const from = nameInput(d.from, 'given-name', (v) => (d.from = v));
  const letter = h('textarea', { maxlength: LIMITS.letter, rows: 4, placeholder: `${gift.name} is exactly what I never knew I needed.` });
  const media = mediaField(d);
  show({
    tint: 'green',
    tall: true,
    leave: media.stop,
    body: [
      h('h2', {}, hidden ? 'Say thanks to find out who it was' : g.from ? `Say thanks to ${g.from}` : 'Say thank you'),
      h('label', {}, 'Your name', from),
      error,
      h('label', {}, 'Your thank-you', letter),
      media.el,
    ],
    actions: [
      wide(
        btn(hidden ? 'Say thanks and reveal' : 'Wrap the thank-you', 'primary', () => {
          if (!d.from.trim()) {
            error.textContent = 'Add your name, so they know it was you.';
            from.setAttribute('aria-invalid', 'true');
            from.focus();
            return;
          }
          d.letter = letter.value.trim() || `${gift.name} is exactly what I never knew I needed. Thank you!`;
          if (!myName) saveName(d.from);
          goto(() => thanked(g, gift, d, hidden));
        }),
      ),
      wide(btn('Back', 'text', () => goto(() => unwrapped(g, gift)))),
    ],
  });
}

function thanked(g: GiftLink, gift: Gift, d: Draft, reveal: boolean) {
  const url = thanksUrl(BASE, {
    gift: g.gift,
    from: d.from,
    to: g.from,
    letter: d.letter,
    link: g.link,
    photo: !!d.photo,
    voice: !!d.voice,
  });
  if (reveal) {
    stage.bubble.say(`It was ${g.from} all along!`);
    stage.party();
    sfx.fanfare();
  } else sfx.love();
  show({
    tint: 'green',
    tall: true,
    body: [
      reveal && h('p', { class: 'lead' }, 'Your secret friend was…'),
      reveal ? h('h1', {}, `${g.from}!`) : h('h2', {}, 'Your thank-you is wrapped'),
      h('p', {}, `Send it back to ${g.from || 'whoever sent you the gift'}. It opens like a gift, too.`),
      ...shareButtons(() => url, () => `${d.from.trim()} says thank you 💌 Open it:`, 'A thank-you for you'),
      linkBox(url),
      ...mediaStep(d, d.letter, d.from),
    ],
    actions: [
      wide(btn('Keep the chain alive', 'primary', () => keepGoing(g, d.from))),
      wide(btn('Back to the gift', 'text', () => goto(() => unwrapped(g, gift)))),
    ],
  });
}

function openThanks(t: ThanksLink) {
  const gift = giftById(t.gift)!;
  const who = t.from || 'Somebody';
  stage.present('cube', 'berry');
  const again = () => goto(home);
  const open = () =>
    play(async () => {
      onBox = null;
      show(null);
      await stage.open('thank-you', { quote: `Thank you${t.to ? `, ${t.to}` : ''}!`, rarity: 'legendary', initial: '' });
      live.textContent = `${who} says thank you.`;
      show({
        tint: 'green',
        body: [h('h2', {}, `${who} says thank you`), letterBox(t.letter, who), inChat(t, who), h('p', { class: 'small' }, `For ${gift.name}, link #${t.link} of your chain.`)],
        actions: [wide(btn('Start another chain', 'primary', again))],
        panel: {
          title: `${who} says thank you`,
          lines: t.letter ? [`“${t.letter}”`] : [],
          place: 'side',
          buttons: [['Start another chain', 'primary', again]],
        },
      });
    });
  onBox = open;
  show({
    tint: 'green',
    body: [h('h2', {}, t.to ? `${t.to}, something came back` : 'Something came back'), h('p', { class: 'lead' }, `It’s from ${who}.`)],
    actions: [wide(btn('Open it', 'primary', open))],
    panel: { title: 'Something came back', lines: [`It’s from ${who}.`], place: 'tree', buttons: [['Open it', 'primary', open]] },
  });
}

function lost() {
  stage.showTree();
  const on = () => goto(home);
  show({
    tint: 'blue',
    body: [
      h('h2', {}, 'This gift got stuck in a chimney'),
      h('p', {}, 'The link is incomplete, probably cut off when it was copied. Ask for it again, and copy the whole thing.'),
    ],
    actions: [wide(btn('Open a present anyway', 'primary', on))],
    panel: { title: 'This gift got stuck in a chimney', place: 'tree', buttons: [['Open a present anyway', 'primary', on]] },
  });
}

// ——— top bar, headset, start ———

function topBar() {
  toggleJukebox(bar, false);
  let muted = store.get('muted', false);
  setMuted(muted);
  const sound = h('button', { class: 'chipbtn icon', type: 'button' });
  const draw = () => {
    sound.replaceChildren(icon(muted ? ICON.muted : ICON.sound));
    sound.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  };
  sound.addEventListener('click', () => {
    muted = !muted;
    store.set('muted', muted);
    setMuted(muted);
    draw();
  });
  draw();
  const music = h('button', { class: 'chipbtn icon', type: 'button', id: 'musicbtn', 'aria-label': 'Change the music', 'aria-expanded': 'false', 'aria-controls': 'jukebox' }, icon(ICON.note));
  music.addEventListener('click', () => toggleJukebox(music));
  const menu = h('button', { class: 'chipbtn', type: 'button', id: 'menubtn', hidden: true, onclick: () => goto(home) }, icon(ICON.menu), 'Menu');
  bar.replaceChildren(h('button', { class: 'chipbtn brand', type: 'button', 'aria-label': 'UNWRAP IT! Back to the menu', onclick: () => goto(home) }, 'UNWRAP IT!'), menu, h('span', { class: 'space' }), music, sound);
}

function route() {
  const r = parseHash(location.hash);
  chain = null;
  stopSong();
  goto(() => {
    if (r.kind === 'gift') received(r.data);
    else if (r.kind === 'thanks') openThanks(r.data);
    else if (r.kind === 'wish') openWish(r.data);
    else if (r.kind === 'lost') lost();
    else home();
  });
}

async function main() {
  // the canvases in the scene need these before the first drawing
  await Promise.race([
    Promise.all([document.fonts.load('80px "Bagel Fat One"', 'Aé'), ...[500, 800].map((w) => document.fonts.load(`${w} 40px ${SANS}`, 'Aé'))]),
    new Promise((ok) => setTimeout(ok, 2500)),
  ]).catch(() => {});

  if (import.meta.env.DEV && new URLSearchParams(location.search).has('xr')) {
    (await import('./dev/emulator')).installEmulator();
  }

  try {
    stage = new Stage(document.getElementById('scene') as HTMLCanvasElement);
  } catch (e) {
    console.error(e);
    sheet.classList.remove('away');
    sheet.append(h('div', { class: 'scroll' }, h('h2', {}, 'This browser can’t draw in 3D'), h('p', {}, 'Open the same link in Chrome, Safari, Firefox or the Quest browser.')));
    return;
  }
  xr = new XRPlay(stage);
  stage.onFrame = (frame) => xr.update(frame);
  stage.onBox = (i) => onBox?.(i);
  stage.onMood = (level) => jukebox.duck(level);
  stage.secrets.onFound = (_, first) => {
    if (!first) return;
    const n = stage.secrets.found.size;
    if (n < SECRETS.length) return toast(`You touched it. ${n} of ${SECRETS.length} things you shouldn’t have.`);
    lucky = true;
    sfx.fanfare();
    toast('You touched EVERYTHING. Your next present is legendary.');
  };
  xr.onButton = (id) => {
    sfx.tap();
    panelAction[id]?.();
  };
  xr.onPlaced = () => {
    if (stage.atTree) void stage.intro();
  };
  xr.onChange = (active) => {
    if (active && stage.walker.on) goto(home);
    stage.panel.mesh.visible = !!active && !!stage.panel.spec;
    if (!active) measure();
  };
  if (import.meta.env.DEV) Object.assign(window, { stage, xr, jukebox });

  jukebox.play(store.get('playlist', 'fire'));
  onPlayer.changed = measure;
  const wake = () => {
    wakeAudio();
    jukebox.wake();
  };
  for (const type of ['pointerdown', 'keydown', 'click']) addEventListener(type, wake, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !xr.active) sleepAudio();
    else if (navigator.userActivation?.hasBeenActive !== false) wake();
  });
  document.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) sfx.tap();
  });
  // anywhere else closes the jukebox
  const close = () => {
    const b = document.getElementById('musicbtn');
    if (b && !jukeboxEl.hidden) toggleJukebox(b, false);
  };
  document.addEventListener('pointerdown', (e) => {
    if (!(e.target as Element).closest('#jukebox, #musicbtn')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || jukeboxEl.hidden) return;
    close();
    document.getElementById('musicbtn')?.focus();
  });
  // feet on the keyboard: the first step also leaves the picture frame
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || xr.active || (e.target as Element).closest?.('input, select, textarea')) return;
    if (e.key === 'Escape' && stage.walker.on) return goto(mode === 'give' ? pick : home);
    if (!isStep(e.code) || !onBox || !stage.atTree) return;
    if (!stage.walker.on) {
      // the arrows scroll the page until you are up and walking
      if (e.code.startsWith('Arrow')) return;
      walk();
    }
    stage.walker.keys.add(e.code);
    e.preventDefault();
  });
  addEventListener('keyup', (e) => stage.walker.keys.delete(e.code));
  addEventListener('blur', () => stage.walker.keys.clear());
  new ResizeObserver(measure).observe(sheet);
  addEventListener('resize', measure);
  addEventListener('hashchange', route);

  topBar();
  // the first screen asks where to play, so it has to know what this device can do
  const asked = supportedModes().catch((): XRMode[] => []);
  modes = await Promise.race([asked, new Promise<XRMode[]>((ok) => setTimeout(ok, 1200, []))]);
  route();
  const found = (m: XRMode[]) => {
    if (m.join() === modes.join()) return;
    modes = m;
    redraw?.();
  };
  void asked.then(found);
  navigator.xr?.addEventListener('devicechange', () => void supportedModes().then(found, () => {}));
}

void main();
