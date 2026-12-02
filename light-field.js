/* The glass is a convex, optically laminated solid. Each face has an independent
   texture basis. Sorting its faces allows the same scene to run on a 2D canvas. */
function createLightField(canvas, texture) {
  const g=canvas.getContext('2d',{alpha:false});
  const rings=[];
  const outline=[[-.435,.90],[-.32,1.19],[.22,1.26],[.445,1.055],[.53,-.80],[.315,-1.125],[-.285,-1.24],[-.505,-.968]];
  for(const [scale,z] of [[.79,-.24],[.97,-.17],[1.015,-.105],[1.035,-.035],[1.009,.045],[.984,.13],[.825,.25]]){
    rings.push(outline.map(([x,y])=>({x:x*scale+(z-.1)*.073,y:y*(.90+.10*scale),z:z+.048*x-.052*y})));
  }
  const faces=[];
  const cap=(ring,front)=>({pts:ring,kind:'face',front,layer:front?1:0,idx:0});
  faces.push(cap(rings[0],false));
  for(let k=0;k<rings.length-1;k++){
    for(let j=0;j<8;j++){
      const n=(j+1)%8;
      faces.push({pts:[rings[k][j],rings[k][n],rings[k+1][n],rings[k+1][j]],kind:k===5||k===0?'bevel':'side',front:true,layer:k,idx:j});
    }
  }
  faces.push(cap(rings.at(-1),true));
  let W=1,H=1,density=1,artBox={x:0,y:0,r:1},backColor=[14,11,25],hull=[];
  const clamp=(a,b=0,c=1)=>Math.min(c,Math.max(a,b));
  const norm=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
  const rgba=(c,a)=>'rgba('+c.map(Math.round).join(',')+','+a+')';
  function glow(x,y,rx,ry,color){
    g.save();g.translate(x,y);g.scale(Math.max(rx,.1),Math.max(ry,.1));const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(.42,color.replace(/,[\d.]+\)$/,',0.055)'));grad.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function path(pts){g.beginPath();g.moveTo(pts[0].px,pts[0].py);for(let i=1;i<pts.length;i++)g.lineTo(pts[i].px,pts[i].py);g.closePath();}
  function imageBasis(p0,p1,p2,uv0,uv1,uv2,alpha=1) {
    const u1=(uv1[0]-uv0[0])*texture.width,v1=(uv1[1]-uv0[1])*texture.height;
    const u2=(uv2[0]-uv0[0])*texture.width,v2=(uv2[1]-uv0[1])*texture.height;
    const det=u1*v2-u2*v1;
    if(Math.abs(det)<.001)return;
    const x1=p1.px-p0.px,y1=p1.py-p0.py,x2=p2.px-p0.px,y2=p2.py-p0.py;
    const a=(x1*v2-x2*v1)/det,b=(y1*v2-y2*v1)/det,c=(x2*u1-x1*u2)/det,d=(y2*u1-y1*u2)/det;
    const e=p0.px-a*uv0[0]*texture.width-c*uv0[1]*texture.height,f=p0.py-b*uv0[0]*texture.width-d*uv0[1]*texture.height;
    g.save();g.transform(a,b,c,d,e,f);g.globalAlpha=alpha;g.drawImage(texture,0,0);g.restore();
  }
  function paint(scene,input,time){
    W=Math.max(1,canvas.clientWidth);H=Math.max(1,canvas.clientHeight);
    density=Math.min(devicePixelRatio||1,1.45,Math.sqrt(2380000/(W*H)));
    const w=Math.round(W*density),h=Math.round(H*density);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    g.setTransform(density,0,0,density,0,0);
    backColor=scene.bg;g.fillStyle=rgba(backColor,1);g.fillRect(0,0,W,H);
    const cx=W*scene.x,cy=H*scene.y,scale=scene.scale;
    artBox={x:cx,y:cy,r:scale};
    glow(cx+scale*.2,cy,scale*2.45,scale*1.8,rgba(scene.flare,.28));
    glow(cx-scale*.68,cy+scale*.86,scale*2.5,scale*.55,rgba(scene.flare,.21));
    // A fan of transmitted rays on the ground. The edges move with the glass.
    g.save();g.translate(cx,cy);g.rotate(-.29+scene.turn*.065+input.x*.06);
    const length=Math.max(W,H)*1.38;
    for(let i=0;i<14;i++){
      const t=i/13;
      const startY=scale*(.26+.42*t),endY=startY-scale*(.13+.38*t+.11*Math.sin(time*.47-t));
      const grad=g.createLinearGradient(-length,0,scale*.56,0);
      grad.addColorStop(0,'rgba(105,81,187,0)');
      grad.addColorStop(.50,rgba(scene.flare,.027));
      grad.addColorStop(.79,rgba(i<4?[124,178,221]:i<10?scene.flare:[200,133,182],.062));
      grad.addColorStop(1,rgba(scene.flare,0));
      g.fillStyle=grad;g.beginPath();g.moveTo(scale*.48,startY);g.lineTo(-length,endY-.023*scale*(i+1));g.lineTo(-length,endY+.052*scale);g.closePath();g.fill();
    }g.restore();
    const pitch=.015+scene.pitch+input.y*.31+Math.sin(time*.46)*.12;
    const yaw=-.46+scene.turn+input.x*.76+Math.sin(time*.37)*.23;
    const roll=scene.roll+input.x*.11+Math.sin(time*.43)*.075;
    const incident=Math.acos(clamp(Math.abs(Math.cos(yaw)*Math.cos(pitch)),0,1));
    const refracted=Math.asin(Math.sin(incident)/1.52);
    const opticalShift=Math.tan(incident-refracted)*Math.sign(Math.sin(yaw))*.07;
    const Cx=Math.cos(pitch),Sx=Math.sin(pitch),Cy=Math.cos(yaw),Sy=Math.sin(yaw),Cz=Math.cos(roll),Sz=Math.sin(roll);
    function project(p){
      const a=p.x*Cy+p.z*Sy,d=-p.x*Sy+p.z*Cy;
      const b=p.y*Cx-d*Sx,c=p.y*Sx+d*Cx;
      const xx=a*Cz-b*Sz,yy=a*Sz+b*Cz,persp=4.5/(4.5-c*.55);
      return {px:cx+scale*xx*persp,py:cy-scale*yy*persp,rx:xx,ry:yy,rz:c,local:p};
    }
    const points=new Map();
    rings.flat().forEach(p=>points.set(p,project(p)));
    const sortedPoints=Array.from(points.values()).sort((a,b)=>a.px-b.px||a.py-b.py);
    const half=values=>{
      const edge=[];
      for(const p of values){
        while(edge.length>1){
          const a=edge[edge.length-2],b=edge[edge.length-1];
          if((b.px-a.px)*(p.py-a.py)-(b.py-a.py)*(p.px-a.px)>0)break;
          edge.pop();
        }
        edge.push(p);
      }
      edge.pop();return edge;
    };
    hull=half(sortedPoints).concat(half(sortedPoints.reverse()));
    const sorted=faces.map(face=>{
      const ps=face.pts.map(p=>points.get(p));
      const a=ps[0],b=ps[1],c=ps[2];
      const ax=b.rx-a.rx,ay=b.ry-a.ry,az=b.rz-a.rz,bx=c.rx-a.rx,by=c.ry-a.ry,bz=c.rz-a.rz;
      const n=norm(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);
      if(n[2]<0)n.forEach((_,i)=>n[i]*=-1);
      return {face,ps,n,z:ps.reduce((m,v)=>m+v.rz,0)/ps.length};
    }).sort((a,b)=>a.z-b.z);
    const cycle=Math.sin(time*.5+yaw),drift=Math.sin(time*.37+scene.turn*.68);
    for(const {face,ps,n} of sorted){
      path(ps);g.save();g.clip();
      const front=face.kind==='face';
      g.fillStyle=front?'#211731':'#342941';g.fillRect(cx-scale*2.3,cy-scale*2.3,scale*4.6,scale*4.6);
      if(texture.complete && texture.naturalWidth){
        if(front){
          function uv(p){return [.51+p.x*.66+clamp(opticalShift,-.074,.074)+drift*.029, .50-p.y*.317+pitch*.07+cycle*.022];}
          const indices=[0,2,5];const c=indices.map(i=>face.pts[i]);
          imageBasis(ps[0],ps[2],ps[5],uv(c[0]),uv(c[1]),uv(c[2]),.99);
          // A second reflection inside the glass gives depth as the observer moves.
          const reflect=p=>[.5-p.x*.39+input.x*.045,.5+p.y*.30+input.y*.03];
          g.globalCompositeOperation='screen';imageBasis(ps[0],ps[2],ps[5],reflect(c[0]),reflect(c[1]),reflect(c[2]),.16);g.globalCompositeOperation='source-over';
        }else{
          const u=.19+.065*face.idx+.03*drift,v=.105+.046*face.idx;
          const edgeUV=(depth,span)=>[u+depth*.115+span*.125,v+depth*.19+span*.33];
          imageBasis(ps[0],ps[1],ps[3],edgeUV(face.layer/6,0),edgeUV(face.layer/6,1),edgeUV((face.layer+1)/6,0),.97);
        }
      }
      const nx=n[0],ny=n[1],nz=n[2],shine=clamp(-nx*.49+ny*.6+nz*.47),edge=1-nz;
      const left=Math.min(...ps.map(a=>a.px)),right=Math.max(...ps.map(a=>a.px)),top=Math.min(...ps.map(a=>a.py)),bottom=Math.max(...ps.map(a=>a.py));
      if(!front){
        g.fillStyle=rgba([7,8,29],.16+.29*(1-shine));g.fillRect(left-1,top-1,right-left+2,bottom-top+2);
      }
      const glass=g.createLinearGradient(left,top,right+.1,bottom+.1);
      glass.addColorStop(0,rgba([223,224,255],front?.055+.12*edge:.09+shine*.24));
      glass.addColorStop(.37,rgba([29,20,69],front?.025:.18));glass.addColorStop(.75,rgba([7,8,25],front?.12:.43*(1-shine)));
      glass.addColorStop(1,rgba([199,218,253],front?.105:shine*.43));
      g.fillStyle=glass;g.fillRect(left-2,top-2,right-left+4,bottom-top+4);
      g.restore();
      path(ps);g.strokeStyle=rgba([200+27*shine,210+20*shine,247],front?.52:clamp(.075+shine*.28));g.lineWidth=front?1.05:.82;g.stroke();
    }
    // Fine mirrored glints restricted to the polished silhouette.
    const edgePoints=rings[5].map(p=>points.get(p));const v=edgePoints[1],a=edgePoints[2];
    const gl=g.createLinearGradient(v.px,v.py,a.px+.1,a.py+.1);
    gl.addColorStop(0,'#e8ecff00');gl.addColorStop(.44,'#edeeffe8');gl.addColorStop(1,'#e8ecff00');
    g.strokeStyle=gl;g.lineWidth=1.6;g.beginPath();g.moveTo(v.px,v.py);g.lineTo(a.px,a.py);g.stroke();
  }
  function hit(x,y){
    let inside=false;
    for(let i=0,j=hull.length-1;i<hull.length;j=i++){
      const a=hull[i],b=hull[j];
      if((a.py>y)!==(b.py>y)&&x<(b.px-a.px)*(y-a.py)/(b.py-a.py)+a.px)inside=!inside;
    }
    return inside;
  }
  return {paint,hit,get scale(){return density;},get box(){return artBox;}};
}

(() => {
  const canvas = document.querySelector('#field');
  const texture = document.querySelector('#material');
  const toggle = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = createLightField(canvas, texture);
  const tilt = { x: 0, y: 0 };
  const aim = { x: 0, y: 0 };
  let paused = reduced.matches;
  let userChoseMotion = false;
  let elapsed = 0, previous = 0, frame = 0;
  let drag = null;

  function paint(now) {
    frame = 0;
    if (document.hidden) return;
    if (!paused && previous && now - previous < 1000 / 30) {
      requestPaint();
      return;
    }
    const delta = previous ? Math.min((now - previous) / 1000, .12) : 0;
    if (!paused) elapsed += delta;
    previous = now;
    const follow = paused ? 1 : 1 - Math.exp(-Math.max(delta, 1 / 60) * 8);
    tilt.x += (aim.x - tilt.x) * follow;
    tilt.y += (aim.y - tilt.y) * follow;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const narrow = width <= 750;
    renderer.paint({
      x: narrow ? .54 : .60, y: .50,
      scale: narrow ? Math.min(width * .46, height * .26) : Math.min(height * .331, width * .245),
      roll: narrow ? -.52 : .54, turn: -.08, pitch: .16,
      bg: [15, 12, 23], flare: [115, 91, 196]
    }, tilt, elapsed);
    if (!paused) requestPaint();
  }

  function requestPaint() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function setTilt(x, y) {
    aim.x = Math.max(-1.25, Math.min(1.25, x));
    aim.y = Math.max(-1.05, Math.min(1.05, y));
    requestPaint();
  }

  function position(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, start: position(event), x: aim.x, y: aim.y };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const p = position(event);
    if (drag && event.pointerId === drag.id) {
      setTilt(drag.x + (p.x - drag.start.x) / Math.min(canvas.clientWidth * .28, 300),
        drag.y + (p.y - drag.start.y) / Math.min(canvas.clientHeight * .30, 300));
    } else if (!drag && event.pointerType === 'mouse' && renderer.hit(p.x, p.y)) {
      const { x, y, r } = renderer.box;
      setTilt((p.x - x) / Math.max(170, r) * .36, (p.y - y) / Math.max(170, r) * .32);
    }
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (drag?.id === event.pointerId) drag = null;
  });
  const arrows = new Map([['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]],
    ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]]]);
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Home') {
      event.preventDefault(); setTilt(0, 0);
      return;
    }
    const delta = arrows.get(event.key);
    if (!delta) return;
    event.preventDefault();
    const step = event.shiftKey ? .45 : .17;
    setTilt(aim.x + delta[0] * step, aim.y + delta[1] * step);
  });

  function updateMotion() {
    toggle.textContent = paused ? 'Play motion' : 'Pause motion';
    previous = 0;
    requestPaint();
  }
  toggle.addEventListener('click', () => {
    userChoseMotion = true;
    paused = !paused;
    updateMotion();
  });
  reduced.addEventListener('change', () => {
    if (!userChoseMotion) { paused = reduced.matches; updateMotion(); }
  });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    previous = frame = 0;
    requestPaint();
  });
  texture.addEventListener('load', requestPaint);
  new ResizeObserver(requestPaint).observe(canvas);
  updateMotion();
})();
