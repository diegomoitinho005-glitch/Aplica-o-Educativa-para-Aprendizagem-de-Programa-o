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
  if (!carro) return;
  carro.classList.toggle("nitro-ativo", ativo);
}
