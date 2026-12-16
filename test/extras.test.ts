import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { GIFTS, giftById } from '../src/gifts/bank';
import { giftUrl, LIMITS } from '../src/links';
import { movieById, movieFor, MOVIES } from '../src/movies';
import { CAROLS, parseMelody, PLAYLISTS } from '../src/music';
import { qrModules } from '../src/qr';
import { PERSONAS, pickQuestions, QUESTIONS, ROUNDS, score, WHO, type Answer } from '../src/quiz';
import { checkSong, isShort, LISTS, readSong, SONGS, tune } from '../src/songs';

describe('the quiz', () => {
  it('only promises gifts, movies and songs that exist', () => {
    for (const who of WHO) {
      const p = PERSONAS[who];
      expect(p.gifts.filter((g) => !giftById(g)), who).toEqual([]);
      expect(movieById(p.movie), who).toBeDefined();
      expect(tune(p.song), who).not.toBeNull();
    }
  });

  it('can end in every character', () => {
    const named = new Set(QUESTIONS.flatMap((q) => q.answers.map((a) => a[1])));
    expect([...named].sort()).toEqual([...WHO].sort());
  });

  it('asks different questions each time, never the same one twice', () => {
    for (const r of [0, 0.5, 0.999]) expect(new Set(pickQuestions(() => r)).size).toBe(ROUNDS);
  });

  it('adds up to 100, with the winner first', () => {
    let seed = 1;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) {
      const answers = pickQuestions(rand).map((q): Answer => q.answers[Math.floor(rand() * q.answers.length)]!);
      const { who, mix } = score(answers);
      expect(mix.reduce((n, [, v]) => n + v, 0)).toBe(100);
      expect(mix[0]![0]).toBe(who);
      for (const [, v] of mix) expect(v).toBeLessThanOrEqual(mix[0]![1]);
    }
  });
});

describe('the movies', () => {
  it('casts every gift, and every poster gift has its movie', () => {
    for (const g of GIFTS) {
      expect(movieFor(g.id), g.id).toBeDefined();
      if (g.id.startsWith('movie-')) expect(movieFor(g.id).id).toBe(g.id.slice(6));
    }
    expect(new Set(MOVIES.map((m) => m.id)).size).toBe(MOVIES.length);
  });
});

describe('the jukebox', () => {
  it('has notes it can play, in bars that add up', () => {
    for (const [id, c] of Object.entries(CAROLS)) {
      const notes = parseMelody(c.melody);
      for (const n of notes) expect(n.beats, id).toBeGreaterThan(0);
      const beats = notes.reduce((n, x) => n + x.beats, 0);
      // the last bar may be short by exactly the pickup, as it is in songbooks
      const bars = c.chords.split(' ').length * c.bar;
      expect([bars, bars + c.pickup], id).toContain(Math.round(beats * 1000) / 1000);
      expect(c.melody.trim().split(/\s+/).filter((t) => !/^([A-G][#b]?\d|R|-|_|r):[\d.]+$/.test(t)), id).toEqual([]);
    }
  });

  it('has only songs it knows in its playlists', () => {
    for (const p of PLAYLISTS) expect(p.songs.filter((s) => !CAROLS[s]), p.id).toEqual([]);
  });
});

describe('a song in the gift', () => {
  it('understands what people paste', () => {
    const id = '0bYg9bo50gSsH3LtXe2SQn';
    expect(readSong(`https://open.spotify.com/track/${id}?si=abc`)).toBe(`s.track.${id}`);
    expect(readSong(`https://open.spotify.com/intl-pt/playlist/${id}`)).toBe(`s.playlist.${id}`);
    expect(readSong(`https://open.spotify.com/playlist/${id}?si=1a2b3c&pi=x`)).toBe(`s.playlist.${id}`);
    expect(readSong(`https://open.spotify.com/embed/playlist/${id}`)).toBe(`s.playlist.${id}`);
    expect(readSong(`https://open.spotify.com/user/somebody/playlist/${id}`)).toBe(`s.playlist.${id}`);
    expect(readSong(`Listen to this: https://open.spotify.com/playlist/${id}`)).toBe(`s.playlist.${id}`);
    expect(isShort('https://spotify.link/AbCdEf')).toBe(true);
    for (const l of LISTS) expect(tune(checkSong(l.id))?.options[0]?.uri).toMatch(/^spotify:playlist:/);
    expect(readSong(`Listen to this! https://youtu.be/yXQViqx6GMY?si=x`)).toBe('y.v.yXQViqx6GMY');
    expect(readSong('https://www.youtube.com/watch?v=yXQViqx6GMY&t=3')).toBe('y.v.yXQViqx6GMY');
    expect(readSong('https://music.apple.com/br/album/whatever/585972750?i=585972803')).toBe('a.br.song.585972803');
  });

  it('turns everything else away', () => {
    for (const bad of ['', 'hello', 'https://evil.test/track/0bYg9bo50gSsH3LtXe2SQn', 'javascript:alert(1)', 'https://open.spotify.com/user/me']) expect(readSong(bad), bad).toBe('');
    for (const bad of ['s.track."><script>', 'y.v.short', 'constructor', 7, null]) expect(checkSong(bad)).toBe('');
  });

  it('offers every song on the list on three services', () => {
    for (const s of SONGS) {
      const t = tune(s.id)!;
      expect(t.options.map((o) => o.service)).toEqual(['spotify', 'apple', 'youtube']);
      for (const o of t.options) expect(o.embed).toMatch(/^https:\/\/(open\.spotify\.com|embed\.music\.apple\.com|www\.youtube-nocookie\.com)\//);
    }
  });
});

describe('the codes on the cards', () => {
  const scan = (text: string) => {
    const m = qrModules(text);
    const scale = 4;
    const size = (m.length + 8) * scale;
    const px = new Uint8ClampedArray(size * size * 4).fill(255);
    m.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (!dark) return;
        for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) px.fill(0, (((y + 4) * scale + j) * size + (x + 4) * scale + i) * 4, (((y + 4) * scale + j) * size + (x + 4) * scale + i) * 4 + 3);
      }),
    );
    return jsQR(px, size, size)?.data;
  };
  it('can be read by a camera, even with a whole gift inside', () => {
    const base = 'https://example.github.io/unwrap-it/';
    expect(scan(base)).toBe(base);
    const url = giftUrl(base, {
      gift: 'movie-nightmare', from: 'M'.repeat(24), to: 'M'.repeat(24), letter: 'm'.repeat(LIMITS.letter), secret: true,
      chain: 'abc12345', link: 99, trail: Array(LIMITS.trail).fill('M'.repeat(24)), photo: true, voice: true, song: 'mariah',
    });
    expect(scan(url)).toBe(url);
  });
});
