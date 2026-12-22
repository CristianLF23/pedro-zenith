(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('[data-carousel]').forEach(root=>{
const track=root.querySelector('.carousel-track'),slides=[...track.children],count=root.querySelector('.slide-count'),play=root.querySelector('[data-play]');let index=0,paused=reduce.matches,hover=false,focus=false,visible=false,timer=0;
function sync(){clearTimeout(timer);play.textContent=paused?'Reproduzir':'Pausar';play.setAttribute('aria-pressed',String(paused));if(!paused&&!hover&&!focus&&visible&&!document.hidden&&!document.querySelector('dialog[open]'))timer=setTimeout(()=>go(index+1),5000);}
function go(i){index=(i+slides.length)%slides.length;track.scrollTo({left:slides[index].offsetLeft-slides[0].offsetLeft,behavior:reduce.matches?'instant':'smooth'});count.textContent=`${String(index+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;sync();}
root.querySelector('[data-prev]').onclick=()=>go(index-1);root.querySelector('[data-next]').onclick=()=>go(index+1);play.onclick=()=>{paused=!paused;sync()};
root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;sync()}});root.addEventListener('pointerleave',()=>{hover=false;sync()});root.addEventListener('focusin',()=>{focus=true;sync()});root.addEventListener('focusout',()=>setTimeout(()=>{focus=root.contains(document.activeElement);sync()},0));track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}});
track.addEventListener('scroll',()=>{index=Math.round(track.scrollLeft/(track.clientWidth+18));index=Math.min(slides.length-1,Math.max(0,index));count.textContent=`${String(index+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`},{passive:true});new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:.2}).observe(root);document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',()=>{paused=reduce.matches;sync()});document.querySelector('#viewer')?.addEventListener('close',sync);sync();
});
// Luz sobre os orbes e as mãos, acompanhando o enquadramento da imagem.
const freehand=document.querySelector('#freehand'),universe=freehand?.querySelector('.freehand-universe');
if(universe){
  const art=universe.querySelector('.freehand-art'),nodes=[...art.querySelectorAll('span')];
  const image=art.querySelector('img'),sourceWidth=Number(image.dataset.artWidth)||1204,sourceHeight=Number(image.dataset.artHeight)||1600,cropY=Number(image.dataset.artCropY)||0;
  const points=[[220,480,390],[970,480,390],[245,730,215],[975,730,215],[180,470,0],[290,490,0],[915,465,0],[1040,495,0]];
  function placeLights(){
    const width=art.clientWidth,height=art.clientHeight,scale=Math.max(width/sourceWidth,height/sourceHeight),ox=(width-sourceWidth*scale)/2,oy=(height-sourceHeight*scale)/2;
    for(let i=0;i<nodes.length;i++){
      nodes[i].style.setProperty('--x',`${ox+points[i][0]*scale}px`);
      nodes[i].style.setProperty('--y',`${oy+(points[i][1]-cropY)*scale}px`);
      nodes[i].style.setProperty('--size',`${points[i][2]*scale}px`);
      if(i>3){nodes[i].style.setProperty('--delay',`${(i-4)*-1.2}s`);nodes[i].style.setProperty('--glow',i<6?'#26eadc':'#ef45ec');}
    }
  }
  let lightsVisible=false;
  const syncLights=()=>freehand.classList.toggle('lights-active',lightsVisible&&!document.hidden&&!reduce.matches);
  new IntersectionObserver(entries=>{lightsVisible=entries[0].isIntersecting;syncLights()},{threshold:.05}).observe(freehand);
  new ResizeObserver(placeLights).observe(art);
  document.addEventListener('visibilitychange',syncLights);reduce.addEventListener('change',syncLights);placeLights();
}
})();
