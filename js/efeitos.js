/* v2: efeitos de mouse (só em ponteiro fino e sem "reduzir movimento") */
const rm=matchMedia('(prefers-reduced-motion:reduce)');
addEventListener('scroll',()=>document.querySelector('.hdr')?.classList.toggle('sc',scrollY>4),{passive:true});
document.addEventListener('change',e=>{if(e.target.id==='ord'){S.f.o=e.target.value;route()}});
document.addEventListener('input',e=>{const i=e.target;if(i.autocomplete==='new-password'){const v=i.value,s=(v.length>=6)+(v.length>=10)+/[A-Z]/.test(v)+/\d/.test(v)+/\W/.test(v);document.querySelector('.meter').dataset.s=v?Math.max(1,Math.min(s,4)):0}});
document.addEventListener('keydown',e=>{const t=document.activeElement.tagName;if(/INPUT|TEXTAREA|SELECT/.test(t))return;
if(e.key==='/'&&$('#n')){e.preventDefault();$('#n').focus()}});
const up=document.createElement('button');up.className='up';up.setAttribute('aria-label','Voltar ao topo');up.innerHTML=ic('<path d="M6 15l6-6 6 6"/>');up.onclick=()=>scrollTo({top:0,behavior:rm.matches?'auto':'smooth'});document.body.append(up);
const pg=document.createElement('div');pg.className='prog';document.body.append(pg);
addEventListener('scroll',()=>{const m=document.documentElement.scrollHeight-innerHeight;pg.style.width=(m>0?scrollY/m*100:0)+'%';up.classList.toggle('on',scrollY>400)},{passive:true});
/* carrossel da Home: troca a cada 5 s; pausa com o mouse/foco em cima e para após clique do usuário */
setInterval(()=>{const c=$('.car');if(!c||rm.matches||S.manual||document.hidden||c.matches(':hover,:focus-within'))return;setSlide((S.slide+1)%SL.length)},5000);
/* onda azul no ponto do clique (acionada só pelo clique) */
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.pill,.round');if(!b||rm.matches)return;const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,s=document.createElement('span');s.className='rip';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.append(s);setTimeout(()=>s.remove(),650)});
/* inclinação 3D: cartões, carrossel e caixas de login/cadastro seguem o mouse (só com mouse e sem "reduzir movimento") */
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!rm.matches){
const T='.card,.car,.box';
addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest(T);if(!t)return;const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,k=t.matches('.car')?9:t.matches('.box')?5:12;t.style.setProperty('--ry',(x*k).toFixed(2)+'deg');t.style.setProperty('--rx',(-y*k).toFixed(2)+'deg')},{passive:true});
document.addEventListener('pointerout',e=>{const t=e.target.closest&&e.target.closest(T);if(t&&!t.contains(e.relatedTarget)){t.style.removeProperty('--rx');t.style.removeProperty('--ry')}})}
