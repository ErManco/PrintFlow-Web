export const superficies = [
  { id: "cuerpo", nombre: "Contorno 360°", x: 0, y: 0, ancho: 2048, alto: 768, proporcionHorizontal: 1.55 },
  { id: "manga-izquierda", nombre: "Manga izquierda", x: 0, y: 768, ancho: 1024, alto: 512 },
  { id: "manga-derecha", nombre: "Manga derecha", x: 1024, y: 768, ancho: 1024, alto: 512 },
];

export const cortes = [
  ["jersey-claro", "Jersey claro"], ["jersey-contraste", "Jersey contraste"], ["camiseta-entallada", "Camiseta entallada"],
  ["oversize", "Oversize"], ["manga-corta", "Manga clásica"], ["sin-mangas", "Sin mangas"],
];

export function capaContinua(capa) {
  if (capa.superficie) return capa;
  const arco = Math.asin(Math.max(-.98, Math.min(.98, (capa.x - 50) * .028 / .53))) / (Math.PI * 2) * 100;
  return {
    ...capa,
    superficie: "cuerpo",
    x: ((capa.vista === "espalda" ? 100 : 50) + arco + 100) % 100,
    y: Math.max(0, Math.min(100, 100 * (1.38 - (1.18 - (capa.y / 100 - .12) * 1.85)) / 1.8)),
  };
}
