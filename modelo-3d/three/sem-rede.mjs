/**
 * Plugin do esbuild: o three SEM rede, para o cartucho do Console.
 *
 * O Console roda o cartucho com `connect-src 'none'` e o validador recusa o arquivo que contém
 * `fetch(`. No three r186 só dois módulos fazem rede:
 *
 *  - `FileLoader` (fetch): o GLTFLoader cria um, mas `GLTFLoader.parse(ArrayBuffer)` de um GLB
 *    nunca o chama. Aqui ele vira um carregador que só devolve erro, sem `fetch`.
 *  - `ImageBitmapLoader` (fetch): o GLTFLoader prefere ele para as texturas do GLB, e o fetch de
 *    `blob:` seria bloqueado pela CSP. Aqui ele vira um `TextureLoader`, que carrega por <img>
 *    (a CSP do Console libera `img-src data: blob:`).
 *
 * Para isso o `three` é lido dos FONTES (`three/src/Three.js`), módulo a módulo, e não do build
 * de um arquivo só. O tree-shaking continua: só entra o que `nomes.mjs` exporta.
 */
import path from 'node:path';

const STUB_FILE_LOADER = `
import { Loader } from './Loader.js';
// Cartucho do Console Pulsy: sem rede. Use os ativos embutidos (Ativos.bytes / Ativos.modelo).
class FileLoader extends Loader {
  constructor(manager) { super(manager); this.mimeType = ''; this.responseType = ''; }
  load(url, onLoad, onProgress, onError) {
    var erro = new Error('Cartucho sem rede: o ativo precisa estar embutido (' + String(url).slice(0, 48) + ')');
    if (onError) setTimeout(function () { onError(erro); }, 0);
    return undefined;
  }
  setResponseType(valor) { this.responseType = valor; return this; }
  setMimeType(valor) { this.mimeType = valor; return this; }
}
export { FileLoader };
`;

const STUB_IMAGE_BITMAP_LOADER = `
import { TextureLoader } from './TextureLoader.js';
// Cartucho do Console Pulsy: imagem por <img> (data:/blob:), nunca por fetch.
class ImageBitmapLoader extends TextureLoader {
  setOptions() { return this; }
}
export { ImageBitmapLoader };
`;

export function threeSemRede(pastaThree) {
  const src = path.join(pastaThree, 'src');
  const loaders = path.join(src, 'loaders');
  return {
    name: 'pulsy-three-sem-rede',
    setup(build) {
      build.onResolve({ filter: /^three$/ }, () => ({ path: path.join(src, 'Three.js') }));
      build.onLoad({ filter: /[\\/]three[\\/]src[\\/]loaders[\\/]FileLoader\.js$/ }, () => ({
        contents: STUB_FILE_LOADER, loader: 'js', resolveDir: loaders,
      }));
      build.onLoad({ filter: /[\\/]three[\\/]src[\\/]loaders[\\/]ImageBitmapLoader\.js$/ }, () => ({
        contents: STUB_IMAGE_BITMAP_LOADER, loader: 'js', resolveDir: loaders,
      }));
    },
  };
}
