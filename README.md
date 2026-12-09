# Defender configurator

Website where customers build their own restored classic Defender. They pick the body
style, engine, paint, roof, wheels, tyres, equipment and interior. The 3D truck updates with
every choice and the price updates as they go. At the end they send the
build as an enquiry (WhatsApp, email or a copied summary). Below the configurator is a gallery
of finished builds that visitors can open in the configurator and change.

The 3D truck is a purchased model of a classic Defender 110 (CGTrader, "Land Rover Defender
Classic 110 With Interior", royalty-free licence, bought by the site owner). Visitors drag to turn it,
pinch or ctrl+scroll to zoom, and the camera moves to the part each step is about. Paint, roof
colour, finish, wheel colour, seat colour and window tint change on the model, and the bull bar,
roof cage, spotlights, jerrycans and roof box, and ladder switch on and off. Options the model
doesn't have (roof tent, lift, swing-away carrier, chequer plates, tyre sizes, the 90 and 130 bodies)
can still be ordered and are marked "not shown in 3D". Browsers without WebGL, or if the model
fails to load, get a flat side-view drawing instead. The gallery pictures are rendered from the
same model.

Plain static site: no build step, no cookies, no tracking, nothing loaded from other servers
except the Google font.

### The 3D model

`media/defender.glb` (4 MB) was made from the purchased 34 MB file with `tools/prepare-model.mjs`,
which removes the stickers, the manufacturer logo on the wheel centres and the tyre lettering,
thins out the roof cage, converts textures to WebP and compresses the geometry:

```
npm install @gltf-transform/core@3.10.1 @gltf-transform/extensions@3.10.1 @gltf-transform/functions@3.10.1 meshoptimizer@0.20.0 sharp@0.33.5
node tools/prepare-model.mjs original.glb media/defender.glb
```

The original files are attached to the repository's `model` release, not to the site.
The paint colour is part of the model's photo textures, so `car3d.js` recolours it in a shader:
pale, unsaturated pixels (the paint) take the chosen colour and keep their shading; the roof shell
is its own material and takes the roof colour. Part names used for each option are listed at the
top of `car3d.js`. Check the model's licence terms before using it anywhere other than this site.

```
index.html   page layout and texts
styles.css   look (colours, fonts, layout)
data.js      business name, contact details, options, prices, showcase builds  <- edit this
app.js       configurator logic and the flat truck drawing (fallback)
car3d.js     the 3D viewer: loads the model, recolours it, camera and controls
media/       defender.glb, the prepared 3D model
vendor/      three.js 0.147, its GLTF loader and the meshopt decoder (MIT licences)
tools/       prepare-model.mjs, the script that prepared the model
favicon.svg
```

Preview locally (the 3D model needs a web server, not a file opened from disk): `python3 -m http.server` in this folder, then open http://localhost:8000.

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
