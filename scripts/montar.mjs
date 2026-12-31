// Monta app.js e entrar.js (na raiz, que é o que o servidor entrega) a partir de src/.
// Uso: npm install && npm run montar
import * as esbuild from 'esbuild';
const comum = {
  bundle: true, target: 'es2020', charset: 'ascii', external: ['/vendor/*', '/video-mp4.js'],
  banner: { js: '/* ARQUIVO GERADO por "npm run montar". Não edite aqui: edite os arquivos em src/. */' },
};
await esbuild.build({ ...comum, entryPoints: ['src/app.js'], format: 'esm', outfile: 'app.js' });
await esbuild.build({ ...comum, entryPoints: ['src/video-mp4.js'], format: 'esm', minify: true, legalComments: 'inline', outfile: 'video-mp4.js' }); // inclui a biblioteca mediabunny (licença MPL-2.0)
await esbuild.build({ ...comum, entryPoints: ['src/entrar.js'], format: 'iife', outfile: 'entrar.js' });
console.log('app.js, video-mp4.js e entrar.js montados a partir de src/');
