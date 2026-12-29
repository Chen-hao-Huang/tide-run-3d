// Scenery layer. Coordinates are in CSS pixels so the shore keeps its scale
// when the device's pixel ratio changes.
export function lagoon(ctx,w,h,mobile,home,canyon){
  const c=ctx, unit=Math.min(w,h), horizon=h*(mobile?.202:.225)
  let seed=748
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function gradient(y,Y,...colors){
    let g=c.createLinearGradient(0,y,0,Y)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function oval(x,y,a,b,col){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()
  }
  function poly(col,...coords){
    c.fillStyle=col;c.beginPath()
    for(let k=0;k<coords.length;k+=2)c.lineTo(coords[k],coords[k+1])
    c.closePath();c.fill()
  }
  c.fillStyle=gradient(0,horizon,'#148bf0','#4accff','#b4f6ff');c.fillRect(0,0,w,horizon+1)
  if(canyon){
    c.fillStyle=gradient(0,horizon,'#8e559a','#ff8581','#ffca6d')
    c.fillRect(0,0,w,horizon)
    oval(.36*w,.142*h,.053*unit,.053*unit,'#ffe998')
  }
  function cloud(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s)
    c.fillStyle=gradient(-55,5,'#fff','#fff','#d4f5ff')
    c.beginPath();c.moveTo(-100,0)
    c.quadraticCurveTo(-94,-11,-71,-11);c.bezierCurveTo(-71,-29,-53,-37,-40,-31)
    c.bezierCurveTo(-20,-82,28,-65,32,-29);c.bezierCurveTo(55,-41,70,-27,71,-12)
    c.quadraticCurveTo(95,-12,103,0);c.closePath();c.fill()
    oval(-98,4,25,2,'#fff9');oval(86,7,34,2,'#fffc')
    c.restore()
  }
  for(const [x,y,s] of [[.02,.114,1.1],[.34,.064,.48],[.58,.145,.94],[.88,.093,.86],[1,.157,1.1],[.16,.19,.68]]){
    cloud(x*w,y*h,s*unit/550)
  }
  for(let k=0;k<2;k++){
    for(let i=0;i<w+unit*.25;){
      const r=unit*(.055+rand()*.12), y=horizon- r*(.1+rand()*.62)
      c.fillStyle=canyon?(k?'#a34951':'#e26b4c'):k?'#41baca':'#77d4e3';c.beginPath();c.moveTo(i-r*1.4,horizon)
      c.bezierCurveTo(i-r*.43,horizon,i-r*.66,y,i-r*.25,y+r*.05)
      c.bezierCurveTo(i,y-r*.18,i+r*.2,y,i+r*.32,y+r*.06)
      c.bezierCurveTo(i+r*.7,y+r*.35,i+r*.6,horizon,i+r*1.4,horizon);c.fill()
      i+=r*(1.3+rand()*2)
    }
  }
  c.fillStyle=gradient(horizon,h,'#139ee1','#19d5e1','#0ad6cd','#00bfc6','#008ec0','#0575b4');c.fillRect(0,horizon,w,h)
  if(canyon){
    c.fillStyle=gradient(horizon,h,'#f6a352','#ea8443','#833b37','#442c44')
    c.fillRect(0,horizon,w,h)
  }
  c.fillStyle='#cbffff';c.fillRect(0,horizon,w,1.6)
  // Distorted cells of refracted light under the water.
  for(let i=0;i<Math.ceil(280*w/h);i++){
    const f=rand(),x=rand()*w,y=horizon+f*(h-horizon),r=unit*(.002+.07*f)*(.5+rand())
    poly(i%2?'#b9fffa10':'#005d9d0c',x-r,y,x-r*.2,y-r*.42,x+r,y-r*.21,x+r*.6,y+.3*r,x-.5*r,y+.25*r)
  }
  for(let i=0;i<Math.ceil(230*w/h);i++){
    let f=rand()**1.5,x=w*rand(),y=horizon+f*(h-horizon)
    oval(x,y,unit*(.007+.04*rand()),(.5+f)*unit*.0018,i%4===0?'#c9ffff65':'#8efffe3a')
  }
  function palm(x,y,s,flip){
    c.save();c.translate(x,y);c.scale(s*flip,s)
    for(let i=0;i<13;i++){
      let t=i/13, a=t*26+Math.sin(t*3)*9,b=-i*8,l=6-2*t
      poly('#804324',a-l,b,a+l,b,a+l+2,b-10,a-l+3,b-10)
      poly(i%2?'#c66b29':'#e38a37',a-l,b-1,a+.5,b-2,a+3,b-10,a-l+3,b-10)
    }
    c.translate(26,-102)
    for(const [angle,len,top,bot] of [[-3.14,68,'#197943','#015843'],[-2.6,62,'#98de28','#37ae30'],[-1.45,46,'#bde91d','#71cb27'],[-.8,63,'#a5e020','#40b42a'],[-.16,72,'#5ec627','#118544'],[.48,55,'#2bb139','#08704a'],[2.35,60,'#88d920','#30a137']]){
      c.save();c.rotate(angle);c.scale(len/60,angle<-2||angle>2?-1:1)
      c.fillStyle=top;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(8,-24,52,-21,60,12);c.quadraticCurveTo(33,-11,0,0);c.fill()
      poly(bot,0,0,23,-9,40,-5,60,12,45,6,39,1,41,6,28,3,23,-2,24,3,11,4)
      c.restore()
    }
    oval(4,6,6,8,'#a05220');oval(-5,5,5,6,'#d6761a');c.restore()
  }
  function rock(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s)
    oval(0,3,34,7,'#d2fffe92')
    poly('#466982',-28,1,-19,-19,-4,-29,15,-23,27,-4,19,5,-10,7)
    poly('#798fa0',-28,1,-19,-19,-4,-29,3,-12,-10,7)
    poly('#aac0c1',-19,-19,-4,-29,15,-23,3,-12)
    c.restore()
  }
  function isle(x,y,s,d){
    c.save();c.translate(x,y);c.scale(s*d,s)
    if(canyon){
      for(let i=0;i<3;i++){
        let x=i*82-96,H=[96,146,77][i]
        poly('#8b3b35',x-72,0,x-41,-H,x+20,-H,x+39,-42,x+71,0)
        poly('#d9562b',x-72,0,x-41,-H,x-10,-H,x-24,0)
        poly('#ff9443',x-47,-H,x+18,-H,x+24,-H+12,x-50,-H+12)
        poly('#ff9443',x-57,-H*.5,x-17,-H*.5,x-20,-H*.5+8,x-61,-H*.5+8)
      }
      c.strokeStyle='#267960';c.lineWidth=15;c.lineCap='round'
      c.beginPath();c.moveTo(58,16);c.lineTo(58,-37);c.moveTo(58,1);c.lineTo(39,-1);c.lineTo(39,-20);c.stroke()
      c.restore();return
    }
    oval(-7,9,165,30,'#61ffdc66');oval(0,4,151,24,'#c6ffff')
    oval(0,0,144,22,'#f7b459');oval(0,-5,141,22,'#ffe397')
    rock(-88,-7,1.4);rock(-42,-14,1.9);rock(90,-5,.72)
    palm(44,-7,.96,1);palm(-8,-9,1.32,-1)
    for(let i=0;i<12;i++){
      let a=rand()*165-93,r=rand()*16+10
      oval(a,-14,r,r*.7,'#0fa444');oval(a-3,-19,r*.91,r*.58,'#84d11c')
    }
    rock(-114,2,.58);rock(115,2,.64)
    c.restore()
  }
  const base=unit/750
  isle(0,horizon+h*.081,base*.99,1)
  isle(w,horizon+.16*h,base*1.42,-1)
  if(!mobile){isle(.43*w,horizon+h*.012,base*.4,-1);rock(w*.915,h*.5,base*.63);rock(w*.944,h*.514,base*.39)}
  // Windblown seabirds.
  for(let [x,y,s] of [[.425,.11,1],[.456,.081,.64],[.39,.089,.51],[.8,.133,.62]]){
    c.save();c.translate(x*w,y*h);c.rotate(-.18);c.scale(base*s,base*s)
    c.strokeStyle='#1975ab';c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(-15,-6);c.quadraticCurveTo(-4,-7,0,0);c.quadraticCurveTo(4,-7,15,-6);c.stroke();c.restore()
  }
  for(let i=0;i<36;i++){
    const x=rand()*w,y=horizon+rand()*(h-horizon),s=(.4+rand())*base*6
    poly('#ffffffce',x,y-s*1.6,x+s*.24,y-s*.2,x+s,y,x+s*.24,y+s*.2,x,y+s*1.6,x-s*.24,y+s*.2,x-s,y,x-s*.24,y-s*.2)
  }
  if(!mobile && home){
    const g=c.createRadialGradient(w*.2,h*.63,0,w*.2,h*.63,h*.38)
    g.addColorStop(0,'#00548b63');g.addColorStop(1,'#00548b00');c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  if(canyon)return
  for(let d of [1,-1]){
    c.save();c.translate(d===1?0:w,h);c.scale(d*base*(mobile?.88:1.35),base*(mobile?.88:1.35))
    for(const [angle,col,light] of [[-.98,'#006151','#009c54'],[-.64,'#039146','#80d72a'],[-.27,'#006756','#21b540'],[.07,'#004f4d','#008843']]){
      c.save();c.translate(-45,28);c.rotate(angle)
      poly(col,0,0,43,-32,102,-44,151,-28,119,-18,98,-17,106,-11,75,2,62,-1,68,6,36,14)
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(74,-80,151,-28);c.quadraticCurveTo(83,-45,0,0);c.fillStyle=light;c.fill();c.restore()
    }
    c.restore()
  }
}
