import { VisualSettings } from '../visual/VisualSettings.js'
import { hardware, autoProfile, measured } from '../visual/Hardware.js'
import { gpuHelp } from './GpuHelp.js'
// Graphics chooser shown right after the driver gate, before anything is drawn.
const SKIP = 'beta_dryftem_gfx_skip'
const LIST = [
  ['LOW', 'Najpłynniej. Bez cieni i odbić.'],
  ['MEDIUM', 'Lekkie cienie i blask świateł.'],
  ['HIGH', 'Pełna ostrość i dokładniejsze cienie.'],
  ['ULTRA', 'Odbicia na drodze i rozmycie ruchu.'],
  ['EXTREME', 'Największe cienie, więcej dymu. Mocny PC.'],
  ['CINEMATIC', 'Najwyższa jakość. Do zdjęć i powtórek.'],
]
export const asksAtStart = () => { try { return localStorage.getItem(SKIP) !== '1' } catch { return true } }
export function askAtStart(on) { try { on ? localStorage.removeItem(SKIP) : localStorage.setItem(SKIP, '1') } catch {} }

export function askGraphics() {
  const h = hardware()
  if (!asksAtStart() || !h.webgl) return Promise.resolve()
  const settings = new VisualSettings(h.touch), auto = autoProfile()
  let choice = settings.pick === 'auto' ? 'AUTO' : settings.state.profile
  const box = document.createElement('dialog')
  box.id = 'gfxPick'
  box.setAttribute('aria-labelledby', 'gfxTitle')
  const facts = [h.gpu || 'Karta graficzna nieznana', h.cores && 'wątki procesora: ' + h.cores, h.memory && (h.memory >= 8 ? '8 GB RAM lub więcej' : h.memory + ' GB RAM')].filter(Boolean)
  box.innerHTML = `<form method="dialog"><h2 id="gfxTitle">Jakość grafiki</h2><p class="facts"></p>
 <div class="list" role="radiogroup" aria-label="Jakość grafiki"><label class="auto"><input type="radio" name="q" value="AUTO"><span><b>AUTO</b><small></small></span></label>${LIST.map(([id, text]) => `<label><input type="radio" name="q" value="${id}"><span><b>${id}</b><small>${text}</small></span></label>`).join('')}</div>
 <div class="lines"><label class="line"><input type="checkbox" name="scale"><span>Automatyczna rozdzielczość<small>Gdy gra zwalnia, obraz na chwilę traci trochę ostrości, a jazda zostaje płynna.</small></span></label>
 <label class="line"><input type="checkbox" name="skip"><span>Nie pytaj przy następnym starcie<small>Zmienisz to w OPCJACH.</small></span></label></div>
 <button type="submit">DALEJ ❯❯</button></form>`
  box.querySelector('.facts').textContent = facts.join(' · ')
  box.querySelector('.auto small').textContent = measured() ? 'Zmierzone na tym sprzęcie: ' + auto + '.' : 'Zalecane. Gra zmierzy ten sprzęt podczas ładowania.'
  const help = gpuHelp()
  if (help) { help.open = help.classList.contains('warn') && !measured(); box.querySelector('.facts').after(help) }
  const form = box.querySelector('form')
  form.elements.q.value = choice
  form.elements.scale.checked = settings.auto
  document.body.append(box)
  // Keys pressed here must not reach the game underneath.
  box.addEventListener('keydown', (e) => e.stopPropagation())
  box.addEventListener('cancel', (e) => e.preventDefault())
  return new Promise((done) => {
    form.onsubmit = (e) => {
      e.preventDefault()
      choice = form.elements.q.value
      // An unchanged profile keeps the effects set by hand in the options.
      if (choice === 'AUTO') { if (settings.pick !== 'auto' || settings.state.profile !== auto) settings.chooseAuto(auto) }
      else if (settings.pick === 'auto' || choice !== settings.state.profile) settings.setProfile(choice)
      settings.choose(choice === 'AUTO' ? 'auto' : 'manual', form.elements.scale.checked)
      askAtStart(!form.elements.skip.checked)
      box.close(); box.remove(); done()
    }
    box.showModal()
    form.querySelector('input:checked')?.focus({ preventScroll: true })
    box.scrollTop = 0
  })
}
