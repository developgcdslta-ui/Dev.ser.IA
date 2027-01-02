// Malhas: a fábrica de geometria por código de Água Parada. Tudo o que se vê no jogo sai daqui:
// este arquivo tem as ferramentas e as peças de construção; 33 a 37-malhas-*.js acrescentam o resto
// (personagem e poses, armas e mãos, natureza e objetos, veículos) ao mesmo objeto `Malhas`.
//
// Regras que valem para TODA geometria deste módulo (é o que permite fundir qualquer uma com outra):
//   - sem índice, só com os atributos position, normal e color (cor por vértice, linear);
//   - 1 unidade = 1 m, Y para cima; objetos, personagens e veículos olham para +Z;
//     armas apontam para −Z (ficam presas à câmera, que olha para −Z);
//   - um material por família (cenario, personagem, veiculo): fundir não aumenta as chamadas;
//   - quem decide se a forma é facetada ou macia é a NORMAL do vértice, não o material: o mesmo
//     material serve às duas, então pele e tecido macios não custam chamada a mais.
// O que `peca`, `objeto`, `partes`, `veiculo`, `arma` e `maos` devolvem fica em cache e é do módulo:
// não dê `dispose` nelas (use `Malhas.descartar()` ao voltar ao menu). O que `fundir`, `colocada`
// e as primitivas (`caixa`, `prisma`...) devolvem é de quem chamou.
//
// Resumo do que o módulo oferece:
//   Malhas.material(familia)                      'cenario' | 'personagem' | 'veiculo'
//   Malhas.caixa / prisma / cilindro / telhado / rampa / escada      primitivas já pintadas
//   Malhas.pintar(geo, hex, variacao)  Malhas.fundir(lista)  Malhas.colocada(geo, x, y, z, quartos)
//   Malhas.sombrear(geo, {alcance, forca, chao})  oclusão pintada numa geometria já fundida
//   Malhas.peca(id, paleta, {vao, variacao})      ids em Malhas.pecas; paletas em Malhas.PALETAS
//   Malhas.objeto(id, variacao)                   ids em Malhas.objetos; Malhas.variacoes(id) → quantas
//   Malhas.partes(variante)  Malhas.pose(tipo, fase, saida)  Malhas.boneco(pose, x, y, z, rumo, escala, matrizes)
//   Malhas.aparencias('afogado') → tons por parte; Malhas.armaNaMao(matrizes, saida)
//   Malhas.veiculo(id) → { carroceria, roda, rodas: [{x, y, z, esterca}], raioRoda, assento, ... }
//   Malhas.arma(id)  Malhas.armaInfo(id)  Malhas.maos()     ids em Malhas.armas
//   Malhas.triangulos(geo)  Malhas.descartar()
var Malhas = (function () {
  var GRADE = { celula: 2, andar: 3, espessura: 0.2, portaX: 0.55, portaLargura: 0.9, portaAltura: 2.1 };
  var DOIS_PI = Math.PI * 2;

  // Paleta desbotada da direção visual. Hex de TELA (sRGB): rgb() converte para linear.
  // `tipo` diz de que é feita a parede: reboco, tábuas, chapa ondulada ou placa de concreto.
  var PALETAS = {
    madeira: { tipo: 'tabua', base: 0x7d654a, escuro: 0x54422f, claro: 0x957b5a, detalhe: 0x3a2f24, telhado: 0x7a4b36 },
    alvenaria: { tipo: 'reboco', base: 0xb3a68c, escuro: 0x857a64, claro: 0xc9bea6, detalhe: 0x5d4a38, telhado: 0x8a5f49 },
    metal: { tipo: 'chapa', base: 0x7a8284, escuro: 0x50575a, claro: 0x959d9e, detalhe: 0x8a4b2c, telhado: 0x6f665c },
    concreto: { tipo: 'placa', base: 0x8d8a80, escuro: 0x65635c, claro: 0xa5a298, detalhe: 0x474641, telhado: 0x7b7c77 },
  };
  var COR = {
    tronco: 0x5b4a39, troncoClaro: 0x8f8674, folha: 0x67754a, folhaSeca: 0x8a8450, folhaEscura: 0x4f5e3f, pinheiro: 0x4a5a44,
    pedra: 0x86857d, ferrugem: 0x8a4b2c, ferrugemEscura: 0x5e3523, metal: 0x7c8487, metalEscuro: 0x3c4043,
    borracha: 0x26272a, vidro: 0x2b373c, vidroClaro: 0x6f8891, concreto: 0x8d8a80, madeira: 0x8a7253,
    madeiraEscura: 0x5a4630, tecido: 0x9c9482, colchao: 0xb8ae98, placa: 0x4f6b50, placaBorda: 0xc9c5b6,
    luz: 0xe0d6a8, lanterna: 0x9c3b30, pele: 0xb98a66, cabelo: 0x2b221c, camisa: 0xd6d2c6, calca: 0x80838a,
    sapato: 0x2e2a26, cinto: 0x3a3128, azulVelho: 0x5f7786, vermelhoVelho: 0x8e4a40, brancoSujo: 0xc4bfb0,
    verdeVelho: 0x5e6b52, amarelo: 0xb89a45, preto: 0x1f2022, limo: 0x4b5238, tijolo: 0x94583f, sujeira: 0x5b4d3b,
  };

  var materiais = {};
  var cache = {};
  var coresLineares = {};
  var _pts = [];
  var _m4 = new THREE.Matrix4();
  var _v3 = new THREE.Vector3();

  // ── materiais ────────────────────────────────────────────────────────────────────────────
  // Lambert é o material iluminado mais barato do three. Sem `flatShading`: toda face já nasce com
  // a própria normal (fica facetada) e `suavizar` funde as normais só onde a forma é orgânica.
  // `personagem` e `veiculo` são separados do `cenario` só para o jogo poder mexer num deles
  // (ex.: escurecer os Afogados) sem tocar no resto.
  // O grão do cenário: reboco, madeira e concreto deixam de ser chapa lisa sem gastar triângulo. A textura é a do chão, que
  // já está na placa, lida pela posição no mundo no plano em que a face está (a direção sai das derivadas:
  // dentro de casa a normal guardada aponta para o céu, ver 45-cenario `copiar`). O COMPRIMENTO da normal diz o que a face
  // é, e a luz usa só a direção (na malha montada, 1 − 0,1 por tipo): 1 qualquer coisa, 2 taco, 3 ladrilho de duas cores, 4 cerâmica, 5 cimento, 6 parede pintada,
  // (1,5 terra com capim ralo; 2,5 pedra de serra)
  // 7 lataria (ferrugem, escorrido, tinta queimada e o céu refletido), 8 vidro de carro abandonado (pó, trinca e reflexo).
  // De meio em meio: 4,5 azulejo de parede; 8,5 liso (esmalte, fórmica, inox); 9 madeira com o veio em pé (ou ao longo de Z, no
  // que é deitado) e 9,5 com o veio deitado (ou ao longo de X); 10 tecido. Quem é madeira e quem é pano sai da COR (`FEITO_DE`).
  // Na rua: 5,5 reboco pintado que tomou chuva (escorrido, tinta solta, trinca, limo); 6,5 chapa ondulada em pé: a onda sai da
  // normal (`gTorce`), sem triângulo, e some de longe antes de cintilar.
  // O reboco da rua. A fachada pintada (76) tem uma versão mais leve dele: mude as duas juntas.
  // A trinca segue o canal liso (A) e nunca fica mais fina que um ponto da tela: no canal da pedra (B) ela virava pontinhos que piscavam.
  var REBOCO_DE_RUA = [
    '   vec4 g3 = texture2D( texGrao, vec2( gU.x * 0.62, gU.y * 0.045 ) + 0.4 ), g4 = texture2D( texGrao, gU * 0.29 + 0.11 );',
    '   float gM = g4.a * 0.7 + g2.a * 0.3 + ( g1.a - 0.5 ) * 0.3 - 0.03 + 0.07 * sin( vGrao.x * 0.061 + 1.3 ) * sin( vGrao.z * 0.053 ), gS = smoothstep( 0.665, 0.68, gM ), es = smoothstep( 0.5, 0.8, g3.a ), tr = ( 1.0 - smoothstep( 0.0, max( 0.012, fwidth( g4.a ) * 1.5 ), abs( g4.a - 0.47 + ( g1.a - 0.5 ) * 0.06 ) ) ) * smoothstep( 0.5, 0.62, g2.a ) * gD;',
    '   gF = 1.0 + ( g1.g - 0.5 ) * 0.24 * gD + ( g2.a - 0.5 ) * 0.36 - 0.34 * tr;',
    '   diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.33, 0.3, 0.25 ) * ( 0.8 + g1.g * 0.4 ), gS * 0.7 ); gF -= 0.25 * smoothstep( 0.635, 0.665, gM ) * ( 1.0 - gS );',
    '   diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.62, 0.6, 0.5 ), es * 0.7 );'].join('\n');
  // A marca da enchente. O barro pintado no vértice acaba numa régua (y = 1,3 no mundo todo); aqui ele sobe dela até uma beira torta,
  // com o risco escuro de onde a água parou e, embaixo, os riscos de quando foi baixando. Quem tomou a cheia (45, `marca`) vem com a
  // normal um tico mais curta (0,014) do que o tipo pede: `vCheia`. Reboco da rua: a cor do barro é a mesma do vértice; o resto, pelo tom que a face já tem.
  var MARCA = [
    ' float cA = vTipo > 4.25 && vTipo < 4.75 ? 1.0 : 0.0; if ( vCheia > 0.5 && gV > 0.5 && vGrao.y < 1.72 && vGrao.y > 0.52 - cA * 9.0 ) {', // cA: azulejo, que o vértice deixou limpo: uma película de barro até o chão
    '  float cL = texture2D( texGrao, vec2( gU.x * 0.105, 0.37 ) ).a, cR = texture2D( texGrao, vec2( gU.x * 0.9, gU.y * 0.05 + 0.7 ) ).a, cH = 1.36 + clamp( cL - 0.36, 0.0, 0.34 ) * 0.62 + ( cR - 0.5 ) * 0.1 + ( g1.a - 0.5 ) * 0.05, cY = vGrao.y - cH, cN = max( fwidth( vGrao.y ), 0.007 );',
    '  float cB = ( 1.0 - smoothstep( -0.012 - cN, 0.012 + cN, cY ) ) * max( smoothstep( 1.27, 1.325, vGrao.y ), cA * ( 0.55 + g2.a * 0.7 ) ), cP = vTipo > 5.25 && vTipo < 5.75 ? 1.0 : 0.0;',
    '  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.195, 0.138, 0.069 ) * mix( dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ) * 3.6, 1.0, cP ), cB * mix( 0.42, 0.66, cP ) );',
    '  float cG = 0.011 / cN; cG = min( cG, 1.0 ); diffuseColor.rgb *= 1.0 - ( 0.3 * exp( -pow( ( cY + 0.012 ) / ( 0.012 + cN ), 2.0 ) ) + 0.17 * exp( -pow( ( cY + 0.21 + ( g2.a - 0.5 ) * 0.1 ) / ( 0.009 + cN ), 2.0 ) ) + 0.13 * exp( -pow( ( cY + 0.44 - ( cL - 0.5 ) * 0.2 ) / ( 0.009 + cN ), 2.0 ) ) ) * cG;',
    '  diffuseColor.rgb *= 1.0 - 0.13 * smoothstep( 0.48, 0.7, cR ) * step( cY, 0.0 ) * smoothstep( 0.52, 1.1, vGrao.y );',
    ' }'].join('\n');
  // Os mesmos materiais com a textura de verdade (31, `Materiais`; só no pacote). O relevo entra por `gTorce`, como a onda da chapa.
  // Cada ponto lê UMA cor e UM relevo: primeiro se decide de que é feito (`mK`, a camada), depois se lê, depois cada ramo usa `corM` e `R`.
  // (Lendo dentro de cada ramo, a placa simulada gastava o dobro.)
  // Reboco: a tinta sai primeiro; onde a massa caiu, o tijolo. A quina é a inclinação da própria mancha: 1,5 mm de tinta, 13 mm de massa.
  var LER_MATERIAL = [
    ' float mK = -1.0, gM5 = 0.0; vec2 R = vec2( 0.0 ); vec3 corM = vec3( 1.0 ), bruta = corM;',
    ' if ( vTipo > 5.25 && vTipo < 5.75 ) { gM5 = mancha( gU, vGrao ) + ( g1.a - 0.5 ) * 0.22 + ( g1.g - 0.5 ) * 0.07; mK = gM5 > 0.74 ? 1.0 : 0.0; }',
    ' else if ( vTipo > 8.75 && vTipo < 9.75 ) mK = 3.0; else if ( vTipo > 5.75 && vTipo < 6.25 ) mK = 0.0; else if ( vTipo > 4.75 && vTipo < 5.25 ) mK = 2.0; else if ( vTipo > 3.25 && vTipo < 3.75 ) mK = 4.0; else if ( vTipo > 2.25 && vTipo < 2.75 ) mK = 8.0; else if ( vTipo > 1.25 && vTipo < 1.75 ) mK = vColor.g > vColor.r * 0.9 || vColor.b < vColor.r * 0.35 ? 6.0 : 5.0;', // barranco: capim (ou palha, pela cor) e terra
    // pedra: de lado ou de cima, conforme a face; a divisa é comida pelo grão, para não aparecer reta. `dg`: a diagonal que não estica a face. A direção vem da malha: de perto, a diferença entre pontos vizinhos (`gA`) arredonda e pontilha
    ' bool deCima = false; float dg = 0.8; vec2 uC = vec2( 0.0 ), uL = uC; if ( mK > 7.5 ) { ',
    '#ifdef FLAT_SHADED', ' vec3 nG = cross( dFdx( vGrao ), dFdy( vGrao ) );', '#else', ' vec3 nG = inverseTransformDirection( vNormal, viewMatrix );', '#endif',
    ' vec3 nA = abs( nG ); if ( nG.x * nG.z > 0.0 ) dg = -0.8; deCima = nA.y / ( nA.x + nA.y + nA.z + 1e-9 ) + ( g1.a - 0.5 ) * 0.5 > 0.52; uC = vGrao.xz * 0.25; uL = vec2( vGrao.x + vGrao.z * dg, vGrao.y ) * 0.25; gU = ( deCima ? uC : uL ) * 4.0; }',
    ' if ( mK > 4.5 && mK < 6.5 ) gU = vGrao.xz;',
    ' if ( mK > -0.5 ) { vec2 mM = mK > 7.5 ? vec2( 0.25 ) : mK > 3.5 ? vec2( 0.625 ) : mK > 2.5 ? vec2( 1.1111, 0.5556 ) : mK > 0.5 && mK < 1.5 ? vec2( 0.5682 ) : vec2( 0.41667 ); bool vira = vTipo > 9.25; vec3 u = vec3( ( vira ? gU.yx : gU ) * mM, mK );',
    '  if ( mK > 7.5 ) { if ( deCima ) { bruta = texture( matCor, vec3( uC, 8.0 ) ).rgb; R = texture( matRel, vec3( uC, 5.0 ) ).rg * 2.0 - 1.0; } else { bruta = texture( matCor, vec3( uL, 8.0 ) ).rgb; R = texture( matRel, vec3( uL, 5.0 ) ).rg * 2.0 - 1.0; } }',
    '  else { bruta = texture( matCor, u ).rgb; if ( mK < 4.5 ) R = texture( matRel, u ).rg * 2.0 - 1.0; } corM = bruta * 4.67; if ( vira ) R = R.yx; }', ''].join('\n');
  var REBOCO_DE_VERDADE = [
    '   float gM = gM5, gW = fwidth( gM ), gS = smoothstep( 0.648 - gW, 0.654 + gW, gM ), gT = step( 0.5, mK ), es = smoothstep( 0.5, 0.8, texture2D( texGrao, vec2( gU.x * 0.62, gU.y * 0.045 ) + 0.4 ).a );',
    '   gF = 1.0 + ( g2.a - 0.5 ) * 0.36; float cS = vCheia > 0.5 ? 1.0 - smoothstep( 1.2, 1.5, vGrao.y ) : 0.0;', // barro da cheia também no que descascou
    '   diffuseColor.rgb = gT > 0.5 ? bruta * mix( vec3( 1.0 ), vec3( 0.7, 0.56, 0.42 ), cS ) : mix( diffuseColor.rgb * mix( vec3( 1.0 ), corM, 0.85 ), vec3( 0.36, 0.325, 0.265 ) * corM * mix( vec3( 1.0 ), vec3( 0.62, 0.5, 0.36 ), cS ), gS * 0.88 );',
    '   vec2 ux = dFdx( gU ), uy = dFdy( gU ), gd = vec2( dFdx( gM ), dFdy( gM ) ); float de = ux.x * uy.y - ux.y * uy.x; vec2 gr = abs( de ) > 1e-12 ? vec2( uy.y * gd.x - ux.y * gd.y, ux.x * gd.y - uy.x * gd.x ) / de : vec2( 0.0 );',
    '   float q1 = ( gM - 0.651 ) / ( 0.005 + gW ), q2 = ( gM - 0.74 ) / ( 0.008 + gW ); vec2 be = -gr * ( 0.0016 / ( 0.005 + gW ) * exp( -q1 * q1 ) + 0.013 / ( 0.008 + gW ) * exp( -q2 * q2 ) ); be *= 1.0 / max( 1.0, length( be ) / 1.3 ); R += be;',
    '   gF *= 1.0 - 0.3 * exp( -q2 * q2 ) - 0.12 * exp( -q1 * q1 );', // a sombra na quina
    '   diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.62, 0.6, 0.5 ), es * 0.6 ); inclinar( R, gA );'].join('\n');
  // A pedra de verdade: a cor dela já traz líquen e água escorrida; aqui só o tom largo, que tira a repetição do ladrilho de 4 m.
  var ROCHA_DE_VERDADE = [
    '   float l3 = texture2D( texGrao, vec2( vGrao.x + vGrao.z * 0.8, vGrao.y ) * 0.083 + 0.3 ).a; gF = 1.55 * ( 1.0 + ( l3 - 0.5 ) * 0.7 ); diffuseColor.rgb *= corM;',
    '   gTorce = -( viewMatrix * vec4( ( deCima ? vec3( R.x, 0.0, R.y ) : vec3( R.x * 0.78, R.y, R.x * 0.775 * dg ) ) * 1.3, 0.0 ) ).xyz;'].join('\n');
  var INCLINAR = ['', 'void inclinar( vec2 s, vec3 a ) {', ' bool dy = a.y > max( a.x, a.z ); vec3 U = ! dy && a.x > a.z ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), V = dy ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 );',
    ' gTorce = -( viewMatrix * vec4( U * s.x + V * s.y, 0.0 ) ).xyz;', '}'].join('\n');
  var MADEIRA_DE_VERDADE = '   gF = 1.0 + ( g1.a - 0.5 ) * 0.3 + ( g2.a - 0.5 ) * 0.3; gB = 0.3; diffuseColor.rgb *= corM; inclinar( R, gA );';
  // Telha de capa e canal: o que corre para baixo é redondo. `gA` diz para que lado a água cai.
  var TELHA_DE_VERDADE = [
    '   bool paraX = gA.x > gA.z; float ac = ( paraX ? vGrao.z : vGrao.x ) / 0.25, al = paraX ? vGrao.x : vGrao.z, f = fract( ac ) - 0.5, gL = clamp( 1.4 - fwidth( ac ) * 3.0, 0.0, 1.0 ), ca = 1.0 - smoothstep( 0.27, 0.31, abs( f ) );',
    '   float s = ca > 0.5 ? f * 3.6 : ( f > 0.0 ? f - 0.5 : f + 0.5 ) * -3.4, gT = fract( sin( floor( ac ) * 12.98 + floor( al / 0.5 ) * 78.23 ) * 4375.5 );',
    '   gF = ( 1.0 + ( g2.a - 0.5 ) * 0.3 + ( gT - 0.5 ) * 0.34 * gL ) * mix( 1.0, mix( 0.62, 1.1, ca ) * ( 1.0 - 0.45 * smoothstep( 0.2, 0.3, abs( f ) ) * ca ), gL ); diffuseColor.rgb *= corM;',
    '   R += ( paraX ? vec2( 0.0, s ) : vec2( s, 0.0 ) ) * gL * 0.8; gTorce = -( viewMatrix * vec4( R.x, 0.0, R.y, 0.0 ) ).xyz;'].join('\n');
  function deVerdade(sh) {
    function por(a, b) { if (sh.fragmentShader.indexOf(a) < 0) throw new Error('grão: trecho não achado'); sh.fragmentShader = sh.fragmentShader.replace(a, function () { return b; }); }
    Materiais.ligar(sh, true); por(' gBrilho = 0.0;\nvec3 gTorce = vec3( 0.0 );', ' gBrilho = 0.0;\nvec3 gTorce = vec3( 0.0 );' + INCLINAR);
    por(MARCA, LER_MATERIAL + MARCA); por(REBOCO_DE_RUA, REBOCO_DE_VERDADE); por('/*TELHA*/', TELHA_DE_VERDADE); por('/*BARRANCO*/', 'gF = 0.75 + 0.5 * g3.a; diffuseColor.rgb *= corM;');
    var pa = sh.fragmentShader.indexOf('/*PEDRA*/'), pb = sh.fragmentShader.indexOf('/*FIM-PEDRA*/'); sh.fragmentShader = sh.fragmentShader.slice(0, pa) + ROCHA_DE_VERDADE + sh.fragmentShader.slice(pb);
    var a = sh.fragmentShader.indexOf('/*VEIO*/'), b = sh.fragmentShader.indexOf('/*FIM-VEIO*/'); sh.fragmentShader = sh.fragmentShader.slice(0, a) + MADEIRA_DE_VERDADE + sh.fragmentShader.slice(b);
    por('/*CIMENTO*/', 'gF = 1.0 + ( g2.a - 0.5 ) * 0.5 - 0.3 * smoothstep( 0.62, 0.7, g2.b ); diffuseColor.rgb *= corM; inclinar( R, gA );'); por('/*PINTADA*/', 'diffuseColor.rgb *= mix( vec3( 1.0 ), corM, 0.55 ); inclinar( R * 0.55, gA );');
  }
  function grao(sh) {
    sh.uniforms.texGrao = { value: typeof Mundo !== 'undefined' ? Mundo.texSolo : null };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrao;\nvarying float vTipo;\nvarying float vCheia;')
      .replace('#include <project_vertex>', ['#include <project_vertex>',
        '{ vec4 gP = vec4( transformed, 1.0 ); float gN = length( normal );',
        '#ifdef USE_INSTANCING', ' gP = instanceMatrix * gP;', '#endif',
        ' vGrao = ( modelMatrix * gP ).xyz; vTipo = gN > 1.4 ? gN : 1.0 + floor( ( 1.0 - gN ) * 20.0 + 0.5 ) * 0.5; gN = ( 1.0 - gN ) * 20.0; vCheia = gN > -0.4 && gN - floor( gN + 0.5 ) > 0.14 ? 1.0 : 0.0; }'].join('\n'));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D texGrao;\nvarying vec3 vGrao;\nvarying float vTipo;\nvarying float vCheia;\nfloat gBrilho = 0.0;\nvec3 gTorce = vec3( 0.0 );')
      .replace('#include <color_fragment>', ['#include <color_fragment>', '{',
        ' vec3 gA = abs( cross( dFdx( vGrao ), dFdy( vGrao ) ) ); vec2 gU = gA.y > max( gA.x, gA.z ) ? vGrao.xz : gA.x > gA.z ? vGrao.zy : vGrao.xy; float gV = gA.y > max( gA.x, gA.z ) ? 0.0 : 1.0;',
        ' vec4 g1 = texture2D( texGrao, gU * 0.83 ), g2 = texture2D( texGrao, gU * vec2( 0.13, 0.13 - 0.07 * gV ) + 0.37 );',
        ' float gF = 1.0 + ( g1.g - 0.5 ) * 0.2 + ( g2.a - 0.5 ) * 0.42;',
        MARCA,
        ' if ( vTipo > 8.25 ) {', // o que há dentro de casa. `gP2` = quanto de pó junta: em cima do que é deitado
        '  float gD = clamp( 1.0 - max( fwidth( gU.x ), fwidth( gU.y ) ) * 14.0, 0.0, 1.0 ), gP2 = ( 1.0 - gV ) * smoothstep( 0.36, 0.66, g2.a * 0.7 + g1.a * 0.3 ), gB = 0.0;',
        '  if ( vTipo > 9.75 ) {', // pano: a trama de perto, o amassado e a mancha de quem dormiu ali
        '   vec2 gQ = gU * 155.0; float gT = sin( gQ.x * 6.2832 ) * sin( gQ.y * 6.2832 ), gL = clamp( 1.0 - max( fwidth( gQ.x ), fwidth( gQ.y ) ) * 2.2, 0.0, 1.0 );',
        '   vec4 g3 = texture2D( texGrao, gU * 0.42 + 0.21 ); gF = 1.0 + gT * 0.16 * gL + ( g1.g - 0.5 ) * 0.22 * gD + ( g3.a - 0.5 ) * 0.5 - 0.26 * smoothstep( 0.6, 0.72, g3.a ) * ( 1.0 - smoothstep( 0.74, 0.86, g3.a ) );',
        '  } else if ( vTipo > 8.75 ) {', // madeira: veio comprido, poro fino, um nó aqui e ali
        '/*VEIO*/   vec2 gW = vTipo > 9.25 ? gU.yx : gU; float v1 = texture2D( texGrao, gW * vec2( 1.9, 0.12 ) + 0.17 ).a, v2 = texture2D( texGrao, gW * vec2( 7.0, 0.36 ) ).g;',
        '   vec2 gI = floor( gW * vec2( 2.3, 0.9 ) ), gC = ( fract( gW * vec2( 2.3, 0.9 ) ) - 0.5 ) * vec2( 0.44, 1.1 ); float gT = fract( sin( gI.x * 12.98 + gI.y * 78.23 ) * 4375.5 ), gR = length( gC * vec2( 1.0, 0.42 ) + ( gT - 0.5 ) * 0.1 );',
        '   float no = step( 0.62, gT ) * ( 1.0 - smoothstep( 0.012, 0.085, gR ) ), an = sin( ( gW.x * 34.0 + v1 * 9.0 + no * 5.0 ) * 2.2 );',
        '   gF = 1.0 + ( v1 - 0.5 ) * 0.62 + ( ( v2 - 0.5 ) * 0.42 + an * 0.07 - no * 0.3 ) * gD + ( g2.a - 0.5 ) * 0.22; gB = 0.3;',
        '   diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 1.08, 0.98, 0.86 ), clamp( ( v1 - 0.4 ) * 2.0, 0.0, 1.0 ) );/*FIM-VEIO*/',
        '  } else {', // liso: quase nada de grão, a mão suja e o escorrido
        '   float es = texture2D( texGrao, vec2( gU.x * 1.7, gU.y * 0.14 ) + 0.4 ).b * gV; gF = 1.0 + ( g2.a - 0.5 ) * 0.2 - 0.2 * smoothstep( 0.6, 0.85, es ) + ( g1.g - 0.5 ) * 0.05 * gD; gB = 0.75;',
        '  }',
        '  float gM = dot( diffuseColor.rgb, vec3( 0.34, 0.5, 0.16 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.12, 1.03, 0.86 ) * ( gM * 1.05 + 0.035 ), gP2 * 0.42 );',
        '#ifdef USE_FOG', // verniz e esmalte: de raspão clareiam. A normal vem da face (a guardada, dentro de casa, é uma só)
        '  float gK = 1.0 - abs( dot( normalize( vNevoa ), normalize( cross( dFdx( vGrao ), dFdy( vGrao ) ) ) ) ); gF *= 1.0 + gB * gK * gK * gK * ( 1.0 - gP2 );',
        '#endif',
        ' } else if ( vTipo > 6.75 ) {',
        '  vec4 g3 = texture2D( texGrao, gU * 0.31 + 0.13 ), g4 = texture2D( texGrao, gU * 1.7 + 0.4 ); gF = 1.0;',
        '  if ( vTipo < 7.5 ) {', // ferrugem: chapa nua no meio, a tinta estufada em volta; em pé, a água escorre por baixo dela
        '   float fe = g3.a * 0.72 + g3.b * 0.46 + ( g4.b - 0.5 ) * 0.36 + ( g2.a - 0.5 ) * 0.5, li = 0.87, nu = smoothstep( li, li + 0.05, fe );',
        '   vec3 cF = mix( vec3( 0.085, 0.034, 0.019 ), vec3( 0.26, 0.098, 0.036 ), g4.g );',
        '   float ri = texture2D( texGrao, vec2( gU.x * 2.6, gU.y * 0.16 ) ).b * gV;',
        '   diffuseColor.rgb = mix( diffuseColor.rgb, cF * 1.15, smoothstep( 0.62, 0.86, ri ) * smoothstep( li - 0.3, li, fe ) * 0.6 );',
        '   diffuseColor.rgb *= 1.0 - smoothstep( 0.5, 0.9, ri ) * 0.2 * smoothstep( 0.4, 0.68, g3.b ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.25, 0.215, 0.155 ), ( 1.0 - gV ) * ( 0.12 + 0.5 * smoothstep( 0.4, 0.72, g3.a * 0.6 + g4.a * 0.4 ) ) );',
        '   diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.62 + vec3( 0.05, 0.028, 0.014 ), smoothstep( li - 0.06, li - 0.01, fe ) ); diffuseColor.rgb = mix( diffuseColor.rgb, cF, nu );',
        '   gBrilho = 0.6 * ( 1.0 - nu ) * ( 0.55 + 0.45 * g4.a ) * ( 0.55 + 0.45 * gV );',
        '  } else {', // pó grosso nos cantos, e uma pancada em cada tantos vidros
        '   float po = 0.08 + 0.85 * smoothstep( 0.42, 0.8, g3.a * 0.75 + g4.g * 0.25 ); vec2 gI = floor( gU / 1.3 ), gC = gU - ( gI + 0.5 ) * 1.3; float gT = fract( sin( gI.x * 12.98 + gI.y * 78.23 ) * 4375.5 );',
        '   float gD = length( gC ), gG = atan( gC.y, gC.x ) + sin( gD * 13.0 + gT * 6.0 ) * 0.022, tr = ( 1.0 - smoothstep( 0.0, 0.014 + 0.007 / ( gD + 0.05 ), abs( fract( gG * 2.07 + gT ) - 0.5 ) ) ) * exp( -gD * 1.9 );',
        '   tr = max( tr, ( 1.0 - smoothstep( 0.0, 0.035, abs( fract( gD * 6.5 + abs( fract( gG * 2.07 + gT ) - 0.5 ) * 0.5 ) - 0.5 ) ) ) * exp( -gD * 4.0 ) ) * step( 0.45, gT ) * clamp( 1.6 - fwidth( gU.x + gU.y ) * 60.0, 0.0, 1.0 );',
        '   diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.19, 0.175, 0.14 ), po * 0.5 ) + tr * vec3( 0.3, 0.34, 0.34 ); gBrilho = 1.35 * ( 1.0 - po * 0.8 );',
        '  }',
        ' } else if ( vTipo > 1.25 ) {',
        '  float gD = clamp( 1.0 - max( fwidth( gU.x ), fwidth( gU.y ) ) * 9.0, 0.0, 1.0 );', // longe, a junta some antes de cintilar
        '  if ( vTipo > 6.25 ) {', // chapa trapezoidal de 20 cm, em folhas de 1 m por 2,4 m
        '   float gS = gU.x / 0.2, gR = fract( gS ), gL = clamp( 1.3 - fwidth( gS ) * 2.6, 0.0, 1.0 ), gY = gU.y / 2.4 + 0.31 * floor( gU.x ), gE = fract( gY );',
        '   float so = step( 0.08, gR ) * step( gR, 0.24 ) - step( 0.48, gR ) * step( gR, 0.64 ), va = step( 0.64, gR ) + step( gR, 0.08 ), gT = fract( sin( floor( gU.x ) * 12.98 + floor( gY ) * 78.23 ) * 4375.5 );',
        '   vec4 g3 = texture2D( texGrao, vec2( gU.x * 0.9, gU.y * 0.07 ) + 0.4 );',
        '   float gZ = sin( vGrao.x * 0.061 + 1.3 ) * sin( vGrao.z * 0.053 ), fe = g2.a * 0.62 + g3.a * 0.4 + ( g1.a - 0.5 ) * 0.42 + ( g1.g - 0.5 ) * 0.1 + 0.09 * exp( -gE * 4.0 ) + 0.05 * gZ - 0.05 * va, nu = smoothstep( 0.71, 0.78, fe );',
        '   gF = 1.0 + ( gT - 0.5 ) * 0.13 + ( g2.a - 0.5 ) * 0.34 - 0.2 * va * gL - 0.34 * ( 1.0 - smoothstep( 0.004, 0.012, gE ) ) * gD - 0.2 * smoothstep( 0.5, 0.8, g3.a );',
        '   diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.72, 0.5, 0.36 ), smoothstep( 0.55, 0.74, fe ) * 0.6 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.074, 0.038 ) * ( 0.55 + g1.g * 0.9 ), nu * 0.8 );',
        '   vec3 nM = normalize( cross( dFdx( vGrao ), dFdy( vGrao ) ) ); gTorce = ( viewMatrix * vec4( nM.z, 0.0, -nM.x, 0.0 ) ).xyz * so * gL * 0.95;',
        '  } else if ( vTipo > 5.25 && vTipo < 5.75 ) {', // reboco da rua
        REBOCO_DE_RUA,
        '  } else if ( vTipo > 4.25 && vTipo < 4.75 ) {', // azulejo de 15 cm: junta encardida, um trincado, um que caiu
        '   vec2 gI = floor( gU / 0.15 ), gC = fract( gU / 0.15 ) - 0.5, gQ = abs( gC ), gJ = max( fwidth( gU ) / 0.15, 0.012 ); float gT = fract( sin( gI.x * 12.98 + gI.y * 78.23 ) * 4375.5 ), ju = max( smoothstep( 0.475 - gJ.x, 0.475 + gJ.x, gQ.x ) * min( 1.0, 0.09 / gJ.x ), smoothstep( 0.475 - gJ.y, 0.475 + gJ.y, gQ.y ) * min( 1.0, 0.09 / gJ.y ) ), ca = step( 0.955, gT );',
        '   float tr = step( 0.85, gT ) * ( 1.0 - ca ) * ( 1.0 - smoothstep( 0.008, 0.03, abs( gC.x + gC.y * ( gT * 9.0 - 8.3 ) + ( g1.g - 0.5 ) * 0.12 ) ) );',
        '   gF = 1.0 + ( gT - 0.5 ) * 0.09 + ( g2.a - 0.5 ) * 0.3 - ( ju * 0.4 + tr * 0.3 ) * mix( 0.25, 1.0, gD ) + ( 1.0 - ju ) * 0.12 * smoothstep( 0.1, 0.5, gC.y - gC.x ) * gD;',
        '   diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.78, 0.7, 0.58 ), max( ca, smoothstep( 0.55, 0.8, g2.b ) * 0.4 ) );',
        '  } else if ( vTipo > 3.25 && vTipo < 3.75 ) {/*TELHA*/', // telha: sem a textura, o grão de sempre
        '  } else if ( vTipo < 1.75 ) {', // terra com capim ralo, sempre vista de cima: na encosta a projeção não troca de lado
        '   vec2 gK = vGrao.xz + vGrao.y * vec2( 0.45, 0.6 ); vec4 g3 = texture2D( texGrao, gK * 0.31 ), g4 = texture2D( texGrao, gK * 1.7 ); float gM = smoothstep( 0.5, 0.72, g3.a * 0.75 + g4.a * 0.3 );',
        '   gF = 1.0 + ( g4.g - 0.5 ) * 0.5 + ( g4.a - 0.5 ) * 0.5 + ( g3.a - 0.5 ) * 0.5; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.24, 0.165, 0.098 ), gM * 0.55 );/*BARRANCO*/',
        '  } else if ( vTipo > 2.25 && vTipo < 2.75 ) {', // pedra: as duas projeções se misturam aos poucos, sem emenda; líquen claro e a água que escorreu
        '/*PEDRA*/   float gW = smoothstep( 0.25, 0.7, gA.y / ( gA.x + gA.y + gA.z + 1e-9 ) ); vec2 gK = vec2( vGrao.x + vGrao.z * 0.8, vGrao.y ), gK2 = vGrao.xz; vec4 g3 = mix( texture2D( texGrao, gK * vec2( 0.21, 0.09 ) ), texture2D( texGrao, gK2 * 0.17 + 0.3 ), gW ), g4 = mix( texture2D( texGrao, gK * 0.9 ), texture2D( texGrao, gK2 * 0.9 ), gW );',
        '   gF = 1.6 + ( g4.b - 0.4 ) * 0.5 + ( g4.g - 0.5 ) * 0.25 + ( g3.a - 0.5 ) * 0.7 - 0.22 * smoothstep( 0.58, 0.68, g3.a * 0.7 + g4.a * 0.3 ) * ( 1.0 - gW ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.3, 0.31, 0.23 ), smoothstep( 0.6, 0.74, g3.b * 0.4 + g4.a * 0.6 ) * 0.36 );/*FIM-PEDRA*/',
        '  } else if ( vTipo < 2.5 ) {', // taco: réguas de 14 cm, cada uma de um tom, com o veio ao comprido
        '   float gL = floor( gU.x / 0.14 ), gC = gU.y / 1.1 + fract( gL * 0.37 ) * 7.0; vec2 gQ = vec2( fract( gU.x / 0.14 ), fract( gC ) );',
        '   float gT = fract( sin( gL * 12.98 + floor( gC ) * 78.23 ) * 4375.5 ), gW = texture2D( texGrao, vec2( gU.x * 2.9 + gT, gU.y * 0.17 ) ).a;',
        '   gF = 1.0 + ( g2.a - 0.5 ) * 0.5 + ( ( gT - 0.5 ) * 0.3 + ( gW - 0.5 ) * 0.5 - 0.42 * max( 1.0 - smoothstep( 0.0, 0.09, min( gQ.x, 1.0 - gQ.x ) ), 1.0 - smoothstep( 0.0, 0.012, min( gQ.y, 1.0 - gQ.y ) ) ) ) * gD;',
        '  } else if ( vTipo < 4.5 ) {', // ladrilho de 50 cm: junta escura, um ou outro mais gasto
        '   vec2 gI = floor( gU * 2.0 ), gQ = abs( fract( gU * 2.0 ) - 0.5 ); float gT = fract( sin( gI.x * 12.98 + gI.y * 78.23 ) * 4375.5 ), gX = mod( gI.x + gI.y, 2.0 );',
        '   gF = 1.0 + ( g2.a - 0.5 ) * 0.5 + ( g1.g - 0.5 ) * 0.1 + ( ( gT - 0.5 ) * 0.13 + ( vTipo < 3.5 ? gX * 0.34 - 0.17 : 0.0 ) - 0.34 * smoothstep( 0.478, 0.492, max( gQ.x, gQ.y ) ) ) * mix( 0.35, 1.0, gD );',
        '  } else if ( vTipo < 5.5 ) { gF = 1.0 + ( g1.g - 0.5 ) * 0.34 + ( g2.a - 0.5 ) * 0.8 - 0.3 * smoothstep( 0.62, 0.7, g2.b ); /*CIMENTO*/', // cimento manchado
        '  } else {', // parede pintada: mancha larga, rolo da tinta e o reboco à mostra onde a tinta soltou
        '   float gM = g2.a + ( g1.a - 0.5 ) * 0.35, gS = smoothstep( 0.745, 0.76, gM ); gF = 1.0 + ( g1.g - 0.5 ) * 0.09 + ( g2.a - 0.5 ) * 0.4;',
        '   float gV = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.25 + gV * 0.3, vec3( 0.36, 0.33, 0.28 ), smoothstep( 0.05, 0.24, gV ) ) * ( 0.8 + g1.g * 0.4 ), gS * 0.6 ); gF -= 0.22 * smoothstep( 0.72, 0.745, gM ) * ( 1.0 - gS ); /*PINTADA*/',
        '  }', ' }', ' diffuseColor.rgb *= gF;', '}'].join('\n'))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + gTorce );')
      .replace('#include <opaque_fragment>', ['#ifdef USE_FOG', 'if ( gBrilho > 0.0 ) {', // o céu na lata e no vidro; abaixo do horizonte, o chão
        ' vec3 vW = normalize( vNevoa ), nW = inverseTransformDirection( normal, viewMatrix ), rW = reflect( vW, nW ); float fr = 1.0 - max( -dot( vW, nW ), 0.0 ); fr *= fr; fr *= fr;',
        ' vec3 cr = ceuCor( vec3( rW.x, max( rW.y, 0.02 ), rW.z ) ); cr *= cr * ( rW.y < 0.0 ? 0.28 : ( 0.45 + 0.55 * smoothstep( 0.0, 0.25, rW.y ) ) );',
        ' outgoingLight += cr * gBrilho * ( 0.07 + 0.55 * fr );', '}', '#endif', '#include <opaque_fragment>'].join('\n'));
    if (Materiais.ligado) deVerdade(sh);
  }
  // De que é feito, pela cor pedida na malha: vale para tudo o que passa por `registrar` (35) e pelas peças de prédio.
  var FEITO_DE = Object.create(null);
  function feitoDe(tipo, cores) { cores.forEach(function (c) { FEITO_DE[c] = tipo; }); }
  // O sentido do veio de cada triângulo de madeira: o do lado mais comprido da tábua.
  function veio(o, i) {
    var a = i * 3, k, m = [1e9, 1e9, 1e9], M = [-1e9, -1e9, -1e9], ny = Math.abs(o.n[a + 1]);
    for (k = 0; k < 9; k++) { m[k % 3] = Math.min(m[k % 3], o.p[a + k]); M[k % 3] = Math.max(M[k % 3], o.p[a + k]); }
    var x = M[0] - m[0], y = M[1] - m[1], z = M[2] - m[2], t = (ny > 0.7 ? x > z : Math.max(x, z) > y * 1.1) ? 9.5 : 9;
    for (k = 0; k < 9; k++) o.n[a + k] *= t;
  }
  /** Tudo o que entrou na obra desde o vértice `i0` (de 0 em diante, em `o.p`) é de madeira. */
  function madeirar(o, i0) { for (var i = i0 / 3; i < o.p.length / 3; i += 3) veio(o, i); }
  /** A obra inteira é pedra (2,5). O sombreador dela clareia 1,55 vez, então a cor pedida desce na mesma conta. */
  function empedrar(o) { for (var i = 0; i < o.c.length; i++) o.c[i] /= 1.55; superficie(o, 0, 2.5); }
  /** Marca as normais que entraram na obra desde `i0` com o tipo de superfície do grão. */
  function superficie(o, i0, tipo) { for (var i = i0; i < o.n.length; i++) o.n[i] *= tipo; }
  function material(familia) {
    var m = materiais[familia];
    if (!m) {
      m = new THREE.MeshLambertMaterial({ vertexColors: true });
      m.name = 'malhas-' + familia;
      if (familia === 'cenario') m.onBeforeCompile = grao;
      materiais[familia] = m;
    }
    return m;
  }

  // Cor de vértice é linear: THREE.Color(hex) já converte do sRGB de tela.
  function rgb(hex) {
    var c = coresLineares[hex];
    if (!c) { var k = new THREE.Color(hex); c = coresLineares[hex] = [k.r, k.g, k.b]; }
    return c;
  }

  // ── a obra: acumula triângulos soltos com cor ────────────────────────────────────────────
  function Obra() {
    this.p = []; this.n = []; this.c = [];
    this.faces = 0;          // conta faces para a variação de tom ser determinística
    this.variacao = 0.07;    // quanto o tom de cada face foge do tom pedido
    this.m = null;           // Matrix4 aplicada a tudo o que entrar (ou null)
  }

  function transformar(o, x, y, z, rx, ry, rz) {
    if (!o.m) o.m = new THREE.Matrix4();
    _m4.makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    o.m.makeTranslation(x, y, z).multiply(_m4);
  }
  function semTransformar(o) { o.m = null; }

  // Uma face plana e convexa. `pts` = [x,y,z, x,y,z, ...]. O ponto (ix,iy,iz) fica DENTRO do
  // sólido: a face é virada para fora dele, então nenhuma primitiva depende de acertar a ordem
  // dos vértices à mão (face invertida some com o descarte de costas).
  function face(o, pts, quantos, cor, ix, iy, iz) {
    var i, k;
    if (o.m) {
      for (i = 0; i < quantos; i++) {
        _v3.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]).applyMatrix4(o.m);
        pts[i * 3] = _v3.x; pts[i * 3 + 1] = _v3.y; pts[i * 3 + 2] = _v3.z;
      }
      _v3.set(ix, iy, iz).applyMatrix4(o.m); ix = _v3.x; iy = _v3.y; iz = _v3.z;
    }
    // normal pelo método de Newell: aguenta ponto repetido (cone = cilindro de raio zero)
    var nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
    for (i = 0; i < quantos; i++) {
      k = (i + 1) % quantos;
      var ax = pts[i * 3], ay = pts[i * 3 + 1], az = pts[i * 3 + 2];
      var bx = pts[k * 3], by = pts[k * 3 + 1], bz = pts[k * 3 + 2];
      nx += (ay - by) * (az + bz); ny += (az - bz) * (ax + bx); nz += (ax - bx) * (ay + by);
      cx += ax; cy += ay; cz += az;
    }
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-10) return;
    nx /= l; ny /= l; nz /= l; cx /= quantos; cy /= quantos; cz /= quantos;
    var virar = (nx * (cx - ix) + ny * (cy - iy) + nz * (cz - iz)) < 0;
    if (virar) { nx = -nx; ny = -ny; nz = -nz; }
    // leve variação de tom por face, para o plano não ficar chapado
    o.faces++;
    var s = Math.sin(o.faces * 12.9898) * 43758.5453; s -= Math.floor(s);
    var f = 1 + o.variacao * (s * 2 - 1);
    var c = rgb(cor), r = c[0] * f, g = c[1] * f, b = c[2] * f;
    for (i = 1; i < quantos - 1; i++) {
      var j = virar ? i + 1 : i, m = virar ? i : i + 1;
      var e1x = pts[j * 3] - pts[0], e1y = pts[j * 3 + 1] - pts[1], e1z = pts[j * 3 + 2] - pts[2];
      var e2x = pts[m * 3] - pts[0], e2y = pts[m * 3 + 1] - pts[1], e2z = pts[m * 3 + 2] - pts[2];
      var tx = e1y * e2z - e1z * e2y, ty = e1z * e2x - e1x * e2z, tz = e1x * e2y - e1y * e2x;
      if (tx * tx + ty * ty + tz * tz < 1e-16) continue;    // triângulo sem área
      o.p.push(pts[0], pts[1], pts[2], pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2], pts[m * 3], pts[m * 3 + 1], pts[m * 3 + 2]);
      o.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      o.c.push(r, g, b, r, g, b, r, g, b);
      if (o.v) o.v.push(virar ? 1 : 0);      // quem casa duas posições da mesma malha precisa saber a ordem dos cantos (34: viva)
      if (o.h) o.h.push(cor, cor, cor);                       // quem quer saber de que é feita cada face (armas)
    }
  }

  // Caixa com centro em (x,y,z). `mascara` escolhe as faces: 1 +X, 2 −X, 4 +Y, 8 −Y, 16 +Z, 32 −Z
  // (face que ninguém vê não gasta triângulo).
  function cx(o, x, y, z, lx, ly, lz, cor, mascara) {
    var a = x - lx / 2, b = x + lx / 2, c = y - ly / 2, d = y + ly / 2, e = z - lz / 2, f = z + lz / 2;
    var q = mascara === undefined ? 63 : mascara, P = _pts;
    if (q & 1) { P[0] = b; P[1] = c; P[2] = f; P[3] = b; P[4] = c; P[5] = e; P[6] = b; P[7] = d; P[8] = e; P[9] = b; P[10] = d; P[11] = f; face(o, P, 4, cor, x, y, z); }
    if (q & 2) { P[0] = a; P[1] = c; P[2] = e; P[3] = a; P[4] = c; P[5] = f; P[6] = a; P[7] = d; P[8] = f; P[9] = a; P[10] = d; P[11] = e; face(o, P, 4, cor, x, y, z); }
    if (q & 4) { P[0] = a; P[1] = d; P[2] = f; P[3] = b; P[4] = d; P[5] = f; P[6] = b; P[7] = d; P[8] = e; P[9] = a; P[10] = d; P[11] = e; face(o, P, 4, cor, x, y, z); }
    if (q & 8) { P[0] = a; P[1] = c; P[2] = e; P[3] = b; P[4] = c; P[5] = e; P[6] = b; P[7] = c; P[8] = f; P[9] = a; P[10] = c; P[11] = f; face(o, P, 4, cor, x, y, z); }
    if (q & 16) { P[0] = a; P[1] = c; P[2] = f; P[3] = b; P[4] = c; P[5] = f; P[6] = b; P[7] = d; P[8] = f; P[9] = a; P[10] = d; P[11] = f; face(o, P, 4, cor, x, y, z); }
    if (q & 32) { P[0] = b; P[1] = c; P[2] = e; P[3] = a; P[4] = c; P[5] = e; P[6] = a; P[7] = d; P[8] = e; P[9] = b; P[10] = d; P[11] = e; face(o, P, 4, cor, x, y, z); }
  }
  // Caixa pelos limites (mais fácil de ler nas peças da grade).
  function cl(o, x0, y0, z0, x1, y1, z1, cor, mascara) {
    cx(o, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, cor, mascara);
  }

  // Polígono convexo 2D [u,v, u,v, ...] extrudado de a0 a a1. eixo 'z': (x=u, y=v, z=a);
  // eixo 'x': (x=a, y=v, z=u), que é o perfil lateral de um carro; eixo 'y': (x=u, y=a, z=v).
  // `lados[i]` troca a cor da aresta i (false = não desenha); `tampas`: 1 a de a0, 2 a de a1.
  function perfil(o, pts, a0, a1, eixo, cor, corTampa, lados, tampas) {
    var n = pts.length / 2, i, k, P = _pts, cu = 0, cv = 0, am = (a0 + a1) / 2;
    for (i = 0; i < n; i++) { cu += pts[i * 2]; cv += pts[i * 2 + 1]; }
    cu /= n; cv /= n;
    function por(j, u, v, a) {
      if (eixo === 'x') { P[j * 3] = a; P[j * 3 + 1] = v; P[j * 3 + 2] = u; }
      else if (eixo === 'y') { P[j * 3] = u; P[j * 3 + 1] = a; P[j * 3 + 2] = v; }
      else { P[j * 3] = u; P[j * 3 + 1] = v; P[j * 3 + 2] = a; }
    }
    var ix = eixo === 'x' ? am : cu, iy = eixo === 'x' ? cv : (eixo === 'y' ? am : cv), iz = eixo === 'x' ? cu : (eixo === 'y' ? cv : am);
    for (i = 0; i < n; i++) {
      var cl2 = lados && lados[i] !== undefined && lados[i] !== null ? lados[i] : cor;
      if (cl2 === false) continue;
      k = (i + 1) % n;
      por(0, pts[i * 2], pts[i * 2 + 1], a0); por(1, pts[k * 2], pts[k * 2 + 1], a0);
      por(2, pts[k * 2], pts[k * 2 + 1], a1); por(3, pts[i * 2], pts[i * 2 + 1], a1);
      face(o, P, 4, cl2, ix, iy, iz);
    }
    var t = tampas === undefined ? 3 : tampas, ct = corTampa === undefined || corTampa === null ? cor : corTampa;
    if (t & 1) { for (i = 0; i < n; i++) por(i, pts[i * 2], pts[i * 2 + 1], a0); face(o, P, n, ct, ix, iy, iz); }
    if (t & 2) { for (i = 0; i < n; i++) por(i, pts[i * 2], pts[i * 2 + 1], a1); face(o, P, n, ct, ix, iy, iz); }
  }

  // Tronco de cone de `lados` faces, base em (x,y,z), subindo `h` pelo eixo ('y' padrão, 'x', 'z').
  // rb/rt = raio da base/topo (zero vira ponta). `tampas`: 1 base, 2 topo.
  function cil(o, x, y, z, rb, rt, h, lados, cor, eixo, tampas, giro, corTampa) {
    var i, P = _pts, g = giro || 0, t = tampas === undefined ? 3 : tampas;
    function por(j, ang, r, a) {
      var c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      if (eixo === 'x') { P[j * 3] = x + a; P[j * 3 + 1] = y + c; P[j * 3 + 2] = z + s; }
      else if (eixo === 'z') { P[j * 3] = x + c; P[j * 3 + 1] = y + s; P[j * 3 + 2] = z + a; }
      else { P[j * 3] = x + c; P[j * 3 + 1] = y + a; P[j * 3 + 2] = z + s; }
    }
    var ix = x + (eixo === 'x' ? h / 2 : 0), iy = y + (eixo === 'x' || eixo === 'z' ? 0 : h / 2), iz = z + (eixo === 'z' ? h / 2 : 0);
    for (i = 0; i < lados; i++) {
      var a0 = g + i * DOIS_PI / lados, a1 = g + (i + 1) * DOIS_PI / lados;
      por(0, a0, rb, 0); por(1, a1, rb, 0); por(2, a1, rt, h); por(3, a0, rt, h);
      face(o, P, 4, cor, ix, iy, iz);
    }
    var ct = corTampa === undefined ? cor : corTampa;
    if ((t & 1) && rb > 0) { for (i = 0; i < lados; i++) por(i, g + i * DOIS_PI / lados, rb, 0); face(o, P, lados, ct, ix, iy, iz); }
    if ((t & 2) && rt > 0) { for (i = 0; i < lados; i++) por(i, g + i * DOIS_PI / lados, rt, h); face(o, P, lados, ct, ix, iy, iz); }
  }

  // Barra de seção la × lb entre dois pontos: canos, quadros de bicicleta, escoras, braços de poste.
  function barra(o, x1, y1, z1, x2, y2, z2, la, lb, cor) {
    var dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < 1e-6) return;
    dx /= l; dy /= l; dz /= l;
    // u = perpendicular horizontal (ou X, se a barra é vertical); v = d × u
    var ux, uy, uz;
    if (Math.abs(dy) > 0.95) { ux = 1; uy = 0; uz = 0; } else { ux = dz; uy = 0; uz = -dx; }
    var ul = Math.sqrt(ux * ux + uy * uy + uz * uz); ux /= ul; uy /= ul; uz /= ul;
    var vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    var vl = Math.sqrt(vx * vx + vy * vy + vz * vz); vx /= vl; vy /= vl; vz /= vl;
    ux *= la / 2; uy *= la / 2; uz *= la / 2; vx *= lb / 2; vy *= lb / 2; vz *= lb / 2;
    var Q = [], s, i;
    for (i = 0; i < 8; i++) {
      var bx = i < 4 ? x1 : x2, by = i < 4 ? y1 : y2, bz = i < 4 ? z1 : z2;
      var su = (i & 1) ? 1 : -1, sv = (i & 2) ? 1 : -1;
      Q.push(bx + su * ux + sv * vx, by + su * uy + sv * vy, bz + su * uz + sv * vz);
    }
    var F = [0, 1, 3, 2, 4, 5, 7, 6, 0, 1, 5, 4, 2, 3, 7, 6, 0, 2, 6, 4, 1, 3, 7, 5], P = _pts;
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, mz = (z1 + z2) / 2;
    for (s = 0; s < 6; s++) {
      for (i = 0; i < 4; i++) { var q = F[s * 4 + i]; P[i * 3] = Q[q * 3]; P[i * 3 + 1] = Q[q * 3 + 1]; P[i * 3 + 2] = Q[q * 3 + 2]; }
      face(o, P, 4, cor, mx, my, mz);
    }
  }

  // Bolha de 3 anéis: copa de árvore, arbusto, pedra. `irregular` (0..0.4) amassa os anéis.
  var BOLHA_T = [-1, -0.5, 0.1, 0.65, 1], BOLHA_R = [0, 0.78, 1, 0.68, 0];
  function bolha(o, x, y, z, rx, ry, rz, lados, cor, irregular, semente) {
    var aneis = [], a, i, P = _pts, irr = irregular || 0, sem = semente || 1;
    for (a = 0; a < 5; a++) {
      var an = [];
      for (i = 0; i < lados; i++) {
        var s = Math.sin((a * 17 + i * 31 + sem * 7) * 12.9898) * 43758.5453; s -= Math.floor(s);
        var f = 1 + irr * (s * 2 - 1), ang = (i + (a & 1) * 0.5) * DOIS_PI / lados;
        an.push(x + Math.cos(ang) * rx * BOLHA_R[a] * f, y + BOLHA_T[a] * ry * (a === 0 || a === 4 ? 1 : f), z + Math.sin(ang) * rz * BOLHA_R[a] * f);
      }
      aneis.push(an);
    }
    for (a = 0; a < 4; a++) {
      var A = aneis[a], B = aneis[a + 1];
      for (i = 0; i < lados; i++) {
        var k = (i + 1) % lados;
        if (a === 0) { P[0] = A[0]; P[1] = A[1]; P[2] = A[2]; P[3] = B[i * 3]; P[4] = B[i * 3 + 1]; P[5] = B[i * 3 + 2]; P[6] = B[k * 3]; P[7] = B[k * 3 + 1]; P[8] = B[k * 3 + 2]; face(o, P, 3, cor, x, y, z); continue; }
        if (a === 3) { P[0] = A[i * 3]; P[1] = A[i * 3 + 1]; P[2] = A[i * 3 + 2]; P[3] = A[k * 3]; P[4] = A[k * 3 + 1]; P[5] = A[k * 3 + 2]; P[6] = B[0]; P[7] = B[1]; P[8] = B[2]; face(o, P, 3, cor, x, y, z); continue; }
        // anéis amassados não são planos: dois triângulos por lado
        P[0] = A[i * 3]; P[1] = A[i * 3 + 1]; P[2] = A[i * 3 + 2]; P[3] = A[k * 3]; P[4] = A[k * 3 + 1]; P[5] = A[k * 3 + 2]; P[6] = B[i * 3]; P[7] = B[i * 3 + 1]; P[8] = B[i * 3 + 2];
        face(o, P, 3, cor, x, y, z);
        P[0] = A[k * 3]; P[1] = A[k * 3 + 1]; P[2] = A[k * 3 + 2]; P[3] = B[k * 3]; P[4] = B[k * 3 + 1]; P[5] = B[k * 3 + 2]; P[6] = B[i * 3]; P[7] = B[i * 3 + 1]; P[8] = B[i * 3 + 2];
        face(o, P, 3, cor, x, y, z);
      }
    }
  }

  // Acaso repetível de 0 a 1 a partir de um número.
  function acaso(n) { var s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); }
  function acaso3(i, j, k) { var s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }
  // Ruído suave no espaço, de 0 a 1: manchas que atravessam as faces sem emenda.
  /** Pedra gasta: esfera de `lados` x `n` anéis puxada por ruído largo e fino, com faces cortadas. Mais redonda que a bolha. */
  function pedra(o, x, y, z, rx, ry, rz, lados, n, cor, irr, sem) {
    var A = [], i, k, P = _pts, i0 = o.p.length / 3;
    function em(a, k) { return a < 1 ? A[0][0] : a >= n ? A[n][0] : A[a][k % lados]; }
    for (i = 0; i <= n; i++) { A.push([]); for (k = 0; k < (i && i < n ? lados : 1); k++) {
      var t = Math.PI * i / n, g = (k + (i & 1) * 0.5) * DOIS_PI / lados, a = Math.sin(t) * Math.cos(g), b = Math.cos(t), c = Math.sin(t) * Math.sin(g), f = 1 + irr * ((ruido(a * 1.3 + sem, b * 1.3 + sem * 3, c * 1.3) - 0.5) * 1.7 + (ruido(a * 3.6 + sem * 5, b * 3.6, c * 3.6 + sem) - 0.5) * 0.7);
      var e = 0.35 * Math.sin(sem * 2.1), d = a * Math.cos(sem) * 0.92 + c * Math.sin(sem) * 0.92 + b * e; if (d * f > 0.88) f = 0.88 / d; // o lado que lascou
      A[i].push([x + a * rx * f, y + b * ry * f, z + c * rz * f]); } }
    function tri(p, q, r) { for (var j = 0; j < 3; j++) { P[j] = p[j]; P[3 + j] = q[j]; P[6 + j] = r[j]; } face(o, P, 3, cor, x, y, z); }
    for (i = 0; i < n; i++) for (k = 0; k < lados; k++) { var s = i & 1, p = em(i, k), q = em(i, k + 1), r = em(i + 1, k), u = em(i + 1, k + 1); if (!i) tri(p, r, u); else if (i === n - 1) tri(p, q, r); else if (s) { tri(p, q, u); tri(p, u, r); } else { tri(p, q, r); tri(q, u, r); } }
    suavizar(o, i0, 1.9);
  }
  function ruido(x, y, z) {
    var i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    function f(a, b, c) { return acaso3(i + a, j + b, k + c); }
    var a0 = (f(0, 0, 0) * (1 - u) + f(1, 0, 0) * u) * (1 - v) + (f(0, 1, 0) * (1 - u) + f(1, 1, 0) * u) * v;
    var a1 = (f(0, 0, 1) * (1 - u) + f(1, 0, 1) * u) * (1 - v) + (f(0, 1, 1) * (1 - u) + f(1, 1, 1) * u) * v;
    return a0 * (1 - w) + a1 * w;
  }

  // Forma torneada: anéis [a, u, v, ru, rv, cor, n] ao longo do eixo ('y': x=u, z=v; 'z': x=u, y=v;
  // 'x': z=u, y=v), ligados por faces. `n` é a superelipse: 2 = redondo, 4 = quase caixa. A cor do
  // anel vale do anel até o próximo. op: giro, tampas (1 base, 2 topo), arco [i0, i1] (só alguns
  // lados), suave (radianos: funde as normais até esse ângulo), ajustar(anel, i, p) mexe no ponto,
  // miolo [x,y,z] = ponto de dentro para todas as faces (forma côncava, como a calota de uma roda).
  function torno(o, eixo, lados, aneis, op) {
    op = op || {};
    var g = op.giro || 0, t = op.tampas === undefined ? 3 : op.tampas, T = [], a, i, k, P = _pts, inicio = o.p.length / 3;
    for (a = 0; a < aneis.length; a++) {
      var A = aneis[a], ex = 2 / (A[6] || 2), linha = [];
      for (i = 0; i < lados; i++) {
        var ang = g + i * DOIS_PI / lados, c = Math.cos(ang), s = Math.sin(ang);
        if (ex !== 1) { c = (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), ex); s = (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), ex); }
        var u = A[1] + c * A[3], v = A[2] + s * A[4], p = eixo === 'y' ? [u, A[0], v] : (eixo === 'z' ? [u, v, A[0]] : [A[0], v, u]);
        if (op.ajustar) op.ajustar(a, i, p);
        linha.push(p);
      }
      T.push(linha);
    }
    function centro(q) { var L = T[q], x = 0, y = 0, z = 0; for (var j = 0; j < lados; j++) { x += L[j][0]; y += L[j][1]; z += L[j][2]; } return [x / lados, y / lados, z / lados]; }
    function por(j, p) { P[j * 3] = p[0]; P[j * 3 + 1] = p[1]; P[j * 3 + 2] = p[2]; }
    var i0 = op.arco ? op.arco[0] : 0, i1 = op.arco ? op.arco[1] : lados;
    for (a = 0; a < T.length - 1; a++) {
      var c0 = centro(a), c1 = centro(a + 1), mx = (c0[0] + c1[0]) / 2, my = (c0[1] + c1[1]) / 2, mz = (c0[2] + c1[2]) / 2;
      if (op.miolo) { mx = op.miolo[0]; my = op.miolo[1]; mz = op.miolo[2]; }
      for (i = i0; i < i1; i++) {
        k = (i + 1) % lados; var j = i % lados;
        por(0, T[a][j]); por(1, T[a][k]); por(2, T[a + 1][k]); por(3, T[a + 1][j]);
        face(o, P, 4, aneis[a][5], mx, my, mz);
      }
    }
    var n = T.length - 1, cb = centro(0), ct = centro(n);
    if (t & 1) { for (i = 0; i < lados; i++) por(i, T[0][i]); var d0 = centro(1); face(o, P, lados, aneis[0][5], cb[0] * 0.5 + d0[0] * 0.5, cb[1] * 0.5 + d0[1] * 0.5, cb[2] * 0.5 + d0[2] * 0.5); }
    if (t & 2) { for (i = 0; i < lados; i++) por(i, T[n][i]); var d1 = centro(n - 1); face(o, P, lados, aneis[n][5] || aneis[n - 1][5], ct[0] * 0.5 + d1[0] * 0.5, ct[1] * 0.5 + d1[1] * 0.5, ct[2] * 0.5 + d1[2] * 0.5); }
    if (op.suave) suavizar(o, inicio, op.suave);
  }

  // Tubo por uma linha de pontos [x, y, z, raio]: tronco torto, galho, cano curvo, arame.
  function galho(o, pts, lados, cor, op) {
    op = op || {};
    var i, k, a, n = pts.length, P = _pts, inicio = o.p.length / 3, aneis = [];
    var ux = 1, uy = 0, uz = 0;
    for (a = 0; a < n; a++) {
      var A = pts[Math.max(0, a - 1)], B = pts[Math.min(n - 1, a + 1)], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
      var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l;
      if (a === 0 && Math.abs(dx) > 0.9) { ux = 0; uz = 1; }
      var e = ux * dx + uy * dy + uz * dz; ux -= dx * e; uy -= dy * e; uz -= dz * e;
      l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l;
      var vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, linha = [], g = op.giro || 0;
      for (i = 0; i < lados; i++) {
        var c = Math.cos(g + i * DOIS_PI / lados) * pts[a][3], s = Math.sin(g + i * DOIS_PI / lados) * pts[a][3];
        linha.push(pts[a][0] + ux * c + vx * s, pts[a][1] + uy * c + vy * s, pts[a][2] + uz * c + vz * s);
      }
      aneis.push(linha);
    }
    function por(j, L, q) { P[j * 3] = L[q * 3]; P[j * 3 + 1] = L[q * 3 + 1]; P[j * 3 + 2] = L[q * 3 + 2]; }
    for (a = 0; a < n - 1; a++) {
      var mx = (pts[a][0] + pts[a + 1][0]) / 2, my = (pts[a][1] + pts[a + 1][1]) / 2, mz = (pts[a][2] + pts[a + 1][2]) / 2;
      for (i = 0; i < lados; i++) {
        k = (i + 1) % lados;
        if (pts[a + 1][3] < 1e-4) { por(0, aneis[a], i); por(1, aneis[a], k); por(2, aneis[a + 1], 0); face(o, P, 3, cor, mx, my, mz); continue; }
        por(0, aneis[a], i); por(1, aneis[a], k); por(2, aneis[a + 1], k); por(3, aneis[a + 1], i);
        face(o, P, 4, cor, mx, my, mz);
      }
    }
    var t = op.tampas || 0;
    if (t & 1) { for (i = 0; i < lados; i++) por(i, aneis[0], i); face(o, P, lados, op.corTampa || cor, pts[1][0], pts[1][1], pts[1][2]); }
    if (t & 2) { for (i = 0; i < lados; i++) por(i, aneis[n - 1], i); face(o, P, lados, op.corTampa || cor, pts[n - 2][0], pts[n - 2][1], pts[n - 2][2]); }
    if (op.suave) suavizar(o, inicio, op.suave);
  }

  // Caixa com as quinas verticais e as de cima cortadas em `ch` (chanfro de 1 face: 20 triângulos).
  function chanfrada(o, x0, y0, z0, x1, y1, z1, ch, cor, corTopo) {
    var a = x0 + ch, b = x1 - ch, c = z0 + ch, d = z1 - ch;
    perfil(o, [a, z0, b, z0, x1, c, x1, d, b, z1, a, z1, x0, d, x0, c], y0, y1 - ch, 'y', cor, cor, null, 0);
    var P = _pts, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2, y = y1 - ch, i;
    var F = [[x0, y, c, x0, y, d, a, y1, d, a, y1, c], [x1, y, c, x1, y, d, b, y1, d, b, y1, c], [a, y, z0, b, y, z0, b, y1, c, a, y1, c], [a, y, z1, b, y, z1, b, y1, d, a, y1, d],
      [a, y1, c, b, y1, c, b, y1, d, a, y1, d]], T = [[x0, y, c, a, y, z0, a, y1, c], [x1, y, c, b, y, z0, b, y1, c], [x0, y, d, a, y, z1, a, y1, d], [x1, y, d, b, y, z1, b, y1, d]];
    for (i = 0; i < 5; i++) { for (var k = 0; k < 12; k++) P[k] = F[i][k]; face(o, P, 4, i === 4 && corTopo !== undefined ? corTopo : cor, mx, my, mz); }
    for (i = 0; i < 4; i++) { for (k = 0; k < 9; k++) P[k] = T[i][k]; face(o, P, 3, cor, mx, my, mz); }
  }

  // Quadrilátero com moldura: a borda na cor `corM` e o miolo afundado (vidro, almofada de porta).
  // q = 4 pontos [x,y,z...]; `b` = fração da borda; `fundo` = quanto o miolo entra, contra (nx,ny,nz).
  function moldura(o, q, b, corM, corV, fundo, nx, ny, nz, semMiolo) {
    var P = _pts, cx0 = 0, cy0 = 0, cz0 = 0, i, k, I = [], bu = b.length ? b[0] : b, bv = b.length ? b[1] : b;
    for (i = 0; i < 4; i++) { cx0 += q[i * 3] / 4; cy0 += q[i * 3 + 1] / 4; cz0 += q[i * 3 + 2] / 4; }
    function em(u, v, e) { return (q[e] * (1 - u) + q[3 + e] * u) * (1 - v) + (q[9 + e] * (1 - u) + q[6 + e] * u) * v; }
    var UV = [bu, bv, 1 - bu, bv, 1 - bu, 1 - bv, bu, 1 - bv];
    for (i = 0; i < 4; i++) for (k = 0; k < 3; k++) I.push(em(UV[i * 2], UV[i * 2 + 1], k) - (k === 0 ? nx : (k === 1 ? ny : nz)) * fundo);
    var dx = cx0 - nx, dy = cy0 - ny, dz = cz0 - nz;
    for (i = 0; i < 4; i++) {
      k = (i + 1) % 4;
      for (var e = 0; e < 3; e++) { P[e] = q[i * 3 + e]; P[3 + e] = q[k * 3 + e]; P[6 + e] = I[k * 3 + e]; P[9 + e] = I[i * 3 + e]; }
      face(o, P, 4, corM, dx, dy, dz);
    }
    if (semMiolo) return I;
    for (i = 0; i < 12; i++) P[i] = I[i];
    face(o, P, 4, corV, dx, dy, dz);
    return I;
  }

  // Face solta virada para o lado (nx,ny,nz): lista de pontos [x,y,z...].
  function folha(o, pts, cor, nx, ny, nz) {
    var n = pts.length / 3, i, x = 0, y = 0, z = 0;
    for (i = 0; i < n; i++) { x += pts[i * 3] / n; y += pts[i * 3 + 1] / n; z += pts[i * 3 + 2] / n; }
    for (i = 0; i < n * 3; i++) _pts[i] = pts[i];
    face(o, _pts, n, cor, x - nx, y - ny, z - nz);
  }
  // A mesma face dos dois lados (pano rasgado, caco de vidro, chapa fina).
  function folhaDupla(o, pts, cor, nx, ny, nz) { folha(o, pts, cor, nx, ny, nz); folha(o, pts, cor, -nx, -ny, -nz); }

  // Funde as normais dos vértices que ocupam o mesmo ponto quando o ângulo entre elas é menor que
  // `limite` (radianos). `inicio` = primeiro vértice (para suavizar só o que acabou de entrar).
  function suavizar(o, inicio, limite) {
    var mapa = {}, i, k, n = o.p.length / 3, lim = Math.cos(limite || 1.1), L, saida = [];
    function chave(q) { return Math.round(o.p[q * 3] * 2000) + ',' + Math.round(o.p[q * 3 + 1] * 2000) + ',' + Math.round(o.p[q * 3 + 2] * 2000); }
    for (i = inicio; i < n; i++) { k = chave(i); (mapa[k] || (mapa[k] = [])).push(i); }
    for (i = inicio; i < n; i++) {
      var nx = o.n[i * 3], ny = o.n[i * 3 + 1], nz = o.n[i * 3 + 2], sx = 0, sy = 0, sz = 0;
      L = mapa[chave(i)];
      for (k = 0; k < L.length; k++) {
        var a = o.n[L[k] * 3], b = o.n[L[k] * 3 + 1], c = o.n[L[k] * 3 + 2];
        if (a * nx + b * ny + c * nz >= lim) { sx += a; sy += b; sz += c; }
      }
      var l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
      saida.push(sx / l, sy / l, sz / l);
    }
    for (i = 0; i < saida.length; i++) o.n[inicio * 3 + i] = saida[i];
  }

  // Oclusão pintada: de cada vértice saem raios para fora da superfície; quanto mais perto batem em
  // outra face (ou no chão, y = 0), mais escuro ele fica. Junta parecida com sombra de contato, sem
  // custo nenhum no jogo. Vértices no mesmo ponto e com a mesma normal são calculados uma vez só.
  var RAIOS = (function () {
    var L = [], i, n = 14;
    for (i = 0; i < n; i++) { var r = Math.sqrt((i + 0.5) / n), a = i * 2.399963; L.push(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)); }
    return new Float64Array(L);
  })();
  // Que raios podem cair numa face: olhando de frente (x/z e y/z), um bit por raio, em 64 faixas. MAIS[k]: os que estão da faixa k
  // para cima; MENOS[k]: dela para baixo. A janela da face é a conta de quatro tabelas, e quase toda face pequena já sai com zero.
  var FAIXAS = 64, FATOR = FAIXAS / 11, MAIS = [new Int32Array(FAIXAS), new Int32Array(FAIXAS)], MENOS = [new Int32Array(FAIXAS), new Int32Array(FAIXAS)];
  (function () { for (var e = 0; e < 2; e++) for (var r = 0; r < RAIOS.length / 3; r++) { var f = faixa(RAIOS[r * 3 + e] / RAIOS[r * 3 + 2]); for (var k = 0; k < FAIXAS; k++) { if (f >= k) MAIS[e][k] |= 1 << r; if (f <= k) MENOS[e][k] |= 1 << r; } } })();
  function faixa(v) { v = (v + 5.5) * FATOR; return v <= 0 ? 0 : v >= FAIXAS - 1 ? FAIXAS - 1 : v | 0; }
  // É o cálculo mais pesado da carga, então nada de texto como chave nem de lista por vértice: tabelas de números, os dois
  // triângulos de um quadrado plano valem uma face só, e os vértices vão em grupos de vizinhos: cada grupo separa de uma vez
  // as faces ao alcance dele. Cada raio pergunta primeiro "corto o plano dela antes do que já achei?" (uma conta), depois se
  // caiu dentro da face, e só quem acerta faz a divisão.
  var OC = { m: new Float64Array(RAIOS.length / 3), l: new Int32Array(1024), vezes: 0, triangulos: 0 };
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.sombra = { ocluir: function (p, n, c, a, f, ch) { ocluir(p, n, c, a, f, ch); return c; }, raios: RAIOS, conta: OC };
  function ocluir(p, n, c, alcance, forca, chao) {
    OC.vezes++; OC.triangulos += p.length / 9;
    var nt = p.length / 9, nv = p.length / 3, nr = RAIOS.length / 3, i, k, t, r, a, b, g, h, M = OC.m, d, aa = alcance * alcance, tam = 64; while (tam < nv * 2) tam *= 2;
    if (OC.l.length < nt) OC.l = new Int32Array(nt * 2);
    var T = new Float64Array(nt * 21), nf = 0;            // por face: caixa (6), vértice 0, normal, arestas 1, 2 e 3 (3 a 0 se for quadrado)
    var mesa = new Int32Array(tam), K = new Int32Array(nv * 6), dono = new Int32Array(nv), primeiro = new Int32Array(nv), total = 0;
    var Z = new Float64Array(nv * 4), q0, q1, q2, q3, q4, q5, junta = false, v;
    for (t = 0; t < nt; t++) {
      i = t * 9;
      var ax0 = p[i], ay0 = p[i + 1], az0 = p[i + 2], ax1 = p[i + 3], ay1 = p[i + 4], az1 = p[i + 5], ax2 = p[i + 6], ay2 = p[i + 7], az2 = p[i + 8];
      var gx = (ax0 + ax1 + ax2) / 3, gy = (ay0 + ay1 + ay2) / 3, gz = (az0 + az1 + az2) / 3;
      var e1x = ax1 - ax0, e1y = ay1 - ay0, e1z = az1 - az0, e2x = ax2 - ax0, e2y = ay2 - ay0, e2z = az2 - az0;
      var mx = e1y * e2z - e1z * e2y, my = e1z * e2x - e1x * e2z, mz = e1x * e2y - e1y * e2x, ml = Math.sqrt(mx * mx + my * my + mz * mz);
      if (ml > 0) {
        mx /= ml; my /= ml; mz /= ml; b = (nf - 1) * 21;
        // o segundo triângulo de um quadrado plano e convexo (0 1 2, 0 2 3) só acrescenta um canto à face anterior
        if (junta && ax0 === T[b + 6] && ay0 === T[b + 7] && az0 === T[b + 8] && ax1 === p[i - 3] && ay1 === p[i - 2] && az1 === p[i - 1] && mx * T[b + 9] + my * T[b + 10] + mz * T[b + 11] > 0.99999999 && convexo(T, b, e2x, e2y, e2z)) {
          T[b + 18] = e2x; T[b + 19] = e2y; T[b + 20] = e2z; junta = false;
          if (ax2 < T[b]) T[b] = ax2; else if (ax2 > T[b + 3]) T[b + 3] = ax2;
          if (ay2 < T[b + 1]) T[b + 1] = ay2; else if (ay2 > T[b + 4]) T[b + 4] = ay2;
          if (az2 < T[b + 2]) T[b + 2] = az2; else if (az2 > T[b + 5]) T[b + 5] = az2;
        } else {
          b += 21; nf++; junta = true;
          T[b] = ax0 < ax1 ? ax0 < ax2 ? ax0 : ax2 : ax1 < ax2 ? ax1 : ax2; T[b + 1] = ay0 < ay1 ? ay0 < ay2 ? ay0 : ay2 : ay1 < ay2 ? ay1 : ay2; T[b + 2] = az0 < az1 ? az0 < az2 ? az0 : az2 : az1 < az2 ? az1 : az2;
          T[b + 3] = ax0 > ax1 ? ax0 > ax2 ? ax0 : ax2 : ax1 > ax2 ? ax1 : ax2; T[b + 4] = ay0 > ay1 ? ay0 > ay2 ? ay0 : ay2 : ay1 > ay2 ? ay1 : ay2; T[b + 5] = az0 > az1 ? az0 > az2 ? az0 : az2 : az1 > az2 ? az1 : az2;
          T[b + 6] = ax0; T[b + 7] = ay0; T[b + 8] = az0; T[b + 9] = mx; T[b + 10] = my; T[b + 11] = mz; T[b + 12] = e1x; T[b + 13] = e1y; T[b + 14] = e1z; T[b + 15] = e2x; T[b + 16] = e2y; T[b + 17] = e2z;
          T[b + 18] = T[b + 19] = T[b + 20] = 0;
        }
      } else junta = false;
      for (k = 0; k < 3; k++) {                           // o mesmo ponto com a mesma normal é um vértice só
        v = t * 3 + k; a = v * 3;
        q0 = Math.round(p[a] * 1000); q1 = Math.round(p[a + 1] * 1000); q2 = Math.round(p[a + 2] * 1000); q3 = Math.round(n[a] * 6); q4 = Math.round(n[a + 1] * 6); q5 = Math.round(n[a + 2] * 6);
        h = Math.imul(q0, 0x9E3779B1) ^ Math.imul(q1, 0x85EBCA6B) ^ Math.imul(q2, 0xC2B2AE35) ^ Math.imul((q3 + 6) * 169 + (q4 + 6) * 13 + q5, 0x27D4EB2F);
        h = (h ^ (h >>> 15)) & (tam - 1);
        for (;;) {
          g = mesa[h] - 1;
          if (g < 0) { g = total++; mesa[h] = g + 1; b = g * 6; K[b] = q0; K[b + 1] = q1; K[b + 2] = q2; K[b + 3] = q3; K[b + 4] = q4; K[b + 5] = q5; primeiro[g] = v; break; }
          b = g * 6; if (K[b] === q0 && K[b + 1] === q1 && K[b + 2] === q2 && K[b + 3] === q3 && K[b + 4] === q4 && K[b + 5] === q5) break;
          h = (h + 1) & (tam - 1);
        }
        dono[v] = g; b = g * 4; Z[b] += gx; Z[b + 1] += gy; Z[b + 2] += gz; Z[b + 3]++;
      }
    }
    // de onde saem os raios de cada vértice: um pouco para fora e para dentro da própria face, para não nascer em cima da quina
    var F = new Float32Array(total), lado = Math.max(alcance * 0.7, 0.05), elo = new Int32Array(total), cab = [], w, nx, ny, nz, ox, oy, oz;
    mesa.fill(0);
    for (w = 0; w < total; w++) {
      a = primeiro[w] * 3; b = w * 4; nx = n[a]; ny = n[a + 1]; nz = n[a + 2]; k = Z[b + 3];
      d = nx * nx + ny * ny + nz * nz; if (d > 1.01) { d = Math.sqrt(d); nx /= d; ny /= d; nz /= d; } // já marcada com o tipo do material
      var dx = Z[b] / k - p[a], dy = Z[b + 1] / k - p[a + 1], dz = Z[b + 2] / k - p[a + 2], dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, e = Math.min(dl * 0.25, alcance * 0.12), s = alcance * 0.012;
      Z[b] = ox = p[a] + dx / dl * e + nx * s; Z[b + 1] = oy = p[a + 1] + dy / dl * e + ny * s; Z[b + 2] = oz = p[a + 2] + dz / dl * e + nz * s;
      // grupo: a mesma célula. Cada um guarda o primeiro da corrente e a caixa justa dos seus vértices
      q0 = Math.floor(ox / lado); q1 = Math.floor(oy / lado); q2 = Math.floor(oz / lado);
      h = Math.imul(q0, 0x9E3779B1) ^ Math.imul(q1, 0x85EBCA6B) ^ Math.imul(q2, 0xC2B2AE35); h = (h ^ (h >>> 15)) & (tam - 1);
      for (;;) {
        g = mesa[h] - 1;
        if (g < 0) { g = cab.length; mesa[h] = g + 1; cab.push({ x: q0, y: q1, z: q2, w: -1, x0: ox, y0: oy, z0: oz, x1: ox, y1: oy, z1: oz }); break; }
        var u = cab[g]; if (u.x === q0 && u.y === q1 && u.z === q2) break;
        h = (h + 1) & (tam - 1);
      }
      u = cab[g]; elo[w] = u.w; u.w = w;
      if (ox < u.x0) u.x0 = ox; else if (ox > u.x1) u.x1 = ox; if (oy < u.y0) u.y0 = oy; else if (oy > u.y1) u.y1 = oy; if (oz < u.z0) u.z0 = oz; else if (oz > u.z1) u.z1 = oz;
    }
    var L = OC.l, nl;
    for (g = 0; g < cab.length; g++) {
      u = cab[g]; nl = 0;
      var X0 = u.x0 - alcance, X1 = u.x1 + alcance, Y0 = u.y0 - alcance, Y1 = u.y1 + alcance, Z0 = u.z0 - alcance, Z1 = u.z1 + alcance;
      for (t = 0, b = 0; t < nf; t++, b += 21) if (T[b] < X1 && T[b + 3] > X0 && T[b + 1] < Y1 && T[b + 4] > Y0 && T[b + 2] < Z1 && T[b + 5] > Z0) L[nl++] = b;
      for (w = u.w; w >= 0; w = elo[w]) {
        a = primeiro[w] * 3; nx = n[a]; ny = n[a + 1]; nz = n[a + 2]; d = nx * nx + ny * ny + nz * nz; if (d > 1.01) { d = Math.sqrt(d); nx /= d; ny /= d; nz /= d; } ox = Z[w * 4]; oy = Z[w * 4 + 1]; oz = Z[w * 4 + 2];
        var ux = Math.abs(ny) > 0.9 ? 1 : 0, uy = ux ? 0 : 1, ax = uy * nz, ay = -ux * nz, az = ux * ny - uy * nx, al = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
        ax /= al; ay /= al; az /= al;
        var bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, soma = 0;
        for (r = 0; r < nr; r++) {
          M[r] = alcance;
          if (chao) { d = ay * RAIOS[r * 3] + by * RAIOS[r * 3 + 1] + ny * RAIOS[r * 3 + 2]; if (d < -0.01) M[r] = Math.min(alcance, Math.max(0, oy / -d)); }
        }
        for (var ci = 0; ci < nl; ci++) {
          b = L[ci];
          var fx = T[b + 6] - ox, fy = T[b + 7] - oy, fz = T[b + 8] - oz;
          // no espaço do vértice (tangentes e normal), onde os raios são sempre os mesmos
          var z0 = fx * nx + fy * ny + fz * nz, z1 = z0 + T[b + 12] * nx + T[b + 13] * ny + T[b + 14] * nz, z2 = z0 + T[b + 15] * nx + T[b + 16] * ny + T[b + 17] * nz, quadrado = T[b + 18] !== 0 || T[b + 19] !== 0 || T[b + 20] !== 0, z3 = quadrado ? z0 + T[b + 18] * nx + T[b + 19] * ny + T[b + 20] * nz : z0;
          if (z0 <= 0 && z1 <= 0 && z2 <= 0 && z3 <= 0) continue; // inteira atrás da face
          var hx = T[b] > ox ? T[b] - ox : ox > T[b + 3] ? ox - T[b + 3] : 0, hy = T[b + 1] > oy ? T[b + 1] - oy : oy > T[b + 4] ? oy - T[b + 4] : 0, hz = T[b + 2] > oz ? T[b + 2] - oz : oz > T[b + 5] ? oz - T[b + 5] : 0;
          if (hx * hx + hy * hy + hz * hz >= aa) continue;        // a caixa dela está longe
          var plano = fx * T[b + 9] + fy * T[b + 10] + fz * T[b + 11];
          if (plano >= alcance || plano <= -alcance) continue;    // o plano dela passa longe demais
          var x0 = fx * ax + fy * ay + fz * az, y0 = fx * bx + fy * by + fz * bz;
          var x1 = x0 + T[b + 12] * ax + T[b + 13] * ay + T[b + 14] * az, y1 = y0 + T[b + 12] * bx + T[b + 13] * by + T[b + 14] * bz;
          var x2 = x0 + T[b + 15] * ax + T[b + 16] * ay + T[b + 17] * az, y2 = y0 + T[b + 15] * bx + T[b + 16] * by + T[b + 17] * bz, x3 = x0, y3 = y0;
          if (quadrado) { x3 += T[b + 18] * ax + T[b + 19] * ay + T[b + 20] * az; y3 += T[b + 18] * bx + T[b + 19] * by + T[b + 20] * bz; }
          // a janela da face vista de frente; a aresta que passa para trás vai ao infinito do lado em que cruza
          var u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, q;
          if (z0 > 0) { q = x0 / z0; u0 = u1 = q; q = y0 / z0; v0 = v1 = q; }
          if (z1 > 0) { q = x1 / z1; if (q < u0) u0 = q; if (q > u1) u1 = q; q = y1 / z1; if (q < v0) v0 = q; if (q > v1) v1 = q; }
          if (z2 > 0) { q = x2 / z2; if (q < u0) u0 = q; if (q > u1) u1 = q; q = y2 / z2; if (q < v0) v0 = q; if (q > v1) v1 = q; }
          if (quadrado && z3 > 0) { q = x3 / z3; if (q < u0) u0 = q; if (q > u1) u1 = q; q = y3 / z3; if (q < v0) v0 = q; if (q > v1) v1 = q; }
          var ix = y0 * z1 - z0 * y1, iy = z0 * x1 - x0 * z1, jx = y1 * z2 - z1 * y2, jy = z1 * x2 - x1 * z2, kx = y2 * z3 - z2 * y3, ky = z2 * x3 - x2 * z3, lx = 0, ly = 0;
          if (quadrado) { lx = y3 * z0 - z3 * y0; ly = z3 * x0 - x3 * z0; }
          if (z0 <= 0 || z1 <= 0 || z2 <= 0 || z3 <= 0) {
            if (z0 > 0 !== z1 > 0) { if (iy > 0 !== z1 > z0) u1 = 1e9; else u0 = -1e9; if (ix > 0 === z1 > z0) v1 = 1e9; else v0 = -1e9; }
            if (z1 > 0 !== z2 > 0) { if (jy > 0 !== z2 > z1) u1 = 1e9; else u0 = -1e9; if (jx > 0 === z2 > z1) v1 = 1e9; else v0 = -1e9; }
            if (z2 > 0 !== z3 > 0) { if (ky > 0 !== z3 > z2) u1 = 1e9; else u0 = -1e9; if (kx > 0 === z3 > z2) v1 = 1e9; else v0 = -1e9; }
            if (quadrado && z3 > 0 !== z0 > 0) { if (ly > 0 !== z0 > z3) u1 = 1e9; else u0 = -1e9; if (lx > 0 === z0 > z3) v1 = 1e9; else v0 = -1e9; }
          }
          var bits = MAIS[0][faixa(u0 - 1e-6)] & MENOS[0][faixa(u1 + 1e-6)] & MAIS[1][faixa(v0 - 1e-6)] & MENOS[1][faixa(v1 + 1e-6)]; if (!bits) continue;
          var gn = T[b + 9] * ax + T[b + 10] * ay + T[b + 11] * az, hn = T[b + 9] * bx + T[b + 10] * by + T[b + 11] * bz, kn = T[b + 9] * nx + T[b + 10] * ny + T[b + 11] * nz;
          if (plano < 0) { plano = -plano; gn = -gn; hn = -hn; kn = -kn; }
          var iz = x0 * y1 - y0 * x1, jz = x1 * y2 - y1 * x2, kz = x2 * y3 - y2 * x3, lz = x3 * y0 - y3 * x0;
          while (bits) {
            r = 31 - Math.clz32(bits); bits ^= 1 << r;
            var r0 = RAIOS[r * 3], r1 = RAIOS[r * 3 + 1], r2 = RAIOS[r * 3 + 2], den = r0 * gn + r1 * hn + r2 * kn;
            if (den * M[r] <= plano) continue;
            var s1 = r0 * ix + r1 * iy + r2 * iz, s2 = r0 * jx + r1 * jy + r2 * jz; if (s1 * s2 < 0) continue;
            var s3 = r0 * kx + r1 * ky + r2 * kz; if (s1 * s3 < 0 || s2 * s3 < 0) continue;
            if (quadrado) { var s4 = r0 * lx + r1 * ly + r2 * lz; if (s4 * s1 < 0 || s4 * s2 < 0 || s4 * s3 < 0) continue; }
            d = plano / den; if (d > 1e-5) M[r] = d;
          }
        }
        for (r = 0; r < nr; r++) soma += 1 - M[r] / alcance;
        F[w] = 1 - forca * soma / nr;
      }
    }
    for (i = 0; i < nv; i++) { var f = F[dono[i]]; c[i * 3] *= f; c[i * 3 + 1] *= f * (0.985 + 0.015 * f); c[i * 3 + 2] *= f; }
  }
  /** O canto novo (em relação ao vértice 0) fecha um quadrado convexo com o triângulo que começa em b? */
  function convexo(T, b, x, y, z) {
    var X = T[b + 9], Y = T[b + 10], W = T[b + 11], x1 = T[b + 12], y1 = T[b + 13], z1 = T[b + 14], x2 = T[b + 15], y2 = T[b + 16], z2 = T[b + 17], a, e, f;
    if (Math.abs(x * X + y * Y + z * W) > 1e-6) return false; // fora do plano
    a = x2 - x1; e = y2 - y1; f = z2 - z1; var g = x - x2, h = y - y2, k = z - z2;
    return (e * k - f * h) * X + (f * g - a * k) * Y + (a * h - e * g) * W > 0 && (z * y1 - y * z1) * X + (x * z1 - z * x1) * Y + (y * x1 - x * y1) * W > 0;
  }

  // Acabamento de uma obra pronta: manchas, base úmida, ferrugem e oclusão, tudo na cor do vértice.
  //   tom: força das manchas suaves · escala: tamanho delas (m) · umido: altura (m) da base escura e
  //   esverdeada · ferrugem: 0..1 quanto da peça enferruja
  //   (menos o que é quase preto e o trecho [i0, i1] de vértices em o.semFerrugem) · oc: alcance (m) da oclusão · forca · chao
  // `o.tipos` = { cor: tipo do grão } e `o.h` (a cor pedida de cada vértice, ver `face`): quem é lataria ou vidro.
  function acabar(o, op) {
    var H = o.h, T = o.tipos;
    var i, n = o.p.length / 3, e = 1 / (op.escala || 0.8), um = rgb(op.corUmida || COR.limo), fe = rgb(op.corFerrugem || COR.ferrugem), tom = op.tom === undefined ? 0.1 : op.tom, d = op.semente || 0;
    for (i = 0; i < n; i++) {
      var x = o.p[i * 3], y = o.p[i * 3 + 1], z = o.p[i * 3 + 2], j = i * 3, f, k;
      var r = ruido(x * e + 7.3 + d, y * e + 3.1, z * e + 11.7);
      if (op.ferrugem && !(T && T[H[i]]) && !(o.semFerrugem && i >= o.semFerrugem[0] && i < o.semFerrugem[1]) && o.c[j] + o.c[j + 1] + o.c[j + 2] > 0.17) { // vidro e borracha não enferrujam
        k = (ruido(x * e * 2.3 + 31, y * e * 2.3 + d, z * e * 2.3 + 5) - (1 - op.ferrugem)) * 3.2;
        if (k > 0) { if (k > 0.9) k = 0.9; o.c[j] += (fe[0] - o.c[j]) * k; o.c[j + 1] += (fe[1] - o.c[j + 1]) * k; o.c[j + 2] += (fe[2] - o.c[j + 2]) * k; }
      }
      if (op.umido && y < op.umido) {
        k = (1 - Math.max(0, y) / op.umido) * (op.forcaUmida || 0.6);
        o.c[j] += (um[0] * 0.8 - o.c[j]) * k; o.c[j + 1] += (um[1] * 0.8 - o.c[j + 1]) * k; o.c[j + 2] += (um[2] * 0.8 - o.c[j + 2]) * k;
      }
      f = 1 + tom * (r * 2 - 1) * 1.6;
      o.c[j] *= f; o.c[j + 1] *= f; o.c[j + 2] *= f;
    }
    if (op.oc) ocluir(o.p, o.n, o.c, op.oc, op.forca === undefined ? 0.75 : op.forca, !!op.chao);
    if (H && !T && o.geral) for (i = 0; i < n; i += 3) { k = op.feito || FEITO_DE[H[i]]; if (k === 9) veio(o, i); else if (k) for (var kk = i * 3; kk < i * 3 + 9; kk++) o.n[kk] *= k; }
    if (T) for (i = 0; i < n; i++) if ((k = T[H[i]])) { o.n[i * 3] *= k; o.n[i * 3 + 1] *= k; o.n[i * 3 + 2] *= k; }
  }

  // Oclusão numa geometria já pronta (uma casa fundida, por exemplo). Muda as cores dela e a devolve.
  // Custa tempo de carga (veja no plano): chame ao montar o pedaço, nunca por quadro.
  function sombrear(geo, op) {
    op = op || {};
    var c = geo.attributes.color;
    ocluir(geo.attributes.position.array, geo.attributes.normal.array, c.array, op.alcance || 1, op.forca === undefined ? 0.6 : op.forca, op.chao !== false);
    c.needsUpdate = true;
    return geo;
  }

  // Outra geometria, espelhada em X (mão, braço e perna do outro lado).
  function espelhada(geo) {
    var g = geo.clone(), i, k, t, nomes = ['position', 'normal', 'color'];
    for (i = 0; i < 3; i++) {
      var a = g.attributes[nomes[i]].array;
      for (k = 0; k < a.length; k += 9) {
        if (i < 2) { a[k] = -a[k]; a[k + 3] = -a[k + 3]; a[k + 6] = -a[k + 6]; }
        for (var q = 0; q < 3; q++) { t = a[k + 3 + q]; a[k + 3 + q] = a[k + 6 + q]; a[k + 6 + q] = t; }
      }
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  function geometria(o) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  // ── primitivas públicas (apoiadas no chão, centradas em X e Z) ───────────────────────────
  function caixa(lx, ly, lz, cor) { var o = new Obra(); cx(o, 0, ly / 2, 0, lx, ly, lz, cor); return geometria(o); }
  function prisma(lados, raio, altura, cor) { var o = new Obra(); cil(o, 0, 0, 0, raio, raio, altura, lados, cor); return geometria(o); }
  function cilindro(raioBase, raioTopo, altura, lados, cor) { var o = new Obra(); cil(o, 0, 0, 0, raioBase, raioTopo, altura, lados || 6, cor); return geometria(o); }
  // Telhado de duas águas maciço: cumeeira ao longo de X, beirais em ±lz/2.
  function telhado(lx, altura, lz, cor, corEmpena) {
    var o = new Obra(); perfil(o, [-lz / 2, 0, lz / 2, 0, 0, altura], -lx / 2, lx / 2, 'x', cor, corEmpena); return geometria(o);
  }
  // Rampa: sobe `ly` ao longo de +Z (começa em z = −lz/2).
  function rampa(lx, ly, lz, cor) { var o = new Obra(); perfil(o, [-lz / 2, 0, lz / 2, 0, lz / 2, ly], -lx / 2, lx / 2, 'x', cor); return geometria(o); }
  function degraus(o, x0, x1, y0, z0, ly, lz, quantos, cor, corEspelho) {
    var i, h = ly / quantos, p = lz / quantos, P = _pts;
    for (i = 0; i < quantos; i++) {
      var ya = y0 + i * h, yb = ya + h, za = z0 + i * p, zb = za + p;
      P[0] = x0; P[1] = ya; P[2] = za; P[3] = x1; P[4] = ya; P[5] = za; P[6] = x1; P[7] = yb; P[8] = za; P[9] = x0; P[10] = yb; P[11] = za;
      face(o, P, 4, corEspelho, (x0 + x1) / 2, ya, za + 1);
      P[0] = x0; P[1] = yb; P[2] = za; P[3] = x1; P[4] = yb; P[5] = za; P[6] = x1; P[7] = yb; P[8] = zb; P[9] = x0; P[10] = yb; P[11] = zb;
      face(o, P, 4, cor, (x0 + x1) / 2, yb - 1, (za + zb) / 2);
    }
  }
  // Escada maciça: sobe `ly` ao longo de +Z em `quantos` degraus.
  function escada(lx, ly, lz, quantos, cor) {
    var o = new Obra(), n = quantos || 8;
    degraus(o, -lx / 2, lx / 2, 0, -lz / 2, ly, lz, n, cor, cor);
    perfil(o, [-lz / 2, 0, lz / 2, 0, lz / 2, ly], -lx / 2, lx / 2, 'x', cor, cor, [null, null, false]);
    return geometria(o);
  }

  // Pinta (ou repinta) uma geometria inteira e a deixa no formato do módulo: sem índice, só
  // position/normal/color. Serve para trazer uma primitiva do three (BoxGeometry etc.) para cá.
  // Devolve a geometria pronta (é OUTRA se a original tinha índice; a original é descartada).
  function pintar(geo, cor, variacao) {
    var g = geo;
    if (g.index) { g = geo.toNonIndexed(); geo.dispose(); }
    var nomes = Object.keys(g.attributes), i;
    for (i = 0; i < nomes.length; i++) if (nomes[i] !== 'position' && nomes[i] !== 'normal' && nomes[i] !== 'color') g.deleteAttribute(nomes[i]);
    g.computeVertexNormals();      // sem índice, dá uma normal por face: facetado, como o resto
    var n = g.attributes.position.count, v = variacao === undefined ? 0.07 : variacao, c = rgb(cor), a = new Float32Array(n * 3);
    for (i = 0; i < n; i += 3) {
      var s = Math.sin((i / 3 + 1) * 12.9898) * 43758.5453; s -= Math.floor(s);
      // dois triângulos seguidos (um quadrilátero) levam o mesmo tom
      var t = Math.floor(i / 6), s2 = Math.sin((t + 1) * 12.9898) * 43758.5453; s2 -= Math.floor(s2);
      var f = 1 + v * (s2 * 2 - 1), k;
      for (k = 0; k < 3 && i + k < n; k++) { a[(i + k) * 3] = c[0] * f; a[(i + k) * 3 + 1] = c[1] * f; a[(i + k) * 3 + 2] = c[2] * f; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }

  // Funde várias geometrias do módulo numa só (1 chamada de desenho). Não descarta as originais.
  function fundir(lista) {
    if (!lista || !lista.length) return new THREE.BufferGeometry();
    var g = null;
    try { g = THREE.mergeGeometries(lista, false); } catch (e) { g = null; }
    if (!g) {
      // rede de segurança: junta à mão o que as três tiras têm em comum
      var o = new Obra(), i, k;
      for (i = 0; i < lista.length; i++) {
        var p = lista[i].attributes.position, nn = lista[i].attributes.normal, c = lista[i].attributes.color;
        for (k = 0; k < p.count; k++) {
          o.p.push(p.getX(k), p.getY(k), p.getZ(k));
          if (nn) o.n.push(nn.getX(k), nn.getY(k), nn.getZ(k)); else o.n.push(0, 1, 0);
          if (c) o.c.push(c.getX(k), c.getY(k), c.getZ(k)); else o.c.push(1, 1, 1);
        }
      }
      g = geometria(o);
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  // Cópia de uma geometria girada em quartos de volta (em torno de Y, pela origem da célula) e
  // movida. É assim que uma parede vai para as arestas da grade: giro 0 fica ao longo de X em z=0;
  // giro 1 fica ao longo de Z em x=0. As outras duas arestas são as mesmas, uma célula adiante.
  function colocada(geo, x, y, z, quartos) {
    var g = geo.clone();
    if (quartos) g.rotateY(-quartos * Math.PI / 2);
    g.translate(x || 0, y || 0, z || 0);
    return g;
  }

  function triangulos(geo) {
    if (!geo) return 0;
    if (geo.index) return Math.floor(geo.index.count / 3);
    return geo.attributes.position ? Math.floor(geo.attributes.position.count / 3) : 0;
  }

  function descartar() {
    var k, nomes = Object.keys(cache), i;
    for (i = 0; i < nomes.length; i++) {
      var v = cache[nomes[i]];
      if (v && v.dispose) v.dispose();
      else if (v) for (k in v) if (v[k] && v[k].dispose) v[k].dispose();
    }
    cache = {};
    nomes = Object.keys(materiais);
    for (i = 0; i < nomes.length; i++) materiais[nomes[i]].dispose();
    materiais = {};
  }

  function paletaDe(p) {
    if (p && typeof p === 'object') return p;
    return PALETAS[p] || PALETAS.madeira;
  }

  // ── kit de peças de construção ───────────────────────────────────────────────────────────
  // A célula vai de (0,0,0) a (2,3,2); a origem é o canto de menor X e Z, no nível do piso.
  // Peça de ARESTA (parede, cerca, portão): ao longo de X, de x=0 a x=2, centrada em z=0.
  // Peça de CÉLULA (piso, teto, fundação, escada, telhado): ocupa x 0..2, z 0..2.
  // Peça de VÉRTICE (pilar): centrada em x=0, z=0.
  // As manchas somem perto das bordas da célula: peças vizinhas casam sem emenda visível.
  var E = GRADE.espessura / 2;
  var UMIDO = 0.55;                                  // altura média da mancha de umidade
  // Alturas dos vértices de uma parede lisa. 2,1 é o alto dos vãos: a luz pintada muda de tom na mesma altura na parede toda.
  // `agua` na paleta (m acima do piso): a enchente parou ali. A parede ganha uma fiada nessa altura.
  function fiadas(p) {
    if (p.tipo === 'chapa') return [0, 0.6, 3]; if (p.tipo === 'tabua') return [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3];
    if (p.agua) return p.agua < 2.9 ? [0, Math.min(0.12, p.agua * 0.5), p.agua, p.agua + 0.035, p.agua < 1.9 ? 2.1 : p.agua < 2.3 ? 2.5 : 2.95, 3] : [0, 0.12, 1.5, 2.1, 3];
    return p.tipo === 'placa' ? [0, 0.6, 1.49, 1.51, 2.5, 3] : [0, 0.12, UMIDO, 2.1, 3];
  }
  function linhaUmida(x) { return UMIDO + 0.17 * Math.sin(Math.PI * x) + 0.09 * Math.sin(Math.PI * 3 * x); } // casa em x = 0 e x = 2

  // Um lado (lado = 1 em +Z, −1 em −Z) de um pedaço retangular de parede.
  function pano(o, p, x0, x1, y0, y1, lado) {
    var tipo = p.tipo || 'reboco', z = lado * E, i, k, a, b, q;
    if (tipo === 'tabua') {                           // tábuas deitadas, uma mordendo a outra
      for (i = 0; i < 10; i++) {
        a = Math.max(y0, i * 0.3); b = Math.min(y1, i * 0.3 + 0.3);
        if (b - a < 0.02) continue;
        q = acaso(i * 3 + (lado > 0 ? 1 : 2)); var c = q < 0.3 ? p.claro : (q < 0.8 ? p.base : p.escuro);
        folha(o, [x0, a, z + lado * 0.022, x1, a, z + lado * 0.022, x1, b, z, x0, b, z], c, 0, 0, lado);
        folha(o, [x0, a, z, x1, a, z, x1, a, z + lado * 0.022, x0, a, z + lado * 0.022], p.detalhe, 0, -1, 0);
      }
      return;
    }
    if (tipo === 'chapa') {                           // chapa ondulada em pé
      var Y = [y0, 0.6, y1], fim = Math.round((x1 - x0) / 0.25), passo = (x1 - x0) / Math.max(1, fim), i0 = Math.round(x0 / 0.25);
      for (i = 0; i < fim; i++) for (k = 0; k < 2; k++) {
        a = k ? Math.max(y0, 0.6) : y0; b = k ? y1 : Math.min(y1, 0.6);
        if (b - a < 0.02) continue;
        var za = z - lado * ((i + i0) % 2 ? 0.035 : 0), zb = z - lado * ((i + i0) % 2 ? 0 : 0.035), xa = x0 + i * passo;
        folha(o, [xa, a, za, xa + passo, a, zb, xa + passo, b, zb, xa, b, za], p.base, 0, 0, lado);
      }
      return;
    }
    var L = fiadas(p), XS = [x0], n;
    if (x1 - x0 > 0.9) { XS.push(0.62, 1.3); }
    XS.push(x1);
    function alt(j, x) { var y = L[j]; if (y === UMIDO) y = linhaUmida(x); return y < y0 ? y0 : (y > y1 ? y1 : y); }
    for (n = 0; n < XS.length - 1; n++) for (i = 0; i < L.length - 1; i++) {
      var xe = XS[n], xd = XS[n + 1], ya = alt(i, xe), yb = alt(i, xd), yc = alt(i + 1, xd), yd = alt(i + 1, xe);
      if (yc - yb < 0.005 && yd - ya < 0.005) continue;
      if (tipo === 'reboco' && i === 0) {             // rodapé saliente
        if (n) continue;
        var zr = z + lado * 0.018;
        folha(o, [x0, y0, zr, x1, y0, zr, x1, yc, zr, x0, yc, zr], p.escuro, 0, 0, lado);
        folha(o, [x0, yc, zr, x1, yc, zr, x1, yc, z, x0, yc, z], p.claro, 0, 1, 0);
        continue;
      }
      folha(o, [xe, ya, z, xd, yb, z, xd, yc, z, xe, yd, z], tipo === 'placa' && i === 2 ? p.detalhe : p.base, 0, 0, lado);
    }
  }
  function panos(o, p, x0, x1, y0, y1) { pano(o, p, x0, x1, y0, y1, 1); pano(o, p, x0, x1, y0, y1, -1); }
  // Fecha as pontas e o topo da parede. Recuadas um dedo, para duas paredes seguidas não mostrarem um
  // risco na emenda.
  function pontas(o, p, h) { var r = 0.012, e = E - 0.008; cl(o, r, 0, -e, 2 - r, h, e, p.base, 1 + 2); if (h > 1) cl(o, 0, 0, -E, 2, h, E, p.base, 4); }
  // Reboco caído: uma falha rente à parede que nasce na base ou na quina, com a borda comida em degraus
  // e umas fiadas de tijolo gasto à mostra. forma: 0 na base, 1 na quina de baixo, 2 embaixo da janela.
  function rasgo(o, p, x, forma, tam, lado, semente) {
    if ((p.tipo || 'reboco') !== 'reboco') return;
    var i, k, z = lado * (E + 0.004), base = forma === 2 ? 0.5 : 0.13, n = 5, T = [0x8a5a45, 0x7d5341, 0x94664f, 0x86604c], L = [], meio = new THREE.Color(p.base).lerp(new THREE.Color(0x8d8272), 0.6).getHex();
    for (i = 0; i <= n; i++) { // contorno por fiadas: esquerda e direita em cada altura
      var f = i / n, w = tam * (forma === 1 ? 1 - f * 0.85 : Math.sin(Math.PI * (0.22 + 0.7 * f))) * (0.78 + 0.45 * acaso(i * 3 + semente)), d = tam * 0.35 * (acaso(i * 7 + semente * 3) - 0.5);
      L.push([forma === 1 ? 0.03 : Math.max(0.03, x - w + d), Math.min(1.97, (forma === 1 ? 0.03 : x) + w * (forma === 1 ? 1.7 : 1) + d), base + f * tam * (forma === 2 ? 0.75 : 1.25)]);
    }
    for (i = 0; i < n; i++) {
      var A = L[i], B = L[i + 1], bo = 0.05 + 0.03 * acaso(i + semente);
      folha(o, [A[0], A[2], z, A[1], A[2], z, B[1], B[2], z, B[0], B[2], z], meio, 0, 0, lado);                               // emboço cinza na borda
      if (A[1] - A[0] < bo * 2.6 || B[1] - B[0] < bo * 2.6) continue;
      for (k = 0; k < 2; k++) { // dois tons por fiada, com a junta escura entre elas
        var m0 = A[0] + (A[1] - A[0]) * (0.35 + 0.3 * acaso(i * 5 + semente)), xa = k ? m0 + 0.012 : A[0] + bo, xb = k ? A[1] - bo : m0, xc = k ? B[1] - bo : m0, xd = k ? m0 + 0.012 : B[0] + bo;
        folha(o, [xa, A[2] + 0.012, z + lado * 0.002, xb, A[2] + 0.012, z + lado * 0.002, xc, B[2] - 0.006, z + lado * 0.002, xd, B[2] - 0.006, z + lado * 0.002], T[(i * 2 + k + semente) % 4], 0, 0, lado);
      }
    }
  }
  // Batente: moldura de madeira em volta de um vão, saliente dos dois lados e forrando a espessura.
  function batente(o, x0, y0, x1, y1, cor, comBase) {
    var e = E + 0.03, l = 0.07;
    var s = 0.012;                                    // sobra para dentro do vão: rente a ele, a quina da parede piscava em pontos brancos
    cl(o, x0 - l, y0, -e, x0 + s, y1 + l, e, cor, 63 - 8);
    cl(o, x1 - s, y0, -e, x1 + l, y1 + l, e, cor, 63 - 8);
    cl(o, x0, y1 - s, -e, x1, y1 + l, e, cor, 4 + 8 + 16 + 32);
    if (comBase) cl(o, x0 - l - 0.03, y0 - 0.06, -e - 0.04, x1 + l + 0.03, y0, e + 0.04, comBase);
  }
  // Caco: escuro no canto preso ao caixilho e clareando para a ponta solta, com um fio de luz na borda.
  function caco(o, a, b, c, z, cor) {
    var i0 = o.c.length, i, k; folhaDupla(o, [a[0], a[1], z, b[0], b[1], z, c[0], c[1], z], cor, 0, 0, 1);
    for (i = i0; i < o.c.length; i += 3) { var x = o.p[i], y = o.p[i + 1], d = Math.abs(x - a[0]) + Math.abs(y - a[1]), f = d < 0.01 ? 0.3 : (Math.abs(y - b[1]) < 0.01 ? 0.75 : 1.5); for (k = 0; k < 3; k++) o.c[i + k] *= f; }
    var dx = c[0] - b[0], dy = c[1] - b[1], l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * 0.012, ny = dx / l * 0.012;
    folhaDupla(o, [b[0], b[1], z + 0.002, c[0], c[1], z + 0.002, c[0] + nx, c[1] + ny, z + 0.002, b[0] + nx, b[1] + ny, z + 0.002], 0xc3d0d0, 0, 0, 1);
  }

  var PECAS = {
    'parede': function (o, p, op) {
      panos(o, p, 0, 2, 0, 3);
      pontas(o, p, 3);
      if (op.variacao === 1) { rasgo(o, p, 0.75, 0, 0.55, 1, 3); rasgo(o, p, 1.2, 0, 0.42, -1, 9); }
      if (op.variacao === 2) { rasgo(o, p, 0, 1, 0.62, 1, 14); rasgo(o, p, 0, 1, 0.5, -1, 21); }
      if (op.variacao === 3) { rasgo(o, p, 1.3, 2, 0.5, 1, 31); rasgo(o, p, 0.8, 0, 0.6, -1, 6); }
    },
    'parede-janela': function (o, p, op) {
      panos(o, p, 0, 2, 0, 1); panos(o, p, 0, 0.5, 1, 2.1); panos(o, p, 1.5, 2, 1, 2.1); panos(o, p, 0, 2, 2.1, 3);
      pontas(o, p, 3);
      batente(o, 0.5, 1, 1.5, 2.1, p.detalhe, p.claro);
      cl(o, 0.975, 1, -0.022, 1.025, 2.1, 0.022, p.detalhe, 1 + 2 + 16 + 32);
      cl(o, 0.5, 1.53, -0.02, 1.5, 1.575, 0.02, p.detalhe, 4 + 8 + 16 + 32);
      if (op.variacao === 2) {                       // pregada com tábuas
        barra(o, 0.38, 1.3, E + 0.05, 1.62, 1.18, E + 0.05, 0.03, 0.17, COR.madeira);
        barra(o, 0.36, 1.62, E + 0.05, 1.6, 1.78, E + 0.05, 0.03, 0.16, COR.madeiraEscura);
        barra(o, 0.4, 1.98, E + 0.05, 1.64, 1.94, E + 0.05, 0.03, 0.14, COR.madeira);
        return;
      }
      // o que sobrou do vidro, nos cantos
      caco(o, [0.5, 1], [0.97, 1], [0.5, 1.38], 0, COR.vidroClaro); caco(o, [1.03, 1.53], [1.24, 1.53], [1.03, 1.2], 0, COR.vidroClaro);
      caco(o, [1.5, 2.1], [1.12, 2.1], [1.5, 1.7], 0, COR.vidroClaro); caco(o, [0.5, 1.58], [0.8, 1.58], [0.5, 2.0], 0, COR.vidroClaro);
      if (op.variacao === 1) rasgo(o, p, 1.2, 0, 0.4, 1, 5);
    },
    'parede-porta': function (o, p) {
      var x0 = GRADE.portaX, x1 = x0 + GRADE.portaLargura, h = GRADE.portaAltura;
      panos(o, p, 0, x0, 0, 3); panos(o, p, x1, 2, 0, 3); panos(o, p, x0, x1, h, 3);
      pontas(o, p, 3);
      batente(o, x0, 0, x1, h, p.detalhe);
    },
    // A folha da porta tem a DOBRADIÇA na origem (gira em Y); no vão da 'parede-porta' ela fica em
    // x = GRADE.portaX.
    'porta': function (o, p) {
      var l = GRADE.portaLargura, h = GRADE.portaAltura, e = 0.025, s;
      var a = -0.012, b = l + 0.012;                  // a folha entra um dedo no batente: a fresta de 5 mm piscava com a luz de fora
      cl(o, a, 0.02, -e, b, h - 0.01, e, p.escuro, 1 + 2 + 4 + 8);
      for (s = -1; s <= 1; s += 2) {
        moldura(o, [a, 0.02, s * e, b, 0.02, s * e, b, 0.98, s * e, a, 0.98, s * e], [0.15, 0.17], p.base, p.escuro, 0.018, 0, 0, s);
        moldura(o, [a, 0.98, s * e, b, 0.98, s * e, b, h - 0.01, s * e, a, h - 0.01, s * e], [0.15, 0.13], p.base, p.escuro, 0.018, 0, 0, s);
        cl(o, l - 0.115, 0.92, s > 0 ? e : -e - 0.008, l - 0.055, 1.1, s > 0 ? e + 0.008 : -e, COR.metalEscuro, s > 0 ? 16 : 32);
        cil(o, l - 0.085, 1.03, s > 0 ? e : -e - 0.055, s > 0 ? 0.012 : 0.026, s > 0 ? 0.026 : 0.012, 0.055, 5, COR.metal, 'z', s > 0 ? 2 : 1);
      }
    },
    'meia-parede': function (o, p) {
      panos(o, p, 0, 2, 0, 1);
      pontas(o, p, 1);
      perfil(o, [-E - 0.05, 1, E + 0.05, 1, E + 0.05, 1.05, E, 1.09, -E, 1.09, -E - 0.05, 1.05], 0, 2, 'x', p.claro);
    },
    'piso': function (o, p) {
      var i, j, meio = new THREE.Color(p.base).lerp(new THREE.Color(p.escuro), 0.5).getHex();
      cl(o, 0, -0.1, 0, 2, -0.012, 2, p.detalhe);
      for (i = 0; i < 6; i++) {                       // tábuas com fresta e emenda desencontrada
        var x0 = i / 3 + 0.007, x1 = (i + 1) / 3 - 0.007, corte = 0.5 + acaso(i * 7 + 1) * 1.0, Z = [0, corte, corte + 0.012, 2];
        for (j = 0; j < 2; j++) { var q = acaso(i * 11 + j * 5); folha(o, [x0, 0, Z[j * 2], x1, 0, Z[j * 2], x1, 0, Z[j * 2 + 1], x0, 0, Z[j * 2 + 1]], q < 0.3 ? meio : p.base, 0, 1, 0); }
      }
    },
    'teto': function (o, p) {
      var i;
      cl(o, 0, 2.86, 0, 2, 2.98, 2, p.escuro, 63 - 8);
      for (i = 0; i < 5; i++) folha(o, [0, 2.86, i * 0.4 + 0.008, 2, 2.86, i * 0.4 + 0.008, 2, 2.86, i * 0.4 + 0.392, 0, 2.86, i * 0.4 + 0.392], i % 2 ? p.base : p.claro, 0, -1, 0);
      cl(o, 0.93, 2.74, 0, 1.07, 2.86, 2, p.escuro, 63 - 4);      // viga
    },
    // Módulo de 2 m ao longo da cumeeira (X). O vão (em células, ao longo de Z) vem em opcoes.vao.
    // Põe-se no nível ACIMA do último andar: a base do telhado está em y=0.
    'telhado': function (o, p, op) {
      var v = op.vao * 2, h = v * 0.25, b = 0.42, g = 0.1, s, r, c, k = 0;
      var zb = -b, yb = -b * 0.5, dz = v / 2 + b, dy = h - yb, l = Math.sqrt(dz * dz + dy * dy), n = Math.max(2, Math.round(l / 0.52));
      var ny = dz / l, nz = dy / l;                   // normal da água da frente = (0, ny, −nz)
      function pt(s2, x, t, alto) { var z = zb + dz * t - nz * alto, y = yb + dy * t + ny * alto; return [x, y, s2 ? v - z : z]; }
      function quad(s2, x0, x1, t0, t1, a0, a1, cor, y, z) { folha(o, pt(s2, x0, t0, a0).concat(pt(s2, x1, t0, a0), pt(s2, x1, t1, a1), pt(s2, x0, t1, a1)), cor, 0, y, z); }
      for (s = 0; s < 2; s++) {
        var d = s ? 1 : -1;
        quad(s, 0, 2, 0, 1, 0, 0, p.escuro, -ny, -d * nz);                    // forro do beiral
        folha(o, pt(s, 0, 0, 0).concat(pt(s, 2, 0, 0), pt(s, 2, 0, g + 0.02), pt(s, 0, 0, g + 0.02)), p.detalhe, 0, 0, d);
        for (r = 0; r < n; r++) {
          var t0 = r / n, t1 = (r + 1) / n, X = [0, 0.5, 1, 1.5, 2]; // quatro canais por célula: a cor de cada um vai do sulco ao lombo da telha
          for (c = 0; c < X.length - 1; c++) {
            var q = acaso(++k * 7 + s), falta = op.variacao === 1 && acaso(k * 13 + s) > 0.93, i0 = o.p.length, fq = 0.8 + 0.3 * acaso(k * 3 + 1);
            quad(s, X[c], X[c + 1], t0, t1, falta ? g * 0.5 : g + 0.045, falta ? g * 0.5 : g, falta ? COR.preto : (q < 0.05 ? COR.sujeira : p.telhado), ny, d * nz); superficie(o, i0, 3.5);
            for (var iv = i0; iv < o.p.length; iv += 3) { var fv = fq * (o.p[iv] < X[c] + 0.25 ? 0.7 : 1.16); o.c[iv] *= fv; o.c[iv + 1] *= fv; o.c[iv + 2] *= fv; }
          }
          if (r) quad(s, 0, 2, t0, t0 + 0.001, g, g + 0.045, p.detalhe, 0.2, d);  // sombra da fiada
        }
      }
      perfil(o, [v / 2 - 0.17, h + g - 0.03, v / 2 + 0.17, h + g - 0.03, v / 2 + 0.09, h + g + 0.09, v / 2 - 0.09, h + g + 0.09], 0, 2, 'x', p.telhado, p.detalhe, [false]);   // cumeeira
      // pontas (só se veem nas extremidades da casa)
      for (s = 0; s < 2; s++) for (c = 0; c < 2; c++) folha(o, pt(s, 0.012 + c * 1.976, 0, 0.004).concat(pt(s, 0.012 + c * 1.976, 1, 0.004), pt(s, 0.012 + c * 1.976, 1, g), pt(s, 0.012 + c * 1.976, 0, g)), p.detalhe, c ? 1 : -1, 0, 0);
    },
    // O triângulo de parede que fecha a ponta do telhado (aresta ao longo de Z, em x=0).
    'empena': function (o, p, op) {
      var v = op.vao * 2, h = v * 0.25, tab = p.tipo === 'tabua', n = tab ? Math.max(2, Math.round(h / 0.3)) : 3, i, s;
      for (i = 0; i < n; i++) for (s = -1; s <= 1; s += 2) {
        var a = h * i / n, b = h * (i + 1) / n, za = a / h * v / 2, zb = b / h * v / 2, x = s * E, xs = x + (tab ? s * 0.022 : 0), q = acaso(i * 3 + s);
        var L = [xs, a, za, xs, a, v - za, x, b, v - zb]; if (i < n - 1) L.push(x, b, zb);
        folha(o, L, tab ? (q < 0.3 ? p.claro : p.base) : p.base, s, 0, 0);
      }
      if (!tab) perfil(o, [v / 2 - 0.22, h * 0.52, v / 2 + 0.22, h * 0.52, v / 2 + 0.22, h * 0.52 + 0.24, v / 2 - 0.22, h * 0.52 + 0.24], -E - 0.01, E + 0.01, 'x', p.detalhe, COR.preto);   // respiro
    },
    // Sobe 3 m ao longo de +Z ocupando duas células (z de 0 a 4), com 10 degraus.
    'escada': function (o, p) {
      degraus(o, 0.14, 1.86, 0, 0, 3, 4, 10, p.claro, p.escuro);
      var s;
      for (s = 0; s < 2; s++) {
        var xa = s ? 1.86 : 0.08, xb = xa + 0.06;
        perfil(o, [0, -0.25, 4, 2.75, 4, 3.25, 0, 0.3], xa, xb, 'x', p.detalhe, p.base, [null, false, null, false]);
      }
      // fundo (quem passa por baixo vê a escada fechada)
      folha(o, [0.14, -0.05, 0, 1.86, -0.05, 0, 1.86, 2.95, 4, 0.14, 2.95, 4], p.escuro, 0, -1, 0.7);
    },
    'pilar': function (o, p) {
      var f = 0.04, a = 0.14;
      perfil(o, [-a + f, -a, a - f, -a, a, -a + f, a, a - f, a - f, a, -a + f, a, -a, a - f, -a, -a + f], 0.2, 2.82, 'y', p.base, p.base, null, 0);
      perfil(o, [-0.19, -0.19, 0.19, -0.19, 0.19, 0.19, -0.19, 0.19], 0, 0.2, 'y', p.escuro, p.claro, null, 2);
      perfil(o, [-0.19, -0.19, 0.19, -0.19, 0.19, 0.19, -0.19, 0.19], 2.82, 3, 'y', p.claro, p.escuro, null, 3);
    },
    'cerca': function (o, p, op) {
      var i, t;
      for (i = 0; i < 2; i++) {                       // mourões tortos, de ponta cortada
        var x = 0.5 + i; t = (acaso(i * 3 + 2) - 0.5) * 0.06;
        galho(o, [[x, -0.12, 0, 0.075], [x + t * 0.5, 0.6, t, 0.066], [x + t, 1.22 + i * 0.06, t * 1.4, 0.058]], 5, p.escuro, { tampas: 2, corTampa: p.claro, giro: i });
      }
      barra(o, 0, 0.97, 0.075, 2, 0.97, 0.075, 0.035, 0.15, p.base);
      if (op.variacao === 1) { barra(o, 0, 0.47, 0.075, 1.02, 0.47, 0.075, 0.035, 0.14, p.claro); barra(o, 1.06, 0.4, 0.09, 2, 0.05, 0.16, 0.035, 0.14, p.claro); } // tábua caída
      else barra(o, 0, 0.47, 0.075, 2, 0.47, 0.075, 0.035, 0.14, p.claro);
    },
    // Folha de portão de 2 m com a dobradiça na origem.
    'portao': function (o, p) {
      var i;
      for (i = 0; i < 7; i++) { var q = acaso(i * 9 + 4), x = i * 0.284; cl(o, x + 0.008, 0.1 + q * 0.03, -0.018, x + 0.276, 1.2 + acaso(i + 40) * 0.09, 0.018, q < 0.4 ? p.claro : p.base, 4 + 8 + 16 + 32); }
      cl(o, 0, 1.0, -0.055, 2, 1.11, -0.018, p.escuro, 63 - 16);
      cl(o, 0, 0.25, -0.055, 2, 0.36, -0.018, p.escuro, 63 - 16);
      barra(o, 0.1, 0.36, -0.036, 1.9, 1.0, -0.036, 0.034, 0.1, p.escuro);        // travessa diagonal
      cl(o, 0, 0.98, 0.018, 0.34, 1.05, 0.026, COR.metalEscuro, 16); cl(o, 0, 0.28, 0.018, 0.34, 0.35, 0.026, COR.metalEscuro, 16);
    },
    // Bloco sob o piso (vai de −1,5 m até a face de baixo do piso). Use sempre com um 'piso' em cima.
    'fundacao': function (o, p) {
      cl(o, 0, -1.5, 0, 2, -0.35, 2, p.escuro, 1 + 2 + 16 + 32);
      cl(o, 0, -0.35, 0, 2, -0.1, 2, p.base, 1 + 2 + 16 + 32);
      cl(o, -0.05, -0.42, -0.05, 2.05, -0.3, 2.05, p.escuro, 1 + 2 + 16 + 32 + 4);
    },
  };
  // Variações de cada peça (opcoes.variacao); as que não estão aqui têm só a 0.
  var VARIA_PECA = { 'parede': 4, 'parede-janela': 3, 'telhado': 2, 'cerca': 2 };
  var DE_CELULA = { piso: 1, teto: 1, telhado: 1, fundacao: 1 };

  // Acabamento das peças: umidade na base, sombra sob o teto e manchas que somem nas bordas.
  var LAMA = rgb(0x7d6a4c);
  function acabarPeca(o, id, p) {
    var i, n = o.p.length / 3, um = rgb(COR.limo), parede = id.indexOf('parede') === 0 || id === 'meia-parede', chapa = p.tipo === 'chapa', fe = rgb(COR.ferrugem), k;
    var pau = p.tipo === 'tabua';
    if (id === 'porta' || id === 'pilar' || id === 'escada' || id === 'portao' || id === 'cerca') {
      acabar(o, { feito: pau || (id === 'porta' && !chapa) ? 9 : 0, tom: 0.09, escala: 0.6, umido: id === 'escada' ? 0 : 0.35, forcaUmida: 0.45, ferrugem: chapa ? 0.4 : 0, oc: id === 'porta' ? 0.12 : 0.3, forca: 0.8, chao: id !== 'porta' });
      return;
    }
    for (i = 0; i < n; i++) {
      var j = i * 3, x = o.p[j], y = o.p[j + 1], z = o.p[j + 2], f = 1;
      var borda = id === 'empena' ? 1 : Math.sin(Math.PI * Math.max(0, Math.min(2, x)) / 2);
      if (DE_CELULA[id] && id !== 'telhado') borda *= Math.sin(Math.PI * Math.max(0, Math.min(2, z)) / 2);
      if (parede) {
        var hu = linhaUmida(Math.max(0, Math.min(2, x)));
        if (p.agua) { // barro até a linha e mais escuro no pé; a beira torta e o risco de onde parou são do material (MARCA)
          if (y < p.agua + 0.01) { k = 0.66 + 0.12 * Math.max(0, 1 - y / 0.6); var la = LAMA; for (var e2 = 0; e2 < 3; e2++) o.c[j + e2] += (la[e2] * 0.95 - o.c[j + e2]) * k; }
        } else if (y < hu + 0.02) { k = 0.62 * Math.min(1, Math.max(0, (hu - y) / (hu - 0.1))) + 0.04; for (var e = 0; e < 3; e++) o.c[j + e] += (um[e] * 0.75 - o.c[j + e]) * k; }
        if (chapa && y < 0.61) { k = y < 0.1 ? 0.7 : 0.12 + 0.3 * acaso3(Math.round(x * 4) % 8, 3, z > 0 ? 1 : 0); for (e = 0; e < 3; e++) o.c[j + e] += (fe[e] - o.c[j + e]) * k; }
        if (y > 2.2) f *= 1 - 0.34 * (y - 2.2) / 0.8;
        if (y < 0.02) f *= 0.7;
      } else if (id === 'empena') f *= 0.68 + 0.32 * Math.min(1, y / (0.25 * 2)) * 0.8;
      else if (id === 'fundacao') f *= y < -0.29 && y > -0.36 ? 0.75 : 1;
      f *= 1 + 0.16 * borda * (ruido(x * 1.6 + 3, y * 1.6 + 1, z * 1.6 + 9) * 2 - 1);
      o.c[j] *= f; o.c[j + 1] *= f; o.c[j + 2] *= f;
    }
    if (id === 'parede-janela' || id === 'parede-porta') ocluirVao(o, id === 'parede-porta');
    if (o.h) for (i = 0; i < n * 3; i++) if (o.h[(i / 3) | 0] === COR.vidroClaro || o.h[(i / 3) | 0] === 0xc3d0d0) o.n[i] *= 8.5; // o caco de vidro não leva o reboco da parede
    if (o.h && id !== 'telhado' && !chapa) for (i = 0; i < n; i += 3) if (pau || FEITO_DE[o.h[i]] === 9 || (o.h[i] === p.detalhe && p.tipo !== 'placa' && id !== 'empena')) veio(o, i); // batente, caixilho, tábua do piso e do forro
  }
  // Escurece a parede encostada no batente (sombra de contato do vão).
  function ocluirVao(o, porta) {
    var x0 = porta ? GRADE.portaX : 0.5, x1 = porta ? x0 + GRADE.portaLargura : 1.5, y1 = porta ? GRADE.portaAltura : 2.1, i;
    for (i = 0; i < o.p.length; i += 3) {
      var x = o.p[i], y = o.p[i + 1], z = Math.abs(o.p[i + 2]);
      if (Math.abs(z - E) > 0.03) { if (z < 0.05) { o.c[i] *= 0.8; o.c[i + 1] *= 0.8; o.c[i + 2] *= 0.8; } continue; }
      if (x > x0 - 0.02 && x < x1 + 0.02 && y > (porta ? -1 : 0.95) && y < y1 + 0.02) { o.c[i] *= 0.72; o.c[i + 1] *= 0.72; o.c[i + 2] *= 0.72; }
    }
  }

  // Painel de janela: os vértices da beira numa altura que o painel liso não tem, e os vizinhos de baixo e de cima que ele tem:
  // [vértice, o de baixo, o de cima, quanto do de cima]. O 45-cenario usa para a luz pintada não dar degrau na emenda.
  function beirasDe(g, p) {
    var P = g.attributes.position.array, N = g.attributes.normal.array, L = fiadas(p), r = [], n = P.length / 3, i, k;
    function tem(y) { for (var j = 0; j < L.length; j++) if (Math.abs(L[j] - y) < 0.003) return true; return false; }
    for (i = 0; i < n; i++) {
      var x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = -1, b = -1; if ((x > 0.002 && x < 1.998) || Math.abs(Math.abs(z) - E) > 0.002 || Math.abs(N[i * 3 + 1]) > Math.abs(N[i * 3 + 2]) || tem(y)) continue;
      for (k = 0; k < n; k++) {
        var yk = P[k * 3 + 1]; if (Math.abs(P[k * 3] - x) > 0.002 || Math.abs(P[k * 3 + 2] - z) > 0.002 || !tem(yk) || N[k * 3 + 2] * N[i * 3 + 2] <= 0) continue;
        if (yk < y) { if (a < 0 || yk > P[a * 3 + 1]) a = k; } else if (b < 0 || yk < P[b * 3 + 1]) b = k;
      }
      if (a >= 0 && b >= 0) r.push([i, a, b, (y - P[a * 3 + 1]) / (P[b * 3 + 1] - P[a * 3 + 1])]);
    }
    return r;
  }

  function peca(id, paleta, opcoes) {
    var fazer = PECAS[id];
    if (!fazer) return null;
    var vao = opcoes && Number.isFinite(opcoes.vao) ? Math.max(1, Math.round(opcoes.vao)) : 1;
    var v = opcoes && Number.isFinite(opcoes.variacao) ? Math.abs(Math.floor(opcoes.variacao)) % (VARIA_PECA[id] || 1) : 0;
    var nome = typeof paleta === 'string' ? paleta : (paleta ? null : 'madeira');
    var chave = nome ? 'peca|' + id + '|' + nome + '|' + vao + '|' + v : null;
    if (chave && cache[chave]) return cache[chave];
    var o = new Obra(), p = paletaDe(paleta); o.h = []; o.geral = true;
    o.variacao = p.tipo === 'tabua' || id === 'telhado' || id === 'piso' ? 0.13 : (p.tipo === 'chapa' ? 0.05 : 0.02);
    fazer(o, p, { vao: vao, variacao: v });
    acabarPeca(o, id, p);
    var g = geometria(o);
    if (chave) cache[chave] = g;      // paleta avulsa (objeto) não entra no cache: é de quem pediu
    return g;
  }

  // ── registro dos arquivos 33 a 37-malhas-*.js ─────────────────────────────────────────────────
  // Devolve o que está no cache com a chave dada ou faz e guarda.
  function guardar(chave, fazer) { return cache[chave] || (cache[chave] = fazer()); }

  return {
    GRADE: GRADE, PALETAS: PALETAS, CORES: COR,
    material: material,
    caixa: caixa, prisma: prisma, cilindro: cilindro, telhado: telhado, rampa: rampa, escada: escada,
    pintar: pintar, fundir: fundir, colocada: colocada, sombrear: sombrear, espelhada: espelhada,
    peca: peca, pecas: Object.keys(PECAS),
    variacoesPeca: function (id) { return PECAS[id] ? VARIA_PECA[id] || 1 : 0; },
    triangulos: triangulos, descartar: descartar,
    // ferramentas para os outros arquivos da fábrica (não são para os sistemas do jogo)
    kit: { beirasDe: function (g, paleta) { return beirasDe(g, paletaDe(paleta)); }, Obra: Obra, transformar: transformar, semTransformar: semTransformar, face: face, cx: cx, cl: cl, perfil: perfil, cil: cil, barra: barra,
      bolha: bolha, pedra: pedra, torno: torno, galho: galho, chanfrada: chanfrada, moldura: moldura, folha: folha, folhaDupla: folhaDupla, suavizar: suavizar,
      acabar: acabar, superficie: superficie, empedrar: empedrar, madeirar: madeirar, feitoDe: feitoDe, geometria: geometria, acaso: acaso, ruido: ruido, rgb: rgb, guardar: guardar },
  };
})();
