export const TIPOS_ITENS = {
    BANANA: {
        id: 'BANANA',
        nome: 'Casca de Banana',
        icone: '🍌',
        descricao: 'Deixa uma armadilha na pista atrás de você'
    },
    CASCO_VERDE: {
        id: 'CASCO_VERDE',
        nome: 'Casco Verde',
        icone: '🐢',
        descricao: 'Atinge o adversário que está na mesma faixa à frente'
    },
    CASCO_VERMELHO: {
        id: 'CASCO_VERMELHO',
        nome: 'Casco Vermelho',
        icone: '🔴',
        descricao: 'Teleguiado: atinge o adversário mais próximo à frente'
    },
    CASCO_AZUL: {
        id: 'CASCO_AZUL',
        nome: 'Casco Azul',
        icone: '🔵',
        descricao: 'Atinge diretamente o líder da corrida!'
    },
    RAIO: {
        id: 'RAIO',
        nome: 'Raio (Lightning)',
        icone: '⚡',
        descricao: 'Encolhe e deixa TODOS os adversários lentos por 3,5 segundos!'
    },
    ESCUDO: {
        id: 'ESCUDO',
        nome: 'Firewall (Escudo)',
        icone: '🛡️',
        descricao: 'Imunidade contra ataques e armadilhas por 5 segundos'
    },
    COGUMELO: {
        id: 'COGUMELO',
        nome: 'Cogumelo Turbo',
        icone: '🍄',
        descricao: 'Ativa o Nitro instantaneamente'
    }
};

export class InventarioItens {
    constructor() {
        this.itemAtual = null;
    }

    sortear(posicaoJogador = 1) {
        // Só sorteia se o slot estiver vazio (igual Mario Kart)
        if (this.itemAtual) return this.itemAtual;

        let pool = Object.keys(TIPOS_ITENS);

        // Balanceamento estilo Mario Kart: quem está em 1º não tira Casco Azul nem Raio
        if (posicaoJogador === 1) {
            pool = pool.filter(id => id !== 'CASCO_AZUL' && id !== 'RAIO');
        }

        const sorteado = pool[Math.floor(Math.random() * pool.length)];
        this.itemAtual = TIPOS_ITENS[sorteado];
        return this.itemAtual;
    }

    usar() {
        const item = this.itemAtual;
        this.itemAtual = null;
        return item;
    }

    limpar() {
        this.itemAtual = null;
    }
}
