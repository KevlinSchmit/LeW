// Render a narrow field of view into a wide-angle photograph. The inverse
// camera rotation below also projects the sound marker into the same space.
const fov = .68;
const extent = 1.23;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export function createHabitat() {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl', {alpha:false, antialias:false});
  let lastPhoto, yaw = 0, pitch = 0, targetX = 0, targetY = 0;
  let rotation, dimensions, motion;
  if (gl) {
    const program = gl.createProgram();
    function shader(type, source) {
      const part = gl.createShader(type);
      gl.shaderSource(part, source); gl.compileShader(part);
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
      gl.attachShader(program, part);
    }
    shader(gl.VERTEX_SHADER, 'attribute vec2 point; varying vec2 xy; void main(){xy=point;gl_Position=vec4(point,0.,1.);}');
    shader(gl.FRAGMENT_SHADER, `precision highp float;
      varying vec2 xy; uniform sampler2D scene; uniform vec2 angles, aspect, clock;
      void main(){
        vec3 p=vec3(xy.x*${fov},xy.y*${fov}/aspect.x,1.);
        float a=angles.x,b=angles.y;
        p.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*p.yz;
        p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
        vec2 uv=.5+vec2(p.x,-p.y*aspect.y)/(2.*${extent}*p.z);
        // The stream occupies the lower-right channel. Feather the motion
        // into its banks so solid rocks and tree trunks stay still.
        float water=smoothstep(.56,.66,uv.y)*smoothstep(.40,.48,uv.x)*clock.y;
        uv.x+=water*.0019*sin(uv.y*220.-clock.x*2.5);
        uv.y+=water*.0014*sin(uv.x*93.+uv.y*100.-clock.x*1.9);
        float leaves=(1.-smoothstep(.12,.50,uv.y))*smoothstep(.20,.46,abs(uv.x-.5))*clock.y;
        uv.x+=leaves*.0011*sin(uv.y*48.+clock.x*1.1);
        gl_FragColor=texture2D(scene,uv);
      }`);
    gl.linkProgram(program); gl.useProgram(program);
    const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(program,'point'); gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    for(const filter of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    rotation=gl.getUniformLocation(program,'angles'); dimensions=gl.getUniformLocation(program,'aspect'); motion=gl.getUniformLocation(program,'clock');
  }
  return {
    look(x,y){targetX=Math.max(-1,Math.min(1,x))*.245; targetY=Math.max(-1,Math.min(1,y))*.13;},
    reset(){yaw=pitch=targetX=targetY=0;},
    draw(ctx,img,time,stream){
      yaw+=(targetX-yaw)*.13; pitch+=(targetY-pitch)*.13;
      const w=ctx.canvas.width,h=ctx.canvas.height;
      if(gl && !gl.isContextLost()){
        if(surface.width!==w || surface.height!==h){surface.width=w;surface.height=h;gl.viewport(0,0,w,h);}
        if(img.currentSrc!==lastPhoto){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);lastPhoto=img.currentSrc;}
        gl.uniform2f(rotation,yaw,pitch);
        gl.uniform2f(dimensions,w/h,img.naturalWidth/img.naturalHeight);
        gl.uniform2f(motion,time*.001,stream&&!reduced.matches?1:0);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);ctx.drawImage(surface,0,0);
      }else{
        const scale=Math.max(w/img.width,h/img.height)*1.5;
        ctx.drawImage(img,(w-img.width*scale)/2-yaw*w*.65,(h-img.height*scale)/2+pitch*w*.65,img.width*scale,img.height*scale);
      }
      // Project the center of the photographed source into the camera.
      return {x:w*(.5-Math.tan(yaw)/(2*fov*Math.cos(pitch))),y:h*.5+w*Math.tan(pitch)/(2*fov)};
    }
  };
}
