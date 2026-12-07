import { criarFrota22Carros } from '../game/carros3D.js';
import { FAIXAS_X, DISTANCIA_PISTA } from '../game/corrida.js';

async function importarLib(nome, global) {
  try {
    return await import(nome);
  } catch (err) {
    if (typeof window !== 'undefined' && window[global]) return window[global];
    throw err;
  }
}

const THREE = await importarLib('three', 'THREE');

/* 'auto' detecta a frente do modelo; use '+z' ou '-z' para forçar se algum carro aparecer de ré. */
const FRENTE_DO_MODELO = 'auto';
const COMPRIMENTO_ALVO = 4.4;
const LARGURA_ESTRADA = 11.2;
const COR_FOG = 0x2b0f54;
const COR_PORTAL = [0x22e6ff, 0xff2bd6, 0xffd23f];
const LETRAS = ['A', 'B', 'C'];

function cssDe(hex) {
  return '#' + hex.toString(16).padStart(6, '0');
}

function srgb(tex) {
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function canvasTex(w, h, desenhar) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  desenhar(c.getContext('2d'), w, h);
  return srgb(new THREE.CanvasTexture(c));
}

function descartar(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach((m) => {
      if (m.map) m.map.dispose();
      m.dispose();
    });
  });
}

function criarRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  const el = renderer.domElement;
  el.style.width = '100%';
  el.style.height = '100%';
  el.style.display = 'block';
  container.appendChild(el);
  return renderer;
}

function tamanhoDe(container) {
  return {
    w: Math.max(2, container.clientWidth || window.innerWidth),
    h: Math.max(2, container.clientHeight || window.innerHeight),
  };
}

/* ---------- frota (carros3D.js) ---------- */

function extrairObj(x) {
  if (!x) return null;
  if (x.isObject3D) return x;
  const chaves = ['grupo', 'group', 'mesh', 'obj', 'objeto', 'carro', 'modelo', 'model', 'car', 'raiz'];
  for (const k of chaves) if (x[k] && x[k].isObject3D) return x[k];
  for (const v of Object.values(x)) if (v && v.isObject3D) return v;
  return null;
}

function obterFrota() {
  let bruto;
  try {
    bruto = criarFrota22Carros();
  } catch (err) {
    console.error('[motor3d] criarFrota22Carros falhou:', err);
    return [];
  }
  let lista = [];
  if (Array.isArray(bruto)) lista = bruto;
  else if (bruto && bruto.isObject3D) lista = bruto.children.slice();
  else if (bruto && typeof bruto === 'object') lista = Object.values(bruto);
  return lista.map(extrairObj);
}

function carroFallback(cor) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: cor || 0xcc2244, roughness: 0.5, metalness: 0.3 });
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 4.3), mat);
  corpo.position.y = 0.55;
  const cabine = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.8), new THREE.MeshStandardMaterial({ color: 0x111122 }));
  cabine.position.set(0, 1.05, 0.3);
  g.add(corpo, cabine);
  return g;
}

function detectarFrente(raiz) {
  if (FRENTE_DO_MODELO === '+z') return 1;
  if (FRENTE_DO_MODELO === '-z') return -1;
  raiz.updateMatrixWorld(true);
  const pts = [];
  const v = new THREE.Vector3();
  raiz.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
    const pos = o.geometry.attributes.position;
    const passo = Math.max(1, Math.floor(pos.count / 400));
    for (let i = 0; i < pos.count; i += passo) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      pts.push(v.z, v.y);
    }
  });
  if (pts.length < 40) return 1;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    if (pts[i] < minZ) minZ = pts[i];
    if (pts[i] > maxZ) maxZ = pts[i];
  }
  const lim = (maxZ - minZ) * 0.3;
  let sMais = 0;
  let nMais = 0;
  let sMenos = 0;
  let nMenos = 0;
  for (let i = 0; i < pts.length; i += 2) {
    if (pts[i] > maxZ - lim) {
      sMais += pts[i + 1];
      nMais++;
    } else if (pts[i] < minZ + lim) {
      sMenos += pts[i + 1];
      nMenos++;
    }
  }
  if (!nMais || !nMenos) return 1;
  return sMais / nMais < sMenos / nMenos ? 1 : -1;
}

/* Embrulha o modelo: frente voltada para -Z, comprimento normalizado, apoiado em y=0 e centrado. */
function prepararCarro(obj) {
  if (obj.parent) obj.parent.remove(obj);
  obj.visible = true;
  const raiz = new THREE.Group();
  const pivo = new THREE.Group();
  pivo.add(obj);
  raiz.add(pivo);

  const frente = detectarFrente(raiz);
  pivo.rotation.y = frente > 0 ? Math.PI : 0;
  raiz.updateMatrixWorld(true);

  let box = new THREE.Box3().setFromObject(raiz);
  const tam = box.getSize(new THREE.Vector3());
  if (tam.z > 0.001) pivo.scale.multiplyScalar(COMPRIMENTO_ALVO / tam.z);
  raiz.updateMatrixWorld(true);

  box = new THREE.Box3().setFromObject(raiz);
  const centro = box.getCenter(new THREE.Vector3());
  pivo.position.x -= centro.x;
  pivo.position.z -= centro.z;
  pivo.position.y -= box.min.y;
  raiz.updateMatrixWorld(true);

  const rodas = [];
  const vistos = new Set();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    if (!/roda|wheel|pneu|tire|tyre/i.test(o.name || '')) return;
    let p = o.parent;
    while (p) {
      if (vistos.has(p)) return;
      p = p.parent;
    }
    vistos.add(o);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const s = o.geometry.boundingBox.getSize(new THREE.Vector3());
    const eixo = new THREE.Vector3(s.x <= s.y && s.x <= s.z ? 1 : 0, s.y < s.x && s.y <= s.z ? 1 : 0, s.z < s.x && s.z < s.y ? 1 : 0);
    if (eixo.lengthSq() === 0) eixo.set(1, 0, 0);
    rodas.push({ obj: o, eixo });
  });

  return { raiz, pivo, rodas, comprimento: COMPRIMENTO_ALVO, px: 0 };
}

function girarRodas(v, ang) {
  for (const r of v.rodas) r.obj.rotateOnAxis(r.eixo, ang);
}

/* ---------- Garagem ---------- */

export class PreviewGaragem3D {
  constructor(container) {
    this.container = container;
    this.renderer = criarRenderer(container);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0618);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.camera.position.set(5.2, 2.4, 6.4);
    this.camera.lookAt(0, 0.8, 0);

    this.luzAmb = new THREE.AmbientLight(0xaaa0ff, 0.7);
    this.luzDir = new THREE.DirectionalLight(0xffffff, 1.4);
    this.luzDir.position.set(4, 8, 5);
    this.luzRim = new THREE.DirectionalLight(0xff2bd6, 1.1);
    this.luzRim.position.set(-6, 3, -5);
    this.scene.add(this.luzAmb, this.luzDir, this.luzRim);

    const disco = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.8, 0.2, 48),
      new THREE.MeshStandardMaterial({ color: 0x14102a, metalness: 0.6, roughness: 0.4 })
    );
    disco.position.y = -0.1;
    const aro = new THREE.Mesh(
      new THREE.TorusGeometry(3.7, 0.05, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x22e6ff })
    );
    aro.rotation.x = Math.PI / 2;
    this.scene.add(disco, aro);

    this.giro = new THREE.Group();
    this.scene.add(this.giro);

    this.frota = obterFrota();
    this.carros = new Map();
    this.atual = null;
    this.ativo = true;
    this.t0 = performance.now();

    this._ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.redimensionar()) : null;
    if (this._ro) this._ro.observe(container);
    this.redimensionar();
    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }

  redimensionar() {
    const { w, h } = tamanhoDe(this.container);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  mostrar(idx, bloqueado) {
    if (this.atual) this.atual.raiz.visible = false;
    let v = this.carros.get(idx);
    if (!v) {
      const base = this.frota[idx] || carroFallback();
      v = prepararCarro(base);
      this.giro.add(v.raiz);
      this.carros.set(idx, v);
    }
    v.raiz.visible = true;
    this.atual = v;
    this.giro.rotation.y = 0.6;
    this.luzAmb.intensity = bloqueado ? 0.12 : 0.7;
    this.luzDir.intensity = bloqueado ? 0.25 : 1.4;
    this.luzRim.intensity = bloqueado ? 0.35 : 1.1;
  }

  _loop(agora) {
    if (!this.ativo) return;
    this._raf = requestAnimationFrame(this._loop);
    const t = (agora - this.t0) / 1000;
    this.giro.rotation.y += 0.011;
    this.camera.position.y = 2.4 + Math.sin(t * 0.7) * 0.15;
    this.camera.lookAt(0, 0.8, 0);
    this.renderer.render(this.scene, this.camera);
  }

  destruir() {
    this.ativo = false;
    cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    descartar(this.scene);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
  }
}

/* ---------- Pista ---------- */

function texturaCeu() {
  return canvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#05020f');
    gr.addColorStop(0.55, '#150838');
    gr.addColorStop(1, '#2b0f54');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
}

function texturaSol() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffe45e');
    gr.addColorStop(0.5, '#ff7a3d');
    gr.addColorStop(1, '#ff2bd6');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 7; i++) {
      const y = h * 0.5 + i * 15;
      g.fillRect(0, y, w, 2 + i * 1.6);
    }
  });
}

function texturaEstrada(renderer) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#0c0a1c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 160; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    const u = (m) => (0.5 + m / LARGURA_ESTRADA) * w;
    g.fillStyle = '#ff2bd6';
    g.fillRect(u(-4.8) - 2, 0, 4, h);
    g.fillStyle = '#22e6ff';
    g.fillRect(u(4.8) - 2, 0, 4, h);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (const m of [-1.6, 1.6]) g.fillRect(u(m) - 2, h * 0.08, 4, h * 0.34);
    for (const m of [-1.6, 1.6]) g.fillRect(u(m) - 2, h * 0.58, 4, h * 0.34);
  });
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, (DISTANCIA_PISTA + 400) / 16);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function texturaGrade(renderer, comprimento) {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#12062a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d61fb4';
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(60, comprimento / 10);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function texturaXadrez() {
  return canvasTex(128, 32, (g, w, h) => {
    const n = 16;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? '#ffffff' : '#111111';
        g.fillRect((x * w) / n, (y * h) / 4, w / n, h / 4);
      }
    }
  });
}

function desenharPortal(tex, letra, texto, cor) {
  const c = tex.image;
  const g = c.getContext('2d');
  const w = c.width;
  const h = c.height;
  const css = cssDe(cor);
  g.clearRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(0,0,0,0.15)');
  gr.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = css;
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = css;
  g.textAlign = 'center';
  g.font = 'bold 150px "Trebuchet MS", Arial, sans-serif';
  g.shadowColor = css;
  g.shadowBlur = 28;
  g.fillText(letra, w / 2, 165);
  g.shadowBlur = 0;
  g.fillStyle = '#ffffff';
  g.font = 'bold 27px "Trebuchet MS", Arial, sans-serif';
  const palavras = String(texto).split(/\s+/);
  const linhas = [];
  let atual = '';
  for (const p of palavras) {
    const teste = atual ? atual + ' ' + p : p;
    if (g.measureText(teste).width > w - 36 && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = teste;
  }
  if (atual) linhas.push(atual);
  const max = 5;
  const vis = linhas.slice(0, max);
  if (linhas.length > max) vis[max - 1] = vis[max - 1].replace(/.{0,2}$/, '') + '…';
  vis.forEach((l, i) => g.fillText(l, w / 2, 225 + i * 34));
  tex.needsUpdate = true;
}

function criarPortal(cor) {
  const grupo = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 400;
  const tex = srgb(new THREE.CanvasTexture(canvas));
  const painel = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 4.6),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  painel.position.y = 2.5;
  grupo.add(painel);
  const matF = new THREE.MeshBasicMaterial({ color: cor, fog: false });
  const barra = (w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), matF);
    m.position.set(x, y, 0);
    grupo.add(m);
  };
  barra(0.14, 4.8, -1.55, 2.5);
  barra(0.14, 4.8, 1.55, 2.5);
  barra(3.2, 0.14, 0, 4.85);
  barra(3.2, 0.1, 0, 0.1);
  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 12),
    new THREE.MeshBasicMaterial({
      color: cor,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = 0.04;
  grupo.add(chao);
  grupo.visible = false;
  return { grupo, tex, painel, chao, cor };
}

export class MotorPista3D {
  constructor(container) {
    this.container = container;
    this.renderer = criarRenderer(container);
    this.scene = new THREE.Scene();
    this.scene.background = texturaCeu();
    this.scene.fog = new THREE.Fog(COR_FOG, 60, 420);
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 700);
    this.fov = 62;
    this.shake = 0;
    this.tempo = 0;
    this.camPos = new THREE.Vector3(0, 3.3, 9);
    this.camX = 0;
    this.camDist = 8.8;
    this.portalId = -1;
    this.frota = obterFrota();
    this.jogador = null;
    this.rivais = [];
    this.ativo = true;

    this._luzes();
    this._cenario();
    this._portais();
    this._faiscas();
    this._linhasVelocidade();

    this._ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.redimensionar()) : null;
    if (this._ro) this._ro.observe(container);
    this.redimensionar();
  }

  _luzes() {
    this.scene.add(new THREE.AmbientLight(0x9a8cff, 0.75));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(-6, 14, 10);
    const rim = new THREE.DirectionalLight(0xff2bd6, 0.9);
    rim.position.set(8, 5, -12);
    this.scene.add(dir, rim);
  }

  _cenario() {
    const comp = DISTANCIA_PISTA + 400;
    const zCentro = -(DISTANCIA_PISTA + 400) / 2 + 60;

    const estrada = new THREE.Mesh(
      new THREE.PlaneGeometry(LARGURA_ESTRADA, comp),
      new THREE.MeshBasicMaterial({ map: texturaEstrada(this.renderer) })
    );
    estrada.rotation.x = -Math.PI / 2;
    estrada.position.set(0, 0, zCentro);
    this.scene.add(estrada);

    const chao = new THREE.Mesh(
      new THREE.PlaneGeometry(600, comp),
      new THREE.MeshBasicMaterial({ map: texturaGrade(this.renderer, comp) })
    );
    chao.rotation.x = -Math.PI / 2;
    chao.position.set(0, -0.06, zCentro);
    this.scene.add(chao);

    const matMag = new THREE.MeshBasicMaterial({ color: 0xff2bd6 });
    const matCia = new THREE.MeshBasicMaterial({ color: 0x22e6ff });
    const geoMur = new THREE.BoxGeometry(0.3, 0.7, comp);
    const murE = new THREE.Mesh(geoMur, matMag);
    murE.position.set(-LARGURA_ESTRADA / 2 - 0.15, 0.35, zCentro);
    const murD = new THREE.Mesh(geoMur, matCia);
    murD.position.set(LARGURA_ESTRADA / 2 + 0.15, 0.35, zCentro);
    this.scene.add(murE, murD);

    this.sol = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      new THREE.MeshBasicMaterial({ map: texturaSol(), transparent: true, fog: false, depthWrite: false })
    );
    this.sol.renderOrder = -2;
    this.scene.add(this.sol);

    const N = 320;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const el = 0.12 + Math.random() * 0.9;
      const r = 480;
      pos[i * 3] = Math.cos(a) * Math.cos(el) * r;
      pos[i * 3 + 1] = Math.sin(el) * r * 0.5 + 30;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r;
    }
    const geoE = new THREE.BufferGeometry();
    geoE.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.estrelas = new THREE.Points(
      geoE,
      new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })
    );
    this.estrelas.frustumCulled = false;
    this.scene.add(this.estrelas);

    const geoPoste = new THREE.BoxGeometry(0.18, 7, 0.18);
    const geoLuz = new THREE.BoxGeometry(1.1, 0.22, 0.22);
    const matPoste = new THREE.MeshBasicMaterial({ color: 0x2a2450 });
    this.postes = [];
    const passoPoste = 36;
    const qtdPostes = 26;
    for (let lado = 0; lado < 2; lado++) {
      for (let i = 0; i < qtdPostes; i++) {
        const g = new THREE.Group();
        const poste = new THREE.Mesh(geoPoste, matPoste);
        poste.position.y = 3.5;
        const luz = new THREE.Mesh(geoLuz, lado ? matCia : matMag);
        luz.position.set(lado ? -0.5 : 0.5, 7, 0);
        g.add(poste, luz);
        g.position.set((lado ? 1 : -1) * (LARGURA_ESTRADA / 2 + 1.4), 0, 20 - i * passoPoste);
        this.scene.add(g);
        this.postes.push(g);
      }
    }
    this.cicloPostes = passoPoste * qtdPostes;

    const geoPredio = new THREE.BoxGeometry(1, 1, 1);
    const matPredio = new THREE.MeshBasicMaterial({ color: 0x120a2c });
    this.predios = [];
    const qtdPredios = 44;
    this.cicloPredios = 22 * qtdPredios;
    for (let i = 0; i < qtdPredios; i++) {
      const cor = Math.random() < 0.5 ? 0xff2bd6 : 0x22e6ff;
      const g = new THREE.Group();
      const corpo = new THREE.Mesh(geoPredio, matPredio);
      const arestas = new THREE.LineSegments(
        new THREE.EdgesGeometry(geoPredio),
        new THREE.LineBasicMaterial({ color: cor })
      );
      g.add(corpo, arestas);
      this._posPredio(g, 20 - i * 22, i % 2 === 0 ? -1 : 1);
      this.scene.add(g);
      this.predios.push(g);
    }

    this.chegada = new THREE.Group();
    const matPilar = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 9, 0.5), matPilar);
      p.position.set(s * (LARGURA_ESTRADA / 2 + 0.6), 4.5, 0);
      this.chegada.add(p);
    }
    const xad = texturaXadrez();
    const faixa = new THREE.Mesh(
      new THREE.PlaneGeometry(LARGURA_ESTRADA + 1.7, 2.2),
      new THREE.MeshBasicMaterial({ map: xad, side: THREE.DoubleSide })
    );
    faixa.position.y = 8.2;
    this.chegada.add(faixa);
    const linha = new THREE.Mesh(
      new THREE.PlaneGeometry(LARGURA_ESTRADA, 1.4),
      new THREE.MeshBasicMaterial({ map: xad })
    );
    linha.rotation.x = -Math.PI / 2;
    linha.position.y = 0.03;
    this.chegada.add(linha);
    this.chegada.position.z = -DISTANCIA_PISTA;
    this.scene.add(this.chegada);
  }

  _posPredio(g, z, lado) {
    const larg = 5 + Math.random() * 8;
    const alt = 8 + Math.random() * 40;
    const prof = 5 + Math.random() * 9;
    g.scale.set(larg, alt, prof);
    g.position.set(lado * (LARGURA_ESTRADA / 2 + 14 + Math.random() * 45), alt / 2, z);
  }

  _portais() {
    this.portais = COR_PORTAL.map((c) => criarPortal(c));
    this.portais.forEach((p) => this.scene.add(p.grupo));
  }

  _faiscas() {
    const N = 120;
    this.fq = { N, i: 0, pos: new Float32Array(N * 3), vel: new Float32Array(N * 3), vida: new Float32Array(N) };
    for (let k = 0; k < N; k++) this.fq.pos[k * 3 + 1] = -100;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.fq.pos, 3));
    this.faiscasPts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xffc040,
        size: 0.35,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.faiscasPts.frustumCulled = false;
    this.scene.add(this.faiscasPts);
  }

  _emitir(x, y, z, n, forca) {
    const f = this.fq;
    for (let k = 0; k < n; k++) {
      const s = f.i++ % f.N;
      f.pos[s * 3] = x + (Math.random() - 0.5) * 1.2;
      f.pos[s * 3 + 1] = y + Math.random() * 0.4;
      f.pos[s * 3 + 2] = z + (Math.random() - 0.5) * 2;
      f.vel[s * 3] = (Math.random() - 0.5) * 12 * forca;
      f.vel[s * 3 + 1] = 2 + Math.random() * 7 * forca;
      f.vel[s * 3 + 2] = (Math.random() - 0.5) * 12 * forca;
      f.vida[s] = 0.4 + Math.random() * 0.5;
    }
  }

  _linhasVelocidade() {
    const N = 70;
    this.lv = { N, base: new Float32Array(N * 3) };
    for (let i = 0; i < N; i++) this._resetLinha(i, true);
    const pos = new Float32Array(N * 6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.lv.pos = pos;
    this.linhasObj = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        color: 0x9fefff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    this.linhasObj.frustumCulled = false;
    this.scene.add(this.linhasObj);
  }

  _resetLinha(i, inicial) {
    const b = this.lv.base;
    const lado = Math.random() < 0.5 ? -1 : 1;
    b[i * 3] = lado * (2.5 + Math.random() * 9);
    b[i * 3 + 1] = 0.4 + Math.random() * 7;
    b[i * 3 + 2] = inicial ? -Math.random() * 90 : -90 - Math.random() * 20;
  }

  redimensionar() {
    const { w, h } = tamanhoDe(this.container);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  iniciar(estado) {
    const montar = (idx, ehJogador) => {
      const base = this.frota[idx] || carroFallback();
      const v = prepararCarro(base);
      v.ehJogador = ehJogador;
      this.scene.add(v.raiz);
      return v;
    };
    this.jogador = montar(estado.jogador.idx, true);
    this.jogador.px = estado.jogador.x;

    const chama = new THREE.MeshBasicMaterial({
      color: 0x66ccff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const geoChama = new THREE.ConeGeometry(0.2, 1.6, 12);
    geoChama.rotateX(Math.PI / 2);
    this.chamas = [-0.5, 0.5].map((x) => {
      const m = new THREE.Mesh(geoChama, chama);
      m.position.set(x, 0.5, COMPRIMENTO_ALVO / 2 + 0.8);
      m.visible = false;
      this.jogador.raiz.add(m);
      return m;
    });

    this.escudo = new THREE.Mesh(
      new THREE.SphereGeometry(2.9, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0x22e6ff,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.escudo.position.y = 0.9;
    this.escudo.scale.set(0.85, 0.6, 1.25);
    this.escudo.visible = false;
    this.jogador.raiz.add(this.escudo);

    this.rivais = estado.rivais.map((r) => {
      const v = montar(r.idx, false);
      v.px = r.x;
      v.ref = r;
      return v;
    });
  }

  processarEventos(eventos) {
    for (const ev of eventos) {
      if (ev.tipo === 'colisao') {
        this.shake = Math.min(1.2, 0.45 + ev.forca * 0.8);
        this._emitir(ev.x, 0.6, -ev.z, ev.escudo ? 10 : 12 + Math.round(ev.forca * 24), 0.6 + ev.forca);
      } else if (ev.tipo === 'erro') {
        this.shake = Math.max(this.shake, 0.55);
      } else if (ev.tipo === 'nitroOn') {
        this.fov += 6;
      } else if (ev.tipo === 'acerto') {
        this.fov += 3;
      }
    }
  }

  _animarCarro(v, c, dt, ts, tempo) {
    v.raiz.position.set(c.x, 0, -c.z);
    if (dt > 0) {
      const vx = (c.x - v.px) / dt;
      v.px = c.x;
      v.vx = vx;
    }
    const vx = v.vx || 0;
    const yaw = Math.max(-0.28, Math.min(0.28, -vx * 0.03));
    const roll = Math.max(-0.12, Math.min(0.12, vx * 0.012));
    v.raiz.rotation.set(0, yaw, roll);
    if (c.stun > 0) v.raiz.rotation.y += Math.sin(tempo * 45) * 0.16;
    if (dt > 0) girarRodas(v, c.vel * 0.075 * ts * dt * 3.6);
  }

  renderizar(estado, dt, tempo) {
    if (!this.jogador) return;
    this.tempo = tempo;
    const j = estado.jogador;
    const ts = estado.timeScale;

    this._animarCarro(this.jogador, j, dt, ts, tempo);
    this.jogador.raiz.visible = !(j.imune > 0 && estado.fase === 'CORRENDO' && Math.floor(tempo * 16) % 2 === 0);

    const turbo = j.turbo > 0;
    const fogo = j.nitroAtivo || turbo;
    for (const c of this.chamas) {
      c.visible = fogo;
      if (fogo) {
        const f = 0.8 + Math.random() * 0.8;
        c.scale.set(1, 1, f * (turbo ? 1.5 : 1));
      }
    }
    this.escudo.visible = j.escudo > 0;
    if (j.escudo > 0) this.escudo.material.opacity = 0.16 + Math.sin(tempo * 8) * 0.06;

    for (const v of this.rivais) {
      const r = v.ref;
      const dz = r.z - j.z;
      const visivel = dz > -30 && dz < 280 && r.z < DISTANCIA_PISTA + 140;
      v.raiz.visible = visivel;
      if (visivel) this._animarCarro(v, r, dt, ts, tempo);
      else v.px = r.x;
    }

    this._atualizarPortais(estado, tempo);
    this._atualizarCamera(estado, dt, tempo);
    this._atualizarAmbiente(j, dt, ts);
    this._atualizarEfeitos(estado, dt);

    this.renderer.render(this.scene, this.camera);
  }

  _atualizarPortais(estado, tempo) {
    const p = estado.portal;
    if (!p.ativo || !p.pergunta) {
      this.portais.forEach((pt) => (pt.grupo.visible = false));
      this.portalId = -1;
      return;
    }
    if (this.portalId !== p.indice) {
      this.portalId = p.indice;
      this.portais.forEach((pt, i) => desenharPortal(pt.tex, LETRAS[i], p.pergunta.textos[i], pt.cor));
    }
    const pulso = Math.sin(tempo * 6);
    this.portais.forEach((pt, i) => {
      pt.grupo.visible = true;
      pt.grupo.position.set(FAIXAS_X[i], 0, -p.z);
      pt.painel.material.opacity = 0.72 + pulso * 0.12;
      pt.chao.material.opacity = 0.18 + (pulso + 1) * 0.07;
      pt.grupo.scale.y = 1 + pulso * 0.015;
    });
  }

  _atualizarCamera(estado, dt, tempo) {
    const j = estado.jogador;
    const cam = this.camera;
    const bullet = estado.portal.ativo;
    const nitro = j.nitroAtivo || j.turbo > 0;
    const k = dt > 0 ? 1 - Math.exp(-6 * dt) : 0;

    const distAlvo = nitro ? 10.6 : bullet ? 7.2 : 8.8;
    this.camDist += (distAlvo - this.camDist) * k;
    this.camX += (j.x * 0.6 - this.camX) * k;

    const razao = Math.min(1.2, j.vel / Math.max(1, j.velMax));
    let fovAlvo = 58 + razao * 6;
    if (nitro) fovAlvo += 14;
    if (bullet) fovAlvo -= 9;
    if (dt > 0) this.fov += (fovAlvo - this.fov) * (1 - Math.exp(-5 * dt));
    this.fov = Math.max(40, Math.min(100, this.fov));
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }

    if (dt > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
    const s = this.shake * this.shake * 0.55 + (nitro ? 0.035 : 0);
    const ox = (Math.random() - 0.5) * s;
    const oy = (Math.random() - 0.5) * s;

    cam.position.set(this.camX + ox, 3.3 + (bullet ? -0.35 : 0) + oy, -j.z + this.camDist);
    cam.lookAt(j.x * 0.75, 1.2, -j.z - 22);
    if (this.shake > 0.05) cam.rotateZ((Math.random() - 0.5) * this.shake * 0.05);
    cam.rotateZ(-(j.vx || 0) * 0.0035);
  }

  _atualizarAmbiente(j, dt, ts) {
    const cz = this.camera.position.z;
    this.sol.position.set(0, 70, cz - 520);
    this.estrelas.position.set(0, 0, cz);
    for (const p of this.postes) {
      if (p.position.z > cz + 30) p.position.z -= this.cicloPostes;
    }
    for (const b of this.predios) {
      if (b.position.z > cz + 40) this._posPredio(b, b.position.z - this.cicloPredios, b.position.x < 0 ? -1 : 1);
    }
  }

  _atualizarEfeitos(estado, dt) {
    const j = estado.jogador;
    const f = this.fq;
    if (dt > 0) {
      for (let k = 0; k < f.N; k++) {
        if (f.vida[k] <= 0) continue;
        f.vida[k] -= dt;
        if (f.vida[k] <= 0) {
          f.pos[k * 3 + 1] = -100;
          continue;
        }
        f.vel[k * 3 + 1] -= 18 * dt;
        f.pos[k * 3] += f.vel[k * 3] * dt;
        f.pos[k * 3 + 1] = Math.max(0.02, f.pos[k * 3 + 1] + f.vel[k * 3 + 1] * dt);
        f.pos[k * 3 + 2] += f.vel[k * 3 + 2] * dt;
      }
      this.faiscasPts.geometry.attributes.position.needsUpdate = true;
    }

    const nitro = j.nitroAtivo || j.turbo > 0;
    const intens = nitro ? 0.75 : Math.max(0, (j.vel / j.velMax - 0.85) * 1.2);
    const alvoOp = estado.portal.ativo ? intens * 0.3 : intens;
    const mat = this.linhasObj.material;
    mat.opacity += (alvoOp - mat.opacity) * (dt > 0 ? Math.min(1, dt * 6) : 0);
    if (mat.opacity > 0.01) {
      const cz = this.camera.position.z;
      const v = (j.vel / 3.6) * 0.34 * estado.timeScale + 30;
      const comp = 2 + (nitro ? 6 : 3);
      const lv = this.lv;
      for (let i = 0; i < lv.N; i++) {
        if (dt > 0) lv.base[i * 3 + 2] += v * dt;
        if (lv.base[i * 3 + 2] > 6) this._resetLinha(i, false);
        const x = lv.base[i * 3];
        const y = lv.base[i * 3 + 1];
        const z = lv.base[i * 3 + 2];
        lv.pos[i * 6] = x + this.camX;
        lv.pos[i * 6 + 1] = y;
        lv.pos[i * 6 + 2] = cz + z;
        lv.pos[i * 6 + 3] = x + this.camX;
        lv.pos[i * 6 + 4] = y;
        lv.pos[i * 6 + 5] = cz + z - comp;
      }
      this.linhasObj.geometry.attributes.position.needsUpdate = true;
    }
  }

  destruir() {
    this.ativo = false;
    if (this._ro) this._ro.disconnect();
    descartar(this.scene);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
  }
}