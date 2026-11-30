# Al Ziya Fathima — Digital Menu

A small, dependency-free static website that shows the digital menu of **Al Ziya
Fathima**, a Malaysian Indian-Muslim (mamak) restaurant. Customers can browse
categories, search dishes and filter by price, with prices in Malaysian Ringgit
(RM).

Live URL: TODO

This is plain HTML/CSS/JavaScript (`index.html`, `style.css`, `app.js`) that reads
all menu data from a single `menu.json` file. There is no framework, no build
step and no dependencies.

## Run locally

`menu.json` is loaded with `fetch`, so the site must be served over HTTP (opening
`index.html` via `file://` can block `fetch`). From the project folder:

```powershell
python -m http.server 8080
```

Then open http://localhost:8080 in your browser.

There is no build step. Any static file server works (e.g. `npx serve .` or
`npx http-server -p 8080`).

## How to add / edit / remove a menu item

All menu data lives in `menu.json`.

- **Where stored:** one file, `menu.json` (root).
- **Format:** JSON — an object `{ "categories": [ … ] }`. Each category:
  `{ id, name, items: [ … ] }`. Each item may contain:
  - `name` (string, required)
  - `price` (number, required) — the **total incl. SST** that is displayed as the main price
  - `sst` (number) — always equal to `price`; **not read by `app.js`** (redundant field)
  - `harga` (number) — **base price before SST** (displayed as "before SST")
  - `bungkus` (number, optional) — takeaway price
  - `image` (string, optional) — relative path, e.g. `images/menu/teh-panas.webp`
  - `description` (string, optional, trimmed to 140 chars by `app.js`)
  - `addons` (array, optional) — supported by `app.js` but **no item currently uses it**
- **Currency:** Malaysian Ringgit, symbol **RM**, 2 decimal places.
- **How to add / edit / remove an item:**
  1. Open `menu.json`.
  2. Add/edit/remove an object inside the target category's `items` array. At minimum set `name` and `price`; add `harga`, `bungkus`, `description`, `image` as needed.
  3. Put the photo in `images/menu/` and set `image` to its relative path (e.g. `images/menu/new-dish.webp`).
  4. Save; no build needed. Invalid items (missing name, missing/negative/non-numeric price) are skipped at runtime with a `[menu]` console warning; a category with zero valid items is hidden.
  5. To add a category, append a new `{ id, name, items: [] }` object; `id` must be unique and URL-safe (used for the anchor `cat-<id>`).

## How to add a photo

1. Save the photo as a `.webp` file in `images/menu/` using the item's name, e.g. `images/menu/<name>.webp`.
2. In `menu.json`, set the item's `image` field to that relative path, e.g. `"image": "images/menu/<name>.webp"`.
3. Save. Items without an `image` simply show a placeholder; a missing/broken path shows the placeholder too.

## Deploy

Pushing to the `main` branch deploys the site to Netlify. There is no build
command — Netlify publishes the repository root (configured in `netlify.toml`).
The existing `_headers` file sets cache and security headers.
