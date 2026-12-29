// Planar acceleration in the vehicle frame. Rotate the previous velocity
// into the current frame before differencing, also for donuts and reverse.
export function updateLoads(c, speed, slip, heading, dt) {
  const turn = c.heading - heading + slip
  const v = c.reverse ? -c.speed : c.speed
  const ax = (v * Math.cos(c.slip) - speed * Math.cos(turn)) / (dt * 9.81)
  const ay = (speed * Math.sin(turn) - v * Math.sin(c.slip)) / (dt * 9.81)
  const k = 1 - Math.exp(-dt * 12)
  c.longG = (c.longG || 0) * (1-k) + ax * k
  c.latG = (c.latG || 0) * (1-k) + ay * k
}

// The dot shows the driver's apparent load, opposite to acceleration.
// Inner ring 0.75 g, outer ring 1.5 g. Numeric readout is not clipped.
export function drawLoads(ctx,c,w,h) {
  const x = c.latG || 0, y = c.longG || 0
  const mag = Math.hypot(x,y), scale = 40 / Math.max(1.5,mag)
  const k = Math.min(1.12,h/530,w/490)
  const color = mag > 1 ? '#ffb749' : '#67ffdf'
  ctx.save()
  ctx.translate(.96*w-47*k, Math.max(h*.49, 146+45*k))
  ctx.scale(k,k)
  function circle(x,y,r,fill) {
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    if(fill){ctx.fillStyle=fill;ctx.fill()}else ctx.stroke()
  }
  ctx.lineWidth=1.5
  ctx.strokeStyle='#c4e7ff80'
  circle(0,0,45,'#061322df')
  circle(0,0,40);circle(0,0,20)
  ctx.beginPath();ctx.moveTo(-40,0);ctx.lineTo(40,0)
  ctx.moveTo(0,-40);ctx.lineTo(0,40);ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=2
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-x*scale,y*scale);ctx.stroke()
  circle(-x*scale,y*scale,5,color)
  ctx.fillStyle='#061322ec';ctx.fillRect(-34,44,68,21)
  ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.fillStyle=color
  ctx.fillText(mag.toFixed(2).replace('.',',')+' G',0,60)
  ctx.restore()
}
