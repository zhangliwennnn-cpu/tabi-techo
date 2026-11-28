# Tabi Techo — Itinerary & Split

A front-end-only prototype for planning a trip and splitting costs among travellers. React + TypeScript + Vite + Tailwind CSS v4 + lucide-react + html-to-image. All data lives in `localStorage`; a Kyoto 2-night / 3-day demo for three people loads on first visit.

## Run

```bash
npm install --no-bin-links   # the project sits on an exFAT volume, which has no symlinks
npm run dev                  # http://localhost:5173
npm run build
```

The `npm` scripts call `node node_modules/...` directly, so they work without `node_modules/.bin`.

## Structure

```
src/
  types.ts              Data model (Trip, Day, Stop, Expense, ...)
  i18n.en.ts            English source dictionary (defines the Dict type)
  i18n.locales.ts       Japanese / Chinese dictionaries
  i18n.ts               Context, labels, helpers
  demoData.ts           Trilingual Kyoto demo, getDemoTrip(lang)
  store.ts              localStorage-backed state; demo copy follows language until edited
  utils/
    settlement.ts       Shares, balances, greedy minimum-transfer settlement
    format.ts           Money / date / time / CJK-aware padding
    exportText.ts       Plain-text itinerary and settlement for LINE / WeChat
    booklet.ts          A5 pagination from measured block heights, padded to a multiple of 4
    fontEmbed.ts        Embeds only the Google Fonts subsets a node uses (for PNG export)
    share.ts            Clipboard and PNG download helpers
  components/
    Header.tsx          Title, theme (SUMI / WASHI / AIIRO), language (JP / 中 / EN), nav
    Itinerary.tsx       Day tabs, timetable rows, inline editor, nearby-food notes
    Ledger.tsx          Travellers, expense ledger, split modes, receipt-style settlement
    Packing.tsx         Packing checklist (printed in the booklet)
    ShareSheet.tsx      LINE, WeChat, Instagram Story, booklet entry
    ShareImages.tsx     9:16 story cover and long WeChat image
    Booklet.tsx         A5 booklet preview and @media print output
```

## Notes

- Settlement converts every expense to JPY using the editable rates, rounds to whole yen (residue goes to the largest balance so nets sum to zero), then repeatedly matches the largest debtor with the largest creditor.
- Booklet: cover, day pages, settlement, packing, then memo filler pages until the count is a multiple of 4, then the back cover. Every block is measured off-screen at print size and packed by height, so nothing runs into the footer (also with a browser minimum font size).
- PNG export embeds only the unicode-range font subsets present in the rendered node (about 12 MB instead of 120+ MB for CJK).

## Fonts

Fonts are bundled from `@fontsource` (woff2 only, weights the UI uses) so the site works where Google Fonts is blocked. `src/fonts.css` is generated:

```bash
npm run fonts
```

## Deploy (GitHub Pages)

Live site: https://zhangliwennnn-cpu.github.io/tabi-techo/

```bash
npm run deploy   # builds with base /<repo>/ and force-pushes dist/ to the gh-pages branch
```

## Deploy (PythonAnywhere, alternative)

The build is served as static files. Because the API uploads one file per request and the build has ~700 font slices, the script uploads a single `dist.zip`; `scripts/pa_wsgi.py` unpacks it on the server and nginx serves it through a static mapping for `/`.

```bash
npm run build
PA_USER=<username> PA_TOKEN=<api token> node scripts/deploy-pythonanywhere.mjs          # update
PA_USER=<username> PA_TOKEN=<api token> node scripts/deploy-pythonanywhere.mjs --create # first deploy
```

Free accounts must log in and extend the web app every three months.
