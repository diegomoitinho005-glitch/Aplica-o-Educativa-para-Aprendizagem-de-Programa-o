import * as THREE from "three";
const POSICAO_X_FAIXAS = [-3.2, 0, 3.2];
export class MotorPista3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    const largura = this.container.clientWidth || 920;
    const altura = this.container.clientHeight || 330;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070b14);
    this.scene.fog = new THREE.FogExp2(0x070b14, 0.014);
    this.camera = new THREE.PerspectiveCamera(62, largura / altura, 0.1, 250);
    this.camera.position.set(0, 3.4, 7.2);
    this.camera.lookAt(0, 1.0, -12);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(largura, altura);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);
    const luzAmbiente = new THREE.AmbientLight(0x8fa8c8, 0.9);
    this.scene.add(luzAmbiente);
    const luzSol = new THREE.DirectionalLight(0xffffff, 1.6);
    luzSol.position.set(12, 24, 15);
    luzSol.castShadow = true;
    this.scene.add(luzSol);
    this.luzNitro = new THREE.PointLight(0x00e5ff, 0, 14);
    this.luzNitro.position.set(0, 1.2, 3.2);
    this.scene.add(this.luzNitro);
    this.faixasPista = [];
    this.zebras = [];
    this.postes = [];
    this.rodas = [];
    this.chamasNitro = [];
    this.poolBots = [];
    this.poolCaixas = [];
    this.poolArmadilhas = [];
    this.tempo = 0;
    this.construirPista3D();
    this.carroGroup = this.criarModeloCarro(0xe53935, true);
    this.carroGroup.position.set(0, 0, 1.5);
    this.scene.add(this.carroGroup);
    const escudoGeo = new THREE.SphereGeometry(2.5, 20, 16);
    const escudoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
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
  construirPista3D() {
    const chao = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      new THREE.MeshStandardMaterial({ color: 0x0b121e, roughness: 0.9 })
    );
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.02;
    this.scene.add(chao);
    const pista = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 260),
      new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.75 })
    );
    pista.rotation.x = -Math.PI / 2;
    pista.position.z = -100;
    pista.receiveShadow = true;
    this.scene.add(pista);
    const railGeo = new THREE.BoxGeometry(0.35, 0.65, 260);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    const railEsq = new THREE.Mesh(railGeo, railMat);
    railEsq.position.set(-6.1, 0.32, -100);
    const railDir = new THREE.Mesh(railGeo, railMat);
    railDir.position.set(6.1, 0.32, -100);
    this.scene.add(railEsq, railDir);
    const faixaGeo = new THREE.PlaneGeometry(0.22, 3.2);
    const faixaMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const zebraGeo = new THREE.BoxGeometry(0.6, 0.06, 4);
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
      const corZebra = i % 2 === 0 ? 0xe53935 : 0xf8fafc;
      const zebraMat = new THREE.MeshStandardMaterial({ color: corZebra });
      const zEsq = new THREE.Mesh(zebraGeo, zebraMat);
      zEsq.position.set(-5.5, 0.02, z);
      const zDir = new THREE.Mesh(zebraGeo, zebraMat);
      zDir.position.set(5.5, 0.02, z);
      this.scene.add(zEsq, zDir);
      this.zebras.push(zEsq, zDir);
      if (i % 2 === 0) {
        const grupoPoste = this.criarPosteNeon(z);
        this.scene.add(grupoPoste);
        this.postes.push(grupoPoste);
      }
    }
  }
  criarPosteNeon(z) {
    const grupo = new THREE.Group();
    const hGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.5, 8);
    const hMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
    const lampGeo = new THREE.BoxGeometry(1.2, 0.15, 0.25);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    [-6.6, 6.6].forEach((x) => {
      const haste = new THREE.Mesh(hGeo, hMat);
      haste.position.set(x, 2.25, 0);
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(x > 0 ? x - 0.5 : x + 0.5, 4.45, 0);
      grupo.add(haste, lamp);
    });
    grupo.position.z = z;
    return grupo;
  }
  criarModeloCarro(corHex, isJogador = false) {
    const grupo = new THREE.Group();
    const pinturaMat = new THREE.MeshStandardMaterial({ color: corHex, metalness: 0.65, roughness: 0.25 });
    const vidroMat = new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.9, roughness: 0.1 });
    const lanternaMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.52, 4.2), pinturaMat);
    base.position.y = 0.52;
    grupo.add(base);
    const cabine = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.5, 1.9), vidroMat);
    cabine.position.set(0, 1.0, 0.1);
    grupo.add(cabine);
    const asa = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 0.45), pinturaMat);
    asa.position.set(0, 1.18, 1.9);
    grupo.add(asa);
    const ledEsq = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.13, 0.08), lanternaMat);
    ledEsq.position.set(-0.6, 0.65, 2.11);
    const ledDir = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.13, 0.08), lanternaMat);
    ledDir.position.set(0.6, 0.65, 2.11);
    grupo.add(ledEsq, ledDir);
    const pneuGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.32, 16);
    pneuGeo.rotateZ(Math.PI / 2);
    const pneuMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    [[-1.02, 0.4, -1.3], [1.02, 0.4, -1.3], [-1.02, 0.4, 1.3], [1.02, 0.4, 1.3]].forEach(([rx, ry, rz]) => {
      const roda = new THREE.Mesh(pneuGeo, pneuMat);
      roda.position.set(rx, ry, rz);
      grupo.add(roda);
      if (isJogador) this.rodas.push(roda);
    });
    if (isJogador) {
      const chamaGeo = new THREE.ConeGeometry(0.18, 1.4, 12);
      chamaGeo.rotateX(Math.PI / 2);
      const chamaMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.9 });
      [-0.45, 0.45].forEach((x) => {
        const chama = new THREE.Mesh(chamaGeo, chamaMat);
        chama.position.set(x, 0.36, 2.8);
        chama.visible = false;
        grupo.add(chama);
        this.chamasNitro.push(chama);
      });
    }
    return grupo;
  }
  criarPoolsObjetos() {
    const coresBots = [0x2563eb, 0x16a34a, 0xd97706, 0x9333ea, 0x0891b2, 0xe11d48];
    for (let i = 0; i < 21; i++) {
      const botMesh = this.criarModeloCarro(coresBots[i % coresBots.length], false);
      botMesh.visible = false;
      this.scene.add(botMesh);
      this.poolBots.push(botMesh);
    }
    const caixaGeo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
    const caixaMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.4,
      metalness: 0.5
    });
    for (let i = 0; i < 15; i++) {
      const caixa = new THREE.Mesh(caixaGeo, caixaMat);
      caixa.visible = false;
      this.scene.add(caixa);
      this.poolCaixas.push(caixa);
    }
    const bananaGeo = new THREE.ConeGeometry(0.45, 0.7, 8);
    const bananaMat = new THREE.MeshStandardMaterial({ color: 0xfde047 });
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
    const avanco = (vel / 100) * 0.65;
    const reciclarZ = (obj) => {
      obj.position.z += avanco;
      if (obj.position.z > 16) obj.position.z -= 256;
    };
    this.faixasPista.forEach(reciclarZ);
    this.zebras.forEach(reciclarZ);
    this.postes.forEach(reciclarZ);
    this.rodas.forEach((roda) => { roda.rotation.x -= avanco * 1.4; });
    const alvoX = POSICAO_X_FAIXAS[estado.jogador.faixa] ?? 0;
    const diffX = alvoX - this.carroGroup.position.x;
    this.carroGroup.position.x += diffX * 0.16;
    this.carroGroup.rotation.z = -diffX * 0.12;
    this.carroGroup.rotation.y = estado.jogador.atordoado ? this.tempo * 12 : 0;
    this.escudoMesh.visible = Boolean(estado.jogador.protegido);
    if (this.escudoMesh.visible) this.escudoMesh.rotation.y += 0.05;
    estado.adversarios.forEach((bot, idx) => {
      const mesh = this.poolBots[idx];
      if (!mesh) return;
      const deltaZ = (estado.jogador.x - bot.x) * 0.85;
      if (deltaZ > -140 && deltaZ < 14) {
        mesh.visible = true;
        mesh.position.set(POSICAO_X_FAIXAS[bot.faixa], 0, 1.5 + deltaZ);
        mesh.rotation.y = bot.atordoado ? this.tempo * 10 : 0;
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
        mesh.position.set(POSICAO_X_FAIXAS[caixa.faixa], 0.85 + Math.sin(this.tempo * 4) * 0.15, 1.5 + deltaZ);
        mesh.rotation.y += 0.04;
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
      if (nitroAtivo) chama.scale.z = 0.8 + Math.random() * 0.7;
    });
    this.luzNitro.intensity = nitroAtivo ? 4.5 : 0;
    this.luzNitro.position.x = this.carroGroup.position.x;
    const fovAlvo = nitroAtivo ? 75 : 62;
    this.camera.fov += (fovAlvo - this.camera.fov) * 0.1;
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
