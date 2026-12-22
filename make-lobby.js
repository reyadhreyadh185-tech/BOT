'use strict';

const fs = require('fs');
const path = require('path');

const SIZE_X = 63;
const SIZE_Y = 16;
const SIZE_Z = 63;
const CENTER_X = 31;
const CENTER_Z = 31;
const RADIUS = 30.5;
const BLOCK_VERSION = 18180876;

const paletteNames = [
  'minecraft:black_concrete',
  'minecraft:purple_concrete',
  'minecraft:magenta_concrete',
  'minecraft:purple_stained_glass',
  'minecraft:black_stained_glass',
  'minecraft:amethyst_block',
  'minecraft:sea_lantern',
  'minecraft:crying_obsidian',
  'minecraft:obsidian'
];

const paletteIndex = new Map(paletteNames.map((name, i) => [name, i]));
const TOTAL = SIZE_X * SIZE_Y * SIZE_Z;

const layer0 = new Int32Array(TOTAL);
const layer1 = new Int32Array(TOTAL);
layer0.fill(-1);
layer1.fill(-1);

function idx(x, y, z) {
  return x + z * SIZE_X + y * SIZE_X * SIZE_Z;
}

function inBounds(x, y, z) {
  return (
    x >= 0 && x < SIZE_X &&
    y >= 0 && y < SIZE_Y &&
    z >= 0 && z < SIZE_Z
  );
}

function setBlock(x, y, z, name) {
  if (!inBounds(x, y, z)) return;

  const i = idx(x, y, z);

  if (!name) {
    layer0[i] = -1;
    return;
  }

  const pi = paletteIndex.get(name);
  if (pi === undefined) {
    throw new Error('بلوك غير موجود في palette: ' + name);
  }

  layer0[i] = pi;
}

function dist(x, z) {
  return Math.hypot(x - CENTER_X, z - CENTER_Z);
}

function floorColor(d) {
  if (d > 29.2) return 'minecraft:purple_concrete';
  if (d > 27.4) return 'minecraft:black_concrete';
  if (d > 25.6) return 'minecraft:purple_concrete';
  if (d > 23.8) return 'minecraft:magenta_concrete';
  if (d > 22.0) return 'minecraft:black_concrete';
  if (d > 20.2) return 'minecraft:purple_concrete';
  if (d > 18.4) return 'minecraft:black_concrete';
  if (d > 16.6) return 'minecraft:magenta_concrete';
  if (d > 14.8) return 'minecraft:purple_concrete';
  if (d > 13.0) return 'minecraft:black_concrete';
  if (d > 11.2) return 'minecraft:purple_concrete';
  if (d > 9.4) return 'minecraft:magenta_concrete';
  if (d > 7.6) return 'minecraft:black_concrete';
  if (d > 5.8) return 'minecraft:purple_concrete';
  if (d > 4.0) return 'minecraft:black_concrete';
  return 'minecraft:amethyst_block';
}

function buildLobby() {
  for (let x = 0; x < SIZE_X; x++) {
    for (let z = 0; z < SIZE_Z; z++) {
      const d = dist(x, z);

      if (d > RADIUS) continue;

      setBlock(x, 0, z, 'minecraft:black_concrete');
      setBlock(x, 1, z, floorColor(d));

      if (d > 29.3) {
        setBlock(x, 2, z, 'minecraft:black_concrete');

        if ((x + z) % 2 === 0) {
          setBlock(x, 3, z, 'minecraft:purple_stained_glass');
        }
      }
    }
  }

  const lightRings = [
    { r: 26, count: 16 },
    { r: 18, count: 12 },
    { r: 10, count: 8 }
  ];

  for (const ring of lightRings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (Math.PI * 2 * i) / ring.count;
      const x = Math.round(CENTER_X + Math.cos(a) * ring.r);
      const z = Math.round(CENTER_Z + Math.sin(a) * ring.r);

      if (dist(x, z) <= RADIUS - 1) {
        setBlock(x, 1, z, 'minecraft:sea_lantern');
      }
    }
  }

  const npcCount = 12;

  for (let i = 0; i < npcCount; i++) {
    const a = (Math.PI * 2 * i) / npcCount;
    const cx = Math.round(CENTER_X + Math.cos(a) * 21);
    const cz = Math.round(CENTER_Z + Math.sin(a) * 21);

    if (dist(cx, cz) > RADIUS - 4) continue;

    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const bx = cx + ox;
        const bz = cz + oz;

        if (dist(bx, bz) > RADIUS - 1) continue;

        setBlock(
          bx,
          2,
          bz,
          ox === 0 && oz === 0
            ? 'minecraft:amethyst_block'
            : 'minecraft:black_concrete'
        );
      }
    }

    const px = Math.round(CENTER_X + Math.cos(a) * 23.5);
    const pz = Math.round(CENTER_Z + Math.sin(a) * 23.5);

    for (let y = 3; y <= 6; y++) {
      let block = 'minecraft:purple_concrete';

      if (y === 5) block = 'minecraft:purple_stained_glass';
      if (y === 6) block = 'minecraft:sea_lantern';

      setBlock(px, y, pz, block);
    }
  }

  for (let x = 0; x < SIZE_X; x++) {
    for (let z = 0; z < SIZE_Z; z++) {
      const d = dist(x, z);

      if (d <= 5) setBlock(x, 2, z, 'minecraft:black_concrete');
      if (d <= 4) setBlock(x, 3, z, 'minecraft:purple_concrete');
      if (d <= 3) setBlock(x, 4, z, 'minecraft:magenta_concrete');
    }
  }

  for (let y = 5; y <= 10; y++) {
    let block = 'minecraft:purple_stained_glass';
    if (y === 7 || y === 9) block = 'minecraft:black_concrete';
    if (y === 10) block = 'minecraft:sea_lantern';
    setBlock(CENTER_X, y, CENTER_Z, block);
  }

  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
    const x = Math.round(CENTER_X + Math.cos(a) * 7);
    const z = Math.round(CENTER_Z + Math.sin(a) * 7);

    for (let y = 2; y <= 5; y++) {
      setBlock(
        x,
        y,
        z,
        y === 5 ? 'minecraft:sea_lantern' : 'minecraft:crying_obsidian'
      );
    }
  }
}

function u16le(n) {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(n, 0);
  return b;
}

function i32le(n) {
  const b = Buffer.alloc(4);
  b.writeInt32LE(n | 0, 0);
  return b;
}

function str(s) {
  const b = Buffer.from(String(s), 'utf8');
  return Buffer.concat([u16le(b.length), b]);
}

function tag(type, name, payload) {
  return Buffer.concat([Buffer.from([type]), str(name), payload]);
}

function compoundPayload(fields) {
  return Buffer.concat([...fields, Buffer.from([0])]);
}

function tagCompound(name, fields) {
  return tag(10, name, compoundPayload(fields));
}

function tagInt(name, value) {
  return tag(3, name, i32le(value));
}

function tagString(name, value) {
  return tag(8, name, str(value));
}

function listPayload(elementType, elements) {
  return Buffer.concat([
    Buffer.from([elementType]),
    i32le(elements.length),
    ...elements
  ]);
}

function tagIntList(name, values) {
  return tag(9, name, listPayload(3, values.map(v => i32le(v))));
}

function tagListOfIntLists(name, arrays) {
  const elements = arrays.map(arr =>
    listPayload(3, Array.from(arr).map(v => i32le(v)))
  );

  return tag(9, name, listPayload(9, elements));
}

function tagCompoundList(name, compounds) {
  return tag(9, name, listPayload(10, compounds));
}

function tagEmptyCompoundList(name) {
  return tag(9, name, listPayload(10, []));
}

function buildNbt() {
  const blockPalette = paletteNames.map(name =>
    compoundPayload([
      tagString('name', name),
      tagCompound('states', []),
      tagInt('version', BLOCK_VERSION)
    ])
  );

  const defaultPalette = tagCompound('default', [
    tagCompoundList('block_palette', blockPalette),
    tagCompound('block_position_data', [])
  ]);

  const structure = tagCompound('structure', [
    tagListOfIntLists('block_indices', [layer0, layer1]),
    tagEmptyCompoundList('entities'),
    tagCompound('palette', [defaultPalette])
  ]);

  const rootFields = [
    tagInt('format_version', 1),
    tagIntList('size', [SIZE_X, SIZE_Y, SIZE_Z]),
    tagIntList('structure_world_origin', [0, 0, 0]),
    structure
  ];

  return tagCompound('', rootFields);
}

buildLobby();

let placed = 0;
for (let i = 0; i < TOTAL; i++) {
  if (layer0[i] !== -1) placed++;
}

const nbt = buildNbt();
const outFile = path.join(__dirname, 'lobby.mcstructure');

fs.writeFileSync(outFile, nbt);

console.log('تم توليد الملف:', outFile);
console.log('الحجم:', nbt.length, 'بايت');
console.log('عدد البلوكات الموضوعة:', placed);
