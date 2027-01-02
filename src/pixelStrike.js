import * as T from 'three'
import { atlasHeight, atlasPng, atlasWidth, clips } from './pixelStrikeAtlas.js'
import { contact } from './supportFx.js'

const gunClips = {
  burst: ['muzzle', 'hit'],
  frost: ['frost', 'icehit'],
  rocket: ['heavy', 'blast'],
  arc: ['zap', 'zap'],
  rail: ['cannon', 'crit'],
  flak: ['heavy', 'hit'],
  ember: ['flame', 'blast'],
  laser: ['plasma', 'zap'],
  void: ['void', 'void'],
  orbit: ['smite', 'smite'],
  swarm: ['muzzle', 'hit'],
  barrage: ['heavy', 'blast'],
  plasma: ['plasma', 'zap'],
  saw: ['disc', 'hit'],
  acid: ['acid', 'acid'],
  gauss: ['cannon', 'crit'],
}
const muzzleScale = {
  burst: 2.4,
  frost: 3.4,
  rocket: 3.2,
  arc: 2.9,
  rail: 3.3,
  flak: 3,
  ember: 3.3,
  laser: 2.9,
  void: 3.2,
  orbit: 3,
  swarm: 2.3,
  barrage: 3.1,
  plasma: 3,
  saw: 2.6,
  acid: 3.1,
  gauss: 3.7,
}
const hitScale = {
  burst: 2.9,
  frost: 3.3,
  rocket: 4.4,
  arc: 3.1,
  rail: 3.7,
  flak: 3,
  ember: 4.1,
  laser: 3,
  void: 4.2,
  orbit: 4.6,
  swarm: 2.8,
  barrage: 4.3,
  plasma: 3.5,
  saw: 3,
  acid: 3.7,
  gauss: 4.2,
}

function frameOf(clip, age) {
  const data = clips[clip]
  if (!data) return null
  const i = Math.min(data.frames.length - 1, Math.max(0, Math.floor(age * data.fps)))
  if (age > data.frames.length / data.fps) return null
  return data.frames[i]
}

const skillClips = [
  ['charge', 'swarm', 6.8, 10.4],
  ['ward', 'ward', 8.2, 9.6],
  ['mend', 'mend', 7.6, 10.2],
  ['nova', 'nova', 8.4, 11.2],
  ['bolt', 'bolt', 7.8, 11.6],
  ['overclock', 'overclock', 7.6, 9.4],
  ['lance', 'lance', 7.4, 12.4],
  ['quake', 'quake', 8.0, 11.0],
]
const awakenClips = [
  ['lance', 13.6],
  ['ward', 12.4],
  ['bolt', 13.2],
  ['nova', 12.8],
  ['inferno', 13.4],
  ['swarm', 12.2],
  ['sun', 12.6],
  ['salvo', 13.8],
]

export class PixelStrike {
  count = 0
  ready = false
  constructor(scene, capacity = 240) {
    this.capacity = capacity
    const geometry = new T.InstancedBufferGeometry()
    const plane = new T.PlaneGeometry(1, 1)
    geometry.index = plane.index
    geometry.attributes.position = plane.attributes.position
    geometry.attributes.uv = plane.attributes.uv
    this.uv = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
    this.uv.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('uvRect', this.uv)
    this.mesh = new T.InstancedMesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: T.AdditiveBlending,
        uniforms: {
          map: { value: null },
          atlas: { value: new T.Vector2(atlasWidth, atlasHeight) },
        },
        vertexShader: `
          attribute vec4 uvRect;
          varying vec2 vUv;
          void main() {
            vUv = vec2(
              (uvRect.x + uv.x * uvRect.z) / ${atlasWidth.toFixed(1)},
              1.0 - (uvRect.y + (1.0 - uv.y) * uvRect.w) / ${atlasHeight.toFixed(1)}
            );
            vec3 origin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
            float sx = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
            float sy = length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2]));
            vec4 mv = modelViewMatrix * vec4(origin, 1.0);
            mv.xy += position.xy * vec2(sx, sy);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform sampler2D map;
          varying vec2 vUv;
          void main() {
            vec4 c = texture2D(map, vUv);
            if (c.a < 0.04) discard;
            gl_FragColor = c;
          }`,
      }),
      capacity,
    )
    this.mesh.count = 0
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.setColorAt(0, new T.Color(0xffffff))
    this.mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    this.mesh.renderOrder = 3
    scene.add(this.mesh)
    this.matrix = new T.Matrix4()
    this.load()
  }
  load() {
    if (typeof Image === 'undefined') return
    const image = new Image()
    image.onload = () => {
      const texture = new T.Texture(image)
      texture.magFilter = texture.minFilter = T.NearestFilter
      texture.colorSpace = T.SRGBColorSpace
      texture.needsUpdate = true
      this.mesh.material.uniforms.map.value = texture
      this.ready = true
    }
    image.src = 'data:image/png;base64,' + atlasPng
  }
  put(x, y, z, w, h, frame) {
    if (!this.ready || !frame || this.count >= this.capacity) return
    this.matrix.makeScale(w, h, 1)
    this.matrix.setPosition(x, y, z)
    this.mesh.setMatrixAt(this.count, this.matrix)
    this.uv.setXYZW(this.count, frame[0], frame[1], frame[2], frame[3])
    this.count++
  }
  stamp(p, size, frame, lift = 0) {
    if (!frame) return
    this.put(p.x, p.y + lift, p.z, size, size * (frame[3] / frame[2]), frame)
  }
  skill(event, sparse) {
    const spec = skillClips[event.style]
    if (!spec) return
    const [cast, hit, castSize, hitSize] = spec
    this.stamp(event.source, castSize, frameOf(cast, event.age), 0.35)
    const defense = event.style === 1 || event.style === 2 || event.style === 5
    const points = defense ? event.centers : event.targets
    const n = sparse ? Math.min(3, points.length) : points.length
    for (let i = 0; i < n; i++) {
      const age = defense ? event.age : event.age - contact(event, i)
      if (age < 0) continue
      this.stamp(points[i], hitSize, frameOf(hit, age), defense ? 0.2 : 0.45)
    }
  }
  cannon(field) {
    const shot = field.salvo
    if (!shot) return
    const launch = shot.age - shot.wind
    const impact = launch - shot.travel
    if (launch < 0) this.stamp(field.salvoFrom, 7.2 + shot.age * 2.4, frameOf('charge', shot.age), 0.35)
    else if (impact < 0) this.stamp(field.salvoFrom, 8.4, frameOf('salvo', launch), 0.25)
    if (impact >= 0) this.stamp(field.salvoTo, 13.6, frameOf('salvo', impact), 0.55)
  }
  ultimate(k, age, home, target) {
    const spec = awakenClips[k]
    if (!spec) return
    const [clip, size] = spec
    this.stamp(home, size * 0.62, frameOf(clip, age), 0.55)
    if (target) this.stamp(target, size, frameOf(clip, Math.max(0, age - 0.28)), 0.7)
  }
  shot(s, sparse) {
    const pair = gunClips[s.gun]
    if (!pair) return
    const muzzle = frameOf(pair[0], s.age)
    if (muzzle && s.age < s.duration) {
      const size = muzzleScale[s.gun] || 2
      this.put(s.a.x, s.a.y, s.a.z, size, size * 0.78, muzzle)
    }
    if (s.age < s.duration) return
    const hit = frameOf(pair[1], s.age - s.duration)
    if (!hit) return
    const size = hitScale[s.gun] || 2.4
    const n = sparse ? 1 : Math.min(3, s.targets.length)
    for (let i = 0; i < n; i++) {
      const p = s.targets[i].to
      this.put(p.x, p.y, p.z, size, size, hit)
    }
  }
  finish() {
    this.mesh.count = this.count
    this.mesh.visible = this.count > 0
    if (this.count) {
      this.mesh.instanceMatrix.needsUpdate = true
      this.uv.needsUpdate = true
    }
    this.count = 0
  }
  clear() {
    this.count = 0
    this.mesh.count = 0
    this.mesh.visible = false
  }
  destroy() {
    this.mesh.removeFromParent()
    this.mesh.material.uniforms.map.value?.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.mesh.dispose()
  }
}
