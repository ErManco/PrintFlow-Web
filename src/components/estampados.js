export const figuras = [
  ["circulo", "Círculo", "●"], ["cuadrado", "Cuadrado", "■"], ["triangulo", "Triángulo", "▲"],
  ["estrella", "Estrella", "★"], ["corazon", "Corazón", "♥"], ["rayo", "Rayo", "ϟ"],
];

export const patrones = [
  ["puntos", "Lunares", "⠿"], ["rayas", "Rayas diagonales", "▨"], ["cuadros", "Damero", "▦"],
  ["ondas", "Ondas", "≋"], ["destellos", "Destellos", "✦"], ["reticula", "Retícula", "▤"],
];

export function nombreDeCapa(elemento) {
  if (elemento.tipo === "texto") return elemento.contenido || "Texto vacío";
  if (elemento.tipo === "imagen") return elemento.nombre || "Imagen";
  const biblioteca = elemento.tipo === "figura" ? figuras : patrones;
  return biblioteca.find(([id]) => id === elemento.estilo)?.[1] || "Estampado";
}

const rutas = {
  circulo: "M50 5a45 45 0 1 0 .01 0Z",
  cuadrado: "M8 8h84v84H8Z",
  triangulo: "M50 7 97 89H3Z",
  estrella: "m50 3 14 29 32 5-23 23 5 33-28-16-29 16 6-33L4 37l32-5Z",
  corazon: "M50 92 12 55C-18 24 21-9 50 22 79-9 118 24 88 55Z",
  rayo: "M55 2 18 58h28L36 98l46-57H55L67 2Z",
};

export function dibujarEstampa(ctx, elemento, size) {
  ctx.save();
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  ctx.fillStyle = elemento.color || "#713db8";
  if (elemento.tipo === "figura") {
    ctx.fill(new Path2D(rutas[elemento.estilo] || rutas.circulo));
    ctx.restore();
    return;
  }

  const recorte = new Path2D();
  recorte.roundRect(0, 0, 100, 100, 8);
  ctx.clip(recorte);
  ctx.fillRect(0, 0, 100, 100);
  ctx.fillStyle = elemento.colorSecundario || "#fff0b5";
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 5;
  for (let i = 0; i <= 5; i++) {
    for (let j = 0; j <= 5; j++) {
      const x = 10 + i * 20;
      const y = 10 + j * 20;
      if (elemento.estilo === "cuadros" && (i + j) % 2 === 0) ctx.fillRect(x - 10, y - 10, 20, 20);
      if (elemento.estilo === "puntos") {
        ctx.beginPath();
        ctx.arc(x + (j % 2) * 10, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (elemento.estilo === "destellos") {
        ctx.beginPath();
        ctx.moveTo(x, y - 7);
        ctx.quadraticCurveTo(x + 1, y - 1, x + 7, y);
        ctx.quadraticCurveTo(x + 1, y + 1, x, y + 7);
        ctx.quadraticCurveTo(x - 1, y + 1, x - 7, y);
        ctx.quadraticCurveTo(x - 1, y - 1, x, y - 7);
        ctx.fill();
      }
    }
    const offset = i * 20;
    ctx.beginPath();
    if (elemento.estilo === "rayas") {
      ctx.lineWidth = 8;
      ctx.moveTo(-10, offset * 2 - 115);
      ctx.lineTo(110, offset * 2 + 8);
      ctx.moveTo(-10, offset * 2 - 95);
      ctx.lineTo(110, offset * 2 + 28);
    } else if (elemento.estilo === "ondas") {
      ctx.moveTo(0, offset);
      for (let x = 0; x < 100; x += 25) ctx.bezierCurveTo(x + 6, offset - 11, x + 18, offset + 11, x + 25, offset);
    } else if (elemento.estilo === "reticula") {
      ctx.lineWidth = 2;
      ctx.moveTo(0, offset);
      ctx.lineTo(100, offset);
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset, 100);
    }
    ctx.stroke();
  }
  ctx.restore();
}
