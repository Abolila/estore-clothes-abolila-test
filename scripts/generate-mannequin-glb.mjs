/**
 * Generate a local demo mannequin GLB (no third-party mesh, no network).
 * Original geometry for AboLila look preview. Run: node scripts/generate-mannequin-glb.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outPath = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "models", "mannequin.glb");

function pad4(n) {
  return (n + 3) & ~3;
}

function uvSphere(cx, cy, cz, r, segU = 16, segV = 12) {
  const positions = [];
  const normals = [];
  const indices = [];
  for (let v = 0; v <= segV; v++) {
    const phi = (v / segV) * Math.PI;
    const sy = Math.cos(phi);
    const sr = Math.sin(phi);
    for (let u = 0; u <= segU; u++) {
      const theta = (u / segU) * Math.PI * 2;
      const nx = sr * Math.cos(theta);
      const nz = sr * Math.sin(theta);
      positions.push(cx + nx * r, cy + sy * r, cz + nz * r);
      normals.push(nx, sy, nz);
    }
  }
  const stride = segU + 1;
  for (let v = 0; v < segV; v++) {
    for (let u = 0; u < segU; u++) {
      const a = v * stride + u;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { positions, normals, indices };
}

function cylinder(cx, cy, cz, rTop, rBot, height, segs = 16) {
  const positions = [];
  const normals = [];
  const indices = [];
  const y0 = cy - height / 2;
  const y1 = cy + height / 2;
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    positions.push(cx + c * rBot, y0, cz + s * rBot);
    normals.push(c, 0, s);
    positions.push(cx + c * rTop, y1, cz + s * rTop);
    normals.push(c, 0, s);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  return { positions, normals, indices };
}

function merge(parts) {
  const positions = [];
  const normals = [];
  const indices = [];
  let base = 0;
  for (const p of parts) {
    positions.push(...p.positions);
    normals.push(...p.normals);
    for (const i of p.indices) indices.push(i + base);
    base += p.positions.length / 3;
  }
  return { positions, normals, indices };
}

const mesh = merge([
  uvSphere(0, 1.62, 0, 0.13),
  cylinder(0, 1.46, 0, 0.05, 0.06, 0.12, 12),
  cylinder(0, 1.18, 0, 0.2, 0.18, 0.42, 18),
  cylinder(0, 0.9, 0, 0.16, 0.17, 0.16, 16),
  cylinder(-0.26, 1.16, 0, 0.045, 0.05, 0.38, 10),
  cylinder(0.26, 1.16, 0, 0.045, 0.05, 0.38, 10),
  cylinder(-0.28, 0.82, 0, 0.04, 0.045, 0.32, 10),
  cylinder(0.28, 0.82, 0, 0.04, 0.045, 0.32, 10),
  cylinder(-0.08, 0.52, 0, 0.07, 0.08, 0.52, 12),
  cylinder(0.08, 0.52, 0, 0.07, 0.08, 0.52, 12),
  cylinder(-0.08, 0.18, 0, 0.055, 0.06, 0.22, 12),
  cylinder(0.08, 0.18, 0, 0.055, 0.06, 0.22, 12),
  cylinder(-0.08, 0.04, 0.04, 0.05, 0.07, 0.08, 10),
  cylinder(0.08, 0.04, 0.04, 0.05, 0.07, 0.08, 10),
]);

const pos = Float32Array.from(mesh.positions);
const nrm = Float32Array.from(mesh.normals);
const idx = Uint16Array.from(mesh.indices);

let minX = Infinity, minY = Infinity, minZ = Infinity;
let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
for (let i = 0; i < pos.length; i += 3) {
  minX = Math.min(minX, pos[i]); maxX = Math.max(maxX, pos[i]);
  minY = Math.min(minY, pos[i + 1]); maxY = Math.max(maxY, pos[i + 1]);
  minZ = Math.min(minZ, pos[i + 2]); maxZ = Math.max(maxZ, pos[i + 2]);
}

const bin = Buffer.concat([
  Buffer.from(pos.buffer),
  Buffer.from(nrm.buffer),
  Buffer.from(idx.buffer),
]);

const json = {
  asset: { version: "2.0", generator: "abolila-mannequin-local" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0, name: "Mannequin" }],
  meshes: [
    {
      name: "Mannequin",
      primitives: [
        {
          attributes: { POSITION: 0, NORMAL: 1 },
          indices: 2,
          material: 0,
        },
      ],
    },
  ],
  materials: [
    {
      name: "Clay",
      pbrMetallicRoughness: {
        baseColorFactor: [0.72, 0.72, 0.72, 1],
        metallicFactor: 0,
        roughnessFactor: 0.85,
      },
    },
  ],
  accessors: [
    {
      bufferView: 0,
      componentType: 5126,
      count: pos.length / 3,
      type: "VEC3",
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    },
    {
      bufferView: 1,
      componentType: 5126,
      count: nrm.length / 3,
      type: "VEC3",
    },
    {
      bufferView: 2,
      componentType: 5123,
      count: idx.length,
      type: "SCALAR",
    },
  ],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: pos.byteLength, target: 34962 },
    { buffer: 0, byteOffset: pos.byteLength, byteLength: nrm.byteLength, target: 34962 },
    {
      buffer: 0,
      byteOffset: pos.byteLength + nrm.byteLength,
      byteLength: idx.byteLength,
      target: 34963,
    },
  ],
  buffers: [{ byteLength: bin.length }],
};

function encodeGlb(gltf, binBuf) {
  const jsonStr = JSON.stringify(gltf);
  const jsonBuf = Buffer.from(jsonStr);
  const jsonPad = pad4(jsonBuf.length) - jsonBuf.length;
  const jsonChunk = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  const binPad = pad4(binBuf.length) - binBuf.length;
  const binChunk = Buffer.concat([binBuf, Buffer.alloc(binPad, 0)]);
  const total = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);
  const jsonHead = Buffer.alloc(8);
  jsonHead.writeUInt32LE(jsonChunk.length, 0);
  jsonHead.writeUInt32LE(0x4e4f534a, 4);
  const binHead = Buffer.alloc(8);
  binHead.writeUInt32LE(binChunk.length, 0);
  binHead.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jsonHead, jsonChunk, binHead, binChunk]);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, encodeGlb(json, bin));
writeFileSync(
  join(dirname(outPath), "LICENSE.txt"),
  "AboLila demo mannequin mesh.\nGenerated in-repo by scripts/generate-mannequin-glb.mjs.\nOriginal geometry; no third-party scan. Same license as the store repository.\n",
);
console.log("wrote", outPath, "bytes", bin.length);
