// Strona „Trwają prace”. Auto z gry kręci bączki wokół pachołka. Wszystko liczy się na żywo.
import * as T from '../../claude/three.js'

const miejsce = document.getElementById('scena'), gazBtn = document.getElementById('gaz')
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, los = (a, b) => a + Math.random() * (b - a)
const plotno = (w, h, rysuj) => { const c = document.createElement('canvas'); c.width = w; c.height = h; rysuj(c.getContext('2d'), w, h); return c }

// Auto: pozycje i normalne jako liczby całkowite, kolory osobno dla każdego materiału.
async function wczytajAuto() {
  const [spis, bin] = await Promise.all([fetch('./auto.json').then((r) => r.json()), fetch('./auto.bin').then((r) => r.arrayBuffer())])
  const M = {
    lakier: new T.MeshPhysicalMaterial({ roughness: 0.38, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
    mat: new T.MeshStandardMaterial({ roughness: 0.72, side: T.DoubleSide }),
    metal: new T.MeshStandardMaterial({ roughness: 0.22, metalness: 0.95 }),
    szyba: new T.MeshStandardMaterial({ roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.55, depthWrite: false }),
    klosz: new T.MeshStandardMaterial({ roughness: 0.04, transparent: true, opacity: 0.1, depthWrite: false }),
    przod: new T.MeshBasicMaterial({ toneMapped: false }), tyl: new T.MeshBasicMaterial({ toneMapped: false }), kier: new T.MeshBasicMaterial(),
  }
  const auto = new T.Group(), kolo = new T.Group(), c = new T.Color()
  for (const s of spis) {
    const g = new T.BufferGeometry(), poz = new Int16Array(bin, s.od, s.n * 3)
    const odN = s.od + Math.ceil((s.n * 6) / 4) * 4, odI = odN + Math.ceil((s.n * 3) / 4) * 4
    const kol = new Float32Array(s.n * 3), moc = { przod: 2.4, tyl: 2.2, kier: 0.3 }[s.klasa] || 1
    let i = 0
    for (const [n, r, gg, b] of s.kolory) { c.setRGB(r * moc, gg * moc, b * moc); for (let k = 0; k < n; k++) c.toArray(kol, 3 * i++) }
    const p = new Float32Array(poz.length); for (let k = 0; k < p.length; k++) p[k] = (poz[k] / 32767) * 2.5
    g.setAttribute('position', new T.BufferAttribute(p, 3))
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(bin, odN, s.n * 3), (v) => v / 120), 3))
    g.setAttribute('color', new T.BufferAttribute(kol, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, odI, s.i), 1))
    M[s.klasa].vertexColors = true
    const siatka = new T.Mesh(g, M[s.klasa]); siatka.castShadow = s.klasa === 'lakier' || s.klasa === 'mat'
    ;(s.czesc === 'kolo' ? kolo : auto).add(siatka)
  }
  return { auto, kolo }
}

async function start() {
  const { auto, kolo } = await wczytajAuto()
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap
  const s = new T.Scene(), kam = new T.PerspectiveCamera(32, 1, 0.1, 160)
  s.fog = new T.Fog(0x2a1838, 18, 62)

  // Niebo po zachodzie słońca i linia drzew.
  const niebo = new T.CanvasTexture(plotno(4096, 1024, (g, w, h) => {
    const n = g.createLinearGradient(0, 0, 0, h * 0.52)
    for (const [t, k] of [[0, '#0d0918'], [0.5, '#2a1740'], [0.78, '#6b2b56'], [0.93, '#d4564d'], [1, '#ffab5e']]) n.addColorStop(t, k)
    g.fillStyle = n; g.fillRect(0, 0, w, h)
    g.fillStyle = '#150d1f'; g.beginPath(); g.moveTo(0, h)
    for (let x = 0; x <= w; x += 7) { const y = h * 0.4945 - 4 * Math.sin((x / w) * TAU * 3) - 3 * Math.sin((x / w) * TAU * 7), t = los(5, 19); g.lineTo(x - 3, y); for (const k of [0.35, 0.68]) { g.lineTo(x - 2.6 * (1 - k), y - t * k); g.lineTo(x - 3.6 * (1 - k), y - t * k + 1) } g.lineTo(x, y - t); g.lineTo(x + 3, y) }
    g.lineTo(w, h); g.fill()
  }))
  niebo.colorSpace = T.SRGBColorSpace
  const kopula = new T.Mesh(new T.SphereGeometry(80, 40, 24), new T.MeshBasicMaterial({ map: niebo, side: T.BackSide, fog: false })); s.add(kopula)

  // Odbicia w lakierze: to samo niebo i dwie długie lampy.
  const odb = new T.Scene(); odb.add(kopula.clone())
  for (const [x, z, k, m] of [[-9, -5, 0xffd9b0, 9], [8, 6, 0xb08cff, 6], [0, 11, 0xff7a6a, 3]]) {
    const l = new T.Mesh(new T.PlaneGeometry(9, 1.3), new T.MeshBasicMaterial({ color: new T.Color(k).multiplyScalar(m), side: T.DoubleSide })); l.position.set(x, 6, z); l.lookAt(0, 0, 0); odb.add(l)
  }
  const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(odb, 0.02).texture

  // Plac i ślady opon. Ślady rysujemy na osobnym płótnie, które powoli blednie.
  const BOK = 26, PX = 1024
  const asfalt = new T.CanvasTexture(plotno(512, 512, (g, w) => {
    g.fillStyle = '#38343f'; g.fillRect(0, 0, w, w)
    for (let i = 0; i < 26000; i++) { const v = los(34, 84) | 0; g.fillStyle = `rgba(${v},${v - 4},${v + 6},.5)`; g.fillRect(los(0, w), los(0, w), los(0.6, 2), los(0.6, 2)) }
    g.strokeStyle = '#211e28'; g.lineWidth = 1.3
    for (let i = 0; i < 5; i++) { let x = los(0, w), y = los(0, w); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) g.lineTo((x += los(-26, 26)), (y += los(-8, 30))); g.stroke() }
  }))
  asfalt.colorSpace = T.SRGBColorSpace; asfalt.wrapS = asfalt.wrapT = T.RepeatWrapping; asfalt.repeat.set(22, 22); asfalt.anisotropy = 8
  const ziemia = new T.Mesh(new T.PlaneGeometry(150, 150), new T.MeshStandardMaterial({ map: asfalt, roughness: 0.78, metalness: 0.05, envMapIntensity: 0.55 }))
  ziemia.rotation.x = -Math.PI / 2; ziemia.receiveShadow = true; s.add(ziemia)
  const slady = plotno(PX, PX, () => {}), sg = slady.getContext('2d'), sT = new T.CanvasTexture(slady)
  sT.anisotropy = 8; sg.lineCap = 'round'
  const gumy = new T.Mesh(new T.PlaneGeometry(BOK, BOK), new T.MeshBasicMaterial({ map: sT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  gumy.rotation.x = -Math.PI / 2; gumy.position.y = 0.006; s.add(gumy)
  const naPlotno = (p) => [(p.x / BOK + 0.5) * PX, (p.z / BOK + 0.5) * PX]

  // Światła
  s.add(new T.HemisphereLight(0x8d6fc0, 0x1a1220, 0.75))
  const lampa = new T.SpotLight(0xffd7ad, 620, 40, 0.62, 0.7, 2); lampa.position.set(-9, 11, -6); lampa.castShadow = true
  lampa.shadow.mapSize.set(1024, 1024); lampa.shadow.camera.near = 4; lampa.shadow.camera.far = 26; lampa.shadow.bias = -0.0006; lampa.shadow.normalBias = 0.03
  const kontra = new T.SpotLight(0xa070ff, 520, 40, 0.6, 0.8, 2); kontra.position.set(9, 8, 8); s.add(lampa, lampa.target, kontra, kontra.target)

  // Pachołki: jeden w środku i krąg dookoła.
  const pas = new T.CanvasTexture(plotno(8, 64, (g) => { g.fillStyle = '#ff4a12'; g.fillRect(0, 0, 8, 64); g.fillStyle = '#f4f0ff'; g.fillRect(0, 14, 8, 11); g.fillRect(0, 35, 8, 11) })); pas.colorSpace = T.SRGBColorSpace
  const pach = new T.InstancedMesh(new T.CylinderGeometry(0.035, 0.17, 0.62, 20), new T.MeshStandardMaterial({ map: pas, roughness: 0.55 }), 17)
  const pod = new T.InstancedMesh(new T.BoxGeometry(0.44, 0.045, 0.44), new T.MeshStandardMaterial({ color: 0xd63c0c, roughness: 0.7 }), 17), m4 = new T.Matrix4()
  for (let i = 0; i < 17; i++) { const a = ((i - 1) / 16) * TAU, R = i ? 9.4 : 0; m4.makeRotationY(a * 3).setPosition(Math.cos(a) * R, 0.35, Math.sin(a) * R); pach.setMatrixAt(i, m4); m4.setPosition(Math.cos(a) * R, 0.023, Math.sin(a) * R); pod.setMatrixAt(i, m4) }
  pach.castShadow = true; pach.receiveShadow = pod.receiveShadow = true; s.add(pach, pod)

  // Cień tuż pod podwoziem trzyma auto przy ziemi.
  const plama = new T.Mesh(new T.PlaneGeometry(2.5, 5), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, map: new T.CanvasTexture(plotno(128, 256, (g, w, h) => { g.filter = 'blur(14px)'; g.fillStyle = 'rgba(4,2,8,.86)'; g.fillRect(25, 26, w - 50, h - 52) })) }))
  plama.rotation.x = -Math.PI / 2; plama.position.y = 0.012
  // Składanie auta. Przód patrzy w stronę −z.
  const fura = new T.Group(), buda = new T.Group(); buda.add(auto); fura.add(buda, plama); s.add(fura)
  const kola = [[-0.74, -1.33], [0.74, -1.33], [-0.74, 1.37], [0.74, 1.37]].map(([x, z]) => {
    const skret = new T.Group(), os = new T.Group(), k = kolo.clone(); skret.position.set(x, 0.33, z); if (x < 0) k.rotation.y = Math.PI
    os.add(k); skret.add(os); fura.add(skret); return { skret, os, tyl: z > 0 }
  })
  const tab = new T.CanvasTexture(plotno(512, 92, (g, w, h) => { g.fillStyle = '#f3f3f6'; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 10); g.fill(); g.fillStyle = '#15121b'; g.font = '700 66px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('W BUDOWIE', w / 2, h / 2 + 4, w - 40) }))
  tab.colorSpace = T.SRGBColorSpace; tab.anisotropy = 8
  const tablica = new T.Mesh(new T.PlaneGeometry(0.8, 0.144), new T.MeshStandardMaterial({ map: tab, roughness: 0.5, transparent: true })); tablica.position.set(0, 0.706, 2.056); buda.add(tablica)
  const stop = new T.PointLight(0xff1a24, 9, 7, 2); stop.position.set(0, 0.7, 2.7); buda.add(stop)
  for (const x of [-0.55, 0.55]) {
    const l = new T.SpotLight(0xffe9c8, 120, 22, 0.36, 0.7, 2); l.position.set(x, 0.62, -2.05); l.target.position.set(x * 1.3, 0, -8); buda.add(l, l.target)
    const sn = new T.Mesh(new T.ConeGeometry(1.5, 6, 28, 1, true).translate(0, -3, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: 'varying float d;varying vec3 n,v;void main(){d=-position.y/6.;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying float d;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(vec3(1.,.86,.66)*e*pow(1.-d,2.2)*.16,1.);}' }))
    sn.position.set(x, 0.64, -2.05); sn.rotation.x = Math.PI / 2 - 0.05; buda.add(sn)
  }

  // Dym spod tylnych kół: punkty, które rosną, unoszą się i łapią kolor lamp.
  const ILE = 560, dp = new Float32Array(ILE * 3), dw = new Float32Array(ILE * 4), dv = new Float32Array(ILE * 3), dz = new Float32Array(ILE).fill(9), dl = new Float32Array(ILE).fill(1)
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('w', new T.BufferAttribute(dw, 4))
  const obl = new T.CanvasTexture(plotno(128, 128, (g) => { for (let i = 0; i < 26; i++) { const a = los(0, TAU), q = los(0, 30), x = 64 + Math.cos(a) * q, y = 64 + Math.sin(a) * q, R = los(14, 32), f = g.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, 'rgba(255,255,255,.17)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128) } }))
  const dm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: obl }, skala: { value: 500 }, stop: { value: new T.Vector3() } },
    vertexShader: `attribute vec4 w;uniform float skala;uniform vec3 stop;varying float a,o,y,z;varying vec3 k;void main(){y=position.y;z=w.x;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(w.x*skala/-p.z,720.);a=w.y*smoothstep(1.,3.2,-p.z);o=w.z;
      float h=clamp(position.y/3.,0.,1.);vec3 c=mix(vec3(.50,.43,.56),vec3(.40,.31,.52),h);c+=vec3(.42,.27,.13)*smoothstep(7.,-7.,position.x+position.z*.6)*(.5+.5*h);float s=distance(position,stop);k=c+vec3(1.,.07,.10)*.85*exp(-s*s*.55);}`,
    fragmentShader: 'uniform sampler2D t;varying float a,o,y,z;varying vec3 k;void main(){vec2 u=gl_PointCoord-.5;float c=cos(o),s=sin(o);float m=texture2D(t,mat2(c,-s,s,c)*u+.5).a*smoothstep(.5,.3,length(u));m*=smoothstep(0.,.5,y-u.y*z);gl_FragColor=vec4(k,m*a);\n#include <colorspace_fragment>\n}' })
  const dym = new T.Points(dg, dm); dym.frustumCulled = false; s.add(dym)
  let nast = 0, zapas = 0
  const pusc = (x, z, vx, vz, sila) => { const i = nast = (nast + 1) % ILE; dp.set([x + los(-0.12, 0.12), los(0.04, 0.2), z + los(-0.12, 0.12)], i * 3); dv.set([vx + los(-0.5, 0.5), los(0.35, 0.95), vz + los(-0.5, 0.5)], i * 3); dz[i] = 0; dl[i] = los(1.9, 3.3); dw[i * 4 + 2] = los(0, TAU); dw[i * 4 + 3] = sila }

  // Jazda
  let gaz = 0, chce = 0, kat = 2.2, czas = 0, obr = 0; const w = new T.Vector3(), przed = [null, null]
  const jedz = (dt) => {
    czas += dt; gaz += (chce - gaz) * (1 - Math.exp(-dt * 3.2)); if (gaz < 0.001) gaz = 0
    const oddech = 0.5 + 0.5 * Math.sin(czas * 0.9), om = 1.05 + 0.1 * oddech + 1.25 * gaz, R = 2.5 + 0.15 * Math.sin(czas * 0.7) + 0.3 * gaz, poslizg = 0.86 + 0.1 * Math.sin(czas * 1.3) + 0.12 * gaz
    kat += om * dt
    // Środek jedzie po okręgu, a nos celuje do środka kręgu.
    fura.position.set(Math.cos(kat) * R, 0, Math.sin(kat) * R); fura.rotation.y = -kat + Math.PI - poslizg + 0
    buda.rotation.z = -0.035 - 0.02 * gaz + 0.006 * Math.sin(czas * 23); buda.rotation.x = -0.012 - 0.014 * gaz; buda.position.y = 0.006 * Math.sin(czas * 31) * (0.5 + gaz)
    obr += dt * (22 + 40 * gaz)
    for (const k of kola) { if (k.tyl) k.os.rotation.x = -obr; else { k.os.rotation.x = -obr * 0.16; k.skret.rotation.y = -0.5 - 0.06 * Math.sin(czas * 2.1) } }
    fura.updateMatrixWorld()
    sg.globalCompositeOperation = 'destination-out'; sg.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 0.05)})`; if (Math.floor(czas * 4) !== Math.floor((czas - dt) * 4)) { sg.fillStyle = 'rgba(0,0,0,.016)'; sg.fillRect(0, 0, PX, PX) }
    sg.globalCompositeOperation = 'source-over'; sg.strokeStyle = `rgba(9,7,12,${0.3 + 0.25 * gaz})`; sg.lineWidth = (0.2 / BOK) * PX
    zapas += dt * (70 + 90 * gaz)
    const ile = Math.floor(zapas); zapas -= ile
    ;[-0.74, 0.74].forEach((x, i) => {
      w.set(x, 0, 1.37).applyMatrix4(fura.matrixWorld); const q = naPlotno(w)
      if (przed[i]) { sg.beginPath(); sg.moveTo(...przed[i]); sg.lineTo(...q); sg.stroke() } przed[i] = q
      const sx = Math.sin(fura.rotation.y), sz = Math.cos(fura.rotation.y)
      for (let k = i; k < ile; k += 2) pusc(w.x, w.z, sx * (1.3 + 2 * gaz), sz * (1.3 + 2 * gaz), 0.72 + 0.4 * gaz)
    })
    sT.needsUpdate = true
    for (let i = 0; i < ILE; i++) {
      dz[i] += dt; const t = dz[i] / dl[i]; if (t >= 1) { dw[i * 4 + 1] = 0; continue }
      const h = Math.exp(-dt * 0.9); dv[i * 3] = dv[i * 3] * h + 0.12 * dt; dv[i * 3 + 2] *= h; for (let k = 0; k < 3; k++) dp[i * 3 + k] += dv[i * 3 + k] * dt
      dw[i * 4] = 0.5 + 3.1 * Math.sqrt(t); dw[i * 4 + 1] = dw[i * 4 + 3] * Math.min(1, t * 9) * (1 - t) ** 1.5; dw[i * 4 + 2] += dt * 0.25
    }
    dg.attributes.position.needsUpdate = dg.attributes.w.needsUpdate = true
    dm.uniforms.stop.value.set(0, 0.7, 2.4).applyMatrix4(fura.matrixWorld)
  }

  // Kadr: auto z prawej na szerokim ekranie, u góry na telefonie.
  let W = 1, H = 1, odl = 14, gest = Math.min(devicePixelRatio || 1, 1.75)
  const rozmiar = () => {
    W = innerWidth; H = innerHeight; const pion = W < 761 || H > W
    r.setPixelRatio(gest); r.setSize(W, H, false); kam.aspect = W / H; kam.fov = pion ? 47 : W / H < 1.5 ? 38 : 32
    odl = pion ? 15.5 : W / H < 1.5 ? 15 : 14.4
    kam.setViewOffset(W, H, pion ? 0 : -W * 0.2, pion ? H * 0.2 : H * 0.01, W, H); dm.uniforms.skala.value = (H * gest) / (2 * Math.tan((kam.fov * Math.PI) / 360))
  }
  const patrz = () => { const a = 0.95 + 0.42 * Math.sin(czas * 0.11), d = odl - 0.9 * gaz; kam.position.set(Math.sin(a) * d, 2.35 + 0.35 * Math.sin(czas * 0.17), Math.cos(a) * d); kam.lookAt(0, 0.55, 0) }
  rozmiar(); addEventListener('resize', () => { rozmiar(); if (spokojnie) { patrz(); r.render(s, kam) } })
  for (let i = 0; i < 260; i++) jedz(1 / 30)
  patrz(); r.render(s, kam); miejsce.append(r.domElement); miejsce.classList.add('gotowa')
  if (spokojnie) return

  gazBtn.hidden = false
  const wcisnij = (on) => () => { chce = on ? 1 : 0 }
  gazBtn.addEventListener('pointerdown', (e) => { gazBtn.setPointerCapture?.(e.pointerId); chce = 1 })
  for (const z of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) gazBtn.addEventListener(z, wcisnij(false))
  gazBtn.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); chce = 1 } })
  gazBtn.addEventListener('keyup', wcisnij(false)); gazBtn.addEventListener('contextmenu', (e) => e.preventDefault())

  let ost = 0, wolne = 0, klatki = 0
  const petla = (t) => {
    requestAnimationFrame(petla)
    const dt = Math.min(0.05, (t - ost) / 1000 || 0.016), surowe = t - ost; ost = t
    // Słabszy sprzęt dostaje niższą rozdzielczość zamiast klatkowania.
    if (surowe < 400 && ++klatki > 20) { wolne = wolne * 0.96 + surowe * 0.04; if (klatki > 80 && wolne > 25 && gest > 0.65) { gest *= 0.8; klatki = 0; wolne = 0; rozmiar() } }
    jedz(dt); patrz(); gazBtn.style.setProperty('--gaz', gaz.toFixed(3)); r.render(s, kam)
  }
  requestAnimationFrame(petla)
}
// Bez WebGL zostaje zdjęcie w tle.
start().catch((e) => console.warn('Animacja niedostępna', e))
