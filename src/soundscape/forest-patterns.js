// Flight phrases and leaf gusts share the palette chosen in the editor.
// Transparency at the ends lets the traces dissolve into the photograph.
const tau=Math.PI*2;
const fade=u=>Math.sin(Math.PI*u);

export function featheredPaint(ctx,color,x1,y1,x2,y2){
  const paint=ctx.createLinearGradient(x1,y1,x2,y2);
  for(const [at,alpha] of [[0,'00'],[.12,'3c'],[.32,'cc'],[.53,'ff'],[.77,'ab'],[.93,'28'],[1,'00']]){
    paint.addColorStop(at,color+alpha);
  }
  return paint;
}

function glint(ctx,x,y,r,alpha,color){
  ctx.globalAlpha=alpha;
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'#fff');light.addColorStop(.22,color+'dc');light.addColorStop(1,color+'00');
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
}

export function birdsong(ctx,bins,t,{color,opacity,strength},layers){
  // Each pair of fans represents a phrase and its softer harmonics.
  // Different bins open individual filaments when the whistle changes pitch.
  const pitch=Math.max(...bins.subarray(18,70))/255;
  const lift=(.32+pitch*.68)*strength;
  const wings=layers+5;
  for(let echo=1;echo>=0;echo--){
    ctx.save();
    ctx.translate(echo?-19:0,echo?12:0);
    ctx.scale(echo?.83:1,echo?.83:1);
    for(const side of [-1,1]){
      const ink=featheredPaint(ctx,color,0,2,side*125,-45);
      for(let i=0;i<wings;i++){
        const u=i/(wings-1),harmonic=bins[18+Math.floor(u*58)]/255;
        const span=side*(53+68*u+9*Math.sin(t*1.7+u*4));
        const tipY=-12-34*u-lift*26+12*Math.sin(t*2.3+u*3+side*.35);
        ctx.strokeStyle=ink;ctx.lineWidth=i%4===0?1.7:.85;
        ctx.globalAlpha=opacity*(echo?.22:.52+.29*harmonic);
        ctx.beginPath();
        ctx.moveTo(side*4,7+u*5);
        ctx.bezierCurveTo(span*.36,20+16*u,span*.55,tipY-30-14*harmonic,span,tipY);
        ctx.bezierCurveTo(span*.74,tipY-6,span*.45,9+6*u,side*4,7+u*5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.shadowBlur=0;
  for(let i=0;i<layers;i++){
    const u=(t*(.23+pitch*.16)+i*.618)%1;
    const x=(u-.5)*180+7*Math.sin(i*5.3),y=3-54*Math.sin(u*Math.PI)+12*Math.sin(i*4.1+t*.8);
    glint(ctx,x,y,2+4*(bins[22+i*3]/255),opacity*fade(u)*.9,color);
  }
  glint(ctx,0,9,6+pitch*10,opacity*(.45+pitch*.4),color);
}

export function leaves(ctx,bins,t,{color,opacity,strength},layers){
  const rustle=Math.max(...bins.subarray(12,64))/255;
  const gust=(.35+.65*rustle)*strength;

  // Flight paths cross in depth, bow outward and narrow back into the air.
  for(let i=0;i<layers+4;i++){
    const phase=i*2.4,span=90+26*Math.sin(phase+t*.35);
    ctx.strokeStyle=featheredPaint(ctx,color,-span,0,span,0);
    ctx.beginPath();
    for(let j=0;j<=56;j++){
      const u=j/56,a=u*tau*1.3-t*1.3+phase;
      const x=(2*u-1)*span+11*Math.cos(a)*fade(u);
      const y=-x*.14+fade(u)*(Math.sin(a)*(.55+gust)*19+10*Math.sin(u*7-t));
      if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.globalAlpha=opacity*(.16+.19*(1+Math.cos(phase))*.5);ctx.lineWidth=.75+(i%3)*.32;ctx.stroke();
  }
}
