import * as T from '../../three.js'
import { noiseGLSL, beamGLSL } from './SudetyLighting.js'

// Snowfall and rain. Every flake is a camera-wrapped point of an endless
// volume, moved entirely on the GPU and drawn as a streak of its motion
// relative to the camera, lit by the same headlamp beams as the road.
export const airGLSL = `
uniform vec3 uFog,uKeyC,uTailP,uTailD,uTailC,uSpotC[3],uBeacP,uBeacC;uniform vec4 uSpot[3];uniform float uDensity,uTime;
vec3 airLight(vec3 p){
 vec3 c=uFog*1.25+uKeyC*.12;
 for(int i=0;i<2;i++){vec3 l;c+=uLampC*beam(i,p,l)*.62;}
 vec3 d=uTailP-p;float r=dot(d,d);c+=uTailC*smoothstep(-.3,.6,dot(-d,uTailD)*inversesqrt(r))/(r+1.4)*.2;
 for(int i=0;i<3;i++){d=uSpot[i].xyz-p;r=dot(d,d);c+=uSpotC[i]*(1.-smoothstep(300.,800.,r))/(r+3.)*.3;}
 d=uBeacP-p;c+=uBeacC/(dot(d,d)+4.)*.3;
 return c;
}
`
export const softGLSL = `
uniform sampler2D uDepth;uniform vec2 uSize;
float sceneZ(){float q=textureLod(uDepth,gl_FragCoord.xy/uSize,0.).r;return .06/(1.-q*(1.-.06/280.));}
`

export class SudetyWeather {
  constructor(lighting, shared) {
    this.max = 36000
    const geo = new T.InstancedBufferGeometry(), seed = new Float32Array(this.max * 4)
    let k = 12345
    for (let i = 0; i < seed.length; i++) { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; seed[i] = k / 4294967296 }
    geo.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    geo.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4))
    this.own = { uDrift: { value: new T.Vector3() }, uCamV: { value: new T.Vector3() }, uAhead: { value: new T.Vector3() }, uRain: { value: 0 }, uCarBox: { value: new T.Vector4() }, uGain: { value: 1 }, uInside: { value: 0 } }
    this.material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: T.NormalBlending, side: T.DoubleSide,
      uniforms: { ...lighting.U, ...shared, ...this.own },
      vertexShader: `attribute vec4 seed;varying vec2 q;varying vec4 c;varying float vz,big;
uniform vec3 uDrift,uCamV,uAhead,uWind;uniform float uRain,uGain,uInside;uniform vec4 uCarBox;uniform vec2 uSize;${noiseGLSL}${beamGLSL}${airGLSL}
void main(){
 float layer=seed.w,large=step(.93,layer);
 vec3 box=layer<.42?vec3(17.,9.,17.):layer<.8?vec3(38.,15.,38.):vec3(76.,24.,76.);
 float fall=mix(1.15+1.1*fract(seed.x*37.),11.,uRain);
 vec3 p=seed.xyz*box+uDrift*(.75+.5*fract(seed.y*53.));
 p.y-=fall*uTime;
 p.xz+=(1.-uRain)*vec2(sin(uTime*(.7+seed.x)+seed.z*40.),cos(uTime*(.6+seed.z)+seed.x*40.))*.32;
 vec3 mid=cameraPosition+uAhead*box.x*.34;
 p=mod(p-mid+box*.5,box)-box*.5+mid;
 vec3 vel=uWind*(.75+.5*fract(seed.y*53.))+vec3(0.,-fall,0.)-uCamV;
 float len=length(vel);
 vec3 a=(viewMatrix*vec4(p,1.)).xyz,s=(viewMatrix*vec4(vel*min(.0085,.3/max(len,1.)),0.)).xyz,b=a+s;
 float d=-a.z;
 // Nothing falls inside the car.
 vec2 k=p.xz-uCarBox.xy;vec2 l=vec2(k.x*uCarBox.w+k.y*uCarBox.z,k.x*uCarBox.z-k.y*uCarBox.w);
 bool cabin=abs(l.x)<.95&&l.y>-2.3&&l.y<1.7&&p.y<1.6;
 if(d<.35||-b.z<.2||p.y<.02||cabin){gl_Position=vec4(2.,2.,2.,1.);return;}
 float r=mix(.0055+.0085*fract(seed.z*91.)+large*.009,.0016,uRain);
 float px=2.*d/(projectionMatrix[1][1]*uSize.y),w=max(r,px*.62);
 vec2 dir=b.xy/-b.z-a.xy/-a.z;float m=length(dir);dir=m>1e-5?dir/m:vec2(1.,0.);
 vec3 v=mix(a,b,position.x);
 v.xy+=dir*w*(position.x*2.-1.)+vec2(-dir.y,dir.x)*position.y*w;
 q=vec2(position.x*2.-1.,position.y);
 float stretch=length(s)/(length(s)+2.*w);
 float edge=max(abs((p.x-mid.x)/box.x),abs((p.z-mid.z)/box.z))*2.;
 float alpha=(r/w)*(r/w)*mix(1.,.62,stretch)*(1.-smoothstep(.78,1.,edge))*smoothstep(.35,1.6,d)*mix(.95,.5,uRain);
 c=vec4(airLight(p)*uGain*exp(-uDensity*d*.8),alpha);
 big=stretch;vz=-v.z;gl_Position=projectionMatrix*vec4(v,1.);
}`,
      fragmentShader: `varying vec2 q;varying vec4 c;varying float vz,big;${softGLSL}
void main(){
 float x=max(0.,abs(q.x)-big)/max(.02,1.-big),r=x*x+q.y*q.y;
 float a=c.a*smoothstep(1.,.25,r)*step(vz,sceneZ());
 if(a<.004)discard;
 gl_FragColor=vec4(c.rgb,a);
}`,
    })
    this.mesh = new T.Mesh(geo, this.material)
    this.mesh.frustumCulled = false
    this.last = new T.Vector3()
    this.gust = 1
  }
  update(dt, camera, sky, U, pose, count, steady) {
    const { own } = this, t = U.uTime.value
    // Gusts arrive in slow waves and also change how much snow is in the air.
    const wave = 0.62 + 0.3 * Math.sin(t * 0.23) + 0.22 * Math.sin(t * 0.61 + 2) + 0.12 * Math.sin(t * 1.7)
    this.gust = wave
    const w = sky.wind * wave
    U.uWind.value.set(w * 0.86, 0.35 + 0.2 * wave, w * 0.42)
    own.uDrift.value.addScaledVector(new T.Vector3(U.uWind.value.x, 0, U.uWind.value.z), dt)
    for (const k of ['x', 'z']) own.uDrift.value[k] %= 9348
    if (dt > 0 && !steady) own.uCamV.value.lerp(camera.position.clone().sub(this.last).divideScalar(dt).clampLength(0, 60), 0.35)
    if (steady) own.uCamV.value.set(0, 0, 0)
    this.last.copy(camera.position)
    camera.getWorldDirection(own.uAhead.value)
    own.uCarBox.value.set(pose.x, pose.z, Math.sin(pose.yaw), Math.cos(pose.yaw))
    own.uRain.value = sky.rain ? 1 : 0
    const amount = sky.rain ? 0.5 : sky.snow * (0.8 + 0.25 * wave)
    this.mesh.geometry.instanceCount = Math.min(this.max, Math.round(count * amount))
    this.mesh.visible = this.mesh.geometry.instanceCount > 0
  }
  dispose() { this.mesh.geometry.dispose(); this.material.dispose() }
}
