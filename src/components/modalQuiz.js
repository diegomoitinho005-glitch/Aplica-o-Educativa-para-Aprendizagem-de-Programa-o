export function renderizarPergunta(questao, aoResponder) {
  const titulo = document.getElementById("quiz-pergunta");
  const container = document.getElementById("quiz-alternativas");
  const feedback = document.getElementById("quiz-feedback");

  titulo.textContent = questao.enunciado;
  feedback.textContent = "";
  container.innerHTML = "";

  questao.alternativas.forEach((texto, indice) => {
    const btn = document.createElement("button");
    btn.textContent = texto;
    btn.onclick = () => aoResponder(indice);
    container.appendChild(btn);
  });
}

export function exibirFeedbackQuiz(acertou) {
  const feedback = document.getElementById("quiz-feedback");
  if (acertou) {
    feedback.textContent = "Resposta correta! +25% de Nitro!";
    feedback.style.color = "#00e676";
  } else {
    feedback.textContent = "Resposta incorreta! Velocidade reduzida.";
    feedback.style.color = "#ff5252";
  }
}
