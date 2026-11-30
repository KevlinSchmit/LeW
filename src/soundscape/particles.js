import {birdsong, leaves, featheredPaint} from './forest-patterns.js';

// Shapes follow the energy in the part of the recording where the source
// is most audible. All geometry is in local coordinates around its source.
const tau = Math.PI * 2;
function band(bins, first, last) {
  let sum = 0;
  for (let i=first; i<last; i++) sum += bins[i];
  return sum / (255*(last-first));
}

export function drawSound(ctx, bins, time, {index,color,opacity,strength,shape,density}) {
  const t=time/1000;
  const low=band(bins,1,9), mid=band(bins,9,50), high=band(bins,25,110);
  const layers=5+Math.round(density*.10);
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.strokeStyle=ctx.fillStyle=ctx.shadowColor=color;
  ctx.shadowBlur=4;
  ctx.lineCap='round';
  function stroke(alpha,width,trace){
    ctx.globalAlpha=opacity*Math.min(1,alpha);ctx.lineWidth=width;
    ctx.beginPath();trace();ctx.stroke();
  }
  function wave(n,width,amplitude,frequency,tilt=0){
    const span=width*(.91+.09*Math.sin(n*2.4+t*.36));
    ctx.strokeStyle=featheredPaint(ctx,color,-span/2,0,span/2,0);
    for(let j=0;j<=64;j++){
      const u=j/64, x=(u-.5)*span;
      const y=(n-layers/2)*2.7+tilt*x+amplitude*Math.sin(u*frequency-t*2+n*.21)*Math.sin(u*Math.PI);
      if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
  }
  if(shape==='Orb'){
    for(let n=0;n<layers;n++)stroke(.65,1.4,()=>ctx.ellipse(0,0,47+mid*28,12+n*2.6,t*.4+n*.27,0,tau));
  }else if(index===1 && shape==='Source pattern'){
    // Tiny eddies form around rocks, widen, and trail downstream.
    for(let n=0;n<layers;n++){
      const u=(t*.48+n*.618)%1;
      const x=(n%4-1.5)*35+u*24,y=(n%3-1)*9-x*.14;
      const radius=4+u*(16+mid*11);
      stroke((1-u)*(.85+mid*.3),1.6,()=>ctx.ellipse(x,y,radius,radius*.36,-.12,0,tau));
      ctx.globalAlpha=opacity*Math.sin(u*Math.PI)*.87;
      ctx.beginPath();ctx.arc(x+radius,y-1,1.6+mid*2,0,tau);ctx.fill();
    }
  }else if(index===2 && shape==='Source pattern'){
    leaves(ctx,bins,t,{color,opacity,strength},layers);
  }else if(shape==='Ribbon'||index===8){
    for(let n=0;n<layers;n++){
      const amplitude=(index===8?28:15)+low*25*strength;
      stroke(.44+mid*.5,n%3===0?2.4:1.2,()=>wave(n,210,amplitude,index===8?4:6));
    }
  }else if(index===0){
    birdsong(ctx,bins,t,{color,opacity,strength},layers);
  }else if(index===3||index===7||index===9){
    // Falling rain, hard bouncing hail, and isolated circular drop impacts.
    for(let n=0;n<layers;n++){
      const phase=(t*(index===9?.44:1.05)+n*.618)%1,x=(n*53%151)-75,z=(n%3-1)*9;
      if(phase<.62 && index!==9){
        const y=-68+phase*105;
        stroke(.68, index===7?3:1.4,()=>{ctx.moveTo(x,y);ctx.lineTo(x-2,y+(index===7?2:9+high*12));});
      }else{
        const u=index===9?phase:(phase-.62)/.38;
        if(index===7)stroke(1-u,2,()=>ctx.arc(x+u*14,z-Math.sin(u*Math.PI)*19,2,0,tau));
        else stroke((1-u)*(.65+mid*.55),1.6,()=>ctx.ellipse(x,z,2+u*(index===9?35:14),1+u*6,0,0,tau));
      }
    }
  }else if(index===6||index===4){
    if(index===6)ctx.strokeStyle=featheredPaint(ctx,color,-96,0,96,0);
    // Bark transients radiate in compact fronts; thunder stretches into a low jagged trace.
    for(let n=0;n<layers;n++){
      if(index===4){
        const u=(t*.95+n/layers)%1;
        const height=(8+u*94)*Math.sin(.88);
        ctx.strokeStyle=featheredPaint(ctx,color,0,4-height,0,4+height);
        stroke((1-u)*(.24+mid),1+mid*3,()=>ctx.arc(-42,4,8+u*94,-.88,.88));
      }else stroke(.3+low*.65,1.3+low*1.6,()=>{
        for(let j=0;j<49;j++){
          const x=(j-24)*4,y=(bins[1+j%13]/255)*Math.sin(j*2.2-t*3+n*.14)*28+(n-layers/2)*2;
          if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
      });
    }
  }else{
    // A purr is a close, continuous vibration with a slower breathing envelope.
    for(let n=0;n<layers;n++)stroke(.38+low*.5,1.4,()=>wave(n,128,5+low*15*strength,39+Math.sin(t)*3));
  }
  ctx.restore();
}
