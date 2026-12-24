import {criarRubrica} from './rubrica.js?v=11';
import {introducao} from './intro.js?v=6';

const raiz = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const limite = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = t => t * t * (3 - 2 * t);

/* ---------- entrada dos blocos ---------- */
const visto = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('visto'); visto.unobserve(e.target); }
}, {threshold: .12, rootMargin: '0px 0px -6% 0px'});
$$('[data-entra]').forEach(n => visto.observe(n));

/* ---------- capítulo atual: fundo, menu ---------- */
const capitulos = $$('[data-capitulo]');
const links = $$('.indice a');
function capituloAtual() {
  const meio = innerHeight * .55;
  let atual = capitulos[0];
  for (const c of capitulos) if (c.getBoundingClientRect().top <= meio) atual = c;
  raiz.classList.toggle('claro', atual.dataset.fundo === 'claro');
  raiz.classList.toggle('no-inicio', atual === capitulos[0]);
  raiz.classList.toggle('no-fim', atual.id === 'contato');
  for (const l of links) {
    if (l.hash === '#' + atual.id) l.setAttribute('aria-current', 'true');
    else l.removeAttribute('aria-current');
  }
}

/* ---------- movimento ligado à rolagem ---------- */
const linhas = $$('[data-desliza]').map(n => ({n, cena: n.closest('[data-cena]'), v: +n.dataset.desliza}));
const parala = $$('[data-paralaxe]').map(n => ({n, v: +n.dataset.paralaxe}));
const tec = $('.tecnicas-palco'), tecNomes = $$('.tecnica');
const inscricao = $('.seis'), hero = $('.abertura');
let tecAtiva = -1;
const larga = matchMedia('(min-width: 901px)');

function ligarTecnica(i) {
  if (i === tecAtiva) return;
  tecAtiva = i;
  tecNomes.forEach((n, k) => {
    n.classList.toggle('ativa', k === i);
    n.classList.toggle('passou', k < i);
    $('button', n).setAttribute('aria-expanded', k === i);
  });
}
function rolar() {
  const h = innerHeight;
  capituloAtual();
  if (larga.matches || calmo.matches) {
    const r = tec.getBoundingClientRect();
    const p = limite(-r.top / Math.max(1, r.height - h));
    ligarTecnica(Math.min(tecNomes.length - 1, Math.floor(p * tecNomes.length * .999)));
  }
  if (calmo.matches) return;
  if (hero.getBoundingClientRect().bottom > 0) hero.style.setProperty('--p', limite(scrollY / h).toFixed(4));
  for (const {n, cena, v} of linhas) {
    const r = cena.getBoundingClientRect();
    if (r.bottom < -h || r.top > h * 2) continue;
    const p = -r.top / Math.max(1, r.height - h);
    // as palavras chegam, param alinhadas para a leitura e depois seguem
    const d = p - .5, x = Math.sign(d) * Math.max(0, Math.abs(d) - .2) * 1.5;
    n.style.transform = `translate3d(${(x * v).toFixed(2)}vw,0,0)`;
  }
  for (const {n, v} of parala) {
    const r = n.parentElement.getBoundingClientRect();
    if (r.bottom < -80 || r.top > h + 80) continue;
    n.style.transform = `translate3d(0,${(((r.top + r.height / 2) / h - .5) * v).toFixed(2)}%,0) scale(1.14)`;
  }
  const r = inscricao.getBoundingClientRect();
  if (r.top < h) {
    // termina de escrever no fim real da página, em qualquer altura de tela
    const falta = document.documentElement.scrollHeight - h - scrollY;
    inscricao.style.setProperty('--escrita', limite(1 - (falta - 8) / (h * .6)).toFixed(4));
  }
}
let antes = scrollY;
function cabecalho() {
  // sai de cena ao avançar e volta ao primeiro gesto para cima
  const d = scrollY - antes;
  if (Math.abs(d) < 6 && scrollY > 8) return;
  raiz.classList.toggle('sem-topo', d > 0 && scrollY > innerHeight * .25);
  antes = scrollY;
}
let pedido = 0;
const agendar = () => { pedido ||= requestAnimationFrame(() => { pedido = 0; cabecalho(); rolar(); }); };
addEventListener('scroll', agendar, {passive: true});
addEventListener('resize', agendar);
new ResizeObserver(agendar).observe(document.body);
tecNomes.forEach((n, i) => $('button', n).addEventListener('click', () => {
  if (!larga.matches) return;
  const r = tec.getBoundingClientRect();
  scrollTo({top: scrollY + r.top + (r.height - innerHeight) * ((i + .5) / tecNomes.length), behavior: calmo.matches ? 'instant' : 'smooth'});
}));

/* ---------- o objeto ---------- */
const alvos = $$('.alvo');
let encaixar = () => {};
async function ligarObjeto() {
  const tela = $('.rubrica');
  const obj = await criarRubrica(tela);
  raiz.classList.add('com-metal');
  const e = {x: innerWidth / 2, y: innerHeight * .8, escala: 90, rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, tempo: 0, a: 0, b: 0, passagem: 0, linhas: 0, tinta: 0, alfa: 1, frase: 1};
  const desvio = {x: 0, y: 0, s: 0};
  const dedo = {x: 0, y: 0};
  let alvo = null, t0 = performance.now(), velho = scrollY, impulso = 0, visivel = false;
  let qualidade = innerWidth < 760 ? Math.min(devicePixelRatio || 1, 1.4) : 1.6, lentos = 0, quadros = 0;
  addEventListener('pointermove', ev => {
    if (ev.pointerType === 'touch') return;
    dedo.x = ev.clientX / innerWidth * 2 - 1; dedo.y = ev.clientY / innerHeight * 2 - 1;
  }, {passive: true});

  const caixa = n => {
    const r = n.getBoundingClientRect();
    return {x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.height / 2, r};
  };
  function escolher() {
    // o próximo capítulo assume assim que sua marca entra na tela
    let melhor = null;
    for (const n of alvos) {
      const r = n.getBoundingClientRect();
      if (r.width && r.top < innerHeight * .8 && r.bottom > -r.height * .25) melhor = n;
    }
    return melhor;
  }
  // palavras do manifesto: o motor recebe o desenho e a posição de cada uma
  const frase = $$('.frase span'), cenaZ = $('.manifesto');
  let fonte = null;
  function escreverPalavras() {
    const teto = innerWidth < 760 ? 1024 : 2048, c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true});
    x.font = '400 100px Angel';
    const maior = Math.max(...frase.map(n => x.measureText(n.textContent).width / 100)) + .3;
    const px = Math.min(teto / maior, 420), alto = Math.ceil(px * 1.4);
    c.width = Math.ceil(px * maior); c.height = alto * 3;
    x.font = `400 ${px}px Angel`; x.fillStyle = '#fff';
    frase.forEach((n, i) => x.fillText(n.textContent, px * .15, alto * i + px * 1.02));
    const m = x.measureText('a');
    fonte = {maior, sobe: m.fontBoundingBoxAscent / px, desce: m.fontBoundingBoxDescent / px};
    obj.escrever(c);
  }
  document.fonts.load('400 100px Angel').then(escreverPalavras);
  function palavras() {
    if (!fonte || cenaZ.getBoundingClientRect().bottom < 0) return null;
    const F = parseFloat(getComputedStyle(frase[0].parentElement).fontSize);
    return frase.map(n => {
      const r = n.getBoundingClientRect(), base = r.top + (r.height - (fonte.sobe + fonte.desce) * F) / 2 + fonte.sobe * F;
      return {x: r.left - F * .15, y: base - F * 1.02, w: F * fonte.maior, h: F * 1.4};
    });
  }
  // depois de um salto pelo menu, a letra já está pousada no capítulo
  encaixar = () => {
    // onde não há letra, como na loja, vale a última letra já passada
    const n = escolher() || alvos.filter(a => a.getBoundingClientRect().top < innerHeight * .5).pop() || alvos[0];
    alvo = n; e.a = e.b = +n.dataset.letra; e.passagem = 0; e.t = 0; impulso = 0; velho = scrollY;
    desvio.x = desvio.y = desvio.s = 0; e.ry = +(n.dataset.giro || 0); e.rx = e.rz = 0; e.frase = e.a === 0 ? 1 : 0;
    e.tinta = raiz.classList.contains('claro') ? 1 : 0;
  };
  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (document.hidden) { t0 = agora; return; }
    const real = agora - t0, dt = Math.min(.05, real / 1000); t0 = agora;
    const novo = escolher() || alvo;
    if (!novo) return;
    if (novo !== alvo) {
      const c = caixa(novo);
      if (alvo && visivel) { desvio.x = e.x - c.x; desvio.y = e.y - c.y; desvio.s = e.escala - c.s; }
      else { desvio.x = 0; desvio.y = scrollY >= velho ? innerHeight * .35 : -innerHeight * .35; desvio.s = -c.s * .45; }
      alvo = novo;
    }
    const c = caixa(alvo), k = Math.exp(-dt * 3.4);
    desvio.x *= k; desvio.y *= k; desvio.s *= k;
    e.x = c.x + desvio.x; e.y = c.y + desvio.y; e.escala = Math.max(8, c.s + desvio.s);

    const alcance = e.escala * 1.4;
    const linhasAlvo = .85 * suave(limite(1 - Math.abs(c.y - innerHeight / 2) / (innerHeight * .72)));
    e.linhas += (linhasAlvo - e.linhas) * (1 - Math.exp(-dt * 3));
    visivel = e.y > -alcance && e.y < innerHeight + alcance;
    if (!visivel && e.linhas < .01) { if (tela.dataset.ativa !== 'nao') { obj.limpar(); tela.dataset.ativa = 'nao'; } velho = scrollY; return; }
    tela.dataset.ativa = 'sim';

    // passagem de uma letra para a outra
    const quero = +alvo.dataset.letra;
    if (e.a === e.b && quero !== e.a) { e.b = quero; e.passagem = 0; e.t = 0; }
    if (e.a !== e.b) {
      e.t += dt / 1.25;
      e.passagem = suave(limite(e.t));
      if (e.t >= 1) { e.a = e.b; e.passagem = 0; }
    }
    const v = (scrollY - velho) / Math.max(1, innerHeight); velho = scrollY;
    impulso += limite(v * 9, -1.1, 1.1); impulso *= Math.exp(-dt * 3.2);
    e.tempo += dt * (1 + Math.abs(impulso) * 1.2);
    const amort = 1 - Math.exp(-dt * 4);
    const base = +(alvo.dataset.giro || 0);
    const curso = limite((c.y - innerHeight / 2) / innerHeight, -1, 1);
    e.ry += (base + dedo.x * .24 + Math.sin(e.tempo * .42) * .1 + impulso * .42 - e.ry) * amort;
    e.rx += (dedo.y * .2 + curso * .5 + Math.sin(e.tempo * .31) * .06 - e.rx) * amort;
    e.rz += (impulso * .1 - e.rz) * amort;
    e.lx += (dedo.x * .6 - e.lx) * amort; e.ly += (-dedo.y * .5 - e.ly) * amort;
    e.tinta += ((raiz.classList.contains('claro') ? 1 : 0) - e.tinta) * (1 - Math.exp(-dt * 5));
    // no manifesto o Z recolhe os losangos; eles voltam ao seguir para o próximo capítulo
    e.frase += ((quero === 0 ? 1 : 0) - e.frase) * (1 - Math.exp(-dt * 3.2));
    e.palavras = palavras();
    obj.desenhar(e, qualidade);

    // reduz a resolução em aparelhos que não acompanham
    quadros++;
    if (real > 24 && real < 200) lentos++;
    if (quadros === 60) { if (lentos > 24 && qualidade > .62) qualidade = Math.max(.6, qualidade * .82); quadros = lentos = 0; }
  }
  requestAnimationFrame(quadro);
  window.__rubrica = {e, alvos, get qualidade() { return qualidade; }};
}
const objeto = calmo.matches ? Promise.resolve() : ligarObjeto().catch(er => { console.warn('Rubrica estática:', er.message); raiz.classList.remove('com-metal'); });

/* ---------- vídeo ---------- */
const filme = $('.filme video');
if (filme && !calmo.matches) new IntersectionObserver(([x]) => {
  if (x.isIntersecting) filme.play().catch(() => {}); else filme.pause();
}, {threshold: .15}).observe(filme);

/* ---------- loja: o vento da rolagem balança as peças ---------- */
const pecas = $('.pecas');
if (!calmo.matches) {
  let y = scrollY, solta = 0;
  addEventListener('scroll', () => {
    const d = scrollY - y; y = scrollY;
    const r = pecas.getBoundingClientRect();
    if (r.top > innerHeight || r.bottom < 0) return;
    pecas.style.setProperty('--vento', (limite(d / 50, -1, 1) * 2.4).toFixed(2) + 'deg');
    clearTimeout(solta);
    solta = setTimeout(() => pecas.style.setProperty('--vento', '0deg'), 110);
  }, {passive: true});
}

/* ---------- lente sobre as fotografias ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const lente = $('.lente');
  $$('.obra button').forEach(b => {
    const img = $('img', b);
    b.addEventListener('pointerenter', () => { lente.style.backgroundImage = `url("${img.currentSrc || img.src}")`; lente.classList.add('ligada'); });
    b.addEventListener('pointerleave', () => lente.classList.remove('ligada'));
    b.addEventListener('pointermove', ev => {
      const r = img.getBoundingClientRect(), zoom = 2.1;
      const nat = img.naturalWidth / img.naturalHeight, cx = r.width / r.height;
      const w = nat > cx ? r.height * nat : r.width, h = nat > cx ? r.height : r.width / nat;
      const px = (ev.clientX - r.left - (r.width - w) / 2) * zoom, py = (ev.clientY - r.top - (r.height - h) / 2) * zoom, m = lente.offsetWidth / 2;
      lente.style.backgroundSize = `${w * zoom}px ${h * zoom}px`;
      lente.style.backgroundPosition = `${m - px}px ${m - py}px`;
      lente.style.transform = `translate3d(${ev.clientX - m}px,${ev.clientY - m}px,0)`;
    });
  });
  addEventListener('scroll', () => lente.classList.remove('ligada'), {passive: true});
}

/* ---------- janelas ---------- */
function abrir(d) { d.showModal(); raiz.classList.add('travado'); }
$$('dialog').forEach(d => {
  d.addEventListener('close', () => raiz.classList.remove('travado'));
  d.addEventListener('click', ev => { if (ev.target === d) d.close(); });
  $$('[data-fechar]', d).forEach(b => b.addEventListener('click', () => d.id === 'menu' ? fecharMenu() : d.close()));
});

const visor = $('#visor'), obras = $$('.obra button');
let n = 0;
function mostrar(i) {
  n = (i + obras.length) % obras.length;
  const img = $('img', obras[n]), alvo = $('img', visor);
  alvo.src = img.src; alvo.alt = img.alt;
  $('#visor-titulo').textContent = $('figcaption', obras[n].closest('figure')).textContent;
  $('.visor-conta').textContent = `${n + 1} de ${obras.length}`;
}
obras.forEach((b, i) => b.addEventListener('click', () => { mostrar(i); abrir(visor); }));
$('[data-antes]').addEventListener('click', () => mostrar(n - 1));
$('[data-depois]').addEventListener('click', () => mostrar(n + 1));
visor.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') mostrar(n - 1); if (ev.key === 'ArrowRight') mostrar(n + 1); });
let toque = 0;
visor.addEventListener('touchstart', ev => { toque = ev.touches[0].clientX; }, {passive: true});
visor.addEventListener('touchend', ev => { const d = ev.changedTouches[0].clientX - toque; if (Math.abs(d) > 50) mostrar(n + (d < 0 ? 1 : -1)); });
visor.addEventListener('close', () => obras[n].focus({preventScroll: true}));

const menu = $('#menu');
$('.abre-menu').addEventListener('click', () => abrir(menu));
async function fecharMenu() {
  if (!menu.open || menu.classList.contains('saindo')) return;
  menu.classList.add('saindo');
  await Promise.all(menu.getAnimations().map(a => a.finished.catch(() => {})));
  menu.close();
}
menu.addEventListener('close', () => menu.classList.remove('saindo', 'escolhido'));
menu.addEventListener('cancel', ev => { ev.preventDefault(); fecharMenu(); });

/* ---------- passagem: do item do menu ao capítulo ---------- */
const folha = $('.passagem'), letraFolha = $('i', folha);
const CORTE = 'cubic-bezier(.76,0,.18,1)';
let cruzando = false;
async function atravessar(hash) {
  cruzando = true;
  const destino = $(hash), alvo = $('.capitular .alvo', destino), noMenu = menu.open;
  // o desenho da letra ocupa o lugar exato em que o metal estará
  let x = innerWidth / 2, y = innerHeight / 2, lado = Math.min(innerWidth, innerHeight) * .7, letra = 'z';
  if (alvo) {
    const r = alvo.getBoundingClientRect(), p = alvo.closest('.preso').getBoundingClientRect();
    x = r.left + r.width / 2; y = r.top - p.top + r.height / 2; lado = r.height; letra = 'zenith'[alvo.dataset.letra];
  }
  const titulo = destino.hasAttribute('data-titulo') && $('h2', destino);
  letraFolha.textContent = '';
  letraFolha.style.fontSize = '';
  Object.assign(letraFolha.style, {left: x - lado / 2 + 'px', top: y - lado / 2 + 'px', width: lado + 'px', height: lado + 'px', backgroundImage: `url(assets/letra-${letra}.webp?v=2)`});
  if (titulo) {
    // sem letra de metal: a folha escreve o próprio título no lugar dele
    const r = titulo.getBoundingClientRect(), s = destino.getBoundingClientRect();
    titulo.classList.add('visto');
    letraFolha.textContent = titulo.textContent;
    Object.assign(letraFolha.style, {left: r.left + 'px', top: r.top - s.top + 'px', width: r.width + 'px', height: r.height + 'px', backgroundImage: 'none', fontSize: getComputedStyle(titulo).fontSize});
  }
  try {
    (noMenu ? menu : document.body).append(folha);
    folha.style.display = 'block';
    folha.style.background = noMenu ? 'none' : '';
    menu.classList.toggle('escolhido', noMenu);
    const escreve = letraFolha.animate({clipPath: ['polygon(0 -30%,0 -30%,-60% 130%,-60% 130%)', 'polygon(0 -30%,165% -30%,105% 130%,-60% 130%)']}, {duration: 480, delay: noMenu ? 180 : 200, easing: CORTE, fill: 'both'});
    if (!noMenu) await folha.animate({clipPath: ['polygon(0 145%,100% 100%,100% 145%,0 145%)', 'polygon(0 0,100% -45%,100% 145%,0 145%)']}, {duration: 540, easing: CORTE, fill: 'both'}).finished;
    await escreve.finished;
    folha.style.background = '';
    if (noMenu) { document.body.append(folha); menu.close(); }
    history.pushState(null, '', hash);
    destino.scrollIntoView({behavior: 'instant', block: 'start'});
    if (!destino.hasAttribute('tabindex')) destino.tabIndex = -1;
    destino.focus({preventScroll: true});
    rolar(); encaixar();
    await new Promise(r => setTimeout(r, 90));
    await folha.animate({clipPath: ['polygon(0 0,100% 0,100% 100%,0 145%)', 'polygon(0 0,100% 0,100% -45%,0 0)']}, {duration: 660, easing: CORTE, fill: 'both'}).finished;
  } finally {
    folha.style.display = 'none';
    [folha, letraFolha].forEach(n => n.getAnimations().forEach(a => a.cancel()));
    cruzando = false;
  }
}
$$('.indice a,.marca,.rodape a[href^="#"],#menu a').forEach(a => a.addEventListener('click', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
  if (calmo.matches) { menu.close(); return; }
  ev.preventDefault();
  if (!cruzando) atravessar(a.hash);
}));

/* ---------- gavetas: altura e conteúdo se abrem no mesmo gesto ---------- */
function gaveta(d, abrir) {
  const corpo = $('.gaveta-corpo', d);
  if (abrir) {
    d.open = true;
    corpo.offsetHeight; // fixa o ponto de partida
    d.classList.add('aberta');
  } else {
    d.classList.remove('aberta');
    if (calmo.matches) d.open = false;
  }
}
$$('.gaveta').forEach(d => {
  $('summary', d).addEventListener('click', ev => { ev.preventDefault(); gaveta(d, !d.classList.contains('aberta')); });
  $('.gaveta-corpo', d).addEventListener('transitionend', ev => { if (ev.target === ev.currentTarget && !d.classList.contains('aberta')) d.open = false; });
  // aberta por outra via, como a busca do navegador
  d.addEventListener('toggle', () => { if (d.open && !d.classList.contains('aberta')) gaveta(d, true); });
});
$$('a[href="#cuidados"],a[href="#workshop"]').forEach(a => a.addEventListener('click', () => gaveta($(a.hash), true)));
if (['#cuidados', '#workshop'].includes(location.hash)) gaveta($(location.hash), true);
/* ---------- conte sua ideia ---------- */
const ideia = $('#ideia-janela'), forma = $('#ideia-forma');
const estilos = $('#ideia-estilos');
tecNomes.forEach(t => {
  const nome = $('h3', t).textContent.trim();
  if (nome === 'Coberturas') return;
  const l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span');
  Object.assign(r, {type: 'radio', name: 'style', value: nome});
  const i = new Image(); i.src = $('img', t).src; i.alt = ''; i.loading = 'lazy';
  s.textContent = nome; l.append(r, i, s); estilos.append(l);
});
$$('[data-ideia]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); abrir(ideia); }));
forma.addEventListener('submit', ev => {
  ev.preventDefault();
  const d = new FormData(forma), cm = k => d.get(k) ? d.get(k) + ' cm' : 'preciso de ajuda';
  const t = ['Oi, Pedro! Quero conversar sobre uma tatuagem.', 'Região do corpo: ' + d.get('region'), 'Altura: ' + cm('height'), 'Largura: ' + cm('width'),
    'Visual ou técnica de interesse: ' + d.get('style'), 'Cobertura de tatuagem existente: ' + (d.has('cover') ? 'sim' : 'não')];
  if (d.get('description').trim()) t.push('Minha ideia: ' + d.get('description').trim());
  open('https://wa.me/5561981110353?text=' + encodeURIComponent(t.join('\n')), '_blank', 'noopener,noreferrer');
});

/* ---------- início ---------- */
const pronto = () => { raiz.classList.add('pronto'); rolar(); };
const espera = ms => new Promise(r => setTimeout(r, ms));
document.fonts.ready.then(async () => {
  if (!raiz.classList.contains('intro')) return pronto();
  // o metal compila antes, para não tirar quadros do desenho
  await Promise.race([objeto, espera(900)]);
  await introducao({raiz, pronto}).catch(() => { raiz.classList.remove('intro', 'intro-viva'); pronto(); });
});
