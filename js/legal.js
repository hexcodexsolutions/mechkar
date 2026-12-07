/* Privacidade, Termos e Contato (card flutuante) */

/* E-mail que recebe as mensagens do Contato (também aparece no card para quem quiser escrever direto). */
const EMAIL_EMPRESA = 'mechkarsystem@gmail.com';

/* EmailJS (emailjs.com): envia a mensagem do Contato direto, sem abrir o Gmail do visitante.
   Os três códigos abaixo são públicos (podem ficar no site). NUNCA coloque aqui a "Private Key" do EmailJS.
   Enquanto algum estiver vazio, o Contato continua abrindo o Gmail/Outlook já preenchido, como antes.
   Variáveis que o template do EmailJS deve usar: {{nome}}, {{email}}, {{assunto}}, {{mensagem}}, {{pagina}}, {{data}}
   (e "Reply To" = {{email}}, para responder direto ao visitante). */
const EMAILJS = {
  servico: 'service_pwtie5m',   // Service ID   (ex.: service_abc123)
  template: 'template_biam84i',  // Template ID  (ex.: template_xyz789)
  resposta: 'template_rdalpek',  // Template ID da resposta automática ao visitante (To Email = {{email}}). Vazio = não envia.
  chave: 'aMeXllKfMG8E-_YNP'      // Public Key   (Account → General → Public Key)
};
const emailjsPronto = () => !!(EMAILJS.servico && EMAILJS.template && EMAILJS.chave);

const LEGAL = {
  Privacidade: `<div class="legal">
<p><small>Última atualização: novembro de 2026</small></p>
<p>Esta política explica como o MechKar trata os seus dados pessoais, em conformidade com a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).</p>
<h3>Dados que coletamos</h3>
<p><b>Cadastro:</b> nome de usuário e e-mail. A senha é gerenciada pelo Google Firebase Authentication, e o MechKar não tem acesso a ela.</p>
<p><b>Uso do site:</b> peças favoritas, histórico de peças consultadas e as últimas buscas, para que você os encontre em qualquer dispositivo.</p>
<p><b>No seu navegador:</b> guardamos a preferência de tema (claro/escuro) e os dados de sessão necessários para manter você conectado.</p>
<h3>Para que usamos</h3>
<p>Criar e proteger sua conta, enviar o e-mail de confirmação e de redefinição de senha, salvar seus favoritos e histórico, responder mensagens enviadas pelo Contato e melhorar o serviço.</p>
<h3>Compartilhamento</h3>
<p>Não vendemos seus dados. Eles são processados pelo Google (Firebase Authentication e Firestore), que atua como operador, e as fontes de texto são carregadas do Google Fonts. Podemos divulgar dados se houver obrigação legal.</p>
<h3>Por quanto tempo guardamos</h3>
<p>Enquanto a sua conta existir. Ao pedir a exclusão, removemos seus dados, salvo o que a lei exigir guardar.</p>
<h3>Seus direitos</h3>
<p>Você pode pedir confirmação de tratamento, acesso, correção, portabilidade, anonimização ou exclusão dos dados, e revogar consentimentos. Use o botão <b>Contato</b> no rodapé.</p>
<h3>Segurança</h3>
<p>Usamos conexão criptografada e regras de acesso para que cada usuário veja apenas os próprios dados. Nenhum sistema é 100% seguro, e por isso recomendamos uma senha forte e exclusiva.</p>
<h3>Alterações</h3>
<p>Podemos atualizar esta política. A data acima indica a última versão.</p>
</div>`,

  Termos: `<div class="legal">
<p><small>Última atualização: novembro de 2026</small></p>
<h3>1. O serviço</h3>
<p>O MechKar é uma ferramenta de consulta de peças e de compatibilidade com veículos, com base em catálogos de fabricantes. As informações têm caráter informativo.</p>
<h3>2. Confirme antes de comprar</h3>
<p>A compatibilidade pode variar conforme versão, motor e ano do veículo, e os catálogos podem estar desatualizados. Confirme a peça correta pelo número do chassi ou com um profissional antes de comprar ou instalar. O MechKar não se responsabiliza por compras ou serviços feitos apenas com base nas informações do site.</p>
<h3>3. Sua conta</h3>
<p>Você deve informar dados verdadeiros, confirmar seu e-mail e manter a senha em sigilo. Você é responsável pelas atividades feitas na sua conta.</p>
<h3>4. Uso permitido</h3>
<p>É proibido tentar acessar dados de outros usuários, sobrecarregar ou atacar o serviço, extrair o catálogo de forma automatizada em massa ou usar o site para fins ilegais.</p>
<h3>5. Propriedade intelectual</h3>
<p>Marcas, nomes e códigos de peças citados pertencem aos seus titulares e são usados só para identificação. O código e o design do MechKar são protegidos por lei.</p>
<h3>6. Disponibilidade</h3>
<p>Podemos alterar, suspender ou encerrar funcionalidades a qualquer momento. Faremos o possível para manter o serviço no ar, sem garantir funcionamento ininterrupto.</p>
<h3>7. Encerramento</h3>
<p>Você pode pedir a exclusão da conta pelo Contato. Podemos suspender contas que violem estes termos.</p>
<h3>8. Lei aplicável</h3>
<p>Estes termos seguem as leis do Brasil. Dúvidas podem ser enviadas pelo botão <b>Contato</b>.</p>
</div>`
};

function abrirLegal(k) {
  if (k === 'Contato') return abrirContato();
  const d = $('#dlg');
  d.classList.add('wide');
  dlg(k === 'Privacidade' ? 'Política de Privacidade' : 'Termos de Uso', LEGAL[k] || '');
}
$('#dlg').addEventListener('close', () => $('#dlg').classList.remove('wide'));

/* ---------- Contato: card flutuante ---------- */
const CONTATO_ASSUNTOS = ['Dúvida sobre uma peça', 'Problema no site', 'Sugestão', 'Privacidade / meus dados', 'Outro'];

function montarContato() {
  let c = $('#contato');
  if (c) return c;
  c = document.createElement('section');
  c.id = 'contato';
  c.className = 'fcard';
  c.hidden = true;
  c.setAttribute('role', 'dialog');
  c.setAttribute('aria-label', 'Fale com o MechKar');
  c.innerHTML = `<div class="fc-h"><h2>Fale com a gente</h2><button type="button" class="round" data-a="contato-x" aria-label="Fechar contato">✕</button></div>
<form id="f-contato" novalidate>
<label for="ct-n">Seu nome</label><input id="ct-n" name="ct-n" type="text" autocomplete="name">
<label for="ct-m">Seu e-mail</label><input id="ct-m" name="ct-m" type="email" autocomplete="email">
<label for="ct-a">Assunto</label><select id="ct-a" name="ct-a">${CONTATO_ASSUNTOS.map(a => `<option>${a}</option>`).join('')}</select>
<label for="ct-t">Mensagem</label><textarea id="ct-t" name="ct-t" rows="4" placeholder="Escreva sua mensagem. Se for sobre uma peça, informe o código."></textarea>
<input class="ct-hp" name="ct-site" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="err" role="alert" id="ct-e"></div>
${emailjsPronto()
  ? `<button class="pill big" type="submit" data-via="direto">Enviar mensagem</button>
<p class="fc-n">A mensagem chega direto na equipe MechKar e respondemos no e-mail que você informou. Prefere usar seu e-mail? <button type="button" class="lnk" data-via="gmail">Gmail</button> · <button type="button" class="lnk" data-via="outlook">Outlook</button> · <button type="button" class="lnk" data-via="app">app de e-mail</button></p>`
  : `<button class="pill big" type="submit" data-via="gmail">Enviar pelo Gmail</button>
<div class="fc-alt"><button type="button" class="lnk" data-via="outlook">Outlook</button><button type="button" class="lnk" data-via="app">App de e-mail</button></div>
<p class="fc-n">Abrimos o e-mail já preenchido na sua conta (o Gmail precisa estar com login feito). Ou escreva para <a href="mailto:${EMAIL_EMPRESA}">${EMAIL_EMPRESA}</a> <button type="button" class="lnk" data-a="contato-copiar">copiar</button></p>`}
</form>`;
  document.body.append(c);
  return c;
}

function abrirContato() {
  const c = montarContato();
  c.hidden = false;
  if (S.user) {
    if (!$('#ct-n').value) $('#ct-n').value = S.user.nome || '';
    if (!$('#ct-m').value) $('#ct-m').value = S.user.email || '';
  }
  $('#ct-n').focus();
}
const fecharContato = () => { const c = $('#contato'); if (c) c.hidden = true; };

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.dataset.a === 'contato-x') fecharContato();
  else if (b.dataset.a === 'contato-copiar') {
    (navigator.clipboard ? navigator.clipboard.writeText(EMAIL_EMPRESA) : Promise.reject())
      .then(() => toast('E-mail copiado.'), () => toast('Não foi possível copiar. Selecione o e-mail manualmente.'));
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharContato(); });

function enviarContato(via) {
  const f = $('#f-contato'), E = $('#ct-e'), v = id => f.elements[id].value.trim();
  if (v('ct-n').length < 2) return E.textContent = 'Informe seu nome.';
  if (!/^\S+@\S+\.\S+$/.test(v('ct-m'))) return E.textContent = 'Informe um e-mail válido, como nome@exemplo.com.';
  if (v('ct-t').length < 10) return E.textContent = 'Escreva uma mensagem com ao menos 10 caracteres.';
  if (v('ct-t').length > 3000) return E.textContent = 'A mensagem está muito longa (máximo de 3000 caracteres).';
  E.textContent = '';
  if (via === 'direto') return enviarDireto(f, E, v);
  const assunto = '[MechKar] ' + v('ct-a');
  const corpo = `${v('ct-t')}\n\n--\nNome: ${v('ct-n')}\nE-mail para resposta: ${v('ct-m')}`;
  const q = encodeURIComponent, para = encodeURIComponent(EMAIL_EMPRESA);
  if (via === 'app') {
    location.href = `mailto:${EMAIL_EMPRESA}?subject=${q(assunto)}&body=${q(corpo)}`;
    return toast('Abrindo seu aplicativo de e-mail…');
  }
  const url = via === 'outlook'
    ? `https://outlook.live.com/mail/0/deeplink/compose?to=${para}&subject=${q(assunto)}&body=${q(corpo)}`
    : `https://mail.google.com/mail/?view=cm&fs=1&to=${para}&su=${q(assunto)}&body=${q(corpo)}`;
  const w = window.open(url, '_blank', 'noopener');
  toast(w ? 'Abrimos o e-mail em outra aba. É só clicar em Enviar.' : 'O navegador bloqueou a nova aba. Permita pop-ups ou use o App de e-mail.');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-via]');
  if (b && b.type !== 'submit') enviarContato(b.dataset.via);
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'f-contato') return;
  e.preventDefault();
  enviarContato(emailjsPronto() ? 'direto' : 'gmail');
});

/* Envio direto pelo EmailJS (API REST: https://api.emailjs.com/api/v1.0/email/send). */
const enviarEmailjs = (template, params) => fetch('https://api.emailjs.com/api/v1.0/email/send', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ service_id: EMAILJS.servico, template_id: template, user_id: EMAILJS.chave, template_params: params })
});
const CONTATO_INTERVALO = 60 * 1000; // evita envios repetidos: 1 mensagem por minuto por navegador
async function enviarDireto(f, E, v) {
  if (v('ct-site')) return fecharContato(); // campo invisível preenchido = robô; ignora em silêncio
  let ultimo = 0;
  try { ultimo = +localStorage.getItem('mk_contato_ultimo') || 0; } catch {}
  const falta = Math.ceil((ultimo + CONTATO_INTERVALO - Date.now()) / 1000);
  if (falta > 0) return E.textContent = `Você acabou de enviar uma mensagem. Aguarde ${falta}s para enviar outra.`;
  const bt = f.querySelector('[type=submit]'), rot = bt.textContent;
  bt.disabled = true; bt.textContent = 'Enviando…';
  try {
    const params = { nome: v('ct-n'), email: v('ct-m'), assunto: v('ct-a'), mensagem: v('ct-t'), pagina: location.href,
      data: new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) };
    const r = await enviarEmailjs(EMAILJS.template, params);
    if (!r.ok) throw new Error((await r.text().catch(() => '')) || 'HTTP ' + r.status);
    // Resposta automática ao visitante: se falhar, não atrapalha (a mensagem para a equipe já chegou).
    if (EMAILJS.resposta) enviarEmailjs(EMAILJS.resposta, params)
      .then(x => { if (!x.ok) x.text().then(m => console.warn('[MechKar] resposta automática:', m)); })
      .catch(e => console.warn('[MechKar] resposta automática:', e.message));
    try { localStorage.setItem('mk_contato_ultimo', String(Date.now())); } catch {}
    f.elements['ct-t'].value = '';
    fecharContato();
    toast('Mensagem enviada! Responderemos no seu e-mail.');
  } catch (err) {
    console.warn('[MechKar] EmailJS:', err.message);
    E.textContent = 'Não conseguimos enviar agora. Tente de novo em instantes ou use o Gmail logo abaixo.';
  } finally {
    bt.disabled = false; bt.textContent = rot;
  }
}
