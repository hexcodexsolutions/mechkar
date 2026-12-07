/* ==========================================================
   MECHKAR — CARTÃO RESUMO DA BUSCA
   Substitui a função vcardBusca(q) que telas.js utiliza.
   ========================================================== */

function vcardBusca(q, veic) {
    const codigo = q && q.c ? String(q.c).trim() : '';
    const nome = q && q.n ? String(q.n).trim() : '';

    if (!codigo && !nome) return '';

    const itens = [];

    if (nome) {
        itens.push(`
            <div class="vcard-busca-item">
                <span class="vcard-busca-label">${veic ? 'Modelo do veículo' : 'Nome da peça'}</span>
                <strong>${esc(nome)}</strong>
            </div>
        `);
    }

    if (codigo) {
        itens.push(`
            <div class="vcard-busca-item">
                <span class="vcard-busca-label">Código da peça</span>
                <strong>${esc(codigo)}</strong>
            </div>
        `);
    }

    return `
        <section class="vcard-busca" aria-label="Resumo da pesquisa">
            <div class="vcard-busca-titulo">Sua pesquisa</div>
            <div class="vcard-busca-conteudo">
                ${itens.join('')}
            </div>
        </section>
    `;
}