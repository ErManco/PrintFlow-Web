import url from "../assets/oversized-t-shirt.glb?url";

export const corteOversize = "oversize";
const limiteManga = lado => ([x, y]) => lado * x + .22 * y - .59;
const vuelta = Math.PI * 2;
const rango = n => Math.max(0, Math.min(1, n));
const circular = rad => ((rad / vuelta) % 1 + 1) % 1;

// Separa las superficies de impresión conservando los UV originales de la tela.
function recortar(poligono, distancia) {
  const resultado = [];
  for (let i = 0; i < poligono.length; i++) {
    const a = poligono[i];
    const b = poligono[(i + 1) % poligono.length];
    const da = distancia(a);
    const db = distancia(b);
    if (da >= 0) resultado.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const peso = da / (da - db);
      resultado.push(a.map((valor, k) => valor + (b[k] - valor) * peso));
    }
  }
  return resultado;
}

function generarImpresion(posiciones, normales, uv, indices) {
  const salida = [];
  const izquierda = limiteManga(1);
  const derecha = limiteManga(-1);
  function agregar(poligono, material) {
    const estampado = poligono.map(([x, y, z]) => {
      if (material === 0) {
        const profundidad = z + .012;
        const lateral = rango((Math.abs(x) - .24) / .25);
        // En pecho y espalda se usa una proyección casi plana; en los costados se cierra el contorno.
        const base = profundidad >= 0 ? 0 : Math.PI;
        const arco = Math.asin(Math.max(-1, Math.min(1, x / .58)));
        const plano = base + (profundidad >= 0 ? arco : -arco);
        const curva = Math.atan2(x * .62, profundidad);
        const diferencia = Math.atan2(Math.sin(curva - plano), Math.cos(curva - plano));
        return [circular(plano + diferencia * lateral), rango((.945 - y) / 1.89)];
      }
      const dx = Math.abs(x) - .46;
      const dy = y - .69;
      return [circular(Math.atan2(z + .04, dx * .91 + dy * .415)), rango((dx * .415 - dy * .91) / 1.01)];
    });
    const valoresU = estampado.map(([u]) => u);
    const cruzaBorde = Math.max(...valoresU) - Math.min(...valoresU) > .5;
    function agregarVertice(i) {
      const [x, y, z, nx, ny, nz, s, t] = poligono[i];
      const [u, v] = estampado[i];
      const largoNormal = Math.hypot(nx, ny, nz) || 1;
      salida.push(x, y * .96 + .46, z, nx / largoNormal, ny / largoNormal, nz / largoNormal,
        material, cruzaBorde && u < .5 ? u + 1 : u, v, s, t);
    }
    for (let i = 1; i < poligono.length - 1; i++) {
      agregarVertice(0);
      agregarVertice(i);
      agregarVertice(i + 1);
    }
  }
  function vertice(i) {
    return [posiciones[i * 3], posiciones[i * 3 + 1], posiciones[i * 3 + 2],
      normales[i * 3], normales[i * 3 + 1], normales[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]];
  }
  for (let i = 0; i < indices.length; i += 3) {
    const triangulo = [vertice(indices[i]), vertice(indices[i + 1]), vertice(indices[i + 2])];
    agregar(recortar(recortar(triangulo, p => -izquierda(p)), p => -derecha(p)), 0);
    agregar(recortar(triangulo, izquierda), 1);
    agregar(recortar(triangulo, derecha), 4);
  }
  return new Float32Array(salida);
}

async function leerModelo() {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error("No se pudo descargar la playera 3D");
  const archivo = await respuesta.arrayBuffer();
  const cabecera = new DataView(archivo);
  if (cabecera.getUint32(0, true) !== 0x46546c67 || cabecera.getUint32(4, true) !== 2) {
    throw new Error("La playera no es un GLB 2.0");
  }
  const longitudJson = cabecera.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(archivo, 20, longitudJson)));
  const inicioBin = 28 + longitudJson;
  const { attributes, indices, material } = gltf.meshes[0].primitives[0];
  const leer = (i, tipo, componentes) => {
    const acceso = gltf.accessors[i];
    const vista = gltf.bufferViews[acceso.bufferView];
    return new tipo(archivo, inicioBin + (vista.byteOffset || 0) + (acceso.byteOffset || 0), acceso.count * componentes);
  };
  const vertices = generarImpresion(leer(attributes.POSITION, Float32Array, 3), leer(attributes.NORMAL, Float32Array, 3),
    leer(attributes.TEXCOORD_0, Float32Array, 2), leer(indices, Uint32Array, 1));
  const texturaId = gltf.materials[material].pbrMetallicRoughness.baseColorTexture.index;
  const imagen = gltf.images[gltf.textures[texturaId].source];
  const vista = gltf.bufferViews[imagen.bufferView];
  const blob = new Blob([new Uint8Array(archivo, inicioBin + (vista.byteOffset || 0), vista.byteLength)], { type: imagen.mimeType });
  const objeto = URL.createObjectURL(blob);
  try {
    const tela = new Image();
    tela.src = objeto;
    await tela.decode();
    return { vertices, tela };
  } finally {
    URL.revokeObjectURL(objeto);
  }
}

let carga;
export function cargarOversize() {
  carga ??= leerModelo().catch(error => {
    carga = undefined;
    throw error;
  });
  return carga;
}
