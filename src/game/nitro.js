export class SistemaNitro {
    constructor() {
        this.carga = 0; 
        this.ativo = false;
        this.multiplicador = 1.0;
        this.duracaoMs = 3000;
    }

    adicionarCarga(valor) {
        if (this.ativo) return this.carga;
        this.carga = Math.min(100, Math.max(0, this.carga + valor));
        return this.carga;
    }

    ativar(onInicio, onFim) {
        if (this.carga < 100 || this.ativo) return false;

        this.ativo = true;
        this.carga = 0;
        this.multiplicador = 1.85; 
        if (onInicio) onInicio();

        setTimeout(() => {
            this.ativo = false;
            this.multiplicador = 1.0;
            if (onFim) onFim();
        }, this.duracaoMs);

        return true;
    }
}
