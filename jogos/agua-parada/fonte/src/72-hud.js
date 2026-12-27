// HUD: barras, bússola, retículo, arma, barulho, dano, avisos, objetivo. DOM leve: por quadro só mudam
// transform e opacity (não refazem o layout); texto só é escrito quando muda, a cada 250 ms.
// Posições: plano/40-controles-e-telas.md §3.1 (tela cheia), no CSS da casca, vezes --k (altura / 411).
var Hud = (function () {
  var GRAUS = 180 / Math.PI, FITA_GRAUS = 120;
  var H = { ligado: false, e: null };
  var arma = { id: '', nome: '', corpo: true, pente: 0, tamanho: 0, reserva: 0, recarregando: 0, dispersao: 0, mirando: false, sobreAlvo: undefined, carga: 0 };
  var visto = Object.create(null);   // o que já está escrito na tela: só se toca no DOM se mudou
  var lento = 0, tempo = 0, altura = window.innerHeight;
  var filaAvisos = [], avisoAte = 0, regiaoAte = 0, objetivoAte = 0, paradoHa = 0, regiaoVista = -1;
  var barulho = 0, abre = 0, abreAlvo = 0, rumoVisto = 1e9, pxGrau = 1.8, meiaFita = 110;
  var danos = [{ ate: 0, rumo: 0, visto: 1e9, el: null }, { ate: 0, rumo: 0, visto: 1e9, el: null }, { ate: 0, rumo: 0, visto: 1e9, el: null }], proxDano = 0;
  var marca = 0, abateAte = 0, avisouMal = false, avisouFolego = -99, sobreAlvo = false;
  var oMira = new THREE.Vector3(), dMira = new THREE.Vector3();
  var saidaAlvo = { id: 0, dist: 0, parte: '', x: 0, y: 0, z: 0 }, saidaParede = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 };
  var alvo = { ligado: false, x: 0, z: 0, texto: '' };
  var pegos = [], filaPegos = [], PEGO_DURA = 3.2, pegoEm = true;   // linhas "+3 atadura": { el, id, n, ate, lugar }; as que não cabem esperam na fila
  var importa = { fome: 0, sede: 0 }, ESTADOS = ['sangramento', 'enjoo', 'fratura', 'peso'], temAtadura = false, avisouSangue = false;

  function escrever(chave, el, texto) { if (visto[chave] !== texto) { visto[chave] = texto; el.textContent = texto; } }
  function classe(chave, el, nome, sim) { sim = !!sim; if (visto[chave] !== sim) { visto[chave] = sim; el.classList.toggle(nome, sim); } }
  function estilo(chave, el, prop, v) { if (visto[chave] !== v) { visto[chave] = v; el.style[prop] = v; } }

  function achar() {
    if (H.e) return H.e;
    var e = H.e = {}, i, h;
    ['hud', 'barra-vida', 'barra-folego', 'barra-sede', 'barra-fome', 'fita', 'marca-objetivo', 'relogio', 'relogio-texto', 'objetivo', 'objetivo-texto', 'aviso', 'regiao', 'regiao-placa',
      'mira', 'acerto', 'barulho', 'carga', 'vinheta', 'golpe', 'silencio', 'estados', 'ocupado', 'pegos', 'marca-mochila'].forEach(function (n) { e[n] = $(n); });
    ['vida', 'folego', 'sede', 'fome'].forEach(function (n) { e[n + '-n'] = e['barra-' + n].querySelector('b'); e[n + '-i'] = e['barra-' + n].querySelector('i'); });
    e.tracos = e.mira.querySelectorAll('.traco');
    e.degraus = e.barulho.querySelectorAll('i');
    var arcos = $('danos').querySelectorAll('svg');
    for (i = 0; i < 3; i++) danos[i].el = arcos[i];
    e.anel = $('toque').querySelector('.botao.rec .anel circle');
    e.agachar = $('toque').querySelector('.botao.b');
    h = '';
    [['sangramento', 'ferida'], ['enjoo', 'enjoo'], ['fratura', 'perna'], ['peso', 'mochila']].forEach(function (s) { h += '<span>' + Telas.icone(s[1]) + Telas.escapar(t('estados')[s[0]]) + '</span>'; });
    e.estados.innerHTML = h; e.chips = e.estados.children;
    e.volta = e.ocupado.querySelectorAll('circle')[1]; e.dentro = e.ocupado.querySelector('.dentro'); e.fazendo = e.ocupado.querySelector('b');
    for (i = 0; i < 4; i++) { var linha = document.createElement('div'); linha.innerHTML = '<svg class="it" aria-hidden="true"><use/></svg><b></b><span></span>'; e.pegos.appendChild(linha); pegos.push({ el: linha, use: linha.querySelector('use'), q: linha.querySelector('b'), nome: linha.querySelector('span'), id: '', n: 0, ate: 0, lugar: 0 }); }
    e.enfaixar = $('toque').querySelector('[data-acao="enfaixar"]');
    if (e.enfaixar) {
      e.enfaixar.querySelector('span').textContent = t('enfaixar'); e.enfaixar.setAttribute('aria-label', t('enfaixar'));
      e.enfaixar.addEventListener('pointerdown', protegido(function (ev) { ev.preventDefault(); ev.stopPropagation(); e.enfaixar.classList.add('apertado'); if (Jogo.estado === 'jogando' && socorro.id) { if (Inventario.usar(socorro.id) === 'feito') Som.tocar('curativo', 0.7); lento = 0; } }, 'enfaixar'));
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { e.enfaixar.addEventListener(n, protegido(function (ev) { ev.stopPropagation(); e.enfaixar.classList.remove('apertado'); }, 'enfaixar')); });
    }
    var bm = $('toque').querySelector('.t-mapa'); // tocar na bússola abre o mapa
    if (bm) { bm.setAttribute('aria-label', t('mapa')); bm.addEventListener('pointerdown', protegido(function (ev) { ev.preventDefault(); ev.stopPropagation(); }, 'mapa')); bm.addEventListener('pointerup', protegido(function (ev) { ev.stopPropagation(); if (Jogo.estado === 'jogando') Mapa.abrir(); }, 'mapa')); }
    // a fita da bússola: de -180° a 540°, para nunca faltar rosa dos ventos na borda
    var nomes = t('norte');
    h = '';
    for (var g = -180; g <= 540; g += 15) {
      var q = ((g % 360) + 360) % 360, nome = q % 45 === 0 ? nomes[q / 45] : '';
      h += '<span class="' + (q % 90 === 0 ? 'ponto' : nome ? 'meio' : 'risco') + '" style="left:calc(' + (g + 180) + ' * var(--g))">' + nome + '</span>';
    }
    e.fita.innerHTML = h;
    return e;
  }

  /** Relê as medidas que dependem da tela. Só ao mostrar, no resize e ao trocar de modo: nunca durante o jogo. */
  function medir() {
    var e = achar();
    altura = window.innerHeight;
    e.hud.style.setProperty('--k', String(limitar(altura / 411, 0.85, 1.3)));
    var largura = e.fita.parentNode.clientWidth;
    if (largura > 0) { pxGrau = largura / FITA_GRAUS; meiaFita = largura / 2; }
    e.fita.style.setProperty('--g', pxGrau.toFixed(3) + 'px');
    rumoVisto = 1e9;
  }
  window.addEventListener('resize', protegido(function () { if (H.ligado) medir(); }, 'hud'));

  function mostrar(sim) {
    H.ligado = !!sim;
    achar().hud.style.display = sim ? 'block' : 'none';
    if (sim) medir();
  }

  // ── avisos, região e objetivo ───────────────────────────────────────────────────────────────
  /** Aviso curto, um por vez, em fila de até 3. Repetido não entra duas vezes. */
  function aviso(texto, segundos, urgente) {
    var s = String(texto || '');
    if (urgente && s && H.ligado) { filaAvisos.length = 0; achar(); escrever('aviso', H.e.aviso, s); avisoAte = tempo + (segundos || 3); classe('avisoV', H.e.aviso, 'visivel', true); return; }   // vida em risco não espera na fila
    if (!s || (visto.aviso === s && tempo < avisoAte)) return;
    for (var i = 0; i < filaAvisos.length; i++) if (filaAvisos[i].texto === s) return;
    if (filaAvisos.length >= 3) filaAvisos.shift();
    filaAvisos.push({ texto: s, dur: Number.isFinite(segundos) && segundos > 0 ? segundos : 3 });
    if (H.ligado) andarAvisos();
  }
  function andarAvisos() {
    if (tempo < avisoAte) return;
    var a = filaAvisos.shift();
    if (a) { escrever('aviso', H.e.aviso, a.texto); avisoAte = tempo + a.dur; }
    classe('avisoV', H.e.aviso, 'visivel', !!a);
  }
  var salvouEm = 0, placaEspera = -1;
  function mostrarRegiao(id) {
    achar(); regiaoVista = id;
    if (document.querySelector('#abertura.on,#virada.on')) { placaEspera = id; return; }   // primeiro o nome do capítulo, depois o do lugar
    placaEspera = -1;
    escrever('regiao', H.e.regiao, Mundo.nomeZona(id));
    regiaoAte = tempo + 4;
    classe('regiaoV', H.e['regiao-placa'], 'visivel', true);
  }
  /** Objetivo atual, com marca na bússola se tiver lugar. Texto vazio: sem objetivo. */
  function objetivo(texto, x, z) {
    alvo.texto = String(texto || ''); alvo.ligado = !!alvo.texto && Number.isFinite(x) && Number.isFinite(z);
    alvo.x = alvo.ligado ? x : 0; alvo.z = alvo.ligado ? z : 0;
    objetivoAte = tempo + 7; visto.distancia = -1; rumoVisto = 1e9;
    if (H.e) textoObjetivo();
  }
  function textoObjetivo() {
    var s = alvo.texto;
    if (alvo.ligado) {
      var dx = alvo.x - Jogador.pos.x, dz = alvo.z - Jogador.pos.z, m = Math.round(Math.sqrt(dx * dx + dz * dz) / 5) * 5;
      if (visto.distancia === m) return;
      visto.distancia = m;
      s += ' · ' + m + ' m';
    }
    escrever('objetivo', H.e['objetivo-texto'], s);
  }

  // ── o que o jogo conta ao HUD ───────────────────────────────────────────────────────────────
  Eventos.ouvir('aviso', function (a, b, seg, texto) { aviso(texto, seg); });
  Eventos.ouvir('entrou-zona', function (id) { if (id !== regiaoVista) mostrarRegiao(id); });
  Eventos.ouvir('objetivo', function (x, z, comLugar, texto) { if (typeof texto === 'string') objetivo(texto, comLugar ? x : NaN, comLugar ? z : NaN); });
  Eventos.ouvir('sem-folego', function () { if (tempo - avisouFolego > 6) { avisouFolego = tempo; aviso(t('semFolego'), 1.6); } });
  Eventos.ouvir('barulho', function (x, z, raio) {
    // só o que o próprio jogador fez: o medidor diz "até onde me ouviram"
    var dx = x - Jogador.pos.x, dz = z - Jogador.pos.z;
    if (dx * dx + dz * dz > 16 || !Number.isFinite(raio)) return;
    var n = raio <= 0 ? 0 : raio <= 9 ? 1 : raio <= 20 ? 2 : raio <= 40 ? 3 : raio <= 65 ? 4 : 5;
    if (n > barulho) barulho = n;
  });
  // Reinicia uma animação CSS sem forçar layout: alterna entre dois nomes iguais (…-a e …-b).
  function alternar(el, nome) { marca = 1 - marca; el.style.animationName = nome + (marca ? '-a' : '-b'); }
  Eventos.ouvir('dano-jogador', function (q, x, z) {
    if (!H.e) return;
    var dx = x - Jogador.pos.x, dz = z - Jogador.pos.z;
    if (dx * dx + dz * dz > 0.01) {
      var d = danos[proxDano]; proxDano = (proxDano + 1) % 3;
      d.rumo = Math.atan2(dx, -dz); d.ate = tempo + 0.9; d.visto = 1e9;
      d.el.style.display = 'block';
    }
    alternar(H.e.golpe, 'golpe');
  });
  Eventos.ouvir('acerto', function (a, b, c, parte) { if (H.e) { classe('cabeca', H.e.acerto, 'cabeca', parte === 'cabeca'); alternar(H.e.acerto, 'marca'); } });
  Eventos.ouvir('afogado-morto', function () { if (H.e) { abateAte = tempo + 0.45; classe('abate', H.e.acerto, 'abate', true); alternar(H.e.acerto, 'marca'); } });

  // ── o que se pegou, o que se está fazendo ────────────────────────────────────────────────────
  Eventos.ouvir('item-pego', function (id, n) {
    if (!H.e || !(n > 0)) return;
    var i, p, livre = null;
    for (i = 0; i < 4; i++) { p = pegos[i]; if (p.ate > tempo && p.id === id) { p.n += n; p.ate = tempo + PEGO_DURA; p.q.textContent = '+' + p.n; return; } }
    for (i = 0; i < filaPegos.length; i++) if (filaPegos[i][0] === id) { filaPegos[i][1] += n; return; }
    for (i = 0; i < 4 && !livre; i++) if (pegos[i].ate <= tempo) livre = pegos[i];
    filaPegos.push([id, n]);
    if (livre) return;                                       // uma linha por vez, um quadro depois do outro: quatro no mesmo quadro engasgam (ver `atualizar`)
    if (filaPegos.length > 12) filaPegos.shift();
    for (i = 0; i < 4; i++) pegos[i].ate = Math.min(pegos[i].ate, tempo + 1.5);   // tem gente esperando: a leva sai mais cedo
  });
  function mostrarPego(p, id, n) {
    var i, D = Dados.item(id);
    p.id = id; p.n = n; p.ate = 0;
    var vagas = 0; for (i = 0; i < 4; i++) if (pegos[i] !== p && pegos[i].ate <= tempo) vagas++;
    p.ate = tempo + (filaPegos.length > vagas ? 1.5 : PEGO_DURA);
    p.lugar = 0; for (i = 0; i < 4; i++) if (pegos[i] !== p && pegos[i].ate > tempo) p.lugar = Math.max(p.lugar, pegos[i].lugar + 1);
    p.use.setAttribute('href', Icones.ref(id)); p.q.textContent = '+' + n; p.nome.textContent = D ? D.nome : id;
    arrumarPegos();
  }
  function arrumarPegos() {
    var i, j, p, L;
    for (i = 0; i < 4; i++) {
      p = pegos[i]; L = 0;
      if (p.ate > tempo) for (j = 0; j < 4; j++) if (j !== i && pegos[j].ate > tempo && pegos[j].lugar < p.lugar) L++;
      p.visto = L; p.el.classList.toggle('visivel', p.ate > tempo);
      p.el.style.transform = 'translate(' + (p.ate > tempo ? 0 : 24) + 'px,' + (L * 112) + '%)';
    }
    for (i = 0; i < 4; i++) if (pegos[i].ate > tempo) pegos[i].lugar = pegos[i].visto;
  }
  function limparPegos() { filaPegos.length = 0; for (var i = 0; i < pegos.length; i++) { pegos[i].ate = 0; pegos[i].id = ''; } if (H.e) arrumarPegos(); }
  /** Anel do que se está fazendo com a mão (0 a 1), com nome embaixo e o item no meio. k < 0 tira. */
  function progresso(k, texto, item) {
    var e = H.e;
    if (!e) return;
    H.ocupado = k >= 0;
    classe('ocupadoV', e.ocupado, 'visivel', k >= 0);
    classe('ocupadoM', e.mira, 'escondida', k >= 0);
    if (!(k >= 0)) return;
    var n = Math.round(201 * (1 - k));
    if (visto.volta !== n) { visto.volta = n; e.volta.style.strokeDashoffset = String(n); }
    if (visto.dentro !== item) { visto.dentro = item; e.dentro.innerHTML = item ? Icones.html(item) : Telas.icone('vasculhar'); }
    escrever('fazendo', e.fazendo, texto);
  }

  /** Ao acordar: nada do que se mostrava antes da morte continua na tela. */
  function limparDanos() { limparPegos(); if (H.e) for (var i = 0; i < 3; i++) { danos[i].ate = 0; danos[i].el.style.display = 'none'; } }

  // ── a cada quadro ───────────────────────────────────────────────────────────────────────────
  // Fome e sede só aparecem quando contam: abaixo da metade, ou logo depois de subir (comeu, bebeu).
  function barraQueImporta(nome, valor) {
    var antes = visto[nome];
    barra(nome, valor);
    if (antes !== undefined && visto[nome] > antes + 2) { importa[nome] = tempo + 4; alternarSubida(H.e['barra-' + nome]); }
    classe(nome + 'V', H.e['barra-' + nome], 'importa', valor <= 50 || tempo < importa[nome]);
  }
  function alternarSubida(el) { var i = el.querySelector('.trilho'); marca = 1 - marca; i.style.animation = (marca ? 'subir-a' : 'subir-b') + ' .7s ease-out'; }
  function barra(nome, valor) {
    var e = H.e, v = Math.ceil(valor);
    if (visto[nome] === v) return;
    visto[nome] = v;
    e[nome + '-i'].style.transform = 'scaleX(' + (v / 100) + ')';
    classe(nome + 'C', e['barra-' + nome], 'critica', v < 25);
    if (v < 25) escrever(nome + 'N', e[nome + '-n'], String(v));
  }

  function atualizar(dt) {
    if (!H.ligado || !H.e) return;
    var e = H.e, i;
    tempo += dt;
    if (typeof Sobrevivencia !== 'undefined') {
      barra('vida', Sobrevivencia.vida); barra('folego', Sobrevivencia.folego);
      barraQueImporta('fome', Sobrevivencia.fome); barraQueImporta('sede', Sobrevivencia.sede);
    }

    // bússola: rumo em graus a partir do norte, no sentido do relógio (o yaw cresce para a esquerda)
    var rumo = -Jogador.yaw * GRAUS; rumo -= Math.floor(rumo / 360) * 360;
    if (Math.abs(rumo - rumoVisto) > 0.25) {
      rumoVisto = rumo;
      e.fita.style.transform = 'translate3d(' + (meiaFita - (rumo + 180) * pxGrau).toFixed(1) + 'px,0,0)';
      for (i = 0; i < 3; i++) danos[i].visto = 1e9;
      marcarObjetivo();
    }

    // retículo
    if (abre !== abreAlvo) {
      abre += (abreAlvo - abre) * Math.min(1, 18 * dt);
      if (Math.abs(abre - abreAlvo) < 0.3) abre = abreAlvo;
      for (i = 0; i < 4; i++) e.tracos[i].style.transform = 'rotate(' + (i * 90) + 'deg) translateY(-' + abre.toFixed(1) + 'px)';
    }
    if (abateAte && tempo > abateAte) { abateAte = 0; classe('abate', e.acerto, 'abate', false); }

    // de onde veio o golpe
    for (i = 0; i < 3; i++) {
      var d = danos[i];
      if (!d.ate) continue;
      if (tempo > d.ate) { d.ate = 0; d.el.style.display = 'none'; continue; }
      if (d.visto === 1e9) { d.visto = rumo; d.el.style.transform = 'rotate(' + Math.round(d.rumo * GRAUS - rumo) + 'deg)'; }
      d.el.style.opacity = Math.min(1, (d.ate - tempo) * 1.8).toFixed(2);
    }

    for (i = 0; i < 4; i++) if (pegos[i].ate && tempo > pegos[i].ate) { pegos[i].ate = 0; if (!filaPegos.length) arrumarPegos(); }
    if (filaPegos.length && (pegoEm = !pegoEm)) for (i = 0; i < 4; i++) if (pegos[i].ate <= tempo) { var f = filaPegos.shift(); mostrarPego(pegos[i], f[0], f[1]); break; }
    if (typeof Jogador !== 'undefined') { var g = Jogador.gesto; classe('comItem', document.body, 'com-item', !!g && !!g.item && g.k > 0.05 && Jogador.cam === 1); }
    if (barulho > 0) barulho = Math.max(0, barulho - dt * 2.2);
    var nivel = Math.ceil(barulho - 0.05);
    if (visto.barulho !== nivel) {
      visto.barulho = nivel;
      for (i = 0; i < 5; i++) e.degraus[i].className = i < nivel ? 'on' : '';
      e.barulho.style.opacity = nivel > 0 ? '1' : '0';
    }
    if (tempo >= avisoAte && (filaAvisos.length || visto.avisoV)) andarAvisos();
    if (placaEspera >= 0) mostrarRegiao(placaEspera);
    if (regiaoAte && tempo > regiaoAte) { regiaoAte = 0; classe('regiaoV', e['regiao-placa'], 'visivel', false); }

    lento -= dt;
    if (lento <= 0) { lento = 0.25; devagar(); }
    else lerArma();                            // a munição e a mira acompanham o tiro, não os 250 ms
  }

  // Munição e atalhos são do Toque (12-toque.js). Aqui: o retículo, o anel de recarga e os avisos.
  function lerArma() {
    var e = H.e, tem = typeof Armas !== 'undefined' && typeof Armas.estado === 'function';
    if (tem) Armas.estado(arma);
    if (H.armaDeTeste) { tem = true; Object.assign(arma, H.armaDeTeste); }   // só os testes põem
    tem = tem && !!(arma.id || arma.nome);
    var corpo = !tem || !!arma.corpo;
    classe('soPonto', e.mira, 'so-ponto', corpo);
    classe('mirando', e.mira, 'mirando', tem && arma.mirando);
    var carga = tem && arma.carga > 0.05 ? Math.round(arma.carga * 20) : 0;   // golpe carregado: um anel que fecha
    if (visto.carga !== carga) { visto.carga = carga; e.carga.style.strokeDashoffset = String(100 - carga * 5); e.carga.style.opacity = carga ? 1 : 0; }
    if (corpo) { abreAlvo = 0; return; }
    var carregando = arma.recarregando > 0 && arma.recarregando < 1;
    if (e.anel) { var an = carregando ? Math.round(151 * (1 - arma.recarregando)) : 151; if (visto.anelN !== an) { visto.anelN = an; e.anel.style.strokeDashoffset = String(an); } }
    if (arma.pente > 0) visto.secaAviso = '';
    else if (!carregando && visto.secaAviso !== arma.id) { visto.secaAviso = arma.id; aviso(t(arma.reserva > 0 ? 'recarregue' : 'semMunicao'), 1.8); }
    // dispersão (graus, de ponta a ponta) → pixels do centro, pela abertura da câmera
    var g = Number.isFinite(arma.dispersao) ? arma.dispersao / 2 : 0;
    abreAlvo = limitar(Math.tan(g / GRAUS) / Math.tan(Palco.camera.fov / 2 / GRAUS) * altura / 2, 4, 64);
  }

  function temAlvo() {
    if (typeof arma.sobreAlvo === 'boolean') return arma.sobreAlvo;   // Armas já fez a conta
    if (typeof Afogados === 'undefined' || typeof Afogados.raio !== 'function') return false;
    Jogador.mira(oMira, dMira);
    var a = Afogados.raio(oMira.x, oMira.y, oMira.z, dMira.x, dMira.y, dMira.z, arma.corpo ? 2.4 : 45, saidaAlvo);
    if (!a) return false;
    var p = Colisao.raio(oMira.x, oMira.y, oMira.z, dMira.x, dMira.y, dMira.z, a.dist, saidaParede);
    return !p || p.dist >= a.dist;
  }

  function marcarObjetivo() {
    var el = H.e['marca-objetivo'];
    classe('temMarca', el, 'visivel', alvo.ligado);
    if (!alvo.ligado) return;
    var dif = Math.atan2(alvo.x - Jogador.pos.x, -(alvo.z - Jogador.pos.z)) * GRAUS - rumoVisto; dif -= Math.round(dif / 360) * 360;
    var borda = FITA_GRAUS / 2 - 3;
    el.style.transform = 'translate3d(' + (limitar(dif, -borda, borda) * pxGrau).toFixed(1) + 'px,0,0)';
    classe('marcaFora', el, 'fora', Math.abs(dif) > borda);
  }

  // Ferimentos, peso, o botão de enfaixar e a marca da mochila que ficou para trás.
  // O botão claro do alto: o socorro que cabe agora, num toque só. Sangrou, enfaixa; vida baixa, cura; sede e fome, o melhor que houver.
  var socorro = { id: '', que: '' }, candidatos = null;
  function acharSocorro(sangra) {
    var S = Sobrevivencia, k, D, u, v, melhor = -1e9, id = '', que = '', precisa;
    if (S.morto || Inventario.usando) { socorro.id = ''; return; }
    if (sangra && temAtadura) { socorro.id = 'atadura'; socorro.que = 'enfaixar'; return; }
    if (!candidatos) candidatos = Dados.lista('itens').filter(function (d) { return d.uso && (d.uso.tipo === 'comer' || d.uso.tipo === 'beber' || d.uso.tipo === 'curar'); });
    que = S.vida < 45 ? 'curar' : S.sede < 30 ? 'beber' : S.fome < 30 ? 'comer' : ''; if (!que) { socorro.id = ''; return; }
    var campo = que === 'curar' ? 'vida' : que === 'beber' ? 'sede' : 'fome'; precisa = 100 - S[campo];
    for (k = 0; k < candidatos.length; k++) { // o que mais aproveita sem desperdiçar, e nunca o que faz mal
      D = candidatos[k]; u = D.uso; if (!(u[campo] > 0) || u.da || u.tipo !== que || !(Inventario.conta(D.id) > 0)) continue;
      v = Math.min(u[campo], precisa) - Math.max(0, u[campo] - precisa) * 0.6; if (v > melhor) { melhor = v; id = D.id; }
    }
    socorro.id = id; socorro.que = que;
  }
  function verEstados() {
    var e = H.e, S = Sobrevivencia, sangra = S.tem('sangramento') > 0 && !S.morto, c = Inventario.caida, i, tem;
    temAtadura = Inventario.conta('atadura') > 0;
    acharSocorro(sangra); var botao = !!socorro.id;
    if (e.enfaixar && botao && visto.socorro !== socorro.id + socorro.que) { visto.socorro = socorro.id + socorro.que; var nomeS = socorro.que === 'enfaixar' || socorro.que === 'curar' ? t(socorro.que) : t('mUsar')[socorro.que]; e.enfaixar.querySelector('span').textContent = nomeS; e.enfaixar.setAttribute('aria-label', nomeS); e.enfaixar.querySelector('use').setAttribute('href', Icones.ref(socorro.id)); }
    for (i = 0; i < 4; i++) { tem = ESTADOS[i] === 'peso' ? Inventario.sobrepeso : S.tem(ESTADOS[i]) > 0; classe('est' + i, e.chips[i], 'visivel', tem && !(i === 0 && botao && socorro.que === 'enfaixar')); }   // o botão já diz que sangra
    classe('comBotao', e.estados, 'com-botao', botao);
    if (e.enfaixar) classe('enfaixar', e.enfaixar, 'visivel', botao);
    if (sangra && !temAtadura && !avisouSangue) aviso(t('semAtadura'), 3.5, true);
    avisouSangue = sangra && (avisouSangue || !temAtadura);
    classe('caida', e['marca-mochila'], 'visivel', !!c);
    if (c) {
      var dif = Math.atan2(c.x - Jogador.pos.x, -(c.z - Jogador.pos.z)) * GRAUS - rumoVisto; dif -= Math.round(dif / 360) * 360;
      e['marca-mochila'].style.transform = 'translate3d(' + (limitar(dif, -57, 57) * pxGrau).toFixed(1) + 'px,0,0)';
      classe('caidaFora', e['marca-mochila'], 'fora', Math.abs(dif) > 57);
    }
  }

  function devagar() {
    var e = H.e, p = Jogador.pos;
    verEstados();
    lerArma();
    var a = temAlvo();
    if (a !== sobreAlvo) { sobreAlvo = a; classe('sobre', e.mira, 'sobre', a); }

    // objetivo: aparece ao mudar e quando se para para olhar em volta
    var andou = Math.abs(p.x - (visto.px || 0)) + Math.abs(p.z - (visto.pz || 0)) > 0.05;
    visto.px = p.x; visto.pz = p.z;
    paradoHa = andou ? 0 : paradoHa + 0.25;
    if (paradoHa > 3 && paradoHa < 3.3) objetivoAte = Math.max(objetivoAte, tempo + 4);
    if (alvo.texto) textoObjetivo();
    classe('objetivoV', e.objetivo, 'visivel', !!alvo.texto && tempo < objetivoAte);
    marcarObjetivo();

    var r = Jogo.relogio, hh = Math.floor(r.hora), min = Math.floor((r.hora - hh) * 6) * 10, agoraR = r.dia * 10000 + hh * 100 + min;
    if (typeof Clima !== 'undefined') {
      var ceu = Clima.exposto ? 'gota' : Clima.estado !== 'limpo' ? 'chuva' : Clima.fase === 'noite' ? 'lua' : 'sol';
      if (visto.ceu !== ceu) { visto.ceu = ceu; e.relogio.querySelector('use').setAttribute('href', '#i-' + ceu); classe('molhando', e.relogio, 'perigo', ceu === 'gota'); }
    }
    if (visto.relogio !== agoraR) { visto.relogio = agoraR; e['relogio-texto'].textContent = t('dia') + ' ' + r.dia + '  ' + (hh < 10 ? '0' : '') + hh + ':' + (min < 10 ? '0' : '') + min; }

    if (typeof Sobrevivencia !== 'undefined') {
      var mal = Sobrevivencia.vida < 25 && !Sobrevivencia.morto;
      classe('mal', e.vinheta, 'visivel', mal);
      if (mal && !avisouMal) aviso(t('vidaBaixa'), 3, true);
      avisouMal = mal;
    }
    // estado do botão Agachar e do ícone de silêncio, se o Jogador contar
    var ag = Jogador.agachado === true;
    if (e.agachar) classe('agachado', e.agachar, 'aceso', ag);
    classe('quieto', e.silencio, 'visivel', ag && !andou && barulho <= 0);
  }

  Sistemas.registrar({
    nome: 'hud', ordem: 72,
    novaPartida: function () {
      filaAvisos.length = 0; avisoAte = 0; regiaoAte = 0; regiaoVista = -1; barulho = 0; avisouMal = false; tempo = 0; avisouFolego = -99; paradoHa = 0; lento = 0; importa.fome = 0; importa.sede = 0; avisouSangue = false;
      if (!H.e) return;
      var e = H.e;
      visto = Object.create(null);
      e.aviso.className = ''; e['regiao-placa'].className = ''; e.vinheta.className = ''; e.acerto.className = ''; e.golpe.style.animationName = 'none'; e.silencio.className = '';
      H.ocupado = false; e.ocupado.className = ''; e.mira.classList.remove('escondida'); e['marca-mochila'].className = ''; e.estados.className = ''; for (var i = 0; i < 4; i++) e.chips[i].className = '';
      if (e.enfaixar) e.enfaixar.classList.remove('visivel');
      limparDanos();
      objetivo('');
    },
    atualizar: atualizar,
  });

  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.hud = {
      arma: function () { return { id: arma.id, pente: arma.pente, abre: abre, alvo: abreAlvo }; },
      aviso: aviso, regiao: mostrarRegiao, objetivo: objetivo, emitir: Eventos.emitir,
      estado: function () { return { barulho: barulho, danos: danos.map(function (d) { return d.ate > tempo ? (Math.round(d.rumo * GRAUS) + 360) % 360 : null; }), rumo: rumoVisto, aviso: visto.avisoV ? visto.aviso : '', fila: filaAvisos.length, sobreAlvo: sobreAlvo, pegos: pegos.filter(function (p) { return p.ate > tempo; }).map(function (p) { return p.id + '+' + p.n; }) }; },
      simularArma: function (a) { H.armaDeTeste = a; },
    };
  }

  return {
    aviso: aviso, objetivo: objetivo, progresso: progresso, get ocupado() { return !!H.ocupado; }, mostrar: mostrar, medir: medir, limparDanos: limparDanos,
    /** Refaz tudo já (ao começar, ao voltar de uma tela, ao teleportar). */
    refazer: function () { if (H.ligado) { lento = 0; atualizar(0); } },
    /** O nome de um lugar que não é região: a fazenda, a ponte. */
    lugar: function (nome) { if (regiaoAte) return false; achar(); escrever('regiao', H.e.regiao, nome); regiaoAte = tempo + 3.4; classe('regiaoV', H.e['regiao-placa'], 'visivel', true); return true; },
    /** Um sinal pequeno embaixo do relógio: a partida acabou de ser guardada. */
    salvou: function () { var el = $('salvo'); if (!el) return; el.textContent = t('salvo'); el.classList.add('visivel'); clearTimeout(salvouEm); salvouEm = setTimeout(function () { el.classList.remove('visivel'); }, 1900); },
    get objetivoAtual() { return alvo.texto; }, get alvo() { return alvo.ligado ? { x: alvo.x, z: alvo.z } : null; },
  };
})();
