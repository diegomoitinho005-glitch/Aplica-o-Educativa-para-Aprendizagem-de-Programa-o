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
import { MotorPista3D } from "./motor3d.js";
const bancoPerguntas = [
  { enunciado: "Qual palavra-chave declara uma constante imutável em JavaScript?", alternativas: ["var", "let", "const", "static"], correta: 2 },
  { enunciado: "Qual estrutura repete um bloco de código enquanto a condição for verdadeira?", alternativas: ["if / else", "while", "switch", "return"], correta: 1 },
  { enunciado: "Qual método adiciona um novo elemento ao final de um Array em JS?", alternativas: ["push()", "pop()", "shift()", "slice()"], correta: 0 },
  { enunciado: "Qual operador verifica igualdade estrita (valor e tipo) em JavaScript?", alternativas: ["=", "==", "===", "!="], correta: 2 },
  { enunciado: "Qual tag HTML5 define uma lista não ordenada com marcadores?", alternativas: ["<ol>", "<li>", "<ul>", "<dl>"], correta: 2 },
  { enunciado: "Em CSS, qual propriedade altera a cor da fonte do texto?", alternativas: ["background-color", "font-style", "color", "text-align"], correta: 2 },
  { enunciado: "Qual método converte uma string JSON em um objeto JavaScript?", alternativas: ["JSON.stringify()", "JSON.parse()", "Object.toJSON()", "JSON.read()"], correta: 1 },
  { enunciado: "Qual comando Git envia os commits locais para o repositório remoto?", alternativas: ["git pull", "git commit", "git push", "git clone"], correta: 2 }
];
const e = React.createElement;
function AppCodeRace() {
  const [perguntas, setPerguntas] = useState(bancoPerguntas);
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
  const [indicePergunta, setIndicePergunta] = useState(0);
  const [feedbackQuiz, setFeedbackQuiz] = useState(null);
  const [alerta, setAlerta] = useState("");
  const [resultadoFinal, setResultadoFinal] = useState(null);
  const [pedal, setPedal] = useState({ acelerar: false, frear: false });
  const [hud, setHud] = useState({
    posicao: 22,
    velocidade: 0,
    km: "0.00 / 6.00 km",
    progresso: 0,
    nitroCarga: 0,
    nitroAtivo: false,
    item: null,
    largada: null
  });
  const motorRef = useRef(null);
  const animRef = useRef(null);
  const teclasRef = useRef({ acelerar: false, frear: false });
  const dispararAlerta = (msg) => {
    setAlerta(msg);
    clearTimeout(window._alertaTimer);
    window._alertaTimer = setTimeout(() => setAlerta(""), 2000);
  };
  const atualizarPedais = (acelerar, frear) => {
    teclasRef.current = { acelerar, frear };
    setPedal({ acelerar, frear });
    definirPedaisJogador(acelerar, frear);
  };
  const responder = (idxEscolhido) => {
    if (feedbackQuiz !== null) return;
    const questao = perguntas[indicePergunta % perguntas.length];
    const acertou = idxEscolhido === questao.correta;
    setFeedbackQuiz({ acertou, escolhida: idxEscolhido, correta: questao.correta });
    if (acertou) {
      const itemGanho = processarAcertoQuiz(35);
      if (itemGanho) dispararAlerta(`ITEM OBTIDO: ${itemGanho.icone} ${itemGanho.nome}`);
    } else {
      processarErroQuiz();
    }
    setTimeout(() => {
      setFeedbackQuiz(null);
      setIndicePergunta((prev) => prev + 1);
    }, 550);
  };
  useEffect(() => {
    const onKeyDown = (ev) => {
      if (tela !== "JOGO") return;
      if (ev.code === "KeyW" || ev.code === "ArrowUp") {
        ev.preventDefault();
        atualizarPedais(true, teclasRef.current.frear);
      } else if (ev.code === "KeyS" || ev.code === "ArrowDown") {
        ev.preventDefault();
        atualizarPedais(teclasRef.current.acelerar, true);
      } else if (ev.code === "Space") {
        ev.preventDefault();
        ativarNitro();
      } else if (ev.code === "ArrowLeft" || ev.code === "KeyA") {
        ev.preventDefault();
        mudarFaixaJogador(-1);
      } else if (ev.code === "ArrowRight" || ev.code === "KeyD") {
        ev.preventDefault();
        mudarFaixaJogador(1);
      } else if (ev.code === "Enter" || ev.code === "ShiftLeft" || ev.code === "ShiftRight" || ev.code === "KeyE") {
        ev.preventDefault();
        const usado = usarItemJogador();
        if (usado) dispararAlerta(`USOU: ${usado.icone} ${usado.nome}`);
      } else if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(ev.code)) {
        ev.preventDefault();
        responder(Number(ev.code.replace("Digit", "")) - 1);
      }
    };
    const onKeyUp = (ev) => {
      if (ev.code === "KeyW" || ev.code === "ArrowUp") {
        atualizarPedais(false, teclasRef.current.frear);
      } else if (ev.code === "KeyS" || ev.code === "ArrowDown") {
        atualizarPedais(teclasRef.current.acelerar, false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [tela, indicePergunta, feedbackQuiz]);
  useEffect(() => {
    if (tela !== "JOGO") return;
    if (!motorRef.current) motorRef.current = new MotorPista3D("cena-3d-container");
    iniciarCorrida(() => dispararAlerta("🏁 LARGADA! USE W/↑ PARA CORRER E S/↓ PARA FREAR!"));
    const loop = () => {
      const estado = atualizarCorrida();
      if (motorRef.current) motorRef.current.renderizar(estado);
      setHud({
        posicao: estado.posicaoAtual,
        velocidade: Math.round(estado.jogador.velocidadeKmh),
        km: `${estado.quilometragem.kmPercorridos.toFixed(2)} / ${estado.quilometragem.kmTotal.toFixed(2)} km`,
        progresso: estado.quilometragem.porcentagemConcluida,
        nitroCarga: Math.min(100, Math.max(0, estado.nitro.carga)),
        nitroAtivo: estado.nitro.ativo,
        item: estado.itemAtual,
        largada: estado.contagemLargada
      });
      if (estado.finalizada && estado.resultadoRanking) {
        setResultadoFinal(estado.resultadoRanking);
        setTela("FINAL");
        return;
      }
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [tela]);
  const S = {
    btnSecondary: { background: "transparent", color: "#00e5ff", border: "1px solid #00e5ff", borderRadius: "12px", padding: "12px 24px", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginTop: "12px" },
    input: { width: "100%", padding: "10px 12px", marginBottom: "8px", borderRadius: "8px", border: "1px solid rgba(0,229,255,0.3)", background: "#070c18", color: "#fff", fontSize: "14px" },
    table: { width: "100%", borderCollapse: "collapse", marginTop: "12px", color: "#fff", fontSize: "14px", textAlign: "left" },
    thTd: { padding: "8px 10px", borderBottom: "1px solid rgba(255,255,255,0.1)" },
    page: { width: "100%", height: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 50% 0%, #111c38 0%, #050811 75%)", padding: "12px" },
    card: { background: "rgba(11, 18, 34, 0.94)", border: "1px solid rgba(0, 229, 255, 0.35)", borderRadius: "20px", padding: "32px", maxWidth: "660px", width: "100%", textAlign: "center", boxShadow: "0 24px 60px rgba(0,0,0,0.85)" },
    badge: { display: "inline-block", padding: "5px 14px", borderRadius: "999px", fontSize: "12px", fontWeight: "800", letterSpacing: "1px", color: "#00e5ff", background: "rgba(0,229,255,0.12)", border: "1px solid rgba(0,229,255,0.35)" },
    btnPrimary: { background: "linear-gradient(135deg, #ff3d00, #ff6d00)", color: "#fff", border: "none", borderRadius: "12px", padding: "15px 34px", fontSize: "16px", fontWeight: "900", letterSpacing: "1px", cursor: "pointer", boxShadow: "0 10px 25px rgba(255,61,0,0.45)" },
    hudGrid: { display: "grid", gridTemplateColumns: "0.9fr 1fr 1.5fr 1.3fr 1.2fr", gap: "8px", width: "100%", maxWidth: "1180px", background: "rgba(11,18,34,0.92)", border: "1px solid rgba(0,229,255,0.25)", borderRadius: "14px", padding: "8px 12px" },
    hudBox: { background: "#070c18", borderRadius: "10px", padding: "7px 10px", border: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", justifyContent: "center" },
    trackWrap: { position: "relative", width: "100%", maxWidth: "1180px", flex: "1", minHeight: "250px", margin: "8px 0", borderRadius: "16px", overflow: "hidden", border: hud.nitroAtivo ? "2px solid #ff3d00" : "2px solid rgba(0,229,255,0.3)" },
    quizBox: { width: "100%", maxWidth: "1180px", background: "#0b1324", border: "1px solid rgba(0,229,255,0.3)", borderRadius: "16px", padding: "14px 18px" }
  };
    if (tela === "INICIO") {
    return e("main", { style: S.page },
      e("div", { style: S.card },
        e("span", { style: S.badge }, "REACT 18 • WEBGL 3D • 22 CARROS"),
        e("h1", { style: { fontSize: "40px", fontWeight: "900", margin: "12px 0" } }, "CODE", e("span", { style: { color: "#ff3d00" } }, "RACE"), ": VELOZES 3D"),
        e("div", { style: { textAlign: "left", background: "#070c18", padding: "14px 18px", borderRadius: "12px", border: "1px solid rgba(0,229,255,0.2)", marginBottom: "18px", fontSize: "13px", color: "#cbd5e1", lineHeight: "1.7" } },
          e("div", null, "⚡ ", e("strong", { style: { color: "#22c55e" } }, "W ou ↑:"), " Acelera o carro"),
          e("div", null, "🛑 ", e("strong", { style: { color: "#ef4444" } }, "S ou ↓:"), " Freia o carro"),
          e("div", null, "↔️ ", e("strong", { style: { color: "#00e5ff" } }, "A / D ou ← / →:"), " Troca de faixa na pista"),
          e("div", null, "🔥 ", e("strong", { style: { color: "#ff3d00" } }, "Espaço:"), " Dispara o Nitro (100%)"),
          e("div", null, "📦 ", e("strong", { style: { color: "#facc15" } }, "Enter / Shift / E:"), " Usa o item coletado"),
          e("div", null, "💻 ", e("strong", { style: { color: "#38bdf8" } }, "Teclas 1, 2, 3, 4 ou Clique:"), " Responde o quiz de código")
        ),
        e("input", {
          style: { ...S.input, maxWidth: "340px", textAlign: "center", marginBottom: "16px" },
          placeholder: "Digite seu nome de piloto...",
          value: nomeAluno,
          onChange: (ev) => setNomeAluno(ev.target.value)
        }),
        e("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" } },
          e("button", { style: S.btnPrimary, onClick: () => setTela("JOGO") }, "LIGAR MOTOR 3D"),
          e("button", { style: S.btnSecondary, onClick: () => setTela("PROFESSOR") }, "ÁREA DO PROFESSOR / GESTÃO")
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

        
        e("h3", { style: { color: "#fff", marginBottom: "8px" } }, "Desempenho dos Alunos (Ranking)"),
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
    return e("main", { style: S.page },
      e("div", { style: S.card },
        e("span", { style: S.badge }, "CIRCUITO CONCLUÍDO"),
        e("h1", { style: { fontSize: "38px", fontWeight: "900", margin: "12px 0 20px" } }, "PÓDIO ", e("span", { style: { color: "#ff3d00" } }, "FINAL")),
        e("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "24px" } },
          [["POSIÇÃO", `${resultadoFinal.posicao}º`], ["TEMPO", `${resultadoFinal.tempoSegundos}s`], ["ACERTOS", resultadoFinal.acertos], ["PONTUAÇÃO", resultadoFinal.pontuacao]].map(([lbl, val]) =>
            e("div", { key: lbl, style: { background: "#070c18", padding: "14px", borderRadius: "12px", border: "1px solid rgba(0,229,255,0.2)" } },
              e("div", { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "800" } }, lbl),
              e("div", { style: { fontSize: "26px", color: "#00e5ff", fontWeight: "900", marginTop: "4px" } }, val)
            )
          )
        ),
        e("button", { style: S.btnPrimary, onClick: () => window.location.reload() }, "CORRER NOVAMENTE")
      )
    );
  }
  const q = perguntas[indicePergunta % perguntas.length];
  const letras = ["A", "B", "C", "D"];
  return e("main", { style: { ...S.page, justifyContent: "space-between" } },
    e("header", { style: S.hudGrid },
      e("div", { style: S.hudBox }, e("span", { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "700" } }, "POSIÇÃO"), e("strong", { style: { fontSize: "20px", color: "#00e5ff" } }, `${hud.posicao}º / 22`)),
      e("div", { style: S.hudBox }, e("span", { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "700" } }, "VELOCIDADE"), e("strong", { style: { fontSize: "20px", color: pedal.frear ? "#ef4444" : pedal.acelerar ? "#22c55e" : "#f8fafc" } }, `${hud.velocidade} km/h`)),
      e("div", { style: S.hudBox },
        e("span", { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "700" } }, `DISTÂNCIA (${hud.km})`),
        e("div", { style: { width: "100%", height: "9px", background: "#1e293b", borderRadius: "99px", overflow: "hidden", marginTop: "5px" } },
          e("div", { style: { width: `${hud.progresso}%`, height: "100%", background: "linear-gradient(90deg, #0284c7, #00e5ff)" } })
        )
      ),
      e("div", { style: S.hudBox },
        e("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          e("span", { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "700" } }, `NITRO (${hud.nitroCarga}%)`),
          e("button", {
            disabled: hud.nitroCarga < 100 || hud.nitroAtivo,
            onClick: () => ativarNitro(),
            style: { padding: "2px 8px", borderRadius: "6px", border: "none", background: hud.nitroCarga >= 100 ? "#ff3d00" : "#1e293b", color: "#fff", fontSize: "11px", fontWeight: "800", cursor: hud.nitroCarga >= 100 ? "pointer" : "not-allowed" }
          }, "NOS [Espaço]")
        ),
        e("div", { style: { width: "100%", height: "9px", background: "#1e293b", borderRadius: "99px", overflow: "hidden", marginTop: "5px" } },
          e("div", { style: { width: `${hud.nitroCarga}%`, height: "100%", background: "linear-gradient(90deg, #ff3d00, #facc15)" } })
        )
      ),
      e("div", { style: S.hudBox },
        e("span", { style: { fontSize: "11px", color: "#94a3b8", fontWeight: "700" } }, "ITEM [Enter / Shift / E]"),
        e("button", {
          disabled: !hud.item,
          onClick: () => { const u = usarItemJogador(); if (u) dispararAlerta(`USOU: ${u.icone} ${u.nome}`); },
          style: { marginTop: "3px", padding: "5px 8px", borderRadius: "8px", border: "1px solid #00e5ff", background: hud.item ? "rgba(0,229,255,0.18)" : "#0f172a", color: "#fff", fontSize: "12px", fontWeight: "800", cursor: hud.item ? "pointer" : "default" }
        }, hud.item ? `${hud.item.icone} ${hud.item.nome}` : "📦 Vazio")
      )
    ),
    e("section", { style: S.trackWrap },
      e("div", { id: "cena-3d-container", style: { width: "100%", height: "100%" } }),
      hud.largada !== null && e("div", { style: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "84px", fontWeight: "900", color: "#fff", textShadow: "0 0 35px #ff3d00", background: "rgba(5,8,17,0.45)" } }, hud.largada),
      alerta && e("div", { style: { position: "absolute", top: "14px", left: "50%", transform: "translateX(-50%)", background: "rgba(5,8,17,0.92)", border: "1px solid #00e5ff", color: "#00e5ff", padding: "7px 18px", borderRadius: "99px", fontWeight: "800", fontSize: "13px" } }, alerta),
      e("div", { style: { position: "absolute", bottom: "12px", right: "14px", display: "flex", gap: "8px" } },
        e("button", {
          onMouseDown: () => atualizarPedais(false, true),
          onMouseUp: () => atualizarPedais(false, false),
          onMouseLeave: () => atualizarPedais(false, false),
          style: { padding: "10px 16px", borderRadius: "10px", border: "1px solid #ef4444", background: pedal.frear ? "#ef4444" : "rgba(15,23,42,0.85)", color: "#fff", fontWeight: "900", fontSize: "12px", cursor: "pointer" }
        }, "🛑 FREAR [S / ↓]"),
        e("button", {
          onMouseDown: () => atualizarPedais(true, false),
          onMouseUp: () => atualizarPedais(false, false),
          onMouseLeave: () => atualizarPedais(false, false),
          style: { padding: "10px 18px", borderRadius: "10px", border: "1px solid #22c55e", background: pedal.acelerar ? "#22c55e" : "rgba(15,23,42,0.85)", color: "#fff", fontWeight: "900", fontSize: "12px", cursor: "pointer" }
        }, "⚡ CORRER [W / ↑]")
      )
    ),
    e("section", { style: S.quizBox },
      e("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" } },
        e("span", { style: S.badge }, `DESAFIO #${indicePergunta + 1} • CLIQUE OU TECLAS 1, 2, 3, 4`),
        feedbackQuiz && e("span", { style: { color: feedbackQuiz.acertou ? "#4ade80" : "#f87171", fontWeight: "900", fontSize: "13px" } },
          feedbackQuiz.acertou ? "✔ ACERTOU! +35% NITRO & ITEM" : "✖ ERROU! PERDEU VELOCIDADE"
        )
      ),
      e("h2", { style: { fontSize: "17px", fontWeight: "700", color: "#ffffff", marginBottom: "10px" } }, q.enunciado),
      e("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
        q.alternativas.map((alt, i) => {
          let bg = "#111b33";
          let borda = "1px solid rgba(148,163,184,0.3)";
          if (feedbackQuiz) {
            if (i === feedbackQuiz.correta) { bg = "rgba(34,197,94,0.28)"; borda = "1px solid #22c55e"; }
            else if (i === feedbackQuiz.escolhida) { bg = "rgba(239,68,68,0.28)"; borda = "1px solid #ef4444"; }
          }
          return e("button", {
            key: i,
            onClick: () => responder(i),
            style: { display: "flex", alignItems: "center", gap: "10px", background: bg, border: borda, borderRadius: "10px", padding: "9px 12px", color: "#f8fafc", fontSize: "14px", fontWeight: "600", cursor: "pointer", textAlign: "left" }
          },
            e("span", { style: { background: "#00e5ff", color: "#050811", fontWeight: "900", fontSize: "12px", padding: "2px 8px", borderRadius: "6px" } }, `${letras[i]} (${i + 1})`),
            e("span", null, alt)
          );
        })
      )
    )
  );
}
createRoot(document.getElementById("root")).render(e(AppCodeRace));
