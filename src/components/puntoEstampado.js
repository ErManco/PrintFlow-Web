import { playeraMesh } from "./playeraMesh";

export function puntoEstampado(corte, angulo, zoom, aspect, pantallaX, pantallaY, modelo) {
  const vertices = modelo?.vertices || playeraMesh(corte);
  const paso = modelo ? 11 : 9;
  const theta = angulo * Math.PI / 180;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  function proyectar(i) {
    const x = vertices[i];
    const y = vertices[i + 1] - .46;
    const z = vertices[i + 2];
    const giroZ = s * x + c * z;
    const fondo = .173 * y + .985 * giroZ;
    const w = 1 - fondo * .15;
    return [(.88 * zoom * (c * x - s * z)) / (aspect * w), (.88 * zoom * (.985 * y - .173 * giroZ)) / w, fondo / w, w];
  }

  let cercano = -Infinity;
  let punto = null;
  for (let i = 0; i < vertices.length; i += 3 * paso) {
    const a = proyectar(i);
    const b = proyectar(i + paso);
    const d = proyectar(i + 2 * paso);
    const determinante = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(determinante) < 1e-9) continue;
    const dx = pantallaX - d[0];
    const dy = pantallaY - d[1];
    const u = ((b[1] - d[1]) * dx + (d[0] - b[0]) * dy) / determinante;
    const v = ((d[1] - a[1]) * dx + (a[0] - d[0]) * dy) / determinante;
    const t = 1 - u - v;
    if (u < 0 || v < 0 || t < 0) continue;
    const fondo = u * a[2] + v * b[2] + t * d[2];
    if (fondo <= cercano) continue;
    cercano = fondo;
    const material = vertices[i + 6];
    if (material === 2 || material === 3 || (modelo?.tela && !modelo.paleta && determinante < 0)) {
      punto = null;
      continue;
    }
    const pesos = [u / a[3], v / b[3], t / d[3]];
    const suma = pesos[0] + pesos[1] + pesos[2];
    const leer = eje => (pesos[0] * vertices[i + eje] + pesos[1] * vertices[i + paso + eje]
      + pesos[2] * vertices[i + 2 * paso + eje]) / suma;
    const telaX = leer(7) + (material === 0 ? .5 : 0);
    punto = {
      superficie: material === 0 ? "cuerpo" : material === 1 ? "manga-izquierda" : "manga-derecha",
      x: (material === 0 || modelo?.tela ? telaX - Math.floor(telaX) : telaX) * 100,
      y: leer(8) * 100,
    };
  }
  return punto;
}
