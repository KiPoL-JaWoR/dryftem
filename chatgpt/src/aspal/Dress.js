import * as T from '../../three.js'

// Ties an ordinary material to the weather of the terrain shader: the same haze,
// the player's headlights and, for plants, the wind.
export function dress(m, U, sway = 0) {
  m.onBeforeCompile = (s) => {
    for (const k of ['haze', 'visibility', 'origin', 'front', 'lightOn', 'beam', 'lampL', 'lampR', 'clockNG', 'wet']) s.uniforms['g_' + k] = U[k]
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 gW;uniform float g_clockNG,g_wet;')
      .replace('#include <project_vertex>', `
 vec4 gP=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 gP=instanceMatrix*gP;
 #endif
 gP=modelMatrix*gP;
 ${sway ? `{float k=${sway.toFixed(4)}*position.y*position.y*(1.+1.4*g_wet),a=dot(gP.xz,vec2(.11,.07));
 gP.xz+=k*vec2(sin(g_clockNG*1.7+a)+.45*sin(g_clockNG*4.3+a*7.),.6*cos(g_clockNG*1.3+a*1.7)+.3*sin(g_clockNG*5.1+a*9.));}` : ''}
 gW=gP.xyz;
 vec4 mvPosition=viewMatrix*gP;
 gl_Position=projectionMatrix*mvPosition;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 gW;uniform vec3 g_haze,g_origin,g_front;uniform float g_visibility,g_lightOn,g_beam,g_lampL,g_lampR;
float gCone(vec3 p){float s=dot(p,g_front),side=dot(p,vec3(-g_front.z,0.,g_front.x)),r=length(vec2(abs(side)-.65,p.y-.65+s*.028));
 return mix(g_lampL,g_lampR,smoothstep(-.5,.5,side))*smoothstep(.5,2.,s)*(1.-smoothstep(.38,1.,r/(.69+s*.31)))*(1.-smoothstep(6.,43.+g_beam*55.,s));}`)
      .replace('#include <opaque_fragment>', `
 outgoingLight+=diffuseColor.rgb*vec3(.98,.91,.76)*gCone(gW-g_origin)*g_lightOn*1.15;
 {float d=length(gW-cameraPosition)/g_visibility;outgoingLight=mix(outgoingLight,g_haze,(1.-exp(-d*d*1.15))*.84);}
 #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'dress' + sway
  return m
}

// Shared set of building and trackside materials, one per terrain material.
const sets = new WeakMap()
export function palette(U) {
  if (sets.has(U)) return sets.get(U)
  const std = (color, metalness = 0, roughness = 0.7, more) => dress(new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide, ...more }), U)
  const set = {
    steel: std(0x868c90, 0.7, 0.45), dark: std(0x1f2225, 0.35, 0.6), black: std(0x101112, 0, 0.8), rubber: std(0x18191b, 0, 0.92), concrete: std(0x9a968c, 0, 0.95),
    white: std(0xcbcac3, 0, 0.6), red: std(0xa31c12, 0, 0.55), orange: std(0xc4440f, 0, 0.55), shutter: std(0x747b80, 0.45, 0.5), wood: std(0x7a6243, 0, 0.9), yellow: std(0xb98512, 0, 0.6), green: std(0x35533a, 0, 0.7),
    glass: std(0x1a2630, 0.1, 0.08), skin: std(0xb58468, 0, 0.8), denim: std(0x2a3242, 0, 0.95), lamp: std(0xe9e6dc, 0, 0.5, { emissive: 0xffe2b0, emissiveIntensity: 0 }),
  }
  sets.set(U, set)
  return set
}
