import { LISTA_CARROS } from '../game/carros3D.js';
import { BANCO_PERGUNTAS } from '../game/quiz.js';
import { PreviewGaragem3D, MotorPista3D } from './motor3d.js';
import {
  ITENS,
  NIVEL_NITRO_MAX,
  criarEstadoCorrida,
  atualizarCorrida,
  criarEntrada,
  snapshotHud,
  normalizarPergunta,
  carregarProgresso,
  salvarProgresso,
  comprarCarro,
  melhorarNitro,
  precoCarro,
  precoNitro,
  vidaMaxDoCarro,
  velMaxDoCarro,
  velNitroDoCarro,
  acelDoCarro,
} from '../game/corrida.js';

async function importarLib(nome, global) {
  try {
    return await import(nome);
  } catch (err) {
    if (typeof window !== 'undefined' && window[global]) return window[global];
    throw err;
  }
}

const ReactMod = await importarLib('react', 'React');
const React = ReactMod.default || ReactMod;

async function obterCreateRoot() {
  for (const nome of ['react-dom/client', 'react-dom']) {
    try {
      const m = await import(nome);
      const c = m.createRoot || (m.default && m.default.createRoot);
      if (c) return c;
    } catch (err) {
      /* tenta o próximo */
    }
  }
  if (window.ReactDOM && window.ReactDOM.createRoot) return window.ReactDOM.createRoot.bind(window.ReactDOM);
  throw new Error('react-dom não encontrado (importmap ou window.ReactDOM).');
}

const { useState, useEffect, useRef, useMemo, useCallback } = React;
const h = React.createElement;

const API = (typeof window !== 'undefined' && window.CODERACE_API) || (import.meta.env.VITE_API_URL || '');
const PIN_PROFESSOR = '1234';

async function api(caminho, opcoes) {
  const r = await fetch(API + caminho, opcoes);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const txt = await r.text();
  if (!txt) return null;
  try {
    return JSON.parse(txt);
  } catch (err) {
    return txt;
  }
}

function corCss(c) {
  if (typeof c === 'number') return '#' + c.toString(16).padStart(6, '0');
  if (typeof c === 'string' && c) return c;
  return '#22e6ff';
}

function fmtTempo(s) {
  const t = Math.max(0, Math.floor(s));
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}

/* ------------------------------------------------------------------ */
/* Áudio procedural (Web Audio API)                                    */
/* ------------------------------------------------------------------ */

class AudioJogo {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.mudo = false;
    this.bufRuido = null;
    this.motorOsc = null;
    this.motorGain = null;
  }

  iniciar() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.mudo ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.bufRuido = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.bufRuido.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

      this.motorOsc = this.ctx.createOscillator();
      this.motorOsc.type = 'sawtooth';
      const filtro = this.ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 420;
      this.motorGain = this.ctx.createGain();
      this.motorGain.gain.value = 0;
      this.motorOsc.connect(filtro);
      filtro.connect(this.motorGain);
      this.motorGain.connect(this.master);
      this.motorOsc.start();
    } catch (err) {
      this.ctx = null;
    }
  }

  mutar(m) {
    this.mudo = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  pausar(p) {
    if (!this.ctx) return;
    if (p) this.ctx.suspend();
    else this.ctx.resume();
  }

  fechar() {
    try {
      if (this.motorOsc) this.motorOsc.stop();
      if (this.ctx) this.ctx.close();
    } catch (err) {
      /* ignora */
    }
    this.ctx = null;
  }

  _tom(freq, dur, tipo, vol, atraso, fim) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (atraso || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = tipo || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (fim) osc.frequency.exponentialRampToValueAtTime(Math.max(20, fim), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _ruido(dur, vol, tipo, f0, f1) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.bufRuido;
    const f = c.createBiquadFilter();
    f.type = tipo;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  troca() {
    this._ruido(0.09, 0.22, 'highpass', 1800, 5200);
  }

  nitro() {
    this._ruido(0.7, 0.45, 'bandpass', 500, 3200);
    this._tom(110, 0.6, 'sawtooth', 0.12, 0, 340);
  }

  acerto() {
    [523, 659, 784, 1047].forEach((f, i) => this._tom(f, 0.22, 'triangle', 0.22, i * 0.07));
  }

  erro() {
    this._tom(240, 0.3, 'sawtooth', 0.22, 0, 110);
    this._tom(160, 0.4, 'square', 0.14, 0.12, 70);
  }

  colisao(forca) {
    const f = Math.max(0.3, Math.min(1, forca || 0.5));
    this._ruido(0.35, 0.5 * f + 0.15, 'lowpass', 2400, 120);
    this._tom(100, 0.3, 'sine', 0.5 * f + 0.1, 0, 38);
  }

  item() {
    this._tom(880, 0.12, 'square', 0.12, 0);
    this._tom(1320, 0.18, 'square', 0.12, 0.09);
  }

  contagem() {
    this._tom(440, 0.18, 'square', 0.16, 0);
  }

  largada() {
    this._tom(880, 0.5, 'square', 0.2, 0);
  }

  bullet(ligar) {
    if (ligar) this._tom(300, 0.5, 'sine', 0.2, 0, 70);
    else this._tom(70, 0.4, 'sine', 0.2, 0, 400);
  }

  atualizarMotor(vel, velMax, nitro) {
    if (!this.ctx || !this.motorOsc) return;
    const t = this.ctx.currentTime;
    const r = Math.min(1.4, vel / Math.max(1, velMax));
    this.motorOsc.frequency.setTargetAtTime(48 + r * 120 + (nitro ? 30 : 0), t, 0.08);
    this.motorGain.gain.setTargetAtTime(vel > 1 ? 0.05 + r * 0.03 : 0, t, 0.1);
  }
}

/* ------------------------------------------------------------------ */
/* Estilos                                                              */
/* ------------------------------------------------------------------ */

const CSS = `
:root{--bg:#0a0618;--painel:rgba(22,10,50,.88);--ciano:#22e6ff;--mag:#ff2bd6;--ouro:#ffd23f;--ok:#3dff9a;--erro:#ff4d6d;--txt:#f2ecff;--mudo:#9d8fcf}
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:var(--bg);color:var(--txt);font-family:"Trebuchet MS","Segoe UI",system-ui,sans-serif;overflow-x:hidden}
button{font-family:inherit;cursor:pointer}
button:disabled{opacity:.45;cursor:not-allowed}
.tela{min-height:100vh;padding:18px 22px;background:radial-gradient(ellipse at 50% -10%,#3a1170 0,#0a0618 62%)}
.topo{display:flex;flex-wrap:wrap;align-items:center;gap:14px;justify-content:space-between;margin-bottom:16px}
.titulo{font-size:30px;font-weight:900;letter-spacing:3px;margin:0;background:linear-gradient(90deg,var(--ciano),var(--mag));-webkit-background-clip:text;background-clip:text;color:transparent}
.topo-dir{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.saldo{font-size:22px;font-weight:800;color:var(--ouro);padding:6px 14px;border:2px solid var(--ouro);border-radius:10px;background:rgba(255,210,63,.08)}
.campo{background:#150a33;color:var(--txt);border:2px solid #3b2a78;border-radius:8px;padding:8px 10px;font-size:15px;font-family:inherit;width:100%}
.campo:focus{outline:none;border-color:var(--ciano)}
.btn{border:2px solid var(--ciano);background:rgba(34,230,255,.1);color:var(--ciano);padding:9px 16px;border-radius:9px;font-weight:800;font-size:15px;letter-spacing:1px}
.btn:hover:not(:disabled){background:var(--ciano);color:#071018}
.btn.mag{border-color:var(--mag);color:var(--mag);background:rgba(255,43,214,.1)}
.btn.mag:hover:not(:disabled){background:var(--mag);color:#190418}
.btn.ouro{border-color:var(--ouro);color:var(--ouro);background:rgba(255,210,63,.1)}
.btn.ouro:hover:not(:disabled){background:var(--ouro);color:#201800}
.btn.verde{border-color:var(--ok);color:var(--ok);background:rgba(61,255,154,.1)}
.btn.verde:hover:not(:disabled){background:var(--ok);color:#03160c}
.btn.grande{font-size:20px;padding:13px 26px}
.btn.perigo{border-color:var(--erro);color:var(--erro);background:rgba(255,77,109,.1)}
.btn.perigo:hover:not(:disabled){background:var(--erro);color:#1c0208}
.garagem{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:18px;align-items:start}
.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;max-height:calc(100vh - 150px);overflow:auto;padding:4px}
.cartao{text-align:left;background:var(--painel);border:2px solid #34216b;border-radius:12px;padding:10px;color:var(--txt);position:relative;overflow:hidden}
.cartao:hover{border-color:var(--ciano)}
.cartao.foco{border-color:var(--mag);box-shadow:0 0 18px rgba(255,43,214,.45)}
.cartao.bloq{opacity:.72}
.cartao .faixa{position:absolute;left:0;top:0;bottom:0;width:5px}
.cartao .nome{font-weight:800;font-size:14px;margin-left:6px;line-height:1.2;min-height:34px}
.cartao .info{font-size:12px;color:var(--mudo);margin:4px 0 0 6px}
.cartao .preco{margin:6px 0 0 6px;font-weight:900;font-size:14px;color:var(--ouro)}
.cartao .meu{margin:6px 0 0 6px;font-weight:900;font-size:13px;color:var(--ok)}
.lateral{background:var(--painel);border:2px solid #34216b;border-radius:14px;padding:14px;position:sticky;top:14px}
.preview{height:290px;border-radius:10px;overflow:hidden;position:relative;background:#0a0618;border:1px solid #34216b}
.preview .cadeado{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:64px;pointer-events:none;text-shadow:0 0 22px #000}
.lateral h2{margin:12px 0 2px;font-size:22px}
.tipo{color:var(--mudo);font-size:13px;margin-bottom:8px}
.barra-linha{display:grid;grid-template-columns:96px 1fr 70px;gap:8px;align-items:center;margin:6px 0;font-size:13px}
.barra{height:10px;background:#1a0f3d;border-radius:6px;overflow:hidden}
.barra>i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--ciano),var(--mag))}
.barra-linha b{text-align:right}
.acoes{display:grid;gap:8px;margin-top:12px}
.msg{margin-top:8px;font-size:14px;min-height:20px;color:var(--ouro)}
.espec{font-size:13px;color:var(--mudo);margin-top:6px}
.modal{position:fixed;inset:0;background:rgba(5,2,14,.82);display:flex;align-items:center;justify-content:center;z-index:50;padding:16px}
.modal-caixa{background:#160a38;border:2px solid var(--mag);border-radius:14px;padding:22px;max-width:380px;width:100%;box-shadow:0 0 40px rgba(255,43,214,.35)}
.modal-caixa h3{margin:0 0 12px}
.linha-btn{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.erro-txt{color:var(--erro);font-weight:700;margin-top:8px;min-height:20px}
.prof{max-width:1100px;margin:0 auto}
.painel{background:var(--painel);border:2px solid #34216b;border-radius:14px;padding:16px;margin-bottom:16px}
.painel h2{margin:0 0 12px;font-size:20px;color:var(--ciano)}
.q-item{border:1px solid #34216b;border-radius:10px;padding:10px 12px;margin-bottom:10px;background:rgba(10,5,30,.55)}
.q-topo{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.q-enun{font-weight:700;margin:2px 0 6px}
.q-tema{font-size:12px;color:var(--mag);font-weight:800;letter-spacing:1px}
.q-alt{padding:4px 8px;border-radius:6px;margin:3px 0;font-size:14px;color:var(--mudo)}
.q-alt.certa{color:#03160c;background:var(--ok);font-weight:800}
.form-grid{display:grid;gap:10px}
.alt-linha{display:grid;grid-template-columns:30px 1fr 90px;gap:8px;align-items:center}
.alt-linha label{font-size:13px;color:var(--mudo);display:flex;gap:6px;align-items:center;white-space:nowrap}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{padding:7px 10px;border-bottom:1px solid #2a1b5c;text-align:left}
th{color:var(--ciano);font-size:12px;letter-spacing:1px;text-transform:uppercase}
.corrida{position:fixed;inset:0;overflow:hidden;background:#05020f;user-select:none}
.pista3d{position:absolute;inset:0}
.vinheta{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(34,230,255,.28) 100%);box-shadow:inset 0 0 120px rgba(34,230,255,.35)}
.vinheta.on{opacity:1}
.flash{position:absolute;inset:0;pointer-events:none;opacity:0;animation:flash .6s ease-out}
.flash.ok{background:rgba(61,255,154,.45)}
.flash.erro{background:rgba(255,77,109,.5)}
.flash.hit{background:rgba(255,200,64,.35);animation-duration:.35s}
@keyframes flash{0%{opacity:1}100%{opacity:0}}
.hud-topo{position:absolute;left:0;top:0;right:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) minmax(0,1fr);gap:12px;padding:12px 16px;align-items:start;pointer-events:none}
.hud-topo>div{background:rgba(10,5,30,.62);border:1px solid rgba(34,230,255,.35);border-radius:12px;padding:8px 12px;backdrop-filter:blur(3px);min-width:0}
.hud-esq{display:flex;gap:16px;align-items:baseline}
.pos-grande{font-size:34px;font-weight:900;color:var(--ouro);line-height:1}
.pos-grande small{font-size:15px;color:var(--mudo)}
.hud-mini{font-size:13px;color:var(--mudo)}
.hud-centro .linha{display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;gap:8px}
.progresso{height:10px;background:#1a0f3d;border-radius:6px;overflow:hidden}
.progresso>i{display:block;height:100%;background:linear-gradient(90deg,var(--ciano),var(--mag))}
.hud-dir{display:flex;align-items:center;justify-content:flex-end;gap:10px;pointer-events:auto}
.vel{font-size:30px;font-weight:900;line-height:1;color:var(--ciano);white-space:nowrap}
.vel small{font-size:13px;color:var(--mudo);margin-left:3px}
.btn-hud{border:2px solid var(--mag);background:rgba(255,43,214,.15);color:#fff;padding:7px 12px;border-radius:9px;font-weight:800;font-size:14px;white-space:nowrap;pointer-events:auto}
.btn-hud:hover{background:var(--mag)}
.quiz-card{position:absolute;left:50%;top:104px;transform:translateX(-50%);width:min(760px,92vw);background:rgba(10,5,30,.8);border:2px solid var(--ciano);border-radius:14px;padding:12px 18px;text-align:center;pointer-events:none;box-shadow:0 0 30px rgba(34,230,255,.35)}
.quiz-card .tema{font-size:12px;letter-spacing:2px;color:var(--mag);font-weight:800}
.quiz-card .enun{font-size:20px;font-weight:800;margin-top:4px}
.quiz-card .dica{font-size:13px;color:var(--ouro);margin-top:6px}
.feedback{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);text-align:center;padding:14px 26px;border-radius:14px;background:rgba(10,5,30,.82);max-width:92vw;pointer-events:none}
.feedback.ok{border:3px solid var(--ok);color:var(--ok)}
.feedback.erro{border:3px solid var(--erro);color:var(--erro)}
.feedback b{display:block;font-size:30px}
.feedback span{font-size:17px;color:#fff}
.contagem{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:150px;font-weight:900;color:var(--ouro);text-shadow:0 0 40px var(--mag);pointer-events:none}
.hud-base{position:absolute;left:0;right:0;bottom:0;padding:0 16px 14px;pointer-events:none}
.respostas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;max-width:900px;margin:0 auto 10px}
.resp{border:2px solid;border-radius:12px;padding:8px 10px;background:rgba(10,5,30,.78);font-size:15px;font-weight:700;text-align:center;min-height:56px;display:flex;align-items:center;justify-content:center;gap:8px}
.resp b{font-size:24px}
.resp.atual{transform:translateY(-6px);box-shadow:0 0 22px currentColor;background:rgba(34,230,255,.14)}
.status{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:14px;align-items:end;max-width:900px;margin:0 auto}
.medidor{background:rgba(10,5,30,.7);border:1px solid #34216b;border-radius:10px;padding:6px 10px}
.medidor .rot{display:flex;justify-content:space-between;font-size:12px;color:var(--mudo);margin-bottom:4px}
.medidor .tubo{height:14px;border-radius:7px;background:#1a0f3d;overflow:hidden}
.medidor .tubo>i{display:block;height:100%;border-radius:7px;transition:width .1s}
.itens{display:flex;gap:6px;align-items:center;min-height:44px}
.item{width:44px;height:44px;border-radius:10px;border:2px solid var(--ouro);background:rgba(10,5,30,.78);display:flex;align-items:center;justify-content:center;font-size:22px}
.item.prox{box-shadow:0 0 14px var(--ouro)}
.dica-teclas{text-align:center;font-size:12px;color:var(--mudo);margin-bottom:6px}
.efeito{display:inline-block;margin-left:6px;font-size:13px;color:var(--ouro);font-weight:800}
.fim-faixa{position:absolute;left:0;right:0;top:40%;text-align:center;font-size:56px;font-weight:900;color:var(--ouro);text-shadow:0 0 30px var(--mag);pointer-events:none}
.pausa{position:absolute;inset:0;background:rgba(5,2,14,.78);display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;z-index:20}
.pausa h2{font-size:44px;margin:0 0 6px;letter-spacing:4px}
.final{max-width:900px;margin:0 auto;text-align:center}
.final h1{font-size:46px;margin:6px 0;letter-spacing:3px}
.final .sub{color:var(--mudo);margin-bottom:14px}
.resumo{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0}
.resumo>div{background:var(--painel);border:2px solid #34216b;border-radius:12px;padding:12px}
.resumo small{display:block;color:var(--mudo);font-size:12px;letter-spacing:1px;text-transform:uppercase}
.resumo b{font-size:28px}
.aviso{border:2px solid var(--ouro);background:rgba(255,210,63,.1);color:var(--ouro);border-radius:12px;padding:10px 14px;margin:10px 0;font-weight:700}
.aviso.mal{border-color:var(--erro);color:var(--erro);background:rgba(255,77,109,.1)}
.revisao{text-align:left;margin-top:20px}
.rev-item{border-left:5px solid var(--erro);background:var(--painel);border-radius:8px;padding:10px 14px;margin-bottom:10px}
.rev-item .e{color:var(--erro)}
.rev-item .c{color:var(--ok);font-weight:800}
.rev-item .t{font-size:12px;color:var(--mag);font-weight:800;letter-spacing:1px}
.botoes-fim{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:14px}
@media (max-width:900px){.garagem{grid-template-columns:1fr}.lateral{position:static}.grade{max-height:none}.hud-topo{grid-template-columns:1fr 1fr}.hud-centro{grid-column:1/-1;order:3}.quiz-card{top:150px}}
`;

function injetarEstilos() {
  if (document.getElementById('coderace-estilos')) return;
  const s = document.createElement('style');
  s.id = 'coderace-estilos';
  s.textContent = CSS;
  document.head.appendChild(s);
}

/* ------------------------------------------------------------------ */
/* Garagem                                                              */
/* ------------------------------------------------------------------ */

function Barra(rotulo, valor, max, texto) {
  const pct = Math.max(4, Math.min(100, (valor / max) * 100));
  return h(
    'div',
    { className: 'barra-linha', key: rotulo },
    h('span', null, rotulo),
    h('div', { className: 'barra' }, h('i', { style: { width: pct + '%' } })),
    h('b', null, texto)
  );
}

function Garagem({ prog, msg, onJogar, onComprar, onNitro, onNome, onProfessor }) {
  const [foco, setFoco] = useState(prog.selecionado);
  const [pinAberto, setPinAberto] = useState(false);
  const [pin, setPin] = useState('');
  const [pinErro, setPinErro] = useState('');
  const previewRef = useRef(null);
  const motorRef = useRef(null);

  const maximos = useMemo(
    () => ({
      vel: Math.max(...LISTA_CARROS.map(velMaxDoCarro)),
      acel: Math.max(...LISTA_CARROS.map(acelDoCarro)),
      hp: Math.max(...LISTA_CARROS.map(vidaMaxDoCarro)),
    }),
    []
  );

  useEffect(() => {
    let p = null;
    try {
      p = new PreviewGaragem3D(previewRef.current);
    } catch (err) {
      console.error('Preview 3D indisponível:', err);
    }
    motorRef.current = p;
    return () => {
      if (p) p.destruir();
      motorRef.current = null;
    };
  }, []);

  const bloqueado = !prog.desbloqueados.includes(foco);

  useEffect(() => {
    if (motorRef.current) {
      try {
        motorRef.current.mostrar(foco, bloqueado);
      } catch (err) {
        console.error(err);
      }
    }
  }, [foco, bloqueado]);

  const carro = LISTA_CARROS[foco];
  const preco = precoCarro(carro);
  const custoNitro = precoNitro(prog.nitroNivel);
  const nitroMax = prog.nitroNivel >= NIVEL_NITRO_MAX;
  const velNitro = velNitroDoCarro(carro, prog.nitroNivel);

  function confirmarPin(ev) {
    if (ev) ev.preventDefault();
    if (pin === PIN_PROFESSOR) {
      setPinAberto(false);
      setPin('');
      setPinErro('');
      onProfessor();
    } else {
      setPinErro('PIN incorreto.');
      setPin('');
    }
  }

  return h(
    'div',
    { className: 'tela' },
    h(
      'div',
      { className: 'topo' },
      h('h1', { className: 'titulo' }, 'CODERACE 3D'),
      h(
        'div',
        { className: 'topo-dir' },
        h('input', {
          className: 'campo',
          style: { width: 190 },
          placeholder: 'Nome do piloto',
          maxLength: 24,
          value: prog.nome,
          onChange: (e) => onNome(e.target.value),
        }),
        h('div', { className: 'saldo' }, '💰 $' + prog.saldo),
        h(
          'button',
          {
            className: 'btn mag',
            onClick: () => {
              setPin('');
              setPinErro('');
              setPinAberto(true);
            },
          },
          '🔒 PROFESSOR'
        )
      )
    ),
    h(
      'div',
      { className: 'garagem' },
      h(
        'div',
        { className: 'grade' },
        LISTA_CARROS.map((c, i) => {
          const livre = prog.desbloqueados.includes(i);
          return h(
            'button',
            {
              key: i,
              className: 'cartao' + (i === foco ? ' foco' : '') + (livre ? '' : ' bloq'),
              onClick: () => setFoco(i),
            },
            h('div', { className: 'faixa', style: { background: corCss(c.cor) } }),
            h('div', { className: 'nome' }, c.nome),
            h('div', { className: 'info' }, velMaxDoCarro(c) + ' km/h'),
            livre
              ? h('div', { className: 'meu' }, '✔ DESBLOQUEADO')
              : h('div', { className: 'preco' }, '🔒 $' + precoCarro(c))
          );
        })
      ),
      h(
        'div',
        { className: 'lateral' },
        h(
          'div',
          { className: 'preview' },
          h('div', { ref: previewRef, style: { position: 'absolute', inset: 0 } }),
          bloqueado ? h('div', { className: 'cadeado' }, '🔒') : null
        ),
        h('h2', null, carro.nome),
        h('div', { className: 'tipo' }, carro.tipo || ''),
        Barra('VEL. MÁX', velMaxDoCarro(carro), maximos.vel, velMaxDoCarro(carro) + ' km/h'),
        Barra('ACELERAÇÃO', acelDoCarro(carro), maximos.acel, acelDoCarro(carro).toFixed(1)),
        Barra('BLINDAGEM', vidaMaxDoCarro(carro), maximos.hp, vidaMaxDoCarro(carro) + ' HP'),
        Barra('NITRO', velNitro, maximos.vel * 1.3 + NIVEL_NITRO_MAX * 10, velNitro + ' km/h'),
        typeof carro.especial === 'string' && carro.especial
          ? h('div', { className: 'espec' }, '★ ' + carro.especial)
          : null,
        h(
          'div',
          { className: 'acoes' },
          bloqueado
            ? h(
                'button',
                { className: 'btn ouro grande', disabled: prog.saldo < preco, onClick: () => onComprar(foco) },
                '🔒 COMPRAR  $' + preco
              )
            : h('button', { className: 'btn verde grande', onClick: () => onJogar(foco) }, '▶ CORRER'),
          h(
            'button',
            { className: 'btn', disabled: nitroMax || prog.saldo < custoNitro, onClick: onNitro },
            nitroMax
              ? '⚡ NITRO MÁXIMO (Nv ' + prog.nitroNivel + ')'
              : '⚡ +NITRO  Nv ' + prog.nitroNivel + '→' + (prog.nitroNivel + 1) + '  $' + custoNitro
          )
        ),
        h('div', { className: 'msg' }, msg || '')
      )
    ),
    pinAberto
      ? h(
          'div',
          { className: 'modal', onClick: () => setPinAberto(false) },
          h(
            'form',
            { className: 'modal-caixa', onClick: (e) => e.stopPropagation(), onSubmit: confirmarPin },
            h('h3', null, '🔒 Área do Professor'),
            h('div', { className: 'hud-mini' }, 'Digite o PIN para continuar.'),
            h('input', {
              className: 'campo',
              type: 'password',
              inputMode: 'numeric',
              autoFocus: true,
              maxLength: 8,
              value: pin,
              style: { marginTop: 10, fontSize: 22, letterSpacing: 6, textAlign: 'center' },
              onChange: (e) => setPin(e.target.value),
            }),
            h('div', { className: 'erro-txt' }, pinErro),
            h(
              'div',
              { className: 'linha-btn' },
              h('button', { className: 'btn verde', type: 'submit' }, 'ENTRAR'),
              h('button', { className: 'btn perigo', type: 'button', onClick: () => setPinAberto(false) }, 'CANCELAR')
            )
          )
        )
      : null
  );
}

/* ------------------------------------------------------------------ */
/* Área do Professor                                                    */
/* ------------------------------------------------------------------ */

function PainelProfessores({ api }) {
  const [profs, setProfs] = useState([]);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [editId, setEditId] = useState(null);
  const [msgProf, setMsgProf] = useState('');

  const carregarProfs = useCallback(async () => {
    try {
      const dados = await api('/professores');
      setProfs(Array.isArray(dados) ? dados : []);
    } catch (_) {
      setProfs([]);
    }
  }, [api]);

  useEffect(() => {
    carregarProfs();
  }, [carregarProfs]);

  const limpar = () => {
    setEditId(null);
    setNome('');
    setEmail('');
    setSenha('');
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    setMsgProf('');
    if (!nome.trim() || !email.trim() || !senha) {
      setMsgProf('Preencha nome, e-mail e senha.');
      return;
    }
    try {
      const url = editId ? '/professores/' + encodeURIComponent(editId) : '/professores';
      const method = editId ? 'PUT' : 'POST';
      await api(url, {
        method,
        body: JSON.stringify({ nome: nome.trim(), email: email.trim(), senha })
      });
      setMsgProf(editId ? 'Professor atualizado com sucesso.' : 'Professor cadastrado com sucesso.');
      limpar();
      await carregarProfs();
    } catch (err) {
      setMsgProf(err.message || 'Erro ao salvar professor.');
    }
  };

  const editar = (p) => {
    setEditId(p.id);
    setNome(p.nome || '');
    setEmail(p.email || '');
    setSenha(p.senha || '');
  };

  const remover = async (id) => {
    setMsgProf('');
    try {
      await api('/professores/' + encodeURIComponent(id), { method: 'DELETE' });
      setMsgProf('Professor removido.');
      if (editId === id) limpar();
      await carregarProfs();
    } catch (err) {
      setMsgProf(err.message || 'Erro ao remover professor.');
    }
  };

  return h('div', { className: 'card', style: { marginTop: '16px' } },
    h('h2', null, editId ? 'Editar Professor' : 'Professores Cadastrados (' + profs.length + ')'),
    msgProf ? h('div', { className: 'aviso', style: { marginBottom: '10px' } }, msgProf) : null,
    h('form', { onSubmit: salvar, style: { display: 'grid', gap: '8px', marginBottom: '14px' } },
      h('input', {
        type: 'text',
        placeholder: 'Nome do professor',
        value: nome,
        onChange: (ev) => setNome(ev.target.value)
      }),
      h('input', {
        type: 'email',
        placeholder: 'E-mail do professor',
        value: email,
        onChange: (ev) => setEmail(ev.target.value)
      }),
      h('input', {
        type: 'password',
        placeholder: 'Senha',
        value: senha,
        onChange: (ev) => setSenha(ev.target.value)
      }),
      h('div', null,
        h('button', { type: 'submit', className: 'btn verde' }, editId ? 'Salvar Alteração' : '+ Adicionar Professor'),
        editId ? h('button', { type: 'button', className: 'btn', style: { marginLeft: '8px' }, onClick: limpar }, 'Cancelar') : null
      )
    ),
    h('table', { style: { width: '100%', borderCollapse: 'collapse' } },
      h('thead', null,
        h('tr', null,
          h('th', null, 'Nome'),
          h('th', null, 'E-mail'),
          h('th', null, 'Senha'),
          h('th', null, 'Ações')
        )
      ),
      h('tbody', null,
        profs.map((p, i) =>
          h('tr', { key: p.id || i },
            h('td', null, p.nome),
            h('td', null, p.email),
            h('td', null, '••••••'),
            h('td', null,
              h('button', { type: 'button', className: 'btn', onClick: () => editar(p) }, 'Editar'),
              h('button', { type: 'button', className: 'btn perigo', style: { marginLeft: '6px' }, onClick: () => remover(p.id) }, 'Excluir')
            )
          )
        )
      )
    )
  );
}

function AreaProfessor({ onVoltar, onMudou }) {
  const [lista, setLista] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [status, setStatus] = useState('Carregando…');
  const [form, setForm] = useState({ enunciado: '', tema: '', alts: ['', '', ''], correta: 0 });
  const [aviso, setAviso] = useState('');

  const carregar = useCallback(async () => {
    try {
      const p = await api('/perguntas');
      setLista(Array.isArray(p) ? p : []);
      setStatus('');
    } catch (err) {
      setLista([]);
      setStatus('Não foi possível acessar o servidor (' + API + '). Inicie o backend com "node backend/server.js".');
    }
    try {
      const r = await api('/ranking');
      setRanking(Array.isArray(r) ? r : []);
    } catch (err) {
      setRanking([]);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function excluir(p) {
    if (!window.confirm('Excluir esta pergunta do banco?\n\n' + p.enunciado)) return;
    try {
      await api('/perguntas/' + encodeURIComponent(p.id), { method: 'DELETE' });
      setAviso('Pergunta excluída.');
      await carregar();
      onMudou();
    } catch (err) {
      setAviso('Erro ao excluir: ' + err.message);
    }
  }

  async function cadastrar(ev) {
    ev.preventDefault();
    const enunciado = form.enunciado.trim();
    const alts = form.alts.map((a) => a.trim());
    if (!enunciado || alts.some((a) => !a)) {
      setAviso('Preencha o enunciado e as 3 alternativas.');
      return;
    }
    try {
      await api('/perguntas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enunciado, alternativas: alts, correta: form.correta, tema: form.tema.trim() || 'Geral' }),
      });
      setForm({ enunciado: '', tema: '', alts: ['', '', ''], correta: 0 });
      setAviso('Pergunta cadastrada com sucesso!');
      await carregar();
      onMudou();
    } catch (err) {
      setAviso('Erro ao cadastrar: ' + err.message);
    }
  }

  const colunas = useMemo(() => {
    const set = [];
    ranking.forEach((r) => Object.keys(r || {}).forEach((k) => k !== 'id' && !set.includes(k) && set.push(k)));
    return set.slice(0, 6);
  }, [ranking]);

  const letras = ['A', 'B', 'C', 'D'];

  return h(
    'div',
    { className: 'tela' },
    h(
      'div',
      { className: 'prof' },
      h(
        'div',
        { className: 'topo' },
        h('h1', { className: 'titulo' }, 'ÁREA DO PROFESSOR'),
        h('button', { className: 'btn', onClick: onVoltar }, '← VOLTAR À GARAGEM')
      ),
      status ? h('div', { className: 'aviso mal' }, status) : null,
      aviso ? h('div', { className: 'aviso' }, aviso) : null,
      h(
        'div',
        { className: 'painel' },
        h('h2', null, 'Perguntas Cadastradas no Banco (' + lista.length + ')'),
        lista.length === 0 && !status ? h('div', { className: 'hud-mini' }, 'Nenhuma pergunta cadastrada.') : null,
        lista.map((p, idx) => {
          const n = normalizarPergunta(p);
          return h(
            'div',
            { className: 'q-item', key: p.id !== undefined ? p.id : idx },
            h(
              'div',
              { className: 'q-topo' },
              h(
                'div',
                null,
                h('div', { className: 'q-tema' }, ((n && n.tema) || p.tema || 'GERAL').toString().toUpperCase()),
                h('div', { className: 'q-enun' }, n ? n.enunciado : String(p.enunciado || '(pergunta inválida)'))
              ),
              h('button', { className: 'btn perigo', onClick: () => excluir(p) }, '🗑️ Excluir')
            ),
            n
              ? n.alternativas.map((a, i) =>
                  h(
                    'div',
                    { key: i, className: 'q-alt' + (i === n.correta ? ' certa' : '') },
                    letras[i] + ') ' + a + (i === n.correta ? '  ✔ correta' : '')
                  )
                )
              : null
          );
        })
      ),
      h(
        'form',
        { className: 'painel form-grid', onSubmit: cadastrar },
        h('h2', null, 'Cadastrar Nova Pergunta'),
        h('textarea', {
          className: 'campo',
          rows: 2,
          placeholder: 'Enunciado da pergunta',
          value: form.enunciado,
          onChange: (e) => setForm({ ...form, enunciado: e.target.value }),
        }),
        h('input', {
          className: 'campo',
          placeholder: 'Tema (ex.: Lógica, JavaScript, Redes)',
          value: form.tema,
          onChange: (e) => setForm({ ...form, tema: e.target.value }),
        }),
        form.alts.map((a, i) =>
          h(
            'div',
            { className: 'alt-linha', key: i },
            h('b', null, letras[i]),
            h('input', {
              className: 'campo',
              placeholder: 'Alternativa ' + letras[i],
              value: a,
              onChange: (e) => {
                const alts = form.alts.slice();
                alts[i] = e.target.value;
                setForm({ ...form, alts });
              },
            }),
            h(
              'label',
              null,
              h('input', {
                type: 'radio',
                name: 'correta',
                checked: form.correta === i,
                onChange: () => setForm({ ...form, correta: i }),
              }),
              'correta'
            )
          )
        ),
        h('div', null, h('button', { className: 'btn verde', type: 'submit' }, '＋ CADASTRAR PERGUNTA'))
      ),
      h(
        'div',
        { className: 'painel' },
        h(PainelProfessores, { api }), h('h2', null, 'Ranking dos Alunos'),
        ranking.length === 0
          ? h('div', { className: 'hud-mini' }, 'Ainda não há resultados registrados.')
          : h(
              'table',
              null,
              h('thead', null, h('tr', null, h('th', null, '#'), colunas.map((c) => h('th', { key: c }, c)))),
              h(
                'tbody',
                null,
                ranking.map((r, i) =>
                  h('tr', { key: i }, h('td', null, i + 1), colunas.map((c) => h('td', { key: c }, String(r[c] !== undefined && r[c] !== null ? r[c] : '—'))))
                )
              )
            )
      )
    )
  );
}

/* ------------------------------------------------------------------ */
/* Corrida                                                              */
/* ------------------------------------------------------------------ */

const COR_RESP = ['#22e6ff', '#ff2bd6', '#ffd23f'];

function Medidor(rotulo, pct, texto, cor) {
  return h(
    'div',
    { className: 'medidor' },
    h('div', { className: 'rot' }, h('span', null, rotulo), h('b', null, texto)),
    h('div', { className: 'tubo' }, h('i', { style: { width: Math.max(0, Math.min(100, pct)) + '%', background: cor } }))
  );
}

function Corrida({ prog, indice, perguntas, onFim, onSair }) {
  const contRef = useRef(null);
  const [hud, setHud] = useState(null);
  const [pausado, setPausado] = useState(false);
  const [mudo, setMudo] = useState(false);
  const [flash, setFlash] = useState(null);
  const [erroMotor, setErroMotor] = useState('');
  const ctl = useRef({ pausado: false, mudo: false, alternar: null });

  useEffect(() => {
    const estado = criarEstadoCorrida({
      carros: LISTA_CARROS,
      indiceJogador: indice,
      perguntas,
      nivelNitro: prog.nitroNivel,
    });
    const entrada = criarEntrada();
    const audio = new AudioJogo();
    audio.iniciar();
    let motor = null;
    try {
      motor = new MotorPista3D(contRef.current);
      motor.iniciar(estado);
    } catch (err) {
      console.error(err);
      setErroMotor('Não foi possível iniciar o motor 3D: ' + err.message);
      return undefined;
    }

    let raf = 0;
    let ultimo = performance.now();
    let acumHud = 0;
    let idFlash = 0;
    let fimMarcado = 0;
    let notificou = false;
    let parou = false;

    function disparar(tipo) {
      idFlash++;
      setFlash({ tipo, id: idFlash });
    }

    function tratar(eventos) {
      for (const ev of eventos) {
        if (ev.tipo === 'contagem') audio.contagem();
        else if (ev.tipo === 'largada') audio.largada();
        else if (ev.tipo === 'troca') audio.troca();
        else if (ev.tipo === 'nitroOn') audio.nitro();
        else if (ev.tipo === 'acerto') {
          audio.acerto();
          disparar('ok');
        } else if (ev.tipo === 'erro') {
          audio.erro();
          disparar('erro');
        } else if (ev.tipo === 'colisao') {
          audio.colisao(ev.forca);
          disparar('hit');
        } else if (ev.tipo === 'itemUsado') audio.item();
        else if (ev.tipo === 'bulletOn') audio.bullet(true);
        else if (ev.tipo === 'bulletOff') audio.bullet(false);
      }
    }

    function alternarPausa() {
      if (estado.fase === 'FIM') return;
      const novo = !ctl.current.pausado;
      ctl.current.pausado = novo;
      audio.pausar(novo);
      if (novo) {
        entrada.nitro = false;
        entrada.freio = false;
      } else {
        ultimo = performance.now();
      }
      setPausado(novo);
    }
    ctl.current.alternar = alternarPausa;

    function alternarMudo() {
      ctl.current.mudo = !ctl.current.mudo;
      audio.mutar(ctl.current.mudo);
      setMudo(ctl.current.mudo);
    }
    ctl.current.alternarMudo = alternarMudo;

    function aoPressionar(e) {
      const k = e.key;
      audio.iniciar();
      if (k === 'Escape' || k === 'p' || k === 'P') {
        e.preventDefault();
        if (!e.repeat) alternarPausa();
        return;
      }
      if (k === 'm' || k === 'M') {
        if (!e.repeat) alternarMudo();
        return;
      }
      if (ctl.current.pausado) return;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
        e.preventDefault();
        if (!e.repeat) entrada.delta -= 1;
      } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
        e.preventDefault();
        if (!e.repeat) entrada.delta += 1;
      } else if (k === '1' || k === '2' || k === '3') {
        entrada.faixaPedida = Number(k) - 1;
      } else if (k === ' ' || k === 'Shift') {
        e.preventDefault();
        entrada.nitro = true;
      } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
        e.preventDefault();
        entrada.freio = true;
      } else if (k === 'e' || k === 'E' || k === 'Enter' || k === 'ArrowUp' || k === 'w' || k === 'W') {
        e.preventDefault();
        if (!e.repeat) entrada.usarItem = true;
      }
    }

    function aoSoltar(e) {
      const k = e.key;
      if (k === ' ' || k === 'Shift') entrada.nitro = false;
      else if (k === 'ArrowDown' || k === 's' || k === 'S') entrada.freio = false;
    }

    function aoMudarVisibilidade() {
      if (document.hidden && !ctl.current.pausado) alternarPausa();
    }

    function loop(agora) {
      if (parou) return;
      raf = requestAnimationFrame(loop);
      const dtReal = Math.min(0.1, (agora - ultimo) / 1000);
      ultimo = agora;
      try {
        if (!ctl.current.pausado) {
          atualizarCorrida(estado, dtReal, entrada);
          tratar(estado.eventos);
          motor.processarEventos(estado.eventos);
          audio.atualizarMotor(estado.jogador.vel * estado.timeScale, estado.jogador.velMax, estado.jogador.nitroAtivo);
        }
        motor.renderizar(estado, ctl.current.pausado ? 0 : Math.min(dtReal, 0.05), agora / 1000);
      } catch (err) {
        console.error(err);
        parou = true;
        setErroMotor('Erro na corrida: ' + err.message);
        return;
      }

      acumHud += dtReal;
      if (acumHud > 0.08) {
        acumHud = 0;
        setHud(snapshotHud(estado));
      }

      if (estado.fase === 'FIM') {
        if (!fimMarcado) {
          fimMarcado = agora;
          setHud(snapshotHud(estado));
        } else if (!notificou && agora - fimMarcado > 2000) {
          notificou = true;
          onFim(estado.resultado);
        }
      }
    }

    window.addEventListener('keydown', aoPressionar);
    window.addEventListener('keyup', aoSoltar);
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    setHud(snapshotHud(estado));
    raf = requestAnimationFrame(loop);

    return () => {
      parou = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', aoPressionar);
      window.removeEventListener('keyup', aoSoltar);
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
      if (motor) motor.destruir();
      audio.fechar();
    };
  }, []);

  const carro = LISTA_CARROS[indice];

  if (erroMotor) {
    return h(
      'div',
      { className: 'tela' },
      h('div', { className: 'aviso mal' }, erroMotor),
      h('button', { className: 'btn', onClick: onSair }, '← VOLTAR AO MENU')
    );
  }

  const q = hud && hud.pergunta;
  const pctVida = hud ? (hud.vida / hud.vidaMax) * 100 : 100;
  const corVida = pctVida > 60 ? '#3dff9a' : pctVida > 30 ? '#ffd23f' : '#ff4d6d';
  const letras = ['A', 'B', 'C'];

  return h(
    'div',
    { className: 'corrida' },
    h('div', { className: 'pista3d', ref: contRef }),
    h('div', { className: 'vinheta' + (hud && hud.bullet ? ' on' : '') }),
    flash ? h('div', { key: flash.id, className: 'flash ' + flash.tipo }) : null,
    hud
      ? h(
          React.Fragment,
          null,
          h(
            'div',
            { className: 'hud-topo' },
            h(
              'div',
              { className: 'hud-esq' },
              h('div', { className: 'pos-grande' }, hud.posicao + 'º', h('small', null, ' /' + hud.totalCarros)),
              h('div', null, h('div', { className: 'hud-mini' }, '⏱ ' + fmtTempo(hud.tempo)), h('div', { className: 'hud-mini' }, carro.nome))
            ),
            h(
              'div',
              { className: 'hud-centro' },
              h(
                'div',
                { className: 'linha' },
                h('span', null, '🏁 ' + Math.round(hud.distancia) + ' / ' + hud.pista + ' m'),
                h('span', null, '❓ ' + hud.desafiosFeitos + '/' + hud.desafiosTotal + '   ✔ ' + hud.acertos + '   ✖ ' + hud.erros)
              ),
              h('div', { className: 'progresso' }, h('i', { style: { width: (hud.distancia / hud.pista) * 100 + '%' } }))
            ),
            h(
              'div',
              { className: 'hud-dir' },
              h('div', { className: 'vel' }, hud.vel, h('small', null, 'km/h')),
              h('button', { className: 'btn-hud', onClick: () => ctl.current.alternarMudo && ctl.current.alternarMudo(), title: 'Som (M)' }, mudo ? '🔇' : '🔊'),
              h('button', { className: 'btn-hud', onClick: () => ctl.current.alternar && ctl.current.alternar() }, '⏸ Pausar')
            )
          ),
          q
            ? h(
                'div',
                { className: 'quiz-card' },
                q.tema ? h('div', { className: 'tema' }, String(q.tema).toUpperCase()) : null,
                h('div', { className: 'enun' }, q.enunciado),
                h('div', { className: 'dica' }, 'Atravesse o portal da resposta certa  (A/D ou ←/→  •  teclas 1 2 3)')
              )
            : null,
          hud.feedback
            ? h(
                'div',
                { className: 'feedback ' + (hud.feedback.acertou ? 'ok' : 'erro') },
                h('b', null, (hud.feedback.acertou ? '✔ ' : '✖ ') + hud.feedback.titulo),
                h('span', null, hud.feedback.detalhe)
              )
            : null,
          hud.fase === 'CONTAGEM' && hud.contagem > 0 ? h('div', { className: 'contagem' }, hud.contagem) : null,
          hud.fase === 'CORRENDO' && hud.tempo < 0.9 ? h('div', { className: 'contagem' }, 'GO!') : null,
          hud.fase === 'FIM' ? h('div', { className: 'fim-faixa' }, hud.destruido ? '💥 CARRO DESTRUÍDO' : '🏁 CHEGADA!') : null,
          h(
            'div',
            { className: 'hud-base' },
            hud.fase === 'CORRENDO' && hud.tempo < 9
              ? h('div', { className: 'dica-teclas' }, 'A/D ou ←/→ faixa  •  ESPAÇO nitro  •  S/↓ freio  •  E usar item  •  P pausa')
              : null,
            q
              ? h(
                  'div',
                  { className: 'respostas' },
                  q.textos.map((t, i) =>
                    h(
                      'div',
                      { key: i, className: 'resp' + (hud.faixa === i ? ' atual' : ''), style: { borderColor: COR_RESP[i], color: COR_RESP[i] } },
                      h('b', null, letras[i]),
                      h('span', { style: { color: '#fff' } }, t)
                    )
                  )
                )
              : null,
            h(
              'div',
              { className: 'status' },
              Medidor('❤ BLINDAGEM', pctVida, hud.vida + ' / ' + hud.vidaMax + ' HP', corVida),
              h(
                'div',
                { className: 'itens' },
                hud.itens.length === 0
                  ? h('div', { className: 'item', style: { opacity: 0.3 } }, '·')
                  : hud.itens.map((it, i) =>
                      h('div', { key: i, className: 'item' + (i === 0 ? ' prox' : ''), title: ITENS[it].nome }, ITENS[it].icone)
                    ),
                hud.escudo ? h('span', { className: 'efeito' }, '🛡️') : null,
                hud.turbo ? h('span', { className: 'efeito' }, '🚀') : null
              ),
              Medidor('⚡ NITRO', hud.nitro, Math.round(hud.nitro) + '%', hud.nitroAtivo ? '#ffffff' : '#22e6ff')
            )
          )
        )
      : null,
    pausado
      ? h(
          'div',
          { className: 'pausa' },
          h('h2', { className: 'titulo' }, 'PAUSA'),
          h('button', { className: 'btn verde grande', onClick: () => ctl.current.alternar && ctl.current.alternar() }, '▶ Retomar Corrida'),
          h('button', { className: 'btn perigo grande', onClick: onSair }, '⌂ Voltar ao Menu'),
          h('div', { className: 'hud-mini' }, 'Esc ou P para retomar')
        )
      : null
  );
}

/* ------------------------------------------------------------------ */
/* Tela final                                                           */
/* ------------------------------------------------------------------ */

function TelaFinal({ res, onNovamente, onGaragem }) {
  const titulo = res.destruido ? '💥 CARRO DESTRUÍDO' : res.venceu ? '🏆 VITÓRIA!' : res.posicao + 'º LUGAR';
  return h(
    'div',
    { className: 'tela' },
    h(
      'div',
      { className: 'final' },
      h('h1', { className: 'titulo' }, titulo),
      h('div', { className: 'sub' }, LISTA_CARROS[res.carroIdx] ? LISTA_CARROS[res.carroIdx].nome : ''),
      h(
        'div',
        { className: 'resumo' },
        h('div', null, h('small', null, 'Posição'), h('b', null, res.posicao + 'º / ' + res.totalCarros)),
        h('div', null, h('small', null, 'Acertos'), h('b', null, res.acertos + ' / ' + res.totalQuiz)),
        h('div', null, h('small', null, 'Moedas'), h('b', { style: { color: res.moedas > 0 ? '#ffd23f' : '#9d8fcf' } }, '+$' + res.moedas)),
        h('div', null, h('small', null, 'Tempo'), h('b', null, fmtTempo(res.tempo)))
      ),
      res.moedas === 0
        ? h(
            'div',
            { className: 'aviso mal' },
            res.destruido
              ? 'Seu carro foi destruído (0 HP): nenhuma moeda ganha. Termine a corrida com o carro inteiro.'
              : 'Você precisa vencer em 1º lugar para ganhar moedas. Quem termina de 2º para baixo recebe $0.'
          )
        : h('div', { className: 'aviso' }, '🏆 Você venceu e ganhou $' + res.moedas + '!'),
      h(
        'div',
        { className: 'botoes-fim' },
        h('button', { className: 'btn verde grande', onClick: onNovamente }, '↻ Jogar Novamente'),
        h('button', { className: 'btn grande', onClick: onGaragem }, '🏠 Garagem')
      ),
      h(
        'div',
        { className: 'revisao' },
        h('h2', { style: { color: '#22e6ff' } }, '📚 Revisão Pedagógica'),
        res.revisao.length === 0
          ? h('div', { className: 'aviso' }, res.totalQuiz > 0 && res.acertos === res.totalQuiz ? 'Parabéns! Você acertou todas as perguntas. 🎉' : 'Nenhuma pergunta errada nesta partida.')
          : res.revisao.map((r, i) =>
              h(
                'div',
                { className: 'rev-item', key: i },
                r.tema ? h('div', { className: 't' }, String(r.tema).toUpperCase()) : null,
                h('div', { style: { fontWeight: 800, margin: '2px 0 6px' } }, r.enunciado),
                h('div', { className: 'e' }, '✖ Sua resposta: ' + r.letraEscolhida + ') ' + r.escolhida),
                h('div', { className: 'c' }, '✔ Resposta certa: ' + r.letraCorreta + ') ' + r.correta)
              )
            )
      )
    )
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                  */
/* ------------------------------------------------------------------ */

function App() {
  const [tela, setTela] = useState('GARAGEM');
  const [prog, setProg] = useState(carregarProgresso);
  const [perguntas, setPerguntas] = useState(BANCO_PERGUNTAS);
  const [resultado, setResultado] = useState(null);
  const [corridaId, setCorridaId] = useState(0);
  const [msg, setMsg] = useState('');
  const progRef = useRef(prog);
  progRef.current = prog;
  const aplicadoRef = useRef(-1);

  const atualizarProg = useCallback((novo) => {
    progRef.current = novo;
    setProg(novo);
    salvarProgresso(novo);
  }, []);

  const recarregarPerguntas = useCallback(async () => {
    try {
      const lista = await api('/perguntas');
      setPerguntas(Array.isArray(lista) && lista.length > 0 ? lista : BANCO_PERGUNTAS);
    } catch (err) {
      setPerguntas(BANCO_PERGUNTAS);
    }
  }, []);

  useEffect(() => {
    injetarEstilos();
    recarregarPerguntas();
  }, [recarregarPerguntas]);

  function iniciarCorrida(idx) {
    atualizarProg({ ...progRef.current, selecionado: idx });
    setMsg('');
    setCorridaId((n) => n + 1);
    setTela('CORRIDA');
  }

  function comprar(idx) {
    const r = comprarCarro(progRef.current, idx, LISTA_CARROS);
    if (r.ok) {
      setProg(r.prog);
      progRef.current = r.prog;
      setMsg('✔ ' + LISTA_CARROS[idx].nome + ' desbloqueado!');
    } else setMsg(r.erro);
  }

  function nitro() {
    const r = melhorarNitro(progRef.current);
    if (r.ok) {
      setProg(r.prog);
      progRef.current = r.prog;
      setMsg('⚡ Nitro melhorado para o nível ' + r.prog.nitroNivel + '!');
    } else setMsg(r.erro);
  }

  function aoFinalizar(res) {
    if (aplicadoRef.current === corridaId) return;
    aplicadoRef.current = corridaId;
    const p = progRef.current;
    if (res.moedas > 0) atualizarProg({ ...p, saldo: p.saldo + res.moedas });
    if (p.nome && p.nome.trim()) {
      const pontos = Math.max(0, res.acertos * 100 + (res.destruido ? 0 : (res.totalCarros + 1 - res.posicao) * 10) + res.moedas);
      api('/ranking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: p.nome.trim(),
          pontos,
          acertos: res.acertos,
          posicao: res.posicao,
          carro: LISTA_CARROS[res.carroIdx] ? LISTA_CARROS[res.carroIdx].nome : '',
          moedas: res.moedas,
        }),
      }).catch(() => {});
    }
    setResultado(res);
    setTela('FINAL');
  }

  if (tela === 'PROFESSOR') {
    return h(AreaProfessor, { onVoltar: () => setTela('GARAGEM'), onMudou: recarregarPerguntas });
  }
  if (tela === 'CORRIDA') {
    return h(Corrida, {
      key: corridaId,
      prog: progRef.current,
      indice: progRef.current.selecionado,
      perguntas,
      onFim: aoFinalizar,
      onSair: () => setTela('GARAGEM'),
    });
  }
  if (tela === 'FINAL' && resultado) {
    return h(TelaFinal, {
      res: resultado,
      onNovamente: () => iniciarCorrida(progRef.current.selecionado),
      onGaragem: () => {
        setMsg('');
        setTela('GARAGEM');
      },
    });
  }
  return h(Garagem, {
    prog,
    msg,
    onJogar: iniciarCorrida,
    onComprar: comprar,
    onNitro: nitro,
    onNome: (nome) => atualizarProg({ ...progRef.current, nome }),
    onProfessor: () => setTela('PROFESSOR'),
  });
}

/* ------------------------------------------------------------------ */
/* Inicialização                                                        */
/* ------------------------------------------------------------------ */

async function iniciar() {
  injetarEstilos();
  const createRoot = await obterCreateRoot();
  let raiz = document.getElementById('root') || document.getElementById('app');
  if (!raiz) {
    raiz = document.createElement('div');
    raiz.id = 'root';
    document.body.appendChild(raiz);
  }
  createRoot(raiz).render(h(App));
}

iniciar();
