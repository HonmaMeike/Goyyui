// Browser half of gear-art.mjs. These are the exact live meshes, including
// faction paints and joint poses. Fit using visible vertices, not a bounding
// sphere, so narrow gun barrels and the high mast of the Ark are never cut.
import * as T from 'three'
import { fitStock, updateStock, detachStock } from '../src/foundry.js'
import { rivalCar } from '../src/huntModels.js'
import { trainModel } from '../src/fleetModels.js'
import { combat, support } from '../src/arena/catalog.js'
import { gunIds, carIds } from '../src/fleetCatalog.js'
import { rivals, targetTypes } from '../src/huntData.js'

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 155)
const key = new T.DirectionalLight(0xffefd6, 2.45)
key.position.set(6, 9, 5)
const rim = new T.DirectionalLight(0x98dcff, 3.17)
rim.position.set(-4, 7, -6)
const fill = new T.DirectionalLight(0xffad75, 1.71)
fill.position.set(-6, 3, 5)
scene.add(new T.HemisphereLight(0xfffaff, 0x869dc3, 1.43), key, rim, fill)

function pose(root, item) {
  if (item.enemy) {
    const i = item.enemy - 1
    const second = ['command', 'battery', 'hangar', 'frost', 'railgun', 'shield'][i]
    for (const [j, k] of ['drive', second, i === 5 ? 'railgun' : 'battery'].entries()) {
      const m = rivalCar(root, rivals[i], k, j === 0 ? 5.27 : -(j - 1) * 4.65)
      if (m.weapon) m.weapon.yaw.rotation.y = -0.55
    }
    return
  }
  if (item.id) {
    const c = item
    const gun = c.allowed?.[0]
    const m = trainModel(root, { id: c.body, model: c.id, lv: 1, mounts: gun ? [{ gun, op: null }] : [] }, 0)
    if (gun) {
      const t = m.towers.get(c.body + '-0')
      t.yaw.rotation.y = -0.13
      t.pitch.rotation.z = 0.096
    }
    return
  }
  const m = fitStock(root, item.key, 5)
  if (m.joints.Traverse) m.joints.Traverse.rotation.y = item.gun ? 0 : -0.083
  if (m.joints.Elevation) m.joints.Elevation.rotation.z = 0.082
}

function draw(item, w, h) {
  const root = new T.Group()
  scene.add(root)
  pose(root, item)
  renderer.setSize(w * 2, h * 2)
  camera.position.set(item.enemy ? 27 : 21, item.gun ? 10 : 12.3, 35)
  camera.lookAt(0, 0, 0)
  camera.zoom = 1
  camera.updateProjectionMatrix()
  updateStock(scene, camera, 32000, 1.287, 0.791, 'sharp')
  root.updateMatrixWorld(true)
  const box = new T.Box3(),
    sv = new T.Vector3(),
    into = new T.Matrix4()
  root.traverseVisible((o) => {
    if (!o.isMesh) return
    into.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld)
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) box.expandByPoint(sv.fromBufferAttribute(p, i).applyMatrix4(into))
  })
  const size = box.getSize(new T.Vector3()),
    center = box.getCenter(new T.Vector3())
  const unit = 1.075 * Math.max(size.x / w, size.y / h)
  camera.left = center.x - w * 0.5 * unit
  camera.right = center.x + w * 0.5 * unit
  camera.top = center.y + h * 0.5 * unit
  camera.bottom = center.y - h * 0.5 * unit
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
  root.removeFromParent()
  detachStock(root)
}
function atlas(cards, w, h, columns) {
  const canvas = document.createElement('canvas')
  canvas.width = w * columns
  canvas.height = h * Math.ceil(cards.length / columns)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  for (const [i, item] of cards.entries()) {
    draw(item, w, h)
    ctx.drawImage(renderer.domElement, (i % columns) * w, Math.floor(i / columns) * h, w, h)
  }
  return canvas.toDataURL('image/webp', 0.953)
}

const enemies = [...rivals.map((r) => r.id), ...Object.keys(targetTypes).filter((k) => k !== 'drive')].map(
  (id) => ({ key: 'enemy-' + id }),
)
const heads = Array.from({ length: 8 }, (_, i) => ({ key: 'head-' + i }))
const list = [...heads, ...combat, ...support]
const gear = [
  ...gunIds.map((id) => ({ key: 'gun-' + id, gun: true })),
  ...carIds.slice(1).map((id) => ({ key: 'car-' + id })),
  heads[0],
]
if (window.printCatalogue) {
  window.stockPhoto = (item, w, h) => {
    draw(item, w, h)
    return renderer.domElement.toDataURL('image/png')
  }
} else {
  window.images = window.rivalSheet
    ? {
        'hunt-parts': atlas(enemies, 248, 160, 5),
        'hunt-trains': atlas(
          rivals.map((_, i) => ({ enemy: i + 1 })),
          792,
          300,
          2,
        ),
      }
    : {
        'rail-gear': atlas(gear, 416, 260, 4),
        ...Object.fromEntries(list.map((c, i) => ['ar-unit-' + i, atlas([c], 286, 176, 1)])),
      }
  renderer.dispose()
}
