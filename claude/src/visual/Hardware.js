// What the browser tells about this device, and a first guess of the profile.
// The guess is only a starting point: the loading screen measures real frames.
const coarse = () => matchMedia('(pointer:coarse)').matches
export const AUTO_ORDER = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA', 'EXTREME']
const RESULT = 'beta_dryftem_gfx_auto'
let cached
export function hardware() {
  if (cached) return cached
  let raw = '', webgl = false
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (gl) {
      webgl = true
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      raw = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch {}
  return (cached = { raw, webgl, gpu: gpuName(raw), touch: coarse(), cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory || 0 })
}
export function gpuName(raw) {
  let s = raw
  const angle = /^ANGLE \((.*)\)$/.exec(s)
  // "ANGLE (vendor, model details, driver)"
  if (angle) s = angle[1].split(', ')[1] || angle[1]
  return s.replace(/^ANGLE Metal Renderer: /, '').replace(/ ?\(0x[0-9a-f]+\)/gi, '').replace(/ (Direct3D|vs_|OpenGL|\/PCIe|Vulkan).*$/i, '').replace(/ ?\((R|TM)\)/gi, '').replace(/, or similar$/, '').trim()
}
export function guessProfile({ raw, webgl, touch }) {
  if (!webgl || /swiftshader|llvmpipe|basic render|software/i.test(raw)) return 'LOW'
  let p = touch ? 'LOW' : 'MEDIUM'
  if (/apple gpu|adreno.{0,6}[78]\d\d|mali-g[67]\d|immortalis|xclipse/i.test(raw)) p = touch ? 'MEDIUM' : 'HIGH'
  if (/intel.*(hd|uhd) graphics/i.test(raw)) p = 'LOW'
  if (/iris|radeon.*(vega|graphics)/i.test(raw)) p = 'MEDIUM'
  if (/gtx (10[6-8]|16)\d|rtx|arc.{0,6}[ab]\d|radeon.*rx|apple m\d/i.test(raw)) p = 'HIGH'
  if (/rtx.{0,8}[345]0[789]0|radeon.*rx.{0,4}(6[89]|7[89]|90)\d\d?|apple m\d (pro|max|ultra)/i.test(raw)) p = 'ULTRA'
  return p
}
// Phones stop at HIGH: more would only heat them up and drain the battery.
export const ceiling = (h = hardware()) => (h.touch ? 'HIGH' : 'EXTREME')
const place = () => hardware().raw + '|' + Math.round((screen.width * screen.height * (devicePixelRatio || 1) ** 2) / 1e5)
export function measured() {
  try {
    const d = JSON.parse(localStorage.getItem(RESULT))
    return d?.place === place() && AUTO_ORDER.includes(d.profile) ? d.profile : null
  } catch { return null }
}
export function remember(profile) {
  try { localStorage.setItem(RESULT, JSON.stringify({ place: place(), profile })) } catch {}
}
export const autoProfile = () => measured() || guessProfile(hardware())

// Walks the profiles until a frame fits. cost(profile) gives milliseconds.
// A race costs more than the menu, so the limits leave room below 16.7 ms.
export async function findProfile(cost, start, top, { slow = 12, quick = 5.5, budget = 3500, now = () => performance.now() } = {}) {
  const end = now() + budget, last = AUTO_ORDER.indexOf(top)
  let i = Math.min(AUTO_ORDER.indexOf(start), last), way = 0
  for (;;) {
    const ms = await cost(AUTO_ORDER[i])
    // Hopeless at any setting: do not spend more time on it.
    if (ms > slow * 5) { i = 0; break }
    if (ms > slow) {
      if (i === 0) break
      i--
      if (way > 0) break
      way = -1
    } else if (ms < quick && way >= 0 && i < last) { i++; way = 1 } else break
    if (now() > end) { if (way > 0) i--; break }
  }
  return AUTO_ORDER[i]
}
