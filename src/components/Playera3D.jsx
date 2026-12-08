import { useEffect, useRef } from "react";
import { playeraMesh } from "./playeraMesh";
import { dibujarEstampa, dibujarPatronCompleto, esPatronCompleto } from "./estampados";
import { capaContinua, superficies } from "./superficies";

const vertexSource = `
  attribute vec3 position, normal;
  attribute float material;
  attribute vec2 fabric;
  attribute vec2 uvTela;
  uniform float angle, aspect, zoom;
  varying vec3 outward;
  varying vec2 cloth;
  varying vec2 telaUV;
  varying float part;
  void main() {
    float c = cos(angle), s = sin(angle);
    mat3 rotation = mat3(c, 0., s, 0., 1., 0., -s, 0., c);
    mat3 pitch = mat3(1., 0., 0., 0., .985, .173, 0., -.173, .985);
    vec3 p = pitch * rotation * (position - vec3(0., .46, 0.));
    outward = pitch * rotation * normal;
    cloth = fabric;
    telaUV = uvTela;
    part = material;
    float w = 1. - p.z * .15;
    gl_Position = vec4(p.x * .88 * zoom / aspect, p.y * .88 * zoom, -p.z * .5, w);
  }
`;
const fragmentSource = `
  precision mediump float;
  uniform vec3 shirt;
  uniform sampler2D printMap;
  uniform sampler2D mapaTela;
  uniform bool telaGLB;
  uniform bool usaPaleta;
  varying vec3 outward;
  varying vec2 cloth;
  varying vec2 telaUV;
  varying float part;
  void main() {
    vec3 normal = normalize(outward);
    float key = dot(normal, normalize(vec3(-.56, .76, .95)));
    float bounce = max(0., dot(normal, normalize(vec3(.72, -.24, .58))));
    float rim = max(0., dot(normal, normalize(vec3(.5, .71, -.86))));
    float softKey = clamp((key + .30) / 1.30, 0., 1.);
    vec3 color = shirt;
    if (part < 1.5 || part > 3.5) {
      float mangaU = telaGLB ? fract(cloth.x) : cloth.x;
      float x = part < .5 ? fract(cloth.x + .5) : (part > 3.5 ? .5 : 0.) + .5 * mangaU;
      float y = part < .5 ? cloth.y * .6 : .6 + cloth.y * .4;
      // Media texela de margen evita que el filtro mezcle paneles contiguos.
      vec2 minimo = vec2(part > 3.5 ? .5 : 0., part < .5 ? 0. : .6);
      vec2 maximo = vec2(part > .5 && part < 1.5 ? .5 : 1., part < .5 ? .6 : 1.);
      vec2 margen = vec2(.5 / 2048., .5 / 1280.);
      x = clamp(x, minimo.x + margen.x, maximo.x - margen.x);
      y = clamp(y, minimo.y + margen.y, maximo.y - margen.y);
      vec2 uv = vec2(x, y);
      vec4 printColor = texture2D(printMap, uv);
      if (!telaGLB || usaPaleta || gl_FrontFacing) color = mix(color, printColor.rgb, printColor.a);
    }
    if (telaGLB) {
      vec3 texel = texture2D(mapaTela, telaUV).rgb;
      float tela = dot(texel, vec3(.2126, .7152, .0722));
      float luz = .44 + softKey * .49 + bounce * .095 + rim * .10;
      color *= (usaPaleta ? texel : vec3(mix(.59, 1.08, tela))) * (usaPaleta || gl_FrontFacing ? 1. : .65);
      gl_FragColor = vec4(color * luz, 1.);
      return;
    }
    float seam = 0.;
    if (part < .5) {
      float collar = 1. - smoothstep(.072, .087, cloth.y);
      color *= 1. - collar * .055;
      seam = max(1. - smoothstep(.001, .0033, abs(cloth.y - .084)),
        max(1. - smoothstep(.001, .0025, abs(cloth.y - .965)),
            1. - smoothstep(.0008, .0023, abs(cloth.y - .974))) * .7);
    } else if (part < 1.5 || part > 3.5) {
      seam = max(1. - smoothstep(.002, .016, cloth.y),
        max(1. - smoothstep(.002, .008, abs(cloth.y - .918)),
            1. - smoothstep(.002, .008, abs(cloth.y - .947))) * .72);
    }
    float hilo = sin(571.77 * cloth.x + .32 * sin(373.85 * cloth.y));
    float costura = .5 + .5 * sin(427.26 * cloth.x);
    color *= 1. + hilo * .004 - seam * (.04 + costura * .065);
    float light = .50 + softKey * .49 + bounce * .07 + rim * .12;
    float contacto = part < .5 ? 1. - .105 * exp(-cloth.y * 36.) : 1.;
    float sheen = pow(1. - abs(normal.z), 3.) * rim * .023;
    if (part > 2.5 && part < 3.5) {
      light *= .54;
      sheen *= .2;
    } else if (part > 1.5 && part < 2.5) light *= .87;
    gl_FragColor = vec4(color * light * contacto + sheen, 1.);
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

function paintDesign(canvas, elementos, images, muestra) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const fondo = !muestra && elementos.find(esPatronCompleto);
  if (fondo) {
    for (const { x, y, ancho, alto } of superficies) {
      ctx.save();
      ctx.translate(x, y);
      dibujarPatronCompleto(ctx, fondo, ancho, alto);
      ctx.restore();
    }
  }
  elementos.forEach((original, index) => {
    if (esPatronCompleto(original)) return;
    const elemento = capaContinua(original);
    const zona = superficies.find(s => s.id === elemento.superficie);
    if (!zona) return;
    const { x, y, ancho, alto } = zona;
    const scale = elemento.tamano / 380 * alto;
    ctx.save();
    if (muestra) ctx.translate(-muestra.x, -muestra.y);
    ctx.beginPath();
    ctx.rect(x, y, ancho, alto);
    ctx.clip();
    for (const repeticion of [-1, 0, 1]) {
      ctx.save();
      ctx.translate(x + (elemento.x / 100 + repeticion) * ancho, y + elemento.y / 100 * alto);
      ctx.scale(zona.proporcionHorizontal || 1, 1);
      ctx.rotate((elemento.rotacion || 0) * Math.PI / 180);
      ctx.globalAlpha = (elemento.opacidad ?? 100) / 100;
      if (elemento.tipo === "texto") {
        ctx.font = `bold ${scale}px ${elemento.fuente || "Arial"}`;
        ctx.fillStyle = elemento.color || "#24243f";
        const lines = wrapText(ctx, elemento.contenido, alto * .63);
        const lineHeight = scale * 1.15;
        lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lineHeight));
      } else if (elemento.tipo === "figura" || elemento.tipo === "patron") {
        dibujarEstampa(ctx, elemento, scale);
      } else if (images[index]?.naturalWidth) {
        const image = images[index];
        const ratio = Math.min(scale / image.naturalWidth, alto * .65 / image.naturalHeight);
        const width = image.naturalWidth * ratio;
        const height = image.naturalHeight * ratio;
        ctx.drawImage(image, -width / 2, -height / 2, width, height);
      }
      ctx.restore();
    }
    ctx.restore();
  });
}

function crearRenderizador(canvas, corte, modelo) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = programFor(gl);
  if (!program) return null;
  gl.useProgram(program);
  const mesh = modelo?.vertices || playeraMesh(corte);
  const componentes = modelo ? 11 : 9;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  for (const [name, size, offset] of [["position", 3, 0], ["normal", 3, 12], ["material", 1, 24], ["fabric", 2, 28]]) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, componentes * 4, offset);
  }
  const uvTela = gl.getAttribLocation(program, "uvTela");
  const texturaTela = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, texturaTela);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (modelo) {
    gl.enableVertexAttribArray(uvTela);
    gl.vertexAttribPointer(uvTela, 2, gl.FLOAT, false, componentes * 4, 36);
    if (modelo.paleta) {
      const paleta = new Uint8Array(modelo.paleta.flatMap(color => [
        ...color.map(c => Math.round(Math.max(0, Math.min(1, c)) ** (1 / 2.2) * 255)), 255,
      ]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, modelo.paleta.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, paleta);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, modelo.tela);
    }
  } else {
    gl.disableVertexAttribArray(uvTela);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
  }
  gl.uniform1i(gl.getUniformLocation(program, "mapaTela"), 1);
  gl.uniform1i(gl.getUniformLocation(program, "telaGLB"), modelo ? 1 : 0);
  gl.uniform1i(gl.getUniformLocation(program, "usaPaleta"), modelo?.paleta ? 1 : 0);
  gl.activeTexture(gl.TEXTURE0);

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
  atlas.width = 2048;
  atlas.height = 1280;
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
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / componentes);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteTexture(texturaTela);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export function capaEnPunto(elementos, punto, imageCache) {
  const zona = superficies.find(superficie => superficie.id === punto.superficie);
  const muestra = { x: zona.x + punto.x / 100 * zona.ancho - .5, y: zona.y + punto.y / 100 * zona.alto - .5 };
  const pixel = document.createElement("canvas");
  pixel.width = pixel.height = 1;
  const ctx = pixel.getContext("2d", { willReadFrequently: true });
  for (let i = elementos.length - 1; i >= 0; i--) {
    const capa = capaContinua(elementos[i]);
    if (capa.superficie !== punto.superficie || esPatronCompleto(capa)) continue;
    paintDesign(pixel, [capa], [imageCache.get(capa.url)], muestra);
    if (ctx.getImageData(0, 0, 1, 1).data[3]) return capa;
  }
  return null;
}

export default function Playera3D({ color, elementos, angulo, zoom, corte, modelo, onUnavailable, imagenes }) {
  const ref = useRef(null);
  const renderer = useRef(null);
  const current = useRef({ angulo, color, zoom });
  const imageCache = useRef(new Map());

  useEffect(() => {
    const canvas = ref.current;
    const render = crearRenderizador(canvas, corte, modelo);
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
  }, [onUnavailable, corte, modelo]);

  useEffect(() => {
    const render = renderer.current;
    if (!render) return;
    const cache = imagenes ?? imageCache.current;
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
  }, [elementos, corte, modelo, imagenes]);

  useEffect(() => {
    current.current = { angulo, color, zoom };
    renderer.current?.draw(current.current);
  }, [angulo, color, zoom]);

  return <canvas className="pf-garment-canvas" ref={ref} role="img" aria-label="Modelo 3D de la playera personalizada" />;
}
