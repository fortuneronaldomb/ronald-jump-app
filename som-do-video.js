// Entrega ao gravador (src/gravador.js) o som do app em pedaços, para entrar no vídeo do treino. Não usa microfone.
registerProcessor('som-do-video', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(4096); this.n = 0; }
  process(entradas) {
    const c = entradas[0], q = c && c[0] ? c[0].length : 128;
    for (let i = 0; i < q; i++) this.b[this.n + i] = c && c[0] ? (c[1] ? (c[0][i] + c[1][i]) / 2 : c[0][i]) : 0;
    this.n += q;
    if (this.n >= 4096) { this.port.postMessage(this.b, [this.b.buffer]); this.b = new Float32Array(4096); this.n = 0; }
    return true;
  }
});
