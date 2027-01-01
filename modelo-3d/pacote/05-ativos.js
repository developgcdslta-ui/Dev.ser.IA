// Ativos do CARTUCHO EM PACOTE: a mesma interface de src/05-ativos.js, lendo arquivos em vez de
// base64. O montador de pacote põe este no lugar daquele; o código do jogo não muda.
//
// fetch() aqui lê arquivo DO PACOTE, no aparelho: a internet continua bloqueada. Este arquivo não
// entra no cartucho de um HTML só, onde o validador recusa a palavra.
//
// Continua valendo a regra da memória: peça os ativos de cada lugar ao entrar nele e chame
// Ativos.descartar() nos que não voltam mais.
var Ativos = (function () {
  var cache = Object.create(null);
  var INDICE = window.PULSY_ATIVOS || {};

  function existe(nome) { return Object.prototype.hasOwnProperty.call(INDICE, nome); }

  /** Promise<ArrayBuffer> com os bytes do arquivo. */
  function bytes(nome) {
    if (!cache[nome]) {
      cache[nome] = existe(nome)
        ? fetch(nome).then(function (r) {
          if (!r.ok) throw new Error('ativo ' + nome + ': ' + r.status);
          return r.arrayBuffer();
        })
        : Promise.reject(new Error('ativo fora do pacote: ' + nome));
      // Uma leitura que falhou não fica guardada: a próxima tentativa lê de novo.
      cache[nome].catch(function () { delete cache[nome]; });
    }
    return cache[nome];
  }

  /** O endereço do próprio arquivo: serve em <img>, <audio> (com avanço) e TextureLoader. */
  function url(nome) {
    return existe(nome) ? Promise.resolve(nome) : Promise.reject(new Error('ativo fora do pacote: ' + nome));
  }

  function texto(nome) {
    return bytes(nome).then(function (buf) { return new TextDecoder('utf-8').decode(buf); });
  }

  function json(nome) {
    return texto(nome).then(function (s) { return JSON.parse(s); });
  }

  /** THREE.Texture de uma imagem (.webp/.png/.jpg). Na GPU ela ocupa 4 bytes por pixel. */
  function textura(nome, opcoes) {
    opcoes = opcoes || {};
    return url(nome).then(function (u) {
      return new Promise(function (resolve, reject) {
        new THREE.TextureLoader().load(u, function (tex) {
          tex.colorSpace = opcoes.cor === false ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace;
          if (opcoes.repetir) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; }
          if (opcoes.pixelado) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; }
          resolve(tex);
        }, undefined, function () { reject(new Error('textura inválida: ' + nome)); });
      });
    });
  }

  /** Modelo .glb (do Blender) → { scene, animations, ... } do GLTFLoader. */
  function modelo(nome) {
    return bytes(nome).then(function (buf) {
      return new Promise(function (resolve, reject) {
        new THREE.GLTFLoader().parse(buf, '', resolve, function (e) {
          reject(new Error('modelo inválido: ' + nome + ' (' + (e && e.message ? e.message : e) + ')'));
        });
      });
    });
  }

  /** Som curto decodificado num AudioBuffer. Música longa: new Audio() com Ativos.url(), sem decodificar tudo. */
  function som(nome, ctx) {
    return bytes(nome).then(function (buf) {
      return new Promise(function (resolve, reject) { ctx.decodeAudioData(buf.slice(0), resolve, reject); });
    });
  }

  /** Solta a memória. O arquivo continua no aparelho: pedir de novo lê de novo. */
  function descartar(nome) { delete cache[nome]; }

  function lista() { return Object.keys(INDICE); }

  return { bytes: bytes, url: url, texto: texto, json: json, textura: textura, modelo: modelo, som: som, descartar: descartar, lista: lista };
})();
