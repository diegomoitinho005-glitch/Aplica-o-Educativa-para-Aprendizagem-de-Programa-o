import { LISTA_CARROS } from "./carros3D.js";
const DISTANCIA_PISTA = 10000;
const VELOCIDADE_CRUZEIRO = 220;
const VELOCIDADE_FREIO = 55;
const VELOCIDADE_ACELERANDO = 350;
const VELOCIDADE_NITRO = 315;
const COMPRIMENTO_CARRO = 5.4;
const ITENS_DISPONIVEIS = [
  { id: "TURBO", nome: "Turbo NOS", icone: "🔥" },
  { id: "ESCUDO", nome: "Firewall", icone: "🛡️" },
  { id: "REPARO", nome: "Reparo +35%", icone: "🔧" },
  { id: "ARMADILHA", nome: "Bug na Pista", icone: "⚠️" }
];
let estado = null;
function criarEstadoInicial(indiceCarro = 0) {
  const specs = LISTA_CARROS[indiceCarro] || LISTA_CARROS[0];
  const vidaMax = Math.round(80 + (specs.blindagem || 80) * 0.4); // 108 a 120 HP
  const adversarios = Array.from({ length: 21 }, (_, i) => ({
    id: i + 1,
    x: 42 + (i % 7) * 72 + Math.floor(i / 7) * 20,
    faixa: i % 3,
    velocidadeBase: 118 + (i % 7) * 11,
    velocidadeAtual: 118 + (i % 7) * 11,
    nitroAtivo: false,
    fimNitro: 0,
    proximoNitro: performance.now() + 4000 + (i * 1100),
    atordoado: false,
    fimAtordoado: 0
  }));
  const caixasPista = Array.from({ length: 24 }, (_, i) => ({
    x: 240 + i * 330,
    faixa: (i * 2) % 3,
    ativa: true
  }));
  return {
    iniciada: false,
    finalizada: false,
    derrotaPorDano: false,
    contagemLargada: 3,
    tempoInicio: 0,
    acertos: 0,
    takedowns: 0,
    eventoColisao: null,
    specsCarro: specs,
    jogador: {
      x: 0,
      faixa: 1,
      velocidadeKmh: 0,
      velCruzeiro: 112,
      velAcelerando: Math.round(185 + ((specs.velMax || 380) - 350) * 0.55),
      velNitro: (specs.velMax || 390) + Number(localStorage.getItem('cr_nitro_bonus') || 0),
      taxaAcel: 0.065 + ((specs.acel || 90) / 100) * 0.035,
      vida: vidaMax,
      vidaMax,
      acelerando: false,
      freando: false,
      atordoado: false,
      protegido: false,
      cooldownBatida: 0
    },
    nitro: { carga: 25, ativo: false, fimNitro: 0 },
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
export function iniciarCorrida(onLargada, indiceCarro = 0) {
  estado = criarEstadoInicial(indiceCarro);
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
function aplicarDanoJogador(dano, agora, faixaImpacto) {
  if (estado.jogador.protegido) return;
  estado.jogador.vida = Math.max(0, estado.jogador.vida - dano);
  if (estado.jogador.vida <= 0) {
    estado.finalizada = true;
    estado.derrotaPorDano = true;
    const tempoSegundos = Math.max(1, Math.round((agora - estado.tempoInicio) / 1000));
    estado.resultadoRanking = {
      posicao: estado.posicaoAtual,
      tempoSegundos,
      acertos: estado.acertos,
      takedowns: estado.takedowns,
      perdaTotal: true,
      pontuacao: Math.max(50, estado.acertos * 80 + estado.takedowns * 100)
    };
  } else {
    estado.eventoColisao = {
      tipo: "BATIDA",
      dano,
      vidaRestante: estado.jogador.vida,
      faixa: faixaImpacto,
      intensidade: 0.9,
      tempo: agora
    };
  }
}
export function mudarFaixaJogador(direcao) {
  if (!estado || !estado.iniciada || estado.finalizada) return;
  const novaFaixa = Math.max(0, Math.min(2, estado.jogador.faixa + direcao));
  if (novaFaixa === estado.jogador.faixa) return;
  const rivalLateral = estado.adversarios.find(
    (b) => b.faixa === novaFaixa && Math.abs(b.x - estado.jogador.x) < COMPRIMENTO_CARRO * 0.85
  );
  if (rivalLateral) {
    const agora = performance.now();
    const faixaEmpurrao = Math.max(0, Math.min(2, novaFaixa + direcao));
    if (faixaEmpurrao !== novaFaixa) {
      rivalLateral.faixa = faixaEmpurrao;
    } else {
      rivalLateral.x += estado.jogador.velocidadeKmh >= rivalLateral.velocidadeAtual ? 6.5 : -6.5;
    }
    rivalLateral.atordoado = true;
    rivalLateral.fimAtordoado = agora + 1200;
    if (estado.nitro.ativo || estado.jogador.protegido) {
      estado.takedowns++;
      estado.eventoColisao = { tipo: "TAKEDOWN", faixa: novaFaixa, intensidade: 1.0, tempo: agora };
    } else {
      estado.jogador.velocidadeKmh = Math.max(60, estado.jogador.velocidadeKmh * 0.8);
      aplicarDanoJogador(14, agora, novaFaixa);
    }
  }
  estado.jogador.faixa = novaFaixa;
}
export function ativarNitro() {
  if (!estado || !estado.iniciada || estado.nitro.carga < 100 || estado.nitro.ativo) return;
  estado.nitro.ativo = true;
  estado.nitro.carga = 0;
  estado.nitro.fimNitro = performance.now() + 4200;
}
export function processarAcertoQuiz(ganhoNitro = 35) {
  if (!estado) return null;
  estado.acertos++;
  estado.nitro.carga = Math.min(100, estado.nitro.carga + ganhoNitro);
  // Acertar questão também recupera um pouco da blindagem
  estado.jogador.vida = Math.min(estado.jogador.vidaMax, estado.jogador.vida + 6);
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
  }, 900);
}
export function usarItemJogador() {
  if (!estado || !estado.itemAtual) return null;
  const item = estado.itemAtual;
  estado.itemAtual = null;
  if (item.id === "TURBO") {
    estado.nitro.ativo = true;
    estado.nitro.fimNitro = performance.now() + 3600;
  } else if (item.id === "ESCUDO") {
    estado.jogador.protegido = true;
    setTimeout(() => {
      if (estado) estado.jogador.protegido = false;
    }, 6500);
  } else if (item.id === "REPARO") {
    estado.jogador.vida = Math.min(estado.jogador.vidaMax, estado.jogador.vida + Math.round(estado.jogador.vidaMax * 0.35));
  } else if (item.id === "ARMADILHA") {
    estado.armadilhasPista.push({
      x: Math.max(0, estado.jogador.x - 10),
      faixa: estado.jogador.faixa
    });
  }
  return item;
}
export function atualizarCorrida() {
  if (!estado) estado = criarEstadoInicial(0);
  if (!estado.iniciada || estado.finalizada) return estado;
  const agora = performance.now();
  if (estado.nitro.ativo && agora > estado.nitro.fimNitro) {
    estado.nitro.ativo = false;
  }
  // Ritmo mais cadenciado e controlável
  let velAlvo = estado.jogador.velCruzeiro;
  if (estado.jogador.freando) velAlvo = 45;
  else if (estado.jogador.acelerando) velAlvo = estado.jogador.velAcelerando;
  if (estado.nitro.ativo) velAlvo = estado.jogador.velNitro;
  if (estado.jogador.atordoado) velAlvo = 75;
  estado.jogador.velocidadeKmh += (velAlvo - estado.jogador.velocidadeKmh) * estado.jogador.taxaAcel;
  const metrosPorFrame = (estado.jogador.velocidadeKmh / 3.6) * 0.015;
  estado.jogador.x += metrosPorFrame;
  // Coleta de caixas na pista
  estado.caixasPista.forEach((c) => {
    if (c.ativa && Math.abs(c.x - estado.jogador.x) < 10 && c.faixa === estado.jogador.faixa) {
      c.ativa = false;
      if (!estado.itemAtual) {
        estado.itemAtual = ITENS_DISPONIVEIS[Math.floor(Math.random() * ITENS_DISPONIVEIS.length)];
      }
      setTimeout(() => {
        c.ativa = true;
        c.x += 1100;
      }, 3000);
    }
  });
  // Atualização dos 21 rivais (com Nitro / Turbo próprio e colisões sólidas)
  let acima = 0;
  estado.adversarios.forEach((bot) => {
    if (bot.atordoado && agora > bot.fimAtordoado) bot.atordoado = false;
    // IA dos rivais ativa Nitro/Turbo periodicamente!
    if (!bot.nitroAtivo && !bot.atordoado && agora > bot.proximoNitro) {
      bot.nitroAtivo = true;
      bot.fimNitro = agora + 2400 + Math.random() * 1400;
      bot.proximoNitro = agora + 8000 + Math.random() * 7000;
    }
    if (bot.nitroAtivo && agora > bot.fimNitro) {
      bot.nitroAtivo = false;
    }
    // Armadilha Bug na Pista
    estado.armadilhasPista.forEach((arm) => {
      if (!arm.usada && arm.faixa === bot.faixa && Math.abs(arm.x - bot.x) < 4.5) {
        arm.usada = true;
        bot.atordoado = true;
        bot.nitroAtivo = false;
        bot.fimAtordoado = agora + 1800;
        bot.velocidadeAtual = 55;
      }
    });
    const diferenca = bot.x - estado.jogador.x;
    const fator = diferenca > 180 ? 0.9 : diferenca < -180 ? 1.08 : 1.0;
    const bonusNitroBot = bot.nitroAtivo ? 1.48 : 1.0;
    const velBotAlvo = bot.atordoado ? 65 : bot.velocidadeBase * fator * bonusNitroBot;
    bot.velocidadeAtual += (velBotAlvo - bot.velocidadeAtual) * 0.1;
    bot.x += (bot.velocidadeAtual / 3.6) * 0.015;
    // Impede bots de atravessarem outros bots na mesma faixa
    estado.adversarios.forEach((outro) => {
      if (outro.id === bot.id || outro.faixa !== bot.faixa) return;
      const dist = outro.x - bot.x;
      if (dist > 0 && dist < COMPRIMENTO_CARRO) {
        if (bot.nitroAtivo) {
          // Bot com turbo tenta desviar de faixa!
          const livre = [0, 1, 2].find((f) => f !== bot.faixa);
          if (livre !== undefined) bot.faixa = livre;
        } else {
          bot.x = outro.x - COMPRIMENTO_CARRO;
          bot.velocidadeAtual = Math.min(bot.velocidadeAtual, outro.velocidadeAtual * 0.95);
        }
      }
    });
    // COLISÃO FÍSICA REAL COM CICLO DE VIDA (HP)
    if (bot.faixa === estado.jogador.faixa) {
      const dist = bot.x - estado.jogador.x;
      if (Math.abs(dist) < COMPRIMENTO_CARRO) {
        const empurrao = COMPRIMENTO_CARRO - Math.abs(dist) + 0.4;
        if (estado.nitro.ativo || estado.jogador.protegido) {
          const alternativas = [0, 1, 2].filter((f) => f !== bot.faixa);
          bot.faixa = alternativas[Math.floor(Math.random() * alternativas.length)];
          bot.atordoado = true;
          bot.fimAtordoado = agora + 1600;
          bot.velocidadeAtual = 70;
          estado.takedowns++;
          estado.eventoColisao = { tipo: "TAKEDOWN", faixa: estado.jogador.faixa, intensidade: 1.0, tempo: agora };
        } else if (dist >= 0) {
          estado.jogador.x = bot.x - COMPRIMENTO_CARRO;
          bot.x += empurrao * 1.35;
          bot.velocidadeAtual = Math.max(bot.velocidadeAtual, estado.jogador.velocidadeKmh * 0.9);
          const impacto = Math.max(12, estado.jogador.velocidadeKmh - bot.velocidadeAtual);
          estado.jogador.velocidadeKmh = Math.max(55, estado.jogador.velocidadeKmh - impacto * 0.6 - 18);
          if (agora > estado.jogador.cooldownBatida) {
            estado.jogador.cooldownBatida = agora + 550;
            const dano = Math.min(28, Math.max(10, Math.round(impacto * 0.25)));
            aplicarDanoJogador(dano, agora, estado.jogador.faixa);
          }
        } else {
          bot.x = estado.jogador.x - COMPRIMENTO_CARRO;
          estado.jogador.x += empurrao * 0.75;
          bot.velocidadeAtual = Math.max(65, bot.velocidadeAtual * 0.72);
          if (agora > estado.jogador.cooldownBatida) {
            estado.jogador.cooldownBatida = agora + 550;
            aplicarDanoJogador(8, agora, estado.jogador.faixa);
          }
        }
      }
    }
    if (bot.x > estado.jogador.x) acima++;
  });
  estado.armadilhasPista = estado.armadilhasPista.filter((a) => !a.usada);
  estado.posicaoAtual = acima + 1;
  const pct = Math.min(100, (estado.jogador.x / DISTANCIA_PISTA) * 100);
  estado.quilometragem = {
    kmPercorridos: estado.jogador.x / 1000,
    kmTotal: DISTANCIA_PISTA / 1000,
    porcentagemConcluida: pct
  };
  if (estado.jogador.x >= DISTANCIA_PISTA && !estado.finalizada) {
    estado.finalizada = true;
    const tempoSegundos = Math.max(1, Math.round((agora - estado.tempoInicio) / 1000));
    estado.resultadoRanking = {
      posicao: estado.posicaoAtual,
      tempoSegundos,
      acertos: estado.acertos,
      takedowns: estado.takedowns,
      perdaTotal: false,
      pontuacao: Math.max(
        100,
        (23 - estado.posicaoAtual) * 150 + estado.acertos * 100 + estado.takedowns * 120 - tempoSegundos * 2
      )
    };
  }
  return estado;
}
