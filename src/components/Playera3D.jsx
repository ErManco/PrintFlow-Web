import { useEffect, useRef } from "react";
import { playeraMesh } from "./playeraMesh";
import { dibujarEstampa } from "./estampados";

const vertexSource = `
  attribute vec3 position, normal;
  attribute float material;
  attribute vec2 fabric;
  uniform float angle, aspect, zoom;
  varying vec3 surfacePoint, outward;
  varying vec2 cloth;
  varying float part;
  void main() {
    float c = cos(angle), s = sin(angle);
    mat3 rotation = mat3(c, 0., s, 0., 1., 0., -s, 0., c);
    mat3 pitch = mat3(1., 0., 0., 0., .985, .173, 0., -.173, .985);
    vec3 p = pitch * rotation * (position - vec3(0., .46, 0.));
    surfacePoint = position;
    outward = pitch * rotation * normal;
    cloth = fabric;
    part = material;
    float w = 1. - p.z * .15;
    gl_Position = vec4(p.x * .88 * zoom / aspect, p.y * .88 * zoom, -p.z * .5, w);
  }
`;
const fragmentSource = `
  precision mediump float;
  uniform vec3 shirt;
  uniform sampler2D printMap;
  varying vec3 surfacePoint, outward;
  varying vec2 cloth;
  varying float part;
  void main() {
    vec3 normal = normalize(outward);
    float key = max(0., dot(normal, normalize(vec3(-.48, .7, 1.))));
    float fill = max(0., dot(normal, normalize(vec3(.75, .3, -.8))));
    vec3 color = shirt;
    if (part < .5) {
      float x = surfacePoint.x / 2.8;
      float y = .12 + (1.18 - surfacePoint.y) * (.8 / 1.48);
      bool front = surfacePoint.z >= 0.;
      vec2 uv = vec2(front ? .25 + x * .5 : .75 - x * .5, y);
      vec4 printColor = texture2D(printMap, uv);
      color = mix(color, printColor.rgb, printColor.a * smoothstep(.03, .13, abs(surfacePoint.z)));
    }
    float seam = 0.;
    if (part < .5) {
      float collar = 1. - smoothstep(.072, .087, cloth.y);
      color *= 1. - collar * .075;
      seam = max(1. - smoothstep(.002, .005, abs(cloth.y - .084)),
        1. - smoothstep(.0015, .004, abs(cloth.y - .961)));
    } else if (part < 1.5) {
      seam = max(1. - smoothstep(.007, .03, cloth.y),
        1. - smoothstep(.004, .012, abs(cloth.y - .932)));
    }
    float hilo = sin(628.32 * cloth.x) * sin(414.69 * cloth.y);
    float costura = .5 + .5 * sin(427.26 * cloth.x);
    color *= 1. + hilo * .037 - seam * (.08 + costura * .10);
    float light = .49 + key * .45 + fill * .2;
    if (part > 2.5) light *= .53;
    else if (part > 1.5) light *= .83;
    gl_FragColor = vec4(color * light + key * .045, 1.);
  }
`;

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
    if (compiled) gl.attachShader(program, shader);
    gl.deleteShader(shader);
    if (!compiled) {
      gl.deleteProgram(program);
      return null;
    }
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function wrapText(ctx, text, width) {
  return text.split("\n").flatMap(paragraph => {
    const lines = [];
    let line = "";
    for (const character of paragraph) {
      if (line && ctx.measureText(line + character).width > width) {
        const space = line.lastIndexOf(" ");
        if (space > 0) {
          lines.push(line.slice(0, space));
          line = line.slice(space + 1);
        } else {
          lines.push(line);
          line = "";
        }
      }
      line += character;
    }
    return [...lines, line];
  });
}

function paintDesign(canvas, elementos, images) {
  const ctx = canvas.getContext("2d");
  const size = canvas.height;
  ctx.clearRect(0, 0, canvas.width, size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  elementos.forEach((elemento, index) => {
    const x = (elemento.x / 100 + (elemento.vista === "espalda" ? 1 : 0)) * size;
    const y = elemento.y / 100 * size;
    const scale = elemento.tamano / 380 * size;
    ctx.save();
    ctx.beginPath();
    ctx.rect(elemento.vista === "espalda" ? size : 0, 0, size, size);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate((elemento.rotacion || 0) * Math.PI / 180);
    ctx.globalAlpha = (elemento.opacidad ?? 100) / 100;
    if (elemento.tipo === "texto") {
      ctx.font = `bold ${scale}px ${elemento.fuente || "Arial"}`;
      ctx.fillStyle = elemento.color || "#24243f";
      const lines = wrapText(ctx, elemento.contenido, size * .44);
      const lineHeight = scale * 1.15;
      lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lineHeight));
    } else if (elemento.tipo === "figura" || elemento.tipo === "patron") {
      dibujarEstampa(ctx, elemento, scale);
    } else if (images[index]?.naturalWidth) {
      const image = images[index];
      const ratio = Math.min(scale / image.naturalWidth, size * .42 / image.naturalHeight);
      const width = image.naturalWidth * ratio;
      const height = image.naturalHeight * ratio;
      ctx.drawImage(image, -width / 2, -height / 2, width, height);
    }
    ctx.restore();
  });
}

function crearRenderizador(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = programFor(gl);
  if (!program) return null;
  gl.useProgram(program);
  const mesh = playeraMesh();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  for (const [name, size, offset] of [["position", 3, 0], ["normal", 3, 12], ["material", 1, 24], ["fabric", 2, 28]]) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 36, offset);
  }

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const angleUniform = gl.getUniformLocation(program, "angle");
  const aspectUniform = gl.getUniformLocation(program, "aspect");
  const zoomUniform = gl.getUniformLocation(program, "zoom");
  const shirtUniform = gl.getUniformLocation(program, "shirt");
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const atlas = document.createElement("canvas");
  atlas.width = 1536;
  atlas.height = 768;
  return {
    design(elementos, images) {
      paintDesign(atlas, elementos, images);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    },
    draw({ angulo, color, zoom }) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const ctx = atlas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillStyle = color;
      const hex = ctx.fillStyle;
      const rgb = /^#[0-9a-f]{6}$/i.test(hex)
        ? [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255)
        : [1, 1, 1];
      gl.viewport(0, 0, width, height);
      gl.uniform1f(angleUniform, angulo * Math.PI / 180);
      gl.uniform1f(aspectUniform, width / height);
      gl.uniform1f(zoomUniform, zoom);
      gl.uniform3fv(shirtUniform, rgb);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 9);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export default function Playera3D({ color, elementos, angulo, zoom, onUnavailable }) {
  const ref = useRef(null);
  const renderer = useRef(null);
  const current = useRef({ angulo, color, zoom });
  const imageCache = useRef(new Map());

  useEffect(() => {
    const canvas = ref.current;
    const render = crearRenderizador(canvas);
    if (!render) {
      onUnavailable(true);
      return;
    }
    renderer.current = render;
    const resize = new ResizeObserver(() => render.draw(current.current));
    resize.observe(canvas);
    const lost = () => onUnavailable(true);
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      resize.disconnect();
      render.dispose();
      renderer.current = null;
    };
  }, [onUnavailable]);

  useEffect(() => {
    const render = renderer.current;
    if (!render) return;
    const cache = imageCache.current;
    const urls = new Set(elementos.filter(elemento => elemento.tipo === "imagen").map(elemento => elemento.url));
    for (const url of cache.keys()) {
      if (!urls.has(url)) cache.delete(url);
    }
    for (const url of urls) {
      if (cache.has(url)) continue;
      const image = new Image();
      image.src = url;
      cache.set(url, image);
    }
    const images = elementos.map(elemento => cache.get(elemento.url));
    function update() {
      render.design(elementos, images);
      render.draw(current.current);
    }
    const pendientes = [...cache.values()].filter(image => !image.complete);
    pendientes.forEach(image => image.addEventListener("load", update));
    update();
    return () => pendientes.forEach(image => image.removeEventListener("load", update));
  }, [elementos]);

  useEffect(() => {
    current.current = { angulo, color, zoom };
    renderer.current?.draw(current.current);
  }, [angulo, color, zoom]);

  return <canvas className="pf-garment-canvas" ref={ref} role="img" aria-label="Modelo 3D de la playera personalizada" />;
}
