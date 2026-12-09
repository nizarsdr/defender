{
const S = window.SITE;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => S.currency + ' ' + Math.round(n).toLocaleString('en-US');
const G = id => S.groups.find(g => g.id === id);
const O = (gid, oid) => G(gid).options.find(o => o.id === oid);
const KEY = 'defender-build-v1';

/* ---------- rules ---------- */
function allowed(g, o, st){
  if (o.only && !o.only.includes(st.model)) return 'Not available on the ' + O('model', st.model).name;
  if (g.id === 'gearbox' && o.id === 'manual' && st.engine === 'ls3') return 'The V8 comes with the automatic';
  return '';
}
function fix(st){
  const notes = [];
  if (st.engine === 'ls3' && st.gearbox !== 'auto'){ st.gearbox = 'auto'; }
  for (const o of G('equipment').options){
    if (o.needs && st.equipment.includes(o.id) && !st.equipment.includes(o.needs)){
      st.equipment.push(o.needs); notes.push(`${O('equipment', o.needs).name} added: the ${o.name.toLowerCase()} mount on it.`);
    }
  }
  if (st.tyres === 'mt35' && !st.equipment.includes('lift')){ st.equipment.push('lift'); notes.push('2" lift added: 35" tyres need it.'); }
  const eq = G('equipment');
  st.equipment = st.equipment.filter(id => { const o = eq.options.find(x => x.id === id); return o && !allowed(eq, o, st); });
  return notes;
}
function price(g, o, st){
  if (g.id === 'gearbox' && o.id === 'auto' && st.engine === 'ls3') return 0;
  return o.price || 0;
}
function chosen(st){
  const out = [];
  for (const g of S.groups){
    const ids = g.type === 'many' ? st[g.id] : [st[g.id]];
    for (const id of ids){ const o = O(g.id, id); if (o) out.push({ g, o, p: price(g, o, st) }); }
  }
  return out;
}
const total = st => chosen(st).reduce((a, c) => a + c.p, 0);
const weeks = st => chosen(st).reduce((a, c) => a + (c.o.weeks || 0), 0);

function clean(raw){
  const st = {};
  for (const g of S.groups){
    const d = S.defaults[g.id];
    if (g.type === 'many'){
      const v = Array.isArray(raw?.[g.id]) ? raw[g.id] : d;
      st[g.id] = [...new Set(v.filter(id => g.options.some(o => o.id === id)))];
    } else {
      st[g.id] = g.options.some(o => o.id === raw?.[g.id]) ? raw[g.id] : d;
    }
  }
  fix(st);
  return st;
}
const encode = st => btoa(JSON.stringify(st)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function decode(code){
  try { return JSON.parse(atob(code.replace(/-/g,'+').replace(/_/g,'/'))); } catch(e){ return null; }
}

/* ---------- drawing ---------- */
function wheel(cx, cy, R, style, col, mt){
  const r = Math.round(R * .56);
  let s = `<g transform="translate(${cx} ${cy})"><circle r="${R}" fill="#151618"/>`;
  if (mt){ for (let i = 0; i < 24; i++) s += `<rect x="-5.5" y="${-R-3}" width="11" height="8" rx="2" fill="#151618" transform="rotate(${i*15})"/>`; }
  else s += `<circle r="${R-2}" fill="none" stroke="#24262a" stroke-width="3" stroke-dasharray="3 5"/>`;
  s += `<circle r="${R-8}" fill="none" stroke="#26282c" stroke-width="2"/>`;
  s += `<circle r="${r}" fill="${col}"/>`;
  if (style === 'steel'){
    s += `<circle r="${r*.78}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="2"/>`;
    for (let i = 0; i < 5; i++) s += `<ellipse cy="${-r*.56}" rx="${r*.13}" ry="${r*.19}" fill="#0f1011" transform="rotate(${i*72+36})"/>`;
  } else {
    s += `<circle r="${r-(style==='beadlock'?9:4)}" fill="#0f1011"/>`;
    const n = style === 'fivespoke' ? 5 : style === 'eight' ? 8 : 6;
    const w = style === 'fivespoke' ? .2 : style === 'eight' ? .08 : .12;
    for (let i = 0; i < n; i++) s += `<path d="M${-r*w} 0L${r*w} 0L${r*w*.6} ${-(r-4)}L${-r*w*.6} ${-(r-4)}Z" fill="${col}" transform="rotate(${i*360/n})"/>`;
    if (style === 'beadlock'){
      s += `<circle r="${r-4}" fill="none" stroke="${col}" stroke-width="8"/>`;
      for (let i = 0; i < 16; i++) s += `<circle cy="${-(r-4)}" r="1.8" fill="#2a2b2e" transform="rotate(${i*22.5})"/>`;
    }
  }
  s += `<circle r="${r}" fill="url(#rs)" /><circle r="${r*.24}" fill="${col}" stroke="rgba(0,0,0,.35)"/>`;
  for (let i = 0; i < 5; i++) s += `<circle cy="${-r*.15}" r="1.7" fill="#333" transform="rotate(${i*72})"/>`;
  return s + '</g>';
}

function car(c, scene){
  const L = { '90': { rx: 600, x1: 715 }, '110': { rx: 720, x1: 835 }, '130': { rx: 800, x1: 915 } }[c.model];
  const RX = L.rx, x1 = L.x1, FX = 235, GY = 392, pick = c.model === '130';
  const has = k => c.equipment.includes(k);
  const T = { at32: 58, mt33: 61, mt35: 67 }[c.tyres];
  const lift = has('lift') ? 12 : 0, dy = -(T - 58) - lift, wy = GY - T;
  const paint = O('paint', c.paint).hex;
  const roofC = { body: paint, white: '#ecebe4', black: '#1e1f21', safari: '#ecebe4' }[c.roof];
  const fin = { gloss: .32, satin: .15, matte: 0 }[c.finish];
  const safari = c.roof === 'safari';
  const roofEnd = pick ? 608 : x1 - 4;
  const roofTop = safari ? 100 : 112, rackY = roofTop - 14;
  const wf = c.wheelFinish === 'body' ? paint : O('wheelFinish', c.wheelFinish).hex;
  const tint = has('tint');
  const blk = '#1d1e20';
  let s = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky1)"/><stop offset="1" style="stop-color:var(--sky2)"/></linearGradient>
<linearGradient id="stu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--st1)"/><stop offset="1" style="stop-color:var(--st2)"/></linearGradient>
<linearGradient id="gl${tint?'t':''}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tint?'#1b242a':'#4a6272'}"/><stop offset="1" stop-color="${tint?'#07090b':'#17222b'}"/></linearGradient>
<linearGradient id="bm" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff4c2" stop-opacity=".6"/><stop offset="1" stop-color="#fff4c2" stop-opacity="0"/></linearGradient>
<linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
<linearGradient id="rs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<pattern id="cq" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#aeb2b5"/><rect width="3" height="1.6" fill="#e4e6e8"/></pattern>
</defs>`;
  const glass = `url(#gl${tint?'t':''})`;

  if (scene === 'studio'){
    s += `<rect x="-1500" y="-900" width="4000" height="2400" fill="url(#stu)"/>
<ellipse cx="${(120+x1)/2}" cy="${GY}" rx="900" ry="60" style="fill:var(--st2)"/>`;
  } else {
    s += `<rect x="-1500" y="-900" width="4000" height="1400" fill="url(#sky)"/>
<circle cx="820" cy="96" r="42" style="fill:var(--sun)" opacity=".95"/>
<path d="M-1500 320C-1100 250-800 300-500 282S0 236 300 296 700 226 1000 286 1500 246 2500 296V1300H-1500Z" style="fill:var(--dune1)"/>
<path d="M-1500 366C-1000 330-600 360-200 344S500 328 900 352 1600 328 2500 348V1300H-1500Z" style="fill:var(--dune2)"/>
<rect x="-1500" y="${GY-8}" width="4000" height="1000" style="fill:var(--grd)"/>
<path d="M-200 ${GY+22}H260M520 ${GY+40}H1180M-600 ${GY+64}H420" style="stroke:var(--dune2)" stroke-width="3" stroke-linecap="round"/>`;
  }
  s += `<ellipse cx="${(110+x1)/2+6}" cy="${GY+3}" rx="${(x1-110)/2+40}" ry="11" fill="#000" opacity=".28"/>`;
  s += `<g class="car">`;
  s += `<rect x="150" y="${326+dy}" width="${x1-180}" height="${wy-326-dy+10}" fill="#18191b"/>`;

  /* body */
  let b = `<g transform="translate(0 ${dy})">`;
  if (pick) b += `<rect x="642" y="208" width="66" height="34" rx="16" fill="#17181a"/>`;
  if (!pick){
    if (has('ladder')) {
      b += `<path d="M${x1+6} ${roofTop-4}V320M${x1+16} ${roofTop-4}V320" stroke="${blk}" stroke-width="4"/>`;
      for (let y = roofTop + 10; y < 320; y += 24) b += `<path d="M${x1+6} ${y}H${x1+16}" stroke="${blk}" stroke-width="3"/>`;
    }
  }
  const tub = pick ? `M120 252H612V337H120ZM618 236H915V337H618Z` : `M120 252H${x1}V337H120Z`;
  const shapes = `<path d="${tub}"/><path d="M120 262L124 241L352 231L352 262Z"/><path d="M352 254L352 232L370 126L${roofEnd-2} 126L${roofEnd+4} 134L${roofEnd+4} 254Z"/>`;
  b += `<g fill="${paint}">${shapes}</g><g fill="url(#sh)">${shapes}</g>`;
  b += `<rect x="364" y="112" width="${roofEnd-364}" height="18" rx="6" fill="${roofC}"/><rect x="366" y="127" width="${roofEnd-366}" height="3" fill="#000" opacity=".18"/>`;
  if (safari){
    b += `<rect x="376" y="100" width="${roofEnd-392}" height="13" rx="4" fill="${roofC}"/><rect x="376" y="109" width="${roofEnd-392}" height="4" fill="#000" opacity=".12"/>`;
    for (let i = 0; i < 3; i++) b += `<rect x="${384+i*12}" y="103" width="8" height="4" rx="1" fill="#2a2b2e"/>`;
  }
  if (!pick){
    const al = c.model === '110' ? [570, 620, 670, 720] : [530, 580, 630];
    b += al.map(x => `<rect x="${x}" y="116" width="36" height="8" rx="2" fill="${glass}"/>`).join('');
  }
  const wins = [`M382 140H458V222H368Z`];
  if (c.model !== '90') wins.push(`M482 140H600V222H482Z`);
  if (c.model === '110') wins.push(`M624 140H${x1-22}V222H624Z`);
  if (c.model === '90') wins.push(`M484 140H${x1-22}V222H484Z`);
  if (pick) wins.push(`M482 140H600V222H482Z`);
  b += wins.map(d => `<path d="${d}" fill="${glass}"/>`).join('');
  b += `<path d="M392 214L430 144M404 214L442 144" stroke="#fff" stroke-opacity=".1" stroke-width="6"/>`;
  if (has('chequer')) b += `<path d="M148 240L344 231L344 237L148 246Z" fill="url(#cq)"/>`;
  b += `<path d="M352 232V337M470 128V337${c.model==='110'?'M612 128V337':''}${pick?'M612 128V337':''}" stroke="#000" stroke-opacity=".3" stroke-width="2" fill="none"/>`;
  b += `<rect x="436" y="260" width="20" height="5" rx="2" fill="${blk}"/>${c.model!=='90'?`<rect x="584" y="260" width="20" height="5" rx="2" fill="${blk}"/>`:''}`;
  b += `<rect x="120" y="250" width="${(pick?612:x1)-120}" height="4" fill="#000" opacity=".18"/>`;
  if (pick) b += `<rect x="618" y="232" width="297" height="7" fill="#000" opacity=".25"/>`;
  if (fin) b += `<path d="M127 240.5L350 230.5M372 127.5H${roofEnd}M124 257H${pick?610:x1-2}" stroke="#fff" stroke-opacity="${fin}" stroke-width="2.5" fill="none"/>`;
  b += `<rect x="114" y="243" width="8" height="78" rx="2" fill="${blk}"/><circle cx="128" cy="254" r="9" fill="#f4f1e6" stroke="#2a2a2a" stroke-width="3"/><rect x="121" y="268" width="9" height="6" fill="#e8902c"/><rect x="300" y="270" width="10" height="4" rx="2" fill="#e8902c"/>`;
  b += `<circle cx="${pick?880:x1-60}" cy="272" r="9" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="2"/>`;
  b += `<rect x="${x1-6}" y="264" width="6" height="30" fill="#b3262a"/>`;
  for (const cx of [FX, RX]) b += `<path d="M${cx-80} 338A80 80 0 0 1 ${cx+80} 338Z" fill="#232427"/><path d="M${cx-71} 338A71 71 0 0 1 ${cx+71} 338Z" fill="#0b0c0d"/>`;
  b += has('sliders') ? `<rect x="${FX+84}" y="333" width="${RX-FX-168}" height="14" rx="7" fill="#2a2b2e"/>` : `<rect x="${FX+82}" y="334" width="${RX-FX-164}" height="6" fill="${blk}"/>`;
  b += has('winch')
    ? `<path d="M100 300V266Q100 254 112 254H136" stroke="${blk}" stroke-width="7" fill="none"/><rect x="82" y="298" width="58" height="46" rx="5" fill="${blk}"/><rect x="90" y="306" width="30" height="16" rx="3" fill="#45474b"/><path d="M84 330H138" stroke="#3a3c40" stroke-width="2"/>`
    : `<rect x="98" y="318" width="38" height="22" rx="3" fill="${blk}"/>`;
  b += `<rect x="${x1-10}" y="318" width="24" height="20" rx="3" fill="${blk}"/>`;
  if (!pick){
    const off = has('carrier') ? 12 : 0;
    if (off) b += `<path d="M${x1} 300H${x1+30}V336" stroke="#2c2d30" stroke-width="6" fill="none"/>`;
    b += `<rect x="${x1+off}" y="196" width="28" height="124" rx="12" fill="#17181a"/><rect x="${x1+off+20}" y="226" width="5" height="64" rx="2" fill="${wf}" opacity=".8"/>`;
  }
  if (has('snorkel')) b += `<path d="M334 264L344 238L362 142" stroke="#1b1c1e" stroke-width="10" stroke-linecap="round" fill="none"/><rect x="350" y="122" width="34" height="20" rx="6" fill="#1b1c1e"/>`;
  if (has('rack')){
    b += `<rect x="370" y="${rackY}" width="${roofEnd-380}" height="6" rx="2" fill="${blk}"/><path d="M362 ${rackY+8}L372 ${rackY-2}H380" stroke="${blk}" stroke-width="4" fill="none"/>`;
    for (let x = 384; x < roofEnd - 14; x += 56) b += `<rect x="${x}" y="${rackY+6}" width="4" height="${roofTop-rackY-6}" fill="${blk}"/>`;
  }
  if (has('tent')){
    const tx2 = Math.min(roofEnd - 14, 660);
    b += `<rect x="388" y="${rackY-34}" width="${tx2-388}" height="32" rx="9" fill="#2e3033"/><rect x="388" y="${rackY-16}" width="${tx2-388}" height="4" fill="#c9a24b"/>`;
  }
  if (has('lightbar')){
    const ly = (has('rack') ? rackY : roofTop) - 11;
    b += `<path d="M362 ${ly+4}L-260 ${ly-60}L-260 ${ly+110}Z" fill="url(#bm)"/><rect x="360" y="${ly}" width="34" height="10" rx="3" fill="${blk}"/><rect x="362" y="${ly+2}" width="6" height="6" rx="1" fill="#fff6c8"/>`;
  }
  b += `</g>`;
  s += b;
  s += wheel(FX, wy, T, 'fivespoke', wf, c.tyres !== 'at32') + wheel(RX, wy, T, 'fivespoke', wf, c.tyres !== 'at32');
  s += `</g>`;
  return `<svg viewBox="60 70 930 360" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}</svg>`;
}

function seatIcon(cols){
  return `<svg class="seat" viewBox="0 0 36 36" aria-hidden="true"><rect x="9" y="3" width="16" height="20" rx="5" fill="${cols[0]}"/><rect x="12" y="6" width="10" height="14" rx="3" fill="${cols[1]}"/><rect x="6" y="22" width="24" height="9" rx="4" fill="${cols[0]}"/></svg>`;
}

/* ---------- state ---------- */
let st, step = 0, scene = 'desert', notes = [];
const fromHash = location.hash.startsWith('#build=') ? decode(location.hash.slice(7)) : null;
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(e){}
st = clean(fromHash || saved?.st || S.defaults);
if (saved?.scene) scene = saved.scene;
if (fromHash) step = S.steps.length - 1;

let C3 = null;
function showDrawing(){ $('#stage-svg').innerHTML = car(st, scene); }
function load3D(){
  const bar = $('#loading'), fill = bar.querySelector('i'), txt = bar.querySelector('span');
  try {
    C3 = window.Car3D ? window.Car3D.create($('#stage'), {
      url: 'media/defender.glb',
      onProgress: f => { fill.style.width = Math.round(f * 100) + '%'; txt.textContent = 'Loading 3D model ' + Math.round(f * 100) + '%'; },
      onReady: () => {
        bar.hidden = true; $('#stage-svg').hidden = true; $('.stagewrap').classList.add('is3d');
        $('#views').hidden = false; $('#hint').hidden = false;
        lastKey = ''; render(); ground(); C3.view(STEPVIEW[S.steps[step].id]);
        setTimeout(galleryPics, 300);
      },
      onError: () => { C3 = null; bar.hidden = true; $('#stage').querySelector('canvas')?.remove(); render(); }
    }) : null;
  } catch(e){ C3 = null; }
  bar.hidden = !C3;
}
function galleryPics(){
  try {
    const pics = C3.thumbs(S.builds.map(b => spec(clean(b.config))));
    document.querySelectorAll('#gallery .pic').forEach((el, i) => {
      if (S.builds[i].photo || !pics[i]) return;
      el.innerHTML = `<img src="${pics[i]}" alt="${esc(S.builds[i].name)}, 3D view">`;
    });
  } catch(e){}
}
const STEPVIEW = { model: 'front34', engine: 'front', paint: 'front34', wheels: 'wheels', equipment: 'rear34', interior: 'interior', summary: 'front34' };
function spec(c){
  const paint = O('paint', c.paint).hex;
  return { model: c.model, tyres: c.tyres, finish: c.finish, paint,
    roofKind: c.roof, roof: { body: paint, white: '#ecebe4', black: '#1e1f21', safari: '#ecebe4' }[c.roof],
    wheel: c.wheelFinish === 'body' ? paint : O('wheelFinish', c.wheelFinish).hex,
    seats: O('seats', c.seats).colors, equip: c.equipment.slice() };
}
const probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe);
function cssColor(v){ probe.style.color = `var(${v})`; return getComputedStyle(probe).color; }
function ground(){ if (C3) C3.setGround(cssColor(scene === 'desert' ? '--grd' : '--st2')); }
let lastKey = '';

function save(){ try { localStorage.setItem(KEY, JSON.stringify({ st, scene })); } catch(e){} }
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400); }

function choose(gid, oid){
  const g = G(gid);
  if (g.type === 'many'){
    const i = st[gid].indexOf(oid);
    if (i >= 0){
      if (gid === 'equipment') st.equipment = st.equipment.filter(x => O('equipment', x).needs !== oid);
      if (gid === 'equipment' && oid === 'lift' && st.tyres === 'mt35') st.tyres = 'mt33';
      st[gid].splice(i, 1);
    } else st[gid].push(oid);
  } else st[gid] = oid;
  notes = fix(st);
  save(); render();
}

/* ---------- render ---------- */
function specLine(c){
  return [O('engine', c.engine).name.replace(/, rebuilt| conversion/g, ''), O('paint', c.paint).name, O('tyres', c.tyres).name].join(' · ');
}
function optHTML(g){
  const cur = st[g.id];
  if (g.type === 'paint' || g.type === 'swatch'){
    const o = O(g.id, cur);
    return `<p class="chosen"><b>${esc(o.name)}</b> · ${o.price ? '+' + money(price(g, o, st)) : 'Included'}</p><div class="sw">` +
      g.options.map(o => {
        const hex = o.hex || O('paint', st.paint).hex;
        return `<button type="button" class="swb" data-g="${g.id}" data-o="${esc(o.id)}" aria-pressed="${o.id===cur}" title="${esc(o.name)}"><i style="background:${esc(hex)}"></i>${esc(o.name)}</button>`;
      }).join('') + `</div>`;
  }
  const many = g.type === 'many';
  return `<div class="opts ${many ? 'many' : ''}">` + g.options.map(o => {
    const on = many ? cur.includes(o.id) : cur === o.id;
    const why = allowed(g, o, st);
    const p = price(g, o, st);
    const pr = g.id === 'gearbox' && o.id === 'auto' && st.engine === 'ls3' ? 'With V8' : p ? '+' + money(p) : many ? '' : 'Included';
    const lead = g.type === 'seat' ? seatIcon(o.colors) : '<span class="tick"></span>';
    return `<button type="button" class="opt" data-g="${g.id}" data-o="${esc(o.id)}" aria-pressed="${on}" ${why ? 'disabled' : ''}>${lead}<span class="nm">${esc(o.name)}</span><span class="pr">${esc(pr)}</span>${(why || o.note) ? `<span class="nt">${esc(why || o.note)}</span>` : ''}</button>`;
  }).join('') + `</div>`;
}
function summaryText(){
  const lines = chosen(st).map(c => `${c.g.title}: ${c.o.name}${c.p ? ' (+' + money(c.p) + ')' : ''}`);
  return `Hello ${S.brand}, I would like a quote for this build:\n\n${lines.join('\n')}\n\nEstimated price: ${money(total(st))}\nBuild link: ${shareURL()}`;
}
function shareURL(){ return location.href.split('#')[0] + '#build=' + encode(st); }
function summaryHTML(){
  const rows = chosen(st).map(c => `<li><span>${esc(c.o.name)}</span><small>${esc(c.g.title)}</small><span class="v">${c.p ? money(c.p) : 'Included'}</span></li>`).join('');
  const wa = S.contact.whatsapp ? `<a class="go" id="q-wa" href="#" target="_blank" rel="noopener">Send on WhatsApp</a>` : '';
  const em = S.contact.email ? `<a class="ghost" id="q-em" href="#">Send by email</a>` : '';
  return `<ul class="lines">${rows}<li class="tot"><span>Estimated total</span><span class="v">${money(total(st))}</span></li></ul>
<p class="chosen">Estimated build time: <b>${weeksText()}</b> from finding the right truck.</p>
<form class="form" id="qform">
  <h3>Ask for a quote</h3>
  <label for="q-name">Name<input id="q-name" autocomplete="name" required></label>
  <label for="q-phone">Phone or WhatsApp<input id="q-phone" type="tel" autocomplete="tel"></label>
  <label for="q-note">Anything else<textarea id="q-note" placeholder="How you will use it, timing, budget…"></textarea></label>
  <div class="acts">${wa}${em}<button type="button" class="${wa ? 'ghost' : 'go'}" id="q-copy">Copy build summary</button><button type="button" class="ghost" id="q-link">Copy share link</button></div>
  ${!wa && !em ? '<p class="code">Paste the summary into a message to us. Contact details are below.</p>' : ''}
</form>
<p style="margin-top:14px"><button type="button" class="ghost" id="reset">Start again</button></p>`;
}
function weeksText(){ const w = weeks(st); return `about ${w} to ${w + 4} weeks`; }
function fullMsg(){
  const n = $('#q-name')?.value.trim(), ph = $('#q-phone')?.value.trim(), nt = $('#q-note')?.value.trim();
  return summaryText() + (n ? `\n\nName: ${n}` : '') + (ph ? `\nPhone: ${ph}` : '') + (nt ? `\nNotes: ${nt}` : '');
}
function updateLinks(){
  const m = fullMsg();
  const wa = $('#q-wa'); if (wa) wa.href = `https://wa.me/${S.contact.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(m)}`;
  const em = $('#q-em'); if (em) em.href = `mailto:${S.contact.email}?subject=${encodeURIComponent('Defender build enquiry')}&body=${encodeURIComponent(m)}`;
}

function render(){
  const cur = S.steps[step];
  $('.stagewrap').dataset.scene = scene;
  if (C3?.ready){ const k = JSON.stringify(st); if (k !== lastKey){ lastKey = k; C3.update(spec(st)); } }
  else { $('#stage-svg').hidden = false; showDrawing(); }
  $('#cap-name').textContent = O('model', st.model).name;
  $('#cap-note').textContent = C3?.ready && st.model !== '110' ? 'The 3D view shows the 110. Yours is built on the ' + st.model + '.' : '';
  $('#cap-spec').textContent = specLine(st);
  document.querySelectorAll('.scene button').forEach(b => b.setAttribute('aria-pressed', b.dataset.scene === scene));
  $('#tabs').innerHTML = S.steps.map((s, i) => `<button type="button" class="tab" role="tab" aria-selected="${i===step}" data-step="${i}">${esc(s.name)}</button>`).join('');
  let html = notes.map(n => `<p class="note">${esc(n)}</p>`).join('');
  if (cur.id === 'summary') html += summaryHTML();
  else html += S.groups.filter(g => g.step === cur.id).map(g => `<fieldset class="grp"><legend>${esc(g.title)}</legend>${g.help ? `<p class="help">${esc(g.help)}</p>` : ''}${optHTML(g)}</fieldset>`).join('');
  const panel = $('#panel'); const top = panel.scrollTop;
  panel.innerHTML = html; panel.scrollTop = top;
  const t = money(total(st));
  $('#total').textContent = t; $('#mtotal').textContent = t;
  $('#weeks').textContent = 'Build time ' + weeksText();
  $('#back').disabled = step === 0;
  const last = step === S.steps.length - 1;
  $('#next').textContent = last ? 'Copy summary' : 'Next: ' + S.steps[step + 1].name;
  $('#mnext').textContent = last ? 'Copy summary' : 'Next';
  if (last) updateLinks();
  const tabs = $('#tabs'), tab = tabs.querySelector('[aria-selected=true]');
  if (tab){ const l = tab.offsetLeft - tabs.offsetLeft, r = l + tab.offsetWidth; if (l < tabs.scrollLeft) tabs.scrollLeft = l - 10; else if (r > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = r - tabs.clientWidth + 10; }
}
function go(i){
  step = Math.max(0, Math.min(S.steps.length - 1, i)); notes = [];
  if (C3) C3.view(STEPVIEW[S.steps[step].id]);
  $('#panel').scrollTop = 0; render();
  if (innerWidth <= 860){
    const stick = $('.top').offsetHeight + $('.stagewrap').offsetHeight;
    const y = $('.panel').getBoundingClientRect().top;
    if (y < stick - 1 || y > innerHeight * .7) scrollTo({ top: scrollY + y - stick, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}
async function copy(text, msg){
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch(e){ toast('Copy did not work in this browser. Select the text and copy it.'); }
}
function next(){ if (step === S.steps.length - 1) copy(fullMsg(), 'Build summary copied'); else go(step + 1); }

/* ---------- static sections ---------- */
function gallery(){
  $('#gallery').innerHTML = S.builds.map((b, i) => {
    const c = clean(b.config);
    const pic = b.photo ? `<img src="${esc(b.photo)}" alt="${esc(b.name)}" loading="lazy">` : car(c, 'studio');
    return `<article class="card"><div class="pic">${pic}</div><div class="body"><h3>${esc(b.name)}</h3><p class="meta">${esc(O('model', c.model).name)} · ${esc(b.year || '')}</p><p>${esc(b.text)}</p><p class="meta">${esc(specLine(c))}</p><div class="row"><b>From ${money(total(c))}</b><button type="button" class="ghost" data-build="${i}">Open in configurator</button></div></div></article>`;
  }).join('');
}
function contact(){
  const c = S.contact, rows = [];
  if (c.whatsapp) rows.push(['WhatsApp', `<a href="https://wa.me/${esc(c.whatsapp.replace(/\D/g,''))}" target="_blank" rel="noopener">+${esc(c.whatsapp.replace(/\D/g,''))}</a>`]);
  if (c.phone) rows.push(['Phone', `<a href="tel:${esc(c.phone.replace(/\s/g,''))}">${esc(c.phone)}</a>`]);
  if (c.email) rows.push(['Email', `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`]);
  if (c.location) rows.push(['Workshop', esc(c.location)]);
  if (c.instagram) rows.push(['Instagram', `<a href="${esc(c.instagram)}" target="_blank" rel="noopener">${esc(c.instagram.replace(/^https?:\/\/(www\.)?/,''))}</a>`]);
  if (!rows.length) rows.push(['Contact', 'Details coming soon']);
  $('#clist').innerHTML = rows.map(([k, v]) => `<li><span>${k}</span>${v}</li>`).join('');
}

/* ---------- events ---------- */
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('[data-g]'); if (b && !b.disabled) return choose(b.dataset.g, b.dataset.o);
  if (e.target.id === 'q-copy') copy(fullMsg(), 'Build summary copied');
  if (e.target.id === 'q-link') copy(shareURL(), 'Share link copied');
  if (e.target.id === 'reset'){ st = clean(S.defaults); notes = []; save(); go(0); toast('Started a new build'); }
});
$('#panel').addEventListener('input', updateLinks);
$('#panel').addEventListener('submit', e => e.preventDefault());
$('#tabs').addEventListener('click', e => { const t = e.target.closest('[data-step]'); if (t) go(+t.dataset.step); });
$('#tabs').addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ go(step + (e.key === 'ArrowRight' ? 1 : -1)); $('#tabs [aria-selected=true]')?.focus(); }
});
$('#back').addEventListener('click', () => go(step - 1));
$('#next').addEventListener('click', next);
$('#mnext').addEventListener('click', next);
document.querySelector('.scene').addEventListener('click', e => { const b = e.target.closest('[data-scene]'); if (b){ scene = b.dataset.scene; save(); render(); ground(); } });
$('#views').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b && C3) C3.view(b.dataset.view); });
{
  $('#stage').addEventListener('pointerdown', () => $('#hint').classList.add('gone'), { once: true });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ground);
  const tmo = new MutationObserver(ground); tmo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
$('#gallery').addEventListener('click', e => {
  const b = e.target.closest('[data-build]'); if (!b) return;
  st = clean(S.builds[+b.dataset.build].config); notes = []; save(); go(0);
  $('#configure').scrollIntoView({ behavior: 'smooth' });
  toast('Loaded “' + S.builds[+b.dataset.build].name + '”. Change anything you like.');
});
addEventListener('hashchange', () => {
  if (location.hash.startsWith('#build=')){ const d = decode(location.hash.slice(7)); if (d){ st = clean(d); save(); go(S.steps.length - 1); } }
});
const hdr = $('.top');
const setH = () => document.documentElement.style.setProperty('--hh', hdr.offsetHeight + 'px');
const sw = $('.stagewrap');
const setS = () => document.documentElement.style.setProperty('--sh', sw.offsetHeight + 'px');
const hro = new ResizeObserver(() => { setH(); setS(); }); hro.observe(hdr); hro.observe(sw);

$('#brand').textContent = S.brand; $('#foot-brand').textContent = S.brand;
gallery(); contact(); render();
load3D();
}
