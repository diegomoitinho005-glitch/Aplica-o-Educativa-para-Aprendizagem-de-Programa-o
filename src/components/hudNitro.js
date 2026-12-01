export function atualizarHudCompleto(estado) {
  const pctNitro = Math.max(0, Math.min(100, estado.nitro.carga));
  const barra = document.getElementById("barra-nitro-preenchimento");
  const texto = document.getElementById("texto-nitro");
  const botaoNitro = document.getElementById("btn-usar-nitro");
  const viewport = document.getElementById("area-pista");
  if (barra) barra.style.width = `${pctNitro}%`;
  if (texto) texto.textContent = `${pctNitro}%`;
  if (botaoNitro) botaoNitro.disabled = pctNitro < 100 || estado.nitro.ativo;
  if (viewport) viewport.classList.toggle("turbo-ativo", estado.nitro.ativo);
  const elPos = document.getElementById("placar-posicao");
  const elVel = document.getElementById("velocimetro");
  const elKm = document.getElementById("texto-km");
  const elDist = document.getElementById("barra-distancia");
  if (elPos) elPos.textContent = `${estado.posicaoAtual}º`;
  if (elVel) elVel.textContent = estado.jogador.velocidadeKmh;
  if (elKm) elKm.textContent = `${estado.quilometragem.kmPercorridos.toFixed(2)} / ${estado.quilometragem.kmTotal.toFixed(2)} km`;
  if (elDist) elDist.style.width = `${estado.quilometragem.porcentagemConcluida}%`;
  const btnItem = document.getElementById("btn-usar-item");
  const itemIcone = document.getElementById("item-icone");
  const itemNome = document.getElementById("item-nome");
  if (estado.itemAtual) {
    if (btnItem) btnItem.disabled = false;
    if (itemIcone) itemIcone.textContent = estado.itemAtual.icone;
    if (itemNome) itemNome.textContent = estado.itemAtual.nome;
  } else {
    if (btnItem) btnItem.disabled = true;
    if (itemIcone) itemIcone.textContent = "📦";
    if (itemNome) itemNome.textContent = "Vazio";
  }
  const overlay = document.getElementById("overlay-largada");
  if (overlay) {
    if (estado.contagemLargada !== null) {
      overlay.textContent = estado.contagemLargada;
      overlay.classList.add("visivel");
    } else {
      overlay.classList.remove("visivel");
    }
  }
}
