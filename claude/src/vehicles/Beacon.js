import * as T from '../../three.js'

// Blue lights of a patrol car somebody drives: 0 off, 1 lights and siren, 2 lights only.
export const NAMES = ['SYGNAŁY', 'SYRENA', 'ŚWIATŁA']
export class Beacon {
  constructor() {
    this.mode = 0
    // The worlds read these two the same way they read the chasing patrol.
    this.lamp = { color: new T.Color(), intensity: 0 }
    this.car = { position: new T.Vector3(), visible: true }
  }
  get on() { return this.mode > 0 }
  get loud() { return this.mode === 1 }
  next() { this.mode = (this.mode + 1) % NAMES.length; return this.mode }
  show(mesh, x, z, seconds) {
    const red = seconds % 0.8 < 0.4, flash = this.on && seconds % 0.2 < 0.135
    if (this.mesh && this.mesh !== mesh) this.mesh.userData.flash?.(true, false)
    this.mesh = mesh
    mesh?.userData.flash?.(red, flash)
    this.car.position.set(x, 0, z); this.lamp.color.set(red ? 0xff1525 : 0x1675ff)
    this.lamp.intensity = this.on ? (flash ? 9 : 1) : 0
  }
}
