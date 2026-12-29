// The shared run is drawn once, ending at the single fork for each map.
const pi=Math.PI
const line=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function cubic(a,b,c,d,t){
  const mid=line(b,c,t)
  return line(line(line(a,b,t),mid,t),line(mid,line(c,d,t),t),t)
}
function coil(x,z,r,a,y){return [x+r*Math.cos(a),y,z+r*Math.sin(a)]}
export const fork=twin=>twin?.065:.57
export const splitProgress=twin=>twin?.035:.53

function twinPath(l,t){
  if(t<.065)return cubic([0,10.6,-2.85],[0,9.5,-2.85],[0,9.28,-1.78],[0,9.1,-1.45],t/.065)
  let p
  if(t<.12)p=cubic([0,9.1,-1.45],[0,8.86,-.88],[.69,8.78,-.8],[.69,8.51,.31],(t-.065)/.055)
  else if(t<.95){
    const a=(t-.12)/.83
    p=coil(2.76,.31,2.07,pi*(1-8.5*a),8.51-7.39*a)
  }else p=cubic([2.76,1.12,2.38],[3.56,.99,2.38],[3.25,.84,3.7],[3.25,.65,4.74],(t-.95)/.05)
  if(l===0)p[0]*=-1
  return p
}
export function route(l,t,twin=false){
  if(twin)return twinPath(l,t)
  if(t<.025)return cubic([-1.49,10.68,2.22],[-1.49,9.64,2.22],[-1.56,9.48,2.22],[-2.42,9.42,2.22],t/.025)
  // Both balls traverse the entire upper helix, bridge and middle coil.
  if(t<.375){
    const a=(t-.025)/.35
    return coil(-2.42,0,2.22,pi*(.5+5*a),9.42-2.85*a)
  }
  if(t<.43)return cubic([-2.42,6.57,-2.22],[-.55,6.37,-2.22],[.05,6.19,-3.88],[2.22,6.08,-3.88],(t-.375)/.055)
  if(t<.57){
    const a=(t-.43)/.14
    return coil(2.22,-2.18,1.7,pi*(-.5+2.5*a),6.08-1.23*a)
  }
  // One Y junction. Neither branch rejoins the other.
  if(l===0){
    if(t<.598){
      const a=(t-.57)/.028
      return coil(2.22,-2.18,1.7,pi*.5*a,4.85-.27*a)
    }
    if(t<.66)return cubic([2.22,4.58,-.48],[.23,4.42,-.48],[.0,4.33,-2.22],[-2.42,4.22,-2.22],(t-.598)/.062)
    if(t<.96){
      const a=(t-.66)/.3
      return coil(-2.42,0,2.22,-pi*(.5+4.84*a),4.22-3.23*a)
    }
    return cubic(coil(-2.42,0,2.22,-5.34*pi,.99),[-2.58,.91,2.46],[-3.34,.8,3.58],[-3.34,.65,4.76],(t-.96)/.04)
  }
  if(t<.638)return cubic([3.92,4.85,-2.18],[3.92,4.6,-.96],[3.92,4.26,1.14],[3.92,4.08,2.18],(t-.57)/.068)
  if(t<.96){
    const a=(t-.638)/.322
    return coil(2.22,2.18,1.7,pi*4.5*a,4.08-3.07*a)
  }
  return cubic([2.22,1.01,3.88],[1.71,.92,3.88],[1.6,.81,4.26],[1.6,.65,4.94],(t-.96)/.04)
}
export function rail(l,t,offset,twin=false){
  const p=route(l,t,twin)
  if(!offset)return p
  const a=route(l,t-.0001,twin),b=route(l,t+.0001,twin)
  const x=b[2]-a[2],z=a[0]-b[0],k=Math.hypot(x,z)||1
  return [p[0]+offset*x/k,p[1],p[2]+offset*z/k]
}
// Repeated support columns around each helix, sampled at the same angle
// on successive revolutions. Negative angular travel reverses the lateral offset.
export function supports(twin){
  const coils=twin?[[0,.12,.95,4.25,-1],[1,.12,.95,4.25,1]]:
    [[0,.025,.375,2.5,1],[0,.43,.57,1.25,-1],[0,.66,.96,2.42,-1],[1,.638,.96,2.25,1]]
  const columns=[]
  for(const [l,start,end,turns,sign] of coils){
    const step=(end-start)/turns
    for(let i=0;i<4;i++){
      const t=start+step*(.12+i*.25),p=rail(l,t,.43*sign,twin)
      const braces=[]
      for(let u=t;u<end;u+=step)braces.push(route(l,u,twin))
      columns.push({p,braces})
    }
  }
  return columns
}
export function distances(l,twin=false){
  const samples=[0]
  let a=route(l,0,twin)
  for(let i=1;i<=3000;i++){
    const b=route(l,i/3000,twin)
    samples.push(samples[i-1]+Math.hypot(...b.map((v,k)=>v-a[k])))
    a=b
  }
  // Use identical timing on the common rail, even for unequal exit paths.
  const join=samples[Math.round(fork(twin)*3000)],fraction=splitProgress(twin)
  let j=1
  return Array.from({length:1001},(_,i)=>{
    const u=i/1000
    const d=u<=fraction?join*u/fraction:join+(samples[3000]-join)*(u-fraction)/(1-fraction)
    while(j<3000&&samples[j]<d)j++
    return (j-1+(d-samples[j-1])/(samples[j]-samples[j-1]))/3000
  })
}
