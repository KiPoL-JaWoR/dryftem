// Only contact Instagram after the player selects a reel.
const reels = ['DhbyNCWyFxr', 'DhbFapateJF']
const by = id => document.getElementById(id)
const dialog = by('gallery'), player = by('reelPlayer'), list = by('filmList')
const frame = by('reelFrame'), title = by('filmNumber')
let current = 0

function stop() {
  frame.removeAttribute('src')
  player.hidden = true
  list.hidden = false
}
function show(index) {
  current = (index + reels.length) % reels.length
  const url = 'https://www.instagram.com/reel/' + reels[current] + '/'
  title.textContent = 'Rolka ' + (current + 1) + ' / ' + reels.length
  frame.title = title.textContent
  by('openReel').href = url
  list.hidden = true
  player.hidden = false
  frame.src = url + 'embed/'
  dialog.scrollTop = 0
  by('filmBack').focus()
}
reels.forEach((id, i) => {
  const button = document.createElement('button')
  button.className = 'filmCard'
  button.innerHTML = '<span>▶</span><strong>Rolka ' + String(i+1).padStart(2,'0') +
    '</strong><small>INSTAGRAM</small>'
  button.onclick = () => show(i)
  list.append(button)
})
by('films').onclick = () => dialog.showModal()
by('filmClose').onclick = () => dialog.close()
dialog.onclose = stop
by('filmNext').onclick = () => show(current+1)
by('filmPrev').onclick = () => show(current-1)
by('filmBack').onclick = () => {
  stop()
  list.querySelectorAll('.filmCard')[current].focus()
}
dialog.oncancel = event => {
  if (!player.hidden) {
    event.preventDefault()
    by('filmBack').click()
  }
}
by('filmIntro').onclick = () => {
  by('summer').addEventListener('close', () => by('filmIntro').focus(), {once:true})
  by('summerReplay').click()
}
