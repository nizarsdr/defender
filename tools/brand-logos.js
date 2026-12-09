/* Draws the L'Atelier logos as outlined SVG paths.
   Fonts (put next to this script): cond.ttf = Archivo width 62.5 weight 800,
   mono.ttf = IBM Plex Mono 500. Run: node brand-logos.js <outdir> */
const ot=require('opentype.js'),fs=require('fs'),path=require('path');
const ld=n=>{const b=fs.readFileSync(path.join(__dirname,n));return ot.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
const C=ld('cond.ttf'),M=ld('mono.ttf');
const out=process.argv[2]||'.';
// text -> {d, w, box}
function txt(font,str,size,track=0){let x=0,d='',x1=1e9,x2=-1e9,y1=1e9,y2=-1e9;const gs=[...str].map(ch=>font.charToGlyph(ch));
 gs.forEach((g,i)=>{const p=g.getPath(Math.round(x*100)/100,0,size);d+=p.toPathData({decimalPlaces:2,optimize:false,flipY:false});const b=p.getBoundingBox();if(b.x2>b.x1){x1=Math.min(x1,b.x1);x2=Math.max(x2,b.x2);y1=Math.min(y1,b.y1);y2=Math.max(y2,b.y2)}
  x+=g.advanceWidth/font.unitsPerEm*size;if(i<gs.length-1){x+=track*size;const k=font.getKerningValue(g,gs[i+1]);x+=k/font.unitsPerEm*size}});
 return{d,w:x2-x1,h:y2-y1,x1,y1,x2,y2}}
const at=(t,cx,cy)=>`translate(${(cx-(t.x1+t.x2)/2).toFixed(2)} ${(cy-(t.y1+t.y2)/2).toFixed(2)})`;
const rivet=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${(r*.45).toFixed(2)}" fill="var(--plate,#fff)" fill-opacity="0"/>`;
const write=(n,s)=>fs.writeFileSync(path.join(out,n),s);

/* 1. the plate: primary logo */
{const W=640,H=260,name=txt(C,'L’ATELIER',118,.02),sub=txt(M,'DEFENDER  WORKS',22,.32);
 const r=[[26,26],[W-26,26],[26,H-26],[W-26,H-26]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7"/>`).join('');
 write('plate.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="currentColor" role="img" aria-label="L’Atelier Defender Works">
<rect x="2.5" y="2.5" width="${W-5}" height="${H-5}" rx="16" fill="none" stroke="currentColor" stroke-width="5"/>
<rect x="44" y="44" width="${W-88}" height="${H-88}" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/>${r}
<path transform="${at(name,W/2,112)}" d="${name.d}"/>
<path d="M88 168H${W-88}" stroke="currentColor" stroke-width="1.5"/>
<path transform="${at(sub,W/2,192)}" d="${sub.d}"/></svg>`)}

/* 2. horizontal wordmark for the header */
{const name=txt(C,'L’ATELIER',100,.02),a=txt(M,'DEFENDER',19,.28),b=txt(M,'WORKS',19,.28);
 const gap=26,rx=name.w+gap,tx=rx+gap,W=Math.ceil(tx+Math.max(a.w,b.w)+2),H=Math.ceil(name.h)+4;
 write('wordmark.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="currentColor" role="img" aria-label="L’Atelier Defender Works">
<path transform="translate(${(-name.x1).toFixed(2)} ${(2-name.y1).toFixed(2)})" d="${name.d}"/>
<rect x="${rx.toFixed(1)}" y="2" width="3" height="${H-4}"/>
<path transform="translate(${(tx-a.x1).toFixed(2)} ${(2-a.y1+8).toFixed(2)})" d="${a.d}"/>
<path transform="translate(${(tx-b.x1).toFixed(2)} ${(H-2-b.y2-8).toFixed(2)})" d="${b.d}"/></svg>`)}

/* 3. monogram plate and icon */
function tile(size,fg,bg,stroke){const t=txt(C,'L’A',size*.5,.02),c=size/2,ri=size*.075,o=size*.12;
 const rv=[[o,o],[size-o,o],[o,size-o],[size-o,size-o]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${(size*.032).toFixed(2)}"/>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="L’Atelier">`+
 (bg?`<rect width="${size}" height="${size}" rx="${ri}" fill="${bg}"/>`:`<rect x="${stroke/2}" y="${stroke/2}" width="${size-stroke}" height="${size-stroke}" rx="${ri}" fill="none" stroke="${fg}" stroke-width="${stroke}"/>`)+
 `<g fill="${fg}">${rv}<path transform="${at(t,c,c+size*.01)}" d="${t.d}"/></g></svg>`}
write('monogram.svg',tile(200,'currentColor',null,5));
write('favicon.svg',tile(64,'#ebe5d3','#3d4a3a',0));
console.log('done');
