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
const names = {1:'Intro gry',4:'Maniek i klocki',7:'Jak powstawał tor w Tomaszowie'}

function stop() {
  dialog.classList.remove('watching')
  frame.removeAttribute('src')
  player.hidden = true
  list.hidden = false
}
const reelURL = i => 'https://www.instagram.com/reel/' + reels[i][0] + '/'
function show(index) {
  current = (index + reels.length) % reels.length
  const url = reelURL(current)
  by('openReel').href = url
  title.textContent = names[current] || 'Podgląd · ' + reels[current][1].slice(0,6)
  frame.title = title.textContent
  dialog.classList.add('watching')
  list.hidden = true
  player.hidden = false
  frame.src = url + 'embed/'
  dialog.scrollTop = 0
  if(!dialog.contains(document.activeElement)||list.contains(document.activeElement)) by('filmBack').focus({preventScroll:true})
}
reels.forEach(([,date], i) => {
  const card = document.createElement('div')
  card.className = 'filmCard'
  const number=String(i<4?i+1:i).padStart(2,'0')
  const label = names[i] || 'Rolka '+number
  if(i===4) card.id='filmManiek'
  card.innerHTML='<div><strong>'+label+'</strong><small>'+date+'</small></div>'
  const button = document.createElement('button')
  button.dataset.reel=i
  button.textContent='▶ Oglądaj w grze'
  button.setAttribute('aria-label','Oglądaj w grze · '+label)
  button.onclick = () => show(i)
  const link = document.createElement('a')
  link.textContent='Otwórz na Instagramie ↗'
  link.setAttribute('aria-label','Otwórz na Instagramie · '+label)
  link.href=reelURL(i)
  link.target='_blank'
  link.rel='noopener noreferrer'
  card.append(button,link)
  if(i===4) list.insertBefore(card,list.querySelector('.filmSection'))
  else list.append(card)
})

by('films').onclick = () => {dialog.showModal();dialog.scrollTop=0}
by('filmClose').onclick = () => dialog.close()
// The close event comes late; by then another reel may already be open.
dialog.onclose = () => {if(!dialog.open)stop()}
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
// The public game plays these two films from Instagram, where their music is licensed.
document.addEventListener('rolka', ({detail}) => {
  const index = reels.findIndex(r => r[0]===detail)
  if(index<0)return
  if(!dialog.open)dialog.showModal()
  show(index)
})
by('filmIntro').onclick = () => {
  if('publiczna' in document.documentElement.dataset)return show(1)
  by('summer').addEventListener('close', () => by('filmIntro').focus(), {once:true})
  by('summerReplay').click()
}
