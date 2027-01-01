// Questions about a damaged car: before a drive and after a breakdown.
let box, answer
function build() {
  box = document.createElement('dialog')
  box.id = 'trouble'
  box.setAttribute('aria-labelledby', 'troubleTitle')
  box.innerHTML = '<h2 id="troubleTitle"></h2><p class="what"></p><ul></ul><div class="choices"></div>'
  // Driving keys must not reach the game or close the question.
  box.addEventListener('keydown', (e) => e.stopPropagation())
  box.addEventListener('cancel', (e) => e.preventDefault())
  document.body.append(box)
}
export const trouble = {
  get open() { return !!box?.open },
  // options: [[id, title, explanation]], the first one is the suggested one.
  ask({ title, text, facts = [], options }) {
    if (!box) build()
    if (box.open) return Promise.resolve(null)
    box.querySelector('h2').textContent = title
    box.querySelector('.what').textContent = text
    const list = box.querySelector('ul')
    list.replaceChildren(...facts.map((f) => Object.assign(document.createElement('li'), { textContent: f })))
    list.hidden = !facts.length
    const row = box.querySelector('.choices')
    row.replaceChildren(...options.map(([id, name, hint]) => {
      const b = document.createElement('button')
      b.type = 'button'; b.dataset.id = id
      b.append(Object.assign(document.createElement('b'), { textContent: name }), Object.assign(document.createElement('small'), { textContent: hint }))
      b.onclick = () => { if (performance.now() < ready) return; box.close(); answer(id) }
      return b
    }))
    // A pedal still held down must not answer.
    const ready = performance.now() + 450
    box.showModal(); box.scrollTop = 0
    return new Promise((done) => { answer = done })
  },
}
