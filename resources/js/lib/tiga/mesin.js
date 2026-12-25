/* eslint-disable */
// Adegan 3D Takar (DESIGN.md §4.18 pulau titipan, §4.19 meja packing), dipindah dari docs/design/sampel.html.
// Satu renderer dan satu kanvas untuk dua halaman: kanvas pindah ke halaman yang sedang dibuka.
// Digambar hanya saat ada yang berubah; kualitas turun bertahap di perangkat lemah; berhenti saat panggung tak terlihat.
// Data datang lewat fungsi ambil() dari React (pengganti window.agSnap / window.packSnap di sampel).
import * as THREE from 'three';

const iSeen=k=>{try{return sessionStorage.getItem('takar:intro:'+k)=='1'}catch(e){return false}},iMark=k=>{try{sessionStorage.setItem('takar:intro:'+k,'1')}catch(e){}};
let hemat=false;

export function buatMesin(){
let hA=null,hK=null;
const cv=document.createElement('canvas');cv.className='kc';cv.setAttribute('aria-hidden','true');
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){return null}
const small=matchMedia('(max-width:767px)').matches;
const LOW=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=2;
R.setPixelRatio(Math.min(devicePixelRatio||1,LOW?1.25:small?1.5:2));R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.12;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
const scene=new THREE.Scene(),C=new THREE.OrthographicCamera(-1,1,1,-1,-400,400);
/* angka acak tetap supaya kotanya selalu sama */
let sd=7;const rnd=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const col=h=>new THREE.Color(h);
/* ── cahaya: langit lembut + matahari sore dengan bayangan halus ── */
scene.add(new THREE.HemisphereLight(0xffffff,0xaeb4c2,1.45));
const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(-34,62,26);sun.castShadow=true;
sun.shadow.mapSize.setScalar(LOW||small?1024:2048);Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:220});
sun.shadow.radius=4;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun);
/* ── pulau titipan: satu pulau kecil di air, jalan melingkar, kolam, rumput, dan hanya 15 warung ── */
const box=new THREE.BoxGeometry(1,1,1);box.translate(0,.5,0);
/* kumpulkan dulu, baru jadikan InstancedMesh sesuai jumlah sebenarnya */
const inst=(geo,mat,cast=true)=>({geo,mat,cast,L:[]});
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SC=new THREE.Vector3(),E=new THREE.Euler();
const put=(m,x,y,z,sx,sy,sz,ry=0,c)=>{Q.setFromEuler(E.set(0,ry,0));m.L.push([new THREE.Matrix4().compose(V.set(x,y,z),Q,SC.set(sx,sy,sz)),c])};
const build=o=>{const m=new THREE.InstancedMesh(o.geo,o.mat,o.L.length);m.castShadow=o.cast;m.receiveShadow=true;o.L.forEach(([x,c],i)=>{m.setMatrixAt(i,x);if(c)m.setColorAt(i,c)});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();scene.add(m)};
const mat=(c,r=.9,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,...o});
const rr=(w,d,r)=>{const s=new THREE.Shape(),x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+d-r);s.absarc(x+w-r,y+d-r,r,0,Math.PI/2);s.lineTo(x+r,y+d);s.absarc(x+r,y+d-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s};
const slab=(shape,h,m,y=0,bev=.5)=>{const g=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:24});g.rotateX(-Math.PI/2);g.translate(0,y-h-bev,0);const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.castShadow=true;scene.add(o);return o};
/* air: biru keabuan sekeluarga kobalt, bukan biru laut */
const water=new THREE.Mesh(new THREE.PlaneGeometry(900,900),mat(0xC9D6EE,.35,{metalness:.05}));water.rotation.x=-Math.PI/2;water.position.y=-2.2;water.receiveShadow=true;scene.add(water);
/* pulau: lempeng membulat dengan tepi tanah, lalu permukaan paving terang */
slab(rr(138,100,26),3.2,mat(0xD3D7DF,1),-.25,.9);
slab(rr(134,96,24),.25,mat(0xF2F3F6,.95),0,.35);
/* jalan melingkar + jalan tengah, marka putus-putus putih */
const roadM=mat(0xDADDE4,.85),markM=mat(0xFBFBFD,1);
const RX=42,RZ=24,RW=5.2;
slab(rr(2*RX+RW,2*RZ+RW,10),.05,roadM,.08,0);
slab(rr(2*RX-RW,2*RZ-RW,7.4),.08,mat(0xF2F3F6,.95),.14,0);
const road2=new THREE.Mesh(box,roadM);road2.scale.set(RW,.06,2*RZ-RW);road2.position.set(0,.06,0);road2.receiveShadow=true;scene.add(road2);
const marks=inst(box,markM,false);
for(let x=-RX+10;x<=RX-10;x+=3){put(marks,x,.1,-RZ,1.3,.04,.2);put(marks,x,.1,RZ,1.3,.04,.2)}
for(let z=-RZ+10;z<=RZ-10;z+=3){put(marks,-RX,.1,z,.2,.04,1.3);put(marks,RX,.1,z,.2,.04,1.3);put(marks,0,.1,z,.2,.04,1.3)}
/* rumput: hijau sage pudar, hanya beberapa petak */
const grassM=mat(0xCFDAC8,1),lawn=(x,z,w,d,r=4)=>{const o=slab(rr(w,d,r),.2,grassM,.32,.25);o.position.x=x;o.position.z=z};
lawn(22,-2,30,30,6);lawn(-56,-34,16,20,6);lawn(56,30,18,22,6);lawn(-58,32,14,18,6);lawn(58,-32,14,16,6);
/* kolam di dalam lingkar jalan, dengan tepi batu */
{const p=slab(rr(26,22,10),.15,mat(0xDCDFE6,.9),.3,.4);p.position.set(-22,0,2);
 const w=slab(rr(22.5,18.5,8.4),.05,mat(0xB9CBEB,.25,{metalness:.1}),.34,0);w.position.set(-22,0,2);w.castShadow=false}
/* pohon: batang + tajuk bersegi, hijau pudar */
const trunkG=new THREE.CylinderGeometry(.16,.22,1,6);trunkG.translate(0,.5,0);
const trunks=inst(trunkG,mat(0xBFB8AE,1)),leaves=inst(new THREE.IcosahedronGeometry(1,0),mat(0xA9BCA3,.85,{flatShading:true}));
const lt=[0xA9BCA3,0xB7C7B0,0x9DB29A].map(col);
const tree=(x,z,s=1)=>{put(trunks,x,.3,z,1,1.4*s,1);put(leaves,x,1.4*s+1.1*s,z,1.25*s,1.4*s,1.25*s,rnd()*3,lt[Math.floor(rnd()*3)])};
const grove=(x,z,n,r)=>{for(let t=0;t<n;t++){const a=rnd()*6.28,d=Math.sqrt(rnd())*r;tree(x+Math.cos(a)*d,z+Math.sin(a)*d,.8+rnd()*.5)}};
grove(22,-2,9,11);grove(-56,-34,6,6);grove(56,30,6,7);grove(-58,32,5,5);grove(58,-32,4,5);grove(-22,-12,3,3);grove(-34,14,3,3);
/* pohon peneduh di tepi jalan */
for(let x=-RX+6;x<=RX-6;x+=12){if(Math.abs(x)>4){tree(x+2,-RZ+4.2,.7);tree(x-3,RZ-4.2,.7)}}
/* bangku kecil di tepi kolam, supaya terasa ada orang */
const props=inst(box,mat(0xE4E6EB,.9));put(props,-12,.3,-5,3,.5,1);put(props,-31,.3,11,1,.5,3);
[marks,trunks,leaves,props].forEach(build);
/* ── warung: 15 toko di tepi jalan (x, z, arah muka) ── */
const HP=Math.PI/2;
const WL=[[-30,-31,0],[-12,-31,0],[12,-31,0],[30,-31,0],[-50,-9,HP],[-50,11,HP],[50,-9,-HP],[50,11,-HP],[-30,31,Math.PI],[-10,31,Math.PI],[12,31,Math.PI],[30,31,Math.PI],[-28,-16,Math.PI],[30,15,0],[-7,-8,HP]];
const ST={w:{b:0xF7F8FA,r:0xEEF0F4,a:0xC7D2F7},n:{b:0xD7DAE2,r:0xCDD1DA,a:0xBFC4CF},k:{b:0x4A72F3,r:0x2F5BEA,a:0x2448C8},r:{b:0xEF6166,r:0xE5484D,a:0xC42F34},rj:{b:0xF3A3A6,r:0xEE8E92,a:0xDF6C71}};
/* potongan warung: [warna, lebar, tinggi, dalam, x, y, z, miring]; b/r/a ikut status */
const PARTS=[['p',4.6,.12,4.6,0,0,.3,0],['b',3.4,2.5,2.9,0,.12,0,0],['r',3.8,.3,3.3,0,2.62,0,0],['a',3.7,.12,1.35,0,2.07,1.95,.32],['r',2.3,.62,.16,0,2.92,1.15,0],['g',1.5,1.25,.06,-.5,.22,1.46,0],['c',.7,.5,.5,1.1,.12,1.9,0],['c',.5,.35,.4,1.15,.62,1.9,0]];
const PC={p:[0xE6E8ED,.95],g:[0xC5CAD5,.4],c:[0xE3E6EC,.9],b:[0xffffff,.8],r:[0xffffff,.8],a:[0xffffff,.7]};
const PM=PARTS.map(([k])=>{const m=new THREE.InstancedMesh(box,mat(...PC[k]),WL.length);m.castShadow=m.receiveShadow=true;scene.add(m);return m});
const WG=[],GM=new THREE.Matrix4(),LM=new THREE.Matrix4(),LQ=new THREE.Quaternion(),WS=new THREE.Vector3(1.7,1.7,1.7);
/* tulis ulang matriks dan warna satu warung ke semua InstancedMesh */
const WS0=new THREE.Vector3(0,0,0);
function upd(i){const o=WG[i];GM.compose(o.g.position,LQ.setFromEuler(E.set(0,o.ry,0)),o.hid?WS0:WS);
  PARTS.forEach(([k,sx,sy,sz,x,y,z,rx],j)=>{LM.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,0,0)),SC.set(sx,sy,sz));PM[j].setMatrixAt(i,M4.multiplyMatrices(GM,LM));PM[j].instanceMatrix.needsUpdate=true;
    const c=k=='b'?o.mb.color:k=='r'?o.mr.color:k=='a'?o.ma.color:null;if(c){PM[j].setColorAt(i,c);PM[j].instanceColor.needsUpdate=true}})}
WL.forEach(([x,z,ry],i)=>{const g=new THREE.Object3D();g.position.set(x,.3,z);
  const mb={color:col(ST.w.b)},mr={color:col(ST.w.r)},ma={color:col(ST.w.a)};
  WG.push({g,ry,mb,mr,ma,c:'w'});upd(i)});
PM.forEach(m=>m.computeBoundingSphere());
/* ── bayangan lembut di bawah maskot, cincin saat agen memeriksa ── */
const sh=document.createElement('canvas');sh.width=sh.height=64;{const x=sh.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(17,18,20,.35)');gr.addColorStop(1,'rgba(17,18,20,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)}
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sh),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.42;scene.add(shadow);
const ringG=new THREE.RingGeometry(3.4,3.85,48);ringG.rotateX(-Math.PI/2);
shadow.visible=false;
/* ═══ Kiriman: dapur Bu Rina. Adegan sendiri (bukan pulau Agen), memakai renderer dan kanvas yang sama.
   Meja packing hitam di tengah, 12 peti di atasnya, motor parkir di ujung meja. Dinding dan lantai melewati tepi kanvas. ═══ */
const KS=new THREE.Scene(),KC=new THREE.OrthographicCamera(-1,1,1,-1,-400,400);
KS.add(new THREE.HemisphereLight(0xffffff,0xb3b8c5,1.5));
const ksun=new THREE.DirectionalLight(0xffffff,2.4);ksun.position.set(-22,44,26);ksun.target.position.set(2,0,0);ksun.castShadow=true;
ksun.shadow.mapSize.setScalar(LOW||small?1024:2048);Object.assign(ksun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:120});
ksun.shadow.radius=3;ksun.shadow.bias=-.0005;ksun.shadow.normalBias=.02;KS.add(ksun,ksun.target);
const qb=(w,h,d,x,y,z,m,cast=true)=>{const o=new THREE.Mesh(box,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;KS.add(o);return o};
const qtex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const qrep=(t,rx,ry)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t};
const XL=-17,ZB=-11,FS=180,TW=17.9,TD=9.5,TY=3.2;
/* lantai ubin abu muda */
{const m=new THREE.MeshStandardMaterial({roughness:.92,map:qrep(qtex(128,128,(x,w)=>{x.fillStyle='#E7E9ED';x.fillRect(0,0,w,w);x.fillStyle='#E0E3E8';x.fillRect(0,0,64,64);x.fillRect(64,64,64,64);x.fillStyle='rgba(17,18,20,.06)';[0,64].forEach(p=>{x.fillRect(0,p,w,2);x.fillRect(p,0,2,w)})}),FS/7,FS/7)});
 const o=new THREE.Mesh(new THREE.PlaneGeometry(FS,FS),m);o.rotation.x=-HP;o.position.set(XL+FS/2,0,ZB+FS/2);o.receiveShadow=true;KS.add(o)}
/* dinding belakang dan kiri (tidak menjatuhkan bayangan), ubin kobalt pucat setinggi 4,5 dengan list putih */
const wM=mat(0xF1F2F5,.95);qb(FS,60,1,XL+FS/2,0,ZB-.5,wM,false);qb(1,60,FS,XL-.5,0,ZB+FS/2,wM,false);
{const tM=()=>new THREE.MeshStandardMaterial({roughness:.5,map:qrep(qtex(64,64,(x,w)=>{x.fillStyle='#DCE3F8';x.fillRect(0,0,w,w);x.fillStyle='#F1F4FD';x.fillRect(0,0,w,3);x.fillRect(0,0,3,w)}),FS/1.5,3)});
 const a=new THREE.Mesh(new THREE.PlaneGeometry(FS,4.5),tM());a.position.set(XL+FS/2,2.25,ZB+.02);a.receiveShadow=true;KS.add(a);
 const b=new THREE.Mesh(new THREE.PlaneGeometry(FS,4.5),tM());b.rotation.y=HP;b.position.set(XL+.02,2.25,ZB+FS/2);b.receiveShadow=true;KS.add(b)}
const fM=mat(0xFBFBFD,.7),inkM=mat(0x2A2D33,.6);qb(FS,.24,.28,XL+FS/2,4.5,ZB+.14,fM,false);qb(.28,.24,FS,XL+.14,4.5,ZB+FS/2,fM,false);
const sky=(a,b)=>qtex(4,64,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,w,h)});
/* jendela dengan pot tanaman di ambangnya */
{const x0=-11,x1=-3.5,y0=5.8,y1=11.2,cx=(x0+x1)/2,w=x1-x0,h=y1-y0;const g=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:sky('#A9C0F3','#E6ECFA')}));g.position.set(cx,(y0+y1)/2,ZB+.04);KS.add(g);
 qb(w+.7,.35,.4,cx,y1,ZB+.2,fM);qb(w+1.3,.28,1.1,cx,y0-.28,ZB+.55,fM);qb(.35,h,.4,x0-.17,y0,ZB+.2,fM);qb(.35,h,.4,x1+.17,y0,ZB+.2,fM);qb(.16,h,.16,cx,y0,ZB+.1,fM,false);qb(w,.16,.16,cx,(y0+y1)/2-.08,ZB+.1,fM,false);
 const pot=new THREE.Mesh(new THREE.CylinderGeometry(.42,.32,.8,16),mat(0xF4F5F8,.8));pot.position.set(x1-1.3,y0+.4,ZB+.7);pot.castShadow=true;KS.add(pot);
 const lf=new THREE.IcosahedronGeometry(.5,0),lm=mat(0xA9BCA3,.85,{flatShading:true});[[0,1,0,1],[.32,1.35,.1,.7],[-.3,1.25,-.05,.75]].forEach(([a,b,c,s])=>{const l=new THREE.Mesh(lf,lm);l.position.set(x1-1.3+a,y0+b,ZB+.7+c);l.scale.setScalar(s);l.castShadow=true;KS.add(l)})}
/* papan tulis: daftar kerja bulan ini. "Muat ke motor" tercentang saat draf dibuat */
const FONT=getComputedStyle(document.body).fontFamily,bdC=document.createElement('canvas');bdC.width=512;bdC.height=304;
const bdT=new THREE.CanvasTexture(bdC);bdT.colorSpace=THREE.SRGBColorSpace;bdT.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());let bdDone=null;
function bdDraw(done){bdDone=done;const x=bdC.getContext('2d');x.fillStyle='#FBFBFD';x.fillRect(0,0,512,304);x.fillStyle='#111214';x.font=`700 40px ${FONT}`;x.fillText('Kiriman Januari',32,64);
  x.font=`600 27px ${FONT}`;['Hitung usulan','Kemas peti','Muat ke motor'].forEach((s,k)=>{const y=130+k*54,on=k<2||done;x.lineWidth=3.5;x.strokeStyle=on?'#2F5BEA':'#A3A8B3';x.beginPath();x.roundRect?x.roundRect(32,y-25,28,28,6):x.rect(32,y-25,28,28);x.stroke();
    if(on){x.beginPath();x.moveTo(39,y-11);x.lineTo(45,y-5);x.lineTo(54,y-18);x.stroke()}x.fillStyle=on?'#111214':'#737882';x.fillText(s,76,y)});bdT.needsUpdate=true}
bdDraw(false);
{const b=new THREE.Mesh(new THREE.PlaneGeometry(7.4,4.4),new THREE.MeshStandardMaterial({map:bdT,roughness:.7}));b.position.set(2.4,8.4,ZB+.16);KS.add(b);
 qb(7.7,.15,.25,2.4,10.6,ZB+.12,inkM,false);qb(7.7,.15,.25,2.4,6.05,ZB+.12,inkM,false);qb(.15,4.7,.25,-1.45,6.05,ZB+.12,inkM,false);qb(.15,4.7,.25,6.25,6.05,ZB+.12,inkM,false)}
/* jam dinding 10.10 */
{const g=new THREE.Group();g.position.set(8.6,9.2,ZB);KS.add(g);const cy=(r,d,m,z)=>{const c=new THREE.CylinderGeometry(r,r,d,40);c.rotateX(HP);const o=new THREE.Mesh(c,m);o.position.z=z;g.add(o);return o};
 cy(1.2,.3,inkM,.15);cy(1.03,.1,mat(0xFBFBFD,.6),.33);const hand=(l,w,a)=>{const o=new THREE.Mesh(box,inkM);o.scale.set(w,l,.05);o.position.z=.4;o.rotation.z=a;g.add(o)};hand(.58,.13,-(10+1/6)/12*Math.PI*2);hand(.86,.08,-Math.PI/3)}
/* pintu terbuka ke luar dan keset */
{const x0=11,x1=15.6,h=8.2,cx=(x0+x1)/2;const o=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,h),new THREE.MeshBasicMaterial({map:sky('#BACBF1','#EEF1F8')}));o.position.set(cx,h/2,ZB+.04);KS.add(o);
 qb(.4,h,.5,x0-.2,0,ZB+.22,fM);qb(.4,h,.5,x1+.2,0,ZB+.22,fM);qb(x1-x0+.8,.4,.5,cx,h,ZB+.22,fM);qb(.2,h-.15,4.2,x0+.12,0,ZB+2.3,mat(0xF7F8FA,.7));qb(x1-x0,.05,2.2,cx,0,ZB+1.5,mat(0x3A3F48,.95),false)}
/* meja packing hitam: kontras untuk peti putih dan kobalt. Rak bawah berisi kardus lipat */
qb(TW,.3,TD,0,TY-.3,0,mat(0x2B2F36,.45));[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>qb(.34,TY-.3,.34,a*(TW/2-.45),0,b*(TD/2-.45),mat(0x1F2226,.6)));qb(TW-.9,.12,TD-.9,0,.75,0,mat(0x1F2226,.6));
{const m=mat(0xF1F2F5,.85);qb(3.4,.5,2.6,-5,.87,-1,m);qb(3.2,.4,2.4,-4.9,1.37,-1.1,m);qb(3,.45,2.2,1,.87,1.2,m)}
/* ujung meja: timbangan (takar) dengan satu pak di atasnya, dan dispenser lakban */
const pkG=new THREE.ExtrudeGeometry(rr(1.16,1.82,.26),{depth:.08,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:2,curveSegments:5});pkG.rotateX(-HP);pkG.translate(0,.06,0);
const pkM=mat(0xF7F8FA,.5),psM=mat(0x2F5BEA,.5);
{qb(2.3,.32,1.9,7.35,TY,-2,mat(0xF7F8FA,.6));qb(1.95,.08,1.6,7.35,TY+.32,-2,mat(0xC9CED8,.3,{metalness:.4}));qb(1.2,.3,.06,7.35,TY+.02,-1.04,inkM,false);
 const l=new THREE.Mesh(new THREE.PlaneGeometry(.9,.16),new THREE.MeshBasicMaterial({color:0x8FA9FF}));l.position.set(7.35,TY+.17,-1);KS.add(l);
 const p=new THREE.Mesh(pkG,pkM);p.position.set(7.35,TY+.4,-2);p.rotation.y=.2;p.castShadow=true;KS.add(p);const t=new THREE.Mesh(box,psM);t.scale.set(1.02,.035,.34);t.position.set(7.35,TY+.585,-2);t.rotation.y=.2;KS.add(t);
 qb(1.5,.42,.7,7.35,TY,2,inkM);const r=new THREE.Mesh(new THREE.TorusGeometry(.42,.17,10,24),mat(0xC9D6FA,.6));r.position.set(7.35,TY+.95,2);r.castShadow=true;KS.add(r)}
/* motor antar parkir di ujung meja, menghadap pintu. Tanpa pengendara; helm di jok. Lampu depan menyala saat draf dibuat */
const MS=2.6,MOX=12,MOZ=-.4,TWX=MOX,TWZ=MOZ+.84*MS,TWY=1.56*MS;
const moto=new THREE.Group();moto.position.set(MOX,0,MOZ);moto.rotation.y=HP;moto.scale.setScalar(MS);KS.add(moto);
const MBX=[[1,.42,.56,-.42,.34,0,0,0xF7F8FA],[.8,.1,.44,.12,.28,0,0,0xF7F8FA],[.16,.95,.5,.62,.28,0,.25,0xF7F8FA],[.08,.08,.8,.5,1.18,0,0,0x23262B],[.7,.12,.46,-.42,.76,0,0,0x23262B],
  [.66,.58,.62,-.84,.96,0,0,0xFBFBFD],[.68,.12,.64,-.84,1.3,0,0,0x2F5BEA],[.06,.22,.06,-.56,.76,.26,0,0x2A2D33],[.06,.22,.06,-.56,.76,-.26,0,0x2A2D33],[.05,.1,.2,-.95,.62,0,0,0xE5484D]];
const MI=new THREE.InstancedMesh(box,mat(0xffffff,.6),MBX.length);MBX.forEach(([w,h,d,x,y,z,rz,c],j)=>{M4.compose(V.set(x,y,z),Q.setFromEuler(E.set(0,0,rz)),SC.set(w,h,d));MI.setMatrixAt(j,M4);MI.setColorAt(j,col(c))});
const whG=new THREE.CylinderGeometry(.3,.3,.16,18);whG.rotateX(HP);const WH=new THREE.InstancedMesh(whG,mat(0x2A2D33,.8),2);[[.74,.3],[-.55,.3]].forEach(([x,y],j)=>{M4.makeTranslation(x,y,0);WH.setMatrixAt(j,M4)});
const helm=new THREE.Mesh(new THREE.SphereGeometry(.21,18,12),mat(0x2F5BEA,.45));helm.position.set(-.22,1.0,0);
const hlM=new THREE.MeshBasicMaterial({color:0xD9D6CC}),hl=new THREE.Mesh(box,hlM);hl.scale.set(.06,.14,.24);hl.position.set(.73,.98,0);
[MI,WH,helm,hl].forEach(m=>{m.castShadow=true;m.receiveShadow=true;moto.add(m)});
/* peti dan pak: satu InstancedMesh per jenis potongan; peti ke-i = toko ke-i */
const NC=15,PMX=40,CW=3,CD=2.4,CH=.62,CT=.12,PX=3.5,PZ=2.95,SX0=-TW/2+.6+CW/2,SZ0=-TD/2+.6+CD/2,WX=-12.3,WZ0=-2.7;
const Z0=new THREE.Matrix4().makeScale(0,0,0),BIG=new THREE.Sphere(new THREE.Vector3(),300);
const qIM=(g,m,n,cast)=>{const o=new THREE.InstancedMesh(g,m,n);o.castShadow=cast;o.receiveShadow=true;o.frustumCulled=false;o.boundingSphere=BIG;for(let k=0;k<n;k++)o.setMatrixAt(k,Z0);KS.add(o);return o};
const CRP=[[CW,.1,CD,0,0,0],[CW,CH,CT,0,0,CD/2-CT/2],[CW,CH,CT,0,0,-CD/2+CT/2],[CT,CH,CD-2*CT,CW/2-CT/2,0,0],[CT,CH,CD-2*CT,-CW/2+CT/2,0,0],[.04,.13,.8,CW/2+.01,.36,0],[.04,.13,.8,-CW/2-.01,.36,0]];
const CRW=qIM(box,mat(0xffffff,.62),NC*5,true),CRH=qIM(box,inkM,NC*2,false),PKB=qIM(pkG,pkM,NC*PMX,false),PKS=qIM(box,psM,NC*PMX,false),LDB=qIM(box,mat(0xFBFBFD,.65),NC,true),LDT=qIM(box,psM,NC,false);
for(let k=0;k<NC*5;k++)CRW.setColorAt(k,col(0xffffff));
let js=11;const jr=()=>{js=js*16807%2147483647;return js/2147483647-.5};const JIT=Array.from({length:97},()=>[jr()*.07,jr()*.05,jr()*.12]);
/* titik yang harus muat di kanvas: meja + peti, peti di lantai, motor dan tumpukan peti di atasnya */
const KPTS=[];[[-TW/2,-TD/2],[TW/2,-TD/2],[-TW/2,TD/2],[TW/2,TD/2]].forEach(([x,z])=>KPTS.push([x,0,z],[x,TY+1.6,z]));
KPTS.push([WX-1.5,0,WZ0-1.2],[WX-1.5,0,-WZ0+1.2],[WX-1.5,1.4,-WZ0+1.2],[MOX-.8,0,MOZ-2.8],[MOX+.8,0,MOZ+2.6],[MOX,4.4,TWZ],[MOX+.3,0,MOZ-3.1],[MOX+1.1,3.3,MOZ-1.4],[MOX-1.1,3.3,MOZ-1.4]);

/* ═══ dua halaman, satu adegan (satu konteks WebGL): kanvas pindah ke halaman yang sedang dibuka ═══ */
const RMQ=matchMedia('(prefers-reduced-motion: reduce)'),reduced=()=>RMQ.matches;
const TF=new WeakMap(),setTf=(el,v)=>{if(TF.get(el)!==v){TF.set(el,v);el.style.transform=v}};
let base=Math.PI/4,az=base,el=.62,W=0,H=0,fx=0,fy=0,s=1,act=null,inView=false,anims=[],raf=0,dirty=true,pinR=13,pinC=23,panR=0,panB=0;
const aim=()=>{const d=150;C.position.set(Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d,Math.cos(az)*Math.cos(el)*d);C.lookAt(0,0,0);C.updateMatrixWorld()};
const scrC=(c,x,y,z)=>{V.set(x,y,z).project(c);return[(V.x+1)/2*W,(1-V.y)/2*H]},scr=(x,y,z)=>scrC(C,x,y,z);
const go=()=>{if(!raf)raf=requestAnimationFrame(frame)};
/* kamera isometrik; adegan dipaskan ke area yang tidak tertutup panel halaman itu (tiap halaman punya titik batasnya sendiri) */
function fitCam(cam,pts,fr){let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;const inv=cam.matrixWorldInverse;
  pts.forEach(([a,b,c])=>{V.set(a,b,c).applyMatrix4(inv);u0=Math.min(u0,V.x);u1=Math.max(u1,V.x);v0=Math.min(v0,V.y);v1=Math.max(v1,V.y)});
  s=Math.min(fr.w/(u1-u0),fr.h/(v1-v0));fx=fr.x+fr.w/2-(u0+u1)/2*s;fy=fr.y+fr.h/2+(v0+v1)/2*s;
  Object.assign(cam,{left:-fx/s,right:(W-fx)/s,top:fy/s,bottom:-(H-fy)/s});cam.updateProjectionMatrix()}
function fit(){const v=act;if(!v)return false;W=v.el.clientWidth;H=v.el.clientHeight;if(!W||!H)return false;R.setSize(W,H,false);
  const mob=W<(v.nw||900);v.el.classList.toggle('kn',mob);const st=v.el.getBoundingClientRect(),fr=v.frame(mob,st);
  v.fit(mob,fr);v.metrics(mob,st);dirty=true;return true}
function paint(i,k,delay){const o=WG[i];if(o.c==k)return;o.c=k;const t=ST[k],f={b:o.mb.color.clone(),r:o.mr.color.clone(),a:o.ma.color.clone()};
  if(reduced()||delay<0){o.mb.color.set(t.b);o.mr.color.set(t.r);o.ma.color.set(t.a);upd(i);R.shadowMap.needsUpdate=true;dirty=true;return}
  anims.push({sh:1,t0:performance.now()+delay,d:520,f:e=>{o.mb.color.copy(f.b).lerp(col(t.b),e);o.mr.color.copy(f.r).lerp(col(t.r),e);o.ma.color.copy(f.a).lerp(col(t.a),e);o.g.position.y=.3+Math.sin(e*Math.PI)*.6;upd(i)}})}
const ringM=new THREE.MeshBasicMaterial({color:0x2F5BEA,transparent:true,opacity:0,depthWrite:false}),ringO=new THREE.Mesh(ringG,ringM);ringO.visible=false;scene.add(ringO);let ringA=null;
function ring(i,c){if(reduced())return;const p=WG[i].g.position;ringO.position.set(p.x,.44,p.z);ringM.color.setHex(c);ringO.visible=true;if(ringA)ringA.dead=1;
  const a={t0:performance.now(),d:1000,f:e=>{if(a.dead)return;ringO.scale.setScalar(1+e*1.4);ringM.opacity=.65*(1-e);if(e>=1)ringO.visible=false}};ringA=a;anims.push(a)}
/* ── kualitas menyesuaikan perangkat ──
   turun bertahap: rasio piksel x0,75 tiap langkah sampai 1 (45 bingkai di atas 22 ms), lalu 0,75 + bayangan 512 + mode hemat (120 bingkai di atas 24 ms). 20 bingkai pertama (pemanasan) diabaikan */
const PRS=[R.getPixelRatio()];while(PRS[PRS.length-1]>1)PRS.push(Math.max(1,Math.round(PRS[PRS.length-1]*.75*100)/100));PRS.push(.75);
let lvl=0,ema=0,nS=0,warm=20,lastT=0;
function tune(now){if(lastT&&now-lastT<80){const dt=now-lastT;if(warm>0)warm--;else{ema=nS?ema*.92+dt*.08:dt;nS++}}lastT=now;
  const fin=lvl==PRS.length-2;if(nS>(fin?120:45)&&ema>(fin?24:22)&&lvl<PRS.length-1){lvl++;nS=0;ema=0;R.setPixelRatio(PRS[lvl]);
    if(lvl==PRS.length-1){hemat=true;[hA,hK].forEach(h=>h&&h.classList.add('lo'));[sun,ksun].forEach(l=>{l.shadow.radius=2;l.shadow.mapSize.set(512,512);if(l.shadow.map){l.shadow.map.dispose();l.shadow.map=null}});R.shadowMap.needsUpdate=true}dirty=true}}
function frame(){raf=0;const v=act;if(!v||!W||!inView)return;const now=performance.now(),rm=reduced();
  let keep=v.step(now,rm);
  let sh=false;if(anims.length){dirty=true;anims=anims.filter(a=>{const e=Math.min(1,Math.max(0,(now-a.t0)/a.d));if(now>=a.t0){a.f(e<1?(a.lin?e:1-Math.pow(1-e,3)):1);if(a.sh&&e>=1)sh=true}return e<1})}
  if(sh)R.shadowMap.needsUpdate=true;
  if(dirty){v.pre();R.render(v.scene,v.cam);dirty=false;tune(now)}else lastT=0;
  keep=v.dom(now,rm)||keep;
  if(anims.length||keep)go()}
const flush=()=>{anims.forEach(a=>a.f(1));anims=[]};
/* pindah halaman: kanvas dipindah dan langsung digambar sebelum layar tampil, supaya tidak ada bingkai kosong */
function mount(v){if(!v||!v.on||act===v)return;flush();if(act)act.leave();act=v;v.el.prepend(cv);inView=true;VI.delete(v.el);warm=20;lastT=0;const f=fit();v.enter();
  if(f){R.shadowMap.needsUpdate=true;const now=performance.now();v.step(now,reduced());v.pre();R.render(v.scene,v.cam);dirty=false;v.dom(now,reduced())}go()}
const show=scr=>{if(scr=='agen')mount(A);else if(scr=='rekomendasi')mount(K)};
/* geser untuk memutar sedikit (mouse); sentuhan tetap untuk menggulir halaman */
let dx0=null,az0=az;
cv.addEventListener('pointerdown',e=>{if(e.pointerType!='mouse'||act!==A)return;dx0=e.clientX;az0=az;cv.setPointerCapture(e.pointerId);cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{if(dx0==null)return;az=Math.max(base-.5,Math.min(base+.5,az0-(e.clientX-dx0)*.006));aim();dirty=true;go()});
const up=()=>{dx0=null;cv.classList.remove('drag')};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
const mkOv=el=>{const ov=document.createElement('div');ov.className='kov';const h=document.createElement('p');h.className='k3hint';h.textContent='Geser peta untuk memutar';return{el,ov,hint:h}};

/* ═══ Agen: maskot berkeliling memeriksa toko ═══ */
const A={...mkOv(hA),on:false,scene,cam:C};
const pins=WL.map(()=>{const e=document.createElement('span');e.className='kp';A.ov.appendChild(e);return e});
let snap=null,prevCur=-2,prevRun=false,botP=new THREE.Vector3(-22,5.5,2),home=new THREE.Vector3(-22,5.5,2),from=null,fromT=0,botO=0,oFrom=0,botS=54;
const laneKey=(l,st)=>l==1?'k':l==2?(st=='tolak'?'rj':'r'):l==3?'n':'w';
const RING={k:0x2F5BEA,r:0xE5484D,rj:0xE5484D,n:0x9AA0AC};
/* gelembung hasil: terikat ke satu toko (kbI). Saat maskot pindah, gelembung lama memudar di tempatnya, tidak ikut melompat */
const kb=document.createElement('div');kb.className='kbub';A.ov.append(kb);
let kbKey='',kbI=-1,kbW=0,kbH=0;
const pinS=WG.map(()=>1);
A.sync=function(){if(act!==A)return;const first=!snap;snap=A.ambil();const {running,lane,st,n,cur,bub}=snap,now=performance.now();
  if(cur!=prevCur||running!=prevRun){if(!first&&!reduced()){from=botP.clone();fromT=now;oFrom=botO}prevCur=cur;prevRun=running}
  WG.forEach((o,i)=>{const hid=i>=n.length;if(o.hid!==hid){o.hid=hid;upd(i);R.shadowMap.needsUpdate=true}pins[i].hidden=hid;if(hid)return;const k=laneKey(lane[i],st[i]);
    if(o.c!=k){if(!first&&running&&k!='w')ring(i,RING[k]);paint(i,k,first?-1:running?0:botP.distanceTo(o.g.position)*10)}
    const p=pins[i],cl='kp l'+lane[i]+(st[i]=='tolak'?' rj':'')+(snap.agErr>=0&&cur==i?' er':'')+(cur==i?' vis':'');if(p.className!=cl)p.className=cl;if(!p.firstChild)p.innerHTML=snap.shop;
    p.dataset.tip=`${n[i]} · ${['belum dicek','siap ditagih','perlu dicek','belum lapor'][lane[i]]}`});
  if(bub){if(bub.k!=kbKey){kbKey=bub.k;kbI=cur;kb.classList.remove('on');kb.innerHTML=bub.h;kb.className='kbub '+bub.t;kbW=kb.offsetWidth;kbH=kb.offsetHeight;TF.delete(kb);place();kb.classList.add('on')}}
  else if(kbKey){kbKey='';kb.classList.remove('on')}
  dirty=true;go()};
/* posisi maskot: di samping pin warung yang dikunjungi (juga saat galat), di atas kolam saat menunggu.
   Naik turun dikerjakan di layar (px), jadi adegan 3D tidak perlu digambar ulang saat maskot hanya melayang. */
const V2=new THREE.Vector3();
function target(){if(!snap)return home;const {cur}=snap;if(cur>=0){const p=WG[cur].g.position;return V2.set(p.x,5.9,p.z)}return home}
/* gelembung di kiri atas pin (maskot di kanan); pindah ke kanan maskot kalau tertutup panel */
function place(){if(kbI<0)return;const o=WG[kbI].g.position,[x,y]=scr(o.x,o.y+5.6,o.z);
  let lx=x+16-kbW;if(lx<panR)lx=Math.min(x+pinR+8+botS+8,W-kbW-8);let ty=y-46-kbH;if(ty<panB)ty=y+10;setTf(kb,`translate(${Math.round(Math.max(8,Math.min(lx,W-kbW-8)))}px,${Math.round(ty)}px)`)}
const FLYMS=650;
A.frame=(mob,st)=>{const pt=hA.querySelector('.stg-top').getBoundingClientRect(),lg=hA.querySelector('.lanes').getBoundingClientRect();A.pt=pt;
  /* sisakan ruang di atas untuk maskot yang melayang di atas warung baris pertama */
  return mob?{x:12,y:pt.bottom-st.top+52,w:W-24,h:lg.top-pt.bottom-62}:{x:pt.right-st.left+8,y:40,w:st.right-pt.right-20,h:lg.top-st.top-48}};
A.fit=(mob,fr)=>{const nb=W<640?1.2:Math.PI/4;if(nb!=base){az+=nb-base;base=nb}aim();
  const pts=[],E2=mob?[48,36]:[60,44];[-1,1].forEach(a=>[-1,1].forEach(c=>pts.push([a*E2[0],0,c*E2[1]])));WG.forEach(({g})=>pts.push([g.position.x,12,g.position.z]));fitCam(C,pts,fr)};
A.metrics=(mob,st)=>{const pt=A.pt;pinR=mob?11:13;pinC=mob?20:23;botS=A.bot?.offsetWidth||54;panR=mob?8:pt.right-st.left+8;panB=mob?pt.bottom-st.top+8:0};
A.enter=()=>{shadow.visible=true;snap=null;prevCur=-2;kbKey='';kbI=-1;kb.classList.remove('on');from=null;A.sync()};
A.leave=()=>{shadow.visible=false;ringO.visible=false};
A.step=(now,rm)=>{const tg=target();let oT=0;if(snap&&snap.cur>=0){const p=WG[snap.cur].g.position,[px]=scr(p.x,p.y+5.6,p.z);oT=px+pinR+8+botS>W-6?-1:1}
  /* terbang pelan: mulai dan berhenti lembut, sedikit melengkung ke atas */
  if(from&&now-fromT<FLYMS&&!rm){const e=(now-fromT)/FLYMS,q=e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2;botP.copy(from).lerp(tg,q);botP.y+=Math.sin(e*Math.PI)*2.4;botO=oFrom+(oT-oFrom)*q;dirty=true}
  else{if(from||!botP.equals(tg)){botP.copy(tg);dirty=true}from=null;botO=oT}
  return !!from};
A.pre=()=>{shadow.position.set(botP.x,.42,botP.z);shadow.scale.setScalar(.9+3/Math.max(3,botP.y))};
A.dom=(now,rm)=>{const bot=A.bot;if(!bot)return false;const [bx,by]=scr(botP.x,botP.y,botP.z),bob=snap&&snap.running&&!rm?Math.sin(now/420)*3:0;
  /* botO 0 = melayang bebas (alas di titik), 1 = tepat di kanan pin warung, -1 = di kirinya, tengahnya sejajar tengah pin */
  const bA=Math.abs(botO);setTf(bot,`translate(${(bx-botS/2+botO*(pinR+botS/2+8)).toFixed(1)}px,${(by-botS+bA*(botS/2-pinC)+bob).toFixed(1)}px)`);
  let settling=false;
  WG.forEach((o,i)=>{if(o.hid)return;const [x,y]=scr(o.g.position.x,o.g.position.y+5.6,o.g.position.z),t=snap&&snap.cur==i?1.25:1;
    pinS[i]=rm?t:pinS[i]+(t-pinS[i])*.18;if(Math.abs(t-pinS[i])<.004)pinS[i]=t;else settling=true;
    setTf(pins[i],`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${pinS[i]!=1?` scale(${pinS[i].toFixed(3)})`:''}`)});
  place();return settling||!!(snap&&snap.running&&!rm)};

/* ═══ Kiriman: meja packing. Semua gerak mengikuti keadaan, bukan linimasa: tiap peti punya target isi, tutup, posisi, dan warna.
   Nilai tampil selalu mengejar target dari nilainya sekarang, jadi klik cepat, batal di tengah, atau pindah halaman tidak membuat tampilan salah.
   Isi ulang: peti jatuh ke meja bergiliran lalu pak berjatuhan. Draf dibuat: tutup peti, lalu peti dimuat ke motor satu per satu. ═══ */
const K={...mkOv(hK),on:false,snap:null,played:iSeen('kiriman'),wasDone:false,scene:KS,cam:KC,tags:[],nw:720};K.hint=null;
const KCOL={up:0x3E68EF,same:0xF5F6F8,down:0xBFCCF6,stop:0xE5484D,wait:0xDCDFE4};
const eOut=e=>1-Math.pow(1-e,3),eIO=e=>e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2;
const tw=v=>({f:v,t:v,t0:0,d:0,ez:eOut});
const tv=(o,now)=>now<o.t0?o.f:o.d&&now<o.t0+o.d?o.f+(o.t-o.f)*o.ez((now-o.t0)/o.d):o.t;
const tin=(o,v)=>{o.f=o.t=v;o.d=0;o.t0=0};
const tgo=(o,to,now,d,dl=0,ez=eOut)=>{if(o.t===to)return;o.f=tv(o,now);o.t=to;o.t0=now+dl;o.d=d;o.ez=ez};
const tbz=(o,now)=>o.d>0&&now<o.t0+o.d;
const CR=Array.from({length:NC},()=>({pop:tw(0),pose:tw(0),sel:tw(0),lid:tw(0),cc:tw(1),pk:Array.from({length:PMX},()=>tw(0)),cf:col(KCOL.same),ct:col(KCOL.same),
  kind:'',q:0,np:0,hop:-1e9,sx:0,sy:TY,sz:0,tx:TWX,ty:TWY,tr:0,lk:0,vis:false,need:true,wb:false,ax:0,ay:0,az:0}));
const hlT=tw(0),HL0=col(0xD9D6CC),HL1=col(0xFFE28A),TC=col(0xffffff),CM=new THREE.Matrix4(),LM2=new THREE.Matrix4(),QI=new THREE.Quaternion(),Q2=new THREE.Quaternion();
const TS=.42,cTop=np=>Math.max(CH,.1+Math.ceil(np/2)*.2);
const kMt=document.createElement('span');kMt.className='kpk mt off';kMt.hidden=true;
kMt.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="7" height="6" rx="1"/><path d="M3 15v-1a3 3 0 0 1 3-3h5"/><path d="M8 17.5h6.5l2-9.5"/><path d="M14.5 8H18"/><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/></svg><b></b>';
K.ov.append(kMt);
let kRun=false,kTop=TWY,kMtW=0;const tick=r=>K.tick?.({run:r});
function kHide(i){for(let k=0;k<5;k++)CRW.setMatrixAt(i*5+k,Z0);CRH.setMatrixAt(i*2,Z0);CRH.setMatrixAt(i*2+1,Z0);
  for(let k=0;k<PMX;k++){PKB.setMatrixAt(i*PMX+k,Z0);PKS.setMatrixAt(i*PMX+k,Z0)}LDB.setMatrixAt(i,Z0);LDT.setMatrixAt(i,Z0)}
/* gambar satu peti: posisi (meja ↔ motor, melengkung), jatuh saat muncul, naik sedikit saat dipilih, pak, tutup, warna */
function kDraw(i,now){const c=CR[i],p=tv(c.pop,now);if(p<=.002){kHide(i);c.vis=false;return}c.vis=true;
  const ps=tv(c.pose,now),sl=tv(c.sel,now),ld=tv(c.lid,now),pc=Math.min(1,p),pa=Math.min(1,Math.max(0,ps));
  const sc=(1-(1-TS)*ps)*(.8+.2*pc),x=c.sx+(c.tx-c.sx)*ps,z=c.sz+(TWZ-c.sz)*ps,y=c.sy+(c.ty-c.sy)*ps+Math.sin(Math.PI*pa)*3.6+(1-pc)*3.2+sl*.38;
  CM.compose(V.set(x,y,z),Q.setFromEuler(E.set(0,c.tr*ps,0)),SC.setScalar(sc));
  CRP.forEach(([w,h,d,px,py,pz],k)=>{LM2.compose(V.set(px,py,pz),QI,SC.set(w,h,d));M4.multiplyMatrices(CM,LM2);if(k<5)CRW.setMatrixAt(i*5+k,M4);else CRH.setMatrixAt(i*2+k-5,M4)});
  const full=c.q>PMX*5;
  for(let k=0;k<PMX;k++){const o=c.pk[k],v=tv(o,now),id=i*PMX+k;if(v<=.002){PKB.setMatrixAt(id,Z0);PKS.setMatrixAt(id,Z0);continue}
    /* pak teratas ikut sisa pcs (1 pak = 5 pcs), jadi tiap klik + atau − terlihat */
    const ar=o.t===1,hs=k<c.np&&!full?Math.max(.3,Math.min(1,(c.q-5*k)/5)):1,s=ar?1:v,jt=JIT[(i*PMX+k)%JIT.length];
    let yo=ar?(1-v)*3:(1-v)*.9;if(k==c.np-1&&now-c.hop<340&&now>=c.hop)yo+=Math.sin(Math.PI*(now-c.hop)/340)*.34;
    const px=(k&1?.66:-.66)+jt[0],pz=jt[1],py=.1+(k>>1)*.2+yo;Q2.setFromEuler(E.set(0,jt[2],0));
    LM2.compose(V.set(px,py,pz),Q2,SC.set(s,hs*s,s));PKB.setMatrixAt(id,M4.multiplyMatrices(CM,LM2));
    LM2.compose(V.set(px,py+.185*hs*s,pz),Q2,SC.set(1.02*s,.035*s,.34*s));PKS.setMatrixAt(id,M4.multiplyMatrices(CM,LM2))}
  const top=cTop(c.np);
  if(ld<=.002){LDB.setMatrixAt(i,Z0);LDT.setMatrixAt(i,Z0)}
  else{const ly=top+(1-ld)*2.4,ls=.85+.15*ld;LM2.compose(V.set(0,ly,0),QI,SC.set((CW+.1)*ls,.1,(CD+.1)*ls));LDB.setMatrixAt(i,M4.multiplyMatrices(CM,LM2));
    LM2.compose(V.set(0,ly+.1,0),QI,SC.set(.6*ls,.03,(CD+.14)*ls));LDT.setMatrixAt(i,M4.multiplyMatrices(CM,LM2))}
  TC.copy(c.cf).lerp(c.ct,tv(c.cc,now));for(let k=0;k<5;k++)CRW.setColorAt(i*5+k,TC);
  c.ax=x;c.az=z;c.ay=y+(top+(ld>.02?.12:0))*sc+.25}
const cBusy=(c,now)=>tbz(c.pop,now)||tbz(c.pose,now)||tbz(c.sel,now)||tbz(c.lid,now)||tbz(c.cc,now)||(now-c.hop<360)||c.pk.some(o=>tbz(o,now));
const cMove=(c,now)=>tbz(c.pop,now)||tbz(c.pose,now)||tbz(c.sel,now)||tbz(c.lid,now);
/* terapkan data ke target. mode: inst (langsung, tanpa gerak), anim (gerak dari nilai sekarang), intro (isi ulang dari kosong) */
function kApply(mode){const sn=K.snap,now=performance.now(),I=mode=='inst',IN=mode=='intro',ok=!!sn&&sn.state=='ok',done=ok&&sn.done;
  const st=(o,to,d,dl=0,ez)=>{if(I)tin(o,to);else tgo(o,to,now,d,dl,ez)};
  const loadL=ok?sn.items.filter(x=>x.kind!='wait'&&x.q>0):[],nPrev=Math.max(1,CR.filter(c=>c.pose.t===1).length);
  /* tumpukan di motor dihitung sekali saat draf dibuat, supaya posisinya tidak berubah selagi peti terbang */
  if(done&&!K.wasDone){const y=[TWY,TWY];loadL.forEach((x,k)=>{const c=CR[x.i],j=k%2;c.lk=k;c.ty=y[j];c.tx=TWX+(j?.7:-.7);c.tr=(k%4<2?1:-1)*.05;y[j]+=(cTop(Math.min(PMX,Math.ceil(x.q/5)))+.1)*TS});kTop=Math.max(...y)}
  let o=0,w=0;
  CR.forEach((c,i)=>{const it=ok?sn.items[i]:null;c.need=true;
    if(!it){st(c.pop,0,240);c.pk.forEach(x=>st(x,0,200));st(c.lid,0,200);st(c.pose,0,300);st(c.sel,0,200);return}
    const tb=it.kind!='wait',ord=tb?o++:w++;
    if(tb){c.sx=SX0+(ord%4)*PX;c.sz=SZ0+Math.floor(ord/4)*PZ;c.sy=TY}else{c.sx=WX;c.sz=WZ0+ord*2.7;c.sy=0}
    if(IN){tin(c.pop,0);c.pk.forEach(x=>tin(x,0));tin(c.lid,0);tin(c.pose,0);tin(c.sel,0)}
    if(it.kind!=c.kind){if(I||IN||!c.kind){c.cf.setHex(KCOL[it.kind]);c.ct.setHex(KCOL[it.kind]);tin(c.cc,1)}else{c.cf.lerp(c.ct,tv(c.cc,now));c.ct.setHex(KCOL[it.kind]);tin(c.cc,0);tgo(c.cc,1,now,340)}c.kind=it.kind}
    const pd=IN?(tb?ord*75:(12+ord)*75):0;st(c.pop,1,IN?480:320,pd);
    const np=tb?Math.min(PMX,Math.ceil(it.q/5)):0;let cur=0;c.pk.forEach((x,k)=>{if(x.t===1)cur=k+1});
    if(IN)for(let k=0;k<np;k++)tgo(c.pk[k],1,now,320,pd+420+k*38);
    else if(np>cur)for(let k=cur;k<np;k++)st(c.pk[k],1,300,(k-cur)*45);
    else if(np<cur)for(let k=cur-1;k>=np;k--)st(c.pk[k],0,220,(cur-1-k)*45);
    if(!I&&!IN&&c.q!==it.q&&np===cur&&np>0)c.hop=now;
    c.q=it.q;c.np=np;
    const load=done&&tb&&it.q>0;
    if(load){st(c.lid,1,300,c.lk*70);st(c.pose,1,680,420+c.lk*120,eIO)}
    else{const up=c.pose.t===1,dl=up?(nPrev-1-c.lk)*90:0;st(c.pose,0,620,dl,eIO);st(c.lid,0,260,up?dl+560:0)}
    st(c.sel,tb&&i===sn.sel&&!load?1:0,240)});
  st(hlT,done?1:0,500,done?420+loadL.length*120+320:0);
  if(ok&&done!==bdDone)bdDraw(done);
  K.wasDone=done}
/* label peti (tanda gantung): tombol untuk memilih toko; peti tanpa laporan hanya keterangan */
function kTags(){const sn=K.snap,ok=!!sn&&sn.state=='ok';
  CR.forEach((c,i)=>{let e=K.tags[i];const it=ok?sn.items[i]:null;if(!it){if(e)e.hidden=true;return}
    const wt=it.kind=='wait',tg=wt?'SPAN':'BUTTON';
    if(!e||e.tagName!=tg){if(e)e.remove();e=document.createElement(tg);if(!wt){e.type='button';e.dataset.kpin=i}e.className='kpk off';const n=document.createElement('span');n.className='nm';e.append(n,document.createElement('b'));K.ov.insertBefore(e,kMt);K.tags[i]=e}
    const sel=!wt&&i==sn.sel;e.hidden=sn.done&&!wt&&it.q>0;
    const cl='kpk'+(wt?' wait':it.kind=='stop'?' stop':'')+(sel?' sel':'')+(e.classList.contains('off')?' off':'');if(e.className!=cl)e.className=cl;
    const nm=sel?it.name:'',tx=wt?'?':it.kind=='stop'?'Berhenti':String(it.q);
    if(e.firstChild.textContent!=nm){e.firstChild.textContent=nm;e._w=0}e.firstChild.hidden=!sel;if(e.lastChild.textContent!=tx){e.lastChild.textContent=tx;e._w=0}
    const lb=wt?`${it.name}: belum bisa dihitung, laporannya belum ada atau ditahan`:it.kind=='stop'?`${it.name}: berhenti titip, peti kosong`:`${it.name}: ${it.q} pcs Januari, Desember ${it.des} pcs`;
    if(e.dataset.tip!=lb){e.dataset.tip=lb;if(!wt)e.setAttribute('aria-label',lb+'. Pilih untuk melihat detail toko.')}
    if(!wt&&e.getAttribute('aria-pressed')!=String(sel))e.setAttribute('aria-pressed',sel);
    e.style.zIndex=sel?400:100+Math.round(c.sx+c.sz+40)});
  const n=ok?sn.items.filter(x=>x.kind!='wait'&&x.q>0):[],t=`${n.length} peti, ${n.reduce((a,x)=>a+x.q,0)} pcs`;kMt.hidden=!(ok&&sn.done);if(kMt.lastChild.textContent!=t){kMt.lastChild.textContent=t;kMtW=0}}
function kSettle(){CR.forEach(c=>{[c.pop,c.pose,c.sel,c.lid,c.cc,...c.pk].forEach(o=>tin(o,o.t));c.hop=-1e9;c.need=true});tin(hlT,hlT.t);hlT.wb=true}
K.play=()=>{const sn=K.snap;if(act!==K||!sn||sn.state!='ok'||sn.done||reduced())return;K.played=true;iMark('kiriman');kRun=true;kApply('intro');kTags();tick(true);dirty=true;go()};
K.skip=()=>{if(!kRun)return;kSettle();kRun=false;tick(false);dirty=true;go()};
K.sync=enter=>{if(!K.on)return;K.snap=K.ambil();if(act!==K)return;const sn=K.snap,ok=sn.state=='ok',rm=reduced();
  if(ok&&!K.played&&!sn.done&&!rm&&inView){K.played=true;iMark('kiriman');kRun=true;kApply('intro');tick(true)}
  else{if(ok)K.played=true;if(kRun&&(rm||!inView||!ok||sn.done)){kSettle();kRun=false;tick(false)}kApply(enter===true||rm||!inView?'inst':'anim')}
  kTags();dirty=true;go()};
K.frame=(mob,st)=>{const p=hK.querySelector('.kpan').getBoundingClientRect(),lg=hK.querySelector('.klg').getBoundingClientRect(),lt=lg.height?lg.top:st.bottom-12;
  return mob?{x:14,y:p.bottom-st.top+30,w:W-28,h:lt-p.bottom-40}:{x:p.right-st.left+16,y:34,w:st.right-p.right-30,h:lt-st.top-40}};
K.metrics=()=>{};
K.fit=(mob,fr)=>{const d=150,a=Math.PI/4,e2=.8;KC.position.set(Math.sin(a)*Math.cos(e2)*d,Math.sin(e2)*d,Math.cos(a)*Math.cos(e2)*d);KC.lookAt(0,0,0);KC.updateMatrixWorld();fitCam(KC,KPTS,fr)};
K.enter=()=>{K.sync(true)};
K.leave=()=>{kSettle();if(kRun){kRun=false;tick(false)}cv.style.cursor=''};
K.pre=()=>{};
K.step=now=>{let any=false,mv=false,busy=false;
  for(let i=0;i<NC;i++){const c=CR[i],b=cBusy(c,now);if(b||c.need||c.wb){if(c.need||cMove(c,now)||!b)mv=true;kDraw(i,now);any=true}c.need=false;c.wb=b;if(b)busy=true}
  const hb=tbz(hlT,now);if(hb||hlT.wb){hlM.color.copy(HL0).lerp(HL1,tv(hlT,now));any=true}hlT.wb=hb;if(hb)busy=true;
  if(any){CRW.instanceMatrix.needsUpdate=CRH.instanceMatrix.needsUpdate=PKB.instanceMatrix.needsUpdate=PKS.instanceMatrix.needsUpdate=LDB.instanceMatrix.needsUpdate=LDT.instanceMatrix.needsUpdate=true;CRW.instanceColor.needsUpdate=true;dirty=true}
  if(mv)R.shadowMap.needsUpdate=true;
  if(kRun&&!busy){kRun=false;tick(false)}
  return busy};
const KL=[];let kNar=false;
K.dom=now=>{const nr=!!K.el?.closest('.kst')?.classList.contains('kn');if(nr!=kNar){kNar=nr;K.tags.forEach(e=>{if(e)e._w=0})}CR.forEach((c,i)=>{const e=K.tags[i];if(!e||e.hidden)return;const on=c.vis&&tv(c.pop,now)>.75&&tv(c.pose,now)<.04;if(e.classList.contains('off')==on)e.classList.toggle('off',!on);if(!on)return;
    const [x,y]=scrC(KC,c.ax,c.ay,c.az);setTf(e,`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`);if(!e._w)e._w=e.offsetWidth;KL.push([e,x,y,e.classList.contains('sel')?1e4:+e.style.zIndex])});
  /* label yang bertabrakan disembunyikan: label terpilih dulu, lalu peti paling depan. Petinya tetap bisa diketuk. */
  KL.sort((a,b)=>b[3]-a[3]);const th=kNar?26:22,put=[];KL.forEach(([e,x,y])=>{const l=x-e._w/2-2,r=x+e._w/2+2,t=y-(kNar?33:30)-2,bt=t+th+4,hit=put.some(q=>l<q[1]&&r>q[0]&&t<q[3]&&bt>q[2]);if(!hit)put.push([l,r,t,bt]);if(e.classList.contains('cl')!=hit)e.classList.toggle('cl',hit)});KL.length=0;
  if(!kMt.hidden){const on=tv(hlT,now)>.5;if(kMt.classList.contains('off')==on)kMt.classList.toggle('off',!on);if(!kMtW)kMtW=kMt.offsetWidth;const [x0,y]=scrC(KC,TWX,kTop+.5,TWZ),x=Math.max(kMtW/2+8,Math.min(W-kMtW/2-8,x0));setTf(kMt,`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`)}
  return false};
/* klik peti di kanvas = pilih tokonya (sama seperti label) */
const RC=new THREE.Raycaster(),NV=new THREE.Vector2();let kHv=0;
function kHit(e){const r=cv.getBoundingClientRect(),sn=K.snap;if(!sn||sn.state!='ok')return -1;NV.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);RC.setFromCamera(NV,KC);
  const h=RC.intersectObjects([CRW,PKB,LDB],false)[0];if(!h||h.instanceId==null)return -1;const i=h.object===CRW?Math.floor(h.instanceId/5):h.object===PKB?Math.floor(h.instanceId/PMX):h.instanceId,it=sn.items[i];return it&&it.kind!='wait'&&!(sn.done&&it.q>0)?i:-1}
cv.addEventListener('click',e=>{if(act!==K)return;const i=kHit(e);if(i>=0)K.pilih?.(i)});
cv.addEventListener('pointermove',e=>{if(act!==K||e.pointerType!='mouse')return;const t=performance.now();if(t-kHv<50)return;kHv=t;const c=kHit(e)>=0?'pointer':'';if(cv.style.cursor!=c)cv.style.cursor=c});

/* ═══ pasang ═══ */
ringO.visible=true;shadow.visible=true;R.compile(scene,C);ringO.visible=false;shadow.visible=false;R.compile(KS,KC);
document.fonts?.ready.then(()=>{bdDraw(!!bdDone);dirty=true;go()});
const VI=new Map(),ro=new ResizeObserver(()=>{if(act&&fit()){warm=20;go()}}),io=new IntersectionObserver(es=>{es.forEach(e=>VI.set(e.target,e.isIntersecting));inView=!!act&&VI.get(act.el)!==false;if(inView){warm=20;dirty=true;go()}});
const hook=(v,panel)=>{if(v.el.classList.contains('k3w'))v.el.classList.add('k3in');v.el.classList.add('k3');if(LOW||hemat)v.el.classList.add('lo');v.el.append(v.ov);if(v.hint)v.el.append(v.hint);
  v.obs=[v.el,v.el.querySelector(panel)].filter(Boolean);v.obs.forEach(e=>ro.observe(e));io.observe(v.el)};
const unhook=v=>{v.obs?.forEach(e=>ro.unobserve(e));io.unobserve(v.el);VI.delete(v.el);v.ov.remove();v.hint?.remove();v.el.classList.remove('k3','k3in','kn','lo')};
function lepas(v){if(!v.on)return;if(act===v){flush();v.leave();act=null;cv.remove();if(raf){cancelAnimationFrame(raf);raf=0}}unhook(v);v.on=false;v.el=null;if(v===A)hA=null;else hK=null}
function pasangAgen(el,o){lepas(A);hA=el;A.el=el;A.ambil=o.ambil;A.bot=o.bot;A.on=true;hook(A,'.stg-top');mount(A);
  return{sync:()=>A.sync(),ukur:()=>{if(act===A&&fit())go()}}}
function pasangKiriman(el,o){lepas(K);hK=el;K.el=el;K.ambil=o.ambil;K.tick=o.tick;K.pilih=o.pilih;K.on=true;K.played=o.sudahDiputar;hook(K,'.kpan');mount(K);
  return{sync:()=>K.sync(),play:()=>K.play(),skip:()=>K.skip()}}
return{pasangAgen,pasangKiriman,lepasAgen:el=>{if(!el||A.el===el)lepas(A)},lepasKiriman:el=>{if(!el||K.el===el)lepas(K)}};

}
