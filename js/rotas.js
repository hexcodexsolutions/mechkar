function route(){let r=location.hash.slice(1);const pub=['login','cadastro'].includes(r);
if(!S.user&&!pub)return go('login');if(S.user&&pub)return go('home');
if(!V[r]||(r==='resultados'&&!S.query)||(r==='peca'&&(!S.partId||!part(S.partId)))||(r==='veiculo'&&!S.veic))return go(S.user?'home':'login');
root.classList.toggle('same',S.last===r);S.last=r;V[r]();document.querySelectorAll('.card').forEach((c,i)=>c.style.setProperty('--d',Math.min(i,10)));document.title='MechKar';const h=$('#h')||$('#main');h.focus({preventScroll:true});scrollTo(0,0)}
/* Sair: volta na hora para o login e encerra a sessão do Firebase em seguida. */
function logout(){document.querySelectorAll('dialog[open]').forEach(d=>d.close());S.user=null;S.data=null;go('login');if(location.hash==='#login')route();toast('Você saiu da conta.');Promise.resolve().then(()=>fbSair()).catch(e=>{console.error('[MechKar] falha ao sair:',e);toast('Não foi possível encerrar a sessão. Recarregue a página e tente de novo.')})}
function toggleFav(id){const d=ud(),i=d.fav.indexOf(id);i<0?d.fav.unshift(id):d.fav.splice(i,1);sd(d);toast(i<0?'Adicionado aos favoritos.':'Removido dos favoritos.');route()}
function dlg(t,b){const d=$('#dlg');d.classList.remove('conta','senha');d.innerHTML=`<h2 tabindex="-1">${t}</h2>${b}<div class="dlg-acoes"><button class="pill big" data-a="close">Fechar</button></div>`;d.showModal();d.scrollTop=0;d.querySelector('h2').focus({preventScroll:true})}
