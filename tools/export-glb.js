const { chromium } = require('playwright'); const fs=require('fs');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'] });
  const p = await b.newPage(); p.on('pageerror',e=>console.log('PE',e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForFunction(()=>window.ready,{timeout:240000}); await p.waitForTimeout(2000);
  const r=await p.evaluate(async()=>{ const root=bake(model); const bb=new THREE.Box3().setFromObject(root); return {b64:await exportGLB(root), size:bb.getSize(new THREE.Vector3()).toArray(), min:bb.min.toArray()}; });
  fs.writeFileSync(process.argv[3], Buffer.from(r.b64,'base64')); console.log(r.size, r.min, fs.statSync(process.argv[3]).size);
  await b.close();
})();
