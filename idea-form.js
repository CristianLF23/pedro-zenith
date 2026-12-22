(()=>{
const dialog=document.querySelector('#idea-dialog');
const trigger=document.querySelector('[data-idea-open]');
const form=document.querySelector('#idea-form');
if(!dialog||!trigger)return;
for(const card of document.querySelectorAll('.technique-card')){
 const title=card.querySelector('h3').textContent;
 if(title==='Coberturas')continue;
 const label=document.createElement('label');
 const radio=document.createElement('input');
 radio.type='radio';radio.name='style';radio.value=title;
 const img=card.querySelector('img').cloneNode();
 img.alt='Exemplo de '+title;
 const span=document.createElement('span');span.textContent=title;
 label.append(radio,img,span);
 document.querySelector('#idea-styles').append(label);
}
let scroll=0;
function close(){
 dialog.close();
 document.body.style.position='';document.body.style.top='';document.body.style.width='';
 window.scrollTo({top:scroll,behavior:'instant'});
 trigger.focus({preventScroll:true});
}
trigger.addEventListener('click',e=>{
 e.preventDefault();scroll=window.scrollY;
 dialog.showModal();document.body.style.position='fixed';document.body.style.top=-scroll+'px';document.body.style.width='100%';
});
dialog.querySelector('.idea-close').addEventListener('click',close);
dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
form.addEventListener('submit',e=>{
 e.preventDefault();if(!form.reportValidity())return;
 const data=new FormData(form);
 const lines=['Oi, Pedro! Quero conversar sobre uma tatuagem.','Região do corpo: '+data.get('region'),
 'Altura: '+(data.get('height')?data.get('height')+' cm':'preciso de ajuda'),
 'Largura: '+(data.get('width')?data.get('width')+' cm':'preciso de ajuda'),
 'Visual ou técnica de interesse: '+data.get('style'),
 'Cobertura de tatuagem existente: '+(data.has('cover')?'sim':'não')];
 if(data.get('description').trim())lines.push('Minha ideia: '+data.get('description').trim());
 window.open('https://wa.me/5561981110353?text='+encodeURIComponent(lines.join(String.fromCharCode(10))),'_blank','noopener,noreferrer');
});
})();
