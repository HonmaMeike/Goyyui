// Restored lines use the same odometer, weather, destination and station as
// the rest of the network. No decorative motion feeds back into the trip.
import { Batch, PI, TAU, T, group, place, random } from './scene.js'
import { BridgeFreight, freightRail } from './bridgeFreight.js'
import { isExpress, tracks } from './railNetwork.js'
import { TILE } from './railArt.js'

const pair = [-1, 1]
const span = 2 * TILE
const iron = 0x303342,
  brass = 0xe6994c,
  ivory = 0xffe4b7
// Deck, structural enamel, trim, live circuit, valley floor and distant ridge.
const finishes = [
  [0x82604f, 0xc5532b, 0xffbb52, 0xffce64, 0x92563d, 0xb76941],
  [0x576875, 0xc23925, 0xf8e8c5, 0x64fff7, 0x167a92, 0x2e5666],
  [0x536582, 0x275784, 0xd8f5ff, 0x69ffd5, 0x528bb8, 0x577da3],
  [0x4a3445, 0x502335, 0xf78629, 0xff9b2f, 0xc8341e, 0x562b40],
  [0x86624c, 0x216456, 0xe7b452, 0xcdff72, 0x2b6053, 0x356d56],
]
export function bridgeLine(leg) {
  const id = leg?.line
  return isExpress(id) ? id : null
}

function layer(root, solid, lit, shadows = false) {
  const mesh = place(root, solid.build())
  mesh.castShadow = false
  mesh.receiveShadow = shadows
  if (lit.p.length) place(root, lit.build('light'))
}

function stripe(b, color, x, y, z, w, d) {
  b.quad(color, [x - w, y, z - d], [x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d])
}

// Sleeper tops, rail gauge and wheel height match the ordinary rolling stock.
// The uninterrupted service walks carry attackers all the way to the train.
function viaduct(root, realm, lite) {
  const [deck, body, trim, glow] = finishes[realm]
  const b = new Batch(),
    l = new Batch()
  // Subdivide the running surface for the per-vertex light and fog path.
  for (let section = -4; section < 4; section++) {
    const u = (section + 0.5) * span * 2
    b.box(iron, u, -0.46, 0, 2 * span, 0.88, 5.7)
    for (const s of pair) {
      b.box(deck, u, -0.24, s * 6.07, 2 * span, 0.48, 6.94)
      b.box(iron, u, -0.21, s * 2.22, 2 * span, 0.53, 0.88)
      b.box(0x62606a, u, 0.18, s * 0.94, 2 * span, 0.136, 0.146)
      b.box(0xd4c9b9, u, 0.26, s * 0.94, 2 * span, 0.045, 0.171)
      b.box(body, u, -0.42, s * 9.75, 2 * span, 1.04, 0.65)
      b.box(trim, u, -0.69, s * 10.08, 2 * span, 0.16, 0.08)
      b.box(iron, u, -0.04, s * 9.12, 2 * span, 0.12, 0.85)
      b.box(trim, u, 0.02, s * 3.09, 2 * span, 0.035, 0.11)
      b.box(iron, u, 0.014, s * 7.98, 2 * span, 0.02, 0.12)
      l.box(glow, u, 0.069, s * 2.26, 2 * span, 0.038, 0.085)
      l.box(glow, u, 0.13, s * 9.72, 2 * span, 0.088, 0.21)
    }
    for (const side of pair) {
      const z = freightRail + side * 0.54
      b.box(iron, u, 0.05, z, 2 * span, 0.087, 0.16)
      b.box(0xb7aa9c, u, 0.106, z, 2 * span, 0.039, 0.088)
    }
  }
  for (let i = -6; i < 6; i++) {
    const x = (i + 0.5) * TILE
    for (let k = 0; k < 16; k++) b.box(0x77473a, x + (k - 7.5) * 0.9, 0.074, 0, 0.31, 0.148, 3.47)
    for (let k = -4; k < 4; k++) stripe(b, 0x513934, x + k * 1.8, 0.025, freightRail, 0.124, 0.84)
    for (const s of pair) {
      const z = s * 9.71
      // A sprung truss under each parapet with a deep footing in the gorge.
      b.box(iron, x, -6.85, z, 1.54, 12, 1.21)
      if (s > 0) {
        b.cyl(iron, x, -10.71, z, 1.57, 2.17, 0.66, 6)
        l.cyl(glow, x, -10.42, z, 1.69, 1.69, 0.11, 6)
      }
      b.box(body, x, -2.07, z, 2.23, 2.47, 1.38)
      b.box(trim, x, -2.93, z, 2.36, 0.29, 1.5)
      for (const dir of pair) {
        b.bar(body, x, -5.8, z, x + dir * 6.62, -0.65, z, 0.62)
        if (!lite) b.bar(iron, x + dir * 3.27, -3.19, z, x + dir * 3.27, -0.58, z, 0.31)
      }
      b.box(body, x, 0.055, z, 1.57, 0.37, 1.17)
      l.box(ivory, x, 0.259, z, 0.95, 0.062, 0.36)
      for (let k = -2; k <= 1; k++) {
        const a = x + 3.6 * k
        stripe(b, iron, a, 0.009, 5.6 * s, 0.043, 2.38)
        stripe(b, trim, a + 0.083, 0.012, 5.6 * s, 0.028, 2.38)
        stripe(l, glow, a, 0.034, 9.12 * s, 1.27, 0.083)
        stripe(l, ivory, a, 0.092, 2.26 * s, 0.41, 0.113)
        if (lite) continue
        stripe(b, iron, a, 0.019, 3.57 * s, 0.39, 0.2)
        stripe(b, trim, a, 0.024, 3.57 * s, 0.22, 0.084)
        for (let j = 0; j < 3; j++) {
          const u = a + j * 0.41
          b.quad(
            trim,
            [u, 0.03, 8.2 * s],
            [u + 0.22, 0.03, 8.2 * s],
            [u + 0.44, 0.03, 8.55 * s],
            [u + 0.22, 0.03, 8.55 * s],
          )
        }
      }
    }
  }
  layer(root, b, l, true)
}

// Keep all overhead steel beyond the outermost enemy lane. The forward
// face is open like a cutaway so the silhouette of the full train survives.
function towers(root, realm, lite) {
  const [, body, trim, glow] = finishes[realm]
  const b = new Batch(),
    l = new Batch()
  const z = -10.65
  const h = [6.9, 10, 7.3, 7.8, 8.3][realm]
  for (let i = -3; i <= 3; i++) {
    const x = i * span + TILE
    b.box(iron, x, -5.66, z, 1.68, 12, 1.51)
    b.box(body, x, 0.51, z, 1.46, 1.26, 1.28)
    b.box(trim, x, 1.23, z, 1.52, 0.19, 1.38)
    const crown = h + 0.54
    for (const s of pair) {
      const dx = s * (realm === 2 ? 1.42 : 0.63)
      const tip = x + (realm === 2 ? dx : s * 0.24)
      b.bar(body, x + dx, 0, z, tip, h, z, 0.48, 0.53)
      l.bar(glow, x + dx, 1.28, z + 0.28, tip, h, z + 0.28, 0.075)
      if (realm === 1 || realm === 2) {
        // The coast uses cable stays, and the ice pass uses fans of
        // faceted spires. Each anchor lines up with a deck expansion joint.
        for (let j = 1; j <= 4; j++) {
          const a = x + 3.6 * s * j
          if (realm === 1) {
            b.bar(trim, x, h - 2 + j * 0.43, z, a, 0, z, 0.085)
            if (j === 4) l.bar(glow, x, h, z + 0.11, a, 0, z + 0.11, 0.062)
          } else {
            const y = (5 - j) * 1.1
            b.rock(trim, x + 1.21 * s * j, 0, z, 0.73, y, 0.59, -s * 0.31)
            l.bar(
              glow,
              x + 1.21 * s * j,
              0,
              z + 0.52,
              x + 1.21 * s * j + 0.28 * s * y,
              y * 0.83,
              z + 0.09,
              0.085,
            )
          }
        }
      } else if (realm === 4) {
        for (let k = 0; k < 5; k++) {
          const u = s * (0.51 + k * 0.59)
          b.rock(k % 2 ? 0x418b42 : 0x86b934, x + u, h - 0.41 - 0.33 * k, z, 1.31, 0.64, 0.92, -s * 0.38)
          l.rock(glow, x + u, h - 1.26 - k * 0.48, z, 0.14, 0.31, 0.14)
        }
      }
    }
    b.box(trim, x, h, z, 1.69, 0.35, 1.43)
    l.box(glow, x, crown, z, 0.78, 0.8, 0.84)
    b.cyl(body, x, crown + 0.76, z, 0.08, 1.08, 0.77, 4, 0, PI / 4)
    if (realm === 0 || realm === 3) {
      const radius = realm === 0 ? 1.45 : 2.04
      const y = h - 1.74
      b.cyl(iron, x, y, z + 0.37, radius, radius, 0.49, 16, 0, 0, PI / 2)
      l.cyl(glow, x, y, z + 0.65, radius * 0.84, radius * 0.84, 0.09, 16, 0, 0, PI / 2)
      for (let j = 0; j < 12; j++) {
        const a = (j * TAU) / 12
        const d = realm === 0 ? 0.95 : 2.31
        b.box(
          realm === 0 ? iron : trim,
          x + Math.sin(a) * d,
          y + Math.cos(a) * d,
          z + 0.72,
          0.11,
          realm === 0 ? 0.26 : 0.71,
          0.15,
          -a,
        )
      }
      if (realm === 0) {
        b.bar(iron, x, y - 0.69, z + 0.75, x, y, z + 0.75, 0.14)
        b.bar(iron, x, y, z + 0.75, x + 0.13, y + 0.91, z + 0.75, 0.11)
      } else {
        b.cyl(body, x, y, z + 0.74, 1.23, 1.23, 0.09, 12, 0, 0, PI / 2)
        l.rock(ivory, x, y, z + 0.84, 0.67, 0.67, 0.1)
      }
    } else if (realm === 2) {
      l.rock(glow, x, 5, z, 0.74, 1.81, 0.73)
    }
    if (realm === 1 || i === 3) continue
    const count = lite ? 8 : 12
    const arch = realm === 3
    const point = (t) => [
      x + t * span,
      arch ? 1 + 4.46 * Math.sin(PI * t) : 1.58 + (h - 2) * Math.pow(2 * t - 1, 2),
      z,
    ]
    for (let j = 0; j < count; j++) {
      const a = point(j / count),
        c = point((j + 1) / count)
      b.bar(arch ? body : trim, ...a, ...c, arch ? 0.43 : 0.153)
      l.bar(glow, a[0], a[1], z + 0.23, c[0], c[1], z + 0.23, 0.071)
      if (j) b.bar(body, ...a, a[0], 0, z, arch ? 0.22 : 0.083)
      if (j % 2) l.box(glow, a[0], a[1] - 0.39, z, 0.21, 0.48, 0.21)
    }
  }
  layer(root, b, l)
}

// A lower level seen over the rail, and a quay supporting the original
// moving destination blocks. The ridgeline repeats over three spans.
function gorge(root, realm, lite) {
  const [, , trim, glow, ground, ridge] = finishes[realm]
  const b = new Batch(),
    l = new Batch()
  const base = -11
  const relief = [0, 3, 9, 5, 8, 1]
  // Generate low relief along the near edge. It stays below the train even
  // when the camera has backed up enough to frame a fifteen-car consist.
  for (let i = -6; i < 6; i++) {
    const x = (i + 0.5) * span
    const r = random(3258 + ((i + 6) % 3))
    b.box(ridge, x, -6, -21, TILE * 2, 11.7, 21.7)
    for (const s of pair) {
      stripe(b, ground, x, base - 0.06, s * 110, TILE, 110)
      // Adjacent strips share their outer columns, including across the
      // wrap. Face both slopes upward on the vertex-lit software renderer.
      const cols = lite ? 3 : 5
      const swell = realm === 1 ? 0.18 : 1
      let previous
      for (let k = 0; k <= cols; k++) {
        const seed = ((i + 6) * cols + k) % (3 * cols)
        const sample = random(87132 + seed * 315 + s)
        const u = x - TILE + (span * k) / cols
        const row = [13, 22, 34, 51, 73, 106].map((depth, j) => [
          u + sample(-1.4, 1.4),
          base + swell * relief[j] * sample(0.23, 1),
          s * (depth + sample(-2.2, 2.2)),
        ])
        if (previous) {
          const inner = s === 1 ? previous : row,
            outer = s === 1 ? row : previous
          for (let j = 1; j < row.length; j++) {
            const color = realm === 1 ? 0x27839b : sample() < 0.45 ? ridge : ground
            b.tri(color, inner[j - 1], inner[j], outer[j - 1])
            b.tri(color, outer[j - 1], inner[j], outer[j])
          }
        }
        previous = row
      }
      for (let j = 0; j < (lite ? 4 : 8); j++) {
        const u = x + r(-14, 14),
          z = s * r(9, 39)
        if (realm === 4 || realm === 2 || realm === 0) {
          const h = r(1, 5)
          b.rock(j % 2 ? ridge : realm === 4 ? 0x7fb93f : trim, u, base, z, h * 1.35, h, h * 1.15)
        } else {
          const d = r(0.06, 0.46),
            w = r(0.44, 3.31)
          l.quad(
            j % 3 ? (realm === 3 ? 0xff691e : 0x469bb6) : glow,
            [u - w, base, z],
            [u, base, z + d],
            [u + w, base, z],
            [u + 0.17, base, z - d],
          )
        }
      }
    }
  }
  const low = [b.p.length / 3, l.p.length / 3]
  // Distant silhouettes belong only on the far shore. Cut these triangles
  // from the same buffers on reverse orbits, keeping the floor continuous.
  for (let i = -6; i < 6; i++) {
    const x = (i + 0.5) * span,
      r = random(2178 + ((i + 6) % 3))
    for (let k = 0; k < (lite ? 1 : 3); k++) {
      const u = x + r(-14, 14)
      const z = -r(39, 71)
      const h = r(14, 32)
      if (realm === 0) {
        b.box(ridge, u, h / 2 + base, z, 5, h, 6)
        b.box(brass, u, h + base, z, 5.51, 0.82, 6.51)
        for (let j = 0; j < 5; j++) {
          const y = h + base - 1.4 - j * 1.62,
            d = z + 3.03
          l.quad(glow, [u - 2, y, d], [u + 2, y, d], [u + 2, y + 0.4, d], [u - 2, y + 0.4, d])
        }
      } else if (realm === 2) {
        b.cyl(ridge, u, base + h * 0.5, z, 0.61, 13, h, 5)
        b.cyl(trim, u, base + h * 0.8, z, 0.66, 6, h * 0.44, 5)
      } else if (realm === 4) {
        b.cyl(0x583c31, u, base + h * 0.43, z, 1.4, 2.61, h * 0.86, 5)
        b.rock(ridge, u, base + h * 0.8, z, 9, 5.4, 10)
        b.rock(0x6ba13d, u, base + h * 0.91, z, 6, 4.1, 7)
      } else if (realm === 3) {
        b.cyl(ridge, u, base + h * 0.5, z, 2.71, 6, h, 6)
        b.cyl(0xba5a31, u, base + h, z, 3.4, 3.4, 1.36, 6)
        l.box(glow, u, base + h * 0.73, z + 3.37, 0.34, 0.52 * h, 0.17)
      } else b.rock(ridge, u, base, z, 11, h * 0.52, 8)
    }
  }
  layer(root, b, l)
  let last
  return (forward) => {
    if (last === forward) return
    last = forward
    root.children.forEach((m, i) => m.geometry.setDrawRange(0, forward ? Infinity : low[i]))
  }
}

// One translucent draw for hot vents, signal bloom and the polar curtain.
// Displace in world space before projection so the deck occludes the steam.
function air(root, realm) {
  const pos = [],
    uv = [],
    kind = []
  function patch(x, y, z, type, size, seed) {
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pos.push(x, y, z)
      uv.push(a, b)
      kind.push(type, size, seed)
    }
  }
  for (let j = -5; j <= 5; j++) {
    const x = j * TILE
    for (const s of pair) {
      patch(x + TILE / 2, 0.37, s * 9.71, 0, 1.63, 0)
      for (let k = 0; k < 4; k++) patch(x + 3.6 * k, 0.18, s * 2.26, 0, 0.89, 0)
    }
    const r = random(j % 2 === 0 ? 349 : 717)
    for (let k = 0; k < 12; k++) patch(x + r(-0.41, 0.41), -0.1, -10.23, 1, r(0.63, 1.1), r())
    if (realm === 2) for (let k = 0; k < 24; k++) patch(x + k * 0.6, 9, -25, 2, 0.3001, 0)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('effect', new T.Float32BufferAttribute(kind, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, head: { value: 0 }, tint: { value: new T.Color(finishes[realm][3]) } },
    vertexShader: `
      uniform float time, head;
      uniform vec3 tint;
      attribute vec3 effect;
      varying vec2 v;
      varying vec4 light;
      void main(){
        v=uv;
        float size=effect.y;
        vec3 p=position;
        float curtain=step(1.5,effect.x);
        if(curtain>0.){
          p.x+=uv.x*size;
          float a=p.x*0.21816616+time*.53;
          float k=sin(a+sin(2.*a));
          p.y+=4.*k+(1.+uv.y)*5.-2.;
          p.z+=3.*cos(a);
          v=vec2(0.,.535+.465*uv.y);
          light=vec4(mix(tint,vec3(.45,.21,.97),v.y),.36+.19*sin(9.*a));
        }else if(effect.x>.5){
          float t=fract(time*.69+effect.z);
          p.y+=3.55*t;
          p.x-=t*(.9+1.4*t);
          p.z-=.68*t;
          size*=.35+1.55*t;
          light=vec4(vec3(.86,.89,.95),.16*sin(3.14159*t));
        }else{
          float x=(modelMatrix*vec4(p,1.)).x;
          float pulse=1.-smoothstep(0.,10.,abs(x-head));
          light=vec4(tint,.34+.48*pulse);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        if(curtain<.5) mv.xy+=uv*size;
        light.a*=1.-smoothstep(36.,72.,abs((modelMatrix*vec4(p,1.)).x));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec2 v;
      varying vec4 light;
      void main(){
        float f=max(0.,1.-dot(v,v));
        gl_FragColor=vec4(light.rgb,light.a*f*f*f);
        #include <colorspace_fragment>
      }`,
  })
  return place(root, new T.Mesh(g, mat))
}

export class Skybridge {
  constructor(parent, line, lite) {
    this.line = line
    this.lite = lite
    const realm = line - tracks.length
    this.root = group(parent)
    this.deck = group(this.root)
    this.towers = group(this.deck)
    this.valley = group(this.root)
    viaduct(this.deck, realm, lite)
    towers(this.towers, realm, lite)
    this.ridge = gorge(this.valley, realm, lite)
    this.freight = new BridgeFreight(this.root, lite)
    if (!lite) this.air = air(this.towers, realm)
  }
  update(world) {
    const { scroll, view, still, battle } = world
    this.deck.position.x = -(scroll % span)
    this.valley.position.x = -((scroll * 0.31) % (span * 3)) + span * 1.5
    this.freight.update(world)
    this.towers.visible = view.camera.position.z > -5
    this.ridge(this.towers.visible)
    if (this.air) {
      this.air.visible = !still && view.preferences?.sparks !== false
      this.air.material.uniforms.head.value = world.cars[0].root.position.x
      this.air.material.uniforms.time.value = still ? 0 : battle.time
    }
  }
  dispose() {
    this.root.removeFromParent()
    this.root.traverse((m) => m.geometry?.dispose())
    this.air?.material.dispose()
    this.freight.dispose()
  }
}
