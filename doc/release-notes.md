# Release notes

## Snappy Cards, rebuilt (December 2026)

Snappy Cards was rebuilt from the ground up (#99). The card still lives entirely in its link, and the plain `#` links made before, with every QR code printed from them, keep working.

### Breaking

- **Old compressed share links (`data=…`) no longer open.** They came from the share button of the old app. Plain links, and every printed QR code, were never compressed and still work. Such a link now opens the start page, saying there is no card to read in it; the card has to be made again in the editor. The packed links in the new QR codes (`#1<digits>`) carry a version, so a later change of their format will not break them.
- **Parameters after `?` are no longer read.** Whatever follows `?` reaches the server, so a card lives after `#` only. Snappy Cards has made `#` links since 2022; a link like `snappy.cards/?name=…` now opens the start page.
- **Images from Unsplash** were already gone before the rebuild (#84) and stay gone.

Nothing else breaks: every parameter keeps its name (`twt` still works next to `x`), older image ids like `snappy:1023.jpeg` or `snappy:023` still find their image, and unknown parameters are ignored as before.

### New

- **Editor** at [snappy.cards/editor/](https://snappy.cards/editor/) with the card on a live stage: tabs for content, images, look and the link with its QR code as SVG or PNG, undo and redo, entries to drag into order, built-in images or your own or a color, contact lines for every platform, free lines with icons, colors, glass and blur, and the card alone at a click. It follows the light or dark mode of the system.
- **Start page** for a link without a card: what Snappy Cards is, an example, and the way to the editor (#4, #80).
- **Free lines** `x-<icon>=<text>` with a choice of icons, as text or link (#52).
- **Display text** for every line: `web=blog.example.com|My blog` (#96).
- **The same line more than once**, in the order of the link (#51, #81).
- **Avatar shapes**: `shape=round|square|portrait|landscape|original` (#87).
- **Theme**: hue, colorfulness, lightness, opacity and blur of the glass, `theme=265.10.30.20.20`; the text is white or black as the glass and a background color need.
- **Text color** of your own: `text=330.60.70`, any color, for the text and the icons.
- **Background color** instead of an image: `background=color:200.40.45`, a light from the top left in that color. Without a background the light is a quiet gray tinted by the glass, also on dark glass, and the editor shows it as the card does.
- **`cfgMaxDetails=0`** folds all lines away (#95).
- **Install** a card on your home screen or desktop; it opens that card, and edits made in the installed app stay. **Offline** once a card has been opened (#20).
- **English and German**, following the browser.
- **Host it yourself**: every release comes with `snappy-cards-<version>.zip`, the finished site for any web space, at the root of a domain or in any folder. A card made there only goes through your own server.
- **vCard** with every profile (`X-SOCIALPROFILE`, #37), the avatar, free lines, and name fields iOS imports correctly (#36).

### Changed

- **Pages are stacked vertically** on every device, with a small menu at the bottom and a hint below the card. Sideways swiping, hard to discover, is gone.
- **Smaller QR codes**: a QR code holds the card packed, as digits, which a QR code stores most densely. A typical card goes from 57 × 57 to 49 × 49 modules, a large one from 89 × 89 to 69 × 69; easier to scan from further away.
- **A link without a card to read** (damaged, from the old share button, or with nothing of a card in it) opens the start page with a notice instead of an empty card.
- **The QR code page** shares the link or copies it, and offers the vCard. Phone cameras now always open the QR code as a link (#117).
- **Keyboard**: arrow keys, Page Up/Down, Home and End move between the pages (#75). The current page is marked in the menu (#76).
- **Accessibility**: screen reader labels, focus, text that switches between light and dark to suit the glass.
- **The generator script** (`script/generate_card.sh`) is gone; the editor replaces it.

### Under the hood

- Vite, Preact and TypeScript; Preact is the only runtime dependency, the QR code generator is included unchanged.
- About 19 kB of JavaScript (gzip) to show a card, the QR code generator (4 kB) loads after it. Lighthouse: 97 to 100 in every category.
- A small functional core, fully tested, with a contract of what each link means.
- Adding a platform takes one entry in `src/model/platforms.ts`.
