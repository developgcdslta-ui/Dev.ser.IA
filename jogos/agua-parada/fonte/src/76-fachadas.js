// Fachadas: a cidade vista da rua e de longe. TODOS os prédios de Santa Aurora e do Distrito Industrial
// numa malha só, com textura, tirada das mesmas plantas de 46-construcoes.js: 20 a 60 triângulos por
// prédio. Quando o jogador chega perto de um em que se entra, 45-cenario.js monta o de verdade e avisa
// `cobrir(i, false)`: a fachada dele sai do índice. Os fechados (`cascas` do mapa) são só isto, e de
// perto ganham relevo (peitoril, cornija, sacada, marquise, caixa do ar) na mesma malha.
//
// A textura é um atlas de células de 2 × 3 m (a grade dos prédios). O alfa não é transparência: diz quanto
// a cor do prédio (cor do vértice) tinge aquele ponto. Reboco tinge; vidro, madeira e ferro, não.
var Fachadas = (function () {
  var TL = 2048, TA = 768, W = 128, H = 192, COLS = 16; // 64 px por metro
  var CEL = 2, ANDAR = 3, FORA = 0.1, LADO = 0.1; // LADO: quanto a lateral sai do prumo; encostado no vizinho, nada (senão ela aparece dentro da sala dele)
  var PERTO = { alta: 62, media: 46, baixa: 26 };          // até onde o relevo dos fechados aparece (m)
  var F = { malha: null, tex: null, dados: null, lista: [], grupos: new Map(), semente: null, marca: -1, tris: 0, relogio: 0, perto: 46 };

  // ── o atlas ────────────────────────────────────────────────────────────────────────────────
  // nome -> índice da célula. `t_` = térreo (com a sujeira do pé da parede), `s_` = andar de cima.
  var NOMES = ['t_liso', 't_liso2', 't_janela', 't_janela2', 't_tabua', 't_porta', 't_porta2', 't_enrolar', 't_enrolar2', 't_meio', 't_vitrine', 't_vitrine2', 't_tijolo', 't_portao', 't_vao', 't_azulejo',
    's_liso', 's_liso2', 's_janela', 's_janela2', 's_veneziana', 's_veneziana2', 's_tabua', 's_quebrada', 's_sacada', 's_sacada2', 's_cobogo', 's_vao', 's_tijolo', 's_basculante', 's_faixa', 's_ripado',
    'telha', 'telha2', 'laje', 'cimento', 'cimento2', 'zinco', 'zinco2', 'zinco_janela', 'platibanda', 'cor', 'toldo', 'tabuas', 'ferro', 'pedra', 'torre', 'relogio',
    't_enrolar3', 't_vitrine3', 't_cartaz', 't_grade', 't_arco', 't_janela3', 's_arco', 's_arco2', 's_ar', 's_lencol', 's_limo', 's_limo2', 's_janela3', 's_deco', 's_varal', 'cimento3'];
  var ID = Object.create(null); NOMES.forEach(function (n, i) { ID[n] = i; });
  function lugar(i) { return [(i % COLS) * W, Math.floor(i / COLS) * H]; }

  var sm = 7;
  function ac() { sm = (sm * 16807) % 2147483647; return sm / 2147483647; }
  /** Pinta a célula `nome`: g = cor, m = máscara (branco = tinge com a cor do prédio). */
  function pintarCelula(g, m, nome) {
    var i = ID[nome], o = lugar(i), k, x, y, terreo = nome.charAt(0) === 't';
    sm = 131 + i * 7919;
    [g, m].forEach(function (c) { c.save(); c.beginPath(); c.rect(o[0], o[1], W, H); c.clip(); c.translate(o[0], o[1]); });
    function ret(x0, y0, w, h, cor) { g.fillStyle = cor; g.fillRect(x0, y0, w, h); m.fillStyle = '#000'; m.fillRect(x0, y0, w, h); }  // cor própria
    function som(x0, y0, w, h, a, cor) { g.fillStyle = cor || '#000'; g.globalAlpha = a; g.fillRect(x0, y0, w, h); g.globalAlpha = 1; } // só escurece ou mancha
    function mancha(cx, cy, rx, ry, cor, a) { var gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, cor); gr.addColorStop(0.6, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(cx, cy); g.scale(rx, ry); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
    function degrade(x0, y0, w, h, a0, a1, cor) { var gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(' + cor + ',' + a0 + ')'); gr.addColorStop(1, 'rgba(' + cor + ',' + a1 + ')'); g.fillStyle = gr; g.fillRect(x0, y0, w, h); }
    // reboco: quase branco (a cor vem do prédio), manchado; as beiradas da célula ficam neutras para emendar
    function reboco(tom) {
      g.fillStyle = tom || '#e6e4de'; g.fillRect(0, 0, W, H); m.fillStyle = '#fff'; m.fillRect(0, 0, W, H);
      for (k = 0; k < 16; k++) mancha(14 + ac() * 100, 12 + ac() * 168, 8 + ac() * 26, 8 + ac() * 34, ac() < 0.6 ? 'rgba(70,58,42,1)' : 'rgba(255,255,250,1)', 0.03 + ac() * 0.06);
      for (k = 0; k < 260; k++) som(ac() * W, ac() * H, 1 + ac() * 1.5, 1 + ac() * 1.5, 0.03 + ac() * 0.05, ac() < 0.7 ? '#3a3226' : '#fff');
      for (k = 0; k < 7; k++) { x = 6 + ac() * 114; y = ac() * 40; degrade(x, y, 1.5 + ac() * 5, 30 + ac() * 90, 0.15, 0, '52,44,32'); } // escorrido de chuva
      if (terreo) { // o pé da parede: barrado, respingo de barro e umidade que sobe
        som(0, H - 60, W, 60, 0.13); som(0, H - 61, W, 1.5, 0.22);
        degrade(0, H - 54, W, 54, 0, 0.42, '64,48,28');
        for (k = 0; k < 10; k++) mancha(k * 13 + ac() * 6, H - 4, 9 + ac() * 8, 12 + ac() * 26, 'rgba(58,46,30,1)', 0.16);
        for (k = 0; k < 26; k++) som(ac() * W, H - ac() * ac() * 60, 2, 1 + ac() * 3, 0.2, '#46351f');
      } else { degrade(0, 0, W, 16, 0.2, 0, '30,26,20'); som(0, H - 3, W, 3, 0.1); }
    }
    function trinca(x0, y0, n) { g.strokeStyle = 'rgba(40,32,24,.2)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x0, y0); for (var j = 0; j < n; j++) { x0 += (ac() - 0.5) * 16; y0 += 6 + ac() * 12; g.lineTo(x0, y0); } g.stroke(); }
    function tijolos(x0, y0, w, h, junta) { // fiadas de tijolo à vista, cor própria
      ret(x0, y0, w, h, junta || '#7d7060');
      for (var r = 0, yy = y0; yy < y0 + h; yy += 9, r++) for (var xx = x0 - (r % 2 ? 10 : 0); xx < x0 + w; xx += 20) { var t = Math.floor(ac() * 26), a = Math.max(x0, xx), b = Math.min(x0 + w, xx + 18.5); if (b > a) { g.fillStyle = 'rgb(' + (134 + t) + ',' + (84 + t * 0.7 | 0) + ',' + (62 + t * 0.5 | 0) + ')'; g.fillRect(a, yy, b - a, Math.min(7.6, y0 + h - yy)); } }
    }
    function caiuReboco(cx, cy, r) { // o reboco que soltou e mostra o tijolo
      [g, m].forEach(function (c) { c.save(); c.beginPath(); });
      for (var j = 0; j < 11; j++) { var a = j / 11 * 6.283, q = r * (0.6 + ac() * 0.55), px = cx + Math.cos(a) * q, py = cy + Math.sin(a) * q * 0.9; g.lineTo(px, py); m.lineTo(px, py); }
      g.closePath(); m.closePath(); g.clip(); m.clip(); tijolos(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6);
      g.restore(); m.restore();
    }
    function ferrugem(x0, y0, w, h, n, forca) {
      for (var j = 0; j < n; j++) { var cx = x0 + ac() * w, cy = y0 + ac() * h; for (var q = 0; q < 7; q++) mancha(limitar(cx + (ac() - 0.5) * 14, x0, x0 + w), limitar(cy + (ac() - 0.5) * 10, y0, y0 + h), 1.5 + ac() * 4, 1.5 + ac() * 5, ['rgba(126,68,34,1)', 'rgba(92,50,28,1)', 'rgba(150,88,46,1)'][q % 3], forca * (0.4 + ac() * 0.6)); degrade(cx - 1.5, cy, 2 + ac() * 3, Math.min(y0 + h - cy, 12 + ac() * 34), forca, 0, '112,62,32'); }
    }
    // esquadria: moldura saliente, sombra do vão, folhas e vidro que reflete o céu
    function vao(x0, y0, w, h, prof) { ret(x0, y0, w, h, '#14171a'); degrade(x0, y0, w, prof || 10, 0.75, 0, '0,0,0'); }
    function vidro(x0, y0, w, h, quebrado) {
      var gr = g.createLinearGradient(x0, y0, x0 + w * 0.5, y0 + h); gr.addColorStop(0, '#7d959f'); gr.addColorStop(0.45, '#40535c'); gr.addColorStop(1, '#20292e'); g.fillStyle = gr; g.fillRect(x0, y0, w, h);
      g.fillStyle = 'rgba(200,215,215,.16)'; g.beginPath(); g.moveTo(x0 + w * 0.1, y0 + h); g.lineTo(x0 + w * 0.45, y0); g.lineTo(x0 + w * 0.7, y0); g.lineTo(x0 + w * 0.35, y0 + h); g.fill();
      som(x0, y0 + h * 0.7, w, h * 0.3, 0.2, '#8a7a58');
      if (quebrado) { // o buraco foge de um canto; ficam dentes presos na esquadria e riscos finos no que sobrou
        var px = x0 + w * (0.25 + ac() * 0.5), py = y0 + h * (0.3 + ac() * 0.4), n = 9 + Math.floor(ac() * 5), j, a, q;
        g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.fillStyle = '#0d0f10'; g.beginPath();
        for (j = 0; j < n; j++) { a = (j + ac() * 0.7) / n * 6.283; q = 0.2 + ac() * 0.75; g.lineTo(px + Math.cos(a) * q * w * 0.62, py + Math.sin(a) * q * h * 0.62); } g.fill();
        g.strokeStyle = 'rgba(205,222,224,.3)'; g.lineWidth = 0.7; for (j = 0; j < 4; j++) { a = ac() * 6.283; g.beginPath(); g.moveTo(px + Math.cos(a) * w * 0.3, py + Math.sin(a) * h * 0.3); g.lineTo(px + Math.cos(a + 0.2) * w, py + Math.sin(a + 0.2) * h); g.stroke(); } g.restore();
      }
    }
    function moldura(x0, y0, w, h, e, cor) { ret(x0 - e, y0 - e, w + e * 2, e, cor); ret(x0 - e, y0, e, h, cor); ret(x0 + w, y0, e, h, cor); som(x0 - e, y0 + h, w + e * 2, 3, 0.35); som(x0 + w + e, y0 - e + 2, 2.5, h + e, 0.22); som(x0 - e, y0 - e, w + e * 2, 1, 0.3, '#fff'); }
    function peitoril(x0, y0, w) { ret(x0, y0, w, 6, '#b7b0a0'); som(x0, y0 + 6, w, 5, 0.32); for (var j = 0; j < 4; j++) degrade(x0 + 3 + ac() * (w - 8), y0 + 8, 3 + ac() * 3, 16 + ac() * 30, 0.26, 0, '45,38,28'); }
    function janela(x0, y0, w, h, cor, folhas, quebrada) {
      moldura(x0, y0, w, h, 5, cor); vao(x0, y0, w, h);
      var lw = w / folhas; for (var j = 0; j < folhas; j++) { vidro(x0 + j * lw + 3, y0 + 4, lw - 5, h * 0.36, quebrada && j === 0); vidro(x0 + j * lw + 3, y0 + 4 + h * 0.36 + 4, lw - 5, h * 0.64 - 11, quebrada && j === folhas - 1); g.fillStyle = cor; g.fillRect(x0 + j * lw, y0, 3, h); g.fillRect(x0, y0 + 4 + h * 0.36, w, 4); }
      g.fillStyle = cor; g.fillRect(x0 + w - 3, y0, 3, h); g.fillRect(x0, y0, w, 3); som(x0, y0, w, 7, 0.4); peitoril(x0 - 8, y0 + h, w + 16);
    }
    function veneziana(x0, y0, w, h, cor, escuro, caida) {
      moldura(x0, y0, w, h, 5, '#8d8574'); vao(x0, y0, w, h);
      for (var j = 0; j < 2; j++) { if (caida && j) { vidro(x0 + w / 2 + 2, y0 + 3, w / 2 - 5, h - 6, true); continue; } var a = x0 + j * w / 2; g.fillStyle = cor; g.fillRect(a + 1, y0 + 1, w / 2 - 2, h - 2); for (var q = y0 + 7; q < y0 + h - 7; q += 5) { g.fillStyle = escuro; g.fillRect(a + 6, q, w / 2 - 12, 2.4); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(a + 6, q + 2.4, w / 2 - 12, 1); } som(a + w / 2 - 2, y0, 2, h, 0.4); }
      if (caida) { g.save(); g.translate(x0 + w - 4, y0 + h - 8); g.rotate(0.22); g.fillStyle = cor; g.fillRect(0, -h * 0.72, w * 0.4, h * 0.78); for (q = 0; q < h * 0.6; q += 6) { g.fillStyle = escuro; g.fillRect(4, -h * 0.68 + q, w * 0.4 - 8, 2.4); } g.restore(); m.save(); m.translate(x0 + w - 4, y0 + h - 8); m.rotate(0.22); m.fillStyle = '#000'; m.fillRect(0, -h * 0.72, w * 0.4, h * 0.78); m.restore(); }
      peitoril(x0 - 8, y0 + h, w + 16);
    }
    function tabuas(x0, y0, w, h) { var c = ['#6e5538', '#7d6343', '#5f4a31', '#87704f']; for (var j = 0; j < 5; j++) { var yy = y0 + j * h / 5; g.save(); m.save(); g.translate(x0 + w / 2, yy + h / 10); m.translate(x0 + w / 2, yy + h / 10); var r = (ac() - 0.5) * 0.14; g.rotate(r); m.rotate(r); g.fillStyle = c[Math.floor(ac() * 4)]; g.fillRect(-w / 2 - 7, -h / 13, w + 14, h / 6.4); m.fillStyle = '#000'; m.fillRect(-w / 2 - 7, -h / 13, w + 14, h / 6.4); som(-w / 2 - 7, h / 6.4 - h / 13 - 2, w + 14, 2, 0.45); for (var q = 0; q < 5; q++) som(-w / 2 + ac() * w * 0.6, -h / 13 + ac() * h / 7, w * 0.35, 0.8, 0.25); g.fillStyle = '#2b241c'; g.fillRect(-w / 2 - 3, -1, 2, 2); g.fillRect(w / 2 + 1, -1, 2, 2); g.restore(); m.restore(); } }
    function porta(x0, y0, w, h, cor, vidros) {
      moldura(x0, y0, w, h, 6, '#4f3f2d'); ret(x0, y0, w, h, cor); som(x0, y0, w, 8, 0.45);
      for (var j = 0; j < 2; j++) for (var q = 0; q < 3; q++) { var a = x0 + 5 + j * w / 2, b = y0 + 9 + q * h / 3, bw = w / 2 - 9, bh = h / 3 - 12; if (vidros && !q) { vidro(a, b, bw, bh, j === 0); continue; } som(a, b, bw, bh, 0.24); som(a, b + bh, bw, 1.5, 0.35, '#fff'); som(a + bw, b, 1.5, bh, 0.2, '#fff'); }
      g.fillStyle = '#c9b46a'; g.fillRect(x0 + w - 9, y0 + h * 0.55, 3, 8); degrade(x0, y0 + h - 22, w, 22, 0, 0.5, '40,30,20');
      ret(x0 - 8, H - 7, w + 16, 7, '#9a948a'); som(x0 - 8, H - 7, w + 16, 1.5, 0.3, '#fff');
    }
    function enrolar(x0, y0, w, h, cor, ate) { // porta de aço de enrolar: lâminas, ferrugem, pichação
      ret(x0 - 5, y0 - 14, w + 10, 14, '#5d6163'); som(x0 - 5, y0 - 3, w + 10, 3, 0.4); ret(x0 - 4, y0, 4, h, '#53575a'); ret(x0 + w, y0, 4, h, '#53575a'); vao(x0, y0, w, h, 24);
      if (ate < 1) { ret(x0, y0 + h * ate, w, h * (1 - ate), '#101112'); degrade(x0, y0 + h * 0.75, w, h * 0.25, 0, 0.35, '120,105,80'); for (k = 0; k < 6; k++) ret(x0 + 8 + ac() * (w - 26), y0 + h - 6 - ac() * 16, 8 + ac() * 10, 5 + ac() * 12, ['#3a332a', '#2f3335', '#4a3d2e'][k % 3]); }
      g.fillStyle = cor; g.fillRect(x0, y0, w, h * ate); for (var q = y0; q < y0 + h * ate - 2; q += 6) { som(x0, q, w, 2, 0.26); som(x0, q + 2, w, 1.2, 0.18, '#fff'); }
      if (ate < 1) { g.fillStyle = '#3d4143'; g.fillRect(x0, y0 + h * ate - 4, w, 5); }
      ferrugem(x0, y0, w, h * ate, 8, 0.4);
      degrade(x0, y0 + h * ate - 26, w, 26, 0, ate === 1 ? 0.42 : 0.2, '92,56,32');
    }
    function pichar(cor, x0, y0, tam) { g.strokeStyle = cor; g.lineWidth = 3.2; g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.78; g.beginPath(); var a = x0; for (var j = 0; j < 5; j++) { g.moveTo(a, y0 + (ac() - 0.5) * 8); g.quadraticCurveTo(a + tam * 0.3, y0 - tam * (0.6 + ac()), a + tam * 0.5, y0 + (ac() - 0.4) * tam); g.lineTo(a + tam * 0.8, y0 - tam * ac()); a += tam * (0.75 + ac() * 0.3); } g.stroke(); g.globalAlpha = 1; }
    function vitrine(x0, y0, w, h, quebrada, cor) {
      moldura(x0, y0, w, h, 4, cor); vao(x0, y0, w, h, 18); vidro(x0 + 2, y0 + 2, w - 4, h - 4, quebrada); if (quebrada) { sm += 3; vidro(x0 + 2, y0 + 2, w * 0.3, h * 0.3, false); }
      som(x0 + 6, y0 + h * 0.62, w - 12, 3, 0.7, '#5a4c38'); for (k = 0; k < 5; k++) som(x0 + 8 + ac() * (w - 26), y0 + h * 0.62 - 6 - ac() * 14, 7 + ac() * 9, 8 + ac() * 10, 0.55, ['#8a5a3c', '#5f6a4a', '#7a6f56'][k % 3]); // o que sobrou na prateleira
      g.fillStyle = cor; g.fillRect(x0 + w / 2 - 1.5, y0, 3, h);
      ret(x0 - 4, y0 + h, w + 8, H - y0 - h, '#6d675c'); som(x0 - 4, y0 + h, w + 8, 2, 0.3, '#fff'); degrade(x0 - 4, H - 24, w + 8, 24, 0, 0.45, '40,30,20');
    }
    function telhas(cor, falha) { // 10 fiadas por célula: capa e canal, com telha trocada, limo e buraco
      ret(0, 0, W, H, cor); for (var r = 0; r < 12; r++) for (var c = 0; c < 9; c++) { var xx = c * W / 9, yy = r * 16, t = ac(); g.fillStyle = t < 0.2 ? 'rgba(60,34,22,.4)' : t > 0.86 ? 'rgba(224,160,120,.3)' : 'rgba(0,0,0,' + (0.02 + ac() * 0.1) + ')'; g.fillRect(xx, yy, W / 9, 16); }
      for (c = 0; c < 9; c++) { xx = c * W / 9; som(xx, 0, 4, H, 0.42); som(xx + 5, 0, 3, H, 0.16, '#fff'); } for (r = 0; r < 12; r++) { som(0, r * 16 + 13, W, 3, 0.36); som(0, r * 16, W, 1.5, 0.12, '#fff'); }
      for (k = 0; k < 9; k++) mancha(ac() * W, ac() * H, 8 + ac() * 18, 8 + ac() * 14, ac() < 0.5 ? 'rgba(74,84,50,1)' : 'rgba(40,32,26,1)', 0.22);
      if (falha) for (k = 0; k < 4; k++) { c = 1 + Math.floor(ac() * 6); r = 2 + Math.floor(ac() * 7); g.fillStyle = '#191411'; g.fillRect(c * W / 9, r * 16, W / 9 * (1 + Math.floor(ac() * 2)), 16); som(c * W / 9, r * 16 + 12, W / 9, 2, 0.6, '#6b5236'); }
      m.fillStyle = '#555'; m.fillRect(0, 0, W, H); // um terço da cor vem do prédio: telhados de tons diferentes
    }
    function chapaOndulada(cor, janelas) {
      ret(0, 0, W, H, cor); for (c = 0; c < 16; c++) { som(c * 8, 0, 3, H, 0.2); som(c * 8 + 4, 0, 2, H, 0.2, '#fff'); }
      for (k = 0; k < 3; k++) som(0, 40 + k * 62, W, 1.5, 0.3); ferrugem(0, 0, W, H, 14, 0.42);
      m.fillStyle = '#999'; m.fillRect(0, 0, W, H); degrade(0, H - 40, W, 40, 0, 0.4, '70,46,26');
      if (janelas) { ret(0, 60, W, 58, '#4b5053'); for (c = 0; c < 4; c++) for (r = 0; r < 2; r++) vidro(c * 32 + 2, 62 + r * 28, 28, 25, ac() < 0.4); som(0, 60, W, 5, 0.4); som(0, 118, W, 4, 0.3); }
    }
    var c, r;
    switch (nome) {
      case 't_liso': reboco(); trinca(30, 20, 7); break;
      case 't_liso2': reboco(); caiuReboco(74, 118, 26); caiuReboco(30, 152, 13); trinca(96, 10, 8); break;
      case 't_janela': reboco(); janela(32, 58, 64, 70, '#6b5a44', 2, true); break;
      case 't_janela2': reboco(); janela(26, 62, 76, 62, '#8f9290', 3, false); for (k = 0; k < 9; k++) { g.fillStyle = '#23272a'; g.fillRect(28 + k * 9, 62, 1.8, 62); } som(26, 82, 76, 2, 0.6); som(26, 104, 76, 2, 0.6); break; // com grade
      case 't_tabua': reboco(); janela(32, 58, 64, 70, '#5d4c38', 2, true); tabuas(32, 58, 64, 70); break;
      case 't_porta': reboco(); porta(35, 58, 58, 134, '#6a4d33', false); break;
      case 't_porta2': reboco(); porta(35, 58, 58, 134, '#4c6468', true); som(35, 40, 58, 14, 0.5); vidro(38, 42, 52, 11, false); break;
      case 't_enrolar': reboco(); enrolar(8, 44, 112, 148, '#8b9092', 1); break;
      case 't_enrolar2': reboco(); enrolar(8, 44, 112, 148, '#6f8790', 1); pichar('#24262b', 20, 130, 20); break;
      case 't_meio': reboco(); enrolar(8, 44, 112, 148, '#8a8578', 0.45); break;
      case 't_vitrine': reboco(); vitrine(8, 44, 112, 112, true, '#5b5f60'); break;
      case 't_vitrine2': reboco(); vitrine(8, 44, 112, 112, false, '#6d5a44'); tabuas(12, 60, 60, 84); break;
      case 't_tijolo': reboco(); moldura(32, 58, 64, 134, 5, '#7b7466'); tijolos(32, 58, 64, 134, '#8f8674'); for (k = 0; k < 6; k++) som(32, 64 + k * 20, 64, 1, 0.2); break; // vão fechado com bloco
      case 't_portao': reboco(); ret(6, 40, 116, 152, '#4e5a5c'); for (k = 0; k < 10; k++) { som(6 + k * 11.6, 40, 2, 152, 0.4); som(8 + k * 11.6, 40, 1.4, 152, 0.16, '#fff'); } som(6, 40, 116, 5, 0.5); som(6, 110, 116, 4, 0.4); som(63, 40, 2.5, 152, 0.65); ferrugem(6, 44, 116, 146, 11, 0.42); break;
      case 't_vao': reboco(); vao(8, 26, 112, 166, 30); degrade(8, 140, 112, 52, 0, 0.3, '110,96,72'); break;
      case 't_azulejo': ret(0, 0, W, H, '#c9cec6'); for (r = 0; r < 12; r++) for (c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? '#8fa9ad' : '#d6d8cf'; if (ac() < 0.06) g.fillStyle = '#8d8574'; g.fillRect(c * 16 + 0.8, r * 16 + 0.8, 14.4, 14.4); if ((r + c) % 2) { g.fillStyle = '#4f7480'; g.fillRect(c * 16 + 5.5, r * 16 + 5.5, 5, 5); } } degrade(0, H - 54, W, 54, 0, 0.45, '64,48,28'); m.fillStyle = '#444'; m.fillRect(0, 0, W, H); break;
      case 's_liso': reboco(); break;
      case 's_liso2': reboco(); caiuReboco(52, 60, 21); trinca(90, 30, 9); break;
      case 's_janela': reboco(); janela(32, 56, 64, 74, '#74624a', 2, false); break;
      case 's_janela2': reboco(); janela(20, 62, 88, 64, '#9da09c', 3, true); break;
      case 's_veneziana': reboco(); veneziana(30, 52, 68, 82, '#5f7268', '#3c4a44', false); break;
      case 's_veneziana2': reboco(); veneziana(26, 52, 62, 82, '#7a5a42', '#4f3a2a', true); break;
      case 's_tabua': reboco(); janela(32, 56, 64, 74, '#5d4c38', 2, true); tabuas(32, 56, 64, 74); break;
      case 's_quebrada': reboco(); moldura(32, 56, 64, 74, 5, '#5d4c38'); vao(32, 56, 64, 74, 20); degrade(24, 10, 80, 46, 0, 0.62, '14,12,10'); mancha(64, 40, 44, 40, 'rgba(12,10,8,1)', 0.4); peitoril(24, 130, 80); break; // fogo saiu por aqui
      case 's_sacada': reboco(); moldura(28, 40, 72, 150, 5, '#8d8574'); vao(28, 40, 72, 150); vidro(31, 44, 32, 142, true); vidro(66, 44, 32, 142, false); g.fillStyle = '#6b5a44'; g.fillRect(62, 40, 5, 150); g.fillRect(28, 92, 72, 4); break;
      case 's_sacada2': reboco(); veneziana(28, 40, 72, 148, '#6a7f86', '#43545a', false); break;
      case 's_cobogo': reboco(); ret(14, 30, 100, 126, '#191a18'); for (r = 0; r < 9; r++) for (c = 0; c < 7; c++) { x = 14 + c * 14.3; y = 30 + r * 14; g.strokeStyle = '#a69d8b'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, 11.5, 11); g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + 12.5, y + 12); g.stroke(); } moldura(14, 30, 100, 126, 4, '#a69d8b'); break;
      case 's_vao': reboco(); vao(20, 40, 88, 112, 30); break;
      case 's_tijolo': reboco(); tijolos(0, 0, W, H, '#8b8070'); degrade(0, 0, W, 16, 0.25, 0, '30,26,20'); for (k = 0; k < 8; k++) mancha(ac() * W, ac() * H, 14, 20, 'rgba(50,40,30,1)', 0.14); break;
      case 's_basculante': reboco(); moldura(24, 70, 80, 44, 4, '#8f9290'); vao(24, 70, 80, 44); for (r = 0; r < 3; r++) for (c = 0; c < 4; c++) vidro(26 + c * 19.5, 72 + r * 14, 17.5, 12, ac() < 0.3); peitoril(18, 114, 92); break;
      case 's_faixa': reboco(); ret(0, 58, W, 76, '#595e60'); for (c = 0; c < 4; c++) { vidro(c * 32 + 2, 60, 28, 26, ac() < 0.35); vidro(c * 32 + 2, 88, 28, 44, ac() < 0.35); } som(0, 58, W, 6, 0.4); som(0, 134, W, 5, 0.3); break; // janela corrida de repartição
      case 's_ripado': reboco('#d8d4c8'); for (k = 0; k < 16; k++) { som(k * 8, 0, 2, H, 0.26); som(k * 8 + 2, 0, 1, H, 0.12, '#fff'); } break;
      case 'telha': telhas('#96583c', false); break;
      case 'telha2': telhas('#7f5a48', true); break;
      case 'laje': ret(0, 0, W, H, '#79776e'); for (k = 0; k < 26; k++) mancha(ac() * W, ac() * H, 10 + ac() * 26, 8 + ac() * 22, ac() < 0.6 ? 'rgba(38,36,32,1)' : 'rgba(150,146,130,1)', 0.13); som(0, 0, W, 2, 0.2); som(0, 0, 2, H, 0.2); break;
      case 'cimento': case 'cimento2': // lateral cega: chapisco e reboco cru, com a marca do vizinho que caiu
        reboco('#cfcabd'); m.fillStyle = nome === 'cimento' ? '#fff' : '#777'; m.fillRect(0, 0, W, H); for (k = 0; k < 14; k++) mancha(ac() * W, ac() * H, 12 + ac() * 30, 10 + ac() * 30, 'rgba(60,54,44,1)', 0.12); for (k = 0; k < 5; k++) som(0, 20 + k * 38 + ac() * 6, W, 1.2, 0.12); if (nome === 'cimento2') { caiuReboco(40, 70, 24); caiuReboco(92, 130, 18); } break;
      case 'zinco': chapaOndulada('#8c9698', false); break;
      case 'zinco2': chapaOndulada('#93827a', false); ferrugem(0, 0, W, H, 40, 0.5); break;
      case 'zinco_janela': chapaOndulada('#8c9698', true); break;
      case 'platibanda': reboco(); som(0, 0, W, 14, 0.12, '#fff'); som(0, 14, W, 6, 0.28); for (k = 0; k < 14; k++) degrade(ac() * W, 16, 3 + ac() * 5, 40 + ac() * 120, 0.32, 0, '36,32,26'); som(0, H - 14, W, 6, 0.2, '#fff'); som(0, H - 8, W, 8, 0.3); break;
      case 'cor': g.fillStyle = '#f0eee8'; g.fillRect(0, 0, W, H); m.fillStyle = '#fff'; m.fillRect(0, 0, W, H); for (k = 0; k < 14; k++) mancha(ac() * W, ac() * H, 20, 20, 'rgba(60,50,36,1)', 0.1); break;
      case 'toldo': for (k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#e8e4d8' : '#ffffff'; g.fillRect(k * 16, 0, 16, H); m.fillStyle = k % 2 ? '#000' : '#fff'; m.fillRect(k * 16, 0, 16, H); } degrade(0, 0, W, H, 0.05, 0.3, '60,48,30'); for (k = 0; k < 10; k++) mancha(ac() * W, ac() * H, 12, 16, 'rgba(66,54,34,1)', 0.22); break;
      case 'tabuas': ret(0, 0, W, H, '#6b5438'); for (k = 0; k < 8; k++) { som(k * 16, 0, 1.6, H, 0.5); som(k * 16 + 3, 0, 12, H, ac() * 0.16, ac() < 0.5 ? '#000' : '#fff'); } for (k = 0; k < 60; k++) som(ac() * W, ac() * H, 1, 8 + ac() * 26, 0.16); break;
      case 'ferro': ret(0, 0, W, H, '#33383a'); ferrugem(0, 0, W, H, 16, 0.4); break;
      case 'pedra': ret(0, 0, W, H, '#8a8578'); for (r = 0; r < 8; r++) for (c = -1; c < 4; c++) { x = c * 40 + (r % 2) * 20; g.fillStyle = 'rgba(' + (ac() < 0.5 ? '40,36,28' : '215,208,190') + ',' + (0.06 + ac() * 0.14) + ')'; g.fillRect(x + 1.5, r * 24 + 1.5, 37, 21); som(x, r * 24, 40, 1.6, 0.4); som(x, r * 24, 1.6, 24, 0.4); } m.fillStyle = '#666'; m.fillRect(0, 0, W, H); break;
      case 'torre': reboco(); vao(44, 50, 40, 96, 26); moldura(44, 50, 40, 96, 6, '#cfc8b6'); som(0, 170, W, 6, 0.3); break;
      case 't_enrolar3': reboco(); enrolar(8, 44, 112, 148, '#8d8f86', 1); g.globalAlpha = 0.8; [['#b8553f', 44, 128, 34], ['#e6d9a8', 78, 122, 26], ['#4f7f8c', 66, 146, 30]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); for (k = 0; k < 9; k++) { x = k / 9 * 6.283; g.lineTo(q[1] + Math.cos(x) * q[3] * (0.7 + ac() * 0.5), q[2] + Math.sin(x) * q[3] * 0.7 * (0.7 + ac() * 0.5)); } g.fill(); }); g.globalAlpha = 1; pichar('#1d1f24', 22, 140, 22); for (k = 0; k < 24; k++) som(8, 44 + k * 6, 112, 1.6, 0.2); break;
      case 't_vitrine3': reboco(); vitrine(8, 44, 112, 112, false, '#6f7476'); for (k = 0; k < 9; k++) { ret(12 + (k % 5) * 21 + ac() * 5, 50 + Math.floor(k / 5) * 46 + ac() * 8, 17, 24, ['#d9d2bd', '#cfc6a6', '#c4b9a0'][k % 3]); som(14 + (k % 5) * 21, 62 + Math.floor(k / 5) * 46, 11, 2, 0.4); } break; // jornal colado por dentro
      case 't_cartaz': reboco(); for (k = 0; k < 7; k++) { x = 14 + (k % 4) * 26 + ac() * 6; y = 62 + Math.floor(k / 4) * 40 + ac() * 10; ret(x, y, 22, 32, ['#e4dcc4', '#d8c89a', '#c9d2cf', '#dfd0c0'][k % 4]); ret(x + 2, y + 3, 18, 6, ['#a03a2c', '#2f5f78', '#3a4a3a', '#7a3b2c'][(k * 3) % 4]); for (c = 0; c < 4; c++) som(x + 3, y + 13 + c * 4, 9 + ac() * 7, 1.6, 0.55); degrade(x, y + 18, 22, 14, 0, 0.25, '70,55,30'); } break;
      case 't_grade': reboco(); vao(30, 44, 68, 148, 40); for (k = 0; k < 9; k++) { g.fillStyle = '#2f3638'; g.fillRect(31 + k * 8, 44, 2.4, 148); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(31 + k * 8, 44, 0.8, 148); } [58, 110, 176].forEach(function (yy) { g.fillStyle = '#2f3638'; g.fillRect(30, yy, 68, 4); }); for (k = 0; k < 4; k++) { g.strokeStyle = '#2f3638'; g.lineWidth = 2; g.beginPath(); g.arc(40 + k * 16, 84, 7, 0, 7); g.stroke(); } moldura(30, 44, 68, 148, 7, '#c4bba6'); break;
      case 't_arco': case 's_arco': case 's_arco2': // vão de verga curva com cercadura caiada: o casario velho do centro
        reboco(); x = 34; r = terreo ? 192 : 134; c = 60; [g, m].forEach(function (q) { q.fillStyle = q === g ? '#dcd6c6' : '#000'; q.beginPath(); q.moveTo(x - 9, r); q.lineTo(x - 9, 66); q.quadraticCurveTo(x + c / 2, 30, x + c + 9, 66); q.lineTo(x + c + 9, r); q.fill(); });
        g.save(); g.beginPath(); g.moveTo(x, r); g.lineTo(x, 70); g.quadraticCurveTo(x + c / 2, 42, x + c, 70); g.lineTo(x + c, r); g.clip(); g.fillStyle = '#14171a'; g.fillRect(x, 40, c, r - 40);
        if (nome === 's_arco2') { vidro(x + 3, 46, c / 2 - 5, r - 50, true); vidro(x + c / 2 + 2, 46, c / 2 - 5, r - 50, false); g.fillStyle = '#6e5a42'; g.fillRect(x + c / 2 - 2, 40, 4, r); g.fillRect(x, 92, c, 3); }
        else { g.fillStyle = terreo ? '#5c4632' : '#4f6a5c'; g.fillRect(x + 1, 40, c / 2 - 2, r); g.fillRect(x + c / 2 + 1, 40, c / 2 - 2, r); for (y = 72; y < r - 6; y += terreo ? 36 : 5) { som(x + 5, y, c / 2 - 10, terreo ? 27 : 2.4, terreo ? 0.22 : 0.4); som(x + c / 2 + 5, y, c / 2 - 10, terreo ? 27 : 2.4, terreo ? 0.22 : 0.4); } }
        degrade(x, 44, c, 26, 0.55, 0, '0,0,0'); g.restore(); som(x + c + 9, 66, 2.5, r - 66, 0.2); if (terreo) degrade(x, H - 26, c, 26, 0, 0.5, '40,30,20'); else peitoril(x - 14, r, c + 28); break;
      case 't_janela3': reboco(); janela(24, 56, 80, 72, '#54707a', 2, false); for (k = 0; k < 3; k++) { ret(28 + k * 24, 64 + ac() * 8, 20, 50, ['#d9d2bd', '#c9b98f', '#d3cbb4'][k]); } som(24, 56, 80, 6, 0.4); break; // tapada com papel
      case 's_ar': reboco(); janela(32, 46, 64, 62, '#74624a', 2, false); ret(42, 122, 46, 30, '#c9c6ba'); for (k = 0; k < 6; k++) som(46, 126 + k * 4, 26, 1.8, 0.4); g.fillStyle = '#6a6c69'; g.beginPath(); g.arc(80, 137, 6, 0, 7); g.fill(); som(42, 152, 46, 4, 0.35); degrade(60, 154, 6, 36, 0.35, 0, '60,50,34'); break;
      case 's_lencol': reboco(); janela(32, 50, 64, 70, '#74624a', 2, true); [g, m].forEach(function (q) { q.fillStyle = q === g ? '#d8d2c2' : '#000'; q.beginPath(); q.moveTo(22, 112); q.lineTo(106, 110); q.lineTo(103, 172); q.quadraticCurveTo(84, 180, 64, 171); q.quadraticCurveTo(42, 182, 25, 170); q.fill(); }); for (k = 0; k < 5; k++) som(30 + k * 16, 112, 3, 60, 0.1); g.fillStyle = '#8c2f22'; g.textAlign = 'center'; g.font = '900 24px Arial, sans-serif'; g.fillText('ÁGUA', 64, 138); g.font = '900 19px Arial, sans-serif'; g.fillText('LIMPA?', 64, 160); break; // pediram socorro da janela
      case 's_limo': case 's_limo2': case 'cimento3': reboco(nome === 'cimento3' ? '#c9c4b6' : ''); for (k = 0; k < 40; k++) { x = ac() * W; mancha(x, ac() * ac() * H, 6 + ac() * 16, 10 + ac() * 30, ['rgba(50,58,36,1)', 'rgba(36,36,30,1)'][k % 2], 0.1 + ac() * 0.1); } for (k = 0; k < 14; k++) degrade(ac() * W, 0, 3 + ac() * 9, 60 + ac() * 130, 0.34, 0, '34,38,26'); if (nome === 's_limo2') { janela(32, 56, 64, 74, '#5d5040', 2, true); } break;
      case 's_janela3': reboco(); janela(12, 58, 104, 70, '#a9aca6', 4, false); degrade(12, 58, 104, 70, 0, 0.2, '120,100,60'); break;
      case 's_deco': reboco(); [18, 100].forEach(function (xx) { ret(xx, 0, 10, H, '#cfc7b2'); som(xx + 10, 0, 3, H, 0.25); }); janela(42, 54, 44, 80, '#5f5346', 2, false); som(28, 40, 72, 3, 0.25); som(28, 160, 72, 3, 0.25); break;
      case 's_varal': reboco(); veneziana(30, 46, 68, 70, '#77664e', '#4d4232', true); g.strokeStyle = '#2b2b28'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(12, 132); g.quadraticCurveTo(64, 140, 116, 132); g.stroke(); [[20, '#7d8f94'], [46, '#b9a98a'], [72, '#8c5a4a'], [94, '#c9c3b2']].forEach(function (q, n) { ret(q[0], 135 + (n === 1 || n === 2 ? 2 : 0), 17, 26 + ac() * 14, q[1]); som(q[0] + 8, 137, 2, 28, 0.16); }); break;
      case 'relogio': reboco(); [g, m].forEach(function (q) { q.fillStyle = q === g ? '#d8d2bd' : '#000'; q.beginPath(); q.arc(64, 96, 46, 0, 7); q.fill(); }); g.strokeStyle = '#4b4438'; g.lineWidth = 5; g.stroke(); g.lineWidth = 3; for (k = 0; k < 12; k++) { g.beginPath(); g.moveTo(64 + Math.cos(k * 0.5236) * 36, 96 + Math.sin(k * 0.5236) * 36); g.lineTo(64 + Math.cos(k * 0.5236) * 42, 96 + Math.sin(k * 0.5236) * 42); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.moveTo(64, 96); g.lineTo(78, 78); g.moveTo(64, 96); g.lineTo(50, 126); g.stroke(); break;
    }
    [g, m].forEach(function (q) { q.restore(); });
  }

  // O atlas nasce em fatias (sistema `fachadas`, aquece): 3 células por vez, depois as cores e a máscara viram uma textura só.
  var tela = null;
  function abrirTela() {
    tela = { c: document.createElement('canvas'), m: document.createElement('canvas') };
    tela.c.width = tela.m.width = TL; tela.c.height = tela.m.height = 4 * H; tela.g = tela.c.getContext('2d', { willReadFrequently: true }); tela.k = tela.m.getContext('2d', { willReadFrequently: true });
    F.dados = new Uint8Array(TL * TA * 4);
  }
  function recolher(linha) { // uma fileira de células por vez: 2048 × 192
    var a = tela.g.getImageData(0, linha * H, TL, H).data, b = tela.k.getImageData(0, linha * H, TL, H).data, D = F.dados, o = linha * H * TL * 4, i;
    for (i = 0; i < a.length; i += 4) { D[o + i] = a[i]; D[o + i + 1] = a[i + 1]; D[o + i + 2] = a[i + 2]; D[o + i + 3] = b[i]; }
  }
  // Com a textura de verdade (31, `Materiais`; só no pacote): a mesma parede de 32 (`REBOCO_DE_VERDADE`; mude as duas juntas, senão a troca
  // pelo prédio de dentro aparece), e telha, laje e tábua nas células que são só isso. Uma cor e um relevo por ponto, a cor até 50 m.
  var PELE_DE_VERDADE = [
    'vec4 tx = texture2D( map, vMapUv ); diffuseColor.rgb = tx.rgb * mix( vec3( 1.0 ), vColor.rgb, tx.a ); {',
    ' float ce = floor( vMapUv.y * 4.0 ) * 16.0 + floor( vMapUv.x * 16.0 ), mK = ce > 31.5 && ce < 33.5 ? 4.0 : ce > 33.5 && ce < 34.5 ? 2.0 : ce > 42.5 && ce < 43.5 ? 3.0 : ce > 36.5 && ce < 39.5 || ce > 43.5 && ce < 44.5 ? -1.0 : 0.0;',
    ' float gQ = ( mK > 0.5 ? 1.0 : smoothstep( 0.8, 1.0, tx.a ) ) * clamp( 2.2 - vLonge * 0.044, 0.0, 1.0 );',
    ' if ( gQ > 0.0 && mK > -0.5 ) { vec3 gA = abs( cross( dFdx( vGrao ), dFdy( vGrao ) ) ); vec2 gU = gA.y > max( gA.x, gA.z ) || mK > 3.5 ? vGrao.xz : gA.x > gA.z ? vGrao.zy : vGrao.xy;',
    '  float gM = 0.0, gW = 0.0; if ( mK < 0.5 ) { gM = mancha( gU, vGrao ); if ( vLonge < 24.0 ) { vec4 g1 = texture2D( texGrao, gU * 0.83 ); gM += ( ( g1.a - 0.5 ) * 0.22 + ( g1.g - 0.5 ) * 0.07 ) * min( 1.0, 3.0 - vLonge * 0.125 ); } gW = fwidth( gM ); if ( gM > 0.74 ) mK = 1.0; }',
    '  vec3 u = vec3( gU * ( mK > 3.5 ? vec2( 0.625 ) : mK > 2.5 ? vec2( 1.1111, 0.5556 ) : mK > 0.5 && mK < 1.5 ? vec2( 0.5682 ) : vec2( 0.41667 ) ), mK ), br = texture( matCor, u ).rgb, cM = br * 4.67; float gP = gQ * clamp( 2.0 - vLonge * 0.0667, 0.0, 1.0 ); vec2 R = gP > 0.0 ? texture( matRel, u ).rg * 2.0 - 1.0 : vec2( 0.0 );', // o relevo some entre 15 e 30 m: é onde a parede enche a tela de longe, e ali só a cor aparece
    '  if ( mK > 1.5 ) diffuseColor.rgb *= mix( vec3( 1.0 ), cM, gQ );',
    '  else { float gS = smoothstep( 0.648 - gW, 0.654 + gW, gM ), q1 = ( gM - 0.651 ) / ( 0.005 + gW ), q2 = ( gM - 0.74 ) / ( 0.008 + gW );',
    '   vec3 cN = mK > 0.5 ? br : mix( diffuseColor.rgb * mix( vec3( 1.0 ), cM, 0.85 ), vec3( 0.36, 0.325, 0.265 ) * cM, gS * 0.88 );',
    '   diffuseColor.rgb = mix( diffuseColor.rgb, cN * ( 1.0 - 0.3 * exp( -q2 * q2 ) - 0.12 * exp( -q1 * q1 ) ), gQ );',
    '   if ( gP > 0.0 ) { vec2 ux = dFdx( gU ), uy = dFdy( gU ), gd = vec2( dFdx( gM ), dFdy( gM ) ); float de = ux.x * uy.y - ux.y * uy.x; vec2 gr = abs( de ) > 1e-12 ? vec2( uy.y * gd.x - ux.y * gd.y, ux.x * gd.y - uy.x * gd.x ) / de : vec2( 0.0 );',
    '   vec2 be = -gr * ( 0.0016 / ( 0.005 + gW ) * exp( -q1 * q1 ) + 0.013 / ( 0.008 + gW ) * exp( -q2 * q2 ) ); R += be / max( 1.0, length( be ) / 1.3 ); } }',
    '  vec3 U3 = gA.y <= max( gA.x, gA.z ) && gA.x > gA.z ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), V3 = gA.y > max( gA.x, gA.z ) || mK > 3.5 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 ); if ( mK > 3.5 ) U3 = vec3( 1.0, 0.0, 0.0 );',
    '  fTorce = -( viewMatrix * vec4( U3 * R.x + V3 * R.y, 0.0 ) ).xyz * gP; } }'].join('\n');
  function material() {
    if (F.material) return F.material;
    var t = F.tex = new THREE.DataTexture(F.dados, TL, TA, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    var m = F.material = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }); m.name = 'fachadas';
    m.onBeforeCompile = function (s) { // de perto, onde a cor é a do prédio (tx.a), o mesmo reboco das casas em que se entra
      s.uniforms.texGrao = { value: Mundo.texSolo };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrao;\nvarying float vLonge;').replace('#include <project_vertex>', '#include <project_vertex>\nvGrao = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vLonge = -mvPosition.z;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D texGrao;\nvarying vec3 vGrao;\nvarying float vLonge;').replace('#include <map_fragment>', Materiais.ligado ? PELE_DE_VERDADE : ['vec4 tx = texture2D( map, vMapUv ); diffuseColor.rgb = tx.rgb * mix( vec3( 1.0 ), vColor.rgb, tx.a ); {',
        ' float gQ = smoothstep( 0.8, 1.0, tx.a ) * clamp( 1.6 - vLonge * 0.06, 0.0, 1.0 );', // some entre 10 e 27 m: dali em diante o desenho do atlas basta
        ' if ( gQ > 0.0 ) { vec3 gA = abs( cross( dFdx( vGrao ), dFdy( vGrao ) ) ); vec2 gU = gA.x > gA.z ? vGrao.zy : vGrao.xy;',
        '  vec4 g1 = texture2D( texGrao, gU * 0.83 ), g4 = texture2D( texGrao, gU * 0.29 + 0.11 );', // duas leituras só: a mancha e o escorrido já estão no atlas
        '  float gM = g4.a * 0.86 + 0.04 + ( g1.a - 0.5 ) * 0.3 + 0.07 * sin( vGrao.x * 0.061 + 1.3 ) * sin( vGrao.z * 0.053 ), gS = smoothstep( 0.665, 0.68, gM ), gV = step( gA.y, max( gA.x, gA.z ) );',
        '  vec3 cN = mix( diffuseColor.rgb, vec3( 0.33, 0.3, 0.25 ) * ( 0.8 + g1.g * 0.4 ), gS * 0.7 ) * ( 1.0 + ( g1.g - 0.5 ) * 0.24 - 0.25 * smoothstep( 0.635, 0.665, gM ) * ( 1.0 - gS ) );',
        '  diffuseColor.rgb = mix( diffuseColor.rgb, cN, gQ * gV ); } }'].join('\n')).replace('#include <color_fragment>', '');
      if (Materiais.ligado) { Materiais.ligar(s, true); s.fragmentShader = s.fragmentShader.replace('void main() {', 'vec3 fTorce = vec3( 0.0 );\nvoid main() {').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + fTorce );'); }
    };
    return m;
  }

  // ── a malha ────────────────────────────────────────────────────────────────────────────────
  // Buffers crescem uma vez só, na montagem. Cada prédio tem duas faixas no índice: o corpo e o relevo.
  var P, N, U, K, I, nv, base;
  function vert(x, y, z, u, v) { var p = base.p; P.push(p.x + (x - p.hx) * p.c + (z - p.hz) * p.s, base.y + y, p.z - (x - p.hx) * p.s + (z - p.hz) * p.c); N.push(base.nx, base.ny, base.nz, 0); U.push(u, v); K.push(base.r, base.g, base.b, 255); return nv++; }
  function normal(nx, ny, nz) { var p = base.p; base.nx = Math.round((nx * p.c + nz * p.s) * 127); base.ny = Math.round(ny * 127); base.nz = Math.round((-nx * p.s + nz * p.c) * 127); }
  var tinta = new THREE.Color();
  function tingir(hex, tom) { tinta.set(hex); tom = (tom || 1) * 255; base.r = Math.min(255, tinta.r * tom); base.g = Math.min(255, tinta.g * tom); base.b = Math.min(255, tinta.b * tom); }
  // UV de uma célula: u0..u1 e v0..v1 em frações dela, com folga para o mipmap não puxar a vizinha
  function uvs(nome, u0, v0, u1, v1) { var o = lugar(ID[nome]), e = 1.5; base.u0 = (o[0] + e + (W - 2 * e) * u0) / TL; base.u1 = (o[0] + e + (W - 2 * e) * u1) / TL; base.v0 = (o[1] + H - e - (H - 2 * e) * v0) / TA; base.v1 = (o[1] + H - e - (H - 2 * e) * v1) / TA; }
  /** Quadro por 4 cantos: a (baixo, esquerda de quem olha), b (baixo, direita), c (alto, direita), d (alto, esquerda). */
  function quadro(a, b, c, d, nome, u0, v0, u1, v1) {
    uvs(nome, u0 || 0, v0 || 0, u1 === undefined ? 1 : u1, v1 === undefined ? 1 : v1);
    var i = vert(a[0], a[1], a[2], base.u0, base.v0); vert(b[0], b[1], b[2], base.u1, base.v0); vert(c[0], c[1], c[2], base.u1, base.v1); vert(d[0], d[1], d[2], base.u0, base.v1);
    I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Faces do prédio, vistas de fora: 0 frente (−Z), 1 lado +X, 2 fundos (+Z), 3 lado −X. `t` corre da esquerda para a
  // direita de quem olha; `s` sai da parede.
  function ponto(f, t, y, s, LX, LZ) { return f === 0 ? [LX - t, y, -s] : f === 2 ? [t, y, LZ + s] : f === 1 ? [LX + s, y, LZ - t] : [-s, y, t]; }
  var NF = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
  function pano(f, t0, t1, y0, y1, nome, LX, LZ, v0, v1, u0, u1) { var s = f % 2 ? LADO : FORA; normal(NF[f][0], 0, NF[f][2]); quadro(ponto(f, t0, y0, s, LX, LZ), ponto(f, t1, y0, s, LX, LZ), ponto(f, t1, y1, s, LX, LZ), ponto(f, t0, y1, s, LX, LZ), nome, u0, v0, u1, v1); }
  /** Caixa encostada numa face: t0..t1, y0..y1, de `s0` a `s1` para fora. Só as faces que se veem da rua. */
  function saliencia(f, t0, t1, y0, y1, s0, s1, nome, LX, LZ, semBaixo) {
    var a = ponto(f, t0, y0, s1, LX, LZ), b = ponto(f, t1, y0, s1, LX, LZ), c = ponto(f, t1, y1, s1, LX, LZ), d = ponto(f, t0, y1, s1, LX, LZ), a2 = ponto(f, t0, y0, s0, LX, LZ), b2 = ponto(f, t1, y0, s0, LX, LZ), c2 = ponto(f, t1, y1, s0, LX, LZ), d2 = ponto(f, t0, y1, s0, LX, LZ), n = NF[f], q = NF[(f + 1) % 4], w = Math.min(1, (t1 - t0) / 2), h = Math.min(1, (y1 - y0) / 3);
    normal(n[0], 0, n[2]); quadro(a, b, c, d, nome, 0, 0, w, h);
    normal(0, 1, 0); quadro(d, c, c2, d2, nome, 0, 0, w, 0.1);
    if (!semBaixo) { normal(0, -1, 0); quadro(a2, b2, b, a, nome, 0, 0, w, 0.1); }
    normal(-q[0], 0, -q[2]); quadro(b, b2, c2, c, nome, 0, 0, 0.1, h); normal(q[0], 0, q[2]); quadro(a2, a, d, d2, nome, 0, 0, 0.1, h);
  }

  function ac3(a, b, c) { var s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }
  // letra da planta -> célula do atlas. As maiúsculas de sempre são de 46-construcoes; as outras, dos prédios fechados.
  // Prédio em que se entra: a pintura imita a casca de 73-predios-urbanos.js (mesmo tema, saído do id), para a troca não aparecer.
  function celulaReal(p, l, terreo, f, t, a) {
    var r = ac3(p.i + 3, t + f * 17, a), chapa = p.A.chapa, vene = p.est === 1 && !p.A.semVene && f === 0;
    switch (l) {
      case 'J': case 'L': return chapa ? 's_basculante' : terreo ? (r < (p.A.tabuas || 0.06) ? 't_tabua' : p.A.grade && f === 0 ? 't_janela2' : p.est === 2 ? 't_janela3' : 't_janela')
        : r < 0.06 ? 's_tabua' : vene ? (r < 0.5 ? 's_veneziana2' : 's_veneziana') : p.est === 2 ? (r < 0.6 ? 's_janela3' : 's_janela2') : 's_janela';
      case 'W': return r < 0.33 ? 't_vitrine2' : 't_vitrine'; case 'Q': return p.i % 2 ? 't_enrolar' : 't_enrolar2'; case 'R': return r < 0.5 ? 't_enrolar' : r < 0.85 ? 't_meio' : 't_vao';
      case 'P': return terreo ? (p.i % 3 ? 't_porta' : 't_porta2') : 's_sacada'; case 'A': return 't_vitrine'; case 'V': case ' ': return terreo ? 't_vao' : chapa ? 's_vao' : 's_sacada'; case 'G': return r < 0.5 ? 't_portao' : 't_vao'; case 'H': return 't_portao';
      case 'B': return 's_basculante'; case '-': return 's_vao';
    }
    return chapa ? 's_ripado' : p.A.colado && f % 2 ? 'cimento' : terreo ? 't_liso' : 's_liso';
  }
  function celula(p, l, terreo, f, t, a) {
    if (p.real) return celulaReal(p, l, terreo, f, t, a);
    var r = ac3(p.i + 3, t + f * 17, a), z = p.estilo;
    if (z === 'metal') return l === 'J' || !terreo && f % 2 === 0 && l !== '#' ? 'zinco_janela' : l === 'G' ? (r < 0.5 ? 't_portao' : 't_vao') : l === 'P' ? 't_porta' : l === 'V' ? 't_vao' : p.cor % 2 ? 'zinco2' : 'zinco';
    if (z === 'tabua') return l === 'G' || l === 'V' ? 't_vao' : l === 'P' ? 't_porta' : l === 'J' ? (terreo ? 't_janela' : 's_janela') : 'tabuas';
    if (terreo) switch (l) {
      case 'J': return p.loja && f === 0 ? (r < 0.45 ? 't_vitrine' : r < 0.75 ? 't_vitrine2' : 't_vitrine3') : r < 0.25 ? 't_tabua' : r < 0.55 ? 't_janela' : r < 0.8 ? 't_janela2' : 't_janela3';
      case 'P': return z === 'casario' ? 't_arco' : r < 0.45 ? 't_porta' : r < 0.8 ? 't_porta2' : p.casca ? 't_grade' : 't_porta'; case 'V': return 't_vao'; case 'G': return p.casca ? 't_portao' : 't_vao';
      case 'E': return r < 0.4 ? 't_enrolar' : r < 0.72 ? 't_enrolar2' : 't_enrolar3'; case 'e': return 't_meio'; case 'B': return 't_tijolo'; case 'T': return 't_vitrine2'; case 'A': return 't_azulejo';
      default: return f && p.casca && f !== 2 ? 'cimento' : r < 0.6 ? 't_liso' : r < 0.82 || f ? 't_liso2' : 't_cartaz';
    }
    switch (l) {
      case 'J': return z === 'reparticao' ? 's_faixa' : (z === 'casario' ? (r < 0.62 ? 's_arco' : 's_arco2') : ac3(p.i, 77, 3) < 0.05 && t === 1 && f === 0 ? 's_lencol'
        : z === 'moderno' ? (r < 0.4 ? 's_janela3' : r < 0.72 ? 's_janela2' : r < 0.84 ? 's_quebrada' : 's_ar') : z === 'deco' ? 's_deco' : r < 0.14 ? 's_tabua' : r < 0.3 ? 's_veneziana2' : r < 0.56 ? 's_veneziana' : r < 0.8 ? 's_janela' : r < 0.88 ? 's_ar' : r < 0.93 ? 's_varal' : r < 0.97 ? 's_limo2' : 's_quebrada');
      case 'S': return r < 0.5 ? 's_sacada' : 's_sacada2'; case 'C': return 's_cobogo'; case 'b': return 's_basculante'; case 'q': return 's_quebrada'; case 'V': return 's_vao'; case 'R': return 's_ripado';
      default: return f === 1 || f === 3 ? ['cimento', 'cimento3', 'cimento2', 'cimento'][p.i % 4] : r < 0.6 ? 's_liso' : r < 0.8 ? 's_limo' : 's_liso2';
    }
  }
  /** A fileira de letras de uma face no andar `a`, da esquerda para a direita de quem olha de fora. */
  function fileira(p, a, f) {
    var A = p.A, pl = A.plantas[Math.min(a, A.plantas.length - 1)], s = '', i;
    if (f === 0) for (i = A.nx - 1; i >= 0; i--) s += pl[0].charAt(i * 2 + 1);
    else if (f === 2) for (i = 0; i < A.nx; i++) s += pl[A.nz * 2].charAt(i * 2 + 1);
    else if (f === 1) for (i = A.nz - 1; i >= 0; i--) s += pl[i * 2 + 1].charAt(A.nx * 2);
    else for (i = 0; i < A.nz; i++) s += pl[i * 2 + 1].charAt(0);
    return s;
  }
  /** A faixa acima de 3 m dos prédios altos por dentro (`A.cima` de 73: frente, fundos, esquerda, direita). */
  function deCima(p, f) { var c = p.A.cima && p.A.cima[[0, 3, 1, 2][f]] || '', n = f % 2 ? p.A.nz : p.A.nx, s = '', i; for (i = 0; i < n; i++) s += c.charAt(f < 2 ? n - 1 - i : i) || '#'; return s; }
  function corpo(p) {
    var A = p.A, LX = A.nx * CEL, LZ = A.nz * CEL, pe = A.pe || 1, andares = A.plantas.length, topo = andares * pe * ANDAR, a, n, f, t, pal = p.pal, telhado = p.telhado, faixas = Math.max(1, Math.ceil(pe - 0.01));
    // o retângulo do prédio pode ser maior que o corpo (cobertura de posto, adro): o corpo é deslocado
    base.p = { x: p.x + ((A.ox || 0) + LX / 2 - p.hx) * p.c + ((A.oz || 0) + LZ / 2 - p.hz) * p.s, z: p.z - ((A.ox || 0) + LX / 2 - p.hx) * p.s + ((A.oz || 0) + LZ / 2 - p.hz) * p.c, c: p.c, s: p.s, hx: LX / 2, hz: LZ / 2 };
    LADO = p.colado ? 0 : FORA;
    if (A.tenda) { barraca(p, LX, LZ, topo, A.queda, pal); return; }
    for (a = 0; a < andares; a++) for (n = 0; n < faixas; n++) for (f = 0; f < 4; f++) {
      var L = n && A.cima ? deCima(p, f) : fileira(p, a, f), y0 = (a * pe + n) * ANDAR, y1 = Math.min(y0 + ANDAR, (a + 1) * pe * ANDAR), terreo = !a && !n, i = 0;
      if (terreo) y0 = -0.25;
      tingir(pal.base, (f === 0 ? 1 : 0.94) * (p.real ? 1.1 : 1));
      while (i < L.length) { // panos cegos seguidos viram um quadro só
        var l = n ? (!A.cima || n + 1 < faixas && L.charAt(i) !== '-' ? '#' : L.charAt(i)) : L.charAt(i), cel = celula(p, l, terreo, f, i, a * pe + n), k = i + 1;
        if (l === '#') { while (k < L.length && (n && !A.cima || L.charAt(k) === '#') && k - i < (f % 2 ? 9 : 2)) k++; if (f % 2 && k - i > 2) cel = p.estilo === 'metal' || p.estilo === 'tabua' ? cel : terreo ? 't_liso' : cel; }
        pano(f, i * CEL - (i ? 0 : f % 2 ? FORA : LADO), k * CEL + (k === L.length ? f % 2 ? FORA : LADO : 0), y0, y1, cel, LX, LZ, n && y1 - y0 < 2.9 ? 0.75 - (y1 - y0) / 4 : 0, n && y1 - y0 < 2.9 ? 0.75 + (y1 - y0) / 12 : 1);
        i = k;
      }
    }
    if (telhado) cobertura(p, LX, LZ, topo); else terraco(p, LX, LZ, topo);
    if (A.longe) A.longe.forEach(function (q) { extra(q, pal); });
  }
  /** Tenda militar (84): quatro panos de lona, duas águas com a cumeeira em Z, as empenas e a boca escura. */
  function barraca(p, LX, LZ, H, S, pal) {
    var f, i, m = LX / 2, q = Math.hypot(m, S), n = Math.max(2, Math.round(LZ / 4)), bocas = p.A.tenda === 2 ? 0 : 1;
    tingir(pal.base, 1.12); for (f = 0; f < 4; f++) pano(f, 0, f % 2 ? LZ : LX, -0.35, H, 'cimento', LX, LZ);
    for (i = 0; i < n; i++) { var z0 = i / n * LZ - (i ? 0 : 0.12), z1 = (i + 1) / n * LZ + (i + 1 < n ? 0 : 0.12); tingir(i % 2 ? pal.claro : pal.base, 1.2);
      normal(-S / q, m / q, 0); quadro([-0.2, H - 0.06, z0], [-0.2, H - 0.06, z1], [m, H + S, z1], [m, H + S, z0], 'cimento'); normal(S / q, m / q, 0); quadro([LX + 0.2, H - 0.06, z1], [LX + 0.2, H - 0.06, z0], [m, H + S, z0], [m, H + S, z1], 'cimento'); }
    for (i = 0; i < 2; i++) { var z = i ? LZ + FORA : -FORA; tingir(pal.base, 1.05); normal(0, 0, i ? 1 : -1); uvs('cimento', 0, 0, 1, 0.5); var a = vert(i ? 0 : LX, H, z, base.u0, base.v0); vert(i ? LX : 0, H, z, base.u1, base.v0); vert(m, H + S, z, (base.u0 + base.u1) / 2, base.v1); I.push(a, a + 1, a + 2);
      if (bocas) { tingir(0x1a1c17); quadro(ponto(i * 2, m - 0.95, -0.2, FORA + 0.03, LX, LZ), ponto(i * 2, m + 0.95, -0.2, FORA + 0.03, LX, LZ), ponto(i * 2, m + 0.95, 2.1, FORA + 0.03, LX, LZ), ponto(i * 2, m - 0.95, 2.1, FORA + 0.03, LX, LZ), 'cor'); } }
  }
  function cobertura(p, LX, LZ, topo) {
    var h = p.queda || LZ * 0.25, b = p.colado ? 0 : 0.35, bz = 0.4, nx = LX / CEL, i, cel = p.estilo === 'metal' ? 'zinco' : ac3(p.i, 4, 1) < 0.7 ? 'telha' : 'telha2', q = Math.hypot(LZ / 2, h);
    tingir(p.pal.telhado, 1.9);
    for (i = 0; i < nx; i += 2) { // cada pano de telha: 4 m ao longo da cumeeira
      var x0 = i ? i * CEL : -b, x1 = i + 2 >= nx ? LX + b : (i + 2) * CEL, yb = topo - bz * h / (LZ / 2);
      normal(0, (LZ / 2) / q, -h / q); quadro([x1, yb + 0.1, -bz], [x0, yb + 0.1, -bz], [x0, topo + h + 0.1, LZ / 2], [x1, topo + h + 0.1, LZ / 2], cel);
      normal(0, (LZ / 2) / q, h / q); quadro([x0, yb + 0.1, LZ + bz], [x1, yb + 0.1, LZ + bz], [x1, topo + h + 0.1, LZ / 2], [x0, topo + h + 0.1, LZ / 2], cel);
    }
    tingir(p.pal.base, 0.9);
    for (i = 0; i < 2; i++) { // empenas
      var x = i ? LX + LADO : -LADO; normal(i ? 1 : -1, 0, 0); uvs(p.estilo === 'metal' ? 'zinco' : 'cimento', 0, 0, 1, 0.6);
      var a = vert(x, topo, i ? LZ : 0, base.u0, base.v0); vert(x, topo, i ? 0 : LZ, base.u1, base.v0); vert(x, topo + h, LZ / 2, (base.u0 + base.u1) / 2, base.v1); I.push(a, a + 1, a + 2);
    }
    tingir(p.pal.escuro, 0.6); normal(0, -1, 0); quadro([-b, topo - 0.12, -bz], [LX + b, topo - 0.12, -bz], [LX + b, topo - 0.02, 0], [-b, topo - 0.02, 0], 'cor');
  }
  function terraco(p, LX, LZ, topo) {
    var f, h, L;
    tingir(0xffffff); normal(0, 1, 0); quadro([LX, topo + 0.05, 0], [0, topo + 0.05, 0], [0, topo + 0.05, LZ], [LX, topo + 0.05, LZ], 'laje');
    for (f = 0; f < 4; f++) {
      h = f === 0 ? p.alta : 0.55; L = f % 2 ? LZ : LX; tingir(p.pal.base, 0.97);
      pano(f, -(f % 2 ? FORA : LADO), L + (f % 2 ? FORA : LADO), topo, topo + h, 'platibanda', LX, LZ, 0.55, 1);
      normal(-NF[f][0], 0, -NF[f][2]); tingir(p.pal.base, 0.7); // por dentro, para quem olha de cima ou de um prédio mais alto
      quadro(ponto(f, L, topo, -0.12, LX, LZ), ponto(f, 0, topo, -0.12, LX, LZ), ponto(f, 0, topo + h, -0.12, LX, LZ), ponto(f, L, topo + h, -0.12, LX, LZ), 'cor');
    }
  }
  /** Volume solto que só a versão de longe precisa: [x, y, z (centro da base), lx, ly, lz, cor, célula, 'ponta'?], no espaço do prédio. */
  function extra(q, pal) {
    var x0 = q[0] - q[3] / 2, x1 = q[0] + q[3] / 2, z0 = q[2] - q[5] / 2, z1 = q[2] + q[5] / 2, y0 = q[1], y1 = q[1] + q[4], cel = q[7] || 'cor', i, V = [[x1, z0, x0, z0, 0, -1], [x1, z1, x1, z0, 1, 0], [x0, z1, x1, z1, 0, 1], [x0, z0, x0, z1, -1, 0]];
    tingir(q[6] === null ? pal.base : q[6]);
    if (q[8] === 'ponta') { for (i = 0; i < 4; i++) { normal(V[i][4] * 0.8, 0.6, V[i][5] * 0.8); uvs(cel, 0, 0, 1, 1); var a = vert(V[i][0], y0, V[i][1], base.u0, base.v0); vert(V[i][2], y0, V[i][3], base.u1, base.v0); vert(q[0], y1, q[2], (base.u0 + base.u1) / 2, base.v1); I.push(a, a + 1, a + 2); } return; }
    for (i = 0; i < 4; i++) { normal(V[i][4], 0, V[i][5]); quadro([V[i][0], y0, V[i][1]], [V[i][2], y0, V[i][3]], [V[i][2], y1, V[i][3]], [V[i][0], y1, V[i][1]], cel); }
    normal(0, 1, 0); quadro([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], 'cor'); if (y0 > 1) { normal(0, -1, 0); quadro([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 'cor'); }
  }
  function lona(x0, x1, cor, LX, LZ) { // toldo listrado, com a barra caída
    var q = 1.35; tingir(cor); normal(0, 0.8, -0.6);
    quadro(ponto(0, x0, 2.16, q, LX, LZ), ponto(0, x1, 2.16, q, LX, LZ), ponto(0, x1, 2.74, FORA, LX, LZ), ponto(0, x0, 2.74, FORA, LX, LZ), 'toldo');
    normal(0, 0, -1); quadro(ponto(0, x0, 1.94, q, LX, LZ), ponto(0, x1, 1.94, q, LX, LZ), ponto(0, x1, 2.16, q, LX, LZ), ponto(0, x0, 2.16, q, LX, LZ), 'toldo', 0, 0, 1, 0.1);
    normal(0, -1, 0); tingir(cor, 0.5); quadro(ponto(0, x0, 2.73, FORA, LX, LZ), ponto(0, x1, 2.73, FORA, LX, LZ), ponto(0, x1, 2.15, q, LX, LZ), ponto(0, x0, 2.15, q, LX, LZ), 'toldo');
  }
  // Os mesmos frisos, caixas de porta de aço, sacada, marquise e toldo que a casca de verdade tem.
  function relevoReal(p, LX, LZ, pal) {
    var A = p.A, F = p.F || {}, H = ANDAR * (A.pe || 1), n = A.plantas.length, topo = n * H, a, i, L = fileira(p, 0, 0);
    if (A.chapa) return;
    tingir(pal.claro);
    if (!p.telhado) { saliencia(0, -0.05, LX + 0.05, topo + p.alta, topo + p.alta + 0.07, -0.1, 0.2, 'cor', LX, LZ); if (p.est !== 2) saliencia(0, 0, LX, topo - 0.06, topo + 0.1, 0.09, 0.28, 'cor', LX, LZ); }
    else saliencia(0, 0, LX, topo - 0.3, topo - 0.05, 0.09, 0.28, 'cor', LX, LZ);
    if (n > 1) for (a = 1; a < n; a++) saliencia(0, 0, LX, a * H - 0.08, a * H + 0.04, 0.09, 0.21, 'cor', LX, LZ);
    if (A.colado && p.est !== 2) { tingir(p.est === 1 ? pal.claro : pal.base); for (i = 0; i < 2; i++) saliencia(0, i ? LX - 0.26 : 0, i ? LX : 0.26, -0.2, topo - 0.05, 0.09, 0.18, 'cor', LX, LZ, true); }
    tingir(0x868c8b); for (i = 0; i < L.length; i++) if (L.charAt(i) === 'Q' || L.charAt(i) === 'R') saliencia(0, i * CEL + 0.02, i * CEL + 1.98, 2.46, 2.86, 0.09, 0.3, 'cor', LX, LZ);
    if (A.sacada && n > 1) { var s0 = LX - A.sacada[1], s1 = LX - A.sacada[0]; tingir(pal.claro); saliencia(0, s0, s1, 2.86, 3, 0.09, 1.05, 'cor', LX, LZ); tingir(0xffffff); saliencia(0, s0, s1, 3.97, 4.03, 1, 1.05, 'ferro', LX, LZ); for (i = 0; i <= 8; i++) { var tb = s0 + (s1 - s0) * i / 8; normal(0, 0, -1); quadro(ponto(0, tb - 0.014, 3.05, 1.02, LX, LZ), ponto(0, tb + 0.014, 3.05, 1.02, LX, LZ), ponto(0, tb + 0.014, 4, 1.02, LX, LZ), ponto(0, tb - 0.014, 4, 1.02, LX, LZ), 'ferro', 0, 0, 0.1, 0.3); } }
    if (A.letreiroEm && F.nome) { var lt = Construcoes.letreiroDe(p); tingir(lt.cor || 0x6a5238); saliencia(0, LX - lt.x - lt.w / 2, LX - lt.x + lt.w / 2, lt.y - lt.h / 2, lt.y + lt.h / 2, 0.1, 0.25, 'cor', LX, LZ); }
    if (F.toldo && A.toldoEm && (p.feitio >> 5) % 4) lona(LX - A.toldoEm[0] - A.toldoEm[1] / 2, LX - A.toldoEm[0] + A.toldoEm[1] / 2, F.toldo[2], LX, LZ);
    else if (A.colado && p.est === 2 && n > 1) { tingir(0xa9a596); saliencia(0, 0, LX, 2.78, 2.94, 0.09, 1.15, 'cor', LX, LZ); }
  }
  // O que dá volume de perto a um prédio fechado.
  function relevo(p) {
    var A = p.A, LX = A.nx * CEL, LZ = A.nz * CEL, andares = A.plantas.length, a, i, f, topo = andares * ANDAR, pal = p.pal;
    if (A.tenda) return;
    if (p.real) { relevoReal(p, LX, LZ, pal); return; }
    if (!p.casca || p.estilo === 'metal') return;
    tingir(pal.claro);
    if (A.teto === 'laje') { saliencia(0, -0.14, LX + 0.14, topo + p.alta - 0.05, topo + p.alta + 0.09, -0.14, 0.24, 'cor', LX, LZ); saliencia(0, -0.05, LX + 0.05, topo - 0.12, topo + 0.05, 0.09, 0.26, 'cor', LX, LZ); }
    if (andares > 1) saliencia(0, -0.05, LX + 0.05, ANDAR - 0.08, ANDAR + 0.1, 0.09, 0.22, 'cor', LX, LZ);
    for (a = 0; a < andares; a++) for (f = 0; f < 1; f++) {
      var L = fileira(p, a, f), y = a * ANDAR;
      for (i = 0; i < L.length; i++) {
        var l = L.charAt(i), t = i * CEL, r = ac3(p.i, i + 40, a);
        if (l === 'S') { // sacada: laje, guarda-corpo de ferro (barras de verdade)
          tingir(pal.claro, 0.9); saliencia(0, t + 0.1, t + 1.9, y - 0.02, y + 0.12, 0.09, 0.8, 'cor', LX, LZ);
          tingir(0xffffff); saliencia(0, t + 0.12, t + 1.88, y + 0.98, y + 1.04, 0.74, 0.79, 'ferro', LX, LZ, true);
          for (var b = 0; b < 8; b++) { var tb = t + 0.14 + b * 0.246, w = 0.028; normal(0, 0, -1); quadro(ponto(0, tb - w / 2, y + 0.1, 0.765, LX, LZ), ponto(0, tb + w / 2, y + 0.1, 0.765, LX, LZ), ponto(0, tb + w / 2, y + 1, 0.765, LX, LZ), ponto(0, tb - w / 2, y + 1, 0.765, LX, LZ), 'ferro', 0, 0, 0.1, 0.3); }
          for (b = 0; b < 2; b++) saliencia(0, t + (b ? 1.85 : 0.12), t + (b ? 1.88 : 0.15), y + 0.98, y + 1.04, 0.09, 0.76, 'ferro', LX, LZ, true);
        } else if (l === 'J' && a) { tingir(pal.claro, 0.92); saliencia(0, t + 0.36, t + 1.64, y + 0.86, y + 0.95, 0.09, 0.2, 'cor', LX, LZ); if (r < 0.12) { tingir(0xffffff, 0.8); saliencia(0, t + 0.62, t + 1.3, y + 0.24, y + 0.7, 0.09, 0.42, 'zinco', LX, LZ); } } // peitoril e, em algumas, a caixa do ar
        else if (!a && (l === 'E' || l === 'e')) { tingir(0x6a7073); saliencia(0, t + 0.06, t + 1.94, 2.28, 2.56, 0.09, 0.3, 'cor', LX, LZ); }
        else if (!a && (l === 'P' || l === 'B')) { tingir(0xb5b0a4); saliencia(0, t + 0.3, t + 1.7, -0.2, 0.07, 0.09, 0.5, 'cor', LX, LZ, true); }
      }
    }
    if (p.marquise) { tingir(pal.claro, 0.8); saliencia(0, 0.1, LX - 0.1, 2.72, 2.88, 0.09, 1.15, 'cor', LX, LZ); }
    else if (p.lona) lona(0.4, LX - 0.4, p.lona, LX, LZ);
    if (A.teto === 'laje' && ac3(p.i, 9, 9) < 0.6) { var tx = 1.4 + ac3(p.i, 2, 6) * (LX - 3), tz = LZ - 2.2; extra([tx, topo + 0.05, tz, 1.5, 0.9, 1.5, 0x8d8a80], pal); extra([tx, topo + 0.95, tz, 1.15, 0.95, 1.15, 0x5f7f92], pal); }
  }

  // Um prédio fechado nasce de poucos números do mapa; o resto sai do acaso, estável.
  var LONAS = [0x8e4a40, 0x4f6f62, 0x3f5f78, 0xa8842f, 0x6d5a76];
  /** Planta fictícia de um prédio fechado de nx × nz células. As letras novas são só da fachada. */
  function plantaFechada(i, nx, nz, andares, comercio, metal, placa) {
    var P = [], a, k, j;
    for (a = 0; a < andares; a++) {
      var pl = [], fr = '+', fu = '+', sac = ac3(i, 7, 1) < (placa ? 0.4 : 0.6) && !metal && !(placa && a === 1), /* a sacada taparia o nome da loja */ mod = ac3(i, 3, 8);
      for (k = 0; k < nx; k++) {
        var r = ac3(i, k, a + 11);
        if (metal) fr += (a ? (k % 2 ? 'J' : '#') : k === (nx >> 1) || k === (nx >> 1) - 1 ? 'G' : r < 0.25 ? 'J' : '#') + '+';
        else if (!a) fr += (comercio ? (k === (i % nx) && nx > 2 ? 'P' : r < 0.56 ? 'E' : r < 0.66 ? 'e' : r < 0.92 ? 'T' : 'B') : k === (i % nx) ? 'P' : k === nx - 1 && nx > 3 && mod < 0.4 ? 'G' : r < 0.72 ? 'J' : '#') + '+';
        else fr += (sac && (k === 1 || k === nx - 2) ? 'S' : mod > 0.86 && k === nx - 1 ? 'C' : r < 0.84 ? 'J' : '#') + '+';
        fu += (ac3(i, k + 20, a) < 0.45 ? 'J' : '#') + '+';
      }
      pl.push(fr); for (j = 1; j < nz * 2; j++) pl.push(j % 2 ? '#' + Array(nx * 2).join(' ') + '#' : Array(nx + 1).join('+ ') + '+'); pl.push(fu); P.push(pl);
    }
    return P;
  }
  /** O arquétipo de um fechado, para 46-construcoes.js pôr na lista de prédios. */
  function fechado(i, nx, nz, andares, uso) {
    var metal = uso === 'galpao', casa = uso === 'casa';
    return { nx: nx, nz: nz, plantas: plantaFechada(i, nx, nz, andares, !metal && !casa && (uso !== '' || ac3(i, 1, 1) < 0.45), metal, uso && !metal && !casa), teto: metal || casa || (andares < 3 && ac3(i, 5, 5) < 0.4) ? 'telhado' : 'laje', letreiro: uso && !metal && !casa ? 1 : 0, casca: 1, metal: metal };
  }

  function preparar(p) { // o que não depende da planta
    var A = p.A, r = ac3(p.i, 1, 7);
    p.pal = A.paleta || Construcoes.reboco(p.cor); p.loja = !!(A.letreiro || A.vitrine); p.alta = A.teto === 'laje' ? (p.casca ? [0.85, 0.5, 1.25][p.i % 3] : 0.85) : 0;
    p.real = !!A.casca; p.est = A.estilo !== undefined && p.real ? A.estilo : p.feitio % 3; p.telhado = p.real ? !!A.chapa || !!A.queda && !A.colado || !!A.telhado && p.est === 1 : A.teto === 'telhado'; p.queda = p.real ? A.queda || 0 : 0;
    if (p.real && !p.telhado) p.alta = [0.95, 1.05, 0.8][p.est];
    p.estilo = A.metal || p.real && A.chapa ? 'metal' : p.pal.tipo === 'tabua' ? 'tabua' : A.estilo || (p.casca ? (A.plantas.length > 2 ? 'moderno' : ['casario', '', 'deco', '', 'casario', ''][Math.floor(r * 5.99)]) : ''); p.colado = !!(p.real && A.colado || p.casca && !A.metal || A.colado);
    if (p.casca && A.letreiro) { p.marquise = r < 0.3; p.lona = r > 0.62 ? LONAS[p.i % 5] : 0; }
  }
  function chave(cx, cz) { return (cx + 512) * 1024 + cz + 512; }
  function comecar() {
    F.lista = Construcoes.predios().filter(function (p) { return p.urbano; }); F.grupos.clear();
    P = []; N = []; U = []; K = []; I = []; nv = 0; base = {};
  }
  function montarUm(p) {
    preparar(p); base.y = Construcoes.piso(p);
    p.fx = { i0: I.length, i1: 0, i2: 0, some: false };
    corpo(p); p.fx.i1 = I.length; relevo(p); p.fx.i2 = I.length;
    var cx = Math.floor(p.x / 64), cz = Math.floor(p.z / 64), k = chave(cx, cz), g = F.grupos.get(k), R = Math.hypot(p.hx, p.hz) + p.A.plantas.length * 2;
    if (!g) F.grupos.set(k, g = { cx: cx, cz: cz, l: [], vista: false, esfera: new THREE.Sphere(new THREE.Vector3((cx + 0.5) * 64, base.y + 5, (cz + 0.5) * 64), 0) });
    g.l.push(p); g.esfera.radius = Math.max(g.esfera.radius, Math.hypot(p.x - g.esfera.center.x, p.z - g.esfera.center.z) + R);
  }
  function terminar() {
    if (!nv) return;
    var g = new THREE.BufferGeometry(), u = new Uint16Array(U.length), i;
    for (i = 0; i < U.length; i++) u[i] = Math.round(U[i] * 65535);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(K), 4, true));
    F.todos = nv > 65535 ? new Uint32Array(I) : new Uint16Array(I);
    g.setIndex(new THREE.BufferAttribute(new F.todos.constructor(I.length), 1).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    var m = F.malha = new THREE.Mesh(g, material()); m.name = 'fachadas'; m.matrixAutoUpdate = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.semSombra = true; m.visible = false;
    Palco.cena.add(m); P = N = U = K = I = null; F.semente = Mundo.semente; F.marca = -1;
  }
  function desfazer() { if (F.malha) { Palco.cena.remove(F.malha); F.malha.geometry.dispose(); F.malha = null; } }

  // ── o que se desenha ───────────────────────────────────────────────────────────────────────
  var frusto = new THREE.Frustum(), vp = new THREE.Matrix4();
  /** O prédio de verdade está de pé (sim = false) ou a fachada tem de voltar (sim = true). */
  function cobrir(p, sim) { if (p.fx && p.fx.some === sim) { p.fx.some = !sim; F.marca = -1; } }
  function escolher(camera) {
    if (!F.malha) return;
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frusto.setFromProjectionMatrix(vp);
    var marca = 17, k = 1;
    F.grupos.forEach(function (g) { g.vista = Pedacos.pronto(g.cx, g.cz) && frusto.intersectsSphere(g.esfera); marca = Math.imul(marca ^ (g.vista ? k : 0), 16777619) ^ k; k++; });
    var J = Jogador.pos; marca = (marca ^ Math.imul(Math.round(J.x / 6) * 512 + Math.round(J.z / 6), 40503)) >>> 0; // andou 6 m: o relevo dos vizinhos muda
    if (marca === F.marca) return;
    F.marca = marca;
    var ix = F.malha.geometry.index, a = ix.array, T = F.todos, n = 0;
    F.grupos.forEach(function (g) {
      if (!g.vista) return;
      for (var i = 0; i < g.l.length; i++) {
        var p = g.l[i], f = p.fx; if (f.some) continue;
        var dx = p.x - J.x, dz = p.z - J.z, fim = f.i2 > f.i1 && dx * dx + dz * dz < F.perto * F.perto ? f.i2 : f.i1;
        for (var v = f.i0; v < fim; v++) a[n++] = T[v];
      }
    });
    F.tris = n / 3; F.malha.geometry.setDrawRange(0, n); F.malha.visible = n > 0;
    if (n) { ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true; }
  }
  Palco.aoDesenhar(escolher);

  Sistemas.registrar({
    nome: 'fachadas', ordem: 61,
    aquece: function () {
      var L = [abrirTela], i, l;
      for (i = 0; i < NOMES.length; i += 3) (function (i0) { L.push(function () { for (var k = i0; k < i0 + 3 && k < NOMES.length; k++) pintarCelula(tela.g, tela.k, NOMES[k]); }); })(i);
      for (l = 0; l < 4; l++) L.push(recolher.bind(null, l));
      L.push(function () { tela = null; comecar(); });
      for (i = 0; i < 16; i++) (function (parte) { L.push(function () { var n = Math.ceil(F.lista.length / 16); for (var k = parte * n; k < (parte + 1) * n && k < F.lista.length; k++) montarUm(F.lista[k]); }); })(i);
      L.push(terminar);
      return L;
    },
    atualizar: function (dt) {
      if (F.semente !== null && F.semente !== Mundo.semente && Construcoes.predios().length) { desfazer(); comecar(); F.lista.forEach(montarUm); terminar(); }
      F.relogio -= dt; if (F.relogio > 0) return; F.relogio = 0.5;
      F.perto = PERTO[Palco.info().qualidade] || 30;
    },
    descartar: function () { desfazer(); if (F.material) { F.material.dispose(); F.tex.dispose(); F.material = F.tex = null; } },
  });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.fachadas = {
    resumo: function () { return { predios: F.lista.length, triangulos: F.tris, vertices: F.malha ? F.malha.geometry.attributes.position.count : 0, total: F.todos ? F.todos.length / 3 : 0 }; },
    lista: function () { return F.lista.map(function (p) { return { id: p.id, arq: p.arq, casca: !!p.casca, x: p.x, z: p.z, some: p.fx && p.fx.some, tris: p.fx ? [(p.fx.i1 - p.fx.i0) / 3, (p.fx.i2 - p.fx.i1) / 3] : null }; }); },
    atlas: function () { var c = document.createElement('canvas'); c.width = TL; c.height = TA; var g = c.getContext('2d'), d = g.createImageData(TL, TA); d.data.set(F.dados); for (var i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', 0.9); },
  };
  return { cobrir: cobrir, fechado: fechado, get triangulos() { return F.tris; } };
})();
