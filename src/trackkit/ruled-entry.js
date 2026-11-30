// Coordinates are measured on the original 545 × 771 stationery artwork.
// Mood Chord and Song List have sideways rules, so rotate their writing field.
const rules={
  2:{x:56,y:200,step:34.9,length:430,rows:14},
  3:{x:72,y:525,step:37.2,length:413,rows:8,sideways:true},
  4:{x:188,y:144,step:34.9,length:320,rows:13},
  5:{x:78,y:694,step:37.1,length:570,rows:8,sideways:true},
  6:{x:50,y:194,step:34.9,length:431,rows:12}
};
export function alignEntry(book,text,page){
  const r=rules[page],pen=document.createElement('canvas').getContext('2d');
  function fit(){
    const scale=book.clientWidth/545,step=r.step*scale,size=step*.79;
    text.style.fontSize=size+'px';text.style.lineHeight=step+'px';pen.font=getComputedStyle(text).fontSize+' "Tea Story Handwriting"';
    const m=pen.measureText('Ag');
    const baseline=(step+m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2;
    const offset=(Number.isFinite(baseline)?baseline:step*.78)+scale*2;
    Object.assign(text.style,{left:(r.x*scale-(r.sideways?offset:0))+'px',top:(r.y*scale-(r.sideways?0:offset))+'px',width:r.length*scale+'px',height:r.rows*step+'px',transform:r.sideways?'rotate(-90deg)':'none'});
    text.onscrollend=()=>{text.scrollTop=Math.round(text.scrollTop/step)*step;};
  }
  const observer=new ResizeObserver(fit);observer.observe(book);fit();
  document.fonts.ready.then(()=>{if(text.isConnected)fit();});
  return ()=>observer.disconnect();
}
