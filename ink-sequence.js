(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const canvas = document.querySelector('.ink-sequence__canvas');
  const ctx = canvas.getContext('2d');
  const sample = document.createElement('canvas');
  sample.width = 16;
  sample.height = 8;
  const pixels = sample.getContext('2d', {willReadFrequently:true});
  const ranges = [[.75,3.72],[3.72,14.87]];
  const stages = Array.from(document.querySelectorAll('.ink-sequence__chapter'), (node,i)=>({
    node, viewport:node.querySelector('.ink-sequence__viewport'),
    tile:node.querySelector('.ink-sequence__tile'), range:ranges[i]
  }));
  const techniques=document.querySelector('#tecnicas');
  const end=stages.pop();
  let blend=0, active, target=0, last=0, raf=0, loading=false, url, playing=false;
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  function schedule(){
    if(!raf && !motion.matches && !document.hidden) raf=requestAnimationFrame(update);
  }
  async function load(){
    if(loading || motion.matches) return;
    loading=true;
    try {
      const response=await fetch('assets/zenith-flow.mp4');
      if(!response.ok) throw Error(response.status);
      url=URL.createObjectURL(new Blob([await response.arrayBuffer()],{type:'video/mp4'}));
      video.src=url;
      video.load();
    } catch {
      video.src='assets/zenith-flow.mp4';
    }
  }
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)) load();
  },{rootMargin:'950px'});
  new ResizeObserver(schedule).observe(document.body);
  stages.forEach(stage=>observer.observe(stage.node));
  function stop(){
    video.pause();
    playing=false;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    active=null;
  }
  function paint(stage){
    const tile=stage.tile.getBoundingClientRect();
    const continuous=stage===stages[1];
    const rect=continuous?stage.node.getBoundingClientRect():stage.viewport.getBoundingClientRect();
    const ratio=Math.min(devicePixelRatio,1.5);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(canvas.width!==Math.round(w*ratio)) canvas.width=Math.round(w*ratio);
    if(canvas.height!==Math.round(h*ratio)) canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    pixels.drawImage(video,0,0,16,8);
    const data=pixels.getImageData(0,0,16,8).data;
    const channels=[0,1,2].map(c=>{
      let sum=0;
      const inset=w<=760?12:4;
      for(let row=0;row<8;row++) sum+=data[row*64+inset+c]+data[row*64+60-inset+c];
      return Math.round(sum/16);
    });
    if(continuous) stage.node.parentElement.style.setProperty('--film','rgb('+channels.join(' ')+')');
    stage.node.style.backgroundColor='rgb('+channels.join(' ')+')';
    stage.node.style.setProperty('--ink-copy',channels[1]>118?'#080808':'#fff');
    const mobile=w<=760;
    if(mobile){
      // Fill the viewport, clipping only at the portfolio and page boundaries.
      const top=stage.node.getBoundingClientRect().top;
      const bottom=(continuous?end:stage).node.getBoundingClientRect().bottom;
      const visible=continuous?Math.min(h,bottom):h;
      const closing=continuous?clamp((h-end.node.getBoundingClientRect().top)/h,0,1):0;
      const intro=continuous?clamp((stage.node.getBoundingClientRect().bottom-h*.25)/(h*.75),0,1):1;
      const height=Math.max(visible*(.88-.18*intro),w*9/16);
      const y=(visible-height)/2+Math.min(24,visible*.04);
      const width=height*16/9;
      const dark=channels[1]<=118;
      const alpha=dark ? .33+.13*closing-.09*intro : .21;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,top,w,bottom-top);
      ctx.clip();
      const x=(w-width)/2;
      ctx.drawImage(video,x,y,width,height);
      const mask=ctx.createLinearGradient(0,y,0,y+height);
      mask.addColorStop(0,'transparent');
      mask.addColorStop(.085,'black');
      mask.addColorStop(.925,'black');
      mask.addColorStop(1,'transparent');
      ctx.globalCompositeOperation='destination-in';
      ctx.fillStyle=mask;
      ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='destination-over';
      ctx.fillStyle='rgb('+channels.join(' ')+')';
      ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=1-alpha;
      ctx.fillStyle=dark?'#080a0a':'#f4efe6';
      ctx.fillRect(0,0,w,h);
      ctx.restore();
      canvas.dataset.seconds=video.currentTime.toFixed(3);
      return;
    }
    const progress=(video.currentTime-stage.range[0])/(stage.range[1]-stage.range[0]);
    const zoom=(.88+.12*Math.max(blend,clamp((video.currentTime-8)/2,0,1)))*(1+.046*Math.sin(Math.PI*clamp(progress,0,1)));
    const mix=(a,b)=>a+(b-a)*blend;
    const height=mix(Math.min(tile.width*1.18,h*.87),Math.min(h*.81,w*.52))*zoom;
    const width=height*16/9;
    const x=mix(tile.left+tile.width/2,w*.775)-width/2;
    const y=(continuous?h*.52:tile.top+tile.height/2)-height/2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,rect.top,w,continuous?h+Math.max(0,-rect.top):rect.height);
    ctx.clip();
    ctx.globalAlpha=.84+.16*Math.max(blend,clamp((video.currentTime-8)/2,0,1));
    ctx.drawImage(video,x,y,width,height);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='destination-in';
    const horizontal=ctx.createLinearGradient(x,0,x+width,0);
    const vertical=ctx.createLinearGradient(0,y,0,y+height);
    for(const [gradient,edge] of [[horizontal,.215],[vertical,.105]]){
      gradient.addColorStop(0,'transparent');
      gradient.addColorStop(edge,'black');
      gradient.addColorStop(1-edge,'black');
      gradient.addColorStop(1,'transparent');
      ctx.fillStyle=gradient;
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
    canvas.dataset.seconds=video.currentTime.toFixed(3);
  }
  function update(now){
    raf=0;
    if(motion.matches || document.hidden){stop();return;}
    const stage=stages.find(({node})=>{
      const r=node.getBoundingClientRect();
      return (node===stages[1].node?end.node.getBoundingClientRect().bottom:r.bottom)>0 && r.top<innerHeight;
    });
    if(!stage){if(active)stop();return;}
    load();
    const bounds=stage.node.getBoundingClientRect();
    let p=clamp(-bounds.top/Math.max(1,bounds.height-stage.viewport.offsetHeight),0,1);
    blend=0;
    if(stage===stages[1]){
      const h=innerHeight, finish=end.node.getBoundingClientRect();
      const u=clamp((h-bounds.bottom)/(h*.82),0,1);
      const v=clamp(finish.top/(h*(innerWidth<=760?.32:.84)),0,1);
      blend=u*u*(3-2*u)*v*v*(3-2*v);
      const mobileEnd=innerWidth<=760;
      const start=mobileEnd?h:0;
      const distance=h-bounds.bottom;
      const span=finish.top-bounds.bottom+h-start;
      const gallery=techniques.getBoundingClientRect();
      const hold=mobileEnd?Math.min(gallery.height*.78,span*.45):0;
      const elapsed=distance-clamp(distance-h*.56,0,hold);
      const t=bounds.bottom>h?3.72+p*3.18:
        finish.top>start?6.9+5.3*elapsed/Math.max(1,span-hold):
        mobileEnd?12.2+2.67*clamp((h-finish.top)/Math.max(1,finish.height),0,1):
        12.2+2.67*clamp(-finish.top/Math.max(1,document.documentElement.scrollHeight-scrollY-finish.top-h),0,1);
      p=(t-3.72)/11.15;
    }
    const [from,to]=stage.range;
    target=from+(to-from)*p;
    const changed=active!==stage;
    if(video.readyState<2 || video.seeking) return;
    active=stage;
    const delta=target-video.currentTime;
    const dt=clamp(now-last,8,48);
    last=now;
    if((changed && Math.abs(delta)>.015) || Math.abs(delta)>.85){
      video.pause();
      video.currentTime=target;
      return;
    }
    if(delta>.037 && !playing){
      video.playbackRate=clamp(delta*8,.35,2.8);
      if(video.paused){
        playing=true;
        video.play().catch(()=>{video.currentTime=target}).finally(()=>{playing=false;schedule()});
      }
    } else if(delta<=.037){
      video.pause();
      if(Math.abs(delta)>.015){
        paint(stage);
        video.currentTime=Math.abs(delta)<.05?target:video.currentTime+delta*(1-Math.exp(-dt/72));
        return;
      }
    }
    paint(stage);
    if(!video.paused || playing || Math.abs(delta)>.015) schedule();
  }
  for(const event of ['loadeddata','seeked','canplay','timeupdate']) video.addEventListener(event,schedule);
  for(const event of ['resize','scroll','pageshow']) addEventListener(event,schedule,{passive:true});
  document.addEventListener('visibilitychange',()=>document.hidden?stop():schedule());
  motion.addEventListener('change',()=>motion.matches?stop():schedule());
  document.fonts.ready.then(schedule);
})();

