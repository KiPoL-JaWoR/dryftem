// The edition chooser is the first user gesture. Never set the full track
// until the player explicitly selects the uncensored edition.
const by = id => document.getElementById(id)
const audio = by('menuSong'), radio = by('music')
audio.volume = .35
if (!radio.hasAttribute("aria-pressed")) {
  let enabled = true
  try { enabled = localStorage.beta_dryftemRadio !== "off" } catch {}
  radio.setAttribute("aria-pressed", String(enabled))
}
const panels = ['customs','creatorStory','ranking','edition','setup','summer','workshop','gallery','settings'].map(by)
let selected = false
function sync() {
  const panelOpen = panels.some(el => el.open)
  const menu = !document.body.matches('.play,.paused,.intro') && by('finish').hidden
  if (!selected || !menu || panelOpen || document.hidden || radio.getAttribute('aria-pressed') !== 'true') {
    audio.pause()
    return
  }
  if (audio.paused) audio.play().catch(()=>{}) // retry on a subsequent gesture on iOS
}
for(const id of ['adult','junior']) {
  by(id).addEventListener('click', () => {
    const file = id==='adult' ? '../beta/serce.mp3' : '../beta/serce-clean.mp3'
    if(audio.getAttribute('src')!==file)audio.src=file
    selected=true
    sync()
  })
}
const watch = new MutationObserver(sync)
for (const el of [...panels, document.body, by('finish'),radio])
  watch.observe(el,{attributes:true,attributeFilter:['open','hidden','class','aria-pressed']})
document.addEventListener('visibilitychange',sync)
document.addEventListener('click',sync)
window.addEventListener('pagehide',()=>audio.pause())
window.addEventListener('pageshow',sync)
