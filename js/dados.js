/*MechKar front-end. Dados das peças carregados pelo Firebase. */

const LOGO = './assets/images/logo.png?v=6';

/* Fotos das peças hospedadas no Cloudinary.
   Troque NOME_DA_NUVEM pelo "Cloud name" da sua conta (painel do Cloudinary).
   f_auto e q_auto escolhem o melhor formato e qualidade; c_limit,w_600 limita a largura a 600 px.
   Cada foto fica em mechkar/pecas/<id> (ex.: mechkar/pecas/p17), enviada por enviar-imagens-cloudinary.js. */
const CLOUDINARY_NUVEM = 'tzufxkll';
const FOTO_BASE = CLOUDINARY_NUVEM && CLOUDINARY_NUVEM !== 'NOME_DA_NUVEM'
    ? `https://res.cloudinary.com/${CLOUDINARY_NUVEM}/image/upload/f_auto,q_auto,c_limit,w_600/`
    : '';
const FOTO_NUVEM = FOTO_BASE ? FOTO_BASE + 'mechkar/pecas/' : '';
/* Foto enviada pelo painel /admin.html: o endereço fica no campo fotoId da peça. */
const fotoPeca = p => p && p.fotoId && FOTO_BASE ? FOTO_BASE + p.fotoId.split('/').map(encodeURIComponent).join('/') : '';

const ic = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;

const I = {
    menu: ic('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    mark: ic('<path d="M7 4h10v16l-5-4-5 4z"/>'),
    user: ic('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.5-3 9.500-3 11 0"/>'),
    dots: ic('<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>'),
    kebab: ic('<circle cx="12" cy="5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="19" r="1" fill="currentColor"/>'),
    chev: ic('<path d="M9 6l6 6-6 6"/>'),
    back: ic('<path d="M15 6l-6 6 6 6"/>'),
    eye: ic('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    search: ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    qr: ic('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z"/>'),
    car: ic('<path d="M3 16v-4l2-5h14l2 5v4M3 16h18M7 16v2M17 16v2"/><circle cx="7.500" cy="13" r=".5"/><circle cx="16.500" cy="13" r=".5"/>'),
    bulb: ic('<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.500c.7.700 1 1.500 1 2.500h6c0-1 .3-1.800 1-2.500A6 6 0 0012 3z"/>'),
    clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    gear: ic('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>'),
    speed: ic('<path d="M4 17a8 8 0 1116 0"/><path d="M12 17l4-5"/><circle cx="12" cy="17" r="1"/><path d="M6.300 11.300l1 .6M12 7v1.200M17.700 11.300l-1 .6"/>'),
    lupa: ic('<circle cx="10" cy="10" r="2.500"/><circle cx="10" cy="10" r="6" stroke-dasharray="2.500 2"/><circle cx="16" cy="16" r="4"/><path d="M19 19l3 3"/>')
};


/* Categorias de peças */
const CATL = {
    'Motor': 'Motores',
    'Coxim': 'Coxins',
    'Tensor de correia': 'Tensores de correia'
};

/* Função auxiliar para criação de SVG */
const sv = (conteudo) => {
    return `<svg viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linejoin="round"
        stroke-linecap="round"
        aria-hidden="true">${conteudo}</svg>`;
};

/* Ícones das categorias */
const IL = {
    'Motor': sv(
        '<rect x="14" y="40" width="72" height="34" rx="5"/>' +
        '<path d="M22 40V28h12v12M44 40V28h12v12M66 40V28h12v12M14 56H6M86 56h8M30 74v8h40v-8"/>' +
        '<circle cx="32" cy="57" r="5"/>' +
        '<circle cx="50" cy="57" r="5"/>' +
        '<circle cx="68" cy="57" r="5"/>'
    ),

    'Coxim': sv(
        '<rect x="30" y="18" width="40" height="9" rx="2"/>' +
        '<path d="M50 18v-8M44 10h12M33 27l-8 38h50l-8-38M36 40h28M32 54h36"/>' +
        '<rect x="16" y="65" width="68" height="11" rx="2"/>' +
        '<circle cx="24" cy="70.5" r="2"/>' +
        '<circle cx="76" cy="70.5" r="2"/>'
    ),

    'Tensor de correia': sv(
        '<circle cx="42" cy="56" r="22"/>' +
        '<circle cx="42" cy="56" r="8"/>' +
        '<path d="M42 34l22-14h14v12L64 48M20 84h44"/>' +
        '<circle cx="72" cy="26" r="3"/>'
    )
};

/* As peças serão carregadas diretamente do Firestore. */
var PARTS = [];
