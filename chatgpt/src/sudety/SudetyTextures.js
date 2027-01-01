import * as T from '../../three.js'

// Every texture of SUDETY is generated here, on the GPU or on a small canvas.
// No downloaded assets are used.
const tile = `
varying vec2 vUv;
uniform float kind;
float h1(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p,float f){p*=f;vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 #define H(o) h1(mod(i+o,f)+f*1.7)
 return mix(mix(H(vec2(0)),H(vec2(1,0)),u.x),mix(H(vec2(0,1)),H(vec2(1)),u.x),u.y);}
vec2 cells(vec2 p,float f){p*=f;vec2 i=floor(p),u=fract(p);float a=9.,b=9.;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),c=mod(i+o,f);
  float d=length(o+vec2(h1(c+3.1),h1(c+71.7))-u);if(d<a){b=a;a=d;}else b=min(b,d);}
 return vec2(a,b);}
float height(vec2 p){
 if(kind<.5){
  // Snow: soft drifts, trodden clumps and fine crystals.
  vec2 c=cells(p+.02*vec2(n(p,9.),n(p+.3,9.)),17.);
  return .34*n(p,5.)+.24*n(p,12.)+.14*n(p,31.)+.13*smoothstep(.75,.05,c.x)+.09*n(p,83.)+.06*n(p,211.);
 }
 // Asphalt: rolled aggregate, binder and weather cracks.
 vec2 s=cells(p,96.),k=cells(p+.03*vec2(n(p,17.),n(p+.5,17.)),5.);
 return .5*smoothstep(.62,.12,s.x)+.2*n(p,190.)+.3*n(p,7.)-.55*smoothstep(.035,.0,k.y-k.x);
}
void main(){
 float e=1./1024.,h=height(vUv);
 vec2 g=vec2(height(fract(vUv+vec2(e,0)))-h,height(fract(vUv+vec2(0,e)))-h)*(kind<.5?26.:9.);
 vec3 q=normalize(vec3(-g,1.));
 gl_FragColor=vec4(q.xy*.5+.5,h,h1(floor(vUv*1024.)+9.));
}`

export function bakeTiles(renderer, anisotropy = 4) {
  const material = new T.ShaderMaterial({
    uniforms: { kind: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: tile,
    toneMapped: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  quad.frustumCulled = false
  const before = renderer.getRenderTarget()
  const out = [0, 1].map((kind) => {
    const target = new T.WebGLRenderTarget(1024, 1024, {
      wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter,
      generateMipmaps: true, depthBuffer: false, anisotropy: Math.min(anisotropy, renderer.capabilities.getMaxAnisotropy()),
    })
    material.uniforms.kind.value = kind
    renderer.setRenderTarget(target)
    renderer.render(quad, camera)
    return target
  })
  renderer.setRenderTarget(before)
  quad.geometry.dispose()
  material.dispose()
  return { snow: out[0], grit: out[1] }
}

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Spruce boughs: the upper half carries heavy snow, the lower half little.
export function bakeBoughs() {
  const S = 1024, c = document.createElement('canvas'), rand = random(77)
  c.width = c.height = S
  const g = c.getContext('2d')
  g.lineCap = 'round'
  const greens = ['#0f1d16', '#15291e', '#1c3426', '#254230', '#30503a']
  for (let k = 0; k < 2; k++) {
    const cy = S * (k ? 0.75 : 0.25), snowy = k ? 0.32 : 0.86, snow = []
    g.save()
    g.beginPath(); g.rect(0, (k * S) / 2 + 3, S, S / 2 - 6); g.clip()
    g.strokeStyle = '#2b2018'; g.lineWidth = 13
    g.beginPath(); g.moveTo(0, cy); g.quadraticCurveTo(S * 0.5, cy - 12, S * 0.97, cy + 6); g.stroke()
    for (let x = 26; x < S * 0.985; x += 15) {
      const t = x / S
      for (const s of [-1, 1]) {
        const len = 236 * Math.pow(1 - t, 0.62) * (0.62 + 0.5 * rand()) + 20, a = s * (0.98 - 0.35 * t + 0.35 * (rand() - 0.5))
        const px = x + rand() * 10, py = cy - 12 * Math.sin(t * Math.PI), ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len
        g.strokeStyle = '#2a211a'; g.lineWidth = 3
        g.beginPath(); g.moveTo(px, py); g.lineTo(ex, ey); g.stroke()
        const steps = Math.max(5, len / 3.4)
        for (let i = 0; i <= steps; i++) {
          const u = i / steps, X = px + (ex - px) * u, Y = py + (ey - py) * u, l = 19 * (1 - 0.45 * u)
          for (const q of [-1, 1]) {
            const b = a + q * (0.62 + rand() * 0.55)
            g.strokeStyle = greens[Math.floor(rand() * 5)]; g.lineWidth = 2.6
            g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); g.stroke()
          }
        }
        if (rand() < snowy) snow.push([px, py, ex, ey, len])
      }
    }
    // Snow lies in uneven cushions along the twigs, with needles showing through.
    for (const [px, py, ex, ey, len] of snow) {
      const from = rand() * 0.3, to = 0.55 + rand() * 0.4
      for (let u = from; u < to; u += 5 / len) {
        const r = (k ? 5 : 9.5) * (0.55 + rand() * 0.75) * (1 - 0.35 * u)
        const v = 205 + Math.floor(rand() * 45)
        g.fillStyle = `rgb(${v - 14},${v - 5},${v + 5})`
        g.beginPath(); g.ellipse(px + (ex - px) * u + (rand() - 0.5) * 7, py + (ey - py) * u + (rand() - 0.5) * 7, r * 1.25, r, rand() * 3, 0, 7); g.fill()
      }
    }
    if (!k) for (let x = 20; x < S * 0.9; x += 9) {
      const v = 214 + Math.floor(rand() * 34)
      g.fillStyle = `rgb(${v - 12},${v - 4},${v + 4})`
      g.beginPath(); g.ellipse(x, cy - 12 * Math.sin((x / S) * Math.PI) + (rand() - 0.5) * 8, 12, 9 * (1 - x / S) + 5, 0, 0, 7); g.fill()
    }
    g.restore()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Dry stalks and hazel twigs that stick out of the snow.
export function bakeStalks() {
  const c = document.createElement('canvas'), rand = random(5)
  c.width = 512; c.height = 256
  const g = c.getContext('2d')
  g.lineCap = 'round'
  for (let i = 0; i < 26; i++) {
    const x = 128 + (rand() - 0.5) * 190, lean = (rand() - 0.5) * 120, h = 50 + rand() * rand() * 195
    g.strokeStyle = ['#6d5a3c', '#8b7650', '#54452f', '#9c8861'][i % 4]; g.lineWidth = 1.2 + rand() * 1.2
    g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + lean * 0.2, 256 - h * 0.7, x + lean, 256 - h); g.stroke()
    if (i % 3 === 0) { g.fillStyle = '#d8e2ec'; g.beginPath(); g.ellipse(x + lean, 256 - h, 4, 6, 0.4, 0, 7); g.fill() }
  }
  const twig = (x, y, a, l, w, n) => {
    const u = x + Math.cos(a) * l, v = y + Math.sin(a) * l
    g.strokeStyle = '#2f2620'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke()
    if (Math.cos(a) * Math.cos(a) > 0.2) { g.strokeStyle = '#dbe5ee'; g.lineWidth = w * 0.7; g.beginPath(); g.moveTo(x, y - w * 0.6); g.lineTo(u, v - w * 0.6); g.stroke() }
    if (n) for (let i = 0; i < 3; i++) twig(u, v, a + (rand() - 0.5) * 1.5, l * (0.6 + rand() * 0.25), w * 0.66, n - 1)
  }
  for (let i = 0; i < 6; i++) twig(384 + (rand() - 0.5) * 40, 256, -1.57 + (rand() - 0.5) * 1.3, 54, 5.5, 4)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Polish road signs, drawn from their published geometry.
export function bakeSigns() {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 512
  const g = c.getContext('2d')
  const cell = (i, f) => { g.save(); g.translate((i % 4) * 256, Math.floor(i / 4) * 256); f(); g.restore() }
  const rounded = (pts, r) => {
    g.beginPath()
    for (let i = 0; i < pts.length; i++) {
      const [a, b] = pts[i], [u, v] = pts[(i + 1) % pts.length]
      if (!i) g.moveTo((a + u) / 2, (b + v) / 2)
      const [x, y] = pts[(i + 2) % pts.length]
      g.arcTo(u, v, (u + x) / 2, (v + y) / 2, r)
    }
    g.closePath()
  }
  const warning = (f) => {
    g.fillStyle = '#c4141c'; rounded([[128, -6], [262, 236], [-6, 236]], 24); g.fill()
    g.fillStyle = '#f7c500'; rounded([[128, 46], [218, 212], [38, 212]], 10); g.fill()
    g.strokeStyle = g.fillStyle = '#101010'; g.lineCap = 'butt'; g.lineJoin = 'round'
    f()
  }
  const bend = (s) => {
    g.save(); g.translate(128, 0); g.scale(s, 1)
    g.lineWidth = 17; g.beginPath(); g.moveTo(-20, 198); g.lineTo(-20, 160); g.quadraticCurveTo(-20, 134, 2, 122); g.stroke()
    g.beginPath(); g.moveTo(-8, 103); g.lineTo(36, 104); g.lineTo(14, 142); g.closePath(); g.fill(); g.restore()
  }
  cell(0, () => warning(() => bend(1)))
  cell(1, () => warning(() => bend(-1)))
  // A-15 slippery road.
  cell(2, () => warning(() => {
    g.fillRect(104, 104, 48, 26); g.beginPath(); g.moveTo(110, 104); g.lineTo(118, 88); g.lineTo(138, 88); g.lineTo(146, 104); g.fill()
    g.fillRect(104, 126, 10, 14); g.fillRect(142, 126, 10, 14)
    g.lineWidth = 6
    for (const x of [106, 148]) { g.beginPath(); g.moveTo(x, 144); g.bezierCurveTo(x + 26, 160, x - 26, 176, x, 200); g.stroke() }
  }))
  // A-32 icy road.
  cell(3, () => warning(() => {
    g.lineWidth = 6
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(128, 150); g.rotate((i * Math.PI) / 3)
      g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 46); g.stroke()
      for (const s of [-1, 1]) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(0, s * 26); g.lineTo(q * 13, s * 40); g.stroke() }
      g.restore()
    }
  }))
  // A-18b wild animals.
  cell(4, () => warning(() => {
    g.beginPath()
    for (const [i, [x, y]] of [[78, 150], [96, 138], [134, 138], [146, 116], [150, 100], [168, 104], [170, 112], [160, 118], [156, 146], [176, 160], [186, 178], [180, 182], [164, 166], [146, 162], [116, 164], [92, 184], [72, 196], [68, 190], [88, 172], [88, 158]].entries()) i ? g.lineTo(x, y) : g.moveTo(x, y)
    g.fill(); g.lineWidth = 4
    g.beginPath(); g.moveTo(154, 102); g.quadraticCurveTo(140, 90, 146, 74); g.moveTo(158, 101); g.quadraticCurveTo(156, 84, 168, 74); g.stroke()
  }))
  // B-33, 40 km/h.
  cell(5, () => {
    g.fillStyle = '#c4141c'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill()
    g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill()
    g.fillStyle = '#101010'; g.font = 'bold 118px Arial'; g.textAlign = 'center'; g.fillText('40', 128, 170)
  })
  // U-3 bend board.
  cell(6, () => {
    g.fillStyle = '#f2f2ee'; g.fillRect(4, 4, 248, 248); g.fillStyle = '#c4141c'
    g.beginPath(); g.moveTo(66, 24); g.lineTo(134, 24); g.lineTo(206, 128); g.lineTo(134, 232); g.lineTo(66, 232); g.lineTo(138, 128); g.closePath(); g.fill()
  })
  cell(7, () => {
    g.fillStyle = '#14633a'; g.fillRect(2, 40, 252, 176); g.strokeStyle = '#f4f4f0'; g.lineWidth = 5; g.strokeRect(10, 48, 236, 160)
    g.fillStyle = '#f4f4f0'; g.textAlign = 'center'; g.font = 'bold 33px Arial'; g.fillText('PRZEŁĘCZ', 128, 98); g.fillText('OKRAJ', 128, 138)
    g.font = 'bold 27px Arial'; g.fillText('1046 m n.p.m.', 128, 186)
  })
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
