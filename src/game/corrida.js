import { SistemaNitro } from './nitro.js';
import { InventarioItens } from './itens.js';

const nitro = new SistemaNitro();
const inventario = new InventarioItens();

// Os 5 Ã¡udios mapeados para assets/audio/
const sons = {
    motor: new Audio('./assets/audio/motor.mp3'),
    nitro: new Audio('./assets/audio/nitro.mp3'),
    acerto: new Audio('./assets/audio/quiz-acerto.mp3'),
    erro: new Audio('./assets/audio/quiz-erro.mp3'),
    largada: new Audio('./assets/audio/largada.mp3')
};
sons.motor.loop = true;

function tocarSom(audio) {
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
}

// Estado da Corrida
let pausado = true;
let finalizada = false;
let tempoInicio = null;
let tempoAcumuladoMs = 0;
let acertosNoQuiz = 0;
let contagemLargada = null;
const DISTANCIA_PISTA = 6000;
const TOTAL_CORREDORES = 22;

// Jogador (1Âº corredor)
let jogador = {
    x: 0,
    faixa: 1,
    velocidadeBase: 5.0,
    penalidade: 1.0,
    atordoado: false,
    protegido: false
};

// Gera 21 adversÃ¡rios (totalizando 22 corredores na pista)
const NOMES_BOTS = [
    'Buggy JS', 'Python Kart', 'Java Turbo', 'C++ Nitro', 'Rust Racer',
    'Go Speed', 'Ruby Drift', 'PHP Express', 'Swift Dash', 'Kotlin Jet',
    'TypeScript GT', 'SQL Phantom', 'HTML Bullet', 'CSS Flash', 'Docker Van',
    'Linux Penguin', 'Git Rocket', 'Node Runner', 'React Storm', 'Vue Thunder',
    'Binary Boss'
];

let adversarios = NOMES_BOTS.map((nome, index) => ({
    id: index + 1,
    nome,
    x: 0,
    faixa: index % 3,
    velocidadeBase: Number((4.3 + (index % 8) * 0.1).toFixed(2)),
    atordoado: false,
    item: null
}));

// Caixas surpresa espalhadas pela pista
let caixasPista = [];
[400, 900, 1400, 1900, 2400].forEach((posX, bloco) => {
    for (let faixa = 0; faixa < 3; faixa++) {
        caixasPista.push({
            id: `${bloco}-${faixa}`,
            x: posX,
            faixa,
            ativa: true
        });
    }
});

// Armadilhas jogadas na pista (Bananas)
let armadilhasPista = [];

// =========================================================================
// FUNÃ‡Ã•ES PÃšBLICAS (Para Diego e Clara chamarem na integraÃ§Ã£o)
// =========================================================================

export function iniciarCorrida(aoFinalizarContagem) {
    if (contagemLargada !== null) return;

    pausado = true;
    finalizada = false;
    contagemLargada = 3;
    tocarSom(sons.largada);

    const intervalo = setInterval(() => {
        contagemLargada--;

        if (contagemLargada === 0) {
            contagemLargada = 'VAI!';
            pausado = false;
            tempoInicio = Date.now();
            tocarSom(sons.motor);
            if (aoFinalizarContagem) aoFinalizarContagem();

            setTimeout(() => {
                contagemLargada = null;
            }, 1000);

            clearInterval(intervalo);
        }
    }, 1000);
}

export function pausarCorrida(estado = true) {
    if (estado && !pausado && tempoInicio) {
        tempoAcumuladoMs += Date.now() - tempoInicio;
    } else if (!estado && pausado) {
        tempoInicio = Date.now();
    }
    pausado = estado;
    estado ? sons.motor.pause() : tocarSom(sons.motor);
}

export function adicionarCargaNitro(valor) {
    return nitro.adicionarCarga(valor);
}

export function ativarNitro() {
    return nitro.ativar(
        () => tocarSom(sons.nitro),
        () => {}
    );
}

export function reduzirVelocidade(duracaoMs = 2000) {
    if (jogador.protegido) return false;
    jogador.penalidade = 0.45;
    jogador.atordoado = true;
    tocarSom(sons.erro);
    setTimeout(() => {
        jogador.penalidade = 1.0;
        jogador.atordoado = false;
    }, duracaoMs);
    return true;
}

export function processarAcertoQuiz(cargaNitro = 35) {
    acertosNoQuiz++;
    adicionarCargaNitro(cargaNitro);
    tocarSom(sons.acerto);
    return inventario.sortear(calcularPosicaoAtual());
}

export function processarErroQuiz() {
    reduzirVelocidade(2000);
}

export function mudarFaixaJogador(direcao) {
    if (pausado) return;
    jogador.faixa = Math.max(0, Math.min(2, jogador.faixa + direcao));
}

export function usarItemJogador() {
    if (pausado) return null;
    const item = inventario.usar();
    if (!item) return null;

    switch (item.id) {
        case 'COGUMELO':
            nitro.adicionarCarga(100);
            ativarNitro();
            break;

        case 'ESCUDO':
            jogador.protegido = true;
            tocarSom(sons.acerto);
            setTimeout(() => { jogador.protegido = false; }, 5000);
            break;

        case 'BANANA':
            armadilhasPista.push({ x: jogador.x - 20, faixa: jogador.faixa, ativa: true });
            break;

        case 'CASCO_VERDE': {
            const alvosMesmaFaixa = adversarios
                .filter(b => b.faixa === jogador.faixa && b.x > jogador.x && !b.atordoado)
                .sort((a, b) => a.x - b.x);
            if (alvosMesmaFaixa.length > 0) atordoarCorredor(alvosMesmaFaixa[0], 2500);
            break;
        }

        case 'CASCO_VERMELHO': {
            const alvosProximos = adversarios
                .filter(b => b.x > jogador.x && !b.atordoado)
                .sort((a, b) => a.x - b.x);
            if (alvosProximos.length > 0) atordoarCorredor(alvosProximos[0], 2500);
            break;
        }

        case 'CASCO_AZUL': {
            const ordenados = [...adversarios].sort((a, b) => b.x - a.x);
            if (ordenados.length > 0 && ordenados[0].x > jogador.x) {
                atordoarCorredor(ordenados[0], 3000);
            }
            break;
        }

        case 'RAIO':
            tocarSom(sons.nitro);
            adversarios.forEach(bot => atordoarCorredor(bot, 3500));
            break;
    }

    return item;
}

// =========================================================================
// LÃ“GICA INTERNA DA PISTA E RANKING
// =========================================================================

function atordoarCorredor(corredor, duracaoMs = 2500) {
    if (corredor === jogador) {
        reduzirVelocidade(duracaoMs);
    } else {
        corredor.atordoado = true;
        setTimeout(() => { corredor.atordoado = false; }, duracaoMs);
    }
}

function calcularPosicaoAtual() {
    const botsNaFrente = adversarios.filter(b => b.x > jogador.x).length;
    return botsNaFrente + 1;
}

function checarColisoes(corredor, isJogador) {
    caixasPista.forEach(caixa => {
        if (caixa.ativa && caixa.faixa === corredor.faixa && Math.abs(corredor.x - caixa.x) < 20) {
            caixa.ativa = false;
            setTimeout(() => { caixa.ativa = true; }, 4000);

            if (isJogador) {
                tocarSom(sons.acerto);
                inventario.sortear(calcularPosicaoAtual());
            } else if (!corredor.item) {
                corredor.item = 'CASCO_VERMELHO';
                setTimeout(() => {
                    if (corredor.item && jogador.x > corredor.x && !pausado) {
                        atordoarCorredor(jogador, 2000);
                    }
                    corredor.item = null;
                }, 2200);
            }
        }
    });

    armadilhasPista.forEach(armadilha => {
        if (armadilha.ativa && armadilha.faixa === corredor.faixa && Math.abs(corredor.x - armadilha.x) < 15) {
            armadilha.ativa = false;
            atordoarCorredor(corredor, 2000);
        }
    });
}

function calcularResultadoRanking() {
    const tempoTotalMs = tempoAcumuladoMs + (Date.now() - tempoInicio);
    const tempoSegundos = Math.max(1, Math.floor(tempoTotalMs / 1000));
    const posicao = calcularPosicaoAtual();

    const bonusPosicao = Math.max(20, (TOTAL_CORREDORES + 1 - posicao) * 25);
    const pontuacao = Math.max(0, (acertosNoQuiz * 100) + bonusPosicao - tempoSegundos);

    return {
        posicao,
        totalCorredores: TOTAL_CORREDORES,
        tempoSegundos,
        acertos: acertosNoQuiz,
        pontuacao
    };
}

export function atualizarCorrida() {
    if (pausado || finalizada) return obterEstadoAtual();

    const velJogador = jogador.velocidadeBase * nitro.multiplicador * jogador.penalidade;
    jogador.x += velJogador;
    sons.motor.playbackRate = Math.max(0.8, Math.min(2.0, velJogador / 5));
    checarColisoes(jogador, true);

    adversarios.forEach(bot => {
        const fator = bot.atordoado ? 0.2 : 1.0;
        bot.x += bot.velocidadeBase * fator;
        checarColisoes(bot, false);
    });

    if (jogador.x >= DISTANCIA_PISTA) {
        finalizada = true;
        pausarCorrida(true);
        return { ...obterEstadoAtual(), finalizada: true, resultadoRanking: calcularResultadoRanking() };
    }

    return obterEstadoAtual();
}

export function obterEstadoAtual() {
    const velocidadeKmh = Math.round(jogador.velocidadeBase * nitro.multiplicador * jogador.penalidade * 24);
    const kmPercorridos = Number((Math.min(jogador.x, DISTANCIA_PISTA) / 1000).toFixed(2));
    const kmTotal = Number((DISTANCIA_PISTA / 1000).toFixed(2));
    const kmRestantes = Number(Math.max(0, kmTotal - kmPercorridos).toFixed(2));
    const porcentagemConcluida = Math.min(100, Math.round((jogador.x / DISTANCIA_PISTA) * 100));

    return {
        finalizada: false,
        contagemLargada,
        distanciaTotal: DISTANCIA_PISTA,
        totalCorredores: TOTAL_CORREDORES,
        posicaoAtual: calcularPosicaoAtual(),
        quilometragem: {
            kmPercorridos,
            kmTotal,
            kmRestantes,
            porcentagemConcluida
        },
        jogador: {
            ...jogador,
            velocidadeAtual: velocidadeKmh,
            velocidadeKmh
        },
        adversarios: adversarios.map(b => ({
            ...b,
            kmPercorridos: Number((Math.min(b.x, DISTANCIA_PISTA) / 1000).toFixed(2))
        })),
        nitro: { carga: nitro.carga, ativo: nitro.ativo },
        itemAtual: inventario.itemAtual,
        caixasPista: caixasPista.filter(c => c.ativa),
        armadilhasPista: armadilhasPista.filter(a => a.ativa)
    };
}
