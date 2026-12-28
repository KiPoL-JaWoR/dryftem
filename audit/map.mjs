import {useOriginal,mapDraw} from './aspal.js'
const ctx={clearRect(){},beginPath(){},moveTo(){},lineTo(){},fillRect(){},strokeRect(){},stroke(){},save(){},restore(){},translate(){},rotate(){},fill(){},closePath(){},fillText(){}}
const canvas={getContext:()=>ctx}
for(let [orig,s] of [[true,1],[true,910],[false,710]]){
 useOriginal(orig)
 let times=[]
 for(let i=0;i<220;i++){
 let t=performance.now();mapDraw(canvas,s);if(i>=20)times.push(performance.now()-t)
 }
 times.sort((a,b)=>a-b);console.log(orig,s,times[99],times[189])
}
