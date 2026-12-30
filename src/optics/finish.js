import * as T from 'three'
import { lens } from './lens.js'
import { wetPaving } from './platform.js'
import { brushed, studio } from './studio.js'

// Detach the old WebGL caches without removing the CPU geometry or images.
// The eye and mouth sheets use sampler uniforms instead of material.map.
function releaseBindings(scene) {
  const resources = new Set()
  scene.traverse((node) => {
    if (node.geometry) resources.add(node.geometry)
    if (node.isInstancedMesh && !node.morphTexture) resources.add(node)
    if (node.shadow?.map) {
      node.shadow.dispose()
      node.shadow.map = node.shadow.mapPass = null
    }
    const material = node.material
    if (!material) return
    for (const m of Array.isArray(material) ? material : [material]) {
      if (m.map) resources.add(m.map)
      if (m.uniforms) {
        for (const { value } of Object.values(m.uniforms))
          if (value?.isTexture && !value.isRenderTargetTexture) resources.add(value)
      }
    }
  })
  for (const resource of resources) resource.dispose()
}

// All resources here are local to the owning context. Rebuild generated
// reflection maps after Android has evicted a background WebView's context.
export class Finish {
  constructor(renderer, style, floors) {
    this.renderer = renderer
    this.style = style
    this.floors = floors
    this.lost = false
    this.lose = () => {
      // Three rebuilds its WebGL caches on restore. Release the old targets
      // and their disposal listeners while their original context is lost.
      this.lost = true
      this.free()
      this.grade = null
      if (this.scene) releaseBindings(this.scene)
    }
    this.restore = () => {
      this.lost = false
      renderer.shadowMap.needsUpdate = true
    }
    renderer.domElement.addEventListener('webglcontextlost', this.lose)
    renderer.domElement.addEventListener('webglcontextrestored', this.restore)
  }
  free() {
    this.mirror?.dispose()
    this.fx?.dispose()
    this.environment?.dispose()
    this.coat?.grain?.dispose()
    this.mirror = this.fx = this.environment = this.coat = null
    this.reflected = 0
  }
  setup(grade) {
    this.free()
    this.grade = grade
    if (!grade.level) return
    const renderer = this.renderer,
      gl = renderer.getContext()
    const rich = grade.level >= 2
    const hdr =
      rich && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
    // A polished, single-pass fallback remains available without renderable
    // half-float attachments. The selected preference stays unchanged.
    if (hdr) {
      this.environment = studio(renderer)
      this.fx = lens(renderer, this.style, grade.level === 3)
    }
    const grain = rich ? brushed() : null
    this.coat = {
      grain,
      env: this.environment?.texture ?? null,
      ambient: this.style === 'yard' ? 0.55 : this.style === 'stand' ? 0.59 : 0.45,
      uniforms: {
        grain: { value: grain },
        lampBoost: { value: hdr ? (grade.level === 3 ? 1 : 0.78) : 0.03 },
        firePosition: { value: new T.Vector4(0, 0, 0, 0) },
        fireColor: { value: new T.Color(0) },
      },
    }
  }
  begin(grade, ordnance) {
    if (this.lost) return null
    if (grade !== this.grade) this.setup(grade)
    const coat = this.coat
    if (!coat) return null
    coat.head = null
    const { firePosition, fireColor } = coat.uniforms
    if (ordnance?.firePosition?.w > 0 && !ordnance.reduced) {
      firePosition.value.copy(ordnance.firePosition)
      fireColor.value.copy(ordnance.fireColor)
    } else firePosition.value.w = 0
    return coat
  }
  draw(scene, camera, yard) {
    if (this.lost) return
    this.scene = scene
    this.reflected = 0
    if (!this.fx) {
      this.renderer.render(scene, camera)
      return
    }
    if (this.floors && this.grade.level === 3 && yard.visible) {
      if (!this.mirror) this.mirror = wetPaving(this.renderer, scene, camera, this.floors, this.coat.grain)
      this.reflected = this.mirror.draw(yard.clock, yard.moving, yard.still)
    }
    this.fx.paint(scene, camera, this.coat.head, yard?.portrait)
  }
  info() {
    return {
      finish: this.grade?.id,
      hdr: !!this.fx,
      surface: this.coat?.env ? 'pbr' : this.coat ? 'polished' : 'enamel',
      mirror: !!this.mirror,
      reflected: this.reflected,
    }
  }
  destroy() {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.lose)
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.restore)
    this.scene = null
    this.free()
    this.grade = null
  }
}
