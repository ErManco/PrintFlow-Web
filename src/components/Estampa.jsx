import { useEffect, useRef } from "react";
import { dibujarEstampa, dibujarPatronCompleto } from "./estampados";

export default function Estampa({ elemento, style, superficie }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    const { width, height } = ref.current;
    ctx.clearRect(0, 0, width, height);
    if (superficie) {
      dibujarPatronCompleto(ctx, elemento, width, height);
      return;
    }
    ctx.save();
    ctx.translate(128, 128);
    dibujarEstampa(ctx, elemento, 256);
    ctx.restore();
  }, [elemento, superficie]);
  return <canvas ref={ref} width={superficie?.ancho || 256} height={superficie?.alto || 256} style={style} aria-hidden="true" />;
}
