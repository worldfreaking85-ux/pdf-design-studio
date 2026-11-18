
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const Grid=window.NewspaperGrid;
const uid=()=>Math.random().toString(36).slice(2,8);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SZ={
 digital:{n:'Digital Edition · 1080 × 1920 px',short:'1080 × 1920 px',w:1080,h:1920,mmW:285.75,mmH:508,pg:'1080px 1920px'},
 broad:{n:'Broadsheet · 15 × 22.5 in',short:'Broadsheet',w:1440,h:2160,mmW:381,mmH:571.5,pg:'15in 22.5in'},
 a3:{n:'A3 Portrait · 297 × 420 mm',short:'A3 Portrait',w:1123,h:1587,mmW:297,mmH:420,pg:'A3 portrait'},
 a3l:{n:'A3 Landscape · 420 × 297 mm',short:'A3 Landscape',w:1587,h:1123,mmW:420,mmH:297,pg:'A3 landscape'},
 tab:{n:'Tabloid · 11 × 17 in',short:'Tabloid',w:1056,h:1632,mmW:279.4,mmH:431.8,pg:'11in 17in'},
 a4:{n:'A4 Portrait · 210 × 297 mm',short:'A4 Portrait',w:794,h:1123,mmW:210,mmH:297,pg:'A4 portrait'},
 a4l:{n:'A4 Landscape · 297 × 210 mm',short:'A4 Landscape',w:1123,h:794,mmW:297,mmH:210,pg:'A4 landscape'}
};
const sizeFor=d=>{
 if(d.size==='custom'&&d.customSize){
  const w=Math.min(1200,Math.max(100,+d.customSize.w||210)),h=Math.min(2000,Math.max(100,+d.customSize.h||297));
  return{n:`Custom · ${w} × ${h} mm`,short:`${w} × ${h} mm`,w:Math.round(w*Grid.PX_PER_MM),h:Math.round(h*Grid.PX_PER_MM),mmW:w,mmH:h,pg:`${w}mm ${h}mm`};
 }
 return SZ[d.size]||SZ.a3;
};
let tt;
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,2200)}
const LY={
 paper:{n:'Editorial Broadsheet',c:12,y:'broadsheet',p:[[8,'l'],[4,'n'],[3,'n'],[3,'b'],[3,'d'],[3,'n'],[6,'n'],[6,'b']]},
 classic:{n:'Classic 3-Column',c:6,y:'classic',p:[[6,'l'],[3,'n'],[3,'b'],[2,'d'],[2,'n'],[2,'n']]},
 lead:{n:'Lead + Sidebars',c:6,y:'classic',p:[[4,'l'],[2,'d'],[2,'n'],[2,'n'],[2,'b'],[6,'n']]},
 focus:{n:'Big Lead Story',c:6,y:'bold',p:[[6,'l'],[2,'n'],[2,'n'],[2,'n'],[3,'d'],[3,'n']]},
 mag:{n:'Magazine Feature',c:4,y:'mag',p:[[4,'l'],[2,'n'],[2,'b'],[1,'n'],[1,'n'],[1,'n'],[1,'d']]},
 photo:{n:'Photo-led Page',c:4,y:'mag',p:[[2,'l'],[2,'n'],[2,'b'],[2,'n'],[4,'n']]},
 bold:{n:'Color Blocks',c:3,y:'bold',p:[[3,'l'],[1,'n'],[1,'d'],[1,'n'],[2,'n'],[1,'b']]},
 card:{n:'Compact News Grid',c:3,y:'card',p:[[1,'n'],[1,'n'],[1,'n'],[1,'n'],[1,'n'],[1,'n']]},
 two:{n:'2-Column Broadsheet',c:2,y:'card',p:[[2,'l'],[1,'n'],[1,'n'],[1,'b'],[1,'n']]},
 banner:{n:'Full-width Banner + Grid',c:6,y:'classic',p:[[6,'l'],[2,'n'],[2,'n'],[2,'b'],[3,'d'],[3,'n']]},
 sidebar:{n:'Narrow Sidebar + Lead',c:6,y:'classic',p:[[1,'b'],[5,'l'],[1,'n'],[1,'n'],[1,'d'],[1,'n'],[1,'n']]},
 mosaic:{n:'Mosaic Mixed Blocks',c:6,y:'bold',p:[[3,'l'],[3,'d'],[2,'n'],[2,'b'],[1,'n'],[1,'n'],[2,'n']]},
 split:{n:'Image + Text Split',c:4,y:'mag',p:[[2,'l'],[2,'n'],[2,'b'],[2,'n'],[4,'d']]},
 uframe:{n:'U-Frame Editorial',c:4,y:'mag',p:[[4,'u'],[2,'n'],[2,'b'],[2,'u'],[2,'n']]},
 lframe:{n:'L-Corner Editorial',c:4,y:'mag',p:[[4,'x'],[2,'n'],[2,'d'],[2,'b'],[2,'x']]},
 adsplit:{n:'News + Advertisement Split',c:6,y:'classic',p:[[4,'l'],[2,'d'],[2,'n'],[2,'b'],[2,'n'],[2,'n']]},
 compact:{n:'Dense Local News Page',c:6,y:'classic',p:[[2,'l'],[2,'n'],[2,'n'],[2,'b'],[2,'d'],[2,'n'],[2,'n'],[2,'n']]}
};
const DEFAULT_GRID=()=>Grid.normalizeGridSettings(null,{widthMm:297,heightMm:420});
const gridDimensions=d=>{const s=sizeFor(d);return{widthMm:s.mmW,heightMm:s.mmH}};
const gridMetrics=(d,p)=>Grid.calculateColumns(p.grid,gridDimensions(d));
function seedArticleGrid(p){
 const settings=p.grid||DEFAULT_GRID(),placements=Grid.migrateLegacyPlacements(p.arts,LY[p.tpl].c,settings.columnCount);
 p.arts.forEach((a,i)=>{a.startColumn=placements[i].startColumn;a.columnSpan=placements[i].columnSpan;a.w=a.columnSpan;a.snapEnabled=true;delete a.freeXmm;delete a.freeWidthMm});
}
/* placeholder photos (shown in paper) */
const memo={};
const PHOTO=[
 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=1200&q=85'
];
const ph=h=>memo[h]||(memo[h]=PHOTO[Math.abs(Math.floor(+h/23))%PHOTO.length]);
const isrc=s=>s.startsWith('ph:')?ph(+s.slice(3)):s;
const mk=(t,s,b)=>({id:uid(),t:t||'',s:s||'',by:'',b:b||'',w:1,v:'n',k:1,img:'',imgX:50,imgY:50,imgZoom:1});
function preset(p){const l=LY[p.tpl];p.arts.forEach((a,i)=>{const q=l.p[i];a.w=q?q[0]:Math.max(1,Math.round(l.c/3));a.v=q?q[1]:'n'})}
const mkpg=(tpl,name,col)=>{const p={id:uid(),tpl,name,col,grid:DEFAULT_GRID(),arts:LY[tpl].p.map(()=>mk())};preset(p);seedArticleGrid(p);return p};
/* demo content */
const SEC=['','స్థానిక వార్తలు','రాష్ట్రం','క్రైమ్','క్రీడలు','విద్య - ఉద్యోగాలు'];
const HD=[
 ['కొత్త ఫ్లైఓవర్ ప్రారంభం','అభివృద్ధి పనులకు శ్రీకారం','రికార్డు స్థాయి పంట దిగుబడి','భారీ వర్షాలు, అప్రమత్తం','ఉచిత ఆరోగ్య శిబిరం','కొత్త బస్ స్టేషన్ సిద్ధం','పండుగకు ప్రత్యేక ఏర్పాట్లు'],
 ['రహదారుల మరమ్మతులు మొదలు','తాగునీటి సమస్యకు పరిష్కారం','శుభ్రత కార్యక్రమంలో వేలాది మంది','మార్కెట్ యార్డుకు రికార్డు రాక','పార్కుల అభివృద్ధికి నిధులు','ట్రాఫిక్ నియంత్రణకు కొత్త చర్యలు','వృద్ధులకు ప్రత్యేక శిబిరం'],
 ['రాష్ట్ర బడ్జెట్‌పై చర్చ','కొత్త పథకానికి శ్రీకారం','సాగునీటి ప్రాజెక్టుల పురోగతి','ముఖ్యమంత్రి సమీక్ష సమావేశం','రైతులకు నిధుల విడుదల','పెట్టుబడుల సదస్సు ప్రారంభం','కొత్త పరిశ్రమలకు అనుమతులు'],
 ['దొంగల ముఠా అరెస్టు','రోడ్డు ప్రమాదంలో ఇద్దరికి గాయాలు','సైబర్ మోసాలపై అవగాహన','నకిలీ నోట్ల ముఠా గుట్టురట్టు','పోలీసుల ప్రత్యేక తనిఖీలు','అక్రమ రవాణా అడ్డగింత','గంజాయి స్వాధీనం'],
 ['రంజీ ట్రోఫీలో ఘన విజయం','కబడ్డీ పోటీల్లో జిల్లా జట్టు','యువ క్రీడాకారులకు సన్మానం','క్రికెట్ టోర్నీ ఫైనల్‌కు','అథ్లెటిక్స్‌లో రికార్డు','బ్యాడ్మింటన్ పోటీలు ప్రారంభం','క్రీడా మైదానం అభివృద్ధి'],
 ['పరీక్షల షెడ్యూల్ విడుదల','ఉద్యోగ మేళా రేపు','ఉపకార వేతనాలకు దరఖాస్తులు','కొత్త కోర్సులు ప్రారంభం','విద్యార్థులకు ఉచిత శిక్షణ','నైపుణ్య శిబిరం ఏర్పాటు','ప్రతిభావంతులకు బహుమతులు']];
const SB=['అధికారుల ప్రకటన','ప్రజల్లో హర్షం','జాగ్రత్తలు పాటించాలని సూచన','పూర్తి వివరాలు లోపల'];
const BODY=d=>`${d} ప్రాంతంలో ప్రజలకు ఉపయోగపడేలా చేపట్టిన అభివృద్ధి కార్యక్రమంపై అధికారులు సమీక్ష నిర్వహించారు. పనుల పురోగతి, నిధుల వినియోగం, ప్రజలకు కలిగే ప్రయోజనాలపై సంబంధిత శాఖల సిబ్బందితో చర్చించారు. నిర్ణయించిన గడువులో పనులు పూర్తి చేయాలని సూచించారు.

స్థానిక ప్రజలు ఎదుర్కొంటున్న సమస్యలను గుర్తించి ప్రాధాన్యత క్రమంలో పరిష్కరించేందుకు చర్యలు తీసుకుంటున్నట్లు అధికారులు తెలిపారు. అవసరమైన చోట క్షేత్రస్థాయిలో పరిశీలనలు నిర్వహించి, ప్రజల నుంచి అభిప్రాయాలు సేకరించాలని సిబ్బందికి సూచించారు. పనుల నాణ్యత విషయంలో రాజీ పడకూడదని స్పష్టం చేశారు.

ఈ కార్యక్రమంలో ప్రజాప్రతినిధులు, శాఖల అధికారులు, స్థానిక నాయకులు పాల్గొన్నారు. సంబంధిత అంశాలపై ప్రజలకు ఎప్పటికప్పుడు సమాచారం అందించాలని నిర్ణయించారు. మరిన్ని వివరాలు, అధికారిక ప్రకటనలు అందిన తర్వాత ఈ వార్తను నవీకరించండి.

**గమనిక:** ఇది టెంప్లేట్‌లో చూపించే నమూనా వార్తా కంటెంట్ మాత్రమే. ప్రచురణకు ముందు ధృవీకరించిన వివరాలు, తేదీలు, పేర్లు, అధికారిక సమాచారం చేర్చండి.`;

function build(d,c,h,lys,off){return lys.map((k,s)=>{const p=mkpg(k,s?SEC[s]:d,c);p.arts.forEach((a,i)=>{a.t=(i?'':d+': ')+HD[s][(i+off)%7];a.s=SB[(i+s)%4];a.b=BODY(d);a.by=d+' ప్రతినిధి';a.img=(i===0||i%3===1)?'ph:'+((h+i*23+s*40)%360):''});return p})}
const DISTS=[['గుంటూరు','#c0392b',5],['విజయవాడ','#1565c0',215],['విశాఖపట్నం','#00838f',185],['తిరుపతి','#e65100',25],['హైదరాబాద్','#6a1b9a',280],['కర్నూలు','#2e7d32',130],['నెల్లూరు','#ad1457',335],['వరంగల్','#b8860b',45]];
const STY=[['Editorial Broadsheet',['paper','lead','two','card','bold','mag'],0],['Magazine కలర్',['mag','focus','photo','bold','card','lead'],3]];
const today=()=>{const n=new Date();try{return n.toLocaleDateString('te-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}catch(e){return n.toDateString()}};
const TD=today();
const TC={},DC=Object.fromEntries(DISTS.map(([d,c,h])=>[d,[c,h]]));
const hh=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
const h2x=h=>{const a=.65*.38,f=n=>{const k=(n+h/30)%12;return Math.round(255*(.38-a*Math.max(-1,Math.min(k-3,9-k,1))))};return '#'+[f(0),f(8),f(4)].map(x=>x.toString(16).padStart(2,'0')).join('')};
function tplsFor(d){const [c,h]=DC[d]||(DC[d]=[h2x(hh(d)),hh(d)]);return STY.map(([n,l,o])=>{const id=d+'|'+n;if(TC[id])return TC[id];const pages=build(d,c,h,l,o);return TC[id]={id,dist:d,name:n,label:d+' · '+n,pages,d:{name:'Mandalam',date:TD,size:'a3',pages}}})}
/* sanitize */
const OK=new Set(['B','I','U','S','STRIKE','STRONG','EM','SPAN','FONT','BR','DIV','P']);
const FONT_FACES=new Set(['Noto Serif Telugu','Noto Sans Telugu','Arial','Georgia']);
function rt(h){const t=new DOMParser().parseFromString('<body>'+h,'text/html').body;(function w(n){[...n.childNodes].forEach(c=>{if(c.nodeType===1){if(!OK.has(c.tagName)){c.replaceWith(document.createTextNode(c.textContent));return}[...c.attributes].forEach(a=>{const safeFace=a.name==='face'&&c.tagName==='FONT'&&FONT_FACES.has(a.value);if(!safeFace&&(!['style','color','size'].includes(a.name)||/url|expr|import|script/i.test(a.value)))c.removeAttribute(a.name)});w(c)}})})(t);return t.innerHTML}
function cleanD(d,keep){
 if(!d||!Array.isArray(d.pages)||!d.pages.length)return null;
 const hx=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#c0392b';
 const customSize=d.customSize&&Number.isFinite(+d.customSize.w)&&Number.isFinite(+d.customSize.h)?{w:Math.min(1200,Math.max(100,+d.customSize.w)),h:Math.min(2000,Math.max(100,+d.customSize.h))}:null;
 const sizeKey=SZ[d.size]?d.size:d.size==='custom'?'custom':'a3';
 const dimensions=gridDimensions({size:sizeKey,customSize});
 const pages=d.pages.slice(0,100).map(p=>{
  const tpl=LY[p.tpl]?p.tpl:'classic',layout=LY[tpl];
  const grid=Grid.normalizeGridSettings(p.grid,dimensions);
  const sourceArts=(Array.isArray(p.arts)?p.arts:[]).slice(0,60);
  if(tpl==='paper'&&!p.grid){while(sourceArts.length<layout.p.length)sourceArts.push(mk());preset({tpl,arts:sourceArts})}
  const placements=Grid.migrateLegacyPlacements(sourceArts,layout.c,grid.columnCount);
  const metrics=Grid.calculateColumns(grid,dimensions);
  const arts=sourceArts.map((a,i)=>{
   const savedPlacement=!!p.grid&&Number.isFinite(+a.startColumn)&&Number.isFinite(+a.columnSpan);
   const placement=savedPlacement?Grid.normalizePlacement(a.startColumn,a.columnSpan,grid.columnCount):placements[i];
   const freeWidthMm=Number.isFinite(+a.freeWidthMm)?Grid.clamp(+a.freeWidthMm,.5,metrics.contentWidthMm):null;
   const freeXmm=Number.isFinite(+a.freeXmm)&&freeWidthMm!==null?Grid.clamp(+a.freeXmm,0,metrics.contentWidthMm-freeWidthMm):null;
   return{id:uid(),t:rt(a.t||''),s:rt(a.s||''),by:rt(a.by||''),b:rt(a.b||''),w:placement.columnSpan,startColumn:placement.startColumn,columnSpan:placement.columnSpan,snapEnabled:a.snapEnabled!==false,k:Math.max(.5,Math.min(2.5,+a.k||1)),img:/^(ph:\d+|data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+)$/.test(a.img||'')?a.img:'',imgX:Math.max(0,Math.min(100,Number.isFinite(+a.imgX)?+a.imgX:50)),imgY:Math.max(0,Math.min(100,Number.isFinite(+a.imgY)?+a.imgY:50)),imgZoom:Math.max(1,Math.min(3,+a.imgZoom||1)),...(freeXmm!==null?{freeXmm,freeWidthMm}:{})};
  });
  const page={id:uid(),tpl,name:String(p.name||'').slice(0,60),col:hx(p.col),grid,arts};
  if(tpl==='paper')while(page.arts.length<layout.p.length){const a=mk(),placement=Grid.normalizePlacement(1,1,grid.columnCount);page.arts.push({...a,...placement,w:placement.columnSpan,snapEnabled:true})}
  return page;
 });
 const master=d.master&&typeof d.master==='object'?{masthead:String(d.master.masthead||'తెలుగు దినపత్రిక').slice(0,60),edition:String(d.master.edition||'DAILY EDITION').slice(0,60),footer:String(d.master.footer||'').slice(0,80)}:{masthead:'తెలుగు దినపత్రిక',edition:'DAILY EDITION',footer:''};
 return{id:uid(),name:String(d.name||'Mandalam').slice(0,80),date:String(d.date||'').slice(0,80),size:sizeKey,customSize,z:'fit',tn:String(d.tn||'').slice(0,80),lockLayout:false,master,t:keep?(+d.t||Date.now()):Date.now(),pages,cp:pages[0].id};
}
// A template is a layout preview only. Never carry its sample headlines, images or demo copy into a user's newspaper.
const fromTpl=t=>{
 const pages=t.pages.map((p,i)=>({...p,name:`Page ${i+1}`,arts:p.arts.map(a=>({...a,t:'',s:'',by:'',b:'',img:'',k:1}))}));
 return cleanD({name:'Mandalam',date:today(),size:'a3',tn:t.label,pages});
};
const blank=()=>cleanD({name:'Mandalam',date:today(),size:'a3',tn:'Blank Design',pages:[mkpg('classic','Front Page','#c0392b')]});
/* storage */
let DB=null;
try{DB=JSON.parse(localStorage.getItem('tepaper2'))}catch(e){}
if(!DB||!Array.isArray(DB.designs))DB={designs:[fromTpl(tplsFor('గుంటూరు')[0])],trash:[],pageTemplates:[],view:'grid'};
else{
 DB.designs=DB.designs.map(d=>cleanD(d,1)).filter(Boolean);
 DB.trash=Array.isArray(DB.trash)?DB.trash.map(d=>cleanD(d,1)).filter(Boolean):[];
 DB.pageTemplates=Array.isArray(DB.pageTemplates)?DB.pageTemplates.filter(t=>t&&LY[t.tpl]&&Array.isArray(t.arts)).slice(0,40):[];
}
const persist=()=>{try{localStorage.setItem('tepaper2',JSON.stringify(DB))}catch(e){console.error('Could not save newspaper data',e);toast('Storage is full. Remove large images or export a backup.')}};
persist();
let ACCOUNT=null,homeMode='designs',receivedShares=[],pendingShare=null;
async function apiRequest(url,options={}){
 let response;
 try{
  response=await fetch(url,{method:options.method||'GET',credentials:'same-origin',headers:options.body?{'Content-Type':'application/json'}:{},body:options.body?JSON.stringify(options.body):undefined});
 }catch{
  throw new Error('Sharing server is unavailable. Open this studio from its server URL.');
 }
 let result;
 try{result=await response.json()}catch{throw new Error('Sharing server returned an invalid response.')}
 if(!response.ok)throw new Error(result.error||`Request failed (${response.status}).`);
 return result;
}
/* page renderer (used for editor, thumbnails, preview, print) */
function pageGuideHTML(metrics,grid){
 const px=Grid.mmToPx,ml=px(metrics.marginLeft),mr=px(metrics.marginRight),mt=px(metrics.marginTop),mb=px(metrics.marginBottom);
 const cw=px(metrics.contentWidthMm),ch=px(metrics.contentHeightMm),gw=px(metrics.gutterWidth);
 const margins=grid.showMargins?`<i class="margin-zone margin-top" style="height:${mt}px"></i><i class="margin-zone margin-bottom" style="height:${mb}px"></i><i class="margin-zone margin-left" style="width:${ml}px;top:${mt}px;height:${ch}px"></i><i class="margin-zone margin-right" style="width:${mr}px;top:${mt}px;height:${ch}px"></i><i class="margin-boundary" style="left:${ml}px;top:${mt}px;width:${cw}px;height:${ch}px"></i>`:'';
 const columns=grid.showGrid?`<div class="column-guides" style="left:${ml}px;top:${mt}px;width:${cw}px;height:${ch}px;grid-template-columns:repeat(${grid.columnCount},minmax(0,1fr));column-gap:${gw}px">${Array.from({length:grid.columnCount},()=>'<i></i>').join('')}</div>`:'';
 const gutters=grid.showGrid&&grid.showGutters?Array.from({length:grid.columnCount-1},(_,i)=>{
  const left=px(metrics.marginLeft+(i+1)*metrics.columnWidthMm+i*metrics.gutterWidth);
  return`<i class="gutter-guide" style="left:${left}px;top:${mt}px;width:${gw}px;height:${ch}px"></i>`;
 }).join(''):'';
 return !margins&&!columns&&!gutters?'':`<div class="page-guides" aria-hidden="true">${margins}${gutters}${columns}</div>`;
}
function occupiedRows(articles,columnCount){
 const rows=[];
 articles.forEach(article=>{
  const placement=Grid.normalizePlacement(article.startColumn,article.columnSpan,columnCount);
  let row=0;
  while(rows[row]&&Array.from({length:placement.columnSpan},(_,i)=>rows[row][placement.startColumn+i-1]).some(Boolean))row++;
  if(!rows[row])rows[row]=[];
  for(let col=placement.startColumn;col<placement.startColumn+placement.columnSpan;col++)rows[row][col-1]=true;
 });
 return Math.max(1,rows.length);
}
function pageHTML(d,p,ro,z){
 const l=LY[p.tpl]||LY.classic,s=sizeFor(d),n=d.pages.indexOf(p)+1,col=p.col||'#c0392b',master=d.master||{};
 const metrics=gridMetrics(d,p),grid=metrics,rows=occupiedRows(p.arts,grid.columnCount),padding=`${Grid.mmToPx(grid.marginTop)}px ${Grid.mmToPx(grid.marginRight)}px ${Grid.mmToPx(grid.marginBottom)}px ${Grid.mmToPx(grid.marginLeft)}px`;
 const F=(tag,f,h,a,cls)=>`<${tag}${cls?` class="${cls}"`:''} data-f="${f}"${ro?'':` contenteditable data-ph="${h}"`}>${a[f]||''}</${tag}>`;
 const masthead=l.y==='broadsheet'?`<div class="editionline"><span>${esc(master.masthead||'తెలుగు దినపత్రిక')}</span><span>${esc(d.date)}</span><span>Page ${n} · ${esc(p.name)}</span></div><div class="brandline"><b>${esc(d.name)}</b><span>${esc(master.edition||'DAILY EDITION')}</span></div>`:`<div class="master-line"><span>${esc(master.masthead||'తెలుగు దినపత్రిక')}</span><span>${esc(d.date)} · Page ${n}</span></div><div class="pn">Page ${n}</div><div class="ct">${esc(p.name)}</div><div class="dt"><b>${esc(d.name)}</b><span>${esc(master.edition||'DAILY EDITION')}</span></div>`;
 const front=l.y==='broadsheet'&&n===1;
 return `<div class="sheet grid-engine tpl-${l.y}${front?' paper-front':''}${ro?' ro':''}" style="--paper-width:${s.w}px;--paper-height:${s.h}px;--paper-mm-width:${s.mmW}mm;--paper-mm-height:${s.mmH}mm;width:${s.w}px;height:${s.h}px;min-height:${s.h}px;padding:${padding}!important;--ac:${col};${z?'zoom:'+z:''}">${ro?'':pageGuideHTML(metrics,grid)}<div class="mh">${masthead}</div><div class="grid" style="--n:${grid.columnCount};--grid-cols:${grid.columnCount};--grid-gutter-px:${Grid.mmToPx(grid.gutterWidth)}px;--rows:${rows}">${p.arts.map((a,i)=>{const placement=Grid.normalizePlacement(a.startColumn,a.columnSpan,grid.columnCount),w=placement.columnSpan,cc=Math.max(1,Math.round(w*3/grid.columnCount)),story=front?(i===0?'story-lead':i===1?'story-side':i<=5?'story-row':'story-wide'):'';const tag=front?`<span class="paper-tag">${['ప్రధాన వార్త','ఆర్థికం','కంపెనీలు','స్టార్టప్స్','మార్కెట్లు','సాంకేతికత','విశ్లేషణ','ప్రత్యేక కథనం'][i]||'వార్తలు'}</span>`:'';const free=a.freeXmm!==undefined&&(!grid.snapToGrid||a.snapEnabled===false),offset=free?a.freeXmm-Grid.columnStartMm(placement.startColumn,grid):0,freeWidth=free?a.freeWidthMm:0,placementStyle=`grid-column:${placement.startColumn} / span ${w};--grid-placement:${placement.startColumn} / span ${w};--cc:${cc};--k:${a.k||1}${free?`;--free-offset:${Grid.mmToPx(offset)}px;--free-width:${Grid.mmToPx(freeWidth)}px`:''}`;return `<div class="art v-${a.v}${story?' '+story:''}${free?' free-placement':''}" data-id="${a.id}" style="${placementStyle}">${ro?'':`<button class="drag-handle" type="button" draggable="true" data-drag-handle="${a.id}" aria-label="Drag to reorder story">⠿</button>`}${a.img?`<div class="photo-frame"><img src="${isrc(a.img)}" alt="News photo" style="object-position:${a.imgX??50}% ${a.imgY??50}%;transform:scale(${a.imgZoom||1})"></div>`:(ro?'':`<div class="photo-frame"><div class="photo-slot" role="button" tabindex="0" data-photo-slot="${a.id}">PASTE IMAGE HERE · Ctrl + V<br>or click to choose a photo</div></div>`)}${tag}${F('h2','t','Headline — paste or type your title',a,'slot-title')}${F('h4','s','Subtitle — paste or type a subtitle',a,'slot-subtitle')}${F('div','by','Reporter / Byline',a,'by slot-byline')}${F('div','b','Paragraph — paste or write your news here…',a,'bd slot-body')}${ro?'':`<button class="read-more" data-readmore="${a.id}" hidden>Read More <span>→</span></button>`}</div>`}).join('')}</div><div class="foot"><span>${esc(master.footer||d.name)} · ${esc(p.name)}</span><span>Page ${n}</span></div></div>`;
}
function fillTn(el,d,p,full){const s=sizeFor(d),w=el.clientWidth||100;if(full)el.style.aspectRatio=s.w+'/'+s.h;el.innerHTML=pageHTML(d,p,1,w/s.w)}
/* overlays, dialogs */
const ovu=()=>{$('#ov').hidden=!(document.body.classList.contains('fo')||!$('#bs').hidden||!$('#panel').hidden||!$('#dlg').hidden)};
function closeAll(){document.body.classList.remove('fo','bs-open');['#bs','#panel','#dlg'].forEach(s=>$(s).hidden=true);ovu()}
let BSI=[],DCB=null;
function bs(t,items){BSI=items;$('#bst').textContent=t;$('#bsl').innerHTML=items.map((x,i)=>`<button data-i="${i}">${x[0]}</button>`).join('');document.body.classList.add('bs-open');$('#bs').hidden=false;ovu()}
$('#bsl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const f=BSI[+b.dataset.i][1];closeAll();f()};
function ask(t,v,cb,noin){$('#dt').textContent=t;$('#di').value=v||'';$('#di').hidden=!!noin;DCB=cb;$('#dlg').hidden=false;ovu();if(!noin)setTimeout(()=>$('#di').focus(),50)}
$('#dok').onclick=()=>{const f=DCB,v=$('#di').value.trim();closeAll();if(f)f(v)};
$('#dc').onclick=closeAll;
$('#di').onkeydown=e=>{if(e.key==='Enter')$('#dok').click()};
const sure=(m,cb)=>ask(m,'',cb,1);
$('#ov').onclick=closeAll;
/* navigation */
let D=null,cv='home',previousView='home',hist=[],hi=0,selId=null,pend=null,pmode='new';
function show(v){
 const isPub=String(v||'').startsWith('published=');
 const isReceived=String(v||'').startsWith('received=');
 if(!isPub&&!isReceived&&!['home','templates','new','editor','login','register'].includes(v))v='home';
 if(v==='editor'&&!D){
  D=DB.designs.slice().sort((a,b)=>b.t-a.t)[0]||null;
  if(D){hist=[JSON.stringify(D)];hi=0;selId=null}else v='home';
 }
 const nextView=isPub?'published':isReceived?'received':v;
 if(nextView!==cv)previousView=cv;
 cv=nextView;closeAll();
 $('#htop').hidden=isPub||isReceived||v==='templates'||v==='editor';
 $('#pageBack').hidden=v!=='editor'||isPub;
 $('#v-home').hidden=!(v==='home');$('#v-tpl').hidden=!(v==='templates');$('#v-new').hidden=!(v==='new');$('#v-ed').hidden=!(v==='editor');$('#v-auth').hidden=!(v==='login'||v==='register');$('#v-pub').hidden=!(isPub||isReceived);
 if(isPub)renderPublished(v.slice(10));
 if(isReceived){
  homeMode='received';
  if(ACCOUNT)renderReceivedPaper(v.slice(9));
  else{homeMode='received';go('login');toast('Log in to view received papers.')}
 }
 if(v==='login'||v==='register')renderAuth(v);
 renderProfile();
 $$('.tabslot').forEach(s=>s.innerHTML=tabs(s.dataset.a));
 if(v==='home')home();if(v==='templates')tpls();if(v==='editor')edr();
 window.scrollTo(0,0);
}
const go=v=>{if(location.hash.slice(1)===v)show(v);else location.hash=v};
$('#pageBack').onclick=()=>{
 go(['home','templates','new'].includes(previousView)?previousView:'home');
};

window.addEventListener('hashchange',()=>show(location.hash.slice(1)||'home'));
function encodePaper(d){
 const bytes=new TextEncoder().encode(JSON.stringify(d));
 let bin='';for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function decodePaper(token){
 const b64=token.replace(/-/g,'+').replace(/_/g,'/');
 const bin=atob(b64);const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
 return JSON.parse(new TextDecoder().decode(bytes));
}
let PUB=null,PUB_INDEX=0,PUB_MODE='published',receivedLoad=0;
function renderReplicaPage(){
 if(!PUB)return;
 $('#pubpages').innerHTML=pageHTML(PUB,PUB.pages[PUB_INDEX],1,1);
 $('#pubPageCounter').textContent=`${PUB_INDEX+1} / ${PUB.pages.length}`;
 $('#pubPrev').disabled=PUB_INDEX===0;$('#pubNext').disabled=PUB_INDEX>=PUB.pages.length-1;
}
function renderPublished(token){
 PUB_MODE='published';
 $('#pubbar small').textContent='Print replica · Read only';
 try{
  PUB=cleanD(decodePaper(token),1);if(!PUB)throw new Error('Invalid edition');
  PUB_INDEX=0;$('#pubname').textContent=PUB.name+' · '+PUB.date;renderReplicaPage();
 }catch(e){
  PUB=null;
  $('#pubname').textContent='Newspaper link unavailable';
  $('#pubpages').innerHTML='<p style="padding:30px">This published newspaper link is invalid or incomplete.</p>';
 }
}
function renderReceivedPaper(id){
 PUB_MODE='received';
 const load=++receivedLoad;
 PUB=null;PUB_INDEX=0;
 $('#pubname').textContent='Loading received paper…';
 $('#pubbar small').textContent='Shared with your account · Read only';
 $('#pubpages').textContent='Loading…';
 apiRequest('/api/received/'+encodeURIComponent(id)).then(result=>{
  if(load!==receivedLoad||!String(location.hash).startsWith('#received='))return;
  PUB=cleanD(result.share.paper,1);
  if(!PUB)throw new Error('The shared paper data is invalid.');
  $('#pubname').textContent=result.share.title+' · From '+result.share.senderName+' ('+result.share.senderId+')';
  renderReplicaPage();
 }).catch(error=>{
  if(load!==receivedLoad)return;
  console.error('Could not load received paper',error);
  $('#pubname').textContent='Received paper unavailable';
  $('#pubpages').textContent=error.message;
  toast(error.message);
 });
}
$('#pubPrev').onclick=()=>{if(PUB&&PUB_INDEX>0){PUB_INDEX--;renderReplicaPage()}};
$('#pubNext').onclick=()=>{if(PUB&&PUB_INDEX<PUB.pages.length-1){PUB_INDEX++;renderReplicaPage()}};
$('#pubPrint').onclick=()=>{
 if(!PUB)return;
 $('#ps').textContent=`@page{size:${sizeFor(PUB).pg};margin:0}`;
 $('#pubpages').innerHTML=PUB.pages.map(p=>pageHTML(PUB,p,1)).join('');
 document.body.classList.add('replica-print');window.print();
};
async function shareDesign(d){
 const url=location.href.split('#')[0]+'#published='+encodePaper(d);
 try{
  if(navigator.share){await navigator.share({title:d.name+' Newspaper',text:'Read this newspaper edition',url});}
  else if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(url);toast('Public reading link copied');}
  else{window.prompt('Copy this newspaper link',url);}
 }catch(e){if(e.name!=='AbortError')toast('Could not share link');}
}
function shareToId(d){
 if(!ACCOUNT){
  pendingShare=d;toast('Log in or register before sharing a paper.');go('login');return;
 }
 ask('Recipient 8-digit Share ID','',async recipientId=>{
  if(!/^\d{8}$/.test(recipientId)){toast('Enter a valid 8-digit Share ID');return}
  try{
   await apiRequest('/api/shares',{method:'POST',body:{recipientId,paper:d}});
   toast('Paper shared with ID '+recipientId);
  }catch(error){
   console.error('Could not share paper',error);
   toast(error.message);
  }
 });
}
function sharePaperMenu(d){
 bs('Share newspaper',[
  ['🔗 Public reading link',()=>shareDesign(d)],
  ['👥 Share to ID',()=>shareToId(d)]
 ]);
}
$('#sharePaper').onclick=()=>{
 if(!D)return;
 save();
 sharePaperMenu(D);
};
$('#pubback').onclick=()=>{
 if(PUB_MODE==='received'){homeMode='received';go('home');return}
 if(D)go('editor');else go('home');
};
window.addEventListener('afterprint',()=>{
 if(document.body.classList.contains('replica-print')){document.body.classList.remove('replica-print');renderReplicaPage()}
});

/* HOME */
function home(){
 const received=homeMode==='received';
 const q=$('#q').value.trim().toLowerCase();
 const L=received
  ?receivedShares.filter(s=>!q||(s.title+' '+s.senderName+' '+s.senderId).toLowerCase().includes(q))
  :DB.designs.filter(d=>!q||(d.name+' '+d.tn).toLowerCase().includes(q)).sort((a,b)=>b.t-a.t);
 renderProfile();
 $('#homeTitle').textContent=received?'Received papers':'Recently Opened ↓';
 $('#receivedBtn').setAttribute('aria-pressed',String(received));
 $('#grid').className=DB.view;$('#vl').classList.toggle('on',DB.view==='list');$('#vg').classList.toggle('on',DB.view!=='list');
 $('#grid').innerHTML=received
  ?L.map(s=>`<div class="card received-card" data-received-id="${s.shareId}"><div class="ch"><span class="ic">📩</span><div class="ct2"><b>${esc(s.title)}</b><small>From ${esc(s.senderName)} · ID ${esc(s.senderId)} · ${new Date(s.createdAt).toLocaleDateString()}</small></div></div><div class="received-preview" aria-hidden="true">📰</div></div>`).join('')
  :L.map(d=>`<div class="card" data-id="${d.id}"><div class="ch"><span class="ic">📰</span><div class="ct2"><b>${esc(d.name)}</b><small>${esc(d.tn||'')} · ${d.pages.length} pages</small></div><button class="mn" data-m>⋮</button></div><div class="tn crop"></div></div>`).join('');
 if(received)$('#empty').textContent=L.length?'':'No papers have been shared with you yet.';
 else $('#empty').innerHTML='No designs yet.<br>Press ＋ below to create a design or choose a template.';
 $('#empty').hidden=!!L.length;
 if(!received)$$('#grid .card').forEach((c,i)=>fillTn(c.querySelector('.tn'),L[i],L[i].pages[0]));
}
async function loadReceived(){
 homeMode='received';
 if(!ACCOUNT){toast('Register or log in to receive papers.');go('login');return}
 $('#homeTitle').textContent='Received papers';
 $('#receivedBtn').setAttribute('aria-pressed','true');
 $('#grid').innerHTML='';
 $('#empty').textContent='Loading received papers…';
 $('#empty').hidden=false;
 try{
  const result=await apiRequest('/api/received');
  if(!Array.isArray(result.shares))throw new Error('Sharing server returned an invalid received-paper list.');
  receivedShares=result.shares;
  home();
 }catch(error){
  console.error('Could not load received papers',error);
  $('#empty').textContent=error.message;
  $('#empty').hidden=false;
 }
}
$('#receivedBtn').onclick=()=>{
 if(homeMode==='received'){homeMode='designs';home();return}
 loadReceived();
};
$('#q').oninput=()=>{if(cv==='home')home()};
$('#q').onkeydown=e=>{if(e.key==='Enter'&&cv!=='home'){go('home');home()}};
const navDrawer=$('#navDrawer'),navBackdrop=$('#navBackdrop');
function closeNav(){
 navDrawer.hidden=true;navDrawer.setAttribute('aria-hidden','true');
 navBackdrop.hidden=true;$('#hmenu').setAttribute('aria-expanded','false');
}
$('#hmenu').setAttribute('aria-expanded','false');
$('#hmenu').onclick=()=>{
 navDrawer.hidden=false;navDrawer.setAttribute('aria-hidden','false');
 navBackdrop.hidden=false;$('#hmenu').setAttribute('aria-expanded','true');
 $('#navClose').focus();
};
$('#navClose').onclick=closeNav;
navBackdrop.onclick=closeNav;
navDrawer.querySelector('.nav-drawer-links').onclick=e=>{
 const item=e.target.closest('[data-nav]');
 if(!item)return;
 closeNav();
 if(item.dataset.nav==='home')go('home');
 else if(item.dataset.nav==='about')toast('Mandalam Studio helps you create and edit newspaper designs.');
 else if(item.dataset.nav==='logout')logout();
 else go(item.dataset.nav);
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!profileDropdown.hidden){closeProfileMenu();$('#profileEdit').focus()}
  else if(!navDrawer.hidden){closeNav();$('#hmenu').focus()}
 }
});
const profileDropdown=$('#profileDropdown');
function closeProfileMenu(){profileDropdown.hidden=true;$('#profileEdit').setAttribute('aria-expanded','false')}
$('#profileEdit').onclick=()=>{
 const open=profileDropdown.hidden;
 profileDropdown.hidden=!open;
 $('#profileEdit').setAttribute('aria-expanded',String(open));
};
$('#profileOption').onclick=()=>{closeProfileMenu();$('#profilef').click()};
async function copyText(text,message){
 if(navigator.clipboard&&navigator.clipboard.writeText){
  try{await navigator.clipboard.writeText(text);toast(message);return}
  catch(error){console.error('Could not copy text',error)}
 }
 window.prompt('Copy this ID',text);
}
function shareId(){
 if(!ACCOUNT){toast('Register or log in to get a Share ID.');go('register');return}
 const id=ACCOUNT.shareId;
 if(navigator.share){
  navigator.share({title:'My Mandalam Studio ID',text:`My Mandalam Studio ID: ${id}`})
   .catch(e=>{if(e.name!=='AbortError')toast('Could not share your ID')});
 }else copyText(id,'Share ID copied: '+id);
}
$('#shareIdOption').onclick=()=>{closeProfileMenu();shareId()};
$('#logoutOption').onclick=()=>{closeProfileMenu();logout()};
document.addEventListener('click',e=>{
 if(!$('#profileArea').contains(e.target))closeProfileMenu();
});
function renderAuth(route){
 const register=route==='register';
 $('#authTitle').textContent=register?'Create your account':'Log in';
 $('#authDescription').textContent=register?'Register to get a unique 8-digit Share ID.':'Log in with your 8-digit Share ID and password.';
 $('#authNameRow').hidden=!register;
 $('#authIdRow').hidden=register;
 $('#authConfirmRow').hidden=!register;
 $('#authName').required=register;
 $('#authId').required=!register;
 $('#authConfirm').required=register;
 $('#authPassword').autocomplete=register?'new-password':'current-password';
 $('#authSubmit').textContent=register?'Register':'Log in';
 $('#authSwitch').innerHTML=register?'Already registered? <button id="authSwitchButton" type="button">Log in</button>':'Need an account? <button id="authSwitchButton" type="button">Register</button>';
 $('#authForm').reset();
 $('#authForm').hidden=false;
 $('#authSuccess').hidden=true;
 $('#authSwitch').hidden=false;
 $('#authError').hidden=true;
}
$('#authSwitch').onclick=e=>{
 if(e.target.closest('#authSwitchButton'))go(location.hash.slice(1)==='register'?'login':'register');
};
$('#authBack').onclick=()=>{
 if(!ACCOUNT&&homeMode==='received')homeMode='designs';
 go('home');
};
function continueAfterAuth(){
 const target=pendingShare;pendingShare=null;
 const showReceived=homeMode==='received';
 go('home');
 setTimeout(()=>{
  if(target)shareToId(target);
  else if(showReceived)loadReceived();
 },0);
}
$('#authContinue').onclick=continueAfterAuth;
$('#copyRegisteredId').onclick=()=>copyText(ACCOUNT.shareId,'Share ID copied: '+ACCOUNT.shareId);
$('#authForm').onsubmit=async e=>{
 e.preventDefault();
 const register=location.hash.slice(1)==='register';
 const displayName=$('#authName').value.trim(),shareIdValue=$('#authId').value.trim();
 const password=$('#authPassword').value;
 if(register&&password!==$('#authConfirm').value){
  $('#authError').textContent='Passwords do not match.';
  $('#authError').hidden=false;return;
 }
 $('#authSubmit').disabled=true;$('#authError').hidden=true;
 try{
  const result=register
   ?await apiRequest('/api/register',{method:'POST',body:{displayName,password}})
   :await apiRequest('/api/login',{method:'POST',body:{shareId:shareIdValue,password}});
  ACCOUNT=result.user;renderProfile();
  if(register){
   $('#registeredShareId').textContent=ACCOUNT.shareId;
   $('#authSuccess').hidden=false;$('#authForm').hidden=true;$('#authSwitch').hidden=true;
  }else{
   toast('Logged in as '+ACCOUNT.displayName);
   continueAfterAuth();
  }
 }catch(error){
  console.error('Account request failed',error);
  $('#authError').textContent=error.message;
  $('#authError').hidden=false;
 }finally{
  $('#authSubmit').disabled=false;
 }
};
let HOST_USER=null;
const IS_EMBEDDED=window.parent&&window.parent!==window;
function openAiTool(){
 if(IS_EMBEDDED){
  window.parent.postMessage({type:'MANDALAM_OPEN_AI_TOOL'},'*');
  return;
 }
 go('new');
}
window.addEventListener('message',e=>{
 if(!e||!e.data||typeof e.data!=='object')return;
 if(e.data.type==='NEWSDESK_USER'){
  HOST_USER=e.data.user||null;
  renderProfile();
 }
});
async function logout(){
 if(IS_EMBEDDED&&!ACCOUNT){
  window.parent.postMessage({type:'MANDALAM_LOGOUT'},'*');
  return;
 }
 try{
  await apiRequest('/api/logout',{method:'POST',body:{}});
  ACCOUNT=null;receivedShares=[];homeMode='designs';renderProfile();
  if(IS_EMBEDDED){window.parent.postMessage({type:'MANDALAM_LOGOUT'},'*');return}
  go('home');toast('Logged out');
 }catch(error){
  if(IS_EMBEDDED){window.parent.postMessage({type:'MANDALAM_LOGOUT'},'*');return}
  console.error('Could not log out',error);toast(error.message);
 }
}
function renderProfile(){
 const photo=DB.profilePhoto;
 $('#profilePhoto').hidden=!photo;
 $('#profileDefault').hidden=!!photo;
 if(photo)$('#profilePhoto').src=photo;
 else $('#profilePhoto').removeAttribute('src');
 const loggedIn=!!ACCOUNT||!!HOST_USER;
 $('#profileIdentity').hidden=!loggedIn;
 if(ACCOUNT){
  $('#profileName').textContent=ACCOUNT.displayName;
  $('#profileId').textContent=ACCOUNT.shareId;
 }else if(HOST_USER){
  $('#profileName').textContent=HOST_USER.name||'Editor';
  $('#profileId').textContent=HOST_USER.role||'NewsDesk';
 }
 $('#logoutOption').hidden=!loggedIn;
 $('#navDrawer [data-nav="login"]').hidden=loggedIn;
 $('#navDrawer [data-nav="register"]').hidden=loggedIn;
 $('#navDrawer [data-nav="logout"]').hidden=!loggedIn;
}
$('#profilef').onchange=e=>{
 const file=e.target.files[0];
 if(!file)return;
 const reset=()=>{e.target.value=''};
 if(!file.type.startsWith('image/')){toast('Please choose an image file');reset();return}
 const reader=new FileReader();
 reader.onerror=()=>{toast('Could not read the profile photo');reset()};
 reader.onload=()=>{
  const image=new Image();
  image.onerror=()=>{toast('Could not load the profile photo');reset()};
  image.onload=()=>{
   const scale=Math.min(1,256/Math.max(image.width,image.height));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(image.width*scale));
   canvas.height=Math.max(1,Math.round(image.height*scale));
   const context=canvas.getContext('2d');
   if(!context){toast('Could not process the profile photo');reset();return}
   context.drawImage(image,0,0,canvas.width,canvas.height);
   DB.profilePhoto=canvas.toDataURL('image/jpeg',.82);
   persist();renderProfile();reset();
  };
  image.src=reader.result;
 };
 reader.readAsDataURL(file);
};
$('#vl').onclick=()=>{DB.view='list';persist();home()};$('#vg').onclick=()=>{DB.view='grid';persist();home()};
$('#grid').onclick=e=>{
 const c=e.target.closest('.card');if(!c)return;
 if(c.dataset.receivedId){go('received='+c.dataset.receivedId);return}
 const d=DB.designs.find(x=>x.id===c.dataset.id);if(!d)return;
 if(e.target.closest('[data-m]'))return bs(d.name,[
  ['↗ Share',()=>sharePaperMenu(d)],
  ['✏ Rename',()=>ask('Newspaper Name',d.name,v=>{if(v){d.name=v;persist();home()}})],
  ['📄 Duplicate',()=>{const c2=cleanD(JSON.parse(JSON.stringify(d)));c2.tn=d.tn;DB.designs.unshift(c2);persist();home()}],
  ['🗑 Move to Recycle Bin',()=>sure('Move this design to Recycle Bin?',()=>{DB.designs=DB.designs.filter(x=>x!==d);DB.trash.push(d);persist();home();toast('Moved to Recycle Bin')})]]);
 openD(d.id);
};
const openD=id=>{D=DB.designs.find(x=>x.id===id);D.t=Date.now();persist();hist=[JSON.stringify(D)];hi=0;selId=null;go('editor')};
$('#hfab').onclick=()=>{document.body.classList.toggle('fo');ovu()};
$('#o1').onclick=()=>{closeAll();openAiTool()};
$('#o2').onclick=()=>{closeAll();go('templates')};
function exp(d){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download=(d.name||'epaper')+'.json';a.click()}
$('#imp').onclick=()=>$('#impf').click();
$('#impf').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const j=JSON.parse(t),ds=(j.designs||[j]).map(x=>cleanD(x)).filter(Boolean);if(!ds.length)throw 0;DB.designs.unshift(...ds);persist();home();toast('ఇంపోర్ట్ అయ్యింది')}catch(x){toast('ఫైల్ చెల్లదు')}});e.target.value=''};
/* TEMPLATES */
function tpls(){
 const district=DB.td||'గుంటూరు';
 DB.td=district;
 persist();
 const T=tplsFor(district);
 $('#tlist').innerHTML=`<div class="tg">${T.map(t=>`<div class="tc" data-t="${esc(t.id)}"><div class="tn"></div><b>${esc(t.name)}</b><small>6 pages</small></div>`).join('')}</div>`;
 $$('#tlist .tc').forEach((c,i)=>fillTn(c.querySelector('.tn'),T[i].d,T[i].pages[0],1));
}
$('#tlist').onclick=e=>{
 const c=e.target.closest('.tc');if(!c)return;
 const t=TC[c.dataset.t];if(!t)return;
 const d=fromTpl(t);DB.designs.unshift(d);persist();openD(d.id);
};
/* EDITOR */
const pg=()=>D.pages.find(p=>p.id===D.cp)||D.pages[0];
const cur=()=>pg().arts.find(a=>a.id===selId);
const zoomV=()=>{const W=sizeFor(D).w,wrap=$('#wrap'),desktop=window.innerWidth>=900,target=desktop?Math.min(wrap.clientWidth-48,window.innerWidth*.8):Math.min(wrap.clientWidth-48,680);return D.z==='fit'?Math.max(.08,Math.min(desktop?1.5:1.2,target/W)):D.z};
const zset=()=>{
 const s=$('#stage .sheet'),stage=$('#stage');if(!s)return;
 const scale=zoomV(),size=sizeFor(D);
 s.style.zoom='1';s.style.transform=`scale(${scale})`;s.style.transformOrigin='top center';
 stage.style.height=`${size.h*scale}px`;
};
function save(){D.t=Date.now();persist();const j=JSON.stringify(D);if(j!==hist[hi]){hist=hist.slice(0,hi+1);hist.push(j);if(hist.length>40)hist.shift();hi=hist.length-1}}
function fitTitle(el){
 if(!el)return;
 if(!el.dataset.baseFont){el.dataset.baseFont=getComputedStyle(el).fontSize.replace('px','')}
 const base=+el.dataset.baseFont||38, text=(el.innerText||'').trim();
 // Preserve the template's font family, weight and colour; scale only when the pasted title is long.
 const scale=text.length>58?Math.max(.68,Math.sqrt(58/text.length)):1;
 el.style.fontSize=(base*scale)+'px';
 el.style.textAlign='center';
}
function checkReadMore(){
 if(!$('#stage'))return;
 $$('#stage .art').forEach(card=>{
  fitTitle(card.querySelector('[data-f="t"]'));
  const body=card.querySelector('.bd'),btn=card.querySelector('.read-more');
  if(!body||!btn)return;
  btn.hidden=body.scrollHeight<=body.clientHeight+3 && body.scrollWidth<=body.clientWidth+3;
 });
}
function edr(){
 const p=pg(),size=sizeFor(D);D.cp=p.id;$('#previewPageName').textContent=(p.name||('Page '+(D.pages.indexOf(p)+1))).toUpperCase();$('#ps').textContent=`@page{size:${size.pg};margin:0}`;
 $('#paperSize').textContent=size.short;$('#paperSize').setAttribute('aria-label','Paper size: '+size.n);
 $('#etitle').textContent=D.name;$('#stage').innerHTML=pageHTML(D,p,0,zoomV());strip();updateGridPanel();sel(selId);
 $('#plus').hidden=false;
 requestAnimationFrame(()=>{zset();checkReadMore()});
}
const mut=()=>{save();edr()};
function strip(){
 $('#strip').innerHTML=D.pages.map((p,i)=>`<div class="pt${p.id===D.cp?' on':''}" data-p="${p.id}"><div class="tn"></div><span>${i+1}. ${esc(p.name)}</span></div>`).join('')+'<button class="pt add" id="sadd">＋</button>';
 $('#sadd').hidden=false;
 $$('#strip .tn').forEach((el,i)=>fillTn(el,D,D.pages[i],1));
 const on=$('#strip .on');if(on)on.scrollIntoView({inline:'nearest',block:'nearest'});
}
$('#strip').onclick=e=>{
 if(e.target.closest('#sadd')){pmode='new';return openP('page')}
 const p=e.target.closest('.pt');if(p&&p.dataset.p){D.cp=p.dataset.p;selId=null;edr()}
};
function sel(id){
 selId=id;$$('#stage .art').forEach(e=>e.classList.toggle('sel',e.dataset.id===id));
 const a=cur();$('#abar').classList.toggle('off',!a);
 $('#cropToggle').hidden=!a||!a.img;
 $('#cropControls').hidden=!a||!a.img||$('#cropControls').dataset.open!=='true';
 if(a){const c=pg().grid.columnCount;$('#aw').innerHTML=Array.from({length:c},(_,j)=>`<option value="${j+1}">↔ ${j+1}/${c}</option>`).join('');$('#aw').value=Math.min(a.columnSpan,c);$('#aw').hidden=false;$('#av').value=a.v;$('#av').hidden=false;$('#ar').hidden=!a.img;if(a.img){$('#cropZoom').value=Math.round((a.imgZoom||1)*100);$('#cropX').value=a.imgX??50;$('#cropY').value=a.imgY??50}}
 updateGridPanel();
}
const st=$('#stage');
let draggedArticleId=null;
st.addEventListener('dragstart',e=>{
 const handle=e.target.closest('[data-drag-handle]');
 if(!handle){e.preventDefault();return}
 draggedArticleId=handle.dataset.dragHandle;
 e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',draggedArticleId);
 handle.closest('.art').classList.add('dragging');
});
st.addEventListener('dragover',e=>{
 const target=e.target.closest('.art');
 if(!draggedArticleId||!target)return;
 e.preventDefault();e.dataTransfer.dropEffect='move';
});
st.addEventListener('drop',e=>{
 const target=e.target.closest('.art'),sourceId=draggedArticleId;
 if(!sourceId||!target||target.dataset.id===sourceId)return;
 e.preventDefault();
 const arts=pg().arts,from=arts.findIndex(a=>a.id===sourceId),to=arts.findIndex(a=>a.id===target.dataset.id);
 if(from<0||to<0)return;
 const rect=target.getBoundingClientRect();let insertAt=to+(e.clientY>rect.top+rect.height/2?1:0);
 const [article]=arts.splice(from,1);if(from<insertAt)insertAt--;
 arts.splice(insertAt,0,article);
 selId=sourceId;draggedArticleId=null;mut();
});
st.addEventListener('dragend',()=>{
 draggedArticleId=null;$$('#stage .art.dragging').forEach(el=>el.classList.remove('dragging'));
});
/* Full-story reader: the exact same story fields and image from the fixed template card. */
function openArticle(id){
 const a=D.pages.flatMap(p=>p.arts).find(x=>x.id===id);if(!a)return;
 $('#readerTitle').textContent=a.t||'Untitled story';
 $('#readerSubtitle').textContent=a.s||'';
 $('#readerBy').textContent=a.by||'Reporter details not provided';
 $('#readerPaper').textContent=(D.name||'')+' · '+(D.date||'');
 $('#readerBody').innerHTML=a.b||'<p>No additional story content yet.</p>';
 const wrap=$('#readerImageWrap');
 if(a.img){$('#readerImage').src=isrc(a.img);wrap.hidden=false}else{wrap.hidden=true;$('#readerImage').removeAttribute('src')}
 $('#articleModal').hidden=false;document.body.style.overflow='hidden';
 $('#readerClose').focus();
}
function closeArticle(){ $('#articleModal').hidden=true;document.body.style.overflow=''; }
$('#readerClose').onclick=closeArticle;
$('#articleModal').addEventListener('click',e=>{if(e.target.closest('[data-close-article]'))closeArticle()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#articleModal').hidden)closeArticle()});

st.addEventListener('focusin',e=>{const a=e.target.closest('.art');if(a&&a.dataset.id!==selId)sel(a.dataset.id);if(e.target.closest('[data-f]'))$('#fbar').classList.remove('off')});
st.addEventListener('keydown',e=>{const photo=e.target.closest('[data-photo-slot]');if(photo&&(e.key==='Enter'||e.key===' ')){e.preventDefault();sel(photo.dataset.photoSlot);$('#ai').click()}});
st.addEventListener('click',e=>{
 const photo=e.target.closest('[data-photo-slot]');if(photo){const id=photo.dataset.photoSlot;sel(id);$('#ai').click();return}
 const more=e.target.closest('[data-readmore]');
 if(more){e.preventDefault();e.stopPropagation();openArticle(more.dataset.readmore);return}
 const a=e.target.closest('.art');if(a&&a.dataset.id!==selId)sel(a.dataset.id)
});
function commitF(f){const a=D.pages.flatMap(p=>p.arts).find(x=>x.id===(f.closest('.art')||{dataset:{}}).dataset.id);if(!a)return;a[f.dataset.f]=f.innerText.trim()?f.innerHTML:'';save();setTimeout(checkReadMore,30)}
let tm;
st.addEventListener('input',e=>{const f=e.target.closest('[data-f]');if(f){if(f.dataset.f==='t')fitTitle(f);clearTimeout(tm);tm=setTimeout(()=>commitF(f),500)}});
st.addEventListener('focusout',e=>{const f=e.target.closest('[data-f]');if(f){clearTimeout(tm);commitF(f);setTimeout(()=>{if(!document.activeElement||!document.activeElement.isContentEditable)$('#fbar').classList.add('off');$('#pal').hidden=true},200)}});
document.addEventListener('pointerdown',e=>{if(cv==='editor'&&!e.target.closest('.art,#tk,#panel,#bs,#dlg,#top,#sbar'))sel(null)});
function storePastedImage(blob,articleId){
 const a=D.pages.flatMap(p=>p.arts).find(x=>x.id===articleId);if(!a||!blob)return;
 const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const scale=Math.min(1,2400/im.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);a.img=c.toDataURL('image/jpeg',.9);a.imgX=50;a.imgY=50;a.imgZoom=1;pend=a;save();edr();sel(articleId);toast('Image pasted into this news clip');};im.onerror=()=>toast('Could not read this image. Try another image.');im.src=r.result};r.readAsDataURL(blob);
}
document.addEventListener('paste',e=>{
 const art=e.target.closest?.('.art');
 const items=[...(e.clipboardData?.items||[])];
 const imageItem=items.find(x=>x.kind==='file'&&x.type.startsWith('image/'));
 if(imageItem&&art){e.preventDefault();e.stopPropagation();storePastedImage(imageItem.getAsFile(),art.dataset.id);return;}
 if(e.target.isContentEditable){e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));}
});
$('#tk').addEventListener('mousedown',e=>{if(!e.target.closest('select'))e.preventDefault()});
/* format bar */

const fx=(c,v)=>document.execCommand(c,false,v);
$('#fontFamily').onchange=e=>{st.focus();fx('fontName',e.target.value);const f=document.activeElement;if(f&&f.dataset&&f.dataset.f)commitF(f)};
$('#blockStyle').onchange=e=>{st.focus();fx('formatBlock',e.target.value)};
$('#rZoomIn').onclick=()=>{D.z=Math.min(1.5,+(zoomV()+.1).toFixed(2));zset()};
$('#rZoomOut').onclick=()=>{D.z=Math.max(.1,+(zoomV()-.1).toFixed(2));zset()};
$('#rFit').onclick=()=>{D.z='fit';zset()};
$('#publishRibbon').onclick=()=>$('#sharePaper').click();

let pm='',al=0;const AL=['justifyLeft','justifyCenter','justifyRight','justifyFull'],ALI=['⇤','↔','⇥','☰'];
const COL=['#000000','#c0392b','#1565c0','#2e7d32','#e65100','#6a1b9a','#ffffff','#ffeb3b','#80deea','#ffcc80'];
$('#pal').innerHTML=COL.map(c=>`<i data-col="${c}" style="background:${c}"></i>`).join('');
$('#fbar').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.c)fx(b.dataset.c);
 else if(b.dataset.p){pm=b.dataset.p;$('#pal').hidden=!$('#pal').hidden}
 else if(b.id==='fal'){al=(al+1)%4;fx(AL[al]);b.textContent=ALI[al]}
 else if(b.id==='fm'||b.id==='fp'){const a=cur();if(!a)return;a.k=Math.max(.5,Math.min(2.5,+((a.k||1)+(b.id==='fp'?.1:-.1)).toFixed(2)));const el=$('#stage .art[data-id="'+a.id+'"]');if(el)el.style.setProperty('--k',a.k);save()}
 const f=document.activeElement;if(f&&f.dataset&&f.dataset.f){clearTimeout(tm);commitF(f)}
};
$('#pal').onclick=e=>{const i=e.target.closest('i');if(!i)return;fx(pm,i.dataset.col);$('#pal').hidden=true;const f=document.activeElement;if(f&&f.dataset&&f.dataset.f)commitF(f)};
/* article bar */
$('#aw').onchange=e=>{const a=cur(),p=pg();if(!a)return;setArticlePlacement(a,Grid.normalizePlacement(a.startColumn,+e.target.value,p.grid.columnCount));mut()};
$('#av').onchange=e=>{cur().v=e.target.value;mut()};
$('#ai').onclick=()=>{const a=cur();if(a){pend=a;$('#imgf').click()}};
$('#ar').onclick=()=>{const a=cur();if(a){a.img='';mut()}};
$('#cropToggle').onclick=()=>{
 const open=$('#cropControls').hidden;
 $('#cropControls').dataset.open=String(open);$('#cropControls').hidden=!open;
};
let cropTimer;
$('#cropControls').oninput=e=>{
 const a=cur();if(!a||!a.img)return;
 a.imgZoom=+$('#cropZoom').value/100;a.imgX=+$('#cropX').value;a.imgY=+$('#cropY').value;
 const image=$('#stage .art[data-id="'+a.id+'"] .photo-frame img');
 if(image){image.style.objectPosition=a.imgX+'% '+a.imgY+'%';image.style.transform='scale('+a.imgZoom+')'}
 clearTimeout(cropTimer);cropTimer=setTimeout(save,350);
};
$('#cropControls').onchange=()=>{clearTimeout(cropTimer);save()};
$('#au').onclick=()=>mv(-1);$('#ad').onclick=()=>mv(1);
function mv(d){const p=pg(),i=p.arts.indexOf(cur()),j=i+d;if(i<0||j<0||j>=p.arts.length)return;[p.arts[i],p.arts[j]]=[p.arts[j],p.arts[i]];mut()}
$('#ax').onclick=()=>{const a=cur();if(a)sure('Delete this story?',()=>{const p=pg();p.arts=p.arts.filter(x=>x!==a);selId=null;mut()})};
$('#imgf').onchange=e=>{
 const f=e.target.files[0];if(!f||!pend)return;const r=new FileReader();
 r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,2400/im.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);pend.img=c.toDataURL('image/jpeg',.9);pend.imgX=50;pend.imgY=50;pend.imgZoom=1;e.target.value='';mut()};im.onerror=()=>toast('Could not load the image');im.src=r.result};
 r.readAsDataURL(f);
};
/* top bar */
$('#home').onclick=()=>go('home');
$('#etitle').onclick=()=>ask('Newspaper Name',D.name,v=>{if(v){D.name=v;mut()}});
function hgo(n){const j=hist[hi+n];if(!j)return toast(n<0?'ఇంకా వెనక్కి లేదు':'ఇంకా ముందుకు లేదు');hi+=n;const i=DB.designs.findIndex(x=>x.id===D.id);D=JSON.parse(j);DB.designs[i]=D;persist();selId=null;edr()}
$('#un').onclick=()=>hgo(-1);$('#re').onclick=()=>hgo(1);
$('#zm').onclick=()=>{D.z=Math.max(.15,+(zoomV()-.1).toFixed(2));zset()};
$('#zp').onclick=()=>{D.z=Math.min(1.5,+(zoomV()+.1).toFixed(2));zset()};
$('#zf').onclick=()=>{D.z='fit';zset()};
window.addEventListener('resize',()=>{if(cv==='editor'&&D&&D.z==='fit')zset()});
const choosePaperSize=()=>bs('Paper Size',[
 ...Object.keys(SZ).map(k=>[(k===D.size?'✓ ':'')+SZ[k].n,()=>{D.size=k;normalizeDocumentGrids();mut()}]),
 ['Custom size (width × height in mm)',()=>ask('Custom paper size in mm (width × height)',D.customSize?`${D.customSize.w} × ${D.customSize.h}`:'210 × 297',v=>{
  const m=v.match(/^\s*(\d+(?:\.\d+)?)\s*[x×,]\s*(\d+(?:\.\d+)?)\s*$/i);
  if(!m)return toast('Enter width × height in mm.');
  const w=+m[1],h=+m[2];
  if(w<100||w>1200||h<100||h>2000)return toast('Size range: 100–1200 mm wide and 100–2000 mm high.');
  D.size='custom';D.customSize={w,h};normalizeDocumentGrids();mut();
 })]
]);
$('#paperSize').onclick=choosePaperSize;
const printActions=[
 ['🖨 Print-quality PDF · 300 DPI',()=>{save();$('#ps').textContent=`@page{size:${sizeFor(D).pg};margin:0}`;window.print()}],
 ['🖨 All pages PDF · 300 DPI',()=>{save();$('#ps').textContent=`@page{size:${sizeFor(D).pg};margin:0}`;$('#pall').innerHTML=D.pages.map(p=>pageHTML(D,p,1)).join('');document.body.classList.add('pa');window.print()}],
 ['📰 Preview Print Replica ePaper',()=>go('published='+encodePaper(D))]
];
function openPrintMenu(){bs('Print & Export',printActions)}
$('#printMenu').onclick=openPrintMenu;
$('#mn').onclick=()=>bs('⋮ '+D.name,[
 ['✏ Newspaper Name మార్చు',()=>ask('Newspaper Name',D.name,v=>{if(v){D.name=v;mut()}})],
 ['📅 Change Date',()=>ask('తేదీ',D.date,v=>{D.date=v;mut()})],
 ['📐 Paper Size: '+sizeFor(D).n,choosePaperSize],
 ...printActions,
 ['⬇ బ్యాకప్ (JSON)',()=>exp(D)],
 ['🏠 హోమ్',()=>go('home')]]);
window.addEventListener('afterprint',()=>{document.body.classList.remove('pa');$('#pall').innerHTML=''});
/* + tool panel */
function openP(t){
 $('#lays').style.setProperty('--tc',pg().col);
 $('#lays').innerHTML=Object.keys(LY).map(k=>{const l=LY[k];return `<button class="ly" data-k="${k}"><div class="th" style="grid-template-columns:repeat(${l.c},1fr)"><u></u>${l.p.map(q=>`<i class="k${q[1]}" style="grid-column:span ${q[0]}"></i>`).join('')}</div><span>${l.n}</span></button>`}).join('');
 $('#pgn').value=pg().name;$('#pgc').value=pg().col;
 $('#masterMasthead').value=D.master.masthead;$('#masterEdition').value=D.master.edition;$('#masterFooter').value=D.master.footer;
 renderUserLayouts();
 $$('.seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===pmode));
 tab(t||'page');$('#panel').hidden=false;ovu();
}
function renderUserLayouts(){
 $('#userLayouts').innerHTML=DB.pageTemplates.map(t=>{
  const l=LY[t.tpl];return `<div class="saved-layout"><button type="button" class="saved-layout-use" data-user-layout="${esc(t.id)}">${esc(t.name)} · ${l.n}</button><button type="button" data-delete-layout="${esc(t.id)}" aria-label="Delete ${esc(t.name)}">×</button></div>`;
 }).join('');
}
const gridInputIds={gutterWidth:'gridGutter',marginTop:'gridMarginTop',marginBottom:'gridMarginBottom',marginLeft:'gridMarginLeft',marginRight:'gridMarginRight'};
function clampFreeArticle(a,metrics){
 if(a.freeWidthMm===undefined)return;
 a.freeWidthMm=Grid.clamp(+a.freeWidthMm||.5,.5,metrics.contentWidthMm);
 a.freeXmm=Grid.clamp(+a.freeXmm||0,0,metrics.contentWidthMm-a.freeWidthMm);
}
function setArticlePlacement(a,placement){
 a.startColumn=placement.startColumn;a.columnSpan=placement.columnSpan;a.w=placement.columnSpan;
 delete a.freeXmm;delete a.freeWidthMm;
}
function updateGridPanel(){
 if(!D||!pg().grid)return;
 const p=pg(),grid=p.grid,metrics=gridMetrics(D,p),active=document.activeElement;
 $('#gridSummary').textContent=`${metrics.columnWidthMm.toFixed(2)} mm columns · ${metrics.contentWidthMm.toFixed(1)} mm content`;
 $('#gridColumnPicker').innerHTML=Array.from({length:8},(_,i)=>`<button type="button" data-column-count="${i+1}" aria-pressed="${grid.columnCount===i+1}">${i+1}</button>`).join('');
 Object.keys(gridInputIds).forEach(key=>{const input=$('#'+gridInputIds[key]);if(active!==input)input.value=grid[key]});
 $('#gridShowGrid').checked=grid.showGrid;$('#gridShowMargins').checked=grid.showMargins;$('#gridShowGutters').checked=grid.showGutters;$('#gridSnap').checked=grid.snapToGrid;
 const a=cur(),fieldset=$('#storyGridSettings'),start=$('#storyStartColumn'),span=$('#storyColumnSpan'),free=$('#freeStoryPosition');
 fieldset.hidden=!a;
 if(!a)return;
 if(active!==start)start.innerHTML=Array.from({length:grid.columnCount},(_,i)=>`<option value="${i+1}">Column ${i+1}</option>`).join('');
 if(active!==span)span.innerHTML=Array.from({length:grid.columnCount},(_,i)=>`<option value="${i+1}">${i+1} ${i?'columns':'column'}</option>`).join('');
 if(active!==start)start.value=a.startColumn;
 if(active!==span)span.value=a.columnSpan;
 $('#storySnap').checked=a.snapEnabled!==false;
 free.hidden=grid.snapToGrid&&a.snapEnabled!==false;
 const startMm=Grid.columnStartMm(a.startColumn,metrics),widthMm=Grid.spanWidthMm(a.columnSpan,metrics);
 if(active!==$('#storyFreeX'))$('#storyFreeX').value=(a.freeXmm??startMm).toFixed(1);
 if(active!==$('#storyFreeWidth'))$('#storyFreeWidth').value=(a.freeWidthMm??widthMm).toFixed(1);
}
function changeGridSettings(changes){
 const p=pg(),previous=p.grid,oldCount=previous.columnCount;
 p.grid=Grid.normalizeGridSettings({...previous,...changes},gridDimensions(D));
 if(p.grid.columnCount!==oldCount){
  p.arts.forEach(a=>{
   const span=Math.max(1,Math.round(a.columnSpan*p.grid.columnCount/oldCount));
   const start=Math.round((a.startColumn-1)*p.grid.columnCount/oldCount)+1;
   const placement=Grid.normalizePlacement(start,span,p.grid.columnCount);
   a.startColumn=placement.startColumn;a.columnSpan=placement.columnSpan;a.w=placement.columnSpan;
  });
 }
 const metrics=gridMetrics(D,p);p.arts.forEach(a=>clampFreeArticle(a,metrics));
 mut();
}
function normalizeDocumentGrids(){
 D.pages.forEach(p=>{
  p.grid=Grid.normalizeGridSettings(p.grid,gridDimensions(D));
  const metrics=gridMetrics(D,p);
  p.arts.forEach(a=>{
   const placement=Grid.normalizePlacement(a.startColumn,a.columnSpan,p.grid.columnCount);
   a.startColumn=placement.startColumn;a.columnSpan=placement.columnSpan;a.w=placement.columnSpan;
   clampFreeArticle(a,metrics);
  });
 });
}
function toggleGridSnapping(enabled){
 const p=pg(),metrics=gridMetrics(D,p);
 if(enabled){
  p.arts.forEach(a=>{
   if(a.snapEnabled===false||a.freeXmm===undefined)return;
   setArticlePlacement(a,Grid.snapPlacement(a.freeXmm,a.freeWidthMm,metrics));
  });
  p.grid.snapToGrid=true;
 }else{
  p.arts.forEach(a=>{
   if(a.snapEnabled===false||a.freeXmm!==undefined)return;
   a.freeXmm=Grid.columnStartMm(a.startColumn,metrics);a.freeWidthMm=Grid.spanWidthMm(a.columnSpan,metrics);
  });
  p.grid.snapToGrid=false;
 }
 mut();
}
function setStorySnapping(a,enabled){
 const p=pg(),metrics=gridMetrics(D,p);
 if(!enabled){
  if(a.freeXmm===undefined){a.freeXmm=Grid.columnStartMm(a.startColumn,metrics);a.freeWidthMm=Grid.spanWidthMm(a.columnSpan,metrics)}
  a.snapEnabled=false;
 }else{
  a.snapEnabled=true;
  if(p.grid.snapToGrid&&a.freeXmm!==undefined)setArticlePlacement(a,Grid.snapPlacement(a.freeXmm,a.freeWidthMm,metrics));
 }
 mut();
}
function setStoryPlacement(){
 const a=cur();if(!a)return;
 const p=pg(),placement=Grid.normalizePlacement(+$('#storyStartColumn').value,+$('#storyColumnSpan').value,p.grid.columnCount);
 setArticlePlacement(a,placement);a.snapEnabled=true;mut();
}
function tab(t){$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$$('.tp').forEach(e=>e.hidden=e.id!=='tp-'+t);if(t==='grid')updateGridPanel()}
$('#plus').onclick=()=>{pmode='new';openP('page')};
$('#pclose').onclick=closeAll;
$('.tabs').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};
$('.seg').onclick=e=>{const b=e.target.closest('button');if(!b)return;pmode=b.dataset.m;$$('.seg button').forEach(x=>x.classList.toggle('on',x===b))};
$('#lays').onclick=e=>{
 const b=e.target.closest('.ly');if(!b)return;const k=b.dataset.k;
 if(pmode==='new'){const p=mkpg(k,'Page '+(D.pages.length+1),pg().col);D.pages.push(p);D.cp=p.id}
 else{const p=pg();p.tpl=k;preset(p);seedArticleGrid(p)}
 selId=null;closeAll();mut();window.scrollTo(0,0);
};
$('#savePageTemplate').onclick=()=>ask('Reusable page template name',pg().name,v=>{
 if(!v)return;
 const p=pg();
 DB.pageTemplates.unshift({id:uid(),name:v.slice(0,60),tpl:p.tpl,col:p.col,grid:{...p.grid},arts:p.arts.map(a=>({w:a.w,startColumn:a.startColumn,columnSpan:a.columnSpan,snapEnabled:a.snapEnabled,...(a.freeXmm!==undefined?{freeXmm:a.freeXmm,freeWidthMm:a.freeWidthMm}:{}),v:a.v,k:a.k}))});
 DB.pageTemplates=DB.pageTemplates.slice(0,40);persist();openP('page');toast('Page template saved');
});
$('#userLayouts').onclick=e=>{
 const del=e.target.closest('[data-delete-layout]');
 if(del){DB.pageTemplates=DB.pageTemplates.filter(t=>t.id!==del.dataset.deleteLayout);persist();renderUserLayouts();return}
 const b=e.target.closest('[data-user-layout]');if(!b)return;
 const t=DB.pageTemplates.find(x=>x.id===b.dataset.userLayout);if(!t||!LY[t.tpl])return;
 const p=pg(),layout=LY[t.tpl],grid=Grid.normalizeGridSettings(t.grid||(pmode==='new'?DEFAULT_GRID():p.grid),gridDimensions(D)),placements=Grid.migrateLegacyPlacements(t.arts,layout.c,grid.columnCount),arts=t.arts.slice(0,60).map((a,i)=>{
  const base=pmode==='new'?mk():(p.arts[i]||mk());
  const placement=t.grid&&Number.isFinite(+a.startColumn)&&Number.isFinite(+a.columnSpan)?Grid.normalizePlacement(a.startColumn,a.columnSpan,grid.columnCount):placements[i];
  return{...base,w:placement.columnSpan,...placement,snapEnabled:a.snapEnabled!==false,...(Number.isFinite(+a.freeXmm)&&Number.isFinite(+a.freeWidthMm)?{freeXmm:+a.freeXmm,freeWidthMm:+a.freeWidthMm}:{}),v:/^[nlbdq]$/.test(a.v)?a.v:'n',k:Math.max(.5,Math.min(2.5,+a.k||1))};
 });
 if(pmode==='new'){const next={id:uid(),tpl:t.tpl,name:'Page '+(D.pages.length+1),col:t.col,grid,arts};D.pages.push(next);D.cp=next.id}
 else{p.tpl=t.tpl;p.col=t.col;p.grid=grid;p.arts=arts}
 selId=null;closeAll();mut();window.scrollTo(0,0);
};
$('#tp-art').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;const p=pg(),l=LY[p.tpl],a=mk();
 a.v=b.dataset.v;const legacySpan=a.v==='l'?l.c:Math.max(1,Math.round(l.c/3)),placement=Grid.normalizePlacement(1,Math.round(legacySpan*p.grid.columnCount/l.c),p.grid.columnCount);
 a.startColumn=placement.startColumn;a.columnSpan=placement.columnSpan;a.w=placement.columnSpan;a.snapEnabled=true;p.arts.push(a);selId=a.id;closeAll();mut();
 const el=$('#stage .art[data-id="'+a.id+'"]');if(el)el.scrollIntoView({block:'center'});
};
$('#gridColumnPicker').onclick=e=>{
 const button=e.target.closest('[data-column-count]');if(button)changeGridSettings({columnCount:+button.dataset.columnCount});
};
$('#tp-grid').oninput=e=>{
 const key=Object.keys(gridInputIds).find(field=>gridInputIds[field]===e.target.id);
 if(key){if(e.target.value==='')return;const value=Number(e.target.value);if(Number.isFinite(value)&&value>=0)changeGridSettings({[key]:value});return}
 if(e.target.id!=='storyFreeX'&&e.target.id!=='storyFreeWidth')return;
 const a=cur();if(!a)return;
 const metrics=gridMetrics(D,pg());
 if(a.freeXmm===undefined){a.freeXmm=Grid.columnStartMm(a.startColumn,metrics);a.freeWidthMm=Grid.spanWidthMm(a.columnSpan,metrics)}
 if(e.target.id==='storyFreeWidth')a.freeWidthMm=Grid.clamp(Number(e.target.value)||.5,.5,metrics.contentWidthMm);
 else a.freeXmm=Grid.clamp(Number(e.target.value)||0,0,metrics.contentWidthMm-a.freeWidthMm);
 clampFreeArticle(a,metrics);mut();
};
$('#tp-grid').onchange=e=>{
 if(e.target.id==='gridShowGrid')changeGridSettings({showGrid:e.target.checked});
 else if(e.target.id==='gridShowMargins')changeGridSettings({showMargins:e.target.checked});
 else if(e.target.id==='gridShowGutters')changeGridSettings({showGutters:e.target.checked});
 else if(e.target.id==='gridSnap')toggleGridSnapping(e.target.checked);
 else if(e.target.id==='storySnap'){const a=cur();if(a)setStorySnapping(a,e.target.checked)}
 else if(e.target.id==='storyStartColumn'||e.target.id==='storyColumnSpan')setStoryPlacement();
};
$('#tp-grid').addEventListener('focusout',e=>{
 if(Object.keys(gridInputIds).some(key=>gridInputIds[key]===e.target.id)||e.target.id==='storyFreeX'||e.target.id==='storyFreeWidth')setTimeout(updateGridPanel,0);
});
$('#pgn').oninput=e=>{const p=pg();p.name=e.target.value;const c=$('#stage .ct');if(c)c.textContent=p.name;strip();save()};
$('#pgc').oninput=e=>{const p=pg();p.col=e.target.value;const s=$('#stage .sheet');if(s)s.style.setProperty('--ac',p.col);strip();save()};
const updateMaster=()=>{D.master={masthead:$('#masterMasthead').value.trim(),edition:$('#masterEdition').value.trim(),footer:$('#masterFooter').value.trim()};mut()};
['#masterMasthead','#masterEdition','#masterFooter'].forEach(s=>$(s).onchange=updateMaster);
$('#pdel').onclick=()=>{if(D.pages.length<2)return toast('కనీసం ఒక Page ఉండాలి');sure('Delete this page?',()=>{const p=pg();D.pages=D.pages.filter(x=>x!==p);D.cp=D.pages[0].id;selId=null;mut()})};
/* top tabs + new design screen */
const tabs=a=>a==='templates'?'':`<div class="home-actions">
 <button class="home-action${a==='new'?' current':''}" type="button" data-g="new-ai" aria-label="Create a new newspaper design with AI Tool"${a==='new'?' aria-current="page"':''}>
  <span class="home-action-preview blank"><span aria-hidden="true">+</span></span>
  <span class="home-action-label">New Design</span><span class="home-action-subtitle">Open AI Newspaper Studio</span>
 </button>
 <button class="home-action${a==='templates'?' current':''}" data-g="templates" aria-label="Browse newspaper templates"${a==='templates'?' aria-current="page"':''}>
  <span class="home-action-preview templates"><span class="action-paper"><span class="action-paper-head">Mandalam</span><span class="action-paper-row"><i></i><i></i></span><span class="action-paper-row"><i></i><i></i></span><span class="action-paper-bottom"></span></span></span>
  <span class="home-action-label">Templates</span><span class="home-action-subtitle">Choose an existing layout</span>
 </button>
 </div>`;
document.addEventListener('click',e=>{const b=e.target.closest('.home-action[data-g]');if(!b)return;if(b.dataset.g==='new-ai'){openAiTool();return}go(b.dataset.g)});
$('#nb').onclick=()=>go('home');
async function startApp(){
 if(IS_EMBEDDED){
  window.parent.postMessage({type:'MANDALAM_READY'},'*');
  show(location.hash.slice(1)||'home');
  try{ACCOUNT=(await apiRequest('/api/me')).user;renderProfile()}catch{}
  return;
 }
 try{ACCOUNT=(await apiRequest('/api/me')).user}
 catch(error){console.error('Could not connect to the sharing server',error);toast(error.message)}
 show(location.hash.slice(1)||'home');
}
startApp();
