import {bodyDamage} from '../../wreck.js'
import {seatOffset,wheelTurn} from '../../cabin.js'
import * as T from '../../three.js'
import { CarMaterials } from './CarMaterials.js'
import { fitTips } from './Exhausts.js'
import { glowDisc } from '../visual/CarSignals.js'
import { chains } from './Chains.js'
import { H, W, drawPlate, drawSticker, stockSticker } from './Stickers.js'
import { hubHeight, rimScale, settle } from '../physics/Breakdown.js'

// Batch only rigid, untextured parts. Keep the steering pivots and decals independent.
export function batch(group) {
  const sets = new Map()
  for (const mesh of group.children) {
    if (!mesh.isMesh || mesh.material.map) continue
    if (!sets.has(mesh.material)) sets.set(mesh.material, [])
    sets.get(mesh.material).push(mesh)
  }
  for (const [material, parts] of sets) {
    if (parts.length < 2) continue
    const p = [],
      n = [],
      indices = []
    for (const part of parts) {
      part.updateMatrix()
      const geo = part.geometry.applyMatrix4(part.matrix),
        offset = p.length / 3
      p.push(...geo.attributes.position.array)
      n.push(...geo.attributes.normal.array)
      for (const i of geo.index.array) indices.push(i + offset)
      group.remove(part)
      geo.dispose()
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    geo.setIndex(indices)
    group.add(new T.Mesh(geo, material))
  }
}

export class VehicleFactory {
  constructor(detailed = true) {
    this.mats = new CarMaterials(detailed)
  }
  createVehicleMesh(model, sculpt, onTrack = false) {
    const detailed = this.mats.detailed,
      mats = this.mats
    const { coupe, wagon } = model,
      tail = coupe ? 0.29 : wagon ? 0.33 : 0
    const rear = 2.08 + tail
    const car = new T.Group(),
      wheels = []

    car.name = model.id
    function group(name) {
      const g = new T.Group()
      g.name = name
      if (detailed) car.add(g)
      return g
    }
    const body = group('body'),
      windows = group('glass'),
      lights = group('lights'),
      interior = group('interior')
    const paint = mats.createPaint(model.paintConfig),
      glass = mats.createGlass(),
      rubber = mats.createTire()
    if (model.chameleon) {
      // Interference pigment changes colour with the angle to the panel, not with time.
      paint.userData.chameleon = true
      paint.customProgramCacheKey = () => 'e36-shift-v1'
      paint.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `
          float edge = 1.0 - clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0);
          diffuseColor.rgb = mix(vec3(.006,.52,.33), vec3(.022,.14,.78), smoothstep(.08,.50,edge));
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.62,.013,.59),smoothstep(.42,.85,edge));
          #include <lights_physical_fragment>
        `)
      }
    }
    const shiftShader=paint.onBeforeCompile
    const silver = mats.createRim(model.turbo ? 0x959daa : 0xd5dae1),
      trim = mats.material({ color: 0x242731, roughness: 0.43 })
    const rotor = mats.createBrakeDisc(),
      caliper = mats.createBrakeCaliper()
    const lamp = (color) => mats.createLightEmissive(color, 0.55)
    const red = lamp(0xff2914),
      white = lamp(0xfff6df),
      amber = lamp(0xff8024),
      reverse = lamp(0xa6b2bd)
    reverse.emissiveIntensity = 0
    function mesh(geo, m, x, y, z, parent) {
      const a = new T.Mesh(geo, m)
      a.position.set(x, y, z)
      parent ??= !detailed
        ? car
        : m === glass
          ? windows
          : m.emissive?.getHex()
            ? lights
            : body
      parent.add(a)
      return a
    }
    function box(x, y, z, w, h, d, m, parent) {
      return mesh(new T.BoxGeometry(w, h, d), m, x, y, z, parent)
    }
    function shell(levels, m) {
      let pts = [],
        idx = []

      const steps = detailed ? 5 : 1,
        count = 4 * (steps + 1)
      // Break the sharp shoulder at the hood and roof with two close profile rings.
      if (detailed && m === paint && levels.length > 2) {
        const rings = [levels[0]]
        for (let i = 1; i < levels.length - 1; i++) {
          for (const j of [i - 1, i + 1]) rings.push(levels[i].map((v, k) => v + 0.085 * (levels[j][k] - v)))
        }
        levels = [...rings, levels.at(-1)]
      }
      levels.forEach(([y, w, f, b], i) => {
        const radius = detailed ? 0.145 : 0.1
        for (let corner = 0; corner < 4; corner++) {
          const cx = (corner < 2 ? 1 : -1) * (w - radius),
            cz = corner === 0 || corner === 3 ? f + radius : b - radius
          for (let j = 0; j <= steps; j++) {
            const a = ((corner - 1 + j / steps) * Math.PI) / 2
            pts.push(cx + radius * Math.cos(a), y, cz + radius * Math.sin(a))
          }
        }
        for (let j = 0; j < count; j++) {
          const a = i * count + j,
            next = i * count + ((j + 1) % count)
          if (i) idx.push(a - count, a, next, next, next - count, a - count)
          if (m !== glass && i === levels.length - 1 && j > 0 && j < count - 1) idx.push(i * count, next, a)
        }
      })
      // Subdivide long panels for the software renderer's depth ordering.
      if (!detailed) {
        const triangles = idx
        idx = []
        function mid(a, b) {
          let i = pts.length / 3
          for (let j = 0; j < 3; j++) pts.push((pts[a * 3 + j] + pts[b * 3 + j]) / 2)
          return i
        }
        function split(a, b, c, depth) {
          const length = (u, v) => Math.hypot(pts[u * 3] - pts[v * 3], pts[u * 3 + 2] - pts[v * 3 + 2])
          let ab = length(a, b),
            bc = length(b, c),
            ca = length(c, a)
          if (depth === 0 || Math.max(ab, bc, ca) < 0.75) {
            idx.push(a, b, c)
            return
          }
          if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
          else if (ca >= ab && ca >= bc) [a, b, c] = [c, a, b]
          const d = mid(a, b)
          split(a, d, c, depth - 1)
          split(d, b, c, depth - 1)
        }
        for (let k = 0; k < triangles.length; k += 3)
          split(triangles[k], triangles[k + 1], triangles[k + 2], 4)
      }
      let geo = new T.BufferGeometry()
      geo.setIndex(idx)
      geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
      geo.computeVertexNormals()
      m.side = T.DoubleSide
      mesh(geo, m, 0, 0, 0)
    }
    const roof = model.golf ? 1.426 : wagon ? 1.455 : coupe ? 1.33 : 1.365
    const glassBase = model.golf ? 2.015 : wagon ? 2.23 : coupe ? 1.735 : 1.85
    const glassTop = model.golf ? 1.797 : model.turbo ? 1.31 : wagon ? 2.035 : coupe ? 0.91 : 1.15
    const backAt = (y) => glassBase + ((glassTop - glassBase) * (y - 0.89)) / (roof - 0.89)
    shell(model.golf ? [
      [.155,.78,-1.99,1.96],[.27,.85,-2.10,2.057],
      [.43,.867,-2.104,2.08],[.64,.872,-2.086,2.054],
      [.8,.851,-1.968,2.032],[.91,.826,-1.02,2.015]
    ] : coupe ? [
            [0.14, 0.795, -2.07, rear - 0.16],
            [0.27, 0.89, -2.14, rear - 0.02],
            [0.43, 0.893, -2.15, rear],
            [0.68, 0.884, -2.11, rear - 0.055],
            [0.84, 0.85, -1.96, rear - 0.079],
            [0.935, 0.795, -1.09, rear - 0.13],
          ]
        : [
            [0.17, 0.77, -2.03, rear - 0.14],
            [0.32, 0.865, -2.11, rear],
            [0.68, 0.88, -2.09, rear - 0.04],
            [0.84, 0.85, -2, rear - 0.08],
            [0.92, 0.82, -1.05, rear - 0.2],
          ],
      paint,
    )
    shell(
      [
        [0.89, 0.819, -1.02, glassBase],
        [roof, 0.663, -0.31, glassTop],
      ],
      glass,
    )
    shell(
      [
        [roof - 0.015, 0.675, -0.34, glassTop + 0.04],
        [roof + 0.04, 0.636, -0.27, glassTop - 0.04],
      ],
      paint,
    )
    box(0, 0.41, rear - 0.017, 1.68, 0.075, 0.05, coupe ? paint : trim)
    box(0, 0.21, rear - 0.096, 1.51, 0.075, 0.07, rubber)
    if(!model.golf) box(0,.94,rear - 0.17, 1.63, 0.045, 0.18, paint)
    if (coupe) {
      box(0, 0.953, rear - 0.105, 1.54, 0.038, 0.12, paint)
      box(0, 0.981, rear - 0.082, 1.47, 0.02, 0.065, trim)
      box(0, 0.818, rear - 0.065, 0.73, 0.027, 0.059, silver)
      box(0, 0.33, rear + 0.004, 1.44, 0.048, 0.03, rubber)
    }
    if (model.turbo) {
      box(0, roof + 0.04, glassTop + 0.07, 1.43, 0.048, 0.22, trim)
      box(0, 0.27, -2.116, 1.19, 0.18, 0.04, silver)
      for (let j = 0; j < 4; j++) box(0, 0.21 + j * 0.04, -2.14, 1.18, 0.014, 0.01, rubber)
      for (const k of [-1, 1]) box(k * 0.76, 0.325, rear - 0.008, 0.19, 0.035, 0.02, amber)
    }
    if (model.golf) {
      // Short hatch, roof lip and single grille with three horizontal bars.
      box(0, roof+.02, glassTop+.07, 1.34,.045,.15,paint)
      box(0,.655,-2.116,.69,.165,.032,rubber)
      for(const y of [.60,.655,.71]) box(0,y,-2.138,.66,.017,.022,paint)
      box(0,.316,-2.116,1.34,.108,.022,rubber)
      box(0,.59,rear-.003,.73,.182,.035,trim)
      box(0,.72,rear-.014,.208,.023,.052,rubber)
    }
    if (wagon) {
      box(0, roof + 0.01, glassTop + 0.052, 1.36, 0.055, 0.14, paint)
      box(0, 0.69, rear - 0.029, 0.72, 0.035, 0.075, trim)
    }
    box(0, roof - 0.023, backAt(roof - 0.023) + 0.015, 0.44, 0.024, 0.026, red)
    for (let j = 0; j < 9; j++) {
      let y = 1 + j * 0.035
      box(0, y, backAt(y) + 0.007, 1.19, 0.004, 0.007, trim)
    }
    function rod(A, B, w, m) {
      let a = new T.Vector3(...A),
        b = new T.Vector3(...B),
        p = a.clone().lerp(b, 0.5),
        r = box(...p.toArray(), w, w, a.distanceTo(b), m)
      r.lookAt(b)
    }
    if (!coupe) rod([-0.08, 0.958, backAt(0.958) + 0.018], [0.47, 1.01, backAt(1.01) + 0.02], 0.023, rubber)
    if (detailed) {
      for (const x of [-0.38, 0.38]) {
        box(x, 0.84, 0.24, 0.49, 0.14, 0.56, trim, interior)
        box(x, 1.017, 0.49, 0.47, 0.43, 0.115, rubber, interior).rotation.x = 0.17
        box(x, 1.216, 0.535, 0.26, 0.15, 0.105, trim, interior)
      }
      box(0, 0.935, -0.62, 1.41, 0.138, 0.37, trim, interior)
      const column=new T.Group(),rimHub=new T.Group()
      column.position.set(-.38,1.022,-.32)
      column.rotation.x=-.36
      column.add(rimHub);interior.add(column)
      mesh(new T.TorusGeometry(.155,.018,8,32),rubber,0,0,0,rimHub)
      mesh(new T.CylinderGeometry(.049,.04,.2,16),trim,0,0,-.091,column).rotation.x=Math.PI/2
      box(0,0,0,.293,.034,.032,trim,rimHub)
      box(0,-.077,0,.032,.154,.032,trim,rimHub)
      car.userData.driver=motion=>{
        column.position.x=seatOffset(motion)
        rimHub.rotation.z=-wheelTurn(motion)
      }
    }
    for (let s of [-1, 1]) {
      const pillars = model.golf ? [[-1.02,-.31,.069],[.23,.27,.088],[glassBase-.115,glassTop-.12,.225]] : [
        [-1.02, -0.31, 0.066],
        [wagon ? 0.16 : 0.47, wagon ? 0.16 : 0.47, 0.091],
        [glassBase - 0.075, glassTop - 0.04, coupe ? 0.17 : 0.135],
      ]
      if (wagon) {
        pillars.push([1.13, 1.1, 0.09])
        box(0.52 * s, roof + 0.106, 0.91, 0.05, 0.058, 1.97, trim)
        for (let z of [0.02, 0.94, 1.8]) box(0.52 * s, roof + 0.064, z, 0.064, 0.08, 0.105, trim)
        box(s * 0.861, 0.79, 1.025, 0.038, 0.039, 0.19, trim)
        box(s * 0.884, 0.595, 0.16, 0.015, 0.42, 0.015, rubber)
      }
      for (let [a, b, w] of pillars) rod([s * 0.809, 0.89, a], [s * 0.65, roof, b], w, paint)
      box(s * 0.895, 0.97, -0.78, 0.205, 0.117, 0.15, paint)
      box(s * 0.899, 0.974, -0.696, 0.16, 0.078, 0.013, glass)
      box(s * 0.874, 0.48, 0, 0.026, 0.057, 3.87, trim)
      box(s * 0.86, 0.793, 0.35, 0.035, 0.038, 0.19, trim)
      if (model.golf) {
        box(s*.878,.67,.23,.012,.39,.014,trim)
        box(s*.863,.788,1.23,.036,.035,.18,trim)
        box(s*.691,.744,rear-.049,.29,.26,.062,rubber)
        box(s*.691,.672,rear-.012,.266,.093,.027,red)
        box(s*.691,.754,rear-.021,.266,.052,.025,reverse)
        box(s*.691,.83,rear-.026,.266,.081,.026,red)
        box(s*.842,.731,rear-.153,.038,.187,.21,red)
      } else if (coupe) {
        box(s*.584, 0.687, rear - 0.021, 0.492, 0.208, 0.05, rubber)
        box(s * 0.594, 0.637, rear + 0.01, 0.435, 0.076, 0.024, red)
        box(s * 0.675, 0.74, rear + 0.011, 0.281, 0.064, 0.024, red)
        box(s * 0.45, 0.74, rear + 0.011, 0.136, 0.064, 0.024, reverse)
        box(s * 0.859, 0.682, rear - 0.245, 0.041, 0.14, 0.275, red)
        box(s * 0.705, 0.315, rear + 0.006, 0.16, 0.023, 0.02, red)
      } else {
        box(s * 0.604, 0.683, rear - 0.029, 0.419, 0.205, 0.049, rubber)
        box(s * 0.61, 0.641, rear + 0.002, 0.382, 0.085, 0.02, red)
        box(s * 0.703, 0.731, rear, 0.181, 0.06, 0.02, amber)
        box(s * 0.514, 0.731, rear, 0.166, 0.06, 0.02, reverse)
      }
      if(model.golf){
        box(s*.559,.66,-2.095,.43,.175,.038,trim)
        for(const [x,r] of [[.451,.074],[.628,.085]])
          mesh(new T.CylinderGeometry(r,r,.047,20),white,x*s,.663,-2.112).rotation.x=Math.PI/2
        box(s*.768,.657,-2.107,.046,.131,.021,amber)
      } else if (model.turbo) {
        for (const x of [0.435, 0.664])
          mesh(new T.CylinderGeometry(0.098, 0.098, 0.064, 16), white, x * s, 0.663, -2.106).rotation.x =
            Math.PI / 2
      } else box(s * 0.557, 0.657, -2.102, 0.448, 0.139, 0.032, white)
      if(!model.golf) box(s*.139, 0.667, -2.11, 0.23, 0.145, 0.028, silver)
      if(!model.golf) box(s*.139, 0.667, -2.13, 0.205, 0.12, 0.028, rubber)
      for (let z of [-1.33, 1.37]) {
        const pivot = new T.Group()
        pivot.position.set(0.799 * s, 0.326, z)
        car.add(pivot)
        wheels.push(pivot)
        const root = detailed ? new T.Group() : pivot
        if (detailed) {
          pivot.add(root)
          root.name = 'hub'
          mesh(new T.TorusGeometry(0.36, 0.033, 8, 32, Math.PI), paint, 0.88 * s, 0.326, z).rotation.y =
            Math.PI / 2
          // The caliper follows steering but stays fixed relative to the upright.
          box((sculpt ? .098 : .126) * s, 0.022, 0.139, 0.029, 0.153, 0.067, caliper, pivot)
        }
        function disc(x, r, len, m) {
          let a = mesh(new T.CylinderGeometry(r, r, len, detailed ? 28 : 12), m, x, 0, 0, root)
          a.rotation.z = Math.PI / 2
        }
        if (detailed) {
          const profile = [
            [0.213, -0.108],
            [0.294, -0.108],
            [0.32, -0.094],
            [0.327, -0.068],
            [0.327, 0.068],
            [0.32, 0.094],
            [0.294, 0.108],
            [0.213, 0.108],
            [0.213, -0.108],
          ]
          mesh(
            new T.LatheGeometry(
              profile.map((p) => new T.Vector2(...p)),
              sculpt ? 72 : 40,
            ),
            rubber,
            0,
            0,
            0,
            root,
          ).rotation.z = Math.PI / 2
          mesh(new T.TorusGeometry(0.217, 0.017, 8, sculpt ? 72 : 40), silver, 0.116 * s, 0, 0, root).rotation.y =
            Math.PI / 2
          disc(0.107 * s, 0.184, 0.012, rotor)
          disc((sculpt ? .128 : .142) * s, 0.057, 0.024, silver)
        } else {
          disc(0, 0.327, 0.216, rubber)
          disc(0.111 * s, 0.234, 0.015, silver)
          disc(0.121 * s, 0.202, 0.012, trim)
          disc(0.134 * s, 0.063, 0.022, silver)
        }
        const spokes = model.team ? (z<0?5:6) : model.turbo ? 7 : coupe ? 8 : wagon ? 6 : 5
        for (let k = 0; k < spokes; k++)
          box((sculpt ? .119 : .155) * s, 0, 0, 0.018, sculpt ? .43 : .414, model.team ? .026 : coupe ? 0.017 : 0.024, silver, root).rotation.x =
            (k * Math.PI) / spokes
        if (detailed) batch(root)
      }
    }
    const tips=new T.Group()
    car.add(tips)
    // Where the flames leave the pipes.
    tips.userData.at = (coupe ? [-0.59, -0.48, 0.48, 0.59] : [-0.54, -0.437]).map((x) => [x, 0.18, rear + 0.04])
    car.userData.tips = tips
    for (let x of coupe ? [-0.59, -0.48, 0.48, 0.59] : [-0.54, -0.437]) {
      mesh(new T.CylinderGeometry(0.051, 0.051, 0.23, 18), silver, x, 0.18, rear - 0.08,tips).rotation.x =
        Math.PI / 2
      mesh(new T.CircleGeometry(0.039, 18), rubber, x, 0.18, rear + 0.039,tips)
    }
    function decal(y, z, w, h, text, bg, fg) {
      let c = document.createElement('canvas')
      c.width = 512
      c.height = 112
      let g = c.getContext('2d')
      g.fillStyle = bg
      g.fillRect(0, 0, 512, 112)
      g.fillStyle = fg
      g.font = text === model.plate ? 'bold 86px Arial' : sculpt ? 'italic bold 84px Arial' : 'italic 1000 88px Arial'
      g.textAlign = 'center'
      g.fillText(text, 256, 89, 480)
      let map = new T.CanvasTexture(c)
      map.colorSpace = T.SRGBColorSpace
      return mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }), 0, y, z)
    }
    const plate = decal(
      model.golf ? .59 : coupe ? .527 : 0.561,
      rear + 0.024,
      0.645,
      0.137,
      model.plate,
      '#e9edff',
      '#13151b',
    )
    drawPlate(plate.material.map.image.getContext('2d'), 512, 112)
    const decalY = wagon ? 1.24 : coupe ? 1.157 : 1.218
    const sticker=decal(
      decalY,
      backAt(decalY) + 0.051,
      1.08,
      0.304,
      '',
      'transparent',
      '#ffffff',
    )
    const wear = sticker.material.map.image, pen = wear.getContext('2d')
    wear.width = W; wear.height = H
    drawSticker(pen, stockSticker(model))
    sticker.material.map.anisotropy = 8
    sticker.rotation.x = Math.atan2(glassTop - glassBase, roof - 0.89)
    if(model.golf){
      decal(.805,rear+.006,.117,.092,'VW','#152134','#f0f3f6')
      decal(.66,-2.156,.125,.09,'VW','#152134','#f0f3f6').rotation.y=Math.PI
      decal(.585,rear-.012,.155,.05,'GOLF','transparent','#202832').position.x=-.465
    } else decal(0.786, rear - 0.037, 0.082, 0.068, 'BMW', '#113457', 'white')
    let c = document.createElement('canvas')
    c.width = c.height = 128
    let g = c.getContext('2d'),
      gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    gr.addColorStop(0, '#fff')
    gr.addColorStop(0.56, '#ffffffaa')
    gr.addColorStop(1, '#ffffff00')
    g.fillStyle = gr
    g.fillRect(0, 0, 128, 128)
    let map = new T.CanvasTexture(c)
    const glows = []
    for (let s of [-1, 1]) {
      let sp = new T.Sprite(
        new T.SpriteMaterial({
          map,
          color: 0xff280a,
          blending: T.AdditiveBlending,
          opacity: 0.48,
          depthWrite: false,
        }),
      )
      sp.position.set(0.61 * s, 0.68, rear + 0.09)
      sp.scale.set(0.8, 0.34, 1)
      glows.push(sp.material)
      car.add(sp)
    }
    let beacons
    if (model.police) {
      const blue = lamp(0x0062d4),
        r = lamp(0xff1226),
        b = lamp(0x009dff)
      box(0, 1.414, 0.2, 1.24, 0.062, 0.28, rubber)
      box(0, 1.48, 0.2, 0.44, 0.09, 0.235, white)
      for (const s of [-1, 1]) {
        box(0.412 * s, 1.49, 0.2, 0.38, 0.115, 0.24, s > 0 ? r : b)
        box(0.894 * s, 0.64, 0.03, 0.021, 0.22, 3.78, blue)
        box(0.896 * s, 0.778, 0.03, 0.021, 0.033, 3.78, lamp(0xdfff36))
        const panel = decal(0.64, 0.02, 1.25, 0.211, 'POLICJA', '#0062d4', '#ffffff')
        panel.position.x = 0.91 * s
        panel.rotation.y = (s * Math.PI) / 2
      }
      box(0, 0.39, -2.16, 1.64, 0.18, 0.04, blue)
      decal(0.4, -2.19, 0.9, 0.16, 'POLICJA', '#0062d4', 'white').rotation.y = Math.PI
      beacons = { r, b }
      car.userData.flash = (red, on) => {
        r.emissiveIntensity = red && on ? 3 : 0
        b.emissiveIntensity = !red && on ? 3 : 0
        r.color.set(red && on ? 0xff7373 : 0x650a13)
        b.color.set(!red && on ? 0x72deff : 0x062580)
      }
    }
    let lampsOn=false
    car.userData.lights = (on) => {
      lampsOn=on
      white.emissiveIntensity = on ? 3 : 0
      white.color.set(on ? 0xfff6df : 0x3e4853)
    }
    const decalMap=sticker.material.map
    let worn='|'
    const rim=silver.clone(),blackRim=model.team?silver.clone():rim
    wheels.forEach(w=>w.traverse(o=>{if(o.material===silver)o.material=model.team && (w.position.z>0)===(model.team===1)?blackRim:rim}))
    const solid=car.children.filter(o=>!wheels.includes(o)&&o!==tips).map(o=>[o,o.position.y])
    let previous
    function style(s){
      if(!s||s===previous)return
      previous=s
      if(model.chameleon&&paint.userData.chameleon!==!s.paint){
        paint.userData.chameleon=!s.paint
        paint.onBeforeCompile=s.paint?()=>{}:shiftShader
        paint.customProgramCacheKey=()=>s.paint?'ccg-solid':'e36-shift-v1'
        paint.needsUpdate=true
      }
      paint.color.set(s.paint||model.paintConfig.color)
      rim.color.copy(silver.color)
      if(s.rim)rim.color.set(s.rim)
      if(model.team)blackRim.color.set(s.rim||0x25232a)
      for(const [o,y] of solid)o.position.y=y+s.height/100
      car.userData.drop=s.height/100
      fitTips(tips,s.exhaust||'')
      tips.scale.y=s.pipe?1.55:1
      tips.position.y=.18*(1-tips.scale.y)+s.height/100
      const next=(s.sticker||'')+'|'+(s.stickerStyle||'')
      if(next!==worn){
        worn=next
        drawSticker(pen,s.sticker||stockSticker(model),s.stickerStyle||'')
        decalMap.needsUpdate=true
      }
    }
    const laced=[]
    car.userData.update = (motion, brake, rough, enhanced=true, wet=0) => {
      style(motion.setup)
      deform(motion.crash||null)
      car.userData.driver?.(motion)
      const torn=(motion.crash?.flat||0)|(motion.fail?.torn||0)|(tyreState?.flat||0)
      const bareRims=(tyreState?tyreState.bare:motion.fail?.bare)&torn, worn=tyreState?tyreState.rims:motion.fail?.rims
      const sink=bareRims?settle([0,1,2,3].map(i=>hubHeight(torn>>i&1,bareRims>>i&1,worn?.[i]||0))):null
      if(sink||sunk){
        // Its position was set just before, so the offset never adds up.
        car.rotation.order='YXZ'
        car.rotation.x=sink?sink.pitch:0;car.rotation.z=sink?-sink.roll:0
        if(sink)car.position.y-=sink.down
        sunk=!!sink
      }
      laced.forEach((set,i)=>{set.visible=!!motion.chains&&!(bareRims>>(i?3:1)&1)})
      wheels.forEach((wheel, i) => {
        // Steering about the vertical axis is the parent transformation of axle roll.
        const warped=motion.crash?.bent&(1<<i),puncture=motion.crash?.flat&(1<<i)
        const bare=bareRims>>i&1, skin=tyreState&&tyres[i],empty=skin&&!bare&&tyreState.flat>>i&1
        const size=bare?rimScale(worn?.[i]||0):1, side=i<2?-1:1, back=i%2?1.35:-1.35
        wheel.scale.y=puncture&&!empty&&!bare?.77:1
        for(const o of wheel.userData.rubberParts||[])o.visible=!bare
        if(detailed&&(wheel.userData.size||1)!==size){
          wheel.userData.size=size;wheel.children[0].scale.set(1,size,size)
          // The calliper would stick out of a small rim.
          for(let j=1;j<wheel.children.length;j++)wheel.children[j].visible=size>.8
        }
        // A loose carcass thumps once a turn.
        const thump=torn>>i&1&&!bare?.016*Math.max(0,Math.sin(motion.roll[i])):0
        const road=bare?hubHeight(1,1,worn?.[i]||0):puncture||empty?.26:.326
        // Suspension takes up what the tilted body does not.
        wheel.position.y=road+(sink?sink.down+sink.pitch*back+sink.roll*.8*side:0)+thump+.034*(motion.jounce?.[i]||0)
        if(tyres[i]){
          const a=motion.roll[i]
          tyres[i].uDown.value.set(-Math.cos(a),-Math.sin(a),empty?1:0)
          tyres[i].uWorn.value.set(skin&&tyreState.wear?.[i]||0,skin&&tyreState.hot?.[i]||0)
        }
        const tilt=(i<2?-1:1)*(motion.setup?.[i%2?'rearCamber':'camber']||0)*Math.PI/180
        if (detailed) {
          wheel.rotation.order='YXZ'
          wheel.rotation.z=tilt+(warped?.045*Math.sin(motion.roll[i]*2):0)
          wheel.rotation.y = -motion.wheelAngles[i]+(warped?(i<2?.13:-.13):0)
          wheel.children[0].rotation.x = -motion.roll[i]
        } else wheel.rotation.set(-motion.roll[i], -motion.wheelAngles[i], tilt, 'YZX')
      })
      red.emissiveIntensity = brake ? 3 : lampsOn ? 0.4 : 0
      reverse.emissiveIntensity = motion.reverse ? 1.5 : 0
      // Lamps bloom only while they burn.
      for (const m of glows) m.opacity = brake ? .34 : lampsOn ? .2 : 0
      red.color.set(brake ? 0xff7350 : lampsOn ? 0xff2511 : 0x791827)
      paint.roughness = rough ? (enhanced ? .156-.042*wet : .18) : .38
      paint.envMapIntensity=enhanced?1.34+.18*wet:1.18
      if(paint.isMeshPhysicalMaterial)paint.clearcoatRoughness=enhanced?.058:.085
    }
    // Drawing only: which indicators burn and how hot the discs of each axle are.
    const signals=[[],[]],discs=[],spots=car.userData.blinkers=[]
    car.userData.signal=(bits,heat)=>{
      signals.forEach((set,i)=>{
        const on=bits>>i&1
        for(const m of set){
          m.rest??=[m.emissive.clone(),m.emissiveIntensity]
          if(on)m.emissive.setHex(0xff7208);else m.emissive.copy(m.rest[0])
          m.emissiveIntensity=on?2.6:m.rest[1]
        }
      })
      discs.forEach((m,i)=>glowDisc(m,heat?.[i]||0))
    }
    // Flat, worn and hot tyres by wheel, also only shown; null is the plain look.
    const tyres=[]
    let tyreState=null,sunk=false
    car.userData.rubber=(s)=>{tyreState=s}
    sculpt?.({signals,discs,tyres,spots,model,body,windows,lights,paint,glass,rubber,silver,sticker,rear,wheels,interior,tips,beacons,lamps:onTrack?{red,white,reverse}:null})
    // Lenses rest dark until somebody switches the bar on.
    if(sculpt)car.userData.flash?.(true,false)
    if (onTrack && sculpt) for (const wheel of wheels) { batch(wheel.children[0]); batch(wheel) }
    for (const wheel of wheels) wheel.userData.rubberParts = detailed ? wheel.children[0].children.filter((o) => o.material === rubber || o.material.tyre || o.material.tyreWall) : []
    // Snow chains of both rear wheels, put on only when the driver wants them.
    if (onTrack) for (const i of [1, 3]) { const set=chains();(detailed?wheels[i].children[0]:wheels[i]).add(set);laced.push(set) }
    if (detailed) for (const g of [body, lights, windows, interior]) batch(g)
    const deform=bodyDamage(car,wheels,rear,!!sculpt)
    return { root: car, body: detailed ? body : car, wheels, glass: windows, lights, interior }
  }
}
