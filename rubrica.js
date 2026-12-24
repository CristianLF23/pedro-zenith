// Rubrica: a inscrição de Zenith como um único objeto de metal líquido.
// Cada letra é um campo de distância extraído do desenho original; o relevo,
// a gravura e a passagem de uma letra para a outra são calculados no shader.
const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

// a mesma luz serve às letras e à introdução
export const ESTUDIO = `// estúdio fotográfico: caixas de luz longas, chão escuro e um fio de vermelho
vec3 estudio(vec3 d){
  d.xy+=uLuz*.55;
  d+=.09*sin(d.yzx*5.+uTempo*.25);
  float ceu=smoothstep(-.12,.16,d.y)*mix(.13,.02,smoothstep(.0,.6,d.y));
  float caixa=smoothstep(.4,.62,d.y)*(1.-smoothstep(.76,.94,d.y));
  float faixaE=smoothstep(.15,.0,abs(d.x+.6+d.y*.22));
  float faixaD=smoothstep(.1,.0,abs(d.x-.76-d.y*.15));
  float chao=smoothstep(.0,-.9,d.y)*.09;
  vec3 c=vec3(1.,.985,.96)*(ceu+caixa*2.1+faixaE*1.5+faixaD*2.2+chao);
  c+=MARCA*smoothstep(.17,.0,abs(d.y+.46+d.x*.3))*mix(.95,.45,uTinta);
  return c;
}
`;

// Três etapas: as curvas, baratas, na tela toda; o metal, caro, num quadro próprio com limite de
// tamanho; e a montagem, que junta sombra, metal e o recorte das palavras na resolução da tela.
const BASE = `#version 300 es
precision highp float;
uniform sampler2D uCampo,uGravura,uCurvas,uTexto;
uniform vec4 uPalavra[3];
uniform vec2 uCentro,uLuz;
uniform vec3 uGiro;
uniform float uEscala,uTempo,uPassagem,uLinhas,uTinta,uAlfa,uFrase,uPonto;
uniform int uA,uB;
out vec4 cor;
const float LADO=192.;
const vec3 MARCA=vec3(.93,.17,.22);

float minS(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 celula(vec2 p,int i,float lado){
  vec2 u=vec2(p.x,-p.y)*.5+.5;
  u=clamp(u,1./lado,1.-1./lado);
  return vec2((u.x+float(i))/6.,u.y);
}
float letra(vec2 p,int i){
  vec2 q=clamp(p,-.985,.985);
  return textureLod(uCampo,celula(q,i,LADO),0.).r+length(p-q);
}
// leitura cúbica: evita facetas nos reflexos
float letraSuave(vec2 p,int i){
  vec2 q=clamp(p,-.97,.97);
  vec2 u=(vec2(q.x,-q.y)*.5+.5)*LADO-.5,f=fract(u);u=floor(u);
  vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,d=f*f*f/6.;
  vec2 s0=a+b,s1=c+d,o0=u-.5+b/s0,o1=u+1.5+d/s1;
  #define L(x,y) textureLod(uCampo,vec2(((x)/LADO+float(i))/6.,(y)/LADO),0.).r
  float r=(L(o0.x,o0.y)*s0.x+L(o1.x,o0.y)*s1.x)*s0.y+(L(o0.x,o1.y)*s0.x+L(o1.x,o1.y)*s1.x)*s1.y;
  return r+length(p-q);
}
// distância longa e macia, só para as curvas de nível
float curvas(vec2 p,int i){
  vec2 q=clamp(p,-1.97,1.97);
  // a textura guarda só a diferença para um círculo: sobra precisão para curvas lisas
  return textureLod(uCurvas,celula(q*.5,i,192.),0.).r+length(q)-.6+length(p-q);
}
// palavras que passam atrás da letra
float texto(vec2 f,float nivel){
  float m=0.;
  for(int i=0;i<3;i++){
    vec2 u=(f-uPalavra[i].xy)/max(uPalavra[i].zw,1.);
    if(uPalavra[i].z>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)m=max(m,textureLod(uTexto,vec2(u.x,(float(i)+1.-u.y)/3.),nivel).r);
  }
  return m;
}
// Z do manifesto: os dois losangos se recolhem para não cobrir a palavra do meio, e a
// pequena falha do traço fecha; tudo volta quando ele segue para o E
float cheio(float d,vec2 p){
  float l=min(dot(abs(p-vec2(-.417,.063)),vec2(1.)),dot(abs(p-vec2(.464,.057)),vec2(1.)));
  d+=.35*uFrase*(1.-smoothstep(.155,.22,l));
  return min(d,length(p-vec2(.344,.364))-.07*uFrase+.05*(1.-uFrase));
}
float volume(vec3 p,bool suave){
  float onda=sin(3.14159*uPassagem);
  p.z+=.055*sin(p.y*3.7+p.x*1.9+uTempo*.55)+.03*sin(p.x*5.1-uTempo*.4);
  p.xy+=onda*.075*vec2(sin(p.y*7.+uTempo*2.3),sin(p.x*6.-uTempo*1.9));
  float d;
  if(uPassagem<=.001)d=suave?letraSuave(p.xy,uA):letra(p.xy,uA);
  else{
    float a=suave?letraSuave(p.xy,uA):letra(p.xy,uA),b=suave?letraSuave(p.xy,uB):letra(p.xy,uB);
    d=mix(a,b,uPassagem)-.045*onda;
  }
  if(uFrase>.002&&uA==0)d=mix(cheio(d,p.xy),d,uPassagem);
  float r=.092+.03*onda;
  vec2 w=vec2(d+r,abs(p.z)-.028);
  float s=min(max(w.x,w.y),0.)+length(max(w,0.))-r;
  if(onda>.02){
    for(int i=0;i<3;i++){
      float k=float(i)*2.1+uTempo*.9;
      vec3 c=vec3(cos(k)*.62,sin(k*1.3)*.6,sin(k*.8)*.25)*(.5+.7*onda);
      s=minS(s,length(p-c)-.085*onda,.22);
    }
  }
  return s;
}
${ESTUDIO}mat3 giro(vec3 r){
  vec3 s=sin(r),c=cos(r);
  mat3 x=mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x),y=mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y),z=mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1);
  return y*x*z;
}
`;

const LINHAS = BASE + `void main(){
  vec2 uv=(gl_FragCoord.xy-uCentro)/uEscala;
  vec4 saida=vec4(0.);
  mat3 R=giro(uGiro);
  vec3 o=vec3(0.,0.,4.2)*R,v=normalize(vec3(uv,-4.2))*R;

  // curvas de nível: a pele em volta da letra lida como território
  {
    float tp=-o.z/v.z;vec2 q=(o+v*tp).xy;
    float d=curvas(q,uA);if(uPassagem>.001)d=mix(d,curvas(q,uB),uPassagem);
    d=mix(d,length(q)-.6,smoothstep(1.,1.9,length(q)));
    d+=.016*sin(q.x*3.1+uTempo*.5)*sin(q.y*2.7-uTempo*.37);
    // a primeira curva é a vermelha, sempre junto da letra; as demais respiram para fora
    float n=(d-.165)/(.125+.008*sin(uTempo*.45)),fw=max(fwidth(n),1e-4),qual=floor(n+.5);
    // espessura em pontos da página, igual em qualquer resolução
    float meia=.62*uPonto;
    float l=1.-smoothstep(fw*(meia-.5),fw*(meia+.5),abs(fract(n+.5)-.5));
    float marca=1.-step(.5,abs(qual));
    float a=l*uLinhas*step(-.5,qual)*(1.-smoothstep(.55,1.45,fw*uPonto));
    a*=mix(.36*exp(-max(d-.16,0.)*mix(1.15,1.7,uTinta)),.95,marca);
    vec3 c=mix(mix(vec3(.92,.9,.87),vec3(.05),uTinta),MARCA,marca);
    a*=1.-texto(gl_FragCoord.xy,0.);
    saida=vec4(c*a,a);
  }
  cor=saida*uAlfa;
}`;

const MARGEM = 1.3;
const METAL = BASE + `void main(){
  vec2 uv=(gl_FragCoord.xy-uCentro)/uEscala;
  float px=1./uEscala;
  vec4 saida=vec4(0.);
  mat3 R=giro(uGiro);
  vec3 o=vec3(0.,0.,4.2)*R,v=normalize(vec3(uv,-4.2))*R;
  float b=dot(o,v),disc=b*b-(dot(o,o)-1.9);
  // antes de percorrer o volume: se o raio passa longe do contorno, não há metal aqui
  float onda=sin(3.14159*uPassagem);
  vec2 q=(o-v*(o.z/v.z)).xy;
  float longe=letra(q,uA);if(uPassagem>.001)longe=min(longe,letra(q,uB));
  if(uFrase>.002&&uA==0)longe=min(longe,length(q-vec2(.344,.364))-.08);
  if(onda>.02)for(int i=0;i<3;i++){
    float k=float(i)*2.1+uTempo*.9;
    longe=min(longe,length(q-vec2(cos(k)*.62,sin(k*1.3)*.6)*(.5+.7*onda))-.3*onda);
  }
  if(disc>0.&&longe<.05+.3*length(v.xy/v.z)+.2*onda){
    float r=sqrt(disc),t=-b-r,fim=-b+r;
    // entra direto na fatia ocupada pela letra
    float e=.215+.265*onda;
    float z0=(e-o.z)/v.z,z1=(-e-o.z)/v.z;
    t=max(t,min(z0,z1));fim=min(fim,max(z0,z1));
    float fino=max(.0016,px*.3),perto=1.,tPerto=t;bool bateu=false;
    for(int i=0;i<48&&t<fim;i++){
      float d=volume(o+v*t,false);
      if(d<perto){perto=d;tPerto=t;}
      if(d<fino){bateu=true;break;}
      t+=d*.82;
    }
    if(!bateu)t=tPerto;
    float cobre=bateu?1.:1.-smoothstep(0.,px*1.6,perto);
    if(cobre>0.){
      vec3 p=o+v*t;vec2 h=vec2(1.,-1.)*.009;
      vec3 n=normalize(h.xyy*volume(p+h.xyy,true)+h.yyx*volume(p+h.yyx,true)+h.yxy*volume(p+h.yxy,true)+h.xxx*volume(p+h.xxx,true));
      float g=0.;
      {
        // sulcos do buril, lidos da gravura original
        float m=uPassagem,k=.009;vec3 s=vec3(0.);
        #define G(q,i) texture(uGravura,celula(q,i,384.)).r
        s+=(1.-m)*vec3(G(p.xy,uA),G(p.xy+vec2(k,0.),uA),G(p.xy+vec2(0.,k),uA));
        if(m>.001)s+=m*vec3(G(p.xy,uB),G(p.xy+vec2(k,0.),uB),G(p.xy+vec2(0.,k),uB));
        g=s.x;float frente=smoothstep(.35,.85,abs(n.z));
        n=normalize(n-vec3(s.y-s.x,s.z-s.x,0.)*.55*frente);
        g*=frente;
      }
      vec3 nm=R*n,vm=R*v;
      vec3 rf=reflect(vm,nm);
      float f=pow(1.-max(dot(-vm,nm),0.),4.);
      vec3 luz=estudio(rf);
      vec3 metal=luz*mix(vec3(.62,.615,.62),vec3(1.),f)+vec3(.007)+g*(.05+.5*dot(luz,vec3(.33)))*vec3(1.,.985,.96);
      vec3 nanquim=vec3(.006)+luz*(.11+.75*f)+g*.022;
      vec3 c=mix(metal,nanquim,uTinta);
      c*=.72+.28*smoothstep(-.05,.1,p.z*sign(n.z)+.02);
      c=c*(1.+c*.18)/(1.+c*.62);
      c=pow(c,vec3(.4545*1.06));
      saida=vec4(c*cobre,cobre);
    }
  }
  cor=saida;
}`;

const MONTAGEM = BASE + `uniform sampler2D uMetal;
uniform float uFaixa;
void main(){
  vec2 uv=(gl_FragCoord.xy-uCentro)/uEscala;
  vec4 saida=vec4(0.);
  if(uTinta>.01&&length(uv)<1.5){
    float s=letra(uv+vec2(-.05,.13),uA);if(uPassagem>.001)s=mix(s,letra(uv+vec2(-.05,.13),uB),uPassagem);
    saida=vec4(0.,0.,0.,smoothstep(.2,-.12,s)*.3*uTinta);
  }
  if(max(abs(uv.x),abs(uv.y))<${MARGEM.toFixed(2)}){
    vec4 m=textureLod(uMetal,uv/${(MARGEM * 2).toFixed(2)}*uFaixa+.5,0.);
    if(m.a>.002){
      vec3 c=m.rgb/m.a;
      // onde uma palavra passa, ela aparece em tinta, recortada no metal; em volta
      // dela só os pretos do metal clareiam, para o recorte nunca se perder
      float neg=texto(gl_FragCoord.xy,0.),halo=smoothstep(.05,.32,max(neg,max(texto(gl_FragCoord.xy,5.),texto(gl_FragCoord.xy,6.))));
      if(halo>.004){
        float y=clamp(dot(c,vec3(.3,.59,.11)),0.,1.);
        c=mix(mix(c,c+(1.-y)*.5,halo),vec3(.043,.039,.039),neg);
      }
      saida=vec4(c*m.a,m.a)+saida*(1.-m.a);
    }
  }
  cor=saida*uAlfa;
}`;

async function pixels(url, canais, faixa = 1) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  const b = await createImageBitmap(await r.blob(), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
  const c = document.createElement('canvas');
  c.width = b.width; c.height = b.height;
  const x = c.getContext('2d', {willReadFrequently: true});
  x.drawImage(b, 0, 0);
  const d = x.getImageData(0, 0, b.width, b.height).data;
  const s = canais === 16 ? new Float32Array(b.width * b.height) : new Uint8Array(b.width * b.height);
  for (let i = 0; i < s.length; i++) s[i] = canais === 16 ? (d[i * 4] * 256 + d[i * 4 + 1]) / 65535 * faixa - .5 : d[i * 4];
  return {s, w: b.width, h: b.height};
}

export async function criarRubrica(canvas) {
  const gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance'});
  if (!gl) throw new Error('sem WebGL2');
  const [campo, gravura, curvas] = await Promise.all([pixels('assets/campo.png?v=2', 16), pixels('assets/gravura.webp?v=2', 8), pixels('assets/campo-linhas.png', 16, 3)]);
  for (let y = 0, i = 0; y < curvas.h; y++) for (let x = 0; x < curvas.w; x++, i++) curvas.s[i] -= Math.hypot(((x % curvas.h + .5) / curvas.h * 2 - 1) * 2, ((y + .5) / curvas.h * 2 - 1) * 2) - .6;
  let palavras = null;
  const monta = (tipo, fonte) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte); gl.compileShader(s);
    return s;
  };
  let linhas, metal, montagem, quadro, texMetal, ladoAtual = 0;
  function programa(fonte) {
    const prog = gl.createProgram(), v = monta(gl.VERTEX_SHADER, VERT), f = monta(gl.FRAGMENT_SHADER, fonte);
    gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    return {prog, f, U: new Proxy({}, {get: (o, n) => o[n] ??= gl.getUniformLocation(prog, n)})};
  }
  function preparar() {
    [linhas, metal, montagem] = [LINHAS, METAL, MONTAGEM].map(programa);
    for (const {prog, f, U} of [linhas, metal, montagem]) {
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) || gl.getProgramInfoLog(prog) || 'shader');
      gl.useProgram(prog);
      gl.uniform1i(U.uCampo, 0); gl.uniform1i(U.uGravura, 1); gl.uniform1i(U.uCurvas, 2); gl.uniform1i(U.uTexto, 3); gl.uniform1i(U.uMetal, 4);
    }
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const tex = (n, interno, formato, tipo, d, mip) => {
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, interno, d.w, d.h, 0, formato, tipo, d.s);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    };
    tex(0, gl.R16F, gl.RED, gl.FLOAT, campo, false);
    tex(1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gravura, true);
    tex(2, gl.R16F, gl.RED, gl.FLOAT, curvas, false);
    tex(3, gl.R8, gl.RED, gl.UNSIGNED_BYTE, palavras || {s: new Uint8Array(1), w: 1, h: 1}, true);
    tex(4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, {s: null, w: 4, h: 4}, false);
    texMetal = gl.getParameter(gl.TEXTURE_BINDING_2D);
    quadro = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadro);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texMetal, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    ladoAtual = 0;
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  preparar();
  let perdido = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); perdido = true; });
  canvas.addEventListener('webglcontextrestored', () => { preparar(); perdido = false; });
  const caixas = new Float32Array(12);
  return {
    // três faixas empilhadas com as palavras já desenhadas
    escrever(tela) {
      const d = tela.getContext('2d').getImageData(0, 0, tela.width, tela.height).data, s = new Uint8Array(tela.width * tela.height);
      for (let i = 0; i < s.length; i++) s[i] = d[i * 4 + 3];
      palavras = {s, w: tela.width, h: tela.height};
      if (perdido) return;
      gl.activeTexture(gl.TEXTURE3);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, palavras.w, palavras.h, 0, gl.RED, gl.UNSIGNED_BYTE, s);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    limpar() { if (!perdido) { gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); } },
    // largura e altura da tela de desenho em pontos da página; só mudam quando a janela muda.
    // lado: maior quadro permitido para o metal, em pixels
    desenhar(e, qualidade, largura = innerWidth, altura = innerHeight, lado = 2600) {
      if (perdido) return;
      const w = Math.round(largura * qualidade), h = Math.round(altura * qualidade);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const cx = e.x * qualidade, cy = h - e.y * qualidade, s = e.escala * qualidade;
      for (let i = 0; i < 3; i++) {
        const p = e.palavras && e.palavras[i];
        caixas.set(p ? [p.x * qualidade, h - (p.y + p.h) * qualidade, p.w * qualidade, p.h * qualidade] : [0, 0, 0, 0], i * 4);
      }
      const etapa = ({prog, U}, x, y, escala) => {
        gl.useProgram(prog);
        gl.uniform2f(U.uCentro, x, y); gl.uniform1f(U.uEscala, escala); gl.uniform1f(U.uPonto, qualidade);
        gl.uniform3f(U.uGiro, e.rx, e.ry, e.rz); gl.uniform2f(U.uLuz, e.lx, e.ly);
        gl.uniform1f(U.uTempo, e.tempo); gl.uniform1f(U.uPassagem, e.passagem);
        gl.uniform1f(U.uLinhas, e.linhas); gl.uniform1f(U.uTinta, e.tinta); gl.uniform1f(U.uAlfa, e.alfa); gl.uniform1f(U.uFrase, e.frase);
        gl.uniform4fv(U.uPalavra, caixas);
        gl.uniform1i(U.uA, e.a); gl.uniform1i(U.uB, e.b);
        if (U.uFaixa) gl.uniform1f(U.uFaixa, faixa);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const r = s * MARGEM, aparece = cy + r > 0 && cy - r < h && cx + r > 0 && cx - r < w;
      let faixa = 1;
      if (aparece) {
        lado = Math.round(lado);
        if (lado !== ladoAtual) {
          gl.activeTexture(gl.TEXTURE4);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, lado, lado, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          ladoAtual = lado;
        }
        // letra pequena sai na resolução da tela; a grande é reduzida até caber no quadro
        const k = Math.min(1, (lado - 4) / (r * 2)), m = lado / 2;
        faixa = r * 2 * k / lado;
        const x0 = Math.max(0, Math.floor(m + (Math.max(0, cx - r) - cx) * k) - 2), x1 = Math.min(lado, Math.ceil(m + (Math.min(w, cx + r) - cx) * k) + 2);
        const y0 = Math.max(0, Math.floor(m + (Math.max(0, cy - r) - cy) * k) - 2), y1 = Math.min(lado, Math.ceil(m + (Math.min(h, cy + r) - cy) * k) + 2);
        gl.bindFramebuffer(gl.FRAMEBUFFER, quadro);
        gl.viewport(0, 0, lado, lado);
        gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
        // o quadro não pode ser lido enquanto é escrito
        gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null);
        etapa(metal, m, m, s * k);
        gl.bindTexture(gl.TEXTURE_2D, texMetal);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.enable(gl.BLEND);
      }
      gl.viewport(0, 0, w, h);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (e.linhas > .003) etapa(linhas, cx, cy, s);
      if (!aparece) return;
      const b = s * (e.tinta > .01 ? 1.5 : MARGEM);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(cx - b), Math.floor(cy - b), Math.ceil(b * 2), Math.ceil(b * 2));
      etapa(montagem, cx, cy, s);
    }
  };
}
