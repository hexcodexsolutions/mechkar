/* MechKar — relacionamentos de veículos, compatibilidades e motores do Firestore. */
const canonVeic = nome => String(nome || '').trim();
const chaveVeic = nome => String(nome || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]/g, '');

function compatibilidadesDaPeca(peca) {
  if (!peca) return [];

  const internas = Array.isArray(peca.compat) ? peca.compat : [];
  const externas = (window.COMPATIBILITIES || [])
    .filter(c => c.partId === String(peca.id))
    .map(c => {
      const veiculo = (window.VEHICLES || []).find(v => v.id === c.vehicleId);
      return {
        m: c.vehicleName || c.sourceModel || veiculo?.nome || '',
        a: c.years || '',
        mot: '',
        obs: '',
        vehicleId: c.vehicleId || ''
      };
    }).filter(c => c.m);

  const resultado = new Map();
  [...internas, ...externas].forEach(c => {
    const m = String(c.m || c.modelo || '').trim();
    if (!m) return;
    const a = String(c.a || c.anos || '').trim();
    const id = String(c.vehicleId || '');
    const chave = `${chaveVeic(m)}|${a}`;
    const anterior = resultado.get(chave);
    resultado.set(chave, anterior
      ? { ...anterior, ...c, m, a, vehicleId: id || anterior.vehicleId || '' }
      : { ...c, m, a, vehicleId: id });
  });
  // Uma linha sem anos não aparece se o mesmo veículo já tem linha com anos;
  // o vehicleId dela passa para essas linhas (evita "Não informado" duplicado).
  const linhas = [...resultado.values()];
  return linhas.filter(c => {
    if (c.a) return true;
    const comAnos = linhas.filter(x => x.a && chaveVeic(x.m) === chaveVeic(c.m));
    comAnos.forEach(x => { if (!x.vehicleId && c.vehicleId) x.vehicleId = c.vehicleId; });
    return !comAnos.length;
  });
}

function intervaloAnos(valor) {
  const anos = (String(valor || '').match(/(?:19|20)\d{2}/g) || []).map(Number);
  if (!anos.length) return null;
  return { inicio: Math.min(...anos), fim: Math.max(...anos) };
}

function motoresPorAno(nome, anos, vehicleId = '') {
  const veiculos = window.VEHICLES || [];
  const motores = window.ENGINES || [];
  const chave = chaveVeic(nome);
  const veiculo = veiculos.find(v =>
    (vehicleId && v.id === String(vehicleId)) || chaveVeic(v.nome) === chave
  );
  const ids = new Set([String(vehicleId || ''), String(veiculo?.id || '')].filter(Boolean));
  const periodoPeca = intervaloAnos(anos);

  const encontrados = motores.filter(e => {
    const mesmoId = e.vehicleId && ids.has(String(e.vehicleId));
    const mesmoNome = e.veiculo && chaveVeic(e.veiculo) === chave;
    if (!mesmoId && !mesmoNome) return false;

    // Sem anos informados na compatibilidade, exibe os motores cadastrados do veículo.
    if (!periodoPeca) return true;

    const periodoMotor = intervaloAnos(e.anos);
    // Se o cadastro do motor não informa anos, não presume aplicação.
    if (!periodoMotor) return false;
    return periodoMotor.inicio <= periodoPeca.fim && periodoMotor.fim >= periodoPeca.inicio;
  });

  return [...new Set(encontrados.map(e => {
    const cil = String(e.cil || '').trim();
    const partes = [e.motor, cil ? (/\bL\b/.test(cil) ? cil : `${cil} L`) : '', e.comb].filter(Boolean);
    return partes.join(' · ');
  }).filter(Boolean))];
}

window.mkCompatibilidadesDaPeca = compatibilidadesDaPeca;
window.mkMotoresPorAno = motoresPorAno;

/* ---------- Veículos: identificação, foto e ficha ---------- */

// Nomes aceitos para um veículo: o nome inteiro e cada parte separada por "/"
// ("Passat CC / CC" aceita "Passat CC / CC", "Passat CC" e "CC").
const nomesDoVeiculo = v => [v.nome, ...String(v.nome).split('/')].map(chaveVeic).filter(Boolean);

function veiculoPorNome(nome) {
  const k = chaveVeic(nome);
  if (!k) return null;
  return (window.VEHICLES || []).find(v => chaveVeic(v.nome) === k || v.id === String(nome))
    || (window.VEHICLES || []).find(v => nomesDoVeiculo(v).includes(k)) || null;
}

// A busca é por um modelo quando o nome digitado é exatamente o de um veículo cadastrado.
function veiculoDaBusca(q) {
  if (!q || q.c || !String(q.n || '').trim()) return null;
  return veiculoPorNome(q.n);
}

function pecasDoVeiculo(nome) {
  const v = veiculoPorNome(nome);
  const chaves = v ? nomesDoVeiculo(v) : [chaveVeic(nome)];
  return (window.PARTS || []).filter(p => {
    const especificas = compatibilidadesDaPeca(p).some(c =>
      (v && c.vehicleId === v.id) || chaves.includes(chaveVeic(c.m)));
    const genericas = (Array.isArray(p.genericCompat) ? p.genericCompat : [])
      .some(g => /^todos os modelos volkswagen$/i.test(String(g.sourceModel || '').trim()));
    return especificas || genericas;
  });
}

const anoInicial = a => (String(a || '').match(/(?:19|20)\d{2}/) || ['9999'])[0];
const motoresDoVeiculo = v => (window.ENGINES || [])
  .filter(e => v && (e.vehicleId === v.id || chaveVeic(e.veiculo) === chaveVeic(v.nome)))
  .sort((a, b) => anoInicial(a.anos).localeCompare(anoInicial(b.anos)) || a.motor.localeCompare(b.motor));

// Foto do veículo, em ordem: Cloudinary (mechkar/veiculos/<id>), a imagem original no
// Wikimedia Commons (v.foto.url) e assets/veiculos/<id>.jpg. Sem nenhuma, fica o desenho de carro.
const FOTO_VEIC = (typeof CLOUDINARY_NUVEM !== 'undefined' && CLOUDINARY_NUVEM && CLOUDINARY_NUVEM !== 'NOME_DA_NUVEM')
  ? `https://res.cloudinary.com/${CLOUDINARY_NUVEM}/image/upload/f_auto,q_auto,c_fill,g_auto,w_720,h_450/mechkar/veiculos/`
  : '';
const FOTO_VEIC_BASE = FOTO_VEIC ? FOTO_VEIC.replace(/mechkar\/veiculos\/$/, '') : '';
const fontesFotoVeic = v => [
  // foto enviada pelo painel /admin.html (campo foto.cloudId)
  FOTO_VEIC_BASE && v.foto && v.foto.cloudId ? FOTO_VEIC_BASE + v.foto.cloudId.split('/').map(encodeURIComponent).join('/') : '',
  FOTO_VEIC ? FOTO_VEIC + encodeURIComponent(v.id) : '',
  v.foto && /^https:\/\//.test(v.foto.url || '') ? v.foto.url : '',
  `assets/veiculos/${encodeURIComponent(v.id)}.jpg`
].filter(Boolean);
function fotoVeicErro(img) {
  const lista = JSON.parse(img.dataset.fontes || '[]'), n = (+img.dataset.t || 0) + 1;
  if (n < lista.length) { img.dataset.t = n; img.src = lista[n]; } else img.remove();
}
function fotoVeiculo(v, cls = '') {
  if (!v) return '';
  const fontes = fontesFotoVeic(v);
  return `<div class="vfoto ${cls}"><span class="vfoto-ic" aria-hidden="true">${I.car}</span>`
    + `<img src="${esc(fontes[0])}" alt="Foto do ${esc(v.nome)}" data-fontes="${esc(JSON.stringify(fontes))}" referrerpolicy="no-referrer" onerror="fotoVeicErro(this)"></div>`;
}

// Crédito exigido pelas licenças livres (CC BY / CC BY-SA) das fotos do Wikimedia Commons.
function creditoFoto(v) {
  const f = v && v.foto;
  if (!f || !f.autor || (f.cloudId && f.propria)) return '';
  const autor = f.pagina ? `<a href="${esc(f.pagina)}" target="_blank" rel="noopener">${esc(f.autor)}</a>` : esc(f.autor);
  return `<p class="vfoto-cred">Foto: ${autor}${f.licenca ? ` · ${esc(f.licenca)}` : ''}${f.fonte ? ` · ${esc(f.fonte)}` : ''}</p>`;
}

// Cartão do modelo na tela de resultados (coluna da direita).
function cartaoVeiculoBusca(v, n) {
  return `<aside class="res-veic-card" aria-label="Modelo encontrado"><div>${fotoVeiculo(v)}${creditoFoto(v)}</div><div class="rvc-txt"><span class="rvc-tag">Modelo</span><b>${esc(v.nome)}</b>${v.origem ? `<small>${esc(v.origem)}</small>` : ''}<small>${n} ${n === 1 ? 'peça compatível' : 'peças compatíveis'}</small><button class="pill" data-a="veic" data-v="${esc(v.nome)}">Ver ficha do veículo</button></div></aside>`;
}

function fichaTecnica(v) {
  const secoes = (Array.isArray(v?.informacoes) ? v.informacoes : []).filter(s => s && Array.isArray(s.itens) && s.itens.length);
  if (!secoes.length) return '<p class="vazio">Ficha técnica detalhada ainda não cadastrada para este veículo.</p>';
  return secoes.map(s => `<div class="ficha-sec">${s.titulo ? `<h3>${esc(s.titulo)}</h3>` : ''}<dl>${s.itens.map(i =>
    i.r ? `<div><dt>${esc(i.r)}</dt><dd>${esc(i.v)}</dd></div>` : `<div class="so"><dd>${esc(i.v)}</dd></div>`).join('')}</dl></div>`).join('');
}

function tabelaMotores(motores) {
  if (!motores.length) return '<p class="vazio">Motorizações ainda não cadastradas para este veículo.</p>';
  return `<div class="tw"><table class="ct"><thead><tr><th>Motor</th><th>Cilindrada</th><th>Combustível</th><th>Anos</th></tr></thead><tbody>${motores.map(e =>
    `<tr><td>${esc(e.motor)}</td><td>${esc(e.cil || '—')}</td><td>${esc(e.comb || '—')}</td><td>${esc(e.anos || '—')}</td></tr>`).join('')}</tbody></table></div>`;
}

window.mkVeiculoDaBusca = veiculoDaBusca;
window.mkPecasDoVeiculo = pecasDoVeiculo;

V.veiculo = () => {
  const v = veiculoPorNome(S.veic);
  const nome = v ? v.nome : canonVeic(S.veic);
  const pecas = pecasDoVeiculo(nome);
  const motores = motoresDoVeiculo(v);
  const nPecas = `${pecas.length} ${pecas.length === 1 ? 'peça compatível' : 'peças compatíveis'}`;
  const grade = pecas.length
    ? `<div class="grid">${pecas.map(card).join('')}</div>`
    : '<div class="empty">Não há peças cadastradas para este veículo no catálogo atual.</div>';
  shell(header(1),
    `<div class="top"><button class="back" data-a="back">${I.back}<span>Voltar</span></button></div>`
    + `<section class="vei-hero">${v ? `<div>${fotoVeiculo(v, 'grande')}${creditoFoto(v)}</div>` : ''}<div class="vei-info"><span class="rvc-tag">Ficha do veículo</span><h1 id="h" tabindex="-1">${esc(nome)}</h1>${v?.origem ? `<p class="vei-orig">${esc(v.origem)}</p>` : ''}<div class="vei-chips"><span>${nPecas}</span>${v ? `<span>${motores.length} ${motores.length === 1 ? 'motorização' : 'motorizações'}</span>` : ''}</div><button type="button" class="pill" onclick="document.getElementById('pecas-veic').scrollIntoView({behavior:'smooth'})">Ver peças compatíveis</button></div></section>`
    + (v ? `<section class="sec vei-sec"><h2>Motorizações</h2>${tabelaMotores(motores)}</section><section class="sec vei-sec"><h2>Ficha técnica</h2>${fichaTecnica(v)}</section>` : '')
    + `<section class="sec vei-sec" id="pecas-veic"><h2>Peças compatíveis</h2></section>${grade}`);
};
