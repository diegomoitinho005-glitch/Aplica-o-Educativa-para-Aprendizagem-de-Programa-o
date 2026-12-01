import { atualizarHudNitro, alternarEfeitoVisualNitro, atualizarTelemetria } from "./hudNitro.js";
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

let cargaNitro = 0;
let pontos = 0;
let velocidade = 120;
let distancia = 0;
let indicePergunta = 0;
let nitroAtivo = false;
let animacaoId = null;
let motor3D = null;

function trocarTela(idTela) {
  document.querySelectorAll(".tela").forEach((t) => t.classList.remove("ativa"));
  document.getElementById(idTela)?.classList.add("ativa");
}

function carregarProximaPergunta() {
  const questao = bancoTemporario[indicePergunta % bancoTemporario.length];
  renderizarPergunta(questao, indicePergunta + 1, (escolhida) => {
    const acertou = escolhida === questao.correta;
    exibirFeedbackQuiz(acertou);

    if (acertou) {
      cargaNitro = Math.min(100, cargaNitro + 25);
      pontos += 150;
      velocidade = Math.min(260, velocidade + 20);
      atualizarHudNitro(cargaNitro);
    } else {
      velocidade = Math.max(80, velocidade - 25);
    }

    indicePergunta++;
    setTimeout(carregarProximaPergunta, 600);
  });
}

function dispararNitro() {
  if (cargaNitro < 100 || nitroAtivo) return;
  nitroAtivo = true;
  cargaNitro = 0;
  velocidade = 360;
  atualizarHudNitro(0);
  alternarEfeitoVisualNitro(true);

  setTimeout(() => {
    nitroAtivo = false;
    velocidade = 160;
    alternarEfeitoVisualNitro(false);
  }, 3200);
}

function loopPrincipal3D() {
  distancia += velocidade * 0.00055;
  atualizarTelemetria(velocidade, distancia, pontos);
  motor3D.renderizar(velocidade, nitroAtivo);

  if (distancia >= 100) {
    cancelAnimationFrame(animacaoId);
    document.getElementById("pontuacao-final").textContent = pontos;
    trocarTela("tela-final");
    return;
  }

  animacaoId = requestAnimationFrame(loopPrincipal3D);
}

function iniciarCorrida() {
  cargaNitro = 0;
  pontos = 0;
  velocidade = 120;
  distancia = 0;
  indicePergunta = 0;
  nitroAtivo = false;

  trocarTela("tela-jogo");
  atualizarHudNitro(0);
  alternarEfeitoVisualNitro(false);

  if (!motor3D) {
    motor3D = new MotorPista3D("cena-3d-container");
  }

  carregarProximaPergunta();
  cancelAnimationFrame(animacaoId);
  animacaoId = requestAnimationFrame(loopPrincipal3D);
}

document.getElementById("btn-iniciar")?.addEventListener("click", iniciarCorrida);
document.getElementById("btn-reiniciar")?.addEventListener("click", iniciarCorrida);
document.getElementById("btn-usar-nitro")?.addEventListener("click", dispararNitro);

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    dispararNitro();
  }
});
