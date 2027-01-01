// Loading screen between the driver gate and the version chooser.
// Progress is real: module files first, then linked shader programs, then the first frames.
const box = document.getElementById('loading'), $ = (s) => box.querySelector(s)
const status = $('[role=status]'), rail = $('.rail'), art = [...box.querySelectorAll('.strip img')]
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
// About how many scripts the game pulls in before it can start.
const FILES = 75
let top = 0, began = 0, files = 0, watcher, release

function paint(p) {
  const n = Math.round(p * 100), step = p < 0.34 ? 0 : p < 0.75 ? 1 : 2, face = p >= 1 ? 4 : Math.min(3, Math.floor(p * 4))
  $('output').textContent = n + '%'
  rail.setAttribute('aria-valuenow', n)
  $('.rail i').style.width = $('.rail b').style.left = p * 100 + '%'
  $('.rail b').style.backgroundPosition = face * 25 + '% 0'
  art.forEach((a, i) => { a.classList.toggle('lit', i <= step); a.classList.toggle('now', i === step) })
}
box.addEventListener('cancel', (e) => e.preventDefault())
// The game listens for keys on the window while it is still starting.
box.addEventListener('keydown', (e) => { e.preventDefault(); e.stopPropagation() })

export const loading = {
  // Resolves when the screen is gone; the version chooser waits for it.
  ready: new Promise((done) => (release = done)),
  open() {
    top = files = 0
    began = performance.now()
    paint(0)
    status.textContent = 'Wczytuję pliki gry'
    box.classList.remove('gone')
    if (!box.open) box.showModal()
    box.focus()
    try {
      watcher = new PerformanceObserver((list) => {
        files += list.getEntries().filter((e) => e.initiatorType === 'script' || /\.js(\?|$)/.test(e.name)).length
        this.show(0.35 * Math.min(1, files / FILES))
      })
      watcher.observe({ type: 'resource' })
    } catch {}
  },
  show(p, text) {
    if (p > top) paint((top = p))
    if (text && status.textContent !== text) status.textContent = text
  },
  async finish() {
    watcher?.disconnect()
    if (box.open) {
      // On fast devices keep the picture up briefly instead of flashing it.
      await wait(Math.max(0, 900 - (performance.now() - began)))
      this.show(1, 'Gotowe')
      await wait(600)
      box.classList.add('gone')
      await wait(300)
      box.close()
    }
    release()
  },
  // The game did not start: make room for the error message.
  abort() { watcher?.disconnect(); if (box.open) box.close() },
}
