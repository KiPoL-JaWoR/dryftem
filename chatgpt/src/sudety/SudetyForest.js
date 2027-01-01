import * as T from '../../three.js'
import { bakeBoughs, bakeStalks, random } from './SudetyTextures.js'
import { thawGLSL } from './SudetyLighting.js'
import { ground, noise, tilt } from './SudetyRoad.js'

const VARIANTS = 5, { sin, cos, PI, abs, floor, max, min, hypot } = Math

// A spruce of unit height: tapered trunk and whorls of drooping boughs, each a
// bent card with a second one hanging below it, so no angle looks paper-thin.
function spruce(v) {
  const rand = random(900 + v * 31), p = [], n = [], uv = [], c = [], index = []
  const push = (x, y, z, nx, ny, nz, a, b, shade) => {
    const l = 1 / hypot(nx, ny, nz)
    p.push(x, y, z); n.push(nx * l, ny * l, nz * l); uv.push(a, b); c.push(shade, shade, shade)
    return p.length / 3 - 1
  }
  const crown = [0.215, 0.175, 0.24, 0.155, 0.2][v], bottom = [0.05, 0.1, 0.035, 0.16, 0.07][v], whorls = [27, 28, 26, 24, 27][v]
  const lean = (rand() - 0.5) * 0.03
  for (let i = 0; i <= 3; i++)
    for (let j = 0; j <= 6; j++) {
      const a = (j / 6) * 2 * PI, y = -0.03 + i * 0.33, r = 0.0135 * (1.03 - y) + 0.001
      push(cos(a) * r + lean * y, y, sin(a) * r, cos(a), 0.1, sin(a), 0.004, 0.75, 0.62)
      if (i && j) { const q = p.length / 3 - 1; index.push(q - 8, q - 1, q - 7, q - 1, q, q - 7) }
    }
  let turn = rand() * 6
  for (let w = 0; w < whorls; w++) {
    const k = w / (whorls - 1), t = bottom + (0.955 - bottom) * Math.pow(k, 0.93)
    const reach = crown * Math.pow(1 - t, 0.8) * (0.86 + 0.24 * rand()) + 0.014, arms = k > 0.86 ? 4 : k > 0.6 ? 6 : 7
    for (let b = 0; b < arms; b++) {
      turn += 2 * PI / arms + (rand() - 0.5) * 0.5
      const len = reach * (0.6 + 0.6 * rand()), dx = cos(turn), dz = sin(turn), y0 = t + (rand() - 0.5) * 0.02
      const droop = len * (0.62 - 0.55 * k) * (0.7 + rand() * 0.6), roll = (rand() - 0.5) * 1.1
      const heavy = rand() < 0.62 ? 0 : 1
      for (let card = 0; card < 2; card++) {
        const half = len * (card ? 0.17 : 0.27), tip = card ? 0.9 : 1, r = card ? roll + 1.45 : roll
        const sx = -dz * cos(r), sy = sin(r), sz = dx * cos(r)
        const first = p.length / 3
        for (let i = 0; i <= 2; i++) {
          const u = (i / 2) * tip, out = len * u, y = y0 + len * 0.1 * sin(u * PI) - droop * u * u - (card ? half * 0.55 : 0)
          for (const s of [-1, 1])
            push(dx * out + sx * half * s + lean * y, y + sy * half * s, dz * out + sz * half * s,
              dx * 0.75 + sx * s * 0.35, 0.72 - (card ? 0.3 : 0), dz * 0.75 + sz * s * 0.35,
              0.02 + 0.96 * u, heavy * 0.5 + 0.25 + s * 0.235, (0.3 + 0.7 * Math.pow(u, 0.7)) * (0.72 + 0.28 * t) * (card ? 0.72 : 1))
        }
        for (let i = 0; i < 2; i++) { const q = first + i * 2; index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) }
      }
    }
  }
  // The leader, always loaded with snow.
  for (let j = 0; j < 2; j++) {
    const a = j * PI / 2, q = p.length / 3
    for (const [s, y, u] of [[-1, 0.9, 0.55], [1, 0.9, 0.55], [-1, 1.01, 0.98], [1, 1.01, 0.98]]) push(cos(a) * s * 0.02 + lean * y, y, sin(a) * s * 0.02, cos(a) * s, 0.8, sin(a) * s, u, 0.75 + s * 0.2, 1)
    index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2)
  }
  const geo = new T.BufferGeometry()
  for (const [name, data, size] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['color', c, 3]]) geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
  geo.setIndex(index)
  return geo
}

const sway = `
 #ifdef USE_INSTANCING
 {vec3 o=instanceMatrix[3].xyz;float g=sin(uTime*1.1+o.x*.11+o.z*.07)*.6+sin(uTime*2.7+o.x*.37)*.4;
 float k=position.y*position.y;transformed.xz+=uWind.xz*(.0011+.0009*g)*k;transformed.y+=.0016*sin(uTime*3.1+position.x*31.+o.z)*length(position.xz)*uWind.y;}
 #endif
`
export class SudetyForest {
  constructor(renderer, lighting) {
    const U = lighting.U
    this.group = new T.Group()
    this.casters = []
    this.boughs = bakeBoughs()
    this.trees = []
    const leaf = { map: this.boughs, vertexColors: true, side: T.DoubleSide, roughness: 0.86, alphaTest: 0.36 }
    // Alpha to coverage where the frame is multisampled, a plain test elsewhere.
    this.near = lighting.dress(new T.MeshStandardMaterial(leaf), {
      key: 'spruce', wrap: 0.34, vertexHead: 'uniform float uTime;uniform vec3 uWind;', vertex: sway, head: thawGLSL,
      // Boughs next to the chase camera dissolve instead of hiding the car.
      surface: 'if(sDither(gl_FragCoord.xy)>=smoothstep(2.6,7.2,distance(cameraPosition,sW)))discard;if(!gl_FrontFacing)normal=-normal;\ndiffuseColor.rgb=sThaw(diffuseColor.rgb,vec3(.05,.1,.04),sW);\n',
    })
    const depth = new T.MeshDepthMaterial({ map: this.boughs, alphaTest: 0.36, side: T.DoubleSide })
    this.depth = depth
    this.shapes = Array.from({ length: VARIANTS }, (_, v) => spruce(v))
    this.nearSets = this.shapes.map((geo) => {
      const mesh = new T.InstancedMesh(geo, this.near, 160)
      mesh.count = 0; mesh.frustumCulled = false; mesh.layers.enable(2)
      mesh.userData.depth = depth
      mesh.setColorAt(0, new T.Color(1, 1, 1))
      this.group.add(mesh); this.casters.push(mesh)
      return mesh
    })
    this.bakeImpostors(renderer)
    const card = new T.PlaneGeometry(0.62, 1.04).translate(0, 0.5, 0)
    this.far = lighting.dress(new T.MeshStandardMaterial({ map: this.atlas.texture, roughness: 0.9, alphaTest: 0.4, side: T.DoubleSide }), {
      key: 'far', wrap: 0.42,
      vertexHead: 'attribute float kind;varying vec2 vFace;',
      vertex: `{vec3 o=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;vec2 e=normalize(cameraPosition.xz-o.xz);
 vFace=vec2(position.x/.31,kind);vec2 side=vec2(e.y,-e.x)*(mod(kind,2.)>.5?-1.:1.);
 transformed=vec3(side.x*position.x,position.y,side.y*position.x);
 vMapUv=vec2((uv.x+mod(floor(kind*.5),${VARIANTS}.))/${VARIANTS}.,uv.y);}`,
      head: 'varying vec2 vFace;\n' + thawGLSL,
      surface: `{vec3 e=normalize(cameraPosition-sW);vec3 r=normalize(vec3(e.z,0.,-e.x));float x=clamp(vFace.x*1.6,-1.,1.);
 vec3 w=normalize(r*x*.9+vec3(0.,.55,0.)+vec3(e.x,0.,e.z)*sqrt(max(.05,1.-x*x)));normal=normalize((viewMatrix*vec4(w,0.)).xyz);
 diffuseColor.rgb=sThaw(diffuseColor.rgb,vec3(.05,.1,.04),sW)*(.72+.5*fract(vFace.y*.3771));}`,
    })
    this.farSet = new T.InstancedMesh(card, this.far, 4200)
    this.kind = new T.InstancedBufferAttribute(new Float32Array(4200), 1)
    card.setAttribute('kind', this.kind)
    this.farSet.count = 0; this.farSet.frustumCulled = false
    this.group.add(this.farSet)

    // Undergrowth: stalks, hazel and boulders under a cap of snow.
    this.stalks = bakeStalks()
    const tuft = new T.BufferGeometry(), a = [], b = [], nn = []
    for (let j = 0; j < 3; j++) {
      const x = cos(j * PI / 3) * 0.5, z = sin(j * PI / 3) * 0.5
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { a.push(s * x, t, s * z); b.push((s + 1) / 2, t); nn.push(0, 1, 0) }
    }
    tuft.setAttribute('position', new T.Float32BufferAttribute(a, 3)); tuft.setAttribute('uv', new T.Float32BufferAttribute(b, 2)); tuft.setAttribute('normal', new T.Float32BufferAttribute(nn, 3))
    this.shrub = lighting.dress(new T.MeshStandardMaterial({ map: this.stalks, side: T.DoubleSide, roughness: 0.95, alphaTest: 0.3 }), {
      key: 'shrub', wrap: 0.4, head: thawGLSL, vertexHead: 'uniform float uTime;uniform vec3 uWind;',
      vertex: `vMapUv.x=vMapUv.x*.5+(fract(instanceMatrix[3].x*3.7)>.62?.5:0.);\n` + sway.replace('.0011+.0009*g', '.007+.008*g'),
      surface: 'if(!gl_FrontFacing)normal=-normal;\ndiffuseColor.rgb=sThaw(diffuseColor.rgb,vec3(.2,.17,.08),sW);\n',
    })
    this.shrubSet = new T.InstancedMesh(tuft, this.shrub, 900)
    const rock = new T.IcosahedronGeometry(1, 2), q = rock.attributes.position
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i), d = 0.72 + 0.5 * noise(x * 1.7 + 5 + z, y * 1.7 + 9) + 0.16 * noise(x * 5 + z * 3, y * 5)
      q.setXYZ(i, x * d, y * d * 0.72, z * d)
    }
    rock.computeVertexNormals()
    this.stone = lighting.dress(new T.MeshStandardMaterial({ color: 0x4b4d50, roughness: 0.92, flatShading: true }), {
      key: 'rock', cap: 1, surface: 'diffuseColor.rgb*=.55+.8*sNoise(sW.xz*4.+sW.y*7.);\n',
    })
    this.rockSet = new T.InstancedMesh(rock, this.stone, 260)
    this.rockSet.layers.enable(2)
    this.rockSet.userData.depth = this.solid = new T.MeshDepthMaterial({ side: T.DoubleSide })
    this.casters.push(this.rockSet)
    for (const s of [this.shrubSet, this.rockSet]) { s.count = 0; s.frustumCulled = false; this.group.add(s) }
    this.reach = 52
    this.density = 1
  }

  // Distant trees are pictures of the real ones, so the change is not seen.
  bakeImpostors(renderer) {
    const w = 224, h = 448, scene = new T.Scene(), cam = new T.OrthographicCamera(-0.31, 0.31, 1.02, -0.02, 0, 4)
    cam.position.set(0, 0, 2)
    const flat = new T.MeshBasicMaterial({ map: this.boughs, vertexColors: true, side: T.DoubleSide, alphaTest: 0.3, toneMapped: false })
    this.atlas = new T.WebGLRenderTarget(w * VARIANTS, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, samples: 4 })
    const rt = renderer.getRenderTarget(), color = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha()
    renderer.setRenderTarget(this.atlas)
    renderer.setClearColor(0x1a2a24, 0)
    renderer.clear()
    const auto = renderer.autoClear
    renderer.autoClear = false
    for (const [i, geo] of this.shapes.entries()) {
      const mesh = new T.Mesh(geo, flat)
      scene.add(mesh)
      this.atlas.viewport.set(i * w, 0, w, h)
      renderer.setRenderTarget(this.atlas)
      renderer.render(scene, cam)
      scene.remove(mesh)
    }
    renderer.autoClear = auto
    this.atlas.viewport.set(0, 0, w * VARIANTS, h)
    renderer.setClearColor(color, alpha)
    renderer.setRenderTarget(rt)
    flat.dispose()
  }

  // Trees near the road come from the game (they are obstacles). The rest of
  // the forest grows behind them, out of reach of any car.
  plant(n, given, center, keep) {
    const out = [], rand = random(n * 7919 + 13), shrubs = [], rocks = []
    for (const [x, z, h, r] of given) {
      const s = -z, v = floor(rand() * VARIANTS)
      out.push([x, ground(s, x - center(s)) - 0.15, z, h * (0.92 + 0.12 * rand()), rand() * 6.28, v, 0.85 + 0.35 * rand()])
    }
    for (let i = 0; i < 190; i++) {
      const side = i % 2 ? 1 : -1, s = n * 40 + rand() * 40, u = side * (24 + 74 * Math.pow(rand(), 1.35))
      if (noise(s * 0.028 + 7, u * 0.028) < 0.27 || (keep && keep(s, u))) { rand(); continue }
      out.push([center(s) + u, ground(s, u) - 0.2, -s, 8 + 13 * rand(), rand() * 6.28, floor(rand() * VARIANTS), 0.8 + 0.4 * rand()])
    }
    for (let i = 0; i < 64; i++) {
      const side = rand() < 0.5 ? -1 : 1, s = n * 40 + rand() * 40, u = side * (6.3 + 11 * rand() * rand())
      if (noise(s * 0.09, u * 0.2 + 50) < 0.42) continue
      shrubs.push([center(s) + u, ground(s, u) - 0.06, -s, 0.3 + 0.6 * rand() * rand() + 0.2 * rand(), rand() * 6.28])
    }
    for (let i = 0; i < 14; i++) {
      const side = rand() < 0.5 ? -1 : 1, s = n * 40 + rand() * 40, u = side * (7.4 + 15 * rand()), k = 0.25 + 1.1 * rand() * rand()
      if (keep && keep(s, u)) continue
      rocks.push([center(s) + u, ground(s, u) - k * 0.38, -s, k * (tilt(s) * side > 0 ? 1.35 : 0.8), rand() * 6.28])
    }
    return { trees: out, shrubs, rocks }
  }

  // Split into real geometry close by and pictures further away.
  arrange(cells, X, Z) {
    const m = this.m ||= new T.Matrix4(), p = this.p ||= new T.Vector3(), q = this.q ||= new T.Quaternion(), k = this.k ||= new T.Vector3(), up = this.up ||= new T.Vector3(0, 1, 0), tint = this.tint ||= new T.Color()
    const count = this.nearSets.map(() => 0), reach = this.reach * this.reach
    let far = 0, bush = 0, stone = 0
    for (const cell of cells) {
      for (const [i, [x, y, z, h, a, v, w]] of cell.trees.entries()) {
        const d = (x - X) ** 2 + (z - Z) ** 2
        p.set(x, y, z)
        if (d < reach && count[v] < 160) {
          m.compose(p, q.setFromAxisAngle(up, a), k.set(h * w, h, h * w))
          const g = 0.82 + 0.3 * ((a * 7) % 1)
          this.nearSets[v].setMatrixAt(count[v], m)
          this.nearSets[v].setColorAt(count[v]++, tint.setRGB(g, g, g))
        } else if (far < 4200 && (this.density > 0.99 || i % 100 < this.density * 100)) {
          m.compose(p, q.identity(), k.set(h * w, h, h * w))
          this.farSet.setMatrixAt(far, m)
          this.kind.array[far++] = v * 2 + (a > 3.14 ? 1 : 0) + VARIANTS * 2 * floor(a * 7)
        }
      }
      for (const [x, y, z, h, a] of cell.shrubs) {
        if ((x - X) ** 2 + (z - Z) ** 2 > 4200 || bush >= 900 * this.density) continue
        this.shrubSet.setMatrixAt(bush++, m.compose(p.set(x, y, z), q.setFromAxisAngle(up, a), k.set(h, h, h)))
      }
      for (const [x, y, z, h, a] of cell.rocks) {
        if ((x - X) ** 2 + (z - Z) ** 2 > 8000 || stone >= 260) continue
        this.rockSet.setMatrixAt(stone++, m.compose(p.set(x, y, z), q.setFromAxisAngle(up, a), k.set(h, h, h * 0.8)))
      }
    }
    for (const [v, set] of this.nearSets.entries()) { set.count = count[v]; set.instanceMatrix.needsUpdate = true; set.instanceColor.needsUpdate = true }
    this.farSet.count = far; this.farSet.instanceMatrix.needsUpdate = true; this.kind.needsUpdate = true
    this.shrubSet.count = bush; this.shrubSet.instanceMatrix.needsUpdate = true
    this.rockSet.count = stone; this.rockSet.instanceMatrix.needsUpdate = true
  }

  quality({ coverage, reach, density }) {
    this.reach = reach
    this.density = density
    for (const m of [this.near, this.far, this.shrub]) if (m.alphaToCoverage !== coverage) { m.alphaToCoverage = coverage; m.needsUpdate = true }
  }

  dispose() {
    for (const o of this.group.children) { o.geometry.dispose(); o.dispose?.() }
    for (const r of [this.near, this.far, this.shrub, this.stone, this.depth, this.solid, this.boughs, this.stalks, this.atlas]) r.dispose()
  }
}
