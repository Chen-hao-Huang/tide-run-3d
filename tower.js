// Two routes with a common upper helix, a fork to the rear or front
// coil, and a collector at the near edge of the board. Units in metres.
const pi=Math.PI
const line=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function cubic(a,b,c,d,t){
  const mid=line(b,c,t)
  return line(line(line(a,b,t),mid,t),line(mid,line(c,d,t),t),t)
}
function coil(x,z,r,a,y){return [x+r*Math.cos(a),y,z+r*Math.sin(a)]}
export function route(l,t){
  if(t<.025)return cubic([-1.49,10.68,2.22],[-1.49,9.64,2.22],[-1.56,9.48,2.22],[-2.42,9.42,2.22],t/.025)
  if(t<.485){
    const a=(t-.025)/.46
    return coil(-2.42,0,2.22,pi*(.5+5*a),9.42-3.85*a)
  }
  if(t<.562){
    const a=(t-.485)/.077
    if(l===0)return cubic([-2.42,5.57,-2.22],[-.26,5.43,-2.22],[-.5,5.14,-3.88],[2.22,4.98,-3.88],a)
    return cubic([-2.42,5.57,-2.22],[.75,5.35,-2.22],[-.92,5.04,.48],[2.22,4.87,.48],a)
  }
  if(t<.93){
    const a=(t-.562)/.368
    return coil(2.22,l?2.18:-2.18,1.7,pi*(-.5+5*a),l?4.87-3.86*a:4.98-2.56*a)
  }
  if(l===0){
    if(t<.944)return cubic([2.22,2.42,-.48],[.5,2.32,-.48],[.52,2.25,-2.22],[-2.42,2.16,-2.22],(t-.93)/.014)
    if(t<.988){
      const f=(t-.944)/.044
      return coil(-2.42,0,2.22,-pi*(.5+3*f),2.16-1.23*f)
    }
    return cubic([-2.42,.93,2.22],[-.28,.87,2.22],[-.28,.8,3.71],[-.28,.65,4.75],(t-.988)/.012)
  }
  const a=(t-.93)/.07
  return cubic([2.22,1.01,3.88],[1.14,.92,3.88],[-.28,.81,3.81],[-.28,.65,4.75],a)
}
export function side(l,t){
  const a=route(l,t-.0001),b=route(l,t+.0001)
  let x=b[2]-a[2],z=a[0]-b[0],k=Math.hypot(x,z)||1
  return [x/k,0,z/k]
}
export function rail(l,t,offset){return route(l,t).map((v,i)=>v+side(l,t)[i]*offset)}

export function distances(l){
  const samples=[0]
  let a=route(l,0)
  for(let i=1;i<=3000;i++){
    const b=route(l,i/3000)
    samples.push(samples[i-1]+Math.hypot(...b.map((v,k)=>v-a[k])))
    a=b
  }
  let j=1
  return Array.from({length:1001},(_,i)=>{
    const d=samples[3000]*i/1000
    while(j<3000&&samples[j]<d)j++
    return (j-1+(d-samples[j-1])/(samples[j]-samples[j-1]))/3000
  })
}
