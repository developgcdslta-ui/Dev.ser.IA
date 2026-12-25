// Ataque: a noite de chuva em que eles vêm até a base (plano 30 §9.4) e a horda geral (§4.5).
//
//   Ataque.estado   '' | 'aviso' | 'ativo'        Ataque.horda   '' | 'aviso' | 'ativa'        Ataque.capitulo
//
// Ataque: entre 22h e 6h, chovendo, com o jogador dentro de um terreno de 10 peças ou mais. Uma tentativa por noite;
// a primeira noite depois da primeira cama é de graça. Avisa 30 s antes (e acorda quem dorme), manda 3 ondas a cada
// 40 s e acaba quando todos caem, a chuva para, amanhece, ou o jogador morre ou vai embora. Sem ele nada acontece.
// Horda: vem com a chuva (60%, ou certa na tempestade) e com barulho demais em lugar perigoso. Aviso de 20 s, 3 levas
// de um lado só, e no mínimo 10 minutos entre duas.
// Quem anda, bate e morre é o 62-afogados: aqui só se decide quando, quantos e de onde. O teto de 40 é o dele.
var Ataque = (function () {
  var TEXTOS = {
    'pt-BR': { vem: 'Gritos lá fora. Eles vêm {de}', vem2: 'Gritos por todo lado. Vêm {de}', horda: 'Gritos ao longe. Vem uma horda {de}', fim: 'Acabou. Veja o que quebrou', sobra: 'Eles largaram coisa do lado de fora do terreno', foi: 'A horda se desfez', e: ' e ', de: ['do norte', 'do nordeste', 'do leste', 'do sudeste', 'do sul', 'do sudoeste', 'do oeste', 'do noroeste'] },
    en: { vem: 'Screams outside. They come {de}', vem2: 'Screams all around. They come {de}', horda: 'Screams far off. A horde is coming {de}', sobra: 'They left things outside the fence', fim: 'It is over. See what broke', foi: 'The horde broke up', e: ' and ', de: ['from the north', 'from the northeast', 'from the east', 'from the southeast', 'from the south', 'from the southwest', 'from the west', 'from the northwest'] },
    es: { vem: 'Gritos afuera. Vienen {de}', vem2: 'Gritos por todos lados. Vienen {de}', horda: 'Gritos a lo lejos. Viene una horda {de}', sobra: 'Dejaron cosas fuera del terreno', fim: 'Se acabó. Mira qué se rompió', foi: 'La horda se deshizo', e: ' y ', de: ['del norte', 'del noreste', 'del este', 'del sureste', 'del sur', 'del suroeste', 'del oeste', 'del noroeste'] },
  };
  var TX = TEXTOS[IDIOMA] || TEXTOS['pt-BR'];
  var PECAS_MIN = 10, AVISO = 30, ENTRE_ONDAS = 40, ONDAS = 3, MARGEM = 8, SAIU = 45, DURA_MAX = 360;
  var DIA_HORDA = 3;                                       // antes disso quem começa ainda não tem com que se defender
  var H_AVISO = 20, H_ENTRE = 14, H_DURA = 240, H_INTERVALO = 600, PRESSAO_MAX = 100;
  // por dificuldade: chance do ataque na chuva e na tempestade
  var CHANCE = { leve: [0.25, 0.5], normal: [0.5, 1], dura: [0.75, 1] };
  var PERIGOSA = [0, 0, 1, 1, 1, 1, 1];                    // zonas de perigo médio para cima (ordem de `Mundo.zona`)
  var CALADO = { passo: 1, motor: 1, gerador: 1, 'batida-na-base': 1, sirene: 1, trovao: 1, porta: 1, macarico: 1 };   // não somam na pressão

  // ataque
  var A = { estado: '', t: 0, lote: -1, onda: 0, total: 0, feitos: 0, lados: 0, rumos: [0, 0, 0], fora: 0, x: 0, z: 0, noite: -1, graca: -1, cama: false, hora: -1, mira: 0, medindo: -1, grito: 0 };
  // horda
  var H = { estado: '', t: 0, leva: 0, total: 0, rumo: 0, pausa: 0, seca: 0, longe: 0, x: 0, z: 0, chuva: false, em: -1, pressao: 0, pulso: 0 };
  var lento = 0, sorte = Sorte.de(71, 1, 1), notas = new Float32Array(16), baseLigada = null, forcaCap = 0;

  function temBase() { return typeof Base !== 'undefined' && !!Base && !!Base.lotes && typeof Base.pecas === 'function'; }
  function som(nome, v, x, z) { if (typeof Som !== 'undefined') Som.tocar(nome, v, x, z); }
  function dizer(texto, seg) { Hud.aviso(texto, seg); }
  function morto() { return typeof Sobrevivencia !== 'undefined' && !!Sobrevivencia.morto; }
  function dif() { return typeof Sobrevivencia !== 'undefined' && Sobrevivencia.dificuldade ? Sobrevivencia.dificuldade : null; }
  /** Sem a História, o capítulo anda com os dias: 2 nos três primeiros, 6 a partir do 13º. */
  function capitulo() { return forcaCap || (typeof Historia !== 'undefined' && Number.isFinite(Historia.capitulo) ? Historia.capitulo : Math.min(6, 2 + Math.floor((Clima.dia - 1) / 3))); }
  /** A noite tem o número do dia em que começou: 23h do dia 3 e 2h do dia 4 são a noite 3. */
  function noiteDe(hora, dia) { return hora < 6 ? dia - 1 : dia; }
  function chove() { return Clima.chuva > 0.1; }
  function contarPecas(l) { var P = Base.pecas(l); return P ? P.length : 0; }
  function foraDoLote(l) { var L = Base.lotes[l], p = Jogador.pos, dx, dz; if (!L) return 1e9; dx = Math.max(0, L.x0 - p.x, p.x - L.x1); dz = Math.max(0, L.z0 - p.z, p.z - L.z1); return Math.sqrt(dx * dx + dz * dz); }
  function tamanhoDe(cap, pecas) { var d = dif(); return Math.min(40, Math.round(Math.floor(8 + 2 * cap + Math.min(10, pecas / 40)) * (d && d.densidade ? d.densidade : 1))); }
  function ladoDe(rumo) { return TX.de[((Math.round((Math.PI - rumo) / (Math.PI / 4)) % 8) + 8) % 8]; }   // rumo 0 = +Z = sul

  function ligarBase() {
    if (!temBase() || baseLigada === Base) return;
    baseLigada = Base;
    if (typeof Base.aoMudar === 'function') Base.aoMudar(function (l, p, que) {
      if (que === 'por' && p && p.id === 'cama' && !A.cama) { A.cama = true; A.graca = noiteDe(Clima.hora, Clima.dia); }
    });
  }

  // ── de onde vêm ──────────────────────────────────────────────────────────────────────────
  // Uma volta de 16 rumos, um por quadro: o corpo anda 80 m em linha reta até o terreno e a nota é o quanto faltou.
  // Cerca de pasto, rio e quarteirão fechado dão nota ruim; a horda escolhe o lado por onde se chega.
  var sonda = { x: 0, y: 0, z: 0, raio: 0.35, altura: 1.8 };
  function medirRumo(k, x, z) {
    var a = k * Math.PI / 8, sx = x + Math.sin(a) * 78, sz = z + Math.cos(a) * 78, n, d = 1e9, dx, dz;
    if (Math.abs(sx) > 990 || Math.abs(sz) > 990 || Mundo.aguaEm(sx, sz) > Mundo.altura(sx, sz) + 0.3) { notas[k] = 200; return; }
    sonda.x = sx; sonda.z = sz; sonda.y = Mundo.altura(sx, sz);
    for (n = 0; n < 30; n++) {
      dx = x - sonda.x; dz = z - sonda.z; d = Math.sqrt(dx * dx + dz * dz); if (d < 22) break;
      Colisao.mover(sonda, dx / d * 2.4, dz / d * 2.4); sonda.y = Colisao.pisoEm(sonda.x, sonda.z, sonda.y + 0.9);
    }
    notas[k] = Math.max(0, d - 22);
  }
  function melhorRumo(menos) { // o melhor, longe dos `menos` já escolhidos; entre iguais, o acaso
    var melhor = 0, nota = 1e9, k, j, q, g;
    for (k = 0; k < 16; k++) {
      q = notas[k] + sorte() * 14;
      for (j = 0; j < menos; j++) { g = Math.abs(k * Math.PI / 8 - A.rumos[j]); g = Math.min(g, Math.PI * 2 - g); if (g < 1.1) q += 1000; else if (g < 1.6) q += 20; }
      if (q < nota) { nota = q; melhor = k; }
    }
    return melhor * Math.PI / 8;
  }

  // ── o ataque ─────────────────────────────────────────────────────────────────────────────
  function podeAtacar() {
    if (A.estado || secou() || H.estado === 'ativa' || morto() || !temBase() || capitulo() < 2 || !Clima.noite || !chove()) return -1;
    var p = Jogador.pos, l = Base.loteEm(p.x, p.z);
    return l >= 0 && contarPecas(l) >= PECAS_MIN ? l : -1;
  }
  /** Duas vezes por segundo: é hoje? A noite é sorteada uma vez; se sai, a hora fica marcada e espera o jogador. */
  function vigiar() {
    var noite, l, agoraH = Clima.dia * 24 + Clima.hora, c;
    if (A.hora >= 0 && (!Clima.noite || noiteDe(Clima.hora, Clima.dia) !== A.noite)) A.hora = -1;
    l = podeAtacar(); if (l < 0) return;
    noite = noiteDe(Clima.hora, Clima.dia);
    if (A.noite !== noite) {
      A.noite = noite; A.hora = -1;
      if (A.graca === noite) return;
      c = CHANCE[dif() && dif().nome] || CHANCE.normal;
      if (sorte() < c[Clima.estado === 'tempestade' ? 1 : 0]) A.hora = agoraH + 0.15 + sorte() * 0.9;
    }
    if (A.hora >= 0 && agoraH >= A.hora) comecar(l);
  }
  function comecar(l) {
    var L = Base.lotes[l];
    A.hora = -1; A.estado = 'aviso'; A.t = 0; A.lote = l; A.onda = 0; A.feitos = 0; A.fora = 0; A.medindo = 0; A.mira = 0; A.grito = 0; A.noite = noiteDe(Clima.hora, Clima.dia);
    A.x = (L.x0 + L.x1) / 2; A.z = (L.z0 + L.z1) / 2;
    A.total = tamanhoDe(capitulo(), contarPecas(l)); A.lados = capitulo() >= 6 ? 3 : capitulo() >= 4 ? 2 : 1;
    if (H.estado) { H.estado = ''; H.pausa = H_INTERVALO; }          // a horda que vinha vira o ataque
    if (typeof Estruturas !== 'undefined' && typeof Estruturas.acordar === 'function') Estruturas.acordar('ataque');
    som('trovao', 1);
  }
  function anunciar() { // meio segundo depois do trovão: já se sabe de que lado
    var j, s = '';
    for (j = 0; j < A.lados; j++) A.rumos[j] = melhorRumo(j);
    for (j = 0; j < A.lados; j++) s += (j ? (j === A.lados - 1 ? TX.e : ', ') : '') + ladoDe(A.rumos[j]);
    dizer((A.lados > 2 ? TX.vem2 : TX.vem).replace('{de}', s), 6);
    Eventos.emitir('horda', A.x, A.z, A.total, 'aviso');
    gritar(A.rumos[0]);
  }
  function gritar(rumo) { var p = Jogador.pos; som('horda-longe', 1, p.x + Math.sin(rumo) * 60, p.z + Math.cos(rumo) * 60); }
  function soltarOnda() {
    var n = Math.floor(A.total * (A.onda + 1) / ONDAS) - Math.floor(A.total * A.onda / ONDAS), j, q, feitos = 0, L = Base.lotes[A.lote], meio = Math.max(L.x1 - L.x0, L.z1 - L.z0) / 2;
    Afogados.abrirVagas(n);
    for (j = 0; j < A.lados; j++) { q = Math.floor(n * (j + 1) / A.lados) - Math.floor(n * j / A.lados); feitos += Afogados.levar(A.x, A.z, q, A.rumos[(j + A.onda) % A.lados], 62 + meio, capitulo(), 2); }
    A.feitos += feitos; A.onda++;
    if (A.onda === 1) { A.estado = 'ativo'; Eventos.emitir('horda', A.x, A.z, A.total, 'ativa'); } else gritar(A.rumos[(A.onda - 1) % A.lados]);
  }
  function andarAtaque(dt) {
    A.t += dt;
    if (A.medindo >= 0) { medirRumo(A.medindo, A.x, A.z); if (++A.medindo === 16) { A.medindo = -1; anunciar(); } }
    var longe = foraDoLote(A.lote);
    if (A.estado === 'aviso') { // o relógio só anda com ele no terreno; quem se afasta cancela a noite
      if (longe > MARGEM) { A.t -= dt; A.fora += dt; if (A.fora > 20 || longe > SAIU) { terminar(false); return; } } else A.fora = 0;
      A.grito += dt; if (A.grito > 11) { A.grito = 0; if (A.medindo < 0) gritar(A.rumos[Math.floor(sorte() * A.lados)]); }
      if (!Clima.noite || !chove()) { terminar(false); return; }
      if (A.t >= AVISO) { A.t = 0; soltarOnda(); }
      return;
    }
    if (A.onda < ONDAS && A.t >= A.onda * ENTRE_ONDAS) soltarOnda();
    A.mira -= dt;
    if (A.mira <= 0) { A.mira = 2; Afogados.rumarBando(2, Jogador.pos.x, Jogador.pos.z); }
    A.fora = longe > SAIU ? A.fora + dt : 0;
    if ((A.onda >= ONDAS && Afogados.contarBando(2) === 0) || A.fora > 6 || !Clima.noite || !chove() || A.t > DURA_MAX) terminar(true);
  }
  /** Quem aguentou as três ondas no terreno acha, de manhã, o que elas trouxeram: munição, pano, sucata e, mais tarde, remédio e peça. */
  function espolio() {
    var c = capitulo(), L = Base.lotes[A.lote], x = L.x0 - 2.5, z = (L.z0 + L.z1) / 2, k; if (typeof Saque === 'undefined' || !Saque.soltar) return;
    for (k = 0; k < 8 && !Colisao.livre(x, z, 0.4); k++) z += 1.5;
    [['municao-9mm', 14 + 4 * c], ['sucata', 5], ['pano', 4], ['prego', 30], [c >= 4 ? 'kit-medico' : 'atadura', c >= 4 ? 1 : 3], [c >= 5 ? 'municao-556' : 'polvora', c >= 5 ? 30 : 4]].forEach(function (q) { Saque.soltar(x, z, q[0], q[1], 0); });
    dizer(TX.sobra, 5); Eventos.emitir('espolio', x, z, 0, '');
  }
  function terminar(avisa) {
    var era = A.estado; if (!era) return;
    A.estado = ''; A.medindo = -1; H.pausa = H_INTERVALO; H.em = -1; H.pressao = 0;
    Afogados.dispersar(2, A.x, A.z);
    if (avisa && !morto()) { dizer(TX.fim, 4); if (era === 'ativo' && A.onda >= ONDAS && A.lote >= 0) espolio(); }
    Eventos.emitir('horda', A.x, A.z, A.feitos, 'fim');
  }

  // ── a horda geral ────────────────────────────────────────────────────────────────────────
  var TAMANHOS = null;
  function tamanhoDaHorda(cap) {
    if (!TAMANHOS) { var d = Dados.afogado('horda'); TAMANHOS = d && d.tamanho ? d.tamanho : [0, 0, 12, 16, 20, 26, 30]; }
    return Math.min(40, Math.round((TAMANHOS[Math.min(6, cap)] || 0) * (dif() && dif().densidade ? dif().densidade : 1)));
  }
  Eventos.ouvir('barulho', function (x, z, raio, origem) {
    if (!Number.isFinite(raio) || CALADO[origem] || H.pulso > 0.02) return;
    var dx = x - Jogador.pos.x, dz = z - Jogador.pos.z;
    if (H.estado === 'ativa' && dx * dx + dz * dz < 900) { H.x = x; H.z = z; if (raio >= 14) Afogados.ouviuBando(1); if (H.estado === 'ativa' && raio >= 30) Afogados.rumarBando(1, x, z); }
    if (dx * dx + dz * dz > 3600 || origem === 'isca' || origem === 'fogo') return;   // barulho dos outros não é culpa dele, e a isca existe para tirar gente dali, não para juntar horda
    H.pulso = 0.5; H.pressao = Math.min(160, H.pressao + raio / 10);
  });
  function secou() { return typeof Historia !== 'undefined' && !!Historia.secou; }      // depois do final das comportas
  function podeHorda() { return !secou() && !H.estado && !A.estado && H.pausa <= 0 && capitulo() >= 2 && !morto(); }
  /** À noite, dentro do terreno construído, quem decide é o ataque. */
  function naBase() { return temBase() && Clima.noite && Base.loteEm(Jogador.pos.x, Jogador.pos.z) >= 0 && contarPecas(Base.loteEm(Jogador.pos.x, Jogador.pos.z)) >= PECAS_MIN; }
  function vigiarHorda() {
    var ch = chove(), p = Jogador.pos;
    if (ch && !H.chuva) H.em = Clima.dia >= DIA_HORDA && sorte() < (Clima.estado === 'tempestade' ? 1 : 0.6) ? 15 + sorte() * 45 : -1;
    if (!ch) H.em = -1;
    H.chuva = ch;
    if (H.em >= 0 && (H.em -= 0.5) <= 0) { H.em = -1; if (podeHorda() && !naBase()) chamarHorda(); }
    if (H.pressao > PRESSAO_MAX) { if (podeHorda() && PERIGOSA[Mundo.zona(p.x, p.z)] && !naBase()) { H.pressao = 0; chamarHorda(); } }
  }
  function chamarHorda() {
    var n = tamanhoDaHorda(capitulo()); if (!n) return;
    H.estado = 'aviso'; H.t = 0; H.leva = 0; H.total = n; H.seca = 0; H.longe = 0; H.medindo = 0; H.x = Jogador.pos.x; H.z = Jogador.pos.z;
  }
  function andarHorda(dt) {
    H.t += dt;
    if (H.medindo >= 0) {
      medirRumo(H.medindo, H.x, H.z);
      if (++H.medindo === 16) { H.medindo = -1; H.rumo = melhorRumo(0); dizer(TX.horda.replace('{de}', ladoDe(H.rumo)), 5); gritar(H.rumo); Eventos.emitir('horda', H.x, H.z, H.total, 'aviso'); }
      return;
    }
    if (morto()) { fimDaHorda(false); return; }
    if (H.estado === 'aviso') { if (H.t < H_AVISO) return; H.t = 0; H.estado = 'ativa'; H.x = Jogador.pos.x; H.z = Jogador.pos.z; Afogados.ouviuBando(1); Eventos.emitir('horda', H.x, H.z, H.total, 'ativa'); }
    if (H.leva < 3 && H.t >= H.leva * H_ENTRE) {
      var n = Math.floor(H.total * (H.leva + 1) / 3) - Math.floor(H.total * H.leva / 3);
      Afogados.abrirVagas(n); Afogados.levar(H.x, H.z, n, H.rumo, 80 + sorte() * 20, capitulo(), 1); H.leva++;
    }
    H.seca = chove() || !H.daChuva ? 0 : H.seca + dt;
    if (chove()) H.daChuva = true;
    H.longe = Afogados.bandoLonge(1, Jogador.pos.x, Jogador.pos.z) > 125 ? H.longe + dt : 0;       // além de 130 m eles deixam de existir
    if ((H.leva >= 3 && Afogados.contarBando(1) === 0) || H.longe > 30 || (H.leva >= 3 && H.t > 75 && Afogados.semSinal(1) > 60) || H.seca > 60 || H.t > H_DURA) fimDaHorda(true);
  }
  function fimDaHorda(avisa) {
    H.estado = ''; H.pausa = H_INTERVALO; H.daChuva = false; H.medindo = -1; H.pressao = 0;
    Afogados.dispersar(1);
    if (avisa && !morto()) dizer(TX.foi, 3);
    Eventos.emitir('horda', H.x, H.z, H.total, 'fim');
  }

  // ── o passo ──────────────────────────────────────────────────────────────────────────────
  function atualizar(dt) {
    if (typeof Afogados === 'undefined' || typeof Clima === 'undefined') return;
    if (H.pausa > 0) H.pausa -= dt;
    if (H.pulso > 0) H.pulso -= dt;
    if (H.pressao > 0) H.pressao = Math.max(0, H.pressao - 3 * dt);
    if (A.estado) { if (morto()) terminar(false); else andarAtaque(dt); }
    if (H.estado) andarHorda(dt);
    Afogados.limitarAmbiente(A.estado ? 0 : H.estado ? Math.max(0, 40 - H.total) : undefined);
    lento -= dt; if (lento > 0) return;
    lento = 0.5; ligarBase();
    if (!A.estado) vigiar();
    vigiarHorda();
  }
  function zerar() {
    A.estado = ''; A.t = 0; A.lote = -1; A.onda = 0; A.noite = -1; A.graca = -1; A.cama = false; A.hora = -1; A.medindo = -1;
    H.estado = ''; H.pausa = 0; H.em = -1; H.chuva = false; H.pressao = 0; H.pulso = 0; H.daChuva = false; H.medindo = -1; lento = 0;
    sorte = Sorte.de(Mundo.semente, 71, Math.floor(agora()));      // o dia do ataque não se decora: carregar de novo sorteia de novo
    if (typeof Afogados !== 'undefined') Afogados.limitarAmbiente();
  }
  Sistemas.registrar({
    nome: 'ataque', ordem: 71,
    iniciar: ligarBase, novaPartida: zerar, atualizar: atualizar,
    // n: última noite sorteada · g: noite de graça · c: já teve cama · h: segundos até poder vir outra horda
    salvar: function () { return { n: A.noite, g: A.graca, c: A.cama ? 1 : 0, h: Math.ceil(A.estado || H.estado ? H_INTERVALO : Math.max(0, H.pausa)) }; },
    carregar: function (d) {
      zerar(); if (!d || typeof d !== 'object') return;
      A.noite = Number.isFinite(d.n) ? d.n : -1; A.graca = Number.isFinite(d.g) ? d.g : -1; A.cama = d.c === 1; H.pausa = Number.isFinite(d.h) ? limitar(d.h, 0, H_INTERVALO) : 0;
      H.chuva = true;                                             // a chuva em que se salvou já teve a sua vez
    },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.ataque = {
    estado: function () { return { estado: A.estado, t: A.t, onda: A.onda, total: A.total, feitos: A.feitos, lados: A.lados, rumos: A.rumos.slice(), noite: A.noite, graca: A.graca, cama: A.cama, hora: A.hora, horda: H.estado, hordaTotal: H.total, hordaT: H.t, leva: H.leva, rumoHorda: H.rumo, pressao: H.pressao, pausa: H.pausa, em: H.em, capitulo: capitulo() }; },
    comecar: comecar, terminar: terminar, chamarHorda: chamarHorda, tamanho: tamanhoDe, lado: ladoDe, zerar: zerar, notas: function () { return Array.from(notas); },
    medir: function (x, z) { for (var k = 0; k < 16; k++) medirRumo(k, x, z); return Array.from(notas); },
    capitulo: function (n) { forcaCap = n || 0; }, sorte: function (v) { sorte = Number.isFinite(v) ? function () { return v; } : Sorte.de(71, 1, 1); },
    pausa: function (s) { H.pausa = s; }, modulos: function () { return { Base: typeof Base !== 'undefined' ? Base : null, Estruturas: typeof Estruturas !== 'undefined' ? Estruturas : null }; },
  };
  return {
    get estado() { return A.estado; }, get horda() { return H.estado; }, get capitulo() { return capitulo(); },
    /** Quantos do ataque ou da horda ainda estão de pé. */
    get restam() { return Afogados.contarBando(A.estado ? 2 : 1); }, get onda() { return A.onda; },
  };
})();
