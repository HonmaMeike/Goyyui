// Shared by the simulation, inspection table and Blender animation exporter.
import { wounded } from './catalog.js'
const { sin, cos, max, PI } = Math

// Two alternating tripods plant and lift at opposing phases. Knee flexion
// increases with hip lift. Each leg extends on its own side of the body.
function walk(j, t, spider, charge, fold, fall, strike) {
  const n = spider ? 4 : 3
  for (let i = 0; i < 2 * n; i++) {
    const s = i < n ? -1 : 1
    const phase =
      t * (spider ? 5.69 : 4.13) + PI * ((i % n) + (s > 0 ? 1 : 0)) + (spider ? 0.48 * (i % n) : 0)
    const lift = max(0, sin(phase)),
      stride = cos(phase)
    const arm = j[i === 5 && !spider ? 'NodeB' : 'Hip' + i],
      knee = j['Knee' + i]
    const front = i % n === n - 1
    const step = spider ? lift * 0.28 : lift * 0.17
    const spread = step - 0.08 * charge + fold * 0.96 - fall * 0.17 + (front ? strike : 0)
    arm.rotation.set(stride * 0.12, s * (stride * 0.16 + (front ? -0.09 : 0)), s * (spread * 0.67))
    knee.rotation.set(-stride * 0.12, s * -stride * 0.09, s * (-spread + step * 1.12 + fall * 0.49))
  }
}
export function poseGiant(j, id, t, g, rise, power, collapse, hit) {
  const breathing = sin(t * 2.13)
  const down = g?.stun ? sin((g.stun / g.stance) * PI) : 0
  const strike = g?.attack === 1 && g.e.mark ? power : 0
  j.Heart.rotation.set(-power * 0.085 + hit * 0.13, 0.06 * breathing, -collapse * 0.37 - down * 0.16)
  j.NodeA.visible = !wounded(g?.scar ?? 0, 0)
  j.NodeB.visible = !wounded(g?.scar ?? 0, 1)
  switch (id) {
    case 0:
      walk(j, t, false, power, 1 - rise, down, strike * 0.68)
      j.NodeA.rotation.set(0.07 + sin(t * 3.21) * 0.066 - 0.24 * power, 0.18 + sin(t * 1.1) * 0.12, 0)
      j.Heart.rotation.y += 0.076 * sin(t * 4.2)
      j.Heart.rotation.x += strike * 0.13
      if (wounded(g?.scar, 1)) j.Heart.rotation.z -= 0.125
      break
    case 1: {
      const wing = sin(t * 4.1) * 0.41
      j.NodeB.rotation.z = wing - 0.17 - 0.57 * strike
      j.PortWing.rotation.z = -wing + 0.17 + 0.57 * strike
      j.Crown.rotation.y = sin(t * 1.6) * 0.45
      j.Crown.rotation.x = 0.21 + 0.14 * breathing - power * 0.26
      j.NodeA.rotation.x = 0.14 + power * 0.53
      j.Heart.rotation.z += sin(t * 1.45) * 0.13 + strike * 0.49 + (wounded(g?.scar, 1) ? 0.38 : 0)
      for (let i = 0; i < 6; i++)
        j['Tail' + i].rotation.set(-0.05 + sin(t * 2.1 - i * 0.7) * 0.15, 0.42 * sin(t * 2 - i * 0.67), 0)
      break
    }
    case 2:
      j.NodeA.rotation.z = t * 2.4 + power * 1.25
      j.Iris.rotation.z = -t * 3.95
      j.Fin.rotation.y = sin(t * 5.4) * 0.38
      j.NodeB.rotation.y = -j.Fin.rotation.y
      j.Heart.rotation.x += -0.32 + (1 - rise) * -1.24
      j.Heart.rotation.z += sin(t * 1.21) * 0.34
      for (let i = 0; i < 5; i++) {
        const p = j['Segment' + i]
        p.position.x = sin(t * 2.96 - i * 0.54) * 0.51
        p.rotation.set(0.64, 0.47 * sin(t * 1.63 + i), -0.23 * sin(t * 2.96 - i * 0.54))
      }
      break
    case 3:
      walk(j, t, true, power, 0, down, strike * 0.48)
      j.NodeA.rotation.z = 0.21 * sin(t * 2.74)
      j.NodeA.scale.setScalar(1 + 0.066 * breathing + power * 0.18)
      j.NodeB.rotation.y = -0.22 + 0.34 * sin(t * 1.88)
      j.Fang0.rotation.z = -0.26 + sin(t * 5.4) * 0.26 - power * 0.4
      j.Fang1.rotation.z = -j.Fang0.rotation.z
      break
    case 4:
      j.Track0.rotation.x = sin(t * 9.6) * 0.074
      j.Track1.rotation.x = cos(t * 9.6) * 0.074
      j.Shield.rotation.y = t * 3.1
      j.NodeA.rotation.set(-power * 0.21, 0.26 * sin(t * 1.14) + power * 0.18, 0)
      j.NodeA.position.z = 0.68 - hit * 0.47
      break
    case 5: {
      const rage = g?.phase === 2
      j.NodeB.rotation.set(0.55 + breathing * 0.21, 0.51 * sin(t * 1.32), t * (rage ? 1.94 : 0.61))
      j.NodeA.position.y = 1.56 + power * 0.57
      j.Dial.rotation.z = -t * (rage ? 4.8 : 1.24)
      for (let i = 0; i < 6; i++) {
        const s = i < 3 ? -1 : 1,
          k = (i % 3) - 1
        j['Blade' + i].rotation.set(
          0,
          s * (sin(t * 2.16 + (i % 3)) * 0.22 - power * 0.43),
          k * s * (0.17 + 0.19 * breathing + power * 0.05),
        )
      }
    }
  }
}
