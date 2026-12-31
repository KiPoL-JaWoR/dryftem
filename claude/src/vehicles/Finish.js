import { Vector3 } from '../../three.js'

// Paint as layers: pigment with metal flakes under a separate clear coat,
// a little orange peel, road dust low on the body and water beads in the rain.
const head = `varying vec3 vCarP;
uniform float uCarWet,uCarDust;
float cH(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float cN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(cH(i),cH(i+vec3(1,0,0)),f.x),mix(cH(i+vec3(0,1,0)),cH(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(cH(i+vec3(0,0,1)),cH(i+vec3(1,0,1)),f.x),mix(cH(i+vec3(0,1,1)),cH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float carDirt=0.;
`
// Shared by every car on the scene.
export const weather = { uCarWet: { value: 0 }, uCarDust: { value: 0.32 } }
// Exhaust flames and sparks as two small lights in world space. Only the cars
// know them, so the rest of the scene pays nothing.
export const hotLight = { uHotP: { value: [new Vector3(), new Vector3()] }, uHotC: { value: [new Vector3(), new Vector3()] } }
const lit = (s) => {
  Object.assign(s.uniforms, hotLight)
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHotP[2],uHotC[2];')
    .replace('#include <lights_fragment_end>', `for(int i=0;i<2;i++)if(uHotC[i].r>.002){
 vec3 to=(viewMatrix*vec4(uHotP[i],1.)).xyz-geometryPosition;float d=dot(to,to);
 IncidentLight hot;hot.visible=true;hot.direction=to*inversesqrt(d+1e-5);
 // A flame has a size: no needle-sharp peak on the panel next to it.
 hot.color=uHotC[i]/(d+.09)*(1.-smoothstep(9.,20.,d));
 RE_Direct(hot,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
}
#include <lights_fragment_end>`)
}
export function hotLit(m) { m.onBeforeCompile = lit; m.customProgramCacheKey = () => 'hotlit1' }
export function carFinish(m) {
  if (m.userData.finish) return
  // The clear coat gives the sharp reflection, the pigment below stays soft.
  m.roughness = Math.max(m.roughness, 0.4)
  const finish = (m.userData.finish = (s) => {
    lit(s)
    Object.assign(s.uniforms, weather)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCarP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarP=position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + head)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
 float n=cN(vCarP*5.)*.6+cN(vCarP*23.)*.4;
 float wheel=min(length(vec2(vCarP.z+1.33,vCarP.y-.33)),length(vec2(vCarP.z-1.37,vCarP.y-.33)));
 float low=(1.-smoothstep(.16,.62,vCarP.y+.24*(n-.5)))*.8+(1.-smoothstep(.37,.52,wheel+.1*(n-.5)))*.5+smoothstep(1.9,2.1,vCarP.z)*(1.-smoothstep(.3,.9,vCarP.y))*.35;
 carDirt=clamp(low*(.35+.9*n),0.,1.)*uCarDust*(1.-.45*uCarWet);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.135,.112),carDirt*.5);
 roughnessFactor=mix(roughnessFactor,.85,carDirt*.7);
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
 float fine=1.-smoothstep(1.5,7.,length(vViewPosition));
 if(fine>.01){
  vec3 c=floor(vCarP*620.);
  normal=normalize(normal+(vec3(cH(c),cH(c+17.),cH(c+41.))-.5)*.055*fine);
 }
}`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
#ifdef USE_CLEARCOAT
{
 float reach=length(vViewPosition),fine=1.-smoothstep(1.,6.,reach);
 vec3 q=vCarP*150.;
 clearcoatNormal=normalize(clearcoatNormal+(vec3(cN(q),cN(q+9.),cN(q+21.))-.5)*.014*fine);
 if(uCarWet>.01){
  vec3 g=vCarP*70.,i=floor(g);
  vec3 o=g-i-vec3(cH(i),cH(i+7.),cH(i+13.))*.5-.25;
  float d=length(o),r=.12+.26*cH(i+31.);
  float bead=(1.-smoothstep(r*.75,r,d))*step(.42,cH(i+3.));
  clearcoatNormal=normalize(clearcoatNormal+mat3(viewMatrix)*(o/max(r,.01))*bead*.75*(1.-smoothstep(3.,11.,reach))*uCarWet);
 }
}
#endif`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
 material.clearcoat*=1.-carDirt*.8;
 // Swirl marks widen the highlight a touch, never evenly.
 material.clearcoatRoughness=clamp(material.clearcoatRoughness+.05*cN(vCarP*9.)*cN(vCarP*2.3)+carDirt*.4,.02,1.);
#endif`)
  })
  // The workshop swaps the pigment hook of the chameleon paint at any time, so
  // the finish wraps whatever hook is current instead of replacing it.
  let pigment = m.onBeforeCompile, key = m.customProgramCacheKey
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, enumerable: true, get: () => (s, r) => { finish(s); pigment?.call(m, s, r) }, set: (f) => (pigment = f) })
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, enumerable: true, get: () => () => 'finish2-' + (key === Object.getPrototypeOf(Object.getPrototypeOf(Object.getPrototypeOf(m))).customProgramCacheKey ? String(pigment) : key.call(m)), set: (f) => (key = f) })
}
