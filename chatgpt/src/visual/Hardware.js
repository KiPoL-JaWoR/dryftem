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
    const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }) // the same card as the game asks for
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
// 'software': no graphics card at work. 'integrated': the one inside the processor.
export function slowCard(raw) {
  if (/swiftshader|llvmpipe|basic render|software/i.test(raw)) return 'software'
  const name = gpuName(raw)
  if (/intel.*(hd|uhd|iris|arc graphics)/i.test(name) || /radeon( vega \d+| \d{3}m)? graphics|radeon \d{3}m$/i.test(name)) return 'integrated'
  return null
}
export function guessProfile({ raw, webgl, touch, cores = 0 }) {
  if (!webgl || /swiftshader|llvmpipe|basic render|software/i.test(raw)) return 'LOW'
  let p = touch ? 'LOW' : 'MEDIUM'
  if (/apple gpu|adreno.{0,6}[78]\d\d|mali-g[67]\d|immortalis|xclipse/i.test(raw)) p = touch ? 'MEDIUM' : 'HIGH'
  // Safari hides the model. Among its touch devices eight cores mean an iPad with an M chip.
  if (touch && /apple gpu/i.test(raw) && cores >= 8) p = 'HIGH'
  if (/intel.*(hd|uhd) graphics/i.test(raw)) p = 'LOW'
  if (/iris|radeon.*(vega|graphics)/i.test(raw)) p = 'MEDIUM'
  if (/gtx (10[6-8]|16)\d|rtx|arc.{0,6}[ab]\d|radeon.*rx|apple m\d/i.test(raw)) p = 'HIGH'
  if (/rtx.{0,8}[345]0[789]0|radeon.*rx.{0,4}(6[89]|7[89]|90)\d\d?|apple m\d (pro|max|ultra)/i.test(raw)) p = 'ULTRA'
  return p
}
// Phones stop at HIGH: more would only heat them up and drain the battery.
export const ceiling = (h = hardware()) => (h.touch ? 'HIGH' : 'EXTREME')
const place = () => hardware().raw + '|' + Math.round((screen.width * screen.height * (devicePixelRatio || 1) ** 2) / 1e5)
// Results of the first two versions came out too low on tablets, hence the number.
const METHOD = 3
function result() {
  try {
    const d = JSON.parse(localStorage.getItem(RESULT))
    return d?.method === METHOD && d.place === place() && AUTO_ORDER.includes(d.profile) ? d : null
  } catch { return null }
}
// An unsettled result ran out of time: a good place to go on from next time.
export const measured = () => { const d = result(); return d && d.settled !== false ? d.profile : null }
// profile: in use now. base: what the loading screen measured. falls: how often
// a drive turned out too slow.
export function remember(profile, { settled = true, base = profile, falls = 0 } = {}) {
  try { localStorage.setItem(RESULT, JSON.stringify({ method: METHOD, place: place(), profile, base, falls, settled })) } catch {}
}
export const learned = () => { const d = result(); return { base: AUTO_ORDER.includes(d?.base) ? d.base : null, falls: d?.falls > 0 ? +d.falls : 0 } }

// Milliseconds per frame at the current settings. draw() queues a frame,
// flush() waits for the card. New settings make the first frames slow (buffers,
// shaders, a sleeping card), so those only count as warming up.
export async function frameCost(draw, flush, rest, now = () => performance.now()) {
  const time = (n) => { const from = now(); for (let i = 0; i < n; i++) draw(); flush(); return (now() - from) / n }
  const end = now() + 500
  let best = time(1)
  for (let i = 1; i < 16 && (i < 4 || now() < end); i++) {
    await rest()
    const ms = time(1)
    if (i >= 5 && ms > best * 0.9) break
    best = Math.min(best, ms)
    if (i >= 2 && best > 60) return best
  }
  // Like in a race: the next frame is prepared while the card draws.
  for (let i = 0; i < 3; i++) { await rest(); best = Math.min(best, time(4)) }
  return best
}
// What a drive says about AUTO. good: seconds at full speed and full size,
// bad: seconds too slow even at the smallest size. Returns the new profile.
// One slow slide must not spoil the picture for good: the slow part has to be a
// real share of the drive, AUTO stays within one step below the measured
// profile, and smooth driving brings it back up.
export function afterDrive(profile, top, good, bad, { base = null, falls = 0 } = {}) {
  const i = AUTO_ORDER.indexOf(profile), last = AUTO_ORDER.indexOf(top)
  const lowest = Math.max(0, AUTO_ORDER.indexOf(base) - 1)
  if (bad >= 10 && bad * 3 > good && i > lowest) return { profile: AUTO_ORDER[i - 1], falls: falls + 1 }
  if (good >= (falls ? 60 * falls : 20) && bad === 0 && i < last) return { profile: AUTO_ORDER[i + 1], falls }
  return null
}
export const autoProfile = () => result()?.profile || guessProfile(hardware())

// Walks the profiles until a frame fits. cost(profile) gives milliseconds.
// A race costs more than the menu, so the limits leave room below 16.7 ms.
// settled: false when time ran out before the returned profile was measured.
export async function findProfile(cost, start, top, { slow = 12, quick = 8, budget = 6000, now = () => performance.now() } = {}) {
  const end = now() + budget, last = AUTO_ORDER.indexOf(top)
  let i = Math.min(AUTO_ORDER.indexOf(start), last), way = 0, settled = true, bottom = false
  for (;;) {
    const ms = await cost(AUTO_ORDER[i])
    // Far too slow: go on from the bottom. Climbing from there corrects a hiccup
    // of the system that only looked like a weak card.
    if (ms > slow * 5 && i > 0 && !bottom) { i = 0; way = 1; bottom = true; continue }
    if (ms > slow) {
      if (i === 0) break
      i--
      if (way > 0) break
      way = -1
    } else if (ms < quick && way >= 0 && i < last) { i++; way = 1 } else break
    if (now() > end) { if (way > 0) i--; else settled = false; break }
  }
  return { profile: AUTO_ORDER[i], settled }
}
