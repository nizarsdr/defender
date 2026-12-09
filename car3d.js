/*
  3D viewer for the Defender model (media/defender.glb), using three.js 0.147 from vendor/.
  The model is a licensed purchase; stickers, logos and tyre branding were removed and it was
  compressed with tools/prepare-model.mjs.

  window.Car3D.create(container, { url, onProgress(fraction), onReady(), onError(err) })
  returns { update(spec), view(name), setGround(cssColor), thumbs(specs) -> Promise<dataURL[]>, ready }
  spec = { paint, roof, roofKind, finish, wheel, seats:[a,b], equip:[ids] }
*/
window.Car3D = (() => {
  const T = window.THREE;
  if (!T || !T.GLTFLoader) return null;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return null; } catch (e) { return null; }
  T.ColorManagement.legacyMode = false;

  /* which parts of the model belong to which option */
  const PARTS = {
    rack: ['roofbar'],
    cans: ['Can', 'Can.001', 'Tool Box'],
    lightbar: ['Cone', 'Cone.001', 'Cone.002', 'Cone.003', 'Cone.004', 'LIght Holder.001', 'LIght Holder.002', 'LIght Holder.003', 'Light Holder.004', 'LIght Holder.005', 'Cube'],
    winch: ['frontbar'],
    ladder: ['Ladder'],
    risers: ['Cable', 'Cable.001']          /* wires from bull bar to cage: need both */
  };
  const PAINTED = ['1', '6', '7', '8', 'Material.002', 'Window'];
  const ROOF = ['2'];
  const SEATS = ['5'];
  const GLASS = ['Glass', 'Mirror'];   /* 'Mirror' is also used for the window panes */
  const WHEEL = ['metal_rough_plus.002'];

  /* ---------- small textures for the ground ---------- */
  function canvasTex(w, h, paint, srgb){
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; return t;
  }
  const shadowTex = canvasTex(256, 256, (x, w, h) => {
    const g = x.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
    g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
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
  }, true);
  sandTex.wrapS = sandTex.wrapT = T.RepeatWrapping; sandTex.repeat.set(10, 10);

  /* ---------- recolouring ---------- */
  /* The body paint is part of the model's photo textures (white paint, trim, rust and dirt
     in one image). This shader swaps only the pale, unsaturated pixels (the paint) for the
     chosen colour and keeps their light and shade; above roofY it can use the roof colour. */
  const U = { uPaint: { value: new T.Color('#ffffff') }, uRoof: { value: new T.Color('#ffffff') }, uSeat: { value: new T.Color('#2b2c2e') } };
  function paintable(m, roof){
    m.onBeforeCompile = sh => {
      sh.uniforms.uPaint = roof ? U.uRoof : U.uPaint;
      sh.fragmentShader = 'uniform vec3 uPaint;\n' +
        sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  {
    vec3 c = diffuseColor.rgb;
    float l = dot(c, vec3(.2126, .7152, .0722));
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
    float sat = (mx - mn) / max(mx, 1e-3);
    float m = smoothstep(.22, .45, l) * (1. - smoothstep(.12, .26, sat));
    diffuseColor.rgb = mix(c, uPaint * clamp(l / .78, .0, 1.12), m);
  }`);
    };
    m.customProgramCacheKey = () => roof ? 'roof-v2' : 'paint-v2';
    m.needsUpdate = true;
  }
  function seatable(m){
    m.onBeforeCompile = sh => {
      sh.uniforms.uSeat = U.uSeat;
      sh.fragmentShader = 'uniform vec3 uSeat;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { float l = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)); diffuseColor.rgb = uSeat * clamp(l / .085, .55, 1.6); }`);
    };
    m.customProgramCacheKey = () => 'seat-v1';
    m.needsUpdate = true;
  }

  /* ---------- stage ---------- */
  function envMap(renderer){
    const s = new T.Scene();
    const geo = new T.SphereGeometry(20, 32, 16), cols = [];
    const top = new T.Color(0xcfe2ff), mid = new T.Color(0xf3e7d6), bot = new T.Color(0x7a5f43);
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
  function setup(r){
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .95;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0, 0);
    return r;
  }
  function makeScene(renderer){
    const scene = new T.Scene();
    scene.environment = envMap(renderer);
    scene.add(new T.HemisphereLight(0xfff3e0, 0x9a7a55, .5));
    const sun = new T.DirectionalLight(0xfff0dc, 2);
    sun.position.set(3.5, 7, 4.5); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
    sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
    scene.add(sun);
    const groundMat = new T.MeshStandardMaterial({ color: 0xd6a36b, roughness: 1, map: sandTex, alphaMap: fadeTex, transparent: true, depthWrite: false });
    const ground = new T.Mesh(new T.CircleGeometry(14, 64), groundMat); ground.rotation.x = -Math.PI/2; ground.position.y = -.002; scene.add(ground);
    const catcher = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({ opacity: .3 })); catcher.rotation.x = -Math.PI/2; catcher.receiveShadow = true; scene.add(catcher);
    const contact = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .8 }));
    contact.rotation.x = -Math.PI/2; contact.position.y = .003; scene.add(contact);
    return { scene, ground, groundMat, contact };
  }

  const VIEWS = {
    front34: { az: .62, el: .16, zoom: 1 },
    front:   { az: .02, el: .08, zoom: .95 },
    side:    { az: Math.PI/2, el: .05, zoom: .95 },
    wheels:  { az: 1.1, el: .05, zoom: .9 },
    rear34:  { az: 2.45, el: .24, zoom: 1 },
    top:     { az: .9, el: .95, zoom: 1.05 },
    interior:{ az: 1.4, el: .14, zoom: .8, cabin: true }
  };
  function fitDist(cam, len, h, zoom){
    const v = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(v/2) * cam.aspect);
    return Math.max((len / 2 + .35) / Math.tan(hf/2), (h * .78) / Math.tan(v/2)) * zoom;
  }

  function create(el, opts = {}){
    const canvas = document.createElement('canvas'); canvas.className = 'three';
    canvas.setAttribute('aria-label', 'Your Defender in 3D. Drag to turn it.');
    canvas.tabIndex = 0;
    el.appendChild(canvas);
    const r = setup(new T.WebGLRenderer({ canvas, antialias: true, alpha: true }));
    const { scene, groundMat, contact } = makeScene(r);
    const cam = new T.PerspectiveCamera(30, 1.6, .1, 100);
    let car = null, len = 4.4, height = 2, mid = 0, cabin = new T.Vector3(0, 1.3, 0);
    const cur = { az: .62, el: .16, zoom: 1, tx: 0, ty: .9, tz: 0 };
    let goal = null, user = 1, dirty = true, curView = 'front34';
    const parts = {}, mats = { paint: [], seats: [], glass: [], wheel: [] };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pending = null;
    const api = { ready: false };

    function place(){
      const d = fitDist(cam, len, height, cur.zoom * user);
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
      if (!dirty || !car) return;
      dirty = false; place(); r.render(scene, cam);
    }
    requestAnimationFrame(frame);

    /* ---------- load the model ---------- */
    const loader = new T.GLTFLoader();
    if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
    loader.load(opts.url, gltf => {
      const m = gltf.scene;
      m.rotation.y = Math.PI;           /* the model's front points to -x; turn it to +x */
      for (const [k, names] of Object.entries(PARTS)) parts[k] = names.map(n => m.getObjectByName(T.PropertyBinding.sanitizeNodeName(n))).filter(Boolean);
      const extra = new Set(); for (const list of Object.values(parts)) for (const p of list) p.traverse(o => extra.add(o));
      const glass = new T.MeshPhysicalMaterial({ color: 0x1c262d, roughness: .04, metalness: 0, transparent: true, opacity: .5, envMapIntensity: .9, depthWrite: false, side: T.DoubleSide });
      mats.glass.push(glass);
      const all = new Set();
      m.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        if (!extra.has(o)){
          if (Array.isArray(o.material)) o.material = o.material.map(mt => GLASS.includes(mt.name) ? glass : mt);
          else if (GLASS.includes(o.material.name)) o.material = glass;
        }
        for (const mt of [].concat(o.material)){
          if (all.has(mt) || mt === glass) continue; all.add(mt);
          if (mt.name === 'Window'){ mt.transparent = true; mt.alphaTest = .02; }
          else { mt.transparent = false; mt.depthWrite = true; }
          mt.envMapIntensity = .8;
          if (PAINTED.includes(mt.name)){ paintable(mt, false); mats.paint.push(mt); }
          if (ROOF.includes(mt.name)){ paintable(mt, true); mats.paint.push(mt); }
          if (SEATS.includes(mt.name)){ seatable(mt); mats.seats.push(mt); }
          if (WHEEL.includes(mt.name)) mats.wheel.push(mt);
        }
      });
      scene.add(m); car = m;
      m.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(m), sz = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
      len = sz.x; height = sz.y; mid = c.x;
      cabin.set(c.x + sz.x * .08, sz.y * .62, 0);
      cur.tx = mid; cur.ty = sz.y * .47;
      contact.scale.set(len + .5, sz.z + 1, 1); contact.position.x = mid;
      api.ready = true;
      if (pending) apply(pending);
      dirty = true;
      opts.onReady && opts.onReady();
    }, e => { if (e.total) opts.onProgress && opts.onProgress(e.loaded / e.total); }, err => { opts.onError && opts.onError(err); });

    function apply(spec){
      U.uPaint.value.set(spec.paint);
      U.uRoof.value.set(spec.roofKind === 'body' ? spec.paint : spec.roof);
      U.uSeat.value.set(spec.seats[0]);
      const rough = { gloss: .55, satin: .8, matte: 1 }[spec.finish] ?? .7;
      for (const mt of mats.paint) mt.roughness = rough;
      for (const mt of mats.wheel){ mt.color.set(spec.wheel); }
      const tint = spec.equip.includes('tint');
      for (const mt of mats.glass){ mt.opacity = tint ? .85 : .5; mt.color.set(tint ? '#07090b' : '#1c262d'); }
      const on = k => spec.equip.includes(k);
      for (const [k, list] of Object.entries(parts)){
        const vis = k === 'risers' ? on('winch') && on('rack') : on(k);
        for (const o of list) o.visible = vis;
      }
      dirty = true;
    }
    function update(spec){ pending = spec; if (api.ready) apply(spec); }
    function view(name){
      curView = VIEWS[name] ? name : 'front34';
      const v = VIEWS[curView];
      const to = { az: v.az, el: v.el, zoom: v.zoom, tx: v.cabin ? cabin.x : mid, ty: v.cabin ? cabin.y : height * .47, tz: 0 };
      if (v.cabin) user = 1;
      const daz = ((to.az - cur.az) % (2*Math.PI) + 3*Math.PI) % (2*Math.PI) - Math.PI;
      if (reduce || !api.ready){ Object.assign(cur, to); dirty = true; return; }
      goal = { from: { ...cur }, to, daz, t0: performance.now() };
    }
    function setGround(col){ groundMat.color.set(col); dirty = true; }

    /* drag to turn, wheel or pinch to zoom */
    const pts = new Map(); let pinch0 = 0, user0 = 1;
    canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); goal = null; canvas.classList.add('drag'); if (pts.size === 2){ const [p, q] = [...pts.values()]; pinch0 = Math.hypot(p.x - q.x, p.y - q.y); user0 = user; } });
    canvas.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 2){ p.x = e.clientX; p.y = e.clientY; const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); user = Math.min(1.6, Math.max(.4, user0 * pinch0 / d)); dirty = true; return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      cur.az += dx * .009; if (e.pointerType === 'mouse') cur.el = Math.min(1.2, Math.max(.02, cur.el + dy * .006));
      dirty = true;
    });
    const up = e => { pts.delete(e.pointerId); if (!pts.size) canvas.classList.remove('drag'); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); user = Math.min(1.6, Math.max(.4, user * (1 + e.deltaY * .0015))); dirty = true; }, { passive: false });
    canvas.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key];
      if (k){ e.preventDefault(); cur.az += k[0]; cur.el = Math.min(1.2, Math.max(.02, cur.el + k[1])); dirty = true; }
      if (e.key === '+' || e.key === '='){ user = Math.max(.4, user * .9); dirty = true; }
      if (e.key === '-'){ user = Math.min(1.6, user * 1.1); dirty = true; }
    });

    /* still pictures of other builds for the gallery, from the same model */
    function thumbs(specs, w = 960, h = 540){
      if (!api.ready) return [];
      const tr = setup(new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }));
      tr.setPixelRatio(1); tr.setSize(w, h, false);
      const tc = new T.PerspectiveCamera(30, w / h, .1, 100);
      const keep = pending, gVis = groundMat.visible; groundMat.visible = false;
      const out = specs.map(sp => {
        apply(sp);
        const d = fitDist(tc, len, height, 1.12), az = .62, e2 = .14, ty = height * .45;
        tc.position.set(mid + d * Math.cos(e2) * Math.cos(az), ty + d * Math.sin(e2), d * Math.cos(e2) * Math.sin(az)); tc.lookAt(mid, ty, 0);
        tr.render(scene, tc);
        return tr.domElement.toDataURL('image/png');
      });
      groundMat.visible = gVis; if (keep) apply(keep);
      tr.dispose(); tr.forceContextLoss && tr.forceContextLoss();
      return out;
    }

    return Object.assign(api, { update, view, setGround, thumbs });
  }

  return { create };
})();
