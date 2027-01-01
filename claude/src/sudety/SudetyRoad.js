import * as T from '../../three.js'

// The driving surface keeps its geometry: flat, 9.2 m wide, following center(s).
// Only what lies outside the banks gets relief, and it is purely visual.
const { abs, max, min, sin, floor } = Math
const hash = (x, y) => { const n = sin(x * 127.1 + y * 311.7) * 43758.5453; return n - floor(n) }
export function noise(x, y = 0) {
  const i = floor(x), j = floor(y); let u = x - i, v = y - j
  u *= u * (3 - 2 * u); v *= v * (3 - 2 * v)
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}
const smooth = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }

// Positive: the slope climbs on the right-hand side and falls away on the left.
export const tilt = (s) => max(-1, min(1, 0.85 * sin(s / 170 + 0.9) + 0.45 * sin(s / 61 + 2)))

// Visual height of the ground, u metres to the right of the centre line.
export function ground(s, u) {
  const a = abs(u)
  if (a <= 4.5) return 0
  const g = u < 0 ? -3 : 5
  const bank = 0.34 + 0.38 * noise(s * 0.085, g) + 0.2 * noise(s * 0.62, g + 1) + 0.13 * noise(s * 1.9, a * 2.4)
  const rise = smooth(4.5, 5.45, a), fall = smooth(5.5, 7.2, a)
  let y = bank * rise * (1 - 0.6 * fall)
  const d = max(0, a - 6.6)
  if (d) {
    const k = tilt(s) * (u < 0 ? -1 : 1), run = (d * d) / (d + 7)
    y += k > 0 ? k * run * 0.46 : k * run * 0.5
    y += (noise(s * 0.14 + 40, u * 0.14) - 0.4) * min(1.5, d * 0.14) + (noise(s * 0.045, u * 0.045 + 9) - 0.5) * min(9, d * 0.16)
    y += 0.12 * noise(s * 0.8, u * 0.8) * min(1, d)
  }
  return y
}

const across = [0, 1.15, 2.3, 3.4, 4.1, 4.5, 4.7, 4.9, 5.1, 5.3, 5.5, 5.75, 6.05, 6.4, 6.9, 7.5, 8.4, 9.6, 11.2, 13.4, 16.4, 20.5, 26, 33.5, 44, 60, 84, 118]
const U = [...across.slice(1).reverse().map((x) => -x), ...across]

export function terrain(n, center, step) {
  const rows = Math.round(40 / step), w = U.length, H = []
  for (let r = -1; r <= rows + 1; r++) for (const u of U) H.push(ground(n * 40 + r * step, u))
  const count = (rows + 1) * w, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), ru = new Float32Array(count * 2)
  const index = new Uint16Array(rows * (w - 1) * 6)
  let k = 0
  for (let r = 0; r <= rows; r++) {
    const s = n * 40 + r * step, c = center(s), slope = (center(s + 0.5) - center(s - 0.5))
    for (let j = 0; j < w; j++) {
      const i = r * w + j, h = (r + 1) * w + j, a = max(0, j - 1), b = min(w - 1, j + 1)
      const hu = (H[h - j + b] - H[h - j + a]) / (U[b] - U[a]), hs = (H[h + w] - H[h - w]) / (2 * step)
      pos[i * 3] = c + U[j]; pos[i * 3 + 1] = H[h]; pos[i * 3 + 2] = -s
      const x = -hu, z = hs - slope * hu, l = 1 / Math.hypot(x, 1, z)
      nor[i * 3] = x * l; nor[i * 3 + 1] = l; nor[i * 3 + 2] = z * l
      ru[i * 2] = U[j]; ru[i * 2 + 1] = s
      if (r < rows && j < w - 1) { index.set([i, i + 1, i + w, i + 1, i + w + 1, i + w], k); k += 6 }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3))
  geo.setAttribute('ru', new T.BufferAttribute(ru, 2))
  geo.setIndex(new T.BufferAttribute(index, 1))
  return geo
}

const surface = `
{
 float u=vRU.x,s=vRU.y,a=abs(u),dist=length(vViewPosition);
 vec2 p=sW.xz;
 vec4 t1=texture2D(uSnowTex,p*.115),t2=texture2D(uSnowTex,p*.47+.37),t3=texture2D(uSnowTex,p*1.9+.11);
 float fine=1.-smoothstep(14.,55.,dist),close=1.-smoothstep(4.,17.,dist);
 float edge=a+(t1.b-.5)*1.1+(t2.b-.5)*.35;
 float road=1.-smoothstep(4.05,4.6,edge);
 vec2 g=(t1.xy-.5)*.5+(t2.xy-.5)*.75*fine+(t3.xy-.5)*.55*close;
 vec3 alb=vec3(.79,.83,.89)*(.86+.24*t1.b);
 float rough=.9;
 if(road>.003){
  // Four wheel tracks worn by earlier traffic. They wander, fade and refill.
  float side=u<0.?-1.:1.,w1=(sNoise(vec2(s*.055,side*3.))-.5)*.62,w2=(sNoise(vec2(s*.041,side*7.+2.))-.5)*.7;
  float r1=a-1.28-w1,r2=a-2.95-w2;
  float d1=min(abs(r1),abs(r2)),near=abs(r1)<abs(r2)?r1:r2;
  float rut=1.-smoothstep(.13,.37,d1+(t2.b-.5)*.13);
  float use=smoothstep(.12,.55,sNoise(vec2(s*.021+side*4.,a>2.1?1.:0.)));
  rut*=use;
  // The groove wall faces its centre; loose snow is thrown up beside it.
  float wall=smoothstep(.1,.24,d1)*smoothstep(.45,.27,d1)*use;
  g.x+=sign(near)*wall*.75*fine;
  float wear=sNoise(vec2(u*.55+11.,s*.043))*.62+sNoise(vec2(u*1.7,s*.19))*.3+(t1.b-.5)*.55;
  float bare=smoothstep(.62-.0*uWet,.76,wear+rut*.24-.1)*(.28+.72*rut)*(1.-uFresh*.55);
  bare=max(bare,uWet*smoothstep(.35,.6,wear+rut*.3));
  float ice=clamp(rut*smoothstep(.28,.62,sNoise(vec2(u*.8,s*.071+30.))+.16*(t2.b-.5))+smoothstep(.66,.8,sNoise(p*.13+70.))*.75,0.,1.)*(1.-bare);
  // Tread blocks pressed into the packed snow of the tracks.
  float tread=0.;
  if(close>0.&&rut>.05){
   float q=fract(near*9.5+.5)-.5;
   tread=smoothstep(.2,.42,abs(fract((s+abs(q)*.055)/.052)-.5)*2.)*smoothstep(.06,.14,abs(q))*close*rut*(1.-ice)*(1.-bare);
   g.y+=(tread-.5*rut*close*(1.-ice)*(1.-bare))*.42;
  }
  float packed=sNoise(p*1.3)*.5+sNoise(p*.31)*.5;
  vec3 snow=mix(vec3(.72,.76,.82),vec3(.55,.59,.65),packed*.6+rut*.4)*(.8+.34*t2.b)*(1.-.14*tread);
  // Grit spread by the ploughs and dirty melt along the tracks.
  float dirt=smoothstep(.5,.9,sNoise(p*.6+20.)+rut*.25)*.32;
  snow*=mix(vec3(1.),vec3(.74,.68,.6),dirt);
  vec4 as=texture2D(uGritTex,p*.42);
  vec3 tar=vec3(.034,.036,.041)*(.55+1.1*as.b);
  // A worn centre line shows through wherever the asphalt does.
  tar=mix(tar,vec3(.5,.5,.46)*(.6+.5*as.b),(1.-smoothstep(.055,.075,a))*step(fract(s/12.),.34)*.8);
  tar=mix(tar,snow,smoothstep(.45,.85,t2.b+t3.b*.4-.22)*.55*(1.-uWet));
  alb=mix(alb,snow,road);
  alb=mix(alb,vec3(.27,.33,.4)*(.72+.45*t1.b),ice*road*.78);
  alb=mix(alb,tar,bare*road);
  rough=mix(rough,.8,road);
  rough=mix(rough,.13+.24*t2.b,ice*road*.88);
  rough=mix(rough,mix(.62-.3*as.b*.4,.12,uWet*smoothstep(.62,.35,as.b)),bare*road);
  g=mix(g,(t1.xy-.5)*.09+(t2.xy-.5)*.07,ice*road*.86);
  g=mix(g,(as.xy-.5)*.8*close,bare*road);
  // Finish line of the 1 km stage, laid over the snow.
  if(s>1000.&&s<1001.&&a<4.6)alb=mix(alb,vec3(mod(floor(s*2.)+floor(u*1.74+40.),2.)>.5?.92:.02),.93);
 }
 // Plough spoil: dirty, broken blocks close to the road, clean snow above.
 float spoil=(1.-road)*(1.-smoothstep(5.2,6.6,edge));
 g*=1.+spoil*1.5;
 alb*=mix(vec3(1.),vec3(.78,.74,.69),spoil*smoothstep(.45,.75,t2.b*.6+sNoise(p*1.9)*.5)*.75);
 // Without snow: worn mountain asphalt with painted lines, gravel shoulders
 // and last year's grass.
 if(uBare>.5){
  vec4 as=texture2D(uGritTex,p*.42),af=texture2D(uGritTex,p*1.37+.3);
  road=1.-smoothstep(4.3,4.5,a+(t2.b-.5)*.22+(sNoise(p*1.1)-.5)*.16);
  float blot=sNoise(p*.16)*.6+sNoise(p*.9+9.)*.4;
  float lane=exp(-pow((a-1.28)/.34,2.))+exp(-pow((a-2.95)/.34,2.));
  vec3 tar=vec3(.088,.089,.093)*(.58+.42*as.b+.4*af.b*fine)*(.78+.42*blot)*(1.-.17*lane);
  // Repaired strips and sealed cracks.
  float old=step(.72,sHash(floor(vec2(u/2.3+40.,s/9.))))*step(abs(fract(s/9.)-.5),.38);
  tar*=1.-.3*old;
  float crack=abs(sNoise(p*.55+sNoise(p*2.1)*.5)-.5);
  tar*=1.-.55*(1.-smoothstep(.003,.014,crack))*fine;
  float chip=.45+.55*smoothstep(.3,.62,as.b*.5+blot*.6);
  float line=(1.-smoothstep(.055,.07,a))*step(fract(s/12.),.5)+(1.-smoothstep(.05,.065,abs(a-4.02)));
  tar=mix(tar,vec3(.6,.6,.57),min(1.,line)*chip);
  float stones=1.-smoothstep(4.55,5.05,a+(t1.b-.5)*.9);
  float grass=smoothstep(.32,.62,sNoise(p*.45)*.6+sNoise(p*2.3)*.4);
  vec3 soil=mix(vec3(.15,.115,.07),mix(vec3(.075,.1,.035),vec3(.17,.15,.065),sNoise(p*.21+5.)),grass)*(.5+.75*t1.b+.5*(t3.b-.5)*fine)*(.75+.5*sNoise(p*11.)*fine+.25*(1.-fine));
  soil=mix(soil,vec3(.045,.055,.025)*(.6+.8*t2.b),smoothstep(9.,16.,a)*.6);
  soil=mix(soil,vec3(.2,.19,.175)*(.45+1.1*af.b),stones);
  alb=mix(soil,tar,road);
  rough=mix(.96,.74-.16*lane*as.b,road);
  g=mix((t1.xy-.5)*.5+(t2.xy-.5)*.9*fine,(as.xy-.5)*.75*close,road);
  if(s>1000.&&s<1001.&&a<4.3)alb=mix(alb,vec3(mod(floor(s*2.)+floor(u*1.74+40.),2.)>.5?.8:.02),.9);
 }
 // The road runs through a shaded cutting: contact darkening under the car.
 vec2 k=p-uCar.xy;vec2 l=vec2(k.x*uCar.w+k.y*uCar.z,-k.x*uCar.z+k.y*uCar.w);
 vec2 q=max(abs(l)-vec2(.62,1.75),0.);
 float under=exp(-dot(q,q)*9.)*uCarOn;
 alb*=1.-.86*under;
 g*=uRelief;
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 vec2 along=normalize(vec2(vSlope,-1.));
 vec3 bump=vec3(g.x,0.,g.y);
 if(road>.5)bump=vec3(g.x,0.,0.)-g.y*vec3(along.x,0.,along.y);
 wn=normalize(wn+bump);
 normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
 diffuseColor.rgb=alb;
 roughnessFactor=rough;
 metalnessFactor=0.;
 // Crystal facets: a few texels answer each exact view angle.
 vec3 ev=normalize(vViewPosition);
 vec4 spark=texture2D(uSnowTex,p*2.7);
 sGlint=step(.991,fract(spark.a*7.31+dot(ev,vec3(3.1,5.7,2.3))*2.2))*close*(1.-smoothstep(.5,.2,rough))*.05*uSparkle*(1.-under)*(1.-uBare);
}
`

export function roadMaterial(lighting, tiles) {
  const own = {
    uSnowTex: { value: tiles.snow.texture }, uGritTex: { value: tiles.grit.texture },
    uCar: { value: new T.Vector4(0, 0, 0, 1) }, uCarOn: { value: 1 }, uRelief: { value: 1 }, uSparkle: { value: 1 }, uFresh: { value: 1 }, uWet: { value: 0 },
  }
  const material = lighting.dress(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), {
    key: 'road', wrap: 0.3, glint: true, uniforms: own,
    vertexHead: 'attribute vec2 ru;varying vec2 vRU;varying float vSlope;\nfloat sC(float s){return 14.*sin(s/45.)+21.*sin(s/73.)+5.*sin(s/26.);}',
    vertex: 'vRU=ru;vSlope=sC(ru.y+.5)-sC(ru.y-.5);',
    head: 'varying vec2 vRU;varying float vSlope;uniform sampler2D uSnowTex,uGritTex;uniform vec4 uCar;uniform float uCarOn,uRelief,uSparkle,uFresh,uWet;\n',
    surface,
  })
  material.userData.own = own
  return material
}
