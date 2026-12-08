import { useEffect, useRef } from "react";
import { dibujarEstampa } from "./estampados";

export default function Estampa({ elemento, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    ctx.save();
    ctx.translate(128, 128);
    dibujarEstampa(ctx, elemento, 256);
    ctx.restore();
  }, [elemento]);
  return <canvas ref={ref} width={256} height={256} style={style} aria-hidden="true" />;
}
