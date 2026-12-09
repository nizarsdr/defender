window.PAL={paint:0x2f4a3a};
window.prep=function(m,diag){
  m.updateMatrixWorld(true);
  const M=(o)=>new THREE.MeshStandardMaterial(o);
  const black=M({color:0x121212,roughness:.75,name:'black'}), gloss=M({color:0x0b0b0b,roughness:.35,name:'glossblack'});
  const roof=M({color:0xf2f2ee,roughness:.6,name:'roof'}), wheel=M({color:0x1c1c1c,metalness:.4,roughness:.45,name:'wheel'});
  const chrome=M({color:0xdddddd,metalness:1,roughness:.18,name:'chrome'}), alloy=M({color:0xb9bcc0,metalness:.85,roughness:.35,name:'alloy'});
  const steel=M({color:0x5a5a5a,metalness:.7,roughness:.5,name:'steel'}), tyre=M({color:0x1c1c1c,roughness:.88,name:'tyre'});
  const glass=new THREE.MeshPhysicalMaterial({color:0x10151a,metalness:0,roughness:.05,transparent:true,opacity:.72,name:'glass'});
  const lens=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.05,transparent:true,opacity:.35,name:'lens'});
  const red=M({color:0x9a1010,roughness:.25,name:'redlens'}), amber=M({color:0xd27a10,roughness:.25,name:'amber'});
  const mirror=M({color:0xffffff,metalness:1,roughness:.02,name:'mirror'});
  const paint=M({color:PAL.paint,roughness:.45,name:'paint'});
  const TL=new THREE.TextureLoader(); const tex=f=>{const x=TL.load(f);x.encoding=THREE.sRGBEncoding;return x;};
  const badge=M({map:tex('lrlogo.png'),metalness:.3,roughness:.3,name:'badge'});
  const sidebadge=M({map:tex('sidebadge.png'),metalness:.6,roughness:.35,name:'sidebadge'});
  const capbadge=M({map:tex('capbadge.png'),metalness:.75,roughness:.3,name:'capbadge'});
  const letters=M({color:0xd8d8d8,metalness:1,roughness:.25,name:'letters'});
  const DROP='DROP';
  const map={'Main Paint':paint,'Silver.003':letters,'Main Black':black,'Black':black,'Dark black':gloss,'Plastic Blac':black,'Matt Black.001':black,'Metal - Blac':black,'Black light':gloss,
   'Shock absobe':steel,'Chrome':chrome,'Metal - Chro':chrome,'Silver.002':alloy,'Metal.001':steel,'Rough Chrome.001':alloy,
   'Glass':lens,'Glass Light':glass,'Clear Glass':lens,'Clear Glass.':lens,'Mirror Glass.001':mirror,'Red Light.001':red,'Red Chrome.001':red,'matt trans.001':amber,
   'Tire.002':tyre,'Tire.003':tyre,'Brake Disc':steel,'Brake Hub':steel,'Material.002':steel,'Logo':capbadge,'LR Logo':badge,'side logo.001':sidebadge,'Material.001':gloss,'Material.003':black,'Plastic.001':black,'':black};
  const WHEELS=['Circle007','Circle002','Circle012','Circle000','Circle005'];
  const ROOFY=225, drop=[], v=new THREE.Vector3();
  m.traverse(o=>{ if(!o.isMesh) return;
    if(o.name==='Plane025'){drop.push(o);return;}
    let src=[].concat(o.material), g=o.geometry;
    let mats=src.map(x=>{ if(diag&&diag.includes(x.name)) return M({color:0xff0000});
      if(WHEELS.includes(o.name)&&x.name==='Black') return wheel; return map[x.name]||black;});
    if(!Array.isArray(o.material)){ if(mats[0]===DROP) drop.push(o); else o.material=mats[0]; return; }
    // rebuild groups: drop DROP groups, split Main Black into roof (high) and trim (low)
    const pos=g.attributes.position, idx=g.index, groups=[], newMats=[];
    const keep=[];
    g.groups.forEach(gr=>{ const mt=mats[gr.materialIndex]; if(mt===DROP) return;
      if(src[gr.materialIndex].name==='Main Black'){
        const hi=[],lo=[];
        for(let t=gr.start;t<gr.start+gr.count;t+=3){ let y=0; for(let k=0;k<3;k++){ const i=idx?idx.getX(t+k):t+k; v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld); y+=v.y/3; } (y>ROOFY?hi:lo).push(t); }
        keep.push([lo,black],[hi,roof]);
      } else { const a=[]; for(let t=gr.start;t<gr.start+gr.count;t+=3)a.push(t); keep.push([a,mt]); }
    });
    // write a new index
    const out=[]; let start=0; const mlist=[];
    keep.forEach(([tris,mt])=>{ if(!tris.length) return; let mi=mlist.indexOf(mt); if(mi<0){mi=mlist.length;mlist.push(mt);}
      tris.forEach(t=>{for(let k=0;k<3;k++) out.push(idx?idx.getX(t+k):t+k);}); groups.push({start,count:tris.length*3,materialIndex:mi}); start+=tris.length*3; });
    g.setIndex(out); g.clearGroups(); groups.forEach(gr=>g.addGroup(gr.start,gr.count,gr.materialIndex)); o.material=mlist;
  });
  drop.forEach(o=>o.parent.remove(o));
};
// bake: metres, front toward +x, centred on x/z, wheels on y=0
window.bake=function(m){
  const root=new THREE.Group(); root.name='Defender90'; const inner=new THREE.Group(); inner.add(m); root.add(inner);
  inner.rotation.y=Math.PI/2; inner.scale.setScalar(3.95/521.4); root.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(root), c=b.getCenter(new THREE.Vector3());
  inner.position.set(-c.x,-b.min.y,-c.z); root.updateMatrixWorld(true);
  return root;
};
window.exportGLB=function(root){ return new Promise(res=>new THREE.GLTFExporter().parse(root,ab=>{ let s='',u=new Uint8Array(ab); for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); res(btoa(s)); },e=>res('ERR'+e),{binary:true})); };
