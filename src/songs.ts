// A song that travels with the gift. The link only carries a short code for it, and the music plays in
// whatever the receiver uses: Spotify, Apple Music or YouTube. Nothing from them loads until it is asked for.

export type Service = 'spotify' | 'apple' | 'youtube';
export const SERVICE: Record<Service, string> = { spotify: 'Spotify', apple: 'Apple Music', youtube: 'YouTube' };

interface Song {
  id: string;
  title: string;
  by: string;
  apple: number;
  spotify: string;
  youtube: string;
}
const row = (id: string, title: string, by: string, apple: number, spotify: string, youtube: string): Song => ({ id, title, by, apple, spotify, youtube });

export const SONGS: Song[] = [
  row('mariah', 'All I Want for Christmas Is You', 'Mariah Carey', 585972803, '0bYg9bo50gSsH3LtXe2SQn', 'yXQViqx6GMY'),
  row('last', 'Last Christmas', 'Wham!', 282658482, '2FRnf9qhLbvw8fu4IBXx78', 'E8gmARGvPlI'),
  row('bellrock', 'Jingle Bell Rock', 'Bobby Helms', 1454857499, '7vQbuQcyTflfCIOu3Uzzya', 'Z0ajuTaHBtM'),
  row('rockin', 'Rockin’ Around the Christmas Tree', 'Brenda Lee', 1442732095, '2EjXfH91m7f8HiJN1yQg97', '1qYz7rfgLWE'),
  row('feliz', 'Feliz Navidad', 'José Feliciano', 255615879, '0oPdaY4dXtc3ZsaG17V972', 'N8NcQzMQN_U'),
  row('grinch', 'You’re a Mean One, Mr. Grinch', 'Thurl Ravenscroft', 1440922974, '6ZgigeSB0XUMqc0jjzaq6d', 'cGSneujgGT8'),
  row('santa', 'Santa Tell Me', 'Ariana Grande', 1444319982, '0lizgQ7Qw35od7CYaoMBZb', 'nlR0MkrRklg'),
  row('linus', 'Linus and Lucy', 'Vince Guaraldi Trio', 1650319530, '0MmNrhvLcoWjo7AOr0vgka', 'x6zypc_LhnM'),
  row('whats', 'What’s This?', 'Danny Elfman', 1440662601, '0U5KyiC7CJjTGlB7RhPI3x', 'o36k8upu3Ks'),
  row('hedwig', 'Hedwig’s Theme', 'John Williams', 89285956, '1n8NKQRg8LVHy7oUhUgbFF', 'wtHra9tFISY'),
  row('home', 'Somewhere in My Memory (Home Alone)', 'John Williams', 1049529734, '1FlxqJmoZWS2q1uRlyZVur', 'rQ0r-R0M0ZA'),
  row('frozen', 'Let It Go', 'Idina Menzel', 1440626764, '1iMT6unDD0DwPgpO7ZRNq2', 'L0MK7qz13bU'),
  row('baby', 'Christmas (Baby Please Come Home)', 'Darlene Love', 336037344, '46pF1zFimM582ss1PrMy68', 'UV8x7H3DD8Y'),
];

/** Ready-made lists for people who cannot choose. Spotify keeps these public and up to date. */
export const LISTS = [
  { id: 's.playlist.37i9dQZF1DX0Yxoavh5qJV', title: 'Christmas Hits' },
  { id: 's.playlist.37i9dQZF1DX6R7QUWePReA', title: 'Christmas Classics' },
];
const byId = (code: string) => SONGS.find((s) => s.id === code);

// Everything that is not on the list: which service, what kind of thing, and its id over there.
const OWN = /^(?:s\.(track|album|playlist)\.([A-Za-z0-9]{22})|y\.(v)\.([\w-]{11})|y\.(list)\.([\w-]{12,64})|a\.([a-z]{2})\.(song|album|playlist)\.(\d{5,12}|pl\.[\w-]{5,48}))$/;

/** Only codes this app could have made come out of here. Anything else is no song at all. */
export function checkSong(code: unknown): string {
  return typeof code === 'string' && (byId(code) || OWN.test(code)) ? code : '';
}

/** Understands what people paste from the share menu of each app. '' when it is something else. */
export function readSong(text: string): string {
  const uri = /^\s*spotify:(track|album|playlist):([A-Za-z0-9]{22})\s*$/.exec(text);
  if (uri) return `s.${uri[1]}.${uri[2]}`;
  const found = /https?:\/\/\S+/.exec(text)?.[0] ?? (/^\s*(?:www\.|m\.|music\.|open\.)?(?:youtube|youtu|spotify|apple)\.\S+/.test(text) ? `https://${text.trim()}` : '');
  let u: URL;
  try {
    u = new URL(found);
  } catch {
    return '';
  }
  const path = u.pathname.split('/').filter(Boolean);
  const host = u.hostname.replace(/^(www|m)\./, '');
  let code = '';
  if (host === 'open.spotify.com') {
    // …/intl-pt/playlist/ID, …/embed/playlist/ID and the old …/user/NAME/playlist/ID
    const p = path.slice(Math.max(0, path.findIndex((x) => /^(track|album|playlist)$/.test(x))));
    code = `s.${p[0]}.${p[1]}`;
  } else if (host === 'youtu.be') code = `y.v.${path[0]}`;
  else if (host === 'youtube.com' || host === 'music.youtube.com') {
    const v = u.searchParams.get('v') ?? (path[0] === 'shorts' || path[0] === 'live' ? path[1] : null);
    code = v ? `y.v.${v}` : `y.list.${u.searchParams.get('list')}`;
  } else if (host === 'music.apple.com') {
    const [country, kind] = path;
    const track = u.searchParams.get('i');
    code = track ? `a.${country}.song.${track}` : `a.${country}.${kind}.${path.at(-1)}`;
  }
  return checkSong(code);
}

/** The short links some phones share only say where to go once you open them. */
export const isShort = (text: string) => /\b(spotify\.link|spotify\.app\.link|on\.soundcloud\.com|apple\.co)\//.test(text);

/** Asks Spotify what a link is called. null: it exists only for its owner, or not at all. undefined: no idea. */
export async function spotifyName(code: string): Promise<string | null | undefined> {
  const m = /^s\.(track|album|playlist)\.(\w{22})$/.exec(code);
  if (!m) return undefined;
  try {
    const r = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/${m[1]}/${m[2]}`);
    if (r.status === 404 || r.status === 400) return null;
    const { title } = (await r.json()) as { title?: unknown };
    return typeof title === 'string' ? title.slice(0, 80) : undefined;
  } catch {
    return undefined;
  }
}

export interface Option {
  service: Service;
  embed: string;
  /** What Spotify's own player calls it. */
  uri?: string;
  open: string;
  height: number;
}
export interface Tune {
  title: string;
  options: Option[];
}

const spotify = (kind: string, id: string): Option => ({
  service: 'spotify',
  embed: `https://open.spotify.com/embed/${kind}/${id}`,
  open: `https://open.spotify.com/${kind}/${id}`,
  uri: `spotify:${kind}:${id}`,
  height: kind === 'track' ? 80 : 152,
});
const apple = (country: string, kind: string, id: string): Option => ({
  service: 'apple',
  embed: `https://embed.music.apple.com/${country}/${kind}/${id}`,
  open: `https://music.apple.com/${country}/${kind}/${id}`,
  height: kind === 'song' ? 175 : 260,
});
const youtube = (id: string): Option => ({
  service: 'youtube',
  embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
  open: `https://www.youtube.com/watch?v=${id}`,
  height: 200,
});
const youtubeList = (id: string): Option => ({
  service: 'youtube',
  embed: `https://www.youtube-nocookie.com/embed/videoseries?list=${id}&autoplay=1&playsinline=1`,
  open: `https://www.youtube.com/playlist?list=${id}`,
  height: 200,
});

export function tune(code: string): Tune | null {
  const s = byId(code);
  if (s) {
    return {
      title: `${s.title} by ${s.by}`,
      options: [spotify('track', s.spotify), apple('us', 'song', String(s.apple)), youtube(s.youtube)],
    };
  }
  const m = OWN.exec(code);
  if (!m) return null;
  const list = LISTS.find((l) => l.id === code);
  if (list) return { title: `${list.title} on Spotify`, options: [spotify('playlist', m[2]!)] };
  if (m[1]) return { title: `${m[1] === 'album' ? 'An' : 'A'} ${m[1]} on Spotify`, options: [spotify(m[1], m[2]!)] };
  if (m[3]) return { title: 'A video on YouTube', options: [youtube(m[4]!)] };
  if (m[5]) return { title: 'A playlist on YouTube', options: [youtubeList(m[6]!)] };
  return { title: `${m[8] === 'album' ? 'An' : 'A'} ${m[8]} on Apple Music`, options: [apple(m[7]!, m[8]!, m[9]!)] };
}
