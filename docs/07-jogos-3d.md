# 7. Jogos 3D no Console

Dá para fazer jogo 3D de verdade como cartucho baixável: personagem animado, mundo aberto, câmera livre, 60 qps num celular intermediário. Os cartuchos 3D oficiais do Pulsy já rodam assim. Este guia diz **o que cabe, com que motor, com que qualidade e como**, e o kit pronto está em [`modelo-3d/`](../modelo-3d/).

## O que o Console permite (e o que bloqueia)
O cartucho roda num WebView com a CSP do Console (veja [`01-contrato.md`](01-contrato.md)). Para 3D isso significa:

| Recurso | No cartucho |
|---|---|
| **WebGL2** (OpenGL ES 3.0) | ✅ é o caminho. three r163+ só usa WebGL2 |
| WebGPU | ❌ não conte com ele no WebView do Android |
| **WebAssembly** | ❌ a CSP não tem `wasm-unsafe-eval`. O validador recusa |
| Web Workers | ❌ a CSP bloqueia worker de `blob:`. Tudo roda na thread da página |
| Rede (`fetch`, XHR, WebSocket) | ❌ nem para carregar o próprio modelo. Tudo vem embutido |
| `import()` / vários arquivos | ❌ um HTML só; o código vira um `<script>` clássico |
| Imagens, áudio, modelos | ✅ embutidos em base64 (`data:`/`blob:`), lidos sem rede |
| `localStorage` | ✅ isolado por cartucho (saves) |
| Sintaxe | ES2019 (WebView 69+). `?.`, `??`, campos de classe e `static {}` quebram em aparelho antigo |

Sem WebAssembly ficam de fora: Unity, Godot, decodificadores Draco/Basis/KTX2/Meshopt, física Rapier/Havok/Ammo (WASM) e qualquer biblioteca que dependa deles.

## Qual motor
| Motor | Dá? | Por quê |
|---|---|---|
| **three.js r186 mínimo** (o kit) | ✅ **recomendado** | ~0,65 MB com o carregador de modelos do Blender; sem WASM; já medido no aparelho |
| WebGL2 escrito à mão | ✅ | Controle total e menor tamanho, mas você reescreve o que o three já tem |
| Canvas 2D / raycaster | ✅ | Ótimo para 2D, 2.5D e "pseudo-3D" estilo anos 90 |
| Babylon.js | ⚠️ não recomendado | Bem maior que o three mínimo; física (Havok), Draco e KTX2 dependem de WASM |
| PlayCanvas (motor) | ⚠️ não recomendado | O editor exporta vários arquivos carregados pela rede; física em WASM |
| Phaser / PixiJS (2D) | ⚠️ | Os carregadores trazem `fetch(`/`XMLHttpRequest(` no texto e o validador recusa o arquivo; exigiria o mesmo truque do kit (trocar os carregadores) |
| Unity (WebGL) | ❌ | WebAssembly obrigatório, vários arquivos, 10–30 MB |
| Godot (Web) | ❌ | WebAssembly, `.pck` baixado pela rede; Godot 4 ainda pede threads |
| Unreal | ❌ | Não exporta para a web |

**Por que o three "mínimo":** o `import * from 'three'` traz o `FileLoader`, que tem `fetch(` no código, e o validador recusa o cartucho só por o texto existir. O kit importa só os nomes de [`modelo-3d/three/nomes.mjs`](../modelo-3d/three/nomes.mjs) e troca os dois carregadores de rede do three por versões que leem o que está embutido ([`sem-rede.mjs`](../modelo-3d/three/sem-rede.mjs)). Com isso o `GLTFLoader` funciona: modelos do Blender entram no cartucho.

## Qualidade gráfica: o que esperar
Referência: **Galaxy S10** (GPU Mali-G76), aparelho intermediário de hoje.

**Medido em cartuchos 3D oficiais, three r186, 60 qps:**
- mundo aberto com câmera livre: **42–50 chamadas de desenho e ~52 mil triângulos** na tela, 60 qps (pior quadro 17 ms), aparelho a ~28 °C;
- luta 2.5D com personagens detalhados: 60 qps na cabine e na tela cheia, inclusive com **antisserrilhado MSAA 4×** na qualidade alta;
- jogo 3D com **sombra em tempo real** (shadow map PCF) **e** antisserrilhado: a GPU fica no limite (54–59 qps nas cenas pesadas). Sombra em tempo real é o primeiro corte.

**Orçamento por quadro para 60 qps** (o modelo-3d mostra tudo isso no medidor, botão Ⓨ):

| | Alvo | Teto |
|---|---|---|
| Chamadas de desenho | ≤ 40 | ~60 |
| Triângulos visíveis | ≤ 50 mil | ~80 mil, com pouca coisa mais pesando |
| Luzes | 1 direcional + 1 hemisférica | algumas pontuais em Lambert |
| Texturas | 512–1024 px, poucas | 2048 só em exceção |
| Ossos por personagem | ≤ 40 | ~60, com poucos personagens animados ao mesmo tempo |

**A tela é pequena** e isso joga a favor: na cabine o jogo tem ~420 × 370 px de CSS (pixel ratio 1,5–2) e na tela cheia ~828 × 411 (1,3–1,75). Detalhe que não aparece nesse tamanho é desperdício.

### Estilos que rendem bonito no celular
- **Low-poly, toon/cel, voxel, "diorama"**: cor por vértice ou paleta pequena, faces chapadas, contorno. Leve e com cara de jogo pronto.
- **Luz "assada"**: pinte a iluminação nas cores dos vértices ou numa textura no Blender; no jogo use `MeshLambertMaterial` ou `MeshToonMaterial`.
- **Neblina + céu em degradê**: corta a distância de desenho e esconde o "fim do mundo".
- **PBR** (`MeshStandardMaterial`): possível em poucos objetos, com pixel ratio menor. O modelo troca o PBR dos GLB por Lambert (`Palco.materialLeve`).

### O que custa caro (e o que usar no lugar)
| Caro | Barato |
|---|---|
| Sombra em tempo real (shadow map) | Disco de sombra sob o personagem (o modelo faz) ou sombra assada no chão |
| Pós-processamento (bloom, SSAO, DOF): cada passe redesenha a tela | Cores fortes, emissivo, neblina; no máximo um passe simples na qualidade alta |
| Centenas de objetos separados | `InstancedMesh` (220 árvores = 2 desenhos no modelo) e `mergeGeometries` no cenário fixo |
| Muitas luzes pontuais | Luz assada + emissivo |
| Transparência empilhada (folhas, fumaça) | `alphaTest` (recorte) em vez de mistura; teto de partículas |
| Pixel ratio 2 sempre | Qualidade automática por qps (o modelo faz: alta → média → baixa) |

## Modelos do Blender → cartucho
1. **Modele leve.** Pense na tela de 420 px: um personagem principal com 3–8 mil triângulos já fica ótimo; inimigos com 1–3 mil.
2. **Exporte** em *Arquivo → Exportar → glTF 2.0*, formato **glTF Binário (.glb)**, com "+Y para cima", modificadores aplicados e as animações (ações/NLA). **Não** marque compressão Draco.
3. **Otimize** com o [gltf-transform](https://gltf-transform.dev) (roda no seu computador, não no cartucho):
   ```bash
   npx @gltf-transform/cli optimize personagem.glb otimizado.glb \
     --compress quantize --texture-compress webp --texture-size 1024
   ```
   - `quantize` (KHR_mesh_quantization) diminui a geometria e o three lê **sem decodificador**.
   - `webp` (EXT_texture_webp) o three também lê direto.
   - **Sempre passe `--compress quantize`**: sem ele, o padrão é `meshopt`, que precisa de decodificador em WebAssembly e o Console bloqueia. Pelo mesmo motivo, **não use** `--compress draco` nem `--texture-compress ktx2`.
   - O `optimize` também **simplifica** a malha (`--simplify`), junta malhas e materiais (`--join`, `--palette`) por padrão. Se algum detalhe sumir, desligue com `--simplify false`, `--palette false`.
   - Conferido com o gltf-transform 4.5.1: um modelo com textura PNG virou WebP + quantizado, carregou dentro de um cartucho sob a CSP do Console, sem rede e sem erro, com as cores da textura certas; os modelos do kit (com animações) passaram no teste completo.
4. **Ponha** o `.glb` em `ativos/modelos/` do seu projeto. O montador embute e compacta.
5. **Carregue** no jogo:
   ```js
   Ativos.modelo('modelos/heroi.glb').then(function (gltf) {
     Palco.materialLeve(gltf.scene);                  // PBR → Lambert (barato)
     var mixer = new THREE.AnimationMixer(gltf.scene);
     mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, 'andar')).play();
     var outro = THREE.clonarComEsqueleto(gltf.scene); // mais um inimigo, com esqueleto próprio
   });
   ```
   Só `.glb`. Um `.gltf` com `.bin` ou imagens separadas não funciona (não há arquivos fora do HTML).

⚠️ No glTF a cor (`baseColorFactor`) é **linear**, não a da tela. O Blender converte sozinho; quem escreve o número à mão tem de converter (o laranja `#EE9A38` vira `0,85 0,32 0,04`).

## Física e colisão
Sem WebAssembly, a física pronta precisa ser JavaScript puro:
- **Colisão própria** (o que o modelo faz): chão por função de altura, obstáculos como círculos numa grade espacial, pulo com gravidade. Resolve plataforma, aventura e mundo aberto com custo quase zero.
- **cannon-es** (JS puro) para caixas empilhando, veículos e objetos rolando. Acrescente ao projeto e rode o montador: ele confere que nada proibido entrou.
- Rapier, Havok, Ammo (WASM), PhysX: não rodam no Console.

## Som
WebAudio gerado no código pesa zero bytes (o modelo tem efeitos e uma música procedural). Trechos curtos em `.ogg` entram em `ativos/sons/` e tocam com `Ativos.som(nome, contextoDeAudio)`. Música gravada longa é o que mais come os 6 MB: veja [`08-jogo-grande.md`](08-jogo-grande.md).

## Cuidados que derrubam jogo 3D
- **Perda do contexto WebGL** (troca de app, pouca memória): trate `webglcontextlost` com `preventDefault()` e redesenhe no `webglcontextrestored`. O validador avisa se faltar.
- **Exceção não tratada** (inclusive promessa rejeitada sem `.catch`) vira "Este cartucho travou". Todo carregamento de ativo precisa de `.catch`.
- **Memória:** se o processo do WebView estourar, o Console fecha o cartucho ("ficou sem memória"). Libere geometria, textura e material com `.dispose()` ao trocar de fase.
- **Pausa:** pare o laço no `onPause(true)`. GPU parada é bateria e temperatura poupadas.
- **Tela cheia:** a área muda de tamanho; recalcule no `resize` e, se quiser, ajuste a qualidade em `onScreen(modo)`.

## O kit
[`modelo-3d/`](../modelo-3d/) é um jogo 3D pequeno e completo (robô animado do GLB, mundo com 220 árvores, cristais, câmera em 3ª pessoa, pausa, saves, qualidade automática, medidor) e as ferramentas para montar o seu: veja o [`README`](../modelo-3d/README.md) dele.
