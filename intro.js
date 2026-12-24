// Introdução: gotas de metal pousam no escuro, escorrem por dentro dos traços da assinatura,
// se fundem e assentam na tinta branca do retrato. O último quadro é a própria abertura.
import {ESTUDIO} from './rubrica.js?v=13';

const LARG = 740, ALT = 985, FIM = 5;
// onde cada gota pousa, nas unidades do pôster; as mesmas de ferramentas/metal-intro.cjs
const GOTAS = [[140, 248], [232, 322], [372, 198], [450, 250], [498, 120], [660, 250], [330, 26], [122, 446], [620, 446], [86, 620], [654, 620]];
const RAIOS = [30, 21, 34, 24, 28, 31, 19, 26, 23, 17, 20];

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uCampo,uTintaFoto;
uniform vec3 uGota[${GOTAS.length}];
uniform vec2 uOrigem,uLuz;
uniform float uEscala,uAltura,uTempo,uFrente,uCalma,uPinta,uAbre,uSai;
out vec4 cor;
const vec3 MARCA=vec3(.93,.17,.22);
const float uTinta=0.;
${ESTUDIO}
float maxS(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float minS(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// leitura cúbica: distância ao contorno e caminho percorrido
vec2 campo(vec2 p){
  vec2 T=vec2(370.,493.),u=p/2.-.5,f=fract(u);u=floor(u);
  vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,d=f*f*f/6.;
  vec2 s0=a+b,s1=c+d,o0=u-.5+b/s0,o1=u+1.5+d/s1;
  #define L(x,y) textureLod(uCampo,vec2(x,y)/T,0.).rg
  return (L(o0.x,o0.y)*s0.x+L(o1.x,o0.y)*s1.x)*s0.y+(L(o0.x,o1.y)*s0.x+L(o1.x,o1.y)*s1.x)*s1.y;
}
// contorno do líquido neste instante: negativo por dentro
float liquido(vec2 p){
  vec2 q=clamp(p,vec2(3.),vec2(${LARG - 3}.,${ALT - 3}.));
  vec2 c=campo(q);float longe=length(p-q);
  float d=maxS(c.x*96.-32.,(c.y*512.-uFrente)*.85,26.*(1.-uCalma)+1.)+longe;
  for(int i=0;i<${GOTAS.length};i++)if(uGota[i].z>.5)d=minS(d,length(p-uGota[i].xy)-uGota[i].z,34.);
  d+=(1.-uCalma)*(1.5*sin(p.x*.041+uTempo*1.1)*sin(p.y*.037-uTempo*.9)+.7*sin((p.x+p.y)*.09+uTempo*1.4));
  return d;
}
float relevo(float d){float r=23.,x=clamp(-d/r,0.,1.);return r*sqrt(1.-(1.-x)*(1.-x));}
void main(){
  vec2 p=(vec2(gl_FragCoord.x,uAltura-gl_FragCoord.y)-uOrigem)/uEscala;
  float px=1./uEscala,fundo=1.-uAbre;
  vec4 saida=vec4(vec3(.043,.039,.039)*fundo,fundo);
  float tinta=0.;
  if(p.x>0.&&p.y>0.&&p.x<${LARG}.&&p.y<${ALT}.)tinta=texture(uTintaFoto,p/vec2(${LARG}.,${ALT}.)).a;
  float d=liquido(p),cobre=smoothstep(px*.9,-px*.9,d);
  vec3 c=vec3(1.);
  if(cobre>.002&&uPinta<.999){
    float e=2.6,h=relevo(d);
    vec2 g=vec2(relevo(liquido(p+vec2(e,0.)))-h,relevo(liquido(p+vec2(0.,e)))-h)/e;
    g*=min(1.,1.9/max(length(g),.001));
    // superfície viva enquanto escorre, quase lisa quando assenta
    g+=.13*vec2(sin(p.x*.021+p.y*.013+uTempo*.7),sin(p.y*.024-p.x*.011-uTempo*.6));
    // os fios do pincel já aparecem gravados no metal
    float s=smoothstep(.35,1.,uCalma);
    if(s>.01){vec2 t=vec2(1.2/${LARG}.,1.2/${ALT}.),w=p/vec2(${LARG}.,${ALT}.);
      g+=.5*s*vec2(textureLod(uTintaFoto,w-vec2(t.x,0.),0.).a-textureLod(uTintaFoto,w+vec2(t.x,0.),0.).a,textureLod(uTintaFoto,w-vec2(0.,t.y),0.).a-textureLod(uTintaFoto,w+vec2(0.,t.y),0.).a);}
    vec3 n=normalize(vec3(-g.x,g.y,1.)),v=normalize(vec3((p.x-370.)*.0011,(430.-p.y)*.0011,-1.));
    vec3 luz=estudio(reflect(v,n));float f=pow(1.-max(dot(-v,n),0.),4.);
    c=luz*mix(vec3(.62,.615,.62),vec3(1.),f)+vec3(.02);
    c=c*(1.+c*.18)/(1.+c*.62);
    c=pow(c,vec3(.4545*1.06))*mix(.45,1.,smoothstep(0.,-2.6,d));
  }
  c=mix(c,vec3(1.),uPinta);
  float a=mix(cobre,tinta,uPinta)*(1.-uSai);
  cor=vec4(c*a,a)+saida*(1.-a);
}`;

const limite = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const vai = (t, a, b) => { t = limite((t - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
const mistura = (a, b, t) => a + (b - a) * t;
const imagem = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = erro; i.src = src; });

async function lerCampo() {
  const r = await fetch('assets/assinatura-campo.png');
  if (!r.ok) throw new Error('campo da introdução');
  const b = await createImageBitmap(await r.blob(), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
  const c = document.createElement('canvas'); c.width = b.width; c.height = b.height;
  const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(b, 0, 0);
  const d = x.getImageData(0, 0, b.width, b.height).data, s = new Float32Array(b.width * b.height * 2);
  for (let i = 0; i < b.width * b.height; i++) {
    s[i * 2] = (d[i * 4] << 4 | d[i * 4 + 1] >> 4) / 4095;
    s[i * 2 + 1] = ((d[i * 4 + 1] & 15) << 8 | d[i * 4 + 2]) / 4095;
  }
  return {s, w: b.width, h: b.height};
}

function motor(tela, campo, tinta) {
  const gl = tela.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false});
  if (!gl) throw new Error('sem WebGL2');
  const monta = (tipo, fonte) => { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); return s; };
  const prog = gl.createProgram(), f = monta(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, monta(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, f); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) || 'introdução');
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  const textura = n => {
    gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  };
  textura(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, campo.w, campo.h, 0, gl.RG, gl.FLOAT, campo.s);
  textura(1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tinta);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const U = {}, u = n => U[n] ??= gl.getUniformLocation(prog, n);
  gl.uniform1i(u('uCampo'), 0); gl.uniform1i(u('uTintaFoto'), 1);
  // um ponto desenhado agora evita a parada da primeira imagem
  gl.uniform1f(u('uEscala'), 1); gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return {
    desenhar(e, gotas) {
      gl.viewport(0, 0, tela.width, tela.height);
      gl.uniform2f(u('uOrigem'), e.x, e.y); gl.uniform2f(u('uLuz'), e.lx, e.ly); gl.uniform1f(u('uAltura'), tela.height);
      for (const k of ['Escala', 'Tempo', 'Frente', 'Calma', 'Pinta', 'Abre', 'Sai']) gl.uniform1f(u('u' + k), e[k.toLowerCase()]);
      gl.uniform3fv(u('uGota'), gotas);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    soltar() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}

export async function introducao({raiz, pronto}) {
  const poster = document.querySelector('.poster'), tela = document.querySelector('.risco'), pular = document.querySelector('.pular-intro');
  const [campo, assinatura] = await Promise.all([lerCampo(), imagem('assets/assinatura.webp'), ...[...document.querySelectorAll('.poster img')].map(i => i.decode().catch(() => {}))]);
  if (!raiz.classList.contains('intro')) return; // demorou demais: a abertura já apareceu
  const metal = motor(tela, campo, assinatura), gotas = new Float32Array(GOTAS.length * 3);

  let t = 0, antes = 0, veloz = 1, entregue = false, qualidade = 1.6, lentos = 0;
  const encurtar = () => { veloz = 6; };
  const gestos = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  gestos.forEach(g => addEventListener(g, encurtar, {passive: true}));
  pular.addEventListener('click', encurtar);
  raiz.classList.add('intro-viva');

  await new Promise(fim => {
    function quadro(agora) {
      const real = antes ? (agora - antes) / 1000 : 0; antes = agora;
      t += Math.min(.05, real) * (t < 3.7 ? veloz : 1);
      if (real > .026 && real < .2 && ++lentos === 8) { qualidade = Math.max(.6, qualidade * .75); lentos = 0; }
      const w = Math.round(innerWidth * qualidade), h = Math.round(innerHeight * qualidade);
      if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }

      // a câmera só respira: chega ao tamanho exato do pôster da abertura
      const r = poster.getBoundingClientRect(), perto = 1 + .07 * (1 - vai(t, 0, 3.9)), kf = r.width / LARG * perto;
      const cx = r.left + r.width / 2, cy = r.top + r.width * .42;
      const e = {
        x: (cx + (r.left - cx) * perto) * qualidade, y: (cy + (r.top - cy) * perto) * qualidade, escala: kf * qualidade, tempo: t,
        frente: mistura(-40, 310, limite((t - .95) / 2.55) ** 1.45), calma: vai(t, 2.4, 3.7), pinta: vai(t, 3.45, 4.35),
        abre: vai(t, 3.75, FIM), sai: vai(t, 4.5, FIM),
        lx: mistura(-.75, .35, vai(t, .3, 4)), ly: mistura(.3, -.12, vai(t, .3, 4))
      };
      GOTAS.forEach(([x, y], i) => {
        // cada gota boia para o seu lugar e some dentro do traço que ela mesma encheu
        const nasce = i * .055, chega = vai(t, nasce, 1.5 + nasce), some = vai(t, 1.5 + nasce, 3.2);
        const boia = 1 - chega, a = i * 2.4;
        gotas[i * 3] = x + (x - 370) * .16 * boia + Math.sin(t * .9 + a) * 15 * boia;
        gotas[i * 3 + 1] = y + (y - 330) * .1 * boia - (70 + i % 3 * 34) * boia + Math.cos(t * .8 + a) * 11 * boia;
        gotas[i * 3 + 2] = RAIOS[i] * vai(t, nasce, .85 + nasce) * (1 - some);
      });
      metal.desenhar(e, gotas);

      if (t > 3.75 && !entregue) { entregue = true; raiz.classList.remove('intro'); pronto(); }
      if (t < FIM) requestAnimationFrame(quadro); else fim();
    }
    requestAnimationFrame(quadro);
  });
  gestos.forEach(g => removeEventListener(g, encurtar));
  raiz.classList.remove('intro-viva');
  metal.soltar(); tela.width = tela.height = 1;
}
