// Zips dist/index.html into be-the-hill.zip with index.html at the top level, as game portals expect.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
const root = new URL('..', import.meta.url), data = readFileSync(new URL('dist/index.html', root)), name = Buffer.from('index.html'), z = deflateRawSync(data, { level: 9 }), crc = crc32(data);
const head = (sig, central) => { const b = Buffer.alloc(central ? 46 : 30); let o = b.writeUInt32LE(sig, 0); if (central) o = b.writeUInt16LE(20, o); o = b.writeUInt16LE(20, o); o = b.writeUInt16LE(0, o); o = b.writeUInt16LE(8, o); o = b.writeUInt16LE(0, o); o = b.writeUInt16LE(0x5d99, o); o = b.writeUInt32LE(crc, o); o = b.writeUInt32LE(z.length, o); o = b.writeUInt32LE(data.length, o); b.writeUInt16LE(name.length, o); return b; };
const local = Buffer.concat([head(0x04034b50, false), name, z]), central = Buffer.concat([head(0x02014b50, true), name]), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(central.length, 12); end.writeUInt32LE(local.length, 16);
writeFileSync(new URL('be-the-hill.zip', root), Buffer.concat([local, central, end])); console.log(`be-the-hill.zip: ${((local.length + central.length + 22) / 1024).toFixed(0)} KB`);
