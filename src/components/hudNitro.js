export function atualizarHudNitro(porcentagem) {
  const valor = Math.max(0, Math.min(100, porcentagem));
  const barra = document.getElementById("barra-nitro-preenchimento");
  const texto = document.getElementById("texto-nitro");
  const botao = document.getElementById("btn-usar-nitro");

  if (barra) barra.style.width = `${valor}%`;
  if (texto) texto.textContent = `${valor}%`;
  if (botao) botao.disabled = valor < 100;
}

export function alternarEfeitoVisualNitro(ativo) {
  const carro = document.getElementById("carro-jogador");
  const pista = document.getElementById("area-pista");
  if (carro) carro.classList.toggle("nitro-ativo", ativo);
  if (pista) pista.classList.toggle("modo-turbo", ativo);
}

export function atualizarTelemetria(velocidadeKmh, distanciaPct, pontos) {
  const elVel = document.getElementById("velocimetro");
  const elDist = document.getElementById("barra-distancia");
  const elPts = document.getElementById("placar-pontos");
  const carro = document.getElementById("carro-jogador");

  if (elVel) elVel.textContent = Math.round(velocidadeKmh);
  if (elDist) elDist.style.width = `${Math.min(100, distanciaPct)}%`;
  if (elPts) elPts.textContent = pontos;

  if (carro) {
    const deslocamentoMax = 620;
    const posEsquerda = 30 + (Math.min(100, distanciaPct) / 100) * deslocamentoMax;
    carro.style.left = `${posEsquerda}px`;
  }
}
