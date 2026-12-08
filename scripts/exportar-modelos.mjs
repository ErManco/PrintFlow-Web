import { mkdir, writeFile } from "node:fs/promises";
import { playeraMesh } from "../src/components/playeraMesh.js";

const output = new URL("../modelos/", import.meta.url);
await mkdir(output, { recursive: true });

for (const corte of ["manga-corta", "sin-mangas"]) {
  const source = playeraMesh(corte);
  const vertexMap = new Map();
  const attributes = [];
  const groups = new Map();
  const min = [Infinity, Infinity, Infinity];
  const max = min.map(() => -Infinity);

  for (let offset = 0; offset < source.length; offset += 27) {
    const material = source[offset + 6];
    if (!groups.has(material)) groups.set(material, []);
    const triangle = [];
    for (let corner = 0; corner < 3; corner++) {
      const i = offset + corner * 9;
      const entry = [...source.subarray(i, i + 6), source[i + 7], source[i + 8]];
      const key = entry.join(",");
      if (!vertexMap.has(key)) {
        vertexMap.set(key, attributes.length / 8);
        attributes.push(...entry);
        for (let axis = 0; axis < 3; axis++) {
          min[axis] = Math.min(min[axis], entry[axis]);
          max[axis] = Math.max(max[axis], entry[axis]);
        }
      }
      triangle.push(vertexMap.get(key));
    }
    const [a, b, c] = triangle.map(index => attributes.slice(index * 8, index * 8 + 6));
    const ab = b.map((value, axis) => value - a[axis]);
    const ac = c.map((value, axis) => value - a[axis]);
    const dot = (ab[1] * ac[2] - ab[2] * ac[1]) * a[3] + (ab[2] * ac[0] - ab[0] * ac[2]) * a[4]
      + (ab[0] * ac[1] - ab[1] * ac[0]) * a[5];
    if (dot < 0) [triangle[1], triangle[2]] = [triangle[2], triangle[1]];
    groups.get(material).push(...triangle);
  }

  const geometry = Buffer.from(new Float32Array(attributes).buffer);
  const bufferViews = [{ buffer: 0, byteOffset: 0, byteLength: geometry.length, byteStride: 32, target: 34962 }];
  const accessors = [
    { bufferView: 0, byteOffset: 0, componentType: 5126, count: vertexMap.size, type: "VEC3", min, max },
    { bufferView: 0, byteOffset: 12, componentType: 5126, count: vertexMap.size, type: "VEC3" },
    { bufferView: 0, byteOffset: 24, componentType: 5126, count: vertexMap.size, type: "VEC2" },
  ];
  const blocks = [geometry];
  const primitives = [];
  let byteOffset = geometry.length;

  for (const [material, indices] of groups) {
    const indexBuffer = Buffer.from(new Uint32Array(indices).buffer);
    bufferViews.push({ buffer: 0, byteOffset, byteLength: indexBuffer.length, target: 34963 });
    accessors.push({ bufferView: bufferViews.length - 1, componentType: 5125, count: indices.length, type: "SCALAR" });
    primitives.push({ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: accessors.length - 1, material });
    blocks.push(indexBuffer);
    byteOffset += indexBuffer.length;
  }

  const materials = ["Cuerpo", "Manga izquierda", "Ribetes", "Interior", "Manga derecha"].map((name, i) => ({
    name, doubleSided: true,
    pbrMetallicRoughness: { baseColorFactor: i === 3 ? [.22, .19, .27, 1] : [.63, .53, .87, 1], metallicFactor: 0, roughnessFactor: .87 },
  }));
  const gltf = {
    asset: { version: "2.0", generator: "PrintFlow" }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ name: corte, mesh: 0 }], meshes: [{ primitives }], materials,
    buffers: [{ byteLength: byteOffset }], bufferViews, accessors,
  };
  const json = Buffer.from(JSON.stringify(gltf));
  const padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20);
  json.copy(padded);
  const header = Buffer.alloc(20);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + padded.length + byteOffset, 8);
  header.writeUInt32LE(padded.length, 12);
  header.write("JSON", 16);
  const bin = Buffer.alloc(8);
  bin.writeUInt32LE(byteOffset, 0);
  bin.write("BIN\0", 4);
  await writeFile(new URL(`printflow-${corte}.glb`, output), Buffer.concat([header, padded, bin, ...blocks]));
}
