import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, reorder, quantize, weld, simplifyPrimitive, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const [,, inp, out, ratio='0.5'] = process.argv;
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp); const root = doc.getRoot();
await doc.transform(weld({ tolerance: 0.00002 }));
let total=0;
for (const mesh of root.listMeshes()){
  const tris = mesh.listPrimitives().reduce((a,p)=>a+p.getIndices().getCount()/3,0); total+=tris;
  if (tris > 20000) for (const p of mesh.listPrimitives()) simplifyPrimitive(doc, p, { simplifier: MeshoptSimplifier, ratio: +ratio, error: 0.0004 });
}
let after=0; for (const mesh of root.listMeshes()) after+=mesh.listPrimitives().reduce((a,p)=>a+p.getIndices().getCount()/3,0);
console.log('tris', Math.round(total), '->', Math.round(after));
await doc.transform(prune(), dedup(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 85 }),
  reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, doc);
