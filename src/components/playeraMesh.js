const segmentos = 72;
const filas = 64;
const vuelta = Math.PI * 2;
const exterior = 0;
const manga = 1;
const ribete = 2;
const interior = 3;

const perfilCuerpo = [
  [1.38, .235, .179], [1.31, .35, .198], [1.24, .52, .254], [1.10, .568, .284],
  [.87, .554, .297], [.66, .504, .279], [.45, .482, .253], [.23, .484, .253],
  [0, .502, .258], [-.22, .523, .266], [-.42, .537, .274],
];
const sisas = [-1, 1].map(lado => ({
  lado, primera: lado === 1 ? 11 : 47, ultima: lado === 1 ? 25 : 61, arriba: 9, abajo: 25,
}));

function perfil(v) {
  const t = Math.max(0, Math.min(1, v)) * (perfilCuerpo.length - 1);
  const i = Math.min(Math.floor(t), perfilCuerpo.length - 2);
  const f = t - i;
  return perfilCuerpo[i].map((a, eje) => {
    const b = perfilCuerpo[i + 1][eje];
    const m = (b - perfilCuerpo[Math.max(0, i - 1)][eje]) * .5;
    const n = (perfilCuerpo[Math.min(perfilCuerpo.length - 1, i + 2)][eje] - a) * .5;
    return a + f * (m + f * (3 * (b - a) - 2 * m - n + f * (2 * (a - b) + m + n)));
  });
}

function puntoCuerpo(u, v, forro = false) {
  const a = u * vuelta;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const [y, ancho, fondo] = perfil(v);
  const cuello = (Math.max(0, cos) * .142 + Math.max(0, -cos) * .022) * Math.max(0, 1 - 3.4 * v) ** 2;
  const onda = Math.sin(7 * a - 6 * v) * .015 * v + Math.sin(12 * a + 10 * v) * .007 * v;
  const axila = Math.sin(3.3 * a + 18 * v) * .019 * Math.exp(-((v - .49) ** 2) / .022) * Math.abs(sin) ** 4;
  const espesor = forro ? .012 : 0;
  return [
    sin * (ancho + onda + axila - espesor),
    y - cuello + Math.sin(4 * a + .3) * .035 * v ** 4,
    cos * (fondo + onda + axila - espesor),
  ];
}

function interpolar(a, b, peso) {
  return a.map((valor, i) => valor + (b[i] - valor) * peso);
}

function perimetro({ primera, ultima, arriba, abajo }) {
  const puntos = [];
  for (let i = primera; i < ultima; i++) puntos.push([i, arriba]);
  for (let j = arriba; j < abajo; j++) puntos.push([ultima, j]);
  for (let i = ultima; i > primera; i--) puntos.push([i, abajo]);
  for (let j = abajo; j > arriba; j--) puntos.push([primera, j]);
  return puntos;
}

const mallas = new Map();
export function playeraMesh(corte = "manga-corta") {
  if (mallas.has(corte)) return mallas.get(corte);
  const vertices = [];
  const sinMangas = corte === "sin-mangas";

  function cuerpo(u, v, forro = false) {
    if (!sinMangas) return puntoCuerpo(u, v, forro);
    let angulo = u;
    let altura = v;
    for (const { primera, ultima, arriba, abajo } of sisas) {
      const ancho = (ultima - primera) / 2;
      const alto = (abajo - arriba) / 2;
      const a = (u * segmentos - (primera + ultima) / 2) / ancho;
      const b = (v * filas - (arriba + abajo) / 2) / alto;
      const peso = Math.max(0, Math.min(1, (1.72 - Math.max(Math.abs(a), Math.abs(b))) / .72));
      angulo += a * (Math.sqrt(1 - .44 * Math.min(1, b ** 2)) - 1) * peso * ancho / segmentos;
      altura += b * (Math.sqrt(1 - .44 * Math.min(1, a ** 2)) - 1) * peso * alto / filas;
    }
    const p = puntoCuerpo(angulo, altura, forro);
    p[0] *= 1 - .18 * Math.exp(-((v - .19) ** 2) / .025);
    return p;
  }

  function superficie(punto, columnas, renglones, material, invertir = false, omitir = () => false) {
    function vertice(u, v) {
      const p = punto(u, v);
      const izquierda = punto(u - .0002, v);
      const arriba = punto(u, Math.max(0, v - .0002));
      const du = punto(u + .0002, v).map((n, i) => n - izquierda[i]);
      const dv = punto(u, Math.min(1, v + .0002)).map((n, i) => n - arriba[i]);
      const normal = [
        dv[1] * du[2] - dv[2] * du[1],
        dv[2] * du[0] - dv[0] * du[2],
        dv[0] * du[1] - dv[1] * du[0],
      ];
      const largo = (Math.hypot(...normal) || 1) * (invertir ? -1 : 1);
      return [...p, ...normal.map(n => n / largo), material, u, v];
    }
    let superior = Array.from({ length: columnas + 1 }, (_, i) => vertice(i / columnas, 0));
    for (let j = 0; j < renglones; j++) {
      const inferior = superior.map((_, i) => vertice(i / columnas, (j + 1) / renglones));
      for (let i = 0; i < columnas; i++) {
        if (omitir(i, j)) continue;
        vertices.push(...superior[i], ...inferior[i], ...superior[i + 1], ...superior[i + 1], ...inferior[i], ...inferior[i + 1]);
      }
      superior = inferior;
    }
  }

  const huecoManga = (i, j) => sisas.some(sisa =>
    i >= sisa.primera && i < sisa.ultima && j >= sisa.arriba && j < sisa.abajo
  );
  superficie(cuerpo, segmentos, filas, exterior, false, huecoManga);
  superficie((u, v) => cuerpo(u, v, true), segmentos, filas, interior, true, huecoManga);
  for (const borde of [0, 1]) {
    superficie((u, v) => interpolar(cuerpo(u, borde), cuerpo(u, borde, true), v),
      segmentos, 1, ribete, borde === 0);
  }

  for (const sisa of sisas) {
    const contorno = perimetro(sisa);
    const columnas = contorno.length;

    function mangaPunto(u, v, forro = false) {
      const indice = ((u % 1 + 1) % 1) * columnas;
      const anterior = Math.floor(indice);
      const [i, j] = interpolar(contorno[anterior], contorno[(anterior + 1) % columnas], indice - anterior);
      const inicio = cuerpo(i / segmentos, j / filas, forro);
      const arriba = 1 - 2 * (j - sisa.arriba) / (sisa.abajo - sisa.arriba);
      const delante = -sisa.lado * (2 * (i - sisa.primera) / (sisa.ultima - sisa.primera) - 1);
      const radio = .169 + .008 * Math.cos(u * vuelta * 4 + .42) - (forro ? .011 : 0);
      const a = Math.atan2(delante, arriba);
      const punta = [
        sisa.lado * (.818 + .87 * Math.cos(a) * radio),
        .66 + .49 * Math.cos(a) * radio,
        Math.sin(a) * radio * .94,
      ];
      const salida = interpolar(inicio, punta, v);
      const pliegue = Math.sin(a * 3 + 6 * v) * Math.sin(Math.PI * v) * .018;
      salida[0] += sisa.lado * (.047 * Math.sin(Math.PI * v) + pliegue * Math.cos(a));
      salida[2] += pliegue * Math.sin(a);
      return salida;
    }
    const materialManga = sisa.lado === 1 ? manga : 4;
    if (sinMangas) {
      superficie((u, v) => interpolar(mangaPunto(u, 0), mangaPunto(u, 0, true), v), columnas, 1, ribete);
      continue;
    }
    superficie(mangaPunto, columnas, 32, materialManga);
    superficie((u, v) => mangaPunto(u, v, true), columnas, 32, interior, true);
    superficie((u, v) => interpolar(mangaPunto(u, 1), mangaPunto(u, 1, true), v),
      columnas, 1, ribete, sisa.lado === -1);
  }
  const malla = new Float32Array(vertices);
  mallas.set(corte, malla);
  return malla;
}
