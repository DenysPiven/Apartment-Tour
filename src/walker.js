import { OPENINGS } from './plan.js'

const RADIUS = 0.17
const SPEED = 1.7

// Moves a circle through the flat list of obstacles and opens doors it bumps into.
export class Walker {
  constructor(world) {
    this.world = world
    this.x = 0
    this.z = 0
  }

  obstacles() {
    const list = this.world.solids.filter((s) => s.wall || !this.world.isHidden(s.item))
    for (const door of this.world.doors.values()) {
      if (door.solid && door.present && door.value < 0.6) list.push({ ...OPENINGS[door.solid], door })
    }
    return list
  }

  resolve(list) {
    for (let round = 0; round < 3; round++) {
      for (const s of list) {
        const cx = Math.max(s.x0, Math.min(this.x, s.x1))
        const cz = Math.max(s.z0, Math.min(this.z, s.z1))
        const dx = this.x - cx
        const dz = this.z - cz
        const d = Math.hypot(dx, dz)
        if (d >= RADIUS) continue
        if (s.door) s.door.target = 1
        if (d > 1e-5) {
          this.x = cx + (dx / d) * RADIUS
          this.z = cz + (dz / d) * RADIUS
        } else {
          const exits = [[s.x0 - RADIUS - this.x, 0], [s.x1 + RADIUS - this.x, 0], [0, s.z0 - RADIUS - this.z], [0, s.z1 + RADIUS - this.z]]
          const [ex, ez] = exits.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0]
          this.x += ex
          this.z += ez
        }
      }
    }
  }

  step(forward, strafe, yaw, dt, fast) {
    const len = Math.max(1, Math.hypot(forward, strafe))
    const v = (SPEED * (fast ? 1.8 : 1) * dt) / len
    const mx = (-Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * v
    const mz = (-Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * v
    const n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.05))
    const list = this.obstacles()
    for (let i = 0; i < n; i++) {
      this.x += mx / n
      this.z += mz / n
      this.resolve(list)
    }
  }

  place(x, z) {
    this.x = x
    this.z = z
    this.resolve(this.obstacles())
  }
}
