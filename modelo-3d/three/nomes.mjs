// A LISTA FECHADA do que o cartucho usa do three r186.
//
// Import NOMEADO de propósito: o `import * from 'three'` traz o FileLoader e o ImageBitmapLoader,
// que contêm `fetch(` — o validador do Console reprova o cartucho só por o texto existir.
// O montador ainda troca esses dois carregadores por versões sem rede (veja sem-rede.mjs).
//
// Cada nome custa bytes no cartucho. Precisa de mais um? Acrescente aqui e rode `npm run montar`:
// ele confere que nada proibido entrou e mostra o tamanho do three.
export {
  // cena, câmeras e objetos
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Group, Object3D, Mesh, InstancedMesh,
  SkinnedMesh, Bone, Skeleton, Points, LineSegments, Sprite, LOD,
  // geometrias
  BufferGeometry, BufferAttribute, Float32BufferAttribute, Uint16BufferAttribute, InstancedBufferAttribute,
  PlaneGeometry, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, CapsuleGeometry,
  CircleGeometry, RingGeometry, TorusGeometry, IcosahedronGeometry, OctahedronGeometry, DodecahedronGeometry,
  LatheGeometry,
  // materiais (Lambert e Toon são os baratos; Standard é PBR e pesa no celular)
  MeshBasicMaterial, MeshLambertMaterial, MeshToonMaterial, MeshPhongMaterial, MeshStandardMaterial,
  PointsMaterial, SpriteMaterial, LineBasicMaterial, ShaderMaterial,
  // texturas
  Texture, DataTexture, CanvasTexture, TextureLoader, LoadingManager,
  // luzes
  AmbientLight, HemisphereLight, DirectionalLight, PointLight, SpotLight,
  // matemática
  Color, Fog, FogExp2, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion, Euler, Box3, Sphere,
  Ray, Raycaster, Plane, Frustum, MathUtils,
  // animação (clipes do Blender via GLB)
  AnimationMixer, AnimationClip, AnimationAction, NumberKeyframeTrack, VectorKeyframeTrack,
  QuaternionKeyframeTrack, LoopOnce, LoopRepeat, LoopPingPong,
  // constantes
  SRGBColorSpace, LinearSRGBColorSpace, NoToneMapping, ACESFilmicToneMapping, NeutralToneMapping,
  NearestFilter, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping,
  AdditiveBlending, NormalBlending, MultiplyBlending, FrontSide, BackSide, DoubleSide,
  DynamicDrawUsage, StaticDrawUsage, RGBAFormat, RedFormat, UnsignedByteType,
  PCFShadowMap, BasicShadowMap,
} from 'three';

// Modelos do Blender: GLB (binário) embutido no cartucho, lido por GLTFLoader.parse(ArrayBuffer).
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// Clonar personagem com esqueleto (vários inimigos do mesmo modelo, cada um com a sua animação).
export { clone as clonarComEsqueleto } from 'three/addons/utils/SkeletonUtils.js';
// Juntar geometrias estáticas numa só = menos chamadas de desenho.
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
