// Clima: a hora, a luz de cada hora, a chuva e as luzes da noite.
//
//   Clima.hora (0..24) · .dia · .fase ('amanhecer' 5–7 | 'dia' 7–15 | 'tarde' 15–18 | 'por-do-sol' 18–20 | 'noite')
//   Clima.noite        22h às 6h: a noite das REGRAS (plano 30 §4.4)      Clima.escuro   0..1: o quanto não se enxerga
//   Clima.chuva        0..1 (0,6 chuva, 1 tempestade)      .estado 'limpo' | 'aviso' | 'chuva' | 'tempestade'
//   Clima.faltaChuva   minutos até ela cair (0 se não vem)      .molhado 0..1: chão molhado, seca em ~2 min
//   Clima.marcar(horas, dura, forte)  a chuva da história cai daqui a `horas`      Clima.segurar(sim)  sem chuva sorteada
//   Clima.exposto      está chovendo no jogador: sem teto e sem `capa-de-chuva`
//   Clima.lanterna     1 acesa, 0 apagada      Clima.avancar(horas)   dormir, fabricar      Clima.secar()  zera a chuva
//   Clima.porLuz(x, y, z, tipo, forca, alcance, rumo, desce) → luz | null      Clima.tirarLuz(luz)
//     a luz de quem constrói: 'fogo' (chama animada, clareia de dia também), 'holofote' (facho e mancha no chão; rumo e
//     desce em radianos, rumo 0 = +Z), 'vela', 'poste'. Mude `luz.forca` à vontade (0 apaga). Cabem 12 de uma vez.
//
// 1 hora de jogo = 1 minuto. A hora mora em `Jogo.relogio` (é o que se grava); aqui só se anda com ela.
//
// A LUZ NÃO DÁ A VOLTA NO CÉU. A sombra do chão e a luz de dentro das casas são pintadas uma vez, com a luz vindo
// de sudoeste. Então, das 8h30 ao fim da tarde, o sol sobe e desce sempre naquele rumo; a lua percorre o mesmo
// arco à noite. Só o começo da manhã nasce a leste: a sombra pintada some (`Palco.clima[32]`) e a troca de lado
// acontece com a força da luz em zero: às 4h24, entre a lua e o sol, e às 8h, debaixo da névoa da manhã.
//
// Tudo é número escrito em listas que os shaders já leem (veja 30-palco.js): anoitecer e chover não compilam nada.
// Desenhos: as luzes do mundo (1 chamada, só de noite e perto delas) e a chuva (1 chamada: riscos e respingos).
(function () {
  var novos = {
    'pt-BR': { chuvaVem: 'O céu está fechando. Procure um teto', tempestadeVem: 'Vem tempestade. Procure um teto', chuvaFoi: 'A chuva passou' },
    en: { chuvaVem: 'The sky is closing in. Find a roof', tempestadeVem: 'A storm is coming. Find a roof', chuvaFoi: 'The rain is over' },
    es: { chuvaVem: 'El cielo se cierra. Busca un techo', tempestadeVem: 'Viene tormenta. Busca un techo', chuvaFoi: 'La lluvia pasó' },
  };
  for (var i in novos) if (TXT[i]) for (var k in novos[i]) if (TXT[i][k] === undefined) TXT[i][k] = novos[i][k];
})();
var Clima = (function () {
  var HORAS_POR_SEGUNDO = 1 / 60, AMANHECE_REGRA = 6, ANOITECE_REGRA = 22, AVISO = 2, FECHA = 1.6;

  // ── a cor de cada hora ─────────────────────────────────────────────────────────────────────
  // [hora, sol, força, céu, chão, força, contra o sol, lado oposto, alto, brilho em volta do sol, força dele, serra,
  //  nuvem escura, nuvem clara, serra longe, serra perto, disco, força, estrelas, lua, neblina baixa, alcance, sombra pintada]
  // As cinco primeiras são luz; da névoa em diante são cores de TELA. A linha das 16h30 é a luz de referência.
  var NOITE = [0xa4bcec, 1.85, 0x7898cc, 0x3a4660, 1.2, 0x3a546e, 0x283e56, 0x101d35, 0x2a4468, 0.55, 0x1e3046, 0x18253a, 0x3c5070, 0x20334f, 0x162434, 0xffffff, 0, 1, 1, 0.1, 1, 1];
  var HORAS = [
    [0].concat(NOITE), [3.4].concat(NOITE),
    [4.4, 0x9ab6ee, 0, 0x7a90be, 0x40485e, 1.35, 0x3c5068, 0x3c5068, 0x1a2a44, 0x000000, 0, 0x22334a, 0x1f2b3e, 0x3e4e68, 0x263850, 0x182634, 0xffb27a, 0, 0.75, 0, 0.35, 0.95, 0],
    [5.1, 0xff9c84, 0.5, 0x8c96be, 0x504e5e, 1.6, 0x9a7480, 0x46587a, 0x2b3f66, 0xc8604c, 0.6, 0x45547a, 0x45506e, 0xa67c86, 0x4a5c80, 0x2e3e52, 0xffa06a, 0, 0.3, 0, 0.55, 0.95, 0],
    [5.6, 0xffa984, 1.7, 0xa4a8c4, 0x625c5c, 2.05, 0xeaa98c, 0x7484a0, 0x4b6590, 0xff8c5c, 0.9, 0x7a7f98, 0x68708c, 0xf0b09c, 0x6a7c9c, 0x4a5c70, 0xffb07a, 0.6, 0.05, 0, 0.7, 0.93, 0],
    [6.3, 0xffc08c, 2.7, 0xb4b6ca, 0x6e6656, 2.2, 0xe6bf98, 0x98a6b2, 0x6c88aa, 0xffb070, 0.85, 0x93a0a8, 0x8088a0, 0xf2cdb0, 0x7c90a8, 0x5c7078, 0xffd29a, 1, 0, 0, 0.74, 0.9, 0],
    [7.1, 0xffd6a8, 2.7, 0xbcc6cc, 0x7a735e, 2.8, 0xd9cbab, 0xa6b3b8, 0x7894ac, 0xffd096, 0.55, 0xa6b0b2, 0x98a2ac, 0xeee0cc, 0x8c9eae, 0x74868a, 0xfff0d0, 0.9, 0, 0, 0.62, 0.86, 0],
    [8, 0xffe6c4, 0, 0xc6d0d2, 0x86806c, 3.9, 0xc3ccca, 0xc3ccca, 0x9fb1bb, 0x000000, 0, 0xb0babb, 0xa4aeb4, 0xdfe0da, 0x9aaab6, 0x8494a0, 0xfff0d0, 0, 0, 0, 0.42, 0.84, 0],
    [9, 0xffe9cc, 3.6, 0xb8c8d2, 0x78705a, 3.2, 0xcfd2c4, 0xa9bac0, 0x7c9cb4, 0xffe2b4, 0.6, 0x95a5ac, 0x92a0ac, 0xeceade, 0x7e94a8, 0x6a7e88, 0xffeccc, 1, 0, 0, 0.12, 0.94, 0.85],
    [12, 0xfff0d8, 5.3, 0xb2c8de, 0x786e54, 3.2, 0xc8d2cc, 0xa0b8c6, 0x5684ac, 0xffeac8, 0.55, 0x809aa8, 0x8a9caa, 0xf4f2ea, 0x6c8cac, 0x567280, 0xfff2dc, 1, 0, 0, 0, 1, 0.88],
    [14.7, 0xffe8c8, 5.2, 0xaac0d4, 0x6e654c, 3.05, 0xccc8b0, 0x98acb6, 0x5a7ea0, 0xffd8a0, 0.75, 0x7a8e98, 0x7e8f9c, 0xe9e2d4, 0x688299, 0x50666f, 0xffe4b8, 1, 0, 0, 0, 1, 1],
    [16.5, 0xffdcb2, 5, 0xa3b7cb, 0x665d47, 2.9, 0xc9bd9c, 0x8fa0a6, 0x5f7a94, 0xffc27a, 1, 0x71828b, 0x707d8a, 0xdbd1bd, 0x667a91, 0x4a5c63, 0xffdb99, 1, 0, 0, 0, 1, 1],
    [17.4, 0xffc68c, 4.9, 0xa4b0ca, 0x685a46, 2.75, 0xdcba88, 0x8e9ca8, 0x5c7496, 0xffb468, 1.05, 0x727e8c, 0x6c768a, 0xe8c8a4, 0x647492, 0x4c5a66, 0xffdb95, 1, 0, 0, 0, 1, 1],
    [18.2, 0xffb27a, 4.0, 0xa2a4c4, 0x665644, 2.5, 0xefac6a, 0x8c90a8, 0x586892, 0xff9648, 1.15, 0x76708a, 0x6a6684, 0xf2ae80, 0x66688e, 0x4c5064, 0xffd890, 1, 0, 0, 0.04, 1, 1],
    [18.75, 0xff8e60, 2.0, 0x949ac6, 0x5c5050, 2.25, 0xe0885a, 0x76809e, 0x485a88, 0xff7038, 1, 0x646484, 0x565a7c, 0xe28a70, 0x545c86, 0x3c4660, 0xffc070, 0.8, 0.02, 0.1, 0.1, 1, 0.9],
    [19.5, 0xc49cb4, 0.9, 0x8ea2c4, 0x535056, 2.0, 0xa87462, 0x54687f, 0x304a6c, 0xb04c34, 0.5, 0x4a5a72, 0x3e4b62, 0x9c7272, 0x435670, 0x2b3a4a, 0xff9850, 0, 0.3, 0.5, 0.14, 1, 0.8],
    [20.3, 0xa0b0e4, 1.25, 0x7a96cc, 0x40485e, 1.42, 0x55586e, 0x334868, 0x182a4c, 0x3c4664, 0.4, 0x2a3c5a, 0x243048, 0x505a74, 0x2a3c60, 0x1a283c, 0xffffff, 0, 0.75, 0.85, 0.12, 1, 0.9],
    [21.6].concat(NOITE), [24].concat(NOITE),
  ];
  var N = 45, LUZ_A = 0, TELA_A = 9, DISCO = 39, ESTRELAS = 40, LUA = 41, NEBLINA = 42, LONGE = 43, SOMBRA = 44;
  var tabela = [], V = new Float32Array(N), D = new Float32Array(9), refClaro = [1, 1, 1];
  (function () {
    var c = new THREE.Color();
    HORAS.forEach(function (h) {
      var o = new Float32Array(N), j, luzes = [[1, h[2]], [3, h[5]], [4, h[5]]], telas = [6, 7, 8, 9, 11, 12, 13, 14, 15, 16];
      for (j = 0; j < 3; j++) { c.set(h[luzes[j][0]]); o[j * 3] = c.r * luzes[j][1]; o[j * 3 + 1] = c.g * luzes[j][1]; o[j * 3 + 2] = c.b * luzes[j][1]; }
      for (j = 0; j < 10; j++) { var x = h[telas[j]], f = telas[j] === 9 ? h[10] : 1, p = TELA_A + j * 3; o[p] = (x >> 16 & 255) / 255 * f; o[p + 1] = (x >> 8 & 255) / 255 * f; o[p + 2] = (x & 255) / 255 * f; }
      for (j = 0; j < 6; j++) o[DISCO + j] = h[17 + j];
      tabela.push({ h: h[0], v: o });
    });
  })();
  function claridade(v, i) { return (v[3 + i] + v[6 + i]) * 0.5 + v[i] * 0.3; }

  var E = {
    chuva: 0, fechado: 0, molhado: 0, estado: 'limpo', falta: 0, escuro: 0, breu: 0, fase: 'tarde', dentro: 0, exposto: false, lanterna: 0, temLanterna: false,
    plano: [null, null], marcada: null, segura: false, planoDia: -1, seco: -1, forcado: -1, preso: -1, horaDita: -1, faseDita: '', estadoDito: '', chuvaDita: -1, anunciar: true, sujo: true,
    lento: 0, raio: 0, raioT: 9, proxRaio: 6, trovaoEm: -1, trovaoForca: 0, trovaoLonge: false, somEm: 0, avisouDia: -1, ultima: -1,
  };

  // ── o tempo que faz ────────────────────────────────────────────────────────────────────────
  // Sorteado pela semente e pelo dia: o mesmo save chove na mesma hora. Horas contadas desde o dia 0.
  function sortear(dia) {
    if (dia <= 1) return null;                           // 0% no dia 1
    var s = Sorte.de(Mundo.semente, 53, dia), cai = s() < 0.35, h = dia * 24 + 7 + s() * 17, dura = 3 + s() * 3, forte = s() < 0.25;
    return cai ? { de: h, ate: h + dura, forte: forte } : null;
  }
  function planoDe(dia) { if (E.segura) { E.planoDia = -1; E.plano[0] = E.plano[1] = E.amanha = null; return; } if (E.planoDia !== dia) { E.planoDia = dia; E.plano[0] = dia - 1 === E.seco || dia - 1 < E.seco ? null : sortear(dia - 1); E.plano[1] = dia <= E.seco ? null : sortear(dia); E.amanha = sortear(dia + 1); } }
  /** Acerta estado, céu fechado e força da chuva para a hora absoluta `a`. */
  function tempoEm(a, dia) {
    planoDe(dia);
    var alvo = 0, fecha = 0, estado = 'limpo', falta = 0, forca, i, p;
    if (E.forcado >= 0) { alvo = E.forcado; fecha = alvo > 0 ? 1 : 0; estado = alvo > 0.8 ? 'tempestade' : alvo > 0 ? 'chuva' : 'limpo'; } else {
      for (i = 0; i < 4; i++) {
        p = i < 2 ? E.plano[i] : i < 3 ? E.amanha : E.marcada;
        if (!p || a < p.de - AVISO || a > p.ate + 1) continue;
        forca = p.forte ? 1 : 0.6;
        fecha = Math.max(fecha, limitar((a - p.de + FECHA) / FECHA, 0, 1) * limitar((p.ate + 1 - a), 0, 1));
        if (a < p.de) { if (estado === 'limpo') { estado = 'aviso'; falta = (p.de - a); E.forteVem = p.forte; } } else if (a < p.ate) {
          alvo = forca * limitar((a - p.de) / 0.35, 0, 1) * limitar((p.ate - a) / 0.4, 0, 1); estado = p.forte ? 'tempestade' : 'chuva'; }
      }
    }
    E.fechado = fecha * fecha * (3 - 2 * fecha); E.chuva = alvo; E.estado = estado; E.falta = falta;
  }
  function escuroEm(h) { return h >= 12 ? limitar((h - 18.3) / 2.6, 0, 1) : 1 - limitar((h - 4.2) / 1.9, 0, 1); }
  function faseEm(h) { return h < 5 || h >= 20 ? 'noite' : h < 7 ? 'amanhecer' : h < 15 ? 'dia' : h < 18 ? 'tarde' : 'por-do-sol'; }

  // ── de onde vem a luz ──────────────────────────────────────────────────────────────────────
  var S0 = Palco.direcaoSol, AZ = Math.atan2(S0.z, S0.x), ALTO = Math.asin(S0.y) * 180 / Math.PI, LESTE = Math.atan2(0.42, 0.9);
  // [hora, graus acima do horizonte]
  var ARCO = [[4.4, -10], [5.6, 1.2], [7.1, 13], [8, 20], [8.001, 36], [12, 47], [16.5, ALTO], [18.2, 4.5], [18.75, -1], [19.5, -8], [24, -8]];
  function altura(h) { for (var i = 1; i < ARCO.length; i++) if (h <= ARCO[i][0]) return misturar(ARCO[i - 1][1], ARCO[i][1], limitar((h - ARCO[i - 1][0]) / (ARCO[i][0] - ARCO[i - 1][0]), 0, 1)); return -8; }
  function rumo(o, p, az, graus) { var g = graus * Math.PI / 180, c = Math.cos(g); o[p] = Math.cos(az) * c; o[p + 1] = Math.sin(g); o[p + 2] = Math.sin(az) * c; }

  /** Escreve a luz da hora `h` em tudo o que os shaders leem. */
  function pintar(h) {
    var i = 1, a, b, k, j, m, f = E.fechado, nv = Palco.nevoa, cl = Palco.clima, cd = Palco.ceuDados.value, manha = h > 4.4 && h < 8;
    while (tabela[i].h < h && i < tabela.length - 1) i++;
    a = tabela[i - 1]; b = tabela[i]; k = limitar((h - a.h) / (b.h - a.h), 0, 1);
    for (j = 0; j < N; j++) V[j] = a.v[j] + (b.v[j] - a.v[j]) * k;
    if (f > 0) { // céu fechado: some o sol, tudo puxa para um cinza frio; de noite não desce além do que já é
      var pesa = 0.2 * (1 - E.escuro) + 0.12 * E.chuva * (1 - E.escuro);
      for (j = 0; j < 9; j += 3) {
        m = V[j] * 0.3 + V[j + 1] * 0.55 + V[j + 2] * 0.15; var q = j ? 1 - pesa : 1 - 0.9 * f;
        V[j] = misturar(V[j], m * 0.94, f * 0.7) * q; V[j + 1] = misturar(V[j + 1], m * 1.0, f * 0.7) * q; V[j + 2] = misturar(V[j + 2], m * 1.1, f * 0.7) * q;
      }
      for (j = TELA_A; j < DISCO; j += 3) {
        m = V[j] * 0.3 + V[j + 1] * 0.55 + V[j + 2] * 0.15; var brilho = j === TELA_A + 9, mais = 1 - f * (0.16 + 0.16 * E.chuva) * (1 - 0.7 * E.escuro);
        for (var c = 0; c < 3; c++) V[j + c] = misturar(V[j + c], m * (0.93 + c * 0.055), f * 0.82) * (brilho ? 1 - f * 0.95 : mais);
      }
      // sob a chuva não há lado do sol: a névoa fica quase igual em toda a volta
      for (j = 0; j < 3; j++) { m = (V[TELA_A + j] + V[TELA_A + 3 + j]) / 2; V[TELA_A + j] = misturar(V[TELA_A + j], m, f * 0.75); V[TELA_A + 3 + j] = misturar(V[TELA_A + 3 + j], m, f * 0.75); }
      V[DISCO] *= 1 - f; V[ESTRELAS] *= 1 - f; V[LUA] *= 1 - f * 0.97; V[NEBLINA] *= 1 - f * 0.5;
    }
    // dentro de casa a noite é mais escura do que lá fora
    var casa = 1 - 0.55 * E.dentro * Math.max(E.escuro, f * 0.3), r = E.raio;
    for (j = 0; j < 9; j++) D[j] = V[j] * (j < 3 ? 1 - 0.75 * E.dentro * E.escuro : casa);
    if (r > 0) { D[3] += 2.6 * r * (1 - 0.6 * E.dentro); D[4] += 2.9 * r * (1 - 0.6 * E.dentro); D[5] += 3.5 * r * (1 - 0.6 * E.dentro); }
    Palco.luzes(D);
    var alto = altura(h), azul = manha ? LESTE : AZ;
    rumo(nv, 0, azul, alto);
    if (alto < -7.9 || h < 4.4) rumo(nv, 0, AZ, luaEm(h));   // de noite o lado claro do céu é o da lua
    if (manha) Palco.apontar(Math.cos(LESTE) * 0.94, 0.342, Math.sin(LESTE) * 0.94); else Palco.apontar(S0.x, S0.y, S0.z);
    for (j = 0; j < 15; j++) nv[3 + j] = Math.min(1, V[TELA_A + j] + r * (j < 9 || j > 11 ? 0.2 : 0));
    for (j = 0; j < 4; j++) for (m = 0; m < 3; m++) cd[j * 4 + m] = V[24 + j * 3 + m];
    cd[3] = V[ESTRELAS]; cd[7] = f; cd[11] = V[LUA]; cd[15] = V[DISCO];
    rumo(cd, 16, AZ, luaEm(h)); cd[22] = E.raioVe ? r : 0;
    for (m = 0; m < 3; m++) cd[24 + m] = V[36 + m];
    cl[0] = E.molhado; cl[1] = V[NEBLINA];
    for (m = 0; m < 3; m++) cl[4 + m] = claridade(D, m) / refClaro[m];
    cl[7] = 0.3 + 0.7 * limitar((cl[4] + cl[5] + cl[6]) / 3, 0, 1.1);
    cl[32] = V[SOMBRA]; cl[33] = E.chuva; cl[34] = r; cl[35] = 0.58 * E.escuro;
    // plano 30 §1.3: enxerga-se 90 m na chuva e 60 na tempestade
    Palco.alcance(V[LONGE], E.chuva > 0 ? misturar(125, E.chuva > 0.6 ? misturar(90, 60, (E.chuva - 0.6) / 0.4) : 90, Math.min(1, E.chuva / 0.6)) : 1e3);
  }
  function luaEm(h) { var u = h < 12 ? h + 24 : h; return misturar(47, 11, limitar((u - 18.5) / 10, 0, 1)); }
  for (var ir = 0; ir < tabela.length; ir++) if (tabela[ir].h === 16.5) for (var jr = 0; jr < 3; jr++) refClaro[jr] = claridade(tabela[ir].v, jr);

  // ── luzes do mundo ─────────────────────────────────────────────────────────────────────────
  // Uma malha só: miolo e halo de cada luz (aditivos), a chama das fogueiras e o pouco que é sólido (lenha,
  // luminária). O shader dos materiais ilumina em volta das duas mais perto. Alguém acende ao anoitecer.
  // Luz = { x, y, z, tipo: 'vela' | 'fogo' | 'poste', cor, forca, alcance }
  // As 12 primeiras são do mapa e não mudam; as 12 seguintes são de quem constrói: cada uma tem o seu trecho da malha.
  var MAX_L = 12, MAX_D = 12, TRI_L = 460, TRI_D = 30, L = { malha: null, lista: [], donas: [], pronto: false, fixas: 0, forcas: new Float32Array(MAX_L + MAX_D), vaga: [{ i: -1, k: 0 }, { i: -1, k: 0 }] };
  var lp, lc, lk, ln = 0, ate = TRI_L * 3;
  function v(x, y, z, cx, cy, tipo, qual, r, g, b) { if (ln >= ate) return; var a = ln * 3, q = ln * 4; lp[a] = x; lp[a + 1] = y; lp[a + 2] = z; lk[q] = cx; lk[q + 1] = cy; lk[q + 2] = tipo; lk[q + 3] = qual; lc[a] = r; lc[a + 1] = g; lc[a + 2] = b; ln++; }
  function cartaz(l, i, tam, tipo, r, g, b, alto) { // quadrado virado para quem olha; os cantos vão em metros
    var Q = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]; for (var k2 = 0; k2 < 12; k2 += 2) v(l.x, l.y, l.z, Q[k2] * tam, Q[k2 + 1] * tam * (alto || 1), tipo, i, r, g, b);
  }
  function tora(x0, y0, z0, x1, y1, z1, e, i, cor) { // barra de três faces
    var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, n = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, ax = -dz / n, az = dx / n, h = Math.sqrt(ax * ax + az * az); if (h < 0.01) { ax = 1; az = 0; h = 1; } ax /= h; az /= h;
    var ux = -az * dy / n, uy = (az * dx - ax * dz) / n, uz = ax * dy / n, P0 = [], q; if (uy < 0) { ux = -ux; uy = -uy; uz = -uz; }
    for (q = 0; q < 3; q++) { var g = q * 2.0944 + 0.5236, c = Math.cos(g) * e, s = Math.sin(g) * e; P0.push([ax * c + ux * s, uy * s, az * c + uz * s, 0.65 + 0.35 * Math.sin(g)]); }
    for (q = 0; q < 3; q++) { var A = P0[q], B = P0[(q + 1) % 3], t0 = (A[3] + B[3]) / 2, R = (cor >> 16 & 255) / 255 * t0, G = (cor >> 8 & 255) / 255 * t0, U = (cor & 255) / 255 * t0;
      v(x0 + A[0], y0 + A[1], z0 + A[2], 0, 0, 2, i, R, G, U); v(x1 + A[0], y1 + A[1], z1 + A[2], 0, 0, 2, i, R, G, U); v(x1 + B[0], y1 + B[1], z1 + B[2], 0, 0, 2, i, R, G, U);
      v(x0 + A[0], y0 + A[1], z0 + A[2], 0, 0, 2, i, R, G, U); v(x1 + B[0], y1 + B[1], z1 + B[2], 0, 0, 2, i, R, G, U); v(x0 + B[0], y0 + B[1], z0 + B[2], 0, 0, 2, i, R, G, U); }
  }
  var CORES_L = { fonte: [0.6, 0.86, 0.95], vela: [1, 0.62, 0.27], fogo: [1, 0.5, 0.17], poste: [0.8, 0.95, 0.86], holofote: [0.93, 0.98, 0.86] };
  function luz(x, y, z, tipo, forca, alcanceL) { var i = L.lista.length; if (i >= MAX_L) return null; var l = novaLuz(x, y, z, tipo, forca, alcanceL, i); L.lista.push(l); return l; }
  function novaLuz(x, y, z, tipo, forca, alcanceL, i) { return { x: x, y: y, z: z, tipo: tipo, cor: CORES_L[tipo] || CORES_L.vela, forca: forca, cheia: forca || 1, alcance: alcanceL, agora: 0, d2: 1e9, i: i, casa: null, dona: false, ax: 0, ay: 0, az: 0 }; }

  function janelaDe(p, deFora) { // a janela mais voltada para quem chega, de preferência sem tábuas
    if (!p.luz) Construcoes.luzEm(p.x, Construcoes.piso(p) + 1, p.z);
    if (!p.luz) return null;
    var A = p.luz.andares, melhor = null, nota = -1e9, a, s, q;
    for (a = 0; a < A.length; a++) for (s = 0; s < A[a].S.length; s++) for (q = 0; q < A[a].S[s].j.length; q++) {
      var J = A[a].S[s].j[q]; if (J.t !== 'J') continue;
      var lx = J.x + p.luz.ox, lz = J.z + p.luz.oz, x = p.x + lx * p.c + lz * p.s, z = p.z - lx * p.s + lz * p.c, nx = J.nx * p.c + J.nz * p.s, nz = J.nz * p.c - J.nx * p.s;
      var n = -(nx * (deFora[0] - x) + nz * (deFora[1] - z)) / Math.sqrt((deFora[0] - x) * (deFora[0] - x) + (deFora[1] - z) * (deFora[1] - z)); // nx, nz apontam para dentro
      if (J.tab) n -= 0.45;
      if (n > nota) { nota = n; melhor = { tab: J.tab, x: x, y: Construcoes.piso(p) + a * p.luz.alto + J.y, z: z, nx: nx, nz: nz }; }
    }
    return melhor;
  }
  function vela(id, deFora) {
    var P = Construcoes.predios(), i, j; for (i = 0; i < P.length; i++) if (P[i].id === id) {
      j = janelaDe(P[i], deFora); if (!j) return;
      var l = luz(j.x + j.nx * 0.55, j.y - 0.2, j.z + j.nz * 0.55, 'vela', 1.8, 5.5); if (!l) return;
      cartaz(l, l.i, 0.05, 1, 1, 0.8, 0.5, 2.2); cartaz(l, l.i, 0.75, 0, 0.5, 0.27, 0.1);
      // o vidro aceso, visto da rua, e o clarão dele no batente
      var tx = -j.nz, tz = j.nx, f = -0.13, Q = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], k2;
      var fr = j.tab ? [[-0.22, 0.07], [0.11, 0.06], [0.455, 0.075]] : [[0, 0.52]];             // com tábuas, só as frestas
      for (var w = 0; w < fr.length; w++) for (k2 = 0; k2 < 12; k2 += 2) v(j.x + j.nx * f + tx * Q[k2] * 0.46, j.y + fr[w][0] + Q[k2 + 1] * fr[w][1], j.z + j.nz * f + tz * Q[k2] * 0.46, j.tab ? 0.5 : Q[k2], j.tab ? 0.5 : Q[k2 + 1], 3, l.i, 0.8, 0.44, 0.15);
      var m = { x: j.x - j.nx * 0.35, y: j.y, z: j.z - j.nz * 0.35 }; cartaz(m, l.i, 1.5, 0, 0.3, 0.155, 0.055);
      return;
    }
  }
  // Labaredas: cartões em pé que o fragmento recorta em forma de chama, e fagulhas que sobem.
  function chamas(l, x, y, z, tam) {
    var i, k2, Q = [-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1];
    for (i = 0; i < 6; i++) { var g = i * 2.4, r = i ? 0.13 : 0, lar = (i ? 0.17 : 0.24) * tam, alto = (i ? 0.42 + ((i * 37) % 10) * 0.035 : 0.95) * tam; for (k2 = 0; k2 < 12; k2 += 2) v(x + Math.cos(g) * r, y, z + Math.sin(g) * r, Q[k2] * lar, Q[k2 + 1] * alto, 4 + i * 0.1, l.i, 1, 1, 1); }
    for (i = 0; i < 4; i++) for (k2 = 0; k2 < 12; k2 += 2) v(x, y + 0.35, z, Q[k2], Q[k2 + 1] * 2 - 1, 5 + i * 0.23, l.i, 1, 0.55, 0.18);
  }
  function fogueira(x, z) {
    var y = Mundo.altura(x, z), l = luz(x, y + 0.45, z, 'fogo', 5.5, 11), i, g; if (!l) return;
    for (i = 0; i < 7; i++) { g = i * 0.9 + 0.3; var r = 0.5 + (i % 3) * 0.05; tora(x + Math.cos(g) * r - 0.09, y + 0.05, z + Math.sin(g) * r, x + Math.cos(g) * r + 0.09, y + 0.06, z + Math.sin(g) * r + 0.03, 0.12, l.i, 0x7c776c); } // pedras em roda
    for (i = 0; i < 5; i++) { g = i * 1.257 + 0.5; tora(x + Math.cos(g) * 0.42, y + 0.04, z + Math.sin(g) * 0.42, x - Math.cos(g) * 0.05, y + 0.36, z - Math.sin(g) * 0.05, 0.05, l.i, i % 2 ? 0x3a2c20 : 0x261d17); }
    chamas(l, x, y + 0.1, z, 1);
    cartaz(l, l.i, 1.9, 0, 0.42, 0.18, 0.05);
  }
  // Os postes saem da mesma conta de 45-cenario: aqui só se acha o mais perto de um lugar.
  function posteEm(x, z) {
    var m = Estradas.mapa(), melhor = null, menor = 1e9, i, k2;
    for (i = 0; i < m.postes.length; i++) { var d = m.postes[i], resto = d[2] * 0.4;
      for (k2 = 0; k2 + 1 < d[0].length; k2++) {
        var a = m.nos[d[0][k2]], b = m.nos[d[0][k2 + 1]]; if (!a || !b) continue;
        var dx = b[0] - a[0], dz = b[1] - a[1], C = Math.sqrt(dx * dx + dz * dz), s = resto; dx /= C; dz /= C;
        for (; s < C; s += d[2]) { var px = a[0] + dx * s - dz * d[1], pz = a[1] + dz * s + dx * d[1], q = (px - x) * (px - x) + (pz - z) * (pz - z); if (q < menor && !Estradas.ocupa(px, pz, 0.2) && !Construcoes.ocupa(px, pz, 0.6)) { menor = q; melhor = { x: px, z: pz, nx: d[1] > 0 ? dz : -dz, nz: d[1] > 0 ? -dx : dx }; } }
        resto = s - C;
      } }
    return melhor;
  }
  function poste(x, z) {
    var p = posteEm(x, z); if (!p) return;
    var y = Mundo.altura(p.x, p.z) + 6.1, bx = p.x + p.nx * 1.9, bz = p.z + p.nz * 1.9, l = luz(bx, y + 0.28, bz, 'poste', 26, 17); if (!l) return;
    tora(p.x, y, p.z, bx - p.nx * 0.2, y + 0.55, bz - p.nz * 0.2, 0.05, l.i, 0x6f7472); tora(bx - p.nx * 0.3, y + 0.52, bz - p.nz * 0.3, bx + p.nx * 0.32, y + 0.44, bz + p.nz * 0.32, 0.13, l.i, 0x7d8480);
    cartaz(l, l.i, 0.2, 1, 0.95, 1, 0.95); cartaz(l, l.i, 1.5, 0, 0.3, 0.36, 0.32);
  }
  function montarLuzes() {
    if (L.pronto || typeof Construcoes === 'undefined' || typeof Estradas === 'undefined') return;
    L.pronto = true; ln = 0; ate = TRI_L * 3; L.lista.length = 0;
    try {
      vela('casa-do-sitio', [-693, 543]); vela('igreja-da-vila', [-430, 290]); vela('casa-3', [-420, 262]); vela('casa-11', [-420, 262]);
      fogueira(-749, 712.5); fogueira(-437, 272); fogueira(-868, 543);
      poste(-735, 690); poste(-500, 262); poste(-535, 655);
    } catch (e) { if (window.console && console.warn) console.warn('[clima] luzes', e && e.message ? e.message : e); }
    L.fixas = ln; subirLuzes();
  }
  function subirLuzes() { // o desenho vai até o último trecho em uso; os vagos no meio são triângulos sem área
    var g = L.malha.geometry, i, n = L.fixas; for (i = 0; i < MAX_D; i++) if (L.donas[i]) n = (TRI_L + (i + 1) * TRI_D) * 3;
    g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.aCor.needsUpdate = g.attributes.aLuz.needsUpdate = true;
  }
  function porLuz(x, y, z, tipo, forca, alcanceL, rumoL, desce) {
    if (!L.malha || !CORES_L[tipo]) return null; if (!L.pronto) montarLuzes();
    var i, l, k2; for (i = 0; i < MAX_D && L.donas[i]; i++); if (i >= MAX_D) return null;
    l = L.donas[i] = novaLuz(x, y, z, tipo, forca, alcanceL, MAX_L + i); l.dona = true;
    limparTrecho(i); ln = (TRI_L + i * TRI_D) * 3; ate = ln + TRI_D * 3;
    if (tipo === 'fogo') { chamas(l, x, y - 0.35, z, 1.05); cartaz(l, l.i, 1.7, 0, 0.42, 0.18, 0.05); } else if (tipo === 'holofote') {
      var d = Number.isFinite(desce) ? desce : 0.24, r = Number.isFinite(rumoL) ? rumoL : 0; l.ax = Math.sin(r) * Math.cos(d); l.ay = -Math.sin(d); l.az = Math.cos(r) * Math.cos(d); l.cor = [l.ax, l.ay, l.az]; l.alcance = -Math.abs(alcanceL);
      var Q = [-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1]; for (k2 = 0; k2 < 12; k2 += 2) v(x, y, z, Q[k2] * (Q[k2 + 1] ? 3.6 : 0.2), Q[k2 + 1] * 13, 7, l.i, l.ax, l.ay, l.az);      // o facho no ar
      var m = { x: x + l.ax * 0.06, y: y + l.ay * 0.06, z: z + l.az * 0.06 }; cartaz(m, l.i, 0.17, 1, 1, 1, 0.92); cartaz(m, l.i, 0.8, 0, 0.42, 0.45, 0.38);
    } else { cartaz(l, l.i, tipo === 'vela' ? 0.05 : 0.2, 1, l.cor[0], l.cor[1], l.cor[2]); cartaz(l, l.i, 0.75, 0, l.cor[0] * 0.4, l.cor[1] * 0.4, l.cor[2] * 0.4); }
    subirLuzes(); return l;
  }
  /** Explosão e garrafa não esperam a troca suave: a luz toma já o lugar da mais longe das duas que clareiam o mundo. */
  function luzJa(l) {
    if (!l) return l; var a = L.vaga[0].i >= 0 ? luzDe(L.vaga[0].i) : null, b = L.vaga[1].i >= 0 ? luzDe(L.vaga[1].i) : null, V2 = !a ? L.vaga[0] : !b ? L.vaga[1] : a.d2 > b.d2 ? L.vaga[0] : L.vaga[1];
    V2.i = l.i; V2.k = 1; l.agora = 1; l.d2 = 0; return l;
  }
  function limparTrecho(i) { var a = (TRI_L + i * TRI_D) * 9, k2; for (k2 = 0; k2 < TRI_D * 9; k2++) lp[a + k2] = 0; a = (TRI_L + i * TRI_D) * 12; for (k2 = 0; k2 < TRI_D * 12; k2++) lk[a + k2] = 0; }
  function tirarLuz(l) { var i = l ? L.donas.indexOf(l) : -1; if (i < 0) return; L.donas[i] = null; L.forcas[l.i] = 0; l.agora = 0; limparTrecho(i); subirLuzes(); }
  function malhaDeLuzes() {
    var g = new THREE.BufferGeometry(); var T = TRI_L + TRI_D * MAX_D; lp = new Float32Array(T * 9); lc = new Float32Array(T * 9); lk = new Float32Array(T * 12);
    g.setAttribute('position', new THREE.BufferAttribute(lp, 3)); g.setAttribute('aCor', new THREE.BufferAttribute(lc, 3)); g.setAttribute('aLuz', new THREE.BufferAttribute(lk, 4));
    var m = new THREE.ShaderMaterial({
      name: 'luzes', transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: true, toneMapped: false,
      uniforms: Palco.uniformes({ forcas: { value: L.forcas } }),
      vertexShader: [
        'attribute vec3 aCor; attribute vec4 aLuz; uniform float tempo; uniform float forcas[ 24 ]; varying vec3 vCor; varying vec3 vP;', '#include <fog_pars_vertex>',
        'void main() {',
        '  vec3 m = position; float f = forcas[ int( aLuz.w + 0.5 ) ]; vCor = aCor; vP = vec3( aLuz.xy, aLuz.z );',
        '  vec3 dir = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), cima = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );',
        '  if ( aLuz.z < 1.5 ) {', // miolo e halo: de longe crescem um pouco, para a janela acesa chamar no escuro
        '    float d = distance( m, cameraPosition ), k = aLuz.z < 0.5 ? 1.0 + d * 0.012 : max( 1.0, d * 0.05 );',
        '    m += ( dir * aLuz.x + cima * aLuz.y ) * k; vCor *= f; m += normalize( cameraPosition - m ) * min( 0.3, d * 0.2 ); vP.xy = sign( aLuz.xy );',
        '  } else if ( aLuz.z > 6.5 ) {', // facho: cartão deitado no eixo da luz, virado para quem olha; de frente some
        '    vec3 e = aCor, olho = normalize( m - cameraPosition ); m += e * aLuz.y; vec3 la = cross( e, m - cameraPosition ); m += la / max( length( la ), 0.01 ) * aLuz.x;',
        '    float q = abs( dot( e, olho ) ); vCor = vec3( 0.86, 0.95, 0.80 ) * f * 0.34 * ( 1.0 - q * q * q * q ); vP = vec3( sign( aLuz.x ), aLuz.y > 0.0 ? 1.0 : 0.0, 7.0 );',
        '  } else if ( aLuz.z > 4.9 ) {', // fagulha
        '    float t = fract( tempo * 0.55 + aLuz.z * 7.7 ), g = aLuz.z * 40.0 + floor( tempo * 0.55 + aLuz.z * 7.7 ) * 2.3; m += vec3( sin( g ) * 0.3 * t + sin( tempo * 3.0 + g ) * 0.05, t * 1.5, cos( g ) * 0.3 * t );',
        '    m += ( dir * aLuz.x + cima * aLuz.y ) * 0.011; vCor *= f * ( 1.0 - t ) * 1.6; vP = vec3( 0.0, 0.0, 1.0 );',
        '  } else if ( aLuz.z > 3.5 ) {', // labareda
        '    float t = tempo * 7.0 + aLuz.z * 31.0, h = 0.86 + 0.14 * sin( t ) + 0.1 * sin( t * 1.73 );',
        '    m += dir * aLuz.x * ( 0.5 + 0.5 * f ) + vec3( 0.0, aLuz.y * h * f, 0.0 ); vCor *= f; vP = vec3( sign( aLuz.x ), step( 0.01, aLuz.y ), aLuz.z );',
        '  } else if ( aLuz.z > 2.5 ) vCor *= f;',
        '  vec4 mvPosition = viewMatrix * vec4( m, 1.0 ); gl_Position = projectionMatrix * mvPosition;',
        '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'varying vec3 vCor; varying vec3 vP; uniform vec3 luzCeu; uniform float tempo;', '#include <fog_pars_fragment>',
        'void main() {',
        '  float nd = length( vNevoa ), nf = clamp( ( nd - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 ); nf *= 1.6 - 0.6 * nf; vec3 c; float a = 0.0;',
        '  if ( vP.z < 0.5 ) { float r = max( 1.0 - length( vP.xy ), 0.0 ); c = vCor * r * r * ( 0.4 + 0.6 * r ) * ( 1.0 - nf * 0.45 ); }', // o halo varre a névoa: some menos que as coisas
        '  else if ( vP.z < 1.5 ) c = vCor * smoothstep( 1.0, 0.25, length( vP.xy ) ) * ( 1.0 - nf * 0.5 );',
        '  else if ( vP.z < 2.5 ) { a = 1.0; vec3 l = clima[ 1 ].rgb * 0.8 + luzesDePerto( cameraPosition + vNevoa, vec3( 0.0, 1.0, 0.0 ) ); c = pow( vCor * vCor * min( l, vec3( 1.6 ) ), vec3( 0.4545 ) ); c = mix( c, nevoaCor( vNevoa / nd ), nf ); }',
        '  else if ( vP.z < 3.5 ) { vec2 q = abs( vP.xy ); c = vCor * ( 0.55 + 0.45 * ( 1.0 - q.y ) ) * step( 0.07, q.x ) * step( 0.05, abs( vP.y - 0.02 ) ) * ( 1.0 - nf ); }',
        '  else if ( vP.z < 6.5 ) {', // a língua sobe torcendo, amarela no miolo e vermelha na beira
        '    float y = vP.y, q = vP.z * 24.0, x = vP.x + ( sin( y * 5.0 - tempo * 9.0 + q ) * 0.26 + sin( y * 11.0 - tempo * 15.0 + q * 1.7 ) * 0.12 ) * y, w = ( 1.0 - y ) * ( 0.6 + 1.25 * y );',
        '    float k = smoothstep( w, w * 0.3, abs( x ) ) * smoothstep( 0.0, 0.05, y + 0.02 ), n = k * ( 1.0 - y * 0.75 );',
        '    c = mix( vec3( 0.95, 0.2, 0.03 ), vec3( 1.0, 0.78, 0.36 ), n ) * k * min( vCor.r, 1.0 ) * ( 1.0 - nf * 0.6 ); a = k * 0.5 * ( 1.0 - y ); }',
        '  else { float k = max( 1.0 - abs( vP.x ), 0.0 ), y = vP.y; c = vCor * k * k * ( 1.0 - y ) * ( 1.0 - y ) * smoothstep( 0.0, 0.03, y + 0.01 ) * ( 1.0 - nf * 0.5 ); }',
        '  gl_FragColor = vec4( c, a );', '}'].join('\n'),
    });
    L.malha = new THREE.Mesh(g, m); L.malha.name = 'luzes'; L.malha.frustumCulled = false; L.malha.matrixAutoUpdate = false; L.malha.renderOrder = 4; L.malha.visible = false; L.malha.userData.semSombra = true;
    Palco.cena.add(L.malha);
  }
  function tremor(l, t) { // cada luz tem o seu jeito de falhar
    var s = l.i * 1.7;
    if (l.tipo === 'vela') return 0.86 + 0.09 * Math.sin(t * 9 + s) + 0.07 * Math.sin(t * 23.3 + s * 3);
    if (l.tipo === 'fonte') return 0.9 + 0.1 * Math.sin(t * 0.9);                       // a claridade que sobe da fonte respira devagar
    if (l.tipo === 'fogo') return 0.82 + 0.12 * Math.sin(t * 7.3 + s) + 0.1 * Math.sin(t * 17.9 + s * 2);
    var c = (t * 0.37 + s) % 4.7;   // lâmpada no fim: acesa, uns engasgos, um escuro curto
    if (c > 4.1) return 0.04; if (c > 3.1) return Math.sin(c * 61) > 0.1 ? 0.9 : 0.12;
    return 0.96 + 0.04 * Math.sin(t * 60);
  }
  function andarLuzes(cam, dt) {
    var i, l, n0 = -1, n1 = -1, m0 = 5600, m1 = 5600, t = agora() / 1000 % 3600, cl = Palco.clima, acesas = limitar((E.escuro - 0.12) * 3, 0, 1), chove = 1 - limitar(E.chuva * 1.6, 0, 1), perto = false;
    for (i = 0; i < MAX_L + MAX_D; i++) {
      l = luzDe(i); if (!l) continue; var dx = l.x + l.ax * 9 - cam.x, dz = l.z + l.az * 9 - cam.z; l.d2 = dx * dx + dz * dz;     // do holofote conta o chão que ele clareia
      if (l.dona) l.agora = l.d2 > 26000 || !(l.forca > 0) ? 0 : (l.tipo === 'fogo' ? 1 : 1 - 0.75 * (1 - Math.max(E.escuro, E.fechado * 0.4, E.breu))) * (l.tipo === 'holofote' ? 0.985 + 0.015 * Math.sin(t * 47 + i) : tremor(l, t));   // quem a pôs é quem diz se está acesa
      else l.agora = l.d2 > 26000 ? 0 : acesas * tremor(l, t) * (l.tipo === 'fogo' ? chove : 1);                       // a chuva apaga a fogueira
      L.forcas[i] = l.agora * (l.dona ? Math.min(1, l.forca / l.cheia) : 1);
      if (l.d2 < 26000 && (acesas > 0 || l.dona || l.tipo === 'fogo' || l.tipo === 'poste')) perto = true;
      if (l.agora > 0) { if (l.d2 < m0) { n1 = n0; m1 = m0; n0 = i; m0 = l.d2; } else if (l.d2 < m1) { n1 = i; m1 = l.d2; } }
    }
    L.malha.visible = perto && L.malha.geometry.drawRange.count > 0;
    vaga(0, n0, n1, dt); vaga(1, n0, n1, dt); escreverLuz(cl, 16, L.vaga[0]); escreverLuz(cl, 24, L.vaga[1]);
  }
  function luzDe(i) { return i < MAX_L ? L.lista[i] : L.donas[i - MAX_L]; }
  // Só duas luzes clareiam o mundo de cada vez. Quem perde o lugar apaga em 0,2 s antes de a outra acender: sem estalo.
  function vaga(q, n0, n1, dt) {
    var V2 = L.vaga[q], outra = L.vaga[1 - q].i, l = V2.i >= 0 ? luzDe(V2.i) : null, quer = -1;
    if (V2.i >= 0 && (V2.i === n0 || V2.i === n1)) { V2.k = Math.min(1, V2.k + dt * 5); return; }
    if (n0 >= 0 && n0 !== outra) quer = n0; else if (n1 >= 0 && n1 !== outra) quer = n1;
    if (!l || !(l.agora > 0) || l.d2 >= 5600) { V2.i = quer; V2.k = 1; return; }
    if (quer < 0) return;
    V2.k -= dt * 5; if (V2.k <= 0) { V2.i = quer; V2.k = 0; }
  }
  function escreverLuz(cl, p, V2) {
    var l = V2.i >= 0 ? luzDe(V2.i) : null; if (!l) { cl[p + 3] = 0; return; }
    cl[p] = l.x; cl[p + 1] = l.y; cl[p + 2] = l.z; cl[p + 3] = l.forca * l.agora * V2.k * limitar((75 - Math.sqrt(l.d2)) / 20, 0, 1) * (l.dona && l.tipo === 'fogo' ? 0.25 + 0.75 * Math.max(E.escuro, E.breu) : 1);   // apaga aos poucos antes de perder o lugar
    cl[p + 4] = l.cor[0]; cl[p + 5] = l.cor[1]; cl[p + 6] = l.cor[2]; cl[p + 7] = l.alcance;
  }
  // O holofote é uma luz com rumo: usa a mesma vaga das outras, com o alcance negativo e o rumo no lugar da cor.
  var PONTO = '  return c.rgb * ( p.w', FACHO = [
    '  if ( c.w < 0.0 ) {',
    '    float d = sqrt( d2 ), q = max( 1.0 + d / c.w, 0.0 );',
    '    return vec3( 0.86, 0.97, 0.84 ) * ( p.w * q * ( 0.35 + 0.65 * q ) * ( 0.28 * smoothstep( 0.66, 0.9, dot( -v, c.rgb ) / max( d, 0.01 ) ) + 0.72 * smoothstep( 0.86, 0.965, dot( -v, c.rgb ) / max( d, 0.01 ) ) ) * ( 0.45 + 0.55 * max( dot( n, v ) / max( d, 0.01 ), 0.0 ) ) * min( 0.2 + d * 0.13, 1.0 ) );',
    '  }', PONTO].join('\n');
  function ensinarFacho() {
    var C2 = THREE.ShaderChunk; if (C2.fog_pars_fragment.indexOf('c.w < 0.0') >= 0) return;
    if (C2.fog_pars_fragment.indexOf(PONTO) < 0) { faltou.push('facho do holofote'); return; } C2.fog_pars_fragment = C2.fog_pars_fragment.replace(PONTO, FACHO);
  }

  // ── lanterna ───────────────────────────────────────────────────────────────────────────────
  var mO = new THREE.Vector3(), mD = new THREE.Vector3(), mL = new THREE.Vector3(0, 0, -1);
  function acender(dt) {
    var quer = Math.max(E.escuro, E.breu, E.dentro * Math.max(E.escuro, E.fechado * 0.4)) > 0.42 && !(typeof Sobrevivencia !== 'undefined' && Sobrevivencia.morto);
    E.lanterna += ((quer ? 1 : 0) - E.lanterna) * suave(7, dt);
  }
  function andarLanterna(cam, dt) {
    var cl = Palco.clima;
    if (E.lanterna < 0.02 || typeof Jogador === 'undefined') { cl[11] = 0; return; }
    var p = Jogador.pos, y = Jogador.yaw, pt = Jogador.pitch;
    mD.set(-Math.sin(y) * Math.cos(pt), -Math.sin(pt), -Math.cos(y) * Math.cos(pt));
    if (dt > 0) mL.lerp(mD, Math.min(1, dt * 13)).normalize(); else mL.copy(mD);                 // a mão chega um tico depois do olhar
    if (E.temLanterna) { // no peito, do lado da mão esquerda
      if (Jogador.cam === 1) mO.set(cam.x + Math.cos(y) * -0.22, cam.y - 0.22, cam.z + Math.sin(y) * 0.22); else mO.set(p.x + mD.x * 0.45 - Math.cos(y) * 0.2, p.y + 1.35, p.z + mD.z * 0.45 + Math.sin(y) * 0.2);
      cl[8] = mO.x; cl[9] = mO.y; cl[10] = mO.z; cl[11] = E.lanterna * (1 + 0.9 * E.breu); cl[12] = mL.x; cl[13] = mL.y + 0.02; cl[14] = mL.z; cl[15] = 0.8;
    } else { cl[8] = p.x; cl[9] = p.y + 1.9; cl[10] = p.z; cl[11] = E.lanterna * (0.62 + 0.9 * E.breu) * Math.max(E.escuro, E.dentro); cl[15] = -2; }
  }

  // ── chuva ──────────────────────────────────────────────────────────────────────────────────
  // Uma malha: riscos que caem numa caixa em volta da câmera (tudo no shader) e respingos que o JavaScript muda
  // de lugar conforme morrem, no chão de verdade. A casa mais perto entra como uma caixa onde nada cai.
  var C = { malha: null, u: null, a: null, prox: 0, faixa: { start: 0, count: 0 }, casa: null, teto: { x: 0, z: 0, hx: 0, hz: 0, y: 0 } }, RISCOS = 900, RESPINGOS = 96;
  function malhaDaChuva() {
    var nr = RISCOS * 3 + RESPINGOS * 6, pos = new Float32Array(nr * 4), can = new Float32Array(nr * 3), s = Sorte.de(53, 2, 9), i, k2, o = 0;
    for (i = 0; i < RESPINGOS; i++) for (k2 = 0; k2 < 6; k2++, o++) { pos[o * 4 + 1] = -1e4; pos[o * 4 + 3] = -9; can[o * 3] = [-1, 1, 1, -1, 1, -1][k2]; can[o * 3 + 1] = [0, 0, 1, 0, 1, 1][k2]; can[o * 3 + 2] = 2; }
    for (i = 0; i < RISCOS; i++) { var a = s(), b = s(), c = s(), d = s(); for (k2 = 0; k2 < 3; k2++, o++) { pos[o * 4] = a; pos[o * 4 + 1] = b; pos[o * 4 + 2] = c; pos[o * 4 + 3] = d; can[o * 3] = k2 - 1; can[o * 3 + 1] = k2 === 1 ? 1 : 0; can[o * 3 + 2] = i % 5 < 2 ? 0 : 1; } }
    var g = new THREE.BufferGeometry();
    C.a = new THREE.BufferAttribute(pos, 4); C.a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPos', C.a); g.setAttribute('position', new THREE.BufferAttribute(can, 3));
    var m = new THREE.ShaderMaterial({
      name: 'chuva', transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: true, toneMapped: false,
      uniforms: Palco.uniformes({ casa: { value: new Float32Array(8) }, pingo: { value: 0 } }),
      vertexShader: [
        'attribute vec4 aPos; uniform float tempo; uniform float pingo; uniform vec4 clima[ 9 ]; uniform vec4 casa[ 2 ]; varying vec3 vQ; varying float vA;', '#include <fog_pars_vertex>',
        'void main() {',
        '  vec3 m; vQ = position; float a;',
        '  if ( position.z > 1.5 ) {', // respingo: uma coroa que abre e cai em um quarto de segundo
        '    float f = ( tempo - aPos.w ) * 3.4; a = step( 0.0, f ) * step( f, 1.0 ) * ( 1.0 - f );',
        '    vec3 dir = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] );',
        '    float perto = smoothstep( 0.4, 4.0, distance( aPos.xyz, cameraPosition ) ); perto = 0.3 + 0.7 * perto;', // no capô, visto de dentro, a coroa não vira um V enorme
        '    m = aPos.xyz + perto * ( dir * position.x * ( 0.03 + 0.09 * f ) + vec3( 0.0, position.y * ( 0.05 + 0.09 * sin( min( f, 1.0 ) * 3.1416 ) ), 0.0 ) ); a *= perto;',
        '    a = min( a * 1.3, 1.0 ) * ( 1.0 - smoothstep( 9.0, 15.0, distance( m, cameraPosition ) ) );',
        '  } else {',
        '    vec3 lado = position.z < 0.5 ? vec3( 7.0, 7.0, 7.0 ) : vec3( 24.0, 15.0, 24.0 );',
        '    vec2 vento = vec2( 0.13, 0.07 ) * ( 0.6 + clima[ 8 ].y ); float v = 10.0 + aPos.w * 3.0;',
        '    vec3 c = aPos.xyz * lado; c.y -= tempo * v; c.xz += vento * tempo * v;',
        '    c = cameraPosition + ( fract( ( c - cameraPosition ) / lado ) - 0.5 ) * lado;',
        '    vec3 cai = normalize( vec3( vento.x, -1.0, vento.y ) ), olho = c - cameraPosition; float d = length( olho );',
        '    vec3 la = normalize( cross( cai, olho ) );',
        '    m = c - cai * position.y * ( 0.3 + 0.35 * aPos.w ) + la * position.x * max( 0.004, d * 0.0014 );',
        '    a = ( 0.34 + 0.4 * aPos.w ) * smoothstep( 0.7, 1.6, d ) * ( 1.0 - smoothstep( lado.x * 0.36, lado.x * 0.5, length( olho.xz ) ) ) * step( fract( aPos.w * 17.3 ), 0.25 + clima[ 8 ].y * 0.8 );',
        '  }',
        '  vec2 q = m.xz - casa[ 0 ].xy; q = vec2( q.x * casa[ 1 ].x - q.y * casa[ 1 ].y, q.x * casa[ 1 ].y + q.y * casa[ 1 ].x );', // nada cai dentro de casa
        '  if ( abs( q.x ) < casa[ 0 ].z && abs( q.y ) < casa[ 0 ].w && m.y < casa[ 1 ].z ) a = 0.0;',
        '  vA = a; vec4 mvPosition = viewMatrix * vec4( m, 1.0 ); gl_Position = a > 0.002 ? projectionMatrix * mvPosition : vec4( 0.0, 0.0, 2.0, 1.0 );',
        '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'varying vec3 vQ; varying float vA;', '#include <fog_pars_fragment>',
        'void main() {',
        '  vec3 d = normalize( vNevoa ), n = nevoaCor( vec3( d.x, abs( d.y ) * 0.5 + 0.2, d.z ) );',
        '  vec3 c = n * 1.12 + 0.13 * pow( clima[ 1 ].rgb, vec3( 0.4545 ) ) + clima[ 8 ].z * 0.4 + min( luzesDePerto( cameraPosition + vNevoa, vec3( 0.0 ) ), vec3( 1.0 ) ) * 0.9;',
        '  float a = vA;',
        '  if ( vQ.z > 1.5 ) { float x = abs( vQ.x ); a *= smoothstep( 0.26, 0.0, abs( x - 0.2 - vQ.y * 0.65 ) ) * ( 1.0 - vQ.y * 0.6 ) + ( 1.0 - smoothstep( 0.0, 0.3, vQ.y ) ) * ( 1.0 - x ) * 0.6; }',
        '  gl_FragColor = vec4( min( c, vec3( 1.0 ) ) * a, a );', '}'].join('\n'),
    });
    C.u = m.uniforms; C.malha = new THREE.Mesh(g, m); C.malha.name = 'chuva'; C.malha.frustumCulled = false; C.malha.matrixAutoUpdate = false; C.malha.renderOrder = 5; C.malha.visible = false; C.malha.userData.semSombra = true;
    Palco.cena.add(C.malha);
  }
  function telhadoDaBase(x, y, z) { return typeof Estruturas !== 'undefined' && Estruturas.tetoEm(x, y, z, C.teto); }
  function casaPerto(x, z) {
    if (typeof Tunel !== 'undefined' && Tunel.caixa(x, z, C.u.casa.value)) { C.casa = null; return; }
    // debaixo do telhado que o jogador fez, ou a dois passos dele: o retângulo de células cobertas
    var fx = -Math.sin(Jogador.yaw), fz = -Math.cos(Jogador.yaw), q = C.u.casa.value, y0 = Jogador.pos.y + 1, T = C.teto;
    if (telhadoDaBase(x, y0, z) || telhadoDaBase(x + fx * 2.4, y0, z + fz * 2.4) || telhadoDaBase(x + fx * 5, y0, z + fz * 5)) { C.casa = null; q[0] = T.x; q[1] = T.z; q[2] = T.hx; q[3] = T.hz; q[4] = 1; q[5] = 0; q[6] = T.y; return; }
    var P = Construcoes.predios(), i, melhor = null, menor = 900;
    for (i = 0; i < P.length; i++) { var p = P[i], dx = x - p.x, dz = z - p.z, ax = Math.max(0, Math.abs(dx * p.c - dz * p.s) - p.hx), az = Math.max(0, Math.abs(dx * p.s + dz * p.c) - p.hz), d = ax * ax + az * az; if (d < menor) { menor = d; melhor = p; } }
    C.casa = melhor;
    var c = C.u.casa.value; if (!melhor) { c[2] = -1; return; }
    var A = melhor.A, w = A.nx, h = A.nz, lx = (A.ox || 0) + w - melhor.hx, lz = (A.oz || 0) + h - melhor.hz;   // célula de 2 m: metade = nx
    if (A.cobertura && !Construcoes.dentro(x, Construcoes.piso(melhor) + 1, z)) { c[0] = melhor.x + (4.7 - melhor.hz) * melhor.s; c[1] = melhor.z + (4.7 - melhor.hz) * melhor.c; c[2] = 8; c[3] = 4.7; } else if (A.cobertura && E.debaixo) { c[0] = melhor.x + (4.7 - melhor.hz) * melhor.s; c[1] = melhor.z + (4.7 - melhor.hz) * melhor.c; c[2] = 8; c[3] = 4.7; } else { c[0] = melhor.x + lx * melhor.c + lz * melhor.s; c[1] = melhor.z - lx * melhor.s + lz * melhor.c; c[2] = w - 0.02; c[3] = h - 0.02; }
    c[4] = melhor.c; c[5] = melhor.s; c[6] = Construcoes.piso(melhor) + 3 * A.plantas.length * (A.pe || 1) + (A.cobertura ? 1.7 : 0.6);
  }
  // Dentro do carro quem barra a chuva é a cabine dele, que anda: a caixa é refeita a cada quadro.
  function cabineNaChuva() {
    if (typeof Veiculos === 'undefined' || !Veiculos.abrigo || E.debaixo) return;
    var V = Veiculos.atual, Q = V.Q, G = V.G, c = C.u.casa.value, s = Math.sin(Q.rumo), k = Math.cos(Q.rumo), m = (G.cab.za + G.cab.zd) / 2;
    C.casa = null; c[0] = Q.x + s * m; c[1] = Q.z + k * m; c[2] = G.cab.w0; c[3] = (G.cab.za - G.cab.zd) / 2; c[4] = k; c[5] = s; c[6] = Q.y + G.altura;
  }
  // Carros ao alcance dos respingos: a gota que cairia debaixo deles estoura no capô, no teto ou na tampa.
  var LATAS = [];
  function lataria(x, z, y, rumo, G, desce) { LATAS.push({ x: x, z: z, y: y - desce, s: Math.sin(rumo), c: Math.cos(rumo), G: G }); }
  function latasPerto(x, z) {
    LATAS.length = 0; var L = Cenario.recipientes, i, V = typeof Veiculos !== 'undefined' ? Veiculos.atual : null;
    if (V && V.carro && Veiculos.velocidade < 3) lataria(V.x, V.z, V.y, V.rumo, V.G, 0);
    for (i = 0; i < L.length && LATAS.length < 5; i++) { var r = L[i], o = r.carro; if (r.partes && Math.abs(o.x - x) < 13 && Math.abs(o.z - z) < 13) lataria(o.x, o.z, Mundo.altura(o.x, o.z) + 0.02, o.rumo, r.partes, r.partes.desce); }
  }
  function naLata(x, z) {
    for (var i = 0; i < LATAS.length; i++) { var q = LATAS[i], dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 9) continue; var h = Malhas.lataEm(q.G, dx * q.c - dz * q.s, dx * q.s + dz * q.c); if (h !== null) return q.y + h + 0.01; }
    return null;
  }
  function respingar(cam, dt) {
    var a = C.a.array, t = C.t, quer = Math.min(RESPINGOS * 3.2 * dt * E.chuva + E.sobraPingo, 16), n = Math.floor(quer), de = C.prox, k2, i;
    E.sobraPingo = quer - n;
    if (!n) return;
    if (de + n > RESPINGOS) n = RESPINGOS - de;
    var fx = -Math.sin(Jogador.yaw), fz = -Math.cos(Jogador.yaw);
    for (i = 0; i < n; i++) {
      var g = Math.random() * 6.283, r = 1 + Math.sqrt(Math.random()) * 7.5, x = cam.x + fx * 4.5 + Math.cos(g) * r, z = cam.z + fz * 4.5 + Math.sin(g) * r, y = Mundo.altura(x, z), o = (de + i) * 24, ag = typeof Agua !== 'undefined' ? Agua.nivel(x, z) : null;
      if (typeof Tunel !== 'undefined' && Tunel.encoberto(x, cam.y - 1, z)) y = Mundo.topo(x, z); else if (ag !== null && ag > y) y = ag; else if (Estradas.ocupa(x, z, 0)) y += 0.04;
      if (Construcoes.dentro(x, y + 1, z) || (typeof Estruturas !== 'undefined' && Estruturas.coberto(x, y + 1, z)) || (typeof Tunel !== 'undefined' && Tunel.coberto(x, y + 1, z))) y = -1e4; else if (LATAS.length) { var lt = naLata(x, z); if (lt !== null) y = lt; }
      for (k2 = 0; k2 < 6; k2++) { a[o + k2 * 4] = x; a[o + k2 * 4 + 1] = y; a[o + k2 * 4 + 2] = z; a[o + k2 * 4 + 3] = t; }
    }
    C.prox = (de + n) % RESPINGOS;
    C.faixa.start = de * 24; C.faixa.count = n * 24; C.a.updateRanges.length = 0; C.a.updateRanges.push(C.faixa); C.a.needsUpdate = true;
  }

  // ── relâmpago e trovão ─────────────────────────────────────────────────────────────────────
  function relampejar(dist) {
    var cd = Palco.ceuDados.value, g = Math.random() * 6.283;
    E.raioT = 0; E.raioForca = limitar(1.15 - dist / 3200, 0.25, 1); E.raioVe = Math.random() < 0.65; cd[20] = g; cd[21] = Math.random();
    E.trovaoEm = dist / 340; E.trovaoForca = limitar(1.2 - dist / 2600, 0.25, 1.1); E.trovaoLonge = dist > 900;
  }
  function andarRaio(dt) {
    if (E.raioT < 1) { // dois clarões: um seco e a réplica
      E.raioT += dt; var t = E.raioT;
      E.raio = E.raioForca * Math.max(t < 0.05 ? 1 : Math.exp(-(t - 0.05) * 16), t > 0.16 ? 0.7 * Math.exp(-(t - 0.16) * 9) : 0); if (E.raio < 0.012) E.raio = 0; E.sujo = true;
    } else if (E.raio) { E.raio = 0; E.sujo = true; }
    if (E.trovaoEm >= 0) { E.trovaoEm -= dt; if (E.trovaoEm < 0) Som.tocar(E.trovaoLonge ? 'trovao-longe' : 'trovao', E.trovaoForca * (E.dentro > 0.5 ? 0.7 : 1)); }
    if (E.fechado < 0.8 || (E.chuva < 0.1 && E.estado !== 'aviso') || E.preso >= 0) return;
    E.proxRaio -= dt;
    if (E.proxRaio <= 0) { var forte = E.chuva > 0.7; E.proxRaio = forte ? 7 + Math.random() * 14 : 20 + Math.random() * 35; relampejar(forte ? 250 + Math.random() * 1900 : 1300 + Math.random() * 2000); }
  }

  // ── som: trechos longos que se emendam (as receitas estão em 24-som-clima.js) ──────────────
  var TOM = { tom: 1 }, COBRE = { fora: 1, telha: 0, lata: 0, grave: 1 };
  /** O que está entre a chuva e o ouvido: nada, telha, zinco, a lata do carro ou a rocha. Cada laje no caminho abafa o telhado. */
  function ouvirChuva(o) {
    var p = Jogador.pos, carro = typeof Veiculos !== 'undefined' ? Veiculos.abrigo : 0; o.fora = 1; o.telha = o.lata = 0; o.grave = 1;
    if (typeof Tunel !== 'undefined' && Tunel.coberto(p.x, p.y + 1, p.z)) { o.fora = 0.3 * (1 - limitar(Tunel.dentro(p.x, p.z), 0, 1)); return; }   // na galeria só chega o que entra pela boca
    if (E.dentro > 0.5) {
      var c = C.casa, A = c && Construcoes.dentro(p.x, p.y + 1, p.z) ? c.A : null, acima = A ? Math.max(0, A.plantas.length - 1 - Math.floor((p.y - Construcoes.piso(c) + 0.3) / (3 * (A.pe || 1)))) : 0, k = Math.pow(0.42, acima);
      o.fora = 0.3; if (A && A.chapa) { o.lata = k * 0.9; o.grave = 0.74; } else o.telha = k; return;
    }
    if (carro) { o.fora = 1 - 0.72 * carro; o.lata = carro; }
  }
  function soar(dt) {
    E.somEm -= dt;
    if (E.somEm > 0) return;
    if (E.chuva > 0.03) {
      TOM.tom = 0.94 + Math.random() * 0.12; E.somEm = 2.3; ouvirChuva(COBRE); var q = 0.35 + 0.8 * E.chuva;
      Som.tocar('chuva', (0.35 + 0.75 * E.chuva) * COBRE.fora, undefined, undefined, TOM); if (COBRE.telha > 0.02) Som.tocar('chuva-telhado', q * COBRE.telha, undefined, undefined, TOM);
      if (COBRE.lata > 0.02) { TOM.tom *= COBRE.grave; Som.tocar('chuva-lata', q * COBRE.lata, undefined, undefined, TOM); }
    } else if (E.estado === 'aviso') { E.somEm = 5 + Math.random() * 5; Som.tocar('vento-chuva', 0.4 + 0.6 * E.fechado); } else E.somEm = 0.5;
  }

  // ── o passo ────────────────────────────────────────────────────────────────────────────────
  function avisar(hora, dia) {
    var f = faseEm(hora), meia = Math.floor(hora * 2);
    if (E.anunciar || meia !== E.horaDita || f !== E.faseDita) { E.horaDita = meia; E.faseDita = E.fase = f; Eventos.emitir('tempo', hora, dia, 0, f); }
    if (E.anunciar || E.estado !== E.estadoDito || Math.abs(E.chuva - E.chuvaDita) >= 0.1 || (E.chuva === 0) !== (E.chuvaDita === 0)) {
      var antes = E.estadoDito; E.estadoDito = E.estado; E.chuvaDita = E.chuva; Eventos.emitir('chuva', E.chuva, 0, 0, E.estado);
      if (!E.anunciar && antes !== E.estado && E.preso < 0) { if (E.estado === 'aviso') Hud.aviso(t(E.forteVem ? 'tempestadeVem' : 'chuvaVem'), 5); else if (E.estado === 'limpo' && antes !== 'aviso') Hud.aviso(t('chuvaFoi'), 3); }
    }
    E.anunciar = false;
  }
  function andar(dt) {
    var r = Jogo.relogio, p = Jogador.pos;
    if (E.preso >= 0) r.hora = E.preso; else {
      r.hora += dt * HORAS_POR_SEGUNDO;
      if (r.hora >= 24) { r.hora -= 24; r.dia++; }
      if (r.hora >= AMANHECE_REGRA && r.hora < AMANHECE_REGRA + 0.2 && E.avisouDia !== r.dia) { E.avisouDia = r.dia; if (r.dia > 1) Hud.aviso(tn('amanheceu', r.dia), 4); }
    }
    E.lento -= dt;
    if (E.lento <= 0) { // quatro vezes por segundo: a hora anda 15 segundos de jogo nesse tempo
      E.lento = 0.25; E.sujo = true;
      tempoEm(r.dia * 24 + r.hora, r.dia);
      E.escuro = escuroEm(r.hora); E.fase = faseEm(r.hora);
      E.debaixo = Construcoes.dentro(p.x, p.y + 1, p.z) || (typeof Estruturas !== 'undefined' && Estruturas.coberto(p.x, p.y + 1, p.z));
      E.breu = E.debaixo && Construcoes.escuridao ? Construcoes.escuridao(p.x, p.y + 1, p.z) : 0;   // galpão às escuras: a lanterna acende de dia
      if (typeof Tunel !== 'undefined' && Tunel.coberto(p.x, p.y + 1, p.z)) { E.debaixo = true; E.breu = Tunel.dentro(p.x, p.z); }
      E.temLanterna = E.lanternaTeste !== undefined ? E.lanternaTeste : typeof Inventario !== 'undefined' && Inventario.conta('lanterna') > 0;
      E.exposto = E.chuva > 0.05 && !E.debaixo && !(typeof Veiculos !== 'undefined' && Veiculos.abrigo) && !(typeof Inventario !== 'undefined' && Inventario.vestido('capa-de-chuva'));
      if (E.chuva > 0) { if (!(typeof Veiculos !== 'undefined' && Veiculos.abrigo)) casaPerto(p.x, p.z); latasPerto(p.x, p.z); }
      avisar(r.hora, r.dia);
    }
    var m = E.chuva > 0 ? 1 : 0, casa = E.debaixo ? 1 : 0;
    E.molhado = E.preso >= 0 ? (E.chuva > 0 ? 1 : 0) : limitar(E.molhado + (m ? dt / 25 * (0.4 + E.chuva) : -dt / 120), 0, 1);
    if (E.dentro !== casa) { E.dentro += limitar(casa - E.dentro, -dt * 2.2, dt * 2.2); E.sujo = true; }
    acender(dt); andarRaio(dt); soar(dt);
  }
  var ultimoDesenho = 0;
  function aoDesenhar(camera) {
    var cam = camera.position, t0 = agora(), dt = Math.min(0.1, (t0 - ultimoDesenho) / 1000); ultimoDesenho = t0;
    if (!L.pronto) montarLuzes();
    if (E.sujo) { E.sujo = false; pintar(Jogo.relogio.hora); }
    var cl = Palco.clima;
    if (cl[1] > 0.004) { var alvo = Mundo.altura(cam.x, cam.z); E.base = E.base === undefined || Math.abs(E.base - alvo) > 12 ? alvo : misturar(E.base, alvo, Math.min(1, dt * 0.8)); cl[2] = E.base; cl[3] = 2.6; }
    andarLuzes(cam, dt); andarLanterna(cam, Jogo.estado === 'jogando' ? dt : 0);
    var chove = E.chuva > 0.01; C.malha.visible = chove;
    if (!chove) return;
    C.t = (t0 / 1000 - 0.02) % 3600;
    var q = Palco.q.nome; C.malha.geometry.setDrawRange(0, RESPINGOS * 6 + (q === 'alta' ? RISCOS : q === 'media' ? 680 : 360) * 3);
    cabineNaChuva(); if (Jogo.estado === 'jogando') respingar(cam, dt);
  }

  // Os materiais de outros arquivos que escrevem cor de tela ou luz própria aprendem aqui a hora e a lanterna.
  // É texto trocado ANTES da primeira compilação; se o trecho mudou lá, o teste do clima avisa.
  var TROCAS = {
    capim: [['  vCor = aCor.rgb * aCor.rgb * luz;', '  luz += luzesDePerto( mundo, vec3( 0.0, 1.0, 0.0 ) ) * ( 1.0 - 0.3 * clima[ 0 ].x ); luz *= 1.0 - 0.2 * clima[ 0 ].x;\n  vCor = aCor.rgb * aCor.rgb * luz;'], ['som.r * 0.92', 'som.r * 0.92 * clima[ 8 ].x'],
      ['uniform sampler2D texSombra;', 'uniform vec4 clima[ 9 ];\nvarying float vAceso;\n' + Palco.LUZES_GLSL.replace(PONTO, FACHO) + '\nuniform sampler2D texSombra;'], ['#include <fog_vertex>', '#include <fog_vertex>\n  vAceso = acesoAqui;'],
      ['#include <fog_pars_fragment>', 'varying float vAceso;\n#include <fog_pars_fragment>', 1], ['#include <fog_fragment>', 'acesoAqui = vAceso;\n#include <fog_fragment>', 1]],
    ar: [['vec3( 0.16, 0.165, 0.16 )', 'vec3( 0.16, 0.165, 0.16 ) * pow( clima[ 1 ].rgb, vec3( 0.4545 ) )', 1], ['vec4( vL * vF.w, vF.w )', 'vec4( vL * pow( clima[ 1 ].rgb, vec3( 0.4545 ) ) * vF.w, vF.w )', 1], ['mix( vec3( 0.075, 0.08, 0.09 ), n, 0.34 )', 'n * 0.62', 1],
      ['vF.w * 0.8, 0.0 )', 'vF.w * 0.8 * min( clima[ 1 ].r, 1.0 ) * ( 1.0 - clima[ 8 ].y ), 0.0 )', 1]],
    'efeitos-particulas': [['gl_FragColor = vec4(vc.rgb,', 'vec3 hora = mix(clima[1].rgb, vec3(1.0), smoothstep(0.75, 1.0, vc.r));\ngl_FragColor = vec4(vc.rgb * hora,', 1], ['varying vec4 vc;', 'uniform vec4 clima[9];\nvarying vec4 vc;', 1]],
  };
  TROCAS.arbusto = TROCAS.capim;
  var faltou = [];
  function ensinar(m) {
    var T = TROCAS[m.name], i; if (!T || m.userData.clima) return;
    m.userData.clima = true;
    if (!m.uniforms.clima) m.uniforms.clima = Palco.uniformes(null).clima;
    for (i = 0; i < T.length; i++) { var onde = T[i][2] ? 'fragmentShader' : 'vertexShader'; if (m[onde].indexOf(T[i][0]) < 0) { faltou.push(m.name + ': ' + T[i][0].slice(0, 40)); continue; } m[onde] = m[onde].replace(T[i][0], T[i][1]); }
  }

  function zerar() {
    E.marcada = null; E.segura = false; E.forcado = -1; E.preso = -1; E.molhado = 0; E.seco = -1; E.planoDia = -1; E.raio = 0; E.raioT = 9; E.trovaoEm = -1; E.proxRaio = 5; E.dentro = 0; E.lanterna = 0; E.sobraPingo = 0; E.avisouDia = -1; acertarJa();
  }
  /** Tudo de acordo com o relógio, já, sem esperar o próximo passo. */
  function acertarJa() { var r = Jogo.relogio; E.lento = 0; E.anunciar = true; E.sujo = true; tempoEm(r.dia * 24 + r.hora, r.dia); E.escuro = escuroEm(r.hora); E.fase = faseEm(r.hora); }
  Sistemas.registrar({
    nome: 'clima', ordem: 53,
    iniciar: function () { E.sobraPingo = 0; ensinarFacho(); malhaDeLuzes(); malhaDaChuva(); Palco.aoDesenhar(aoDesenhar); },
    novaPartida: zerar, atualizar: andar,
    salvar: function () { return { m: Math.round(E.molhado * 100) / 100, s: E.seco, h: E.marcada ? [E.marcada.de, E.marcada.ate, E.marcada.forte ? 1 : 0] : undefined }; },
    carregar: function (d) { E.molhado = d && Number.isFinite(d.m) ? limitar(d.m, 0, 1) : 0; E.seco = d && Number.isFinite(d.s) ? d.s : -1; E.planoDia = -1;
      var h = d && d.h; E.marcada = Array.isArray(h) && h.length === 3 && h.every(Number.isFinite) ? { de: h[0], ate: h[1], forte: !!h[2] } : null; acertarJa(); },
  });
  Palco.antesDeAquecer(function () { Palco.cena.traverse(function (o) { if (o.material && o.material.isShaderMaterial) ensinar(o.material); }); });

  /** Passa `horas` de uma vez (dormir, fabricar). Devolve a hora. */
  function avancar(horas) {
    var r = Jogo.relogio; if (!(horas > 0)) return r.hora;
    r.hora += horas; while (r.hora >= 24) { r.hora -= 24; r.dia++; }
    E.molhado = limitar(E.molhado - horas / 2, 0, 1); acertarJa(); return r.hora;
  }
  /** A chuva de hoje (e a que vinha de ontem) não cai mais: quem morreu acorda no seco (30 §12.1). */
  function secar() { E.marcada = null; E.seco = Jogo.relogio.dia; E.planoDia = -1; E.molhado = 0; acertarJa(); }

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.clima = {
    /** Prende a hora e o tempo: chuva 0..1 (ou true = 0,6, 'tempestade' = 1). fixar(null) solta. */
    fixar: function (hora, chuva) {
      var c = chuva === true ? 0.6 : chuva === 'tempestade' ? 1 : Number.isFinite(chuva) ? limitar(chuva, 0, 1) : 0;
      E.preso = Number.isFinite(hora) ? hora : -1; E.forcado = E.preso < 0 && chuva === undefined ? -1 : c; if (E.preso >= 0) Jogo.relogio.hora = hora; E.molhado = c > 0 ? 1 : 0; E.raio = 0; E.raioT = 9; acertarJa(); if (c > 0) casaPerto(Jogador.pos.x, Jogador.pos.z); return E.fase;
    },
    raio: function (dist, instante) { relampejar(dist); E.raioVe = true; if (Number.isFinite(instante)) { E.raio = E.raioForca; E.raioT = 0; E.sujo = true; } return E.trovaoEm; },
    lanterna: function (sim) { E.lanternaTeste = E.temLanterna = sim; }, faltou: function () { return faltou; }, sortear: sortear, avancar: avancar,
    /** Como a chuva se ouve daqui e onde ela não cai: [fora, telha, lata], a caixa e quantas latarias por perto. */
    ouvir: function () { ouvirChuva(COBRE); return { som: [COBRE.fora, COBRE.telha, COBRE.lata], grave: COBRE.grave, caixa: Array.from(C.u.casa.value), latas: LATAS.length, exposto: E.exposto }; },
    estado: function () { return { hora: Jogo.relogio.hora, dia: Jogo.relogio.dia, fase: E.fase, chuva: E.chuva, estado: E.estado, falta: E.falta, fechado: E.fechado, molhado: E.molhado, escuro: E.escuro, dentro: E.dentro, exposto: E.exposto, lanterna: E.lanterna, luzes: L.lista.concat(L.donas.filter(Boolean)).map(function (l) { return [l.tipo, Math.round(l.x), Math.round(l.y * 10) / 10, Math.round(l.z), l.agora]; }), triLuzes: L.malha.geometry.drawRange.count / 3, vagas: [L.vaga[0].i, L.vaga[1].i], triChuva: C.malha.geometry.drawRange.count / 3, visiveis: [L.malha.visible, C.malha.visible] }; },
    listas: function () { return { clima: Array.from(Palco.clima), nevoa: Array.from(Palco.nevoa), ceu: Array.from(Palco.ceuDados.value) }; },
  };
  return {
    get hora() { return Jogo.relogio.hora; }, get dia() { return Jogo.relogio.dia; }, get fase() { return E.fase; }, get noite() { var h = Jogo.relogio.hora; return h >= ANOITECE_REGRA || h < AMANHECE_REGRA; },
    get chuva() { return E.chuva; }, get estado() { return E.estado; }, get faltaChuva() { return E.falta; }, get molhado() { return E.molhado; }, get escuro() { return Math.min(1, E.escuro + E.fechado * 0.25 * (1 - E.escuro)); },
    get exposto() { return E.exposto; }, get lanterna() { return E.lanterna > 0.5 && E.temLanterna ? 1 : 0; },
    marcar: function (horas, dura, forte) { var a = Jogo.relogio.dia * 24 + Jogo.relogio.hora + horas; E.marcada = { de: a, ate: a + dura, forte: !!forte }; },
    /** { de, ate } em horas desde o começo da partida, ou null: morrer seca o céu (`secar`) e apaga a marca. */
    get marcada() { return E.marcada; },
    segurar: function (sim) { if (E.segura !== !!sim) { E.segura = !!sim; E.planoDia = -1; } },
    avancar: avancar, secar: secar, porLuz: porLuz, tirarLuz: tirarLuz, luzJa: luzJa,
  };
})();
