import { processarAcertoQuiz, processarErroQuiz } from './corrida.js';

export const QUESTOES_POR_VOLTA = 5;

export const VOLTAS_INFO = {
  1: "Volta 1 — Aquecimento (POO e Lógica)",
  2: "Volta 2 — Ritmo Forte (Banco de Dados e SQL)",
  3: "Volta 3 — Reta Final (Web, APIs e Engenharia de Software)"
};

export const BANCO_PERGUNTAS = [
  // ==================== VOLTA 1 — AQUECIMENTO (POO E LÓGICA) ====================
  {
    id: 1,
    volta: 1,
    tema: "POO e Lógica",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "O que é um objeto na Programação Orientada a Objetos?",
    alternativas: [
      "Um arquivo de configuração do sistema",
      "Uma instância concreta criada a partir de uma classe",
      "Um tipo de banco de dados relacional",
      "Um comando para encerrar um laço"
    ],
    correta: 1,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "Um objeto é uma instância concreta criada a partir do molde definido por uma classe."
  },
  {
    id: 2,
    volta: 1,
    tema: "POO e Lógica",
    dificuldade: "dificil",
    tempoSegundos: 30,
    enunciado: "Qual a diferença entre sobrecarga (overload) e sobrescrita (override)?",
    alternativas: [
      "Sobrecarga usa interfaces; sobrescrita usa ponteiros",
      "Sobrecarga ocorre em tempo de execução; sobrescrita em compilação",
      "Sobrecarga tem mesmo nome e parâmetros diferentes na mesma classe; sobrescrita redefine método herdado na subclasse",
      "Não há diferença, são nomes iguais para o mesmo conceito"
    ],
    correta: 2,
    efeitoAcerto: { tipo: "turbo_duplo", nitroCarga: 70, descricao: "turbo duplo" },
    efeitoErro: { reducaoVelocidadePct: 20, duracaoSegundos: 3, descricao: "-20% velocidade por 3s" },
    explicacao: "Overload varia a assinatura na mesma classe; override substitui o comportamento de um método herdado."
  },
  {
    id: 3,
    volta: 1,
    tema: "POO e Lógica",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "Qual modificador restringe o acesso de um atributo ou método apenas à própria classe?",
    alternativas: ["public", "protected", "static", "private"],
    correta: 3,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "O modificador private garante encapsulamento restrito à própria classe."
  },
  {
    id: 4,
    volta: 1,
    tema: "POO e Lógica",
    dificuldade: "dificil",
    tempoSegundos: 30,
    enunciado: "Qual relação costuma ser representada pela composição em POO?",
    alternativas: [
      "Relação \"é um\" (especialização)",
      "Relação \"tem um\" (um objeto compõe ou é parte de outro)",
      "Relação \"faz parte de um pacote externo\"",
      "Relação \"substitui o compilador\""
    ],
    correta: 1,
    efeitoAcerto: { tipo: "turbo_duplo", nitroCarga: 70, descricao: "turbo duplo" },
    efeitoErro: { reducaoVelocidadePct: 20, duracaoSegundos: 3, descricao: "-20% velocidade por 3s" },
    explicacao: "Composição modela a relação 'tem um' (todo-parte), diferente da herança ('é um')."
  },
  {
    id: 5,
    volta: 1,
    tema: "POO e Lógica",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "Qual laço garante executar o bloco ao menos uma vez antes de testar a condição?",
    alternativas: ["while", "for", "do-while", "switch"],
    correta: 2,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "O do-while avalia a condição apenas ao final da primeira execução do bloco."
  },

  // ==================== VOLTA 2 — RITMO FORTE (BANCO DE DADOS E SQL) ====================
  {
    id: 6,
    volta: 2,
    tema: "Banco de Dados e SQL",
    dificuldade: "dificil",
    tempoSegundos: 30,
    enunciado: "No SQL, quando você usa HAVING em vez de WHERE?",
    alternativas: [
      "Para ordenar linhas em ordem decrescente",
      "Para filtrar grupos após o GROUP BY, geralmente com funções agregadas",
      "Para criar chaves estrangeiras entre tabelas",
      "Para apagar uma tabela inteira do banco"
    ],
    correta: 1,
    efeitoAcerto: { tipo: "turbo_duplo", nitroCarga: 70, descricao: "turbo duplo" },
    efeitoErro: { reducaoVelocidadePct: 20, duracaoSegundos: 3, descricao: "-20% velocidade por 3s" },
    explicacao: "WHERE filtra linhas antes do agrupamento; HAVING filtra grupos já agregados pelo GROUP BY."
  },
  {
    id: 7,
    volta: 2,
    tema: "Banco de Dados e SQL",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "Qual restrição identifica cada linha unicamente e não aceita NULL?",
    alternativas: ["FOREIGN KEY", "PRIMARY KEY", "DEFAULT", "CHECK"],
    correta: 1,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "PRIMARY KEY exige valores únicos e não nulos (UNIQUE + NOT NULL)."
  },
  {
    id: 8,
    volta: 2,
    tema: "Banco de Dados e SQL",
    dificuldade: "dificil",
    tempoSegundos: 30,
    enunciado: "O que o LEFT JOIN retorna em relação ao INNER JOIN?",
    alternativas: [
      "Apenas linhas sem correspondência em nenhuma tabela",
      "Somente linhas com chaves iguais nas duas tabelas",
      "Todos os registros da tabela à esquerda e os correspondentes da direita (com NULL quando não houver par)",
      "Apenas a contagem total de registros"
    ],
    correta: 2,
    efeitoAcerto: { tipo: "turbo_duplo", nitroCarga: 70, descricao: "turbo duplo" },
    efeitoErro: { reducaoVelocidadePct: 20, duracaoSegundos: 3, descricao: "-20% velocidade por 3s" },
    explicacao: "LEFT JOIN preserva todos os registros da tabela da esquerda, preenchendo com NULL à direita sem correspondência."
  },
  {
    id: 9,
    volta: 2,
    tema: "Banco de Dados e SQL",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "Qual comando SQL remove registros específicos de uma tabela sem apagar a tabela?",
    alternativas: ["DROP", "TRUNCATE", "DELETE", "ALTER"],
    correta: 2,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "DELETE (com WHERE) remove linhas específicas mantendo a estrutura da tabela intacta."
  },
  {
    id: 10,
    volta: 2,
    tema: "Banco de Dados e SQL",
    dificuldade: "dificil",
    tempoSegundos: 30,
    enunciado: "O que é eliminado na Terceira Forma Normal (3FN)?",
    alternativas: [
      "Chaves primárias compostas",
      "Dependências transitivas entre atributos não-chave",
      "Relacionamentos 1:N",
      "Índices de busca"
    ],
    correta: 1,
    efeitoAcerto: { tipo: "turbo_duplo", nitroCarga: 70, descricao: "turbo duplo" },
    efeitoErro: { reducaoVelocidadePct: 20, duracaoSegundos: 3, descricao: "-20% velocidade por 3s" },
    explicacao: "Na 3FN, nenhum atributo não-chave pode depender de outro atributo não-chave (dependência transitiva)."
  },

  // ==================== VOLTA 3 — RETA FINAL (WEB, APIS E ENG. DE SOFTWARE) ====================
  {
    id: 11,
    volta: 3,
    tema: "Web, APIs e Engenharia de Software",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "Qual método HTTP é padrão para buscar/ler dados de um servidor?",
    alternativas: ["POST", "DELETE", "GET", "PUT"],
    correta: 2,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "GET solicita a representação de um recurso sem alterar o estado no servidor."
  },
  {
    id: 12,
    volta: 3,
    tema: "Web, APIs e Engenharia de Software",
    dificuldade: "dificil",
    tempoSegundos: 30,
    enunciado: "Qual a diferença principal entre PUT e PATCH em APIs REST?",
    alternativas: [
      "PUT lê dados; PATCH apaga dados",
      "PUT substitui/atualiza o recurso inteiro; PATCH faz atualização parcial",
      "PATCH só funciona com XML; PUT só com HTML",
      "PUT não aceita corpo na requisição"
    ],
    correta: 1,
    efeitoAcerto: { tipo: "turbo_maximo", nitroCarga: 100, descricao: "turbo máximo" },
    efeitoErro: { reducaoVelocidadePct: 20, duracaoSegundos: 3, descricao: "-20% velocidade por 3s" },
    explicacao: "PUT envia a representação completa do recurso; PATCH altera apenas os campos enviados."
  },
  {
    id: 13,
    volta: 3,
    tema: "Web, APIs e Engenharia de Software",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "Qual tecnologia define a estrutura e semântica de uma página web?",
    alternativas: ["CSS", "HTML", "SQL", "JSON"],
    correta: 1,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "HTML (HyperText Markup Language) estrutura o conteúdo e a semântica da página."
  },
  {
    id: 14,
    volta: 3,
    tema: "Web, APIs e Engenharia de Software",
    dificuldade: "dificil",
    tempoSegundos: 30,
    enunciado: "Qual exemplo corresponde a um requisito não funcional?",
    alternativas: [
      "Permitir login com e-mail e senha",
      "Cadastrar uma nova ocorrência no sistema",
      "Tempo de resposta menor que 2 segundos com 500 usuários simultâneos",
      "Exportar relatório em PDF"
    ],
    correta: 2,
    efeitoAcerto: { tipo: "turbo_maximo", nitroCarga: 100, descricao: "turbo máximo" },
    efeitoErro: { reducaoVelocidadePct: 20, duracaoSegundos: 3, descricao: "-20% velocidade por 3s" },
    explicacao: "Desempenho e tempo de resposta são atributos de qualidade (requisitos não funcionais)."
  },
  {
    id: 15,
    volta: 3,
    tema: "Web, APIs e Engenharia de Software",
    dificuldade: "facil",
    tempoSegundos: 20,
    enunciado: "Qual formato leve de chave-valor é o mais comum em APIs REST?",
    alternativas: ["BMP", "JSON", "DOC", "MP3"],
    correta: 1,
    efeitoAcerto: { tipo: "nitro_simples", nitroCarga: 35, descricao: "+1 nitro" },
    efeitoErro: { reducaoVelocidadePct: 10, duracaoSegundos: 2, descricao: "-10% velocidade por 2s" },
    explicacao: "JSON (JavaScript Object Notation) é o padrão leve e legível mais utilizado em APIs REST."
  }
];

export class MotorQuiz {
  constructor(perguntas = BANCO_PERGUNTAS) {
    this.perguntas = [...perguntas];
    this.reiniciar();
  }

  reiniciar() {
    this.indiceGeral = 0;
    this.questaoAtual = null;
    this.bloqueado = false;
    this.acertos = 0;
    this.erros = 0;
    this.timestampInicioQuestao = null;
  }

  proximaQuestao() {
    if (this.perguntas.length === 0) return null;

    // Percorre sequencialmente as 15 questões (Volta 1 -> Volta 2 -> Volta 3)
    const questao = this.perguntas[this.indiceGeral % this.perguntas.length];
    const numeroGeral = this.indiceGeral + 1;
    const numeroNaVolta = (this.indiceGeral % QUESTOES_POR_VOLTA) + 1;

    this.indiceGeral++;
    this.questaoAtual = questao;
    this.bloqueado = false;
    this.timestampInicioQuestao = Date.now();

    return {
      ...questao,
      tituloVolta: VOLTAS_INFO[questao.volta] || `Volta ${questao.volta}`,
      numeroGeral,
      numeroNaVolta,
      totalNaVolta: QUESTOES_POR_VOLTA
    };
  }

  tempoEsgotado() {
    if (!this.questaoAtual || !this.timestampInicioQuestao) return false;
    const decorridoSegundos = (Date.now() - this.timestampInicioQuestao) / 1000;
    return decorridoSegundos > this.questaoAtual.tempoSegundos;
  }

  validarResposta(indiceEscolhido) {
    if (this.bloqueado || !this.questaoAtual) return null;
    this.bloqueado = true;

    const expirou = this.tempoEsgotado();
    const acertou = !expirou && indiceEscolhido === this.questaoAtual.correta;

    if (acertou) {
      this.acertos++;
      const itemGanho = processarAcertoQuiz(this.questaoAtual.efeitoAcerto.nitroCarga);

      return {
        acertou: true,
        tempoEsgotado: false,
        efeito: this.questaoAtual.efeitoAcerto,
        itemGanho,
        explicacao: this.questaoAtual.explicacao,
        fimDaVolta: this.indiceGeral % QUESTOES_POR_VOLTA === 0,
        quizConcluido: this.indiceGeral >= this.perguntas.length
      };
    } else {
      this.erros++;
      processarErroQuiz();

      return {
        acertou: false,
        tempoEsgotado: expirou,
        correta: this.questaoAtual.correta,
        efeito: this.questaoAtual.efeitoErro,
        explicacao: this.questaoAtual.explicacao,
        fimDaVolta: this.indiceGeral % QUESTOES_POR_VOLTA === 0,
        quizConcluido: this.indiceGeral >= this.perguntas.length
      };
    }
  }
}

// Instância padrão pronta para importação direta
const instanciaQuiz = new MotorQuiz();

export function reiniciarQuiz() {
  instanciaQuiz.reiniciar();
}

export function obterProximaPergunta() {
  const questao = instanciaQuiz.proximaQuestao();
  if (!questao) return null;
  return {
    questao,
    volta: questao.volta,
    tituloVolta: questao.tituloVolta,
    numeroNaVolta: questao.numeroNaVolta,
    totalNaVolta: questao.totalNaVolta
  };
}

export function validarRespostaQuiz(indiceEscolhido) {
  return instanciaQuiz.validarResposta(indiceEscolhido);
}