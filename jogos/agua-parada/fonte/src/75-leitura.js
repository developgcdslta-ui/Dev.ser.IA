// Ler um papel (`Leitura`) e folhear o diário (`Diario`): plano 50 §4.8. Quem abre já parou o jogo; aqui só se desenha e
// se devolve a vez com `fim()`, uma vez só, seja qual for o jeito de fechar.
//
// Cada papel tem um corpo de DOM (o texto, nítido em qualquer tela) por cima de um `canvas` com a matéria dele: fibra,
// vinco, mancha de umidade, borda gasta, fita, clipe. A ordem importa: primeiro o texto se ajusta ao papel, depois o papel
// é pintado em volta do texto (as pautas do caderno caem na linha de base, a tinta da placa escorre das palavras).
// O sorteio sai do número do bilhete: o mesmo papel tem sempre a mesma mancha.
var Papeis = (function () {
  var MARGEM = 30;                                         // sobra do canvas em volta do papel: sombra, fita e clipe passam da borda
  var nuvem = null, grao = null, falha = '';
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function pontos(n, s, fn) { var c = tela(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), i; for (i = 0; i < n * n; i++) fn(im.data, i * 4, s); g.putImageData(im, 0, 0); return c; }
  /** Os três ladrilhos que dão matéria a tudo: a nuvem (manchas largas), o grão e a falha da tinta (máscara). */
  function preparar() {
    if (nuvem) return;
    var s = Sorte.de(75, 1, 9), g, a, b;
    a = pontos(9, s, function (d, i, r) { d[i] = 96; d[i + 1] = 66; d[i + 2] = 26; d[i + 3] = r() * 120; });
    b = pontos(34, s, function (d, i, r) { d[i] = 80; d[i + 1] = 60; d[i + 2] = 30; d[i + 3] = r() * 70; });
    nuvem = tela(256, 256); g = nuvem.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, 256, 256); g.drawImage(b, 0, 0, 256, 256);
    grao = pontos(160, s, function (d, i, r) { var n = r(), v = n < 0.5 ? 40 : 255; d[i] = v; d[i + 1] = v * 0.93; d[i + 2] = v * 0.8; d[i + 3] = Math.pow(Math.abs(n - 0.5) * 2, 3) * 30; });
    a = pontos(110, s, function (d, i, r) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 150 + r() * 260; });
    b = tela(150, 150); g = b.getContext('2d'); g.drawImage(a, 0, 0, 150, 150); g.globalCompositeOperation = 'destination-out';
    for (var i = 0; i < 260; i++) { g.globalAlpha = s() * 0.7; g.beginPath(); g.arc(s() * 150, s() * 150, 0.3 + s() * 1.1, 0, 7); g.fill(); }
    try { falha = 'url(' + b.toDataURL('image/png') + ')'; } catch (e) { falha = 'none'; }
  }

  // ── o que envelhece um papel ─────────────────────────────────────────────────────────────
  /** Contorno irregular. amp = [cima, direita, baixo, esquerda] em px; canto = [qual, tamanho] tira uma ponta (orelha). */
  function contorno(s, w, h, amp, passo, canto) {
    var P = new Path2D(), primeiro = true, q = canto ? canto[0] : -1, c = canto ? canto[1] : 0;
    function lado(x0, y0, x1, y1, nx, ny, a) {
      var L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / passo)), f = s() * 6, i, k, d;
      for (i = 0; i <= n; i++) { k = i / n; d = a * ((s() - 0.5) + Math.sin(k * 9 + f) * 0.35); if (primeiro) P.moveTo(x0, y0); else P.lineTo(x0 + (x1 - x0) * k + nx * d, y0 + (y1 - y0) * k + ny * d); primeiro = false; }
    }
    lado(q === 0 ? c : 0, 0, q === 1 ? w - c : w, 0, 0, 1, amp[0]); lado(w, q === 1 ? c : 0, w, q === 2 ? h - c : h, 1, 0, amp[1]);
    lado(q === 2 ? w - c : w, h, q === 3 ? c : 0, h, 0, 1, amp[2]); lado(0, q === 3 ? h - c : h, 0, q === 0 ? c : 0, 1, 0, amp[3]);
    P.closePath(); P.corte = s();                            // que pedaço da nuvem mancha esta folha
    return P;
  }
  function mancha(g, s, x, y, r, cor, forca) {
    var P = new Path2D(), a = s() * 6, b = s() * 6, i, n = 46, t, d, m = g.createRadialGradient(x, y, r * 0.1, x, y, r * 1.12);
    for (i = 0; i < n; i++) { t = i / n * Math.PI * 2; d = r * (1 + 0.11 * Math.sin(3 * t + a) + 0.06 * Math.sin(5 * t + b) + 0.035 * (s() - 0.5)); P[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * d, y + Math.sin(t) * d); }
    P.closePath();
    m.addColorStop(0, 'rgba(' + cor + ',' + 0.05 * forca + ')'); m.addColorStop(0.7, 'rgba(' + cor + ',' + 0.1 * forca + ')'); m.addColorStop(1, 'rgba(' + cor + ',' + 0.24 * forca + ')');
    g.fillStyle = m; g.fill(P);
    g.strokeStyle = 'rgba(' + cor + ',' + 0.34 * forca + ')'; g.lineWidth = 1.1; g.stroke(P); g.strokeStyle = 'rgba(' + cor + ',' + 0.1 * forca + ')'; g.lineWidth = 4; g.stroke(P);
  }
  /** Até onde a água subiu: a linha de maré que todo papel do vale tem. */
  function mare(g, s, w, h, alto, cor, forca) {
    for (var k = 0; k < 2; k++) {
      var P = new Path2D(), f = s() * 6, x, y, A = alto * (1 - k * 0.42); P.moveTo(-9, h + 9);
      for (x = -8; x <= w + 8; x += 7) { y = h - A * (0.62 + 0.3 * Math.sin(x / w * 3.4 + f) + 0.1 * Math.sin(x / 31 + f * 2)) - s() * 1.6; P.lineTo(x, y); }
      P.lineTo(w + 9, h + 9); P.closePath();
      var m = g.createLinearGradient(0, h - A, 0, h); m.addColorStop(0, 'rgba(' + cor + ',' + 0.2 * forca + ')'); m.addColorStop(0.3, 'rgba(' + cor + ',' + 0.07 * forca + ')'); m.addColorStop(1, 'rgba(' + cor + ',' + 0.2 * forca + ')');
      g.fillStyle = m; g.fill(P); g.strokeStyle = 'rgba(' + cor + ',' + 0.36 * forca + ')'; g.lineWidth = 1.2; g.stroke(P);
    }
  }
  function vinco(g, x0, y0, x1, y1, forca) {
    var L = Math.hypot(x1 - x0, y1 - y0), m;
    g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0));
    m = g.createLinearGradient(0, -13, 0, 13); m.addColorStop(0, 'rgba(60,42,16,0)'); m.addColorStop(0.46, 'rgba(60,42,16,' + 0.15 * forca + ')'); m.addColorStop(0.49, 'rgba(50,34,12,' + 0.34 * forca + ')'); m.addColorStop(0.53, 'rgba(255,252,238,' + 0.6 * forca + ')'); m.addColorStop(0.7, 'rgba(255,252,238,' + 0.16 * forca + ')'); m.addColorStop(1, 'rgba(255,252,238,0)');
    g.fillStyle = m; g.fillRect(0, -13, L, 26); g.restore();
  }
  /** Folha que já foi amassada: planos largos de luz e sombra (pintados pequenos e esticados, para saírem macios) e quinas curtas. */
  function amassado(g, s, w, h, n, forca) {
    var c = tela(w / 7, h / 7), p = c.getContext('2d'), i, x, y, a, r, m, luz, L;
    p.scale(1 / 7, 1 / 7);
    for (i = 0; i < n; i++) {
      x = s() * w; y = s() * h; a = s() * 6.3; r = 60 + s() * 150; luz = i % 2 ? '255,253,242' : '58,40,14';
      m = p.createLinearGradient(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r); m.addColorStop(0, 'rgba(' + luz + ',' + (i % 2 ? 0.5 : 0.26) * forca + ')'); m.addColorStop(1, 'rgba(' + luz + ',0)');
      p.fillStyle = m; p.beginPath(); p.moveTo(x - Math.sin(a) * r, y + Math.cos(a) * r); p.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); p.fill();
    }
    g.save(); g.globalAlpha = 0.62; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); g.restore();
    for (i = 0; i < n * 0.8; i++) {                       // a quina: sombra de um lado, luz do outro, sumindo nas pontas
      x = s() * w; y = s() * h; a = s() * 6.3; L = 24 + s() * 90; g.save(); g.translate(x, y); g.rotate(a);
      [['58,40,14', 0.2, 0], ['255,253,242', 0.42, 1.2]].forEach(function (q) { m = g.createLinearGradient(0, 0, L, 0); m.addColorStop(0, 'rgba(' + q[0] + ',0)'); m.addColorStop(0.5, 'rgba(' + q[0] + ',' + q[1] * forca + ')'); m.addColorStop(1, 'rgba(' + q[0] + ',0)'); g.strokeStyle = m; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, q[2]); g.quadraticCurveTo(L * 0.5, q[2] + (i % 3 - 1) * 5, L, q[2]); g.stroke(); });
      g.restore();
    }
  }
  /** Põe a folha: sombra no escuro, cor, nuvem, grão, luz de cima e a borda escurecida. Devolve com o recorte ligado (g.restore() solta). */
  function base(g, P, w, h, cor, o) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.62)'; g.shadowBlur = 20 * g.escala; g.shadowOffsetY = 7 * g.escala; g.fillStyle = cor; g.fill(P); g.restore();
    if (o.miolo) { g.fillStyle = o.miolo; g.fill(P); }
    g.save(); g.clip(P);
    g.fillStyle = cor; g.fillRect(-9, -9, w + 18, h + 18);
    g.globalAlpha = o.nuvem === undefined ? 0.5 : o.nuvem; g.save(); if (o.vira) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(nuvem, (P.corte || 0) * 120, (P.corte || 0) * 397 % 100, 136, 136, -12, -12, w + 24, h + 24); g.restore();
    g.globalAlpha = 1; g.fillStyle = g.createPattern(grao, 'repeat'); g.fillRect(-9, -9, w + 18, h + 18);
    var m = g.createLinearGradient(0, 0, w * 0.35, h); m.addColorStop(0, 'rgba(255,253,240,.34)'); m.addColorStop(0.45, 'rgba(255,250,230,0)'); m.addColorStop(1, 'rgba(66,46,16,.2)'); g.fillStyle = m; g.fillRect(-9, -9, w + 18, h + 18);
  }
  /** nuvem, grão e luz numa folha já recortada (o diário tem duas) */
  function tinge(g, w, h, vira) {
    g.globalAlpha = 0.4; g.save(); if (vira) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(nuvem, -9, -9, w + 18, h + 18); g.restore(); g.globalAlpha = 1; g.fillStyle = g.createPattern(grao, 'repeat'); g.fillRect(-9, -9, w + 18, h + 18);
  }
  function fibras(g, s, w, h, n, cor) { g.strokeStyle = cor; g.lineWidth = 0.7; for (var i = 0; i < n; i++) { var x = s() * w, y = s() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s() * 12 - 6, y + s() * 12 - 6, x + s() * 20 - 10, y + s() * 20 - 10); g.stroke(); } }
  function gasta(g, P, forca) { [[34, 0.05], [16, 0.07], [6, 0.13], [2, 0.3]].forEach(function (b) { g.strokeStyle = 'rgba(86,58,22,' + b[1] * forca + ')'; g.lineWidth = b[0]; g.stroke(P); }); }
  function pingos(g, s, w, h, n, cor) { g.fillStyle = cor; for (var i = 0; i < n; i++) { g.beginPath(); g.arc(s() * w, s() * h, 0.4 + s() * s() * 2.2, 0, 7); g.fill(); } }

  // ── o que prende ─────────────────────────────────────────────────────────────────────────
  function fita(g, s, x, y, w, h, giro) {
    var i, m; g.save(); g.translate(x, y); g.rotate(giro);
    g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); for (i = 0; i <= 6; i++) g.lineTo(w / 2 + (i % 2 ? 2.6 : -0.6), -h / 2 + h * i / 6); g.lineTo(-w / 2, h / 2); for (i = 6; i >= 0; i--) g.lineTo(-w / 2 - (i % 2 ? 2.6 : -0.6), -h / 2 + h * i / 6); g.closePath();
    g.save(); g.shadowColor = 'rgba(30,18,4,.45)'; g.shadowBlur = 5 * g.escala; g.shadowOffsetY = 1.5 * g.escala; g.fillStyle = 'rgba(214,194,138,.8)'; g.fill(); g.restore(); g.clip();
    m = g.createLinearGradient(0, -h / 2, 0, h / 2); m.addColorStop(0, 'rgba(255,248,214,.5)'); m.addColorStop(0.3, 'rgba(255,248,214,.12)'); m.addColorStop(0.75, 'rgba(120,92,40,.1)'); m.addColorStop(1, 'rgba(110,80,30,.3)'); g.fillStyle = m; g.fillRect(-w, -h, w * 2, h * 2);
    for (i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(255,252,230,.2)' : 'rgba(110,84,36,.12)'; g.fillRect(-w / 2 + s() * w, -h / 2, 0.6 + s() * 3, h); }
    g.restore();
  }
  function tacha(g, x, y, cor) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 5 * g.escala; g.shadowOffsetX = 3 * g.escala; g.shadowOffsetY = 5 * g.escala; g.fillStyle = cor; g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.fill(); g.restore();
    var m = g.createRadialGradient(x - 3, y - 4, 0.5, x, y, 9); m.addColorStop(0, 'rgba(255,255,255,.95)'); m.addColorStop(0.22, 'rgba(255,255,255,.3)'); m.addColorStop(0.6, 'rgba(255,255,255,0)'); m.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = m; g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 5.2, 0, 7); g.stroke();
  }
  function clipe(g, x, y, giro, t) {
    g.save(); g.translate(x, y); g.rotate(giro); g.scale(t, t); g.lineCap = g.lineJoin = 'round';
    var P = new Path2D('M7 6V47a8.500 8.500 0 0 1-17 0V-4a6 6 0 0 1 12 0V41a3 3 0 0 1-6 0V8');
    [[4.6, 'rgba(40,24,8,.32)', 1.6, 2.4], [3.4, '#4d5254', 0, 0], [2.2, '#9da4a5', -0.3, -0.3], [0.8, '#f1f4f2', -0.7, -0.5]].forEach(function (c) { g.save(); g.translate(c[2], c[3]); g.lineWidth = c[0]; g.strokeStyle = c[1]; g.stroke(P); g.restore(); });
    g.restore();
  }
  function furo(g, x, y, r) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); g.strokeStyle = 'rgba(70,46,16,.4)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r + 0.4, 0, 7); g.stroke(); }
  function orelha(g, w, h, c) {   // canto de baixo à direita dobrado para a frente
    var m = g.createLinearGradient(w - c, h - c, w - c * 0.45, h - c * 0.45);
    g.save(); g.shadowColor = 'rgba(30,18,4,.55)'; g.shadowBlur = 6 * g.escala; g.shadowOffsetX = -2 * g.escala; g.shadowOffsetY = -1 * g.escala; m.addColorStop(0, '#efe7cf'); m.addColorStop(0.55, '#dccfa9'); m.addColorStop(1, '#a8946a');
    g.fillStyle = m; g.beginPath(); g.moveTo(w - c, h); g.lineTo(w - c * 0.96, h - c * 0.9); g.quadraticCurveTo(w - c * 0.92, h - c * 0.97, w - c * 0.86, h - c * 0.96); g.lineTo(w, h - c); g.closePath(); g.fill(); g.restore();
  }
  function linha(g, x0, y0, x1, y1, cor, larg) { g.strokeStyle = cor; g.lineWidth = larg || 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

  // ── cada matéria ─────────────────────────────────────────────────────────────────────────
  // m = { linhas: [y…] da linha de base, passo, x (margem do texto), meio, colunas: [x…], topo, palavras: [[x, y, w]…], k, feitio }
  var UMIDO = '104,74,30', VERDE = '58,72,40';
  var PINTAR = {
    caderno: function (g, s, w, h, m) {
      var P = contorno(s, w, h, [1, 1.6, 2, 0], 9, [2, 26 + s() * 12]), i, y, passo = 19 * m.k, F = m.feitio;
      base(g, P, w, h, F.cor || '#f3eddb', { vira: s() < 0.5 }); fibras(g, s, w, h, 90, 'rgba(90,70,30,.09)');
      for (y = m.linhas[0] - m.passo; y > 20 * m.k; y -= m.passo) i = y;
      for (y = i || m.linhas[0]; y < h + 4; y += m.passo) linha(g, -4, y + 3.5, w + 4, y + 3.5, 'rgba(74,112,158,.42)', 1);
      linha(g, m.x - 13 * m.k, -4, m.x - 13 * m.k, h + 4, 'rgba(186,64,58,.5)', 1.2); linha(g, m.x - 16 * m.k, -4, m.x - 16 * m.k, h + 4, 'rgba(186,64,58,.28)', 1);
      mare(g, s, w, h, (26 + s() * 34) * m.k, UMIDO, 0.9); mancha(g, s, w * (0.72 + s() * 0.3), h * (s() * 0.3), (30 + s() * 34) * m.k, UMIDO, 0.8);
      amassado(g, s, w, h, 26, 1); i = h * (0.36 + s() * 0.26); vinco(g, -5, i, w + 5, i + s() * 8 - 4, 0.62); if (s() < 0.6) { i = w * (0.34 + s() * 0.34); vinco(g, i, -5, i + s() * 14 - 7, h + 5, 0.5); }
      gasta(g, P, 0.9); pingos(g, s, w, h, 34, 'rgba(80,54,20,.3)');
      g.restore();
      // a espiral: cada furo rasgou até a borda quando a folha foi arrancada
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
      for (y = passo * 0.7; y < h - 6; y += passo) { F = 1 + s() * 2; g.beginPath(); g.moveTo(-9, y - 1 - F); g.lineTo(5 * m.k, y - 3.4 * m.k + s()); g.arc(9 * m.k, y, 3.9 * m.k, -2, 2); g.lineTo(3 * m.k, y + 3 * m.k - s()); g.lineTo(-9, y + F); g.fill(); }
      g.restore();
      orelha(g, w, h, 30 * m.k);
    },
    crianca: function (g, s, w, h, m) {
      var P = contorno(s, w, h, [2, 1, 1.4, 1], 9, null), x;
      base(g, P, w, h, '#f7f3e6', { vira: s() < 0.5, nuvem: 0.42 }); fibras(g, s, w, h, 130, 'rgba(110,86,40,.1)');
      mancha(g, s, w * 0.06, h * 0.96, 58 * m.k, UMIDO, 0.9); mancha(g, s, w * 0.93, h * 0.05, 46 * m.k, UMIDO, 0.7); mancha(g, s, w * (0.3 + s() * 0.3), h * 1.02, 34 * m.k, '70,96,120', 0.8);
      amassado(g, s, w, h, 30, 0.9); vinco(g, w / 2 + 3, -5, w / 2 - 2, h + 5, 0.75); vinco(g, -5, h / 2 - 2, w + 5, h / 2 + 3, 0.7);
      gasta(g, P, 0.8); pingos(g, s, w, h, 20, 'rgba(80,54,20,.25)');
      // dedo de criança: a ponta do lápis de cor esfregada
      ['196,60,44', '44,98,160', '216,160,40'].forEach(function (c) { var a = s() * w, b = s() < 0.5 ? 12 : h - 14, q = g.createRadialGradient(a, b, 1, a, b, 15 * m.k); q.addColorStop(0, 'rgba(' + c + ',.17)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(a - 40, b - 40, 80, 80); });
      g.restore();
      for (x = 18 * m.k; x < w - 8; x += 21 * m.k) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(x, 8.5 * m.k, 3.3 * m.k, 0, 7); if (s() < 0.55) { g.moveTo(x - 1.4, -9); g.lineTo(x + 1 + s() * 2, -9); g.lineTo(x + 2, 8); g.lineTo(x - 2, 8); } g.fill(); g.restore(); }
    },
    aviso: function (g, s, w, h, m) {
      var F = m.feitio, papelao = F.fundo === 'papelao', P = contorno(s, w, h, papelao ? [3, 4, 3, 4] : [1.4, 1.6, 1.4, 1.6], papelao ? 7 : 16, null), x, i, c, q;
      if (papelao) {   // a espessura da chapa aparece embaixo: a onda entre as duas capas
        g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 20 * g.escala; g.shadowOffsetY = 8 * g.escala; g.fillStyle = '#6d4d29'; g.fillRect(3, 8, w - 6, h - 1); g.restore();
        g.strokeStyle = '#c09a66'; g.lineWidth = 1.5; g.beginPath(); for (x = 4; x < w - 4; x += 2) g.lineTo(x, h + 3 + Math.sin(x * 0.75) * 2.4); g.stroke();
        base(g, P, w, h, '#b98f5a', { nuvem: 0.85 });
        for (x = -4; x < w + 6; x += 6.2) { g.fillStyle = 'rgba(70,42,12,.085)'; g.fillRect(x, -9, 2.4, h + 18); g.fillStyle = 'rgba(255,232,186,.1)'; g.fillRect(x + 2.6, -9, 1.6, h + 18); }
        fibras(g, s, w, h, 260, 'rgba(66,38,10,.17)'); fibras(g, s, w, h, 160, 'rgba(255,236,196,.2)');
        // um canto em que a capa saiu e a onda ficou à mostra
        c = new Path2D(); var X = w - 118 * m.k, Y = h; c.moveTo(X, Y + 9); for (i = 0; i <= 16; i++) c.lineTo(X + i / 16 * 134 * m.k, Y - Math.sin(Math.min(1, i / 9) * 1.57) * 30 * m.k - s() * 5); c.lineTo(w + 20, h + 20); c.closePath();
        g.save(); g.clip(c); g.fillStyle = '#8f683a'; g.fillRect(X - 9, h - 60 * m.k, 200, 100); for (x = X - 6; x < w + 9; x += 6.2) { q = g.createLinearGradient(x, 0, x + 6.2, 0); q.addColorStop(0, 'rgba(50,28,6,.6)'); q.addColorStop(0.5, 'rgba(238,200,140,.55)'); q.addColorStop(1, 'rgba(50,28,6,.6)'); g.fillStyle = q; g.fillRect(x, h - 60 * m.k, 6.2, 100); } g.restore();
        g.strokeStyle = 'rgba(244,216,166,.8)'; g.lineWidth = 1.4; g.stroke(c); g.strokeStyle = 'rgba(52,30,8,.35)'; g.lineWidth = 3; g.stroke(c);
        // marca de quem carregou a caixa: setas e taça de papelão, apagadas
        g.save(); g.globalAlpha = 0.2; g.strokeStyle = g.fillStyle = '#4a2c0c'; g.lineWidth = 3 * m.k; g.translate(w - 66 * m.k, 20 * m.k); for (i = 0; i < 2; i++) { g.beginPath(); g.moveTo(i * 24 * m.k, 34 * m.k); g.lineTo(i * 24 * m.k, 8 * m.k); g.stroke(); g.beginPath(); g.moveTo((i * 24 - 8) * m.k, 12 * m.k); g.lineTo(i * 24 * m.k, 0); g.lineTo((i * 24 + 8) * m.k, 12 * m.k); g.fill(); } g.fillRect(-9 * m.k, 39 * m.k, 42 * m.k, 3 * m.k); g.restore();
      } else { base(g, P, w, h, F.cor || '#e6dcb4', { nuvem: 0.45, vira: s() < 0.5 }); fibras(g, s, w, h, 200, 'rgba(110,80,30,.13)'); }
      mare(g, s, w, h, (28 + s() * 26) * m.k, papelao ? '62,38,12' : UMIDO, 1); mancha(g, s, w * (0.04 + s() * 0.1), h * 0.12, (44 + s() * 22) * m.k, papelao ? '62,38,12' : UMIDO, 1);
      amassado(g, s, w, h, 20, papelao ? 0.9 : 1.1); if (!papelao) { vinco(g, w * 0.5, -5, w * 0.503, h + 5, 0.62); vinco(g, -5, h * 0.5, w + 5, h * 0.497, 0.5); }
      gasta(g, P, 1.1); pingos(g, s, w, h, 60, 'rgba(56,34,10,.34)'); g.restore();
      if (F.prende === 'tacha') { tacha(g, 17 * m.k, 16 * m.k, '#b23a26'); tacha(g, w - 18 * m.k, 15 * m.k, '#d9a32a'); tacha(g, w - 16 * m.k, h - 17 * m.k, '#3e6d78'); } else {
        c = 66 * m.k; q = 23 * m.k; fita(g, s, 15 * m.k, 12 * m.k, c, q, -0.74); fita(g, s, w - 14 * m.k, 13 * m.k, c, q, 0.8); fita(g, s, 14 * m.k, h - 13 * m.k, c, q, 0.7); if (s() < 0.6) fita(g, s, w - 15 * m.k, h - 12 * m.k, c, q, -0.76);
      }
    },
    oficial: function (g, s, w, h, m) {
      var P = contorno(s, w, h, [1, 1, 1, 1], 22, [2, 24]);
      base(g, P, w, h, '#eeefe9', { nuvem: 0.4, vira: s() < 0.5 }); fibras(g, s, w, h, 60, 'rgba(90,76,46,.1)');
      // o papel timbrado traz a onda do vale em marca-d'água
      g.save(); g.globalAlpha = 0.055; g.strokeStyle = '#24483f'; g.lineWidth = 9 * m.k; g.lineCap = 'round'; for (var i = 0; i < 4; i++) { g.beginPath(); for (var x = -90; x <= 90; x += 6) g.lineTo(w * 0.5 + x * m.k * 1.3, h * 0.56 + i * 27 * m.k + Math.sin(x / 19) * 10 * m.k); g.stroke(); } g.restore();
      mancha(g, s, w * (0.9 + s() * 0.1), h * (0.78 + s() * 0.2), (56 + s() * 26) * m.k, UMIDO, 0.95); mancha(g, s, w * (0.02 + s() * 0.08), h * (0.4 + s() * 0.3), (22 + s() * 26) * m.k, UMIDO, 0.7); mare(g, s, w, h, (12 + s() * 20) * m.k, VERDE, 0.8);
      amassado(g, s, w, h, 18, 0.9); vinco(g, -5, h * 0.335, w + 5, h * 0.333, 0.75); vinco(g, -5, h * 0.67, w + 5, h * 0.668, 0.75);
      gasta(g, P, 0.75); pingos(g, s, w, h, 26, 'rgba(70,50,24,.28)');
      // o grampo tirou um pedaço e deixou ferrugem
      var X = 22 * m.k, Y = 15 * m.k, q = g.createRadialGradient(X, Y, 1, X, Y, 16 * m.k); q.addColorStop(0, 'rgba(150,72,26,.5)'); q.addColorStop(1, 'rgba(150,72,26,0)'); g.fillStyle = q; g.fillRect(0, 0, 60, 50);
      g.restore(); g.save(); g.translate(X, Y); g.rotate(-0.5); linha(g, -9, 1.6, 9, 1.6, 'rgba(40,20,6,.5)', 3); linha(g, -9, 0, 9, 0, '#7d6a58', 2.4); linha(g, -8, -0.6, 8, -0.6, '#cfc6b6', 0.8); g.restore();
      orelha(g, w, h, 26 * m.k);
    },
    laudo: function (g, s, w, h, m) {
      // a via de baixo aparece por trás, torta
      g.save(); g.translate(w / 2, h / 2); g.rotate(0.014); g.translate(-w / 2, -h / 2); base(g, contorno(s, w, h, [1, 1, 1, 1], 24, null), w, h, '#cfd0b4', { nuvem: 0.8 }); g.restore(); g.restore();
      var P = contorno(s, w, h, [1, 1, 1, 1], 22, null), i;
      base(g, P, w, h, '#e6ecd6', { nuvem: 0.42, vira: s() < 0.5 }); fibras(g, s, w, h, 60, 'rgba(80,80,40,.1)');
      for (i = 0; i < m.linhas.length; i++) linha(g, m.x, m.linhas[i] + 5.5, w - 26 * m.k, m.linhas[i] + 5.5, 'rgba(56,104,92,.34)', 1);
      linha(g, m.x - 14 * m.k, -5, m.x - 14 * m.k, h + 5, 'rgba(56,104,92,.4)', 1);
      mancha(g, s, w * (0.55 + s() * 0.4), h * 1.0, (60 + s() * 30) * m.k, UMIDO, 1); mancha(g, s, w * 0.98, h * (0.1 + s() * 0.2), (26 + s() * 20) * m.k, UMIDO, 0.8);
      // o anel da xícara de quem escreveu
      var X = w * (0.62 + s() * 0.2), Y = h * (0.86 + s() * 0.1), r = 30 * m.k; [[3, 0.12], [1.2, 0.26]].forEach(function (a) { g.strokeStyle = 'rgba(96,58,20,' + a[1] + ')'; g.lineWidth = a[0]; g.beginPath(); g.arc(X, Y, r, 0.4 + s(), 5.6 + s() * 0.4); g.stroke(); });
      amassado(g, s, w, h, 14, 0.8); vinco(g, -5, h * 0.5, w + 5, h * 0.503, 0.6); gasta(g, P, 0.8); pingos(g, s, w, h, 22, 'rgba(60,46,20,.3)');
      var q = g.createLinearGradient(0, 0, 0, 60 * m.k); q.addColorStop(0, 'rgba(140,76,30,.26)'); q.addColorStop(1, 'rgba(140,76,30,0)'); g.fillStyle = q; g.fillRect(m.x + 2 * m.k, 0, 20 * m.k, 60 * m.k);
      furo(g, 19 * m.k, h * 0.3, 6 * m.k); furo(g, 19 * m.k, h * 0.7, 6 * m.k); g.restore();
      clipe(g, m.x + 12 * m.k, -1, 0.04, 0.84 * m.k);
    },
    livro: function (g, s, w, h, m) {
      var i, x, q, C = m.feitio.capa || '#5a2c24', X = m.meio;
      g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 24 * g.escala; g.shadowOffsetY = 9 * g.escala; g.fillStyle = C; g.beginPath(); if (g.roundRect) g.roundRect(-9, -5, w + 18, h + 11, 7); else g.rect(-9, -5, w + 18, h + 11); g.fill(); g.restore();
      g.save(); g.globalAlpha = 0.9; g.fillStyle = g.createPattern(grao, 'repeat'); g.fillRect(-8, -4, w + 16, h + 9); g.restore();
      for (i = 5; i >= 1; i--) { g.fillStyle = i % 2 ? '#cbbd95' : '#a8986e'; g.fillRect(-i * 0.9, 2, w + i * 1.8, h + i * 0.9 - 1); }   // o maço de folhas
      [[0, X], [X, w]].forEach(function (b, lado) {
        var L = b[1] - b[0], P = contorno(s, L, h, [1, lado ? 1.6 : 0, 1.6, lado ? 0 : 1.6], 14, null); g.save(); g.translate(b[0], 0);
        g.save(); g.clip(P); g.fillStyle = '#eee4c6'; g.fillRect(-9, -9, L + 18, h + 18); g.globalAlpha = 0.5; g.drawImage(nuvem, -9, -9, L + 18, h + 18); g.globalAlpha = 1; g.fillStyle = g.createPattern(grao, 'repeat'); g.fillRect(-9, -9, L + 18, h + 18);
        for (x = m.linhas[0]; x < h - 8 * m.k; x += m.passo) linha(g, 0, x + 4.5, L, x + 4.5, 'rgba(70,104,140,.34)', 1);
        linha(g, 0, m.topo, L, m.topo, 'rgba(176,58,48,.6)', 1.3); linha(g, 0, m.topo + 3, L, m.topo + 3, 'rgba(176,58,48,.35)', 1);
        if (!lado) m.colunas.forEach(function (c) { linha(g, c, m.topo, c, h + 5, 'rgba(176,58,48,.5)', 1.1); }); else linha(g, m.x - X - 9 * m.k, m.topo, m.x - X - 9 * m.k, h + 5, 'rgba(176,58,48,.5)', 1.1);
        mancha(g, s, lado ? L * 0.95 : L * 0.05, h * (lado ? 0.95 : 0.1 + s() * 0.8), (40 + s() * 30) * m.k, UMIDO, 1); mare(g, s, L, h, (14 + s() * 18) * m.k, UMIDO, 0.9); amassado(g, s, L, h, 9, 0.8);
        // a folha mergulha na costura
        q = g.createLinearGradient(lado ? 0 : L, 0, lado ? 64 * m.k : L - 64 * m.k, 0); q.addColorStop(0, 'rgba(44,28,8,.62)'); q.addColorStop(0.12, 'rgba(60,40,14,.32)'); q.addColorStop(0.45, 'rgba(70,48,18,.09)'); q.addColorStop(0.7, 'rgba(255,250,226,.2)'); q.addColorStop(1, 'rgba(255,250,226,0)'); g.fillStyle = q; g.fillRect(-9, -9, L + 18, h + 18);
        gasta(g, P, 0.7); pingos(g, s, L, h, 16, 'rgba(70,46,16,.3)'); g.restore(); g.restore();
      });
      // a fita que marca a página
      q = X + 26 * m.k; g.save(); g.shadowColor = 'rgba(30,14,4,.5)'; g.shadowBlur = 4 * g.escala; g.shadowOffsetX = 2 * g.escala; g.fillStyle = '#8d2f22'; g.beginPath(); g.moveTo(X + 1, -4); g.quadraticCurveTo(X + 3, h * 0.6, X + 4 * m.k, h + 2); g.lineTo(X + 3 * m.k, h + 19); g.lineTo(X + 8 * m.k, h + 13); g.lineTo(X + 12 * m.k, h + 20); g.lineTo(X + 12 * m.k, h + 2); g.quadraticCurveTo(X + 7, h * 0.6, X + 4, -4); g.closePath(); g.fill(); g.restore();
    },
    parede: function (g, s, w, h, m) {
      var R = 15 * m.k, i, j, x, y, q, P = new Path2D(); if (P.roundRect) P.roundRect(0, 0, w, h, R); else P.rect(0, 0, w, h);
      g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 24 * g.escala; g.shadowOffsetY = 9 * g.escala; g.fillStyle = '#1d4a37'; g.fill(P); g.restore();
      g.save(); g.clip(P); q = g.createLinearGradient(0, 0, w * 0.5, h); q.addColorStop(0, '#2f6b50'); q.addColorStop(0.5, '#23573f'); q.addColorStop(1, '#193f2f'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      // película refletiva: colmeia miúda
      g.strokeStyle = 'rgba(190,226,200,.06)'; g.lineWidth = 0.7; for (y = 0, j = 0; y < h; y += 6.9, j++) for (x = j % 2 ? 4 : 0; x < w; x += 8) { g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.stroke(); }
      g.globalAlpha = 0.5; g.drawImage(nuvem, 0, 0, w, h); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(226,230,214,.78)'; g.lineWidth = 4.5 * m.k; g.beginPath(); if (g.roundRect) g.roundRect(9 * m.k, 9 * m.k, w - 18 * m.k, h - 18 * m.k, 9 * m.k); else g.rect(9 * m.k, 9 * m.k, w - 18 * m.k, h - 18 * m.k); g.stroke();
      // o que a placa dizia antes, riscado
      g.save(); g.fillStyle = 'rgba(226,230,214,.62)'; g.textBaseline = 'middle'; g.font = '800 ' + 25 * m.k + 'px ' + m.letra; g.fillText('Santa Aurora', 48 * m.k, 40 * m.k);
      g.lineWidth = 5 * m.k; g.strokeStyle = 'rgba(226,230,214,.62)'; x = w - 48 * m.k; y = 40 * m.k; g.beginPath(); g.moveTo(x, y + 12 * m.k); g.lineTo(x, y - 9 * m.k); g.moveTo(x - 9 * m.k, y - 2 * m.k); g.lineTo(x, y - 11 * m.k); g.lineTo(x + 9 * m.k, y - 2 * m.k); g.stroke(); g.restore();
      // riscos, amassados e ferrugem que desce dos parafusos
      for (i = 0; i < 26; i++) { x = s() * w; y = s() * h; q = s() * 6.3; j = 8 + s() * 50; linha(g, x, y, x + Math.cos(q) * j, y + Math.sin(q) * j * 0.5, s() < 0.6 ? 'rgba(200,214,196,.13)' : 'rgba(10,24,16,.28)', 0.6 + s()); }
      for (i = 0; i < 7; i++) {   // mossas de pedrada: sombra em cima, luz embaixo, a tinta estalada no meio
        x = w * (0.08 + s() * 0.86); y = h * (0.12 + s() * 0.8); j = (9 + s() * 20) * m.k; q = g.createLinearGradient(x, y - j, x, y + j); q.addColorStop(0, 'rgba(4,16,10,.42)'); q.addColorStop(0.5, 'rgba(4,16,10,.08)'); q.addColorStop(1, 'rgba(214,236,216,.26)'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, j, j * 0.86, s(), 0, 7); g.fill();
        if (i < 3) { g.fillStyle = 'rgba(150,136,112,.6)'; g.beginPath(); g.ellipse(x, y, j * 0.2, j * 0.15, s(), 0, 7); g.fill(); }
      }
      mare(g, s, w, h, 40 * m.k, '40,30,14', 1.5);
      [[24, 24], [w / m.k - 24, 24], [24, h / m.k - 24], [w / m.k - 24, h / m.k - 24]].forEach(function (p) {
        x = p[0] * m.k; y = p[1] * m.k; for (i = 0; i < 5; i++) { j = (26 + s() * 70) * m.k; q = g.createLinearGradient(0, y, 0, y + j); q.addColorStop(0, 'rgba(140,72,28,.42)'); q.addColorStop(1, 'rgba(140,72,28,0)'); g.fillStyle = q; g.fillRect(x - 7 * m.k + s() * 12 * m.k, y, 1 + s() * 3, j); }
        g.fillStyle = 'rgba(120,58,20,.55)'; g.beginPath(); g.arc(x, y, 9 * m.k, 0, 7); g.fill(); q = g.createRadialGradient(x - 2, y - 2, 0.5, x, y, 6 * m.k); q.addColorStop(0, '#c9bda6'); q.addColorStop(0.5, '#7c6a55'); q.addColorStop(1, '#3a2716'); g.fillStyle = q; g.beginPath(); for (i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * 1.047) * 6 * m.k, y + Math.sin(i * 1.047) * 6 * m.k); g.fill();
      });
      // a tinta: a passada que riscou o nome, a névoa e o que escorreu
      g.lineCap = g.lineJoin = 'round'; [[17, 0.1], [10, 0.32], [6, 0.8]].forEach(function (a) { g.strokeStyle = 'rgba(244,238,214,' + a[1] + ')'; g.lineWidth = a[0] * m.k; g.beginPath(); g.moveTo(40 * m.k, 47 * m.k); g.bezierCurveTo(90 * m.k, 30 * m.k, 150 * m.k, 50 * m.k, 240 * m.k, 31 * m.k); g.bezierCurveTo(262 * m.k, 28 * m.k, 236 * m.k, 45 * m.k, 206 * m.k, 45 * m.k); g.lineTo(300 * m.k, 42 * m.k); g.stroke(); });
      m.palavras.forEach(function (p, n) {
        q = g.createRadialGradient(p[0] + p[2] / 2, p[1] - 8, 2, p[0] + p[2] / 2, p[1] - 8, p[2] * 0.7 + 8); q.addColorStop(0, 'rgba(244,238,214,.1)'); q.addColorStop(1, 'rgba(244,238,214,0)'); g.fillStyle = q; g.fillRect(p[0] - p[2], p[1] - p[2] - 20, p[2] * 3, p[2] * 2 + 40);
        if (n % 5 === 2) { x = p[0] + p[2] * (0.2 + s() * 0.6); j = (7 + s() * 13) * m.k; g.strokeStyle = 'rgba(244,238,214,.72)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, p[1] - 2); g.lineTo(x, p[1] + j); g.stroke(); g.fillStyle = 'rgba(244,238,214,.8)'; g.beginPath(); g.arc(x, p[1] + j, 1.6, 0, 7); g.fill(); }
      });
      pingos(g, s, w, h, 90, 'rgba(244,238,214,.35)'); gasta(g, P, 1); g.restore();
    },
  };
  /** Pinta `papel` no canvas `c`, para uma folha de w × h px de CSS. */
  function pintar(c, papel, n, w, h, m) {
    preparar();
    // o papel é mancha e fibra: 1,25 basta (o texto é DOM, sempre nítido). No dobro, pintar custava o triplo e a folha abria engasgando
    var e = Math.min(1.25, window.devicePixelRatio || 1), g = c.getContext('2d');
    c.width = Math.round((w + MARGEM * 2) * e); c.height = Math.round((h + MARGEM * 2) * e);
    c.style.cssText = 'left:' + -MARGEM + 'px;top:' + -MARGEM + 'px;width:' + (w + MARGEM * 2) + 'px;height:' + (h + MARGEM * 2) + 'px';
    g.setTransform(e, 0, 0, e, MARGEM * e, MARGEM * e); g.escala = e;   // a sombra do canvas não segue a escala: vai à mão
    (PINTAR[papel] || PINTAR.caderno)(g, Sorte.de(n || 0, papel.length, 75), w, h, m);
  }

  // ── os três desenhos do Nilo, a lápis de cor ─────────────────────────────────────────────
  // Quadro de 300 × 300. `risca` enche uma forma com o vaivém do lápis; `traco` passa duas vezes, como criança.
  function desenhos() {
    var s = null, cortes = '', nCorte = 0;
    function j(v, a) { return (v + (s() - 0.5) * (a === undefined ? 2.4 : a)).toFixed(1); }
    function traco(d, cor, larg) { return '<path d="' + d + '" stroke="' + cor + '" stroke-width="' + (larg || 3) + '"/><path d="' + d + '" stroke="' + cor + '" stroke-width="' + (larg || 3) * 0.55 + '" opacity=".7" transform="translate(' + j(0, 2.6) + ' ' + j(0, 2.6) + ') rotate(' + j(0, 1) + ' 150 150)"/>'; }
    /** forma d dentro da caixa x, y, w, h: o vaivém em ângulo, recortado pela forma */
    function risca(d, x, y, w, h, cor, passo, giro, larg) {
      var id = 'nl' + (++nCorte), D = 'M', r = Math.hypot(w, h) / 2 + 4, i, k = 0; cortes += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>';
      for (i = -r; i < r; i += passo || 4) { D += (k ? 'L' : '') + j(k % 2 ? r : -r, 5) + ' ' + j(i) + 'L' + j(k % 2 ? -r : r, 5) + ' ' + j(i + 1.5); k++; }
      return '<g clip-path="url(#' + id + ')"><path d="' + D + '" transform="translate(' + (x + w / 2) + ' ' + (y + h / 2) + ') rotate(' + (giro === undefined ? -52 : giro) + ')" stroke="' + cor + '" stroke-width="' + (larg || 3.2) + '"/></g>';
    }
    function caixa(x, y, w, h) { return 'M' + j(x) + ' ' + j(y) + 'L' + j(x + w) + ' ' + j(y) + 'L' + j(x + w) + ' ' + j(y + h) + 'L' + j(x) + ' ' + j(y + h) + 'Z'; }
    function bola(x, y, r) { return 'M' + (x - r) + ' ' + y + 'C' + (x - r) + ' ' + j(y - r * 1.34) + ' ' + (x + r) + ' ' + j(y - r * 1.34) + ' ' + (x + r) + ' ' + y + 'C' + (x + r) + ' ' + j(y + r * 1.34) + ' ' + (x - r) + ' ' + j(y + r * 1.34) + ' ' + (x - r) + ' ' + j(y); }
    function capim(y, x0, x1, cor) { var d = 'M' + x0 + ' ' + y, x; for (x = x0; x < x1; x += 7) d += 'L' + j(x + 3) + ' ' + j(y - 13, 9) + 'L' + j(x + 7) + ' ' + j(y); return traco(d, cor, 2.6); }
    function sol(x, y) { var h = risca(bola(x, y, 21), x - 21, y - 21, 42, 42, '#eab32c', 3.6, 30) + traco(bola(x, y, 21), '#d98f1c', 3), i, a; for (i = 0; i < 9; i++) { a = i * 0.7 + 0.2; h += traco('M' + j(x + Math.cos(a) * 28) + ' ' + j(y + Math.sin(a) * 28) + 'L' + j(x + Math.cos(a) * 41) + ' ' + j(y + Math.sin(a) * 41), '#e0a024', 3); } return h; }
    function boneco(x, y, t, cor, cabelo, saia) {
      var h = traco(bola(x, y, 10 * t), '#4b3a30', 2.4), Y = y + 11 * t; h += risca('M' + (x - 11 * t) + ' ' + (y - 1.5 * t) + 'C' + (x - 12 * t) + ' ' + (y - 17 * t) + ' ' + (x + 12 * t) + ' ' + (y - 17 * t) + ' ' + (x + 11 * t) + ' ' + (y - 1.5 * t) + 'C' + (x + 5 * t) + ' ' + (y - 7 * t) + ' ' + (x - 5 * t) + ' ' + (y - 6 * t) + ' ' + (x - 11 * t) + ' ' + (y - 1.5 * t) + 'Z', x - 12 * t, y - 14 * t, 24 * t, 13 * t, cabelo, 2.4, 10, 3) + traco('M' + (x - 3 * t) + ' ' + (y + 5 * t) + 'h' + 6 * t, '#7a3b2a', 1.8);
      var C = saia ? 'M' + (x - 4 * t) + ' ' + Y + 'L' + (x + 4 * t) + ' ' + Y + 'L' + (x + 13 * t) + ' ' + (Y + 34 * t) + 'L' + (x - 13 * t) + ' ' + (Y + 34 * t) + 'Z' : caixa(x - 7 * t, Y, 14 * t, 25 * t); h += risca(C, x - 13 * t, Y, 26 * t, 34 * t, cor, 3.4, -60) + traco(C, cor, 2.4);
      var B = Y + (saia ? 34 : 25) * t; h += traco('M' + (x - 4 * t) + ' ' + B + 'V' + (B + 15 * t) + 'M' + (x + 4 * t) + ' ' + B + 'V' + (B + 15 * t), '#4b3a30', 2.8);
      return h + '<path d="M' + (x - 3.5 * t) + ' ' + y + 'v.5M' + (x + 3.5 * t) + ' ' + y + 'v.5" stroke="#33291f" stroke-width="' + 2.8 * t + '"/>';
    }
    var D = {
      // o boné vermelho pendurado na cerca do sítio
      3: function () {
        var h = sol(44, 46), i, x, d = 'M172 128L172 84L212 54L254 84L254 128Z';
        h += risca('M164 86L212 50L262 86Z', 164, 50, 98, 36, '#b4552f', 4, 14) + traco('M164 86L212 50L262 86Z', '#93401f', 3) + risca('M174 86H252V128H174Z', 174, 86, 78, 42, '#e8c98a', 5, -40) + traco('M174 86V128H252V86', '#8a5a34', 3) + risca(caixa(204, 98, 17, 30), 204, 98, 17, 30, '#3f7f8c', 3.4, 80) + traco(caixa(204, 98, 17, 30), '#2f5f6c', 2.4) + traco(caixa(230, 96, 13, 13), '#2f5f6c', 2.2);
        h += traco('M238 58V38H248V66', '#8a5a34', 2.6) + traco('M243 32c-8 -8 8 -10 0 -18s6 -8 4 -14', '#8d8d90', 2.2);
        h += '<path d="M-6 140c60 -16 130 -18 170 -9s90 -2 142 -8" stroke="#7a9a4a" stroke-width="5"/>';
        for (i = 0; i < 6; i++) { x = 14 + i * 50; d = 'M' + j(x) + ' 262L' + j(x) + ' ' + j(158, 6) + 'L' + j(x + 11) + ' ' + j(142, 5) + 'L' + j(x + 22) + ' ' + j(158, 6) + 'L' + j(x + 22) + ' 262Z'; h += risca(d, x, 142, 22, 120, i % 2 ? '#a8713c' : '#b98148', 4, 84, 3.6) + traco(d, '#6b4322', 3); }
        [178, 226].forEach(function (y) { d = caixa(-4, y, 308, 13); h += risca(d, -4, y, 308, 13, '#96602f', 4, 8, 3.6) + traco(d, '#6b4322', 2.8); });
        h += risca('M106 152c-3 -34 11 -45 30 -45s34 11 32 43z', 104, 106, 66, 48, '#d2402c', 3.2, -30, 3.8) + traco('M106 152c-3 -34 11 -45 30 -45s34 11 32 43z', '#9c2415', 3.4) + risca('M104 153c20 -7 44 -8 64 -4c18 3 28 9 26 14c-26 5 -66 3 -90 -10z', 104, 145, 92, 20, '#d2402c', 3, 10, 3.6) + traco('M104 153c20 -7 44 -8 64 -4c18 3 28 9 26 14c-26 5 -66 3 -90 -10z', '#9c2415', 3.2) + traco('M137 107V150M120 111c-5 12 -6 28 -4 40M154 112c4 12 4 26 3 37', '#9c2415', 2) + '<path d="M137 105v.5" stroke="#9c2415" stroke-width="7"/>';
        return h + capim(274, -4, 304, '#4f8a3c') + capim(290, -4, 304, '#6aa04a');
      },
      // a porta da igreja, a chuva e o seu Olavo do lado de fora
      9: function () {
        var h = '', i, x, y, d = 'M38 40c-8 -22 22 -30 32 -16c10 -20 44 -16 48 2c18 -12 40 0 34 16c14 12 -4 22 -20 18H52c-20 4 -30 -12 -14 -20z', P = 'M150 268V178c0 -34 62 -34 62 0V268Z';
        h += risca('M92 270V128L181 66L270 128V270Z', 92, 66, 178, 204, '#dcc79a', 6, -48, 3) + traco('M92 270V128L181 66L270 128V270', '#7b5a36', 3.4) + traco('M80 134L181 60L282 134', '#93401f', 5) + traco('M181 60V24M167 38H195', '#5a4632', 4.4);
        h += risca(P, 150, 150, 62, 118, '#8a5226', 3.4, 86, 3.8) + traco(P, '#54300f', 3.6) + traco('M181 154V268', '#54300f', 3) + '<path d="M174 216v.5M188 216v.5" stroke="#e0b030" stroke-width="7"/>' + traco(bola(181, 112, 15), '#5a4632', 3) + risca(bola(181, 112, 15), 166, 97, 30, 30, '#e2b63c', 3.6, 20) + traco('M181 97V127M166 112H196', '#5a4632', 2.2);
        [[108, 172], [232, 172]].forEach(function (p) { h += risca(caixa(p[0], p[1], 24, 34), p[0], p[1], 24, 34, '#e2b63c', 4, 30) + traco(caixa(p[0], p[1], 24, 34), '#5a4632', 2.6) + traco('M' + (p[0] + 12) + ' ' + p[1] + 'v34M' + p[0] + ' ' + (p[1] + 16) + 'h24', '#5a4632', 2); });
        h += risca(d, 26, 8, 134, 56, '#6d7580', 3.6, 12, 3.8) + traco(d, '#454c56', 3.2) + risca('M214 34c-6 -20 24 -26 34 -10c14 -14 40 -4 36 14c12 12 -4 20 -16 16H224c-16 2 -22 -14 -10 -20z', 204, 8, 90, 50, '#7d8590', 3.8, -14, 3.6) + traco('M214 34c-6 -20 24 -26 34 -10c14 -14 40 -4 36 14c12 12 -4 20 -16 16H224c-16 2 -22 -14 -10 -20z', '#454c56', 3);
        // o seu Olavo: cinza, de costas, o braço na porta
        h += risca('M44 190L74 190L82 250L36 250Z', 36, 190, 46, 60, '#7c8790', 3.2, -70, 3.6) + traco('M44 190L74 190L82 250L36 250Z', '#4a535b', 3) + risca(bola(59, 174, 15), 44, 159, 30, 30, '#9aa39c', 3.2, 20) + traco(bola(59, 174, 15), '#4a535b', 3) + traco('M72 196L104 184L141 188M46 198L34 226M50 250V276M68 250V276', '#4a535b', 3.8) + traco('M138 180l8 -7M141 188h11M138 196l8 6', '#c23a26', 2.6);
        for (i = 0; i < 46; i++) { x = s() * 296; y = 62 + s() * 200; h += '<path d="M' + j(x) + ' ' + j(y) + 'l' + j(-3, 2) + ' ' + j(14, 6) + '" stroke="' + (i % 3 ? '#3f7fb8' : '#6ea5cf') + '" stroke-width="2.6"/>'; }
        d = 'M20 282c20 -11 92 -11 112 0c-8 13 -100 13 -112 0z'; h += risca(d, 20, 272, 112, 22, '#4f8fc4', 3.4, 4, 3.6) + traco(d, '#2f689c', 2.6);
        return h + traco('M4 272C90 266 200 274 298 268', '#6b7d4a', 4);
      },
      // catorze garrafas, contadas; a tia Lia e ele de mãos dadas
      19: function () {
        var h = '', i, x, y, G;
        for (i = 0; i < 14; i++) {
          x = 16 + (i % 7) * 39.5; y = i < 7 ? 14 : 100; G = 'M' + j(x + 8) + ' ' + y + 'h' + j(9, 1) + 'v11c2 6 9 7 9 16v40c0 5 -26 5 -26 0v-40c0 -9 7 -10 8 -16z';
          h += risca('M' + (x - 1) + ' ' + (y + 28 + s() * 4) + 'H' + (x + 28) + 'V' + (y + 72) + 'H' + (x - 1) + 'Z', x, y + 28, 26, 42, i === 13 ? '#7fb4d8' : '#4f96cc', 3.3, -50 + s() * 20, 3.6) + traco(G, '#2c5f8e', 2.8) + risca(caixa(x + 7, y - 7, 11, 7), x + 7, y - 7, 11, 7, ['#d2402c', '#3f8a4c', '#e0a024'][i % 3], 2.6, 0, 3) + '<path d="M' + (x + 7) + ' ' + (y - 1) + 'h11" stroke="#444" stroke-width="2"/>';
        }
        h += boneco(112, 208, 1.25, '#f3f1ea', '#5a3a22', true) + '<path d="M97 222L128 222M112 234v14M105 241h14" stroke="#3f8a4c" stroke-width="3.6"/>' + boneco(176, 230, 0.95, '#d2402c', '#2f2a26', false);
        h += traco('M121 228L146 250L168 247M103 228L88 250M184 248L198 258', '#4b3a30', 3) + risca('M78 218c-14 0 -18 10 -18 24v20h24v-40z', 58, 216, 28, 48, '#3f7f8c', 3.2, 70) + traco('M78 218c-14 0 -18 10 -18 24v20h24v-40z', '#27525c', 2.8);
        // o ônibus que não vem
        h += risca(caixa(222, 214, 74, 42), 222, 214, 74, 42, '#e0a024', 3.8, -46) + traco(caixa(222, 214, 74, 42), '#8a5a14', 3) + traco(caixa(230, 221, 14, 13) + caixa(249, 221, 14, 13) + caixa(268, 221, 18, 13), '#27525c', 2.2) + traco(bola(238, 260, 8), '#333', 3.4) + traco(bola(280, 260, 8), '#333', 3.4) + traco('M216 206L300 268M300 204L218 270', '#c23a26', 3.4);
        return h + capim(284, -4, 304, '#5f9444');
      },
    };
    return function (n) { if (!D[n]) return ''; s = Sorte.de(n, 9, 75); cortes = ''; var h = D[n](); return '<svg class="l-desenho" viewBox="0 0 300 300" aria-hidden="true"><defs>' + cortes + '</defs><g fill="none" stroke-linecap="round" stroke-linejoin="round">' + h + '</g></svg>'; };
  }
  return { preparar: preparar, pintar: pintar, desenho: desenhos(), get falha() { return falha; }, MARGEM: MARGEM,
    ajuda: { tela: tela, contorno: contorno, base: base, fibras: fibras, mancha: mancha, mare: mare, vinco: vinco, amassado: amassado, gasta: gasta, pingos: pingos, clipe: clipe, tinge: tinge, fita: fita, linha: linha }, UMIDO: UMIDO };
})();

// ── o que as duas telas repartem: letras embutidas, unidade k, som, teclado ─────────────────
var Papelada = (function () {
  // Letras (woff2 cortado, ativos/letras): Caveat e Patrick Hand, SIL OFL 1.1; Special Elite, Apache 2.0. Se alguma falhar, a
  // letra reserva entra no lugar e o texto se ajusta de novo ao papel.
  var LETRAS = [['AP Mao', 'letras/mao.bin'], ['AP Forma', 'letras/crianca.bin'], ['AP Maquina', 'letras/maquina.bin']], pedidas = false, prontas = false, aoFicar = [];
  function letras() {
    if (pedidas || typeof FontFace !== 'function' || !document.fonts) return;
    pedidas = true;
    Promise.all(LETRAS.map(function (l) {
      return Ativos.bytes(l[1]).then(function (b) { return new FontFace(l[0], b).load(); }).then(function (f) { document.fonts.add(f); Ativos.descartar(l[1]); })
        .catch(function (e) { if (window.console && console.warn) console.warn('[letra ' + l[0] + ']', e && e.message ? e.message : e); });
    })).then(protegido(function () { prontas = true; aoFicar.forEach(function (f) { f(); }); }, 'letras')).catch(function () { /* fica a letra reserva */ });
  }
  function k(css) { return css.replace(/(-?[\d.]+)k\b/g, 'calc($1px*var(--k))'); }
  function estilo(css) { var e = document.createElement('style'); e.textContent = k(css); document.head.appendChild(e); }
  function escala() { return limitar(window.innerHeight / 411, 0.85, 1.6); }
  function camada(id) {
    var el = document.createElement('div'), m = $('mochila');
    el.id = id; el.className = 'camada oculta'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    if (m) m.parentNode.insertBefore(el, m.nextSibling); else document.body.appendChild(el);
    return el;
  }
  function som(nome, v) { if (typeof Som !== 'undefined') Som.tocar(nome, v === undefined ? 1 : v); }
  // Teclado próprio, antes do Entrada: a tecla que fecha o papel não pode chegar ao jogo como tiro.
  var TECLA = { Enter: 'a', NumpadEnter: 'a', Space: 'a', Escape: 'b', Backspace: 'b', Tab: 'b', KeyX: 'x', KeyQ: 'l', KeyE: 'r', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  window.addEventListener('keydown', protegido(function (ev) {
    var alvo = Leitura.aberta ? Leitura : Diario.aberto ? Diario : null, b = TECLA[ev.code];
    if (!alvo) return;
    ev.stopImmediatePropagation();
    if (!b) return;
    ev.preventDefault();
    if (ev.repeat && (b === 'a' || b === 'b' || b === 'x')) return;
    alvo.botao(b, true);
  }, 'papel-tecla'), true);
  return {
    letras: letras, estilo: estilo, escala: escala, camada: camada, som: som, get prontas() { return prontas; }, aoFicarProntas: function (f) { aoFicar.push(f); },
    MAO: '"AP Mao","Segoe Print","Comic Sans MS",cursive', FORMA: '"AP Forma","Segoe Print","Comic Sans MS",cursive', MAQUINA: '"AP Maquina","Courier New","Cutive Mono",monospace',
  };
})();

var Leitura = (function () {
  var TRAVA = 250, MINIMA = { mao: 22, forma: 19, maquina: 18, letra: 18, impressa: 18 };   // px: a Caveat é miúda para o corpo que tem
  var ROT = {
    'pt-BR': { fechar: 'Fechar', bilhete: 'Bilhete {n}', radio: 'Rádio', ouvido: 'Ouvido no rádio' },
    en: { fechar: 'Close', bilhete: 'Note {n}', radio: 'Radio', ouvido: 'Heard on the radio' },
    es: { fechar: 'Cerrar', bilhete: 'Nota {n}', radio: 'Radio', ouvido: 'Oído en la radio' },
  };
  // Medida de cada papel na tela de 411 de altura: largura, altura, margens [cima, direita, baixo, esquerda], letra (maior corpo) e entrelinha.
  var FORMA = {
    caderno: { w: 560, h: 400, m: [30, 32, 24, 62], letra: 'mao', max: 34, lh: 1.24 },
    radio: { w: 560, h: 400, m: [24, 34, 24, 62], letra: 'forma', max: 25, lh: 1.36 },
    crianca: { w: 700, h: 400, m: [28, 18, 16, 28], letra: 'forma', max: 28, lh: 1.3 },
    aviso: { w: 640, h: 372, m: [30, 50, 26, 50], letra: 'mao', max: 32, lh: 1.14 },
    oficial: { w: 600, h: 400, m: [20, 40, 18, 44], letra: 'impressa', max: 24, lh: 1.42 },
    laudo: { w: 610, h: 392, m: [18, 28, 16, 62], letra: 'maquina', max: 22, lh: 1.5 },
    livro: { w: 700, h: 372, m: [16, 22, 14, 18], letra: 'mao', max: 27, lh: 1.16 },
    parede: { w: 700, h: 376, m: [70, 38, 30, 40], letra: 'forma', max: 35, lh: 1.26 },
  };
  // A mão de cada um: [letra, cor da tinta, inclinação, peso do traço]
  var MAO = { Marta: ['mao', '#1d3c74', -3, 0], Lia: ['mao', '#34295e', -9, 0], Zilda: ['mao', '#22221f', 0, 0], 'Tião': ['forma', '#2d2b28', -4, 0.3], Ivo: ['forma', '#3a3d42', -7, 0], Renan: ['mao', '#1f2428', -5, 0.3], Nilo: ['forma', '#3c4a78', 0, 0.35], '': ['mao', '#28324a', -5, 0] };
  // O que cada papel tem escrito à volta do texto. Bilhete novo sem entrada aqui usa o que vale para o tipo dele.
  var FEITIO = {
    1: { orgao: 'Defesa Civil', sub: 'Vale do Corisco', doc: 'Ordem de saída', carimbo: 'Urgente' }, 10: { orgao: 'Defesa Civil', sub: 'Vale do Corisco', doc: 'Aviso ao público', carimbo: 'Sem efeito' },
    17: { orgao: 'Companhia Mineradora Corisco', sub: 'Diretoria de Operações', doc: 'Memorando', carimbo: 'Uso interno', marca: 'mina' }, 25: { orgao: 'Zona de Quarentena', sub: 'Posto de controle', doc: 'Instrução', carimbo: 'Restrito', marca: 'zona' },
    27: { orgao: 'Zona de Quarentena', sub: 'Comando', doc: 'Plano de operação', carimbo: 'Pendente', marca: 'zona' }, 29: { orgao: 'Zona de Quarentena', sub: 'Heliponto', doc: 'Lista de embarque', carimbo: 'Embarcado', marca: 'zona' },
    13: { orgao: 'Hospital Santa Aurora', marca: 'cruz', campos: [['Setor', 'Recepção'], ['Turno', 'Noite'], ['Folha', '3 de 3']] }, 16: { orgao: 'Companhia Mineradora Corisco', marca: 'mina', campos: [['De', 'Geologia'], ['Para', 'Diretoria'], ['Ref.', 'Galeria 9']] },
    22: { orgao: 'Companhia Mineradora Corisco', marca: 'mina', campos: [['Doca', '2'], ['Bombas', '4'], ['Tubo', '600 m']] }, 26: { orgao: 'Hospital de campanha', marca: 'cruz', campos: [['Setor', 'Laboratório'], ['Amostra', 'represa'], ['Resultado', 'positivo']] },
    33: { orgao: 'Companhia Mineradora Corisco', marca: 'mina', campos: [['Setor', 'Laboratório'], ['Amostra', 'Galeria 9'], ['Tempo', '2 dias']] },
    6: { fundo: 'papelao', prende: 'fita' }, 12: { fundo: 'papelao', prende: 'fita' }, 8: { fundo: 'cartolina', cor: '#ead9a0', prende: 'tacha' }, 20: { fundo: 'cartolina', cor: '#e7e0ca', prende: 'fita' }, 32: { fundo: 'cartolina', cor: '#cfd5bd', prende: 'tacha' },
    7: { capa: '#3d4a35', cab: ['Nome', 'Levou'], larg: [51, 49], linhas: [['Dona Nena', 'arroz, óleo'], ['Prof. Ari', 'café'], ['Seu Tonho', 'pilhas'], ['Dona Cida', 'sabão'], ['Seu Olavo', '3 garrafões'], ['Seu Olavo', '+ 1']], riscadas: 9 },
    11: { capa: '#2b3140', cab: ['Hora', 'Ocorrência'], larg: [27, 73], linhas: [['05:40', 'Chuva forte'], ['09:15', 'Fila na ponte'], ['14:00', 'Ordem: fechar'], ['14:20', 'Portão fechado'], ['19:30', 'Sede'], ['22:10', 'Sede']] },
    31: { capa: '#5a2c24', cab: ['Dia', 'Bombas', 'Água'], larg: [19, 41, 40], linhas: [['1', 'ligadas', 'clara'], ['2', 'ligadas', 'clara'], ['3', 'ligadas', 'verde'], ['4', 'ligadas', 'verde'], ['5', '', '']] },
  };
  var PADRAO = { aviso: FEITIO[6], oficial: { orgao: 'Vale do Corisco', sub: '', doc: '', carimbo: '' }, laudo: { orgao: 'Vale do Corisco', marca: 'mina', campos: [] }, livro: { cab: ['', ''], larg: [40, 60], linhas: [] } };
  var MARCAS = {   // desenho simples, sem lembrar marca de verdade
    onda: '<path d="M12 2.500c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10.500 8 7.500 12 2.500z"/><path d="M6 14c2-1.500 4-1.500 6 0s4 1.500 6 0"/>', zona: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M7.500 9.500h9M7.500 14.500h9"/>',
    mina: '<path d="M2 20L9 7l4 7 3-4 6 10z"/><path d="M9 7l2-4"/>', cruz: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="#2f7a55" stroke="none"/>',
  };
  var CSS = '#leitura{--k:1;--f:20px;pointer-events:auto;touch-action:none;color:var(--creme);display:grid;grid-template-columns:minmax(0,1fr) 126k;gap:0 14k;padding:7k calc(12k + env(safe-area-inset-right)) 7k calc(10k + env(safe-area-inset-left));background:radial-gradient(ellipse at 42% 46%,rgba(12,18,15,.6),rgba(3,6,5,.93) 88%)}'
    + '#leitura.oculta{display:none}#leitura button{font-family:var(--letra);font-weight:800}'
    + '.l-mesa{position:relative;min-width:0;min-height:0}.l-papel{position:absolute;transform:rotate(var(--giro));color:var(--cor)}.l-fundo{position:absolute;display:block;pointer-events:none}'
    + '#leitura.entra .l-papel{animation:l-sobe .2s cubic-bezier(.2,.75,.3,1)}#leitura.entra .l-lado{animation:l-surge .2s ease-out}@keyframes l-sobe{from{opacity:0;transform:translateY(54px) rotate(2.6deg) scale(.96)}}@keyframes l-surge{from{opacity:0}}'
    + '.l-lado{display:flex;flex-direction:column;min-width:0;min-height:0}.l-fechar{flex:none;height:46k;min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0;border:2px solid var(--creme);border-radius:4px;background:rgba(8,14,12,.6);color:var(--creme);font-size:max(15px,17k);text-shadow:none}.l-fechar .ic{font-size:20k;stroke-width:3}.l-fechar.apertado{background:var(--creme);color:var(--tinta)}'
    + '.l-ficha{margin-top:auto;font-family:var(--letra)}.l-ficha small{display:block;font-size:max(12px,13k);font-weight:700;color:var(--placa)}.l-ficha h2{margin:3k 0 0;font-size:max(16px,20k);line-height:1.06;font-weight:800;overflow-wrap:break-word}.l-ficha p{margin:7k 0 0;padding-top:7k;border-top:3px solid var(--placa);font-size:max(12px,13.5k);line-height:1.22;font-weight:600;color:var(--suave)}'
    // o corpo de todo papel
    + '.l-corpo{position:absolute;inset:0;display:flex;flex-direction:column}.l-corpo>*{flex:none}.l-texto{font-size:var(--f);line-height:var(--lh)}.l-texto p{margin:0}.l-corpo i{font-style:normal;display:inline-block}'
    + '.l-corpo u{text-decoration:none;display:inline-block}.mao{font-family:' + Papelada.MAO + ';font-weight:600}.forma{font-family:' + Papelada.FORMA + ';font-weight:400}.maquina{font-family:' + Papelada.MAQUINA + ';font-weight:400}.impressa{font-family:Georgia,"Noto Serif","Times New Roman",serif}.letra{font-family:var(--letra);font-weight:700}'
    + '.l-ass{align-self:flex-end;margin:0 14k 0 0;transform:rotate(-4deg);font-size:calc(var(--f)*1.28);line-height:1.1;white-space:nowrap;position:relative}.l-ass::after{content:"";position:absolute;left:-6%;right:-10%;bottom:-.08em;height:.3em;border-bottom:2px solid currentColor;border-radius:0 0 60% 30%/0 0 100% 60%;opacity:.75}'
    + '.l-pe{display:flex;align-items:flex-end;justify-content:space-between;gap:14k;margin-top:auto}.l-pe .l-ass{margin-left:auto}'
    // carimbo: tinta que falhou
    + '.l-carimbo{flex:none;padding:3k 11k 2k;border:3.5px solid currentColor;border-radius:5px;box-shadow:inset 0 0 0 2px transparent,inset 0 0 0 3.2px currentColor;color:#a8301f;font:800 max(16px,23k)/1.12 var(--letra);text-transform:uppercase;letter-spacing:.05em;transform:rotate(-5deg);opacity:.84;mix-blend-mode:multiply;-webkit-mask-image:var(--falha);mask-image:var(--falha)}'
    // caderno e rádio
    + '.t-radio .l-topo{display:flex;align-items:center;gap:8k;font-size:max(19px,24k);line-height:1.15;margin-bottom:4k}.t-radio .l-topo span{border-bottom:2.5px solid #a8301f}.t-radio .ic{font-size:26k;color:#a8301f}'
    // criança
    + '.t-crianca .l-corpo{display:grid;grid-template-columns:minmax(0,1.16fr) minmax(0,1fr);gap:0 12k;align-items:center}.t-crianca .l-escrito{min-width:0;display:flex;flex-direction:column}.t-crianca .l-ass{align-self:center;margin:4k 0 0;font-size:calc(var(--f)*1.4);transform:rotate(-5deg)}.t-crianca .l-ass::after{border-bottom-width:3px;border-color:#c23a26;opacity:.8}.l-desenho{display:block;width:100%;max-height:100%;-webkit-mask-image:var(--falha);mask-image:var(--falha)}'
    // aviso: pincel atômico
    + '.t-aviso .l-corpo{gap:6k}.t-aviso .l-corpo>:first-child{margin-top:auto}.t-aviso .l-corpo>:last-child{margin-bottom:auto}.t-aviso .l-texto,.t-aviso .l-ass{-webkit-text-stroke:.035em currentColor}.t-aviso .l-titulo{font-size:calc(var(--f)*1.75);line-height:1.02;text-align:center;-webkit-text-stroke:.065em currentColor;letter-spacing:.02em;margin-bottom:4k}.t-aviso .l-titulo.longo{font-size:calc(var(--f)*1.36)}.t-aviso .l-titulo span{display:inline-block;transform:rotate(-1deg);border-bottom:4px solid currentColor;border-radius:0 0 40% 6%/0 0 8px 3px;padding:0 .2em}.t-aviso .l-texto{text-align:center}.t-aviso .l-texto.lista{text-align:left}.t-aviso .l-texto.lista p{padding-left:1.5em}.t-aviso .l-num{margin-left:-1.5em;width:1.5em;color:#a8301f}.t-aviso .l-ass{margin-top:-2k}'
    // oficial
    + '.t-oficial .l-topo{display:flex;align-items:center;gap:11k;padding:0 0 7k 4k;border-bottom:3px double #2a3a34;color:#223a33}.l-marca{flex:none;width:38k;height:38k;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}.t-oficial .l-orgao,.t-laudo .l-orgao{min-width:0;flex:1;font:800 max(14px,18k)/1.08 var(--letra)}.l-orgao small{display:block;margin-top:2px;font-size:max(12px,13k);font-weight:600}.l-doc{flex:none;max-width:34%;text-align:right;font:700 max(12px,13k)/1.15 var(--letra)}'
    + '.t-oficial .l-titulo{margin:10k 0 3k;font:800 calc(var(--f)*1.28)/1.08 var(--letra);text-align:center}.t-oficial .l-texto{margin-top:7k}.t-oficial .l-perg{display:flex;align-items:baseline;gap:8k}.t-oficial .l-perg span{flex:1}.t-oficial .l-perg em{flex:none;font:700 max(13px,14k)/1 var(--letra);font-style:normal}.t-oficial .l-perg em::before{content:"";display:inline-block;width:.95em;height:.95em;margin:0 .3em 0 .7em;vertical-align:-.12em;border:2px solid currentColor}.l-pe{padding-top:4k}.l-firma{margin-left:auto;text-align:center;min-width:34%;font:600 max(12px,13k)/1.2 var(--letra)}.l-firma .rubrica{display:block;margin-bottom:-.12em;color:#1d3c74;font-size:max(26px,31k);line-height:.95;transform:rotate(-4deg)}.l-firma .linha{display:block;border-top:1.500px solid currentColor;padding-top:2px}'
    // laudo
    + '.t-laudo .l-topo{display:flex;align-items:center;gap:9k;color:#2a5247;margin-left:46k}.t-laudo .l-marca{width:28k;height:28k}.t-laudo .l-doc{color:#2a5247}.l-campos{display:flex;margin:7k 0 0;border:1.500px solid rgba(42,82,71,.75)}.l-campos div{flex:1 1 auto;min-width:0;padding:1k 8k 0;border-left:1.500px solid rgba(42,82,71,.75);font-size:max(14px,16k);line-height:1.15;white-space:nowrap}.l-campos div:first-child{border-left:0}.l-campos small{display:block;font:700 max(12px,12k)/1.25 var(--letra);color:#2a5247}'
    + '.t-laudo .l-titulo{margin:7k 0 0;font-size:calc(var(--f)*1.16);line-height:1.25;text-decoration:underline;text-underline-offset:.2em}.t-laudo .l-nota{color:#1d3c74;font-size:calc(var(--f)*1.34);line-height:calc(var(--lh)*.98);transform:rotate(-1deg);transform-origin:0 50%}.t-laudo b{font-weight:400;text-decoration:underline;text-underline-offset:.2em}.t-laudo .l-firma{color:#2a5247}'
    // livro
    + '.t-livro .l-topo{font-size:calc(var(--f)*1.16);line-height:1.1;padding-bottom:5k;white-space:nowrap;overflow:visible}.t-livro .l-texto{padding-top:3k}.l-tabela{position:absolute;color:#3a3f52;font-size:calc(var(--f)*.94);line-height:var(--lh)}.l-tabela div{display:flex}.l-tabela span{white-space:nowrap;padding-left:9k}.l-tabela .cab{position:absolute;left:0;right:0;font:700 max(12px,13k)/1.2 var(--letra);color:#8f3527}.l-tabela .riscada span i{position:relative}.l-tabela .riscada span i::after{content:"";position:absolute;left:-5%;right:-6%;top:52%;border-top:2.2px solid #22221f;border-radius:50%;transform:rotate(-3deg)}'
    // placa pichada
    + '.t-parede .l-texto{margin:auto 0}.t-parede .l-texto{text-transform:uppercase;font-weight:400;letter-spacing:.015em;-webkit-text-stroke:.045em currentColor;text-shadow:0 0 .1em rgba(244,238,214,.95),0 0 .34em rgba(244,238,214,.5),0 .05em .05em rgba(6,20,12,.55)}'
    + '@media (prefers-reduced-motion:reduce){#leitura.entra .l-papel,#leitura.entra .l-lado{animation:none}}';
  var el = null, e = {}, L = { aberta: false, d: null, abriu: 0, ms: 0, f: 0, alvo: null, dedo: null };

  function rot(c, n) { var s = (ROT[IDIOMA] || ROT['pt-BR'])[c]; return n === undefined ? s : s.replace('{n}', n); }
  function esc(s) { return Telas.escapar(s); }
  function montar() {
    if (el) return;
    Papelada.estilo(CSS);
    el = Papelada.camada('leitura');
    el.innerHTML = '<div class="l-mesa"><div class="l-papel" lang="pt-BR"><canvas class="l-fundo"></canvas><div class="l-corpo"></div></div></div><aside class="l-lado"><button class="l-fechar" data-l="fechar">' + Telas.icone('fechar') + '<span>' + esc(rot('fechar')) + '</span></button><div class="l-ficha"><small></small><h2></h2><p></p></div></aside>';
    e.mesa = el.querySelector('.l-mesa'); e.papel = el.querySelector('.l-papel'); e.fundo = el.querySelector('.l-fundo'); e.corpo = el.querySelector('.l-corpo'); e.fechar = el.querySelector('.l-fechar');
    e.num = el.querySelector('.l-ficha small'); e.titulo = el.querySelector('.l-ficha h2'); e.lugar = el.querySelector('.l-ficha p');
    el.addEventListener('pointerdown', protegido(encostar, 'leitura')); el.addEventListener('pointerup', protegido(soltar, 'leitura'));
    el.addEventListener('pointercancel', protegido(function () { largar(); }, 'leitura')); el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    window.addEventListener('resize', protegido(ajustar, 'leitura'));
    Papelada.aoFicarProntas(ajustar);
  }

  // ── do texto ao papel ────────────────────────────────────────────────────────────────────
  /** Cada palavra sai um pouco torta. `letra` > 0: cada letra também, como quem ainda aprende a escrever. */
  function palavras(txt, s, torto, letra) {
    return String(txt).split(' ').map(function (p) {
      var h = letra ? p.split('').map(function (c) { return '<u style="transform:translateY(' + ((s() - 0.5) * letra).toFixed(3) + 'em) rotate(' + ((s() - 0.5) * letra * 70).toFixed(1) + 'deg) scale(' + (0.94 + s() * letra).toFixed(2) + ')">' + esc(c) + '</u>'; }).join('') : esc(p);
      return torto ? '<i style="transform:translateY(' + ((s() - 0.5) * torto * 0.07).toFixed(3) + 'em) rotate(' + ((s() - 0.5) * torto * 2.4).toFixed(2) + 'deg)">' + h + '</i>' : '<i>' + h + '</i>';
    }).join(' ');
  }
  /** "FECHADO. Quem precisar…" → ['FECHADO', 'Quem precisar…']; só quando a primeira frase é mesmo um título. */
  function cabeca(d) {
    var m = /^([^.]{3,46})\. +([\s\S]+)$/.exec(d.texto);
    if (!m) return ['', d.texto];
    return m[1] === m[1].toUpperCase() || (d.titulo && m[1].toLowerCase().indexOf(String(d.titulo).toLowerCase()) === 0) ? [m[1], m[2]] : ['', d.texto];
  }
  function marca(nome) { return '<svg class="l-marca" viewBox="0 0 24 24" aria-hidden="true">' + (MARCAS[nome] || MARCAS.onda) + '</svg>'; }
  function feitio(d) { return FEITIO[d.n] && d.papel !== 'radio' ? FEITIO[d.n] : PADRAO[d.papel] || {}; }
  function firma(d) { var a = String(d.assina).split(',')[0].replace(/^Cap\. /, ''), gente = !/diretoria|defesa|comando|cmc/i.test(d.assina); return '<div class="l-firma">' + (gente ? '<span class="rubrica mao">' + esc(a) + '</span>' : '') + '<span class="linha">' + esc(gente && d.assina === a ? 'Visto' : d.assina) + '</span></div>'; }
  function assinatura(d, s, classe) { return d.assina ? '<div class="l-ass ' + classe + '">' + palavras(d.assina, s, 0.6, 0) + '</div>' : ''; }
  var MONTAR = {
    caderno: function (d, s, M) { return '<div class="l-texto ' + M[0] + '"><p>' + palavras(d.texto, s, 1, 0) + '</p></div>' + assinatura(d, s, M[0]); },
    radio: function (d, s) { return '<div class="l-topo forma">' + Telas.icone('onda') + '<span>' + esc(rot('ouvido')) + (d.assina ? ': ' + esc(d.assina) : '') + '</span></div><div class="l-texto forma"><p>' + palavras(d.texto, s, 0.7, 0) + '</p></div>'; },
    crianca: function (d, s) {
      var D = Papeis.desenho(d.n);
      return '<div class="l-escrito"><div class="l-texto forma"><p>' + palavras(d.texto, s, 1.2, 0.1) + '</p></div>' + (d.assina ? '<div class="l-ass forma">' + palavras(d.assina, s, 0, 0.16) + '</div>' : '') + '</div>' + (D || '<span></span>');
    },
    aviso: function (d, s, M) {
      var c = cabeca(d), itens = /^1\. /.test(c[1]) ? c[1].split(/ (?=\d\. [A-ZÀ-Ú])/) : null;
      return (c[0] ? '<div class="l-titulo mao' + (c[0].length > 18 ? ' longo' : '') + '"><span>' + esc(c[0]) + '</span></div>' : '')
        + '<div class="l-texto ' + M[0] + (itens ? ' lista' : '') + '">' + (itens ? itens.map(function (x) { return '<p><i class="l-num">' + x.slice(0, 2) + '</i>' + palavras(x.slice(3), s, 1, 0) + '</p>'; }).join('') : '<p>' + palavras(c[1], s, 1, 0) + '</p>') + '</div>' + assinatura(d, s, M[0]);
    },
    oficial: function (d, s) {
      var F = feitio(d), c = cabeca(d), resto = c[1], perg = '';
      resto = resto.replace(/(Pergunta \d: )([^?]+\?) ?/g, function (x, a, b) { perg += '<div class="l-perg"><span>' + palavras(a + b, s, 0, 0) + '</span><em>sim</em><em>não</em></div>'; return ''; });
      return '<div class="l-topo">' + marca(F.marca) + '<div class="l-orgao">' + esc(F.orgao) + (F.sub ? '<small>' + esc(F.sub) + '</small>' : '') + '</div>' + (F.doc ? '<div class="l-doc">' + esc(F.doc) + '</div>' : '') + '</div>' + (c[0] ? '<div class="l-titulo">' + esc(c[0]) + '</div>' : '')
        + '<div class="l-texto impressa">' + perg + '<p>' + palavras(resto, s, 0, 0) + '</p></div><div class="l-pe">' + (F.carimbo ? '<span class="l-carimbo">' + esc(F.carimbo) + '</span>' : '') + (d.assina ? firma(d) : '') + '</div>';
    },
    laudo: function (d, s) {
      var F = feitio(d), c = cabeca(d), t = c[1], m = /^([A-ZÀ-Ú][A-Za-zÀ-ú ]{3,22}): ([^.]+\.) ([\s\S]+)$/.exec(t), n = t.indexOf('Obs. do conferente'), h = '', nota = '';
      if (n > 0) { nota = '<p class="l-nota mao">' + palavras(t.slice(n), s, 1, 0) + '</p>'; t = t.slice(0, n).trim(); m = /^([A-ZÀ-Ú][A-Za-zÀ-ú ]{3,22}): ([^.]+\.) ([\s\S]+)$/.exec(t); }
      if (m) { h = '<p><b>' + palavras(m[1] + ':', s, 0, 0) + '</b> ' + palavras(m[2], s, 0, 0) + '</p>'; t = m[3]; }
      return '<div class="l-topo">' + marca(F.marca) + '<div class="l-orgao">' + esc(F.orgao) + '</div></div>'
        + (F.campos && F.campos.length ? '<div class="l-campos maquina">' + F.campos.map(function (x) { return '<div><small>' + esc(x[0]) + '</small>' + esc(x[1]) + '</div>'; }).join('') + '</div>' : '')
        + (c[0] ? '<div class="l-titulo maquina">' + esc(c[0]) + '</div>' : '') + '<div class="l-texto maquina">' + h + '<p>' + palavras(t, s, 0.35, 0) + '</p>' + nota + '</div>' + (d.assina ? '<div class="l-pe">' + firma(d) + '</div>' : '');
    },
    livro: function (d, s, M) {
      var F = feitio(d), c = cabeca(d), h = '<div class="l-tabela ' + M[0] + '"><div class="cab">' + F.cab.map(function (x, i) { return '<span style="width:' + F.larg[i] + '%">' + esc(x) + '</span>'; }).join('') + '</div>';
      F.linhas.forEach(function (l, k) { h += '<div class="lin' + (k < (F.riscadas || 0) ? ' riscada' : '') + '">' + l.map(function (x, i) { return '<span style="width:' + F.larg[i] + '%">' + (x ? '<i>' + esc(x) + '</i>' : '&nbsp;') + '</span>'; }).join('') + '</div>'; });
      return h + '</div><div class="l-topo ' + M[0] + '">' + (c[0] ? palavras(c[0], s, 0.6, 0) : '&nbsp;') + '</div><div class="l-texto ' + M[0] + '"><p>' + palavras(c[1], s, 1, 0) + '</p></div>' + assinatura(d, s, M[0]);
    },
    parede: function (d, s) { return '<div class="l-texto forma"><p>' + palavras(d.texto, s, 1.5, 0.05) + '</p></div>'; },
  };
  function topo(x) { var y = 0; while (x && x !== e.corpo) { y += x.offsetTop; x = x.offsetParent; } return y; }
  function esquerda(x) { var y = 0; while (x && x !== e.corpo) { y += x.offsetLeft; x = x.offsetParent; } return y; }

  /** Põe o papel na mesa: mede, acha a maior letra que cabe e só então pinta a matéria em volta do texto. */
  function ajustar() {
    if (!L.aberta) return;
    var k = Papelada.escala(), d = L.d, F = FORMA[d.papel], A = e.mesa.clientWidth, B, w, h, m, f, min, i, livro = d.papel === 'livro', s = Sorte.de(d.n || 7, 3, 75), giro = (s() - 0.5) * (livro || d.papel === 'parede' ? 0.5 : 1.5);
    el.style.setProperty('--k', String(k));
    A = e.mesa.clientWidth; B = e.mesa.clientHeight;
    w = Math.floor(Math.min(A - 12, F.w * k)); h = Math.floor(Math.min(B - 4 - Math.abs(giro) * w * 0.0175 - (livro ? 16 : 0), F.h * k));
    var meio = livro ? Math.round(w * 0.44) : 0;
    m = F.m.map(function (v) { return Math.round(v * k); });
    e.papel.style.cssText = 'left:' + Math.round((A - w) / 2) + 'px;top:' + Math.round((B - h) / 2 - (livro ? 4 : 0)) + 'px;width:' + w + 'px;height:' + h + 'px;--giro:' + giro.toFixed(2) + 'deg;--cor:' + L.mao[1];
    e.corpo.style.padding = m[0] + 'px ' + m[1] + 'px ' + m[2] + 'px ' + (m[3] + meio) + 'px';
    min = MINIMA[L.mao[0]] ; f = Math.max(min, Math.round(F.max * k * (L.mao[0] === 'forma' && F.letra === 'mao' ? 0.86 : 1)));
    for (; ; f -= 1) {
      el.style.setProperty('--f', f + 'px'); el.style.setProperty('--lh', Math.round(f * F.lh) + 'px');
      if (f <= min || (e.corpo.scrollHeight <= h + 1 && (d.papel !== 'crianca' || e.corpo.firstChild.offsetHeight <= h - m[0] - m[2]))) break;
    }
    L.f = f;
    // onde caiu cada linha de texto, para a pauta passar embaixo dela
    var is = e.corpo.querySelectorAll('.l-texto i'), linhas = [], P = [], y, sonda = document.createElement('s'), alt;
    sonda.style.cssText = 'display:inline-block;width:0;height:0'; is[0].appendChild(sonda); alt = topo(sonda) - topo(is[0]) + sonda.offsetHeight; is[0].removeChild(sonda);
    for (i = 0; i < is.length; i++) { y = topo(is[i]) + alt; if (!linhas.length || Math.abs(linhas[linhas.length - 1] - y) > 6) linhas.push(y); if (d.papel === 'parede') P.push([esquerda(is[i]), y, is[i].offsetWidth]); }
    var M = { linhas: linhas, passo: Math.round(f * F.lh), k: k, x: m[3] + meio, meio: meio, feitio: feitio(d), palavras: P, letra: getComputedStyle(document.documentElement).getPropertyValue('--letra') || 'sans-serif' };
    if (livro) {
      var T = e.corpo.querySelector('.l-tabela'), t1 = e.corpo.querySelector('.l-topo'), larg = meio - 16 * k, ac = 0;
      M.topo = t1.offsetTop + t1.offsetHeight; T.style.left = 6 * k + 'px'; T.style.width = larg + 'px'; T.style.top = topo(is[0]) + 'px'; T.firstChild.style.top = M.topo - topo(is[0]) - Math.max(18, 20 * k) + 'px';
      M.colunas = M.feitio.larg.slice(0, -1).map(function (v) { ac += v; return 6 * k + larg * ac / 100 + 4 * k; });
      Array.prototype.forEach.call(T.querySelectorAll('.lin'), function (l, q) { l.style.display = topo(is[0]) + (q + 1) * M.passo > h - 6 ? 'none' : ''; });
    }
    Papeis.pintar(e.fundo, d.papel === 'radio' ? 'caderno' : d.papel, d.n || 0, w, h, M);
  }

  // ── abrir e fechar ───────────────────────────────────────────────────────────────────────
  /** { n, papel, titulo, lugar, texto, assina, fim() }. Quem chama já parou o jogo. */
  function abrir(d) {
    var t0 = agora(), mudo = d.ensaio;
    if (L.aberta) fechar();
    montar(); if (!mudo) veu(false); Papelada.letras(); Papeis.preparar();
    d = { n: Number.isFinite(d.n) ? d.n : 0, papel: FORMA[d.papel] ? d.papel : 'caderno', titulo: d.titulo || '', lugar: d.lugar || '', texto: String(d.texto || ''), assina: d.assina || '', fim: d.fim || null };
    L.d = d; L.aberta = true; L.abriu = t0; L.alvo = null; L.dedo = null;
    L.mao = MAO[d.assina] || MAO['']; if (FORMA[d.papel].letra !== 'mao') L.mao = [FORMA[d.papel].letra, d.papel === 'crianca' || MAO[d.assina] && d.papel === 'radio' ? L.mao[1] : d.papel === 'parede' ? '#f6f0d8' : d.papel === 'oficial' ? '#1f2623' : '#25282b'];
    if (d.papel === 'aviso') L.mao = ['mao', '#1b1a18'];
    if (d.papel === 'radio') L.mao = ['forma', '#26304a'];
    e.num.textContent = d.papel === 'radio' ? rot('radio') : d.n ? rot('bilhete', d.n) : ''; e.titulo.textContent = d.titulo; e.lugar.textContent = d.lugar; e.lugar.style.display = d.lugar ? '' : 'none';
    el.setAttribute('aria-label', d.titulo); el.style.setProperty('--falha', Papeis.falha);
    e.papel.className = 'l-papel t-' + d.papel; e.corpo.innerHTML = MONTAR[d.papel](d, Sorte.de(d.n, 5, 75), L.mao);
    el.className = 'camada'; ajustar();
    el.className = 'camada entra';
    if (!mudo) Papelada.som(d.papel === 'parede' ? 'menu' : 'papel-abre');
    L.ms = agora() - t0;
  }
  function fechar() {
    if (!L.aberta) return;
    var f = L.d.fim;
    L.aberta = false; L.d = null; largar(); el.className = 'camada oculta';
    e.corpo.innerHTML = ''; e.fundo.width = e.fundo.height = 1;     // a folha pintada pesa uns 5 MB: não fica guardada
    Papelada.som('papel-fecha', 0.9);
    if (f) f();
  }
  function travada() { return agora() - L.abriu < TRAVA; }
  /** true = era comigo. Vale para o controle e para o teclado; só o apertar conta. */
  function botao(b, apertado) {
    if (!L.aberta) return false;
    if (apertado === false || travada()) return true;
    if (b === 'a' || b === 'b' || b === 'x' || b === 'start' || b === 'select') fechar();
    return true;
  }
  // O dedo: Fechar, ou qualquer ponto fora do papel. Tocar no papel não fecha: é onde a mão descansa.
  function qual(alvo) { while (alvo && alvo !== el) { if (alvo === e.fechar) return 'fechar'; if (alvo === e.papel) return 'papel'; alvo = alvo.parentNode; } return 'fora'; }
  function encostar(ev) { ev.preventDefault(); ev.stopPropagation(); if (L.dedo !== null || travada()) return; L.dedo = ev.pointerId; L.alvo = qual(ev.target); e.fechar.classList.toggle('apertado', L.alvo === 'fechar'); }
  function largar() { L.dedo = null; L.alvo = null; if (e.fechar) e.fechar.classList.remove('apertado'); }
  function soltar(ev) {
    ev.stopPropagation();
    if (!L.aberta || ev.pointerId !== L.dedo) return;
    var a = L.alvo, q = qual(document.elementFromPoint(ev.clientX, ev.clientY)); largar();
    if (a !== 'papel' && a === q) fechar();
  }

  // Ensaio: a primeira folha da partida custava meio segundo no aparelho (medido no S10+): letra, sombra e degradê que a placa
  // nunca tinha feito. Uma folha e um diário de mentira se desenham na carga, quase invisíveis, e o susto acontece ali. Cada papel
  // tem o seu jeito de pintar: os outros seis passam um por vez, com o título na tela.
  var ENSAIOS = [['aviso', 8], ['caderno', 2], ['laudo', 13], ['livro', 7], ['crianca', 3], ['parede', 5]], fimDoEnsaio = 0;
  function ensaiar(sim) {
    if (sim) {
      abrir({ n: sim[1], papel: sim[0], titulo: 'Ponto de embarque', lugar: 'Vale', texto: 'Água, pão e sombra. Volto logo, antes da chuva das seis.\nEspera por mim na estrada de cima, com as garrafas cheias. Quem passar aqui pode ficar com o que sobrou na despensa.\nNão bebam do rio.', assina: 'Lia', ensaio: true });
      L.aberta = false;
    } else if (!L.aberta) { L.d = null; e.corpo.innerHTML = ''; e.fundo.width = e.fundo.height = 1; el.className = 'camada oculta'; }
    if (sim || !L.aberta) veu(sim);
  }
  function veu(sim) { ['opacity', 'pointerEvents', 'zIndex'].forEach(function (k, i) { el.style[k] = sim ? ['.012', 'none', '99'][i] : ''; }); }
  /** Os outros papéis, depois da carga. Com o jogo andando não vale o risco de engasgar: aí só se perde o ensaio. */
  function ensaiarResto() {
    ENSAIOS.forEach(function (q) { Sistemas.deixar(function () {
      if (L.aberta || Diario.aberto || Jogo.estado !== 'titulo') return;
      ensaiar(q); clearTimeout(fimDoEnsaio); fimDoEnsaio = setTimeout(protegido(function () { ensaiar(null); }, 'ensaio'), 160);
    }); });
  }

  Sistemas.registrar({ nome: 'leitura', ordem: 75, aquece: function () { return [montar, Papelada.letras, Papeis.preparar]; } });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.leitura = {
    abrir: function (d) { Leitura.abrir(d); }, fechar: function () { Leitura.fechar(); }, botao: function (b, v) { return Leitura.botao(b, v); },
    estado: function () { return { aberta: L.aberta, n: L.d ? L.d.n : 0, papel: L.d ? L.d.papel : '', f: L.f, ms: L.ms, letras: Papelada.prontas }; },
  };
  return { ensaiar: ensaiar, ensaiarResto: ensaiarResto, abrir: abrir, fechar: fechar, botao: botao, get aberta() { return L.aberta; } };
})();

// ── o diário: o caderno de quem joga, aberto em duas páginas ─────────────────────────────────
// À esquerda o capítulo e o que há para fazer, à mão. À direita o que já se achou: cada bilhete é uma miniatura do próprio
// papel, e o que falta é só o lugar dele. Tocar abre a Leitura POR CIMA: o diário fica embaixo, parado, com a mesma rolagem.
var Diario = (function () {
  var TRAVA = 250, ANDOU = 12;
  var ROT = {
    'pt-BR': { fechar: 'Fechar', capitulo: 'Capítulo {n}', bilhetes: 'Bilhetes', radio: 'Rádio', de: '{n} de {m}', semObjetivo: 'Nada anotado ainda. O que houver para fazer aparece aqui.', semBilhete: 'Nenhum papel ainda', semBilheteTexto: 'Quem passou por aqui deixou recado: em porta, painel, balcão. O que você ler fica guardado nesta página.', semRadio: 'O rádio ainda não falou', semRadioTexto: 'O que você ouvir fica anotado aqui, para reler quando quiser.', faltam: 'Faltam {n}', falta1: 'Falta 1', feito: 'feito', agora: 'agora', diario: 'Diário' },
    en: { fechar: 'Close', capitulo: 'Chapter {n}', bilhetes: 'Notes', radio: 'Radio', de: '{n} of {m}', semObjetivo: 'Nothing written down yet. Things to do will show up here.', semBilhete: 'No papers yet', semBilheteTexto: 'People left word behind: on doors, dashboards, counters. Whatever you read is kept on this page.', semRadio: 'The radio has not spoken yet', semRadioTexto: 'What you hear gets written down here, to read again whenever you want.', faltam: '{n} missing', falta1: '1 missing', feito: 'done', agora: 'now', diario: 'Journal' },
    es: { fechar: 'Cerrar', capitulo: 'Capítulo {n}', bilhetes: 'Notas', radio: 'Radio', de: '{n} de {m}', semObjetivo: 'Nada anotado todavía. Lo que haya que hacer aparece aquí.', semBilhete: 'Ningún papel todavía', semBilheteTexto: 'Quien pasó por aquí dejó recado: en puertas, tableros, mostradores. Lo que leas se guarda en esta página.', semRadio: 'La radio todavía no habló', semRadioTexto: 'Lo que oigas queda anotado aquí, para releerlo cuando quieras.', faltam: 'Faltan {n}', falta1: 'Falta 1', feito: 'hecho', agora: 'ahora', diario: 'Diario' },
  };
  var CSS = '#diario{--k:1;pointer-events:auto;touch-action:none;color:var(--tinta);background:radial-gradient(ellipse at 50% 50%,rgba(12,18,15,.6),rgba(3,6,5,.93) 92%)}#diario.oculta{display:none}#diario button{border:0;background:none;padding:0;margin:0;color:inherit;font-family:var(--letra);font-weight:800;touch-action:none;text-align:left}#diario h2,#diario h3,#diario p,#diario ul{margin:0;padding:0;list-style:none}'
    + '.d-livro{position:absolute}#diario.entra .d-livro{animation:l-sobe .2s cubic-bezier(.2,.75,.3,1)}.d-pag{position:absolute;top:0;bottom:0;display:flex;flex-direction:column;min-width:0}'
    + '.d-rola{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:none;-webkit-mask-image:linear-gradient(transparent,#000 9px,#000 calc(100% - 20px),transparent);mask-image:linear-gradient(transparent,#000 9px,#000 calc(100% - 20px),transparent)}.d-rola::-webkit-scrollbar{display:none}#diario .d-rola button{touch-action:pan-y}'
    // página da esquerda
    + '.d-cap{flex:none;font:700 max(12px,14k)/1.2 var(--letra);color:#a8301f}#diario .d-tit{flex:none;margin:0 0 5k;font-size:max(30px,40k);line-height:.98;color:#1f3158;transform:rotate(-1.2deg);transform-origin:0 100%}.d-obj{padding:9px 4k 24px 2px!important}.d-obj li{position:relative;display:grid;grid-template-columns:30k minmax(0,1fr);gap:0 5k;padding:5k 0;font-size:max(18px,20k);line-height:1.2;color:#28324a}'
    + '.d-obj svg{width:27k;height:27k;margin-top:-2k;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.d-obj .feito{color:#6d6a5a}.d-obj .feito svg path+path{stroke:#a8301f;stroke-width:3}.d-obj .feito span{text-decoration:line-through;-webkit-text-decoration:line-through 1.5px rgba(58,54,44,.55);text-decoration:line-through 1.5px rgba(58,54,44,.55)}'
    + '.d-obj .atual{color:#17233f;font-size:max(20px,23k)}.d-obj .atual span b{font-weight:400;padding:.06em .3em .1em .24em;margin-left:-.24em;background:linear-gradient(178deg,rgba(240,190,38,0) 6%,rgba(240,190,38,.72) 12%,rgba(244,200,60,.58) 84%,rgba(240,190,38,0) 92%);border-radius:.5em .2em .6em .15em;-webkit-box-decoration-break:clone;box-decoration-break:clone}.d-obj .atual svg{color:#a8301f;width:30k;height:30k;stroke-width:2.6}.d-obj .nada{display:block;color:#5d5a4a}'
    // abas e fechar, no feitio da mochila
    + '.d-topo{flex:none;display:flex;gap:6k;align-items:stretch;margin-bottom:3k}#diario .d-aba{flex:1 1 0;min-width:0;height:45k;min-height:44px;display:flex;flex-direction:column;justify-content:center;padding:0 2px 0 4px;font-size:max(15px,18k);line-height:1.02;white-space:nowrap;color:#4d4a35;border-bottom:4px solid rgba(27,33,28,.2)}.d-aba small{font-size:max(12px,12.5k);font-weight:700;line-height:1.15}#diario .d-aba.atual{color:var(--tinta);border-bottom-color:var(--alerta)}#diario .d-aba:first-child{flex-grow:1.25}'
    + '#diario .d-fechar{flex:none;width:116k;height:45k;min-height:44px;display:flex;align-items:center;justify-content:center;gap:5px;border:2px solid var(--tinta);border-radius:4px;font-size:max(15px,17k)}.d-fechar .ic{font-size:19k;stroke-width:3}#diario .apertado{background:var(--tinta);color:var(--papel)}'
    // miniaturas
    + '.d-grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:max(68px,80k);gap:11k 11k;padding:11px 9px 26px 6px}#diario .d-mini{position:relative;min-width:0;display:flex;align-items:center;justify-content:center;padding:8k 9k;text-align:center;font-size:max(16px,17.5k);line-height:1;font-weight:400;color:#26304a;background-color:#efe8d2;box-shadow:0 2px 4px rgba(40,26,8,.42),inset 0 0 14px rgba(110,80,34,.24);transform:rotate(var(--g));overflow-wrap:break-word}.d-mini>span{position:relative;min-width:0;max-width:100%}'
    + '#diario .d-mini.forma{font-family:' + Papelada.FORMA + '}#diario .d-mini.mao{font-family:' + Papelada.MAO + '}#diario .d-mini.maquina{font-family:' + Papelada.MAQUINA + '}#diario .d-mini.apertado{background-image:none;background-color:var(--tinta);color:var(--papel)}#diario .d-mini.foco,#diario .d-fala.foco,#diario .d-aba.foco,#diario .d-fechar.foco{outline:3px solid var(--tinta);outline-offset:1px;box-shadow:0 0 0 7px var(--placa);z-index:2}'
    + '#diario .d-mini.caderno{padding-left:20k;background-image:radial-gradient(circle at 6k 6.5k,#9c8a62 0 2.3k,transparent 2.9k),linear-gradient(90deg,transparent 14k,rgba(186,64,58,.55) 14k calc(14k + 1px),transparent calc(14k + 1px)),repeating-linear-gradient(transparent 0 12k,rgba(74,112,158,.36) 12k 13k);background-size:100% 13k,auto,auto;background-repeat:repeat-y,repeat,repeat}'
    + '#diario .d-mini.crianca{color:#35477e;justify-content:flex-start;padding:4k 5k 4k 8k;background-color:#f3eedf}.d-mini.crianca>span{flex:1}.d-mini.crianca .l-desenho{flex:none;width:49k;height:49k;margin-left:3k}'
    + '#diario .d-mini.aviso{color:#1b1a18;font-size:max(19px,22k);line-height:.88;font-weight:600;-webkit-text-stroke:.03em currentColor;background-color:#bd945f;background-image:repeating-linear-gradient(90deg,rgba(70,42,12,.12) 0 2px,transparent 2px 5px)}#diario .d-mini.aviso.claro{background-color:#e9dba9;background-image:none}.d-mini.aviso::before,.d-mini.aviso::after{content:"";position:absolute;width:27k;height:11k;top:-3k;left:-8k;transform:rotate(-38deg);background:rgba(224,206,152,.86);box-shadow:0 1px 2px rgba(40,24,6,.35)}.d-mini.aviso::after{left:auto;right:-8k;transform:rotate(38deg)}'
    + '#diario .d-mini.oficial{color:#1f2623;background-color:#ece8db;padding-top:19k;font:800 max(13px,14k)/1.04 var(--letra)}.d-mini.oficial::before{content:"";position:absolute;left:9k;right:9k;top:8k;height:8k;border-bottom:3px double #2a3a34;background:linear-gradient(90deg,#2a3a34 0 7k,transparent 7k 11k,rgba(42,58,52,.6) 11k 58%,transparent 58%);background-size:100% 4k;background-repeat:no-repeat}'
    + '#diario .d-mini.laudo{color:#25282b;background-color:#e3e4cd;font-size:max(12px,12.5k);line-height:1.14;padding-top:16k;background-image:repeating-linear-gradient(transparent 0 12k,rgba(56,104,92,.3) 12k 13k)}.d-mini.laudo svg{position:absolute;left:9k;top:-7k;width:13k;height:28k;fill:none;stroke:#6b7173;stroke-width:2.6;filter:drop-shadow(1px 1px 1px rgba(40,24,6,.5))}'
    + '#diario .d-mini.livro{background-color:#e9dfc0;border:solid #4b3324;border-width:3px 4px 4px;background-image:linear-gradient(90deg,transparent 14%,rgba(60,40,14,.42) 19.5%,rgba(44,28,8,.7) 20%,rgba(60,40,14,.32) 20.6%,transparent 30%),repeating-linear-gradient(transparent 0 12k,rgba(70,104,140,.32) 12k 13k);padding-left:26%}'
    + '#diario .d-mini.parede{color:#f6f0d8;background-color:#23573f;border-radius:5px;box-shadow:0 2px 4px rgba(20,14,4,.5),inset 0 0 0 3px #23573f,inset 0 0 0 5px rgba(226,230,214,.75);text-transform:uppercase;text-shadow:0 0 5px rgba(244,238,214,.6)}'
    + '.d-falta{box-shadow:inset 0 0 0 1.5px rgba(74,56,24,.2);background:rgba(74,56,24,.05);transform:rotate(var(--g));border-radius:1px 9px 1px 1px}.d-grade .d-vazio{grid-column:1/4;grid-row:span 2}'
    // rádio
    + '.d-falas{display:flex;flex-direction:column;gap:7k;padding:11px 5px 26px}#diario .d-fala{flex:none;display:grid;grid-template-columns:30k minmax(0,1fr);gap:0 8k;align-items:center;min-height:max(58px,64k);padding:5k 8k;border-bottom:1.5px dotted rgba(27,33,28,.42)}.d-fala .ic{font-size:27k;color:#a8301f}#diario .d-fala.apertado .ic{color:inherit}.d-fala b{display:block;font-size:max(14px,16k);line-height:1.1;font-weight:800}.d-fala span span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:1px;padding-bottom:2px;font-size:max(16px,17k);line-height:1.17;color:#28324a}#diario .d-fala.apertado span{color:inherit}.d-resto{padding:6k 8k;font:700 max(12px,14k)/1.2 var(--letra);color:#5d5a45}'
    + '#diario .d-mapa{overflow:hidden;-webkit-mask-image:none;mask-image:none;margin:2k 4k 4k 0}.d-mapa canvas{display:block;width:100%;height:100%;touch-action:none}#diario .d-aba[data-k="2"] small{font-weight:600}'
    + '.d-vazio{align-self:center;display:flex;align-items:center;gap:15k;padding:4k 8k}.d-vazio svg{flex:none;width:92k;height:92k;fill:none;stroke:#28324a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;opacity:.86}#diario .d-vazio h3{font-size:max(24px,29k);line-height:1;color:#1f3158}#diario .d-vazio p{margin-top:5k;font:500 max(14px,15k)/1.32 system-ui,Roboto,sans-serif;color:#3f3d30}.d-falas .d-vazio{margin-top:34k}'
    + '@media (prefers-reduced-motion:reduce){#diario.entra .d-livro{animation:none}}';
  // riscos à caneta, 24 × 24
  var CAIXA = '<path d="M4.500 5.200C9 4.300 15 4.600 19.600 4.900C19.900 10 19.500 15 19.300 19.400C14 19.900 9 19.500 4.800 19.200C4.300 14 4.700 9 4.500 5.200z"/>';
  var RISCO = { feito: CAIXA + '<path d="M7 11.500C9 13.500 10 15.500 11 17.500C13.500 11.500 17 6.500 22 2.500"/>', atual: '<path d="M2.500 12.500C8 11.600 14 12.300 20 12M14 5.500C16.500 8 18.500 10 21 12C18.500 14 16.500 16.500 14.500 19.500"/>', outro: CAIXA };
  var VAZIO_PAPEL = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 26l42-9 13 62-42 9z"/><path d="M31 38l25-5.400M33 48l25-5.400M35 58l16-3.500"/><path d="M62 17l5 23" stroke-dasharray="1 7"/><path d="M38 14c5-7 15-8 17-2s-6 9-9 5"/><path d="M92 40L69 74l-3 11 9-6L98 45zM69 74l6 5"/></svg>';
  var VAZIO_RADIO = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M17 41c22-2 44-2 66 0c1 14 1 28 0 42c-22 2-44 2-66 0c-1-14-1-28 0-42z"/><circle cx="37" cy="62" r="13"/><path d="M29 57h16M27 62h20M29 67h16M60 53h15M60 60h15M61 74v.5M73 74v.5M30 40L68 12"/><path d="M75 8c4 3 5 8 3 12M83 3c7 6 8 15 4 22" opacity=".55"/></svg>';
  var CLIPE = '<svg viewBox="0 0 13 28" aria-hidden="true"><path d="M9.500 8v13a3.300 3.300 0 0 1-6.500 0V5a2.300 2.300 0 0 1 4.500 0v13"/></svg>';
  var el = null, e = {}, D = { aberto: false, d: null, aba: 0, foco: 0, teclas: false, abriu: 0, ms: 0, lista: [[], [], []] }, dedo = { id: null, x: 0, y: 0, alvo: null };

  function rot(c, n, m) { var s = (ROT[IDIOMA] || ROT['pt-BR'])[c]; return n === undefined ? s : s.replace('{n}', n).replace('{m}', m); }
  function esc(s) { return Telas.escapar(s); }
  function montar() {
    if (el) return;
    Papelada.estilo(CSS);
    el = Papelada.camada('diario');
    var leitura = $('leitura'); if (leitura) el.parentNode.insertBefore(leitura, el.nextSibling);    // a leitura abre por cima
    el.setAttribute('aria-label', rot('diario'));
    el.innerHTML = '<div class="d-livro"><canvas class="l-fundo"></canvas><section class="d-pag d-esq"><div class="d-cap"></div><h2 class="d-tit mao"></h2><ul class="d-rola d-obj forma"></ul></section>'
      + '<section class="d-pag d-dir"><div class="d-topo"><button class="d-aba" data-d="aba" data-k="0"><span>' + esc(rot('bilhetes')) + '</span><small></small></button><button class="d-aba" data-d="aba" data-k="1"><span>' + esc(rot('radio')) + '</span><small></small></button><button class="d-aba" data-d="aba" data-k="2"><span>' + esc(t('mapa')) + '</span><small></small></button><button class="d-fechar" data-d="fechar">' + Telas.icone('fechar') + '<span>' + esc(rot('fechar')) + '</span></button></div>'
      + '<div class="d-rola" data-k="0"><div class="d-grade"></div></div><div class="d-rola" data-k="1"><div class="d-falas"></div></div><div class="d-rola d-mapa" data-k="2"><canvas></canvas></div></section></div>';
    e.livro = el.querySelector('.d-livro'); e.fundo = el.querySelector('.l-fundo'); e.esq = el.querySelector('.d-esq'); e.dir = el.querySelector('.d-dir'); e.cap = el.querySelector('.d-cap'); e.tit = el.querySelector('.d-tit'); e.obj = el.querySelector('.d-obj');
    e.abas = el.querySelectorAll('.d-aba'); e.rolas = e.dir.querySelectorAll('.d-rola'); e.grade = el.querySelector('.d-grade'); e.falas = el.querySelector('.d-falas'); e.mapa = el.querySelector('.d-mapa canvas');
    e.mapa.addEventListener('pointerdown', protegido(mapaEncosta, 'mapa')); e.mapa.addEventListener('pointermove', protegido(mapaMexe, 'mapa')); e.mapa.addEventListener('pointerup', protegido(mapaSolta, 'mapa')); e.mapa.addEventListener('pointercancel', protegido(mapaSolta, 'mapa'));
    el.addEventListener('pointerdown', protegido(encostar, 'diario')); el.addEventListener('pointermove', protegido(mexer, 'diario')); el.addEventListener('pointerup', protegido(soltar, 'diario'));
    el.addEventListener('pointercancel', protegido(largar, 'diario')); el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    window.addEventListener('resize', protegido(medir, 'diario'));
  }

  // ── o caderno, pintado uma vez por abertura ──────────────────────────────────────────────
  function medir() {
    if (!D.aberto) return;
    var k = Papelada.escala(), cs, L, A, x0, x1, w, h, meio, e2;
    el.style.setProperty('--k', String(k));
    e.livro.style.cssText = 'left:calc(' + 10 * k + 'px + env(safe-area-inset-left));right:calc(' + 10 * k + 'px + env(safe-area-inset-right));top:' + 7 * k + 'px;bottom:' + 8 * k + 'px';
    w = e.livro.offsetWidth; h = e.livro.offsetHeight; meio = Math.round(w * 0.42);
    e.esq.style.cssText = 'left:' + 26 * k + 'px;width:' + (meio - 26 * k - 24 * k) + 'px;padding:' + 17 * k + 'px 0 ' + 8 * k + 'px';
    e.dir.style.cssText = 'left:' + (meio + 25 * k) + 'px;width:' + (w - meio - 25 * k - 15 * k) + 'px;padding:' + 11 * k + 'px 0 ' + 6 * k + 'px';
    pintar(w, h, meio, k); if (D.aba === 2) pintarMapa();
  }
  function pintar(w, h, meio, k) {
    Papeis.preparar();
    var c = e.fundo, a = Papeis.ajuda, E = Math.min(1.25, window.devicePixelRatio || 1), g = c.getContext('2d'), s = Sorte.de(75, 11, 4), M = 14, i, x, y, q;
    c.width = Math.round((w + M * 2) * E); c.height = Math.round((h + M * 2) * E); c.style.cssText = 'left:' + -M + 'px;top:' + -M + 'px;width:' + (w + M * 2) + 'px;height:' + (h + M * 2) + 'px';
    g.setTransform(E, 0, 0, E, M * E, M * E); g.escala = E;
    // a capa: lona de caderneta, gasta nas pontas
    var P = new Path2D(); if (P.roundRect) P.roundRect(-3, -3, w + 6, h + 7, 11 * k); else P.rect(-3, -3, w + 6, h + 7);
    a.base(g, P, w, h, '#3b4438', { nuvem: 1 }); for (y = -3; y < h + 6; y += 3) a.linha(g, -4, y, w + 4, y, 'rgba(10,14,8,.16)', 1); for (x = -3; x < w + 6; x += 3) a.linha(g, x, -4, x, h + 5, 'rgba(220,226,190,.05)', 1); a.gasta(g, P, 1.6); g.restore();
    [[7, meio, 0], [meio, w - 7, 1]].forEach(function (b) {
      var L = b[1] - b[0], lado = b[2], H = h - 11, F;
      g.save(); g.translate(b[0], 5);
      for (i = 3; i >= 1; i--) { g.fillStyle = i % 2 ? '#c6b88f' : '#a3946a'; g.fillRect(lado ? 3 : -i * 1.3, 2, L - 3 + (lado ? i * 1.3 : 0), H - 2 + i * 1.2); }
      F = a.contorno(s, L, H, [0.8, lado ? 1.4 : 0, 1.4, lado ? 0 : 1.4], 16, null); g.save(); g.clip(F);
      g.fillStyle = '#ece3c8'; g.fillRect(-5, -5, L + 10, H + 10); a.tinge(g, L, H, lado);
      if (!lado) for (y = 22 * k; y < H; y += 20 * k) a.linha(g, 0, y, L, y, 'rgba(74,112,158,.17)', 1); else for (y = 13 * k; y < H; y += 13 * k) for (x = 12 * k; x < L; x += 13 * k) { g.fillStyle = 'rgba(74,92,120,.17)'; g.fillRect(x, y, 1.3, 1.3); }
      a.fibras(g, s, L, H, 110, 'rgba(90,66,26,.1)'); a.mancha(g, s, lado ? L * 0.98 : L * 0.04, H * (lado ? 0.98 : 0.93), 62 * k, Papeis.UMIDO, 1); a.mare(g, s, L, H, (15 + s() * 12) * k, '64,80,52', 1); a.amassado(g, s, L, H, 12, 0.42);
      if (!lado) { q = g; q.strokeStyle = 'rgba(96,58,20,.16)'; q.lineWidth = 2.4; q.beginPath(); q.arc(L * 0.72, H * 0.86, 34 * k, 0.5, 6); q.stroke(); }
      q = g.createLinearGradient(lado ? 0 : L, 0, lado ? 70 * k : L - 70 * k, 0); q.addColorStop(0, 'rgba(44,30,10,.55)'); q.addColorStop(0.2, 'rgba(60,42,16,.22)'); q.addColorStop(0.5, 'rgba(70,50,20,.05)'); q.addColorStop(0.75, 'rgba(255,251,230,.18)'); q.addColorStop(1, 'rgba(255,251,230,0)'); g.fillStyle = q; g.fillRect(-5, -5, L + 10, H + 10);
      a.gasta(g, F, 0.8); a.pingos(g, s, L, H, 22, 'rgba(70,46,16,.26)'); g.restore(); g.restore();
    });
    // a espiral que segura tudo
    for (y = 20 * k; y < h - 14 * k; y += 19.4 * k) {
      [-9.5, 9.5].forEach(function (d) { g.fillStyle = 'rgba(30,20,8,.8)'; g.beginPath(); g.arc(meio + d * k, y, 3.2 * k, 0, 7); g.fill(); });
      g.lineCap = 'round'; [[5, 'rgba(24,16,6,.42)', 2.4], [3.8, '#474c4b', 0], [2.3, '#a9aeaa', -0.5], [0.9, '#f3f4ee', -1]].forEach(function (f) { g.strokeStyle = f[1]; g.lineWidth = f[0] * k; g.beginPath(); g.moveTo(meio - 9.5 * k, y + f[2]); g.bezierCurveTo(meio - 7 * k, y - 8 * k + f[2], meio + 7 * k, y - 8 * k + f[2], meio + 9.5 * k, y + f[2]); g.stroke(); });
    }
  }

  // ── preencher ────────────────────────────────────────────────────────────────────────────
  function mini(b, i) {
    var claro = b.n === 8 || b.n === 20 || b.n === 32, p = /^(aviso|caderno|crianca|oficial|laudo|parede|livro)$/.test(b.papel) ? b.papel : 'caderno';
    var letra = p === 'laudo' ? 'maquina' : p === 'aviso' ? 'mao' : p === 'oficial' ? '' : 'forma';
    return '<button class="d-mini ' + p + ' ' + letra + (claro ? ' claro' : '') + '" data-d="bilhete" data-k="' + i + '" style="--g:' + (((b.n || i) * 7919 % 100) / 100 * 3 - 1.5).toFixed(2) + 'deg" aria-label="' + esc(b.titulo + '. ' + (b.lugar || '')) + '">' + (p === 'laudo' ? CLIPE : '') + '<span>' + esc(b.titulo) + '</span>' + (p === 'crianca' ? Papeis.desenho(b.n) : '') + '</button>';
  }
  function vazio(svg, titulo, texto) { return '<div class="d-vazio">' + svg + '<div><h3 class="mao">' + esc(titulo) + '</h3><p>' + esc(texto) + '</p></div></div>'; }
  function preencher() {
    var d = D.d, B = (d.bilhetes || []), R = (d.radios || []), h = '', i, falta;
    D.lista = [B.filter(Boolean), R.filter(Boolean), []];
    e.cap.textContent = Number.isFinite(d.capitulo) ? rot('capitulo', d.capitulo) : ''; e.tit.textContent = d.titulo || rot('diario');
    (d.objetivos || []).forEach(function (o) { var q = o.feito ? 'feito' : o.atual ? 'atual' : 'outro'; h += '<li class="' + q + '"><svg viewBox="0 0 24 24" role="img" aria-label="' + (q === 'outro' ? '' : esc(rot(q === 'feito' ? 'feito' : 'agora'))) + '">' + RISCO[q] + '</svg><span><b>' + esc(o.txt) + '</b></span></li>'; });
    e.obj.innerHTML = h || '<li class="nada">' + esc(rot('semObjetivo')) + '</li>';
    h = D.lista[0].length ? D.lista[0].map(mini).join('') : vazio(VAZIO_PAPEL, rot('semBilhete'), rot('semBilheteTexto'));
    for (i = 0, falta = B.length - D.lista[0].length; i < falta; i++) h += '<i class="d-falta" style="--g:' + ((i * 7919 % 97) / 97 * 3 - 1.5).toFixed(2) + 'deg"></i>';
    e.grade.innerHTML = h;
    h = D.lista[1].length ? D.lista[1].map(function (r, k) { return '<button class="d-fala" data-d="radio" data-k="' + k + '">' + Telas.icone('onda') + '<span><b>' + esc(r.quem || '') + '</b><span class="forma">' + esc(r.texto) + '</span></span></button>'; }).join('') : vazio(VAZIO_RADIO, rot('semRadio'), rot('semRadioTexto'));
    falta = R.length - D.lista[1].length; if (falta > 0 && D.lista[1].length) h += '<div class="d-resto">' + esc(falta === 1 ? rot('falta1') : rot('faltam', falta)) + '</div>';
    e.falas.innerHTML = h;
    e.abas[0].lastChild.textContent = rot('de', D.lista[0].length, B.length); e.abas[1].lastChild.textContent = rot('de', D.lista[1].length, R.length);
    // o objetivo de agora aparece sem rolar
    e.obj.scrollTop = 0; e.rolas[0].scrollTop = e.rolas[1].scrollTop = 0;
    var at = e.obj.querySelector('.atual'); if (at && at.offsetTop - e.obj.offsetTop + at.offsetHeight > e.obj.clientHeight - 12) e.obj.scrollTop = at.offsetTop - e.obj.offsetTop - e.obj.clientHeight * 0.4;
  }
  function mostrarAba() { for (var i = 0; i < 3; i++) { e.abas[i].classList.toggle('atual', i === D.aba); e.rolas[i].style.display = i === D.aba ? '' : 'none'; } }
  function itens() { return e.rolas[D.aba].querySelectorAll('[data-k][data-d]'); }
  /** foco: 0 ou mais = item da lista; -1 = as abas */
  function pintarFoco() {
    var L = itens(), i, a = el.querySelectorAll('.foco');
    for (i = 0; i < a.length; i++) a[i].classList.remove('foco');
    if (!D.teclas) return;
    if (D.aba === 2) { e.abas[2].classList.add('foco'); return; }
    if (D.foco >= L.length) D.foco = L.length - 1;
    var x = D.foco < 0 ? e.abas[D.aba] : L[D.foco], r = e.rolas[D.aba], t;
    x.classList.add('foco');
    if (D.foco < 0) { r.scrollTop = 0; return; }
    t = x.offsetTop - r.offsetTop;                          // só a lista rola: scrollIntoView empurraria a página inteira
    if (t - 16 < r.scrollTop) r.scrollTop = t - 16; else if (t + x.offsetHeight + 24 > r.scrollTop + r.clientHeight) r.scrollTop = t + x.offsetHeight + 24 - r.clientHeight;
  }
  function trocarAba(k, foco) { k = (k + 3) % 3; if (k !== D.aba) Papelada.som('papel-vira', 0.8); D.aba = k; D.foco = foco === undefined ? 0 : foco; mostrarAba(); if (k === 2) pintarMapa(); pintarFoco(); }
  // ── a aba do mapa ──
  var mao = { id: null, x: 0, y: 0, ax: 0, ay: 0, andou: false };
  function pintarMapa() { var r = e.rolas[2]; Mapa.alvo = Hud.alvo; Mapa.desenhar(e.mapa, r.clientWidth, r.clientHeight, Math.max(0.8, Papelada.escala())); e.abas[2].lastChild.textContent = Mapa.dica(); }
  function mapaEncosta(ev) { ev.preventDefault(); ev.stopPropagation(); if (mao.id !== null || travado()) return; mao.id = ev.pointerId; mao.ax = mao.x = ev.clientX; mao.ay = mao.y = ev.clientY; mao.andou = false; if (e.mapa.setPointerCapture) try { e.mapa.setPointerCapture(ev.pointerId); } catch (x) { /* o dedo já saiu */ } }
  function mapaMexe(ev) { if (ev.pointerId !== mao.id) return; ev.stopPropagation(); if (!mao.andou && Math.abs(ev.clientX - mao.ax) + Math.abs(ev.clientY - mao.ay) < ANDOU) return; mao.andou = true; if (Mapa.andar(ev.clientX - mao.x, ev.clientY - mao.y)) pintarMapa(); mao.x = ev.clientX; mao.y = ev.clientY; }
  function mapaSolta(ev) { if (ev.pointerId !== mao.id) return; ev.stopPropagation(); mao.id = null; if (!mao.andou && ev.type === 'pointerup' && D.aberto) { Mapa.zoom(); pintarMapa(); Papelada.som('menu', 0.8); } }
  function ler(k) {
    var x = D.lista[D.aba][k];
    if (!x) return;
    D.foco = k;
    Leitura.abrir(D.aba ? { n: 100 + (D.d.radios || []).indexOf(x), papel: 'radio', titulo: x.quem || rot('radio'), lugar: '', texto: x.texto, assina: x.quem, fim: voltou } : { n: x.n, papel: x.papel, titulo: x.titulo, lugar: x.lugar, texto: x.texto, assina: x.assina, fim: voltou });
  }
  function voltou() { D.abriu = agora() - 100; if (D.aberto) pintarFoco(); }   // o toque que fechou o papel não abre outro

  // ── abrir, fechar, dedo e botões ─────────────────────────────────────────────────────────
  /** { capitulo, titulo, objetivos: [{ txt, feito, atual }], bilhetes: [{…} ou null], radios: [{ quem, texto } ou null], fim() } */
  function abrir(d) {
    var t0 = agora();
    if (D.aberto) fechar();
    montar(); Papelada.letras(); Papeis.preparar();
    D.d = d || {}; D.aberto = true; D.abriu = t0; D.aba = D.d.aba || 0; D.foco = 0; D.teclas = false; largar(); mao.id = null;
    el.style.setProperty('--falha', Papeis.falha); el.className = 'camada';
    mostrarAba(); medir(); preencher(); if (D.aba === 2) pintarMapa(); pintarFoco();
    el.className = 'camada entra';
    if (!D.d.ensaio) Papelada.som('papel-abre');
    D.ms = agora() - t0;
  }
  function fechar() {
    if (!D.aberto) return;
    var f = D.d.fim;
    D.aberto = false;
    if (Leitura.aberta && !el.classList.contains('oculta')) Leitura.fechar();
    D.d = null; D.lista = [[], [], []]; e.mapa.width = e.mapa.height = 1; largar(); el.className = 'camada oculta'; e.grade.innerHTML = e.falas.innerHTML = ''; e.fundo.width = e.fundo.height = 1;
    Papelada.som('papel-fecha', 0.9);
    if (f) f();
  }
  function travado() { return agora() - D.abriu < TRAVA; }
  function botao(b, apertado) {
    if (!D.aberto) return false;
    if (Leitura.aberta) return Leitura.botao(b, apertado);
    if (apertado === false) return true;
    if (b === 'b' || b === 'start' || b === 'select') { if (!travado()) fechar(); return true; }
    if (travado() && (b === 'a' || b === 'x')) return true;
    if (b === 'l' || b === 'r') { D.teclas = true; trocarAba(D.aba + (b === 'l' ? -1 : 1)); return true; }
    if (D.aba === 2) { // A aproxima; de perto as direções passeiam pelo vale, de longe trocam de aba
      if (b === 'a' || b === 'x') { Mapa.zoom(); pintarMapa(); Papelada.som('menu', 0.8); return true; }
      if (Mapa.perto) { Mapa.andar(b === 'left' ? 60 : b === 'right' ? -60 : 0, b === 'up' ? 60 : b === 'down' ? -60 : 0); pintarMapa(); } else if (b === 'left' || b === 'right') trocarAba(D.aba + (b === 'left' ? -1 : 1), -1);
      return true;
    }
    var n = itens().length, col = D.aba ? 1 : 3, f = D.foco;
    if (!D.teclas) { D.teclas = true; if (b !== 'a') { if (!n) D.foco = -1; pintarFoco(); return true; } }    // a primeira direção só mostra onde está
    if (b === 'a') { if (f < 0) trocarAba(D.aba + 1, -1); else ler(f); return true; }
    if (f < 0) { if (b === 'left' || b === 'right') trocarAba(D.aba + (b === 'left' ? -1 : 1), -1); else if (b === 'down' && n) D.foco = 0; }
    else if (b === 'up') D.foco = f - col < 0 ? -1 : f - col; else if (b === 'down') D.foco = Math.min(n - 1, f + col);
    else if (b === 'left' && !D.aba) D.foco = Math.max(0, f - 1); else if (b === 'right' && !D.aba) D.foco = Math.min(n - 1, f + 1); else if (b === 'left' || b === 'right') { trocarAba(D.aba + (b === 'left' ? -1 : 1)); return true; }
    if (D.foco !== f) Papelada.som('menu', 0.7);
    pintarFoco();
    return true;
  }
  function qual(alvo) { while (alvo && alvo !== el) { if (alvo.getAttribute && alvo.getAttribute('data-d')) return alvo; if (alvo === e.livro) return 'livro'; alvo = alvo.parentNode; } return 'fora'; }
  function encostar(ev) {
    ev.preventDefault(); ev.stopPropagation();
    if (dedo.id !== null || travado()) return;
    D.teclas = false; pintarFoco();
    dedo.id = ev.pointerId; dedo.x = ev.clientX; dedo.y = ev.clientY; dedo.alvo = qual(ev.target);
    if (dedo.alvo.classList) dedo.alvo.classList.add('apertado');
  }
  // passou de 12 px: é rolagem, não escolha (o navegador também avisa com pointercancel)
  function mexer(ev) { if (ev.pointerId === dedo.id && Math.abs(ev.clientX - dedo.x) + Math.abs(ev.clientY - dedo.y) > ANDOU) { var i = dedo.id; largar(); dedo.id = i; } }
  function largar() { if (dedo.alvo && dedo.alvo.classList) dedo.alvo.classList.remove('apertado'); dedo.id = null; dedo.alvo = null; }
  function soltar(ev) {
    ev.stopPropagation();
    if (ev.pointerId !== dedo.id) return;
    var b = dedo.alvo; largar();
    if (!D.aberto || !b || !b.getAttribute) return;
    var q = b.getAttribute('data-d'), k = Number(b.getAttribute('data-k'));
    if (q === 'fechar') fechar(); else if (q === 'aba') trocarAba(k); else ler(k);
  }

  function ensaiar(sim) { // o mesmo ensaio, para o diário (ver Leitura)
    if (sim) {
      abrir({ capitulo: 1, titulo: 'a', objetivos: [{ txt: 'Achar água', feito: false, atual: true }], bilhetes: [{ n: 1, papel: 'caderno', titulo: 'a', lugar: 'a', txt: 'Água', texto: 'Água' }], radios: [], ensaio: true });
      D.aberto = false;
    } else if (!D.aberto) { D.d = null; D.lista = [[], [], []]; el.className = 'camada oculta'; e.grade.innerHTML = e.falas.innerHTML = ''; e.fundo.width = e.fundo.height = 1; }
    el.style.opacity = sim ? '.012' : ''; el.style.pointerEvents = sim ? 'none' : ''; el.style.zIndex = sim ? '99' : '';
  }

  Sistemas.registrar({ nome: 'diario', ordem: 75, iniciar: montar });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.diario = {
    abrir: function (d) { Diario.abrir(d); }, fechar: function () { Diario.fechar(); }, botao: function (b, v) { return Diario.botao(b, v); },
    estado: function () { return { aberto: D.aberto, aba: D.aba, foco: D.foco, achados: [D.lista[0].length, D.lista[1].length], rola: e.rolas ? [e.rolas[0].scrollTop, e.rolas[1].scrollTop] : [0, 0], ms: D.ms }; },
  };
  return { ensaiar: ensaiar, abrir: abrir, fechar: fechar, botao: botao, get aberto() { return D.aberto; } };
})();
