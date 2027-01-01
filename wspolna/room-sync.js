// Milliseconds between request starts. A peer can request faster updates
// (e.g. one-way P2P loss), but never a slower local safety interval.
export function period(direct, demand, peer) {
 if(!direct || peer===140)return 140
 if(demand===170 || peer===170)return 170
 if(demand===450 || peer===450)return 450
 return 2000
}

// Schedule one request only. While waiting, recheck local state without HTTP.
// A shorter interval can advance a pending poll, never postpone it.
export function schedule(run, delay, sent, interval, now=()=>performance.now(), later=setTimeout, cancel=clearTimeout){
 let done=false,timer
 const due=now()+delay
 function fire(){
  if(done)return
  done=true
  cancel(timer)
  run()
 }
 function tick(){
  if(done)return
  const wait=Math.min(due,sent+interval())-now()
  if(wait<=0)return fire()
  timer=later(tick,Math.min(50,wait))
 }
 timer=later(tick,Math.min(delay,50))
 return {fire,stop(){done=true;cancel(timer)}}
}
