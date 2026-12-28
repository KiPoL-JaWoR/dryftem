// Only contact Instagram after the player selects a reel.
const reels = [
  ['DhdwqhIIKcX','27 GRU 2026'], ['DhVWMpYoDck','24 GRU 2026'],
  ['DhQD5sVIyQt','22 GRU 2026'], ['Dg5YKFOIa9Q','13 GRU 2026'],
  ['Dd04sT3o8bZ','28 WRZ 2026'], ['DdYMa5NoZ90','16 WRZ 2026'],
  ['DcYBoa2IGE8','23 SIE 2026'], ['DYEsFAyo_lM','08 MAJ 2026'],
  ['DUV26xyiPt0','04 LUT 2026']
]
const by = id => document.getElementById(id)
const dialog = by('gallery'), player = by('reelPlayer'), list = by('filmList')
const frame = by('reelFrame'), title = by('filmNumber')
let current = 0

function stop() {
  dialog.classList.remove('watching')
  frame.removeAttribute('src')
  player.hidden = true
  list.hidden = false
}
function show(index) {
  current = (index + reels.length) % reels.length
  const url = 'https://www.instagram.com/reel/' + reels[current][0] + '/'
  title.textContent = current===4 ? 'Maniek i klocki' : 'Podgląd · ' + reels[current][1].slice(0,6)
  frame.title = title.textContent
  dialog.classList.add('watching')
  list.hidden = true
  player.hidden = false
  frame.src = url + 'embed/'
  dialog.scrollTop = 0
  if(!dialog.contains(document.activeElement)||list.contains(document.activeElement)) by('filmBack').focus({preventScroll:true})
}
reels.forEach(([,date], i) => {
  const button = document.createElement('button')
  button.className = 'filmCard'
  const number=String(i<4?i+1:i).padStart(2,'0')
  button.setAttribute('aria-label',i===4?'Maniek i klocki · Odtwórz w grze':'Podgląd '+number+' · '+date)
  button.dataset.reel=i
  if(i===4){
    button.id='filmManiek'
    button.innerHTML='<small>▶ &nbsp; ROLKA</small><strong>Maniek i klocki</strong><small>28 WRZ 2026</small>'
  } else {
    button.innerHTML='<strong>'+number+'</strong><small>'+date+'</small>'
  }
  button.onclick = () => show(i)
  if(i===4) list.insertBefore(button,list.querySelector('.filmSection'))
  else list.append(button)
})

by('films').onclick = () => {dialog.showModal();dialog.scrollTop=0}
by('filmClose').onclick = () => dialog.close()
dialog.onclose = stop
by('filmNext').onclick = () => show(current+1)
by('filmPrev').onclick = () => show(current-1)
by('filmBack').onclick = () => {
  stop()
  list.querySelector('[data-reel="'+current+'"]').focus()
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
