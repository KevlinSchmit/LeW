export const crayons = [
  ['Lagoon','#18756b'], ['Rose','#d85079'], ['Marigold','#d99124'],
  ['Denim','#417cae'], ['Graphite','#434651']
];

export function crayonCursor(color){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="translate(2 30) rotate(-48)"><path fill="${color}" stroke="#31323b" stroke-width="1.2" d="M0 0 7-4h22v8H7Z"/><path fill="#fff0ce" d="M10-3h12v6H10z"/><path stroke="${color}" stroke-width="2" d="m12 2 4-4m0 4 4-4"/></g></svg>`;
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 2 30, crosshair';
}

// Seed each segment separately so its wax grain survives saving and repainting.
export function waxSegment(ctx,stroke,index){
  const [x,y]=stroke.points[index], [px,py]=stroke.points[Math.max(0,index-1)];
  const dx=(x-px)*600,dy=(y-py)*700;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/1.8));
  let seed=(stroke.seed+Math.imul(index+1,2654435761))>>>0;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  ctx.fillStyle=stroke.color;
  for(let i=1;i<=steps;i++){
    const cx=px*600+dx*i/steps,cy=py*700+dy*i/steps;
    for(let j=0;j<25;j++){
      const angle=random()*Math.PI*2,r=Math.sqrt(random())*6;
      ctx.globalAlpha=.23+random()*.53;
      ctx.fillRect(cx+Math.cos(angle)*r,cy+Math.sin(angle)*r*.78,.7+random()*1.8,.65+random()*1.35);
    }
  }
  ctx.globalAlpha=1;
}
