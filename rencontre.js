// « La rencontre », ce qui se cache derrière les quatre tableaux. Elle y traverse quatre souvenirs, l'un après l'autre : le bar, le métro, l'ascenseur, la rue au couchant.
import * as THREE from "three";
import { forme, poser, peinture, image, éclat, rondElle, temps, lumièreCuite, orVivant, toile, CIEL_OUTILS } from "./musee.js";
import { audio } from "./salle.js";
const T = window.TEXTES;
export const monde = new THREE.Scene();
const V = (x, y, z) => new THREE.Vector3(x, y, z), π = Math.PI;
// les lieux se suivent le long de z ; Z0 est le seuil de chacun, et tout se mesure en mètres depuis ce seuil
const NOMS = ["bar", "metro", "ascenseur", "rue"], Z0 = [3, -9.7, -18.75, -28.65];
export const ENTRÉE = [0, -0.5], LUI = [3.55, -2.9], OBSTACLES = [], RLUI = 0.45;
const PLACES = [[3.55, 5.9], [-0.85, 4.45], [1.45, 5.9], [0.75, 12.4]];
// les cadres : lieu, x, distance au seuil, bas, angle, largeur, hauteur, penché
const CADRES = [[0, -2.55, 8.05, 0.95, 0.42, 1, 1.5, 1], [1, -1.5, 8.885, 1.12, 0, 0.48, 0.72, 0], [2, -2.82, 6.95, 1.42, 0, 1.5, 1, 0], [2, 2.82, 6.95, 1.42, 0, 1.5, 1, 0], [3, -1.25, 13, 0.95, 0.3, 1, 1.5, 1]].map(([k, x, y, z, a, l, h, p]) => ({ k, x, z: Z0[k] - y, bas: z, a, l, h, p }));
const RONDS = [[-3.55, 4.3, 0.95], [-3.55, 10.4, 0.95], [-2.55, 8.05, 0.85], [2.75, 2.9, 0.5], [-4.45, 2, 0.6], [-4.45, 6.4, 0.6], [4.4, 1.5, 0.6], [4.45, 11.6, 0.6]].map(([x, y, r]) => [x, Z0[0] - y, r])
  .concat([[-0.62, 1.95, 0.3], [0.62, 3, 0.3], [-0.62, 5.3, 0.3], [0.62, 6.9, 0.3]].map(([x, y, r]) => [x, Z0[1] - y, r]), [[3.38, 1.9, 0.6], [-3.5, 2.4, 0.5], [-3.35, 0.9, 0.55]].map(([x, y, r]) => [x, Z0[2] - y, r]), [[-1.25, 13, 0.75]].map(([x, y, r]) => [x, Z0[3] - y, r]));
const où = (z) => (z > Z0[1] ? 0 : z > Z0[2] ? 1 : z > Z0[3] ? 2 : 3);
const porte = { av: 0, ar: 0, étage: 0, trajet: 0, arrivé: false }, TRAJET = 3.4;
const groupes = [], détails = [], reflets = [], battants = []; let promesse = null, ombres = [], ciel = null, feuilles = null, poussière = null, soleil, ambiance, contre, voyant = null, bandes = [], retours = [], regard = -1, avant = null, ici = -1, nuitDuHall = null;

const CIEL = CIEL_OUTILS + `
  float nuage(vec2 p){ return smoothstep(.45,.85,fbm(p)); }
  vec3 etoile(vec2 q){ float r=length(q); vec2 a=abs(q); return vec3(.75,.88,1.)*(.010/(r+.012)*exp(-r*9.)+exp(-a.x*120.)*exp(-a.y*14.)+exp(-a.y*120.)*exp(-a.x*14.)); }
  void main(){ vec3 r=normalize(d); float h=r.y; vec3 c;
    if(soir<.5){ float s=max(0.,dot(r,normalize(vec3(-1.,.40,.18)))); c=mix(vec3(.98,.80,.56),vec3(.36,.60,.93),smoothstep(-.02,.38,h)); c=mix(c,vec3(.16,.36,.78),smoothstep(.3,1.,h)); c+=vec3(1.,.66,.28)*(pow(s,6.)*.35+pow(s,60.)*.7);
      c=mix(c,vec3(1.,.95,.88),nuage(vec2(atan(r.z,r.x)*2.6+t*.01,h*6.))*.55*smoothstep(.05,.25,h));
      for(int k=0;k<3;k++){ float e=float(k), a=atan(r.z,r.x)*(9.+e*5.)+e*7., b1=b(vec2(a,e*3.))*.5+b(vec2(a*2.7,e))*.3, m=.10+.17*b1-.055*e; float f=smoothstep(m,m-.012,h+.025*b(vec2(a*6.,h*70.))); vec3 v=mix(vec3(.10,.24,.07),vec3(.55,.52,.13),b(vec2(a*5.,h*60.+e))); v=mix(v,vec3(.80,.76,.50),(2.-e)*.20); c=mix(c,v,f); }
      c+=etoile(vec2(atan(r.z,-r.x)-.14,h-.34)*1.4)*.9;
    } else { float s=max(0.,dot(r,normalize(vec3(-.16,.085,-1.)))); c=mix(vec3(1.,.50,.18),vec3(.90,.34,.36),smoothstep(-.02,.16,h)); c=mix(c,vec3(.40,.25,.55),smoothstep(.12,.42,h)); c=mix(c,vec3(.10,.12,.36),smoothstep(.36,.95,h));
      c+=vec3(1.,.55,.20)*(pow(s,8.)*.45+pow(s,90.)*.8)+vec3(1.,.90,.62)*smoothstep(.9975,.9985,s);
      float n=nuage(vec2(atan(r.x,-r.z)*2.+t*.008,h*11.)); c=mix(c,mix(vec3(1.,.62,.36),vec3(.52,.28,.50),smoothstep(.05,.4,h)),n*.65*smoothstep(.02,.12,h));
      for(int k=0;k<16;k++){ float e=float(k); vec2 g=r.xz/(h+.3)*(5.+mod(e,4.)*3.), i=floor(g); if(k<4){ float q=h2(i+e*9.); c+=vec3(1.,.95,.85)*step(.93,q)*smoothstep(.10,0.,length(fract(g)-.5))*smoothstep(.35,.7,h)*(.6+.4*sin(t*2.+q*90.)); } }
      float a=atan(r.x,-r.z); for(int k=0;k<3;k++){ float e=float(k), x=a*(16.+e*9.)+e*11., i=floor(x), f=fract(x), H=.030+.060*h2(vec2(i,e))-.012*e+.05*step(.86,h2(vec2(i,e+4.))), toit=.018*(1.-abs(f-.5)*2.)*step(.4,h2(vec2(i,e+7.))); float m=step(h,H+toit); vec3 v=mix(vec3(.62,.30,.30),vec3(.18,.11,.22),e*.5); vec2 w=vec2(f*4.,h*150.); v=mix(v,vec3(1.,.70,.30),step(.60,h2(floor(w)+i*3.+e))*step(.25,fract(w.x))*step(.35,fract(w.y))*.85*step(h,H-.004)); c=mix(c,v,m); }
      c+=etoile(vec2(a-.13,h-.36)*1.3); }
    gl_FragColor=vec4(c,1.); }`;
// la ville qui défile derrière les vitres de la rame, ou qui dort derrière celles du hall
const VILLE = CIEL_OUTILS + `
  void main(){ vec2 p=d.xy; vec3 c=mix(vec3(.20,.22,.50),vec3(.025,.045,.17),smoothstep(.4,3.4,p.y)); c+=vec3(.55,.26,.30)*exp(-max(0.,p.y-.5)*1.5)*.55;
    { vec2 g=p*5.; float q=h2(floor(g)); c+=vec3(.8,.9,1.)*step(.90,q)*smoothstep(.10,0.,length(fract(g)-.5))*smoothstep(1.7,2.6,p.y); }
    vec2 e=p-vec2(1.6,2.75); float r=length(e); vec2 a=abs(e); c+=vec3(.75,.88,1.)*(.012/(r+.012)*exp(-r*5.)+exp(-a.x*70.)*exp(-a.y*7.)+exp(-a.y*70.)*exp(-a.x*7.));
    for(int k=0;k<4;k++){ float z=float(k), v=vit*(.5+z*z*.75), x=p.x*(1.1+z*.18)+t*v+z*31., l=1.5-.12*z, i=floor(x*l), f=fract(x*l), H=1.05+1.25*h2(vec2(i,z))*(1.-z*.17)+.7*step(.90,h2(vec2(i,z+5.)))-z*.10; float m=step(p.y,H)*step(.03,f)*step(f,.97);
      vec3 b0=mix(vec3(.15,.17,.42),vec3(.035,.045,.13),z/3.); vec2 w=vec2(f*(4.+2.*h2(vec2(i,z+2.))),p.y*(7.-z*.5)); vec2 fw=fract(w); float q=h2(floor(w)+vec2(i*7.,z*13.)), flou=vit>0.?.35+.12*z:0.; float carre=smoothstep(.20-flou*.3,.24+flou*.5,fw.x)*smoothstep(.92+flou*.2,.86-flou*.4,fw.x)*smoothstep(.22,.30,fw.y)*smoothstep(.86,.78,fw.y); vec3 lu=mix(vec3(1.,.66,.28),mix(vec3(.45,.75,1.),vec3(1.,.40,.55),step(.94,q)),step(.80,q)); b0+=lu*carre*step(.52,q)*(.55+.45*z/3.)*(.9+.1*sin(t*3.+q*50.)); c=mix(c,b0,m); c+=vec3(1.,.15,.12)*smoothstep(.06,0.,length(vec2(f-.5,(p.y-H-.04)*l)))*step(.8,h2(vec2(i,z+9.)))*(.5+.5*sin(t*3.+i)); }
    if(vit>0.){ float x=p.x+t*vit*6.; for(int k=0;k<4;k++){ float z=float(k), y=1.12+z*.23+.10*sin(z*5.); float s=fbm(vec2(x*(.7+z*.2)+z*20.,z*3.)); c+=mix(vec3(1.,.62,.26),vec3(.35,.65,1.),step(1.5,z))*smoothstep(.50,.80,s)*smoothstep(.035,0.,abs(p.y-y))*.75; }
      float q=mod(x,17.); c=mix(c,vec3(.02,.025,.07),smoothstep(.55,.0,abs(q-8.)-.10)*.9); c+=vec3(1.,.80,.50)*smoothstep(.55,0.,abs(q-4.))*.28; }
    else { float eau=smoothstep(.62,.55,p.y); c=mix(c,vec3(.05,.07,.20)+vec3(1.,.62,.30)*pow(b(vec2(p.x*9.,p.y*38.+t*.6)),4.)*.8,eau); }
    gl_FragColor=vec4(c,1.); }`;

// l'étiquette sous chaque cadre, dans la matière du cadre : papier photo, tissu cousu, bois flotté, bois de tiki, ardoise
const ÉTIQUETTES = [[-0.262, 0.17, 0.86, ["#f6ead2", "#e8d3ad"], "#2c170c", "#a9762f", 10], [-0.128, 0.09, 0.40, ["#efe0bd", "#dcc697"], "#6b3a2c", "#8d5a48", 52], [-0.285, 0.05, 1.05, ["#a98a63", "#7d6142"], "#f8f4e6", "#0c5a72", 26], [-0.315, 0.10, 1.05, ["#5b2616", "#38130d"], "#ffd79a", "#e0503f", 20], [-0.262, 0.19, 0.80, ["#1c1418", "#0a0709"], "#d8323a", "#8f8a90", 6]];
function étiquette(nom, i) {
  const [y, z, l, [c1, c2], encre, filet, rond] = ÉTIQUETTES[i], c = document.createElement("canvas"); c.width = 1024; c.height = 144; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 144); g.addColorStop(0, c1); g.addColorStop(1, c2);
  x.beginPath(); x.roundRect(4, 4, 1016, 136, rond); x.fillStyle = g; x.fill(); x.save(); x.clip();
  for (let k = 0; k < 260; k++) { const a = (k * 97.3) % 1024, b = (k * 53.7) % 144; x.fillStyle = k % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.06)"; if (i === 2 || i === 3) x.fillRect(a - 90, b, 180 + (k % 7) * 30, 1.5); else x.fillRect(a, b, 5, 1.5); }
  if (i === 0) for (let k = 0; k < 34; k++) for (const b of [4, 122]) { x.fillStyle = "#17100d"; if (!k) x.fillRect(0, b, 1024, 18); x.fillStyle = "#f3e6cc"; x.fillRect(12 + k * 30.3, b + 4, 15, 10); }
  x.restore(); x.strokeStyle = filet; x.lineWidth = i === 1 ? 5 : 4; if (i === 1) x.setLineDash([20, 12]); if (i !== 0) { x.beginPath(); x.roundRect(18, 18, 988, 108, Math.max(3, rond - 12)); x.stroke(); } x.setLineDash([]);
  let t = i === 0 ? 74 : 80; x.textAlign = "center"; x.textBaseline = "middle"; do { x.font = `italic 600 ${t}px Georgia, "Times New Roman", serif`; t -= 2; } while (x.measureText(nom).width > 850); x.fillStyle = i > 1 ? "rgba(0,0,0,.55)" : "rgba(255,255,255,.6)"; x.fillText(nom, 514, 77); x.fillStyle = encre; x.fillText(nom, 512, 74);
  if (i === 4) for (const [a, h] of [[338, 20], [470, 30], [610, 17], [702, 25]]) { x.fillStyle = encre; x.beginPath(); x.roundRect(a, 92, 5, h, 3); x.fill(); x.beginPath(); x.arc(a + 2.5, 92 + h, 5, 0, 7); x.fill(); }
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const o = new THREE.Mesh(new THREE.PlaneGeometry(l, l * 0.1406), new THREE.MeshBasicMaterial({ map: m, toneMapped: false, transparent: true })); o.position.set(0, y, z); return o;
}
// la peluche ne brille pas : ses poils gardent la couleur cuite, sans reflet d'or
const mat = () => peinture("attribute vec3 color; varying vec3 c; void main(){ c=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", "varying vec3 c; void main(){ gl_FragColor=vec4(c,1.); }", { side: THREE.DoubleSide });
export const préparer = (renderer) => (promesse ||= construire(renderer).catch((e) => { promesse = null; throw e; }));
async function construire(renderer) {
  const lots = await Promise.all(NOMS.map((n) => Promise.all([forme(n + "_sol"), forme(n + "_murs"), forme(n + "_details"), image(`musee/${n}_sol.webp`, false), image(`musee/${n}_murs.webp`, false)])));
  const [hall, ...photos] = await Promise.all([image("musee/hall_vue.webp", false), ...[1, 2, 3, 4, 5].map((k) => image(`musee/souvenir${k}.webp`, false))]);
  const cadres = await Promise.all(CADRES.map((_, i) => forme("cadre" + (i + 1))));
  const brillant = [[0.94, 0.26], [0.93, 0.36], [0.88, 0.50], null];
  lots.forEach(([gs, gm, gd, is, im], k) => {
    const g = new THREE.Group(), murs = lumièreCuite(im), or = orVivant(); g.position.z = Z0[k];
    g.add(poser(gm, murs)); const d = poser(gd, or); g.add(d); détails.push(d);
    if (brillant[k]) {                                     // le sol poli : la pièce s'y reflète
      const m = new THREE.Group(); m.scale.y = -1; m.position.y = -0.05; m.add(poser(gm, murs)); if (k === 2) m.add(poser(gd, or)); g.add(m); reflets.push(m);
      const [a, f] = brillant[k], sol = poser(gs, peinture("varying vec2 u; varying vec3 p; void main(){ u=uv; vec4 q=modelMatrix*vec4(position,1.); p=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }", `varying vec2 u; varying vec3 p; uniform sampler2D m; void main(){ vec3 c=texture2D(m,u).rgb; float f=pow(1.-abs(normalize(cameraPosition-p).y),3.); gl_FragColor=vec4(c,clamp(${a.toFixed(2)}-${f.toFixed(2)}*f,.3,1.)); }`, { transparent: true }, { m: { value: is } })); sol.renderOrder = 2; g.add(sol);
    } else { reflets.push(null); g.add(poser(gs, lumièreCuite(is))); }
    groupes.push(g); monde.add(g);
  });
  // les ciels : la fin d'après-midi du bar, puis le couchant de la rue
  ciel = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 24), peinture("varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", "uniform float soir;" + CIEL, { side: THREE.BackSide, depthWrite: false }, { soir: { value: 0 } })); ciel.renderOrder = -10; monde.add(ciel);
  const ville = (k, l, h, x, y, z, a, vit) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(l, h), peinture("varying vec3 d; void main(){ d=position+vec3(0.,HAUT,0.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }".replace("HAUT", y.toFixed(2)), "uniform float vit;" + VILLE, {}, { vit: { value: vit } })); o.position.set(x, y, z); o.rotation.y = a; groupes[k].add(o); return o; };
  ville(1, 9.1, 4, -3.4, 1.6, -4.5, π / 2, 1); ville(1, 9.1, 4, 3.4, 1.6, -4.5, -π / 2, -1); nuitDuHall = ville(2, 20, 6.4, -6.6, 2.4, -3.5, π / 2, 0);
  // les photos dans leurs cadres, et les deux toiles qui ramènent au musée
  CADRES.forEach((c, i) => { const p = new THREE.Group(), o = new THREE.Mesh(new THREE.PlaneGeometry(c.l + 0.02, c.h + 0.02), lumièreCuite(photos[i])); p.position.set(c.x, c.bas, c.z - Z0[c.k]); p.rotation.y = c.a; o.position.set(0, c.h / 2, c.p ? 0.042 : 0.012); const q = new THREE.Group(); q.position.z = c.p ? 0.05 : 0; q.rotation.x = c.p ? -0.07 : 0; q.add(o); q.add(étiquette(T.musée.photos[i][0], i), poser(cadres[i], i === 1 ? mat() : orVivant())); p.add(q); groupes[c.k].add(p); });
  const r1 = toile(hall, 1.86, 2.8), r2 = toile(hall, 1.55, 2.3); r1.o.position.set(0, 0.86 + 1.4, -0.166); r1.o.rotation.y = π; groupes[0].add(r1.o);
  r2.o.position.set(0.62 + Math.sin(-0.14) * -0.10, 1.15, -15 - Math.cos(0.14) * 0.10); r2.o.rotation.y = -0.14; groupes[3].add(r2.o); retours = [r1.u, r2.u];
  // les portes de l'ascenseur : acier brossé, un soleil d'or gravé à cheval sur les deux battants
  for (const [z, face] of [[-7.17, 1], [-9.80, -1]]) for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(1.11, 2.5, 0.045), peinture("varying vec3 q; varying vec3 n; varying vec3 w; void main(){ q=position; n=normal; vec4 a=modelMatrix*vec4(position,1.); w=a.xyz; gl_Position=projectionMatrix*viewMatrix*a; }", CIEL_OUTILS.replace("varying vec3 d;", "") + `varying vec3 q, n, w; uniform float s; void main(){ vec2 p=vec2(q.x+s*.555,q.y+.05); vec3 v=normalize(cameraPosition-w); float br=b(vec2(p.x*3.,p.y*260.))*.10+b(vec2(p.x*1.2,p.y*3.))*.16; float l=.34+br+.34*pow(max(0.,1.-abs(p.y*.55-.35+v.y*.9)),6.)+.20*pow(max(0.,1.-abs(p.y*.8+.55+v.x*.4)),8.);
      vec3 c=mix(vec3(.30,.38,.58),vec3(.95,.93,.92),l)*(.42+l*.9); float r=length(p), a=atan(p.y,p.x), or=0.; float m=abs(fract(a*16./6.28318)-.5)*2.;
      or=max(or,smoothstep(.012,.006,abs(r-.20))); or=max(or,smoothstep(.010,.005,abs(r-.80))); or=max(or,smoothstep(.007,.003,abs(r-.84))); or=max(or,step(r,.78)*step(.22,r)*smoothstep(.10,.04,abs(m-(1.-(r-.22)/.56)*.92)*r)); vec2 e=abs(p); or=max(or,step(pow(e.x,.55)+pow(e.y,.55),.36));
      vec2 cd=vec2(abs(q.x),abs(q.y)); float g=max(cd.x-.47,cd.y-1.16); or=max(or,smoothstep(.012,.006,abs(g))); or=max(or,smoothstep(.006,.003,abs(g+.035)));
      for(int k=0;k<2;k++){ vec2 u=vec2(abs(q.x)-.30,abs(q.y)-1.0+float(k)*.0); float z=length(u); or=max(or,smoothstep(.008,.004,abs(z-.10+.012*atan(u.y,u.x)))); }
      vec3 dor=mix(vec3(.55,.33,.12),vec3(1.,.82,.48),clamp(l*1.25+br,0.,1.)); c=mix(c,dor,or); c*=1.-.55*smoothstep(.02,0.,abs(abs(q.x)-.555)); if(abs(n.z)<.5) c=vec3(.10,.11,.15); gl_FragColor=vec4(c,1.); }`, {}, { s: { value: s } }));
    o.position.set(s * 0.555, 1.25, z); o.userData = { s, face }; groupes[2].add(o); battants.push(o);
  }
  // pendant le trajet : des lueurs d'étages glissent sur les parois, et l'aiguille d'or tourne
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.3), peinture("varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", "varying vec2 u; uniform float t, k, sens; void main(){ float y=fract(u.y+t*sens*1.3); gl_FragColor=vec4(vec3(1.,.78,.46)*exp(-pow((y-.5)*9.,2.))*k*.42*smoothstep(0.,.2,u.x)*smoothstep(1.,.8,u.x),0.); }", { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, { k: { value: 0 }, sens: { value: 1 } })); o.position.set(s * 1.04, 1.25, -8.45); o.rotation.y = -s * π / 2; groupes[2].add(o); bandes.push(o); }
  const flèche = new THREE.Shape(); flèche.moveTo(-0.022, -0.05); flèche.lineTo(0.022, -0.05); flèche.lineTo(0.007, 0.36); flèche.lineTo(0, 0.44); flèche.lineTo(-0.007, 0.36); voyant = new THREE.Mesh(new THREE.ShapeGeometry(flèche), new THREE.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false })); voyant.position.set(0, 2.96, -6.90); groupes[2].add(voyant);
  // le soleil entre par la baie du bar en grands pans de lumière
  for (let k = 0; k < 6; k++) for (const e of [-0.55, 0, 0.55]) {
    const y = (k + 0.5) * 12.4 / 6 + e, L = 7.2, dir = V(1, -0.52, -0.18).normalize(), A = V(-4.9, 4, -y), B = V(-4.9, 1, -y), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([A, B, A.clone().addScaledVector(dir, L), B.clone().addScaledVector(dir, L)].flatMap((p) => p.toArray()), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 0], 2)); g.setIndex([0, 1, 2, 2, 1, 3]);
    const o = new THREE.Mesh(g, peinture("varying vec2 u; varying vec3 w; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", CIEL_OUTILS.replace("varying vec3 d;", "") + "varying vec2 u; varying vec3 w; void main(){ float f=fbm(vec2(u.x*3.-t*.05,u.y*5.+t*.03)); float v=smoothstep(0.,.12,u.y)*smoothstep(1.,.88,u.y)*(1.-.35*smoothstep(.03,.0,abs(fract(u.y*4.)-.5)-.44))*pow(1.-u.x,1.3)*smoothstep(0.,.05,u.x)*smoothstep(.05,.5,w.y); gl_FragColor=vec4(vec3(1.,.72,.38)*v*(.35+.9*f)*.13,0.); }", { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); o.renderOrder = 4; groupes[0].add(o);
  }
  // de la poussière d'or dans le bar, des feuilles qui tombent dans la rue
  const nuée = (n, place, vert, frag, plus) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => place(i % 3)), 3)); const p = new THREE.Points(g, peinture(vert, frag, { transparent: true, depthWrite: false, ...plus })); p.frustumCulled = false; p.renderOrder = 5; return p; };
  poussière = nuée(260, (k) => (k === 0 ? Math.random() * 9 - 4.7 : k === 1 ? Math.random() * 4.6 : -Math.random() * 12.4), "uniform float t; varying float a; void main(){ vec3 p=position; float k=fract(sin(p.x*91.+p.z*37.)*437.); p+=vec3(sin(t*.21+k*30.),sin(t*.17+k*50.),cos(t*.19+k*40.))*.35; vec4 v=modelViewMatrix*vec4(p,1.); a=(.35+.65*sin(t*(.6+k)+k*60.))*smoothstep(.6,2.,-v.z)*smoothstep(5.,-3.,p.x); gl_Position=projectionMatrix*v; gl_PointSize=min(14.,(18.+22.*k)/-v.z); }", "varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(vec3(1.,.82,.50)*pow(1.-r,2.)*max(0.,a)*.7,0.); }", { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  feuilles = nuée(70, (k) => (k === 0 ? Math.random() * 6 - 3 : k === 1 ? Math.random() * 5 : -Math.random() * 16), "uniform float t; varying float a, k; void main(){ vec3 p=position; k=fract(sin(p.x*91.+p.z*37.)*437.); p.y=5.-mod(position.y+t*(.28+.25*k),5.); p.x+=sin(t*.8+k*40.)*.5; p.z+=cos(t*.6+k*50.)*.35; vec4 v=modelViewMatrix*vec4(p,1.); a=t*(1.+k*1.6)+k*30.; gl_Position=projectionMatrix*v; gl_PointSize=min(46.,95./-v.z)*step(.8,-v.z); }", "varying float a, k; void main(){ vec2 q=(gl_PointCoord-.5)*2.; q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; q.y/=.35+.65*abs(cos(a*1.3)); float r=abs(q.y)-.46*(1.-q.x*q.x*1.15); if(r>0.||abs(q.x)>.93) discard; vec3 c=mix(vec3(.80,.34,.07),vec3(.95,.62,.16),k); c*=.75+.35*step(0.,q.y); c*=1.-.35*smoothstep(.06,.0,abs(q.y)); gl_FragColor=vec4(c,1.); }", {});
  groupes[0].add(poussière); groupes[3].add(feuilles);
  // de quoi éclairer les personnages comme le lieu qu'ils traversent
  ambiance = new THREE.HemisphereLight(0xffffff, 0x554433, 1.2); soleil = new THREE.DirectionalLight(0xffffff, 2); contre = new THREE.DirectionalLight(0xffffff, 1); monde.add(ambiance, soleil, contre, soleil.target, contre.target);
  ombres = [rondElle(0.55, 0.6), rondElle(0.55, 0.6)]; ombres.forEach((o) => { o.position.y = 0.03; monde.add(o); });
  try { await renderer.compileAsync(monde, new THREE.PerspectiveCamera(55, 0.5, 0.1, 300)); } catch { /* à la première image */ }
}
// ciel, sol, soleil (couleur, force, direction), contre-jour
const JOURS = [[0xffe9cc, 0x6b4426, 1.35, 0xffc27a, 2.6, [-5, 3, 1], 0x9cc4ff, 0.9, [3, 4, -5]], [0xdfe4ff, 0x2c3050, 1.35, 0xffe0b4, 1.7, [0.6, 5, 2], 0x6f9bff, 1.1, [-4, 1, -2]], [0xcfdcff, 0x27304f, 1.25, 0xffdcae, 1.7, [1, 5, 2.5], 0x5e8cff, 1.6, [-5, 2, -1]], [0xd8b6d6, 0x5c3a2c, 1.25, 0xff9c50, 2.7, [-1.2, 1.6, -5], 0x96a6ff, 1.0, [1.5, 3, 5]]];
const blanc = new THREE.Color();
function éclairer(k, dt) {
  const [a, b, f, c, g, d, e, h, i] = JOURS[k], q = Math.min(1, dt * 3); ambiance.color.lerp(blanc.set(a), q); ambiance.groundColor.lerp(blanc.set(b), q); ambiance.intensity += (f - ambiance.intensity) * q; soleil.color.lerp(blanc.set(c), q); soleil.intensity += (g - soleil.intensity) * q; contre.color.lerp(blanc.set(e), q); contre.intensity += (h - contre.intensity) * q;
  return [d, i];
}

// ---------- là où elle peut marcher ----------
function marchable(x, z) {
  const k = où(z), y = Z0[k] - z, X = Math.abs(x);
  if (k === 0) { if (y < 0.75) return false; if (y > 11.95) return X < 1.35; if (X > 4.3 || (x > 1.3 && y > 3.3 && y < 9.95)) return false; }
  else if (k === 1) { if (y > 8.6) { if (X > 0.92) return false; } else if (X > (y < 0.1 ? 1.35 : 1.02)) return false; }
  else if (k === 2) {
    if (y < 0.45) { if (X > 0.92) return false; } else if (y > 6.6) { if (X > 0.72) return false; if (y > 6.75 && y < 7.5 && porte.av < 0.6) return false; if (y > 9.45 && porte.ar < 0.6) return false; }
    else if (X > 3.45 || (x > 2.75 && y > 2.6 && y < 5.2)) return false;
  } else { if (y < 0.7) { if (X > 0.8) return false; if (y < 0.25 && porte.ar < 0.6) return false; } else if (X > 1.75 || y > 14.15) return false; }
  for (const [a, b, r] of RONDS) if ((x - a) ** 2 + (z - b) ** 2 < r * r) return false;
  return true;
}
export function limiter(p) {                       // elle glisse le long des obstacles au lieu de s'y coller
  if (!avant) avant = V(...[ENTRÉE[0], 0, ENTRÉE[1]]);
  const dx = p.x - avant.x, dz = p.z - avant.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12)); let { x, z } = avant;
  for (let i = 0; i < n; i++) {
    const a = x + dx / n, b = z + dz / n;
    if (marchable(a, b)) { x = a; z = b; continue; }
    if (marchable(a, z)) x = a; else if (marchable(x, b)) z = b;
    else for (const s of [0.05, -0.05]) { if (marchable(x + s, b)) { x += s; z = b; break; } if (marchable(a, z + s)) { x = a; z += s; break; } }
  }
  p.x = x; p.z = z;
}
// là où la caméra peut se tenir sans qu'un mur la cache
function libre(x, y_, z) {
  const k = où(z), y = Z0[k] - z, X = Math.abs(x);
  if (k === 0) return y > 0.4 && (y > 12 ? X < 1.65 && y_ < 2.75 : X < 4.7 && y_ < 5.6 && !(x > 4.2 && y_ < 3));
  if (k === 1) return y > 8.8 ? X < 1.12 && y_ < 2.25 : X < 1.2 && y_ < 2.3;
  if (k === 2) return y < 0.2 ? X < 1.12 && y_ < 2.25 : y > 6.8 ? X < 1 && y_ < 2.4 : X < 3.6 && y_ < 3.8;
  return y < 0.4 ? X < 1 && y_ < 2.4 : X < 2.15 && y_ < 7 && y < 15;
}
let serre = 1, coin = false; const cible = V(0, 0, 0);
export function cadrer(camera, P, lui, parle, dt) {
  const c = camera.position; if (!parle) regard = -1;
  if (regard >= 0) {                               // elle regarde une photo : on s'en approche avec elle
    lui.visible = false; const f = CADRES[regard], d = (f.l + (f.k === 1 ? 0.24 : 0.40)) * 2.08;      // le cadre entier tient dans la largeur du téléphone
    c.set(f.x + Math.sin(f.a) * d, f.bas + f.h * 0.42, f.z + Math.cos(f.a) * d); return cible.set(f.x, f.bas + f.h * 0.28, f.z);
  }
  if (porte.trajet > 0) { const s = porte.étage ? 1 : -1; c.set(0.80, 1.92, Z0[2] + (s > 0 ? -7.42 : -9.55)); return cible.set(P.x * 0.7, 1.42, P.z); }
  let k = 1; for (let i = 1; i <= 26; i++) { const s = i / 26; if (!libre(P.x + (c.x - P.x) * s, 1.7 + (c.y - 1.7) * s, P.z + (c.z - P.z) * s)) { k = (i - 1) / 26; break; } }
  k = Math.max(0.3, k); serre += (k - serre) * Math.min(1, dt * (k < serre ? 16 : 3)); c.x = P.x + (c.x - P.x) * serre; c.z = P.z + (c.z - P.z) * serre; const kz = où(P.z); c.y = Math.min(c.y, kz === 1 ? 2.2 : kz === 2 ? 3.6 : 5.4); if (serre < 0.5) c.y = Math.max(1.95, c.y);
  lui.visible = parle || Math.hypot(c.x - lui.position.x, c.z - lui.position.z) > 1.5;
  return null;
}
const devantCadre = (P) => { let b = -1, d = 2.3; CADRES.forEach((f, i) => { const X = P.x - f.x, Z = P.z - f.z, l = Math.hypot(X, Z); if (l < d && (X * Math.sin(f.a) + Z * Math.cos(f.a)) / l > 0.3) { d = l; b = i; } }); return b; };
export const regarder = (i) => { regard = i; };
export function action(P, lui) {
  if (porte.trajet > 0) return null;
  const n = devantCadre(P); if (n >= 0) return { type: "photo", n, libellé: "Regarder la photo" };
  if ((où(P.z) === 0 && Z0[0] - P.z < 1.7 && Math.abs(P.x) < 1.6) || (où(P.z) === 3 && Z0[3] - P.z > 13.1)) return { type: "retour", libellé: "Revenir au musée" };
  if (Math.hypot(P.x - lui.position.x, P.z - lui.position.z) < (où(P.z) === 0 ? 3 : 1.9)) return { type: "parler", n: où(P.z), libellé: "Lui parler" };
  return null;
}
function tinter() { try { const x = audio(), m = x.currentTime; for (const [f, d] of [[1318.5, 0], [1046.5, 0.22]]) for (const [h, v] of [[1, 0.10], [2.76, 0.028]]) { const o = x.createOscillator(), g = x.createGain(); o.frequency.value = f * h; g.gain.setValueAtTime(0.0001, m + d); g.gain.exponentialRampToValueAtTime(v, m + d + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, m + d + 1.5 / h); o.connect(g).connect(x.destination); o.start(m + d); o.stop(m + d + 1.7); } } catch { /* sans son */ } }
export function entrer(elle, lui) { avant = V(ENTRÉE[0], 0, ENTRÉE[1]); ici = -1; regard = -1; serre = 1; Object.assign(porte, { av: 0, ar: 0, étage: 0, trajet: 0, arrivé: false }); }
export function animer(t, dt, elle, lui, son = true) {
  temps.value = t; elle.visible = regard < 0; const P = elle.position; (avant ||= V(0, 0, 0)).copy(P); const k = où(P.z), y = Z0[2] - P.z, dedans = y > 7.45 && y < 9.55 && Math.abs(P.x) < 1;
  // il l'attend dans chacun de leurs souvenirs
  const place = k === 2 && y > 7.4 && porte.étage === 1 ? 3 : k;
  if (place !== ici) { ici = place; const [x, d] = PLACES[place]; lui.position.set(x, 0, Z0[place] - d); lui.rotation.y = Math.atan2(P.x - x, P.z - lui.position.z); }
  // l'ascenseur : il s'ouvre quand elle approche, se referme sur elle, et la dépose de l'autre côté
  if (porte.trajet > 0) { porte.trajet -= dt; if (porte.trajet <= 0) { porte.étage = 1 - porte.étage; porte.arrivé = true; if (son) tinter(); } }
  else if (dedans && !porte.arrivé && (porte.étage ? y < 9.3 : y > 7.65)) { porte.trajet = TRAJET; }
  if (!dedans) { if (y < 7.2 || y > 9.7) porte.arrivé = false; if (porte.trajet <= 0 && porte.av < 0.02 && porte.ar < 0.02) { if (y < 7) porte.étage = 0; else if (y > 10) porte.étage = 1; } }
  const av = porte.trajet <= 0 && porte.étage === 0 && y > 3.3 && y < 10 ? 1 : 0, ar = porte.trajet <= 0 && porte.étage === 1 && y > 7 && y < 13.6 ? 1 : 0;
  porte.av += Math.max(-dt * 1.5, Math.min(dt * 1.1, av - porte.av)); porte.ar += Math.max(-dt * 1.5, Math.min(dt * 1.1, ar - porte.ar));
  const doux = (v) => v * v * (3 - 2 * v); battants.forEach((o, i) => { const v = doux(i < 2 ? porte.av : porte.ar); o.position.x = o.userData.s * (0.555 + v * 1.05); o.visible = !(porte.trajet <= 0 && (i < 2 ? porte.étage === 1 && y > 7.3 : porte.étage === 0 && y > 9.9)); });
  const f = porte.trajet > 0 ? Math.sin(Math.min(1, porte.trajet / TRAJET) * π) : 0; bandes.forEach((o) => { o.material.uniforms.k.value = Math.min(1, f * 1.6); o.material.uniforms.sens.value = porte.étage ? -1 : 1; o.visible = f > 0; });
  const étage = porte.trajet > 0 ? (porte.étage ? porte.trajet / TRAJET : 1 - porte.trajet / TRAJET) : porte.étage; voyant.rotation.z = 1.25 - 2.5 * étage;
  // on ne dessine que ce qu'elle peut voir
  const rue = k === 3 || porte.ar > 0.001; groupes[0].visible = y < 7.2 && k < 3; groupes[1].visible = k < 3 && !(y > 7.2 && porte.av < 0.001); groupes[2].visible = true; groupes[3].visible = rue;
  détails[2].visible = k > 0 || Z0[0] - P.z > 6; détails[0].visible = k < 2; nuitDuHall.visible = k === 2 || k === 1; reflets.forEach((m, i) => { if (m) m.visible = i === k || (i === 1 && k === 0 && P.z < -6); });
  ciel.material.uniforms.soir.value = k === 3 || y > 7.2 ? 1 : 0; ciel.position.set(0, 0, P.z);
  const [d, e] = éclairer(place, dt); soleil.target.position.copy(P); soleil.position.set(P.x + d[0], d[1], P.z + d[2]); contre.target.position.copy(P); contre.position.set(P.x + e[0], e[1], P.z + e[2]);
  const proche = (z) => (Math.abs(P.z - z) < 2.6 ? 1 : 0.12); [Z0[0], Z0[3] - 15].forEach((z, i) => { retours[i].eau.value += (proche(z) - retours[i].eau.value) * Math.min(1, dt * 2.6); });
  [elle, lui].forEach((p, i) => { ombres[i].position.set(p.position.x, 0.03, p.position.z); ombres[i].material.opacity = Math.max(0.15, 1 - p.position.y * 0.6); ombres[i].visible = p.visible; });
}
