# UNWRAP IT!

**Open it: https://rogeriobie2016-ship-it.github.io/unwrap-it/**

**The gift you didn't know you wanted.** A Scout House Christmas.

A cabin, a fireplace and a Christmas tree buried in presents of every shape. Pick one. It shakes, the paper flies
off, and something absurd jumps out and talks to you. Behind every joke there is a gift you can really give. Then
wrap it up and send it with just a link: they shake it, unwrap it, hear the song you picked, read your letter, and
send a gift to the next person. That is the chain.

Made for Scout House, "Winner Wonderland" (December 2026). It runs in the browser on a phone, a computer or a
headset, with no login, no app and no server.

## What you can do

- **Choose where to play.** The first screen asks: in AR, in VR, or on this screen. It only offers what the device
  can do. Then one menu: open a present, wrap one for a friend, walk around, take the quiz.
- **Unwrap one.** Sixteen presents on the tree, 47 gifts inside them. 55% common, 35% rare, 10% legendary. There are
  no coins, no empty boxes, nothing to buy. "Make it weirder" rolls again with better odds.
- **Put the menu aside.** "Hide" leaves only the present on the screen, and stays that way while you open the next ones.
- **Walk around.** W A S D and the mouse on a computer, a thumbstick on the screen of a phone, the thumbsticks or
  your own feet in a headset. Carry the presents wherever you want and open them there.
- **Star in your own Christmas movie.** Every gift comes with a parody movie. Add a photo and your name and get the
  poster. The photo never leaves your device until you share it.
- **Find out who you are at Christmas.** Six questions. Are you 62% Grinch and 38% Snoopy? You get a gift, a song and
  a card to show off. The same quiz picks a gift for a friend when you have no idea what to send.
- **Send a gift.** With a letter, a song (Spotify, Apple Music or YouTube), and a secret sender if you like.
- **Show it off.** "I just won this" cards with a QR code, a gift tag to print, and a wishlist of absurd things.
- **Change the music.** Four bands play old carols: by the fire, at the disco, in 8 bits, and on kazoo.
- **Do not touch the socks.** Or the armchair. Or the window. There are eight things in the cabin you should leave
  alone, and a reward for people who do not listen.

## Test it on a Quest in 2 minutes

1. Open the public link in the **Meta Quest Browser**.
2. Press **Play in AR** on the first screen and allow it. Follow the trail of sparks: the tree grows in your own room, next
   to a fireplace, a window and an armchair.
3. Point at any present and pull the trigger. With hand tracking, pinch. It comes to you, shakes and opens.
4. Point at the gift and **hold** the trigger: you are holding it. Turn it around, then let go.
5. Walk: left thumbstick to move, right thumbstick to turn. With hand tracking, pinch the empty air and pull.
   Hold the trigger on a wrapped present to carry it, let go to put it down.
6. Press **Make it weirder** on the panel, then touch the socks. Then the armchair. Then open the window.
7. Press **Exit**, then **Play in AR or VR** at the bottom of the menu and **Play in VR** to stand inside the cabin.

On an Android phone, Chrome offers the same **Play in AR** on the first screen.

If the tree is not in front of you, leave and enter again: it grows where you are looking when you start.
Letters, photos and sharing need a keyboard or your phone, so those buttons take you back to the browser page.

## How a gift link works

The gift travels inside the link itself, after the `#`:

```
https://…/#gift=<base64url of a small JSON: gift, letter, names, song, chain id, link number>
```

- Nothing is stored anywhere. Browsers do not send the part after `#` to the server that hosts the page. The
  chat app you use to send the link does see it.
- The link never expires as long as the page is online.
- **It is not encrypted.** "Keep me secret" hides your name in the app until they say thank you, but somebody
  technical could decode the link. It is a surprise, not a password.
- **A photo or a voice message does not fit in a link.** The app prepares the files and you send them in the same
  chat, right after the link. The gift tells the other person to look for them there.
- **The song is a short code**, not a file. Spotify, Apple Music and YouTube are only contacted after somebody
  picks a song or pastes a link. Without a Spotify login in the same browser, Spotify plays 30-second previews.
- Everything read from a link is checked, shortened and shown as plain text.

`#thanks=` is a thank-you card and `#wish=` is a wishlist. Your name and your wishlist are kept in your own
browser (`localStorage`).

## Run it

Needs Node 24.

```
npm install
npm run dev        # https://localhost:5190, and on your local network for a phone or headset
npm run dev:http   # plain http, for localhost only
npm test
npm run build      # static files in dist/
```

The certificate of `npm run dev` is self-signed, so the browser warns you the first time.

**Without a headset:** add `?xr` on the dev server (`http://localhost:5190/?xr` with `dev:http`) to simulate a
Quest 3 with [IWER](https://github.com/meta-quest/immersive-web-emulation-runtime). The simulator is never part of
the published build.

**Publishing:** `dist/` works on any static host with HTTPS. Set `SITE_URL` to the public address when building so
chat apps can show the preview picture (Vercel and Netlify are detected on their own).

## How it is made

Vite, TypeScript and Three.js. All the gifts are sculpted in code from simple shapes and the sounds are
synthesized with WebAudio, carols included, so there are no models or audio files to download. Fonts: Bagel Fat One
and Inter (both SIL Open Font License).

The movies and characters are affectionate parody. They belong to their owners, who have nothing to do with this.

| Where | What |
| --- | --- |
| `src/main.ts` | The flow: every screen, for pages and for headsets |
| `src/gifts/` | The 47 gifts: text in `bank.ts` and `posters.ts`, sculptures in `models.ts` |
| `src/scene/` | The cabin, the tree, the wrapping, the things you should not touch (`secrets.ts`) |
| `src/scene/walk.ts` | Walking, and what is in the way |
| `src/movies.ts`, `src/quiz.ts` | The posters and the quiz |
| `src/music.ts`, `src/songs.ts` | The jukebox, and songs that travel with a gift |
| `src/cards.ts`, `src/qr.ts` | Pictures to share |
| `src/xr/xr.ts` | Headset sessions, pointing, grabbing |
| `src/links.ts` | Gift, thank-you and wishlist links |
| `src/rng.ts` | Odds, and not repeating gifts |
