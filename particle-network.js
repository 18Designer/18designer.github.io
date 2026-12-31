(() => {
  const canvas=document.querySelector('#particles');
  if(!canvas||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const mouse={x:0,y:0,active:false,opacity:0};
  let W=0,H=0,points=[],last=0,raf=0,touchUntil=0;
  const touchDevice=matchMedia("(hover: none) and (pointer: coarse)");
  const RANGE=205, LINK=155;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function resize(){
    W=innerWidth;H=innerHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    canvas.style.width=W+'px';canvas.style.height=H+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    // Distribute the drifting stars irregularly over the visible viewport.
    const spacing=touchDevice.matches?83:125;
    const cols=Math.max(3,Math.ceil(W/spacing)),rows=Math.max(3,Math.ceil(H/spacing));
    points=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      if(Math.random()<.16)continue;
      const x=(i+.12+Math.random()*.76)*W/cols,y=(j+.12+Math.random()*.76)*H/rows;
      points.push({x,y,baseX:x,baseY:y,
        vx:(Math.random()-.5)*.36,vy:(Math.random()-.5)*.36,
        r:.65+Math.random()*1.35,alpha:.22+Math.random()*.36});
    }
  }
  window.addEventListener('pointermove',e=>{
    mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true;
    if(e.pointerType==='touch')touchUntil=performance.now()+1400;
  },{passive:true});
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true;touchUntil=performance.now()+1400;}},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>mouse.active=false);
  window.addEventListener('blur',()=>mouse.active=false);
  window.addEventListener('resize',resize,{passive:true});
  function line(a,b,opacity,width=1){
    if(opacity<.012)return;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    ctx.lineWidth=width;ctx.strokeStyle='rgba(200,255,50,'+Math.min(.8,opacity)+')';ctx.stroke();
  }
  function point(p,opacity,r){
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);
    ctx.fillStyle='rgba(200,255,50,'+Math.min(.95,opacity)+')';ctx.fill();
  }
  function frame(now){
    const dt=last?Math.min(2,(now-last)/16.667):1;last=now;
    let target=Number(mouse.active);
    if(touchDevice.matches&&now>touchUntil){
      // A soft moving network remains visible without a mouse; touch temporarily takes control.
      const t=now/4500;mouse.x+=(W*(.5+.32*Math.sin(t))-mouse.x)*.025;
      mouse.y+=(H*(.5+.32*Math.cos(t*.73))-mouse.y)*.025;target=.48;
    }
    mouse.opacity+=(target-mouse.opacity)*Math.min(.35,.22*dt);
    ctx.clearRect(0,0,W,H);
    for(const p of points){
      p.baseX+=p.vx*dt;p.baseY+=p.vy*dt;
      if(p.baseX<-20)p.baseX=W+20;else if(p.baseX>W+20)p.baseX=-20;
      if(p.baseY<-20)p.baseY=H+20;else if(p.baseY>H+20)p.baseY=-20;
      const dx=mouse.x-p.baseX,dy=mouse.y-p.baseY,d=Math.hypot(dx,dy);
      // Nearby stars gently lean toward the pointer, then return to their drift.
      const pull=d<RANGE?Math.pow(1-d/RANGE,1.3)*mouse.opacity*.16:0;
      p.x+=(p.baseX+dx*pull-p.x)*Math.min(.4,.13*dt);
      p.y+=(p.baseY+dy*pull-p.y)*Math.min(.4,.13*dt);
      if(Math.abs(p.x-p.baseX)>W*.6)p.x=p.baseX;
      if(Math.abs(p.y-p.baseY)>H*.6)p.y=p.baseY;
    }
    // A grab-style web is built from existing stars, never a cursor-centered ring.
    const near=points.map(p=>({p,d:distance(p,mouse)})).filter(n=>n.d<RANGE).sort((a,b)=>a.d-b.d);
    for(let i=0;i<near.length;i++){
      const a=near[i],strength=Math.pow(1-a.d/RANGE,.75)*mouse.opacity;
      line(mouse,a.p,strength*.66,1.05);
      for(let j=i+1;j<near.length;j++){
        const b=near[j],d=distance(a.p,b.p);
        if(d<LINK)line(a.p,b.p,(1-d/LINK)*Math.min(strength,Math.pow(1-b.d/RANGE,.75)*mouse.opacity)*.8,.95);
      }
    }
    for(const p of points){
      const d=distance(p,mouse),strength=d<RANGE?Math.pow(1-d/RANGE,.9)*mouse.opacity:0;
      if(strength>.1){
        ctx.shadowColor='#c8ff32';ctx.shadowBlur=4+strength*6;
      }
      point(p,p.alpha+strength*.42,p.r+strength*.6);
      ctx.shadowBlur=0;
    }
    raf=requestAnimationFrame(frame);
  }
  resize();raf=requestAnimationFrame(frame);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(raf);raf=0;mouse.active=false;}
    else if(!raf){last=0;raf=requestAnimationFrame(frame);}
  });
})();
