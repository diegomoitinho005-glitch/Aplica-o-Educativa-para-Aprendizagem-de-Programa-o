const DISTANCIA_PISTA = 10000;
const VELOCIDADE_CRUZEIRO = 220;
const VELOCIDADE_FREIO = 55;
const VELOCIDADE_ACELERANDO = 350;
const VELOCIDADE_NITRO = 315;
const ITENS_DISPONIVEIS = [
  { id: "TURBO", nome: "Turbo NOS", icone: "🔥" },
  { id: "ESCUDO", nome: "Firewall", icone: "🛡️" },
  { id: "ARMADILHA", nome: "Bug na Pista", icone: "⚠️" }
];
let estado = null;
function criarEstadoInicial() {
  const adversarios = Array.from({ length: 21 }, (_, i) => ({
    id: i + 1,
    x: 60 + (i % 7) * 85,
    faixa: i % 3,
    velocidadeBase: 138 + (i % 6) * 10,
    atordoado: false
  }));
  const caixasPista = Array.from({ length: 24 }, (_, i) => ({
    x: 300 + i * 390,
    faixa: (i * 2) % 3,
    ativa: true
  }));
  return {
    iniciada: false,
    finalizada: false,
    contagemLargada: 3,
    tempoInicio: 0,
    acertos: 0,
    jogador: {
      x: 0,
      faixa: 1,
      velocidadeKmh: 0,
      acelerando: false,
      freando: false,
      atordoado: false,
      protegido: false
    },
    nitro: { carga: 0, ativo: false, fimNitro: 0 },
    itemAtual: null,
    adversarios,
    caixasPista,
    armadilhasPista: [],
    posicaoAtual: 22,
    quilometragem: {
      kmPercorridos: 0,
      kmTotal: DISTANCIA_PISTA / 1000,
      porcentagemConcluida: 0
    },
    resultadoRanking: null
  };
}
export function iniciarCorrida(onLargada) {
  estado = criarEstadoInicial();
  let passo = 3;
  estado.contagemLargada = passo;
  const timer = setInterval(() => {
    passo--;
    if (passo > 0) {
      estado.contagemLargada = passo;
    } else if (passo === 0) {
      estado.contagemLargada = "VAI!";
      estado.iniciada = true;
      estado.tempoInicio = performance.now();
      if (onLargada) onLargada();
    } else {
      estado.contagemLargada = null;
      clearInterval(timer);
    }
  }, 700);
}
export function definirPedaisJogador(acelerar, frear) {
  if (!estado) return;
  estado.jogador.acelerando = Boolean(acelerar);
  estado.jogador.freando = Boolean(frear);
}
export function mudarFaixaJogador(direcao) {
  if (!estado || !estado.iniciada || estado.finalizada) return;
  estado.jogador.faixa = Math.max(0, Math.min(2, estado.jogador.faixa + direcao));
}
export function ativarNitro() {
  if (!estado || !estado.iniciada || estado.nitro.carga < 100 || estado.nitro.ativo) return;
  estado.nitro.ativo = true;
  estado.nitro.carga = 0;
  estado.nitro.fimNitro = performance.now() + 3800;
}
export function processarAcertoQuiz(ganhoNitro = 35) {
  if (!estado) return null;
  estado.acertos++;
  estado.nitro.carga = Math.min(100, estado.nitro.carga + ganhoNitro);
  if (!estado.itemAtual) {
    estado.itemAtual = ITENS_DISPONIVEIS[Math.floor(Math.random() * ITENS_DISPONIVEIS.length)];
    return estado.itemAtual;
  }
  return null;
}
export function processarErroQuiz() {
  if (!estado || estado.jogador.protegido) return;
  estado.jogador.atordoado = true;
  setTimeout(() => {
    if (estado) estado.jogador.atordoado = false;
  }, 1000);
}
export function usarItemJogador() {
  if (!estado || !estado.itemAtual) return null;
  const item = estado.itemAtual;
  estado.itemAtual = null;
  if (item.id === "TURBO") {
    estado.nitro.ativo = true;
    estado.nitro.fimNitro = performance.now() + 3200;
  } else if (item.id === "ESCUDO") {
    estado.jogador.protegido = true;
    setTimeout(() => {
      if (estado) estado.jogador.protegido = false;
    }, 6500);
  } else if (item.id === "ARMADILHA") {
    estado.armadilhasPista.push({
      x: Math.max(0, estado.jogador.x - 15),
      faixa: estado.jogador.faixa
    });
  }
  return item;
}
export function atualizarCorrida() {
  if (!estado) estado = criarEstadoInicial();
  if (!estado.iniciada || estado.finalizada) return estado;
  const agora = performance.now();
  if (estado.nitro.ativo && agora > estado.nitro.fimNitro) {
    estado.nitro.ativo = false;
  }
  let velAlvo = VELOCIDADE_CRUZEIRO;
  if (estado.jogador.freando) velAlvo = VELOCIDADE_FREIO;
  else if (estado.jogador.acelerando) velAlvo = VELOCIDADE_ACELERANDO;
  if (estado.nitro.ativo) velAlvo = VELOCIDADE_NITRO;
  if (estado.jogador.atordoado) velAlvo = 85;
  estado.jogador.velocidadeKmh += (velAlvo - estado.jogador.velocidadeKmh) * 0.14;
  const metrosPorFrame = (estado.jogador.velocidadeKmh / 3.6) * 0.016;
  estado.jogador.x += metrosPorFrame;
  estado.caixasPista.forEach((c) => {
    if (c.ativa && Math.abs(c.x - estado.jogador.x) < 12 && c.faixa === estado.jogador.faixa) {
      c.ativa = false;
      if (!estado.itemAtual) {
        estado.itemAtual = ITENS_DISPONIVEIS[Math.floor(Math.random() * ITENS_DISPONIVEIS.length)];
      }
      setTimeout(() => {
        c.ativa = true;
        c.x += 1200;
      }, 3000);
    }
  });
  let acima = 0;
  estado.adversarios.forEach((bot) => {
    const diferenca = bot.x - estado.jogador.x;
    const fator = diferenca > 180 ? 0.9 : diferenca < -180 ? 1.08 : 1.0;
    bot.x += ((bot.velocidadeBase * fator) / 3.6) * 0.016;
    if (bot.x > estado.jogador.x) acima++;
  });
  estado.posicaoAtual = acima + 1;
  const pct = Math.min(100, (estado.jogador.x / DISTANCIA_PISTA) * 100);
  estado.quilometragem = {
    kmPercorridos: estado.jogador.x / 1000,
    kmTotal: DISTANCIA_PISTA / 1000,
    porcentagemConcluida: pct
  };
  if (estado.jogador.x >= DISTANCIA_PISTA) {
    estado.finalizada = true;
    const tempoSegundos = Math.max(1, Math.round((agora - estado.tempoInicio) / 1000));
    estado.resultadoRanking = {
      posicao: estado.posicaoAtual,
      tempoSegundos,
      acertos: estado.acertos,
      pontuacao: Math.max(100, (23 - estado.posicaoAtual) * 150 + estado.acertos * 100 - tempoSegundos * 2)
    };
  }
  return estado;
}
