import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  iniciarCorrida,
  atualizarCorrida,
  processarAcertoQuiz,
  processarErroQuiz,
  ativarNitro,
  mudarFaixaJogador,
  usarItemJogador,
  definirPedaisJogador
} from "../game/corrida.js";
import { BANCO_PERGUNTAS, VOLTAS_INFO } from "../game/quiz.js";
import { LISTA_CARROS } from "../game/carros3D.js";
import { MotorPista3D, PreviewGaragem3D } from "./motor3d.js";
const e = React.createElement;
function VelocimetroRealista({ velocidade, nitroAtivo }) {
  const maxVel = 420;
  const pct = Math.min(1, Math.max(0, velocidade / maxVel));
  const anguloPonteiro = -130 + pct * 260;
  const marcha = velocidade === 0 ? "N" : Math.min(6, Math.ceil(velocidade / 68));
  const rpmPct = velocidade === 0 ? 0.12 : ((velocidade % 68) / 68) * 0.78 + 0.22;
  const corteGiro = rpmPct > 0.86 || nitroAtivo;
  const marcas = [0, 60, 120, 180, 240, 300, 360, 420];
  return e("div", {
    style: {
      position: "relative",
      width: "164px",
      height: "164px",
      borderRadius: "50%",
      background: "radial-gradient(circle at 50% 50%, #0f172a 55%, #030712 100%)",
      border: corteGiro ? "3px solid #ff3d00" : "3px solid #00e5ff",
      boxShadow: corteGiro ? "0 0 24px rgba(255,61,0,0.75)" : "0 0 20px rgba(0,229,255,0.45)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      userSelect: "none"
    }
  },
    e("svg", { viewBox: "0 0 200 200", style: { position: "absolute", inset: 0, width: "100%", height: "100%" } },
      // Arco externo de RPM
      e("circle", {
        cx: "100", cy: "100", r: "88", fill: "none",
        stroke: "rgba(148,163,184,0.2)", strokeWidth: "8",
        strokeDasharray: "400 560", transform: "rotate(140 100 100)"
      }),
      e("circle", {
        cx: "100", cy: "100", r: "88", fill: "none",
        stroke: corteGiro ? "#ff3d00" : "#00e5ff", strokeWidth: "8",
        strokeDasharray: `${pct * 400} 560`, transform: "rotate(140 100 100)"
      }),
      // Números do mostrador
      marcas.map((m, idx) => {
        const ang = (-130 + (idx / (marcas.length - 1)) * 260 - 90) * (Math.PI / 180);
        const tx = 100 + Math.cos(ang) * 66;
        const ty = 100 + Math.sin(ang) * 66;
        return e("text", {
          key: m, x: tx, y: ty, fill: m >= 360 ? "#ff4d6d" : "#cbd5e1",
          fontSize: "11", fontWeight: "800", textAnchor: "middle", dominantBaseline: "middle"
        }, m);
      }),
      // Ponteiro realista
      e("g", { transform: `rotate(${anguloPonteiro} 100 100)` },
        e("polygon", { points: "97,108 103,108 100,24", fill: corteGiro ? "#ff3d00" : "#facc15" })
      ),
      e("circle", { cx: "100", cy: "100", r: "11", fill: "#1e293b", stroke: "#00e5ff", strokeWidth: "2" })
    ),
    // Visor digital central
    e("div", { style: { position: "relative", zIndex: 2, textAlign: "center", marginTop: "46px" } },
      e("div", {
        style: {
          display: "inline-block", padding: "1px 7px", borderRadius: "5px",
          background: corteGiro ? "#ff3d00" : "#0284c7", color: "#fff",
          fontSize: "11px", fontWeight: "900", marginBottom: "2px"
        }
      }, `M${marcha}`),
      e("div", { style: { fontSize: "22px", fontWeight: "900", color: "#fff", lineHeight: "1" } }, velocidade),
      e("div", { style: { fontSize: "8px", color: "#94a3b8", fontWeight: "800", letterSpacing: "1px" } }, "KM/H")
    )
  );
}
function AppCodeRace() {
  const [pausado, setPausado] = useState(false);
  const [perguntas, setPerguntas] = useState(BANCO_PERGUNTAS);
  const [ranking, setRanking] = useState([]);
  const [nomeAluno, setNomeAluno] = useState("");
  const [novaPergunta, setNovaPergunta] = useState({
    enunciado: "",
    alt0: "",
    alt1: "",
    alt2: "",
    alt3: "",
    correta: 0
  });

  const API_URL = "http://localhost:3000";

  
  const carregarDadosBackend = async () => {
    try {
      const [resPerguntas, resRanking] = await Promise.all([
        fetch(`${API_URL}/perguntas`),
        fetch(`${API_URL}/ranking`)
      ]);
      if (resPerguntas.ok) {
        const dadosP = await resPerguntas.json();
        if (dadosP.length > 0) setPerguntas(dadosP);
      }
      if (resRanking.ok) {
        const dadosR = await resRanking.json();
        setRanking(dadosR);
      }
    } catch (err) {
      console.warn("Backend offline, usando perguntas locais:", err);
    }
  };

  useEffect(() => {
    carregarDadosBackend();
  }, []);

  
  const cadastrarPergunta = async (ev) => {
    ev.preventDefault();
    const payload = {
      enunciado: novaPergunta.enunciado,
      alternativas: [novaPergunta.alt0, novaPergunta.alt1, novaPergunta.alt2, novaPergunta.alt3],
      correta: Number(novaPergunta.correta)
    };

    try {
      const res = await fetch(`${API_URL}/perguntas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Pergunta cadastrada com sucesso!");
        setNovaPergunta({ enunciado: "", alt0: "", alt1: "", alt2: "", alt3: "", correta: 0 });
        carregarDadosBackend();
      }
    } catch (err) {
      alert("Erro ao conectar com o servidor.");
    }
  };

  
  const salvarResultadoCorrida = async (resultado) => {
    try {
      await fetch(`${API_URL}/ranking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aluno: nomeAluno || "Piloto Anônimo",
          posicao: resultado.posicao || hud.posicao,
          tempo: resultado.tempoSegundos ? `${resultado.tempoSegundos}s` : "0s",
          acertos: resultado.acertos || 0
        })
      });
      carregarDadosBackend();
    } catch (err) {
      console.error("Erro ao salvar ranking:", err);
    }
  };

  const [tela, setTela] = useState("INICIO");
  const [carroSelecionado, setCarroSelecionado] = useState(17);
  const [bonusNitro, setBonusNitro] = useState(() => Number(localStorage.getItem("cr_nitro_bonus") || 0));
  const melhorarNitro = () => {
    const custo = 250 + bonusNitro * 15;
    if (moedas < custo) { alert(`Você precisa de ${custo} (vença corridas para ganhar)!`); return; }
    const novoSaldo = moedas - custo;
    const novoBonus = bonusNitro + 10;
    setMoedas(novoSaldo);
    setBonusNitro(novoBonus);
    localStorage.setItem("cr_moedas_v2", String(novoSaldo));
    localStorage.setItem("cr_nitro_bonus", String(novoBonus));
  };
  const [indicePergunta, setIndicePergunta] = useState(0);
  const [feedbackQuiz, setFeedbackQuiz] = useState(null);
  const [alerta, setAlerta] = useState("");
  const [resultadoFinal, setResultadoFinal] = useState(null);
  const [pedal, setPedal] = useState({ acelerar: false, frear: false });
  const [hud, setHud] = useState({
    posicao: 22,
    velocidade: 0,
    vida: 100,
    vidaMax: 100,
    km: "0.00 / 8.00 km",
    progresso: 0,
    nitroCarga: 25,
    nitroAtivo: false,
    item: null,
    largada: null
  });
  const motorRef = useRef(null);
  const previewRef = useRef(null);
  const animRef = useRef(null);
  const teclasRef = useRef({ acelerar: false, frear: false });
  const dispararAlerta = (msg) => {
    setAlerta(msg);
    clearTimeout(window._alertaTimer);
    window._alertaTimer = setTimeout(() => setAlerta(""), 2300);
  };
  const atualizarPedais = (acelerar, frear) => {
    teclasRef.current = { acelerar, frear };
    setPedal({ acelerar, frear });
    definirPedaisJogador(acelerar, frear);
  };
  const responder = (idxEscolhido) => {
    if (feedbackQuiz !== null) return;
    const listaAtiva = (typeof perguntas !== "undefined" && perguntas.length) ? perguntas : BANCO_PERGUNTAS;
    const questao = listaAtiva[indicePergunta % listaAtiva.length];
    const acertou = idxEscolhido === questao.correta;
    const cargaNitro = questao.efeitoAcerto?.nitroCarga || 35;
    setFeedbackQuiz({ acertou, escolhida: idxEscolhido, correta: questao.correta, carga: cargaNitro });
    if (acertou) {
      const itemGanho = processarAcertoQuiz(cargaNitro);
      if (itemGanho) dispararAlerta(`ITEM: ${itemGanho.icone} ${itemGanho.nome} (+6% REPARO)`);
    } else {
      processarErroQuiz();
    }
    setTimeout(() => {
      setFeedbackQuiz(null);
      setIndicePergunta((prev) => prev + 1);
    }, 650);
  };
  // Preview 3D giratório na garagem
  useEffect(() => {
    if (tela !== "INICIO") return;
    previewRef.current = new PreviewGaragem3D("preview-garagem-3d");
    return () => { if (previewRef.current) previewRef.current.destruir(); };
  }, [tela]);
  useEffect(() => {
    if (tela === "INICIO" && previewRef.current) {
      previewRef.current.definirCarro(carroSelecionado);
    }
  }, [carroSelecionado, tela]);
  useEffect(() => {
    const onKeyDown = (ev) => {
      if (tela !== "JOGO") return;
      if (ev.code === "Escape" || ev.code === "KeyP") { ev.preventDefault(); setPausado(p => !p); return; }
      if (ev.code === "KeyW" || ev.code === "ArrowUp") { ev.preventDefault(); atualizarPedais(true, teclasRef.current.frear); }
      else if (ev.code === "KeyS" || ev.code === "ArrowDown") { ev.preventDefault(); atualizarPedais(teclasRef.current.acelerar, true); }
      else if (ev.code === "Space") { ev.preventDefault(); ativarNitro(); }
      else if (ev.code === "ArrowLeft" || ev.code === "KeyA") { ev.preventDefault(); mudarFaixaJogador(-1); }
      else if (ev.code === "ArrowRight" || ev.code === "KeyD") { ev.preventDefault(); mudarFaixaJogador(1); }
      else if (ev.code === "Enter" || ev.code === "ShiftLeft" || ev.code === "ShiftRight" || ev.code === "KeyE") {
        ev.preventDefault();
        const usado = usarItemJogador();
        if (usado) dispararAlerta(`USOU: ${usado.icone} ${usado.nome}`);
      } else if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(ev.code)) {
        ev.preventDefault();
        responder(Number(ev.code.replace("Digit", "")) - 1);
      }
    };
    const onKeyUp = (ev) => {
      if (ev.code === "KeyW" || ev.code === "ArrowUp") atualizarPedais(false, teclasRef.current.frear);
      else if (ev.code === "KeyS" || ev.code === "ArrowDown") atualizarPedais(teclasRef.current.acelerar, false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, [tela, indicePergunta, feedbackQuiz]);
  useEffect(() => {
    if (tela !== "JOGO") return;
    motorRef.current = new MotorPista3D("cena-3d-container", carroSelecionado);
    iniciarCorrida(() => dispararAlerta("🏁 LARGADA! CUIDADO COM A BLINDAGEM DO CARRO!"), carroSelecionado);
    const loop = () => {
      if (pausado) { animRef.current = requestAnimationFrame(loop); return; }
      const estado = atualizarCorrida();
      if (motorRef.current) motorRef.current.renderizar(estado);
      if (estado.eventoColisao && performance.now() - estado.eventoColisao.tempo < 45) {
        if (estado.eventoColisao.tipo === "TAKEDOWN") {
          dispararAlerta("💥 TAKEDOWN! RIVAL DESTRUÍDO (+120 PTS)");
        } else {
          dispararAlerta(`⚠️ BATIDA! -${estado.eventoColisao.dano || 10} HP DE BLINDAGEM!`);
        }
      }
      setHud({
        posicao: estado.posicaoAtual,
        velocidade: Math.round(estado.jogador.velocidadeKmh),
        vida: estado.jogador.vida,
        vidaMax: estado.jogador.vidaMax,
        km: `${estado.quilometragem.kmPercorridos.toFixed(2)} / ${estado.quilometragem.kmTotal.toFixed(2)} km`,
        progresso: estado.quilometragem.porcentagemConcluida,
        nitroCarga: Math.min(100, Math.max(0, estado.nitro.carga)),
        nitroAtivo: estado.nitro.ativo,
        item: estado.itemAtual,
        largada: estado.contagemLargada
      });
      if (estado.finalizada && estado.resultadoRanking) {
        setResultadoFinal(estado.resultadoRanking); salvarResultadoCorrida(estado.resultadoRanking);
        setTela("FINAL");
        return;
      }
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [tela, carroSelecionado, pausado]);
  const S = {
    btnSecondary: { background: "transparent", color: "#00e5ff", border: "1px solid #00e5ff", borderRadius: "12px", padding: "12px 24px", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginTop: "12px" },
    input: { width: "100%", padding: "10px 12px", marginBottom: "8px", borderRadius: "8px", border: "1px solid rgba(0,229,255,0.3)", background: "#070c18", color: "#fff", fontSize: "14px" },
    table: { width: "100%", borderCollapse: "collapse", marginTop: "12px", color: "#fff", fontSize: "14px", textAlign: "left" },
    thTd: { padding: "8px 10px", borderBottom: "1px solid rgba(255,255,255,0.1)" },
    page: { width: "100%", height: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 50% 0%, #240b36 0%, #070510 80%)", padding: "10px", overflow: "hidden" },
    card: { background: "rgba(13, 10, 28, 0.95)", border: "1px solid rgba(0, 229, 255, 0.4)", borderRadius: "20px", padding: "20px", maxWidth: "940px", width: "100%", boxShadow: "0 24px 60px rgba(0,0,0,0.85)" },
    badge: { display: "inline-block", padding: "4px 12px", borderRadius: "999px", fontSize: "11px", fontWeight: "800", letterSpacing: "0.8px", color: "#00e5ff", background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.35)" },
    btnPrimary: { background: "linear-gradient(135deg, #ff007f, #ff5e00)", color: "#fff", border: "none", borderRadius: "12px", padding: "13px 28px", fontSize: "15px", fontWeight: "900", letterSpacing: "1px", cursor: "pointer", boxShadow: "0 10px 25px rgba(255,0,127,0.45)" },
    hudGrid: { display: "grid", gridTemplateColumns: "0.85fr 1.3fr 1.3fr 1.25fr 1.2fr", gap: "8px", width: "100%", maxWidth: "1240px", background: "rgba(11,10,26,0.92)", border: "1px solid rgba(0,229,255,0.28)", borderRadius: "14px", padding: "7px 12px", marginBottom: "8px" },
    hudBox: { background: "#070614", borderRadius: "10px", padding: "6px 10px", border: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", justifyContent: "center" }
  };
  if (tela === "INICIO") {
    const c = LISTA_CARROS[carroSelecionado];
    const atributos = [
      ["VELOCIDADE MÁX.", `${c.velMax} KM/H`, (c.velMax / 420) * 100, "#00e5ff"],
      ["ACELERAÇÃO", `${c.acel}/100`, c.acel, "#22c55e"],
      ["BLINDAGEM (VIDA)", `${c.blindagem}/100`, c.blindagem, "#facc15"],
      ["POTÊNCIA NITRO", `${c.nitroPot}/100`, c.nitroPot, "#ff007f"]
    ];
    return e("main", { style: S.page },
      e("div", { style: S.card },
        e("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", flexWrap: "wrap", gap: "8px" } },
          e("span", { style: S.badge }, "GARAGEM VICE CITY • GTA 6 & VELOZES E FURIOSOS"),
          e("span", { style: { fontSize: "12px", color: "#ff4d6d", fontWeight: "800" } }, "22 CARROS TUNADOS • CICLO DE VIDA ATIVO")
        ),
        e("div", { style: { display: "grid", gridTemplateColumns: "1.05fr 1.2fr", gap: "16px", alignItems: "stretch" } },
          // Coluna Esquerda: Foto/Showroom 3D + Qualidades do Carro
          e("div", { style: { background: "#070514", border: "1px solid rgba(255,0,127,0.35)", borderRadius: "14px", padding: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between" } },
            e("div", { id: "preview-garagem-3d", style: { width: "100%", height: "185px", borderRadius: "10px", overflow: "hidden", border: "1px solid rgba(0,229,255,0.25)" } }),
            e("div", { style: { marginTop: "10px", textAlign: "left" } },
              e("div", { style: { fontSize: "17px", fontWeight: "900", color: "#fff" } }, c.nome),
              e("div", { style: { fontSize: "12px", color: "#00e5ff", fontWeight: "700", marginBottom: "8px" } }, `Classe ${c.tipo} • Especial: ${c.especial}`),
              atributos.map(([lbl, val, pct, cor]) =>
                e("div", { key: lbl, style: { marginBottom: "6px" } },
                  e("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#cbd5e1", fontWeight: "700" } },
                    e("span", null, lbl), e("span", { style: { color: cor } }, val)
                  ),
                  e("div", { style: { width: "100%", height: "7px", background: "#1e293b", borderRadius: "99px", overflow: "hidden", marginTop: "2px" } },
                    e("div", { style: { width: `${pct}%`, height: "100%", background: cor } })
                  )
                )
              )
            )
          ),
          // Coluna Direita: Lista dos 22 carros + Controles
          e("div", { style: { display: "flex", flexDirection: "column", justifyContent: "space-between" } },
            e("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", maxHeight: "310px", overflowY: "auto", paddingRight: "4px" } },
              LISTA_CARROS.map((item, idx) => {
                const ativo = idx === carroSelecionado;
                const corCss = `#${item.cor.toString(16).padStart(6, "0")}`;
                return e("button", {
                  key: idx,
                  onClick: () => setCarroSelecionado(idx),
                  style: {
                    display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px", borderRadius: "10px",
                    background: ativo ? "linear-gradient(90deg, rgba(0,229,255,0.25), rgba(255,0,127,0.2))" : "#0f1024",
                    border: ativo ? "2px solid #00e5ff" : "1px solid rgba(148,163,184,0.2)",
                    color: "#f8fafc", fontSize: "11px", fontWeight: ativo ? "800" : "600", cursor: "pointer", textAlign: "left"
                  }
                },
                  e("span", { style: { width: "13px", height: "13px", borderRadius: "50%", background: corCss, border: "1px solid #fff", flexShrink: 0 } }),
                  e("div", { style: { overflow: "hidden" } },
                    e("div", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, item.nome),
                    e("div", { style: { fontSize: "9px", color: "#94a3b8" } }, `${item.velMax} km/h • HP ${item.blindagem}`)
                  )
                );
              })
            ),
            e("div", { style: { marginTop: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" } },
              e("div", { style: { fontSize: "11px", color: "#cbd5e1", textAlign: "left" } },
                "W/↑ Acelerar • S/↓ Frear • A/D Faixa • Espaço Nitro • 1-4 Quiz"
              ),
              e("div", { style: { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" } },
                e("input", {
                  style: { ...S.input, width: "160px", marginBottom: 0, padding: "10px 12px", fontSize: "12px" },
                  placeholder: "Seu nome (Piloto)...",
                  value: nomeAluno,
                  onChange: (ev) => setNomeAluno(ev.target.value)
                }),
                e("button", {
                  style: { ...S.btnSecondary, marginTop: 0, padding: "11px 14px", fontSize: "12px" },
                  onClick: () => setTela("PROFESSOR")
                }, "ÁREA DO PROFESSOR"),
                e("button", { style: S.btnPrimary, onClick: () => setTela("JOGO") }, "INICIAR CORRIDA")
              )
            )
          )
        )
      )
    );
  }

    if (tela === "PROFESSOR") {
    return e("main", { style: { ...S.page, height: "auto", minHeight: "100vh", padding: "24px" } },
      e("div", { style: { ...S.card, maxWidth: "900px", textAlign: "left" } },
        e("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" } },
          e("h2", { style: { color: "#00e5ff", margin: 0 } }, "Painel do Professor"),
          e("button", { style: { ...S.btnSecondary, marginTop: 0 }, onClick: () => setTela("INICIO") }, "← Voltar ao Menu")
        ),

        
        e("form", { onSubmit: cadastrarPergunta, style: { marginBottom: "32px" } },
          e("h3", { style: { color: "#fff", marginBottom: "12px" } }, "Cadastrar Nova Pergunta"),
          e("input", {
            style: S.input,
            placeholder: "Enunciado da questão...",
            required: true,
            value: novaPergunta.enunciado,
            onChange: (ev) => setNovaPergunta({ ...novaPergunta, enunciado: ev.target.value })
          }),
          [0, 1, 2, 3].map((idx) =>
            e("input", {
              key: idx,
              style: S.input,
              placeholder: `Alternativa ${idx + 1}`,
              required: true,
              value: novaPergunta[`alt${idx}`],
              onChange: (ev) => setNovaPergunta({ ...novaPergunta, [`alt${idx}`]: ev.target.value })
            })
          ),
          e("div", { style: { display: "flex", gap: "12px", alignItems: "center", marginTop: "8px" } },
            e("label", { style: { color: "#ccc", fontSize: "14px" } }, "Alternativa Correta:"),
            e("select", {
              style: { ...S.input, width: "auto", marginBottom: 0 },
              value: novaPergunta.correta,
              onChange: (ev) => setNovaPergunta({ ...novaPergunta, correta: ev.target.value })
            },
              e("option", { value: 0 }, "Alternativa 1"),
              e("option", { value: 1 }, "Alternativa 2"),
              e("option", { value: 2 }, "Alternativa 3"),
              e("option", { value: 3 }, "Alternativa 4")
            ),
            e("button", { type: "submit", style: { ...S.btnPrimary, padding: "10px 20px", fontSize: "14px" } }, "Salvar no Banco")
          )
        ),

        
        e("h3", { style: { color: "#fff", marginBottom: "8px" } }, "Perguntas Cadastradas no Banco (${perguntas.length})"),
        e("div", { style: { maxHeight: "220px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" } },
          perguntas.map((p, idx) => e("div", { key: p.id || idx, style: { background: "#070c18", border: "1px solid rgba(0,229,255,0.25)", borderRadius: "8px", padding: "10px 12px" } },
            e("div", { style: { fontWeight: "700", color: "#fff", fontSize: "13px" } }, `${idx + 1}. ${p.enunciado}`),
            e("div", { style: { fontSize: "12px", color: "#38bdf8", marginTop: "4px" } }, `Correta: ${p.alternativas ? p.alternativas[p.correta] : ""}`)
          ))
        ),
        e("h3", { style: { color: "#fff", marginBottom: "12px" } }, "Desempenho dos Alunos (Ranking)"),
        ranking.length === 0
          ? e("p", { style: { color: "#888" } }, "Nenhuma corrida registrada no banco de dados ainda.")
          : e("table", { style: S.table },
              e("thead", null,
                e("tr", { style: { color: "#00e5ff" } },
                  e("th", { style: S.thTd }, "Aluno"),
                  e("th", { style: S.thTd }, "Posição"),
                  e("th", { style: S.thTd }, "Acertos"),
                  e("th", { style: S.thTd }, "Data")
                )
              ),
              e("tbody", null,
                ranking.map((item, i) =>
                  e("tr", { key: i },
                    e("td", { style: S.thTd }, item.aluno),
                    e("td", { style: S.thTd }, `${item.posicao}º lugar`),
                    e("td", { style: S.thTd }, item.acertos),
                    e("td", { style: S.thTd }, new Date(item.data || Date.now()).toLocaleDateString("pt-BR"))
                  )
                )
              )
            )
      )
    );
  }

  if (tela === "FINAL" && resultadoFinal) {
    const perdeu = resultadoFinal.perdaTotal;
    return e("main", { style: S.page },
      e("div", { style: { ...S.card, maxWidth: "640px", textAlign: "center" } },
        e("span", { style: { ...S.badge, color: perdeu ? "#ff4d6d" : "#00e5ff" } }, perdeu ? "CARRO DESTRUÍDO • PERDA TOTAL" : "CORRIDA CONCLUÍDA"),
        e("h1", { style: { fontSize: "36px", fontWeight: "900", margin: "10px 0 18px", color: perdeu ? "#ff4d6d" : "#fff" } },
          perdeu ? "FIM DE JOGO (0% HP)" : "PÓDIO FINAL"
        ),
        e("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "22px" } },
          [
            ["POSIÇÃO", perdeu ? "DNF" : `${resultadoFinal.posicao}º / 22`],
            ["TAKEDOWNS", resultadoFinal.takedowns || 0],
            ["ACERTOS QUIZ", resultadoFinal.acertos],
            ["PONTUAÇÃO", resultadoFinal.pontuacao]
          ].map(([lbl, val]) =>
            e("div", { key: lbl, style: { background: "#070614", padding: "14px", borderRadius: "12px", border: "1px solid rgba(0,229,255,0.2)" } },
              e("div", { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "800" } }, lbl),
              e("div", { style: { fontSize: "26px", color: "#00e5ff", fontWeight: "900", marginTop: "4px" } }, val)
            )
          )
        ),
        e("button", { style: S.btnPrimary, onClick: () => window.location.reload() }, "VOLTAR PARA A GARAGEM")
      )
    );
  }
  const listaAtivaHUD = (typeof perguntas !== "undefined" && perguntas.length) ? perguntas : BANCO_PERGUNTAS;
  const q = listaAtivaHUD[indicePergunta % listaAtivaHUD.length];
  const tituloVolta = VOLTAS_INFO?.[q.volta] || `Tema: ${q.tema || "Programação"}`;
  const letras = ["A", "B", "C", "D"];
  const pctVida = Math.max(0, Math.min(100, (hud.vida / (hud.vidaMax || 100)) * 100));
  return e("main", { style: { ...S.page, justifyContent: "space-between" } },
    // HUD Superior com Barra de Vida (Ciclo de Vida do Carro)
    e("header", { style: S.hudGrid },
      e("div", { style: S.hudBox },
        e("span", { style: { fontSize: "10px", color: "#94a3b8", fontWeight: "800" } }, "POSIÇÃO"),
        e("strong", { style: { fontSize: "20px", color: "#00e5ff" } }, `${hud.posicao}º / 22`)
      ),
      e("div", { style: S.hudBox },
        e("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          e("span", { style: { fontSize: "10px", color: "#94a3b8", fontWeight: "800" } }, "BLINDAGEM (VIDA)"),
          e("strong", { style: { fontSize: "13px", color: pctVida <= 30 ? "#ff4d6d" : "#22c55e" } }, `${hud.vida} / ${hud.vidaMax} HP`)
        ),
        e("div", { style: { width: "100%", height: "9px", background: "#1e293b", borderRadius: "99px", overflow: "hidden", marginTop: "5px" } },
          e("div", { style: { width: `${pctVida}%`, height: "100%", background: pctVida <= 30 ? "#ef4444" : pctVida <= 60 ? "#facc15" : "#22c55e", transition: "width 0.15s" } })
        )
      ),
      e("div", { style: S.hudBox },
        e("span", { style: { fontSize: "10px", color: "#94a3b8", fontWeight: "800" } }, `DISTÂNCIA (${hud.km})`),
        e("div", { style: { width: "100%", height: "9px", background: "#1e293b", borderRadius: "99px", overflow: "hidden", marginTop: "5px" } },
          e("div", { style: { width: `${hud.progresso}%`, height: "100%", background: "linear-gradient(90deg, #ff007f, #00e5ff)" } })
        )
      ),
      e("div", { style: S.hudBox },
        e("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          e("span", { style: { fontSize: "10px", color: "#94a3b8", fontWeight: "800" } }, `NITRO NOS (${hud.nitroCarga}%)`),
          e("button", { disabled: hud.nitroCarga < 100 || hud.nitroAtivo, onClick: () => ativarNitro(), style: { padding: "2px 8px", borderRadius: "6px", border: "none", background: hud.nitroCarga >= 100 ? "#ff007f" : "#1e293b", color: "#fff", fontSize: "10px", fontWeight: "800", cursor: hud.nitroCarga >= 100 ? "pointer" : "not-allowed" } }, "NOS [Espaço]")
        ),
        e("div", { style: { width: "100%", height: "9px", background: "#1e293b", borderRadius: "99px", overflow: "hidden", marginTop: "5px" } },
          e("div", { style: { width: `${hud.nitroCarga}%`, height: "100%", background: "linear-gradient(90deg, #ff3d00, #facc15)" } })
        )
      ),
      e("div", { style: S.hudBox },
        e("span", { style: { fontSize: "10px", color: "#94a3b8", fontWeight: "800" } }, "ITEM [Enter / E]"),
        e("button", { disabled: !hud.item, onClick: () => { const u = usarItemJogador(); if (u) dispararAlerta(`USOU: ${u.icone} ${u.nome}`); }, style: { marginTop: "3px", padding: "4px 8px", borderRadius: "8px", border: "1px solid #00e5ff", background: hud.item ? "rgba(0,229,255,0.2)" : "#0f172a", color: "#fff", fontSize: "11px", fontWeight: "800", cursor: hud.item ? "pointer" : "default" } }, hud.item ? `${hud.item.icone} ${hud.item.nome}` : "📦 Vazio")
      )
    ),
    // TELA COMPLETA DO CARRO 3D COM PERGUNTAS E VELOCÍMETRO REALISTA SOBREPOSTOS
    e("section", {
      style: {
        position: "relative",
        width: "100%",
        maxWidth: "1240px",
        flex: "1",
        borderRadius: "18px",
        overflow: "hidden",
        border: pctVida <= 30 ? "2px solid #ef4444" : hud.nitroAtivo ? "2px solid #ff007f" : "2px solid rgba(0,229,255,0.35)"
      }
    },
      e("div", { id: "cena-3d-container", style: { width: "100%", height: "100%" } }),
      // Pergunta flutuando diretamente na tela do carro (HUD translúcido)
      e("div", {
        style: {
          position: "absolute",
          top: "12px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "92%",
          maxWidth: "740px",
          background: "rgba(9, 7, 22, 0.78)",
          backdropFilter: "blur(6px)",
          border: "1px solid rgba(0, 229, 255, 0.4)",
          borderRadius: "14px",
          padding: "10px 14px",
          zIndex: 5
        }
      },
        e("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" } },
          e("span", { style: { fontSize: "10px", fontWeight: "800", color: "#00e5ff" } }, `QUIZ #${(indicePergunta % BANCO_PERGUNTAS.length) + 1} • ${tituloVolta}`),
          feedbackQuiz && e("span", { style: { color: feedbackQuiz.acertou ? "#4ade80" : "#f87171", fontWeight: "900", fontSize: "12px" } },
            feedbackQuiz.acertou ? `✔ ACERTOU! +${feedbackQuiz.carga}% NITRO & +6 HP` : "✖ ERROU!"
          )
        ),
        e("div", { style: { fontSize: "14px", fontWeight: "700", color: "#fff", marginBottom: "8px" } }, q.enunciado),
        e("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" } },
          q.alternativas.map((alt, i) => {
            let bg = "rgba(15, 23, 42, 0.85)", borda = "1px solid rgba(148,163,184,0.35)";
            if (feedbackQuiz) {
              if (i === feedbackQuiz.correta) { bg = "rgba(34,197,94,0.45)"; borda = "1px solid #22c55e"; }
              else if (i === feedbackQuiz.escolhida) { bg = "rgba(239,68,68,0.45)"; borda = "1px solid #ef4444"; }
            }
            return e("button", {
              key: i,
              onClick: () => responder(i),
              style: {
                display: "flex", alignItems: "center", gap: "8px", background: bg, border: borda,
                borderRadius: "8px", padding: "6px 10px", color: "#f8fafc", fontSize: "12px",
                fontWeight: "600", cursor: "pointer", textAlign: "left"
              }
            },
              e("span", { style: { background: "#00e5ff", color: "#050811", fontWeight: "900", fontSize: "11px", padding: "1px 6px", borderRadius: "5px" } }, `${letras[i]} (${i + 1})`),
              e("span", null, alt)
            );
          })
        )
      ),
      alerta && e("div", { style: { position: "absolute", top: "148px", left: "50%", transform: "translateX(-50%)", background: "rgba(9,7,22,0.92)", border: "1px solid #ff007f", color: "#fff", padding: "6px 16px", borderRadius: "99px", fontWeight: "800", fontSize: "12px", zIndex: 6 } }, alerta),
      e("button", { onClick: () => setPausado(true), style: { position: "fixed", top: "14px", right: "16px", zIndex: 50, padding: "8px 14px", borderRadius: "10px", border: "1px solid #00e5ff", background: "rgba(15,23,42,0.88)", color: "#fff", fontWeight: "800", cursor: "pointer" } }, "⏸ Pausar"),
      pausado && e("div", { style: { position: "fixed", inset: 0, zIndex: 100, background: "rgba(3,7,18,0.84)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center" } },
        e("div", { style: { background: "#0f172a", border: "2px solid #00e5ff", borderRadius: "16px", padding: "28px 32px", textAlign: "center", minWidth: "300px" } },
          e("h2", { style: { color: "#00e5ff", marginBottom: "8px" } }, "Jogo Pausado"),
          e("p", { style: { color: "#94a3b8", marginBottom: "20px", fontSize: "14px" } }, "O que deseja fazer?"),
          e("div", { style: { display: "flex", flexDirection: "column", gap: "10px" } },
            e("button", { onClick: () => setPausado(false), style: { padding: "12px", borderRadius: "10px", border: "none", background: "#00e5ff", color: "#030712", fontWeight: "900", cursor: "pointer" } }, "▶ Retomar Corrida"),
            e("button", { onClick: () => { setPausado(false); setTela("INICIO"); }, style: { padding: "12px", borderRadius: "10px", border: "1px solid #ff4d6d", background: "rgba(255,77,109,0.15)", color: "#ff4d6d", fontWeight: "800", cursor: "pointer" } }, "↩ Voltar ao Menu")
          )
        )
      ),
      hud.largada !== null && e("div", { style: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "84px", fontWeight: "900", color: "#fff", textShadow: "0 0 35px #ff007f", background: "rgba(5,8,17,0.45)", zIndex: 10 } }, hud.largada),
      // Velocímetro Realista Analógico + Digital no canto inferior esquerdo
      e("div", { style: { position: "absolute", bottom: "14px", left: "16px", zIndex: 5 } },
        e(VelocimetroRealista, { velocidade: hud.velocidade, nitroAtivo: hud.nitroAtivo })
      ),
      // Pedais no canto inferior direito
      e("div", { style: { position: "absolute", bottom: "16px", right: "16px", display: "flex", gap: "8px", zIndex: 5 } },
        e("button", { onMouseDown: () => atualizarPedais(false, true), onMouseUp: () => atualizarPedais(false, false), onMouseLeave: () => atualizarPedais(false, false), style: { padding: "11px 16px", borderRadius: "10px", border: "1px solid #ef4444", background: pedal.frear ? "#ef4444" : "rgba(15,23,42,0.85)", color: "#fff", fontWeight: "900", fontSize: "12px", cursor: "pointer" } }, "🛑 FREAR [S / ↓]"),
        e("button", { onMouseDown: () => atualizarPedais(true, false), onMouseUp: () => atualizarPedais(false, false), onMouseLeave: () => atualizarPedais(false, false), style: { padding: "11px 18px", borderRadius: "10px", border: "1px solid #22c55e", background: pedal.acelerar ? "#22c55e" : "rgba(15,23,42,0.85)", color: "#fff", fontWeight: "900", fontSize: "12px", cursor: "pointer" } }, "⚡ CORRER [W / ↑]")
      )
    )
  );
}
createRoot(document.getElementById("root")).render(e(AppCodeRace));

