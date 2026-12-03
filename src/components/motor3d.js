import * as THREE from "three";
import { criarFrota22Carros, animarRodasENitro, criarPreviewCarro } from "../game/carros3D.js";
function aplicarAmbientePBR(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b2436);
  const domoCeu = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x3b4d6b, side: THREE.BackSide })
  );
  const sol = new THREE.Mesh(new THREE.CircleGeometry(7, 24), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
  sol.position.set(-14, 16, -24);
  sol.lookAt(0, 0, 0);
  const softbox1 = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 2), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  softbox1.position.set(0, 12, -10);
  const softbox2 = new THREE.Mesh(new THREE.BoxGeometry(36, 1.0, 2), new THREE.MeshBasicMaterial({ color: 0x93c5fd }));
  softbox2.position.set(0, 10, 14);
  const chaoEnv = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: 0x0f131a }));
  chaoEnv.rotation.x = -Math.PI / 2;
  chaoEnv.position.y = -2;
  envScene.add(domoCeu, sol, softbox1, softbox2, chaoEnv);
  scene.environment = pmrem.fromScene(envScene, 0.035).texture;
  pmrem.dispose();
}

const POSICAO_X_FAIXAS = [-3.2, 0, 3.2];
export class PreviewGaragem3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    const w = this.container.clientWidth || 320;
    const h = this.container.clientHeight || 200;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090518);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 40);
    this.camera.position.set(3.4, 1.75, 4.1);
    this.camera.lookAt(0, 0.55, 0);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);
    aplicarAmbientePBR(this.renderer, this.scene);
    this.scene.add(new THREE.HemisphereLight(0xff7eb3, 0x1e1b4b, 2.2));
    const luz1 = new THREE.DirectionalLight(0xffbe0b, 2.4);
    luz1.position.set(4, 6, 4);
    const luz2 = new THREE.DirectionalLight(0x00e5ff, 1.8);
    luz2.position.set(-4, 4, -4);
    this.scene.add(luz1, luz2);
    // Plataforma giratória estilo showroom GTA 6 / Vice City
    const disco = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.6, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: 0x131726, metalness: 0.7, roughness: 0.25 })
    );
    disco.position.y = -0.06;
    const aroNeon = new THREE.Mesh(
      new THREE.RingGeometry(2.45, 2.58, 32),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, side: THREE.DoubleSide })
    );
    aroNeon.rotation.x = -Math.PI / 2;
    aroNeon.position.y = 0.01;
    this.scene.add(disco, aroNeon);
    this.modeloAtual = null;
    this.ativo = true;
    this.definirCarro(0);
    this.animar();
  }
  definirCarro(indice) {
    if (!this.scene) return;
    if (this.modeloAtual) this.scene.remove(this.modeloAtual);
    this.modeloAtual = criarPreviewCarro(indice);
    this.scene.add(this.modeloAtual);
  }
  animar() {
    if (!this.ativo) return;
    if (this.modeloAtual) this.modeloAtual.rotation.y += 0.015;
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
    this.raf = requestAnimationFrame(() => this.animar());
  }
  destruir() {
    this.ativo = false;
    cancelAnimationFrame(this.raf);
    if (this.renderer) this.renderer.dispose();
  }
}
export class MotorPista3D {
  constructor(containerId, indiceCarroEscolhido = 0) {
    this.container = document.getElementById(containerId);
    const w = this.container.clientWidth || 1100;
    const h = this.container.clientHeight || 540;
    this.scene = new THREE.Scene();
    // Atmosfera GTA 6 Vice City Sunset + NFS Underground
    this.scene.background = new THREE.Color(0x0c061d);
    this.scene.fog = new THREE.FogExp2(0x180a33, 0.008);
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.5, 195);
    this.camera.position.set(0, 2.85, 6.4);
    this.camera.lookAt(0, 0.9, -15);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);
    aplicarAmbientePBR(this.renderer, this.scene);
    this.scene.add(new THREE.HemisphereLight(0xff8fa3, 0x1e1b4b, 2.1));
    const solVice = new THREE.DirectionalLight(0xffb703, 2.6);
    solVice.position.set(-14, 18, -35);
    const luzNeon = new THREE.DirectionalLight(0x00e5ff, 1.5);
    luzNeon.position.set(12, 12, 14);
    this.scene.add(solVice, luzNeon);
    this.faixasPista = [];
    this.zebras = [];
    this.predios = [];
    this.postes = [];
    this.poolCaixas = [];
    this.poolArmadilhas = [];
    this.faiscas = [];
    this.tempo = 0;
    this.ultimoTempo = performance.now();
    this.shake = 0;
    this.ultimoEventoId = 0;
    this.construirPistaViceCity();
    const frota = criarFrota22Carros();
    const idx = Math.max(0, Math.min(frota.length - 1, indiceCarroEscolhido));
    this.carroGroup = frota[idx];
    this.carroGroup.position.set(0, 0, 1.5);
    this.scene.add(this.carroGroup);
    this.poolBots = frota.filter((_, i) => i !== idx);
    this.poolBots.forEach((bot) => {
      bot.visible = false;
      this.scene.add(bot);
    });
    this.escudoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.35, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true })
    );
    this.escudoMesh.position.y = 0.8;
    this.escudoMesh.visible = false;
    this.carroGroup.add(this.escudoMesh);
    this.criarPoolsObjetos();
    this.grupoPortais = new THREE.Group();
    const coresPortais = [0x00e5ff, 0xfacc15, 0xff007f];
    POSICAO_X_FAIXAS.forEach((px, idx) => {
      const arco = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 2.6, 0.25),
        new THREE.MeshBasicMaterial({ color: coresPortais[idx], transparent: true, opacity: 0.38 })
      );
      arco.position.set(px, 1.3, 0);
      const borda = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2.8, 2.65, 0.3)),
        new THREE.LineBasicMaterial({ color: 0xffffff })
      );
      borda.position.set(px, 1.3, 0);
      this.grupoPortais.add(arco, borda);
    });
    this.grupoPortais.visible = false;
    this.scene.add(this.grupoPortais);
    window.addEventListener("resize", () => this.redimensionar());
  }
  construirPistaViceCity() {
    const solMesh = new THREE.Mesh(
      new THREE.CircleGeometry(26, 32),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d, fog: false })
    );
    solMesh.position.set(0, 15, -160);
    this.scene.add(solMesh);
    const chao = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({ color: 0x090514, roughness: 0.9 })
    );
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.02;
    this.scene.add(chao);
    const pista = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 230),
      new THREE.MeshStandardMaterial({ color: 0x131724, metalness: 0.38, roughness: 0.25 })
    );
    pista.rotation.x = -Math.PI / 2;
    pista.position.z = -90;
    this.scene.add(pista);
    const faixaGeo = new THREE.PlaneGeometry(0.22, 3.2);
    const faixaMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const zebraGeo = new THREE.BoxGeometry(0.55, 0.08, 4);
    const posteGeo = new THREE.BoxGeometry(0.16, 5.2, 0.16);
    const bracoGeo = new THREE.BoxGeometry(1.5, 0.12, 0.14);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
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
      const guiaMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00e5ff : 0xff007f });
      const zE = new THREE.Mesh(zebraGeo, guiaMat);
      zE.position.set(-5.7, 0.03, z);
      const zD = new THREE.Mesh(zebraGeo, guiaMat);
      zD.position.set(5.7, 0.03, z);
      this.scene.add(zE, zD);
      this.zebras.push(zE, zD);
      if (i % 4 === 0) {
        const gPoste = new THREE.Group();
        [-6.2, 6.2].forEach((px) => {
          const haste = new THREE.Mesh(posteGeo, new THREE.MeshBasicMaterial({ color: 0x1e293b }));
          haste.position.set(px, 2.6, 0);
          const braco = new THREE.Mesh(bracoGeo, lampMat);
          braco.position.set(px > 0 ? px - 0.7 : px + 0.7, 5.15, 0);
          gPoste.add(haste, braco);
        });
        gPoste.position.z = z;
        this.scene.add(gPoste);
        this.postes.push(gPoste);
      }
      if (i % 3 === 0) {
        const bloco = this.criarBlocoCidade(z, i);
        this.scene.add(bloco);
        this.predios.push(bloco);
      }
    }
  }
  criarBlocoCidade(z, indice) {
    const grupo = new THREE.Group();
    const alt = 14 + (indice % 4) * 6;
    const pMat = new THREE.MeshLambertMaterial({ color: 0x0d091f });
    const jMat = new THREE.MeshBasicMaterial({ color: indice % 2 === 0 ? 0xff4d6d : 0x00e5ff });
    [-12.2, 12.2].forEach((x) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(6, alt, 6), pMat);
      p.position.set(x, alt / 2, 0);
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.18, alt * 0.78, 0.45), jMat);
      j.position.set(x > 0 ? x - 3.05 : x + 3.05, alt / 2, 0);
      grupo.add(p, j);
    });
    grupo.position.z = z;
    return grupo;
  }
  criarPoolsObjetos() {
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
    const fGeo = new THREE.BoxGeometry(0.14, 0.14, 0.45);
    const fMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
    for (let i = 0; i < 24; i++) {
      const f = new THREE.Mesh(fGeo, fMat);
      f.visible = false;
      this.scene.add(f);
      this.faiscas.push({ mesh: f, vx: 0, vy: 0, vz: 0, vida: 0 });
    }
  }
  dispararFaiscas(x, z, intensidade = 1) {
    this.shake = Math.max(this.shake, 0.5 * intensidade);
    this.faiscas.forEach((f, idx) => {
      f.vida = 0.35 + (idx % 5) * 0.05;
      f.mesh.visible = true;
      f.mesh.position.set(x + (Math.random() - 0.5) * 1.4, 0.55, z - 1.2);
      f.vx = (Math.random() - 0.5) * 14;
      f.vy = 3 + Math.random() * 6;
      f.vz = (Math.random() - 0.3) * 12;
    });
  }
  renderizar(estado) {
    const agora = performance.now();
    const delta = Math.min(0.05, (agora - this.ultimoTempo) / 1000);
    this.ultimoTempo = agora;
    this.tempo += 0.04;
    if (estado.eventoColisao && estado.eventoColisao.tempo !== this.ultimoEventoId) {
      this.ultimoEventoId = estado.eventoColisao.tempo;
      this.dispararFaiscas(
        POSICAO_X_FAIXAS[estado.eventoColisao.faixa] ?? this.carroGroup.position.x,
        this.carroGroup.position.z,
        estado.eventoColisao.intensidade
      );
    }
    this.faiscas.forEach((f) => {
      if (f.vida > 0) {
        f.vida -= delta;
        f.vy -= 18 * delta;
        f.mesh.position.x += f.vx * delta;
        f.mesh.position.y = Math.max(0.05, f.mesh.position.y + f.vy * delta);
        f.mesh.position.z += f.vz * delta;
        if (f.vida <= 0) f.mesh.visible = false;
      }
    });
    const vel = estado.jogador.velocidadeKmh || 0;
    const nitro = estado.nitro.ativo;
    const avanco = (vel / 100) * 0.58;
    const reciclar = (obj) => { obj.position.z += avanco; if (obj.position.z > 16) obj.position.z -= 192; };
    this.faixasPista.forEach(reciclar);
    this.zebras.forEach(reciclar);
    this.predios.forEach(reciclar);
    this.postes.forEach(reciclar);
    const alvoX = POSICAO_X_FAIXAS[estado.jogador.faixa] ?? 0;
    const diffX = alvoX - this.carroGroup.position.x;
    this.carroGroup.position.x += diffX * 0.2;
    this.carroGroup.rotation.z = -diffX * 0.12;
    this.carroGroup.rotation.y = diffX * 0.04;
    this.carroGroup.visible = estado.jogador.atordoado ? Math.floor(this.tempo * 10) % 2 === 0 : true;
    this.escudoMesh.visible = Boolean(estado.jogador.protegido);
    animarRodasENitro(this.carroGroup, vel, nitro, delta);
    estado.adversarios.forEach((bot, idx) => {
      const m = this.poolBots[idx];
      if (!m) return;
      const dZ = (estado.jogador.x - bot.x) * 0.85;
      if (dZ > -130 && dZ < 16) {
        m.visible = true;
        const alvoBotX = POSICAO_X_FAIXAS[bot.faixa];
        m.position.x += (alvoBotX - m.position.x) * 0.22;
        m.position.y = 0;
        m.position.z = 1.5 + dZ;
        m.rotation.y = bot.atordoado ? Math.sin(this.tempo * 18) * 0.35 : 0;
        // Acende chamas de nitro nos rivais também!
        animarRodasENitro(m, bot.velocidadeAtual || vel * 0.92, Boolean(bot.nitroAtivo), delta);
      } else {
        m.visible = false;
      }
    });
    this.poolCaixas.forEach((m) => { m.visible = false; });
    estado.caixasPista.forEach((c, idx) => {
      const m = this.poolCaixas[idx];
      const dZ = (estado.jogador.x - c.x) * 0.85;
      if (m && c.ativa && dZ > -130 && dZ < 12) {
        m.visible = true;
        m.position.set(POSICAO_X_FAIXAS[c.faixa], 0.85, 1.5 + dZ);
        m.rotation.y += 0.04;
      }
    });
    this.poolArmadilhas.forEach((m) => { m.visible = false; });
    (estado.armadilhasPista || []).forEach((a, idx) => {
      const m = this.poolArmadilhas[idx];
      const dZ = (estado.jogador.x - a.x) * 0.85;
      if (m && dZ > -130 && dZ < 12) {
        m.visible = true;
        m.position.set(POSICAO_X_FAIXAS[a.faixa], 0.35, 1.5 + dZ);
      }
    });
    if (estado.portalAtivo) {
      const dZPortal = (estado.jogador.x - estado.portalAtivo.x) * 0.85;
      this.grupoPortais.visible = true;
      this.grupoPortais.position.z = 1.5 + dZPortal;
    } else {
      this.grupoPortais.visible = false;
    }
    const fovAlvo = estado.bulletTime ? 52 : (nitro ? 76 : 60 + (vel / 420) * 6);
    this.camera.fov += (fovAlvo - this.camera.fov) * 0.12;
    this.shake = Math.max(0, this.shake - delta * 1.8);
    const tremorX = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const tremorY = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.camera.position.x += (this.carroGroup.position.x * 0.58 + tremorX - this.camera.position.x) * 0.14;
    this.camera.position.y = 2.85 + tremorY;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }
  redimensionar() {
    if (!this.container) return;
    const w = this.container.clientWidth || 1100;
    const h = this.container.clientHeight || 540;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}
