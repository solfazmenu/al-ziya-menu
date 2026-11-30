# CLAUDE.md — Al Ziya Fathima Menu

## What this is
Digital menu website for **Al Ziya Fathima** (Nasi Kandar / mamak restaurant, Malaysia).
Customers open it on their phones to browse categories, search dishes and filter by price.

- Live: https://nasikandar-alziyafathima.netlify.app (Netlify, auto-deploys from `main`)
- Repo: https://github.com/solfazmenu/al-ziya-menu (also has GitHub Pages enabled — to be decided which one stays)
- Owner is not a programmer: explain changes in simple English, short.

## Tech
- Plain static site: `index.html`, `style.css`, `app.js` (vanilla JS, no framework, no build, no npm).
- All menu data is in `menu.json` → `{ categories: [ { id, name, items: [...] } ] }`
  - item: `name`, `price` (total incl. 6% SST), `harga` (before SST), `sst` (duplicate of price, unused),
    optional `bungkus` (takeaway price), `image` (`images/menu/<name>.webp`), `description`, `addons`.
  - Rule: `price == round(harga * 1.06, 2)`. Never change prices unless asked.
- 24 categories, 340 items, 178 with photos, 162 without.
- `_headers` = Netlify cache/security headers. `netlify.toml` = publish ".", no build command.
- Local run: `python -m http.server 8080` → http://localhost:8080 (file:// won't load menu.json).

## Likes (Firebase)
- `likes.js` (ES module): heart on every dish + "MOST LOVED" section (top 6) at the top of the list
  and the rail. `app.js` gives each dish an id (`<categoryId>__<name-slug>`) and fires `menu:rendered`.
  Renaming a dish or category gives it a new id, so its likes start again from 0.
- Firebase project `al-ziya-menu` (account solfazmenu@gmail.com), Firestore (default) in asia-southeast1,
  anonymous sign-in. Data: `stats/likes` {counts: {dishId: n}, last} + `likes/<uid>~<dishId>`.
- The web config in `likes.js` is public by design (not a secret); access is controlled by `firestore.rules`.
- Deploy rules: `npx firebase-tools deploy --only firestore:rules --account solfazmenu@gmail.com --project al-ziya-menu`
- Test locally: `npx firebase-tools emulators:start --only auth,firestore --project demo-alziya`,
  then open http://localhost:8080/?emulator

## Design rules
- Red/white editorial style, serif headings, prices in red with tabular figures. Keep it.
- Mobile first (most visitors use phones). Test at 390px and 1200px wide.
- The red header with logo is inside `.sticky-zone` and stays visible while scrolling.
  `app.js` measures the sticky zone into `--sticky-h`; the category rail and section jumps depend on it.
- Footer has Instagram + Facebook links:
  - https://www.instagram.com/nasikandar.alziyafathima/
  - https://www.facebook.com/share/19eLaPdkz4/
- Item and category names are Malay (`<html lang="ms">`); UI labels are English.

## Working rules
- Do only what is asked. Don't redesign or "improve" other parts without asking.
- After changes: run the local server, check no console errors, search works, price filter works,
  category rail jumps to the right heading, logo stays visible when scrolling.
- Don't commit or push unless the owner says so. Commit messages in plain English.
- Never put API keys or passwords in the repo.

## Done (Nov 2026)
- Audit written (`PROJECT_AUDIT.md`, git-ignored, full details there).
- Add-ons code bugs fixed, lang="ms", README.md, netlify.toml, .gitignore.
- Sticky logo header + footer with social links.

## Still to do
1. Footer: add address, opening hours, phone/WhatsApp (waiting for owner's real details).
2. 162 items without photos — real photos or a clean placeholder (owner to decide).
3. Pick one live address (Netlify vs GitHub Pages), then SEO: Open Graph/Twitter tags,
   canonical URL, sitemap.xml, Restaurant JSON-LD.
4. Optional: remove the unused `sst` field; add a small menu.json validation check.
