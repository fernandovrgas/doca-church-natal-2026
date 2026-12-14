// Gera public/botanico.svg (padrão em relevo: azevinho, pinheiro, frutinhas e estrela de 8 pontas)
// e public/papel.svg (textura de papel). Rode: npm run botanico
// Tudo é desenhado em código para ficar leve (poucos KB) e fácil de ajustar.
import { writeFileSync } from "node:fs";

const T = 720; // tamanho do ladrilho
let sementeAtual = 7;
const rnd = () => {
  // mulberry32: aleatório repetível, o resultado é sempre o mesmo
  sementeAtual |= 0;
  sementeAtual = (sementeAtual + 0x6d2b79f5) | 0;
  let t = Math.imul(sementeAtual ^ (sementeAtual >>> 15), 1 | sementeAtual);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const f = (n) => Math.round(n * 10) / 10;

// Folha de azevinho: contorno com pontas ao longo da borda + nervura central.
function folha(L, W) {
  const N = 28;
  const dir = [];
  const esq = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const base = W * Math.sin(Math.PI * Math.pow(t, 0.85));
    const fase = (t * 6) % 1;
    const espinho = 1 - 0.42 * Math.abs(2 * fase - 1); // 1 na ponta, 0.58 no vale
    const hw = base * espinho;
    dir.push([f(hw), f(-L * t)]);
    esq.push([f(-hw), f(-L * t)]);
  }
  const pts = [...dir, ...esq.reverse()];
  const d = "M" + pts.map((p) => p.join(",")).join("L") + "Z";
  return `<path d="${d}"/><path d="M0,0L0,${f(-L * 0.92)}" fill="none"/>`;
}

// Ramo de pinheiro: haste curva com agulhas em pares.
function pinheiro(len) {
  const n = 16;
  let s = `<path d="M0,0Q${f(len * 0.08)},${f(-len / 2)} 0,${f(-len)}" fill="none"/>`;
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const y = -len * t * 0.97;
    const x = len * 0.08 * Math.sin(Math.PI * t) * 0.9;
    const comp = len * 0.3 * (1 - 0.65 * t);
    const ang = (62 - 28 * t) * (Math.PI / 180);
    for (const lado of [-1, 1]) {
      s += `<path d="M${f(x)},${f(y)}L${f(x + lado * comp * Math.sin(ang))},${f(y - comp * Math.cos(ang))}" fill="none"/>`;
    }
  }
  return s;
}

// Estrela de oito pontas: 4 pontas longas (cruz) + 4 diagonais menores.
function estrela(R) {
  const pts = [];
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8 - Math.PI / 2;
    const r = k % 2 === 1 ? R * 0.2 : k % 4 === 0 ? R : R * 0.66;
    pts.push([f(Math.cos(a) * r), f(Math.sin(a) * r)]);
  }
  const miolo = `<circle r="${f(R * 0.09)}"/>`;
  return `<path d="M${pts.map((p) => p.join(",")).join("L")}Z"/>${miolo}`;
}

const bagas = (r) =>
  `<circle cx="0" cy="0" r="${r}"/><circle cx="${f(r * 1.9)}" cy="${f(r * 0.6)}" r="${f(r * 0.9)}"/><circle cx="${f(r * 0.7)}" cy="${f(r * 2)}" r="${f(r * 0.9)}"/>`;

// Ramo de azevinho: haste + 3 folhas + bagas.
function azevinho(esc) {
  let s = `<path d="M0,0Q${f(30 * esc)},${f(-40 * esc)} ${f(10 * esc)},${f(-90 * esc)}" fill="none"/>`;
  s += `<g transform="translate(${f(8 * esc)},${f(-62 * esc)}) rotate(-62)">${folha(70 * esc, 17 * esc)}</g>`;
  s += `<g transform="translate(${f(18 * esc)},${f(-48 * esc)}) rotate(58)">${folha(66 * esc, 16 * esc)}</g>`;
  s += `<g transform="translate(${f(10 * esc)},${f(-90 * esc)}) rotate(-6)">${folha(78 * esc, 18 * esc)}</g>`;
  s += `<g transform="translate(${f(14 * esc)},${f(-56 * esc)})">${bagas(5.5 * esc)}</g>`;
  return s;
}

// Posições espalhadas no ladrilho (todas dentro das margens, então a emenda não aparece).
const itens = [
  ["pin", 110, 250, -24, 1.15],
  ["azev", 330, 170, 12, 1.0],
  ["estr", 560, 110, 0, 38],
  ["azev", 600, 360, -150, 0.95],
  ["pin", 400, 430, 38, 1.0],
  ["estr", 130, 520, 0, 26],
  ["azev", 220, 660, 170, 1.05],
  ["pin", 640, 640, 205, 1.1],
  ["bag", 470, 600, 20, 1.0],
  ["bag", 70, 90, 140, 1.0],
  ["estr", 360, 330, 0, 16],
  ["bag", 520, 270, -40, 0.9],
];

let corpo = "";
// Elementos perto da borda são repetidos do outro lado do ladrilho, assim a emenda não corta nenhum ramo.
for (const [tipo, x, y, rot, e] of itens) {
  let desenho = "";
  if (tipo === "pin") desenho = pinheiro(150 * e);
  if (tipo === "azev") desenho = azevinho(e);
  if (tipo === "estr") desenho = estrela(e);
  if (tipo === "bag") desenho = bagas(6 * e);
  const alcance = 200;
  for (const dx of [-T, 0, T]) {
    for (const dy of [-T, 0, T]) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx + alcance < 0 || cx - alcance > T || cy + alcance < 0 || cy - alcance > T) continue;
      corpo += `<g transform="translate(${cx},${cy}) rotate(${rot})">${desenho}</g>`;
    }
  }
}

// Efeito de relevo: cópia escura deslocada (sombra) + linha clara + preenchimento levemente mais claro.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}">
<g fill="none" stroke="#14030a" stroke-opacity=".4" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" transform="translate(2.4,2.8)">${corpo}</g>
<g fill="#4a1520" fill-opacity=".4" stroke="#6b2636" stroke-opacity=".6" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${corpo}</g>
</svg>`;
writeFileSync(new URL("../public/botanico.svg", import.meta.url), svg);

// Textura de papel: ruído fino em creme, bem sutil.
const papel = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">
<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>
<feColorMatrix values="0 0 0 0 1  0 0 0 0 .88  0 0 0 0 .8  0 0 0 .9 -.28"/></filter>
<rect width="100%" height="100%" filter="url(#n)" opacity=".16"/></svg>`;
writeFileSync(new URL("../public/papel.svg", import.meta.url), papel);

console.log("ok: botanico.svg", (svg.length / 1024).toFixed(1), "KB · papel.svg", papel.length, "bytes");
void rnd;
