// Os nomes do three r186 que o Água Parada usa (substitui a lista do kit: veja montar.mjs).
//
// Fora daqui, em relação ao kit: GLTFLoader, esqueleto, animação e os materiais Standard, Phong e
// Toon. Toda a arte do jogo é gerada por código (32-malhas.js), então nada disso é usado e o
// cartucho fica menor. A mais: ShaderChunk e ShaderLib (a névoa com direção troca os trechos de
// neblina de TODOS os materiais num lugar só, em 30-palco.js), InstancedBufferGeometry (capim) e
// RGFormat (mapa de sombra do chão).
//
// Import NOMEADO de propósito: `import *` traria carregadores de rede, que o validador recusa.
export {
  // cena, câmeras e objetos
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Group, Object3D, Mesh, InstancedMesh,
  Points, LineSegments, Sprite, LOD,
  // geometrias
  BufferGeometry, InstancedBufferGeometry, BufferAttribute, Float32BufferAttribute, Uint16BufferAttribute, Float16BufferAttribute, InstancedBufferAttribute,
  PlaneGeometry, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, CapsuleGeometry,
  CircleGeometry, RingGeometry, TorusGeometry, IcosahedronGeometry, OctahedronGeometry, DodecahedronGeometry,
  LatheGeometry,
  // materiais
  MeshBasicMaterial, MeshLambertMaterial, PointsMaterial, SpriteMaterial, LineBasicMaterial, ShaderMaterial, MeshDepthMaterial,
  // trechos de shader
  ShaderChunk, ShaderLib,
  // texturas
  Texture, DataTexture, DataArrayTexture, CompressedArrayTexture, CanvasTexture, TextureLoader, LoadingManager,
  // luzes
  AmbientLight, HemisphereLight, DirectionalLight, PointLight, SpotLight,
  // matemática
  Color, Fog, FogExp2, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion, Euler, Box3, Sphere,
  Ray, Raycaster, Plane, Frustum, MathUtils,
  // constantes
  SRGBColorSpace, LinearSRGBColorSpace, NoColorSpace, NoToneMapping, ACESFilmicToneMapping, NeutralToneMapping,
  NearestFilter, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping,
  AdditiveBlending, NormalBlending, MultiplyBlending, FrontSide, BackSide, DoubleSide,
  DynamicDrawUsage, StaticDrawUsage, RGBAFormat, RGFormat, RedFormat, UnsignedByteType, FloatType,
  PCFShadowMap, BasicShadowMap,
} from 'three';

// Juntar geometrias estáticas numa só = menos chamadas de desenho. Caminho relativo porque esta pasta
// não tem node_modules: o three instalado é o do kit.
export { mergeGeometries } from '../../../../modelo-3d/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
