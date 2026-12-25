# Japan Move-Out Check (`jp-taikyo-check`)

An offline-first Japanese move-out restoration depreciation calculator based on the **Ministry of Land, Infrastructure, Transport and Tourism (MLIT / 国土交通省)** guidelines (*原状回復をめぐるトラブルとガイドライン*), including the 6-year linear depreciation curve down to **¥1 residual value** after 6 years, normal wear vs tenant-fault split, and an exportable dispute summary card (copyable Japanese/English text + PNG card + local `#` share link).

> **Scope (Class A · Region `JP`):** Built specifically for residential rental move-out settlements in Japan. Full UI is provided in Japanese (`ja`) and English (`en`); unsupported browser languages safely fall back to English.
> **Disclaimer:** For local reference only — not formal legal or tax advice.

## Features

- **Residency Duration & Live 6-Year Curve:** Enter years and months (or tap `2 yr` / `4 yr` / `6 yr+` presets) to see the live MLIT depreciation curve and remaining residual ratio down to ¥1.
- **Line-by-Line Quote Checker:** Add quoted repair items across MLIT categories (Wallpaper/Cloth 6y, Cushion Floor/Carpet 6y, Flooring 6y curve, AC/Equipment 6y, Kitchen Sink 5y, Toilet/Washbasin 15y, Doors/Screens/Tatami surface) and toggle between **Tenant Fault** and **Normal Wear (0%)**.
- **Exportable Dispute Summary Card:** Copy formatted negotiation text, download a clean PNG summary card generated locally via HTML5 Canvas, or copy a shareable `#` URL fragment without uploading anything to any server.
- **100% Local & Offline:** Zero runtime CDN dependencies, zero accounts, works offline and as a single portable `offline.html` file.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/jp-taikyo-check/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone `jp-taikyo-check.html` file.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
