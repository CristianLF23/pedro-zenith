import {criarRubrica} from './rubrica.js?v=13';
import {introducao} from './intro.js?v=8';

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
let capitulo = -1;
function capituloAtual(y, h) {
  let k = 0;
  capitulos.forEach((c, i) => { if (medida.capitulos[i] - y <= h * .55) k = i; });
  if (k === capitulo) return;
  capitulo = k;
  const atual = capitulos[k];
  raiz.classList.toggle('claro', atual.dataset.fundo === 'claro');
  raiz.classList.toggle('no-inicio', k === 0);
  raiz.classList.toggle('no-fim', atual.id === 'contato');
  for (const l of links) {
    if (l.hash === '#' + atual.id) l.setAttribute('aria-current', 'true');
    else l.removeAttribute('aria-current');
  }
}

/* ---------- movimento ligado à rolagem ---------- */
const linhas = $$('[data-desliza]').map(n => ({n, cena: n.closest('[data-cena]'), v: +n.dataset.desliza, dx: 0}));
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
const alvos = $$('.alvo');
const medida = {};
function medir() {
  const y = scrollY, caixa = n => { const r = n.getBoundingClientRect(); return {topo: r.top + y, alto: r.height}; };
  medida.pagina = raiz.scrollHeight;
  medida.capitulos = capitulos.map(c => caixa(c).topo);
  medida.tec = caixa(tec); medida.hero = caixa(hero); medida.inscricao = caixa(inscricao);
  for (const l of linhas) l.m = caixa(l.cena);
  for (const p of parala) p.m = caixa(p.n.parentElement);
  // cada letra é guardada em relação à cena presa em que ela mora
  medida.alvos = alvos.map(n => {
    const preso = n.closest('.preso'), r = n.getBoundingClientRect(), p = preso.getBoundingClientRect(), c = caixa(n.closest('[data-cena]'));
    return {n, x: r.left + r.width / 2, y: r.top - p.top + r.height / 2, s: r.height / 2, largo: r.width, topo: c.topo, curso: Math.max(0, c.alto - p.height)};
  });
  const f = linhas.length && linhas[0].n.parentElement;
  if (f) {
    const p = f.closest('.preso').getBoundingClientRect();
    medida.corpo = parseFloat(getComputedStyle(f).fontSize);
    for (const l of linhas) { const r = l.n.getBoundingClientRect(); l.r = {x: r.left - l.dx, y: r.top - p.top, h: r.height}; }
  }
}
// As palavras do manifesto chegam, param alinhadas para a leitura e depois seguem. Elas perseguem
// a rolagem com um atraso curto: o gesto do dedo vem aos saltos, o movimento delas não.
function deslizar(dt) {
  const h = innerHeight, y = scrollY;
  for (const l of linhas) {
    const topo = l.m.topo - y, longe = topo + l.m.alto < -h * .1 || topo > h * 1.1;
    const d = limite(-topo / Math.max(1, l.m.alto - h), -.6, 1.6) - .5, u = Math.max(0, Math.abs(d) - .12);
    const alvo = Math.sign(d) * 1.5 * u * u / (u + .1) * l.v * innerWidth / 100;
    const dx = longe || !dt ? alvo : l.dx + (alvo - l.dx) * (1 - Math.exp(-dt * 9));
    if (Math.abs(dx - l.dx) < .02) continue;
    l.dx = dx;
    l.n.style.transform = `translate3d(${dx.toFixed(2)}px,0,0)`;
  }
}
// posição, na janela, do topo da cena presa
const presa = (a, y) => limite(y, a.topo, a.topo + a.curso) - y;
function rolar() {
  const h = innerHeight, y = scrollY;
  if (!medida.alvos) medir();
  capituloAtual(y, h);
  if (larga.matches || calmo.matches) {
    const p = limite((y - medida.tec.topo) / Math.max(1, medida.tec.alto - h));
    ligarTecnica(Math.min(tecNomes.length - 1, Math.floor(p * tecNomes.length * .999)));
  }
  if (calmo.matches) return;
  if (medida.hero.topo + medida.hero.alto > y) hero.style.setProperty('--p', limite(y / h).toFixed(4));
  if (!deslizar.solto) deslizar(0);
  for (const {n, v, m} of parala) {
    const topo = m.topo - y;
    if (topo + m.alto < -80 || topo > h + 80) continue;
    n.style.transform = `translate3d(0,${(((topo + m.alto / 2) / h - .5) * v).toFixed(2)}%,0) scale(1.14)`;
  }
  if (medida.inscricao.topo - y < h) {
    // termina de escrever no fim real da página, em qualquer altura de tela
    inscricao.style.setProperty('--escrita', limite(1 - (medida.pagina - h - y - 8) / (h * .6)).toFixed(4));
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
let remedir = true;
function atualizar() {
  pedido = 0;
  if (remedir) { remedir = false; medir(); }
  cabecalho(); rolar();
}
const agendar = () => { pedido ||= requestAnimationFrame(atualizar); };
const mudou = () => { remedir = true; agendar(); };
addEventListener('scroll', agendar, {passive: true});
addEventListener('resize', mudou);
new ResizeObserver(mudou).observe(document.body);
document.fonts.ready.then(mudou);
tecNomes.forEach((n, i) => $('button', n).addEventListener('click', () => {
  if (!larga.matches) return;
  const r = tec.getBoundingClientRect();
  scrollTo({top: scrollY + r.top + (r.height - innerHeight) * ((i + .5) / tecNomes.length), behavior: calmo.matches ? 'instant' : 'smooth'});
}));

/* ---------- o objeto ---------- */
let encaixar = () => {};
async function ligarObjeto() {
  const tela = $('.rubrica'), trilho = $('.trilho');
  const obj = await criarRubrica(tela);
  raiz.classList.add('com-metal');
  const e = {x: innerWidth / 2, y: innerHeight * .8, escala: 90, rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, tempo: 0, a: 0, b: 0, passagem: 0, linhas: 0, tinta: 0, alfa: 1, frase: 1};
  const desvio = {x: 0, y: 0, s: 0};
  const dedo = {x: 0, y: 0};
  let alvo = null, t0 = performance.now(), velho = scrollY, impulso = 0, passo = 0, visivel = false;
  // a resolução acompanha a tela do aparelho; cai só se isso de fato devolver fluidez
  const toque = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
  // no computador, o dobro nas telas comuns e o nativo nas densas, até dez milhões de pixels
  const maximo = () => {
    const dpr = devicePixelRatio || 1;
    return toque ? Math.min(dpr, 2.5) : Math.min(Math.max(2, Math.min(dpr, 2.5)), Math.sqrt(1e7 / (innerWidth * innerHeight)));
  };
  let teto = maximo(), qualidade = teto, nivel = 0, tela0 = {w: innerWidth, h: innerHeight};
  const ritmo = {base: 34, tempos: [], soma: 0, prova: 0, espera: 0, suspeita: 0, origem: 0, pausa: 60};
  // primeiro encolhe só o quadro do metal, que quase não se nota; depois a tela toda
  const NIVEIS = [[1, 1], [.8, 1], [.64, .9], [.52, .75], [.42, .6], [.34, .5]];
  let lado = 0;
  function ajustar(k) {
    nivel = k;
    lado = Math.max(360, (toque ? 1100 : 2600) * NIVEIS[k][0]);
    qualidade = Math.max(Math.min(1.25, teto), teto * NIVEIS[k][1]);
  }
  ajustar(0);
  const medirTela = () => {
    const novo = maximo();
    if (Math.abs(novo - teto) > .01) { teto = novo; ajustar(nivel); }
    tela0 = {w: tela.clientWidth || innerWidth, h: tela.clientHeight || innerHeight};
    if (alvo) assentar();
  };
  addEventListener('resize', medirTela);
  function avaliar(real, desenhou) {
    if (real > 1500) return;
    ritmo.tempos.push(real); ritmo.soma += real;
    if (ritmo.tempos.length < 40 && !(ritmo.soma > 1200 && ritmo.tempos.length > 4)) return;
    const t = ritmo.tempos.sort((a, b) => a - b), meio = t[t.length >> 1];
    const m = t.reduce((s, x) => s + Math.min(x, meio * 4), 0) / t.length;
    ritmo.tempos = []; ritmo.soma = 0;
    // o passo natural do aparelho: em economia de energia ele já é de 33 ms, e isso não é culpa do desenho
    ritmo.base = Math.min(ritmo.base, meio);
    if (!desenhou) return;
    // o quadro típico esconde os perdidos: um atrasado em cada sete já se vê. Duas medidas seguidas
    // confirmam, para um engasgo isolado não tirar nitidez
    const perde = t.filter(x => x > Math.max(12, ritmo.base * 1.5)).length > t.length * .14;
    ritmo.suspeita = perde ? ritmo.suspeita + 1 : 0;
    if (ritmo.prova) {
      // um passo pode não bastar: desce até ajudar; se nada ajuda, a causa é outra e a nitidez volta
      if (m < ritmo.prova * .94) ritmo.prova = 0;
      else if (nivel < NIVEIS.length - 1) ajustar(nivel + 1);
      else { ajustar(ritmo.origem); ritmo.prova = 0; ritmo.espera = ritmo.pausa; ritmo.pausa *= 3; }
    } else if (ritmo.espera) ritmo.espera--;
    else if (ritmo.suspeita > 1 && nivel < NIVEIS.length - 1) { ritmo.prova = m; ritmo.origem = nivel; ajustar(nivel + 1); }
  }
  const caixa = (a, y) => ({x: a.x, y: presa(a, y) + a.y, s: a.s});
  // o trilho da tela copia o da cena: enquanto o título está preso ela para, quando ele sai ela sai junto
  function assentar() {
    trilho.style.top = alvo.topo + 'px';
    trilho.style.height = alvo.curso + tela0.h + 'px';
  }
  function escolher(y = scrollY) {
    // o próximo capítulo assume assim que sua marca entra na tela
    let melhor = null;
    for (const a of medida.alvos) {
      const c = presa(a, y) + a.y;
      if (a.largo && c - a.s < innerHeight * .8 && c + a.s > -a.s * .5) melhor = a;
    }
    return melhor;
  }
  // palavras do manifesto: o motor recebe o desenho e a posição de cada uma
  const frase = $$('.frase span');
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
  function palavras(y) {
    if (!fonte || !linhas[0].r || linhas[0].m.topo + linhas[0].m.alto < y) return null;
    const F = medida.corpo, topo = presa(medida.alvos[0], y);
    return linhas.map(({r, dx}) => {
      const base = topo + r.y + (r.h - (fonte.sobe + fonte.desce) * F) / 2 + fonte.sobe * F;
      return {x: r.x + dx - F * .15, y: base - F * 1.02, w: F * fonte.maior, h: F * 1.4};
    });
  }
  // depois de um salto pelo menu, a letra já está pousada no capítulo
  encaixar = () => {
    // onde não há letra, como na loja, vale a última letra já passada
    if (remedir) { remedir = false; medir(); }
    const n = escolher() || medida.alvos.filter(a => a.topo < scrollY).pop() || medida.alvos[0];
    alvo = n; assentar(); e.a = e.b = +n.n.dataset.letra; e.passagem = 0; e.t = 0; impulso = passo = 0; velho = scrollY;
    desvio.x = desvio.y = desvio.s = 0; e.ry = +(n.n.dataset.giro || 0); e.rx = e.rz = 0; e.frase = e.a === 0 ? 1 : 0;
    e.tinta = raiz.classList.contains('claro') ? 1 : 0;
  };
  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (document.hidden) { t0 = agora; return; }
    // rolagem, palavras e metal saem no mesmo quadro, com a mesma posição
    if (pedido) { cancelAnimationFrame(pedido); atualizar(); }
    const real = agora - t0;
    // em telas de toque de 120 Hz, 60 desenhos por segundo bastam: a rolagem já é nativa.
    // o corte fica entre 120 Hz (8,3 ms) e 90 Hz (11,1 ms), longe dos dois, para o ritmo não alternar
    if (toque && real < 9.7) return;
    const dt = Math.min(.05, real / 1000), y = scrollY, H = innerHeight; t0 = agora;
    if (!medida.alvos) return;
    deslizar.solto = true; deslizar(dt);
    // uma nova medição troca as fichas das letras: segue a da mesma letra
    if (alvo && !medida.alvos.includes(alvo)) { alvo = medida.alvos[+alvo.n.dataset.letra]; assentar(); }
    const novo = escolher(y) || alvo;
    if (!novo) return;
    if (novo !== alvo) {
      const c = caixa(novo, y);
      if (alvo && visivel) { desvio.x = e.x - c.x; desvio.y = e.y - c.y; desvio.s = e.escala - c.s; }
      else { desvio.x = 0; desvio.y = y >= velho ? H * .35 : -H * .35; desvio.s = -c.s * .45; }
      alvo = novo; assentar();
    }
    const c = caixa(alvo, y), k = Math.exp(-dt * 3.4);
    desvio.x *= k; desvio.y *= k; desvio.s *= k;
    e.x = c.x + desvio.x; e.y = c.y + desvio.y; e.escala = Math.max(8, c.s + desvio.s);

    const alcance = e.escala * 1.4;
    const linhasAlvo = .85 * suave(limite(1 - Math.abs(c.y - H / 2) / (H * .72)));
    e.linhas += (linhasAlvo - e.linhas) * (1 - Math.exp(-dt * 3));
    visivel = e.y > -alcance && e.y < H + alcance;
    if (!visivel && e.linhas < .01) { if (tela.dataset.ativa !== 'nao') { obj.limpar(); tela.dataset.ativa = 'nao'; } velho = y; avaliar(real, false); return; }
    tela.dataset.ativa = 'sim';

    // passagem de uma letra para a outra
    const quero = +alvo.n.dataset.letra;
    if (e.a === e.b && quero !== e.a) { e.b = quero; e.passagem = 0; e.t = 0; }
    if (e.a !== e.b) {
      e.t += dt / 1.25;
      e.passagem = suave(limite(e.t));
      if (e.t >= 1) { e.a = e.b; e.passagem = 0; }
    }
    const v = (y - velho) / Math.max(1, H); velho = y;
    // a velocidade do dedo é filtrada antes de inclinar a letra
    passo += (v / Math.max(dt, .004) - passo) * (1 - Math.exp(-dt * 9));
    impulso += limite(passo * dt * 9, -1.1, 1.1); impulso *= Math.exp(-dt * 3.2);
    e.tempo += dt * (1 + Math.abs(impulso) * 1.2);
    const amort = 1 - Math.exp(-dt * 4);
    const base = +(alvo.n.dataset.giro || 0);
    const curso = limite((c.y - H / 2) / H, -1, 1);
    e.ry += (base + dedo.x * .24 + Math.sin(e.tempo * .42) * .1 + impulso * .42 - e.ry) * amort;
    e.rx += (dedo.y * .2 + curso * .5 + Math.sin(e.tempo * .31) * .06 - e.rx) * amort;
    e.rz += (impulso * .1 - e.rz) * amort;
    e.lx += (dedo.x * .6 - e.lx) * amort; e.ly += (-dedo.y * .5 - e.ly) * amort;
    e.tinta += ((raiz.classList.contains('claro') ? 1 : 0) - e.tinta) * (1 - Math.exp(-dt * 5));
    // no manifesto o Z recolhe os losangos; eles voltam ao seguir para o próximo capítulo
    e.frase += ((quero === 0 ? 1 : 0) - e.frase) * (1 - Math.exp(-dt * 3.2));
    e.palavras = palavras(y);
    tela.style.transform = `translate3d(0,${(-presa(alvo, y)).toFixed(2)}px,0)`;
    obj.desenhar(e, qualidade, tela0.w, tela0.h, lado);
    avaliar(real, true);
  }
  medirTela();
  requestAnimationFrame(quadro);
  window.__rubrica = {e, alvos, get qualidade() { return qualidade; }, get nivel() { return nivel; }, get lado() { return lado; }, letra: () => ({cena: alvo && alvo.n.closest('[data-cena]')})};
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
