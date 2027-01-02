import * as T from './three.js'
import { garage } from './coupe.js'
import { EnvironmentMaps } from './src/visual/EnvironmentMaps.js'
import { TyreSmoke } from './src/aspal/TyreSmoke.js'
import { LightingPipeline } from './src/visual/LightingPipeline.js'
import { PostFXPipeline } from './src/visual/PostFXPipeline.js'
import { bakeTiles } from './src/sudety/SudetyTextures.js'
import { groundShader } from './src/aspal/Ground.js'
import { palette } from './src/aspal/Dress.js'
import {fitting, isDark, isDry, isWet} from './src/physics/Conditions.js'
import {Bolt} from './src/visual/Thunder.js'
import { weather as finish } from './src/vehicles/Finish.js'
function makeFlow(){
 const data=new Uint8Array(64*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const u=x*Math.PI/32,v=y*Math.PI/32
  data.set([128+110*Math.cos(v)*Math.sin(u),110-103*Math.cos(u)*Math.sin(v),0,255],4*(x+y*64))
 }
 const tex=new T.DataTexture(data,64,64)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
function normals() {
  let N = 256,
    data = new Uint8Array(N * N * 4),
    h = new Float32Array(N * N)
  for (let i = 0; i < h.length; i++) h[i] = Math.sin(i * 432.548 + Math.cos(i * 17) * 55)
  const f = (x, y) => h[(x & 255) + 256 * (y & 255)]
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let n = new T.Vector3(
        (f(x - 1, y) - f(x + 1, y)) * 0.36,
        (f(x, y - 1) - f(x, y + 1)) * 0.36,
        1,
      ).normalize()
      data.set([128 + n.x * 127, 128 + n.y * 127, 128 + n.z * 127, 128 + 126 * f(x, y)], 4 * (x + y * N))
    }
  let map = new T.DataTexture(data, N, N)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const vertexShader = `
attribute vec2 lane;
varying vec2 way;
varying vec3 col,w;
uniform float modern,clockNG;
uniform sampler2D norm;
uniform float fx[18],concrete;
void main(){
 w=position;way=lane;
 if(modern*fx[14]>.5 && (abs(position.y-.006)<.0001 || abs(position.y-.49)<.0001)){
  // Height field sampled in world space, separate from the driving surface.
  float h=texture2D(norm,position.xz*.011).a*2.-1.;
  if(concrete>.5 && abs(position.y-.006)<.0001)w.y+=.0025*h;
  if(concrete<.5 && abs(position.y-.49)<.0001)w.y+=.125*h;
 }col=color;
 // The ground follows the camera while grain remains fixed in world coordinates.
 if(position.y<-.024)w.xz+=floor(cameraPosition.xz/50.)*50.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
}
`
const fragmentShader = `
varying vec3 col,w;
uniform float modern,clockNG;
uniform vec3 sunDir,direct,fill,haze;
uniform float texel,visibility;
uniform float lampL,lampR;
uniform float fx[18],beam,concrete;
uniform vec3 origin,front,patrolPos,beacon;
uniform float wet,lightOn,bare;
uniform mat4 sunVP;
uniform sampler2D flowMap,norm,mirror,shadowTex;
uniform vec2 size;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
${groundShader}
float shade(vec3 pos,float radius){
 vec3 d=(sunVP*vec4(pos,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(d.xy-.5),vec2(.495))))return 1.;
 // Account for the depth slope across the PCF footprint at grazing angles.
 float bias=max(.0019,1.9*radius*64./(159.*max(.2,sunDir.y)));
 if(modern>.5 && distance(cameraPosition,pos)<42.){
  float blockers=0.,sum=0.;
  for(int j=0;j<8;j++){
   float a=float(j)*2.39996;
   vec2 offset=vec2(cos(a),sin(a))*radius*2.6;
   float z=texture2DLodEXT(shadowTex,d.xy+offset,0.).r;
   if(z<d.z-bias*1.45){sum+=z;blockers+=1.;}
  }
  if(blockers>0.)radius*=clamp((d.z-sum/blockers)*159.*.032/(64.*radius),.75,3.8);
  bias=max(.0014,1.35*radius*64./(159.*max(.2,sunDir.y)));
 }
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(d.z-bias,texture2DLodEXT(shadowTex,d.xy+vec2(float(i),float(j))*radius,0.).r);
 return mix(s/9.,1.,smoothstep(.41,.49,max(abs(d.x-.5),abs(d.y-.5))));
}
float cone(vec3 p){
 float s=dot(p,front);
 float side=dot(p,vec3(-front.z,0.,front.x));float x=abs(side);
 float r=length(vec2(x-.65,p.y-.65+s*.028));
 return mix(lampL,lampR,smoothstep(-.5,.5,side))*smoothstep(.5,2.,s)*(1.-smoothstep(.38,1.,r/(.69+s*.31)))*(1.-smoothstep(6.,43.+beam*55.,s));
}
void main(){
 bool road=w.y<.012&&w.y>=-.009;
 bool rich=concrete*modern>.5;
 bool asphalt=road&&(rich||concrete>.5&&col.r>.30&&col.r<.60);
 float night=1.-smoothstep(.10,.19,fill.g);
 // Compiled into the reflection pass only: a discard here would switch off
 // early depth rejection for the whole main pass.
#ifdef MIRROR
 if(w.y<.012)discard;
#endif
 vec3 ray=w-cameraPosition,P=w-origin;
 float d=length(ray);ray/=max(.001,d);
 vec3 N=normalize(cross(dFdx(w),dFdy(w)));
 if(dot(N,ray)>0.)N=-N;
 vec4 aggregate=texture2D(norm,w.xz*.28);
 vec3 color=haze;
 // Past the visibility limit the haze covers the surface completely.
 bool open=rich&&visibility>150.;
 float sight=visibility*(open?1.35:1.);
 if(d<sight){
 float patches=noise(w.xz*.78)+.37*noise(w.xz*4.2);
 float ice=road?smoothstep(.33,1.,patches)*.68+.21:0.;
 float snow=(1.-concrete)*smoothstep(.25,.72,col.b);
 float thaw=bare*(1.-concrete);snow*=1.-thaw;ice*=1.-thaw;
 vec3 nm=aggregate.xyz*2.-1.;
 Soil ground;
 vec3 wall=col;
 if(rich){
  if(w.y<.012){ground=soil(w,col,d,night);N=normalize(vec3(0.,1.,0.)+ground.n*(1.-smoothstep(18.,70.,d)));}
  else wall=facade(w,col,N,d);
 }else N=normalize(N+fx[1]*vec3(nm.x,0.,nm.y)*(asphalt?(.095-.065*wet):snow*(.41-.25*ice)));
 vec3 sun=sunDir;
 // Only sunlit faces, the road highlight and snow scattering read the shadow.
 float shadow=1.;
 if(fx[5]>.5&&(road||dot(N,sun)>0.||(fx[7]>.5&&snow>.1)))shadow=shade(w,texel*1.25);
 float light=cone(P)*lightOn;
 float grain=(patches-.7)*.23+(aggregate.a-.5)*.18;
 vec3 base=col*(1.+grain*fx[0]*snow);
 if(thaw>.5&&col.r<=1.){
  // Everything pale and bluish was snow: asphalt, old grass and green boughs now.
  float white=smoothstep(.12,.34,min(col.r,col.g))*smoothstep(.86,1.,col.b/max(col.r,.001));
  vec3 under=road?vec3(.125,.127,.132)*(.8+.5*aggregate.a):w.y>.62?vec3(.085,.15,.075):mix(vec3(.2,.165,.09),vec3(.13,.16,.06),patches*.7);
  base=mix(base,under*(1.+grain),road?1.:white);
 }
 // Aggregate, weathered binder and low spots in the same world coordinates on every track piece.
 float pool=0.;
 if(rich){
  base=w.y<.012?ground.c:wall;
  pool=w.y<.012?ground.pool:0.;
  if(pool>.02&&fx[17]>.5&&d<45.){
   // Rain rings: every cell keeps its own rhythm
   vec2 q=w.xz*3.1,i=floor(q),r=vec2(0.);
   float t=fract(clockNG*1.35+hash(i)),e=length(fract(q)-.5-.24*(vec2(hash(i+3.),hash(i+8.))-.5));
   r=(fract(q)-.5)/max(e,.02)*sin((e-t*.55)*46.)*(1.-smoothstep(.0,.07,abs(e-t*.55)))*(1.-t);
   N=normalize(N+vec3(r.x,0.,r.y)*.16*pool*(1.-d/45.));
  }
 }else if(asphalt){
   float wear=noise(w.xz*.16)+.28*(patches-.68);
   pool=smoothstep(.56,.78,wear)*wet;
   if(modern>.5){
    float closeUp=1.-smoothstep(8.,40.,d);
    if(fx[0]>.5){
     if(closeUp>0.){
     float chips=noise(w.xz*36.);
     float seam=abs(noise(w.xz*1.35+noise(w.xz*9.)*.14)-.48);
     float crack=(1.-smoothstep(.002,.021,seam))*smoothstep(.54,.77,wear);
     base*=1.+closeUp*((chips-.5)*.24-.41*crack);
     }
     base*=mix(vec3(.94,.96,1.),vec3(1.05,1.,.92),wear);
    }
    if(fx[17]*wet>.5){
     vec2 flow=texture2D(flowMap,w.xz*.036).rg*2.-1.;
     float phase=fract(clockNG*.38);
     vec2 p=w.xz*.42;
     vec2 a=texture2D(norm,p-flow*phase*.13).xy;
     vec2 b=texture2D(norm,p-flow*fract(phase+.5)*.13).xy;
     vec2 wave=mix(a,b,abs(phase*2.-1.))-.5;
     N=normalize(N+vec3(wave.x,0.,wave.y)*pool*.21*closeUp);
    }
   }
   float mottling=(wear-.5)*.32+(patches-.68)*.22+(aggregate.a-.5)*.5;
   base*=mix(.32,.54,night)*(1.+fx[0]*mottling)*(1.-wet*.26-pool*.21);
 }
 if(concrete>.5&&w.y<-.015){
   if(!rich)base*=.74+fx[0]*((patches-.7)*.38+(aggregate.a-.5)*.8);
   float trail=-dot(P,front),width=abs(dot(P,vec3(-front.z,0.,front.x)));
   base*=1.-.7*(1.-smoothstep(.72,1.29,width))*(1.-smoothstep(1.7,2.52,abs(trail)));
 }
 if(!rich&&modern*fx[0]>.5&&w.y>.02&&concrete>.5){
  vec2 face=vec2(w.x+w.z,w.y);
  float grit=noise(face*27.);
  float stain=noise(face*vec2(2.5,.4));
  base*=1.+(grit-.5)*.14+(stain-.5)*.22-.19*exp(-w.y*2.);
 }
 float diff=max(0.,dot(N,sun));
 color=base*(fill+direct*diff*shadow+light*vec3(.98,.91,.76)*mix(.19,1.35,night)*(1.+wet*.55));
 if(fx[7]>.5&&snow>.1){
 float spread=fx[5]>.5?shade(w+N*.085,.0045):1.;
 float trans=pow(max(0.,dot(ray,sun)),4.)*(1.-diff);
 color+=snow*vec3(.069,.145,.20)*(max(0.,spread-shadow)+.67*trans+light*.23);
 }
 if(road){
 float gloss=mix(.14,ice,fx[2])*(1.-.84*concrete);
 gloss=mix(gloss,.6+.35*ice,wet);
 if(asphalt){
   gloss=rich?ground.gloss:mix(gloss,.28+.69*pool,wet);
   float grazing=pow(1.-abs(ray.y),3.);
   color+=haze*(.055+.42*wet+.62*pool)*grazing;
 }
 vec2 policeDelta=w.xz-patrolPos.xz;
 color+=beacon*exp(-length(policeDelta)*.39)*(.45+.42*ice);
 color+=beacon*.36*exp(-length(P.xz)*.38-length(origin.xz-patrolPos.xz)*.09);
 color+=vec3(.65,.81,1.)*pow(max(0.,dot(reflect(ray,N),sun)),12.+gloss*115.)*gloss*shadow;
#ifndef MIRROR
 if(fx[6]>.5){
 vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
 vec3 refl=texture2DLodEXT(mirror,clamp(uv+N.xz*.044,.001,.999),0.).rgb;
 color=mix(color,refl,gloss*(.14+.52*pow(1.-abs(ray.y),3.)));
 }
#endif
 float back=-dot(P,front),side=abs(dot(P,vec3(-front.z,0.,front.x)));
 color+=lightOn*vec3(.83,.041,.009)*exp(-abs(back-2.2)*(1.42-.75*wet)-abs(side-.63)*3.1)*(.35+.65*max(wet,night));
 color*=1.-.73*(1.-smoothstep(.71,1.29,side))*(1.-smoothstep(1.7,2.52,abs(back)));
 }
 if(concrete>.5&&col.r>.98&&w.y>6.9)color+=vec3(3.,2.46,1.65)*night;
 if(col.r>1.)color=vec3(1.,.35,.052)*(1.+light);
 // Air thickens with the square of distance; the last stretch closes fully.
 float air=d/sight;
 color=mix(color,haze,rich?max(1.-exp(-air*air*1.7),smoothstep(.70,1.,air)):smoothstep(.1,1.,air));
 }
#ifndef MIRROR
 if(modern*fx[9]*fx[5]>.5&&night<.5){
  float reach=min(38.,d),lit=0.;
  for(int i=0;i<6;i++){
   vec3 q=cameraPosition+ray*reach*(float(i)+.5)/6.;
   vec3 sc=(sunVP*vec4(q,1.)).xyz*.5+.5;
   if(all(lessThan(abs(sc.xy-.5),vec2(.495))))lit+=step(sc.z-.002,texture2DLodEXT(shadowTex,sc.xy,0.).r);
  }
  color+=direct*lit*reach*.00081*(.15+pow(max(dot(ray,sunDir),0.),5.));
 }
#endif
 if(fx[9]>.5&&lightOn>.5){
 float fog=0.,reach=min(d,54.);
 for(int i=0;i<8;i++)fog+=cone(cameraPosition-origin+ray*reach*(float(i)+.5)/8.);
 color+=vec3(.98,.91,.76)*fog*reach*.00079*mix(.28,1.,night);
 }
 gl_FragColor=vec4(color,1.);
}`

export function winter(scene, camera, renderer, settings, hd) {
  const fx = settings.fx,
    env = new EnvironmentMaps(renderer),
    choose = garage(env)
  let car = choose(0, hd)
  scene.add(car)
  let U = {
    sunDir: new T.Vector3(),
    direct: new T.Color(),
    fill: new T.Color(),
    haze: new T.Color(),
    visibility: 160,
    texel: 0,
    aoSamples: 0,
    blurSamples: 0,
    bloomGain: 0,
    wet: 0,
    bare: 0,
    lightOn: 0,
    beacon: new T.Vector3(),
    patrolPos: new T.Vector3(),
    fx,
    concrete: 0,
    origin: new T.Vector3(),
    front: new T.Vector3(),
    sunVP: new T.Matrix4(),
    norm: normals(),
    grit: null,
    uCabin: null,
    uCabinOn: 0,
    uSmoke: 0,
    modern: +settings.next,
    clockNG: 0,
    invFocal: new T.Vector2(),
    flowMap: makeFlow(),
    mirror: null,
    shadowTex: null,
    size: new T.Vector2(),
    lampL:1,lampR:1,beam: 0,
    depthMap: null,
    frame: null,
    speed: 0,
    turn: 0,
  }
  for (let k in U) U[k] = { value: U[k] }
  {
    const tiles = bakeTiles(renderer, 8)
    U.grit.value = tiles.grit.texture
    tiles.snow.dispose()
  }
  const terrain = (defines) => new T.ShaderMaterial({
    defines,
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: U,
    vertexShader,
    fragmentShader,
  })
  const material = terrain({}), mirrorMaterial = terrain({ MIRROR: 1 })

  camera.layers.enable(1)
  const lighting = new LightingPipeline(scene, renderer, settings, U)
  const postFx = new PostFXPipeline(renderer, settings, camera, U, lighting, material, mirrorMaterial)
  const sprayPos = new Float32Array(450 * 3),
    geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(sprayPos, 3))
  // Soft droplets instead of square points
  const dot = document.createElement('canvas')
  dot.width = dot.height = 32
  {
    const g = dot.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#fff9'); r.addColorStop(1, '#fff0')
    g.fillStyle = r; g.fillRect(0, 0, 32, 32)
  }
  let spray = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xd9edff,
      size: 0.13,
      map: new T.CanvasTexture(dot),
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
    }),
  )
  spray.castShadow = spray.receiveShadow = false
  spray.frustumCulled = false
  scene.add(spray)
  const smoke = new TyreSmoke(U)
  scene.add(smoke.mesh)
  const bolt = new Bolt(scene)
  const drops=new T.BufferGeometry()
  drops.setAttribute('position',new T.BufferAttribute(new Float32Array(750*6),3))
  const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xc2dcff,transparent:true,opacity:.23,depthWrite:false}))
  rain.layers.set(1);rain.frustumCulled=false;scene.add(rain)

  function sampling() {
    const n = Math.min(settings.get('anisotropy'), renderer.capabilities.getMaxAnisotropy())
    function apply(map) {
      if (map && map.anisotropy !== n) {
        map.anisotropy = n
        map.needsUpdate = true
      }
    }
    apply(U.norm.value)
    car.traverse((o) => apply(o.material?.map))
  }
  let storm=false, warm=null, sky='day', cabin=null, asked=false, seated=false, primed=null
  // Modelled cockpit: fetched the first time somebody sits in the car.
  function seat(inside, view, state) {
    if (!inside || !view || !settings.next) { cabin?.update({ inside: false, t: state.t }); return false }
    if (!asked) {
      asked = true
      import('./src/aspal/AspalCabin.js').then(({ AspalCabin }) => { cabin = new AspalCabin({ scene, renderer, settings, U, lighting }) }).catch((e) => console.error('Kabina 3D', e))
    }
    return !!cabin?.update({ ...state, ...view, camera, car, inside, name: sky === 'thunder' ? 'night' : sky, storm, night: isDark(sky), frame: postFx.frame })
  }
  return {
    get cabin() { return seated },
    get car() { return car },
    extras: [spray, rain, smoke.mesh, bolt.mesh],
    material,
    lighting,
    env,
    postFx,
    // Other cars that burn their tyres, set by the game before each frame.
    rivals: [],
    // Fills the air with what was there before a replay jumped to this moment.
    prime(time, history) {
      if (!primed || !settings.next || (smoke.last != null && time >= smoke.last && time - smoke.last <= 0.6)) return
      smoke.reset()
      for (const q of history()) smoke.update({ ...primed, ...q })
    },
    look(weather, unit, dark) {
      U.bare.value = +isDry(weather)
      weather = fitting(true, weather)
      storm=weather==='hurricane'
      sky=storm?'rain':weather
      dark=dark||!isDark(weather)
      lighting.applyTimeOfDay(storm?'rain':weather)
      env.apply(scene, storm?'rain':weather, settings, U)
      U.wet.value = +isWet(weather)
      finish.uCarWet.value = isWet(weather) || storm ? 1 : 0
      const lamp = palette(U).lamp
      lamp.emissiveIntensity = dark ? 0 : 5
      U.patrolPos.value.copy(unit.car.position)
      U.beacon.value
        .set(unit.lamp.color.r, unit.lamp.color.g, unit.lamp.color.b)
        .multiplyScalar(unit.lamp.intensity / 18)
      U.lightOn.value = dark ? 0 : 1
      car.userData.lights(!dark)
      lighting.flash(0); scene.backgroundIntensity = 1; bolt.light(0)
    },
    // After look(): how bright the lightning is now.
    flash(level, strike) {
      if (strike) bolt.show(strike, camera)
      lighting.flash(level); scene.backgroundIntensity = 1 + 16 * level; bolt.light(level)
    },
    select(id, detailed) {
      scene.remove(car)
      car = choose(id, detailed)
      scene.add(car)
      sampling()
    },
    resize(w, h) {
      U.modern.value=+settings.next
      for(const o of scene.children)o.userData.refreshForest?.()
      lighting.onSettingsChanged()
      postFx.setSize(w, h)
      sampling()
    },
    compile() {
      warm = !!scene.environment
      postFx.smoke = smoke
      postFx.compile(scene, camera)
    },
    draw(X, z, yaw, inside, v, steer, angle, t, high, brake, snow, track, motion, view = null) {
      car.position.set(X, 0, -z)
      car.rotation.y = -yaw
      car.userData.update(motion, brake, fx[2], settings.next && !!fx[0], U.wet.value)
      U.clockNG.value=t
      U.concrete.value = +track
      U.origin.value.copy(car.position)
      U.front.value.set(Math.sin(yaw), 0, -Math.cos(yaw))
      U.lampL.value=motion.crash?.lamps&1?0:1
      U.lampR.value=motion.crash?.lamps&4?0:1
      U.beam.value = U.lightOn.value * Number(high)
      U.speed.value = v / 43
      U.turn.value = angle

      const showSnow = !storm && !track && !!fx[8] && !U.bare.value && !U.wet.value,
        showSpray = !motion.sandMask && !!fx[8] && !(U.bare.value && Math.abs(angle) < 0.2) && !inside && v > 2 && (!track || (!settings.next && Math.abs(angle) > 0.2))
      spray.material.opacity = track ? (settings.next&&U.wet.value?.4:.22) : .57
      rain.visible=!!(settings.next && U.wet.value && fx[8])
      if(rain.visible){
        rain.position.copy(camera.position)
        const arr=rain.geometry.attributes.position
        const n=settings.get('particles')*150
        rain.geometry.setDrawRange(0,n*2)
        for(let i=0;i<n;i++){
         const x=(((i*.618034+t*.061-camera.position.x/22)%1+1)%1-.5)*22
         const z=(((i*.371373-camera.position.z/22)%1+1)%1-.5)*22
         const y=((i*.7871-t*1.47)%1+1)%1*13-4
         arr.setXYZ(i*2,x,y,z);arr.setXYZ(i*2+1,x+.032,y-.39,z)
        }
        arr.needsUpdate=true
      }
      if (showSpray) {
        const count = settings.get('particles') * 90
        geo.setDrawRange(0, count)
        spray.position.copy(car.position)
        spray.rotation.y = -yaw
        for (let i = 0; i < count; i++) {
          let a = (t * 1.95 + i * 0.371) % 1,
            s = i % 2 ? 1 : -1
          sprayPos[i * 3] = s * (0.78 + a * Math.sin(i * 22) * 0.68) + angle * a * 3
          sprayPos[i * 3 + 1] = 0.07 + a * (1 - a) * (1 + Math.cos(i) * 0.77) * (1 + Math.abs(angle) * 2)
          sprayPos[i * 3 + 2] = 1.57 + a * v * 0.215
        }
        geo.attributes.position.needsUpdate = true
      }

      // Reflections on or off is the only setting that changes the car programs.
      if (warm !== !!scene.environment) this.compile()
      postFx.smoke = smoke
      postFx.smoking = track && settings.next
      if (postFx.smoking) smoke.update(primed = { t, x: X, z: -z, yaw, v, car: motion, amount: fx[13] && motion.setup?.smoke !== false ? settings.state.particles : 0, wet: U.wet.value, storm, sun: lighting.sunLight, night: isDark(sky), brake, lamps: U.lightOn.value, inside, others: this.rivals })
      else if (smoke.alive) { smoke.reset(); smoke.alive = false }
      seated = track && seat(inside, view, { motion, v, high, t })
      postFx.cabin = seated ? cabin : null
      postFx.render(scene, camera, car, inside, snow, spray, showSnow, showSpray)
    },
  }
}
