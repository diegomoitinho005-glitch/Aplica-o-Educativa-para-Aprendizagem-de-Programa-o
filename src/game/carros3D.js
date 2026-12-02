import * as THREE from 'three';
export const CONFIG = {
  pointLightJogador: true,
  intensidadePointLight: 6,
  marcadorJogador: true,
};
const RAIO_RODA = 0.35;
const LARGURA_RODA = 0.30;
const X_RODA = 0.87;
const U_EIXO_DIANTEIRO = 1.40;
const U_EIXO_TRASEIRO = -1.34;
const Z_PONTA_ESCAPE = 2.38;
const _cacheGeo = new Map();
function cacheGeo(chave, fabrica) {
  let g = _cacheGeo.get(chave);
  if (!g) { g = fabrica(); _cacheGeo.set(chave, g); }
  return g;
}
const _cacheMat = new Map();
function cacheMat(chave, fabrica) {
  let m = _cacheMat.get(chave);
  if (!m) { m = fabrica(); _cacheMat.set(chave, m); }
  return m;
}
const caixa = (l, a, p) =>
  cacheGeo(`caixa:${l.toFixed(3)}:${a.toFixed(3)}:${p.toFixed(3)}`, () => new THREE.BoxGeometry(l, a, p));
const caixaChanfrada = (l, a, p, chanfro = 0.03) =>
  cacheGeo(`bchamfer:${l.toFixed(3)}:${a.toFixed(3)}:${p.toFixed(3)}:${chanfro}`, () => {
    const hw = Math.max(0.01, l / 2 - chanfro);
    const hh = Math.max(0.01, a / 2 - chanfro);
    const s = new THREE.Shape();
    s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.02, p - chanfro * 2),
      bevelEnabled: true, bevelThickness: chanfro, bevelSize: chanfro, bevelSegments: 2, steps: 1,
    });
    g.center();
    return g;
  });
function perfilEsculpido(pontos, largura, bevel = 0.14, segsBevel = 5, suavizar = true, recortarRodas = false) {
  return cacheGeo("perfReal:" + largura + ":" + bevel + ":" + segsBevel + ":" + suavizar + ":" + recortarRodas + ":" + pontos.join("|"), () => {
    const forma = new THREE.Shape();
    const vecs = pontos.map(([u, y]) => new THREE.Vector2(u, y));
    if (recortarRodas) {
      // Base inferior com arcos de roda semicirculares reais em U_EIXO_TRASEIRO (-1.34) e U_EIXO_DIANTEIRO (+1.40)
      const rArco = RAIO_RODA + 0.055;
      const yBase = vecs[0].y;
      forma.moveTo(vecs[0].x, yBase);
      for (const uEixo of [U_EIXO_TRASEIRO, U_EIXO_DIANTEIRO]) {
        forma.lineTo(uEixo - rArco, yBase);
        forma.absarc(uEixo, RAIO_RODA * 0.92, rArco, Math.PI, 0, true);
      }
      forma.lineTo(vecs[1].x, yBase);
      for (let i = 2; i < vecs.length - 1; i++) {
        const atual = vecs[i], prox = vecs[i + 1];
        forma.quadraticCurveTo(atual.x, atual.y, (atual.x + prox.x) * 0.5, (atual.y + prox.y) * 0.5);
      }
      forma.lineTo(vecs[vecs.length - 1].x, vecs[vecs.length - 1].y);
      forma.closePath();
    } else if (suavizar && vecs.length >= 4) {
      forma.moveTo(vecs[0].x, vecs[0].y);
      for (let i = 1; i < vecs.length - 1; i++) {
        const atual = vecs[i], prox = vecs[i + 1];
        forma.quadraticCurveTo(atual.x, atual.y, (atual.x + prox.x) * 0.5, (atual.y + prox.y) * 0.5);
      }
      const ultimo = vecs[vecs.length - 1];
      forma.lineTo(ultimo.x, ultimo.y);
      forma.closePath();
    } else {
      forma.setFromPoints(vecs);
      forma.closePath();
    }
    const profInterna = Math.max(0.1, largura - bevel * 2);
    const g = new THREE.ExtrudeGeometry(forma, {
      depth: profInterna, bevelEnabled: bevel > 0, bevelThickness: bevel,
      bevelSize: bevel * 0.88, bevelSegments: segsBevel, steps: 1, curveSegments: 12,
    });
    g.rotateY(Math.PI / 2);
    g.translate(-profInterna / 2, 0, 0);
    g.computeVertexNormals();
    return g;
  });
}

function janelaLateral(poligono, lado) {
  return cacheGeo(`jan:${lado}:${poligono.join('|')}`, () => {
    const pts = poligono.map(([u, y]) => new THREE.Vector2(lado * u, y));
    const forma = new THREE.Shape();
    forma.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) forma.lineTo(pts[i].x, pts[i].y);
    forma.closePath();
    const g = new THREE.ShapeGeometry(forma, 6);
    g.rotateY((lado * Math.PI) / 2);
    return g;
  });
}
const coneChama = (raio) =>
  cacheGeo(`chama:${raio}`, () => {
    const g = new THREE.ConeGeometry(raio, 1, 10, 1, true);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.5);
    return g;
  });
let _texCarbono = null;
function texturaCarbono() {
  if (_texCarbono || typeof document === 'undefined') return _texCarbono;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#111318'; ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#1d212b'; ctx.fillRect(0, 0, 16, 16); ctx.fillRect(16, 16, 16, 16);
  ctx.fillStyle = '#262b38'; ctx.fillRect(2, 2, 12, 6); ctx.fillRect(18, 18, 12, 6);
  _texCarbono = new THREE.CanvasTexture(cv);
  _texCarbono.wrapS = _texCarbono.wrapT = THREE.RepeatWrapping;
  _texCarbono.repeat.set(16, 16);
  return _texCarbono;
}
let _texGlow = null;
function texturaGlow() {
  if (_texGlow || typeof document === 'undefined') return _texGlow;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const ctx = cv.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  _texGlow = new THREE.CanvasTexture(cv);
  _texGlow.colorSpace = THREE.SRGBColorSpace;
  return _texGlow;
}
const MAT = {
  vidro: new THREE.MeshPhysicalMaterial({ color: 0x080c16, metalness: 0.05, roughness: 0.04, transparent: true, opacity: 0.48, clearcoat: 1.0, clearcoatRoughness: 0.03, reflectivity: 1.0 }),
  lenteFarol: new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, metalness: 0.05, roughness: 0.06, transmission: 0.65, transparent: true, opacity: 0.55, clearcoat: 1.0 }),
  carbono: new THREE.MeshPhysicalMaterial({ color: 0x16181f, map: texturaCarbono(), metalness: 0.35, roughness: 0.35, clearcoat: 0.85, clearcoatRoughness: 0.15 }),
  escuro: new THREE.MeshStandardMaterial({ color: 0x0c0d12, metalness: 0.3, roughness: 0.78 }),
  cromo: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 1.0, roughness: 0.12 }),
  titanioQueimado: new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x1e3a8a, emissiveIntensity: 0.35, metalness: 0.95, roughness: 0.18 }),
  pneu: new THREE.MeshStandardMaterial({ color: 0x111216, metalness: 0.08, roughness: 0.85 }),
  discoFreio: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.25 }),
  farolBranco: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf8fafc, emissiveIntensity: 2.6 }),
  farolAzul: new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 2.9 }),
  lanterna: new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xff1111, emissiveIntensity: 2.6 }),
};
const materialGlow = (cor) =>
  cacheMat(`glow:${cor}`, () => new THREE.MeshBasicMaterial({
    map: texturaGlow(), color: cor, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
class Coletor {
  constructor() { this.partes = []; }
  add(geometria, t = {}) {
    const matriz = new THREE.Matrix4().compose(
      new THREE.Vector3(t.x || 0, t.y || 0, t.z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx || 0, t.ry || 0, t.rz || 0)),
      new THREE.Vector3(t.sx || 1, t.sy || 1, t.sz || 1)
    );
    this.partes.push({ geometria, matriz });
    return this;
  }
  vazio() { return this.partes.length === 0; }
  construir() {
    let total = 0;
    for (const p of this.partes) { const g = p.geometria; total += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    let o = 0;
    for (const p of this.partes) {
      const g = p.geometria, P = g.attributes.position, N = g.attributes.normal;
      const matNormal = new THREE.Matrix3().getNormalMatrix(p.matriz);
      const qtd = g.index ? g.index.count : P.count;
      for (let i = 0; i < qtd; i++) {
        const k = g.index ? g.index.getX(i) : i;
        v.fromBufferAttribute(P, k).applyMatrix4(p.matriz);
        n.fromBufferAttribute(N, k).applyMatrix3(matNormal).normalize();
        pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z;
        nor[o * 3] = n.x; nor[o * 3 + 1] = n.y; nor[o * 3 + 2] = n.z;
        o++;
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.computeBoundingSphere();
    return out;
  }
}
function malhaEstatica(coletor, material, nome, projetaSombra = false) {
  if (coletor.vazio()) return null;
  const m = new THREE.Mesh(coletor.construir(), material);
  m.name = nome; m.castShadow = projetaSombra; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
  return m;
}
function bordaSuperior(tubo, u) {
  let melhor = null;
  for (let i = 0; i < tubo.length; i++) {
    const [u0, y0] = tubo[i], [u1, y1] = tubo[(i + 1) % tubo.length];
    if (u0 === u1 || u < Math.min(u0, u1) || u > Math.max(u0, u1)) continue;
    const y = y0 + ((y1 - y0) * (u - u0)) / (u1 - u0);
    if (!melhor || y > melhor.y) melhor = { y, dydu: (y1 - y0) / (u1 - u0) };
  }
  return melhor || { y: 0.8, dydu: 0 };
}
const lerp = (a, b, t) => a + (b - a) * t;
function planoNaAresta(coletor, p0, p1, t0, t1, largura, recuo, x = 0) {
  let a = [lerp(p0[0], p1[0], t0), lerp(p0[1], p1[1], t0)];
  let b = [lerp(p0[0], p1[0], t1), lerp(p0[1], p1[1], t1)];
  if (b[0] < a[0]) [a, b] = [b, a];
  const du = b[0] - a[0], dy = b[1] - a[1], comp = Math.hypot(du, dy);
  const geo = cacheGeo(`plano:${largura.toFixed(3)}:${comp.toFixed(3)}`, () => new THREE.PlaneGeometry(largura, comp));
  coletor.add(geo, { x, y: (a[1] + b[1]) / 2 + (du / comp) * recuo, z: -(a[0] + b[0]) / 2 + (dy / comp) * recuo, rx: Math.atan2(-du, dy) });
}

const TIPOS = {
  JDM: {
    tubo: [[-2.22, 0.24], [2.22, 0.24], [2.22, 0.48], [1.96, 0.63], [0.68, 0.84], [-1.52, 0.86], [-2.14, 0.82], [-2.22, 0.74]],
    largTubo: 1.94, cabine: [[0.78, 0.78], [0.02, 1.17], [-0.88, 1.17], [-1.62, 0.79]], largCabine: 1.56,
    idxCapo: [3, 4], idxPortaMala: [5, 6], espelho: [0.50, 0.93],
    farol: { x: 0.64, u: 2.12, y: 0.56, l: 0.44, a: 0.09, p: 0.16, incl: -0.45 }, grade: { y: 0.37, l: 0.96, a: 0.12 },
    lanterna: { x: 0, y: 0.65, l: 1.54, a: 0.09 }, escape: { x: 0.56, y: 0.30, quadruplo: false }, asaZ: 1.96, scoopU: 1.28, pincaCor: 0xef4444,
  },
  MUSCLE: {
    tubo: [[-2.22, 0.25], [2.22, 0.25], [2.22, 0.70], [1.98, 0.80], [0.62, 0.92], [-1.68, 0.94], [-2.20, 0.96]],
    largTubo: 1.98, cabine: [[0.72, 0.86], [0.10, 1.19], [-0.94, 1.19], [-1.56, 0.87]], largCabine: 1.62,
    idxCapo: [3, 4], idxPortaMala: [5, 6], espelho: [0.48, 0.99],
    farol: { x: 0.70, u: 2.16, y: 0.62, l: 0.38, a: 0.16, p: 0.14, incl: 0 }, grade: { y: 0.50, l: 1.06, a: 0.24 },
    lanterna: { x: 0.66, y: 0.72, l: 0.54, a: 0.16 }, escape: { x: 0.62, y: 0.32, quadruplo: true }, asaZ: 1.92, scoopU: 1.22, pincaCor: 0xfacc15,
  },
  SUPER: {
    tubo: [[-2.24, 0.21], [2.24, 0.21], [2.24, 0.38], [1.90, 0.51], [0.72, 0.71], [-0.62, 0.78], [-1.52, 0.84], [-2.22, 0.74]],
    largTubo: 2.02, cabine: [[0.84, 0.65], [0.06, 1.03], [-0.56, 1.04], [-1.34, 0.77]], largCabine: 1.48,
    idxCapo: [3, 4], idxPortaMala: [6, 7], espelho: [0.36, 0.83],
    farol: { x: 0.64, u: 2.02, y: 0.48, l: 0.46, a: 0.07, p: 0.18, incl: -0.36 }, grade: { y: 0.29, l: 0.88, a: 0.10 },
    lanterna: { x: 0.65, y: 0.64, l: 0.64, a: 0.08 }, escape: { x: 0.26, y: 0.36, quadruplo: true }, asaZ: 1.96, scoopU: null,
    entradasLaterais: true, ventilacaoMotor: true, pincaCor: 0xff5a00,
  },
  TURBO: {
    tubo: [[-2.22, 0.25], [2.22, 0.25], [2.22, 0.55], [1.98, 0.69], [0.80, 0.84], [-1.68, 0.86], [-2.20, 0.81]],
    largTubo: 1.96, cabine: [[0.90, 0.78], [0.16, 1.20], [-1.04, 1.20], [-1.74, 0.79]],
    cabineHatch: [[0.90, 0.78], [0.16, 1.20], [-0.98, 1.20], [-1.94, 0.79]], largCabine: 1.62,
    idxCapo: [3, 4], idxPortaMala: [5, 6], espelho: [0.58, 0.95],
    farol: { x: 0.65, u: 2.11, y: 0.62, l: 0.44, a: 0.11, p: 0.15, incl: -0.52 }, grade: { y: 0.41, l: 0.94, a: 0.14 },
    lanterna: { x: 0.68, y: 0.64, l: 0.48, a: 0.13 }, escape: { x: 0.60, y: 0.33, quadruplo: true }, asaZ: 1.95, asaZHatch: 2.02, scoopU: 1.32, pincaCor: 0x00e5ff,
  },
};
export const LISTA_CARROS = [
  { nome: 'BMW M3 GTR (Most Wanted)', tipo: 'TURBO', velMax: 385, acel: 88, blindagem: 85, nitroPot: 92, especial: 'Tração Integral Pro', cor: 0xdbeafe, faixa: 'dupla', corFaixa: 0x1d4ed8, asa: 'alta', scoop: true, difusor: true, neon: 0x00e5ff, farol: 'azul', aro: 0xe2e8f0, jogador: true },
  { nome: 'Nissan Skyline GT-R R34', tipo: 'TURBO', velMax: 380, acel: 92, blindagem: 82, nitroPot: 95, especial: 'Twin-Turbo RB26', cor: 0x0b3dff, faixa: 'dupla', corFaixa: 0xe2e8f0, asa: 'alta', scoop: false, difusor: true, neon: 0x38bdf8, farol: 'azul', aro: 0xffd700 },
  { nome: 'Toyota Supra MK4 (Brian)', tipo: 'JDM', velMax: 390, acel: 90, blindagem: 80, nitroPot: 98, especial: '2JZ-GTE Overboost', cor: 0xff5a00, faixa: 'simples', corFaixa: 0x39ff14, asa: 'alta', scoop: true, difusor: true, neon: 0xff6d00, farol: 'azul', aro: 0xf8fafc },
  { nome: 'Mazda RX-7 VeilSide', tipo: 'JDM', velMax: 375, acel: 95, blindagem: 72, nitroPot: 94, especial: 'Motor Rotativo Leve', cor: 0xe11d48, faixa: 'dupla', corFaixa: 0x090d16, asa: 'alta', scoop: false, difusor: true, neon: 0xff2e93, farol: 'azul', aro: 0xffc933 },
  { nome: 'Dodge Charger R/T (Dom)', tipo: 'MUSCLE', velMax: 370, acel: 96, blindagem: 100, nitroPot: 90, especial: 'Chassi Tanque V8', cor: 0x111115, fosco: true, faixa: 'simples', corFaixa: 0xdc2626, asa: 'baixa', scoop: true, difusor: false, neon: 0xff1a1a, farol: 'branco', aro: 0x94a3b8 },
  { nome: 'Lamborghini Aventador SVJ', tipo: 'SUPER', velMax: 410, acel: 94, blindagem: 78, nitroPot: 92, especial: 'Aerodinâmica ALA V12', cor: 0x9dff00, faixa: null, asa: 'alta', scoop: false, difusor: true, neon: 0x9dff00, farol: 'azul', aro: 0x15151a },
  { nome: 'Porsche 911 GT3 RS (Vice)', tipo: 'SUPER', velMax: 382, acel: 93, blindagem: 84, nitroPot: 88, especial: 'Estabilidade Cirúrgica', cor: 0xf97316, faixa: 'simples', corFaixa: 0x0a0a0a, asa: 'alta', scoop: false, difusor: true, neon: 0xff7a00, farol: 'azul', aro: 0x1e293b },
  { nome: 'Nissan 350Z (Underground)', tipo: 'JDM', velMax: 368, acel: 87, blindagem: 84, nitroPot: 90, especial: 'Drift Controlado', cor: 0x15803d, faixa: 'dupla', corFaixa: 0xfacc15, asa: 'alta', scoop: true, difusor: true, neon: 0x39ff14, farol: 'azul', aro: 0xffc933 },
  { nome: 'Ford Mustang Shelby GT500', tipo: 'MUSCLE', velMax: 376, acel: 91, blindagem: 96, nitroPot: 89, especial: 'Torque Brutal V8', cor: 0xffd200, faixa: 'dupla', corFaixa: 0x0f172a, asa: 'baixa', scoop: true, difusor: true, neon: null, farol: 'branco', aro: 0x1e293b },
  { nome: 'Mitsubishi Lancer Evo IX', tipo: 'TURBO', velMax: 365, acel: 94, blindagem: 88, nitroPot: 87, especial: 'Arrancada Rally', cor: 0xdc2626, faixa: 'simples', corFaixa: 0xffffff, asa: 'alta', scoop: true, difusor: true, neon: 0xff3b1f, farol: 'branco', aro: 0xf8fafc },
  { nome: 'Subaru Impreza WRX STI', tipo: 'TURBO', velMax: 362, acel: 92, blindagem: 90, nitroPot: 86, especial: 'Tração AWD Reforçada', cor: 0x1e40af, faixa: null, asa: 'alta', scoop: true, difusor: true, neon: 0x00d8ff, farol: 'azul', aro: 0xfacc15 },
  { nome: 'Ferrari F40 Competizione', tipo: 'SUPER', velMax: 402, acel: 91, blindagem: 74, nitroPot: 93, especial: 'Bi-Turbo Clássico', cor: 0xe10600, faixa: null, asa: 'alta', scoop: false, difusor: true, neon: null, farol: 'branco', aro: 0xdfe3ea },
  { nome: 'McLaren P1 GTR (GTA 6)', tipo: 'SUPER', velMax: 408, acel: 96, blindagem: 76, nitroPot: 96, especial: 'KERS Híbrido Instantâneo', cor: 0x00c9a7, faixa: 'simples', corFaixa: 0xff5a00, asa: 'alta', scoop: false, difusor: true, neon: 0x00ffd5, farol: 'azul', aro: 0x15151a },
  { nome: 'Chevrolet Camaro ZL1 1LE', tipo: 'MUSCLE', velMax: 374, acel: 89, blindagem: 95, nitroPot: 88, especial: 'Para-choque Reforçado', cor: 0x3a3d45, faixa: 'simples', corFaixa: 0xff6a00, asa: 'alta', scoop: true, difusor: true, neon: null, farol: 'branco', aro: 0xff6a00 },
  { nome: 'Honda NSX-R Type-R', tipo: 'SUPER', velMax: 378, acel: 90, blindagem: 82, nitroPot: 89, especial: 'Equilíbrio Perfeito', cor: 0xf8fafc, faixa: null, asa: 'baixa', scoop: false, difusor: true, neon: 0xff1744, farol: 'branco', aro: 0xdc2626 },
  { nome: 'Volkswagen Golf R (Vice)', tipo: 'TURBO', hatch: true, velMax: 355, acel: 89, blindagem: 88, nitroPot: 85, especial: 'Ágil no Trânsito', cor: 0x5a12c8, faixa: null, asa: 'alta', scoop: false, difusor: true, neon: 0xb04bff, farol: 'azul', aro: 0xdfe3ea },
  { nome: 'Ford GT40 Gulf Edition', tipo: 'SUPER', velMax: 396, acel: 90, blindagem: 80, nitroPot: 91, especial: 'Lenda de Le Mans', cor: 0x66c3ff, faixa: 'dupla', corFaixa: 0xff7a00, asa: null, scoop: false, difusor: true, neon: 0xff7a00, farol: 'branco', aro: 0xff7a00 },
  { nome: 'Honda Civic Type-R EK9', tipo: 'TURBO', hatch: true, velMax: 350, acel: 88, blindagem: 85, nitroPot: 92, especial: 'VTEC Turbo 9000 RPM', cor: 0xfacc15, faixa: 'simples', corFaixa: 0x0a0a0a, asa: 'alta', scoop: true, difusor: false, neon: 0xfacc15, farol: 'branco', aro: 0x111111 },
  { nome: 'Koenigsegg Jesko Attack', tipo: 'SUPER', velMax: 420, acel: 95, blindagem: 75, nitroPot: 97, especial: 'Câmbio 9 Marchas LST', cor: 0xd9a520, faixa: 'dupla', corFaixa: 0x0a0a0a, asa: 'alta', scoop: false, difusor: true, neon: 0xffc933, farol: 'azul', aro: 0x15151a },
  { nome: 'Nissan Silvia S15 Spec-R', tipo: 'JDM', velMax: 368, acel: 91, blindagem: 79, nitroPot: 91, especial: 'SR20DET Tunado', cor: 0x00d8ff, faixa: 'dupla', corFaixa: 0xffffff, asa: 'alta', scoop: false, difusor: true, neon: 0x00e5ff, farol: 'azul', aro: 0xffffff },
  { nome: 'Dodge Challenger SRT Demon', tipo: 'MUSCLE', velMax: 378, acel: 98, blindagem: 98, nitroPot: 90, especial: 'Supercharger Demônio', cor: 0x9c0b25, faixa: 'simples', corFaixa: 0x0a0a0a, asa: 'baixa', scoop: true, difusor: true, neon: 0xff1744, farol: 'branco', aro: 0x1e293b },
  { nome: 'Bugatti Chiron Super Sport', tipo: 'SUPER', velMax: 420, acel: 93, blindagem: 86, nitroPot: 94, especial: 'W16 Quad-Turbo', cor: 0x060608, faixa: 'simples', corFaixa: 0x00e5ff, asa: 'baixa', scoop: false, difusor: true, neon: 0x00e5ff, farol: 'azul', aro: 0x00e5ff },
];
function geometriaPneuLathe() {
  return cacheGeo('pneuLathe', () => {
    const hw = LARGURA_RODA * 0.5, rInt = 0.23, rExt = RAIO_RODA;
    const pts = [
      new THREE.Vector2(rInt, -hw * 0.85), new THREE.Vector2(rExt * 0.94, -hw),
      new THREE.Vector2(rExt, -hw * 0.65), new THREE.Vector2(rExt, hw * 0.65),
      new THREE.Vector2(rExt * 0.94, hw), new THREE.Vector2(rInt, hw * 0.85),
    ];
    const g = new THREE.LatheGeometry(pts, 24);
    g.rotateZ(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}
function geometriaAro5RaiosDuplos() {
  return cacheGeo('aro5RaiosDuplos', () => {
    const c = new Coletor();
    const borda = cacheGeo('aroLip', () => { const g = new THREE.TorusGeometry(0.228, 0.018, 8, 24); g.rotateY(Math.PI / 2); return g; });
    const cubo = cacheGeo('aroCubo', () => { const g = new THREE.CylinderGeometry(0.068, 0.068, 0.06, 16); g.rotateZ(Math.PI / 2); return g; });
    const raio = caixaChanfrada(0.028, 0.165, 0.018, 0.004);
    c.add(borda, { x: LARGURA_RODA * 0.42 });
    c.add(cubo, { x: LARGURA_RODA * 0.40 });
    for (let i = 0; i < 5; i++) {
      const angBase = (i * Math.PI * 2) / 5;
      for (const offset of [-0.14, 0.14]) {
        const ang = angBase + offset;
        c.add(raio, { x: LARGURA_RODA * 0.42, y: Math.cos(ang) * 0.142, z: Math.sin(ang) * 0.142, rx: -ang });
      }
    }
    return c.construir();
  });
}
function geometriaDiscoFreio() {
  return cacheGeo('discoFreio', () => {
    const g = new THREE.CylinderGeometry(0.185, 0.185, 0.022, 20);
    g.rotateZ(Math.PI / 2);
    return g;
  });
}
function geometriaPincaFreio() {
  return cacheGeo('pincaFreio', () => caixaChanfrada(0.048, 0.11, 0.075, 0.008));
}
function adicionarAsa(pintura, carbono, lanternas, tipoAsa, yBase, z) {
  if (tipoAsa === 'alta') {
    const yAsa = yBase + 0.27;
    for (const lado of [-1, 1]) {
      carbono.add(caixaChanfrada(0.035, 0.29, 0.16, 0.006), { x: lado * 0.54, y: yBase + 0.13, z, rx: 0.12 });
      carbono.add(caixaChanfrada(0.032, 0.21, 0.50, 0.006), { x: lado * 0.94, y: yAsa + 0.03, z });
    }
    carbono.add(caixaChanfrada(1.90, 0.045, 0.44, 0.01), { y: yAsa, z, rx: -0.08 });
    lanternas.add(caixa(0.55, 0.022, 0.03), { y: yAsa - 0.01, z: z + 0.22 });
  } else if (tipoAsa === 'baixa') {
    pintura.add(caixaChanfrada(1.76, 0.07, 0.34, 0.015), { y: yBase + 0.08, z: z - 0.02, rx: -0.18 });
    carbono.add(caixa(1.72, 0.025, 0.08), { y: yBase + 0.13, z: z + 0.12, rx: -0.25 });
  }
}
function adicionarScoop(pintura, carbono, tubo, uCentro) {
  const { y, dydu } = bordaSuperior(tubo, uCentro);
  const rx = Math.atan(dydu);
  pintura.add(perfilEsculpido([[0.42, -0.02], [-0.42, -0.02], [-0.42, 0.05], [0.42, 0.16]], 0.64, 0.03, 2, false), { y, z: -uCentro, rx });
  const ly = 0.075, lz = -0.415;
  carbono.add(caixa(0.48, 0.09, 0.04), { y: y + ly * Math.cos(rx) - lz * Math.sin(rx), z: -uCentro + ly * Math.sin(rx) + lz * Math.cos(rx), rx });
}
function adicionarDifusor(carbono) {
  carbono.add(caixaChanfrada(1.58, 0.06, 0.42, 0.01), { y: 0.21, z: 2.08, rx: -0.22 });
  for (const x of [-0.52, -0.18, 0.18, 0.52]) carbono.add(caixa(0.028, 0.15, 0.40), { x, y: 0.23, z: 2.08 });
}
function adicionarFaixas(faixas, T, cabine, def) {
  const dupla = def.faixa === 'dupla', xs = dupla ? [-0.21, 0.21] : [0], largura = dupla ? 0.20 : 0.44;
  const trechos = [[T.tubo[T.idxCapo[0]], T.tubo[T.idxCapo[1]], 0.08, 0.88], [cabine[1], cabine[2], 0.04, 0.96]];
  if (!def.hatch) trechos.push([T.tubo[T.idxPortaMala[0]], T.tubo[T.idxPortaMala[1]], 0.12, 0.94]);
  for (const [p0, p1, t0, t1] of trechos) for (const x of xs) planoNaAresta(faixas, p0, p1, t0, t1, largura, 0.015, x);
}
function adicionarVidros(vidro, cabine, largCabine) {
  const cx = cabine.reduce((s, p) => s + p[0], 0) / cabine.length;
  const cy = cabine.reduce((s, p) => s + p[1], 0) / cabine.length;
  const poli = cabine.map(([u, y]) => [cx + (u - cx) * 0.86, cy + (y - cy) * 0.72]);
  poli[0][1] = cabine[0][1] + 0.02; poli[3][1] = cabine[3][1] + 0.02;
  for (const lado of [-1, 1]) vidro.add(janelaLateral(poli, lado), { x: lado * (largCabine / 2 + 0.012) });
  planoNaAresta(vidro, cabine[0], cabine[1], 0.18, 0.92, largCabine - 0.18, 0.016);
  planoNaAresta(vidro, cabine[2], cabine[3], 0.08, 0.82, largCabine - 0.18, 0.016);
}
function construirCarro(def, indice) {
  const T = TIPOS[def.tipo], cabine = def.hatch ? T.cabineHatch : T.cabine;
  const carro = new THREE.Group();
  carro.name = `carro_${indice}_${def.nome}`;
  const pintura = new Coletor(), vidro = new Coletor(), lentes = new Coletor(), carbono = new Coletor();
  const escuro = new Coletor(), cromo = new Coletor(), titanio = new Coletor();
  const farois = new Coletor(), lanternas = new Coletor(), faixas = new Coletor();
  pintura.add(perfilEsculpido(T.tubo, T.largTubo, 0.15, 5, true, true));
  pintura.add(perfilEsculpido(cabine, T.largCabine, 0.14, 5, true, false));
  adicionarVidros(vidro, cabine, T.largCabine);
  // Interior esportivo visivel pelos vidros (painel, volante, 2 bancos concha e roll cage)
  escuro.add(caixaChanfrada(T.largCabine * 0.82, 0.18, 0.42, 0.03), { y: 0.76, z: -0.45 });
  const aroVolante = cacheGeo('aroVolante', () => new THREE.TorusGeometry(0.14, 0.022, 8, 18));
  escuro.add(aroVolante, { x: -0.34, y: 0.88, z: -0.24, rx: -0.35 });
  for (const sx of [-0.34, 0.34]) {
    escuro.add(caixaChanfrada(0.36, 0.10, 0.42, 0.02), { x: sx, y: 0.56, z: 0.08 });
    escuro.add(caixaChanfrada(0.34, 0.46, 0.10, 0.02), { x: sx, y: 0.80, z: 0.28, rx: -0.18 });
    // Macanetas cromadas nas portas
    cromo.add(caixaChanfrada(0.04, 0.035, 0.16, 0.008), { x: Math.sign(sx) * (T.largTubo / 2 + 0.01), y: 0.72, z: 0.22 });
  }
  if (def.asa === 'alta') {
    const barraRoll = cacheGeo('barraRoll', () => new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8));
    cromo.add(barraRoll, { x: -0.46, y: 0.90, z: 0.52, rx: 0.32 });
    cromo.add(barraRoll, { x: 0.46, y: 0.90, z: 0.52, rx: 0.32 });
  }
  for (const u of [U_EIXO_DIANTEIRO, U_EIXO_TRASEIRO]) {
    const yFlare = Math.max(0.65, bordaSuperior(T.tubo, u).y - 0.05);
    for (const lado of [-1, 1]) {
      pintura.add(caixaChanfrada(0.24, 0.16, 0.92, 0.04), { x: lado * (X_RODA + 0.05), y: yFlare, z: -u });
      escuro.add(caixa(0.32, 0.42, 0.84), { x: lado * (X_RODA - 0.05), y: 0.42, z: -u });
    }
  }
  escuro.add(caixa(1.62, 0.14, 4.05), { y: 0.16 });
  carbono.add(caixaChanfrada(1.96, 0.045, 0.36, 0.01), { y: 0.20, z: -2.12 });
  for (const lado of [-1, 1]) {
    carbono.add(caixa(0.14, 0.03, 0.24), { x: lado * 0.96, y: 0.30, z: -2.02, rz: lado * -0.25 });
    carbono.add(caixaChanfrada(0.16, 0.05, 2.25, 0.01), { x: lado * 0.96, y: 0.20, z: 0.02 });
  }
  escuro.add(caixaChanfrada(T.grade.l, T.grade.a, 0.10, 0.015), { y: T.grade.y, z: -2.21 });
  for (const lado of [-1, 1]) {
    escuro.add(caixaChanfrada(0.36, T.grade.a * 0.85, 0.08, 0.01), { x: lado * 0.68, y: T.grade.y, z: -2.18, ry: lado * -0.18 });
  }
  const F = T.farol;
  for (const lado of [-1, 1]) {
    escuro.add(caixa(F.l + 0.04, F.a + 0.03, F.p), { x: lado * F.x, y: F.y, z: -F.u, rx: F.incl });
    cromo.add(caixa(F.l * 0.85, F.a * 0.55, 0.04), { x: lado * F.x, y: F.y, z: -F.u - 0.02, rx: F.incl });
    farois.add(caixa(F.l, F.a * 0.45, 0.05), { x: lado * F.x, y: F.y - 0.01, z: -F.u - 0.04, rx: F.incl });
    const olhoAnjo = cacheGeo('olhoAnjo', () => new THREE.TorusGeometry(0.042, 0.011, 8, 16));
    farois.add(olhoAnjo, { x: lado * F.x - lado * 0.09, y: F.y + 0.005, z: -F.u - 0.045, rx: F.incl });
    farois.add(olhoAnjo, { x: lado * F.x + lado * 0.09, y: F.y + 0.005, z: -F.u - 0.045, rx: F.incl });
    lentes.add(caixaChanfrada(F.l + 0.04, F.a + 0.03, 0.06, 0.01), { x: lado * F.x, y: F.y, z: -F.u - 0.05, rx: F.incl });
  }
  const L = T.lanterna;
  if (L.x === 0) {
    escuro.add(caixa(L.l + 0.06, L.a + 0.04, 0.07), { y: L.y, z: 2.21 });
    lanternas.add(caixa(L.l, L.a * 0.72, 0.05), { y: L.y, z: 2.23 });
  } else {
    for (const lado of [-1, 1]) {
      escuro.add(caixa(L.l + 0.05, L.a + 0.04, 0.07), { x: lado * L.x, y: L.y, z: 2.21 });
      lanternas.add(caixa(L.l, L.a * 0.75, 0.05), { x: lado * L.x, y: L.y, z: 2.23 });
    }
  }
  const ponteira = cacheGeo('ponteiraEscape', () => { const g = new THREE.CylinderGeometry(0.058, 0.064, 0.24, 14); g.rotateX(Math.PI / 2); return g; });
  for (const lado of [-1, 1]) {
    carbono.add(caixa(0.11, 0.035, 0.06), { x: lado * (T.largCabine / 2 + 0.04), y: T.espelho[1] - 0.02, z: -T.espelho[0] });
    pintura.add(caixaChanfrada(0.16, 0.085, 0.18, 0.02), { x: lado * (T.largCabine / 2 + 0.11), y: T.espelho[1] + 0.01, z: -T.espelho[0] });
    const offsetsEscape = T.escape.quadruplo ? [-0.075, 0.075] : [0];
    for (const off of offsetsEscape) {
      (T.escape.quadruplo ? titanio : cromo).add(ponteira, { x: lado * T.escape.x + off, y: T.escape.y, z: 2.27 });
    }
  }
  if (def.asa) {
    const asaZ = def.hatch ? T.asaZHatch : T.asaZ;
    adicionarAsa(pintura, carbono, lanternas, def.asa, bordaSuperior(T.tubo, -asaZ).y, asaZ);
  }
  if (def.scoop && T.scoopU) adicionarScoop(pintura, carbono, T.tubo, T.scoopU);
  if (def.difusor) adicionarDifusor(carbono);
  if (T.entradasLaterais) {
    for (const lado of [-1, 1]) carbono.add(caixaChanfrada(0.12, 0.24, 0.68, 0.015), { x: lado * (T.largTubo / 2 - 0.01), y: 0.50, z: 0.44 });
  }
  if (T.ventilacaoMotor) planoNaAresta(carbono, T.tubo[6], T.tubo[7], 0.12, 0.78, 0.88, 0.016);
  if (def.faixa) adicionarFaixas(faixas, T, cabine, def);
  const tinta = cacheMat(`tintaFisica:${def.cor}:${!!def.fosco}`, () =>
    new THREE.MeshPhysicalMaterial({
      color: def.cor, metalness: def.fosco ? 0.22 : 0.68, roughness: def.fosco ? 0.68 : 0.20,
      clearcoat: def.fosco ? 0.18 : 1.0, clearcoatRoughness: def.fosco ? 0.45 : 0.05, envMapIntensity: def.fosco ? 0.7 : 1.65, reflectivity: 1.0,
    })
  );
  const matFaixa = def.faixa
    ? cacheMat(`faixaFisica:${def.corFaixa}`, () => new THREE.MeshPhysicalMaterial({
        color: def.corFaixa, metalness: 0.35, roughness: 0.28, clearcoat: 0.9,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }))
    : null;
  [
    malhaEstatica(pintura, tinta, 'pintura', true),
    malhaEstatica(vidro, MAT.vidro, 'vidros'),
    malhaEstatica(lentes, MAT.lenteFarol, 'lentes_farois'),
    malhaEstatica(carbono, MAT.carbono, 'fibra_carbono'),
    malhaEstatica(escuro, MAT.escuro, 'pecas_escuras'),
    malhaEstatica(cromo, MAT.cromo, 'cromados'),
    malhaEstatica(titanio, MAT.titanioQueimado, 'escapamento_titanio'),
    malhaEstatica(farois, def.farol === 'azul' ? MAT.farolAzul : MAT.farolBranco, 'farois'),
    malhaEstatica(lanternas, MAT.lanterna, 'lanternas'),
    matFaixa ? malhaEstatica(faixas, matFaixa, 'faixas') : null,
  ].forEach((m) => { if (m) carro.add(m); });
  const rodas = [];
  const geoPneu = geometriaPneuLathe(), geoAro = geometriaAro5RaiosDuplos(), geoDisco = geometriaDiscoFreio(), geoPinca = geometriaPincaFreio();
  const matAro = cacheMat(`aroFisico:${def.aro}`, () => new THREE.MeshStandardMaterial({ color: def.aro, metalness: 0.92, roughness: 0.18 }));
  const matPinca = cacheMat(`pinca:${T.pincaCor}`, () => new THREE.MeshStandardMaterial({ color: T.pincaCor, metalness: 0.65, roughness: 0.28 }));
  for (const u of [U_EIXO_DIANTEIRO, U_EIXO_TRASEIRO]) {
    for (const lado of [-1, 1]) {
      const conjuntoRoda = new THREE.Group();
      conjuntoRoda.position.set(lado * X_RODA, RAIO_RODA, -u);
      const pinca = new THREE.Mesh(geoPinca, matPinca);
      pinca.position.set(lado * 0.06, 0.08, u > 0 ? 0.11 : -0.11);
      conjuntoRoda.add(pinca);
      const pivo = new THREE.Group();
      pivo.name = 'roda';
      const malhaPneu = new THREE.Mesh(geoPneu, MAT.pneu);
      const malhaDisco = new THREE.Mesh(geoDisco, MAT.discoFreio);
      const malhaAro = new THREE.Mesh(geoAro, matAro);
      if (lado < 0) malhaAro.rotation.y = Math.PI;
      pivo.add(malhaPneu, malhaDisco, malhaAro);
      conjuntoRoda.add(pivo);
      carro.add(conjuntoRoda);
      rodas.push(pivo);
    }
  }
  const chamasExt = new Coletor(), chamasInt = new Coletor();
  for (const lado of [-1, 1]) {
    const offsetsEscape = T.escape.quadruplo ? [-0.075, 0.075] : [0];
    for (const off of offsetsEscape) {
      chamasExt.add(coneChama(0.068), { x: lado * T.escape.x + off });
      chamasInt.add(coneChama(0.038), { x: lado * T.escape.x + off });
    }
  }
  const criarChama = (coletor, cor, ordem) => {
    const mat = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(coletor.construir(), mat);
    m.position.set(0, T.escape.y, Z_PONTA_ESCAPE);
    m.scale.set(1, 1, 0.01); m.visible = false; m.renderOrder = ordem;
    return m;
  };
  const chamaExterna = criarChama(chamasExt, 0xff6d00, 3);
  const chamaInterna = criarChama(chamasInt, 0x00e5ff, 4);
  carro.add(chamaExterna, chamaInterna);
  if (def.neon !== null) {
    const geoGlow = cacheGeo('glowRealista', () => { const g = new THREE.PlaneGeometry(2.85, 5.4); g.rotateX(-Math.PI / 2); return g; });
    const glow = new THREE.Mesh(geoGlow, materialGlow(def.neon));
    glow.position.y = 0.025; glow.renderOrder = 1; glow.matrixAutoUpdate = false; glow.updateMatrix();
    carro.add(glow);
  }
  let marcador = null;
  if (def.jogador) {
    const destaque = new THREE.Group();
    const anel = new THREE.Mesh(
      cacheGeo('anelJogador', () => new THREE.RingGeometry(2.05, 2.22, 32, 1)),
      cacheMat('anelJogador', () => new THREE.MeshBasicMaterial({ color: 0xffc933, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
    );
    anel.rotation.x = -Math.PI / 2; anel.scale.set(0.68, 1.22, 1); anel.position.y = 0.035; anel.renderOrder = 1;
    destaque.add(anel);
    if (CONFIG.marcadorJogador) {
      marcador = new THREE.Mesh(
        cacheGeo('marcadorJogador', () => { const g = new THREE.ConeGeometry(0.20, 0.42, 4); g.rotateX(Math.PI); return g; }),
        cacheMat('marcadorJogador', () => new THREE.MeshBasicMaterial({ color: 0xffc933 }))
      );
      marcador.position.y = 2.05;
      destaque.add(marcador);
    }
    if (CONFIG.pointLightJogador && def.neon !== null) {
      const luz = new THREE.PointLight(def.neon, CONFIG.intensidadePointLight, 9, 2);
      luz.position.set(0, 0.3, 0);
      destaque.add(luz);
    }
    carro.add(destaque);
  }
  carro.userData = { indice, nome: def.nome, tipo: def.tipo, ehJogador: !!def.jogador, rodas, chamas: { externa: chamaExterna, interna: chamaInterna }, marcador, nitroNivel: 0, tempo: 0 };
  return carro;
}
export function criarFrota22Carros() {
  return LISTA_CARROS.map((def, i) => construirCarro(def, i));
}
export function criarPreviewCarro(indice) {
  const idx = Math.max(0, Math.min(LISTA_CARROS.length - 1, indice || 0));
  return construirCarro({ ...LISTA_CARROS[idx], jogador: false }, idx);
}
export function animarRodasENitro(carroGroup, velocidadeKmh, nitroAtivo, delta) {
  const u = carroGroup && carroGroup.userData;
  if (!u || !u.rodas) return;
  const dt = Number.isFinite(delta) && delta > 0 ? delta : 0;
  const passo = (velocidadeKmh / 3.6 / RAIO_RODA) * dt;
  for (const roda of u.rodas) roda.rotation.x = (roda.rotation.x - passo) % (Math.PI * 2);
  const alvo = nitroAtivo ? 1 : 0;
  u.nitroNivel += (alvo - u.nitroNivel) * Math.min(1, dt * 14);
  const n = u.nitroNivel, { externa, interna } = u.chamas, aceso = n > 0.02;
  externa.visible = aceso; interna.visible = aceso;
  if (aceso) {
    const tremor = 0.85 + Math.random() * 0.3, espessura = 0.65 + 0.6 * n;
    externa.scale.set(espessura, espessura, 1.05 * n * tremor);
    interna.scale.set(espessura, espessura, 0.68 * n * (0.9 + Math.random() * 0.2));
    externa.material.opacity = 0.38 + 0.62 * n;
    interna.material.opacity = 0.55 + 0.45 * n;
  }
  if (u.marcador) {
    u.tempo += dt;
    u.marcador.position.y = 2.05 + Math.sin(u.tempo * 3) * 0.08;
    u.marcador.rotation.y += dt * 1.5;
  }
}
export function contarTriangulosFrota(frota) {
  let total = 0;
  for (const carro of frota) {
    carro.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      total += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
  }
  return total;
}
