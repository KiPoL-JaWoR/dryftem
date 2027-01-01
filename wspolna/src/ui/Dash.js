// Car sheet and result tiles. Reads the game state, never changes it.
const by = (id) => document.getElementById(id)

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
