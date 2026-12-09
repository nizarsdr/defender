import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, textureCompress, reorder, quantize, weld, simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const [,, inp, out] = process.argv;
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp);
const root = doc.getRoot();
const drop = new Set(['Ground', "Don't Touch", 'Sticker', 'Sticker.001', 'Sticker.002']);
for (const n of root.listNodes()) if (drop.has(n.getName())) n.dispose();
for (const m of root.listMaterials()){
  const nm = m.getName();
  if (nm === 'Material.001'){ m.setBaseColorTexture(null).setNormalTexture(null).setMetallicRoughnessTexture(null).setBaseColorFactor([0.03,0.03,0.03,1]).setMetallicFactor(0.6).setRoughnessFactor(0.35); }
  if (nm === 'Tire'){ m.setNormalTexture(null); }
}
/* the roof cage is very dense: thin it out */
for (const mesh of root.listMeshes()){
  const tris = mesh.listPrimitives().reduce((a,p)=>a+(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3,0);
  if (tris > 60000){ for (const p of mesh.listPrimitives()) simplifyPrimitive(doc, p, { simplifier: MeshoptSimplifier, ratio: 0.2, error: 0.0005 }); console.log('simplified', mesh.getName(), Math.round(tris)); }
}
await doc.transform(prune(), dedup(), weld({ tolerance: 0.00005 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }),
  reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, doc);
