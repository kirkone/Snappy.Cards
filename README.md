# Snappy Cards

[![Build and Deploy](https://github.com/kirkone/Snappy.Cards/actions/workflows/deploy-to-pages.yaml/badge.svg?branch=main)](https://github.com/kirkone/Snappy.Cards/actions/workflows/deploy-to-pages.yaml)
[![GitHub issues open](https://img.shields.io/github/issues/kirkone/snappy.cards.svg)](https://github.com/kirkone/Snappy.Cards/issues)
[![GitHub pull requests open](https://img.shields.io/github/issues-pr/kirkone/snappy.cards.svg)](https://github.com/kirkone/Snappy.Cards/pulls)
[![GitHub last commit (branch)](https://img.shields.io/github/last-commit/kirkone/snappy.cards/main)](https://github.com/kirkone/Snappy.Cards/commits/main)

Snappy Cards is for sharing your contact information with others.
This card works with data **only** beeing stored in the URL.
To make sharing easier a QR code is also generated.

This site is hosted on GitHub Pages under [snappy.cards/#...](https://snappy.cards/#name=Max%20Mustermann&phone=%2b49%20123%204567890&mail=no@mail.de&web=blog.undefined.de&sub=Mustermann&avatar=snappy:1023.jpeg&background=snappy:1067.jpeg) and can be modified by using several [parameters](#parameters).

The easiest way to make a card is the editor at [snappy.cards/editor/](https://snappy.cards/editor/): fill in the form, watch the card change, then copy the link or download the QR code.

> **Important**:
> The parameters coming after the `#` will never be sent to the server.
> So **everything** stays on **your** client!
> More details about this can be found on [Wikipedia](https://en.wikipedia.org/wiki/URI_fragment).

### Example

![Sample of a card](/doc/images/sample-card.png)
![Sample of a code](/doc/images/sample-code.png)

Here is a live example: [snappy.cards/#...](https://snappy.cards/#name=Max%20Mustermann&phone=%2b49%20123%204567890&mail=no@mail.de&web=blog.undefined.de&sub=Mustermann&avatar=snappy:1023.jpeg&background=snappy:1067.jpeg)
```
https://snappy.cards/#name=Max Mustermann&phone=+49 123 4567890&mail=no@mail.de&web=blog.undefined.de&sub=Mustermann&avatar=snappy:1023.jpeg&background=snappy:1067.jpeg
```

## Parameters

All parameters are optional if you do not want to use them. There is no specific order for them.

```
https://snappy.cards/#name={name}&phone={phone}&mail={mail}&web={web}&sub={subtitle}&avatar={Snappy image id | URL to image}&background={Snappy image id | URL to image}
```

### name

Your name or headline.

### job

Your position in your company or job title.

### phone

A phone number. This line is prefixed with a phone symbol.

### mail

A mail address. This line is prefixed with a mail symbol.

### web

A web address. This line is prefixed with a globe symbol.

### sub

A water mark showed on the bottom of the card. Can be any sort of text or blank to not have it.

### avatar

This is the avatar image on the card. There are the following options:

**snappy:<0000>.jpeg**: Images provided by snappy cards. *Example: snappy:0001.jpeg*  
**Image URL**: You can provide an URL to your own image.  
**empty**: Leave the parameter empty or omit it completely and no avatar will be shown.  
~~random~~: Random image from unsplash. Unsplash is not supported anymore. See #84 for reasons  
~~Unsplash Image~~: Unsplash is not supported anymore. See #84 for reasons  

### background

This is the background image of the card. There are the following options:

**snappy:<0000>.jpeg**: Images provided by snappy cards. *Example: snappy:0001.jpeg*  
**Image URL**: You can provide an URL to your own image.  
**empty**: Leave the parameter empty or omit it completely and the background will be blank.  
~~random~~: Random image from unsplash. Unsplash is not supported anymore. See #84 for reasons  
~~Unsplash Image~~: Unsplash is not supported anymore. See #84 for reasons  

### twt - *deprecated, use "x" instead*

Your handle on twitter.

### x

Your handle on x, formerly known as twitter.

### fb

Your handle on Facebook.

### yt

Your handle on Youtube.

### in

Your handle on Instagram.

### twc

Your handle on Twitch.

### gh

Your handle on Github.

### li

Your handle on LinkedIn.

### xi

Your handle on Xing.

### pp

Your handle for Paypal.me

### pa

Your handle on Patreon.

### pi

Your handle on Pinterest.

### npm

Your handle on npmjs.com

### sc

Your handle on Soundcloud.

### sn

Your handle on Snapchat.

### st

Your handle on Steam.

### mc

Your handle on metacpan.

### sgn

Your handle on Signal.

### tel

Your handle on Telegram.

### x-<icon> - free fields

Any other line on the card, with an icon of your choice. The value can be text or a link.

```
x-cake=12 March&x-map-pin=Berlin&x-book=https://example.com/book|My book
```

Icons: `award`, `bike`, `bluesky`, `book`, `briefcase`, `building`, `cake`, `calendar`, `camera`, `car`, `chat`, `code`, `cup`, `discord`, `flag`, `gamepad`, `gift`, `graduation`, `heart`, `home`, `image`, `info`, `leaf`, `link`, `map-pin`, `mastodon`, `mic`, `music`, `paint`, `pen`, `phone`, `plane`, `reddit`, `restaurant`, `shopping`, `spotify`, `star`, `terminal`, `threads`, `tiktok`, `time`, `translate`, `video`, `whatsapp`. Other names show a neutral icon.

### Display text

Every contact line can show a text instead of its value. Put it after a `|`:

```
web=blog.example.com|My blog&gh=octocat|My code
```

### cfgMaxDetails

Configuration option to determine, how many detail lines are going te be shown.
If the number of detail lines exceeds this configuration option, a button for
toggling the visibility of the remaining detail lines will be shown.

Default is to display all detail lines.

### theme

The look of the card as five whole numbers separated by dots:
`theme=<hue>.<chroma>.<lightness>.<alpha>.<blur>`

- **hue** 0 - 360: the color of the glass (OKLCH hue)
- **chroma** 0 - 100: how colorful the glass is
- **lightness** 0 - 100: how light the glass is; the text switches between light and dark on its own
- **alpha** 0 - 100: how opaque the glass is
- **blur** 0 - 100: how much the background behind the glass is blurred

Example: `theme=60.30.90.55.30` gives a light, warm glass.
Default is `265.10.30.20.20`. A theme with a missing or out of range value is ignored.

### shape

The form of the avatar: `shape=<form>`

- **round**: cut to a circle (default)
- **square**: cut to a square
- **portrait**: cut to 3:4, higher than wide
- **landscape**: cut to 4:3, wider than high
- **original**: the image as it is, within a maximum size

The cut keeps the middle of the image. An unknown form is ignored and the avatar stays round.

## Authors

-   **Kirsten Kluge** - _Initial work_ - [kirkone](https://github.com/kirkone)
-   **Thomas Müller** - _fanzy functional programming, vcard download_ - [tmueller](https://github.com/tmueller)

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
