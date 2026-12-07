const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st={get(k,s=localStorage){try{return JSON.parse(s.getItem(k))}catch{return null}},set(k,v,s=localStorage){try{s.setItem(k,JSON.stringify(v))}catch{}},del(k,s=localStorage){try{s.removeItem(k)}catch{}}};
const S={user:null,data:null,query:null,partId:null,prev:'home',open:{h:false,f:false},slide:0,img:0};
const SL=[['Peças compatíveis','Veja em quais veículos cada peça se aplica.'],['Busca inteligente','Pesquise pelo código ou pelo nome da peça.'],['Agilidade','Encontre a peça sem folhear catálogos.']];
const $=s=>document.querySelector(s),root=$('#root');
const ud=()=>S.data||{fav:[],his:[],rs:[]};
const sd=d=>{S.data=d;fbSalvar(d)};
const part=id=>PARTS.find(p=>p.id===id);
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toUpperCase();
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200)};
const go=r=>{location.hash=r};
function theme(t){if(t){document.documentElement.dataset.theme=t;st.set('mk_theme',t)}return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}
