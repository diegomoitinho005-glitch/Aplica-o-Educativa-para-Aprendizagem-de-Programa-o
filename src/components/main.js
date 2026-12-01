import {
  iniciarCorrida,
  atualizarCorrida,
  processarAcertoQuiz,
  processarErroQuiz,
  ativarNitro,
  mudarFaixaJogador,
  usarItemJogador
} from "../game/corrida.js";
import { atualizarHudCompleto } from "./hudNitro.js";
import { renderizarPergunta, exibirFeedbackQuiz } from "./modalQuiz.js";
import { MotorPista3D } from "./motor3d.js";
const bancoTemporario = [
  { enunciado: "Qual palavra-chave declara uma constante em JavaScript?", alternativas: ["var", "let", "const", "static"], correta: 2 },
  { enunciado: "Qual estrutura repete um bloco enquanto uma condição for verdadeira?", alternativas: ["if", "while", "switch", "return"], correta: 1 },
  { enunciado: "Qual método adiciona um item ao final de um Array em JS?", alternativas: ["push()", "pop()", "shift()", "slice()"], correta: 0 },
  { enunciado: "Qual operador verifica igualdade de valor e tipo em JavaScript?", alternativas: ["=", "==", "===", "!="], correta: 2 },
  { enunciado: "Qual tag HTML cria uma lista não ordenada?", alternativas: ["<ol>", "<li>", "<ul>", "<dl>"], correta: 2 },
  { enunciado: "Em CSS, qual propriedade altera a cor do texto?", alternativas: ["background", "font-style", "color", "text-align"], correta: 2 }
];
let indicePergunta = 0;
let animacaoId = null;
let motor3D = null;
function trocarTela(idTela) {
  document.querySelectorAll(".tela").forEach((t) => t.classList.remove("ativa"));
  document.getElementById(idTela)?.classList.add("ativa");
}
function mostrarAlertaStatus(texto) {
  const el = document.getElementById("alerta-status");
  if (!el) return;
  el.textContent = texto;
  el.style.display = "block";
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.style.display = "none"; }, 2200);
}
function carregarProximaPergunta() {
  const questao = bancoTemporario[indicePergunta % bancoTemporario.length];
  renderizarPergunta(questao, indicePergunta + 1, (escolhida) => {
    const acertou = escolhida === questao.correta;
    exibirFeedbackQuiz(acertou);
    if (acertou) {
      const itemGanho = processarAcertoQuiz(35);
      if (itemGanho) {
        mostrarAlertaStatus(`Item obtido: ${itemGanho.icone} ${itemGanho.nome}!`);
      }
    } else {
      processarErroQuiz();
    }
    indicePergunta++;
    setTimeout(carregarProximaPergunta, 550);
  });
}
function loopPrincipal() {
  const estado = atualizarCorrida();
  atualizarHudCompleto(estado);
  motor3D.renderizar(estado);
  if (estado.finalizada && estado.resultadoRanking) {
    cancelAnimationFrame(animacaoId);
    const r = estado.resultadoRanking;
    document.getElementById("final-posicao").textContent = `${r.posicao}º`;
    document.getElementById("final-tempo").textContent = `${r.tempoSegundos}s`;
    document.getElementById("final-acertos").textContent = r.acertos;
    document.getElementById("pontuacao-final").textContent = r.pontuacao;
    trocarTela("tela-final");
    return;
  }
  animacaoId = requestAnimationFrame(loopPrincipal);
}
function comecarJogo() {
  indicePergunta = 0;
  trocarTela("tela-jogo");
  if (!motor3D) {
    motor3D = new MotorPista3D("cena-3d-container");
  }
  carregarProximaPergunta();
  iniciarCorrida(() => mostrarAlertaStatus("🏁 LARGADA! Acelere respondendo o quiz!"));
  cancelAnimationFrame(animacaoId);
  animacaoId = requestAnimationFrame(loopPrincipal);
}
document.getElementById("btn-iniciar")?.addEventListener("click", comecarJogo);
document.getElementById("btn-reiniciar")?.addEventListener("click", () => location.reload());
document.getElementById("btn-usar-nitro")?.addEventListener("click", () => ativarNitro());
document.getElementById("btn-usar-item")?.addEventListener("click", () => {
  const usado = usarItemJogador();
  if (usado) mostrarAlertaStatus(`Usou: ${usado.icone} ${usado.nome}!`);
});
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    ativarNitro();
  } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
    mudarFaixaJogador(-1);
  } else if (e.code === "ArrowRight" || e.code === "KeyD") {
    mudarFaixaJogador(1);
  } else if (e.code === "KeyE") {
    const usado = usarItemJogador();
    if (usado) mostrarAlertaStatus(`Usou: ${usado.icone} ${usado.nome}!`);
  }
});
