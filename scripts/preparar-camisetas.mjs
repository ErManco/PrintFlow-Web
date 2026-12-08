import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const carpeta = process.argv[2];
if (!carpeta) throw new Error("Indica la carpeta que contiene los tres GLB originales.");
const fuentes = ["camiseta_obj_0", "camiseta_obj_1", "camiseta_OBJ"];
const salida = new URL("../src/assets/", import.meta.url);
const leer = async nombre => {
  const file = await readFile(resolve(carpeta, nombre + ".glb"));
  const longitud = file.readUInt32LE(12);
  return { gltf: JSON.parse(file.subarray(20, 20 + longitud)), bin: file.subarray(28 + longitud) };
};
const [base, contraste, alterna] = await Promise.all(fuentes.map(leer));
if (!base.bin.equals(contraste.bin)) throw new Error("Los dos acabados ya no comparten una malla idéntica.");

function atributos({ gltf, bin }, id, componentes) {
  const a = gltf.accessors[id];
  const vista = gltf.bufferViews[a.bufferView];
  const tipo = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
  return new tipo(bin.buffer, bin.byteOffset + vista.byteOffset + (a.byteOffset || 0), a.count * componentes);
}

async function optimizar(fuente, nombre) {
  // Las otras primitivas son capas de acabados casi coincidentes con la tela.
  // Al simplificarlas por separado parpadean sobre el cuerpo y el cuello.
  const primitivas = fuente.gltf.meshes[0].primitives.filter(p => p.material < 2);
  const limites = primitivas.map(p => fuente.gltf.accessors[p.attributes.POSITION]);
  const minimo = [0, 1, 2].map(eje => Math.min(...limites.map(a => a.min[eje])));
  const maximo = [0, 1, 2].map(eje => Math.max(...limites.map(a => a.max[eje])));
  const origen = minimo.map((valor, eje) => (valor + maximo[eje]) / 2);
  const escala = 1.89 / (maximo[2] - minimo[2]);
  const bloques = [];
  const bufferViews = [];
  const accessors = [];
  let longitud = 0;
  let triangulos = 0;

  function accesor(datos, count, type, target, minimo, maximo) {
    const bloque = Buffer.from(datos.buffer);
    bufferViews.push({ buffer: 0, byteOffset: longitud, byteLength: bloque.length, target });
    accessors.push({ bufferView: bufferViews.length - 1, count, type, componentType: datos instanceof Float32Array ? 5126 : 5125,
      ...(minimo ? { min: minimo, max: maximo } : {}),
    });
    bloques.push(bloque);
    longitud += bloque.length;
    return accessors.length - 1;
  }

  const salidaPrimitivas = primitivas.map(p => {
    const posiciones = atributos(fuente, p.attributes.POSITION, 3);
    const normales = atributos(fuente, p.attributes.NORMAL, 3);
    const indices = atributos(fuente, p.indices, 1);
    const celdas = new Map();
    const puntos = [];
    const remplazo = new Uint32Array(posiciones.length / 3);
    const detalle = p.material === 0 ? .022 : .018;
    for (let i = 0; i < posiciones.length; i += 3) {
      // Aplica la rotación de la escena original (90° sobre X).
      const x = (posiciones[i] - origen[0]) * escala;
      const y = (origen[2] - posiciones[i + 2]) * escala;
      const z = (posiciones[i + 1] - origen[1]) * escala;
      const nx = normales[i];
      const ny = -normales[i + 2];
      const nz = normales[i + 1];
      const clave = [Math.round(x / detalle), Math.round(y / detalle), Math.round(z / detalle)].join(",");
      let grupos = celdas.get(clave);
      if (!grupos) celdas.set(clave, grupos = []);
      // El forro y el exterior quedan en celdas separadas aunque estén muy cerca.
      let indice = grupos.find(id => {
        const [, , , a, b, c] = puntos[id];
        return a * nx + b * ny + c * nz >= Math.hypot(a, b, c) * .64;
      });
      if (indice === undefined) {
        indice = puntos.length;
        grupos.push(indice);
        puntos.push([0, 0, 0, 0, 0, 0, 0]);
      }
      const punto = puntos[indice];
      punto[0] += x; punto[1] += y; punto[2] += z;
      punto[3] += nx; punto[4] += ny; punto[5] += nz; punto[6]++;
      remplazo[i / 3] = indice;
    }
    const caras = [];
    const vistas = new Set();
    for (let i = 0; i < indices.length; i += 3) {
      const a = remplazo[indices[i]], b = remplazo[indices[i + 1]], c = remplazo[indices[i + 2]];
      if (a === b || b === c || a === c) continue;
      const clave = [a, b, c].sort((p, q) => p - q).join(",");
      if (vistas.has(clave)) continue;
      vistas.add(clave);
      caras.push(a, b, c);
    }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    const pos = new Float32Array(puntos.length * 3);
    const normal = new Float32Array(pos.length);
    puntos.forEach(([x, y, z, nx, ny, nz, cuenta], i) => {
      const n = Math.hypot(nx, ny, nz) || 1;
      pos.set([x / cuenta, y / cuenta, z / cuenta], i * 3);
      normal.set([nx / n, ny / n, nz / n], i * 3);
      for (let eje = 0; eje < 3; eje++) {
        min[eje] = Math.min(min[eje], pos[i * 3 + eje]);
        max[eje] = Math.max(max[eje], pos[i * 3 + eje]);
      }
    });
    triangulos += caras.length / 3;
    return { material: p.material, attributes: {
      POSITION: accesor(pos, puntos.length, "VEC3", 34962, min, max),
      NORMAL: accesor(normal, puntos.length, "VEC3", 34962),
    }, indices: accesor(new Uint32Array(caras), caras.length, "SCALAR", 34963) };
  });
  const gltf = {
    asset: { version: "2.0", generator: "PrintFlow · versión para navegador" },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: nombre }],
    meshes: [{ primitives: salidaPrimitivas }], materials: fuente.gltf.materials.map(({ name, doubleSided, pbrMetallicRoughness }) =>
      ({ name, doubleSided, pbrMetallicRoughness })),
    buffers: [{ byteLength: longitud }], bufferViews, accessors,
  };
  const json = Buffer.from(JSON.stringify(gltf));
  const relleno = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32);
  json.copy(relleno);
  const cabecera = Buffer.alloc(20);
  cabecera.write("glTF");
  cabecera.writeUInt32LE(2, 4);
  cabecera.writeUInt32LE(28 + relleno.length + longitud, 8);
  cabecera.writeUInt32LE(relleno.length, 12);
  cabecera.write("JSON", 16);
  const bin = Buffer.alloc(8);
  bin.writeUInt32LE(longitud, 0);
  bin.write("BIN\0", 4);
  const resultado = Buffer.concat([cabecera, relleno, bin, ...bloques]);
  await writeFile(new URL(nombre + ".glb", salida), resultado);
  console.log(nombre, triangulos, "triángulos,", resultado.length, "bytes");
}

await optimizar(base, "camiseta-diseno-01");
await optimizar(alterna, "camiseta-diseno-02");
const valores = materiales => materiales.map(m => m.pbrMetallicRoughness?.baseColorFactor?.slice(0, 3) || [1, 1, 1]);
await writeFile(new URL("camiseta-acabados.json", salida), JSON.stringify({
  base: valores(base.gltf.materials),
  contraste: valores(contraste.gltf.materials),
  alterna: valores(alterna.gltf.materials),
}, null, 2) + "\n");
