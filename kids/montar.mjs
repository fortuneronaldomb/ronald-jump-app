// Monta kids/app.js a partir de kids/src/. Uso, na raiz do projeto: npm install && node kids/montar.mjs
import * as esbuild from 'esbuild';
import { fileURLToPath } from 'node:url';
const aqui = (p) => fileURLToPath(new URL(p, import.meta.url));
await esbuild.build({
  entryPoints: [aqui('src/jogo.js')], outfile: aqui('app.js'), bundle: true, format: 'esm', target: 'es2020',
  charset: 'ascii', external: ['/vendor/*'],
  banner: { js: '/* ARQUIVO GERADO por "node kids/montar.mjs". Não edite aqui: edite os arquivos em kids/src/. */' },
});
console.log('kids/app.js montado');
