# Snappy Cards

[![Release](https://github.com/kirkone/Snappy.Cards/actions/workflows/release.yaml/badge.svg)](https://github.com/kirkone/Snappy.Cards/actions/workflows/release.yaml)
[![GitHub issues open](https://img.shields.io/github/issues/kirkone/snappy.cards.svg)](https://github.com/kirkone/Snappy.Cards/issues)
[![GitHub pull requests open](https://img.shields.io/github/issues-pr/kirkone/snappy.cards.svg)](https://github.com/kirkone/Snappy.Cards/pulls)
[![GitHub last commit (branch)](https://img.shields.io/github/last-commit/kirkone/snappy.cards/main)](https://github.com/kirkone/Snappy.Cards/commits/main)

Snappy Cards is a digital business card that lives **entirely in its link**.
Show its QR code or send the link, and anyone can open your card in the browser and save you as a contact with one tap.

> **You keep control of your data.**
> With most digital business cards you hand your data over: it sits in the provider's database, next to everyone else's, under their rules.
> A database like that is a target. When it leaks, your data leaks with it, and you have no say in it.
> A Snappy Card is its link. There is no database, so there is nothing to leak.
>
> - **Nothing to leak.** No account, no database, nothing stored on our side. Your data is only where you put it.
> - **Nothing seen.** The part of a link after `#` never reaches a server ([why](https://en.wikipedia.org/wiki/URI_fragment)). snappy.cards only delivers the app and never learns whose card is opened.
> - **You decide who gets it.** Show the QR code, and your card goes to the phone in front of you. Send the link, and it goes where that message goes. Nobody but you can change your card.
>
> An image from another website lets that website see the visit, as any image on the web does.
>
> Want nobody in between at all? [Host it yourself](#host-it-yourself).

Make your card in the editor at [snappy.cards/editor/](https://snappy.cards/editor/): fill in the form and watch the card change beside it. Its link tab has the whole link to copy and the QR code as SVG or PNG for print.

What changed with the rebuild in December 2026 is in the [release notes](/doc/release-notes.md).

## Example

![A card](/doc/images/sample-card.webp)
![The QR code of the card](/doc/images/sample-code.webp)

Open it live: [snappy.cards/#name=Max Mustermann&…](https://snappy.cards/#name=Max%20Mustermann&job=Developer&phone=%2B49%20123%204567890&mail=no@mail.de&web=blog.undefined.de&gh=maxmustermann&sub=Mustermann&avatar=snappy:1023&background=snappy:1067)

```
https://snappy.cards/#name=Max Mustermann&job=Developer&phone=%2B49 123 4567890&mail=no@mail.de&web=blog.undefined.de&gh=maxmustermann&sub=Mustermann&avatar=snappy:1023&background=snappy:1067
```

## Features

- **Editor** with the card on a live stage beside the form: tabs for content, images, look and the link with its QR code, undo and redo, entries to drag into order, the card alone at a click, built-in images or your own, a background color, avatar shapes, contact lines for many platforms and free lines with icons, colors, glass and blur. It follows the light or dark mode of the system.
- **Three pages**: the card, its QR code with sharing and a vCard download, and a page about Snappy Cards. Scroll, swipe, use the menu at the bottom or the arrow keys.
- **Into the address book**: the vCard holds name, job, phone, mail, web, every profile and the avatar.
- **Install it**: add a card to your home screen or desktop. It opens that card, and edits made in the installed app stay.
- **Works offline** once a card has been opened.
- **English and German**, following the language of the browser. What the card says is never translated.
- **Accessible**: keyboard, screen readers, and contrast that adapts to the color of the glass.
- **Light**: about 19 kB of JavaScript (gzip) to show a card, the QR code generator loads after it.

![The editor](/doc/images/sample-editor.webp)

## Parameters

All parameters are optional, in any order. They follow `#`, so they never reach a server. Parameters after `?` are not read.

```
https://snappy.cards/#name={name}&job={job}&phone={phone}&mail={mail}&web={web}&sub={footer}&avatar={image}&background={image}
```

Unknown parameters and values that make no sense are ignored, so a link never breaks the card.

A `+` in a link stands for a space. Write a plus sign, as in an international phone number, as `%2B`: `phone=%2B49 123 4567890`. The editor does this for you.

### name

Your name or headline.

### job

Your position or job title.

### sub

A short line at the bottom of the card. Leave it out to have none.

### avatar

The picture on the card:

- **`snappy:0000`**: one of the images that come with Snappy Cards, *e.g. `snappy:1023`*. The editor shows them all. Older forms like `snappy:1023.jpeg` or `snappy:023` still work.
- **An image URL**: your own picture. Mind that the website it comes from can see who looks at your card.
- **Left out**: no avatar.

Images from Unsplash are not supported anymore, see #84.

### shape

The form of the avatar: `shape=<form>`

- **round**: cut to a circle (default)
- **square**: cut to a square
- **portrait**: cut to 3:4, higher than wide
- **landscape**: cut to 4:3, wider than high
- **original**: the image as it is, within a maximum size

The cut keeps the middle of the image. An unknown form is ignored and the avatar stays round.

### background

What lies behind the card: an image, with the same options as `avatar`, or a color.

- **`color:<hue>.<chroma>.<lightness>`**: a light from the top left in this color, darkening towards the far corner, *e.g. `color:200.40.45`*. Three whole numbers on the scale of [`theme`](#theme): hue 0 - 360, chroma and lightness 0 - 100. A color with a missing or out of range value is ignored.
- **Left out**: the same light in a quiet gray, tinted by the color of the glass.

### Contact and profiles

Every line can appear more than once and shows in the order of the link.

| Parameter | Line | Example |
|---|---|---|
| `phone` | Phone | `phone=%2B49 123 4567890` |
| `mail` | Email | `mail=me@example.com` |
| `web` | Website | `web=blog.example.com` |
| `li` | LinkedIn | `li=max-mustermann` |
| `xi` | Xing | `xi=Max_Mustermann` |
| `x` | X, formerly Twitter (`twt` still works) | `x=maxmustermann` |
| `fb` | Facebook | `fb=max.mustermann` |
| `yt` | YouTube | `yt=maxmustermann` |
| `in` | Instagram | `in=maxmustermann` |
| `pi` | Pinterest | `pi=maxmustermann` |
| `sn` | Snapchat | `sn=maxmustermann` |
| `sgn` | Signal | `sgn=maxmustermann.01` |
| `tel` | Telegram | `tel=maxmustermann` |
| `gh` | GitHub | `gh=maxmustermann` |
| `npm` | npm | `npm=maxmustermann` |
| `mc` | MetaCPAN | `mc=MAXMUSTER` |
| `pp` | PayPal.me | `pp=maxmustermann` |
| `pa` | Patreon | `pa=maxmustermann` |
| `twc` | Twitch | `twc=maxmustermann` |
| `st` | Steam | `st=maxmustermann` |
| `sc` | SoundCloud | `sc=maxmustermann` |

### x-&lt;icon&gt; - free lines

Any other line on the card, with an icon of your choice. The value can be text or a link.

```
x-cake=12 March&x-map-pin=Berlin&x-book=https://example.com/book|My book
```

Icons: `award`, `bike`, `bluesky`, `book`, `briefcase`, `building`, `cake`, `calendar`, `camera`, `car`, `chat`, `code`, `cup`, `discord`, `flag`, `gamepad`, `gift`, `graduation`, `heart`, `home`, `image`, `info`, `leaf`, `link`, `map-pin`, `mastodon`, `mic`, `music`, `paint`, `pen`, `phone`, `plane`, `reddit`, `restaurant`, `shopping`, `spotify`, `star`, `terminal`, `threads`, `tiktok`, `time`, `translate`, `video`, `whatsapp`. Other names show a neutral icon.

### Display text

Every line can show a text instead of its value. Put it after a `|`:

```
web=blog.example.com|My blog&gh=octocat|My code
```

### cfgMaxDetails

How many lines the card shows at first: `cfgMaxDetails=3`. The others are folded away behind a button. `0` folds all of them away. Left out, all lines are shown.

### theme

The look of the card as five whole numbers separated by dots:
`theme=<hue>.<chroma>.<lightness>.<alpha>.<blur>`

- **hue** 0 - 360: the color of the glass (OKLCH hue)
- **chroma** 0 - 100: how colorful the glass is
- **lightness** 0 - 100: how light the glass is; the text switches between white and black on its own, unless [`text`](#text) sets a color
- **alpha** 0 - 100: how opaque the glass is
- **blur** 0 - 100: how much the background behind the glass is blurred

Example: `theme=60.30.90.55.30` gives a light, warm glass.
Default is `265.10.30.20.20`. A theme with a missing or out of range value is ignored.

### text

The color of the text: `text=<hue>.<chroma>.<lightness>`, three whole numbers on the scale of [`theme`](#theme), *e.g. `text=330.60.70`* for pink. The icons take it too.
Left out, the text is white or black, whichever the glass needs; with a background color, glass and color together decide. Over an image the glass alone decides, as the image is not known: where that reads badly, set a color. Any color is allowed, also one that is hard to read; the editor shows at once how it looks. A color with a missing or out of range value is ignored.

### QR codes

A QR code holds the card packed, so it gets as small as it can: `https://snappy.cards/#1<digits>`. The parameters become a compact list of bytes (each parameter name one byte), deflated when that helps, written as one long number. A QR code stores digits far more densely than letters, so the code of a typical card shrinks by about a quarter, e.g. from 57 × 57 to 49 × 49 modules. The first digit is the version of the format.

The link to copy and send stays readable. Both open the same card.

The compressed links of the old Snappy Cards (`data=…`) do not open anymore; they show the start page, saying there is no card to read in the link. Plain `#` links from back then, and every QR code printed with them, still work.

## Host it yourself

Snappy Cards is a static site: no server code, no database. Any web space can host it, from a web server or a NAS to GitHub Pages.

1. Download `snappy-cards-<version>.zip` from the [latest release](https://github.com/kirkone/Snappy.Cards/releases/latest).
2. Unpack it where it should live: the root of a domain like `https://cards.example.com/`, or any folder like `https://example.com/cards/`.
3. Make your card in its editor, e.g. `https://cards.example.com/editor/`. Its links and QR codes point to your address, so your card only ever goes through your own server.

Serve it over HTTPS, so the card can be installed and works offline. Open a folder with the slash at its end (`https://example.com/cards/`): the app finds its files from there. Most web servers add a missing slash on their own; some, like Azure Storage, do not. The links Snappy Cards makes always have it.

To move a card from snappy.cards, open it in your own editor: replace `https://snappy.cards/#` in its link by `https://cards.example.com/editor/#`. QR codes already printed keep pointing to snappy.cards.

## Development

Snappy Cards is built with [Vite](https://vite.dev), [Preact](https://preactjs.com) and TypeScript, with Preact as its only runtime dependency.

```
npm install
npm run start:cards     # dev server on http://localhost:3000
npm run test:cards      # tests
npm run check:cards     # lint, spell check, types
npm run build:cards     # build into ./build
```

The code lives in `src/Cards`:

- `src/model`: the card, the link format, the vCard and the platforms. Plain functions without the browser, fully tested.
- `src/app`: the card, its QR code and the start page.
- `src/editor`: the editor.
- `src/contract`: what a link means, as examples the tests hold the code to.

Adding a platform takes one entry in `src/model/platforms.ts`, its icon in `src/assets/icons.svg` and a line in this README. For the packed QR codes, append its parameter to `KEY_CODES` in `src/model/compression.ts`: at the end only, a code once given never changes.

### Releases

The live site at snappy.cards changes only with a release, so `main` can be ahead of it. Publishing a release on GitHub checks, tests and builds the site once, attaches it as `snappy-cards-<version>.zip` and deploys it. A pre-release gets the package but does not go live.

## Authors

-   **Kirsten Kluge** - _Initial work_ - [kirkone](https://github.com/kirkone)
-   **Thomas Müller** - _fancy functional programming, vCard download_ - [tmueller](https://github.com/tmueller)

See also the list of [contributors](https://github.com/kirkone/Snappy.Cards/graphs/contributors) who participated in this project.

## Acknowledgments

### Design

The design and layout is inspired by this YouTube video: [Html CSS Glassmorphism Business Card Design](https://www.youtube.com/watch?v=Glsby66vuLA) by [Online Tutorials](https://www.youtube.com/channel/UCbwXnUipZsLfUckBPsC7Jog)

### Images

- 0001 - 0999 - Images generated by AI with Microsoft Designer
- 1000 - 1999 - Images by **Kirsten Kluge** [photo.kirk.one](https://photo.kirk.one)
- 2000 - 2999 - Images by **Oliver Guhr** [oliverguhr.eu](https://oliverguhr.eu)

### QR Code

The QR codes are made with the [QR Code generator library](https://www.nayuki.io/page/qr-code-generator-library) by Project Nayuki (MIT License), included unchanged in `src/Cards/src/vendor/qrcodegen`.

### URI fragment

More information about the used uri fragment to store the information on the client side:
[Wikipedia - URI fragment](https://en.wikipedia.org/wiki/URI_fragment)
