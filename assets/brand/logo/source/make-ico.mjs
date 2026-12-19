import fs from 'node:fs';
const [, , outPath, ...pngs] = process.argv;
const imgs = pngs.map((p) => fs.readFileSync(p));
const sizes = pngs.map((p) => Number(p.match(/(\d+)\.png$/)[1]));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(imgs.length, 4);
let offset = 6 + 16 * imgs.length; const entries = [];
imgs.forEach((buf, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(sizes[i] >= 256 ? 0 : sizes[i], 0); e.writeUInt8(sizes[i] >= 256 ? 0 : sizes[i], 1);
  e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(buf.length, 8); e.writeUInt32LE(offset, 12);
  entries.push(e); offset += buf.length;
});
fs.writeFileSync(outPath, Buffer.concat([header, ...entries, ...imgs]));
console.log('ico written', outPath, sizes.join(','));
