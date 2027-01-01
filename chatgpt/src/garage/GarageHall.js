import * as T from '../../three.js'
import { Sculptor, mix, ring } from '../vehicles/Sculpt.js'
import { batch } from '../vehicles/VehicleFactory.js'

// Classic Customs Garage: a used drift workshop, built from code. The only
// pictures are the game's own logo and billboard photos.
const { sin, cos, PI, abs, min, max } = Math
export const HALL = { x: 6.4, z: 7.2, h: 4.3 }

const noise = `
varying vec3 vHall;varying vec3 vHallN;
float gH(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float gN(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(gH(i),gH(i+vec2(1,0)),u.x),mix(gH(i+vec2(0,1)),gH(i+1.),u.x),u.y);}
float gF(vec2 p){return gN(p)*.5+gN(p*2.1+7.)*.26+gN(p*4.3+3.)*.15+gN(p*9.1)*.09;}
float gCell(vec2 p){vec2 i=floor(p),u=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),c=i+o;float d=length(o+vec2(gH(c+3.1),gH(c+71.7))-u);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
`
// Adds a surface written in world coordinates to a standard material.
function surface(m, key, body, extra = '', uniforms = {}, last = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHall;varying vec3 vHallN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHall=(modelMatrix*vec4(position,1.)).xyz;vHallN=normalize(mat3(modelMatrix)*normal);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + noise + extra).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nvec3 bumpAt=vec3(0.);\n{' + body + '}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+mat3(viewMatrix)*bumpAt);').replace('#include <opaque_fragment>', last + '\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => 'hall-' + key
  return m
}

const floorBody = `
 vec2 p=vHall.xz;float px=fwidth(p.x)+fwidth(p.y);
 float big=gF(p*.55),mid=gF(p*2.7+9.),fine=gN(p*46.)*.6+gN(p*120.)*.4;
 vec3 c=mix(vec3(.15,.147,.14),vec3(.235,.23,.218),big);
 c*=.8+.3*mid+.12*(fine-.5);
 float rough=.62+.16*(mid-.5);
 // Saw-cut joints and hairline cracks that wander between them
 vec2 j=abs(fract(p/3.2+.5)-.5)*3.2;float joint=1.-smoothstep(.004,.008+px,min(j.x,j.y));
 float q=gCell(p*.62+.35*vec2(gF(p*3.),gF(p*3.+5.)));
 float crack=(1.-smoothstep(.002,.006+px*.6,q))*smoothstep(.5,.62,gF(p*.4+3.));
 c*=1.-.7*joint-.62*crack;
 // Spills: dark, smooth and slightly wet in the middle
 float oil=smoothstep(.6,.72,gF(p*.9+31.))*smoothstep(4.4,1.,length(p-vec2(.2,-1.5)));
 for(int i=0;i<7;i++){float k=float(i);vec2 o=vec2(gH(vec2(k,1.7))-.5,gH(vec2(k,8.3))-.5)*vec2(10.,11.);float r=.12+.42*gH(vec2(k,4.));
  oil=max(oil,(1.-smoothstep(r*.55,r,length(p-o)+.25*r*(gN(p*9.+k)-.5)))*.85);}
 c=mix(c,vec3(.035,.032,.03),oil*.78);rough=mix(rough,.2,oil*.8);
 // Tyre marks from cars rolled and spun in and out
 float rub=0.;
 for(int i=0;i<4;i++){float k=float(i),a=.35*(gH(vec2(k,2.))-.5);float x=p.x-(gH(vec2(k,5.))-.5)*1.6-a*p.y-.05*p.y*p.y*(k-1.5)*.35;
  float t=(1.-smoothstep(.085,.115,abs(abs(x)-.72)))*(.55+.45*gN(vec2(x*60.,p.y*3.)));rub=max(rub,t*smoothstep(-7.5,-1.,-p.y+2.*k)*(.3+.5*gH(vec2(k,9.))));}
 float r1=length(p-vec2(-.9,3.4));rub=max(rub,(1.-smoothstep(.08,.12,abs(r1-2.1)))*.45*smoothstep(.35,.6,gN(p*.8)));
 c*=1.-.6*rub;rough=mix(rough,.5,rub*.5);
 // Traffic polishes the middle of the bay; dust stays along the walls
 float worn=smoothstep(4.6,1.4,length(p*vec2(1.2,.8)));rough=mix(rough,.34,worn*.6*(1.-oil));
 float edge=smoothstep(1.5,.0,min(6.4-abs(p.x),7.2-abs(p.y)));c=mix(c,vec3(.3,.275,.235),edge*.35);rough=mix(rough,.85,edge*.6);
 // Yellow bay lines, chipped
 float line=(1.-smoothstep(.045,.05+px,abs(abs(p.x)-2.35)))*step(abs(p.y),4.4)*smoothstep(.36,.5,gF(p*6.));
 c=mix(c,vec3(.62,.4,.045),line*.8);
 diffuseColor.rgb*=c;roughnessFactor=clamp(rough,.12,1.);gloss=1.-roughnessFactor;
 float e=.006;vec2 g=vec2(gN((p+vec2(e,0.))*46.)-gN((p-vec2(e,0.))*46.),gN((p+vec2(0.,e))*46.)-gN((p-vec2(0.,e))*46.));
 bumpAt=vec3(-g.x,0.,-g.y)*.05*(1.-oil)*(1.-smoothstep(.004,.02,px));
`
const wallBody = `
 vec3 w=vHall;vec2 p=abs(vHallN.x)>.5?w.zy:w.xy;float px=fwidth(p.y)+fwidth(p.x);
 float n=gF(p*1.3),f=gF(p*7.);
 // Oil-paint dado below, limewash above: every Polish workshop
 float line=1.42+.012*(gN(p*5.)-.5);
 vec3 lime=vec3(.60,.585,.54)*(.8+.32*n),dado=vec3(.09,.155,.17)*(.8+.4*n);
 float low=1.-smoothstep(line-.004,line+.004+px,w.y);
 vec3 c=mix(lime,dado,low);float rough=mix(.94,.42,low);
 c=mix(c,vec3(.62,.27,.03),(1.-smoothstep(.022,.026+px,abs(w.y-line-.03)))*.85);
 float chip=smoothstep(.63,.68,gF(p*3.1+20.))*(.4+.6*low)*smoothstep(1.9,.2,w.y);
 c=mix(c,vec3(.33,.31,.285),chip);rough=mix(rough,.95,chip);
 float streak=smoothstep(.55,.85,gN(vec2(p.x*7.,p.y*.35)))*smoothstep(1.2,4.2,w.y)*.35;
 c*=1.-streak;c*=1.-.45*exp(-w.y*3.2)*(.5+f);c*=1.-.25*smoothstep(3.2,4.3,w.y);
 diffuseColor.rgb*=c;roughnessFactor=rough;
 float e=.01;bumpAt=(gF((p+vec2(e,0))*9.)-gF((p-vec2(e,0))*9.))*vec3(.35)*(1.-low*.6);
`
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const g = c.getContext('2d'); draw(g, w, h, map); return map }
const picture = (g, map, src, box, after) => { const i = new Image(); i.onload = () => { const [x, y, w, h] = box, k = max(w / i.naturalWidth, h / i.naturalHeight), a = w / k, b = h / k; g.drawImage(i, (i.naturalWidth - a) / 2, (i.naturalHeight - b) / 2, a, b, x, y, w, h); after?.(); map.needsUpdate = true; map.onLoad?.() }; i.src = src }

export function garageHall(changed = () => {}) {
  const root = new T.Group(), zones = {}, { x: X, z: Z, h: H } = HALL
  for (const k of ['west', 'east', 'north', 'south', 'top']) { const g = new T.Group(); g.name = k; root.add(g); zones[k] = g }
  const std = (color, metalness = 0, roughness = 0.6, more) => new T.MeshStandardMaterial({ color, metalness, roughness, ...more })
  const M = {
    steel: std(0x8d9296, 0.85, 0.34), dark: std(0x1c1e21, 0.4, 0.55), black: std(0x0d0e10, 0, 0.7), rubber: std(0x141517, 0, 0.9), red: std(0x9d1510, 0.15, 0.34), blue: std(0x174a78, 0.15, 0.4),
    yellow: std(0xc08a0c, 0.1, 0.5), wood: std(0x7a5a38, 0, 0.8), galv: std(0x9aa0a2, 0.75, 0.48), alu: std(0xb9bcbd, 0.9, 0.38), cast: std(0x4a4643, 0.55, 0.62), copper: std(0xa4623a, 0.8, 0.4),
    white: std(0xcfd0ca, 0, 0.55), green: std(0x2c5a3a, 0.1, 0.55), card: std(0x8f6d47, 0, 0.95), beam: std(0x3f474b, 0.5, 0.6), chrome: std(0xe4e8ea, 1, 0.12), orange: std(0xc4500e, 0.05, 0.45), rag: std(0x7d8791, 0, 1),
  }
  for (const m of Object.values(M)) m.side = T.DoubleSide
  const at = (g) => new Sculptor(() => g)
  const local = (zone, x, y, z, a = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = a; zones[zone].add(g); return [at(g), g] }
  const lathe = (S, m, pts, [x, y, z] = [0, 0, 0], axis = 'y', seg = 32) => { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), seg); if (axis === 'x') g.rotateZ(PI / 2); if (axis === 'z') g.rotateX(PI / 2); g.translate(x, y, z); return S.add(g, m) }
  const tyre = [[0.2, -0.09], [0.22, -0.112], [0.3, -0.115], [0.322, -0.095], [0.327, -0.05], [0.319, -0.046], [0.319, -0.038], [0.327, -0.034], [0.327, 0.034], [0.319, 0.038], [0.319, 0.046], [0.327, 0.05], [0.322, 0.095], [0.3, 0.115], [0.22, 0.112], [0.2, 0.09]]

  // ── Shell ──
  const mirror = { uMirror: { value: null }, uView: { value: new T.Vector2(1, 1) }, uMirrorOn: { value: 0 } }
  const floorM = surface(std(0xffffff), 'floor', floorBody, 'uniform sampler2D uMirror;uniform vec2 uView;uniform float uMirrorOn;float gloss=0.;\n', mirror, `
 if(uMirrorOn>.5){
  vec2 st=gl_FragCoord.xy/uView;st.y=1.-st.y;st+=bumpAt.xz*.6;
  float spread=mix(.0015,.02,roughnessFactor*roughnessFactor);vec3 m=vec3(0.);
  for(int i=0;i<16;i++){float a=float(i)*2.39996+gH(gl_FragCoord.xy)*6.283,r=sqrt((float(i)+.5)/16.);m+=texture2D(uMirror,clamp(st+vec2(cos(a),sin(a)*1.7)*r*spread,.002,.998)).rgb;}
  float graze=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
  outgoingLight+=m/16.*gloss*(.07+.75*graze);
 }`)
  const floor = new T.Mesh(new T.PlaneGeometry(X * 2, Z * 2).rotateX(-PI / 2), floorM); floor.position.y = -0.002; floor.receiveShadow = true
  root.add(floor)
  const plaster = surface(std(0xffffff), 'wall', wallBody)
  const wall = (zone, w, x, z, a) => { const m = new T.Mesh(new T.PlaneGeometry(w, H), plaster); m.position.set(x, H / 2, z); m.rotation.y = a; m.receiveShadow = true; m.userData.shell = true; root.add(m) }
  wall('north', X * 2, 0, -Z, 0); wall('south', X * 2, 0, Z, PI); wall('west', Z * 2, -X, 0, PI / 2); wall('east', Z * 2, X, 0, -PI / 2)
  // Ribbed roof sheets on lattice girders, tubes on chains
  {
    const S = at(zones.top), n = 90
    S.patch(M.galv, n * 2, 1, (u, v) => { const z = mix(-Z, Z, u), k = (u * n) % 1; return [mix(-X, X, v), H + (k < 0.5 ? 0 : 0.05), z] }, { flip: true })
    for (const z of [-5.4, -2.7, 0, 2.7, 5.4]) {
      S.block(M.beam, 0, H - 0.06, z, X * 2, 0.09, 0.12, 0.006); S.block(M.beam, 0, H - 0.5, z, X * 2, 0.07, 0.1, 0.006)
      for (let i = 0; i < 16; i++) { const a = -X + (i / 16) * X * 2, b = a + X / 8; S.rod(M.beam, [a, H - (i % 2 ? 0.5 : 0.08), z], [b, H - (i % 2 ? 0.08 : 0.5), z], 0.02, 0.02, 6) }
    }
    for (const x of [-4.3, 4.3]) S.rod(M.galv, [x, H - 0.62, -Z], [x, H - 0.62, Z], 0.05, 0.05, 12)
    S.rod(M.blue, [-3.9, H - 0.6, -Z], [-3.9, H - 0.6, Z], 0.022, 0.022, 8)
    S.block(M.galv, 3.6, H - 0.6, 0, 0.16, 0.05, Z * 2, 0.004); for (const o of [-0.05, 0, 0.045]) S.rod(M.black, [3.6 + o, H - 0.56, -Z], [3.6 + o, H - 0.56, Z], 0.014, 0.014, 6)
  }
  const tubeM = std(0xffffff, 0, 1, { emissive: 0xeaf3ff, emissiveIntensity: 7 }), warmM = std(0xffffff, 0, 1, { emissive: 0xffd9a0, emissiveIntensity: 9 })
  const lamps = [[-2.15, -2.2], [2.15, -2.2], [-2.15, 2.4], [2.15, 2.4], [0, -5.3], [0, 5.3]]
  {
    const S = at(zones.top)
    for (const [x, z] of lamps) {
      S.patch(M.white, 12, 1, (u, v) => { const a = mix(-1, 1, u); return [x + a * 0.17, 3.32 + 0.075 * (1 - a * a), z + mix(-0.78, 0.78, v)] })
      for (const o of [-0.07, 0.07]) S.rod(tubeM, [x + o, 3.315, z - 0.74], [x + o, 3.315, z + 0.74], 0.014, 0.014, 10)
      for (const o of [-0.6, 0.6]) S.rod(M.black, [x, 3.39, z + o], [x, H - 0.5, z + o], 0.004, 0.004, 4)
    }
  }

  // ── North wall (behind the bonnet): roller door and signs ──
  {
    const [S] = local('north', 0, 0, -Z)
    S.patch(M.galv, 2, 120, (u, v) => [mix(-2.1, 2.1, u), v * 3.05, 0.09 + 0.018 * abs(sin(v * 30 * PI))])
    for (const s of [-1, 1]) S.block(M.beam, s * 2.16, 1.56, 0.1, 0.14, 3.12, 0.16, 0.01)
    lathe(S, M.beam, [[0.001, -2.3], [0.22, -2.3], [0.22, 2.3], [0.001, 2.3]], [0, 3.32, 0.24], 'x')
    // Hazard stripes round the opening
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) S.block(i % 2 ? M.black : M.yellow, s * 2.16, 0.07 + i * 0.14, 0.185, 0.13, 0.13, 0.004, 0.001)
    // Daylight strip in the door
    const day = std(0xffffff, 0, 1, { emissive: 0xbfd6ee, emissiveIntensity: 2.4 })
    for (let i = 0; i < 5; i++) { S.block(day, -1.5 + i * 0.75, 1.75, 0.112, 0.56, 0.3, 0.01, 0.03); }
    // Wall phone, switch box, extinguisher
    S.block(M.galv, 2.75, 1.65, 0.07, 0.36, 0.5, 0.14, 0.012); S.block(M.red, 2.75, 1.72, 0.16, 0.07, 0.07, 0.05, 0.02); S.rod(M.galv, [2.75, 1.9, 0.05], [2.75, H, 0.05], 0.018)
    lathe(S, M.red, [[0.001, 0], [0.075, 0], [0.08, 0.03], [0.08, 0.4], [0.05, 0.47], [0.022, 0.49], [0.022, 0.53], [0.001, 0.53]], [3.25, 0.65, 0.12]); S.rod(M.black, [3.25, 1.17, 0.12], [3.3, 0.98, 0.2], 0.01)
  }
  const logo = canvas(1024, 512, (g, w, h, map) => {
    const paint = () => {
      g.fillStyle = '#141617'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8892b'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28)
      g.fillStyle = '#ece7da'; g.textAlign = 'center'; g.font = 'italic 900 92px Arial'; g.fillText('CLASSIC', 660, 175); g.fillText('CUSTOMS', 660, 275)
      g.fillStyle = '#ffae35'; g.font = 'italic 900 88px Arial'; g.fillText('GARAGE', 660, 372); g.fillStyle = '#9aa1a5'; g.font = 'bold 34px Arial'; g.fillText('ZIOMEK  ·  #DRYFTEM', 660, 440)
    }
    paint(); picture(g, map, '../beta/ccg.png', [40, 86, 340, 340], changed)
  })
  const panel = (zone, map, w, h, x, y, z, a, lit = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), std(0xffffff, 0, 0.55, { map, ...(lit ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: lit } : {}) }))
    m.position.set(x, y, z); m.rotation.y = a; m.receiveShadow = true; zones[zone].add(m); return m
  }
  panel('north', logo, 1.9, 0.95, -4.4, 2.75, -Z + 0.03, 0, 0.35); panel('south', logo, 3.2, 1.6, 0.4, 2.85, Z - 0.03, PI, 0.45)
  const photo = (id, k) => canvas(640, 400, (g, w, h, map) => {
    g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, w, h)
    picture(g, map, `../beta/boards/${id}.webp`, [14, 14, w - 28, h - 62], changed)
    g.fillStyle = '#17191b'; g.font = 'italic 900 26px Arial'; g.fillText('#DRYFTEM', 20, h - 16); g.textAlign = 'right'; g.font = 'bold 18px Arial'; g.fillText(k < 2 ? 'FOT. @jpgarage.og' : '@dryftem', w - 20, h - 17)
  })
  const ids = ['0', 'drift2', 'second', 'team2', 'DhVWMpYoDck', 'DhdwqhIIKcX']
  ;[[-1, 2.55, -4.6], [-1, 2.5, 0.6], [-1, 2.45, 2.5], [1, 2.55, -4.9], [1, 2.6, 3.4], [1, 2.4, 5.4]].forEach(([s, y, z], i) => { panel(s < 0 ? 'west' : 'east', photo(ids[i], i), 1.28, 0.8, s * (X - 0.02), y, z, (-s * PI) / 2).rotation.z = 0.02 * sin(i * 5) })

  // ── West wall: bench, pegboard, tool chests ──
  {
    const [S, g] = local('west', -X, 0, -1.4, PI / 2)
    S.block(M.wood, 0, 0.93, 0.4, 3.1, 0.07, 0.75, 0.012); for (const x of [-1.42, -0.45, 0.45, 1.42]) for (const z of [0.12, 0.68]) S.block(M.beam, x, 0.45, z, 0.06, 0.9, 0.06, 0.005)
    S.block(M.beam, 0, 0.2, 0.4, 2.95, 0.03, 0.62, 0.004)
    // Vice
    S.block(M.blue, 1.15, 1.03, 0.62, 0.16, 0.13, 0.2, 0.025); S.block(M.blue, 1.15, 1.12, 0.72, 0.17, 0.1, 0.05, 0.012); S.block(M.steel, 1.15, 1.13, 0.695, 0.16, 0.05, 0.014, 0.003); S.rod(M.steel, [1.15, 1.05, 0.7], [1.15, 1.05, 0.95], 0.014); S.rod(M.steel, [1.05, 1.05, 0.93], [1.25, 1.05, 0.93], 0.006)
    // Pegboard with real tools hanging on it
    S.block(M.white, 0, 1.95, 0.02, 2.9, 1.05, 0.02, 0.004)
    const spanner = (x, y, l) => { S.rod(M.chrome, [x, y, 0.05], [x, y - l, 0.05], l * 0.045, l * 0.045, 6); for (const [k, r] of [[0, 0.1], [-l, 0.12]]) S.add(new T.TorusGeometry(l * r, l * 0.035, 6, 14, k ? 4.6 : 6.3).translate(x, y + k + (k ? -l * r : l * r), 0.05), M.chrome) }
    for (let i = 0; i < 11; i++) spanner(-1.32 + i * 0.105, 2.32, 0.34 - i * 0.017)
    for (let i = 0; i < 7; i++) { const x = 0.05 + i * 0.1; S.rod(i % 2 ? M.orange : M.red, [x, 2.34, 0.055], [x, 2.22, 0.055], 0.016, 0.013, 10); S.rod(M.chrome, [x, 2.22, 0.055], [x, 2.02 + i * 0.015, 0.055], 0.0045) }
    S.rod(M.wood, [0.95, 1.7, 0.06], [0.95, 2.05, 0.06], 0.014); S.block(M.steel, 0.95, 2.07, 0.06, 0.13, 0.045, 0.04, 0.01)
    for (const [x, m] of [[1.12, M.red], [1.24, M.blue]]) { S.tube(m, [[x - 0.03, 1.75, 0.05], [x - 0.012, 1.95, 0.05], [x + 0.012, 2.06, 0.05]], 0.008); S.tube(m, [[x + 0.03, 1.75, 0.05], [x + 0.012, 1.95, 0.05], [x - 0.012, 2.06, 0.05]], 0.008) }
    S.add(new T.TorusGeometry(0.11, 0.016, 8, 30).translate(-1.1, 1.72, 0.05), M.orange); S.add(new T.TorusGeometry(0.09, 0.012, 8, 30).translate(-0.8, 1.74, 0.05), M.black)
    // Jobs left on the bench: turbo, piston, bottles, rag, torch
    const tb = [-0.35, 1.08, 0.45]
    S.add(new T.TorusGeometry(0.078, 0.036, 12, 36, 5.4).translate(...tb), M.alu); S.add(new T.TorusGeometry(0.066, 0.036, 12, 36, 5.4).rotateY(PI).translate(tb[0], tb[1], tb[2] + 0.13), M.cast); S.rod(M.cast, tb, [tb[0], tb[1], tb[2] + 0.13], 0.04); S.rod(M.alu, [tb[0], tb[1], tb[2] - 0.08], tb, 0.05, 0.036, 24)
    for (const [x, m] of [[-1.3, M.black], [-1.18, M.yellow], [-1.05, M.blue], [-0.92, M.red]]) lathe(S, m, [[0.001, 0], [0.04, 0], [0.042, 0.02], [0.042, 0.17], [0.018, 0.2], [0.016, 0.22], [0.001, 0.22]], [x, 0.965, 0.28])
    lathe(S, M.alu, [[0.001, 0], [0.042, 0], [0.042, 0.07], [0.001, 0.075]], [0.12, 0.965, 0.42]); S.rod(M.steel, [0.12, 0.99, 0.42], [0.2, 0.985, 0.6], 0.013)
    S.patch(M.rag, 16, 16, (u, v) => [0.5 + (u - 0.5) * 0.36, 0.972 + 0.035 * abs(sin(u * 9 + v * 5)) * sin(PI * v), 0.45 + (v - 0.5) * 0.3], { flip: false })
    // Articulated lamp
    S.rod(M.dark, [-1.45, 0.96, 0.15], [-1.35, 1.45, 0.18], 0.012); S.rod(M.dark, [-1.35, 1.45, 0.18], [-1.0, 1.62, 0.42], 0.012); lathe(S, M.dark, [[0.02, 0.09], [0.05, 0.06], [0.1, -0.02]], [-1.0, 1.58, 0.44]); S.add(new T.SphereGeometry(0.032, 14, 10).translate(-1.0, 1.575, 0.44), warmM)
    // Radio, boxes and cans below
    S.block(M.dark, 0.78, 1.05, 0.2, 0.34, 0.17, 0.12, 0.02); S.block(M.steel, 0.78, 1.06, 0.262, 0.14, 0.05, 0.004, 0.002); for (const s of [-1, 1]) S.place(M.black, new T.CircleGeometry(0.045, 20), [0.78 + s * 0.11, 1.05, 0.2625], [0, 0, 1])
    for (const [x, w, h, m] of [[-1.1, 0.5, 0.34, M.card], [-0.5, 0.4, 0.26, M.card], [0.1, 0.36, 0.3, M.green], [0.7, 0.5, 0.38, M.card]]) S.block(m, x, 0.215 + h / 2, 0.4, w, h, 0.4, 0.008)
    void g
    chest('west', -X + 0.42, 1.25, PI / 2, M.red); chest('west', -X + 0.42, 2.25, PI / 2, M.blue)
  }
  function chest(zone, x, z, a, m) {
    const [S] = local(zone, x, 0, z, a)
    S.block(m, 0, 0.56, 0, 0.72, 0.8, 0.46, 0.014); S.block(M.black, 0, 0.975, 0, 0.74, 0.03, 0.48, 0.01); S.rod(M.chrome, [-0.42, 0.9, -0.18], [-0.42, 0.9, 0.18], 0.014)
    for (let i = 0; i < 6; i++) { const h = i > 3 ? 0.17 : 0.09, y = [0.89, 0.79, 0.69, 0.59, 0.445, 0.265][i]; S.block(m, 0, y, 0.233, 0.67, h, 0.012, 0.005); S.block(M.alu, 0, y + h * 0.36, 0.244, 0.62, 0.014, 0.014, 0.005) }
    for (const u of [-0.28, 0.28]) for (const v of [-0.16, 0.16]) lathe(S, M.rubber, [[0.001, -0.02], [0.055, -0.02], [0.055, 0.02], [0.001, 0.02]], [u, 0.06, v], 'x', 20)
    S.block(M.black, -0.12, 1.02, 0.02, 0.3, 0.05, 0.2, 0.012); S.rod(M.chrome, [0.12, 1.0, -0.1], [0.3, 1.0, 0.12], 0.011)
  }

  // ── East wall: tyres, shelves, compressor, welder ──
  {
    const [S] = local('east', X, 0, -1.7, -PI / 2)
    for (const x of [-1.75, 0, 1.75]) for (const z of [0.08, 0.62]) S.block(M.blue, x, 1.3, z, 0.05, 2.6, 0.05, 0.005)
    for (const y of [0.42, 1.24, 2.06]) for (const z of [0.18, 0.56]) S.block(M.orange, 0, y, z, 3.5, 0.07, 0.04, 0.004)
    for (const [j, y] of [0.77, 1.59, 2.41].entries()) for (let i = 0; i < 14; i++) if ((i * 7 + j * 5) % 11) lathe(S, M.rubber, tyre, [-1.6 + i * 0.247, y, 0.37], 'x', 40)
    // Rims on the wall
    for (const [k, y] of [[2.2, 1.95], [2.2, 1.35], [2.75, 1.95], [2.75, 1.35]]) {
      const c = [k, y, 0.13]
      for (const [r, q, m] of [[0.215, 0.012, M.chrome], [0.19, 0.02, M.galv]]) S.add(new T.TorusGeometry(r, q, 10, 44).translate(...c), m)
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + k; for (const o of [-0.13, 0.13]) S.rod(k > 2.5 ? M.dark : M.alu, c, [c[0] + 0.2 * cos(a + o), c[1] + 0.2 * sin(a + o), c[2]], 0.016, 0.011, 6) }
      S.place(M.dark, new T.CircleGeometry(0.035, 20), [c[0], c[1], c[2] + 0.02], [0, 0, 1])
    }
    // Compressor
    const cz = 0.45
    lathe(S, M.blue, [[0.001, -0.62], [0.13, -0.6], [0.2, -0.53], [0.215, -0.45], [0.215, 0.45], [0.2, 0.53], [0.13, 0.6], [0.001, 0.62]], [3.6, 0.38, cz], 'x'); S.block(M.dark, 3.6, 0.62, cz, 0.8, 0.03, 0.3, 0.006)
    S.block(M.cast, 3.4, 0.78, cz, 0.24, 0.26, 0.2, 0.02); for (let i = 0; i < 7; i++) S.block(M.cast, 3.4, 0.74 + i * 0.032, cz, 0.28, 0.01, 0.24, 0.002)
    lathe(S, M.dark, [[0.001, -0.15], [0.1, -0.15], [0.1, 0.15], [0.001, 0.15]], [3.85, 0.76, cz], 'x'); S.add(new T.TorusGeometry(0.15, 0.014, 8, 34).translate(3.62, 0.8, cz + 0.17), M.dark); for (const x of [3.2, 4.0]) lathe(S, M.rubber, [[0.001, -0.03], [0.085, -0.03], [0.085, 0.03], [0.001, 0.03]], [x, 0.085, cz + 0.2], 'z', 24)
    S.place(M.white, new T.CircleGeometry(0.035, 20), [3.3, 0.68, cz + 0.17], [0, 0.2, 1]); S.tube(M.orange, [[4.1, 0.6, 0.3], [4.4, 0.2, 0.5], [4.2, 0.03, 0.9], [3.5, 0.02, 1.1], [3.1, 0.02, 0.9]], 0.009, { n: 60 })
  }
  {
    // Welder on its trolley with the gas bottle
    const [S] = local('east', X - 0.55, 0, 3.7, -PI / 2 + 0.15)
    S.block(M.orange, 0, 0.55, 0, 0.36, 0.44, 0.62, 0.02); S.block(M.black, 0, 0.55, 0.312, 0.33, 0.4, 0.014, 0.01); for (const [x, y, r] of [[-0.09, 0.66, 0.03], [0.09, 0.66, 0.03], [0, 0.48, 0.022]]) lathe(S, M.alu, [[0.001, 0], [r, 0], [r * 0.9, 0.02], [0.001, 0.022]], [x, y, 0.32], 'z', 18)
    S.block(M.dark, 0, 0.29, -0.12, 0.42, 0.04, 0.95, 0.01); lathe(S, M.dark, [[0.001, 0], [0.1, 0], [0.104, 0.03], [0.104, 0.98], [0.07, 1.1], [0.03, 1.14], [0.03, 1.22], [0.001, 1.22]], [0, 0.31, -0.45]); lathe(S, M.green, [[0.105, 0.94], [0.105, 0.98], [0.071, 1.1], [0.031, 1.14]], [0, 0.312, -0.45])
    for (const s of [-1, 1]) lathe(S, M.rubber, [[0.001, -0.03], [0.13, -0.03], [0.13, 0.03], [0.001, 0.03]], [s * 0.24, 0.14, -0.45], 'x', 24)
    S.tube(M.black, [[0, 0.47, 0.34], [0.1, 0.2, 0.6], [0.25, 0.05, 0.7], [0.45, 0.03, 0.5], [0.4, 0.35, 0.2], [0.2, 0.8, 0.1]], 0.013, { n: 60 })
    lathe(S, M.dark, [[0.13, 0], [0.135, 0.1], [0.1, 0.2], [0.001, 0.24]], [0, 0.78, 0.02])
  }

  // ── South wall: engine stand, lift, shelves of parts ──
  {
    const [S] = local('south', 0, 0, Z)
    // Two-post lift folded against the back bay
    for (const x of [-4.9, -2.1]) {
      S.block(M.blue, x, 1.55, -1.1, 0.24, 3.1, 0.3, 0.012); S.block(M.dark, x, 0.02, -1.1, 0.5, 0.03, 0.6, 0.006); S.block(M.dark, x + (x < -3 ? 0.14 : -0.14), 0.62, -1.1, 0.08, 0.6, 0.22, 0.01)
      for (const a of [-0.5, 0.45]) { const s = x < -3 ? 1 : -1, e = [x + s * (0.2 + 0.78 * cos(a)), 0.33, -1.1 + 0.8 * sin(a)]; S.rod(M.blue, [x + s * 0.17, 0.35, -1.1], e, 0.045, 0.036, 4); lathe(S, M.rubber, [[0.001, 0], [0.06, 0], [0.06, 0.04], [0.001, 0.045]], [e[0], 0.36, e[2]]) }
    }
    S.block(M.blue, -3.5, 3.12, -1.1, 3.05, 0.14, 0.2, 0.01)
    // Straight six on an engine stand
    const e = [2.0, 0.95, -1.15]
    for (const s of [-1, 1]) S.rod(M.red, [e[0] + 0.62, 0.07, e[2] + s * 0.36], [e[0] - 0.55, 0.07, e[2] + s * 0.25], 0.03, 0.03, 4)
    S.block(M.red, e[0] + 0.62, 0.5, e[2], 0.09, 0.9, 0.09, 0.008); S.rod(M.red, [e[0] + 0.62, 0.95, e[2]], [e[0] + 0.42, 0.95, e[2]], 0.05)
    for (const [x, z] of [[0.62, -0.36], [0.62, 0.36], [-0.55, -0.25], [-0.55, 0.25]]) lathe(S, M.rubber, [[0.001, -0.02], [0.05, -0.02], [0.05, 0.02], [0.001, 0.02]], [e[0] + x, 0.05, e[2] + z], 'x', 18)
    S.block(M.cast, e[0], e[1], e[2], 0.78, 0.32, 0.3, 0.025); S.block(M.alu, e[0], e[1] + 0.23, e[2], 0.76, 0.13, 0.26, 0.02); S.block(M.dark, e[0], e[1] + 0.325, e[2], 0.74, 0.07, 0.2, 0.03); S.block(M.dark, e[0], e[1] - 0.24, e[2], 0.62, 0.17, 0.22, 0.04)
    for (let i = 0; i < 6; i++) { const x = e[0] - 0.31 + i * 0.124; S.tube(M.alu, [[x, e[1] + 0.22, e[2] - 0.12], [x, e[1] + 0.27, e[2] - 0.25], [x, e[1] + 0.12, e[2] - 0.34]], 0.024); S.tube(M.copper, [[x, e[1] + 0.2, e[2] + 0.12], [x, e[1] + 0.14, e[2] + 0.22], [x, e[1] - 0.04, e[2] + 0.24]], 0.02); S.block(M.black, x, e[1] + 0.37, e[2], 0.035, 0.03, 0.05, 0.008) }
    S.rod(M.alu, [e[0] - 0.36, e[1] + 0.12, e[2] - 0.35], [e[0] + 0.36, e[1] + 0.12, e[2] - 0.35], 0.045)
    for (const [y, r, z] of [[-0.12, 0.09, 0], [0.09, 0.055, -0.12], [0.1, 0.05, 0.13], [0.24, 0.06, 0]]) lathe(S, M.steel, [[0.001, -0.02], [r, -0.02], [r * 0.9, 0], [r, 0.02], [0.001, 0.02]], [e[0] - 0.42, e[1] + y, e[2] + z], 'x', 30)
    // Gearbox and differential on the floor
    lathe(S, M.alu, [[0.001, -0.4], [0.05, -0.4], [0.06, -0.2], [0.1, -0.18], [0.12, 0.1], [0.19, 0.28], [0.2, 0.3], [0.001, 0.3]], [3.3, 0.21, -0.9], 'x'); S.block(M.cast, 4.05, 0.17, -0.8, 0.3, 0.3, 0.26, 0.07); S.rod(M.steel, [3.8, 0.18, -0.8], [4.3, 0.18, -0.8], 0.045)
    // Steel shelving with canisters
    for (const x of [3.3, 5.3]) for (const z of [-0.08, -0.5]) S.block(M.galv, x, 1.1, z, 0.04, 2.2, 0.04, 0.003)
    for (const y of [0.45, 1.05, 1.65, 2.2]) S.block(M.galv, 4.3, y, -0.29, 2.04, 0.025, 0.46, 0.003)
    let k = 0
    for (const y of [0.4625, 1.0625, 1.6625]) for (let x = 3.45; x < 5.2; x += 0.26 + 0.05 * (k % 3)) {
      const m = [M.black, M.red, M.card, M.yellow, M.blue, M.green, M.white, M.card][(k * 5 + 3) % 8], kind = k++ % 3
      if (kind === 0) { S.block(m, x, y + 0.15, -0.28, 0.18, 0.3, 0.26, 0.03); S.rod(M.black, [x, y + 0.29, -0.22], [x, y + 0.34, -0.2], 0.022) } else if (kind === 1) lathe(S, m, [[0.001, 0], [0.085, 0], [0.085, 0.24], [0.078, 0.25], [0.001, 0.25]], [x, y, -0.28]); else S.block(m, x, y + 0.1, -0.28, 0.22, 0.2, 0.32, 0.006)
    }
    // Oil drums, tyre stacks
    for (const [x, z, m] of [[5.7, -1.4, M.blue], [5.75, -2.05, M.dark]]) lathe(S, m, [[0.001, 0], [0.28, 0], [0.285, 0.01], [0.28, 0.28], [0.29, 0.29], [0.28, 0.3], [0.28, 0.57], [0.29, 0.58], [0.28, 0.59], [0.285, 0.87], [0.27, 0.88], [0.265, 0.86], [0.001, 0.86]], [x, 0, z], 'y', 40)
    for (const [x, z, n] of [[-5.6, -0.5, 5], [-5.75, -1.25, 4]]) for (let i = 0; i < n; i++) lathe(S, M.rubber, tyre, [x + 0.03 * sin(i * 9), 0.115 + i * 0.226, z + 0.03 * cos(i * 7)], 'y', 40)
  }
  // Trolley jack and stands, in plain view beside the bay
  {
    const [S] = local('west', -3.55, 0, 3.6, 0.5)
    for (const s of [-1, 1]) S.block(M.red, s * 0.11, 0.1, 0, 0.02, 0.1, 0.7, 0.008); S.rod(M.red, [0, 0.12, 0.1], [0, 0.2, -0.25], 0.03, 0.022); lathe(S, M.dark, [[0.001, 0], [0.05, 0], [0.055, 0.03], [0.001, 0.03]], [0, 0.2, -0.27]); S.rod(M.chrome, [0, 0.15, 0.3], [0, 0.95, 0.75], 0.014)
    for (const s of [-1, 1]) for (const z of [-0.3, 0.32]) lathe(S, M.dark, [[0.001, -0.02], [0.05, -0.02], [0.05, 0.02], [0.001, 0.02]], [s * 0.14, 0.05, z], 'x', 20)
    const [Q] = local('east', 3.5, 0, -4.2)
    for (const o of [0, 0.4]) { for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + 0.7; Q.rod(M.yellow, [o + 0.13 * cos(a), 0.01, 0.13 * sin(a)], [o + 0.03 * cos(a), 0.3, 0.03 * sin(a)], 0.012, 0.012, 5) } Q.rod(M.steel, [o, 0.2, 0], [o, 0.42, 0], 0.017); Q.block(M.steel, o, 0.43, 0, 0.1, 0.025, 0.04, 0.006) }
  }
  for (const g of Object.values(zones)) {
    // One mesh per material: gather the parts of every bench and rack first.
    for (const child of [...g.children]) if (child.isGroup) { child.updateMatrix(); for (const o of [...child.children]) { o.updateMatrix(); o.geometry.applyMatrix4(o.matrix).applyMatrix4(child.matrix); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); g.add(o) } g.remove(child) }
    batch(g)
    g.traverse((o) => { if (o.isMesh) { o.castShadow = g !== zones.top && !o.material.emissiveIntensity || g !== zones.top; o.receiveShadow = true } })
  }

  // ── Light ──
  const lights = new T.Group(); root.add(lights)
  lights.add(new T.HemisphereLight(0xdfe8f2, 0x4d443a, 0.3))
  const spots = []
  for (const [x, z, p, shadow] of [[-2.15, -2.2, 27, 1], [2.15, -2.2, 22, 0], [-2.15, 2.4, 20, 0], [2.15, 2.4, 25, 1]]) {
    const l = new T.SpotLight(0xe9f1ff, p, 13, 1.32, 1, 1.7)
    l.position.set(x, 3.3, z); l.target.position.set(x * 0.7, 0, z * 0.8); lights.add(l, l.target)
    if (shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = 0.4; l.shadow.camera.far = 11; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; l.shadow.radius = 5 }
    spots.push(l)
  }
  const bench = new T.PointLight(0xffc98a, 7, 5, 1.9); bench.position.set(-X + 0.75, 1.5, -0.4); lights.add(bench)
  const door = new T.SpotLight(0xbcd4f0, 14, 9, 1.1, 1, 1.6); door.position.set(0, 1.9, -Z + 0.4); door.target.position.set(0, 0, -2.5); lights.add(door, door.target)
  // Dust hanging in the light
  const dust = new T.BufferGeometry(), pos = []
  for (let i = 0; i < 260; i++) { const a = (i * 0.618034) % 1, b = (i * 0.754877) % 1, c = (i * 0.569840) % 1; pos.push((a - 0.5) * 9, 0.4 + b * 2.9, (c - 0.5) * 11) }
  dust.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const motes = new T.Points(dust, new T.PointsMaterial({ color: 0xcfd9e6, size: 0.007, transparent: true, opacity: 0.32, depthWrite: false })); root.add(motes)
  return {
    root, mirror, floor, spots,
    // Hide whatever stands between the camera and the car.
    look(cam) {
      const p = cam.position, m = 1.25
      zones.west.visible = p.x > -X + m; zones.east.visible = p.x < X - m; zones.north.visible = p.z > -Z + 0.5; zones.south.visible = p.z < Z - 1.9; zones.top.visible = p.y < 3.25
    },
    all() { for (const g of Object.values(zones)) g.visible = true },
  }
}
