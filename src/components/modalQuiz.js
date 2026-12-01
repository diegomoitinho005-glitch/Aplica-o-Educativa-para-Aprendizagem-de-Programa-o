export function renderizarPergunta(questao, numeroAtual, aoResponder) {
  const titulo = document.getElementById("quiz-pergunta");
  const container = document.getElementById("quiz-alternativas");
  const feedback = document.getElementById("quiz-feedback");
  const contador = document.getElementById("contador-questao");

  if (contador) contador.textContent = `Questão ${numeroAtual}`;
  titulo.textContent = questao.enunciado;
  feedback.textContent = "";
  container.innerHTML = "";

  const letras = ["A", "B", "C", "D"];
  questao.alternativas.forEach((texto, indice) => {
    const btn = document.createElement("button");
    btn.textContent = `${letras[indice]}) ${texto}`;
    btn.onclick = () => aoResponder(indice);
    container.appendChild(btn);
  });
}

export function exibirFeedbackQuiz(acertou) {
  const feedback = document.getElementById("quiz-feedback");
  if (acertou) {
    feedback.textContent = "✔ Código válido! +25% de pressão no Nitro e aceleração!";
    feedback.style.color = "#4ade80";
  } else {
    feedback.textContent = "✖ Erro de sintaxe! O motor perdeu rotação.";
    feedback.style.color = "#f87171";
  }
}
