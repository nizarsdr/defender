# Defender configurator

Website where customers build their own restored classic Defender. They pick the body
style, engine, paint, roof, wheels, tyres, equipment and interior. The 3D truck updates with
every choice and the price updates as they go. At the end they send the
build as an enquiry (WhatsApp, email or a copied summary). Below the configurator is a gallery
of finished builds that visitors can open in the configurator and change.

The 3D truck is a purchased model of a classic Defender 90 (bought by the site owner; the original
files are in the repository's `model` release, not on the site). Visitors drag to turn it, pinch or
ctrl+scroll to zoom, and the camera moves to the part each step is about. Paint, finish, roof
colour, wheel colour and window tint change on the model. Everything else (the 110 and 130
bodies, tyre sizes, ladder, lift, carrier, chequer plates, seats and interior) can still be
ordered and is noted as not shown in 3D. Browsers without WebGL, or if the model fails to load,
get a flat side-view drawing instead. The gallery pictures are rendered from the same model.

Plain static site: no build step, no cookies, no tracking, nothing loaded from other servers
except the Google font.

### The 3D model

`media/defender.glb` (4.6 MB) was made from the purchased FBX file in two steps:

1. In a browser page with three.js 0.147 (`three.min.js`, `fflate`, `FBXLoader`, `GLTFExporter`
   from `three@0.147.0/examples/js`), the FBX is loaded and `tools/fbx-materials.js` runs on it.
   The file has no usable colours, so the script gives every part a clean material (the ones the
   site changes are named `paint`, `roof`, `wheel` and `glass`) and puts the badge pictures from
   the release (`Land.Rover.Logo.png` on the grille and wheel centres, `defender.png` on the wing
   badge) on the badges. It also splits the roof from the black trim, scales the truck to real
   size and turns it so the front faces +x. Keep the two PNGs next to the page. `tools/export-glb.js`
   (Playwright) drives that page and saves the GLB.
2. `tools/prepare-model.mjs` thins out the densest meshes and compresses the geometry:

```
npm install @gltf-transform/core@3.10.1 @gltf-transform/extensions@3.10.1 @gltf-transform/functions@3.10.1 meshoptimizer@0.20.0 sharp@0.33.5
node tools/prepare-model.mjs raw.glb media/defender.glb 0.5
```

`media/hero-cut.webp` is the truck rendered from the same model on a transparent background (Bronze Green, Limestone roof).
`tools/cap-badge.mjs` makes the wheel-centre picture (a small badge on a silver cap).

Check the model's licence terms before using it anywhere other than this site.

```
index.html   page layout and texts
styles.css   look (colours, fonts, layout)
data.js      business name, contact details, options, prices, showcase builds  <- edit this
app.js       configurator logic and the flat truck drawing (fallback)
car3d.js     the 3D viewer: loads the model, sets its colours, camera and controls
media/       defender.glb, the prepared 3D model
vendor/      three.js 0.147, its GLTF loader and the meshopt decoder (MIT licences)
tools/       the scripts that prepared the model
favicon.svg
```

Preview locally (the 3D model needs a web server, not a file opened from disk): `python3 -m http.server` in this folder, then open http://localhost:8000.

## What to change before going live

All in `data.js`:

- **brand**: the business name used in enquiry messages ("L’Atelier"). The logo itself is in `media/brand/`.

## Brand

L’Atelier Defender Works. The identity borrows from the truck itself: a riveted aluminium plate for the logo,
chassis-plate stamping, Ordnance Survey contour lines and a workshop job card.

- Colours: Bronze Green `#3c4a39`, Limestone `#ebe5d3`, ink `#1c1e1a`, signal red `#a8322a` (stamps only).
- Type: Archivo condensed extra-bold (headlines), Libre Caslon Text (the softer line), IBM Plex Mono (labels). All on Google Fonts.
- `media/brand/`: `plate.svg` (main logo), `wordmark.svg` (header), `monogram.svg` (L’A plate), `favicon.svg` (Caslon L on Bronze Green),
  `icon-180.png`, `share.jpg` (link preview), `contours-*.svg` (map texture). Logos use `currentColor`, so they take any colour.
- `tools/brand-logos.js` redraws the logos from the font files; `tools/contours.mjs` redraws the contour texture.
- **contact**: WhatsApp number (digits only, with country code), email, phone, workshop
  location, Instagram. Leave a field empty to hide it. Once `whatsapp` is set, the summary step
  gets a "Send on WhatsApp" button that opens WhatsApp with the whole build written out.
- **prices**: every price is an example in AED. `weeks` on an option adds to the estimated build time.
- **builds**: the three showcase builds are examples. Replace them with real ones. Add
  `photo: "media/builds/name.jpg"` to show a real photo instead of the drawing.

Keep the short `id` values of options unchanged once the site is live: saved builds and
shared links refer to them. You can rename options, change prices and add new options freely.

## How it behaves

- Rules: the V8 forces the automatic gearbox; 35" tyres add the
  2" lift; the ladder and swing-away carrier are station-wagon only.
- The visitor's build is remembered in their browser, and "Copy share link" gives a link that
  opens exactly that build (`#build=...`).
- Light and dark mode follow the visitor's device.

## Deploying

Any static host works (Vercel, Netlify, Cloudflare Pages, GitHub Pages). There is no build
command and the output directory is the repository root.

## Branding

The site uses its own name, drawing and design. Don't add the original manufacturer's logos or
badges: the footer note says the trucks are independently restored and not affiliated with the
manufacturer.
