import * as THREE from "three";

export class MotorPista3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    const largura = this.container.clientWidth || 920;
    const altura = this.container.clientHeight || 340;

    // 1. Cena e Neblina de profundidade
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070b14);
    this.scene.fog = new THREE.FogExp2(0x070b14, 0.014);

    // 2. Câmera 3D em perspectiva (atrás e acima do carro)
    this.camera = new THREE.PerspectiveCamera(62, largura / altura, 0.1, 250);
    this.camera.position.set(0, 3.2, 6.8);
    this.camera.lookAt(0, 1.0, -12);

    // 3. Renderizador WebGL com sombras
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(largura, altura);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);

    // 4. Iluminação 3D
    const luzAmbiente = new THREE.AmbientLight(0x8fa8c8, 0.85);
    this.scene.add(luzAmbiente);

    const luzSol = new THREE.DirectionalLight(0xffffff, 1.6);
    luzSol.position.set(12, 24, 15);
    luzSol.castShadow = true;
    this.scene.add(luzSol);

    this.luzNitro = new THREE.PointLight(0x00e5ff, 0, 14);
    this.luzNitro.position.set(0, 1.2, 3.2);
    this.scene.add(this.luzNitro);

    // 5. Construção da Pista 3D e do Carro 3D
    this.faixasPista = [];
    this.zebras = [];
    this.postes = [];
    this.rodas = [];
    this.chamasNitro = [];
    this.tempo = 0;

    this.construirPista3D();
    this.construirCarro3D();

    window.addEventListener("resize", () => this.redimensionar());
  }

  construirPista3D() {
    // Chão externo (terreno escuro)
    const chaoGeo = new THREE.PlaneGeometry(300, 300);
    const chaoMat = new THREE.MeshStandardMaterial({ color: 0x0b121e, roughness: 0.9 });
    const chao = new THREE.Mesh(chaoGeo, chaoMat);
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.02;
    this.scene.add(chao);

    // Asfalto 3D
    const pistaGeo = new THREE.PlaneGeometry(11, 260);
    const pistaMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.75, metalness: 0.1 });
    const pista = new THREE.Mesh(pistaGeo, pistaMat);
    pista.rotation.x = -Math.PI / 2;
    pista.position.z = -100;
    pista.receiveShadow = true;
    this.scene.add(pista);

    // Guard-rails laterais metálicos 3D
    const railGeo = new THREE.BoxGeometry(0.35, 0.65, 260);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    const railEsq = new THREE.Mesh(railGeo, railMat);
    railEsq.position.set(-6.1, 0.32, -100);
    const railDir = new THREE.Mesh(railGeo, railMat);
    railDir.position.set(6.1, 0.32, -100);
    this.scene.add(railEsq, railDir);

    // Segmentos móveis da pista (faixas brancas, zebras e postes néon)
    const faixaGeo = new THREE.PlaneGeometry(0.25, 3.2);
    const faixaMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const zebraGeo = new THREE.BoxGeometry(0.6, 0.06, 4);

    for (let i = 0; i < 32; i++) {
      const z = 12 - i * 8;

      // Faixas centrais (2 pistas)
      const f1 = new THREE.Mesh(faixaGeo, faixaMat);
      f1.rotation.x = -Math.PI / 2;
      f1.position.set(-1.8, 0.01, z);

      const f2 = new THREE.Mesh(faixaGeo, faixaMat);
      f2.rotation.x = -Math.PI / 2;
      f2.position.set(1.8, 0.01, z);

      this.scene.add(f1, f2);
      this.faixasPista.push(f1, f2);

      // Zebras vermelhas e brancas nas bordas
      const corZebra = i % 2 === 0 ? 0xe53935 : 0xf8fafc;
      const zebraMat = new THREE.MeshStandardMaterial({ color: corZebra });

      const zEsq = new THREE.Mesh(zebraGeo, zebraMat);
      zEsq.position.set(-5.5, 0.02, z);
      const zDir = new THREE.Mesh(zebraGeo, zebraMat);
      zDir.position.set(5.5, 0.02, z);

      this.scene.add(zEsq, zDir);
      this.zebras.push(zEsq, zDir);

      // Postes de iluminação néon a cada 2 blocos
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

  construirCarro3D() {
    this.carroGroup = new THREE.Group();

    // Materiais 3D metálicos e emissivos
    const pinturaMat = new THREE.MeshStandardMaterial({
      color: 0xe53935,
      metalness: 0.65,
      roughness: 0.22
    });
    const carbonoMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.4,
      roughness: 0.6
    });
    const vidroMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      metalness: 0.9,
      roughness: 0.1
    });
    const lanternaMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
    const farolMat = new THREE.MeshBasicMaterial({ color: 0xfff9c4 });

    // Chassi inferior
    const baseGeo = new THREE.BoxGeometry(2.1, 0.55, 4.4);
    const base = new THREE.Mesh(baseGeo, pinturaMat);
    base.position.y = 0.55;
    base.castShadow = true;
    this.carroGroup.add(base);

    // Capô dianteiro inclinado
    const capoGeo = new THREE.BoxGeometry(1.95, 0.35, 1.6);
    const capo = new THREE.Mesh(capoGeo, pinturaMat);
    capo.position.set(0, 0.72, -1.35);
    capo.rotation.x = 0.12;
    this.carroGroup.add(capo);

    // Cabine / Cockpit 3D
    const cabineGeo = new THREE.BoxGeometry(1.65, 0.55, 2.0);
    const cabine = new THREE.Mesh(cabineGeo, vidroMat);
    cabine.position.set(0, 1.05, 0.1);
    this.carroGroup.add(cabine);

    // Teto pintado
    const tetoGeo = new THREE.BoxGeometry(1.5, 0.12, 1.4);
    const teto = new THREE.Mesh(tetoGeo, pinturaMat);
    teto.position.set(0, 1.34, 0.15);
    this.carroGroup.add(teto);

    // Aerofólio traseiro 3D (Asa + suportes)
    const suporteGeo = new THREE.BoxGeometry(0.1, 0.42, 0.35);
    const supEsq = new THREE.Mesh(suporteGeo, carbonoMat);
    supEsq.position.set(-0.68, 1.02, 1.95);
    const supDir = new THREE.Mesh(suporteGeo, carbonoMat);
    supDir.position.set(0.68, 1.02, 1.95);

    const asaGeo = new THREE.BoxGeometry(2.25, 0.1, 0.48);
    const asa = new THREE.Mesh(asaGeo, pinturaMat);
    asa.position.set(0, 1.24, 2.02);
    asa.rotation.x = -0.12;
    this.carroGroup.add(supEsq, supDir, asa);

    // Lanternas traseiras de LED
    const ledGeo = new THREE.BoxGeometry(0.65, 0.14, 0.08);
    const ledEsq = new THREE.Mesh(ledGeo, lanternaMat);
    ledEsq.position.set(-0.62, 0.68, 2.21);
    const ledDir = new THREE.Mesh(ledGeo, lanternaMat);
    ledDir.position.set(0.62, 0.68, 2.21);
    this.carroGroup.add(ledEsq, ledDir);

    // Faróis dianteiros
    const farolGeo = new THREE.BoxGeometry(0.45, 0.14, 0.08);
    const farolEsq = new THREE.Mesh(farolGeo, farolMat);
    farolEsq.position.set(-0.68, 0.62, -2.21);
    const farolDir = new THREE.Mesh(farolGeo, farolMat);
    farolDir.position.set(0.68, 0.62, -2.21);
    this.carroGroup.add(farolEsq, farolDir);

    // Escapamentos duplos + Cones de Chama do Nitro 3D
    const escapGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.25, 12);
    const escapMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });

    const chamaGeo = new THREE.ConeGeometry(0.18, 1.4, 12);
    chamaGeo.rotateX(Math.PI / 2);
    const chamaMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.9
    });

    [-0.45, 0.45].forEach((x) => {
      const tubo = new THREE.Mesh(escapGeo, escapMat);
      tubo.rotation.x = Math.PI / 2;
      tubo.position.set(x, 0.36, 2.25);
      this.carroGroup.add(tubo);

      const chama = new THREE.Mesh(chamaGeo, chamaMat);
      chama.position.set(x, 0.36, 2.95);
      chama.visible = false;
      this.carroGroup.add(chama);
      this.chamasNitro.push(chama);
    });

    // 4 Rodas 3D com pneus e aros metálicos
    const pneuGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 20);
    pneuGeo.rotateZ(Math.PI / 2);
    const pneuMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

    const aroGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12);
    aroGeo.rotateZ(Math.PI / 2);
    const aroMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

    const posicoesRodas = [
      [-1.08, 0.42, -1.35],
      [1.08, 0.42, -1.35],
      [-1.08, 0.42, 1.35],
      [1.08, 0.42, 1.35]
    ];

    posicoesRodas.forEach(([rx, ry, rz]) => {
      const rodaGrupo = new THREE.Group();
      const pneu = new THREE.Mesh(pneuGeo, pneuMat);
      const aro = new THREE.Mesh(aroGeo, aroMat);
      rodaGrupo.add(pneu, aro);
      rodaGrupo.position.set(rx, ry, rz);
      this.carroGroup.add(rodaGrupo);
      this.rodas.push(rodaGrupo);
    });

    this.carroGroup.position.set(0, 0, 1.5);
    this.scene.add(this.carroGroup);
  }

  renderizar(velocidadeKmh, nitroAtivo) {
    this.tempo += 0.04;
    const avanco = (velocidadeKmh / 100) * 0.65;

    // Move as faixas, zebras e postes em direção à câmera para simular velocidade
    const reciclarZ = (obj) => {
      obj.position.z += avanco;
      if (obj.position.z > 16) {
        obj.position.z -= 256;
      }
    };

    this.faixasPista.forEach(reciclarZ);
    this.zebras.forEach(reciclarZ);
    this.postes.forEach(reciclarZ);

    // Gira as 4 rodas 3D
    this.rodas.forEach((roda) => {
      roda.rotation.x -= avanco * 1.4;
    });

    // Balanço suave de direção e suspensão do carro 3D
    const balancoX = Math.sin(this.tempo * 0.7) * 1.6;
    this.carroGroup.position.x = balancoX;
    this.carroGroup.rotation.z = -Math.cos(this.tempo * 0.7) * 0.045;
    this.carroGroup.position.y = Math.sin(this.tempo * 16) * (nitroAtivo ? 0.035 : 0.012);

    // Efeitos 3D do Nitro (chamas, luz azul e FOV dinâmico da câmera)
    this.chamasNitro.forEach((chama) => {
      chama.visible = nitroAtivo;
      if (nitroAtivo) {
        chama.scale.z = 0.8 + Math.random() * 0.7;
      }
    });

    this.luzNitro.intensity = nitroAtivo ? 4.5 : 0;
    this.luzNitro.position.x = this.carroGroup.position.x;

    // Câmera afasta levemente e aumenta o campo de visão (FOV) no Nitro
    const fovAlvo = nitroAtivo ? 76 : 62;
    this.camera.fov += (fovAlvo - this.camera.fov) * 0.1;
    this.camera.position.x += (balancoX * 0.55 - this.camera.position.x) * 0.08;
    this.camera.updateProjectionMatrix();

    this.renderer.render(this.scene, this.camera);
  }

  redimensionar() {
    if (!this.container) return;
    const largura = this.container.clientWidth || 920;
    const altura = this.container.clientHeight || 340;
    this.camera.aspect = largura / altura;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(largura, altura);
  }
}
