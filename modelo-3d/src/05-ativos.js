// Ativos embutidos: cada arquivo de ativos/ virou um <script type="application/octet-stream"
// data-ativo="caminho"> em base64 (o navegador não executa esse tipo). Nada vem da rede.
//
// Tudo é PREGUIÇOSO: um ativo só é decodificado quando o jogo pede. Num jogo grande, peça os
// ativos de cada fase ao entrar nela e chame Ativos.descartar() nos que não voltam mais: a
// memória do celular é o segundo teto, depois dos 6 MB (veja docs/08-jogo-grande.md).
var Ativos = (function () {
  var cache = Object.create(null);

  function elemento(nome) {
    var lista = document.querySelectorAll('script[data-ativo]');
    for (var i = 0; i < lista.length; i++) if (lista[i].getAttribute('data-ativo') === nome) return lista[i];
    return null;
  }

  function deBase64(texto) {
    var bin = atob(texto);
    var n = bin.length;
    var u8 = new Uint8Array(n);
    for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }

  // gzip sem rede: Blob → DecompressionStream → Response (Response aqui é só um leitor de fluxo;
  // não há requisição nenhuma, então a CSP connect-src 'none' não se aplica).
  function descompactar(u8) {
    if (typeof DecompressionStream !== 'function') {
      return Promise.reject(new Error('Este WebView não descompacta ativos (falta DecompressionStream). Atualize o Android System WebView.'));
    }
    var fluxo = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(fluxo).arrayBuffer();
  }

  /** Promise<ArrayBuffer> com os bytes originais do arquivo. */
  function bytes(nome) {
    if (!cache[nome]) {
      cache[nome] = new Promise(function (resolve) {
        var el = elemento(nome);
        if (!el) throw new Error('ativo não embutido: ' + nome);
        var u8 = deBase64(el.textContent.replace(/\s+/g, ''));
        resolve(el.getAttribute('data-gz') === '1' ? descompactar(u8) : u8.buffer);
      });
    }
    return cache[nome];
  }

  function tipo(nome) {
    var el = elemento(nome);
    return el ? el.getAttribute('data-tipo') || 'application/octet-stream' : 'application/octet-stream';
  }

  /** URL blob: para <img>, <audio> ou TextureLoader (a CSP libera img-src/media-src blob:). */
  function url(nome) {
    return bytes(nome).then(function (buf) { return URL.createObjectURL(new Blob([buf], { type: tipo(nome) })); });
  }

  function texto(nome) {
    return bytes(nome).then(function (buf) { return new TextDecoder('utf-8').decode(buf); });
  }

  function json(nome) {
    return texto(nome).then(function (s) { return JSON.parse(s); });
  }

  /** THREE.Texture de uma imagem embutida (.webp/.png/.jpg). */
  function textura(nome, opcoes) {
    opcoes = opcoes || {};
    return url(nome).then(function (u) {
      return new Promise(function (resolve, reject) {
        new THREE.TextureLoader().load(u, function (tex) {
          URL.revokeObjectURL(u);
          tex.colorSpace = opcoes.cor === false ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace;
          if (opcoes.repetir) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; }
          if (opcoes.pixelado) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; }
          resolve(tex);
        }, undefined, function () { URL.revokeObjectURL(u); reject(new Error('textura inválida: ' + nome)); });
      });
    });
  }

  /** Modelo .glb (do Blender) → { scene, animations, ... } do GLTFLoader. Sem Draco/KTX2/Meshopt. */
  function modelo(nome) {
    return bytes(nome).then(function (buf) {
      return new Promise(function (resolve, reject) {
        new THREE.GLTFLoader().parse(buf, '', resolve, function (e) {
          reject(new Error('modelo inválido: ' + nome + ' (' + (e && e.message ? e.message : e) + ')'));
        });
      });
    });
  }

  /** Som curto (.ogg/.mp3) decodificado num AudioBuffer. Música longa pesa: prefira gerar no código. */
  function som(nome, ctx) {
    return bytes(nome).then(function (buf) {
      return new Promise(function (resolve, reject) { ctx.decodeAudioData(buf.slice(0), resolve, reject); });
    });
  }

  /** Esquece um ativo já usado (a memória volta quando nada mais aponta para ele). */
  function descartar(nome) {
    delete cache[nome];
    var el = elemento(nome);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function lista() {
    var nomes = [];
    var els = document.querySelectorAll('script[data-ativo]');
    for (var i = 0; i < els.length; i++) nomes.push(els[i].getAttribute('data-ativo'));
    return nomes;
  }

  return { bytes: bytes, url: url, texto: texto, json: json, textura: textura, modelo: modelo, som: som, descartar: descartar, lista: lista };
})();
