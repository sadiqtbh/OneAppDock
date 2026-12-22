const fs = require('fs');
const path = require('path');

const entries = [
  { tag: 'icp4', file: 'build/icons/16x16.png' },
  { tag: 'icp5', file: 'build/icons/32x32.png' },
  { tag: 'icp6', file: 'build/icons/64x64.png' },
  { tag: 'ic07', file: 'build/icons/128x128.png' },
  { tag: 'ic08', file: 'build/icons/256x256.png' },
  { tag: 'ic09', file: 'build/icons/512x512.png' },
  { tag: 'ic10', file: 'build/icons/1024x1024.png' }
];

const chunks = [];
let totalDataSize = 8;

for (const entry of entries) {
  const data = fs.readFileSync(path.join(__dirname, '..', entry.file));
  const tagBuf = Buffer.from(entry.tag, 'ascii');
  const sizeBuf = Buffer.alloc(4);
  const chunkLen = 8 + data.length;
  sizeBuf.writeUInt32BE(chunkLen, 0);
  chunks.push(tagBuf, sizeBuf, data);
  totalDataSize += chunkLen;
}

const header = Buffer.alloc(8);
header.write('icns', 0, 4, 'ascii');
header.writeUInt32BE(totalDataSize, 4);

const finalBuffer = Buffer.concat([header, ...chunks]);
fs.writeFileSync(path.join(__dirname, '..', 'build', 'icon.icns'), finalBuffer);
console.log('Created build/icon.icns, total size:', finalBuffer.length, 'bytes');
