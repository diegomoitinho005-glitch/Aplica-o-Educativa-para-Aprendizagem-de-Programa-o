import * as THREE from "three";
const POSICAO_X_FAIXAS = [-3.2, 0, 3.2];
export class MotorPista3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    const w = this.container.clientWidth || 920;
    const h = this.container.clientHeight || 330;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060913);
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.5, 180);
    this.camera.position.set(0, 3.1, 6.8);
    this.camera.lookAt(0, 0.9, -15);
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(1);
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);
    this.scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.2));
    const luz = new THREE.DirectionalLight(0xffffff, 1.2);
    luz.position.set(10, 20, 10);
    this.scene.add(luz);
    this.faixasPista = [];
    this.zebras = [];
    this.predios = [];
    this.chamasNitro = [];
    this.poolBots = [];
    this.poolCaixas = [];
    this.poolArmadilhas = [];
    this.tempo = 0;
    this.construirPistaUrbana();
    this.carroGroup = this.criarCarroIconico("SKYLINE", true);
    this.carroGroup.position.set(0, 0, 1.5);
    this.scene.add(this.carroGroup);
    this.escudoMesh = new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true }));
    this.escudoMesh.position.y = 0.8;
    this.escudoMesh.visible = false;
    this.carroGroup.add(this.escudoMesh);
    this.criarPoolsObjetos();
    window.addEventListener("resize", () => this.redimensionar());
  }
  construirPistaUrbana() {
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ color: 0x070a12 }));
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.02;
    this.scene.add(chao);
    const pista = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 220), new THREE.MeshLambertMaterial({ color: 0x161b26 }));
    pista.rotation.x = -Math.PI / 2;
    pista.position.z = -90;
    this.scene.add(pista);
    const faixaGeo = new THREE.PlaneGeometry(0.22, 3.2);
    const faixaMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const zebraGeo = new THREE.BoxGeometry(0.55, 0.05, 4);
    for (let i = 0; i < 24; i++) {
      const z = 12 - i * 8;
      const f1 = new THREE.Mesh(faixaGeo, faixaMat);
      f1.rotation.x = -Math.PI / 2;
      f1.position.set(-1.6, 0.01, z);
      const f2 = new THREE.Mesh(faixaGeo, faixaMat);
      f2.rotation.x = -Math.PI / 2;
      f2.position.set(1.6, 0.01, z);
      this.scene.add(f1, f2);
      this.faixasPista.push(f1, f2);
      const guiaMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00e5ff : 0x1e293b });
      const zE = new THREE.Mesh(zebraGeo, guiaMat);
      zE.position.set(-5.6, 0.02, z);
      const zD = new THREE.Mesh(zebraGeo, guiaMat);
      zD.position.set(5.6, 0.02, z);
      this.scene.add(zE, zD);
      this.zebras.push(zE, zD);
      if (i % 3 === 0) {
        const bloco = this.criarBlocoCidade(z, i);
        this.scene.add(bloco);
        this.predios.push(bloco);
      }
    }
  }
  criarBlocoCidade(z, indice) {
    const grupo = new THREE.Group();
    const alt = 12 + (indice % 3) * 6;
    const pMat = new THREE.MeshLambertMaterial({ color: 0x0b101d });
    const jMat = new THREE.MeshBasicMaterial({ color: indice % 2 === 0 ? 0xff3d00 : 0x00e5ff });
    [-11.6, 11.6].forEach((x) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(6, alt, 6), pMat);
      p.position.set(x, alt / 2, 0);
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.15, alt * 0.75, 0.4), jMat);
      j.position.set(x > 0 ? x - 3.05 : x + 3.05, alt / 2, 0);
      grupo.add(p, j);
    });
    grupo.position.z = z;
    return grupo;
  }
  criarCarroIconico(modelo, isJogador) {
    const grupo = new THREE.Group();
    const configs = {
      SKYLINE: { body: 0xcbd5e1, faixa: 0x0284c7, neon: 0x00e5ff },
      ECLIPSE: { body: 0x22c55e, faixa: 0x0f172a, neon: 0x4ade80 },
      SUPRA:   { body: 0xf97316, faixa: 0xfacc15, neon: 0xfb923c },
      CHARGER: { body: 0x090d16, faixa: 0x334155, neon: 0xff3d00 },
      RX7:     { body: 0xe11d48, faixa: 0x090d16, neon: 0xfb7185 }
    };
    const cfg = configs[modelo] || configs.SKYLINE;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.46, 4.4), new THREE.MeshLambertMaterial({ color: cfg.body }));
    base.position.y = 0.46;
    const faixa = new THREE.Mesh(new THREE.BoxGeometry(2.09, 0.14, 3.6), new THREE.MeshLambertMaterial({ color: cfg.faixa }));
    faixa.position.y = 0.48;
    const neon = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.06, 4.1), new THREE.MeshBasicMaterial({ color: cfg.neon }));
    neon.position.y = 0.22;
    const cabine = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.45, 1.9), new THREE.MeshLambertMaterial({ color: 0x020617 }));
    cabine.position.set(0, 0.91, 0.15);
    const asa = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.12, 0.44), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
    asa.position.set(0, 1.1, 1.96);
    const led = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.13, 0.08), new THREE.MeshBasicMaterial({ color: 0xff1744 }));
    led.position.set(0, 0.58, 2.21);
    grupo.add(base, faixa, neon, cabine, asa, led);
    if (isJogador) {
      const chamaGeo = new THREE.ConeGeometry(0.2, 1.8, 8);
      chamaGeo.rotateX(Math.PI / 2);
      const chamaMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
      [-0.48, 0.48].forEach((x) => {
        const ch = new THREE.Mesh(chamaGeo, chamaMat);
        ch.position.set(x, 0.34, 3.0);
        ch.visible = false;
        grupo.add(ch);
        this.chamasNitro.push(ch);
      });
    }
    return grupo;
  }
  criarPoolsObjetos() {
    const modelos = ["ECLIPSE", "SUPRA", "CHARGER", "RX7"];
    for (let i = 0; i < 21; i++) {
      const bot = this.criarCarroIconico(modelos[i % modelos.length], false);
      bot.visible = false;
      this.scene.add(bot);
      this.poolBots.push(bot);
    }
    for (let i = 0; i < 15; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
      c.visible = false;
      this.scene.add(c);
      this.poolCaixas.push(c);
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      b.visible = false;
      this.scene.add(b);
      this.poolArmadilhas.push(b);
    }
  }
  renderizar(estado) {
    this.tempo += 0.04;
    const vel = estado.jogador.velocidadeKmh || 0;
    const nitro = estado.nitro.ativo;
    const avanco = (vel / 100) * 0.65;
    const reciclar = (obj) => { obj.position.z += avanco; if (obj.position.z > 16) obj.position.z -= 192; };
    this.faixasPista.forEach(reciclar);
    this.zebras.forEach(reciclar);
    this.predios.forEach(reciclar);
    const alvoX = POSICAO_X_FAIXAS[estado.jogador.faixa] ?? 0;
    const diffX = alvoX - this.carroGroup.position.x;
    this.carroGroup.position.x += diffX * 0.18;
    this.carroGroup.rotation.z = -diffX * 0.1;
    this.carroGroup.rotation.y = 0;
    this.carroGroup.visible = estado.jogador.atordoado ? Math.floor(this.tempo * 10) % 2 === 0 : true;
    this.escudoMesh.visible = Boolean(estado.jogador.protegido);
    estado.adversarios.forEach((bot, idx) => {
      const m = this.poolBots[idx];
      if (!m) return;
      const dZ = (estado.jogador.x - bot.x) * 0.85;
      if (dZ > -120 && dZ < 14) { m.visible = true; m.position.set(POSICAO_X_FAIXAS[bot.faixa], 0, 1.5 + dZ); m.rotation.y = 0; }
      else m.visible = false;
    });
    this.poolCaixas.forEach((m) => { m.visible = false; });
    estado.caixasPista.forEach((c, idx) => {
      const m = this.poolCaixas[idx];
      const dZ = (estado.jogador.x - c.x) * 0.85;
      if (m && dZ > -120 && dZ < 12) { m.visible = true; m.position.set(POSICAO_X_FAIXAS[c.faixa], 0.85, 1.5 + dZ); m.rotation.y += 0.04; }
    });
    this.poolArmadilhas.forEach((m) => { m.visible = false; });
    (estado.armadilhasPista || []).forEach((a, idx) => {
      const m = this.poolArmadilhas[idx];
      const dZ = (estado.jogador.x - a.x) * 0.85;
      if (m && dZ > -120 && dZ < 12) { m.visible = true; m.position.set(POSICAO_X_FAIXAS[a.faixa], 0.35, 1.5 + dZ); }
    });
    this.chamasNitro.forEach((ch) => { ch.visible = nitro; });
    const fovAlvo = nitro ? 76 : 60;
    this.camera.fov += (fovAlvo - this.camera.fov) * 0.12;
    this.camera.position.x += (this.carroGroup.position.x * 0.55 - this.camera.position.x) * 0.1;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }
  redimensionar() {
    if (!this.container) return;
    const w = this.container.clientWidth || 920;
    const h = this.container.clientHeight || 330;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}
