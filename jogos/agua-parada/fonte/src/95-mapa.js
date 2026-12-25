// O mapa do vale, desenhado à caneta na terceira aba do diário (75-leitura.js chama `Mapa.desenhar`).
// O que ainda não se viu fica a lápis, sem nome; por onde se passou, a tinta. Quadros de 64 m, guardados no save em 32 x 32 bits.
//   Mapa.desenhar(tela, w, h, k)   Mapa.zoom()   Mapa.andar(dx, dy) em px   Mapa.visto(x, z)   Mapa.abrir()
var Mapa = (function () {
  var LADO = 32, Q = 64, MEIO = 1024, NOMES = { // só o que cabe escrever à mão
    'pt-BR': { comboio: 'Comboio 14', 'casa-do-sitio': 'Sítio', 'celeiro-velho': 'Celeiro', 'posto-do-trevo': 'Posto', 'ponte-caida': 'Ponte caída', 'mercadinho-da-vila': 'Mercado', 'igreja-da-vila': 'Igreja', 'posto-policial': 'Polícia', 'oficina-do-entroncamento': 'Oficina', 'igreja-matriz': 'Matriz', 'hospital-santa-aurora': 'Hospital', delegacia: 'Delegacia', 'supermercado-aurora': 'Supermercado',
      'edificio-aurora': 'Ed. Aurora', rodoviaria: 'Rodoviária', 'posto-aurora': 'Posto', 'eta-santa-aurora': 'Tratamento', bombeiros: 'Bombeiros', 'usina-de-beneficiamento': 'Usina', 'armazem-cmc': 'Armazém', 'laboratorio-cmc': 'Laboratório', 'garagem-da-frota': 'Garagem', 'ferro-velho': 'Ferro-velho', 'posto-de-controle': 'Controle', 'hospital-de-campanha': 'Hosp. de campanha', comando: 'Comando',
      heliponto: 'Heliponto', paiol: 'Paiol', triagem: 'Triagem', 'torre-de-radio': 'Torre', 'vila-dos-mineiros': 'Mineiros', 'mina-do-corisco': 'Mina', captacao: 'Captação', 'casa-de-forca': 'Casa de força', 'represa-do-corisco': 'Represa', 'ponte-velha': 'Ponte Velha', 'tunel-do-mirante': 'Túnel', 'portao-da-serra': 'Portão', 'fazenda-do-pasto': 'Fazenda', pesqueiro: 'Pesqueiro' },
  };
  var ZONAS = [[-600, 806, 1], [-420, 176, 2], [330, 60, 3], [610, 890, 4], [640, -650, 5], [-420, -760, 6]];
  var CHEIO = { 'pt-BR': { voce: 'você', alvo: 'objetivo', base: 'cama', carro: 'veículo', saco: 'mochila', perto: 'toque: perto', longe: 'toque: tudo' } };
  var V = new Uint8Array(LADO * LADO), relogio = 0, S = { perto: false, cx: 0, cz: 0, alvo: null }, INK = '#1f3158', LAPIS = 'rgba(70,72,70,.42)', VERM = '#a8301f', AGUA = '#4a86a3';

  function indice(x, z) { var i = Math.floor((x + MEIO) / Q), j = Math.floor((z + MEIO) / Q); return i < 0 || j < 0 || i >= LADO || j >= LADO ? -1 : j * LADO + i; }
  function visto(x, z) { var i = indice(x, z); return i >= 0 && V[i] === 1; }
  function marcar(x, z, longe) { var a, b, i, R = longe ? 3 : 1; for (a = -R; a <= R; a++) for (b = -R; b <= R; b++) { if (a * a + b * b > R * R + 1) continue; i = indice(x + a * 52, z + b * 52); if (i >= 0) V[i] = 1; } }

  function tremer(i) { return ((i * 7919) % 97) / 97 - 0.5; }
  /** Linha à mão: passa um pouco do ponto e treme meio px. */
  function risco(g, x0, y0, x1, y1, n) {
    var L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)), q = Math.max(1, Math.round(L / 16)), i, t; g.moveTo(x0, y0);
    for (i = 1; i <= q; i++) { t = i / q; g.lineTo(x0 + (x1 - x0) * t + tremer(n + i * 3) * 1.2, y0 + (y1 - y0) * t + tremer(n + i * 5 + 1) * 1.2); }
  }
  function desenhar(tela, w, h, k) {
    var m = Estradas.mapa(); if (!m || !(w > 20)) return;
    var E = Math.min(2, window.devicePixelRatio || 1), g = tela.getContext('2d'), p = Jogador.pos, esc, i, j, T = CHEIO[IDIOMA] || CHEIO['pt-BR'], N = NOMES[IDIOMA] || NOMES['pt-BR'];
    tela.width = Math.round(w * E); tela.height = Math.round(h * E); g.setTransform(E, 0, 0, E, 0, 0); g.lineCap = g.lineJoin = 'round';
    esc = S.perto ? Math.max(h / 620, 0.5) : Math.min(w, h) / 2030;
    var cx = S.perto ? limitar(S.cx, -MEIO + 200, MEIO - 200) : 0, cz = S.perto ? limitar(S.cz, -MEIO + 200, MEIO - 200) : 0; S.cx = S.perto ? cx : p.x; S.cz = S.perto ? cz : p.z; S.esc = esc;
    function X(x) { return w / 2 + (x - cx) * esc; } function Y(z) { return h / 2 + (z - cz) * esc; }
    function fora(x, z, r) { var a = X(x), b = Y(z); return a < -r || b < -r || a > w + r || b > h + r; }
    // a tinta de aquarela por onde se passou
    for (j = 0; j < LADO; j++) for (i = 0; i < LADO; i++) if (V[j * LADO + i]) { g.fillStyle = 'rgba(' + (120 + (i * 5 + j * 3) % 14) + ',132,74,.17)'; g.fillRect(X(i * Q - MEIO) - 0.4, Y(j * Q - MEIO) - 0.4, Q * esc + 0.8, Q * esc + 0.8); }
    // a água
    g.strokeStyle = AGUA; g.fillStyle = 'rgba(74,134,163,.5)'; var r = m.agua && m.agua.ret; if (r) { g.fillRect(X(r[0]), Y(r[2]), (r[1] - r[0]) * esc, (r[3] - r[2]) * esc); }
    g.beginPath(); m.rio.forEach(function (q, n) { var a = X(q[0]), b = Y(q[1]); if (!n) g.moveTo(a, b); else { var u = m.rio[n - 1]; g.quadraticCurveTo(X(u[0]), Y(u[1]), (X(u[0]) + a) / 2, (Y(u[1]) + b) / 2); if (n === m.rio.length - 1) g.lineTo(a, b); } }); g.lineWidth = Math.max(3.5, 24 * esc); g.globalAlpha = 0.55; g.stroke(); g.globalAlpha = 1;
    // as estradas: asfalto grosso, terra tracejada, rua fina; a lápis onde ninguém foi
    m.trechos.forEach(function (d, n) {
      var a = m.nos[d[0]], b = m.nos[d[1]]; if (!a || !b) return; var L = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])), q = Math.max(1, Math.ceil(L / 60)), t, x0, z0, x1, z1, v;
      for (t = 0; t < q; t++) {
        x0 = a[0] + (b[0] - a[0]) * t / q; z0 = a[1] + (b[1] - a[1]) * t / q; x1 = a[0] + (b[0] - a[0]) * (t + 1) / q; z1 = a[1] + (b[1] - a[1]) * (t + 1) / q; if (fora(x0, z0, 90)) continue; v = visto((x0 + x1) / 2, (z0 + z1) / 2);
        g.strokeStyle = v ? INK : LAPIS; g.lineWidth = (!d[2] ? 2.8 : d[2] === 3 ? 2 : 1.5) * (S.perto ? 1.5 : 1) * (v ? 1 : 0.7); g.setLineDash(d[2] >= 2 ? [5, 4] : []); g.beginPath(); risco(g, X(x0), Y(z0), X(x1), Y(z1), n * 11 + t); g.stroke();
      }
    });
    g.setLineDash([]);
    // as casas, só onde se passou
    g.fillStyle = 'rgba(31,49,88,.62)'; var tam = Math.max(2, 11 * esc);
    if (typeof Construcoes !== 'undefined' && Construcoes.todos) Construcoes.todos().forEach(function (c) { if (!visto(c.x, c.z) || fora(c.x, c.z, 10)) return; var a = Math.max(tam, c.hx * 2 * esc), b = Math.max(tam, c.hz * 2 * esc); if (c.rumo & 1) { var s = a; a = b; b = s; } g.fillRect(X(c.x) - a / 2, Y(c.z) - b / 2, a, b); });
    // nomes: as regiões sempre (estão no mapa de quem mora aqui), os lugares quando vistos
    var livre = [];
    function escrever(txt, x, y, corpo, cor, sempre, alto) {
      g.font = corpo + 'px ' + (alto ? Papelada.MAO : Papelada.FORMA); var L = g.measureText(txt).width; x = limitar(x, L / 2 + 3, w - L / 2 - 3); y = limitar(y, corpo + 1, h - 4);
      var q = [x - L / 2 - 2, y - corpo, x + L / 2 + 2, y + 3]; if (!sempre && livre.some(function (o) { return o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1]; })) return false; livre.push(q);
      g.textAlign = 'center'; g.lineWidth = 3.4; g.strokeStyle = 'rgba(236,227,200,.86)'; g.strokeText(txt, x, y); g.fillStyle = cor; g.fillText(txt, x, y); return true;
    }
    var A = S.alvo, eu = [X(p.x), Y(p.z)]; livre.push([eu[0] - 9, eu[1] - 9, eu[0] + 9, eu[1] + 9]); if (A) livre.push([X(A.x) - 9, Y(A.z) - 9, X(A.x) + 9, Y(A.z) + 9]);
    var zonas = nomesDasZonas(), corpoZ = Math.max(15, (S.perto ? 22 : 17) * k), corpoL = Math.max(12.5, (S.perto ? 16 : 13) * k);
    ZONAS.forEach(function (z) { if (!fora(z[0], z[1], 40)) escrever(zonas[z[2]], X(z[0]), Y(z[1]), corpoZ, '#1f3158', false, true); });
    m.pois.forEach(function (q) { if (!N[q.id] || !visto(q.x, q.z) || fora(q.x, q.z, 0)) return; if (S.perto || !/^(posto-|mercad|oficina|bombeiros|supermerc)/.test(q.id)) escrever(N[q.id], X(q.x), Y(q.z) + (S.perto ? 20 : 13) * k, corpoL, '#2b3550', false); });
    // o que é dele: cama, veículos que já achou, mochila caída
    function sinal(x, z, nome, cor) { var a = limitar(X(x), 8, w - 8), b = limitar(Y(z), 8, h - 8); if (Math.abs(a - X(x)) + Math.abs(b - Y(z)) > 1) return; var l = 6.5 * k; g.fillStyle = 'rgba(236,227,200,.92)'; g.strokeStyle = cor; g.lineWidth = 1.8; g.beginPath(); g.arc(a, b, l + 2, 0, 7); g.fill(); g.stroke(); g.beginPath();
      if (nome === 'cama') { g.moveTo(a - l * 0.8, b); g.lineTo(a, b - l * 0.8); g.lineTo(a + l * 0.8, b); g.moveTo(a - l * 0.55, b - 1); g.lineTo(a - l * 0.55, b + l * 0.7); g.lineTo(a + l * 0.55, b + l * 0.7); g.lineTo(a + l * 0.55, b - 1); }
      else if (nome === 'carro') { g.moveTo(a - l * 0.85, b + l * 0.25); g.lineTo(a - l * 0.7, b - l * 0.1); g.lineTo(a - l * 0.3, b - l * 0.5); g.lineTo(a + l * 0.35, b - l * 0.5); g.lineTo(a + l * 0.85, b); g.lineTo(a + l * 0.85, b + l * 0.25); g.closePath(); g.moveTo(a - l * 0.25, b + l * 0.4); g.arc(a - l * 0.45, b + l * 0.4, 1.4, 0, 7); g.moveTo(a + l * 0.65, b + l * 0.4); g.arc(a + l * 0.5, b + l * 0.4, 1.4, 0, 7); }
      else { g.rect(a - l * 0.5, b - l * 0.4, l, l * 1.05); g.moveTo(a - l * 0.25, b - l * 0.4); g.quadraticCurveTo(a, b - l * 0.95, a + l * 0.25, b - l * 0.4); } g.stroke(); }
    if (typeof Veiculos !== 'undefined') Veiculos.frota.forEach(function (c) { if (!c.cenario && (c.mexido || c.achado) && Jogador.modo !== 'veiculo') sinal(c.x, c.z, 'carro', '#3a5a34'); });
    if (typeof Estruturas !== 'undefined' && Estruturas.cama) sinal(Estruturas.cama.x, Estruturas.cama.z, 'cama', '#1f3158');
    if (Inventario.caida) sinal(Inventario.caida.x, Inventario.caida.z, 'saco', VERM);
    // o objetivo: um X vermelho com volta; fora da folha, encostado na beira
    if (A) { var ax = limitar(X(A.x), 11, w - 11), ay = limitar(Y(A.z), 11, h - 11), l = 5.5 * k; g.strokeStyle = VERM; g.lineWidth = 3; g.beginPath(); g.moveTo(ax - l, ay - l); g.lineTo(ax + l, ay + l + 1); g.moveTo(ax + l, ay - l - 1); g.lineTo(ax - l + 1, ay + l); g.stroke(); g.lineWidth = 1.7; g.beginPath(); g.ellipse(ax, ay, l * 1.9, l * 1.65, 0.3, 0.3, 6.6); g.stroke(); }
    // ele: seta cheia no rumo do olhar
    g.save(); g.translate(eu[0], eu[1]); g.rotate(-Jogador.yaw); g.fillStyle = VERM; g.strokeStyle = '#f3ecd4'; g.lineWidth = 2; g.beginPath(); var s = 8.5 * k; g.moveTo(0, -s); g.lineTo(s * 0.72, s * 0.75); g.lineTo(0, s * 0.35); g.lineTo(-s * 0.72, s * 0.75); g.closePath(); g.stroke(); g.fill(); g.restore();
    // norte e a régua
    g.strokeStyle = g.fillStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(w - 13 * k, 30 * k); g.lineTo(w - 13 * k, 14 * k); g.moveTo(w - 17 * k, 19 * k); g.lineTo(w - 13 * k, 13 * k); g.lineTo(w - 9 * k, 19 * k); g.stroke(); g.font = Math.max(13, 14 * k) + 'px ' + Papelada.FORMA; g.textAlign = 'center'; g.fillText('N', w - 13 * k, 43 * k);
    var reg = S.perto ? 200 : 500; g.beginPath(); g.moveTo(8, h - 12); g.lineTo(8, h - 7); g.lineTo(8 + reg * esc, h - 7); g.lineTo(8 + reg * esc, h - 12); g.stroke(); g.textAlign = 'left'; g.fillText(reg + ' m', 12 + reg * esc, h - 5);
    return T;
  }
  
  function nomesDasZonas() { return t('zonas'); }
  function zoom() { S.perto = !S.perto; S.cx = Jogador.pos.x; S.cz = Jogador.pos.z; }
  function andar(dx, dy) { if (!S.perto) return false; S.cx -= dx / S.esc; S.cz -= dy / S.esc; return true; }
  function abrir() { if (typeof Historia !== 'undefined' && Historia.abrirDiario) return Historia.abrirDiario(2); return false; }
  // chegar a um lugar de nome próprio, fora das regiões, mostra a placa dele (uma vez a cada passada)
  var PLACAS = [['fazenda-do-pasto', 'Fazenda do Pasto', 60], ['pesqueiro', 'Pesqueiro', 52], ['ponte-caida', 'Ponte Caída', 52], ['ponte-velha', 'Ponte Velha', 40], ['celeiro-velho', 'Celeiro Velho', 40], ['tunel-do-mirante', 'Túnel do Mirante', 44], ['portao-da-serra', 'Portão da Serra', 44]], perto = '';
  function placas(x, z) {
    var P = Estradas.mapa().pois, i, k, q, d, ainda = false;
    for (k = 0; k < PLACAS.length; k++) for (i = 0; i < P.length; i++) if (P[i].id === PLACAS[k][0]) { q = P[i]; d = Math.sqrt((q.x - x) * (q.x - x) + (q.z - z) * (q.z - z)); if (d < PLACAS[k][2] && perto !== q.id) { if (IDIOMA === 'pt-BR' && !document.querySelector('#abertura.on') && Hud.lugar(PLACAS[k][1])) perto = q.id; ainda = true; } else if (perto === q.id && d < PLACAS[k][2] + 30) ainda = true; }
    if (!ainda) perto = '';
  }
  function salvar() { var s = '', i, j, n; for (i = 0; i < V.length; i += 4) { n = 0; for (j = 0; j < 4; j++) n |= V[i + j] << j; s += n.toString(16); } return { v: s }; }
  function carregar(d) { V.fill(0); var s = d && typeof d.v === 'string' && /^[0-9a-f]{256}$/.test(d.v) ? d.v : '', i, j, n; for (i = 0; i < s.length; i++) { n = parseInt(s.charAt(i), 16); for (j = 0; j < 4; j++) V[i * 4 + j] = n >> j & 1; } }
  Sistemas.registrar({ nome: 'mapa', ordem: 95, novaPartida: function () { V.fill(0); S.perto = false; }, salvar: salvar, carregar: carregar, atualizar: function (dt) { relogio -= dt; if (relogio > 0) return; relogio = 0.7; marcar(Jogador.pos.x, Jogador.pos.z, Inventario.conta('binoculo') > 0); if (Jogo.estado === 'jogando') placas(Jogador.pos.x, Jogador.pos.z); } });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.mapa = { visto: visto, marcar: marcar, quantos: function () { var n = 0; V.forEach(function (q) { n += q; }); return n; }, estado: S, tudo: function () { V.fill(1); } };
  return { desenhar: desenhar, zoom: zoom, andar: andar, visto: visto, abrir: abrir, get perto() { return S.perto; }, set alvo(a) { S.alvo = a; }, dica: function () { var T = CHEIO[IDIOMA] || CHEIO['pt-BR']; return S.perto ? T.longe : T.perto; } };
})();
