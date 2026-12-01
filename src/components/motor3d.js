import * as THREE from "three";
const POSICAO_X_FAIXAS = [-3.2, 0, 3.2];
export class MotorPista3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    const largura = this.container.clientWidth || 920;
    const altura = this.container.clientHeight || 330;
    // 1. Cena Noturna estilo Velozes e Furiosos
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070f);
    this.scene.fog = new THREE.FogExp2(0x05070f, 0.013);
    // 2. Câmera cinematográfica atrás do carro tuning
    this.camera = new THREE.PerspectiveCamera(64, largura / altura, 0.1, 250);
    this.camera.position.set(0, 3.2, 7.0);
    this.camera.lookAt(0, 0.95, -14);
    // 3. Renderizador WebGL moderno com ACESFilmic Tone Mapping
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(largura, altura);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);
    // 4. Iluminação Urbana Noturna
    const luzAmbiente = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.85);
    this.scene.add(luzAmbiente);
    const luzLua = new THREE.DirectionalLight(0x93c5fd, 1.3);
    luzLua.position.set(15, 28, 12);
    this.scene.add(luzLua);
    // Luz Néon embaixo do carro (Underglow)
    this.luzUnderglow = new THREE.PointLight(0x00e5ff, 3.5, 9);
    this.luzUnderglow.position.set(0, 0.35, 1.5);
    this.scene.add(this.luzUnderglow);
    this.faixasPista = [];
    this.zebras = [];
    this.predios = [];
    this.rodas = [];
    this.chamasNitro = [];
    this.poolBots = [];
    this.poolCaixas = [];
    this.poolArmadilhas = [];
    this.tempo = 0;
    this.construirPistaUrbana();
    // Carro Tuning do Jogador (Azul Metálico estilo Skyline GT-R)
    this.carroGroup = this.criarCarroTuning(0x0284c7, 0x00e5ff, true);
    this.carroGroup.position.set(0, 0, 1.5);
    this.scene.add(this.carroGroup);
    // Escudo Firewall Néon
    const escudoGeo = new THREE.SphereGeometry(2.4, 20, 16);
    const escudoMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });
    this.escudoMesh = new THREE.Mesh(escudoGeo, escudoMat);
    this.escudoMesh.position.y = 0.8;
    this.escudoMesh.visible = false;
    this.carroGroup.add(this.escudoMesh);
    this.criarPoolsObjetos();
    window.addEventListener("resize", () => this.redimensionar());
  }
  construirPistaUrbana() {
    // Chão urbano escuro
    const chao = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({ color: 0x070a12, roughness: 0.9 })
    );
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.02;
    this.scene.add(chao);
    // Asfalto escuro reflexivo (efeito pista molhada à noite)
    const pista = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 260),
      new THREE.MeshStandardMaterial({ color: 0x11151f, roughness: 0.35, metalness: 0.45 })
    );
    pista.rotation.x = -Math.PI / 2;
    pista.position.z = -100;
    this.scene.add(pista);
    // Barreiras de concreto com faixa néon
    const muroGeo = new THREE.BoxGeometry(0.4, 0.7, 260);
    const muroMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const neonFaixaGeo = new THREE.BoxGeometry(0.08, 0.12, 260);
    const neonFaixaMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    [-6.1, 6.1].forEach((x) => {
      const muro = new THREE.Mesh(muroGeo, muroMat);
      muro.position.set(x, 0.35, -100);
      const neon = new THREE.Mesh(neonFaixaGeo, neonFaixaMat);
      neon.position.set(x > 0 ? x - 0.21 : x + 0.21, 0.55, -100);
      this.scene.add(muro, neon);
    });
    const faixaGeo = new THREE.PlaneGeometry(0.22, 3.2);
    const faixaMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const zebraGeo = new THREE.BoxGeometry(0.55, 0.05, 4);
    for (let i = 0; i < 32; i++) {
      const z = 12 - i * 8;
      const f1 = new THREE.Mesh(faixaGeo, faixaMat);
      f1.rotation.x = -Math.PI / 2;
      f1.position.set(-1.6, 0.01, z);
      const f2 = new THREE.Mesh(faixaGeo, faixaMat);
      f2.rotation.x = -Math.PI / 2;
      f2.position.set(1.6, 0.01, z);
      this.scene.add(f1, f2);
      this.faixasPista.push(f1, f2);
      // Guias laterais néon ciano/magenta
      const corGuia = i % 2 === 0 ? 0x00e5ff : 0x1e293b;
      const guiaMat = new THREE.MeshBasicMaterial({ color: corGuia });
      const zEsq = new THREE.Mesh(zebraGeo, guiaMat);
      zEsq.position.set(-5.5, 0.02, z);
      const zDir = new THREE.Mesh(zebraGeo, guiaMat);
      zDir.position.set(5.5, 0.02, z);
      this.scene.add(zEsq, zDir);
      this.zebras.push(zEsq, zDir);
      // Prédios e postes urbanos iluminados
      if (i % 2 === 0) {
        const blocoUrbano = this.criarBlocoCidade(z, i);
        this.scene.add(blocoUrbano);
        this.predios.push(blocoUrbano);
      }
    }
  }
  criarBlocoCidade(z, indice) {
    const grupo = new THREE.Group();
    const alturaPredio = 12 + (indice % 4) * 5;
    const predioGeo = new THREE.BoxGeometry(6, alturaPredio, 6);
    const predioMat = new THREE.MeshStandardMaterial({ color: 0x0b101d, roughness: 0.7 });
    const janelaGeo = new THREE.BoxGeometry(0.15, alturaPredio * 0.75, 0.4);
    const corNeon = indice % 4
@'
import * as THREE from "three";
const POSICAO_X_FAIXAS = [-3.2, 0, 3.2];
export class MotorPista3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    const largura = this.container.clientWidth || 920;
    const altura = this.container.clientHeight || 330;
    // 1. Cena Noturna estilo Velozes e Furiosos
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070f);
    this.scene.fog = new THREE.FogExp2(0x05070f, 0.013);
    // 2. Câmera cinematográfica atrás do carro tuning
    this.camera = new THREE.PerspectiveCamera(64, largura / altura, 0.1, 250);
    this.camera.position.set(0, 3.2, 7.0);
    this.camera.lookAt(0, 0.95, -14);
    // 3. Renderizador WebGL moderno com ACESFilmic Tone Mapping
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(largura, altura);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);
    // 4. Iluminação Urbana Noturna
    const luzAmbiente = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.85);
    this.scene.add(luzAmbiente);
    const luzLua = new THREE.DirectionalLight(0x93c5fd, 1.3);
    luzLua.position.set(15, 28, 12);
    this.scene.add(luzLua);
    // Luz Néon embaixo do carro (Underglow)
    this.luzUnderglow = new THREE.PointLight(0x00e5ff, 3.5, 9);
    this.luzUnderglow.position.set(0, 0.35, 1.5);
    this.scene.add(this.luzUnderglow);
    this.faixasPista = [];
    this.zebras = [];
    this.predios = [];
    this.rodas = [];
    this.chamasNitro = [];
    this.poolBots = [];
    this.poolCaixas = [];
    this.poolArmadilhas = [];
    this.tempo = 0;
    this.construirPistaUrbana();
    // Carro Tuning do Jogador (Azul Metálico estilo Skyline GT-R)
    this.carroGroup = this.criarCarroTuning(0x0284c7, 0x00e5ff, true);
    this.carroGroup.position.set(0, 0, 1.5);
    this.scene.add(this.carroGroup);
    // Escudo Firewall Néon
    const escudoGeo = new THREE.SphereGeometry(2.4, 20, 16);
    const escudoMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });
    this.escudoMesh = new THREE.Mesh(escudoGeo, escudoMat);
    this.escudoMesh.position.y = 0.8;
    this.escudoMesh.visible = false;
    this.carroGroup.add(this.escudoMesh);
    this.criarPoolsObjetos();
    window.addEventListener("resize", () => this.redimensionar());
  }
  construirPistaUrbana() {
    // Chão urbano escuro
    const chao = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({ color: 0x070a12, roughness: 0.9 })
    );
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.02;
    this.scene.add(chao);
    // Asfalto escuro reflexivo (efeito pista molhada à noite)
    const pista = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 260),
      new THREE.MeshStandardMaterial({ color: 0x11151f, roughness: 0.35, metalness: 0.45 })
    );
    pista.rotation.x = -Math.PI / 2;
    pista.position.z = -100;
    this.scene.add(pista);
    // Barreiras de concreto com faixa néon
    const muroGeo = new THREE.BoxGeometry(0.4, 0.7, 260);
    const muroMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const neonFaixaGeo = new THREE.BoxGeometry(0.08, 0.12, 260);
    const neonFaixaMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    [-6.1, 6.1].forEach((x) => {
      const muro = new THREE.Mesh(muroGeo, muroMat);
      muro.position.set(x, 0.35, -100);
      const neon = new THREE.Mesh(neonFaixaGeo, neonFaixaMat);
      neon.position.set(x > 0 ? x - 0.21 : x + 0.21, 0.55, -100);
      this.scene.add(muro, neon);
    });
    const faixaGeo = new THREE.PlaneGeometry(0.22, 3.2);
    const faixaMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const zebraGeo = new THREE.BoxGeometry(0.55, 0.05, 4);
    for (let i = 0; i < 32; i++) {
      const z = 12 - i * 8;
      const f1 = new THREE.Mesh(faixaGeo, faixaMat);
      f1.rotation.x = -Math.PI / 2;
      f1.position.set(-1.6, 0.01, z);
      const f2 = new THREE.Mesh(faixaGeo, faixaMat);
      f2.rotation.x = -Math.PI / 2;
      f2.position.set(1.6, 0.01, z);
      this.scene.add(f1, f2);
      this.faixasPista.push(f1, f2);
      // Guias laterais néon ciano/magenta
      const corGuia = i % 2 === 0 ? 0x00e5ff : 0x1e293b;
      const guiaMat = new THREE.MeshBasicMaterial({ color: corGuia });
      const zEsq = new THREE.Mesh(zebraGeo, guiaMat);
      zEsq.position.set(-5.5, 0.02, z);
      const zDir = new THREE.Mesh(zebraGeo, guiaMat);
      zDir.position.set(5.5, 0.02, z);
      this.scene.add(zEsq, zDir);
      this.zebras.push(zEsq, zDir);
      // Prédios e postes urbanos iluminados
      if (i % 2 === 0) {
        const blocoUrbano = this.criarBlocoCidade(z, i);
        this.scene.add(blocoUrbano);
        this.predios.push(blocoUrbano);
      }
    }
  }
  criarBlocoCidade(z, indice) {
    const grupo = new THREE.Group();
    const alturaPredio = 12 + (indice % 4) * 5;
    const predioGeo = new THREE.BoxGeometry(6, alturaPredio, 6);
    const predioMat = new THREE.MeshStandardMaterial({ color: 0x0b101d, roughness: 0.7 });
    const janelaGeo = new THREE.BoxGeometry(0.15, alturaPredio * 0.75, 0.4);
    const corNeon = indice % 4 === 0 ? 0xff3d00 : 0x00e5ff;
    const janelaMat = new THREE.MeshBasicMaterial({ color: corNeon });
    [-11.5, 11.5].forEach((x) => {
      const predio = new THREE.Mesh(predioGeo, predioMat);
      predio.position.set(x, alturaPredio / 2, 0);
      const faixaLuz = new THREE.Mesh(janelaGeo, janelaMat);
      faixaLuz.position.set(x > 0 ? x - 3.05 : x + 3.05, alturaPredio / 2, 0);
      grupo.add(predio, faixaLuz);
    });
    grupo.position.z = z;
    return grupo;
  }
  criarCarroTuning(corCarroceria, corNeon, isJogador = false) {
    const grupo = new THREE.Group();
    const pinturaMat = new THREE.MeshStandardMaterial({
      color: corCarroceria,
      metalness: 0.82,
      roughness: 0.18
    });
    const carbonoMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    const vidroMat = new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.95, roughness: 0.05 });
    const lanternaMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
    const neonBaseMat = new THREE.MeshBasicMaterial({ color: corNeon });
    // Chassi baixo aerodinâmico
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.46, 4.35), pinturaMat);
    base.position.y = 0.46;
    grupo.add(base);
    // Kit Neon Underglow embaixo do carro
    const neonChassi = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.06, 4.1), neonBaseMat);
    neonChassi.position.y = 0.22;
    grupo.add(neonChassi);
    // Capô esportivo com entrada de ar
    const capo = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.25, 1.5), carbonoMat);
    capo.position.set(0, 0.65, -1.35);
    grupo.add(capo);
    // Cabine cupê esportiva
    const cabine = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.46, 1.95), vidroMat);
    cabine.position.set(0, 0.92, 0.15);
    grupo.add(cabine);
    // Aerofólio GT de fibra de carbono
    const supEsq = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.3), carbonoMat);
    supEsq.position.set(-0.7, 0.9, 1.9);
    const supDir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.3), carbonoMat);
    supDir.position.set(0.7, 0.9, 1.9);
    const asa = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.44), carbonoMat);
    asa.position.set(0, 1.12, 1.95);
    grupo.add(supEsq, supDir, asa);
    // Lanternas traseiras LED
    const ledEsq = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.08), lanternaMat);
    ledEsq.position.set(-0.6, 0.58, 2.18);
    const ledDir = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.08), lanternaMat);
    ledDir.position.set(0.6, 0.58, 2.18);
    grupo.add(ledEsq, ledDir);
    // Rodas esportivas
    const pneuGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.34, 18);
    pneuGeo.rotateZ(Math.PI / 2);
    const pneuMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 });
    [[-1.04, 0.39, -1.32], [1.04, 0.39, -1.32], [-1.04, 0.39, 1.32], [1.04, 0.39, 1.32]].forEach(([rx, ry, rz]) => {
      const roda = new THREE.Mesh(pneuGeo, pneuMat);
      roda.position.set(rx, ry, rz);
      grupo.add(roda);
      if (isJogador) this.rodas.push(roda);
    });
    // Chamas duplas de Nitro (NOS)
    if (isJogador) {
      const chamaGeo = new THREE.ConeGeometry(0.2, 1.7, 12);
      chamaGeo.rotateX(Math.PI / 2);
      const chamaMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.95 });
      [-0.48, 0.48].forEach((x) => {
        const chama = new THREE.Mesh(chamaGeo, chamaMat);
        chama.position.set(x, 0.34, 2.95);
        chama.visible = false;
        grupo.add(chama);
        this.chamasNitro.push(chama);
      });
    }
    return grupo;
  }
  criarPoolsObjetos() {
    const estilosRivais = [
      [0xf97316, 0xfbbf24], // Supra Laranja
      [0x16a34a, 0x4ade80], // Eclipse Verde
      [0xe11d48, 0xfb7185], // RX-7 Vermelho
      [0x9333ea, 0xc084fc], // Civic Roxo
      [0xeab308, 0xfef08a], // Evo Amarelo
      [0xe2e8f0, 0x38bdf8]  // Jetta Branco
    ];
    for (let i = 0; i < 21; i++) {
      const [cCarro, cNeon] = estilosRivais[i % estilosRivais.length];
      const botMesh = this.criarCarroTuning(cCarro, cNeon, false);
      botMesh.visible = false;
      this.scene.add(botMesh);
      this.poolBots.push(botMesh);
    }
    // Cilindros de Nitro/Item na pista
    const caixaGeo = new THREE.OctahedronGeometry(0.68, 0);
    const caixaMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      metalness: 0.8,
      roughness: 0.1
    });
    for (let i = 0; i < 15; i++) {
      const caixa = new THREE.Mesh(caixaGeo, caixaMat);
      caixa.visible = false;
      this.scene.add(caixa);
      this.poolCaixas.push(caixa);
    }
    const bananaGeo = new THREE.ConeGeometry(0.45, 0.7, 8);
    const bananaMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 15; i++) {
      const banana = new THREE.Mesh(bananaGeo, bananaMat);
      banana.visible = false;
      this.scene.add(banana);
      this.poolArmadilhas.push(banana);
    }
  }
  renderizar(estado) {
    this.tempo += 0.04;
    const vel = estado.jogador.velocidadeKmh || 0;
    const nitroAtivo = estado.nitro.ativo;
    const avanco = (vel / 100) * 0.68;
    const reciclarZ = (obj) => {
      obj.position.z += avanco;
      if (obj.position.z > 16) obj.position.z -= 256;
    };
    this.faixasPista.forEach(reciclarZ);
    this.zebras.forEach(reciclarZ);
    this.predios.forEach(reciclarZ);
    this.rodas.forEach((roda) => { roda.rotation.x -= avanco * 1.5; });
    const alvoX = POSICAO_X_FAIXAS[estado.jogador.faixa] ?? 0;
    const diffX = alvoX - this.carroGroup.position.x;
    this.carroGroup.position.x += diffX * 0.18;
    this.carroGroup.rotation.z = -diffX * 0.14;
    this.carroGroup.rotation.y = estado.jogador.atordoado ? this.tempo * 14 : 0;
    this.escudoMesh.visible = Boolean(estado.jogador.protegido);
    if (this.escudoMesh.visible) this.escudoMesh.rotation.y += 0.06;
    estado.adversarios.forEach((bot, idx) => {
      const mesh = this.poolBots[idx];
      if (!mesh) return;
      const deltaZ = (estado.jogador.x - bot.x) * 0.85;
      if (deltaZ > -140 && deltaZ < 14) {
        mesh.visible = true;
        mesh.position.set(POSICAO_X_FAIXAS[bot.faixa], 0, 1.5 + deltaZ);
        mesh.rotation.y = bot.atordoado ? this.tempo * 12 : 0;
      } else {
        mesh.visible = false;
      }
    });
    this.poolCaixas.forEach((m) => { m.visible = false; });
    estado.caixasPista.forEach((caixa, idx) => {
      const mesh = this.poolCaixas[idx];
      if (!mesh) return;
      const deltaZ = (estado.jogador.x - caixa.x) * 0.85;
      if (deltaZ > -140 && deltaZ < 12) {
        mesh.visible = true;
        mesh.position.set(POSICAO_X_FAIXAS[caixa.faixa], 0.9 + Math.sin(this.tempo * 4) * 0.16, 1.5 + deltaZ);
        mesh.rotation.y += 0.05;
      }
    });
    this.poolArmadilhas.forEach((m) => { m.visible = false; });
    (estado.armadilhasPista || []).forEach((arm, idx) => {
      const mesh = this.poolArmadilhas[idx];
      if (!mesh) return;
      const deltaZ = (estado.jogador.x - arm.x) * 0.85;
      if (deltaZ > -140 && deltaZ < 12) {
        mesh.visible = true;
        mesh.position.set(POSICAO_X_FAIXAS[arm.faixa], 0.35, 1.5 + deltaZ);
      }
    });
    this.chamasNitro.forEach((chama) => {
      chama.visible = nitroAtivo;
      if (nitroAtivo) chama.scale.z = 0.8 + Math.random() * 0.9;
    });
    // Luz Néon Underglow muda de ciano para laranja-fogo no NOS
    this.luzUnderglow.color.setHex(nitroAtivo ? 0xff3d00 : 0x00e5ff);
    this.luzUnderglow.intensity = nitroAtivo ? 6.0 : 3.5;
    this.luzUnderglow.position.x = this.carroGroup.position.x;
    // Câmera cinematográfica acelera com FOV alto no Nitro
    const fovAlvo = nitroAtivo ? 80 : 64;
    this.camera.fov += (fovAlvo - this.camera.fov) * 0.12;
    this.camera.position.x += (this.carroGroup.position.x * 0.55 - this.camera.position.x) * 0.1;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }
  redimensionar() {
    if (!this.container) return;
    const largura = this.container.clientWidth || 920;
    const altura = this.container.clientHeight || 330;
    this.camera.aspect = largura / altura;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(largura, altura);
  }
}
