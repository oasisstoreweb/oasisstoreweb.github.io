(function(){
"use strict";
var CFG = window.OASIS_CONFIG || {};
var PAGE = document.body.getAttribute('data-page') || 'tienda';
var FBC = CFG.firebase || {};
var CLD = CFG.cloudinary || {};
var DEMO = !(FBC.apiKey && FBC.projectId);
var FS = null, AUTH = null;
try{
  if(!DEMO && window.firebase){
    if(!firebase.apps.length) firebase.initializeApp(FBC);
    FS = firebase.firestore ? firebase.firestore() : null;
    AUTH = firebase.auth ? firebase.auth() : null;
  }
}catch(e){ FS = null; AUTH = null; }
var CACHED = store(DEMO ? 'oasis-demo-store' : 'oasis-cache');
var S = normalize(JSON.parse(JSON.stringify(CACHED || window.OASIS_EJEMPLO)));
var publishedJSON = JSON.stringify(S);
var caps = {canEdit:false,user:null};
var ui = {loading:!DEMO&&!CACHED,loadErr:false,recovery:false,cat:'all',sub:'',brand:'',q:'',sort:'featured',product:null,sel:null,cart:false,guide:null,admin:false,tab:'products',aCat:'all',aQ:'',editing:null,confirmDel:null,saving:false,sent:false,err:'',
  orders:[],ordersReady:false,ordersLocal:false,ordersErr:'',oFilter:'todos',oPaste:'',oParsed:null,oErr:'',oConfirm:null,period:'30'};
var SIZED=['caballeros','damas','ninos','medias','zapatos'];
var STATUSES=['pendiente','apartado','credito','pagado','entregado','cancelado'];
var ST_LABEL={pendiente:'Pendiente',apartado:'Apartado',credito:'A crédito',pagado:'Pagado',entregado:'Entregado',cancelado:'Cancelado'};
function stLabel(s){return ST_LABEL[s]||String(s||'')}

function normalize(d){
  d.settings=d.settings||{};var st=d.settings;
  st.zones=st.zones||[];st.payments=st.payments||[];st.coupons=st.coupons||[];st.reviews=st.reviews||[];
  st.banner=st.banner||{on:false,text:''};st.layaway=st.layaway||{on:true,pct:30};
  d.categories=d.categories||[];d.products=d.products||[];
  d.categories.forEach(function(c){c.subs=c.subs||[]});
  d.products.forEach(function(p){
    if(!p.imgs)p.imgs=p.img?[p.img]:[];delete p.img;
    p.look=p.look||[];p.sizes=p.sizes||[];p.colors=p.colors||[];p.qty=p.qty||{};if(p.track===undefined)p.track=Object.keys(p.qty).length>0;delete p.soldSizes;
  });
  return d;
}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
var cart = store('oasis-cart') || [];
var favs = store('oasis-favs') || [];
var buyer = Object.assign({name:'',phone:'',mode:'pickup',zone:'',address:'',pay:'',notes:'',coupon:'',layaway:false,code:''},store('oasis-buyer')||{});
var couponDraft = buyer.coupon||'';

var ICONS = {
  caballeros:'<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c-.6 1.6-2.1 2.6-4 2.6S8.6 4.6 8 3z"/>',
  damas:'<path d="M9.5 2h5l-1 4.5L18 21H6l4.5-14.5z"/><path d="M10.5 6.5h3"/>',
  zapatos:'<path d="M3 15.5c0-3 1-7.5 1-7.5h4c1 2 3 3.2 5.2 3.2 3 0 6 1 6.8 3.3v3H3z"/><path d="M3 17.5h18"/>',
  accesorios:'<circle cx="12" cy="12" r="5"/><path d="M12 10v2l1.5 1"/><path d="m9 7.5 1-4.5h4l1 4.5M9 16.5l1 4.5h4l1-4.5"/>',
  perfumes:'<path d="M9.5 3h5v3h-5z"/><path d="M7 10a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/><path d="M11 6v2M13 6v2M10 14h4"/>',
  medias:'<path d="M9 2h6v10l3.2 3.2a3 3 0 0 1-4.2 4.3L9 14.5z"/><path d="M9 6h6"/>',
  gorras:'<path d="M3.5 15c0-5 3.8-8 8.5-8s8 3 8 7v1z"/><path d="M20 15l1.5 2H12M12 7V5.5"/>',
  collares:'<path d="M5 3.5c0 6 3 10.5 7 10.5s7-4.5 7-10.5"/><path d="M12 14l-2 2.5 2 3 2-3z"/>',
  ninos:'<circle cx="12" cy="13.5" r="6"/><circle cx="7" cy="6.5" r="2"/><circle cx="17" cy="6.5" r="2"/><path d="M10 13h.01M14 13h.01M10.5 16c.8.6 2.2.6 3 0"/>',
  velas:'<path d="M8.5 10.5h7V21h-7z"/><path d="M12 10.5V8"/><path d="M12 3c1.6 1.5 1.6 3 0 4.2-1.6-1.2-1.6-2.7 0-4.2z"/>',
  carteras:'<path d="M4 9h16l-1.5 11.5h-13z"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>',
  lentes:'<circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 14h4M3 14l1.5-6M21 14l-1.5-6"/>',
  reloj:'<circle cx="12" cy="12" r="5.5"/><path d="M12 9.5V12l1.8 1.2M9 6.8 9.8 2h4.4l.8 4.8M9 17.2l.8 4.8h4.4l.8-4.8"/>',
  mochila:'<path d="M6 10a6 6 0 0 1 12 0v11H6z"/><path d="M9.5 4.5V3h5v1.5M9 21v-5h6v5M6 13h12"/>',
  regalo:'<path d="M4 10h16v4H4zM5.5 14h13v7h-13zM12 10v11"/><path d="M12 10c-1.5-3-5-4-5-1.5S10.5 10 12 10c1.5 0 5 1 5-1.5S13.5 7 12 10z"/>',
  bano:'<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V5.5A2.5 2.5 0 0 1 10.5 4M7 19l-1 2M17 19l1 2"/>',
  pantalon:'<path d="M7 3h10l1 18h-4.5L12 10l-1.5 11H6z"/><path d="M7 6.5h10"/>',
  deporte:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 3-1.5 4.5h-5L8 10.5zM12 3v4.5M21 10.5l-5 0M3 10.5h5M6.5 19.5l3-4.5M17.5 19.5l-3-4.5"/>',
  termo:'<path d="M5.5 4h10v2.5h-10z"/><path d="M6 6.5h9l-1.2 14.5H7.2z"/><path d="M14.8 9h2.7A1.5 1.5 0 0 1 19 10.5v4a1.5 1.5 0 0 1-1.5 1.5h-3.1M12 4V1.5"/>',
  taza:'<path d="M5 8h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c0 1.5 1 1.5 1 3M12 3.5c0 1.5 1 1.5 1 3"/>',
  maquillaje:'<path d="M9 10h6v11H9z"/><path d="M10 10V6l4-3v7M9 14h6"/>',
  anillo:'<circle cx="12" cy="15" r="6"/><path d="M9.5 9.5 8 6l2-3h4l2 3-1.5 3.5M8 6h8"/>',
  llavero:'<circle cx="8" cy="8" r="4.5"/><path d="M11.2 11.2 20 20M16 16l2.5-2.5M18.5 18.5 21 16"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  all:'<path d="M3 20c3-6 6-8 9-8s6 2 9 8"/><path d="M7 20c0-4 1.5-9 1.5-9M8.5 11c-2-.5-3.5.5-4.5 2M8.5 11c1.5-1.5 3.5-1.5 5 0M8.5 11c0-2 1-3.5 3-4"/><circle cx="18" cy="6" r="2.5"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  bag:'<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  up:'<path d="m6 15 6-6 6 6"/>', down:'<path d="m6 9 6 6 6-6"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1.1"/>',
  wa:'<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  ruler:'<path d="M3 16 16 3l5 5L8 21z"/><path d="m7 12 2 2M10 9l2 2M13 6l2 2"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'
};
function ico(n){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[n]||ICONS.star)+'</svg>'}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function num(n){if(typeof n==='string')n=n.replace(',','.');n=parseFloat(n);return isFinite(n)?n:0}
function usd(n){return '$'+num(n).toFixed(2)}
function bsVal(n){var r=num(S.settings.rate);return r>0?'Bs '+(num(n)*r).toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2}):''}
function showBs(){return S.settings.showBs && num(S.settings.rate)>0}
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function shortDate(iso){if(!iso)return '';var p=String(iso).split('-');return p[2]+'/'+p[1]}
function slugId(nm,list){var base=String(nm).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'x',id=base,n=2;while(list.some(function(c){return c.id===id}))id=base+'-'+(n++);return id}
function sizeKey(id){var c=catById(id);return c.sizes||id}
function subName(p){var c=catById(p.cat),x=(c.subs||[]).filter(function(s){return s.id===p.sub})[0];return x?x.name:''}
function catById(id){for(var i=0;i<S.categories.length;i++)if(S.categories[i].id===id)return S.categories[i];return {id:id,name:id,icon:'star'}}
function prodById(id){for(var i=0;i<S.products.length;i++)if(S.products[i].id===id)return S.products[i];return null}
function full(p){return (p.brand?p.brand+' ':'')+p.name}
function uid(){return Math.random().toString(36).slice(2,9)}
function list(s){return String(s||'').split(',').map(function(x){return x.trim()}).filter(Boolean)}
function digits(s){return String(s||'').replace(/\D/g,'')}
function waLink(text){return 'https://wa.me/'+digits(S.settings.whatsapp)+'?text='+encodeURIComponent(text)}
function hasWa(){return digits(S.settings.whatsapp).length>=8}
function isOffer(p){return num(p.old)>num(p.price)}
function avail(p,s){if(p.stock===false)return 0;if(!p.track)return Infinity;if(p.sizes.length){if(!s)return Infinity;return Math.max(0,parseInt(p.qty[s])||0)}return Math.max(0,parseInt(p.qty._)||0)}
function sizeSold(p,s){return avail(p,s)<=0}
function totalQty(p){if(!p.track)return Infinity;if(p.sizes.length)return p.sizes.reduce(function(a,s){return a+avail(p,s)},0);return avail(p,'')}
function canSell(p){if(p.stock===false)return false;if(p.sizes.length)return p.sizes.some(function(s){return !sizeSold(p,s)});return avail(p,'')>0}
function isLow(p){return canSell(p)&&(!!p.low||(p.track&&totalQty(p)<=2))}
function stockText(p){if(p.stock===false)return 'Pausado';if(!p.track)return 'Sin contar inventario';if(!p.sizes.length)return 'Quedan '+avail(p,'');var z=p.sizes.filter(function(s){return sizeSold(p,s)});return 'Quedan '+totalQty(p)+(z.length?' · Agotadas: '+z.join(', '):'')}
function thumbHTML(p,cap){
  if(p.imgs[0]) return '<img src="'+esc(imgUrl(p.imgs[0],600))+'" alt="'+esc(full(p))+'" loading="lazy">';
  return '<div class="ph">'+ico(catById(p.cat).icon)+'</div>'+(cap?'<div class="ph-cap">Foto próximamente</div>':'');
}
function miniHTML(p){return p.imgs[0]?'<img src="'+esc(imgUrl(p.imgs[0],200))+'" alt="" loading="lazy">':ico(catById(p.cat).icon)}
function stars(n){n=Math.max(1,Math.min(5,parseInt(n)||5));return '★★★★★'.slice(0,n)+'<span style="opacity:.3">'+'★★★★★'.slice(0,5-n)+'</span>'}
function toast(msg){var t=document.getElementById('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(function(){t.hidden=true},3000)}
function cap1(s){return s.charAt(0).toUpperCase()+s.slice(1)}

/* ---------- Base de datos (Firebase o modo demostración) ---------- */
function offline(){return Promise.reject({code:'offline',message:'Sin conexión con la base de datos'})}
function clone(o){return JSON.parse(JSON.stringify(o))}
function demoOrders(){return store('oasis-demo-orders')||[]}
var API={
  loadStore:function(){
    if(DEMO)return Promise.resolve(store('oasis-demo-store'));if(!FS)return offline();
    return FS.collection('tienda').doc('datos').get().then(function(d){if(!d.exists)return null;var x=d.data();return x&&x.json?JSON.parse(x.json):null})},
  saveStore:function(data){
    if(DEMO){store('oasis-demo-store',data);return Promise.resolve()}if(!FS)return offline();
    return FS.collection('tienda').doc('datos').set({json:JSON.stringify(data),updatedAt:Date.now()})},
  addOrder:function(o){
    var c=clone(o);delete c.id;
    if(DEMO){var a=demoOrders();c.id=o.id;a.push(c);store('oasis-demo-orders',a);return Promise.resolve()}if(!FS)return offline();
    return FS.collection('pedidos').doc(o.id).set(c)},
  saveOrder:function(o){
    var c=clone(o);delete c.id;
    if(DEMO){var a=demoOrders().filter(function(x){return x.id!==o.id});c.id=o.id;a.push(c);store('oasis-demo-orders',a);return Promise.resolve()}if(!FS)return offline();
    return FS.collection('pedidos').doc(o.id).set(c)},
  deleteOrder:function(id){
    if(DEMO){store('oasis-demo-orders',demoOrders().filter(function(x){return x.id!==id}));return Promise.resolve()}if(!FS)return offline();
    return FS.collection('pedidos').doc(id).delete()},
  /* Escucha los pedidos en tiempo real: los últimos 300 + todos los que tienen saldo pendiente */
  watchOrders:function(cb,onErr){
    if(DEMO){var last='';var tick=function(){var raw=JSON.stringify(demoOrders());if(raw!==last){last=raw;cb(JSON.parse(raw))}};tick();var t=setInterval(tick,2500);return function(){clearInterval(t)}}
    if(!FS){onErr({code:'offline'});return function(){}}
    var recent={},debts={},ready=0;
    function emit(){var m={};Object.keys(recent).forEach(function(k){m[k]=recent[k]});Object.keys(debts).forEach(function(k){m[k]=debts[k]});cb(Object.keys(m).map(function(k){return m[k]}))}
    function toMap(snap){var m={};snap.docs.forEach(function(d){var x=d.data();x.id=d.id;m[d.id]=x});return m}
    var u1=FS.collection('pedidos').orderBy('date','desc').limit(300).onSnapshot(function(sn){recent=toMap(sn);emit()},onErr);
    var u2=FS.collection('pedidos').where('status','in',['credito','apartado']).onSnapshot(function(sn){debts=toMap(sn);emit()},onErr);
    return function(){u1();u2()}},
  uploadImage:function(blob){
    if(CLD.cloudName&&CLD.uploadPreset){
      var fd=new FormData();fd.append('file',blob,'foto.webp');fd.append('upload_preset',CLD.uploadPreset);fd.append('folder','oasis-store');
      return fetch('https://api.cloudinary.com/v1_1/'+encodeURIComponent(CLD.cloudName)+'/image/upload',{method:'POST',body:fd})
        .then(function(r){return r.json().then(function(j){if(!r.ok||!j.secure_url)throw {code:'upload',message:(j.error&&j.error.message)||'Error al subir'};return j.secure_url})})}
    if(DEMO)return new Promise(function(res,rej){var fr=new FileReader();fr.onload=function(){res(fr.result)};fr.onerror=rej;fr.readAsDataURL(blob)});
    return Promise.reject({code:'no-cloudinary',message:'Falta configurar Cloudinary en js/config.js'})}
};
/* Fotos de Cloudinary: se piden en el tamaño justo para que carguen rápido */
function imgUrl(src,w){if(!src)return src;return /res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(src)?src.replace('/image/upload/','/image/upload/f_auto,q_auto,c_limit,w_'+w+'/'):src}
function applyStore(data){if(!data)return false;S=normalize(clone(data));publishedJSON=JSON.stringify(S);if(!DEMO)store('oasis-cache',data);return true}
function sameAsLoaded(data){return JSON.stringify(normalize(clone(data)))===publishedJSON}
function typingIn(sel){var a=document.activeElement;return !!(a&&a.closest&&a.closest(sel)&&(a.tagName==='TEXTAREA'||a.tagName==='SELECT'||(a.tagName==='INPUT'&&a.type!=='checkbox'&&a.type!=='file')))}
function vePhone(p){var d=digits(p);if(d.length===11&&d[0]==='0')d='58'+d.slice(1);else if(d.length===10)d='58'+d;return d}

/* ---------- Estructura ---------- */
function shell(){
  var st=S.settings;
  document.getElementById('app').innerHTML =
  '<div id="season"></div>'+
  '<header class="top"><div class="wrap">'+
    '<a class="brand" href="#inicio"><span class="logo-img" role="img" aria-label="Logo Oasis Store"></span><span><b>OASIS STORE</b><small>'+esc(st.city)+'</small></span></a>'+
    '<button class="icon-btn" data-act="focus-search" aria-label="Buscar">'+ico('search')+'</button>'+
    '<button class="icon-btn bag-btn" data-act="open-cart" aria-label="Abrir bolsa">'+ico('bag')+'<span class="lbl">Mi bolsa</span><span class="bag-count" id="bagCount">0</span></button>'+
  '</div></header>'+
  '<section class="hero" id="inicio"><canvas id="dunes" aria-hidden="true"></canvas><div class="wrap">'+
    '<div class="hero-copy"><div class="eyebrow">Nike · Adidas · Tommy · y más</div>'+
    '<h1>Las marcas que te <em>gustan</em>, en '+esc(st.city)+'</h1>'+
    '<p>Zapatos, ropa deportiva, perfumes y más. Arma tu pedido y envíalo directo a nuestro WhatsApp.</p>'+
    '<div class="cta-row"><a class="btn btn-gold" href="#catalogo">Ver colecciones</a><button class="btn btn-ghost" data-act="guide">'+ico('ruler')+'Guía de tallas</button></div></div>'+
    '<div class="medallion" aria-hidden="true"><span class="logo-img"></span></div>'+
  '</div></section>'+
  '<section class="caravan"><div class="wrap"><div class="sec-head"><h2>La caravana</h2><span class="sub">Elige una colección</span></div><div class="cats" id="cats" role="toolbar" aria-label="Categorías"></div></div></section>'+
  '<section class="rails" id="railsSec"><div class="wrap" id="rails"></div></section>'+
  '<section class="catalog" id="catalogo"><div class="wrap">'+
    '<div class="sec-head"><h2 id="catTitle">Todo el catálogo</h2></div>'+
    '<div class="tools"><label class="search">'+ico('search')+'<input id="q" type="search" placeholder="Buscar Nike, Air Force, perfume, gorra…" autocomplete="off" aria-label="Buscar productos"></label>'+
    '<select class="select" id="sort" aria-label="Ordenar"><option value="featured">Destacados primero</option><option value="new">Novedades primero</option><option value="low">Precio: menor a mayor</option><option value="high">Precio: mayor a menor</option><option value="offer">Solo ofertas</option><option value="fav">Mis favoritos</option></select></div>'+
    '<div class="subs" id="subs" role="toolbar" aria-label="Secciones" hidden></div><div class="brands" id="brands" role="toolbar" aria-label="Marcas"></div><div id="metaLine"></div><div class="grid" id="grid"></div>'+
  '</div></section>'+
  '<section class="reviews" id="reviewsSec" hidden><div class="wrap"><div class="sec-head"><h2>Clientes del oasis</h2><span class="sub">Lo que dicen quienes ya compraron</span></div><div class="rv-grid" id="reviews"></div></div></section>'+
  '<section class="how"><div class="wrap">'+
    '<div class="step"><div class="n">I</div><div><h3>ELIGE</h3><p>Toca un producto, escoge talla, color y cantidad. Si tienes dudas de talla, abre la guía.</p></div></div>'+
    '<div class="step"><div class="n">II</div><div><h3>REVISA TU NOTA</h3><p>Tu bolsa arma la nota de pedido con el total en $ y en Bs. Si tienes cupón, aplícalo ahí.</p></div></div>'+
    '<div class="step"><div class="n">III</div><div><h3>ENVÍA POR WHATSAPP</h3><p>Se abre el chat con la tienda con todo listo. Ahí acuerdas pago, apartado y entrega.</p></div></div>'+
  '</div></section>'+
  '<footer><div class="wrap" id="foot"></div></footer>'+
  '<a class="fab" id="fab" target="_blank" rel="noopener" aria-label="Escribir a la tienda por WhatsApp" hidden>'+ico('wa')+'</a>'+
  '<div id="layer"></div><div id="guideLayer"></div><div id="adminLayer"></div><div class="toast" id="toast" role="status" hidden></div>';
}
function renderAll(){renderSeason();renderCats();renderRails();renderGrid();renderReviews();renderFoot();renderBadge()}
function renderSeason(){
  var b=S.settings.banner;document.getElementById('season').innerHTML=b&&b.on&&b.text?'<div class="season"><div class="wrap">'+esc(b.text)+'</div></div>':'';
}
function renderFoot(){
  var st=S.settings, parts=[];
  if(st.address)parts.push(esc(st.address));
  if(st.hours)parts.push(esc(st.hours));
  var igName=String(st.instagram||'').replace('@','').trim();
  var ig=igName?'<a href="https://instagram.com/'+esc(igName)+'" target="_blank" rel="noopener" style="color:var(--gold)">@'+esc(igName)+'</a>':'';
  var wa=hasWa()?'WhatsApp: <span style="user-select:all">+'+esc(digits(st.whatsapp))+'</span>':'';
  document.getElementById('foot').innerHTML='<div class="foot-brand"><span class="logo-img" role="img" aria-label="Oasis Store"></span><div><b>OASIS STORE</b>'+esc(st.city)+'</div></div>'+
  '<div>'+[parts.join(' · '),[ig,wa].filter(Boolean).join(' · ')].filter(Boolean).join('<br>')+'</div>';
  var fab=document.getElementById('fab');fab.hidden=!hasWa();if(hasWa())fab.href=waLink('Hola Oasis Store, tengo una pregunta.');
}
function renderCats(){
  var h='<button class="cat" data-act="cat" data-id="all" aria-pressed="'+(ui.cat==='all')+'"><span class="ring">'+ico('all')+'</span><span>Todo</span></button>';
  S.categories.forEach(function(c){ if(c.hidden)return;
    h+='<button class="cat" data-act="cat" data-id="'+c.id+'" aria-pressed="'+(ui.cat===c.id)+'"><span class="ring">'+ico(c.icon)+'</span><span>'+esc(c.name)+'</span></button>';});
  document.getElementById('cats').innerHTML=h;
}
function shown(p){if(p.hidden)return false;return !catById(p.cat).hidden}
function cardHTML(p){
  var fav=favs.indexOf(p.id)>=0,sold=!canSell(p);
  return '<article class="card"><div class="thumb" data-act="product" data-id="'+p.id+'">'+thumbHTML(p,true)+(p.tag?'<span class="tag">'+esc(p.tag)+'</span>':'')+
  (isLow(p)?'<span class="low">Últimas unidades</span>':'')+(p.imgs.length>1?'<span class="pics">'+p.imgs.length+' fotos</span>':'')+(sold?'<div class="out">AGOTADO</div>':'')+
  '<button class="fav" data-act="fav" data-id="'+p.id+'" aria-pressed="'+fav+'" aria-label="Guardar en favoritos">'+ico('heart')+'</button></div>'+
  '<button class="card-body" data-act="product" data-id="'+p.id+'">'+
  '<span class="card-cat">'+esc(p.brand||catById(p.cat).name)+'</span><span class="card-name">'+esc(p.name)+'</span>'+
  '<span class="price"><b>'+usd(p.price)+'</b>'+(isOffer(p)?'<s>'+usd(p.old)+'</s>':'')+(showBs()?'<small>'+bsVal(p.price)+'</small>':'')+'</span></button></article>';
}
function renderRails(){
  var sec=document.getElementById('railsSec'),el=document.getElementById('rails');
  if(ui.loading){sec.hidden=true;return}
  if(ui.cat!=='all'||ui.sub||ui.q||ui.brand||ui.sort!=='featured'){sec.hidden=true;return}
  var vis=S.products.filter(shown);
  var news=vis.filter(function(p){return p.isNew}).slice(0,12),offers=vis.filter(isOffer).slice(0,12);
  var h='';
  if(news.length)h+='<div><div class="sec-head"><h2>Novedades</h2><span class="sub">Lo último que llegó al oasis</span></div><div class="rail">'+news.map(cardHTML).join('')+'</div></div>';
  if(offers.length)h+='<div><div class="sec-head"><h2>Ofertas</h2><span class="sub">Precios rebajados por tiempo limitado</span></div><div class="rail">'+offers.map(cardHTML).join('')+'</div></div>';
  el.innerHTML=h;sec.hidden=!h;
}
function visibleProducts(){
  var q=ui.q.toLowerCase().trim();
  var arr=S.products.filter(function(p){
    if(!shown(p))return false;
    if(ui.cat!=='all'&&p.cat!==ui.cat)return false;
    if(ui.sub&&p.sub!==ui.sub)return false;
    if(ui.brand&&p.brand!==ui.brand)return false;
    if(ui.sort==='fav'&&favs.indexOf(p.id)<0)return false;
    if(ui.sort==='offer'&&!isOffer(p))return false;
    if(q&&(full(p)+' '+catById(p.cat).name+' '+subName(p)+' '+(p.desc||'')+' '+p.colors.join(' ')).toLowerCase().indexOf(q)<0)return false;
    return true;});
  function pull(f){arr=arr.filter(f).concat(arr.filter(function(p){return !f(p)}))}
  if(ui.sort==='low')arr.sort(function(a,b){return num(a.price)-num(b.price)});
  else if(ui.sort==='high')arr.sort(function(a,b){return num(b.price)-num(a.price)});
  else if(ui.sort==='new')pull(function(p){return p.isNew});
  else if(ui.sort==='featured')pull(function(p){return p.featured});
  pull(canSell);
  return arr;
}
function renderSubs(){
  var el=document.getElementById('subs');if(!el)return;
  var c=ui.cat==='all'?null:catById(ui.cat),subs=c?(c.subs||[]).filter(function(s){return S.products.some(function(p){return p.cat===c.id&&p.sub===s.id&&shown(p)})}):[];
  if(ui.sub&&!subs.some(function(s){return s.id===ui.sub}))ui.sub='';
  el.hidden=!subs.length;if(!subs.length){el.innerHTML='';return}
  el.innerHTML='<button class="sub-chip" data-act="sub" data-v="" aria-pressed="'+(!ui.sub)+'">Todo '+esc(c.name)+'</button>'+subs.map(function(s){return '<button class="sub-chip" data-act="sub" data-v="'+s.id+'" aria-pressed="'+(ui.sub===s.id)+'">'+esc(s.name)+'</button>'}).join('');
}
function renderBrands(){
  var seen={},arr=[];S.products.forEach(function(p){if(!shown(p)||!p.brand||seen[p.brand])return;if(ui.cat!=='all'&&p.cat!==ui.cat)return;if(ui.sub&&p.sub!==ui.sub)return;seen[p.brand]=1;arr.push(p.brand)});
  arr.sort();if(ui.brand&&!seen[ui.brand])ui.brand='';
  var el=document.getElementById('brands');el.hidden=arr.length<2;
  el.innerHTML='<button class="chip" data-act="brand" data-v="" aria-pressed="'+(!ui.brand)+'">Todas las marcas</button>'+arr.map(function(b){return '<button class="chip" data-act="brand" data-v="'+esc(b)+'" aria-pressed="'+(ui.brand===b)+'">'+esc(b)+'</button>'}).join('');
}
function renderGrid(){
  if(ui.loading){document.getElementById('grid').innerHTML='<div class="empty">'+(ui.loadErr?'No pudimos cargar el catálogo. Revisa tu conexión y recarga la página.':'Cargando el catálogo…')+'</div>';document.getElementById('metaLine').innerHTML='';document.getElementById('brands').hidden=true;return}
  renderSubs();renderBrands();
  var sn=ui.sub?(catById(ui.cat).subs||[]).filter(function(s){return s.id===ui.sub})[0]:null;
  document.getElementById('catTitle').textContent=ui.cat==='all'?'Todo el catálogo':catById(ui.cat).name+(sn?' · '+sn.name:'');
  var arr=visibleProducts(),st=S.settings;
  var meta='<div class="meta-line"><span>'+arr.length+' producto'+(arr.length===1?'':'s')+'</span>'+
   (showBs()?'<span>Precios en $ · Referencia en Bs a '+num(st.rate).toLocaleString('es-VE')+' Bs/$'+(st.rateDate?' (tasa del '+shortDate(st.rateDate)+')':'')+'</span>':'')+
   (SIZED.indexOf(sizeKey(ui.cat))>=0?'<button class="link-oasis" data-act="guide">'+ico('ruler')+'Guía de tallas</button>':'')+'</div>';
  document.getElementById('metaLine').innerHTML=(st.demo?'<div class="demo-note">Catálogo de muestra: estos productos y precios son ejemplos mientras la tienda carga los suyos.</div>':'')+meta;
  var h=arr.map(cardHTML).join('');
  if(!arr.length)h='<div class="empty">'+(ui.sort==='fav'?'Aún no tienes favoritos. Toca el corazón de un producto para guardarlo.':ui.sort==='offer'?'No hay ofertas en esta colección por ahora.':'No encontramos productos con esa búsqueda.')+'</div>';
  document.getElementById('grid').innerHTML=h;
}
function renderReviews(){
  var rv=S.settings.reviews.filter(function(r){return r.text&&r.name});
  document.getElementById('reviewsSec').hidden=!rv.length;
  document.getElementById('reviews').innerHTML=rv.map(function(r){return '<figure class="rv">'+(r.img?'<img src="'+esc(r.img)+'" alt="Foto de '+esc(r.name)+'" loading="lazy">':'')+
   '<div class="stars" aria-label="'+(parseInt(r.stars)||5)+' de 5 estrellas">'+stars(r.stars)+'</div><q>'+esc(r.text)+'</q><figcaption class="who">'+esc(r.name)+'</figcaption></figure>'}).join('');
}
function cartCount(){return cart.reduce(function(a,c){return a+c.qty},0)}
function renderBadge(){document.getElementById('bagCount').textContent=cartCount()}

/* ---------- Producto ---------- */
function openProduct(id){
  var p=prodById(id);if(!p)return;
  ui.product=id;ui.sel={size:p.sizes.length===1&&!sizeSold(p,p.sizes[0])?p.sizes[0]:'',color:p.colors.length===1?p.colors[0]:'',qty:1};ui.err='';ui.cart=false;
  renderProduct(true);
}
function lookFor(p){
  var picks=p.look.map(prodById).filter(function(x){return x&&shown(x)&&canSell(x)});
  if(!picks.length){
    var pool=S.products.filter(function(x){return x.id!==p.id&&x.cat!==p.cat&&shown(x)&&canSell(x)});
    picks=pool.filter(function(x){return p.brand&&x.brand===p.brand}).concat(pool.filter(function(x){return x.featured}));
    var seen={};picks=picks.filter(function(x){if(seen[x.id])return false;seen[x.id]=1;return true});
  }
  return picks.slice(0,4);
}
function renderProduct(fresh){
  var layer=document.getElementById('layer');
  var p=prodById(ui.product),s=ui.sel;if(!p){layer.innerHTML='';return}
  var oldSheet=layer.querySelector('.sheet'),sc=oldSheet&&!fresh?oldSheet.scrollTop:0,oldGal=layer.querySelector('.gal'),gx=oldGal&&!fresh?oldGal.scrollLeft:0;
  var sold=!canSell(p),sSold=s.size&&sizeSold(p,s.size);
  var chips=function(arr,key){return '<div class="chips">'+arr.map(function(v){var so=key==='size'&&sizeSold(p,v);return '<button class="chip'+(so?' sold':'')+'" data-act="pick" data-k="'+key+'" data-v="'+esc(v)+'" aria-pressed="'+(s[key]===v)+'"'+(so?' aria-label="Talla '+esc(v)+' agotada"':'')+'>'+esc(v)+'</button>'}).join('')+'</div>'};
  var imgs=p.imgs.length?p.imgs:[null];
  var gal='<div class="gal-wrap"><div class="gal" id="gal">'+imgs.map(function(src){return '<div>'+(src?'<img src="'+esc(imgUrl(src,1100))+'" alt="'+esc(full(p))+'">':'<div class="ph" style="width:46%">'+ico(catById(p.cat).icon)+'</div><div class="ph-cap">Foto próximamente</div>')+'</div>'}).join('')+'</div>'+
    (p.tag?'<span class="tag">'+esc(p.tag)+'</span>':'')+(imgs.length>1?'<div class="dots" id="dots">'+imgs.map(function(_,i){return '<i'+(i===0?' class="on"':'')+'></i>'}).join('')+'</div>':'')+'</div>';
  var notify=function(extra){return 'Hola Oasis Store, avísenme cuando llegue: '+full(p)+(extra?' ('+extra+')':'')+'. Gracias.'};
  var buy='';
  if(sold){
    buy='<div class="note"><b>Este producto está agotado por ahora.</b>'+(hasWa()?'<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="'+esc(waLink(notify('')))+'">'+ico('bell')+'Avísame cuando llegue</a>':'')+'</div>';
  } else if(sSold){
    buy='<div class="note"><span><b>La talla '+esc(s.size)+' está agotada.</b> Elige otra talla o pide que te avisen.</span>'+(hasWa()?'<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="'+esc(waLink(notify('talla '+s.size)))+'">'+ico('bell')+'Avísame cuando llegue la '+esc(s.size)+'</a>':'')+'</div>';
  } else {
    var av=avail(p,s.size);buy=(p.track&&isFinite(av)&&av<=3?'<p class="err">'+(av===1?'Queda 1 unidad':'Quedan '+av+' unidades')+(s.size?' en talla '+esc(s.size):'')+'.</p>':(isLow(p)?'<p class="err">Quedan pocas unidades.</p>':''))+
    '<div class="row"><div class="qty"><button data-act="qty" data-d="-1" aria-label="Menos">−</button><span>'+s.qty+'</span><button data-act="qty" data-d="1" aria-label="Más">+</button></div>'+
    '<button class="btn btn-gold" data-act="add" style="flex:1">'+ico('bag')+'Agregar · '+usd(num(p.price)*s.qty)+'</button></div>';
  }
  var look=lookFor(p),st=S.settings;
  layer.innerHTML='<div class="scrim" data-act="close-layer"><div class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(full(p))+'">'+
  '<button class="icon-btn sheet-close" data-act="close-layer" aria-label="Cerrar">'+ico('close')+'</button><div class="pd">'+gal+
  '<div class="pd-info"><span class="card-cat">'+esc([p.brand,catById(p.cat).name].filter(Boolean).join(' · '))+'</span><h2>'+esc(p.name)+'</h2>'+
  '<div class="price"><b style="font-size:24px">'+usd(p.price)+'</b>'+(isOffer(p)?'<s>'+usd(p.old)+'</s>':'')+(showBs()?'<small>'+bsVal(p.price)+' a la tasa'+(st.rateDate?' del '+shortDate(st.rateDate):' de hoy')+'</small>':'')+'</div>'+
  (p.desc?'<p class="desc">'+esc(p.desc)+'</p>':'')+
  (p.sizes.length?'<div><div class="opt-label"><span>Talla</span>'+(SIZED.indexOf(sizeKey(p.cat))>=0?'<button class="link-oasis" data-act="guide">'+ico('ruler')+'Guía de tallas</button>':'')+'</div>'+chips(p.sizes,'size')+'</div>':'')+
  (p.colors.length?'<div><div class="opt-label"><span>Color / aroma</span></div>'+chips(p.colors,'color')+'</div>':'')+
  buy+(ui.err?'<p class="err" role="alert">'+esc(ui.err)+'</p>':'')+
  '<button class="link-oasis" data-act="share" style="align-self:flex-start">'+ico('link')+'Copiar enlace del producto</button>'+
  (look.length?'<div class="look"><div class="opt-label"><span>Completa el look</span></div><div class="look-row">'+look.map(function(x){return '<button class="look-item" data-act="product" data-id="'+x.id+'"><div class="lmini">'+miniHTML(x)+'</div><div class="ltxt"><b style="display:block">'+esc(full(x))+'</b>'+usd(x.price)+'</div></button>'}).join('')+'</div></div>':'')+
  '</div></div></div></div>';
  var sh=layer.querySelector('.sheet');sh.scrollTop=sc;
  var g=document.getElementById('gal');
  if(g){g.scrollLeft=gx;g.addEventListener('scroll',function(){var i=Math.round(g.scrollLeft/Math.max(1,g.clientWidth)),d=document.getElementById('dots');if(d)[].forEach.call(d.children,function(el,j){el.className=j===i?'on':''})},{passive:true})}
}
function addToCart(){
  var p=prodById(ui.product),s=ui.sel;
  if(p.sizes.length&&!s.size){ui.err='Elige una talla para continuar.';return renderProduct()}
  if(p.colors.length&&!s.color){ui.err='Elige un color o aroma para continuar.';return renderProduct()}
  var key=p.id+'|'+s.size+'|'+s.color,found=null;
  cart.forEach(function(c){if(c.key===key)found=c});
  var cur=cart.filter(function(c){return c.id===p.id&&c.size===s.size}).reduce(function(a,c){return a+c.qty},0),max=Math.min(20,avail(p,s.size)),add=s.qty;
  if(cur+add>max){add=max-cur;if(add<=0){ui.err=cur?'Ya tienes en tu bolsa todas las unidades disponibles.':'No hay unidades disponibles.';return renderProduct()}}
  if(found)found.qty+=add;else cart.push({key:key,id:p.id,size:s.size,color:s.color,qty:add});
  store('oasis-cart',cart);renderBadge();ui.product=null;document.getElementById('layer').innerHTML='';
  ui.sent=false;toast('Agregado a tu bolsa: '+full(p));
}

/* ---------- Guía de tallas ---------- */
var GUIDE={
  hombre:{t:'Zapatos caballero',h:['US','EU','CM'],r:[['6','38.5','24'],['6.5','39','24.5'],['7','40','25'],['7.5','40.5','25.5'],['8','41','26'],['8.5','42','26.5'],['9','42.5','27'],['9.5','43','27.5'],['10','44','28'],['10.5','44.5','28.5'],['11','45','29'],['12','46','30']]},
  mujer:{t:'Zapatos dama',h:['US','EU','CM'],r:[['5','35.5','22'],['5.5','36','22.5'],['6','36.5','23'],['6.5','37.5','23.5'],['7','38','24'],['7.5','38.5','24.5'],['8','39','25'],['8.5','40','25.5'],['9','40.5','26'],['10','42','27']]},
  ninos:{t:'Zapatos niños',h:['US','EU','CM'],r:[['10C','27','16.5'],['11C','28','17'],['12C','29.5','18'],['13C','31','19'],['1Y','32','20'],['2Y','33.5','21'],['3Y','35','22'],['4Y','36','23'],['5Y','37.5','23.5']]},
  ropa:{t:'Ropa adulto',h:['Talla','Pecho (cm)','Cintura (cm)'],r:[['XS','81–86','66–71'],['S','86–91','71–76'],['M','91–99','76–84'],['L','99–107','84–92'],['XL','107–115','92–100'],['XXL','115–124','100–109']]}
};
function openGuide(){
  var p=ui.product?prodById(ui.product):null,c=sizeKey(p?p.cat:ui.cat);
  ui.guide=c==='zapatos'?(p&&p.sizes.some(function(x){return parseFloat(x)<6})?'mujer':'hombre'):c==='ninos'?'ninos':c==='damas'||c==='caballeros'||c==='medias'?'ropa':'hombre';
  renderGuide();
}
function renderGuide(){
  var g=GUIDE[ui.guide];
  document.getElementById('guideLayer').innerHTML='<div class="scrim" data-act="close-guide" style="z-index:75"><div class="sheet" role="dialog" aria-modal="true" aria-label="Guía de tallas" style="width:min(560px,100%)"><button class="icon-btn sheet-close" data-act="close-guide" aria-label="Cerrar">'+ico('close')+'</button><div class="guide">'+
  '<h2>Guía de tallas</h2><div class="chips">'+Object.keys(GUIDE).map(function(k){return '<button class="chip" data-act="guide-tab" data-v="'+k+'" aria-pressed="'+(ui.guide===k)+'">'+GUIDE[k].t+'</button>'}).join('')+'</div>'+
  '<div class="tbl"><table><thead><tr>'+g.h.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>'+g.r.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'+
  (ui.guide==='ropa'?'<p class="hint" style="margin:0">Mide alrededor del pecho, por debajo de las axilas, y la cintura a la altura del ombligo. Si quedas entre dos tallas, elige la más grande.</p>':
  '<p class="hint" style="margin:0">Para saber tu talla, párate sobre una hoja, marca el talón y la punta del dedo más largo y mide en centímetros. Busca esa medida en la columna CM. Nike suelen quedar justos: si estás entre dos tallas, elige media talla más.</p>')+
  '<p class="hint" style="margin:0">Es una referencia aproximada. Si tienes dudas, pregúntanos por WhatsApp antes de pedir.</p></div></div></div>';
}
function closeGuide(){ui.guide=null;document.getElementById('guideLayer').innerHTML=''}

/* ---------- Bolsa, cupones y nota de pedido ---------- */
function cartLines(){return cart.map(function(c){var p=prodById(c.id);return p?{c:c,p:p,sub:num(p.price)*c.qty}:null}).filter(Boolean)}
function zoneByName(n){var z=null;S.settings.zones.forEach(function(x){if(x.name===n)z=x});return z}
function findCoupon(code){
  code=String(code||'').trim().toUpperCase();if(!code)return {c:null,msg:''};
  var c=null;S.settings.coupons.forEach(function(x){if(String(x.code).toUpperCase()===code)c=x});
  if(!c||c.on===false)return {c:null,msg:'Ese cupón no existe o ya no está activo.'};
  if(c.until&&c.until<today())return {c:null,msg:'Ese cupón venció el '+shortDate(c.until)+'.'};
  return {c:c,msg:''};
}
function totals(){
  var lines=cartLines(),sub=lines.reduce(function(a,l){return a+l.sub},0);
  var del=0;if(buyer.mode==='delivery'){var z=zoneByName(buyer.zone);if(z)del=num(z.price)}
  var disc=0,cp=findCoupon(buyer.coupon),coupon=cp.c,cmsg=cp.msg;
  if(coupon){
    if(num(coupon.min)>0&&sub<num(coupon.min)){cmsg='Este cupón aplica en compras desde '+usd(coupon.min)+'.';coupon=null}
    else disc=coupon.type==='amt'?Math.min(sub,num(coupon.value)):Math.round(sub*num(coupon.value))/100;
  }
  var total=Math.max(0,sub-disc+del),lay=S.settings.layaway;
  var abono=lay&&lay.on&&buyer.layaway?Math.ceil(total*num(lay.pct))/100:0;
  return {lines:lines,sub:sub,del:del,disc:disc,coupon:coupon,cmsg:cmsg,total:total,abono:abono};
}
function orderCode(){
  if(!buyer.code){var d=new Date();buyer.code='OS-'+String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'-'+String(Math.floor(1000+Math.random()*9000));store('oasis-buyer',buyer)}
  return buyer.code;
}
function pad(n){return String(n).padStart(2,'0')}
function fmtDate(d){d=d||new Date();return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
function buildMessage(){
  var t=totals(),L=[];
  L.push('*OASIS STORE* - Nota de pedido');
  L.push('N° '+orderCode());L.push('Fecha: '+fmtDate());
  L.push('Cliente: '+buyer.name.trim());
  if(buyer.phone.trim())L.push('Teléfono: '+buyer.phone.trim());
  L.push('------------------------------');
  t.lines.forEach(function(l,i){
    var opts=[l.c.size?'Talla '+l.c.size:'',l.c.color].filter(Boolean).join(' · ');
    L.push((i+1)+') '+full(l.p)+(opts?' ('+opts+')':''));
    L.push('    '+l.c.qty+' x '+usd(l.p.price)+' = '+usd(l.sub));
  });
  L.push('------------------------------');
  L.push('Subtotal: '+usd(t.sub));
  if(t.coupon)L.push('Cupón '+String(t.coupon.code).toUpperCase()+': -'+usd(t.disc));
  if(buyer.mode==='delivery')L.push('Delivery ('+(buyer.zone||'zona por confirmar')+'): '+(t.del?usd(t.del):'por confirmar'));
  L.push('*TOTAL: '+usd(t.total)+'*');
  if(showBs())L.push('Referencia: '+bsVal(t.total)+' (tasa '+num(S.settings.rate).toLocaleString('es-VE')+' Bs/$)');
  if(t.abono)L.push('Modalidad: Apartado con abono (sugerido '+usd(t.abono)+')');
  L.push('');
  L.push('Entrega: '+(buyer.mode==='delivery'?'Delivery'+(buyer.address.trim()?' - '+buyer.address.trim():''):'Retiro en tienda'));
  if(buyer.pay)L.push('Pago preferido: '+buyer.pay);
  if(buyer.notes.trim())L.push('Notas: '+buyer.notes.trim());
  L.push('');L.push('Quedo atento(a) para confirmar disponibilidad y pago. ¡Gracias!');
  return L.join('\n');
}
function orderRecord(){
  var t=totals();
  return {id:(orderCode()+'-'+uid().slice(0,4)).replace(/[^A-Za-z0-9_-]/g,''),code:orderCode(),date:Date.now(),customer:buyer.name.trim(),phone:buyer.phone.trim(),
    items:t.lines.map(function(l){return {name:full(l.p),opts:[l.c.size?'Talla '+l.c.size:'',l.c.color].filter(Boolean).join(' · '),size:l.c.size||'',qty:l.c.qty,price:num(l.p.price),sub:l.sub,brand:l.p.brand||'',pid:l.p.id}}),
    total:t.total,coupon:t.coupon?String(t.coupon.code).toUpperCase():'',discount:t.disc,delivery:t.del,
    deliveryMode:buyer.mode==='delivery'?'Delivery'+(buyer.zone?' ('+buyer.zone+')':'')+(buyer.address.trim()?' - '+buyer.address.trim():''):'Retiro en tienda',
    pay:buyer.pay,layaway:!!t.abono,notes:buyer.notes.trim(),status:'pendiente',source:'web'};
}
function sendOrderRecord(){
  var r=orderRecord(),sig=JSON.stringify([r.code,r.items,r.total,r.customer,r.deliveryMode]);
  if(buyer.lastSig===sig)return;buyer.lastSig=sig;store('oasis-buyer',buyer);
  API.addOrder(r).catch(function(){buyer.lastSig='';store('oasis-buyer',buyer)});
}
function validate(){
  if(!cartLines().length)return 'Tu bolsa está vacía.';
  var bad=cartLines().filter(function(l){return !canSell(l.p)||(l.c.size&&sizeSold(l.p,l.c.size))});
  if(bad.length)return 'Hay productos agotados en tu bolsa: '+bad.map(function(l){return full(l.p)}).join(', ')+'. Quítalos para continuar.';
  var over=cartLines().filter(function(l){return l.c.qty>avail(l.p,l.c.size)});
  if(over.length){var o0=over[0];return 'Solo quedan '+avail(o0.p,o0.c.size)+' de '+full(o0.p)+(o0.c.size?' talla '+o0.c.size:'')+'. Baja la cantidad para continuar.'}
  if(!buyer.name.trim())return 'Escribe tu nombre para la nota de pedido.';
  if(buyer.mode==='delivery'&&!buyer.zone)return 'Elige tu zona de delivery.';
  if(buyer.mode==='delivery'&&!buyer.address.trim())return 'Escribe la dirección de entrega.';
  if(!hasWa())return 'La tienda todavía no ha configurado su número de WhatsApp.';
  return '';
}
function renderCart(keepScroll){
  var layer=document.getElementById('layer'),old=layer.querySelector('.drawer-body'),sc=old?old.scrollTop:0;
  var t=totals(),st=S.settings,h='';
  h+='<div class="scrim drawer-scrim" data-act="close-layer"><aside class="drawer" role="dialog" aria-modal="true" aria-label="Mi bolsa">';
  h+='<div class="drawer-head"><h2>Mi bolsa</h2><button class="icon-btn" data-act="close-layer" aria-label="Cerrar">'+ico('close')+'</button></div><div class="drawer-body">';
  if(!t.lines.length){
    h+='<div class="empty" style="padding:40px 8px">Tu bolsa está vacía.<br><span class="hint">Explora la caravana y agrega lo que te guste.</span></div>';
  } else {
    h+='<div style="display:flex;flex-direction:column;gap:14px">';
    t.lines.forEach(function(l){
      var opts=[l.c.size?'Talla '+l.c.size:'',l.c.color].filter(Boolean).join(' · ');
      var gone=!canSell(l.p)||(l.c.size&&sizeSold(l.p,l.c.size));
      h+='<div class="line-item"><div class="mini">'+miniHTML(l.p)+'</div><div style="min-width:0"><div class="li-name">'+esc(full(l.p))+'</div><div class="li-meta">'+esc(opts||catById(l.p.cat).name)+' · '+usd(l.p.price)+'</div>'+(gone?'<div class="err">Agotado</div>':'')+'<button class="link-btn" data-act="rm" data-key="'+esc(l.c.key)+'">Quitar</button></div>'+
      '<div class="li-right"><b>'+usd(l.sub)+'</b><div class="qty"><button data-act="cqty" data-key="'+esc(l.c.key)+'" data-d="-1" aria-label="Menos">−</button><span>'+l.c.qty+'</span><button data-act="cqty" data-key="'+esc(l.c.key)+'" data-d="1" aria-label="Más">+</button></div></div></div>';
    });
    h+='</div>';
    if(st.coupons.some(function(c){return c.on!==false&&c.code})){
      var applied=buyer.coupon&&t.coupon;
      h+='<fieldset><legend>CUPÓN</legend><div class="combo"><input class="input code-in" id="couponIn" value="'+esc(couponDraft)+'" placeholder="Escribe tu código" autocomplete="off" aria-label="Código de cupón"'+(applied?' readonly':'')+'><button class="btn btn-ghost" data-act="coupon" style="height:44px">'+(applied?'Quitar':'Aplicar')+'</button></div>'+
      (applied?'<p class="ok-msg">Cupón '+esc(String(t.coupon.code).toUpperCase())+' aplicado: −'+usd(t.disc)+'</p>':(buyer.coupon&&t.cmsg?'<p class="err">'+esc(t.cmsg)+'</p>':''))+'</fieldset>';
    }
    h+='<fieldset><legend>TUS DATOS</legend>'+
      '<div class="field"><label for="bName">Nombre y apellido</label><input class="input" id="bName" data-b="name" value="'+esc(buyer.name)+'" autocomplete="name"></div>'+
      '<div class="field"><label for="bPhone">Teléfono (opcional)</label><input class="input" id="bPhone" data-b="phone" value="'+esc(buyer.phone)+'" inputmode="tel" autocomplete="tel"></div></fieldset>';
    h+='<fieldset><legend>ENTREGA</legend><div class="seg"><button data-act="mode" data-v="pickup" aria-pressed="'+(buyer.mode==='pickup')+'">Retiro en tienda</button><button data-act="mode" data-v="delivery" aria-pressed="'+(buyer.mode==='delivery')+'">Delivery</button></div>';
    if(buyer.mode==='delivery'){
      h+='<div class="field"><label for="bZone">Zona</label><select class="input" id="bZone"><option value="">Elige tu zona…</option>'+st.zones.map(function(z){return '<option'+(buyer.zone===z.name?' selected':'')+' value="'+esc(z.name)+'">'+esc(z.name)+' · '+usd(z.price)+'</option>'}).join('')+'</select></div>'+
      '<div class="field"><label for="bAddr">Dirección o punto de referencia</label><input class="input" id="bAddr" data-b="address" value="'+esc(buyer.address)+'" autocomplete="street-address"></div>';
    } else if(st.address){h+='<p class="hint" style="margin:0">Retira en: '+esc(st.address)+'</p>'}
    h+='</fieldset>';
    h+='<fieldset><legend>PAGO</legend><div class="chips">'+st.payments.map(function(m){return '<button class="chip" data-act="pay" data-v="'+esc(m)+'" aria-pressed="'+(buyer.pay===m)+'">'+esc(m)+'</button>'}).join('')+'</div>'+
      (st.layaway&&st.layaway.on?'<label class="toggle"><input type="checkbox" id="bLay"'+(buyer.layaway?' checked':'')+'>Quiero apartarlo con un abono'+(num(st.layaway.pct)?' ('+num(st.layaway.pct)+'%)':'')+'</label>'+(t.abono?'<p class="hint" style="margin:0">Abono sugerido: <b>'+usd(t.abono)+'</b>. La tienda te confirma el plazo para pagar el resto.</p>':''):'')+
      '<p class="hint" style="margin:0">No pagas aquí. Los datos de pago te los da la tienda por WhatsApp.</p>'+
      '<div class="field"><label for="bNotes">Notas (opcional)</label><textarea class="input" id="bNotes" data-b="notes" placeholder="Ej: es para regalo, ¿tienen otro color?">'+esc(buyer.notes)+'</textarea></div></fieldset>';
    h+=receiptHTML(t);
  }
  h+='</div>';
  if(t.lines.length){
    var err=validate();
    h+='<div class="drawer-foot">'+(ui.err?'<p class="err" role="alert">'+esc(ui.err)+'</p>':'')+
    '<a class="btn btn-wa" id="sendWa" href="'+(err?'#':esc(waLink(buildMessage())))+'" target="_blank" rel="noopener" data-act="send" aria-disabled="'+(!!err)+'">'+ico('wa')+'Enviar pedido por WhatsApp · '+usd(t.total)+'</a>'+
    '<div class="row" style="justify-content:space-between"><button class="link-oasis" data-act="copy-order">'+ico('copy')+'Copiar nota</button>'+
    (ui.sent?'<button class="link-btn" data-act="clear-cart">Vaciar bolsa</button>':'<span class="hint">Se abre el chat de la tienda</span>')+'</div></div>';
  }
  h+='</aside></div>';
  layer.innerHTML=h;
  var nb=layer.querySelector('.drawer-body');if(nb&&keepScroll)nb.scrollTop=sc;
}
function receiptHTML(t){
  var h='<div class="receipt" aria-label="Vista previa de la nota de pedido"><div class="r-head"><span class="logo-img"></span><b>OASIS STORE</b><small>Nota de pedido · N° '+esc(orderCode())+'</small></div>';
  h+='<div class="r-row r-muted"><span>Cliente</span><span>'+esc(buyer.name.trim()||'—')+'</span></div>';
  t.lines.forEach(function(l){h+='<div class="r-row"><span>'+l.c.qty+' × '+esc(full(l.p))+'</span><span>'+usd(l.sub)+'</span></div>'});
  h+='<div class="r-row r-muted" style="border-top:1px solid var(--line);margin-top:6px;padding-top:8px"><span>Subtotal</span><span>'+usd(t.sub)+'</span></div>';
  if(t.coupon)h+='<div class="r-row r-disc"><span>Cupón '+esc(String(t.coupon.code).toUpperCase())+'</span><span>−'+usd(t.disc)+'</span></div>';
  if(buyer.mode==='delivery')h+='<div class="r-row r-muted"><span>Delivery'+(buyer.zone?' · '+esc(buyer.zone):'')+'</span><span>'+(t.del?usd(t.del):'por confirmar')+'</span></div>';
  h+='<div class="r-row r-total"><span>TOTAL</span><span>'+usd(t.total)+'</span></div>';
  if(showBs())h+='<div class="r-row r-muted"><span>Referencia en bolívares</span><span>'+bsVal(t.total)+'</span></div>';
  if(t.abono)h+='<div class="r-row r-muted"><span>Abono sugerido para apartar</span><span>'+usd(t.abono)+'</span></div>';
  h+='<div class="r-orn">Gracias por visitar nuestro oasis</div></div>';
  return h;
}
function refreshCartLive(){
  var layer=document.getElementById('layer'),r=layer.querySelector('.receipt');if(r)r.outerHTML=receiptHTML(totals());
  var s=document.getElementById('sendWa');if(s){var er=validate();s.setAttribute('aria-disabled',!!er);s.setAttribute('href',er?'#':waLink(buildMessage()))}
  var pe=layer.querySelector('.drawer-foot .err');if(pe)pe.remove();
}
function copyText(txt,okMsg){
  try{navigator.clipboard.writeText(txt).then(function(){toast(okMsg)},function(){fallbackCopy(txt,okMsg)})}catch(e){fallbackCopy(txt,okMsg)}
}
function fallbackCopy(txt,okMsg){
  var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();
  var ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();toast(ok?okMsg:'No se pudo copiar. Mantén presionado el texto para copiarlo.');
}

/* ---------- Pedidos (registro privado) ---------- */
function parseOrder(text){
  var T=String(text||'').replace(/\r/g,'').replace(/\*/g,''),m,o={items:[],raw:String(text||'').slice(0,4000)};
  m=T.match(/N°\s*(OS-\d{6}-\d{4})/i);o.code=m?m[1].toUpperCase():'';
  m=T.match(/Fecha:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2}))?/);
  o.date=m?new Date(+m[3],+m[2]-1,+m[1],+(m[4]||12),+(m[5]||0)).getTime():Date.now();
  m=T.match(/Cliente:\s*(.+)/);o.customer=m?m[1].trim():'';
  m=T.match(/Tel[ée]fono:\s*(.+)/);o.phone=m?m[1].trim():'';
  var lines=T.split('\n');
  for(var i=0;i<lines.length;i++){
    var a=lines[i].match(/^\s*(\d+)\)\s+(.+?)\s*$/);if(!a)continue;
    var b=(lines[i+1]||'').match(/(\d+)\s*x\s*\$\s*([\d.,]+)\s*=\s*\$\s*([\d.,]+)/);if(!b)continue;
    var name=a[2],opts='',om=name.match(/^(.*?)\s\(([^()]*)\)$/);if(om){name=om[1];opts=om[2]}
    var sz=(opts.match(/Talla\s+([^·]+)/)||[])[1];sz=sz?sz.trim():'';
    var prod=null;S.products.forEach(function(p){if(full(p)===name||p.name===name)prod=p});
    o.items.push({name:name,opts:opts,size:sz,qty:+b[1],price:num(b[2]),sub:num(b[3]),brand:prod?(prod.brand||''):'',pid:prod?prod.id:''});i++;
  }
  m=T.match(/(?:^|\n)\s*TOTAL:\s*\$\s*([\d.,]+)/);o.total=m?num(m[1]):o.items.reduce(function(s,x){return s+x.sub},0);
  m=T.match(/Cup[óo]n\s+([A-Z0-9_-]+):\s*-\$\s*([\d.,]+)/i);o.coupon=m?m[1].toUpperCase():'';o.discount=m?num(m[2]):0;
  m=T.match(/Delivery \([^)]*\):\s*\$\s*([\d.,]+)/);o.delivery=m?num(m[1]):0;
  m=T.match(/Entrega:\s*(.+)/);o.deliveryMode=m?m[1].trim():'';
  m=T.match(/Pago preferido:\s*(.+)/);o.pay=m?m[1].trim():'';
  o.layaway=/Apartado con abono/i.test(T);
  o.status='pendiente';
  return o;
}
var stopOrders=null;
function renderAdminSafe(){if(!ui.admin)return;if(ui.editing||ui.quick||typing())return;renderAdmin()}
function loadOrders(){renderAdminSafe();return Promise.resolve()}
function startOrders(){
  if(ui.ordersReady||!caps.canEdit)return;ui.ordersReady=true;
  stopOrders=API.watchOrders(function(list){ui.orders=list;ui.ordersErr='';renderAdminSafe()},
    function(){ui.ordersErr='No se pudieron cargar los pedidos. Revisa tu conexión y recarga la página.';renderAdminSafe()});
}
function pendCount(){return ui.orders.filter(function(o){return o.status==='pendiente'}).length}
function orderId(o){return String(o.id||o.code||('M-'+uid())).replace(/[^A-Za-z0-9_-]/g,'')}
function saveOrder(o){o.id=orderId(o);return API.saveOrder(o).then(function(){var arr=ui.orders.filter(function(x){return x.id!==o.id});arr.unshift(o);ui.orders=arr})}
function setOrderField(id,patch){
  var o=null;ui.orders.forEach(function(x){if(x.id===id)o=x});if(!o)return;
  Object.assign(o,patch);renderAdmin();
  API.saveOrder(o).catch(function(){toast('No se pudo actualizar el pedido. Revisa tu conexión.')});
}
function deleteOrder(id){
  API.deleteOrder(id).then(function(){ui.orders=ui.orders.filter(function(x){return x.id!==id});renderAdmin();toast('Registro borrado')},function(){toast('No se pudo borrar. Revisa tu conexión.')});
}

function stockLines(items){var out=[],miss=[];(items||[]).forEach(function(x){
  var p=x.pid?prodById(x.pid):null;if(!p)S.products.forEach(function(q){if(full(q)===x.name)p=q});
  if(!p){miss.push(x.name);return}if(!p.track)return;
  var k=p.sizes.length?String(x.size||''):'_';if(p.sizes.length&&p.sizes.indexOf(k)<0){miss.push(x.name+(k?' talla '+k:''));return}
  out.push({pid:p.id,key:k,qty:+x.qty||1})});return {out:out,miss:miss}}
function moveStock(list,sign){(list||[]).forEach(function(a){var p=prodById(a.pid);if(!p)return;p.qty[a.key]=Math.max(0,(parseInt(p.qty[a.key])||0)+sign*a.qty)})}
function countsSale(s){return s==='pagado'||s==='entregado'||s==='credito'||s==='apartado'}
function isDebt(o){return o.status==='credito'||o.status==='apartado'}
function paidSum(o){return (o.payments||[]).reduce(function(a,p){return a+num(p.amt)},0)}
function balance(o){return isDebt(o)?Math.max(0,Math.round((num(o.total)-paidSum(o))*100)/100):0}
function collected(o){return (o.status==='pagado'||o.status==='entregado')?num(o.total):isDebt(o)?Math.min(num(o.total),paidSum(o)):0}
function daysAgo(ms){var d=Math.floor((Date.now()-(ms||Date.now()))/864e5);return d<=0?'hoy':d===1?'hace 1 día':'hace '+d+' días'}
function remindText(o){var b=balance(o);return 'Hola '+(o.customer||'')+', te saludamos de Oasis Store. Te recordamos que tienes un saldo pendiente de '+usd(b)+(showBs()?' ('+bsVal(b)+')':'')+' por: '+(o.items||[]).map(function(x){return x.qty+' x '+x.name}).join(', ')+'. Cuando hagas un abono nos avisas por aquí. ¡Gracias!'}
function debtHTML(o){
  if(!isDebt(o)&&!(o.payments&&o.payments.length))return '';
  var paid=paidSum(o),tot=num(o.total),b=balance(o),pct=tot?Math.min(100,paid/tot*100):0;
  var h='<div class="debt"><div class="debt-top"><span>Abonado <b>'+usd(paid)+'</b> de '+usd(tot)+'</span>'+(isDebt(o)?'<span class="debt-bal">Debe '+usd(b)+'</span>':'')+'</div><div class="track"><div class="fill" style="width:'+pct+'%"></div></div>';
  if(o.payments&&o.payments.length)h+='<div class="debt-pays">'+o.payments.map(function(p,k){var key=o.id+':'+k;
    if(ui.payEdit===key)return '<div class="pay-form"><div class="combo"><input class="input" id="peAmt" type="number" min="0" step="0.5" inputmode="decimal" value="'+num(p.amt)+'" aria-label="Monto del abono">'+
      '<select class="input" id="peMethod" aria-label="Método de pago" style="width:auto"><option value="">Método</option>'+S.settings.payments.map(function(m){return '<option'+(m===p.method?' selected':'')+'>'+esc(m)+'</option>'}).join('')+'</select></div>'+
      '<div class="row"><button class="btn btn-gold btn-sm" data-act="pe-save" data-id="'+esc(o.id)+'" data-i="'+k+'">Guardar cambio</button><button class="btn btn-ghost btn-sm" data-act="pe-cancel">Cancelar</button></div></div>';
    if(ui.payDel===key)return '<div class="pay-line warn"><span>¿Borrar el abono de <b>'+usd(p.amt)+'</b> del '+fmtDate(new Date(p.date)).slice(0,10)+'? Los demás abonos no se tocan.</span><span class="row"><button class="btn btn-sm" style="background:var(--danger);color:#fff;border-color:var(--danger)" data-act="pd-yes" data-id="'+esc(o.id)+'" data-i="'+k+'">Sí, borrar</button><button class="btn btn-ghost btn-sm" data-act="pe-cancel">No</button></span></div>';
    return '<div class="pay-line"><span>'+fmtDate(new Date(p.date)).slice(0,10)+' · <b>'+usd(p.amt)+'</b>'+(p.method?' · '+esc(p.method):'')+(p.edited?' <i class="hint">(corregido)</i>':'')+'</span>'+
      '<span class="row"><button class="sq" data-act="pe-open" data-id="'+esc(o.id)+'" data-i="'+k+'" aria-label="Corregir abono">'+ico('edit')+'</button><button class="sq danger" data-act="pd-open" data-id="'+esc(o.id)+'" data-i="'+k+'" aria-label="Borrar abono">'+ico('trash')+'</button></span></div>'}).join('')+'</div>';
  if(isDebt(o)){
    if(ui.payFor===o.id){
      h+='<div class="pay-form"><div class="combo"><input class="input" id="payAmt" type="number" min="0" step="0.5" inputmode="decimal" placeholder="Monto del abono ($)" aria-label="Monto del abono">'+
      '<select class="input" id="payMethod" aria-label="Método de pago" style="width:auto"><option value="">Método</option>'+S.settings.payments.map(function(m){return '<option>'+esc(m)+'</option>'}).join('')+'</select></div>'+
      '<div class="row"><button class="btn btn-gold btn-sm" data-act="pay-save" data-id="'+esc(o.id)+'">Guardar abono</button><button class="btn btn-ghost btn-sm" data-act="pay-full" data-id="'+esc(o.id)+'">Pagó todo ('+usd(b)+')</button><button class="btn btn-ghost btn-sm" data-act="pay-cancel">Cancelar</button></div></div>';
    } else {
      h+='<div class="row"><button class="btn btn-gold btn-sm" data-act="pay-open" data-id="'+esc(o.id)+'">+ Registrar abono</button>'+
      (o.phone?'<a class="btn btn-ghost btn-sm" style="color:var(--wa);border-color:var(--wa)" target="_blank" rel="noopener" href="https://wa.me/'+vePhone(o.phone)+'?text='+encodeURIComponent(remindText(o))+'">Recordar por WhatsApp</a>':'<span class="hint">Sin teléfono para recordarle</span>')+'</div>';
    }
  }
  return h+'</div>';
}
function addPayment(id,amt,method){
  var o=null;ui.orders.forEach(function(x){if(x.id===id)o=x});if(!o)return;
  amt=Math.round(num(amt)*100)/100;if(!(amt>0)){toast('Escribe el monto del abono.');return}
  var patch={payments:(o.payments||[]).concat([{amt:amt,date:Date.now(),method:method||''}])};ui.payFor=null;
  var after=Object.assign({},o,patch),b=balance(after);
  if(b<=0){patch.status='pagado';patch.wasDebt=o.status;toast('¡Pagó todo! El pedido pasó a Pagado.')}else toast('Abono de '+usd(amt)+' guardado. Debe '+usd(b)+'.');
  setOrderField(id,patch);
}
function changePayments(id,list,msg){
  var o=null;ui.orders.forEach(function(x){if(x.id===id)o=x});if(!o)return;
  var patch={payments:list},paid=list.reduce(function(a,p){return a+num(p.amt)},0),tot=num(o.total);
  if(isDebt(o)&&paid>=tot&&tot>0){patch.status='pagado';patch.wasDebt=o.status;msg+=' Ya pagó todo: pasó a Pagado.'}
  else if(o.status==='pagado'&&o.wasDebt&&paid<tot){patch.status=o.wasDebt;msg+=' Vuelve a '+(o.wasDebt==='apartado'?'Apartado':'Crédito')+': debe '+usd(Math.round((tot-paid)*100)/100)+'.'}
  ui.payEdit=null;ui.payDel=null;toast(msg);setOrderField(id,patch);
}
function missMsg(m){return m.length?' No encontré en el inventario: '+m.join(', ')+'. Ajústalo a mano.':''}
function setOrderStatus(id,status){
  var o=null;ui.orders.forEach(function(x){if(x.id===id)o=x});if(!o||o.status===status)return;
  var patch={status:status},msg='',moved=false;
  if(countsSale(status)&&!o.stockApplied){var r=stockLines(o.items);moveStock(r.out,-1);patch.stockApplied=r.out;moved=r.out.length>0;msg=(moved?'Listo: se descontó del inventario.':'')+missMsg(r.miss)}
  if((status==='credito'||status==='apartado')&&!paidSum(o)){ui.payFor=id;msg=(msg?msg+' ':'')+'Si dio una inicial, anótala como abono.'}
  else if(!countsSale(status)&&o.stockApplied){moveStock(o.stockApplied,1);patch.stockApplied=null;moved=o.stockApplied.length>0;msg=moved?'Se devolvió al inventario.':''}
  Object.assign(o,patch);setOrderField(id,patch);
  if(moved)afterChange(800);
  if(msg)toast(msg.trim());
}
function quickForm(){
  var k=ui.quick,p=k.pid?prodById(k.pid):null,h='<div class="scrim" style="z-index:90" data-act="close-quick"><div class="sheet edit-sheet" role="dialog" aria-modal="true" aria-label="Venta en tienda" style="width:min(560px,100%)"><button class="icon-btn sheet-close" data-act="close-quick" aria-label="Cerrar">'+ico('close')+'</button><div class="edit-form"><h2>Venta en tienda</h2>';
  if(!p){
    h+='<p class="hint" style="margin:0">Elige el producto que vendiste en la tienda.</p><label class="search">'+ico('search')+'<input id="qkQ" type="search" placeholder="Buscar producto" value="'+esc(k.q)+'" aria-label="Buscar producto"></label><div class="a-list" id="qkList">'+quickList()+'</div>';
  } else {
    var av=avail(p,k.size),ready=!p.sizes.length||k.size;
    h+='<div class="qk-item" style="cursor:default"><span class="mini">'+miniHTML(p)+'</span><span style="min-width:0;flex:1"><b style="display:block">'+esc(full(p))+'</b><span class="hint">'+usd(p.price)+' · '+esc(stockText(p))+'</span></span><button class="btn btn-ghost btn-sm" data-act="qk-change">Cambiar</button></div>';
    if(p.sizes.length)h+='<div><div class="opt-label"><span>¿Qué talla?</span></div><div class="chips">'+p.sizes.map(function(sz){var a=avail(p,sz),so=a<=0;return '<button class="chip'+(so?' sold':'')+'" data-act="qk-size" data-v="'+esc(sz)+'" aria-pressed="'+(k.size===sz)+'"'+(so?' disabled':'')+'>'+esc(sz)+(p.track&&!so?' <span class="hint">('+a+')</span>':'')+'</button>'}).join('')+'</div></div>';
    h+='<div class="row"><span class="hint">Cantidad</span><div class="qty"><button data-act="qk-qty" data-d="-1" aria-label="Menos">−</button><span>'+k.qty+'</span><button data-act="qk-qty" data-d="1" aria-label="Más">+</button></div>'+(p.track&&ready&&isFinite(av)?'<span class="hint">Quedarán '+Math.max(0,av-k.qty)+'</span>':'')+'</div>';
    h+='<div><div class="opt-label"><span>¿Cómo pagó?</span></div><div class="seg"><button data-act="qk-mode" data-v="paid" aria-pressed="'+(k.mode!=='credit')+'">Pagó completo</button><button data-act="qk-mode" data-v="credit" aria-pressed="'+(k.mode==='credit')+'">A crédito</button></div></div>';
    if(k.mode==='credit')h+='<div class="two"><div class="field"><label for="qkName">Nombre del cliente</label><input class="input" id="qkName" value="'+esc(k.name)+'" autocomplete="off"></div>'+
      '<div class="field"><label for="qkPhone">Teléfono (para recordarle)</label><input class="input" id="qkPhone" inputmode="tel" value="'+esc(k.phone)+'" placeholder="0414-1234567"></div>'+
      '<div class="field"><label for="qkInit">Inicial que dio ($, opcional)</label><input class="input" id="qkInit" type="number" min="0" step="0.5" inputmode="decimal" value="'+esc(k.init)+'"></div></div>';
    h+='<button class="btn btn-gold" data-act="qk-save"'+(ready?'':' disabled')+'>'+(k.mode==='credit'?'Registrar venta a crédito · ':'Registrar venta · ')+usd(num(p.price)*k.qty)+'</button>'+(ready?'':'<p class="hint" style="margin:0">Elige la talla para registrar la venta.</p>');
  }
  return h+'</div></div></div>';
}
function quickList(){var q=ui.quick.q.toLowerCase();var arr=S.products.filter(function(p){return canSell(p)&&(!q||full(p).toLowerCase().indexOf(q)>=0)}).slice(0,40);
  return arr.map(function(p){return '<button class="qk-item" data-act="qk-pick" data-id="'+p.id+'"><span class="mini">'+miniHTML(p)+'</span><span style="min-width:0;flex:1;text-align:left"><b style="display:block">'+esc(full(p))+'</b><span class="hint">'+usd(p.price)+' · '+esc(stockText(p))+'</span></span></button>'}).join('')||'<p class="hint" style="margin:0">No hay productos disponibles con ese nombre.</p>'}
function openQuick(pid){ui.quick={pid:pid||'',size:'',qty:1,q:'',mode:'paid',name:'',phone:'',init:''};if(pid){var p=prodById(pid),free=p.sizes.filter(function(s){return !sizeSold(p,s)});if(free.length===1)ui.quick.size=free[0]}renderAdmin()}
function saveQuick(){
  var k=ui.quick,p=prodById(k.pid);if(!p||(p.sizes.length&&!k.size))return;
  var items=[{name:full(p),opts:k.size?'Talla '+k.size:'',size:k.size,qty:k.qty,price:num(p.price),sub:num(p.price)*k.qty,brand:p.brand||'',pid:p.id}];
  var d=new Date(),code='T-'+String(d.getFullYear()).slice(2)+pad(d.getMonth()+1)+pad(d.getDate())+'-'+Math.floor(1000+Math.random()*9000);
  var credit=k.mode==='credit',init=Math.round(num(k.init)*100)/100;
  if(credit&&!String(k.name||'').trim()){toast('Escribe el nombre del cliente que se lleva a crédito.');return}
  var r=stockLines(items);moveStock(r.out,-1);
  var o={code:code,date:Date.now(),customer:credit?k.name.trim():'Venta en tienda',phone:credit?String(k.phone||'').trim():'',items:items,total:items[0].sub,coupon:'',discount:0,delivery:0,deliveryMode:'En tienda',pay:'',layaway:false,
    status:credit?(init>=items[0].sub?'pagado':'credito'):'entregado',payments:credit&&init>0?[{amt:init,date:Date.now(),method:''}]:[],stockApplied:r.out,inStore:true,raw:''};
  ui.quick=null;
  saveOrder(o).then(function(){afterChange(800);toast(credit&&o.status==='credito'?'Venta a crédito registrada. '+o.customer+' debe '+usd(balance(o))+'.':'Venta registrada: '+k.qty+' × '+full(p)+(r.out.length?'. Inventario actualizado.':''))},function(){moveStock(r.out,1);renderAdmin();toast('No se pudo registrar la venta. Inténtalo de nuevo.')});
}

/* ---------- Guardado automático ---------- */
var saveTimer=null;
function typing(){return typingIn('#adminLayer')}
function scheduleSave(delay){if(!caps.canEdit){renderSaveState();return}clearTimeout(saveTimer);ui.saveErr=false;saveTimer=setTimeout(trySave,delay==null?2500:delay);renderSaveState()}
function trySave(){if(!dirty())return;if(ui.saving){clearTimeout(saveTimer);saveTimer=setTimeout(trySave,1200);return}publish()}
function saveStateHTML(){
  if(!caps.canEdit)return '<span class="save-chip">Solo lectura</span>';
  if(ui.saveErr)return '<button class="save-chip err-chip" data-act="publish">No se guardó · Reintentar</button>';
  if(ui.saving)return '<span class="save-chip">Guardando…</span>';
  if(dirty())return '<span class="save-chip">Guardando en un momento…</span>';
  return '<span class="save-chip ok-chip">✓ Todo guardado</span>';
}
function renderSaveState(){var e=document.getElementById('saveState');if(e)e.innerHTML=saveStateHTML()}

/* ---------- Panel de la dueña ---------- */
function dirty(){return JSON.stringify(S)!==publishedJSON}
function openAdmin(){ui.admin=true;ui.editing=null;startOrders();renderAdmin()}
var TABS=[['products','Productos'],['orders','Pedidos'],['cobrar','Por cobrar'],['stats','Ventas'],['promos','Promociones'],['cats','Categorías'],['settings','Ajustes']];
function renderAdmin(){
  var L=document.getElementById('adminLayer');
  if(!ui.admin){L.innerHTML='';return}
  var keep=L.querySelector('.admin-body'),sc=keep?keep.scrollTop:0;
  var es0=L.querySelector('.edit-sheet'),esc0=es0?es0.scrollTop:0;
  var st=S.settings;
  var h='<div class="admin" role="dialog" aria-label="Panel de administración"><div class="admin-top"><div class="wrap"><h2>Panel de la tienda</h2><span id="saveState" role="status">'+saveStateHTML()+'</span>'+
  '<a class="icon-btn" href="index.html" target="_blank" rel="noopener">Ver tienda</a>'+(DEMO?'':'<button class="icon-btn" data-act="logout">Salir</button>')+
  '<div class="tabs" role="tablist">'+TABS.map(function(t){var n=t[0]==='orders'?pendCount():0;return '<button role="tab" data-act="tab" data-v="'+t[0]+'" aria-selected="'+(ui.tab===t[0])+'">'+t[1]+(n?' <span class="tab-badge" aria-label="'+n+' pendientes">'+n+'</span>':'')+'</button>'}).join('')+'</div></div></div><div class="admin-body"><div class="wrap">';
  if(DEMO) h+='<div class="banner warn">Modo demostración: los cambios se guardan solo en este navegador y nadie más los ve. Para usar la tienda de verdad, conecta Supabase en <b>js/config.js</b> (mira el archivo LEEME).</div>';
  if(ui.tab==='products'||ui.tab==='settings'){
    if(!hasWa()) h+='<div class="banner warn">Falta el número de WhatsApp de la tienda. Sin él, los clientes no pueden enviar pedidos. Agrégalo en <b>Ajustes</b>.</div>';
    if(num(st.rate)>0&&st.rateDate&&st.rateDate<today()) h+='<div class="banner warn">La tasa en Bs es del '+shortDate(st.rateDate)+'. Actualízala en <b>Ajustes</b> para que los precios en Bs estén al día.</div>';
  }
  if(ui.tab==='products')h+=adminProducts();
  else if(ui.tab==='orders')h+=adminOrders();
  else if(ui.tab==='stats')h+=adminStats();
  else if(ui.tab==='cobrar')h+=adminCobrar();
  else if(ui.tab==='promos')h+=adminPromos();
  else if(ui.tab==='cats')h+=adminCats();
  else h+=adminSettings();
  h+='</div></div>';
  h+='</div>';
  if(ui.editing)h+=editForm();
  if(ui.quick)h+=quickForm();
  L.innerHTML=h;
  var nb=L.querySelector('.admin-body');if(nb)nb.scrollTop=sc;
  var es=L.querySelector('.edit-sheet');if(es)es.scrollTop=esc0;
}
function catOptions(sel,withAll){return (withAll?'<option value="all">Todas las categorías</option>':'')+S.categories.map(function(c){return '<option value="'+c.id+'"'+(sel===c.id?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')}
function adminProducts(){
  var q=ui.aQ.toLowerCase(),st=S.settings,samples=S.products.filter(function(p){return p.sample}).length;
  var h='<details class="panel"'+(st.demo||samples||!S.products.length?' open':'')+'><summary class="sum"><h3>PRIMEROS PASOS</h3></summary><ol class="steps">'+
   '<li>En <b>Ajustes</b>, escribe tu número de WhatsApp y la tasa del día.</li>'+
   '<li>Toca <b>+ Nuevo producto</b>: sube la foto, escribe marca, nombre y precio, toca las tallas que tienes y pon cuántas hay de cada una.</li>'+
   '<li>Los pedidos que hacen los clientes en la web llegan solos a <b>Pedidos</b> (y también a tu WhatsApp). Cuando el cliente te pague, toca <b>Pagado</b>: se descuenta solo del inventario.</li>'+
   '<li>Si vendes algo en la tienda física, toca <b>Vendí</b> en ese producto. Si te lo pagan después, elige <b>A crédito</b>.</li>'+
   '<li>En <b>Por cobrar</b> ves quién te debe. Cada vez que te paguen una parte, toca <b>Registrar abono</b>. Con el botón verde le recuerdas por WhatsApp.</li>'+
   '<li>Cuando llegue mercancía, abre el producto con el lápiz y sube la cantidad.</li>'+
   '<li>No tienes que guardar nada: los cambios se guardan solos en unos segundos.</li></ol></details>';
  if(samples)h+='<div class="banner row" style="justify-content:space-between">Hay '+samples+' productos de ejemplo en la tienda. '+(ui.confirmSamples?'<span class="row"><button class="sq confirm" data-act="del-samples-yes">Sí, borrar los '+samples+'</button><button class="btn btn-ghost btn-sm" data-act="del-samples-no">Cancelar</button></span>':'<button class="btn btn-ghost btn-sm" data-act="del-samples">Borrar los de ejemplo</button>')+'</div>';
  h+='<div class="a-tools"><button class="btn btn-gold" data-act="new-product">+ Nuevo producto</button>'+
  '<label class="search" style="flex:1 1 200px">'+ico('search')+'<input id="aQ" type="search" placeholder="Buscar en el inventario" value="'+esc(ui.aQ)+'" aria-label="Buscar en el inventario"></label>'+
  '<select class="select" id="aCat" aria-label="Filtrar categoría">'+catOptions(ui.aCat,true)+'</select></div>';
  h+='<div class="panel"><h3>AJUSTE RÁPIDO DE PRECIOS</h3><div class="row"><span class="hint">Subir o bajar en %</span><input class="input" id="bulkPct" type="number" step="1" placeholder="Ej: 10 o -5" style="width:130px" aria-label="Porcentaje"><span class="hint">en '+(ui.aCat==='all'?'todos los productos':esc(catById(ui.aCat).name))+'</span><button class="btn btn-ghost" data-act="bulk" style="height:44px">Aplicar</button></div></div>';
  var items=S.products.filter(function(p){return (ui.aCat==='all'||p.cat===ui.aCat)&&(!q||full(p).toLowerCase().indexOf(q)>=0)});
  h+='<div class="hint">'+items.length+' producto(s). Usa las flechas para cambiar el orden en la tienda.</div><div class="a-list">';
  items.forEach(function(p){
    var cd=ui.confirmDel===p.id;
    var flags=[!canSell(p)?'<b style="color:var(--danger)">Agotado</b>':'',esc(stockText(p)),isLow(p)?'Últimas unidades':'',p.isNew?'Novedad':'',p.featured?'Destacado':'',isOffer(p)?'Oferta':'',p.imgs.length?'':'Sin fotos',p.hidden?'Oculto':'',p.sample?'Ejemplo':''].filter(Boolean).join(' · ');
    h+='<div class="a-row'+(p.hidden?' hidden-p':'')+'"><div class="mini">'+miniHTML(p)+'</div>'+
    '<div style="min-width:0"><div class="a-name">'+esc(full(p))+'</div><div class="a-sub">'+esc(catById(p.cat).name)+' · '+flags+'</div></div>'+
    '<label class="a-price"><span class="hint">$</span><input type="number" min="0" step="0.5" value="'+num(p.price)+'" data-price="'+p.id+'" aria-label="Precio de '+esc(full(p))+'"></label>'+
    '<div class="a-acts">'+
      '<button class="sq" data-act="move" data-id="'+p.id+'" data-d="-1" aria-label="Subir">'+ico('up')+'</button>'+
      '<button class="sq" data-act="move" data-id="'+p.id+'" data-d="1" aria-label="Bajar">'+ico('down')+'</button>'+
      '<button class="sq'+(p.featured?' on':'')+'" data-act="feat" data-id="'+p.id+'" aria-label="Destacar" aria-pressed="'+!!p.featured+'">'+ico('star')+'</button>'+
      '<button class="sq txt vend" data-act="open-quick" data-id="'+p.id+'"'+(canSell(p)?'':' disabled')+'>Vendí</button>'+
      '<button class="sq txt" data-act="stock" data-id="'+p.id+'">'+(p.stock===false?'Activar':'Pausar')+'</button>'+
      '<button class="sq txt" data-act="dup" data-id="'+p.id+'">Duplicar</button>'+
      '<button class="sq" data-act="hide" data-id="'+p.id+'" aria-label="'+(p.hidden?'Mostrar':'Ocultar')+'">'+ico(p.hidden?'eyeoff':'eye')+'</button>'+
      '<button class="sq" data-act="edit" data-id="'+p.id+'" aria-label="Editar">'+ico('edit')+'</button>'+
      (cd?'<button class="sq confirm" data-act="del-yes" data-id="'+p.id+'">¿Eliminar?</button>':'<button class="sq danger" data-act="del" data-id="'+p.id+'" aria-label="Eliminar">'+ico('trash')+'</button>')+
    '</div></div>';
  });
  if(!items.length)h+='<div class="empty">No hay productos aquí todavía.</div>';
  return h+'</div>';
}
function adminOrders(){
  var h='<div class="row"><button class="btn btn-gold" data-act="o-quick">+ Venta en tienda</button></div>'+
  '<div class="banner">Los pedidos que los clientes hacen en la web llegan aquí solos como <b>Pendiente</b>. Cuando el cliente te pague, toca <b>Pagado</b>. Si se lo lleva y paga después, toca <b>A crédito</b>. Si no paga, toca <b>Cancelado</b>.</div>'+
  '<details class="panel"'+(ui.oParsed||ui.oPaste||ui.oErr?' open':'')+'><summary class="sum"><h3>¿UN PEDIDO NO APARECIÓ? PÉGALO AQUÍ</h3></summary><p class="hint" style="margin:0">Si un cliente te escribió por WhatsApp y su pedido no está en la lista, mantén presionado su mensaje, toca <b>Copiar</b> y pégalo aquí. </p>'+
  '<textarea class="input" id="oPaste" rows="5" placeholder="*OASIS STORE* - Nota de pedido&#10;N° OS-…" aria-label="Mensaje del pedido">'+esc(ui.oPaste)+'</textarea>'+
  (ui.oParsed?'':'<div class="row"><button class="btn btn-ghost btn-sm" data-act="o-read">Leer pedido</button>'+(ui.oErr?'<p class="err">'+esc(ui.oErr)+'</p>':'')+'</div>');
  if(ui.oParsed){var o=ui.oParsed,exists=o.code&&ui.orders.some(function(x){return x.code===o.code});
    h+='<div class="order" style="background:var(--bg)"><div style="min-width:0"><div class="o-code">'+esc(o.code||'Sin número')+'</div><div class="a-sub">'+esc(o.customer||'Cliente sin nombre')+' · '+fmtDate(new Date(o.date))+'</div></div><div class="o-total">'+usd(o.total)+'</div>'+
    '<div class="o-items">'+o.items.map(function(x){return x.qty+' × '+esc(x.name)+(x.opts?' ('+esc(x.opts)+')':'')}).join('<br>')+(o.coupon?'<br>Cupón '+esc(o.coupon)+': −'+usd(o.discount):'')+(o.layaway?'<br>Apartado con abono':'')+'</div>'+
    (function(){var mm=stockLines(o.items).miss;return mm.length?'<div class="o-items err">No encontré en el inventario: '+esc(mm.join(', '))+'. Eso no se descontará solo.</div>':''})()+
    '<div class="o-acts">'+(exists?'<span class="hint">Ya hay un pedido con este número; se va a actualizar.</span>':'')+'<button class="btn btn-gold btn-sm" data-act="o-save-paid">✓ Ya me pagó</button><button class="btn btn-ghost btn-sm" data-act="o-save">Todavía no ha pagado</button><button class="btn btn-ghost btn-sm" data-act="o-cancel">Cancelar</button></div></div>';
  }
  h+='</details>';
  if(ui.ordersErr)h+='<div class="banner warn">'+esc(ui.ordersErr)+'</div>';
  h+='<p class="hint" style="margin:0">Al marcar un pedido como <b>Pagado</b>, <b>Entregado</b>, <b>A crédito</b> o <b>Apartado</b> se descuenta del inventario. Si lo pasas a Pendiente o Cancelado, se devuelve.</p>';
  var counts={todos:ui.orders.length};STATUSES.forEach(function(s){counts[s]=ui.orders.filter(function(o){return o.status===s}).length});
  h+='<div class="chips">'+['todos'].concat(STATUSES).map(function(s){return '<button class="chip" data-act="o-filter" data-v="'+s+'" aria-pressed="'+(ui.oFilter===s)+'">'+(s==='todos'?'Todos':stLabel(s))+' · '+counts[s]+'</button>'}).join('')+'</div>';
  var arr=ui.orders.filter(function(o){return ui.oFilter==='todos'||o.status===ui.oFilter}).sort(function(a,b){return (b.date||0)-(a.date||0)});
  h+='<div class="a-list">';
  arr.forEach(function(o){h+=orderCardHTML(o)});
  if(!arr.length)h+='<div class="empty">'+(ui.orders.length?'No hay pedidos con este estado.':'Todavía no hay pedidos registrados. Pega arriba el primer mensaje que te llegue por WhatsApp.')+'</div>';
  return h+'</div>';
}
function orderCardHTML(o){
  return '<div class="order"><div style="min-width:0"><div class="o-code">'+esc(o.code||o.id)+' <span class="pill st-'+esc(o.status)+'">'+esc(stLabel(o.status))+'</span></div><div class="a-sub">'+esc(o.customer||'—')+(o.phone?' · '+esc(o.phone):'')+' · '+fmtDate(new Date(o.date||Date.now()))+'</div></div><div class="o-total">'+usd(o.total)+'</div>'+
    '<div class="o-items">'+(o.items||[]).map(function(x){return x.qty+' × '+esc(x.name)+(x.opts?' ('+esc(x.opts)+')':'')}).join(' · ')+(o.deliveryMode?'<br>'+esc(o.deliveryMode):'')+(o.pay?' · '+esc(o.pay):'')+(o.layaway&&o.status==='pendiente'?'<br><b>Pidió apartar con abono</b>: toca <b>Apartado</b>':'')+(o.coupon?' · Cupón '+esc(o.coupon):'')+(o.notes?'<br>Notas: '+esc(o.notes):'')+(o.source==='web'?'<br><span class="hint">Pedido hecho en la web</span>':'')+(o.stockApplied&&o.stockApplied.length?'<br><span style="color:var(--ok);font-weight:700">✓ Descontado del inventario</span>':'')+'</div>'+
    debtHTML(o)+'<div class="o-acts">'+STATUSES.map(function(s){return '<button class="st-btn'+(s==='pagado'&&o.status==='pendiente'&&!o.layaway?' st-go':'')+(s==='apartado'&&o.status==='pendiente'&&o.layaway?' st-go':'')+'" data-act="o-status" data-id="'+esc(o.id)+'" data-v="'+s+'" aria-pressed="'+(o.status===s)+'">'+stLabel(s)+'</button>'}).join('')+(o.phone?'<a class="st-btn" style="display:inline-flex;align-items:center;text-decoration:none;color:var(--wa)" target="_blank" rel="noopener" href="https://wa.me/'+vePhone(o.phone)+'">Escribirle</a>':'')+
    '<span style="flex:1"></span>'+(ui.oConfirm===o.id?'<button class="sq confirm" data-act="o-del-yes" data-id="'+esc(o.id)+'">¿Borrar el registro?</button>':'<button class="sq danger" data-act="o-del" data-id="'+esc(o.id)+'" aria-label="Eliminar pedido">'+ico('trash')+'</button>')+'</div></div>';
}
function adminCobrar(){
  var arr=ui.orders.filter(function(o){return isDebt(o)&&balance(o)>0}).sort(function(a,b){return (a.date||0)-(b.date||0)});
  var tot=arr.reduce(function(s,o){return s+balance(o)},0),who={};arr.forEach(function(o){who[(o.customer||'').toLowerCase()+'|'+digits(o.phone)]=1});
  var h='<div class="tiles tiles-2"><div class="tile"><small>Te deben</small><b>'+usd(tot)+'</b>'+(showBs()?'<span class="hint">'+bsVal(tot)+'</span>':'')+'</div><div class="tile"><small>Clientes con saldo</small><b>'+Object.keys(who).length+'</b></div></div>';
  h+='<p class="hint" style="margin:0">Aquí salen las ventas <b>A crédito</b> (el cliente se llevó la mercancía) y los <b>Apartados</b> (la mercancía se guarda hasta que termine de pagar) que todavía tienen saldo. Las más viejas salen primero. Para dar crédito: en <b>Pedidos</b> toca "A crédito" en el pedido, o usa <b>+ Venta en tienda</b> y elige "A crédito".</p>';
  if(ui.ordersErr)h+='<div class="banner warn">'+esc(ui.ordersErr)+'</div>';
  h+='<div class="a-list">'+arr.map(function(o){return '<div class="debt-age">'+esc(o.customer||'Cliente')+' · '+daysAgo(o.date)+'</div>'+orderCardHTML(o)}).join('')+'</div>';
  if(!arr.length)h+='<div class="empty">Nadie te debe por ahora.</div>';
  return h;
}
function adminStats(){
  var days=ui.period==='all'?0:parseInt(ui.period),from=days?Date.now()-days*864e5:0;
  var arr=ui.orders.filter(function(o){return (o.date||0)>=from});
  var valid=arr.filter(function(o){return countsSale(o.status)});
  var sales=valid.reduce(function(s,o){return s+num(o.total)},0),got=valid.reduce(function(s,o){return s+collected(o)},0),owed=valid.reduce(function(s,o){return s+balance(o)},0);
  var pendL=arr.filter(function(o){return o.status==='pendiente'}),pend=pendL.length,pendAmt=pendL.reduce(function(s,o){return s+num(o.total)},0);
  var prod={},brand={},cats={};
  valid.forEach(function(o){(o.items||[]).forEach(function(x){
    prod[x.name]=(prod[x.name]||0)+x.qty;
    var b=x.brand||'Sin marca';brand[b]=(brand[b]||0)+num(x.sub);
    var p=x.pid?prodById(x.pid):null,c=p?catById(p.cat).name:'Otros';cats[c]=(cats[c]||0)+num(x.sub);
  })});
  function bars(obj,fmt){var e=Object.keys(obj).map(function(k){return [k,obj[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,8),max=e.length?e[0][1]:1;
    if(!e.length)return '<p class="hint" style="margin:0">Sin ventas registradas en este periodo.</p>';
    return '<div class="bars">'+e.map(function(r){return '<div class="bar"><div class="lbl"><span>'+esc(r[0])+'</span><div class="track"><div class="fill" style="width:'+Math.max(4,r[1]/max*100)+'%"></div></div></div><div class="v">'+fmt(r[1])+'</div></div>'}).join('')+'</div>'}
  var h='<div class="chips">'+[['7','Últimos 7 días'],['30','Últimos 30 días'],['all','Últimos 300 pedidos']].map(function(p){return '<button class="chip" data-act="period" data-v="'+p[0]+'" aria-pressed="'+(ui.period===p[0])+'">'+p[1]+'</button>'}).join('')+'</div>';
  h+='<div class="tiles"><div class="tile"><small>Vendido</small><b>'+usd(sales)+'</b><span class="hint">'+valid.length+' venta(s)</span></div><div class="tile"><small>Cobrado</small><b>'+usd(got)+'</b></div><div class="tile"><small>Por cobrar</small><b>'+usd(owed)+'</b><span class="hint">crédito y apartados</span></div><div class="tile"><small>Por confirmar</small><b>'+pend+'</b><span class="hint">'+usd(pendAmt)+'</span></div></div>';
  if(pend)h+='<div class="banner warn">Tienes '+pend+' pedido(s) pendiente(s) por confirmar en la pestaña Pedidos.</div>';
  h+='<div class="two"><div class="panel"><h3>MÁS VENDIDOS (UNIDADES)</h3>'+bars(prod,function(v){return v})+'</div><div class="panel"><h3>VENTAS POR MARCA</h3>'+bars(brand,usd)+'</div></div>';
  h+='<div class="panel"><h3>VENTAS POR COLECCIÓN</h3>'+bars(cats,usd)+'</div>';
  h+='<p class="hint" style="margin:0">"Vendido" cuenta lo marcado como Pagado, Entregado, A crédito o Apartado, incluidas las ventas en tienda. "Cobrado" es el dinero que ya recibiste (incluidos los abonos). "Por confirmar" son pedidos de la web que todavía no te han pagado.</p>';
  return h;
}
function adminPromos(){
  var st=S.settings;
  var h='<div class="panel"><h3>BANNER DE TEMPORADA</h3><label class="toggle"><input type="checkbox" data-s="banner.on"'+(st.banner.on?' checked':'')+'>Mostrar franja arriba de la página</label>'+
  '<div class="field"><label for="sBanner">Texto</label><input class="input" id="sBanner" data-s="banner.text" value="'+esc(st.banner.text)+'" placeholder="Ej: Llegó lo nuevo de Tommy para diciembre · Delivery gratis en el Centro"></div></div>';
  h+='<div class="panel"><h3>CUPONES DE DESCUENTO</h3><p class="hint" style="margin:0">El cliente escribe el código en su bolsa y el descuento sale en la nota de WhatsApp. Columnas: código, tipo (% o $), valor, vence, compra mínima.</p><div class="a-list">';
  st.coupons.forEach(function(c,i){
    h+='<div class="cp-row"><input class="input code-in" data-cp="'+i+'" data-f="code" value="'+esc(c.code)+'" placeholder="CÓDIGO" aria-label="Código">'+
    '<select class="input" data-cp="'+i+'" data-f="type" aria-label="Tipo de descuento"><option value="pct"'+(c.type!=='amt'?' selected':'')+'>%</option><option value="amt"'+(c.type==='amt'?' selected':'')+'>$</option></select>'+
    '<input class="input" data-cp="'+i+'" data-f="value" type="number" min="0" step="1" value="'+num(c.value)+'" aria-label="Valor del descuento">'+
    '<input class="input" data-cp="'+i+'" data-f="until" type="date" value="'+esc(c.until||'')+'" aria-label="Fecha de vencimiento">'+
    '<input class="input" data-cp="'+i+'" data-f="min" type="number" min="0" step="1" value="'+(num(c.min)||'')+'" placeholder="Mín. $" aria-label="Compra mínima en $">'+
    '<label class="toggle" style="font-size:13px"><input type="checkbox" data-cp="'+i+'" data-f="on"'+(c.on!==false?' checked':'')+'>Activo</label>'+
    '<button class="sq danger" data-act="cp-del" data-i="'+i+'" aria-label="Quitar cupón">'+ico('trash')+'</button></div>';
  });
  if(!st.coupons.length)h+='<p class="hint" style="margin:0">No hay cupones. Mientras no haya uno activo, la bolsa no muestra el campo de cupón.</p>';
  h+='</div><button class="btn btn-ghost btn-sm" data-act="cp-add" style="align-self:flex-start">+ Nuevo cupón</button></div>';
  h+='<div class="panel"><h3>APARTADO CON ABONO</h3><label class="toggle"><input type="checkbox" data-s="layaway.on"'+(st.layaway.on?' checked':'')+'>Permitir que el cliente pida apartar con abono</label>'+
  '<div class="field" style="max-width:220px"><label for="sLay">Abono sugerido (%)</label><input class="input" id="sLay" data-s="layaway.pct" type="number" min="0" max="100" step="5" value="'+num(st.layaway.pct)+'"></div></div>';
  h+='<div class="panel"><h3>RESEÑAS DE CLIENTES</h3><p class="hint" style="margin:0">Agrega comentarios reales que te hayan mandado tus clientes, con su permiso. Puedes subir la foto que te enviaron con su compra. La sección aparece en la tienda cuando hay al menos una reseña con nombre y texto.</p><div class="a-list">';
  st.reviews.forEach(function(r,i){
    h+='<div class="rv-row"><div style="display:flex;flex-direction:column;gap:4px"><div class="mini">'+(r.img?'<img src="'+esc(r.img)+'" alt="">':ico('heart'))+'</div>'+(caps.canEdit?'<label class="link-oasis" style="cursor:pointer;font-size:12px">Subir foto<input type="file" accept="image/*" data-rvimg="'+i+'" hidden></label>':'')+(r.img?'<button class="link-btn" data-act="rv-noimg" data-i="'+i+'">Quitar foto</button>':'')+'</div>'+
    '<div style="display:flex;flex-direction:column;gap:8px;min-width:0"><div class="two"><input class="input" data-rv="'+i+'" data-f="name" value="'+esc(r.name)+'" placeholder="Nombre del cliente" aria-label="Nombre del cliente"><select class="input" data-rv="'+i+'" data-f="stars" aria-label="Estrellas">'+[5,4,3,2,1].map(function(n){return '<option value="'+n+'"'+((parseInt(r.stars)||5)===n?' selected':'')+'>'+n+' estrellas</option>'}).join('')+'</select></div>'+
    '<textarea class="input" data-rv="'+i+'" data-f="text" placeholder="Lo que dijo el cliente" aria-label="Comentario">'+esc(r.text)+'</textarea></div>'+
    '<button class="sq danger" data-act="rv-del" data-i="'+i+'" aria-label="Quitar reseña">'+ico('trash')+'</button></div>';
  });
  h+='</div><button class="btn btn-ghost btn-sm" data-act="rv-add" style="align-self:flex-start">+ Agregar reseña</button></div>';
  return h;
}
var CAT_ICONS=['caballeros','damas','pantalon','zapatos','ninos','medias','gorras','accesorios','collares','anillo','lentes','reloj','carteras','mochila','perfumes','maquillaje','velas','termo','taza','llavero','bano','deporte','regalo','star'];
var CAT_SIZES=[['caballeros','Ropa (S, M, L…)'],['zapatos','Zapatos (5 al 13)'],['ninos','Ropa de niños'],['gorras','Gorras (Ajustable, Única)'],['none','Sin talla']];
function iconPicker(sel,act,extra){return '<div class="chips small">'+CAT_ICONS.map(function(k){return '<button type="button" class="chip" style="padding:6px 8px" data-act="'+act+'" data-v="'+k+'"'+(extra||'')+' aria-label="Dibujito '+k+'" aria-pressed="'+(sel===k)+'">'+ico(k)+'</button>'}).join('')+'</div>'}
function adminCats(){
  var nc=ui.newCat=ui.newCat||{name:'',icon:'star',sizes:'none'};ui.subDraft=ui.subDraft||{};
  var h='<div class="hint">Cada categoría es un círculo de La caravana. Dentro de cada una puedes crear <b>secciones</b> (ej: en Caballeros: Chemises, Franelas, Jeans). Toca el dibujito para cambiarlo.</div><div class="a-list">';
  S.categories.forEach(function(c,i){
    var n=S.products.filter(function(p){return p.cat===c.id}).length,open=ui.subOpen===i;
    h+='<div class="a-row'+(c.hidden?' hidden-p':'')+'" style="grid-template-columns:52px minmax(0,1fr) auto"><button type="button" class="mini" style="border:0;cursor:pointer" data-act="cicon-open" data-i="'+i+'" aria-label="Cambiar dibujito">'+ico(c.icon)+'</button>'+
    '<div style="min-width:0"><input class="input" data-catname="'+c.id+'" value="'+esc(c.name)+'" aria-label="Nombre de la categoría"><div class="a-sub" style="margin-top:4px">'+n+' producto(s) · <button type="button" class="link-oasis" data-act="sub-open" data-i="'+i+'">'+(c.subs.length?c.subs.length+' sección(es)':'Agregar secciones')+(open?' ▲':' ▼')+'</button></div></div>'+
    '<div class="a-acts"><button class="sq" data-act="cmove" data-i="'+i+'" data-d="-1" aria-label="Subir">'+ico('up')+'</button><button class="sq" data-act="cmove" data-i="'+i+'" data-d="1" aria-label="Bajar">'+ico('down')+'</button>'+
    '<button class="sq" data-act="chide" data-i="'+i+'" aria-label="'+(c.hidden?'Mostrar':'Ocultar')+'">'+ico(c.hidden?'eyeoff':'eye')+'</button>'+
    '<button class="sq danger" data-act="cdel" data-i="'+i+'" aria-label="Borrar categoría">'+ico('trash')+'</button></div></div>';
    if(open){
      h+='<div class="panel sub-panel"><h3>SECCIONES DE '+esc(c.name.toUpperCase())+'</h3>';
      c.subs.forEach(function(s,k){var sc=S.products.filter(function(p){return p.cat===c.id&&p.sub===s.id}).length;
        h+='<div class="sub-row"><input class="input" data-subname="'+i+':'+k+'" value="'+esc(s.name)+'" aria-label="Nombre de la sección"><span class="a-sub">'+sc+'</span>'+
        '<button class="sq" data-act="sub-move" data-i="'+i+'" data-k="'+k+'" data-d="-1" aria-label="Subir">'+ico('up')+'</button>'+
        '<button class="sq danger" data-act="sub-del" data-i="'+i+'" data-k="'+k+'" aria-label="Borrar sección">'+ico('trash')+'</button></div>';});
      if(!c.subs.length)h+='<p class="hint" style="margin:0">Todavía no hay secciones. Escribe una abajo.</p>';
      h+='<div class="combo"><input class="input" data-subnew="'+i+'" value="'+esc(ui.subDraft[i]||'')+'" placeholder="Ej: Chemises" maxlength="30"><button class="btn btn-gold btn-sm" data-act="sub-add" data-i="'+i+'">+ Agregar</button></div>'+
      '<p class="hint" style="margin:0">Para poner un producto en una sección, ábrelo con el lápiz y elige la Sección.</p></div>';
    }
    if(ui.catIcon===i)h+='<div class="panel" style="margin:0 0 6px">'+iconPicker(c.icon,'cicon-set',' data-i="'+i+'"')+'</div>';
    if(ui.confirmCat===i)h+='<div class="banner'+(n?' warn':'')+' row" style="justify-content:space-between">'+(n?'«'+esc(c.name)+'» tiene '+n+' producto(s). Pásalos a otra categoría (con el lápiz de cada producto) antes de borrarla. <button class="btn btn-ghost btn-sm" data-act="cdel-no">Entendido</button>':'¿Borrar «'+esc(c.name)+'»? <span class="row"><button class="sq confirm" data-act="cdel-yes" data-i="'+i+'">Sí, borrar</button><button class="btn btn-ghost btn-sm" data-act="cdel-no">Cancelar</button></span>')+'</div>';
  });
  h+='</div><div class="panel"><h3>NUEVA CATEGORÍA</h3>'+
  '<div class="field"><label for="ncName">Nombre</label><input class="input" id="ncName" value="'+esc(nc.name)+'" placeholder="Ej: Lentes, Uniformes, Mochilas" maxlength="30"></div>'+
  '<div class="field"><label>Dibujito</label>'+iconPicker(nc.icon,'nc-icon')+'</div>'+
  '<div class="field"><label for="ncSizes">¿Qué tallas usa?</label><select class="input" id="ncSizes">'+CAT_SIZES.map(function(o){return '<option value="'+o[0]+'"'+(nc.sizes===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></div>'+
  (ui.ncErr?'<p class="err" style="margin:0">'+esc(ui.ncErr)+'</p>':'')+
  '<button class="btn btn-gold" data-act="nc-add" style="align-self:flex-start">+ Agregar categoría</button></div>';
  return h;
}
function adminSettings(){
  var st=S.settings;
  var h='<div class="panel"><h3>WHATSAPP Y TIENDA</h3><div class="two">'+
  '<div class="field"><label for="sWa">WhatsApp de la tienda (con código de país)</label><input class="input" id="sWa" data-s="whatsapp" value="'+esc(st.whatsapp)+'" placeholder="58 414 123 4567" inputmode="tel"><span class="hint">Aquí llegan los pedidos. Ej: 584141234567</span></div>'+
  '<div class="field"><label for="sIg">Instagram</label><input class="input" id="sIg" data-s="instagram" value="'+esc(st.instagram)+'" placeholder="@oasisstore"></div>'+
  '<div class="field"><label for="sAddr">Dirección para retiro</label><input class="input" id="sAddr" data-s="address" value="'+esc(st.address)+'"></div>'+
  '<div class="field"><label for="sHours">Horario</label><input class="input" id="sHours" data-s="hours" value="'+esc(st.hours)+'" placeholder="Lun a Sáb · 9:00 a 6:00"></div>'+
  '<div class="field"><label for="sCity">Ciudad</label><input class="input" id="sCity" data-s="city" value="'+esc(st.city)+'"></div></div></div>';
  h+='<div class="panel"><h3>TASA EN BOLÍVARES</h3><div class="row"><div class="field" style="width:200px"><label for="sRate">Bs por cada $</label><input class="input" id="sRate" data-s="rate" type="number" step="0.01" min="0" value="'+num(st.rate)+'"></div>'+
  '<label class="toggle"><input type="checkbox" data-s="showBs"'+(st.showBs?' checked':'')+'>Mostrar precios en Bs como referencia</label></div>'+
  '<span class="hint">'+(st.rateDate?'Última actualización: '+shortDate(st.rateDate)+'. ':'')+'Los clientes ven la fecha de la tasa junto a los precios. Los precios se guardan en $.</span></div>';
  h+='<div class="panel"><h3>ZONAS DE DELIVERY</h3><div class="a-list">'+st.zones.map(function(z,i){return '<div class="zone"><input class="input" data-zone="'+i+'" data-f="name" value="'+esc(z.name)+'" aria-label="Zona"><input class="input" data-zone="'+i+'" data-f="price" type="number" step="0.5" min="0" value="'+num(z.price)+'" aria-label="Costo en $"><button class="sq danger" data-act="zdel" data-i="'+i+'" aria-label="Quitar zona">'+ico('trash')+'</button></div>'}).join('')+
  '</div><button class="btn btn-ghost btn-sm" data-act="zadd" style="align-self:flex-start">+ Agregar zona</button></div>';
  h+='<div class="panel"><h3>MÉTODOS DE PAGO</h3><div class="field"><label for="sPay">Separados por coma (se coordinan por WhatsApp)</label><input class="input" id="sPay" data-s="payments" value="'+esc(st.payments.join(', '))+'"></div></div>';
  h+='<div class="panel"><label class="toggle"><input type="checkbox" data-s="demo"'+(st.demo?' checked':'')+'>Mostrar aviso de "catálogo de muestra" a los clientes</label></div>';
  return h;
}
function imgsHTML(){
  var p=ui.editing;
  return p.imgs.map(function(src,i){return '<div class="img-cell"><div class="mini"><img src="'+esc(src)+'" alt="Foto '+(i+1)+'"></div>'+(i===0?'<span class="first">Portada</span>':'')+
    '<div class="acts"><button type="button" data-act="img-move" data-i="'+i+'" data-d="-1" aria-label="Mover a la izquierda">‹</button><button type="button" data-act="img-del" data-i="'+i+'" aria-label="Quitar foto">×</button><button type="button" data-act="img-move" data-i="'+i+'" data-d="1" aria-label="Mover a la derecha">›</button></div></div>'}).join('')+
    (caps.canEdit?'<label class="add-img">+ Subir fotos<input type="file" accept="image/*" multiple id="eFile" hidden></label>':'');
}
function brandNames(){var o={};S.products.forEach(function(p){if(p.brand)o[p.brand]=1});return Object.keys(o).sort()}
var PRESETS={zapatos:['5','5.5','6','6.5','7','7.5','8','8.5','9','9.5','10','10.5','11','12','13'],caballeros:['XS','S','M','L','XL','XXL'],damas:['XS','S','M','L','XL'],ninos:['2','4','6','8','10','12','14','10C','11C','12C','13C','1Y','2Y','3Y'],medias:['S','M','L','Única'],gorras:['Ajustable','Única']};
function sizeOrder(p){var pre=PRESETS[sizeKey(p.cat)]||[];return pre.concat(p.sizes.filter(function(s){return pre.indexOf(s)<0}))}
function stockHTML(){
  var p=ui.editing,opts=sizeOrder(p);
  var h='<div class="opt-label"><span>Tallas que tienes</span></div>'+
   (opts.length?'<div class="chips small">'+opts.map(function(sz){return '<button type="button" class="chip" data-act="sz-toggle" data-v="'+esc(sz)+'" aria-pressed="'+(p.sizes.indexOf(sz)>=0)+'">'+esc(sz)+'</button>'}).join('')+'</div>':'<p class="hint" style="margin:0">Este tipo de producto normalmente no lleva talla. Si lleva, escríbela abajo.</p>')+
   '<div class="combo"><input class="input" id="eSizeNew" placeholder="Otra talla (ej. 42 o 7.5)" aria-label="Agregar otra talla"><button type="button" class="btn btn-ghost" data-act="sz-custom" style="height:44px">Agregar</button></div>'+
   '<label class="toggle"><input type="checkbox" id="eTrack"'+(p.track?' checked':'')+'>Llevar la cuenta de cuántas tengo</label>';
  if(p.track){
    var keys=p.sizes.length?p.sizes:['_'];
    h+='<div class="stock-list">'+keys.map(function(k){var n=parseInt(p.qty[k])||0;return '<div class="stock-row'+(n<=0?' zero':'')+'"><span>'+(k==='_'?'Cantidad que tienes':'Talla <b>'+esc(k)+'</b>')+(n<=0?' · <span class="err">agotada</span>':'')+'</span><div class="qty"><button type="button" data-act="sq-d" data-k="'+esc(k)+'" data-d="-1" aria-label="Menos">−</button><input type="number" min="0" inputmode="numeric" class="qty-in" data-qty="'+esc(k)+'" value="'+n+'" aria-label="Cantidad'+(k==='_'?'':' talla '+esc(k))+'"><button type="button" data-act="sq-d" data-k="'+esc(k)+'" data-d="1" aria-label="Más">+</button></div></div>'}).join('')+'</div>'+
     '<p class="hint" style="margin:0">Cuando marques un pedido como pagado o registres una venta en tienda, se descuenta solo. Al llegar a 0 sale como agotado.</p>';
  } else h+='<p class="hint" style="margin:0">Sin contar, el producto se muestra siempre disponible hasta que lo pauses.</p>';
  return h;
}
function editForm(){
  var p=ui.editing;
  var others=S.products.filter(function(x){return x.id!==p.id});
  return '<div class="scrim" style="z-index:90" data-act="close-edit"><div class="sheet edit-sheet" role="dialog" aria-modal="true" style="width:min(680px,100%)"><button class="icon-btn sheet-close" data-act="close-edit" aria-label="Cerrar">'+ico('close')+'</button><form class="edit-form" id="editForm">'+
  '<h2>'+(prodById(p.id)?'Editar producto':'Nuevo producto')+'</h2>'+
  '<div class="field"><label>Fotos (la primera es la portada)</label><div class="imgs" id="eImgs">'+imgsHTML()+'</div>'+
  (caps.canEdit?'<span class="hint">Puedes tomar la foto con el teléfono o elegirla de la galería.</span>':'<span class="hint">La subida de fotos funciona en la página publicada con permiso de edición. Mientras tanto puedes pegar enlaces de fotos.</span><div class="combo"><input class="input" id="eImgUrl" placeholder="Pega el enlace de una foto" aria-label="Enlace de una foto"><button type="button" class="btn btn-ghost" data-act="img-url" style="height:44px">Agregar</button></div>')+'</div>'+
  '<div class="two"><div class="field"><label for="eBrand">Marca</label><input class="input" id="eBrand" list="brandList" value="'+esc(p.brand)+'" placeholder="Nike, Adidas, Tommy Hilfiger…"><datalist id="brandList">'+brandNames().map(function(b){return '<option value="'+esc(b)+'"></option>'}).join('')+'</datalist></div>'+
  '<div class="field"><label for="eName">Nombre del producto</label><input class="input" id="eName" value="'+esc(p.name)+'" placeholder="Air Force 1" required></div>'+
  '<div class="field"><label for="eCat">Categoría</label><select class="input" id="eCat">'+catOptions(p.cat)+'</select></div>'+
  '<div class="field" id="eSubBox">'+subSelectHTML(p)+'</div>'+
  '<div class="field"><label for="ePrice">Precio ($)</label><input class="input" id="ePrice" type="number" step="0.5" min="0" inputmode="decimal" value="'+(num(p.price)||'')+'" placeholder="0.00" required></div></div>'+
  '<div class="field"><label for="eColors">Colores o aromas (opcional, separados por coma)</label><input class="input" id="eColors" value="'+esc(p.colors.join(', '))+'" placeholder="Blanco, Negro"></div>'+
  '<div class="panel" style="background:var(--bg)"><h3>INVENTARIO</h3><div id="eStockBox" style="display:flex;flex-direction:column;gap:10px">'+stockHTML()+'</div></div>'+
  '<details class="more"><summary class="sum"><b>Más opciones</b> <span class="hint">(oferta, descripción, novedad…)</span></summary><div class="more-body">'+
  '<div class="two"><div class="field"><label for="eOld">Precio anterior ($, para mostrar oferta)</label><input class="input" id="eOld" type="number" step="0.5" min="0" value="'+(num(p.old)||'')+'"></div>'+
  '<div class="field"><label for="eTag">Etiqueta</label><input class="input" id="eTag" value="'+esc(p.tag)+'" placeholder="Nuevo, Oferta, Importado…"></div></div>'+
  '<div class="field"><label for="eDesc">Descripción</label><textarea class="input" id="eDesc">'+esc(p.desc)+'</textarea></div>'+
  '<div class="row"><label class="toggle"><input type="checkbox" id="eNew"'+(p.isNew?' checked':'')+'>Novedad</label><label class="toggle"><input type="checkbox" id="eFeat"'+(p.featured?' checked':'')+'>Destacado</label><label class="toggle"><input type="checkbox" id="eLow"'+(p.low?' checked':'')+'>Mostrar "Últimas unidades"</label><label class="toggle"><input type="checkbox" id="ePause"'+(p.stock===false?' checked':'')+'>Pausar (sale como agotado)</label></div>'+
  '<div class="field"><label>Completa el look (hasta 4 productos que combinen)</label><div class="look-pick"><div class="chips small">'+others.map(function(x){return '<button type="button" class="chip" data-act="look-toggle" data-v="'+x.id+'" aria-pressed="'+(p.look.indexOf(x.id)>=0)+'">'+esc(full(x))+'</button>'}).join('')+'</div></div><span class="hint">Si no eliges ninguno, la tienda sugiere productos de la misma marca o destacados.</span></div>'+
  '</div></details>'+
  '<p class="err" id="eErr" role="alert" hidden></p>'+
  '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-act="close-edit">Cancelar</button><button class="btn btn-gold" type="submit">Guardar producto</button></div>'+
  '</form></div></div>';
}
function subSelectHTML(p){var subs=catById(p.cat).subs||[];
  if(!subs.length)return '<label>Sección</label><span class="hint" style="margin:0">Esta categoría no tiene secciones. Puedes crearlas en la pestaña Categorías.</span>';
  return '<label for="eSub">Sección</label><select class="input" id="eSub"><option value="">Sin sección</option>'+subs.map(function(s){return '<option value="'+s.id+'"'+(p.sub===s.id?' selected':'')+'>'+esc(s.name)+'</option>'}).join('')+'</select>';}
function saveEdit(){
  var p=ui.editing,g=function(id){return document.getElementById(id)},e=g('eErr');
  var name=g('eName').value.trim(),price=num(g('ePrice').value);
  if(!name){e.textContent='Escribe el nombre del producto.';e.hidden=false;return}
  if(!(price>0)){e.textContent='Escribe el precio del producto.';e.hidden=false;return}
  p.brand=g('eBrand').value.trim();p.name=name;p.cat=g('eCat').value;p.sub=g('eSub')?g('eSub').value:'';p.price=price;p.colors=list(g('eColors').value);
  p.old=num(g('eOld').value)||0;p.tag=g('eTag').value.trim();p.desc=g('eDesc').value.trim();
  p.isNew=g('eNew').checked;p.featured=g('eFeat').checked;p.low=g('eLow').checked;p.stock=!g('ePause').checked;
  var keys=p.sizes.length?p.sizes:['_'],nq={};keys.forEach(function(k){nq[k]=Math.max(0,parseInt(p.qty[k])||0)});p.qty=nq;
  p.sample=false;
  var ex=prodById(p.id);
  if(ex){for(var k in p)ex[k]=p[k]}else S.products.unshift(p);
  ui.editing=null;afterChange();toast('Producto guardado');
}
function afterChange(delay){renderAdmin();if(PAGE==='tienda')renderAll();scheduleSave(delay==null?1200:delay)}
function downscale(file,max){
  return new Promise(function(res,rej){
    var img=new Image(),url=URL.createObjectURL(file);
    img.onload=function(){var s=Math.min(1,(max||1200)/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(function(b){b?res(b):rej(new Error('img'))},'image/webp',.85)};
    img.onerror=function(){rej(new Error('img'))};img.src=url;});
}
function uploadImage(file){return downscale(file,DEMO?700:1200).then(function(blob){return API.uploadImage(blob)})}
function publish(){
  if(ui.saving||!caps.canEdit)return;
  ui.saving=true;ui.saveErr=false;renderSaveState();
  var snap=JSON.stringify(S);
  if(!DEMO&&snap.length>900000)toast('El catálogo está muy grande. Usa fotos subidas (no pegadas) y borra productos viejos.');
  API.saveStore(JSON.parse(snap)).then(function(){publishedJSON=snap;ui.saving=false;if(!DEMO)store('oasis-cache',JSON.parse(snap));renderSaveState();if(dirty())scheduleSave(600)},
    function(e){ui.saving=false;ui.saveErr=true;renderSaveState();
      var denied=e&&(e.code==='42501'||/row-level|permission/i.test(e.message||''));
      toast(denied?'Esta cuenta no tiene permiso para guardar cambios.':'No se pudo guardar. Revisa tu conexión y toca Reintentar.')});
}

/* ---------- Eventos ---------- */
document.addEventListener('click',function(ev){
  var el=ev.target.closest('[data-act]');if(!el)return;
  var a=el.getAttribute('data-act'),id=el.getAttribute('data-id'),v=el.getAttribute('data-v'),ii=parseInt(el.getAttribute('data-i')),d=parseInt(el.getAttribute('data-d'));
  if((a==='close-layer'||a==='close-edit'||a==='close-guide'||a==='close-quick')&&el.classList.contains('scrim')&&ev.target!==el)return;
  var st=S.settings;
  switch(a){
    case 'brand':ui.brand=v;renderRails();renderGrid();break;
    case 'sub':ui.sub=v;ui.brand='';renderGrid();break;
    case 'cat':ui.cat=id;ui.sub='';ui.brand='';renderCats();renderRails();renderGrid();document.getElementById('catalogo').scrollIntoView({behavior:'smooth',block:'start'});break;
    case 'focus-search':document.getElementById('catalogo').scrollIntoView({behavior:'smooth'});setTimeout(function(){document.getElementById('q').focus()},350);break;
    case 'fav':var fi=favs.indexOf(id);if(fi>=0)favs.splice(fi,1);else favs.push(id);store('oasis-favs',favs);renderRails();renderGrid();break;
    case 'product':openProduct(id);break;
    case 'pick':var k=el.getAttribute('data-k');ui.sel[k]=ui.sel[k]===v?'':v;ui.err='';if(k==='size'){var a2=avail(prodById(ui.product),ui.sel.size);if(a2>0&&ui.sel.qty>a2)ui.sel.qty=a2}renderProduct();break;
    case 'qty':ui.sel.qty=Math.max(1,Math.min(20,avail(prodById(ui.product),ui.sel.size),ui.sel.qty+d));renderProduct();break;
    case 'add':addToCart();break;
    case 'share':copyText(location.href.split('#')[0]+'#p-'+ui.product,'Enlace copiado. Compártelo por WhatsApp o Instagram.');break;
    case 'guide':openGuide();break;
    case 'guide-tab':ui.guide=v;renderGuide();break;
    case 'close-guide':closeGuide();break;
    case 'close-layer':ui.product=null;ui.cart=false;ui.err='';document.getElementById('layer').innerHTML='';break;
    case 'open-cart':ui.cart=true;ui.err='';ui.product=null;renderCart();refreshStore();break;
    case 'rm':cart=cart.filter(function(c){return c.key!==el.getAttribute('data-key')});store('oasis-cart',cart);renderBadge();renderCart(true);break;
    case 'cqty':cart.forEach(function(c){if(c.key===el.getAttribute('data-key'))var pp=prodById(c.id);c.qty=Math.max(1,Math.min(20,pp?avail(pp,c.size):20,c.qty+d))});store('oasis-cart',cart);renderBadge();renderCart(true);break;
    case 'mode':buyer.mode=v;store('oasis-buyer',buyer);ui.err='';renderCart(true);break;
    case 'pay':buyer.pay=buyer.pay===v?'':v;store('oasis-buyer',buyer);renderCart(true);break;
    case 'coupon':
      if(buyer.coupon&&totals().coupon){buyer.coupon='';couponDraft=''}else{couponDraft=(document.getElementById('couponIn').value||'').trim().toUpperCase();buyer.coupon=couponDraft}
      store('oasis-buyer',buyer);renderCart(true);break;
    case 'send':var er=validate();if(er){ev.preventDefault();ui.err=er;renderCart(true);return}
      sendOrderRecord();ui.sent=true;ui.err='';setTimeout(function(){renderCart(true);toast('Abriendo WhatsApp con tu pedido…')},50);break;
    case 'copy-order':var er2=validate();if(er2&&er2.indexOf('WhatsApp')<0){ui.err=er2;renderCart(true);return}copyText(buildMessage(),'Nota de pedido copiada');break;
    case 'clear-cart':cart=[];buyer.code='';buyer.coupon='';couponDraft='';store('oasis-cart',cart);store('oasis-buyer',buyer);ui.sent=false;renderBadge();renderCart();break;
    case 'open-admin':openAdmin();break;
    case 'close-admin':ui.admin=false;renderAdmin();break;
    case 'tab':ui.tab=v;if(v==='orders'||v==='stats')loadOrders(true);ui.confirmDel=null;ui.oConfirm=null;renderAdmin();break;
    case 'new-product':ui.editing={id:uid(),brand:'',cat:ui.aCat==='all'?S.categories[0].id:ui.aCat,name:'',price:0,old:0,sizes:[],qty:{_:1},track:true,colors:[],look:[],desc:'',tag:'',imgs:[],stock:true,featured:false,low:false,isNew:true};renderAdmin();setTimeout(function(){var n=document.getElementById('eBrand');if(n)n.focus()},30);break;
    case 'edit':ui.editing=JSON.parse(JSON.stringify(prodById(id)));renderAdmin();break;
    case 'close-edit':ui.editing=null;renderAdmin();break;
    case 'img-del':ui.editing.imgs.splice(ii,1);document.getElementById('eImgs').innerHTML=imgsHTML();break;
    case 'img-move':var j=ii+d,im=ui.editing.imgs;if(j>=0&&j<im.length){var t0=im[ii];im[ii]=im[j];im[j]=t0;document.getElementById('eImgs').innerHTML=imgsHTML()}break;
    case 'img-url':var u=document.getElementById('eImgUrl').value.trim();if(/^(https:\/\/|\/_blob\/)/.test(u)){ui.editing.imgs.push(u);document.getElementById('eImgUrl').value='';document.getElementById('eImgs').innerHTML=imgsHTML()}else toast('Pega un enlace que empiece por https://');break;
    case 'sz-toggle':var E=ui.editing,zi=E.sizes.indexOf(v);if(zi>=0){E.sizes.splice(zi,1);delete E.qty[v]}else{E.sizes.push(v);if(E.qty[v]==null)E.qty[v]=1;var ord=sizeOrder(E);E.sizes.sort(function(x,y){return ord.indexOf(x)-ord.indexOf(y)})}document.getElementById('eStockBox').innerHTML=stockHTML();break;
    case 'sz-custom':var nv=(document.getElementById('eSizeNew').value||'').trim();if(!nv)break;var E2=ui.editing;if(E2.sizes.indexOf(nv)<0){E2.sizes.push(nv);if(E2.qty[nv]==null)E2.qty[nv]=1}document.getElementById('eStockBox').innerHTML=stockHTML();break;
    case 'sq-d':var kk=el.getAttribute('data-k'),E3=ui.editing;E3.qty[kk]=Math.max(0,(parseInt(E3.qty[kk])||0)+d);document.getElementById('eStockBox').innerHTML=stockHTML();break;
    case 'dup':var src=prodById(id),cp2=JSON.parse(JSON.stringify(src));cp2.id=uid();cp2.name=src.name+' (copia)';cp2.sample=false;cp2.look=[];ui.editing=cp2;renderAdmin();toast('Cambia lo que necesites y toca Guardar');break;
    case 'open-quick':openQuick(id);break;
    case 'close-quick':ui.quick=null;renderAdmin();break;
    case 'qk-pick':ui.quick.pid=id;ui.quick.size='';ui.quick.qty=1;var qp=prodById(id),qf=qp.sizes.filter(function(x){return !sizeSold(qp,x)});if(qf.length===1)ui.quick.size=qf[0];renderAdmin();break;
    case 'qk-change':ui.quick.pid='';renderAdmin();break;
    case 'qk-size':ui.quick.size=v;var qa=avail(prodById(ui.quick.pid),v);if(ui.quick.qty>qa)ui.quick.qty=Math.max(1,qa);renderAdmin();break;
    case 'qk-qty':var qp2=prodById(ui.quick.pid);ui.quick.qty=Math.max(1,Math.min(50,avail(qp2,ui.quick.size),ui.quick.qty+d));renderAdmin();break;
    case 'qk-save':saveQuick();break;
    case 'del-samples':ui.confirmSamples=true;renderAdmin();break;
    case 'del-samples-no':ui.confirmSamples=false;renderAdmin();break;
    case 'del-samples-yes':var gone2={};S.products.forEach(function(p){if(p.sample)gone2[p.id]=1});S.products=S.products.filter(function(p){return !gone2[p.id]});S.products.forEach(function(p){p.look=p.look.filter(function(x){return !gone2[x]})});st.demo=false;ui.confirmSamples=false;afterChange();toast('Productos de ejemplo borrados. Ya puedes agregar los tuyos.');break;
    case 'look-toggle':var lk=ui.editing.look,li=lk.indexOf(v);if(li>=0)lk.splice(li,1);else{if(lk.length>=4){toast('Elige máximo 4 productos.');break}lk.push(v)}el.setAttribute('aria-pressed',lk.indexOf(v)>=0);break;
    case 'move':var idx=S.products.findIndex(function(p){return p.id===id});
      var vis=S.products.map(function(p,k2){return k2}).filter(function(k2){return ui.aCat==='all'||S.products[k2].cat===ui.aCat});
      var tgt=vis[vis.indexOf(idx)+d];if(tgt!=null){var tmp=S.products[idx];S.products[idx]=S.products[tgt];S.products[tgt]=tmp;afterChange()}break;
    case 'feat':var pf=prodById(id);pf.featured=!pf.featured;afterChange();break;
    case 'stock':var ps=prodById(id);ps.stock=ps.stock===false;afterChange();break;
    case 'hide':var ph=prodById(id);ph.hidden=!ph.hidden;afterChange();break;
    case 'del':ui.confirmDel=id;renderAdmin();break;
    case 'del-yes':S.products=S.products.filter(function(p){return p.id!==id});S.products.forEach(function(p){p.look=p.look.filter(function(x){return x!==id})});ui.confirmDel=null;afterChange();toast('Producto eliminado');break;
    case 'bulk':var pct=num(document.getElementById('bulkPct').value);if(!pct){toast('Escribe un porcentaje, por ejemplo 10 o -5.');break}
      var cnt=0;S.products.forEach(function(p){if(ui.aCat==='all'||p.cat===ui.aCat){p.price=Math.round(num(p.price)*(1+pct/100)*2)/2;if(num(p.old))p.old=Math.round(num(p.old)*(1+pct/100)*2)/2;cnt++}});afterChange();toast(cnt+' precio(s) ajustados '+(pct>0?'+':'')+pct+'%');break;
    case 'cmove':var cj=ii+d;if(cj>=0&&cj<S.categories.length){var t2=S.categories[ii];S.categories[ii]=S.categories[cj];S.categories[cj]=t2;afterChange()}break;
    case 'cicon-open':ui.catIcon=ui.catIcon===ii?null:ii;ui.confirmCat=null;renderAdmin();break;
    case 'cicon-set':S.categories[ii].icon=v;ui.catIcon=null;afterChange();break;
    case 'cdel':ui.confirmCat=ii;ui.catIcon=null;renderAdmin();break;
    case 'cdel-no':ui.confirmCat=null;renderAdmin();break;
    case 'cdel-yes':var dc=S.categories[ii];if(dc&&!S.products.some(function(p){return p.cat===dc.id})&&S.categories.length>1){S.categories.splice(ii,1);if(ui.aCat===dc.id)ui.aCat='all';if(ui.cat===dc.id)ui.cat='all';ui.subOpen=null;toast('Categoría borrada')}ui.confirmCat=null;afterChange();break;
    case 'nc-icon':ui.newCat.icon=v;renderAdmin();break;
    case 'nc-add':var nc=ui.newCat,nm=(nc.name||'').trim();
      if(!nm){ui.ncErr='Escribe el nombre de la categoría.';renderAdmin();break}
      if(S.categories.some(function(c){return c.name.toLowerCase()===nm.toLowerCase()})){ui.ncErr='Ya tienes una categoría con ese nombre.';renderAdmin();break}
      var nid=slugId(nm,S.categories);
      S.categories.push({id:nid,name:nm,icon:nc.icon,sizes:nc.sizes,subs:[]});ui.newCat={name:'',icon:'star',sizes:'none'};ui.ncErr='';toast('Categoría «'+nm+'» agregada');afterChange();break;
    case 'sub-open':ui.subOpen=ui.subOpen===ii?null:ii;ui.catIcon=null;ui.confirmCat=null;renderAdmin();break;
    case 'sub-add':var scat=S.categories[ii],snm=String(ui.subDraft[ii]||'').trim();
      if(!snm){toast('Escribe el nombre de la sección');break}
      if(scat.subs.some(function(x){return x.name.toLowerCase()===snm.toLowerCase()})){toast('Esa sección ya existe');break}
      scat.subs.push({id:slugId(snm,scat.subs),name:snm});ui.subDraft[ii]='';toast('Sección «'+snm+'» agregada');afterChange();break;
    case 'sub-del':var dcat=S.categories[ii],kk=parseInt(el.getAttribute('data-k')),ds=dcat.subs[kk];
      if(ds){S.products.forEach(function(p){if(p.cat===dcat.id&&p.sub===ds.id)p.sub=''});dcat.subs.splice(kk,1);if(ui.sub===ds.id)ui.sub='';toast('Sección borrada. Sus productos siguen en '+dcat.name)}afterChange();break;
    case 'sub-move':var mcat=S.categories[ii],mk=parseInt(el.getAttribute('data-k'));if(mk>0){var tt=mcat.subs[mk];mcat.subs[mk]=mcat.subs[mk-1];mcat.subs[mk-1]=tt;afterChange()}break;
    case 'chide':S.categories[ii].hidden=!S.categories[ii].hidden;afterChange();break;
    case 'zadd':st.zones.push({name:'Nueva zona',price:2});afterChange();break;
    case 'zdel':st.zones.splice(ii,1);afterChange();break;
    case 'cp-add':st.coupons.push({code:'OASIS10',type:'pct',value:10,until:'',min:0,on:true});afterChange();break;
    case 'cp-del':st.coupons.splice(ii,1);afterChange();break;
    case 'rv-add':st.reviews.push({name:'',text:'',stars:5,img:''});afterChange();break;
    case 'rv-del':st.reviews.splice(ii,1);afterChange();break;
    case 'rv-noimg':st.reviews[ii].img='';afterChange();break;
    case 'discard':S=normalize(JSON.parse(publishedJSON));ui.editing=null;afterChange();toast('Cambios descartados');break;
    case 'publish':publish();break;
    case 'logout':if(AUTH)AUTH.signOut();break;
    case 'pay-open':ui.payFor=id;renderAdmin();setTimeout(function(){var e=document.getElementById('payAmt');if(e)e.focus()},30);break;
    case 'pay-cancel':ui.payFor=null;renderAdmin();break;
    case 'pe-open':ui.payEdit=id+':'+ii;ui.payDel=null;ui.payFor=null;renderAdmin();break;
    case 'pd-open':ui.payDel=id+':'+ii;ui.payEdit=null;renderAdmin();break;
    case 'pe-cancel':ui.payEdit=null;ui.payDel=null;renderAdmin();break;
    case 'pe-save':var eo=null;ui.orders.forEach(function(x){if(x.id===id)eo=x});if(!eo)break;
      var na=Math.round(num((document.getElementById('peAmt')||{}).value)*100)/100;if(!(na>0)){toast('Escribe el monto. Si no pagó nada, usa el bote de basura.');break}
      var nl=(eo.payments||[]).map(function(p,k){return k===ii?Object.assign({},p,{amt:na,method:(document.getElementById('peMethod')||{}).value||'',edited:true}):p});
      changePayments(id,nl,'Abono corregido a '+usd(na)+'.');break;
    case 'pd-yes':var dor=null;ui.orders.forEach(function(x){if(x.id===id)dor=x});if(!dor)break;
      changePayments(id,(dor.payments||[]).filter(function(p,k){return k!==ii}),'Abono borrado.');break;
    case 'pay-save':addPayment(id,(document.getElementById('payAmt')||{}).value,(document.getElementById('payMethod')||{}).value);break;
    case 'pay-full':var po2=null;ui.orders.forEach(function(x){if(x.id===id)po2=x});if(po2)addPayment(id,balance(po2),(document.getElementById('payMethod')||{}).value);break;
    case 'qk-mode':ui.quick.mode=v;renderAdmin();break;
    case 'forgot':var em0=((document.getElementById('lEmail')||{}).value||'').trim();if(!em0){renderLogin('Escribe tu correo arriba y vuelve a tocar "¿Olvidaste tu contraseña?".');break}
      AUTH.sendPasswordResetEmail(em0).then(function(){toast('Te enviamos un correo para cambiar la contraseña. Revisa también la carpeta de spam.')},function(){toast('No se pudo enviar el correo. Revisa que el correo esté bien escrito.')});break;
    case 'o-read':readPasted();break;
    case 'o-cancel':ui.oParsed=null;ui.oPaste='';ui.oErr='';renderAdmin();break;
    case 'o-save':case 'o-save-paid':saveParsed(a==='o-save-paid');break;
    case 'o-quick':openQuick('');break;
    case 'o-filter':ui.oFilter=v;renderAdmin();break;
    case 'o-status':setOrderStatus(id,v);break;
    case 'o-del':ui.oConfirm=id;renderAdmin();break;
    case 'o-del-yes':ui.oConfirm=null;deleteOrder(id);break;
    case 'period':ui.period=v;renderAdmin();break;
  }
});
function readPasted(){var el=document.getElementById('oPaste');ui.oPaste=el?el.value:ui.oPaste;var o=parseOrder(ui.oPaste);
  if(!o.items.length){ui.oErr=ui.oPaste.trim()?'No encontré productos en ese texto. Copia el mensaje completo del pedido.':'Primero pega el mensaje del pedido.';ui.oParsed=null}else{if(!o.code)o.code='M-'+uid();ui.oErr='';ui.oParsed=o}renderAdmin()}
function saveParsed(paid){
  var po=ui.oParsed;if(!po)return;var ex=null;ui.orders.forEach(function(x){if(x.code&&x.code===po.code&&!ex)ex=x});if(ex)po.id=ex.id;else po.id=orderId(po);
  var moved=null,miss=[];
  if(ex&&ex.stockApplied){po.stockApplied=ex.stockApplied;po.status=ex.status}
  else if(paid){var r=stockLines(po.items);moveStock(r.out,-1);moved=r.out;miss=r.miss;po.stockApplied=r.out;po.status='pagado'}
  saveOrder(po).then(function(){ui.oParsed=null;ui.oPaste='';if(moved&&moved.length)afterChange(800);else renderAdmin();
    toast((paid?'Venta guardada'+(moved&&moved.length?' y descontada del inventario.':'.'):'Pedido guardado como pendiente.')+missMsg(miss))},
   function(e){if(moved)moveStock(moved,1);toast(e&&e.code==='permission_denied'?'Esta cuenta no tiene permiso para guardar pedidos.':'No se pudo guardar el pedido. Inténtalo de nuevo.')});
}
document.addEventListener('paste',function(ev){if(ev.target&&ev.target.id==='oPaste')setTimeout(readPasted,30)});
document.addEventListener('input',function(ev){
  if(ev.target.id==='ncName'&&ui.newCat){ui.newCat.name=ev.target.value;ui.ncErr='';return}
  if(ev.target.hasAttribute&&ev.target.hasAttribute('data-subnew')){ui.subDraft[ev.target.getAttribute('data-subnew')]=ev.target.value;return}
  var t=ev.target;
  if(t.id==='q'){ui.q=t.value;renderRails();renderGrid();return}
  if(t.id==='aQ'){ui.aQ=t.value;var pos=t.selectionStart;renderAdmin();var n=document.getElementById('aQ');n.focus();n.setSelectionRange(pos,pos);return}
  if(t.hasAttribute('data-qty')&&ui.editing){ui.editing.qty[t.getAttribute('data-qty')]=Math.max(0,parseInt(t.value)||0);return}
  if(ui.quick&&(t.id==='qkName'||t.id==='qkPhone'||t.id==='qkInit')){ui.quick[{qkName:'name',qkPhone:'phone',qkInit:'init'}[t.id]]=t.value;return}
  if(t.id==='qkQ'&&ui.quick){ui.quick.q=t.value;document.getElementById('qkList').innerHTML=quickList();return}
  if(t.id==='couponIn'){couponDraft=t.value;return}
  if(t.id==='oPaste'){ui.oPaste=t.value;return}
  var b=t.getAttribute('data-b');
  if(b){buyer[b]=t.value;store('oasis-buyer',buyer);ui.err='';refreshCartLive()}
});
function setPath(obj,path,val){var k=path.split('.'),o=obj;for(var i=0;i<k.length-1;i++){o[k[i]]=o[k[i]]||{};o=o[k[i]]}o[k[k.length-1]]=val}
document.addEventListener('change',function(ev){
  var t=ev.target,st=S.settings;
  if(t.id==='sort'){ui.sort=t.value;renderRails();renderGrid();return}
  if(t.id==='aCat'){ui.aCat=t.value;renderAdmin();return}
  if(t.id==='eTrack'&&ui.editing){var E=ui.editing;E.track=t.checked;if(E.track)(E.sizes.length?E.sizes:['_']).forEach(function(k){if(E.qty[k]==null)E.qty[k]=1});document.getElementById('eStockBox').innerHTML=stockHTML();return}
  if(t.id==='ncSizes'&&ui.newCat){ui.newCat.sizes=t.value;return}
  if(t.hasAttribute('data-subname')){var sp=t.getAttribute('data-subname').split(':'),sc=S.categories[+sp[0]],so=sc&&sc.subs[+sp[1]];if(so){so.name=t.value.trim()||so.name;afterChange()}return}
  if(t.id==='eCat'&&ui.editing){ui.editing.cat=t.value;ui.editing.sub='';document.getElementById('eSubBox').innerHTML=subSelectHTML(ui.editing);document.getElementById('eStockBox').innerHTML=stockHTML();return}
  if(t.id==='bZone'){buyer.zone=t.value;store('oasis-buyer',buyer);ui.err='';renderCart(true);return}
  if(t.id==='bLay'){buyer.layaway=t.checked;store('oasis-buyer',buyer);renderCart(true);return}
  if(t.hasAttribute('data-price')){var p=prodById(t.getAttribute('data-price'));p.price=num(t.value);afterChange();return}
  if(t.hasAttribute('data-catname')){var c=catById(t.getAttribute('data-catname'));c.name=t.value.trim()||c.name;afterChange();return}
  if(t.hasAttribute('data-zone')){var z=st.zones[parseInt(t.getAttribute('data-zone'))],f=t.getAttribute('data-f');z[f]=f==='price'?num(t.value):t.value.trim();afterChange();return}
  if(t.hasAttribute('data-cp')){var cp=st.coupons[parseInt(t.getAttribute('data-cp'))],cf=t.getAttribute('data-f');
    cp[cf]=cf==='on'?t.checked:(cf==='value'||cf==='min')?num(t.value):cf==='code'?t.value.trim().toUpperCase().replace(/\s+/g,''):t.value;afterChange();return}
  if(t.hasAttribute('data-rv')){var rv=st.reviews[parseInt(t.getAttribute('data-rv'))],rf=t.getAttribute('data-f');rv[rf]=rf==='stars'?parseInt(t.value):t.value.trim();afterChange();return}
  var s=t.getAttribute('data-s');
  if(s){var val;
    if(t.type==='checkbox')val=t.checked;else if(s==='rate'||s==='layaway.pct')val=num(t.value);else if(s==='payments')val=list(t.value);else val=t.value.trim();
    setPath(st,s,val);if(s==='rate')st.rateDate=today();
    afterChange();return}
  if(t.id==='eFile'&&t.files&&t.files.length){
    var files=[].slice.call(t.files,0,8);toast('Subiendo '+files.length+' foto(s)…');
    files.reduce(function(pr,f){return pr.then(function(){return uploadImage(f).then(function(url){if(url&&ui.editing){ui.editing.imgs.push(url);var box=document.getElementById('eImgs');if(box)box.innerHTML=imgsHTML()}})})},Promise.resolve())
      .then(function(){toast('Fotos listas')},function(e){toast(e&&e.code==='no-cloudinary'?'Falta configurar Cloudinary para subir fotos (mira el LEEME).':'No se pudo subir una foto. Revisa tu conexión o prueba con otra imagen.')});
    return;
  }
  if(t.hasAttribute('data-rvimg')&&t.files&&t.files[0]){
    var ri=parseInt(t.getAttribute('data-rvimg'));toast('Subiendo foto…');
    uploadImage(t.files[0]).then(function(url){st.reviews[ri].img=url;afterChange();toast('Foto lista')},function(e){toast(e&&e.code==='no-cloudinary'?'Falta configurar Cloudinary para subir fotos.':'No se pudo subir la foto. Revisa tu conexión.')});
  }
});
document.addEventListener('submit',function(ev){
  var f=ev.target;
  if(f.id==='editForm'){ev.preventDefault();saveEdit();return}
  if(f.id==='loginForm'){ev.preventDefault();var em=document.getElementById('lEmail').value.trim(),pw=document.getElementById('lPass').value;store('oasis-admin-email',em);renderLogin('',true);
    AUTH.signInWithEmailAndPassword(em,pw).catch(function(e){var c=e&&e.code||'';
      renderLogin(/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)?'Correo o contraseña incorrectos.':/too-many-requests/.test(c)?'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.':/network/.test(c)?'No hay conexión. Revisa tu internet e inténtalo de nuevo.':/user-disabled/.test(c)?'Esta cuenta está desactivada.':'No se pudo entrar ('+c+').')});return}
});
document.addEventListener('keydown',function(ev){if(ev.key!=='Escape')return;
  if(ui.guide)closeGuide();else if(ui.quick){ui.quick=null;renderAdmin()}else if(ui.editing){ui.editing=null;renderAdmin()}else if(ui.product||ui.cart){ui.product=null;ui.cart=false;document.getElementById('layer').innerHTML=''}});

/* ---------- Atardecer del oasis (canvas) ---------- */
function scene(){
  var cv=document.getElementById('dunes'),ctx=cv.getContext('2d'),W=0,H=0,dpr=1,C={},stars=[],raf=0;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function readColors(){var cs=getComputedStyle(document.documentElement);['sky1','sky2','sky3','dune1','dune2','dune3','sil','water','sun','star'].forEach(function(k){C[k]=cs.getPropertyValue('--'+k).trim()});var th=document.documentElement.getAttribute('data-theme');C.dark=th==='dark'||(!th&&matchMedia('(prefers-color-scheme: dark)').matches)}
  function size(){var r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    stars=[];for(var i=0;i<70;i++)stars.push([Math.random()*W,Math.random()*H*.55,Math.random()*1.2+.3,Math.random()*6]);if(reduce)draw(0)}
  function ridge(x,base,a1,f1,a2,f2,ph){return base+Math.sin(x*f1+ph)*a1+Math.sin(x*f2+ph*1.7)*a2}
  function dune(base,a1,f1,a2,f2,ph,col){ctx.beginPath();ctx.moveTo(0,H);for(var x=0;x<=W;x+=8)ctx.lineTo(x,ridge(x,base,a1,f1,a2,f2,ph));ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=col;ctx.fill()}
  function camel(x,y,s,t){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle=C.sil;ctx.strokeStyle=C.sil;ctx.lineCap='round';ctx.lineWidth=1.7;
    var sw=Math.sin(t*4)*2.2;
    [[-7,sw],[-4,-sw],[5,-sw],[8,sw]].forEach(function(l){ctx.beginPath();ctx.moveTo(l[0],-11);ctx.lineTo(l[0]+l[1],0);ctx.stroke()});
    ctx.beginPath();ctx.ellipse(0,-14,11,5,0,0,7);ctx.fill();
    ctx.beginPath();ctx.ellipse(-2,-18.5,5.5,4.2,0,0,7);ctx.fill();
    ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(9,-15);ctx.quadraticCurveTo(15,-17,14,-25);ctx.stroke();
    ctx.beginPath();ctx.ellipse(16.5,-25.5,3.6,2,.15,0,7);ctx.fill();
    ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-11,-14);ctx.quadraticCurveTo(-14,-12,-13,-8);ctx.stroke();
    ctx.restore();
  }
  function palm(x,y,h,lean,t){
    ctx.save();ctx.strokeStyle=C.sil;ctx.lineCap='round';
    var tx=x+lean,ty=y-h;ctx.lineWidth=Math.max(3,h*.05);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+lean*.2,y-h*.5,tx,ty);ctx.stroke();
    var sway=reduce?0:Math.sin(t*.8+x)*.05;
    for(var i=0;i<7;i++){var ang=-Math.PI/2+(i-3)*.48+sway,len=h*(.42+.08*Math.cos(i));
      var ex=tx+Math.cos(ang)*len,ey=ty+Math.sin(ang)*len*.55+len*.35;
      ctx.lineWidth=Math.max(2,h*.028);ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+Math.cos(ang)*len*.5,ty+Math.sin(ang)*len*.6-len*.15,ex,ey);ctx.stroke();}
    ctx.restore();
  }
  function draw(ms){
    var t=ms/1000;ctx.clearRect(0,0,W,H);
    var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,C.sky1);g.addColorStop(.55,C.sky2);g.addColorStop(1,C.sky3);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    if(C.dark){stars.forEach(function(s){ctx.globalAlpha=.35+.35*Math.sin(t*1.3+s[3]);ctx.fillStyle=C.star;ctx.fillRect(s[0],s[1],s[2],s[2])});ctx.globalAlpha=1}
    var narrow=W<820,sx=narrow?W*.5:W*.72,sy=narrow?H*.28:H*.46,sr=Math.min(W,H)*(narrow?.2:.26);
    var sg=ctx.createRadialGradient(sx,sy,sr*.3,sx,sy,sr*2.2);sg.addColorStop(0,C.sun);sg.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=C.dark?.35:.55;ctx.fillStyle=sg;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    var base=H*.72;
    dune(base-22,14,.006,8,.013,.4,C.dune1);
    var k=reduce?0:t;
    for(var i=0;i<4;i++){var span=W+240,cx=((k*14+i*46)%span)-120,cy=ridge(cx,base-22,14,.006,8,.013,.4);camel(cx,cy+1,narrow?.7:.95,k+i)}
    dune(base+10,18,.0045,10,.011,2.1,C.dune2);
    var px=narrow?W*.04:W*.5,py=ridge(px,base+30,10,.004,6,.01,4.2);
    ctx.save();ctx.fillStyle=C.water;ctx.globalAlpha=.9;ctx.beginPath();ctx.ellipse(px+60,py+8,narrow?70:120,12,0,0,7);ctx.fill();
    ctx.strokeStyle=C.sky1;ctx.globalAlpha=.6;ctx.lineWidth=1;for(var j=0;j<4;j++){var wx=px+20+j*28+Math.sin(k*1.5+j)*6;ctx.beginPath();ctx.moveTo(wx,py+6+j%2*4);ctx.lineTo(wx+14,py+6+j%2*4);ctx.stroke()}ctx.restore();
    palm(px+10,py+4,narrow?46:110,-10,t);palm(px+40,py+6,narrow?34:80,14,t+2);palm(px+120,py+10,narrow?26:62,8,t+4);
    dune(base+46,10,.0035,6,.009,4.2,C.dune3);
    if(!reduce)raf=requestAnimationFrame(draw);
  }
  function restart(){cancelAnimationFrame(raf);readColors();size();if(!reduce)raf=requestAnimationFrame(draw)}
  restart();
  window.addEventListener('resize',size);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',restart);
  new MutationObserver(restart).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',function(){cancelAnimationFrame(raf);if(!document.hidden&&!reduce)raf=requestAnimationFrame(draw)});
}

/* ---------- Arranque ---------- */
var lastLoad=0;
function refreshStore(){
  return API.loadStore().then(function(d){
    lastLoad=Date.now();var was=ui.loading;ui.loading=false;ui.loadErr=false;
    if(d&&!sameAsLoaded(d))applyStore(d);else if(!d&&!was&&!DEMO&&!CACHED){}
    if(PAGE==='tienda'){renderAll();if(!typingIn('#layer')){if(ui.product)renderProduct();else if(ui.cart)renderCart(true)}}
  },function(){if(ui.loading){ui.loadErr=true;if(PAGE==='tienda')renderGrid()}});
}
function fromHash(){var h=location.hash.slice(1);if(h.indexOf('p-')===0&&prodById(h.slice(2)))openProduct(h.slice(2))}

function renderLogin(msg,busy){
  var r=document.getElementById('adminLayer');
  r.innerHTML='<div class="login"><form class="login-card" id="loginForm"><span class="logo-img login-logo" role="img" aria-label="Oasis Store"></span><h1>Panel de Oasis Store</h1>'+
  '<p class="hint" style="margin:0;text-align:center">Entra con el correo y la contraseña de la tienda.</p>'+
  '<div class="field"><label for="lEmail">Correo</label><input class="input" id="lEmail" type="email" inputmode="email" autocomplete="username" required value="'+esc(store('oasis-admin-email')||'')+'"></div>'+
  '<div class="field"><label for="lPass">Contraseña</label><input class="input" id="lPass" type="password" autocomplete="current-password" required></div>'+
  (msg?'<p class="err" role="alert">'+esc(msg)+'</p>':'')+
  '<button class="btn btn-gold" type="submit"'+(busy?' disabled':'')+'>'+(busy?'Entrando…':'Entrar')+'</button>'+
  (AUTH?'<button type="button" class="link-oasis" data-act="forgot" style="align-self:center">¿Olvidaste tu contraseña?</button>':'')+
  '<a class="link-oasis" href="index.html" style="align-self:center">← Volver a la tienda</a></form></div>';
}
function loadingScreen(text){document.getElementById('adminLayer').innerHTML='<div class="login"><div class="login-card" style="text-align:center"><span class="logo-img login-logo"></span><p>'+esc(text)+'</p></div></div>'}
var keepLoginMsg='';
function checkAdmin(user){
  loadingScreen('Verificando tu cuenta…');
  FS.collection('admins').doc(user.uid).get().then(function(d){
    if(!d.exists){keepLoginMsg='Esta cuenta no tiene permiso para administrar la tienda.';AUTH.signOut();return}
    caps.canEdit=true;caps.user=user;afterLogin();
  },function(e){keepLoginMsg=(e&&e.code==='permission-denied')?'Esta cuenta no tiene permiso para administrar la tienda.':'No se pudo verificar tu cuenta. Revisa tu conexión e inténtalo de nuevo.';AUTH.signOut()});
}
function afterLogin(){
  loadingScreen('Cargando la tienda…');
  API.loadStore().then(function(d){
    if(d)applyStore(d);else publishedJSON='';
    openAdmin();
    if(!d)publish();
  },function(){renderLogin('No se pudo cargar la tienda. Revisa tu conexión e inténtalo de nuevo.')});
}
function bootPanel(){
  if(DEMO){caps.canEdit=true;afterLogin();return}
  if(!AUTH||!FS){renderLogin('No se pudo conectar con la base de datos. Revisa tu internet o la configuración en js/config.js.');return}
  loadingScreen('Abriendo el panel…');
  AUTH.onAuthStateChanged(function(user){
    if(user){checkAdmin(user);return}
    caps.canEdit=false;ui.admin=false;ui.ordersReady=false;if(stopOrders){stopOrders();stopOrders=null}
    var m=keepLoginMsg;keepLoginMsg='';renderLogin(m);
  });
}

if(PAGE==='tienda'){
  shell();renderAll();scene();
  fromHash();window.addEventListener('hashchange',fromHash);
  refreshStore();
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&Date.now()-lastLoad>120000)refreshStore()});
} else {
  bootPanel();
  document.addEventListener('visibilitychange',function(){
    if(document.hidden||!caps.canEdit||!ui.admin)return;
    loadOrders(true);
    if(!dirty()&&!ui.saving&&!ui.editing&&!ui.quick)API.loadStore().then(function(d){if(d&&!sameAsLoaded(d)){applyStore(d);renderAdminSafe()}});
  });
  window.addEventListener('beforeunload',function(e){if(caps.canEdit&&(dirty()||ui.saving)){e.preventDefault();e.returnValue=''}});
}
})();
