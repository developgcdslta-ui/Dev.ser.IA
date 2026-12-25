// Poses: como o corpo se mexe. `Malhas.pose` devolve os ângulos de cada parte para um tipo e uma fase;
// passadas pela distância, golpes, quedas, jeitos de ficar parado e a montagem das matrizes. A forma do
// corpo é de 33-malhas-personagem.js e 38-malhas-afogado.js; quem desenha é 41-bonecos.js.
(function () {
  var BONECO = Malhas.BONECO;

  // ── poses ────────────────────────────────────────────────────────────────────────────────
  // `fase` vai de 0 a 1 (um ciclo de passada, um golpe inteiro, ou do em pé ao chão). Não aloca.
  // Ângulos em radianos. Sem sufixo = rotation.x da parte: num membro pendurado, NEGATIVO leva para
  // a frente; no tronco e na cabeça, positivo inclina para a frente. O cotovelo dobra com antebraço
  // NEGATIVO e o joelho com canela POSITIVA. `z` e `y` no nome = os outros eixos. `altura` e `ladoZ`
  // levam o quadril (para cima e para a frente) e `lado` o balança; as pernas são resolvidas para a
  // sola continuar onde pisou. `pernaY` vira o quadril com as pernas, `pernaP` vira só o plano da
  // passada e `canelaY` desvira o pé (andar de lado). `canelaEp`/`canelaDp` dobram o tornozelo (o pé é
  // articulado no vertex shader dos Bonecos, sem uma parte a mais; positivo = ponta para baixo). `tombo` inclina o corpo inteiro pelos pés (chão
  // em ladeira). `punho*` gira a arma na mão. Quem mistura só o tronco deixa de fora perna*, canela*,
  // altura, lado*, tombo e chao.
  var CAMPOS = ['cabeca', 'cabecaY', 'cabecaZ', 'tronco', 'troncoY', 'troncoZ', 'bracoE', 'bracoEy', 'bracoEz', 'bracoD', 'bracoDy', 'bracoDz', 'antebracoE', 'antebracoD',
    'pernaE', 'pernaEz', 'pernaD', 'pernaDz', 'canelaE', 'canelaD', 'canelaEp', 'canelaDp', 'altura', 'lado', 'ladoZ', 'pernaY', 'pernaP', 'canelaY', 'tombo', 'chao', 'punhoX', 'punhoY', 'punhoZ'];
  var DE_PERNA = ['pernaE', 'pernaEz', 'pernaD', 'pernaDz', 'canelaE', 'canelaD', 'canelaEp', 'canelaDp', 'altura', 'lado', 'ladoZ', 'pernaY', 'pernaP', 'canelaY'];
  var DP = Math.PI * 2, L1 = BONECO.perna, TORNOZELO = BONECO.tornozelo, L2 = BONECO.canela - TORNOZELO, CALCANHAR = 0.075, PONTA = 0.15;  // do tornozelo ao calcanhar e à ponta do pé
  // Curva por pontos [t, v, t, v...], suave entre eles.
  function curva(L, t) {
    var n = L.length;
    if (t <= L[0]) return L[1];
    for (var i = 2; i < n; i += 2) if (t < L[i]) { var u = (t - L[i - 2]) / (L[i] - L[i - 2]); u = u * u * (3 - 2 * u); return L[i - 1] + (L[i + 1] - L[i - 1]) * u; }
    return L[n - 1];
  }
  function positivo(v) { return v > 0 ? v : 0; }
  function mescla(a, b, k) { return a + (b - a) * k; }
  function prender(v, a, b) { return v < a ? a : v > b ? b : v; }
  // Quanto a perna alcança para baixo do quadril, contando calcanhar e ponta do pé dobrado em `pe`.
  function alcance(coxa, joelho, pe, vira) {
    var b = coxa + joelho, t = b + pe, s = Math.sin(t) * (vira || 1);
    return L1 * Math.cos(coxa) + L2 * Math.cos(b) + TORNOZELO * Math.cos(t) + Math.max(-CALCANHAR * s, PONTA * s);
  }
  /** Pés chatos no chão (o quanto o tornozelo deixa; `comPe` = o pé já está dobrado) e o quadril na altura em que o mais baixo encosta. */
  function assentar(s, comPe) {
    if (!comPe) {
      s.canelaEp = prender(-s.pernaE - s.canelaE, PE_MIN, PE_MAX); s.canelaDp = prender(-s.pernaD - s.canelaD, PE_MIN, PE_MAX);
    }
    s.altura = Math.max(alcance(s.pernaE, s.canelaE, s.canelaEp), alcance(s.pernaD, s.canelaD, s.canelaDp)) - BONECO.quadril;
  }

  // ── a perna que pisa ─────────────────────────────────────────────────────────────────────
  // Coxa e joelho que levam o tornozelo a `y` abaixo e `z` à frente do quadril.
  var _d = { coxa: 0, joelho: 0, pe: 0 }, PE_MIN = -0.62, PE_MAX = 0.85, MAIOR = (L1 + L2) * 0.9995;
  function dobrar(y, z) {
    var d2 = y * y + z * z, g = Math.atan2(z, y);
    if (d2 > MAIOR * MAIOR) d2 = MAIOR * MAIOR; else if (d2 < 0.03) d2 = 0.03;
    var d = Math.sqrt(d2), A = Math.acos(prender((L1 * L1 + d2 - L2 * L2) / (2 * L1 * d), -1, 1)), B = Math.acos(prender((L2 * L2 + d2 - L1 * L1) / (2 * L2 * d), -1, 1));
    _d.coxa = -(g + A); _d.joelho = A + B;
  }
  // Pé pisado em `z` (o tornozelo, com o pé chato) e virado `t`: para a frente apoia o calcanhar, para trás a ponta.
  function pisar(H, z, t, vira) {
    var c = Math.cos(t), s = Math.sin(t), p = t < 0 ? CALCANHAR * vira : -PONTA * vira;
    dobrar(H - TORNOZELO * c + p * s, z - p + TORNOZELO * s + p * c);
    _d.pe = t - _d.coxa - _d.joelho;
  }
  /** As duas pernas de uma pose parada: quadril a H do chão, cada pé no seu lugar (para a frente do quadril). */
  function plantar(s, H, zE, zD) {
    for (var k = 0; k < 2; k++) {
      var z = k ? zD : zE, t = 0, n = 0, q;
      pisar(H, z, 0, 1);
      // o tornozelo não dobra tanto: o calcanhar ou a ponta sai do chão
      while ((_d.pe < PE_MIN - 0.01 || _d.pe > PE_MAX + 0.01) && n++ < 5) { q = _d.coxa + _d.joelho; t = q + prender(_d.pe, PE_MIN, PE_MAX); pisar(H, z, t, 1); }
      q = prender(_d.pe, PE_MIN, PE_MAX);
      if (k) { s.pernaD = _d.coxa; s.canelaD = _d.joelho; s.canelaDp = q; } else { s.pernaE = _d.coxa; s.canelaE = _d.joelho; s.canelaEp = q; }
    }
    s.altura = H - BONECO.quadril;
  }
  /** Abaixa o quadril `d` metros sem tirar os pés do lugar (pouso, tiro na perna). */
  function abaixar(s, d) {
    if (d < 0.001) return;
    for (var k = 0; k < 2; k++) {
      var c = k ? s.pernaD : s.pernaE, b = c + (k ? s.canelaD : s.canelaE), t = b + (k ? s.canelaDp : s.canelaEp);
      dobrar(Math.max(0.1, L1 * Math.cos(c) + L2 * Math.cos(b) - d), -L1 * Math.sin(c) - L2 * Math.sin(b));
      t = prender(t - _d.coxa - _d.joelho, PE_MIN, PE_MAX);
      if (k) { s.pernaD = _d.coxa; s.canelaD = _d.joelho; s.canelaDp = t; } else { s.pernaE = _d.coxa; s.canelaE = _d.joelho; s.canelaEp = t; }
    }
    s.altura = Math.max(s.altura - d, alcance(s.pernaE, s.canelaE, s.canelaEp) - BONECO.quadril, alcance(s.pernaD, s.canelaD, s.canelaDp) - BONECO.quadril);
  }

  // ── passadas ─────────────────────────────────────────────────────────────────────────────
  // Uma passada = quanto tempo cada pé fica no chão (D, do ciclo), onde ele pousa (`frente`, a parte do
  // alcance), quanto o quadril sobe (Ha, mais alto em Hf) e quanto o joelho dobra e sobe no ar. O resto sai da conta:
  // no chão o pé recua exatamente o que o corpo anda, seja qual for o tamanho do ciclo, e rola do calcanhar
  // para a ponta. O pé D pousa na fase 0,25 e o E em 0,25 + `meio`.
  var ANDA = { D: 0.4, frente: 0.45, Ha: 0.012, Hf: 0.25, dobra: 0.75, teto: 0.846, meio: 0.5, puxa: 1, bate: -0.34, larga: 0.75, sobe: 0.06 };
  var CORRE = { D: 0.225, frente: 0.44, Ha: 0.02, Hf: 0.362, dobra: 1.2, teto: 0.83, meio: 0.5, puxa: 1, bate: -0.16, larga: 0.85, sobe: 0.72 };
  var AGACHA = { D: 0.6, frente: 0.72, Ha: 0.01, Hf: 0.3, dobra: 0.3, teto: 0.66, meio: 0.5, puxa: 1, bate: -0.12, larga: 0.55, sobe: 0.03 };
  var ARRASTA = { D: 0.6, frente: 0.5, Ha: 0.018, Hf: 0.3, dobra: 0.4, teto: 0.825, meio: 0.54, puxa: 0.1, bate: -0.12, larga: 0.5, sobe: 0.03 };   // a perna D quase não levanta
  var PERSEGUE = { D: 0.47, frente: 0.48, Ha: 0.02, Hf: 0.25, dobra: 0.85, teto: 0.81, meio: 0.47, puxa: 0.6, bate: -0.25, larga: 0.7, sobe: 0.03 };
  var MANCA = { D: 0.6, frente: 0.46, Ha: 0.028, Hf: 0.3, dobra: 0.5, teto: 0.82, meio: 0.4, puxa: 0.3, bate: -0.15, larga: 0.5, sobe: 0.03 };
  // Afogados, cada tipo com as suas pernas: o corredor pisca passos curtos, o inchado ginga com os pés abertos,
  // a sirene desliza quase sem dobrar o joelho e o blindado não tira os pés do chão.
  var LIGEIRO = { D: 0.52, frente: 0.5, Ha: 0.014, Hf: 0.27, dobra: 0.7, teto: 0.79, meio: 0.47, puxa: 0.9, bate: -0.06, larga: 0.65, sobe: 0.1 };
  var DISPARA = { D: 0.23, frente: 0.4, Ha: 0.03, Hf: 0.35, dobra: 1.3, teto: 0.79, meio: 0.46, puxa: 0.85, bate: -0.08, larga: 0.95, sobe: 0.8 };
  var GINGA = { D: 0.66, frente: 0.52, Ha: 0.012, Hf: 0.33, dobra: 0.32, teto: 0.825, meio: 0.5, puxa: 0.9, bate: -0.05, larga: 0.3, sobe: 0.04 };
  var DESLIZA = { D: 0.62, frente: 0.5, Ha: 0.003, Hf: 0.3, dobra: 0.42, teto: 0.842, meio: 0.5, puxa: 1, bate: -0.12, larga: 0.5, sobe: 0.01 };
  var DESLIZA2 = { D: 0.44, frente: 0.5, Ha: 0.006, Hf: 0.28, dobra: 0.55, teto: 0.825, meio: 0.5, puxa: 1, bate: -0.12, larga: 0.7, sobe: 0.03 };
  var CHUMBO = { D: 0.68, frente: 0.52, Ha: 0.03, Hf: 0.36, dobra: 0.14, teto: 0.81, meio: 0.52, puxa: 0.15, bate: -0.03, larga: 0.36, sobe: 0.01 };
  var CHUMBO2 = { D: 0.5, frente: 0.5, Ha: 0.034, Hf: 0.3, dobra: 0.55, teto: 0.8, meio: 0.48, puxa: 0.4, bate: -0.08, larga: 0.6, sobe: 0.02 };
  var P = { D: 0, a: 0, Ha: 0, Hf: 0, H: 0, dobra: 0, meio: 0, puxa: 1, ciclo: 1, vira: 1, bate: 0, larga: 0, sobe: 0 };  // a passada de agora, já com o ciclo
  function quadrilEm(u) { return P.H + P.Ha * Math.cos(4 * Math.PI * (u - P.Hf)); }
  // Altura do quadril em que a perna ainda alcança o pé pisado em `z` e virado `t`.
  function tetoEm(z, t) {
    var c = Math.cos(t), s = Math.sin(t), p = t < 0 ? CALCANHAR * P.vira : -PONTA * P.vira, x = z - p + TORNOZELO * s + p * c;
    return TORNOZELO * c - p * s + Math.sqrt(Math.max(0.02, MAIOR * MAIOR - x * x));
  }
  /** Prepara `P`: a mistura `k` de duas passadas num ciclo de `ciclo` metros. */
  function armar(A, B, k, ciclo, vira, extra) {
    var q;
    // andando, passo curto = pé mais tempo no chão e quadril que sobe no meio dele
    var lento = A === ANDA ? (1 - k) * prender((2.26 - ciclo) / 1.1, 0, 1) : 0;
    P.ciclo = ciclo; P.vira = vira; P.D = mescla(A.D, B.D, k) + 0.2 * lento; P.Ha = mescla(A.Ha, B.Ha, k) + 0.01 * lento;
    P.Hf = mescla(A.Hf, B.Hf, k) + 0.05 * lento; P.dobra = mescla(A.dobra, B.dobra, k) - 0.2 * lento; P.meio = mescla(A.meio, B.meio, k); P.puxa = mescla(A.puxa, B.puxa, k);
    P.bate = mescla(A.bate, B.bate, k); P.larga = mescla(A.larga, B.larga, k) - 0.15 * lento; P.sobe = mescla(A.sobe, B.sobe, k);
    if (extra) {   // mancar da perna D: passo curto nela e o pé que mal sai do chão; água funda: o joelho sobe para vencer o peso
      q = extra.manca || 0; P.meio -= 0.09 * q; P.puxa = mescla(P.puxa, 0.35, q); P.Ha += 0.012 * q;
      q = extra.agua || 0; P.dobra += 0.35 * q; P.sobe += 0.3 * q; P.D += 0.08 * q;
    }
    P.a = P.D * ciclo * mescla(A.frente, B.frente, k);
    P.H = 9; P.H = Math.min(mescla(A.teto, B.teto, k), tetoEm(P.a, P.bate) - 0.004 - P.Ha * Math.cos(4 * Math.PI * P.Hf), tetoEm(P.a - P.D * ciclo, P.larga) - 0.004 - P.Ha * Math.cos(4 * Math.PI * (P.D - P.Hf)));
  }
  // Com o pé no chão, `w` = 0..1 do apoio: chega de calcanhar, fica chato e sai pela ponta.
  function noChao(u) {
    var w = u / P.D, t = w < 0.18 ? P.bate * (1 - w / 0.18) * (1 - w / 0.18) : w > 0.5 ? P.larga * (w - 0.5) * (w - 0.5) * 4 : 0;
    pisar(quadrilEm(u), P.a - P.ciclo * u, t, P.vira);
  }
  /** Uma perna em `u` (0 = o pé pousa): enche `_d`. `levanta` 0..1 = quanto tira o pé do chão. */
  function pernaEm(u, levanta) {
    u -= Math.floor(u);
    if (u <= P.D) { noChao(u); return; }
    // no ar: sai com a velocidade de quem largou o chão e chega com a de quem vai pousar
    var h = 0.015, T = 1 - P.D, w = (u - P.D) / T, w2 = w * w, w3 = w2 * w, c0, j0, p0, vc0, vj0, c1, j1, p1, vc1, vj1;
    noChao(P.D - h); vc0 = _d.coxa; vj0 = _d.joelho; noChao(P.D); c0 = _d.coxa; j0 = _d.joelho; p0 = _d.pe; vc0 = prender((c0 - vc0) / h * T, -3, 3); vj0 = prender((j0 - vj0) / h * T, 0, 4);
    noChao(h); vc1 = _d.coxa; vj1 = _d.joelho; noChao(0); c1 = _d.coxa; j1 = _d.joelho; p1 = _d.pe; vc1 = prender((vc1 - c1) / h * T, -3, 3); vj1 = prender((vj1 - j1) / h * T, -2, 2);
    var a = 2 * w3 - 3 * w2 + 1, b = w3 - 2 * w2 + w, e = 3 * w2 - 2 * w3, g = w3 - w2, s = Math.pow(w, 1.35) * (1 - w) * (1 - w) * 6.1;  // o joelho dobra cedo e chega esticando
    _d.coxa = a * c0 + b * vc0 + e * c1 + g * vc1 - 0.1 * levanta * P.dobra * s - P.sobe * 6.75 * w2 * (1 - w);
    _d.joelho = Math.max(0.03, a * j0 + b * vj0 + e * j1 + g * vj1 + P.dobra * levanta * s + P.sobe * 6 * w2 * (1 - w));
    _d.pe = mescla(p0, p1, prender(w * 1.6, 0, 1));
    // a sola não entra no chão: quem quase não levanta o pé, arrasta
    var H = quadrilEm(u) - 0.025 * levanta * Math.min(1, w * 6, (1 - w) * 6), falta = alcance(_d.coxa, _d.joelho, _d.pe, P.vira) - H;
    if (falta > 0) {
      var q = _d.coxa + _d.joelho, t = q + _d.pe;
      dobrar(L1 * Math.cos(_d.coxa) + L2 * Math.cos(q) - falta, -L1 * Math.sin(_d.coxa) - L2 * Math.sin(q));
      _d.pe = t - _d.coxa - _d.joelho;
    }
  }
  // Tabelas das passadas de ciclo fixo (Afogados): 64 fases × [coxa, joelho e pé E, coxa, joelho e pé D, quadril].
  var N_TAB = 64;
  function tabelar(A, ciclo) {
    var L = new Float32Array((N_TAB + 1) * 7), i, f, o;
    armar(A, A, 0, ciclo, 1);
    for (i = 0; i <= N_TAB; i++) {
      f = i / N_TAB; o = i * 7;
      pernaEm(f - 0.25 - P.meio, 1); L[o] = _d.coxa; L[o + 1] = _d.joelho; L[o + 2] = _d.pe;
      pernaEm(f - 0.25, P.puxa); L[o + 3] = _d.coxa; L[o + 4] = _d.joelho; L[o + 5] = _d.pe; L[o + 6] = quadrilEm(f - 0.25) - BONECO.quadril;
    }
    L.ciclo = ciclo; L.D = A.D; L.meio = A.meio;
    return L;
  }
  var TABELAS = [{}, {}, {}, {}, {}];
  // ciclo (m) de cada passada de tamanho fixo
  var CICLOS = { arrastando: 1.02, perseguindo: 1.9, ferido: 1.25, mancando: 1.33, correndo: 3.5 }, PASSADAS = { arrastando: ARRASTA, perseguindo: PERSEGUE, ferido: MANCA, mancando: MANCA };
  // O jeito de cada tipo de Afogado (`M.jeito`): 0 andarilho, 1 corredor, 2 inchado, 3 sirene, 4 blindado. O que falta é do andarilho.
  var JEITOS = [{},
    { arrastando: [LIGEIRO, 0.92], correndo: [DISPARA, 3.3] },
    { arrastando: [GINGA, 0.6], perseguindo: [GINGA, 0.98], mancando: [GINGA, 0.8] },
    { arrastando: [DESLIZA, 0.98], perseguindo: [DESLIZA2, 2.15] },
    { arrastando: [CHUMBO, 0.84], perseguindo: [CHUMBO2, 1.75], mancando: [CHUMBO2, 1.3] }];
  function passadaDe(tipo, j) { var J = j && JEITOS[j][tipo]; return J ? J[0] : PASSADAS[tipo]; }
  /** Metros por ciclo de uma passada de tamanho fixo, no jeito `j`. */
  function cicloDe(tipo, j) { var J = j && JEITOS[j][tipo]; return J ? J[1] : CICLOS[tipo]; }
  function daTabela(s, tipo, fase, j) {
    var T = TABELAS[j], L = T[tipo] || (T[tipo] = tabelar(passadaDe(tipo, j), cicloDe(tipo, j))), x = (fase - Math.floor(fase)) * N_TAB, i = Math.min(N_TAB - 1, Math.floor(x)), k = x - i, o = i * 7;
    s.pernaE = mescla(L[o], L[o + 7], k); s.canelaE = mescla(L[o + 1], L[o + 8], k); s.canelaEp = mescla(L[o + 2], L[o + 9], k);
    s.pernaD = mescla(L[o + 3], L[o + 10], k); s.canelaD = mescla(L[o + 4], L[o + 11], k); s.canelaDp = mescla(L[o + 5], L[o + 12], k); s.altura = mescla(L[o + 6], L[o + 13], k);
  }
  /**
   * Passada do sobrevivente: `M` = { passo: metros por ciclo, corrida: 0 andando .. 1 correndo, giro: para que
   * lado anda em relação ao corpo (-π/2..π/2; de costas a FASE anda para trás) }. Sem M, a passada padrão.
   */
  function passada(s, fase, A, B, k, M, padrao) {
    var giro = M ? M.giro || 0 : 0, sobra = 0;
    if (giro) { // o quadril vira até 46°; o resto do rumo é só o plano da perna, com o pé torcido de volta
      s.pernaY = Math.max(-0.8, Math.min(0.8, giro)); sobra = giro - s.pernaY; s.pernaP = sobra; s.canelaY = -sobra; s.troncoY += s.pernaY * 0.16;
    }
    armar(A, B, k, M && M.passo > 0 ? M.passo : padrao, sobra ? Math.cos(sobra) : 1, M);
    pernaEm(fase - 0.25 - P.meio, 1); s.pernaE = _d.coxa; s.canelaE = _d.joelho; s.canelaEp = _d.pe;
    pernaEm(fase - 0.25, P.puxa); s.pernaD = _d.coxa; s.canelaD = _d.joelho; s.canelaDp = _d.pe;
    ultimoD = P.D; ultimoMeio = P.meio;
    s.altura = quadrilEm(fase - 0.25) - BONECO.quadril;
  }
  /** Ciclo (metros por duas passadas) natural para a velocidade: passo curto devagar, longo depressa. */
  function ciclo(vel, corrida) { return mescla(0.98 + 0.4 * vel, 1.62 + 0.335 * vel, corrida || 0); }
  /** Quando os pés pousam, na fase 0..1, indo para a frente e para trás: [D, E, D de costas, E de costas]. */
  var POUSA = new Float32Array(4), ultimoD = 0.5, ultimoMeio = 0.5;
  function pousos(tipo, j) {
    var A = passadaDe(tipo, j || 0), D = A ? A.D : ultimoD, m = A ? A.meio : ultimoMeio;
    POUSA[0] = 0.25; POUSA[1] = (0.25 + m) % 1; POUSA[2] = 0.25 + D; POUSA[3] = (0.25 + D + m) % 1;
    return POUSA;
  }

  // Curvas dos golpes (fase 0..1): preparar, bater, voltar.
  var GOLPE_BRACO = [0, -0.5, 0.32, -2.75, 0.5, -0.75, 0.62, -0.35, 1, -0.5], GOLPE_COTOVELO = [0, -1.1, 0.32, -1.5, 0.48, -0.15, 0.65, -0.25, 1, -1.1];
  var GOLPE_GIRO = [0, 0, 0.32, -0.45, 0.52, 0.5, 1, 0], GOLPE_TRONCO = [0, 0.06, 0.32, -0.12, 0.52, 0.38, 0.7, 0.3, 1, 0.06], GOLPE_ABRE = [0, -0.1, 0.32, -0.4, 0.5, 0.35, 1, -0.1];
  var BOTE = [0, 0, 0.3, 0.35, 0.5, 1, 0.68, 0.9, 1, 0];
  // arremesso por cima do ombro: 0,4 = braço atrás da cabeça (fica ali enquanto se mira), 0,55 = soltou
  var LANCA_BRACO = [0, -0.5, 0.4, -2.55, 0.55, -2.0, 0.7, -0.55, 1, -0.4], LANCA_COTOVELO = [0, -0.9, 0.4, -1.95, 0.55, -0.3, 0.7, -0.2, 1, -0.8], LANCA_ABRE = [0, -0.1, 0.4, -0.55, 0.56, 0.1, 0.74, 0.35, 1, -0.1];
  var LANCA_GIRO = [0, 0, 0.4, -0.62, 0.58, 0.45, 1, 0], LANCA_TRONCO = [0, 0.05, 0.4, -0.2, 0.58, 0.34, 0.75, 0.28, 1, 0.05], LANCA_OUTRO = [0, -0.45, 0.4, -1.15, 0.58, 0.15, 0.75, 0.2, 1, -0.45], LANCA_PASSO = [0, 0, 0.4, 0.12, 0.57, 1, 0.72, 0.9, 1, 0];
  // Quedas: fase 0..1 até o tronco bater no chão (depois de 1, o quique), com o quadril, os pés e o tronco
  // cada um no seu tempo: os joelhos cedem, o quadril desce, o tronco vem por último.
  var QUEDA_COSTAS = { H: [0, 0.83, 0.34, 0.5, 0.78, 0.13, 1, 0.115], Z: [0, 0, 0.34, -0.13, 0.78, -0.43, 1, -0.5], E: [0, 0.06, 0.34, 0.07, 0.78, 0.2, 1, 0.3], D: [0, -0.06, 0.34, -0.02, 0.78, 0.06, 1, 0.14] };
  var QUEDA_BRUCOS = { H: [0, 0.83, 0.38, 0.52, 0.62, 0.47, 1, 0.15], Z: [0, 0, 0.38, 0.4, 0.62, 0.5, 1, 0.66], E: [0, 0.05, 0.38, -0.14, 0.7, -0.2, 1, -0.34], D: [0, -0.05, 0.38, -0.2, 0.7, -0.2, 1, -0.28] };
  // Levantar: senta (0..0,36), firma um joelho (0,68), fica de pé (1).
  var SOBE_COSTAS = { H: [0, 0.115, 0.36, 0.14, 0.52, 0.3, 0.7, 0.5, 1, 0.83], Z: [0, -0.5, 0.36, -0.42, 0.7, -0.1, 1, 0], E: [0, 0.3, 0.36, 0.12, 1, 0.06], D: [0, 0.14, 0.26, 0.06, 0.7, -0.43, 0.8, -0.4, 1, -0.06], T: [0, -1.5, 0.36, 0.32, 0.6, 0.85, 0.8, 0.6, 1, 0.2] };
  var SOBE_BRUCOS = { H: [0, 0.15, 0.36, 0.44, 0.68, 0.5, 1, 0.83], Z: [0, 0.66, 0.36, 0.42, 0.68, 0.2, 1, 0], E: [0, -0.34, 0.36, -0.16, 0.62, 0.2, 1, 0.06], D: [0, -0.28, 0.36, -0.2, 1, -0.06], T: [0, 1.5, 0.36, 1.2, 0.68, 0.7, 1, 0.2] };
  var ACABA = [0.35, 0, 1, 1], VARIA = 0, DISPARADA = { passo: 3.3, giro: 0 };       // VARIA 0..1: onde ficam as pernas de quem caiu
  function deitar(s, C, f) {
    s.ladoZ = curva(C.Z, f);
    var H = curva(C.H, f), c, b, k;
    k = VARIA * (C === SOBE_COSTAS || C === SOBE_BRUCOS ? positivo(1 - f * 3) : curva(ACABA, f)); plantar(s, H, curva(C.E, f) - s.ladoZ - 0.34 * k, curva(C.D, f) - s.ladoZ + 0.13 * k);
    // o joelho apoia no chão, não entra nele
    for (k = 0; k < 2; k++) {
      c = k ? s.pernaD : s.pernaE; b = c + (k ? s.canelaD : s.canelaE);
      if (H - L1 * Math.cos(c) > 0.075) continue;
      c = (c < 0 ? -1 : 1) * Math.acos(prender((H - 0.075) / L1, -1, 1)); b = Math.min(b, 1.6);
      if (k) { s.pernaD = c; s.canelaD = b - c; s.canelaDp = prender(2.35 - b, PE_MIN, PE_MAX); } else { s.pernaE = c; s.canelaE = b - c; s.canelaEp = prender(2.35 - b, PE_MIN, PE_MAX); }
    }
  }

  function pose(tipo, fase, saida, mira, M) {
    var s = saida, a = fase * DP, sn = Math.sin(a), cs = Math.cos(a), k, i, f, q, j = M && M.jeito || 0, e = M && M.estica !== undefined ? M.estica : 1;
    for (i = 0; i < CAMPOS.length; i++) s[CAMPOS[i]] = 0;
    s.bracoEz = 0.09; s.bracoDz = -0.09; s.antebracoE = -0.16; s.antebracoD = -0.16; s.pernaEz = 0.035; s.pernaDz = -0.035;
    f = fase < 0 ? 0 : (fase > 1 ? 1 : fase); VARIA = M && M.varia || 0;
    if (tipo === 'andando' || tipo === 'correndo') {     // a mesma passada: k = 0 andando, 1 correndo
      k = tipo === 'correndo' ? 1 : M ? M.corrida || 0 : 0;
      q = M && M.passo > 0 ? Math.min(1, M.passo / 2.2) : 1;  // passo curto, braço curto
      s.bracoE = -sn * mescla(0.44 * q, 0.78, k) - 0.02 * k; s.bracoD = sn * mescla(0.4 * q, 0.64, k) + 0.06 * k;   // o D leva a arma: balança menos e não sobe até o rosto
      s.antebracoE = mescla(-0.3 - 0.24 * q * positivo(sn), -1.35 - 0.25 * sn, k); s.antebracoD = mescla(-0.3 - 0.24 * q * positivo(-sn), -1.22 + 0.12 * sn, k);
      s.bracoEz = 0.1 + 0.04 * k; s.bracoDz = -0.1 - 0.04 * k;
      s.tronco = mescla(0.05 + 0.03 * q, 0.25, k) - mescla(0.014, 0.03, k) * Math.cos(a * 2 + 0.5); s.troncoY = -sn * mescla(0.12 * q, 0.2, k); s.troncoZ = -cs * mescla(0.03, 0.035, k);
      s.cabeca = mescla(-0.03, -0.17, k) + 0.012 * Math.cos(a * 2 + 1.3); s.cabecaY = sn * mescla(0.1 * q, 0.17, k); s.cabecaZ = cs * mescla(0.022, 0.03, k);
      s.lado = cs * mescla(0.026, 0.014, k); s.pernaEz -= s.lado; s.pernaDz -= s.lado;
      passada(s, fase, j ? DISPARA : ANDA, j ? DISPARA : CORRE, k, j ? DISPARADA : M, mescla(2.26, 3.5, k));
      if (j) {                                             // corredor: atirado para a frente, um braço buscando e o outro largado para trás
        s.tronco += 0.34 + 0.05 * Math.sin(a + 0.8); s.cabeca -= 0.34; s.cabecaZ += 0.16 * Math.sin(a - 0.6); s.troncoY *= 1.7; s.troncoZ *= 2.2;
        s.bracoE = mescla(-0.75 - 0.6 * sn, -1.75 - 0.22 * sn, e); s.antebracoE = mescla(-1.15, -0.35, e); s.bracoEz = 0.2 + 0.1 * cs;
        s.bracoD = mescla(0.5 + 0.45 * Math.sin(a - 0.7), -1.6 + 0.25 * sn, e); s.antebracoD = mescla(-0.5 + 0.25 * cs, -0.45, e); s.bracoDz = -0.32 + 0.12 * cs;
      } else if (M && M.manca > 0) {                        // o corpo cai para o lado da perna ruim enquanto ela apoia, e a mão vai à coxa
        q = M.manca; f = fase - 0.25; f -= Math.floor(f); f = f < P.D ? Math.sin(f / P.D * Math.PI) : 0; f *= q;
        s.troncoZ += 0.15 * f; s.tronco += 0.12 * q + 0.1 * f; s.cabecaZ -= 0.1 * f; s.cabeca -= 0.08 * q; s.lado -= 0.02 * f; s.pernaEz += 0.02 * f; s.pernaDz += 0.02 * f;
        s.bracoEz += 0.22 * f; s.bracoE = mescla(s.bracoE, s.bracoE * 0.6 - 0.15, q);
      }
    } else if (tipo === 'agachado') {
      k = sn * 0.01;
      s.pernaEz = 0.14; s.pernaDz = -0.12; s.tronco = 0.5 + k; s.cabeca = -0.42 - k; s.ladoZ = -0.05;
      s.bracoE = -0.78 - sn * 0.02; s.bracoD = -0.62 + sn * 0.02; s.antebracoE = -0.95; s.antebracoD = -1.0;
      plantar(s, 0.655 + 0.004 * sn, 0.34, -0.17);
    } else if (tipo === 'agachado-andando') {
      s.troncoY = -sn * 0.1; s.lado = cs * 0.02; s.pernaEz = 0.1; s.pernaDz = -0.1; s.tronco = 0.52 + 0.02 * Math.cos(a * 2); s.cabeca = -0.43; s.cabecaY = sn * 0.08;
      s.bracoE = -0.75 - sn * 0.15; s.bracoD = -0.6 + sn * 0.15; s.antebracoE = -0.95; s.antebracoD = -1.0;
      passada(s, fase, AGACHA, AGACHA, 0, M, 1.1);
    } else if (tipo === 'pulando') {                     // 0 = saiu do chão, 0,5 = no alto, 1 = vai tocar
      k = Math.sin(f * Math.PI);
      s.pernaE = -0.25 - 0.75 * k; s.canelaE = 0.3 + 1.05 * k; s.pernaD = 0.3 - 0.35 * k; s.canelaD = 0.25 + 0.75 * k;
      s.bracoE = -0.4 - 0.7 * k; s.bracoD = 0.25 - 0.8 * k; s.bracoEz = 0.25 + 0.35 * k; s.bracoDz = -0.25 - 0.35 * k; s.antebracoE = -0.7; s.antebracoD = -0.7;
      s.tronco = 0.12 + 0.16 * k; s.cabeca = -0.1;
    } else if (tipo === 'ferido') {                      // manca da perna direita, mão na barriga
      daTabela(s, tipo, fase);
      s.bracoE = -sn * 0.22 - 0.12; s.antebracoE = -0.45; s.bracoD = -0.28; s.bracoDy = 0.62; s.bracoDz = -0.28; s.antebracoD = -1.55;
      s.tronco = 0.3 + 0.04 * positivo(-cs); s.troncoZ = -0.1 + 0.07 * cs; s.troncoY = 0.08 - sn * 0.06; s.cabeca = -0.1; s.cabecaZ = 0.07; s.lado = 0.018 + cs * 0.02;
    } else if (tipo === 'mirando' || tipo === 'mirando-longa' || tipo === 'mirando-curta') {
      var L = tipo === 'mirando-curta' ? MIRA_CURTA : MIRA_LONGA;
      s.bracoD = L[0]; s.bracoDy = L[1]; s.bracoDz = L[2]; s.antebracoD = L[3]; s.bracoE = L[4]; s.bracoEy = L[5]; s.bracoEz = L[6]; s.antebracoE = L[7];
      s.punhoX = L[8]; s.punhoY = L[9]; s.punhoZ = L[10]; s.troncoY = L[11]; s.cabecaY = -L[11]; s.cabecaZ = L[12]; s.cabeca = L[13];
      s.pernaE = -0.34; s.canelaE = 0.3; s.pernaD = 0.2; s.canelaD = 0.16; s.pernaEz = 0.08; s.pernaDz = -0.12;
      s.tronco = 0.0 + sn * 0.006 + (Number.isFinite(mira) ? mira : 0); assentar(s);
    } else if (tipo === 'golpeando') {
      s.bracoD = curva(GOLPE_BRACO, f); s.antebracoD = curva(GOLPE_COTOVELO, f); s.bracoDz = curva(GOLPE_ABRE, f); s.troncoY = curva(GOLPE_GIRO, f); s.tronco = curva(GOLPE_TRONCO, f);
      s.cabecaY = -s.troncoY * 0.8; s.cabeca = -s.tronco * 0.5; s.antebracoE = -1.15; s.punhoX = 0.25;
      s.bracoE = curva(GOLPE_EQUILIBRA, f); s.bracoEz = 0.2 + 0.25 * positivo(s.troncoY);   // o braço esquerdo sobe no preparo e varre para trás no golpe
      // o quadril avança 25 cm sobre a perna da frente, que dá o passo; a de trás fica
      k = curva(BOTE, f); s.ladoZ = 0.25 * k - 0.04; plantar(s, 0.835 - 0.085 * k, 0.1 + 0.36 * k - s.ladoZ, -0.14 - s.ladoZ);
    } else if (tipo === 'arremessando') {
      s.bracoD = curva(LANCA_BRACO, f); s.antebracoD = curva(LANCA_COTOVELO, f); s.bracoDz = curva(LANCA_ABRE, f); s.troncoY = curva(LANCA_GIRO, f); s.tronco = curva(LANCA_TRONCO, f);
      s.cabecaY = -s.troncoY * 0.85; s.cabeca = -s.tronco * 0.5; s.bracoE = curva(LANCA_OUTRO, f); s.antebracoE = -0.3; s.bracoEz = 0.12;      // a mão esquerda aponta o alvo
      k = curva(LANCA_PASSO, f); s.ladoZ = 0.22 * k - 0.05; plantar(s, 0.835 - 0.07 * k, 0.1 + 0.32 * k - s.ladoZ, -0.16 - s.ladoZ);
    } else if (tipo === 'atacando') {                    // tapa largo com o braço direito
      k = curva(BOTE, f);
      s.bracoD = curva(GOLPE_BRACO, f) * 0.8; s.bracoDz = curva(GOLPE_ABRE, f) - 0.15; s.antebracoD = -0.5 + 0.3 * k; s.bracoE = -0.7 - 0.45 * k; s.antebracoE = -0.6; s.bracoEz = 0.15;
      s.troncoY = curva(GOLPE_GIRO, f); s.tronco = 0.16 + 0.3 * k; s.cabeca = -0.12 * k; s.cabecaY = -s.troncoY * 0.7; s.cabecaZ = 0.12;
      s.pernaE = -0.15 - 0.35 * k; s.canelaE = 0.2 + 0.25 * k; s.pernaD = 0.15 + 0.2 * k; s.canelaD = 0.18; if (j) bater(s, j, k, f); assentar(s);
    } else if (tipo === 'arrastando') {                  // Afogado andando: puxa a perna direita, torto
      daTabela(s, tipo, fase, j);
      if (j) { vagar(s, j, a, sn, cs); return s; }
      s.pernaDz = -0.09;
      s.tronco = 0.24 + 0.05 * Math.cos(a * 2 + 0.6); s.troncoZ = 0.1 - 0.09 * cs; s.troncoY = -0.12 - 0.13 * sn; s.lado = 0.035 * cs; s.pernaEz -= s.lado; s.pernaDz -= s.lado;
      s.cabeca = 0.1 + 0.05 * Math.sin(a * 2); s.cabecaZ = 0.26 + 0.06 * sn; s.cabecaY = 0.12;
      s.bracoE = -0.54 + 0.1 * Math.sin(a + 0.8); s.antebracoE = -0.75 - 0.1 * cs; s.bracoEz = 0.14; s.bracoD = -0.12 + 0.2 * Math.sin(a - 0.5); s.antebracoD = -0.22; s.bracoDz = -0.16;
    } else if (tipo === 'perseguindo' || tipo === 'mancando') { // o mesmo corpo, mais depressa, braços à frente
      daTabela(s, tipo, fase, j);
      if (j > 1) { cacar(s, j, a, sn, cs, e); return s; }
      // de longe os braços vêm largos e baixos; sobem conforme chega perto
      s.tronco = 0.38 + 0.05 * Math.cos(a * 2); s.troncoZ = 0.05 - 0.08 * cs; s.troncoY = -0.16 * sn; s.lado = 0.03 * cs; s.pernaEz -= s.lado; s.pernaDz -= s.lado; s.cabeca = -0.22; s.cabecaZ = 0.18 + 0.05 * sn;
      s.bracoE = mescla(-0.62, -1.42, e) + mescla(0.3, 0.13, e) * Math.sin(a - 0.5); s.antebracoE = mescla(-0.75, -0.35, e); s.bracoEz = 0.1; s.bracoD = mescla(-0.2, -1.2, e) - mescla(0.34, 0.15, e) * Math.sin(a - 0.5); s.antebracoD = mescla(-0.5, -0.55, e); s.bracoDz = -0.14;
      if (tipo === 'mancando') { s.troncoZ += 0.14 * positivo(-cs) + 0.02; s.tronco += 0.12 * positivo(-sn); s.bracoD += 0.5; }
    } else if (tipo === 'agarrando') {                   // bote com os dois braços
      k = curva(BOTE, f);
      s.bracoE = -0.95 - 0.75 * k; s.bracoD = -0.85 - 0.8 * k; s.antebracoE = -0.9 + 0.68 * k; s.antebracoD = -0.8 + 0.6 * k; s.bracoEy = 0.2 - 0.42 * k; s.bracoDy = -0.2 + 0.42 * k; s.bracoEz = 0.28 - 0.2 * k; s.bracoDz = -0.28 + 0.2 * k;
      s.tronco = 0.16 + 0.36 * k; s.cabeca = -0.05 - 0.3 * k; s.cabecaZ = 0.2 - 0.1 * k; s.pernaE = -0.12 - 0.5 * k; s.canelaE = 0.2 + 0.35 * k; s.pernaD = 0.12 + 0.3 * k; s.canelaD = 0.2; if (j) bater(s, j, k, f); assentar(s);
    } else if (tipo === 'caido') {                       // de costas: os joelhos cedem, senta e o tronco bate por último
      deitar(s, QUEDA_COSTAS, f);
      k = f < 0.34 ? 0 : (f - 0.34) / 0.66; q = quique(fase);
      s.tronco = 0.16 - 0.42 * curva([0, 0, 0.34, 1], f) - 1.24 * k * k + q;
      s.cabeca = curva([0, 0.1, 0.34, 0.3, 0.85, 0.62, 1, 0.02], f) - q * 1.5; s.cabecaY = 0.5 * k * k; s.cabecaZ = 0.12;
      s.bracoE = curva([0, -0.3, 0.34, -1.0, 0.8, -1.25, 1, -0.12], f) - q * 3; s.bracoD = curva([0, -0.3, 0.34, -0.8, 0.8, -1.5, 1, -0.06], f) - q * 4;
      s.bracoEz = 0.12 + 0.95 * k * k; s.bracoDz = -0.12 - 0.6 * k * k; s.antebracoE = -0.35 - 0.1 * k; s.antebracoD = -0.45 + 0.25 * k;
      s.pernaEz = 0.035 + 0.16 * k; s.pernaDz = -0.035 - 0.05 * k;
    } else if (tipo === 'caindo') {                      // de bruços: cai de joelhos e depois de cara
      deitar(s, QUEDA_BRUCOS, f);
      k = f < 0.4 ? 0 : (f - 0.4) / 0.6; q = quique(fase);
      s.tronco = 0.16 + 0.24 * curva([0, 0, 0.3, 1, 0.42, 0.6], f) + 1.24 * k * k - q;
      s.cabeca = curva([0, 0.1, 0.4, 0.4, 0.85, -0.3, 1, -0.04], f) + q; s.cabecaY = 0.9 * k * k; s.cabecaZ = 0.12 * (1 - k);
      s.bracoE = curva([0, -0.3, 0.38, -0.2, 0.8, -1.7, 1, -2.35], f); s.bracoD = curva([0, -0.2, 0.38, 0.1, 0.8, -0.9, 1, 0.06], f);
      s.bracoEz = 0.12 + 0.4 * k; s.bracoDz = -0.12 - 0.35 * k; s.antebracoE = -0.4 - 0.25 * k; s.antebracoD = -0.45 + 0.3 * k;
      s.pernaEz = 0.035 + 0.08 * k; s.pernaDz = -0.035 - 0.1 * k;
    } else if (tipo === 'levantando' || tipo === 'levantando-brucos') {
      var S = tipo === 'levantando' ? SOBE_COSTAS : SOBE_BRUCOS, deB = S === SOBE_BRUCOS;
      deitar(s, S, f); s.tronco = curva(S.T, f);
      s.cabeca = deB ? curva([0, -0.04, 0.36, 0.2, 0.7, -0.2, 1, 0.1], f) : curva([0, 0.02, 0.2, 0.5, 0.45, -0.1, 0.7, -0.3, 1, 0.1], f);
      s.cabecaY = curva([0, deB ? 0.9 : 0.5, 0.4, 0, 1, 0], f); s.cabecaZ = 0.15;
      // de costas empurra o chão para trás e apoia a mão no joelho; de bruços empurra o chão para baixo
      s.bracoE = deB ? curva([0, -2.35, 0.2, -1.7, 0.36, -1.35, 0.68, -0.9, 1, -0.3], f) : curva([0, -0.12, 0.2, 0.5, 0.36, 0.25, 0.62, -0.95, 0.8, -0.8, 1, -0.3], f);
      s.bracoD = deB ? curva([0, 0.06, 0.2, -0.9, 0.36, -1.25, 0.68, -0.4, 1, -0.2], f) : curva([0, -0.06, 0.2, 0.75, 0.36, 0.6, 0.62, -0.3, 1, -0.2], f);
      k = 1 - f; s.bracoEz = 0.12 + (deB ? 0.4 : 0.95) * k * k; s.bracoDz = -0.12 - (deB ? 0.35 : 0.6) * k * k; s.antebracoE = curva([0, -0.45, 0.36, -0.1, 0.65, -0.5, 1, -0.3], f); s.antebracoD = curva([0, -0.2, 0.36, -0.1, 1, -0.3], f);
      s.pernaEz = 0.06; s.pernaDz = -0.06;
    } else if (tipo === 'parado-afogado') {              // balança, ombros caídos, cabeça de lado
      s.tronco = 0.2 + 0.03 * sn; s.troncoZ = 0.05 * Math.sin(a + 1); s.troncoY = 0.06 * cs; s.cabeca = 0.2 + 0.05 * Math.sin(a + 0.7); s.cabecaZ = 0.24 + 0.05 * cs; s.cabecaY = 0.1 * sn;
      s.bracoE = -0.22 + 0.05 * sn; s.bracoD = -0.14 - 0.05 * sn; s.antebracoE = -0.28; s.antebracoD = -0.18; s.lado = 0.015 * sn;
      firmar(s, 0.835, 0.1, -0.08, sn); if (j) esperar(s, j, a, sn, cs);
    } else if (tipo === 'parado-afogado-2') {            // o peso na outra perna, um ombro caído, um joelho mole
      s.tronco = 0.12 + 0.025 * sn; s.troncoZ = -0.14 + 0.04 * Math.sin(a + 0.6); s.troncoY = 0.22 + 0.05 * cs; s.cabeca = 0.28 + 0.05 * Math.sin(a + 1.2); s.cabecaZ = -0.3 + 0.05 * cs; s.cabecaY = -0.18 + 0.06 * sn;
      s.bracoE = 0.06 + 0.06 * sn; s.bracoD = -0.42 - 0.05 * cs; s.antebracoE = -0.12; s.antebracoD = -0.62; s.bracoDz = -0.16; s.lado = -0.03 + 0.014 * sn; s.pernaEz = 0.06;
      firmar(s, 0.838, -0.16, 0.07, sn); s.canelaE += 0.16; s.pernaE -= 0.1; if (j) esperar(s, j, a, sn, cs);
    } else if (tipo === 'parado-afogado-3') {            // curvado para a frente, os braços pendurados, a cabeça solta
      s.tronco = 0.56 + 0.05 * sn; s.troncoZ = 0.05 * cs; s.troncoY = -0.1 + 0.07 * Math.sin(a + 0.5); s.cabeca = 0.3 + 0.08 * Math.sin(a + 0.9); s.cabecaZ = 0.14 + 0.08 * cs;
      s.bracoE = -0.54 + 0.1 * Math.sin(a + 0.4); s.bracoD = -0.48 + 0.1 * Math.sin(a + 0.9); s.antebracoE = -0.12; s.antebracoD = -0.2; s.lado = 0.016 * sn; s.ladoZ = -0.1; s.pernaEz = 0.09; s.pernaDz = -0.09;
      firmar(s, 0.8, 0.15, 0.04, sn); if (j) esperar(s, j, a, sn, cs);
    } else {                                             // 'parado': respira
      s.tronco = 0.02 + sn * 0.014; s.troncoZ = 0.008 * cs; s.cabeca = -0.015 - sn * 0.012;
      s.bracoE = -0.03 + sn * 0.02; s.bracoD = -0.05 - sn * 0.015; s.bracoEz = 0.11 + sn * 0.014; s.bracoDz = -0.11 - sn * 0.014; s.antebracoE = -0.24 - sn * 0.02; s.antebracoD = -0.28 - sn * 0.02;
      s.pernaEz = 0.06; s.pernaDz = -0.075; plantar(s, 0.85 + 0.002 * sn, 0.075, -0.05);
    }
    return s;
  }
  // ── o jeito de cada tipo de Afogado (1 corredor, 2 inchado, 3 sirene, 4 blindado) ─────────
  function vagar(s, j, a, sn, cs) {
    if (j === 1) {         // encolhido e nervoso: mãos junto ao peito, a cabeça espiando para a frente
      s.tronco = 0.46 + 0.04 * Math.cos(a * 2); s.troncoZ = -0.05 * cs; s.troncoY = -0.12 * sn; s.lado = 0.02 * cs; s.cabeca = -0.36 + 0.06 * Math.sin(a * 2 + 1); s.cabecaZ = 0.1 + 0.05 * sn; s.cabecaY = 0.14 * sn;
      s.bracoE = -0.42 - 0.14 * Math.sin(a - 0.6); s.antebracoE = -1.72; s.bracoEz = 0.2; s.bracoEy = -0.3; s.bracoD = -0.3 + 0.14 * Math.sin(a - 0.6); s.antebracoD = -1.95; s.bracoDz = -0.22; s.bracoDy = 0.35;
    } else if (j === 2) {  // ginga: o peso todo vai para cada perna, a barriga puxa para a frente e as costas seguram
      s.tronco = -0.05 + 0.03 * Math.cos(a * 2); s.troncoZ = -0.19 * cs; s.troncoY = -0.16 * sn; s.lado = 0.062 * cs; s.pernaEz = 0.13; s.pernaDz = -0.13; s.cabeca = 0.2; s.cabecaZ = 0.13 * Math.cos(a - 0.7); s.cabecaY = 0.05;
      s.bracoE = -0.12 + 0.16 * Math.sin(a - 0.8); s.antebracoE = -0.3; s.bracoEz = 0.3 - 0.08 * Math.cos(a - 0.6); s.bracoD = -0.12 - 0.16 * Math.sin(a - 0.8); s.antebracoD = -0.36; s.bracoDz = -0.3 - 0.08 * Math.cos(a - 0.6);
    } else if (j === 3) {  // ereta, quase não balança; a cabeça caiu no ombro e ficou
      s.tronco = 0.0; s.troncoZ = -0.018 * cs; s.troncoY = -0.04 * sn; s.lado = 0.012 * cs; s.cabeca = 0.14; s.cabecaZ = 0.6 + 0.03 * Math.cos(a - 1); s.cabecaY = -0.2;
      s.bracoE = 0.05 + 0.04 * sn; s.antebracoE = -0.07; s.bracoEz = 0.05; s.bracoD = 0.05 - 0.04 * sn; s.antebracoD = -0.07; s.bracoDz = -0.05;
    } else {               // blindado: cada passo custa; o tronco mergulha quando o pé bate, os ombros vão junto
      s.tronco = 0.3 + 0.1 * Math.cos(a * 2 - 3.6); s.troncoZ = -0.1 * cs; s.troncoY = -0.2 * sn; s.lado = 0.045 * cs; s.pernaEz = 0.08; s.pernaDz = -0.08; s.cabeca = 0.16 + 0.07 * Math.cos(a * 2 - 4.4); s.cabecaZ = 0.1 * Math.cos(a - 0.8);
      s.bracoE = -0.3 - 0.2 * Math.sin(a - 0.7); s.antebracoE = -0.22; s.bracoEz = 0.2; s.bracoD = -0.3 + 0.2 * Math.sin(a - 0.7); s.antebracoD = -0.22; s.bracoDz = -0.2;
    }
    s.pernaEz -= s.lado; s.pernaDz -= s.lado;
  }
  function cacar(s, j, a, sn, cs, e) {
    if (j === 2) {         // rola o corpo de uma perna para a outra, de braços abertos
      s.tronco = 0.1 + 0.04 * Math.cos(a * 2); s.troncoZ = -0.24 * cs; s.troncoY = -0.24 * sn; s.lado = 0.075 * cs; s.pernaEz = 0.14; s.pernaDz = -0.14; s.cabeca = -0.02; s.cabecaZ = 0.17 * Math.cos(a - 0.7);
      s.bracoE = mescla(-0.4, -1.3, e) + 0.18 * Math.sin(a - 0.7); s.antebracoE = -0.42; s.bracoEz = mescla(0.42, 0.26, e) - 0.12 * Math.cos(a - 0.6); s.bracoD = mescla(-0.4, -1.3, e) - 0.18 * Math.sin(a - 0.7); s.antebracoD = -0.42; s.bracoDz = -mescla(0.42, 0.26, e) - 0.12 * Math.cos(a - 0.6);
    } else if (j === 3) {  // vem reta e depressa, os braços ficam para trás; só os ergue em cima do jogador
      s.tronco = 0.1; s.troncoZ = -0.025 * cs; s.troncoY = -0.07 * sn; s.lado = 0.014 * cs; s.cabeca = -0.02; s.cabecaZ = 0.58 + 0.04 * Math.cos(a - 1); s.cabecaY = -0.12;
      s.bracoE = mescla(0.42, -1.5, e) + 0.05 * sn; s.antebracoE = -0.12; s.bracoEz = mescla(0.26, 0.1, e); s.bracoD = mescla(0.42, -1.4, e) - 0.05 * sn; s.antebracoD = -0.12; s.bracoDz = -mescla(0.26, 0.1, e);
    } else {               // blindado: ombro na frente, como quem empurra uma porta
      s.tronco = 0.46 + 0.09 * Math.cos(a * 2 - 3.4); s.troncoZ = -0.12 * cs; s.troncoY = 0.2 - 0.22 * sn; s.lado = 0.05 * cs; s.pernaEz = 0.08; s.pernaDz = -0.08; s.cabeca = -0.24 + 0.06 * Math.cos(a * 2 - 4.2); s.cabecaY = -0.16; s.cabecaZ = 0.08 * Math.cos(a - 0.8);
      s.bracoE = mescla(-0.35, -1.15, e) - 0.32 * Math.sin(a - 0.6); s.antebracoE = mescla(-0.9, -0.5, e); s.bracoEz = 0.2; s.bracoD = mescla(-0.35, -1.15, e) + 0.32 * Math.sin(a - 0.6); s.antebracoD = mescla(-0.9, -0.5, e); s.bracoDz = -0.2;
    }
    s.pernaEz -= s.lado; s.pernaDz -= s.lado;
  }
  function esperar(s, j, a, sn, cs) {
    if (j === 1) { s.tronco += 0.2; s.cabeca -= 0.36; s.bracoE -= 0.2; s.antebracoE = -1.55; s.bracoEy = -0.3; s.bracoD -= 0.2; s.antebracoD = -1.7; s.bracoDy = 0.3; abaixar(s, 0.045 + 0.012 * sn); }
    else if (j === 2) { s.tronco = s.tronco * 0.35 - 0.1 + 0.02 * sn; s.troncoZ = s.troncoZ * 0.6 + 0.05 * cs; s.cabeca += 0.06; s.bracoEz += 0.22 + 0.03 * sn; s.bracoDz -= 0.22 + 0.03 * sn; s.pernaEz += 0.08; s.pernaDz -= 0.08; }
    else if (j === 3) { s.tronco = 0.01 + 0.008 * sn; s.troncoZ = 0.03 * cs; s.troncoY *= 0.3; s.cabeca = 0.14; s.cabecaZ = 0.62 + 0.04 * sn; s.cabecaY = -0.2; s.bracoE = 0.02; s.bracoD = 0.02; s.antebracoE = -0.05; s.antebracoD = -0.05; s.bracoEz = 0.05; s.bracoDz = -0.05; }
    else { s.tronco += 0.08; s.cabeca += 0.12; s.bracoE = -0.34 + 0.05 * sn; s.bracoD = -0.34 - 0.05 * sn; s.antebracoE = -0.12; s.antebracoD = -0.12; s.bracoEz = 0.18; s.bracoDz = -0.18; s.pernaEz += 0.03; s.pernaDz -= 0.03; }
  }
  // O golpe de cada um. `k` = o bote (0 → 1 → 0), `f` = a fase: a hora em que pega é a mesma de todos.
  function bater(s, j, k, f) {
    var alto = f < 0.32 ? f / 0.32 : f < 0.5 ? 1 - (f - 0.32) / 0.18 : 0;
    if (j === 1) { s.tronco += 0.12 * k + 0.1; s.cabeca -= 0.3 * k + 0.12; s.troncoY *= 1.4; s.bracoEz += 0.12; s.pernaE -= 0.18 * k; s.canelaE += 0.3 * k; s.canelaD += 0.2 * k; }
    else if (j === 2) { s.tronco += 0.2 * k - 0.26 * alto; s.troncoY *= 0.5; s.bracoEz += 0.5 * alto + 0.15; s.bracoDz -= 0.5 * alto + 0.15; s.pernaEz += 0.09; s.pernaDz -= 0.09; }
    else if (j === 3) { s.tronco *= 0.55; s.cabecaZ = 0.55; s.cabeca += 0.1; s.antebracoE += 0.25; s.antebracoD += 0.15; s.troncoY *= 0.6; }
    else { s.tronco += 0.16 * k - 0.1 * alto; s.troncoZ += 0.12 * alto; s.cabeca += 0.08; s.canelaE += 0.22 * k; s.pernaE -= 0.12 * k; s.canelaD += 0.12 * k; }
  }

  // ── braço que alcança um ponto ───────────────────────────────────────────────────────────
  var A1 = BONECO.braco, A2 = BONECO.mao;
  /**
   * Leva a mão ao ponto (x, y, z) do TRONCO (origem no quadril, z para a frente), misturando `k` com a pose. `lado` 'E' ou 'D';
   * `abre` = quanto o cotovelo se afasta do corpo (rad). Ponto longe demais: o braço estica até onde dá.
   */
  function alcancar(s, lado, x, y, z, abre, k) {
    var e = lado === 'E', vx = x - (e ? 1 : -1) * BONECO.ombroX, vy = y - BONECO.ombro, d2 = vx * vx + vy * vy + z * z, d = Math.sqrt(d2), M2 = (A1 + A2) * 0.995;
    if (d > M2) { vx *= M2 / d; vy *= M2 / d; z *= M2 / d; d = M2; d2 = d * d; } else if (d < 0.12) { d = 0.12; d2 = 0.0144; }
    var dobra = -Math.acos(prender((d2 - A1 * A1 - A2 * A2) / (2 * A1 * A2), -1, 1)), hy = A1 + A2 * Math.cos(dobra), hz = -A2 * Math.sin(dobra);
    var rz = e ? abre : -abre, g = Math.acos(prender(-vy / (d * Math.cos(rz)), -1, 1)), rx = Math.atan2(hz, hy) - g;
    var ry = Math.atan2(vx, z) - Math.atan2(d * Math.cos(g) * Math.sin(rz), d * Math.sin(g));
    ry -= Math.round(ry / DP) * DP;
    if (e) { s.bracoE = mescla(s.bracoE, rx, k); s.bracoEy = mescla(s.bracoEy, ry, k); s.bracoEz = mescla(s.bracoEz, rz, k); s.antebracoE = mescla(s.antebracoE, dobra, k); }
    else { s.bracoD = mescla(s.bracoD, rx, k); s.bracoDy = mescla(s.bracoDy, ry, k); s.bracoDz = mescla(s.bracoDz, rz, k); s.antebracoD = mescla(s.antebracoD, dobra, k); }
  }
  /**
   * O que as mãos fazem, por cima de qualquer pose: `nome` do gesto, `t` = segundos desde que começou, `dura` = os que ele
   * leva (0 = enquanto durar), `k` = 0..1 de mistura, `alto` = altura do que se mexe: 0 no chão, 1 na cintura, 2 no peito.
   */
  function gesto(s, nome, t, dura, k, alto) {
    var u = dura > 0 ? prender(t / dura, 0, 1) : 0, q, w, p;
    if (nome === 'vasculhar') {          // uma mão afasta, a outra procura; de tempos em tempos troca de lado
      q = Math.sin(t * 7.4); w = Math.sin(t * 3.1 + 1); p = alto > 1 ? 0.5 : alto > 0 ? 0.26 : 0.1;
      s.tronco = mescla(s.tronco, (alto > 1 ? 0.16 : alto > 0 ? 0.5 : 0.62) + 0.04 * w, k); s.troncoY += k * 0.17 * w; s.troncoZ += k * 0.05 * q * w;
      s.cabeca = mescla(s.cabeca, (alto > 1 ? 0.12 : 0.22) + 0.05 * q, k); s.cabecaY = mescla(s.cabecaY, -0.3 * w, k); s.cabecaZ += k * 0.08 * w;
      alcancar(s, 'E', 0.13 + 0.09 * w, p + 0.07 * positivo(q), 0.46 + 0.08 * Math.sin(t * 7.4 + 0.8), 0.25, k);
      alcancar(s, 'D', -0.13 + 0.09 * w, p + 0.07 * positivo(-q), 0.46 - 0.08 * Math.sin(t * 7.4 + 0.8), 0.25, k);
    } else if (nome === 'enfaixar') {    // o antebraço direito atravessado; a esquerda dá as voltas da atadura e puxa
      q = t * 8.2; w = Math.exp(-Math.pow((t % 1.53 - 1.4) / 0.09, 2));
      s.tronco = mescla(s.tronco, 0.14, k); s.cabeca = mescla(s.cabeca, 0.42, k); s.cabecaY = mescla(s.cabecaY, -0.1, k); s.troncoY += k * 0.05 * Math.sin(q);
      alcancar(s, 'D', 0.06, 0.3, 0.32, 0.5, k);
      alcancar(s, 'E', 0.0 + 0.16 * w, 0.31 + 0.085 * Math.cos(q) * (1 - w), 0.29 + 0.085 * Math.sin(q) * (1 - w), 0.55, k);
    } else if (nome === 'comer') {       // três mordidas
      q = 0.5 - 0.5 * Math.cos(u * Math.PI * 6);
      s.cabeca = mescla(s.cabeca, 0.24 - 0.12 * q + 0.03 * Math.sin(t * 19), k); s.tronco += k * 0.05;
      alcancar(s, 'E', 0.1 - 0.09 * q, 0.38 + 0.29 * q, 0.31 - 0.175 * q, 0.6, k);
    } else if (nome === 'colher' || nome === 'beliscar') {   // a esquerda segura a lata; a direita vai dela à boca
      q = nome === 'colher' ? 0.5 - 0.5 * Math.cos(u * Math.PI * 6) : 0.5 - 0.5 * Math.cos(u * Math.PI * 4); q = q * q * (3 - 2 * q);
      s.cabeca = mescla(s.cabeca, 0.3 - 0.2 * q + 0.025 * Math.sin(t * 19) * (1 - q), k); s.tronco += k * 0.06;
      alcancar(s, 'E', 0.07, 0.36, 0.3, 0.35, k); alcancar(s, 'D', -0.03 + 0.02 * q, 0.44 + 0.22 * q, 0.3 - 0.15 * q, 0.55, k);
    } else if (nome === 'injetar') {     // olha, desce na coxa, segura e solta
      q = curva(INJETA, u);
      s.tronco = mescla(s.tronco, 0.1 + 0.26 * q, k); s.cabeca = mescla(s.cabeca, 0.3 + 0.16 * q, k);
      alcancar(s, 'E', 0.09 + 0.06 * q, 0.38 - 0.4 * q, 0.33 - 0.1 * q, 0.35, k);
    } else if (nome === 'beber' || nome === 'engolir') {   // leva à boca, joga a cabeça para trás, limpa e abaixa
      q = curva(nome === 'beber' ? VIRA_COPO : VIRA_PILULA, u);
      s.cabeca = mescla(s.cabeca, 0.12 - 0.66 * q, k); s.tronco -= k * 0.12 * q;
      alcancar(s, 'E', 0.09 - 0.08 * q, 0.42 + 0.31 * q, 0.3 - 0.235 * q, 0.42 + 0.5 * q, k);
    } else if (nome === 'beber-agua') {  // no poço ou na beira: as duas mãos em concha
      q = positivo(Math.sin(t * 4.2 - 0.9));
      s.tronco = mescla(s.tronco, 0.66 - 0.34 * q, k); s.cabeca = mescla(s.cabeca, 0.16 - 0.3 * q, k);
      alcancar(s, 'E', 0.05, 0.12 + 0.5 * q, 0.44 - 0.25 * q, 0.35, k); alcancar(s, 'D', -0.05, 0.12 + 0.5 * q, 0.44 - 0.25 * q, 0.35, k);
    } else if (nome === 'pegar') {       // agachado: a esquerda desce ao chão e volta para a mochila
      q = curva(PEGA, u);
      s.tronco = mescla(s.tronco, 0.42 + 0.42 * q, k); s.cabeca = mescla(s.cabeca, 0.1 + 0.12 * q, k); s.troncoY -= k * 0.22 * q;
      alcancar(s, 'E', 0.12, 0.28 - 0.36 * q, 0.34 + 0.12 * q, 0.2, k);
    } else if (nome === 'porta') {       // a mão vai à maçaneta e empurra com o ombro; `alto` 0 = puxa para fechar
      q = curva(alto ? EMPURRA : PUXA, u);
      s.troncoY += k * (alto ? -0.34 : 0.26) * q; s.tronco += k * (alto ? 0.12 : -0.08) * q; s.cabecaY += k * (alto ? 0.26 : -0.2) * q;
      alcancar(s, 'E', 0.1, 0.27 + (alto ? 0.12 : 0) * q, 0.42 + (alto ? 0.2 : -0.16) * q, 0.25, k);
    } else if (nome === 'carregar') {    // 70 kg atravessados nos braços: o tronco para trás, os dois antebraços por baixo
      q = Math.sin(t * 2.1);
      s.tronco = mescla(s.tronco, -0.1 + 0.015 * q, k); s.cabeca = mescla(s.cabeca, 0.12, k); s.troncoZ *= 1 - 0.5 * k; s.troncoY *= 1 - 0.7 * k;
      alcancar(s, 'E', 0.21, 0.03, 0.34, 0.12, k); alcancar(s, 'D', -0.21, 0.03, 0.34, 0.12, k);
    } else if (nome === 'cortar') {      // o maçarico na direita, na altura do corte (`alto` = metros do chão); a esquerda protege o rosto
      q = prender(alto - 0.95, -0.35, 0.85); w = Math.sin(t * 5.3) * 0.006;
      s.tronco = mescla(s.tronco, 0.16 - 0.12 * q, k); s.troncoY = mescla(s.troncoY, 0.12, k); s.cabeca = mescla(s.cabeca, 0.08 - 0.25 * q, k); s.cabecaY = mescla(s.cabecaY, 0.1, k);
      alcancar(s, 'D', -0.1 + w, q + 0.02 * w, 0.3, 0.3, k); alcancar(s, 'E', 0.1, 0.62, 0.27, 0.7, k);
    } else if (nome === 'arfar') {       // sem fôlego: curvado, a esquerda no joelho, os ombros subindo e descendo
      q = Math.sin(t * 7.2);
      s.tronco = mescla(s.tronco, 0.5 + 0.06 * q, k); s.cabeca = mescla(s.cabeca, 0.04 - 0.1 * q, k); s.bracoD = mescla(s.bracoD, -0.5 - 0.05 * q, k); s.bracoDz = mescla(s.bracoDz, -0.2, k); s.antebracoD = mescla(s.antebracoD, -0.2, k);
      alcancar(s, 'E', 0.17, -0.06 - 0.03 * q, 0.31, 0.3, k);
    }
  }
  var INJETA = [0, 0, 0.28, 0, 0.42, 1, 0.75, 1, 1, 0];
  var VIRA_COPO = [0, 0, 0.16, 0.1, 0.42, 1, 0.72, 1, 0.88, 0.3, 1, 0], VIRA_PILULA = [0, 0, 0.3, 0.55, 0.45, 1, 0.65, 0.9, 0.85, 0, 1, 0], PEGA = [0, 0, 0.42, 1, 0.55, 1, 0.9, 0, 1, 0];
  var EMPURRA = [0, 0, 0.25, 0.05, 0.6, 1, 0.8, 0.9, 1, 0.4], PUXA = [0, 0, 0.3, 0, 0.65, 1, 1, 0.9];

  var GOLPE_EQUILIBRA = [0, -0.55, 0.32, -0.9, 0.52, 0.3, 0.72, 0.2, 1, -0.55];
  function quique(f) { return f <= 1 ? 0 : f < 1.3 ? 0.07 * Math.sin((f - 1) / 0.3 * Math.PI) : 0; }   // 4°
  // Pés parados enquanto o quadril balança para os lados.
  function firmar(s, H, zE, zD, sn) { plantar(s, H + 0.003 * sn, zE - s.ladoZ, zD - s.ladoZ); s.pernaEz -= s.lado * 1.15; s.pernaDz -= s.lado * 1.15; }

  // Número fixo 0..1 para a fatia `n` do tempo de um boneco: sorteio sem guardar nada.
  function acaso(n, semente) { var x = Math.sin(n * 12.9898 + semente * 78.233) * 43758.5453; return x - Math.floor(x); }
  // Valor que muda de fatia em fatia (a cada `T` s, em `d` s): 0 na maior parte delas, conforme `chance`.
  function deVezEm(t, T, d, chance, semente) {
    var n = Math.floor(t / T), u = (t - n * T) / d, q = acaso(n, semente), r = acaso(n - 1, semente);
    q = q < chance ? (q / chance) * 2 - 1 : 0; r = r < chance ? (r / chance) * 2 - 1 : 0;
    q = q ? (q < 0 ? -0.45 : 0.45) + q * 0.55 : 0; r = r ? (r < 0 ? -0.45 : 0.45) + r * 0.55 : 0;
    return u >= 1 ? q : mescla(r, q, u * u * (3 - 2 * u));
  }
  /**
   * Vida de quem está parado, por cima da pose. `t` = tempo do boneco, `semente` = cada um de um jeito, `q` = 0..1.
   * Sobrevivente: troca o peso de perna e olha em volta. Afogado: a cabeça tomba e, raramente, um espasmo.
   */
  function viver(s, t, semente, q, afogado) {
    if (q <= 0) return;
    var w;
    if (afogado) {
      w = 0.75 + 0.5 * acaso(1, semente);
      s.cabecaZ += q * 0.2 * deVezEm(t, 3.1 * w + 1, 0.9, 0.55, semente); s.cabeca += q * 0.18 * deVezEm(t, 4.3 * w, 1.1, 0.5, semente + 3); s.cabecaY += q * 0.35 * deVezEm(t, 5.7 * w, 1.6, 0.35, semente + 5);
      s.troncoZ += q * 0.05 * Math.sin(t * 0.9 * w + semente); s.tronco += q * 0.05 * Math.sin(t * 0.63 * w + semente * 2);
      w = t / (6.5 * w); w -= Math.floor(w); w *= 18;                       // espasmo: 1/18 da fatia
      if (w < 1 && acaso(Math.floor(t / (6.5 * (0.75 + 0.5 * acaso(1, semente)))), semente + 9) < 0.45) {
        w = Math.sin(w * Math.PI) * Math.sin(w * 15) * q;
        s.cabecaY += w * 0.3; s.cabeca -= Math.abs(w) * 0.22; s.troncoY += w * 0.09; s.bracoD -= Math.abs(w) * 0.3; s.antebracoD -= Math.abs(w) * 0.35; s.bracoEz += Math.abs(w) * 0.12;
      }
      return;
    }
    // o peso vai para uma perna; a outra amolece o joelho
    w = deVezEm(t, 5.2, 1.1, 0.8, semente) * q;
    s.lado += w * 0.05; s.pernaEz -= w * 0.057; s.pernaDz -= w * 0.057; s.troncoZ += w * 0.075; s.cabecaZ -= w * 0.06; s.troncoY += w * 0.09;
    if (w > 0) { s.canelaD += w * 0.34; s.pernaD -= w * 0.19; } else { s.canelaE -= w * 0.34; s.pernaE += w * 0.19; }
    s.bracoE += 0.05 * q * Math.sin(t * 0.83); s.antebracoE -= q * (0.16 + 0.12 * Math.sin(t * 0.61)); s.antebracoD -= q * 0.1; s.tronco += q * 0.03 * Math.sin(t * 0.47);
    w = deVezEm(t + 1.7, 3.7, 0.6, 0.45, semente + 4) * q;
    s.cabecaY += w * 0.62; s.troncoY += w * 0.16; s.cabeca += 0.08 * Math.abs(w) - 0.1 * q * Math.abs(deVezEm(t, 7.9, 0.8, 0.3, semente + 7));
  }
  // Ângulos da mira, achados por busca (a mão direita no punho, a esquerda na telha, o cano em +Z):
  // braçoD x,y,z, antebraçoD, braçoE x,y,z, antebraçoE, punho x,y,z, tronco y, cabeça z, cabeça x
  var MIRA_LONGA = [-0.668, 0.645, -0.84, -1.699, -1.193, 0.026, 0.209, -0.626, 0.66, -0.558, -0.679, -0.5, 0.13, 0.2];
  var MIRA_CURTA = [-1.248, 0.309, -0.756, -0.898, -1.008, -0.214, 0.624, -1.198, 0.489, -0.564, -0.57, -0.1, 0.02, 0.06];

  var _pernas = {};
  function poseDupla(pernas, faseP, tronco, faseT, saida, mira) {
    var i;
    pose(pernas, faseP, _pernas); pose(tronco, faseT, saida, mira);
    for (i = 0; i < DE_PERNA.length; i++) saida[DE_PERNA[i]] = _pernas[DE_PERNA[i]];
    return saida;
  }

  // ── montagem ─────────────────────────────────────────────────────────────────────────────
  // Monta as matrizes de um boneco (na ordem de BONECO.ordem) para `setMatrixAt`. (x,y,z) = pés;
  // rumo = rotation.y; não aloca. Com só 6 matrizes na lista, monta as 6 primeiras partes.
  var _raiz = new THREE.Matrix4(), _peito = new THREE.Matrix4(), _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _c = new THREE.Matrix4();
  function parteEm(base, x, y, z, rx, ry, rz, alvo) {
    _a.makeTranslation(x, y, z);
    alvo.multiplyMatrices(base, _a);
    if (ry) { _b.makeRotationY(ry); alvo.multiply(_b); }
    if (rz) { _b.makeRotationZ(rz); alvo.multiply(_b); }
    if (rx) { _b.makeRotationX(rx); alvo.multiply(_b); }
  }
  function boneco(s, x, y, z, rumo, escala, matrizes) {
    var e = escala || 1, h = BONECO.quadril + s.altura, M = matrizes, py = s.pernaY || 0, pz = s.ladoZ || 0, qx = BONECO.quadrilX * Math.cos(py), qz = BONECO.quadrilX * Math.sin(py), pg = py + (s.pernaP || 0);
    _raiz.makeTranslation(x, y + s.chao * e, z);
    _a.makeRotationY(rumo || 0); _raiz.multiply(_a);
    if (s.tombo) { _a.makeRotationX(s.tombo); _raiz.multiply(_a); }
    if (e !== 1) { _a.makeScale(e, e, e); _raiz.multiply(_a); }
    parteEm(_raiz, s.lado, h, pz, s.tronco, s.troncoY, s.troncoZ, _peito);
    M[1].copy(_peito);
    parteEm(_peito, 0, BONECO.pescoco, 0, s.cabeca, s.cabecaY, s.cabecaZ, M[0]);
    parteEm(_peito, BONECO.ombroX, BONECO.ombro, 0, s.bracoE, s.bracoEy, s.bracoEz, M[2]);
    parteEm(_peito, -BONECO.ombroX, BONECO.ombro, 0, s.bracoD, s.bracoDy, s.bracoDz, M[3]);
    parteEm(_raiz, s.lado + qx, h, pz - qz, s.pernaE, pg, s.pernaEz, M[4]);
    parteEm(_raiz, s.lado - qx, h, pz + qz, s.pernaD, pg, s.pernaDz, M[5]);
    if (M.length < 10) return M;
    parteEm(M[2], 0, -BONECO.braco, 0, s.antebracoE, 0, 0, M[6]);
    parteEm(M[3], 0, -BONECO.braco, 0, s.antebracoD, 0, 0, M[7]);
    parteEm(M[4], 0, -BONECO.perna, 0, s.canelaE, 0, 0, M[8]);
    parteEm(M[5], 0, -BONECO.perna, 0, s.canelaD, 0, 0, M[9]);
    if (s.canelaY) { _b.makeRotationY(s.canelaY); M[8].multiply(_b); M[9].multiply(_b); }
    return M;
  }
  // Onde desenhar a arma: origem dela (a empunhadura) no centro da mão direita, cano no rumo do
  // antebraço, corrigido pelo punho da pose. Use depois de `boneco`, com as mesmas matrizes.
  var _virada = new THREE.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
  function armaNaMao(s, matrizes, saida, id) {
    var info = id ? Malhas.armaInfo(id) : null;
    parteEm(matrizes[7], 0, -BONECO.mao, 0.012, s.punhoX, s.punhoY, s.punhoZ, _c);
    saida.multiplyMatrices(_c, _virada);
    if (!info || info.tipo !== 'corpo') { _a.makeTranslation(0, 0.05, -0.01); saida.multiply(_a); } // a mão fecha no meio do cabo, 5 cm abaixo da origem
    return saida;
  }

  var _ombroD = new THREE.Matrix4(), _cotoveloD = [null, null, null, null, null, null, null, new THREE.Matrix4()], _cano = new THREE.Matrix4(), _tronco = new THREE.Matrix4(), _segura = new THREE.Vector3();
  /**
   * Leva a mão esquerda à arma longa `id`, esteja a direita onde estiver. `k` = 0..1. O braço nem sempre chega ao
   * guarda-mão: a mão então desliza pelo cano até onde alcança e, se nem assim, o braço direito traz a arma mais para
   * a frente do peito. Apontando, só desliza: a mira não sai do lugar. Chame por último, com o braço direito já pronto.
   */
  function segurar(s, id, k) {
    var info = k > 0.001 && id ? Malhas.armaInfo(id) : null, A, R = (A1 + A2) * 0.985, n, x, y, z, dx, dy, dz, a, b, c, t, falta;
    if (!info || !info.apoio) return;
    A = info.apoio;
    for (n = 0; n < 4; n++) {
      parteEm(_tronco, -BONECO.ombroX, BONECO.ombro, 0, s.bracoD, s.bracoDy, s.bracoDz, _ombroD);
      parteEm(_ombroD, 0, -BONECO.braco, 0, s.antebracoD, 0, 0, _cotoveloD[7]);
      armaNaMao(s, _cotoveloD, _cano, id);
      _segura.set(A.x, A.y - 0.02, A.z).applyMatrix4(_cano); x = _segura.x - BONECO.ombroX; y = _segura.y - BONECO.ombro; z = _segura.z;
      _segura.set(A.x, A.y - 0.02, A.z * 0.55).applyMatrix4(_cano); dx = _segura.x - BONECO.ombroX - x; dy = _segura.y - BONECO.ombro - y; dz = _segura.z - z;
      a = dx * dx + dy * dy + dz * dz; b = x * dx + y * dy + z * dz; c = x * x + y * y + z * z - R * R;
      if (c <= 0) t = 0; else { t = b * b - a * c; t = t > 0 && b < 0 ? Math.min(1, (-b - Math.sqrt(t)) / a) : prender(-b / a, 0, 1); }
      x += dx * t; y += dy * t; z += dz * t; falta = Math.sqrt(x * x + y * y + z * z) - R;
      if (falta < 0.004 || n === 3) break;
      s.bracoDy += falta * 2.4 * k;
    }
    alcancar(s, 'E', x + BONECO.ombroX, y + BONECO.ombro, z, -0.3, k);
  }
  var _giraY = new THREE.Matrix4().makeRotationY(Math.PI), _alvoA = new THREE.Matrix4(), _maoA = new THREE.Matrix4(), _soltaA = new THREE.Matrix4(), _viradaI = _virada.clone().invert(), _eul = new THREE.Euler(), _pt = new THREE.Vector3();
  /**
   * Põe a arma `id` onde o corpo a segura: `arma` é a matriz dela vista dos olhos (a mesma da 1ª pessoa: −Z para a frente), e os
   * dois braços vão atrás. `esq` = ponto da mão esquerda no espaço da arma, ou null. `kD`, `kE` = 0..1 de cada braço.
   * Fora do alcance, a esquerda desliza pela arma até onde chega.
   */
  function empunhar(s, id, arma, kD, esq, kE) {
    var info = id ? Malhas.armaInfo(id) : null, R = (A1 + A2) * 0.98, f, x, y, z;
    _alvoA.copy(arma); _alvoA.elements[13] += OLHOS; _alvoA.premultiply(_giraY);
    _maoA.copy(_alvoA); if (!info || info.tipo !== 'corpo') _maoA.multiply(_soltaA.makeTranslation(0, -0.05, 0.01));
    _maoA.multiply(_viradaI); _pt.setFromMatrixPosition(_maoA);
    if (kD > 0) {
      var a = s.bracoD, b = s.bracoDy, c = s.bracoDz, d = s.antebracoD;
      alcancar(s, 'D', _pt.x, _pt.y, _pt.z, 0.32, 1);
      parteEm(_tronco, -BONECO.ombroX, BONECO.ombro, 0, s.bracoD, s.bracoDy, s.bracoDz, _ombroD); parteEm(_ombroD, 0, -BONECO.braco, 0, s.antebracoD, 0, 0, _cotoveloD[7]);
      _soltaA.copy(_cotoveloD[7]).invert().multiply(_maoA); _eul.setFromRotationMatrix(_soltaA, 'YZX');
      s.punhoX = mescla(s.punhoX || 0, _eul.x, kD); s.punhoY = mescla(s.punhoY || 0, _eul.y, kD); s.punhoZ = mescla(s.punhoZ || 0, _eul.z, kD);
      s.bracoD = mescla(a, s.bracoD, kD); s.bracoDy = mescla(b, s.bracoDy, kD); s.bracoDz = mescla(c, s.bracoDz, kD); s.antebracoD = mescla(d, s.antebracoD, kD);
    }
    if (!esq || !(kE > 0)) return;
    parteEm(_tronco, -BONECO.ombroX, BONECO.ombro, 0, s.bracoD, s.bracoDy, s.bracoDz, _ombroD); parteEm(_ombroD, 0, -BONECO.braco, 0, s.antebracoD, 0, 0, _cotoveloD[7]);
    armaNaMao(s, _cotoveloD, _cano, id);
    for (f = 1; f > 0.4; f -= 0.12) {
      _pt.set(esq[0], esq[1] - 0.02, esq[2] * f).applyMatrix4(_cano); x = _pt.x - BONECO.ombroX; y = _pt.y - BONECO.ombro; z = _pt.z;
      if (x * x + y * y + z * z < R * R) break;
    }
    alcancar(s, 'E', _pt.x, _pt.y, _pt.z, -0.3, kE);
  }
  /** A mão esquerda solta num ponto visto dos olhos (o soco, o empurrão). */
  function levarEsquerda(s, p, k) { alcancar(s, 'E', -p[0], p[1] + OLHOS, -p[2], 0.3, k); }
  var OLHOS = 0.72;
  Malhas.empunhar = empunhar; Malhas.levarEsquerda = levarEsquerda;
  Malhas.segurar = segurar;
  Malhas.pose = pose;
  Malhas.poseDupla = poseDupla;
  Malhas.boneco = boneco;
  Malhas.CAMPOS = CAMPOS; Malhas.assentar = assentar; Malhas.abaixar = abaixar; Malhas.viver = viver;
  Malhas.ciclo = ciclo; Malhas.CICLOS = CICLOS; Malhas.cicloDe = cicloDe; Malhas.alcancar = alcancar; Malhas.gesto = gesto; Malhas.pousos = pousos;
  Malhas.armaNaMao = armaNaMao;
  Malhas.poses = ['parado', 'andando', 'correndo', 'agachado', 'agachado-andando', 'pulando', 'ferido', 'mirando', 'mirando-curta', 'golpeando', 'arremessando',
    'parado-afogado', 'parado-afogado-2', 'parado-afogado-3', 'arrastando', 'perseguindo', 'mancando', 'atacando', 'agarrando', 'caindo', 'caido', 'levantando', 'levantando-brucos'];
})();
