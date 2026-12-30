import { Mesh, MeshStandardMaterial, Color, DoubleSide } from 'three'

// The authoring tools run outside the game. The same finish classes become
// small per-vertex IDs after packing, so a suit with dozens of individually
// modelled seams still renders as one articulated piece.
export const finishes = {
  cloth: [0.59, 0],
  velvet: [0.5, 0.012],
  leather: [0.46, 0.045],
  sole: [0.66, 0.012],
  skin: [0.64, 0],
  pearl: [0.29, 0.16],
  gold: [0.26, 0.65],
  hair: [0.44, 0.025],
  enamel: [0.34, 0.08],
  cheek: [0.66, 0],
  lashes: [0.61, 0],
  glass: [0.19, 0.21],
  lamp: [0.26, 0.1],
}

export function piece(parent, geometry, hex, kind = 'cloth', slot) {
  if (!Object.hasOwn(finishes, kind)) throw new Error('Unknown finish ' + kind)
  const [roughness, metalness] = finishes[kind]
  if (!geometry.attributes.normal) geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({
    color: new Color(hex),
    vertexColors: !!geometry.attributes.color,
    side: DoubleSide,
    roughness,
    metalness,
  })
  const mesh = new Mesh(geometry, material)
  mesh.userData.finish = kind
  if (slot) mesh.userData.slot = slot
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
