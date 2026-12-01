import { atualizarHudNitro, alternarEfeitoVisualNitro } from "./hudNitro.js";
import { renderizarPergunta, exibirFeedbackQuiz } from "./modalQuiz.js";

let cargaNitro = 0;
let pontos = 0;

function trocarTela(idTela) {
  document.querySelectorAll(".tela").forEach((t) => t.classList.remove("ativa"));
  document.getElementById(idTela)?.classList.add("ativa");
}

document.getElementById("btn-iniciar")?.addEventListener("click", () => {
  trocarTela("tela-jogo");
  atualizarHudNitro(cargaNitro);

  renderizarPergunta(
    {
      enunciado: "Qual palavra-chave declara uma constante em JavaScript?",
      alternativas: ["var", "let", "const", "static"],
      correta: 2
    },
    (indiceEscolhido) => {
      const acertou = indiceEscolhido === 2;
      exibirFeedbackQuiz(acertou);

      if (acertou) {
        cargaNitro = Math.min(100, cargaNitro + 25);
        pontos += 100;
        document.getElementById("placar-pontos").textContent = pontos;
        atualizarHudNitro(cargaNitro);
      }
    }
  );
});

document.getElementById("btn-usar-nitro")?.addEventListener("click", () => {
  if (cargaNitro >= 100) {
    cargaNitro = 0;
    atualizarHudNitro(0);
    alternarEfeitoVisualNitro(true);
    setTimeout(() => alternarEfeitoVisualNitro(false), 3000);
  }
});

document.getElementById("btn-reiniciar")?.addEventListener("click", () => {
  cargaNitro = 0;
  pontos = 0;
  trocarTela("tela-menu");
});
