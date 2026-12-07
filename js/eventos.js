document.addEventListener('click',e=>{const m=e.target.closest('.more');document.querySelectorAll('.pop').forEach(p=>{if(!m||!m.contains(p)){p.hidden=true;p.previousElementSibling?.setAttribute('aria-expanded','false')}});
const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,D=b.dataset;
if(a==='to')go(D.to);
else if(a==='theme'){const t=theme(theme()==='dark'?'light':'dark');b.dataset.tema=t;b.setAttribute('aria-label',t==='dark'?'Ativar modo claro':'Ativar modo escuro');b.title=t==='dark'?'Modo claro':'Modo escuro'}
else if(a==='eye'){const i=b.parentNode.querySelector('input');i.type=i.type==='password'?'text':'password';b.setAttribute('aria-label',i.type==='password'?'Mostrar senha':'Ocultar senha')}
else if(a==='menu'){const p=b.nextElementSibling,o=p.hidden;p.hidden=!o;b.setAttribute('aria-expanded',o);if(o)p.querySelector('button').focus()}
else if(a==='info'){const d=ud();d.his=[D.id,...d.his.filter(x=>x!==D.id)].slice(0,20);sd(d);S.partId=D.id;const cur=location.hash.slice(1);if(cur!=='peca')S.prev=cur;S.img=0;if(cur==='peca')route();else go('peca')}
else if(a==='veic'){const cur=location.hash.slice(1);if(cur!=='veiculo')S.prev=cur;S.veic=D.v;if(cur==='veiculo')route();else go('veiculo')}
else if(a==='fav')toggleFav(D.id);
else if(a==='back')go(S.prev==='peca'?'home':S.prev);
else if(a==='copy'){(navigator.clipboard?navigator.clipboard.writeText(D.t):Promise.reject()).then(()=>toast('Código copiado.'),()=>toast('Não foi possível copiar. Selecione o código manualmente.'))}
else if(a==='slide'){S.manual=1;setSlide(+D.i)}
else if(a==='img'){S.img=+D.i;route()}
else if(a==='expand'){S.open[D.k]=!S.open[D.k];route()}
else if(a==='clear'){const d=ud();d[D.k==='f'?'fav':'his']=[];sd(d);toast(D.k==='f'?'Favoritos limpos.':'Histórico limpo.');route()}
else if(a==='print')print()
else if(a==='social')fbSocial(D.k).catch(err=>toast(fbErro(err)));
else if(a==='forgot')senhaDlg(($('#u')||{}).value||'');
else if(a==='reenviar')reenviarConfirmacao();
else if(a==='legal')abrirLegal(D.k);
else if(a==='fm'){S.f.m=D.m;route()}
else if(a==='rs'){const x=(ud().rs||[])[+D.i];if(x)buscar(x.c,x.n)}
else if(a==='sug')buscar('',D.n)
else if(a==='csv'){const l=ud()[D.k==='f'?'fav':'his'].map(part).filter(Boolean),q=v=>'"'+String(v).replace(/"/g,'""')+'"',c=['Nome;Código;Categoria;Compatibilidade',...l.map(p=>[p.nome,p.codigo,p.categoria,p.compat.map(c=>[c.m,c.a,c.mot].filter(Boolean).join(' ')).join(' | ')].map(q).join(';'))].join('\n');try{const k=document.createElement('a');k.href=URL.createObjectURL(new Blob(['\ufeff'+c],{type:'text/csv'}));k.download=(D.k==='f'?'favoritos':'historico')+'-mechkar.csv';k.click();toast('Arquivo CSV gerado.')}catch{toast('Não foi possível exportar.')}}
else if(a==='close'){b.closest('dialog').close()}
else if(a==='drawer')menuLateral();
else if(a==='dnav'){b.closest('dialog')?.close();if(location.hash.slice(1)===D.to)route();else go(D.to)}
else if(a==='user'){if($('#drawer').open)$('#drawer').close();contaDlg()}
else if(a==='logout')logout()});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,E=$('#e'),v=id=>f.elements[id].value.trim();
if(f.id==='f-login'){if(!v('u')||!f.elements.p.value){E.textContent='Informe o e-mail e a senha.';return}
try{await fbEntrar(v('u'),f.elements.p.value,$('#rm').checked)}catch(err){if(err.code==='mk/email-nao-verificado')E.innerHTML=fbErro(err)+' <button type="button" class="lnk" data-a="reenviar">Reenviar e-mail de confirmação</button>';else E.textContent=fbErro(err)}}
else if(f.id==='f-cad'){const n=v('u'),m=v('m').toLowerCase(),p=f.elements.p.value;
if(n.length<3)return E.textContent='O usuário deve ter ao menos 3 caracteres.';
if(!/^\S+@\S+\.\S+$/.test(m))return E.textContent='Informe um e-mail válido, como nome@exemplo.com.';
if(p.length<6)return E.textContent='A senha deve ter ao menos 6 caracteres.';
try{await fbCadastrar(n,m,p);go('login');dlg('Confirme seu e-mail','<p>Enviamos um link de confirmação para <strong>'+esc(m)+'</strong>.</p><p>Clique no link para ativar sua conta e depois faça login. Se não encontrar, olhe a caixa de spam.</p>')}catch(err){E.textContent=fbErro(err)}}
else if(f.id==='f-reset'){const m=v('re'),E2=$('#e2');if(!/^\S+@\S+\.\S+$/.test(m)){E2.textContent='Informe um e-mail válido.';return}try{await fbReset(m)}catch(err){if(err.code!=='auth/user-not-found'){E2.textContent=fbErro(err);return}}senhaEnviada(m)}
else if(f.id==='f-busca'){const c=v('c'),n=v('n');if(!c&&!n)return E.textContent='Digite o código ou o nome da peça para buscar.';buscar(c,n)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.pop').forEach(p=>p.hidden=true)});

async function reenviarConfirmacao(){const m=($('#u')?.value||'').trim().toLowerCase(),p=$('#p')?.value||'';if(!m||!p)return toast('Digite o e-mail e a senha e clique em reenviar.');try{const r=await fbReenviar(m,p);$('#e').textContent='';toast(r==='ja'?'Este e-mail já está confirmado. Faça login.':'E-mail de confirmação reenviado. Veja também o spam.')}catch(err){$('#e').textContent=fbErro(err)}}
/* marca o card que está com o menu de 3 pontinhos aberto (usado no CSS para ficar na frente) */
const syncPop=()=>document.querySelectorAll('.card').forEach(c=>c.classList.toggle('po',!!c.querySelector('.pop:not([hidden])')));
document.addEventListener('click',()=>queueMicrotask(syncPop));
document.addEventListener('keydown',e=>{if(e.key==='Escape')queueMicrotask(syncPop)});
