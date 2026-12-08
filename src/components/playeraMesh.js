const segmentos = 80;
const filas = 68;
const vuelta = Math.PI * 2;
const exterior = 0;
const manga = 1;
const ribete = 2;
const interior = 3;

const perfilCuerpo = [
  [1.39, .237, .190], [1.34, .359, .223], [1.26, .532, .251], [1.14, .603, .273],
  [.94, .600, .293], [.71, .570, .285], [.48, .548, .260], [.25, .559, .237],
  [.01, .575, .228], [-.21, .582, .234], [-.42, .575, .246],
];
const sisas = [-1, 1].map(lado => ({
  lado, primera: lado === 1 ? 10 : 50, ultima: lado === 1 ? 30 : 70, arriba: 10, abajo: 27,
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
  const cuello = (Math.max(0, cos) ** 1.6 * .179 + Math.max(0, -cos) * .034) * Math.max(0, 1 - 3.9 * v) ** 2;
  const rib = forro ? 0 : .013 * Math.exp(-((v - .023) ** 2) / .00024);
  // Los pliegues nacen debajo de la sisa y cerca del ruedo; el pecho conserva una superficie amplia.
  const axila = Math.sin(18 * v + 3.6 * sin) * .040 * Math.exp(-((v - .49) ** 2) / .014) * Math.abs(sin) ** 4;
  const lateral = Math.exp(-((Math.abs(sin) - .73) ** 2) / .041);
  const caida = Math.sin(6 * a + 2.8 * v) * .034 * v ** 1.7
    + Math.sin(28 * v + 9 * sin) * .018 * lateral * Math.exp(-((v - .74) ** 2) / .042);
  const borde = Math.sin(3 * a + .5) * .014 + Math.sin(5 * a - .8) * .006;
  const espesor = forro ? .009 : 0;
  const frente = cos * (1 + .25 * sin ** 2);
  return [
    sin * (ancho + caida + axila - espesor + rib),
    y - cuello + borde * v ** 5 + rib * .3,
    frente * (fondo + caida + axila - espesor + rib),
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
    let angulo = u;
    let altura = v;
    for (const { primera, ultima, arriba, abajo } of sisas) {
      const ancho = (ultima - primera) / 2;
      const alto = (abajo - arriba) / 2;
      const a = (u * segmentos - (primera + ultima) / 2) / ancho;
      const b = (v * filas - (arriba + abajo) / 2) / alto;
      const peso = Math.max(0, Math.min(1, (1.72 - Math.max(Math.abs(a), Math.abs(b))) / .72));
      const redondeo = sinMangas ? .47 : .38;
      angulo += a * (Math.sqrt(1 - redondeo * Math.min(1, b ** 2)) - 1) * peso * ancho / segmentos;
      altura += b * (Math.sqrt(1 - redondeo * Math.min(1, a ** 2)) - 1) * peso * alto / filas;
    }
    const p = puntoCuerpo(angulo, altura, forro);
    if (sinMangas) p[0] *= 1 - .17 * Math.exp(-((v - .19) ** 2) / .025);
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
      const labio = forro ? 0 : .005 * Math.exp(-((v - .966) ** 2) / .0005);
      const radio = .178 + .008 * Math.cos(u * vuelta * 3 + .42) - (forro ? .010 : 0) + labio;
      const a = Math.atan2(delante, arriba);
      const punta = [
        sisa.lado * (.790 + .91 * Math.cos(a) * radio),
        .688 + .42 * Math.cos(a) * radio,
        Math.sin(a) * radio * .90 + .071,
      ];
      const salida = interpolar(inicio, punta, v);
      const onda = Math.sin(Math.PI * v);
      const pliegue = Math.sin(a * 3 + 5 * v) * onda * .023;
      salida[0] += sisa.lado * (.040 * onda + pliegue * Math.cos(a));
      salida[1] += (.061 * Math.cos(a) - .024) * onda;
      salida[2] += (.028 + pliegue) * Math.sin(a) * onda;
      return salida;
    }
    const materialManga = sisa.lado === 1 ? manga : 4;
    if (sinMangas) {
      superficie((u, v) => interpolar(mangaPunto(u, 0), mangaPunto(u, 0, true), v), columnas, 1, ribete);
      continue;
    }
    superficie(mangaPunto, columnas, 24, materialManga);
    superficie((u, v) => mangaPunto(u, v, true), columnas, 24, interior, true);
    superficie((u, v) => interpolar(mangaPunto(u, 1), mangaPunto(u, 1, true), v),
      columnas, 1, ribete, sisa.lado === -1);
  }
  const malla = new Float32Array(vertices);
  mallas.set(corte, malla);
  return malla;
}
