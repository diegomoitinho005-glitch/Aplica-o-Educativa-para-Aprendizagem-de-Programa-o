export const FAIXAS_X = [-3.2, 0, 3.2];
export const DISTANCIA_PISTA = 2500;
export const INTERVALO_QUIZ = 350;
export const DISTANCIA_PORTAL = 75;
export const ESCALA_VEL = 0.34;
export const FATOR_BULLET = 0.35;
export const CARROS_INICIAIS = [17, 15, 10];
export const NITRO_POR_ACERTO = 45;
export const REPARO_POR_ACERTO = 8;
export const DANO_ERRO = 12;
export const NIVEL_NITRO_MAX = 10;
export const CHAVE_SAVE = 'coderace3d_save_v2';

export const ITENS = {
  turbo: { nome: 'Turbo', icone: '🚀', desc: 'Arrancada de 3s acima do Nitro' },
  escudo: { nome: 'Firewall', icone: '🛡️', desc: 'Bloqueia colisões por 8s' },
  reparo: { nome: 'Reparo', icone: '🔧', desc: 'Recupera 35 HP' },
  pem: { nome: 'Pulso PEM', icone: '📡', desc: 'Atordoa rivais num raio de 70m' },
};

const NITRO_CONSUMO = 26;
const DESACEL = 140;
const COMPRIMENTO_CARRO = 4.4;
const LARGURA_CARRO = 2.1;
const MAX_ITENS = 3;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

function embaralhar(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

export function faixaMaisProxima(x) {
  let m = 0;
  for (let i = 1; i < FAIXAS_X.length; i++) {
    if (Math.abs(x - FAIXAS_X[i]) < Math.abs(x - FAIXAS_X[m])) m = i;
  }
  return m;
}

export function velMaxDoCarro(c) {
  const v = Number(c && c.velMax);
  return Number.isFinite(v) && v > 0 ? v : 300;
}

export function vidaMaxDoCarro(c) {
  const v = Math.round(Number(c && c.blindagem));
  return Number.isFinite(v) && v > 0 ? v : 100;
}

export function acelDoCarro(c) {
  const a = Number(c && c.acel);
  const n = Number.isFinite(a) && a > 0 ? (a > 10 ? a / 10 : a) : 5;
  return clamp(n, 1, 10);
}

export function acelKmhPorSeg(c) {
  return 38 + acelDoCarro(c) * 10;
}

export function velNitroDoCarro(c, nivel = 0) {
  const base = Number(c && c.velNitro);
  const b = Number.isFinite(base) && base > 0 ? base : velMaxDoCarro(c) * 1.3;
  return Math.round(b + nivel * 10);
}

export function precoCarro(c) {
  return Math.max(500, Math.round(((velMaxDoCarro(c) - 340) * 40) / 50) * 50);
}

export function precoNitro(nivel) {
  return 200 + nivel * 180;
}

export function calcularRecompensa({ posicao, destruido, acertos, vidaPct }) {
  if (destruido || posicao !== 1) return 0;
  return 250 + acertos * 45 + (vidaPct >= 0.5 ? 50 : 0);
}

function armazenamento() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch (e) {
    return null;
  }
}

export function progressoPadrao() {
  return {
    saldo: 0,
    desbloqueados: CARROS_INICIAIS.slice(),
    nitroNivel: 0,
    selecionado: CARROS_INICIAIS[0],
    nome: '',
  };
}

export function carregarProgresso() {
  const p = progressoPadrao();
  const ls = armazenamento();
  if (!ls) return p;
  try {
    const bruto = JSON.parse(ls.getItem(CHAVE_SAVE) || 'null');
    if (!bruto || typeof bruto !== 'object') return p;
    if (Number.isFinite(bruto.saldo) && bruto.saldo >= 0) p.saldo = Math.floor(bruto.saldo);
    if (Array.isArray(bruto.desbloqueados)) {
      const set = new Set(CARROS_INICIAIS);
      bruto.desbloqueados.forEach((i) => {
        if (Number.isInteger(i) && i >= 0) set.add(i);
      });
      p.desbloqueados = Array.from(set);
    }
    if (Number.isInteger(bruto.nitroNivel)) p.nitroNivel = clamp(bruto.nitroNivel, 0, NIVEL_NITRO_MAX);
    if (Number.isInteger(bruto.selecionado) && p.desbloqueados.includes(bruto.selecionado)) {
      p.selecionado = bruto.selecionado;
    }
    if (typeof bruto.nome === 'string') p.nome = bruto.nome.slice(0, 24);
  } catch (e) {
    return progressoPadrao();
  }
  return p;
}

export function salvarProgresso(p) {
  const ls = armazenamento();
  if (!ls) return;
  try {
    ls.setItem(CHAVE_SAVE, JSON.stringify(p));
  } catch (e) {
    /* armazenamento indisponível */
  }
}

export function comprarCarro(prog, idx, carros) {
  if (prog.desbloqueados.includes(idx)) return { ok: false, erro: 'Esse carro já é seu.' };
  const preco = precoCarro(carros[idx]);
  if (prog.saldo < preco) return { ok: false, erro: 'Faltam $' + (preco - prog.saldo) + ' para comprar.' };
  const novo = {
    ...prog,
    saldo: prog.saldo - preco,
    desbloqueados: prog.desbloqueados.concat(idx),
    selecionado: idx,
  };
  salvarProgresso(novo);
  return { ok: true, prog: novo };
}

export function melhorarNitro(prog) {
  if (prog.nitroNivel >= NIVEL_NITRO_MAX) return { ok: false, erro: 'Nitro já está no nível máximo.' };
  const custo = precoNitro(prog.nitroNivel);
  if (prog.saldo < custo) return { ok: false, erro: 'Faltam $' + (custo - prog.saldo) + ' para o upgrade.' };
  const novo = { ...prog, saldo: prog.saldo - custo, nitroNivel: prog.nitroNivel + 1 };
  salvarProgresso(novo);
  return { ok: true, prog: novo };
}

export function normalizarPergunta(p) {
  if (!p || typeof p !== 'object') return null;
  let alts = p.alternativas !== undefined ? p.alternativas : p.opcoes;
  if (typeof alts === 'string') {
    try {
      alts = JSON.parse(alts);
    } catch (e) {
      alts = alts.split('|');
    }
  }
  if (!Array.isArray(alts)) return null;
  alts = alts.map((a) => String(a));
  if (alts.length < 2) return null;
  const c = p.correta !== undefined ? p.correta : p.resposta;
  let ci = NaN;
  if (typeof c === 'number') ci = c;
  else if (typeof c === 'string') {
    const s = c.trim();
    if (/^\d+$/.test(s)) ci = parseInt(s, 10);
    else if (/^[A-Da-d]$/.test(s)) ci = s.toUpperCase().charCodeAt(0) - 65;
    else ci = alts.findIndex((a) => a.trim() === s);
  }
  if (!Number.isInteger(ci) || ci < 0 || ci >= alts.length) return null;
  const enunciado = String(p.enunciado !== undefined ? p.enunciado : p.pergunta || '').trim();
  if (!enunciado) return null;
  return {
    id: p.id !== undefined ? p.id : null,
    enunciado,
    alternativas: alts,
    correta: ci,
    tema: p.tema ? String(p.tema) : '',
  };
}

function prepararPerguntaPortal(p) {
  const certa = p.alternativas[p.correta];
  let erradas = embaralhar(p.alternativas.filter((_, i) => i !== p.correta)).slice(0, 2);
  const reservas = ['Não sei', 'Nenhuma das anteriores'];
  while (erradas.length < 2) erradas.push(reservas[erradas.length]);
  const ordem = embaralhar([
    { t: certa, ok: true },
    { t: erradas[0], ok: false },
    { t: erradas[1], ok: false },
  ]);
  return {
    id: p.id,
    enunciado: p.enunciado,
    tema: p.tema,
    textos: ordem.map((o) => o.t),
    faixaCorreta: ordem.findIndex((o) => o.ok),
    textoCorreto: certa,
  };
}

export function criarEntrada() {
  return { delta: 0, faixaPedida: null, nitro: false, freio: false, usarItem: false };
}

export function criarEstadoCorrida({ carros, indiceJogador, perguntas = [], nivelNitro = 0 }) {
  const c = carros[indiceJogador];
  const velMax = velMaxDoCarro(c);
  const vidaMax = vidaMaxDoCarro(c);
  const todasVel = carros.map(velMaxDoCarro);
  const minVel = Math.min(...todasVel);
  const maxVel = Math.max(...todasVel);
  const refVel = minVel + (velMax - minVel) * 0.5;

  const linhas = Math.ceil(carros.length / 3);
  const slots = [];
  for (let k = 0; k < carros.length; k++) slots.push({ lane: k % 3, linha: Math.floor(k / 3) });
  const slotJog = Math.min(13, carros.length - 1);
  const outros = embaralhar(slots.filter((_, k) => k !== slotJog));

  const sj = slots[slotJog];
  const jogador = {
    idx: indiceJogador,
    nome: c.nome || 'Jogador',
    lane: sj.lane,
    x: FAIXAS_X[sj.lane],
    vx: 0,
    z: (linhas - 1 - sj.linha) * 9,
    vel: 0,
    velMax,
    velNitro: velNitroDoCarro(c, nivelNitro),
    acelBase: acelKmhPorSeg(c),
    vida: vidaMax,
    vidaMax,
    nitro: 30,
    nitroAtivo: false,
    turbo: 0,
    escudo: 0,
    stun: 0,
    imune: 0,
    itens: [],
    colisoes: 0,
    terminou: false,
  };

  const rivais = [];
  let s = 0;
  for (let i = 0; i < carros.length; i++) {
    if (i === indiceJogador) continue;
    const slot = outros[s++];
    const rc = carros[i];
    const nivel = maxVel > minVel ? (velMaxDoCarro(rc) - minVel) / (maxVel - minVel) : 0.5;
    const cruz = refVel * (0.83 + 0.15 * nivel) + refVel * rand(-0.015, 0.015);
    rivais.push({
      idx: i,
      nome: rc.nome || 'Rival ' + i,
      lane: slot.lane,
      x: FAIXAS_X[slot.lane],
      z: (linhas - 1 - slot.linha) * 9,
      vel: 0,
      cruz,
      acel: rand(60, 85),
      stun: 0,
      cdLane: rand(1, 5),
      trocaProb: rand(0.25, 0.6),
      agressivo: Math.random() < 0.25,
      terminou: false,
      tChegada: null,
    });
  }

  const validas = perguntas.map(normalizarPergunta).filter(Boolean);
  const total = validas.length > 0 ? Math.floor((DISTANCIA_PISTA - 40) / INTERVALO_QUIZ) : 0;
  const sorteadas = [];
  let pool = [];
  for (let i = 0; i < total; i++) {
    if (pool.length === 0) pool = embaralhar(validas);
    sorteadas.push(prepararPerguntaPortal(pool.pop()));
  }

  return {
    fase: 'CONTAGEM',
    contagem: 3,
    ultimoN: null,
    tempoTotal: 0,
    tempoCorrida: 0,
    timeScale: 1,
    jogador,
    rivais,
    todos: [jogador].concat(rivais),
    posicao: 1 + rivais.filter((r) => r.z > jogador.z).length,
    quiz: { total, indice: 0, acertos: 0, erros: 0, perguntas: sorteadas, revisao: [] },
    portal: { ativo: false, z: 0, pergunta: null, indice: -1 },
    feedback: null,
    destruido: false,
    resultado: null,
    fimEm: null,
    eventos: [],
  };
}

function calcularPosicao(e) {
  const j = e.jogador;
  let p = 1;
  for (const r of e.rivais) if (r.z > j.z) p++;
  return p;
}

function finalizar(e, destruido) {
  if (e.fase === 'FIM') return;
  const j = e.jogador;
  e.fase = 'FIM';
  e.destruido = destruido;
  e.portal.ativo = false;
  e.fimEm = e.tempoTotal;
  j.nitroAtivo = false;
  j.terminou = !destruido;
  const posicao = destruido ? calcularPosicao(e) : 1 + e.rivais.filter((r) => r.terminou).length;
  e.posicao = posicao;
  const moedas = calcularRecompensa({
    posicao,
    destruido,
    acertos: e.quiz.acertos,
    vidaPct: j.vida / j.vidaMax,
  });
  e.resultado = {
    posicao,
    totalCarros: e.rivais.length + 1,
    acertos: e.quiz.acertos,
    erros: e.quiz.erros,
    totalQuiz: e.quiz.total,
    destruido,
    venceu: !destruido && posicao === 1,
    moedas,
    vidaFinal: Math.max(0, Math.ceil(j.vida)),
    vidaMax: j.vidaMax,
    tempo: e.tempoCorrida,
    carroIdx: j.idx,
    revisao: e.quiz.revisao.slice(),
  };
  e.eventos.push({ tipo: 'fim', venceu: e.resultado.venceu, destruido });
}

function aplicarDano(e, qtd) {
  const j = e.jogador;
  j.vida = Math.max(0, j.vida - qtd);
  if (j.vida <= 0) finalizar(e, true);
}

function adicionarItem(j, chave) {
  j.itens.push(chave);
  if (j.itens.length > MAX_ITENS) j.itens.shift();
}

function usarItem(e) {
  const j = e.jogador;
  if (j.itens.length === 0) return;
  const chave = j.itens.shift();
  if (chave === 'turbo') {
    j.turbo = 3;
  } else if (chave === 'escudo') {
    j.escudo = 8;
  } else if (chave === 'reparo') {
    j.vida = Math.min(j.vidaMax, j.vida + 35);
  } else if (chave === 'pem') {
    for (const r of e.rivais) {
      if (Math.abs(r.z - j.z) < 70) r.stun = 2.5;
    }
  }
  e.eventos.push({ tipo: 'itemUsado', item: chave });
}

function ativarPortal(e) {
  const q = e.quiz;
  const p = e.portal;
  p.ativo = true;
  p.indice = q.indice;
  p.z = INTERVALO_QUIZ * (q.indice + 1);
  p.pergunta = q.perguntas[q.indice];
  e.eventos.push({ tipo: 'bulletOn' });
}

function resolverPortal(e) {
  const j = e.jogador;
  const q = e.quiz;
  const p = e.portal;
  const perg = p.pergunta;
  const lane = faixaMaisProxima(j.x);
  const letras = ['A', 'B', 'C'];
  const acertou = lane === perg.faixaCorreta;
  p.ativo = false;
  q.indice++;
  e.eventos.push({ tipo: 'bulletOff' });

  if (acertou) {
    q.acertos++;
    j.nitro = Math.min(100, j.nitro + NITRO_POR_ACERTO);
    j.vida = Math.min(j.vidaMax, j.vida + REPARO_POR_ACERTO);
    const chaves = Object.keys(ITENS);
    const item = chaves[Math.floor(Math.random() * chaves.length)];
    adicionarItem(j, item);
    e.feedback = {
      acertou: true,
      ate: e.tempoTotal + 2.6,
      titulo: 'Correto!',
      detalhe: '+' + NITRO_POR_ACERTO + '% Nitro  +' + REPARO_POR_ACERTO + ' HP  ' + ITENS[item].icone + ' ' + ITENS[item].nome,
    };
    e.eventos.push({ tipo: 'acerto', item });
  } else {
    q.erros++;
    j.stun = 1.0;
    j.nitroAtivo = false;
    q.revisao.push({
      enunciado: perg.enunciado,
      tema: perg.tema,
      letraEscolhida: letras[lane],
      escolhida: perg.textos[lane],
      letraCorreta: letras[perg.faixaCorreta],
      correta: perg.textoCorreto,
    });
    e.feedback = {
      acertou: false,
      ate: e.tempoTotal + 3.4,
      titulo: 'Errou!  -' + DANO_ERRO + ' HP',
      detalhe: 'Correta: ' + letras[perg.faixaCorreta] + ') ' + perg.textoCorreto,
    };
    e.eventos.push({ tipo: 'erro' });
    aplicarDano(e, DANO_ERRO);
  }
}

function carroNaFrente(e, ref, x, janela) {
  let melhor = null;
  let menor = janela;
  for (const c of e.todos) {
    if (c === ref) continue;
    if (Math.abs(c.x - x) > 2.2) continue;
    const dz = c.z - ref.z;
    if (dz > 0 && dz < menor) {
      menor = dz;
      melhor = c;
    }
  }
  return melhor;
}

function faixaLivre(e, ref, lane, janela) {
  const fx = FAIXAS_X[lane];
  for (const c of e.todos) {
    if (c === ref) continue;
    if (Math.abs(c.x - fx) < 2.4 || c.lane === lane) {
      if (Math.abs(c.z - ref.z) < janela) return false;
    }
  }
  return true;
}

function tentarTrocar(e, r, preferida, janela) {
  const opcoes = [];
  for (const d of [-1, 1]) {
    const L = r.lane + d;
    if (L < 0 || L > 2) continue;
    if (faixaLivre(e, r, L, janela)) opcoes.push(L);
  }
  if (opcoes.length === 0) return false;
  r.lane = preferida !== null && opcoes.includes(preferida) ? preferida : opcoes[Math.floor(Math.random() * opcoes.length)];
  r.cdLane = rand(1.5, 3.5);
  return true;
}

function atualizarRival(e, r, dt, ts) {
  const j = e.jogador;
  r.stun = Math.max(0, r.stun - dt);
  r.cdLane -= dt;

  let alvo = r.cruz;
  const d = r.z - j.z;
  if (d > 350) alvo *= 0.93;
  else if (d > 180) alvo *= 0.96;
  else if (d < -220) alvo *= 1.035;
  if (r.stun > 0) alvo *= 0.45;

  const frente = carroNaFrente(e, r, r.x, 24);
  if (frente) {
    alvo = Math.min(alvo, frente.vel * 0.97);
    if (r.cdLane <= 0 && r.stun <= 0) tentarTrocar(e, r, null, 15);
  } else if (r.cdLane <= 0 && r.stun <= 0) {
    if (r.agressivo && d > 8 && d < 35 && r.lane !== j.lane && j.vel > r.vel && Math.abs(r.lane - j.lane) === 1) {
      tentarTrocar(e, r, j.lane, 7);
    } else if (Math.random() < r.trocaProb) {
      tentarTrocar(e, r, null, 15);
    } else {
      r.cdLane = rand(2, 5);
    }
  }

  if (e.fase === 'FIM' && r.terminou) alvo = Math.max(alvo, r.cruz);

  if (r.vel < alvo) r.vel = Math.min(alvo, r.vel + r.acel * dt);
  else r.vel = Math.max(alvo, r.vel - 120 * dt);

  r.z += (r.vel / 3.6) * ESCALA_VEL * ts * dt;
  r.x += (FAIXAS_X[r.lane] - r.x) * (1 - Math.exp(-6 * dt));

  if (!r.terminou && r.z >= DISTANCIA_PISTA) {
    r.terminou = true;
    r.tChegada = e.tempoTotal;
  }
}

function colisoesJogador(e) {
  const j = e.jogador;
  for (const r of e.rivais) {
    const dz = r.z - j.z;
    if (Math.abs(dz) > COMPRIMENTO_CARRO + 1) continue;
    const dx = r.x - j.x;
    if (Math.abs(dz) >= COMPRIMENTO_CARRO || Math.abs(dx) >= LARGURA_CARRO) continue;

    const rel = Math.abs(j.vel - r.vel);
    const forca = clamp(0.3 + rel / 150, 0.3, 1);
    const lateral = Math.abs(dz) < 2.8;
    const dano = Math.max(rel >= 30 ? Math.round(5 + forca * 9) : 0, lateral ? 5 : 0);

    if (j.imune <= 0) {
      if (j.escudo > 0) {
        r.stun = 1.5;
        r.vel *= 0.6;
        j.imune = 0.5;
        e.eventos.push({ tipo: 'colisao', forca: 0.4, escudo: true, x: (j.x + r.x) / 2, z: (j.z + r.z) / 2 });
      } else {
        j.imune = 1.0;
        j.colisoes++;
        if (dz > 0) j.vel = Math.min(j.vel, r.vel * 0.9);
        else j.vel *= 0.8;
        r.vel *= 0.85;
        e.eventos.push({ tipo: 'colisao', forca, escudo: false, x: (j.x + r.x) / 2, z: (j.z + r.z) / 2 });
        if (dano > 0) aplicarDano(e, dano);
        if (e.fase !== 'CORRENDO') return;
      }
    }

    const lado = dx === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dx);
    r.x += lado * (LARGURA_CARRO - Math.abs(dx)) * 0.5;
    j.x -= lado * (LARGURA_CARRO - Math.abs(dx)) * 0.2;
    if (dz > 0) j.z -= (COMPRIMENTO_CARRO - dz) * 0.5;
    else r.z -= (COMPRIMENTO_CARRO + dz) * 0.5;
  }
}

export function atualizarCorrida(e, dt, entrada) {
  e.eventos.length = 0;
  dt = clamp(dt, 0, 0.05);
  e.tempoTotal += dt;
  const j = e.jogador;

  if (e.fase === 'CONTAGEM') {
    e.contagem -= dt;
    const n = Math.ceil(e.contagem);
    if (n > 0 && n !== e.ultimoN) {
      e.ultimoN = n;
      e.eventos.push({ tipo: 'contagem', n });
    }
    entrada.delta = 0;
    entrada.faixaPedida = null;
    entrada.usarItem = false;
    if (e.contagem <= 0) {
      e.fase = 'CORRENDO';
      j.imune = 2.5;
      e.eventos.push({ tipo: 'largada' });
    }
    return e;
  }

  const emCorrida = e.fase === 'CORRENDO';
  if (emCorrida) e.tempoCorrida += dt;

  const alvoTs = emCorrida && e.portal.ativo ? FATOR_BULLET : 1;
  e.timeScale += (alvoTs - e.timeScale) * Math.min(1, dt * 4);
  const ts = e.timeScale;

  j.stun = Math.max(0, j.stun - dt);
  j.imune = Math.max(0, j.imune - dt);
  j.turbo = Math.max(0, j.turbo - dt);
  j.escudo = Math.max(0, j.escudo - dt);

  if (emCorrida && j.stun <= 0) {
    let nova = j.lane;
    if (entrada.faixaPedida !== null) nova = clamp(entrada.faixaPedida, 0, 2);
    else if (entrada.delta !== 0) nova = clamp(j.lane + clamp(entrada.delta, -2, 2), 0, 2);
    if (nova !== j.lane) {
      j.lane = nova;
      e.eventos.push({ tipo: 'troca' });
    }
  }
  entrada.faixaPedida = null;
  entrada.delta = 0;

  const xAntes = j.x;
  j.x += (FAIXAS_X[j.lane] - j.x) * (1 - Math.exp(-10 * dt));
  j.vx = dt > 0 ? (j.x - xAntes) / dt : 0;

  const estavaNitro = j.nitroAtivo;
  j.nitroAtivo = emCorrida && entrada.nitro && !entrada.freio && j.stun <= 0 && j.nitro > 0.01;
  if (j.nitroAtivo) j.nitro = Math.max(0, j.nitro - NITRO_CONSUMO * dt);
  if (j.nitroAtivo !== estavaNitro) e.eventos.push({ tipo: j.nitroAtivo ? 'nitroOn' : 'nitroOff' });

  if (emCorrida && entrada.usarItem) usarItem(e);
  entrada.usarItem = false;

  let alvo = j.velMax;
  let ac = j.acelBase;
  if (j.turbo > 0) {
    alvo = j.velNitro * 1.05;
    ac *= 2.4;
  } else if (j.nitroAtivo) {
    alvo = j.velNitro;
    ac *= 2.4;
  }
  if (j.stun > 0) alvo *= 0.55;
  let desacel = DESACEL;
  if (emCorrida && entrada.freio) {
    alvo = Math.min(alvo, j.velMax * 0.3);
    desacel = 320;
  }
  if (!emCorrida) {
    alvo = e.destruido ? 0 : j.velMax * 0.45;
    if (e.destruido) desacel = 260;
  }

  if (j.vel < alvo) j.vel = Math.min(alvo, j.vel + ac * dt);
  else j.vel = Math.max(alvo, j.vel - desacel * dt);

  j.z += (j.vel / 3.6) * ESCALA_VEL * ts * dt;

  if (emCorrida && j.z >= DISTANCIA_PISTA) finalizar(e, false);

  if (e.fase === 'CORRENDO') {
    const q = e.quiz;
    if (!e.portal.ativo && q.indice < q.total) {
      const zPortal = INTERVALO_QUIZ * (q.indice + 1);
      if (j.z >= zPortal - DISTANCIA_PORTAL) ativarPortal(e);
    }
    if (e.portal.ativo && j.z >= e.portal.z) resolverPortal(e);
  }

  for (const r of e.rivais) atualizarRival(e, r, dt, ts);

  if (e.fase === 'CORRENDO') colisoesJogador(e);

  if (e.fase === 'CORRENDO') e.posicao = calcularPosicao(e);
  return e;
}

export function snapshotHud(e) {
  const j = e.jogador;
  const q = e.quiz;
  const p = e.portal;
  return {
    fase: e.fase,
    contagem: Math.max(0, Math.ceil(e.contagem)),
    posicao: e.posicao,
    totalCarros: e.rivais.length + 1,
    distancia: Math.min(Math.max(0, j.z), DISTANCIA_PISTA),
    pista: DISTANCIA_PISTA,
    tempo: e.tempoCorrida,
    vel: Math.round(j.vel * e.timeScale),
    velMax: j.velMax,
    vida: Math.ceil(j.vida),
    vidaMax: j.vidaMax,
    nitro: j.nitro,
    nitroAtivo: j.nitroAtivo,
    turbo: j.turbo > 0,
    escudo: j.escudo > 0,
    stun: j.stun > 0,
    itens: j.itens.slice(),
    faixa: j.lane,
    bullet: p.ativo,
    desafiosFeitos: q.indice,
    desafiosTotal: q.total,
    acertos: q.acertos,
    erros: q.erros,
    pergunta: p.ativo && p.pergunta ? p.pergunta : null,
    feedback: e.feedback && e.tempoTotal < e.feedback.ate ? e.feedback : null,
    destruido: e.destruido,
  };
}
// Compatibilidade com quiz.js antigo
export function processarAcertoQuiz() { return null; }
export function processarErroQuiz() { return null; }
