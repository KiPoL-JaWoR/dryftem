// Body heading minus velocity heading is slip. Front wheels point along
// velocity in a slide. Keep tyre forces and the steering input independent.
function ramp(x,a,b){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
const views=new WeakMap()
export function wheelView(car,pro){
 if(car.easy)return car
 const slip=Math.abs(car.slip)
 // During a transition follow lateral travel even through the dead zone.
 const crossing=ramp(car.transferTime||0,0,.15)
 if(car.reverse||car.speed<=1.5||(!crossing&&slip<=.045)||slip>=2.25)return car
 // Don't fight the normal slip of a bicycle-model turn at parking speed.
 const moving=ramp(car.speed,3,6)
 const sideways=Math.max(crossing,ramp(slip,.045,.155))
 const donut=ramp(slip,.35,.64)*ramp(car.speed,1.5,3)
 const weight=Math.max(moving*sideways,donut)*(1-ramp(slip,1.63,2.25))*((car.setup?.counter??100)/100)
 if(!weight)return car
 const lock=(car.setup?.steerDeg??40)*Math.PI/180
 const target=Math.max(-lock,Math.min(lock,-car.slip))
 let view=views.get(car)
 if(!view){
  view=Object.create(car)
  view.wheelAngles=[0,0,0,0]
  views.set(car,view)
 }
 const front=view.wheelAngles
 front[0]=car.wheelAngles[0]*(1-weight)+target*weight
 front[2]=car.wheelAngles[2]*(1-weight)+target*weight
 view.steering=car.steering*(1-weight)+target*weight
 return view
}
// Send the front axle mean and left angle in the existing 13-number packet.
export function partnerWheels(mean,left){
 return [left,0,2*mean-left,0]
}
