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
  const viewport = document.getElementById("area-pista");
  if (viewport) viewport.classList.toggle("turbo-ativo", ativo);
}

export function atualizarTelemetria(velocidadeKmh, distanciaPct, pontos) {
  const elVel = document.getElementById("velocimetro");
  const elDist = document.getElementById("barra-distancia");
  const elPts = document.getElementById("placar-pontos");

  if (elVel) elVel.textContent = Math.round(velocidadeKmh);
  if (elDist) elDist.style.width = `${Math.min(100, distanciaPct)}%`;
  if (elPts) elPts.textContent = pontos;
}
