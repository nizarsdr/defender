import {contours} from 'd3-contour';import fs from 'fs';
// smooth value noise
const W=160,H=90,S=10;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const grid=(n)=>{const g=[];for(let i=0;i<(n+2)*(n+2);i++)g.push(rnd());return g};
function layer(cells){const g=grid(cells);return (x,y)=>{const fx=x/W*cells,fy=y/H*cells*H/W,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy,s=t=>t*t*(3-2*t);
 const v=(a,b)=>g[(b)*(cells+2)+(a)];const a=v(ix,iy)+(v(ix+1,iy)-v(ix,iy))*s(tx),b=v(ix,iy+1)+(v(ix+1,iy+1)-v(ix,iy+1))*s(tx);return a+(b-a)*s(ty)}}
const L=[layer(3),layer(6),layer(12)];const vals=[];
for(let y=0;y<H;y++)for(let x=0;x<W;x++)vals.push(L[0](x,y)+L[1](x,y)*.45+L[2](x,y)*.15);
const th=[];for(let t=.3;t<1.6;t+=.055)th.push(+t.toFixed(3));
const cs=contours().size([W,H]).smooth(true).thresholds(th)(vals);
const path=c=>c.coordinates.map(p=>p.map(r=>'M'+r.map(([x,y])=>`${Math.round(x*S)} ${Math.round(y*S)}`).join('L')+'Z').join('')).join('');
for(const [n,col] of [['contours-dark.svg','#3d4a3a'],['contours-light.svg','#ebe5d3']]){
 const body=cs.map((c,i)=>`<path d="${path(c)}" stroke-width="${i%5===0?1.6:.8}"/>`).join('');
 fs.writeFileSync(n,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W*S} ${H*S}" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="${col}" stroke-linejoin="round">${body}</g></svg>`)}
console.log(fs.statSync('contours-dark.svg').size);
