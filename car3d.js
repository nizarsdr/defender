/*
  3D classic Defender built from code with three.js (vendor/three.min.js).
  Units are metres. x points forward, y up, z to the right-hand side of the truck.
  window.Car3D.create(container) returns { update(spec), view(name), setGround(hex), thumbs(specs) }
  spec = { model, tyres, finish, paint, roof, roofKind, wheel, wheelStyle, seats:[a,b], equip:[...] }
*/
window.Car3D = (() => {
  const T = window.THREE;
  if (!T) return null;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return null; } catch (e) { return null; }
  T.ColorManagement.legacyMode = false;

  /* ---------- textures ---------- */
  function canvasTex(w, h, paint, srgb){
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    if (srgb) t.encoding = T.sRGBEncoding;
    return t;
  }
  const chequer = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#a9adb1'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++){
      x.save(); x.translate(i*16 + 8, j*16 + 8); x.rotate((i + j) % 2 ? .8 : -.8);
      x.fillStyle = '#e8eaec'; x.fillRect(-6, -1.6, 12, 3.2); x.fillStyle = '#7d8185'; x.fillRect(-6, 1.6, 12, 1.2); x.restore();
    }
  }, true);
  chequer.wrapS = chequer.wrapT = T.RepeatWrapping; chequer.repeat.set(6, 1.2);
  const shadowTex = canvasTex(256, 256, (x, w, h) => {
    const g = x.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
    g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.55, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  const fadeTex = canvasTex(256, 256, (x, w, h) => {
    const g = x.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
    g.addColorStop(0, '#fff'); g.addColorStop(.6, '#fff'); g.addColorStop(1, '#000');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  const sandTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++){ x.fillStyle = `rgba(0,0,0,${rnd()*.07})`; x.fillRect(rnd()*w, rnd()*h, 2, 2); }
    for (let i = 0; i < 20; i++){ x.strokeStyle = 'rgba(0,0,0,.035)'; x.lineWidth = 3; x.beginPath(); const y = rnd()*h; x.moveTo(0, y); x.bezierCurveTo(w*.3, y + 10, w*.6, y - 10, w, y + 4); x.stroke(); }
  }, true);
  sandTex.wrapS = sandTex.wrapT = T.RepeatWrapping; sandTex.repeat.set(10, 10);

  /* ---------- helpers ---------- */
  const std = (color, roughness = .6, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const BLACK = std(0x1b1c1e, .75), TRIM = std(0x232427, .55), RUBBER = std(0x141516, .92), CHROME = std(0xdfe3e6, .18, 1), DARK = std(0x0c0d0e, .9);
  const RED = std(0xa31f22, .35, 0, { emissive: 0x3a0505 }), AMBER = std(0xe8902c, .35, 0, { emissive: 0x3a1c00 });
  const LENS = std(0xf6f3e8, .15, 0, { emissive: 0x777060 }), LED = std(0xffffff, .2, 0, { emissive: 0xfff4c8, emissiveIntensity: 1.2 });
  const CHQ = std(0xffffff, .35, .85, { map: chequer });
  const SANDACC = std(0xc9a24b, .6), WELL = std(0x101112, .95, 0, { side: T.DoubleSide });

  function mesh(geo, mat, x = 0, y = 0, z = 0){
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function box(g, w, h, d, mat, x, y, z){ const m = mesh(new T.BoxGeometry(w, h, d), mat, x, y, z); g.add(m); return m; }
  function shapeOf(pts){ const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; }
  function pathOf(pts){ const p = new T.Path(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; }
  /* extrude a side profile (x,y) across z, centred, with softened edges */
  function slab(shape, width, bevel, mat){
    const geo = new T.ExtrudeGeometry(shape, { depth: Math.max(.001, width - 2*bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 28 });
    geo.translate(0, 0, -(width/2) + bevel);
    return mesh(geo, mat);
  }
  function tube(points, r, mat){
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .1);
    return mesh(new T.TubeGeometry(curve, 48, r, 12, false), mat);
  }

  /* ---------- wheel ---------- */
  function wheel(R, width, style, rimMat, mt){
    const g = new T.Group();
    const rimR = R * .52, w = width;
    const prof = [[rimR, -w/2], [R - .055, -w/2], [R - .015, -w/2 + .025], [R, -w/2 + .07], [R, w/2 - .07], [R - .015, w/2 - .025], [R - .055, w/2], [rimR, w/2]].map(p => new T.Vector2(p[0], p[1]));
    const tyre = mesh(new T.LatheGeometry(prof, 56), RUBBER); tyre.rotation.x = Math.PI/2; g.add(tyre);
    /* tread blocks */
    const n = mt ? 30 : 40, depth = mt ? .028 : .012;
    const tb = new T.InstancedMesh(new T.BoxGeometry(mt ? .075 : .05, depth, mt ? .11 : .07), RUBBER, n * 2);
    const d = new T.Object3D();
    for (let i = 0; i < n * 2; i++){
      const a = (i % n) / n * Math.PI * 2 + (i >= n ? Math.PI / n : 0), side = i >= n ? 1 : -1;
      d.position.set(Math.cos(a) * (R + depth/2 - .004), Math.sin(a) * (R + depth/2 - .004), side * (mt ? .065 : .055));
      d.rotation.set(0, 0, a - Math.PI/2); d.updateMatrix(); tb.setMatrixAt(i, d.matrix);
    }
    tb.castShadow = true; g.add(tb);
    /* sidewall ring */
    const ring = mesh(new T.TorusGeometry(R - .07, .008, 6, 56), std(0x202124, .8), 0, 0, w/2 - .012); g.add(ring);
    /* rim barrel and face */
    const barrel = mesh(new T.CylinderGeometry(rimR, rimR, w - .03, 40, 1, true), rimMat); barrel.rotation.x = Math.PI/2; g.add(barrel);
    const fz = w/2 - .035;
    const face = new T.Group(); face.position.z = fz; g.add(face);
    const disc = (r, mat, z, t = .02) => { const m = mesh(new T.CylinderGeometry(r, r, t, 40), mat, 0, 0, z); m.rotation.x = Math.PI/2; face.add(m); return m; };
    if (style === 'steel'){
      disc(rimR, rimMat, 0);
      const dish = mesh(new T.TorusGeometry(rimR * .72, .012, 8, 40), rimMat, 0, 0, .012); face.add(dish);
      for (let i = 0; i < 5; i++){
        const a = i / 5 * Math.PI * 2 + .6, h = mesh(new T.CylinderGeometry(.03, .03, .024, 16), DARK, Math.cos(a) * rimR * .55, Math.sin(a) * rimR * .55, .002);
        h.rotation.x = Math.PI/2; h.scale.set(1, 1, 1.45); h.rotation.z = a; face.add(h);
      }
    } else {
      disc(rimR - .01, DARK, -.03);
      const lip = mesh(new T.TorusGeometry(rimR - .008, .016, 10, 48), rimMat); face.add(lip);
      const cnt = style === 'fivespoke' ? 5 : style === 'eight' ? 8 : 6;
      const sw = style === 'fivespoke' ? .07 : style === 'eight' ? .028 : .045;
      for (let i = 0; i < cnt; i++){
        const a = i / cnt * Math.PI * 2, s = mesh(new T.BoxGeometry(sw, rimR - .02, .03), rimMat, Math.cos(a) * rimR * .5, Math.sin(a) * rimR * .5, 0);
        s.rotation.z = a - Math.PI/2; face.add(s);
      }
      if (style === 'beadlock'){
        const br = mesh(new T.TorusGeometry(rimR + .012, .03, 10, 48), rimMat, 0, 0, .01); br.scale.z = .6; face.add(br);
        for (let i = 0; i < 18; i++){ const a = i / 18 * Math.PI * 2; face.add(mesh(new T.SphereGeometry(.009, 8, 6), CHROME, Math.cos(a) * (rimR + .012), Math.sin(a) * (rimR + .012), .03)); }
      }
    }
    disc(rimR * .3, rimMat, .018, .03);
    for (let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; const l = mesh(new T.CylinderGeometry(.012, .012, .03, 8), CHROME, Math.cos(a) * rimR * .19, Math.sin(a) * rimR * .19, .035); l.rotation.x = Math.PI/2; face.add(l); }
    disc(rimR * .1, TRIM, .04, .02);
    return g;
  }

  /* ---------- the truck ---------- */
  function buildCar(c){
    const car = new T.Group();
    const has = k => c.equip.includes(k);
    const pick = c.model === '130';
    const wb = { '90': 2.36, '110': 2.794, '130': 3.226 }[c.model];
    const fx = wb / 2, rx = -wb / 2;
    const xF = fx + .66, xR = rx - { '90': .66, '110': .8, '130': 1.06 }[c.model];
    const R = { at32: .41, mt33: .42, mt35: .445 }[c.tyres];
    const tw = { at32: .26, mt33: .28, mt35: .31 }[c.tyres];
    const lift = has('lift') ? .05 : 0;
    const finish = { gloss: { roughness: .22, clearcoat: 1, clearcoatRoughness: .05 }, satin: { roughness: .45, clearcoat: .35, clearcoatRoughness: .4 }, matte: { roughness: .82, clearcoat: 0 } }[c.finish];
    const PAINT = new T.MeshPhysicalMaterial({ color: c.paint, metalness: 0, envMapIntensity: .55, ...finish });
    const ROOF = c.roofKind === 'body' ? PAINT : new T.MeshPhysicalMaterial({ color: c.roof, roughness: .3, clearcoat: .6, envMapIntensity: .55 });
    const GLASS = new T.MeshPhysicalMaterial({ color: has('tint') ? 0x0b0f12 : 0x1f2d36, roughness: .04, metalness: .1, transparent: true, opacity: has('tint') ? .88 : .5, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide });
    const RIM = std(c.wheel, c.wheelStyle === 'steel' ? .45 : .3, c.wheelStyle === 'steel' ? .2 : .65);
    const SEAT = std(c.seats[0], .7), SEAT2 = std(c.seats[1], .8);

    const body = new T.Group(); body.position.y = (R - .41) + lift; car.add(body);
    const xWS = xF - 1.18;                 /* windscreen base */
    const slant = y => xWS - .13 * (y - 1.22) / .66;
    const xB = xWS - .95;                  /* B pillar */
    const xC = xB - .9;                    /* C pillar (110, 130) */
    const xUp = pick ? xC - .06 : xR + .01;/* end of the cabin */

    /* lower body with wheel arches */
    const ay = .43, ar = .5, a = Math.asin((.52 - ay) / ar);
    const lower = new T.Shape();
    lower.moveTo(xR, .52);
    lower.lineTo(rx - ar * Math.cos(a), .52);
    lower.absarc(rx, ay, ar, Math.PI - a, a, true);
    lower.lineTo(fx - ar * Math.cos(a), .52);
    lower.absarc(fx, ay, ar, Math.PI - a, a, true);
    lower.lineTo(xF, .52); lower.lineTo(xF, 1.16); lower.lineTo(xWS, 1.205); lower.lineTo(xWS, 1.08); lower.lineTo(xR, 1.08); lower.closePath();
    body.add(slab(lower, 1.7, .03, PAINT));
    /* wheel wells and flares */
    for (const ax of [fx, rx]){
      const well = mesh(new T.CylinderGeometry(ar - .005, ar - .005, 1.62, 28, 1, true, a + Math.PI/2, Math.PI - 2*a), WELL, ax, ay, 0);
      well.rotation.x = Math.PI/2; body.add(well);
      const fl = new T.Shape(); fl.absarc(0, 0, ar + .085, a, Math.PI - a, false); fl.absarc(0, 0, ar, Math.PI - a, a, true); fl.closePath();
      for (const s of [-1, 1]){
        const m = mesh(new T.ExtrudeGeometry(fl, { depth: .07, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 28 }), TRIM, ax, ay, s > 0 ? .83 : -.9);
        body.add(m);
      }
    }
    /* belt rail and sill */
    for (const s of [-1, 1]){
      box(body, (pick ? xF - xR : xF - xR) - .02, .03, .02, std(0x000000, .6, 0, { transparent: true, opacity: .25 }), (xF + xR) / 2, 1.075, s * .858);
    }
    /* bonnet panel lines and chequer plates */
    for (const s of [-1, 1]) box(body, xF - xWS - .08, .006, .012, BLACK, (xF + xWS) / 2, 1.19, s * .5);
    if (has('chequer')) for (const s of [-1, 1]){
      const p = box(body, xF - xWS - .06, .008, .3, CHQ, (xF + xWS) / 2, 1.195, s * .69);
      p.rotation.z = Math.atan2(1.205 - 1.16, xWS - xF);
    }

    /* cabin side panels with window openings */
    const top = 1.88;
    const side = shapeOf([[xWS, 1.07], [xWS, 1.22], [slant(top), top], [xUp, top], [xUp, 1.07]]);
    const wins = [[[xB + .07, 1.3], [slant(1.3) - .07, 1.3], [slant(1.8) - .07, 1.8], [xB + .07, 1.8]]];
    if (c.model === '90') wins.push([[xR + .16, 1.3], [xB - .1, 1.3], [xB - .1, 1.8], [xR + .16, 1.8]]);
    else wins.push([[xC + .07, 1.3], [xB - .07, 1.3], [xB - .07, 1.8], [xC + .07, 1.8]]);
    if (c.model === '110') wins.push([[xR + .16, 1.32], [xC - .08, 1.32], [xC - .08, 1.8], [xR + .16, 1.8]]);
    side.holes = wins.map(pathOf);
    for (const s of [-1, 1]){ const m = slab(side, .05, .012, PAINT); m.position.z = s * .815; body.add(m); }
    /* glass behind the openings */
    for (const s of [-1, 1]){ const gl = box(body, slant(1.3) - xUp - .05, .56, .008, GLASS, (slant(1.3) + xUp) / 2, 1.55, s * .815); gl.castShadow = false; }
    /* door lines and handles */
    const lines = [xWS - .01, xB]; if (c.model !== '90') lines.push(xC);
    for (const s of [-1, 1]){
      for (const lx of lines){ box(body, .008, .56, .006, DARK, lx, .8, s * .853); box(body, .008, .76, .006, DARK, lx, 1.47, s * .842); }
      box(body, .12, .025, .02, BLACK, xB + .17, 1.02, s * .86);
      if (c.model !== '90') box(body, .12, .025, .02, BLACK, xC + .17, 1.02, s * .86);
      box(body, .06, .02, .01, AMBER, xF - .45, .98, s * .858);
    }
    /* windscreen frame and glass */
    const L = Math.hypot(.13, .66), tilt = Math.atan2(.13, .66);
    const ws = new T.Group(); ws.position.set(xWS, 1.22, 0); ws.rotation.z = tilt; body.add(ws);
    const fr = shapeOf([[-.82, 0], [.82, 0], [.82, L], [-.82, L]]); fr.holes = [pathOf([[-.74, .05], [.74, .05], [.74, L - .06], [-.74, L - .06]])];
    const frm = slab(fr, .05, .01, PAINT); frm.rotation.y = Math.PI/2; ws.add(frm);
    const wsg = mesh(new T.PlaneGeometry(1.5, L - .1), GLASS, 0, L/2 - .005, 0); wsg.rotation.y = Math.PI/2; wsg.castShadow = false; ws.add(wsg);
    /* rear wall of the cabin */
    const rw = shapeOf([[-.84, 1.07], [.84, 1.07], [.84, top], [-.84, top]]);
    rw.holes = [pathOf(pick ? [[-.6, 1.4], [.6, 1.4], [.6, 1.78], [-.6, 1.78]] : [[-.58, 1.36], [.3, 1.36], [.3, 1.8], [-.58, 1.8]])];
    const rwm = slab(rw, .05, .012, PAINT); rwm.rotation.y = Math.PI/2; rwm.position.x = xUp + .025; body.add(rwm);
    const rg = mesh(new T.PlaneGeometry(1.4, .5), GLASS, xUp + .02, 1.58, 0); rg.rotation.y = Math.PI/2; rg.castShadow = false; body.add(rg);
    /* roof */
    const roofTop = 1.97;
    const roofF = slant(top) - .03;
    body.add(slab(shapeOf([[roofF, 1.86], [xUp - .005, 1.86], [xUp - .005, roofTop], [roofF + .06, roofTop]]), 1.69, .035, ROOF));
    box(body, roofF - xUp, .012, 1.7, DARK, (roofF + xUp) / 2, 1.865, 0);
    if (!pick) for (const s of [-1, 1]) for (let i = 0; i < (c.model === '110' ? 4 : 3); i++){
      const gx = xR + .45 + i * .3; const gl = box(body, .24, .05, .01, GLASS, gx, 1.92, s * .848); gl.castShadow = false;
    }
    let deck = roofTop;
    if (c.roofKind === 'safari'){
      body.add(slab(shapeOf([[roofF + .14, roofTop + .04], [xUp + .08, roofTop + .04], [xUp + .08, roofTop + .1], [roofF + .2, roofTop + .1]]), 1.6, .02, ROOF));
      for (let i = 0; i < 3; i++) box(body, .08, .025, .28, BLACK, roofF + .24, roofTop + .085, -.5 + i * .5);
      for (let i = 0; i < 4; i++) box(body, .05, .04, .05, BLACK, roofF + .3 + i * ((xUp - roofF - .4) / 3), roofTop + .02, 0);
      deck = roofTop + .1;
    }

    /* front end */
    box(body, .03, .44, 1.02, std(0x161719, .6), xF + .005, .85, 0);
    for (let i = 0; i < 5; i++) box(body, .035, .02, .96, std(0x6f7377, .4, .6), xF + .015, .7 + i * .08, 0);
    for (const s of [-1, 1]){
      const hl = mesh(new T.CylinderGeometry(.085, .085, .05, 32), LENS, xF + .01, .96, s * .66); hl.rotation.z = Math.PI/2; body.add(hl);
      const bz = mesh(new T.TorusGeometry(.09, .014, 10, 32), CHROME, xF + .035, .96, s * .66); bz.rotation.y = Math.PI/2; body.add(bz);
      box(body, .03, .05, .1, AMBER, xF + .01, .8, s * .66);
    }
    if (has('winch')){
      box(body, .26, .3, 1.86, BLACK, xF + .1, .55, 0);
      const drum = mesh(new T.CylinderGeometry(.07, .07, .5, 20), std(0x3c3e42, .5, .4), xF + .2, .6, 0); drum.rotation.x = Math.PI/2; body.add(drum);
      body.add(tube([[xF + .2, .7, -.62], [xF + .21, 1.02, -.6], [xF + .22, 1.08, -.4], [xF + .22, 1.08, .4], [xF + .21, 1.02, .6], [xF + .2, .7, .62]], .03, BLACK));
      box(body, .1, .06, .1, CHROME, xF + .25, .52, 0);
    } else box(body, .14, .17, 1.82, BLACK, xF + .06, .53, 0);
    /* rear end */
    box(body, .12, .16, 1.78, BLACK, xR - .04, .53, 0);
    for (const s of [-1, 1]) box(body, .02, .22, .1, RED, xR - .006, .95, s * .78);

    /* pickup bed */
    if (pick){
      for (const s of [-1, 1]) body.add(Object.assign(slab(shapeOf([[xUp - .03, 1.06], [xR, 1.06], [xR, 1.32], [xUp - .03, 1.32]]), .05, .012, PAINT), {}).translateZ(s * .825));
      const tg = slab(shapeOf([[-.82, 1.06], [.82, 1.06], [.82, 1.32], [-.82, 1.32]]), .05, .012, PAINT); tg.rotation.y = Math.PI/2; tg.position.x = xR + .02; body.add(tg);
      box(body, xUp - xR, .02, 1.6, std(0x26282b, .9), (xUp + xR) / 2, 1.085, 0);
      const sp = wheel(R, tw, c.wheelStyle, RIM, c.tyres !== 'at32'); sp.position.set(xUp - .45, 1.08 + R * .95, .35); body.add(sp);
    } else {
      const off = has('carrier') ? .22 : 0;
      const sp = wheel(R, tw, c.wheelStyle, RIM, c.tyres !== 'at32'); sp.rotation.y = -Math.PI/2; sp.position.set(xR - .14 - off, 1.28, .12); body.add(sp);
      if (off){ box(body, .26, .06, .06, BLACK, xR - .14, .62, .12); box(body, .06, .7, .06, BLACK, xR - .26, .95, .12); }
      if (has('ladder')){
        for (const z of [-.62, -.36]) box(body, .03, roofTop - .58, .03, BLACK, xR - .05, (roofTop + .58) / 2, z);
        for (let y = .72; y < roofTop - .05; y += .2) box(body, .03, .025, .26, BLACK, xR - .05, y, -.49);
        for (const z of [-.62, -.36]) box(body, .2, .03, .03, BLACK, xR + .06, roofTop + .02, z);
      }
    }

    /* exterior equipment */
    if (has('snorkel')){
      body.add(tube([[xWS + .42, .98, .9], [xWS + .38, 1.18, .9], [xWS + .1, 1.24, .88], [slant(1.6) + .06, 1.6, .87], [slant(1.86) + .04, 1.86, .87]], .045, BLACK));
      box(body, .2, .12, .13, BLACK, slant(1.9) + .02, 1.92, .87);
    }
    if (has('sliders')) for (const s of [-1, 1]){
      const sl = mesh(new T.CylinderGeometry(.035, .035, (fx - rx) - 1.15, 12), std(0x2a2b2e, .5, .5), (fx + rx) / 2, .5, s * .89); sl.rotation.z = Math.PI/2; body.add(sl);
    }
    let rackY = deck;
    if (has('rack')){
      rackY = deck + .09;
      const x0 = roofF + .06, x1 = xUp + .04, len = x0 - x1;
      for (const s of [-1, 1]) box(body, len, .035, .035, BLACK, (x0 + x1) / 2, rackY, s * .78);
      for (let x = x1; x <= x0 + .001; x += len / Math.round(len / .28)) box(body, .025, .02, 1.56, BLACK, x, rackY + .005, 0);
      for (const s of [-1, 1]) for (let i = 0; i <= 3; i++) box(body, .03, rackY - deck, .03, BLACK, x1 + .05 + i * (len - .1) / 3, (rackY + deck) / 2, s * .78);
      const df = box(body, .02, .1, 1.5, BLACK, x0 + .02, rackY + .03, 0); df.rotation.z = -.5;
    }
    if (has('tent')){
      const tl = Math.min(1.45, roofF - xUp - .1), tx = roofF - .1 - tl / 2;
      const tb = slab(shapeOf([[tx - tl/2, rackY + .03], [tx + tl/2, rackY + .03], [tx + tl/2, rackY + .3], [tx - tl/2, rackY + .3]]), 1.4, .04, std(0x2e3033, .55));
      body.add(tb); box(body, tl + .02, .04, 1.42, SANDACC, tx, rackY + .18, 0);
    }
    if (has('lightbar')){
      const ly = (has('rack') ? rackY : deck) + .07, lx = roofF + (has('rack') ? .08 : .02);
      box(body, .07, .08, 1.12, BLACK, lx, ly, 0);
      const lens = box(body, .01, .045, 1.04, LED, lx + .036, ly, 0); lens.castShadow = false;
    }

    /* interior seen through the glass */
    box(body, .25, .2, 1.56, std(0x1a1b1d, .8), xWS - .14, 1.2, 0);
    const swh = mesh(new T.TorusGeometry(.17, .018, 8, 32), BLACK, xWS - .4, 1.42, -.42); swh.rotation.y = Math.PI/2; swh.rotation.x = .35; body.add(swh);
    const seat = (x, z, w) => {
      box(body, .46, .1, w, SEAT, x, 1.16, z);
      const back = box(body, .12, .58, w, SEAT, x - .24, 1.47, z); back.rotation.z = .12;
      const ins = box(body, .02, .42, w * .5, SEAT2, x - .17, 1.47, z); ins.rotation.z = .12;
      box(body, .1, .12, w * .6, SEAT, x - .28, 1.82, z);
    };
    seat(xB + .38, -.42, .5); seat(xB + .38, .42, .5);
    if (c.model !== '90') seat(xC + .45, 0, 1.4); else seat(xB - .4, 0, 1.3);

    /* chassis, axles */
    box(car, fx - rx + .6, .16, .9, std(0x161718, .8), (fx + rx) / 2, .4 + (R - .41) + lift * .6, 0);
    for (const ax of [fx, rx]){
      const axl = mesh(new T.CylinderGeometry(.055, .055, 1.36, 12), std(0x1c1d1f, .7), ax, R, 0); axl.rotation.x = Math.PI/2; car.add(axl);
      car.add(mesh(new T.SphereGeometry(.13, 16, 12), std(0x1c1d1f, .7), ax, R, .1));
      for (const s of [-1, 1]){
        const wh = wheel(R, tw, c.wheelStyle, RIM, c.tyres !== 'at32'); wh.position.set(ax, R, s * .745);
        if (s < 0) wh.rotation.y = Math.PI;
        car.add(wh);
      }
    }
    car.userData.len = xF - xR + (pick ? .1 : .35);
    car.userData.mid = (xF + xR) / 2;
    car.userData.cabin = new T.Vector3(xB - .1, 1.45, 0);
    return car;
  }

  function disposeTree(o){
    o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material && !n.material.userData.keep) [].concat(n.material).forEach(m => { if (![BLACK, TRIM, RUBBER, CHROME, DARK, RED, AMBER, LENS, LED, CHQ, SANDACC, WELL].includes(m)) m.dispose(); }); });
  }

  /* ---------- stage ---------- */
  function envMap(renderer){
    const s = new T.Scene();
    const geo = new T.SphereGeometry(20, 32, 16), cols = [];
    const top = new T.Color(0xcfe2ff), mid = new T.Color(0xfff1dc), bot = new T.Color(0x8a6b4a);
    for (let i = 0; i < geo.attributes.position.count; i++){
      const y = geo.attributes.position.getY(i) / 20, c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(bot, -y);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    s.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const soft = new T.Mesh(new T.PlaneGeometry(14, 6), new T.MeshBasicMaterial({ color: 0xffffff })); soft.position.set(0, 12, 0); soft.rotation.x = Math.PI/2; s.add(soft);
    const strip = new T.Mesh(new T.PlaneGeometry(10, 1.5), new T.MeshBasicMaterial({ color: 0xffffff })); strip.position.set(-4, 4, 12); strip.lookAt(0, 1, 0); s.add(strip);
    const pm = new T.PMREMGenerator(renderer);
    const rt = pm.fromScene(s, .03); pm.dispose();
    return rt.texture;
  }

  function makeRenderer(w, h, keep){
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!keep });
    r.setPixelRatio(keep ? 1 : Math.min(devicePixelRatio || 1, 2));
    r.setSize(w, h, false);
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .82;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    return r;
  }
  function makeScene(renderer){
    const scene = new T.Scene();
    scene.environment = envMap(renderer);
    scene.add(new T.HemisphereLight(0xfff3e0, 0x9a7a55, .4));
    const sun = new T.DirectionalLight(0xfff0dc, 1.9);
    sun.position.set(3.5, 7, 4.5); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
    sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
    scene.add(sun);
    const groundMat = new T.MeshStandardMaterial({ color: 0xd6a36b, roughness: 1, map: sandTex, alphaMap: fadeTex, transparent: true, depthWrite: false });
    const ground = new T.Mesh(new T.CircleGeometry(14, 64), groundMat); ground.rotation.x = -Math.PI/2; ground.position.y = -.002; scene.add(ground);
    const catcher = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({ opacity: .32 })); catcher.rotation.x = -Math.PI/2; catcher.receiveShadow = true; scene.add(catcher);
    const contact = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .8 }));
    contact.rotation.x = -Math.PI/2; contact.position.y = .003; scene.add(contact);
    return { scene, groundMat, contact };
  }

  const VIEWS = {
    front34: { az: .62, el: .17, zoom: 1 },
    front:   { az: .02, el: .1, zoom: .95 },
    side:    { az: Math.PI/2, el: .05, zoom: .95 },
    wheels:  { az: 1.1, el: .05, zoom: .92 },
    rear34:  { az: 2.45, el: .26, zoom: 1 },
    top:     { az: .9, el: .95, zoom: 1.05 },
    interior:{ az: 1.4, el: .14, zoom: .86, cabin: true }
  };

  function fitDist(cam, len, zoom){
    const v = cam.fov * Math.PI / 180, h = 2 * Math.atan(Math.tan(v/2) * cam.aspect);
    const half = len / 2 + .35;
    return Math.max(half / Math.tan(h/2), 1.45 / Math.tan(v/2)) * zoom;
  }

  function create(el){
    const canvas = document.createElement('canvas'); canvas.className = 'three';
    canvas.setAttribute('aria-label', 'Your Defender in 3D. Drag to turn it.');
    canvas.tabIndex = 0;
    el.appendChild(canvas);
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .82;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0, 0);
    const { scene, groundMat, contact } = makeScene(r);
    const cam = new T.PerspectiveCamera(30, 1.6, .1, 100);
    let car = null, len = 4.6, mid = 0, cabin = new T.Vector3();
    const cur = { az: .62, el: .17, zoom: 1, tx: 0, ty: .95, tz: 0 };
    let goal = null, user = 1, dirty = true, curView = 'front34', first = true;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function place(){
      const d = fitDist(cam, len, cur.zoom * user);
      cam.position.set(cur.tx + d * Math.cos(cur.el) * Math.cos(cur.az), cur.ty + d * Math.sin(cur.el), cur.tz + d * Math.cos(cur.el) * Math.sin(cur.az));
      cam.lookAt(cur.tx, cur.ty, cur.tz);
    }
    function size(){
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true;
    }
    const ro = new ResizeObserver(size); ro.observe(el); size();

    function frame(t){
      requestAnimationFrame(frame);
      if (goal){
        const k = Math.min(1, (t - goal.t0) / 750), e = k < .5 ? 4*k*k*k : 1 - (-2*k + 2) ** 3 / 2;
        for (const key of ['el', 'zoom', 'tx', 'ty', 'tz']) cur[key] = goal.from[key] + (goal.to[key] - goal.from[key]) * e;
        cur.az = goal.from.az + goal.daz * e;
        if (k >= 1) goal = null;
        dirty = true;
      }
      if (!dirty) return;
      dirty = false; place(); r.render(scene, cam);
    }
    requestAnimationFrame(frame);

    function view(name){
      curView = VIEWS[name] ? name : 'front34';
      const v = VIEWS[curView];
      const to = { az: v.az, el: v.el, zoom: v.zoom, tx: v.cabin ? cabin.x : mid, ty: v.cabin ? cabin.y : .95, tz: 0 };
      if (v.cabin) user = 1;
      let daz = ((to.az - cur.az) % (2*Math.PI) + 3*Math.PI) % (2*Math.PI) - Math.PI;
      if (reduce){ Object.assign(cur, to); dirty = true; return; }
      goal = { from: { ...cur }, to, daz, t0: performance.now() };
    }
    function update(spec){
      if (car){ scene.remove(car); disposeTree(car); }
      car = buildCar(spec); scene.add(car);
      const nl = car.userData.len; mid = car.userData.mid; cabin = car.userData.cabin.clone();
      const changed = Math.abs(nl - len) > .01; len = nl;
      if (first){ first = false; cur.tx = mid; }
      else if (changed) view(curView);
      contact.scale.set(len + .6, 2.6, 1); contact.position.x = mid;
      dirty = true;
    }
    function setGround(hex){ groundMat.color.set(hex); dirty = true; }

    /* drag to turn, wheel or pinch to zoom */
    const pts = new Map(); let pinch0 = 0, user0 = 1;
    canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); goal = null; canvas.classList.add('drag'); if (pts.size === 2){ const [p, q] = [...pts.values()]; pinch0 = Math.hypot(p.x - q.x, p.y - q.y); user0 = user; } });
    canvas.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 2){ p.x = e.clientX; p.y = e.clientY; const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); user = Math.min(1.6, Math.max(.45, user0 * pinch0 / d)); dirty = true; return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      cur.az += dx * .009; if (e.pointerType === 'mouse') cur.el = Math.min(1.2, Math.max(.02, cur.el + dy * .006));
      dirty = true;
    });
    const up = e => { pts.delete(e.pointerId); if (!pts.size) canvas.classList.remove('drag'); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 4) return; e.preventDefault(); user = Math.min(1.6, Math.max(.45, user * (1 + e.deltaY * .0015))); dirty = true; }, { passive: false });
    canvas.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key];
      if (k){ e.preventDefault(); cur.az += k[0]; cur.el = Math.min(1.2, Math.max(.02, cur.el + k[1])); dirty = true; }
      if (e.key === '+' || e.key === '='){ user = Math.max(.45, user * .9); dirty = true; }
      if (e.key === '-'){ user = Math.min(1.6, user * 1.1); dirty = true; }
    });

    /* still pictures for the gallery */
    function thumbs(specs, w = 960, h = 540){
      const tr = makeRenderer(w, h, true);
      const st = makeScene(tr); st.groundMat.opacity = 0; st.groundMat.visible = false;
      const tc = new T.PerspectiveCamera(30, w / h, .1, 100);
      const out = specs.map(sp => {
        const cc = buildCar(sp); st.scene.add(cc);
        const l = cc.userData.len, m = cc.userData.mid;
        st.contact.scale.set(l + .6, 2.6, 1); st.contact.position.x = m;
        const d = fitDist(tc, l, 1.18), az = .62, el2 = .15;
        tc.position.set(m + d * Math.cos(el2) * Math.cos(az), .95 + d * Math.sin(el2), d * Math.cos(el2) * Math.sin(az)); tc.lookAt(m, .95, 0);
        tr.render(st.scene, tc);
        const url = tr.domElement.toDataURL('image/png');
        st.scene.remove(cc); disposeTree(cc);
        return url;
      });
      tr.dispose(); tr.forceContextLoss?.();
      return out;
    }

    return { update, view, setGround, thumbs, resetZoom(){ user = 1; dirty = true; } };
  }

  return { create };
})();
