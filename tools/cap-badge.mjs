import sharp from 'sharp';
const [,, src, out] = process.argv;
const W = 1024, crop = { left: 122, top: 282, width: 780, height: 460 };
const mask = Buffer.from(`<svg width="${crop.width}" height="${crop.height}"><ellipse cx="${crop.width/2}" cy="${crop.height/2}" rx="${crop.width/2-2}" ry="${crop.height/2-2}" fill="#fff"/></svg>`);
const oval = await sharp(src).extract(crop).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
const w = Math.round(W * .34), small = await sharp(oval).resize({ width: w }).toBuffer();
const meta = await sharp(small).metadata();
await sharp({ create: { width: W, height: W, channels: 4, background: '#8d9094' } })
  .composite([{ input: small, left: Math.round((W - w) / 2), top: Math.round((W - meta.height) / 2) }]).png().toFile(out);
