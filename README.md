# Defender configurator

Website where customers build their own restored classic Defender. They pick the body
style, engine, paint, roof, wheels, tyres, equipment and interior. An illustrated side view of
the truck redraws with every choice and the price updates as they go. At the end they send the
build as an enquiry (WhatsApp, email or a copied summary). Below the configurator is a gallery
of finished builds that visitors can open in the configurator and change.

The truck is a 3D model built in code (`car3d.js`), so the site owns it outright. Visitors drag
to turn it, pinch or ctrl+scroll to zoom, and the camera moves to the part each step is about
(wheels, equipment from the rear, the cabin for seats). The gallery pictures are rendered from the
same model. Browsers without WebGL get the flat side-view drawing instead.

Plain static site: no build step, no cookies, no tracking, nothing loaded from other servers
except the Google font.

### Swapping in a bought 3D model later

`car3d.js` takes a plain description of the build (colours, wheel style, list of equipment) and
builds the truck from it. To use a purchased model instead, load it with three.js's GLTFLoader
and map those same fields onto the model's parts: paint colour onto the body material, show or hide
the snorkel, rack, tent and so on. The rest of the site doesn't change.

```
index.html   page layout and texts
styles.css   look (colours, fonts, layout)
data.js      business name, contact details, options, prices, showcase builds  <- edit this
app.js       configurator logic and the flat truck drawing (fallback)
car3d.js     the 3D truck and its viewer
vendor/      three.js 0.149 (MIT licence), the 3D library, served from this site
favicon.svg
```

Preview locally: `python3 -m http.server` in this folder, then open http://localhost:8000.

## What to change before going live

All in `data.js`:

- **brand**: the business name. "Saif Overland" is a placeholder.
- **contact**: WhatsApp number (digits only, with country code), email, phone, workshop
  location, Instagram. Leave a field empty to hide it. Once `whatsapp` is set, the summary step
  gets a "Send on WhatsApp" button that opens WhatsApp with the whole build written out.
- **prices**: every price is an example in AED. `weeks` on an option adds to the estimated build time.
- **builds**: the three showcase builds are examples. Replace them with real ones. Add
  `photo: "media/builds/name.jpg"` to show a real photo instead of the drawing.

Keep the short `id` values of options unchanged once the site is live: saved builds and
shared links refer to them. You can rename options, change prices and add new options freely.

## How it behaves

- Rules: the V8 forces the automatic gearbox; a roof tent adds the roof rack; 35" tyres add the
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
