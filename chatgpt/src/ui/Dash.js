// Speedometer, rev arc and car sheet. Reads the game state, never changes it.
const by = (id) => document.getElementById(id)
const ARC = 'M31.7 128.3A68 68 0 1 1 128.3 128.3'
const LONG = Math.PI * 1.5 * 68
const TOP = 8000

function ticks() {
  let d = ''
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (0.75 + (1.5 * i) / 8), c = Math.cos(a), s = Math.sin(a)
    d += `M${(80 + c * 58).toFixed(1)} ${(80 + s * 58).toFixed(1)}L${(80 + c * 52).toFixed(1)} ${(80 + s * 52).toFixed(1)}`
  }
  return d
}

export function dash() {
  const box = document.createElement('div')
  box.id = 'dial'
  box.setAttribute('aria-hidden', 'true')
  box.innerHTML = `<svg viewBox="0 0 160 160"><path class="back" d="${ARC}"/><path class="red" d="${ARC}" stroke-dasharray="${LONG * 0.15} 999" stroke-dashoffset="${-LONG * 0.85}"/><path class="revs" d="${ARC}" stroke-dasharray="${LONG}" stroke-dashoffset="${LONG}"/><path class="ticks" d="${ticks()}"/></svg>`
  by('meter').prepend(box)
  const arc = box.querySelector('.revs')
  let last = -1
  // 160 steps are finer than a pixel, so the page repaints only on a visible change.
  return (rpm, inside) => {
    const step = Math.round(Math.min(1, Math.max(0, rpm / TOP)) * 160)
    const key = step + (inside ? 1000 : 0)
    if (key === last) return
    last = key
    arc.style.strokeDashoffset = LONG * (1 - step / 160)
    arc.classList.toggle('hot', step >= 136)
    box.parentNode.classList.toggle('inside', !!inside)
  }
}

export function carSheet() {
  const sheet = document.createElement('section')
  sheet.id = 'carSheet'
  sheet.setAttribute('aria-live', 'polite')
  by('garage').before(sheet)
  const cell = (value, label) => {
    const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span')
    b.textContent = value; s.textContent = label; d.append(b, s)
    return d
  }
  const show = () => {
    const b = document.querySelector('#garage button[aria-pressed=true]')
    sheet.hidden = !b
    if (!b) return
    const [who = '', power = ''] = b.querySelector('em').textContent.split(' · ')
    const [feel, mass] = b.title.split(' · ')
    const name = document.createElement('h2'), stats = document.createElement('div')
    name.textContent = [...b.childNodes].find((n) => n.nodeType === 3)?.data.trim() || ''
    stats.className = 'stats'
    stats.append(cell(power, 'Moc'))
    if (mass) stats.append(cell(mass, 'Masa'))
    stats.append(cell(who, b.matches(':nth-child(n+8)') ? 'Malowanie' : 'Kierowca'))
    sheet.replaceChildren(name, stats)
    if (mass) {
      const p = document.createElement('p')
      p.textContent = feel
      sheet.append(p)
    }
  }
  new MutationObserver(show).observe(by('garage'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-pressed', 'title'] })
  show()
}

// Splits "12.3 s / 400 pkt / 2 × 360°" into tiles; any other sentence stays as it was.
export function resultTiles() {
  const p = by('summary')
  new MutationObserver(() => {
    if (p.firstElementChild) return
    const parts = p.textContent.split('   /   ')
    p.classList.toggle('tiles', parts.length === 3)
    if (parts.length !== 3) return
    const names = ['Czas', 'Punkty', 'Bączki']
    p.replaceChildren(...parts.map((text, i) => {
      const s = document.createElement('span'), b = document.createElement('b')
      b.textContent = text.replace(/ pkt$/, '')
      s.append(b, names[i])
      return s
    }))
  }).observe(p, { childList: true, characterData: true })
}
