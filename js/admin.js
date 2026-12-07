/* MechKar — painel administrativo (admin.html).
   Só contas com a credencial "admin" conseguem gravar: as regras do Firestore conferem isso.
   A credencial é dada pelo script js/definir-admin.js. */
import { firebaseConfig } from "./firebase-config.js";
import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
    getAuth, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider,
    signOut, createUserWithEmailAndPassword, sendEmailVerification, updateProfile
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
    getFirestore, collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, writeBatch, query, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
auth.languageCode = "pt-BR";

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fold = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const slug = s => fold(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const numId = id => Number(String(id).replace(/\D/g, "")) || 0;
let tt; const toast = m => { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3800); };
const LOGO = "assets/images/logo.png?v=6";
const EMAIL_ADMIN = "mechkarsystem@gmail.com"; // recebe os pedidos de acesso ao painel
const PAINEL_URL = () => location.origin + location.pathname;
const tempo = t => t?.toDate ? t.toDate().getTime() : (t ? new Date(t).getTime() || 0 : 0);
const dataBR = t => { const n = tempo(t); return n ? new Date(n).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—"; };
/* Links para escrever um e-mail já preenchido (Gmail, Outlook ou o app padrão). São links normais: o navegador não bloqueia. */
const linkEmail = (via, para, assunto, corpo) => {
    const q = encodeURIComponent;
    if (via === "outlook") return `https://outlook.live.com/mail/0/deeplink/compose?to=${q(para)}&subject=${q(assunto)}&body=${q(corpo)}`;
    if (via === "app") return `mailto:${para}?subject=${q(assunto)}&body=${q(corpo)}`;
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${q(para)}&su=${q(assunto)}&body=${q(corpo)}`;
};
const botoesEmail = (para, assunto, corpo, rotulo) => `<div class="email-bts">
    <a class="btn pri" target="_blank" rel="noopener" href="${esc(linkEmail("gmail", para, assunto, corpo))}">${IC.carta}${esc(rotulo)}</a>
    <div class="email-alt">Ou pelo <a target="_blank" rel="noopener" href="${esc(linkEmail("outlook", para, assunto, corpo))}">Outlook</a> · <a href="${esc(linkEmail("app", para, assunto, corpo))}">app de e-mail</a></div></div>`;
const NUVEM = "tzufxkll";
const PRESET = "mechkar_painel"; // preset sem assinatura (criado com: node enviar-imagens-cloudinary.js --criar-preset)
const urlFoto = (publicId, larg = 240) => `https://res.cloudinary.com/${NUVEM}/image/upload/f_auto,q_auto,c_limit,w_${larg}/${String(publicId).split("/").map(encodeURIComponent).join("/")}`;

/* Reduz a foto no navegador (máx. 1600 px, JPEG) e envia ao Cloudinary. Devolve o public_id. */
async function reduzir(arquivo) {
    const img = await createImageBitmap(arquivo);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok, erro) => c.toBlob(b => b ? ok(b) : erro(new Error("Não foi possível ler a imagem.")), "image/jpeg", 0.88));
}
async function enviarFoto(arquivo, pasta, id) {
    if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem (JPG, PNG ou WebP).");
    const form = new FormData();
    form.append("file", await reduzir(arquivo), `${id}.jpg`);
    form.append("upload_preset", PRESET);
    form.append("public_id", `${pasta}/${id}-${Date.now().toString(36)}`);
    const r = await fetch(`https://api.cloudinary.com/v1_1/${NUVEM}/image/upload`, { method: "POST", body: form });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
        const m = j.error?.message || `HTTP ${r.status}`;
        throw new Error(/preset/i.test(m) ? `O Cloudinary recusou o envio (${m}). Crie o preset rodando: node enviar-imagens-cloudinary.js --criar-preset` : `Falha ao enviar a foto: ${m}`);
    }
    return j.public_id;
}
const campoArquivo = (rotulo, atual, ajuda) => `<div class="prev-foto">${atual ? `<img id="foto-prev" src="${esc(atual)}" alt="" onerror="this.style.visibility='hidden'">` : `<img id="foto-prev" alt="" style="visibility:hidden">`}
    <div style="display:grid;gap:6px"><span>${esc(ajuda)}</span><label class="btn" style="justify-self:start">${IC.baixar.replace("M12 4v11M7 10l5 5 5-5M5 20h14", "M12 20V9M7 14l5-5 5 5M5 4h14")}${esc(rotulo)}<input type="file" id="f-arquivo" accept="image/*" hidden></label><span id="foto-nome"></span></div></div>`;
const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
    mais: ico('<path d="M12 5v14M5 12h14"/>'), lixo: ico('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    baixar: ico('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'), lapis: ico('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    sair: ico('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'), site: ico('<path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/><circle cx="12" cy="12" r="8"/>'),
    lua: ico('<path d="M20 14A8 8 0 1110 4a6 6 0 0010 10z"/>').replace('<svg ', '<svg class="lua" '),
    sol: ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>').replace('<svg ', '<svg class="sol" '),
    peca: ico('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
    carro: ico('<path d="M5 16V11l2-5h10l2 5v5M3 16h18M5 11h14"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>'),
    motor: ico('<path d="M7 8h8l2 3h3v6h-3l-2 2H8l-2-3H4v-5h3z"/><path d="M10 5h4M12 5v3"/>'),
    elo: ico('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
    pessoa: ico('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    foto: ico('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>'),
    chave: ico('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>'),
    carta: ico('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
    cadeado: ico('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4M12 15v2"/>')
};
const ABA_IC = { parts: "peca", vehicles: "carro", engines: "motor", compatibilities: "elo", users: "pessoa", categorias: "foto", pedidos: "chave" };
const cabecalho = (titulo, sub) => `<header class="adm-cab"><h1>${esc(titulo)}</h1>${sub ? `<span>${sub}</span>` : ""}</header>`;

const E = { user: null, aba: "parts", dados: {}, admins: new Set(), busca: "", limite: 60 };

/* ---------- carga das coleções ---------- */
async function carregar(col) {
    const s = await getDocs(collection(db, col));
    E.dados[col] = s.docs.map(d => ({ ...d.data(), id: d.id }));
    return E.dados[col];
}
const veiculos = () => (E.dados.vehicles || []).slice().sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
const pecaPorId = id => (E.dados.parts || []).find(p => p.id === id);
const veicPorId = id => (E.dados.vehicles || []).find(v => v.id === id);
const listaDatalist = (id, valores) => `<datalist id="${id}">${[...new Set(valores.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "pt-BR")).map(v => `<option value="${esc(v)}">`).join("")}</datalist>`;

/* ---------- definição de cada aba ---------- */
const ABAS = {
    parts: {
        titulo: "Peças", col: "parts", nome: p => p.nome,
        aviso: "As peças gravadas aqui vão direto para o site. O arquivo js/pecas.json deixa de ser a cópia oficial: use \"Exportar JSON\" para guardar uma cópia, e não rode o migrar-pecas.js por cima destas alterações.",
        busca: p => [p.id, p.nome, p.codigo, p.categoria, ...(p.compat || []).map(c => c.m)].join(" "),
        ordem: (a, b) => numId(a.id) - numId(b.id),
        colunas: [
            ["ID", p => `<b>${esc(p.id)}</b>`],
            ["Nome", p => `<div class="corta">${esc(p.nome)}</div><div class="mini">${esc(p.codigo)}</div>`],
            ["Categoria", p => esc(p.categoria)],
            ["Veículos", p => `<div class="corta mini">${esc((p.compat || []).map(c => c.m + (c.a ? " " + c.a : "")).join("; ") || "—")}</div>`]
        ],
        novoId: () => "p" + (Math.max(0, ...(E.dados.parts || []).map(p => numId(p.id))) + 1),
        campos: () => [
            { k: "id", r: "ID", fixoAoEditar: true, ajuda: "Gerado automaticamente (p + número)." },
            { k: "codigo", r: "Código", obrig: true },
            { k: "nome", r: "Nome", obrig: true, largo: true },
            { k: "categoria", r: "Categoria", obrig: true, lista: (E.dados.parts || []).map(p => p.categoria) },
            { k: "fotoCat", r: "Foto da categoria", ajuda: "Nome do arquivo em assets/pecas/categorias (ex.: filtro-oleo).", lista: (E.dados.parts || []).map(p => p.fotoCat) },
            { k: "ref", r: "Tipo de código / referência", largo: true },
            { k: "desc", r: "Descrição", tipo: "area", largo: true },
            { k: "nota", r: "Nota", tipo: "area", largo: true },
            { k: "fonte", r: "Fonte (link)", largo: true },
            { k: "alt", r: "Referências de série VW", tipo: "listaTexto", largo: true, ajuda: "Separe por ponto e vírgula." },
            { k: "eq", r: "Equivalentes de mercado", tipo: "listaTexto", largo: true, ajuda: "Separe por ponto e vírgula." },
            { k: "compat", r: "Compatibilidade", tipo: "compat" },
            { k: "_foto", tipo: "fotoPeca" }
        ],
        aoExcluir: async p => {
            const ligadas = await getDocs(query(collection(db, "compatibilities"), where("partId", "==", p.id)));
            return { extras: ligadas.docs.map(d => d.ref), texto: ligadas.size ? `Também serão apagadas ${ligadas.size} linha(s) da coleção de compatibilidades ligadas a esta peça.` : "" };
        }
    },
    vehicles: {
        titulo: "Veículos", col: "vehicles", nome: v => v.nome,
        busca: v => [v.id, v.nome, v.origem].join(" "),
        ordem: (a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"),
        colunas: [
            ["ID", v => `<b>${esc(v.id)}</b>`],
            ["Nome", v => esc(v.nome)],
            ["Origem", v => `<div class="corta mini">${esc(v.origem || "—")}</div>`],
            ["Ficha", v => { const s = (v.informacoes || []).length, i = (v.informacoes || []).reduce((n, x) => n + (x.itens || []).length, 0); return s ? `<span class="selo az">${s} seções · ${i} itens</span>` : `<span class="selo">sem ficha</span>`; }],
            ["Motores", v => String((E.dados.engines || []).filter(e => e.vehicleId === v.id).length)]
        ],
        novoId: f => slug(f.nome || ""),
        campos: () => [
            { k: "nome", r: "Nome", obrig: true },
            { k: "id", r: "ID", fixoAoEditar: true, ajuda: "Gerado a partir do nome (ex.: polo-sedan)." },
            { k: "origem", r: "Origem", largo: true, ajuda: "Ex.: Fabricado no Brasil, 2003 a 2021." },
            { k: "foto", r: "Foto", tipo: "foto" },
            { k: "informacoes", r: "Ficha técnica", tipo: "secoes" }
        ],
        aoExcluir: async v => {
            const m = await getDocs(query(collection(db, "engines"), where("vehicleId", "==", v.id)));
            const c = await getDocs(query(collection(db, "compatibilities"), where("vehicleId", "==", v.id)));
            const partes = [m.size && `${m.size} motor(es)`, c.size && `${c.size} linha(s) de compatibilidade`].filter(Boolean);
            return { extras: [...m.docs, ...c.docs].map(d => d.ref), texto: partes.length ? `Também serão apagados ${partes.join(" e ")} deste veículo. As compatibilidades escritas dentro das peças não mudam.` : "" };
        }
    },
    engines: {
        titulo: "Motores", col: "engines", nome: e => `${e.veiculo || e.vehicleId} ${e.motor}`,
        busca: e => [e.id, e.veiculo, e.vehicleId, e.motor, e.cil, e.comb, e.anos].join(" "),
        ordem: (a, b) => String(a.veiculo).localeCompare(String(b.veiculo), "pt-BR") || String(a.anos).localeCompare(String(b.anos)),
        colunas: [
            ["Veículo", e => esc(e.veiculo || e.vehicleId)],
            ["Motor", e => esc(e.motor)],
            ["Cilindrada", e => esc(e.cil || "—")],
            ["Combustível", e => esc(e.comb || "—")],
            ["Anos", e => esc(e.anos || "—")]
        ],
        novoId: f => { const base = f.vehicleId || "motor"; let n = 1; while ((E.dados.engines || []).some(e => e.id === `${base}-${String(n).padStart(2, "0")}`)) n++; return `${base}-${String(n).padStart(2, "0")}`; },
        campos: () => [
            { k: "vehicleId", r: "Veículo", obrig: true, tipo: "select", opcoes: veiculos().map(v => [v.id, v.nome]) },
            { k: "id", r: "ID", fixoAoEditar: true, ajuda: "Gerado a partir do veículo (ex.: gol-03)." },
            { k: "motor", r: "Motor", obrig: true, ajuda: "Ex.: EA211 1.0 MPI 12V" },
            { k: "cil", r: "Cilindrada", ajuda: "Ex.: 1.0 L ou 1.4 L turbo" },
            { k: "comb", r: "Combustível", lista: ["Flex", "Gasolina", "Diesel", "Etanol"] },
            { k: "anos", r: "Anos", ajuda: "Ex.: 2015–2021" }
        ],
        antesDeGravar: f => { f.veiculo = veicPorId(f.vehicleId)?.nome || f.veiculo || ""; }
    },
    compatibilities: {
        titulo: "Compatibilidades", col: "compatibilities", nome: c => `${c.partId} × ${c.vehicleName || c.vehicleId}`,
        aviso: "Esta aba é a coleção de ligações peça × veículo. A tabela que aparece em cada peça também usa a lista de compatibilidade da própria peça (aba Peças).",
        busca: c => { const p = pecaPorId(c.partId); return [c.id, c.partId, p?.nome, p?.codigo, c.vehicleName, c.vehicleId, c.sourceModel, c.years].join(" "); },
        ordem: (a, b) => numId(a.partId) - numId(b.partId) || String(a.vehicleName).localeCompare(String(b.vehicleName), "pt-BR"),
        colunas: [
            ["Peça", c => { const p = pecaPorId(c.partId); return `<b>${esc(c.partId)}</b><div class="mini corta">${esc(p?.nome || "peça não encontrada")}</div>`; }],
            ["Veículo", c => esc(c.vehicleName || veicPorId(c.vehicleId)?.nome || c.vehicleId)],
            ["Modelo na fonte", c => `<span class="mini">${esc(c.sourceModel || "—")}</span>`],
            ["Anos", c => esc(c.years || "—")]
        ],
        novoId: f => `${f.partId}-${f.vehicleId}-${Date.now().toString(36)}`,
        campos: () => [
            { k: "partId", r: "Peça (ID)", obrig: true, lista: (E.dados.parts || []).map(p => p.id), ajuda: "Ex.: p195. O nome aparece na lista ao digitar." },
            { k: "vehicleId", r: "Veículo", obrig: true, tipo: "select", opcoes: veiculos().map(v => [v.id, v.nome]) },
            { k: "years", r: "Anos", ajuda: "Ex.: 2010–2014" },
            { k: "sourceModel", r: "Modelo como aparece na fonte", ajuda: "Opcional." }
        ],
        antesDeGravar: f => { f.vehicleName = veicPorId(f.vehicleId)?.nome || ""; if (!pecaPorId(f.partId)) throw new Error(`Não existe peça com o ID ${f.partId}.`); }
    },
    users: {
        titulo: "Usuários", col: "users", nome: u => u.email || u.nome,
        aviso: "Contas novas recebem um e-mail de confirmação. \"Bloquear\" impede a pessoa de usar o site (ela é desconectada ao entrar). Excluir aqui apaga só o perfil; para apagar a conta de login, use o script js/definir-admin.js --excluir-conta. Administradores também são definidos por esse script.",
        busca: u => [u.nome, u.email, u.id].join(" "),
        ordem: (a, b) => String(a.email || a.nome).localeCompare(String(b.email || b.nome), "pt-BR"),
        colunas: [
            ["Nome", u => `${esc(u.nome || "—")}${E.admins.has(u.id) ? ' <span class="selo az">admin</span>' : ""}${u.bloqueado ? ' <span class="selo verm">bloqueado</span>' : ""}`],
            ["E-mail", u => `<span class="mini">${esc(u.email || "—")}</span>`],
            ["Favoritos", u => String((u.fav || []).length)],
            ["Histórico", u => String((u.his || []).length)]
        ],
        campos: novo => novo ? [
            { k: "nome", r: "Nome", obrig: true },
            { k: "email", r: "E-mail", obrig: true, tipoInput: "email" },
            { k: "_senha", r: "Senha inicial", obrig: true, tipoInput: "password", ajuda: "Mínimo de 6 caracteres. A pessoa recebe o e-mail de confirmação." }
        ] : [
            { k: "nome", r: "Nome", obrig: true },
            { k: "email", r: "E-mail", somenteLeitura: true },
            { k: "bloqueado", r: "Conta bloqueada", tipo: "bool" },
            { k: "_limpar", tipo: "limparUsuario" }
        ]
    }
};

/* ---------- telas ---------- */
function telaLogin(msg = "") {
    $("#app").innerHTML = `<main class="adm-login"><form class="box" id="f-login" novalidate>
      <div class="brand"><img src="${LOGO}" alt="">MechKar<small>Admin</small></div>
      <h1>Painel administrativo</h1><p>Entre com uma conta de administrador.</p>
      <div class="campo"><label for="lg-email">E-mail</label><input id="lg-email" type="email" autocomplete="username" required></div>
      <div class="campo"><label for="lg-senha">Senha</label><input id="lg-senha" type="password" autocomplete="current-password" required></div>
      <p class="adm-erro" id="lg-erro" role="alert">${esc(msg)}</p>
      <button class="btn pri" type="submit">Entrar</button>
      <button class="btn" type="button" id="lg-google">Entrar com Google</button>
      <p><a href="./">Voltar ao site</a></p></form></main>`;
    $("#f-login").addEventListener("submit", async e => {
        e.preventDefault();
        const em = $("#lg-email").value.trim(), se = $("#lg-senha").value;
        if (!em || !se) { $("#lg-erro").textContent = "Informe e-mail e senha."; return; }
        try { await signInWithEmailAndPassword(auth, em, se); } catch (err) { $("#lg-erro").textContent = erroAuth(err); }
    });
    $("#lg-google").addEventListener("click", () => signInWithPopup(auth, new GoogleAuthProvider()).catch(err => $("#lg-erro").textContent = erroAuth(err)));
}

const erroAuth = e => ({
    "auth/invalid-credential": "E-mail ou senha incorretos.", "auth/too-many-requests": "Muitas tentativas. Aguarde um pouco.",
    "auth/popup-closed-by-user": "Login cancelado.", "auth/network-request-failed": "Sem conexão.",
    "auth/email-already-in-use": "Já existe uma conta com esse e-mail.", "auth/weak-password": "A senha precisa de pelo menos 6 caracteres.",
    "auth/invalid-email": "E-mail inválido.", "permission-denied": "Sem permissão. Esta conta é administradora? (saia e entre de novo depois de receber a permissão)"
}[e?.code] || e?.message || "Algo deu errado.");

/* Conta sem permissão: pode pedir acesso. O pedido fica em pedidosAdmin/<uid> (aparece na aba
   "Pedidos de acesso" do painel) e a pessoa avisa o administrador por e-mail. */
const corpoPedido = p => `Olá,

Gostaria de ter acesso ao painel administrativo do MechKar.

Nome: ${p.nome}
E-mail da conta: ${p.email}
E-mail confirmado: ${p.verificado ? "sim" : "não"}
Motivo: ${p.motivo || "(não informado)"}

Para aprovar ou recusar, abra o painel e vá até a aba "Pedidos de acesso":
${PAINEL_URL()}
`;
async function telaSemPermissao(u, tok) {
    const p = await getDoc(doc(db, "pedidosAdmin", u.uid)).then(s => s.exists() ? s.data() : null).catch(() => null);
    const assunto = "[MechKar] Pedido de acesso ao painel administrativo";
    let meio;
    if (p?.status === "pendente") {
        meio = `<div class="sp-status pend"><b>Pedido enviado</b><span>Registrado em ${esc(dataBR(p.criadoEm))}. Aguardando a aprovação de um administrador.</span></div>
          <p>Avise o administrador por e-mail para ele ver o pedido mais rápido:</p>
          ${botoesEmail(EMAIL_ADMIN, assunto, corpoPedido(p), "Enviar e-mail ao administrador")}
          <p class="sp-dica">Depois de aprovado, saia e entre de novo para abrir o painel.</p>`;
    } else {
        meio = `${p?.status === "recusado"
            ? `<div class="sp-status recus"><b>Pedido recusado</b><span>Em ${esc(dataBR(p.decididoEm))}. Você pode pedir de novo explicando melhor o motivo.</span></div>`
            : `<p>Você pode pedir acesso abaixo. O pedido fica registrado no painel e você avisa o administrador por e-mail.</p>`}
          <form id="f-pedido" class="sp-form" novalidate>
            <div class="campo"><label for="pd-nome">Seu nome</label><input id="pd-nome" maxlength="60" autocomplete="name" value="${esc(p?.nome || u.displayName || "")}"></div>
            <div class="campo"><label for="pd-motivo">Por que precisa de acesso?</label><textarea id="pd-motivo" maxlength="500" placeholder="Ex.: faço parte da equipe e vou cadastrar as peças do catálogo.">${esc(p?.motivo || "")}</textarea><small><span id="pd-cont">0</span>/500</small></div>
            <p class="adm-erro" id="pd-erro" role="alert"></p>
            <button class="btn pri" type="submit" id="pd-enviar">${IC.chave}Pedir acesso de administrador</button>
          </form>`;
    }
    $("#app").innerHTML = `<main class="adm-login"><div class="box sp">
      <div class="brand"><img src="${LOGO}" alt="">MechKar<small>Admin</small></div>
      <div class="sp-icone">${IC.cadeado}</div>
      <h1>Sem permissão</h1><p>A conta <b>${esc(u.email || "")}</b> ainda não é administradora.</p>
      ${meio}
      <div class="sp-rodape"><button class="btn leve" type="button" id="sp-sair">${IC.sair}Sair</button><a class="btn leve" href="./">${IC.site}Voltar ao site</a></div></div></main>`;
    $("#sp-sair").onclick = () => signOut(auth);
    const f = $("#f-pedido");
    if (!f) return;
    const mot = $("#pd-motivo"), cont = () => $("#pd-cont").textContent = mot.value.length;
    mot.oninput = cont; cont();
    f.onsubmit = async e => {
        e.preventDefault();
        const nome = $("#pd-nome").value.trim(), motivo = mot.value.trim(), erro = $("#pd-erro"), bt = $("#pd-enviar");
        if (nome.length < 2) { erro.textContent = "Informe seu nome."; return; }
        if (motivo.length < 10) { erro.textContent = "Explique em poucas palavras por que precisa de acesso (mínimo de 10 caracteres)."; return; }
        if (!u.email) { erro.textContent = "Esta conta não tem e-mail. Entre com uma conta de e-mail ou Google."; return; }
        erro.textContent = ""; bt.disabled = true;
        try {
            await setDoc(doc(db, "pedidosAdmin", u.uid), {
                nome, email: u.email, verificado: tok?.claims?.email_verified === true,
                motivo, status: "pendente", criadoEm: serverTimestamp()
            });
            toast("Pedido registrado. Agora envie o e-mail ao administrador.");
            await telaSemPermissao(u, tok);
        } catch (err) {
            erro.textContent = err?.code === "permission-denied"
                ? "Não foi possível registrar o pedido. As regras novas do Firestore já foram publicadas?"
                : erroAuth(err);
            bt.disabled = false;
        }
    };
}

function shell() {
    const tema = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
$("#app").innerHTML = `<header class="adm-hdr"><span class="brand"><img src="${LOGO}" alt="">MechKar<small>Admin</small></span>
      <div class="dir"><span class="quem">${esc(E.user.email || "")}</span>
      <a class="btn leve" href="./" target="_blank" rel="noopener">${IC.site}Ver site</a>
      <button class="btn leve tema" id="tema" data-tema="${tema()}" aria-label="${tema() === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}" title="${tema() === "dark" ? "Modo claro" : "Modo escuro"}">${IC.sol}${IC.lua}</button>
      <button class="btn" id="sair">${IC.sair}Sair</button></div></header>
      <nav class="adm-abas" role="tablist" aria-label="Seções">${(() => {
        // Abas em dois grupos (Catálogo | Contas) com nomes curtos; o nome completo fica no título da seção e na dica.
        const aba = (k, curto, completo, icone, n = "", extra = "") => `<button role="tab" data-aba="${k}" aria-selected="${E.aba === k}"${curto !== completo ? ` title="${completo}" aria-label="${completo}"` : ""}${extra}>${IC[icone] || ""}${curto}${n !== "" ? `<span class="n${k === "pedidos" ? " alerta" : ""}">${n || ""}</span>` : ""}</button>`;
        const qtd = k => (E.dados[ABAS[k].col] || []).length;
        const pend = (E.dados.pedidosAdmin || []).filter(p => p.status === "pendente").length;
        return `<div class="grupo-abas" role="presentation" data-grupo="Catálogo">
            ${["parts", "vehicles", "engines", "compatibilities"].map(k => aba(k, ABAS[k].titulo, ABAS[k].titulo, ABA_IC[k], qtd(k))).join("")}
            ${aba("categorias", "Fotos", "Fotos de categoria", "foto")}</div>
          <span class="div-abas" aria-hidden="true"></span>
          <div class="grupo-abas" role="presentation" data-grupo="Contas">
            ${aba("users", "Usuários", "Usuários", "pessoa", qtd("users"))}
            ${aba("pedidos", "Pedidos", "Pedidos de acesso", "chave", pend)}</div>
          ${aba("backup", "Backup", "Backup e exportação", "baixar", "", ' class="aba-backup"')}`;
      })()}</nav>
      <main class="adm-main" id="conteudo"></main>`;
    $("#sair").onclick = () => signOut(auth);
    $("#tema").onclick = ev => { const t = tema() === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("mk_theme", JSON.stringify(t)); } catch {} const b = ev.currentTarget; b.dataset.tema = t; b.setAttribute("aria-label", t === "dark" ? "Ativar modo claro" : "Ativar modo escuro"); b.title = t === "dark" ? "Modo claro" : "Modo escuro"; };
    document.querySelectorAll("[data-aba]").forEach(b => b.onclick = () => { E.aba = b.dataset.aba; E.busca = ""; E.limite = 60; shell(); lista(); });
    // Abas numa linha só: mostra o esmaecido na borda que tem abas escondidas e deixa a aba ativa à vista.
    const nav = $(".adm-abas");
    const bordas = () => {
        nav.classList.toggle("rola-esq", nav.scrollLeft > 2);
        nav.classList.toggle("rola-dir", nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2);
    };
    const ativa = nav.querySelector("[aria-selected=true]");
    if (ativa && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = ativa.offsetLeft - (nav.clientWidth - ativa.offsetWidth) / 2;
    nav.onscroll = bordas;
    bordas();
    if (!window.__mkBordasAbas) { window.__mkBordasAbas = true; addEventListener("resize", () => { const n = $(".adm-abas"); if (n) n.onscroll?.(); }); }
}

function lista() {
    if (E.aba === "backup") return telaBackup();
    if (E.aba === "categorias") return telaCategorias();
    if (E.aba === "pedidos") return telaPedidos();
    const a = ABAS[E.aba], todos = (E.dados[a.col] || []).slice().sort(a.ordem);
    const q = fold(E.busca).split(/\s+/).filter(Boolean);
    const achados = q.length ? todos.filter(x => { const h = fold(a.busca(x)); return q.every(w => h.includes(w)); }) : todos;
    const vis = achados.slice(0, E.limite);
    $("#conteudo").innerHTML = `${cabecalho(a.titulo, `${todos.length} registro${todos.length === 1 ? "" : "s"} no Firestore`)}${a.aviso ? `<p class="adm-aviso">${esc(a.aviso)}</p>` : ""}
      <div class="adm-barra"><input class="busca" id="busca" type="search" placeholder="Buscar em ${a.titulo.toLowerCase()}…" value="${esc(E.busca)}" aria-label="Buscar">
      <span class="info">${achados.length} de ${todos.length}</span>
      <button class="btn pri" id="novo">${IC.mais}Novo</button></div>
      ${vis.length ? `<div class="adm-tab"><table><thead><tr>${a.colunas.map(c => `<th>${c[0]}</th>`).join("")}<th></th></tr></thead><tbody>
        ${vis.map(x => `<tr class="linha" data-id="${esc(x.id)}">${a.colunas.map(c => `<td>${c[1](x)}</td>`).join("")}
        <td class="acoes"><button class="btn" data-editar="${esc(x.id)}">${IC.lapis}Editar</button> <button class="btn perigo" data-excluir="${esc(x.id)}" aria-label="Excluir">${IC.lixo}</button></td></tr>`).join("")}
      </tbody></table></div>${achados.length > vis.length ? `<div class="adm-mais"><button class="btn" id="mais">Mostrar mais (${achados.length - vis.length})</button></div>` : ""}`
        : `<div class="adm-vazio">Nada encontrado.</div>`}`;
    const b = $("#busca");
    b.oninput = () => { E.busca = b.value; E.limite = 60; const pos = b.selectionStart; lista(); const nb = $("#busca"); nb.focus(); nb.setSelectionRange(pos, pos); };
    $("#novo").onclick = () => formulario(null);
    $("#mais") && ($("#mais").onclick = () => { E.limite += 120; lista(); });
    document.querySelectorAll("[data-editar]").forEach(x => x.onclick = ev => { ev.stopPropagation(); formulario(todos.find(t => t.id === x.dataset.editar)); });
    document.querySelectorAll("[data-excluir]").forEach(x => x.onclick = ev => { ev.stopPropagation(); excluir(todos.find(t => t.id === x.dataset.excluir)); });
    document.querySelectorAll("tr.linha").forEach(tr => tr.onclick = () => formulario(todos.find(t => t.id === tr.dataset.id)));
}

/* ---------- fotos de categoria ---------- */
// Usadas quando a peça não tem foto própria. Ficam no Cloudinary; o documento categories/<nome>
// guarda qual imagem usar (fotoId). Sem documento, o site tenta mechkar/categorias/<nome> e o arquivo local.
function telaCategorias() {
    const usos = {};
    (E.dados.parts || []).forEach(p => { if (p.fotoCat) (usos[p.fotoCat] = usos[p.fotoCat] || new Set()).add(p.categoria); });
    const docs = Object.fromEntries((E.dados.categories || []).map(c => [c.id, c]));
    const nomes = [...new Set([...Object.keys(usos), ...Object.keys(docs)])].sort((a, b) => a.localeCompare(b, "pt-BR"));
    const nPecas = k => (E.dados.parts || []).filter(p => p.fotoCat === k).length;
    const src = k => docs[k]?.fotoId ? urlFoto(docs[k].fotoId, 300) : urlFoto(`mechkar/categorias/${k}`, 300);
    const semCat = (E.dados.parts || []).filter(p => !p.fotoCat).length;
    $("#conteudo").innerHTML = `${cabecalho("Fotos de categoria", `${nomes.length} categoria${nomes.length === 1 ? "" : "s"}`)}<p class="adm-aviso">Estas fotos aparecem nas peças que ainda não têm foto própria. Use fotos genéricas, de fundo claro. O envio vai direto para o Cloudinary e vale na hora no site.${semCat ? ` <b>${semCat} peça(s) estão sem foto de categoria</b>: defina o campo "Foto da categoria" delas na aba Peças.` : ""}</p>
      <div class="adm-barra"><input class="busca" id="nova-cat" placeholder="Nome de uma categoria nova (ex.: junta-homocinetica)" aria-label="Nova categoria"><button class="btn" id="add-cat">${IC.mais}Adicionar</button></div>
      <div class="cat-grade">${nomes.map(k => `<article class="cat-card">
        <div class="cat-img"><img src="${esc(src(k))}" alt="" data-k="${esc(k)}" onerror="this.onerror=null;this.src='assets/pecas/categorias/${esc(k)}.jpg';this.dataset.local='1'"><span class="cat-vazia">sem foto</span></div>
        <div class="cat-txt"><b>${esc(k)}</b><small>${nPecas(k)} peça(s) · ${esc([...(usos[k] || [])].join(", ") || "nenhuma peça usa ainda")}</small>
        <small class="cat-origem" data-orig="${esc(k)}">${docs[k]?.fotoId ? "Cloudinary (enviada pelo painel)" : "Cloudinary ou arquivo local"}</small>
        <label class="btn">${IC.lapis}Enviar foto<input type="file" accept="image/*" hidden data-enviar="${esc(k)}"></label></div></article>`).join("")}</div>`;
    document.querySelectorAll(".cat-img img").forEach(img => {
        img.addEventListener("load", () => { img.closest(".cat-img").classList.add("ok"); if (img.dataset.local) img.closest(".cat-card").querySelector(".cat-origem").textContent = "Só o arquivo local (ainda não está no Cloudinary)"; });
        img.addEventListener("error", () => { img.closest(".cat-img").classList.remove("ok"); img.closest(".cat-card").querySelector(".cat-origem").textContent = "Sem foto"; });
    });
    document.querySelectorAll("[data-enviar]").forEach(inp => inp.onchange = async () => {
        const k = inp.dataset.enviar, f = inp.files[0]; if (!f) return;
        const lb = inp.closest("label"); lb.classList.add("ocupado");
        lb.childNodes.forEach(n => { if (n.nodeType === 3) n.textContent = ""; });
        try {
            toast(`Enviando a foto de ${k}…`);
            const fotoId = await enviarFoto(f, "categorias", k);
            const reg = { fotoId, atualizadoEm: new Date().toISOString(), por: E.user.email };
            await setDoc(doc(db, "categories", k), reg);
            const lista = E.dados.categories || (E.dados.categories = []), i = lista.findIndex(c => c.id === k);
            i >= 0 ? lista.splice(i, 1, { ...reg, id: k }) : lista.push({ ...reg, id: k });
            toast(`Foto de ${k} atualizada.`);
            telaCategorias();
        } catch (e) { toast(erroAuth(e)); lb.classList.remove("ocupado"); }
    });
    $("#add-cat").onclick = () => {
        const k = slug($("#nova-cat").value);
        if (!k) { toast("Digite um nome."); return; }
        if (nomes.includes(k)) { toast("Essa categoria já existe."); return; }
        (E.dados.categories = E.dados.categories || []).push({ id: k });
        telaCategorias();
        toast(`Categoria ${k} adicionada. Envie a foto e depois use esse nome no campo "Foto da categoria" das peças.`);
    };
}

/* ---------- pedidos de acesso ao painel ---------- */
// Quem não é admin pede acesso na tela "Sem permissão" (documento pedidosAdmin/<uid>).
// Aprovar cria admins/<uid>, que já libera o painel (as regras do Firestore conferem esse documento).
const avisoDecisao = p => {
    const ok = p.status === "aprovado";
    return {
        assunto: `[MechKar] Seu pedido de acesso foi ${ok ? "aprovado" : "recusado"}`,
        corpo: `Olá, ${p.nome}.\n\n${ok
            ? `Seu pedido de acesso ao painel administrativo do MechKar foi aprovado.\n\nPara entrar, saia da conta e entre de novo em:\n${PAINEL_URL()}`
            : "Seu pedido de acesso ao painel administrativo do MechKar foi recusado. Se achar que foi um engano, responda este e-mail."}\n\nEquipe MechKar\n`
    };
};
function telaPedidos() {
    const todos = (E.dados.pedidosAdmin || []).slice().sort((a, b) => tempo(b.criadoEm) - tempo(a.criadoEm));
    const pend = todos.filter(p => p.status === "pendente"), hist = todos.filter(p => p.status !== "pendente");
    const admins = (E.dados.admins || []).slice().sort((a, b) => String(a.email).localeCompare(String(b.email), "pt-BR"));
    const inicial = s => esc((String(s || "?").trim()[0] || "?").toUpperCase());
    const cartao = p => `<article class="pd-card">
        <header><span class="pd-av">${inicial(p.nome)}</span><div class="pd-quem"><b>${esc(p.nome)}</b><span>${esc(p.email)}</span></div>
        ${p.verificado ? '<span class="selo az">e-mail confirmado</span>' : '<span class="selo verm">e-mail não confirmado</span>'}</header>
        <blockquote>${esc(p.motivo || "Sem motivo informado.")}</blockquote>
        <footer><small>Pedido em ${esc(dataBR(p.criadoEm))}</small><div class="bk-bts">
        <button class="btn perigo" data-recusar="${esc(p.id)}">Recusar</button><button class="btn pri" data-aprovar="${esc(p.id)}">${IC.chave}Aprovar</button></div></footer></article>`;
    const linhaHist = p => { const m = avisoDecisao(p); return `<tr><td>${esc(p.nome)}<div class="mini">${esc(p.email)}</div></td>
        <td>${p.status === "aprovado" ? '<span class="selo az">aprovado</span>' : '<span class="selo verm">recusado</span>'}</td>
        <td class="mini">${esc(p.decididoPor || "—")}<div>${esc(dataBR(p.decididoEm))}</div></td>
        <td class="acoes"><a class="btn" target="_blank" rel="noopener" href="${esc(linkEmail("gmail", p.email, m.assunto, m.corpo))}">${IC.carta}Avisar por e-mail</a></td></tr>`; };
    const linhaAdm = a => `<tr><td><b>${esc(a.email || a.id)}</b>${a.id === E.user.uid ? ' <span class="selo az">você</span>' : ""}</td>
        <td class="mini">${a.aprovadoPor ? `Aprovado por ${esc(a.aprovadoPor)}` : "Definido pelo script"}<div>${esc(dataBR(a.desde))}</div></td>
        <td class="acoes">${a.id === E.user.uid ? "" : `<button class="btn perigo" data-remover-adm="${esc(a.id)}">Remover acesso</button>`}</td></tr>`;
    $("#conteudo").innerHTML = `${cabecalho("Pedidos de acesso", `${pend.length} pendente${pend.length === 1 ? "" : "s"}`)}
      ${E.avisoPedidos ? `<p class="adm-aviso">${esc(E.avisoPedidos)}</p>` : `<p class="adm-aviso">Quem entra no painel sem ser administrador pode pedir acesso e avisar por e-mail (${esc(EMAIL_ADMIN)}). Aprovar libera o painel completo: a pessoa poderá alterar o catálogo, os usuários e aprovar outros administradores. Depois de aprovada, ela precisa sair e entrar de novo.</p>`}
      ${pend.length ? `<div class="pd-grade">${pend.map(cartao).join("")}</div>` : `<div class="adm-vazio">Nenhum pedido aguardando aprovação.</div>`}
      <h2 class="adm-sub">Administradores <span class="n">${admins.length}</span></h2>
      ${admins.length ? `<div class="adm-tab"><table><thead><tr><th>Conta</th><th>Origem</th><th></th></tr></thead><tbody>${admins.map(linhaAdm).join("")}</tbody></table></div>` : `<div class="adm-vazio">Nenhum administrador listado.</div>`}
      ${hist.length ? `<h2 class="adm-sub">Pedidos já decididos <span class="n">${hist.length}</span></h2>
      <div class="adm-tab"><table><thead><tr><th>Pessoa</th><th>Situação</th><th>Decidido por</th><th></th></tr></thead><tbody>${hist.map(linhaHist).join("")}</tbody></table></div>` : ""}`;
    document.querySelectorAll("[data-aprovar]").forEach(b => b.onclick = () => decidirPedido(b.dataset.aprovar, true));
    document.querySelectorAll("[data-recusar]").forEach(b => b.onclick = () => decidirPedido(b.dataset.recusar, false));
    document.querySelectorAll("[data-remover-adm]").forEach(b => b.onclick = () => removerAdmin(b.dataset.removerAdm));
}
async function decidirPedido(id, aprovar) {
    const p = (E.dados.pedidosAdmin || []).find(x => x.id === id);
    if (!p) return;
    const ok = await confirmar(aprovar ? "Aprovar acesso de administrador?" : "Recusar o pedido?",
        aprovar
            ? `<p><b>${esc(p.nome)}</b> (${esc(p.email)}) vai poder alterar peças, veículos e usuários e aprovar outros administradores.</p>${p.verificado ? "" : "<p><b>Atenção:</b> o e-mail desta conta não foi confirmado. Confira se você conhece essa pessoa.</p>"}`
            : `<p>O pedido de <b>${esc(p.nome)}</b> (${esc(p.email)}) será marcado como recusado. A pessoa pode pedir de novo depois.</p>`,
        aprovar ? "Aprovar" : "Recusar", aprovar ? "pri" : "perigo");
    if (!ok) return;
    try {
        const decisao = { status: aprovar ? "aprovado" : "recusado", decididoPor: E.user.email, decididoEm: serverTimestamp() };
        const lote = writeBatch(db);
        lote.update(doc(db, "pedidosAdmin", id), decisao);
        if (aprovar) lote.set(doc(db, "admins", id), { email: p.email, desde: serverTimestamp(), aprovadoPor: E.user.email });
        await lote.commit();
        const agora = new Date().toISOString();
        Object.assign(p, decisao, { decididoEm: agora });
        if (aprovar) { (E.dados.admins = E.dados.admins || []).push({ id, email: p.email, desde: agora, aprovadoPor: E.user.email }); E.admins.add(id); }
        toast(aprovar ? `${p.nome} agora é administrador. Use "Avisar por e-mail" para contar.` : "Pedido recusado.");
        shell(); lista();
    } catch (e) { toast(erroAuth(e)); }
}
async function removerAdmin(id) {
    const a = (E.dados.admins || []).find(x => x.id === id);
    if (!a || id === E.user.uid) return;
    const ok = await confirmar("Remover acesso de administrador?",
        `<p><b>${esc(a.email || id)}</b> deixa de abrir o painel na próxima vez que entrar.</p>${a.aprovadoPor ? "" : `<p>Esta conta foi definida pelo script e pode ter também a credencial de administrador. Para tirá-la por completo, rode <code>node js/definir-admin.js --tirar ${esc(a.email || "")}</code>.</p>`}`,
        "Remover acesso");
    if (!ok) return;
    try {
        await deleteDoc(doc(db, "admins", id));
        E.dados.admins = E.dados.admins.filter(x => x.id !== id);
        E.admins.delete(id);
        toast("Acesso removido.");
        shell(); lista();
    } catch (e) { toast(erroAuth(e)); }
}

/* ---------- backup e exportação ---------- */
const hoje = () => new Date().toISOString().slice(0, 10);
function baixar(conteudo, nome, tipo) {
    const l = document.createElement("a");
    l.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    l.download = nome;
    document.body.append(l); l.click(); l.remove();
    setTimeout(() => URL.revokeObjectURL(l.href), 3000);
}
/* CSV para o Excel em português: separador ";", UTF-8 com BOM e proteção contra fórmulas. */
function csv(linhas, colunas) {
    const cel = v => {
        let s = Array.isArray(v) ? v.join("; ") : String(v ?? "");
        if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
        return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return "﻿" + [colunas.map(c => cel(c[0])).join(";"), ...linhas.map(l => colunas.map(c => cel(c[1](l))).join(";"))].join("\r\n");
}
const compatTexto = p => (p.compat || []).map(c => [c.m, c.a, c.mot && `(${c.mot})`, c.obs && `[${c.obs}]`].filter(Boolean).join(" ")).join(" | ");
const PLANILHAS = {
    parts: [["ID", p => p.id], ["Nome", p => p.nome], ["Código", p => p.codigo], ["Categoria", p => p.categoria], ["Referência", p => p.ref],
        ["Descrição", p => p.desc], ["Nota", p => p.nota], ["Fonte", p => p.fonte],
        ["Foto no Cloudinary", p => p.fotoId || `mechkar/pecas/${p.id} (padrão)`], ["Foto da categoria", p => p.fotoCat],
        ["Nº de veículos", p => (p.compat || []).length], ["Compatibilidade", compatTexto],
        ["Referências de série VW", p => p.alt || []], ["Equivalentes", p => p.eq || []]],
    vehicles: [["ID", v => v.id], ["Nome", v => v.nome], ["Origem", v => v.origem],
        ["Nº de motores", v => (E.dados.engines || []).filter(e => e.vehicleId === v.id).length],
        ["Seções da ficha", v => (v.informacoes || []).length], ["Itens da ficha", v => (v.informacoes || []).reduce((n, s) => n + (s.itens || []).length, 0)],
        ["Foto", v => v.foto?.cloudId || v.foto?.url || ""], ["Crédito da foto", v => [v.foto?.autor, v.foto?.licenca].filter(Boolean).join(" · ")]],
    engines: [["ID", e => e.id], ["Veículo", e => e.veiculo || e.vehicleId], ["Motor", e => e.motor], ["Cilindrada", e => e.cil], ["Combustível", e => e.comb], ["Anos", e => e.anos]],
    compatibilities: [["ID", c => c.id], ["Peça", c => c.partId], ["Nome da peça", c => pecaPorId(c.partId)?.nome || ""], ["Veículo", c => c.vehicleName || c.vehicleId], ["Anos", c => c.years], ["Modelo na fonte", c => c.sourceModel]],
    users: [["Nome", u => u.nome], ["E-mail", u => u.email], ["Administrador", u => E.admins.has(u.id) ? "sim" : "não"], ["Bloqueado", u => u.bloqueado ? "sim" : "não"],
        ["Favoritos", u => (u.fav || []).length], ["Histórico", u => (u.his || []).length]]
};
const ultimo = () => { try { return JSON.parse(localStorage.getItem("mk_ultimo_backup")) || {}; } catch { return {}; } };
const marcar = chave => { const u = ultimo(); u[chave] = new Date().toISOString(); try { localStorage.setItem("mk_ultimo_backup", JSON.stringify(u)); } catch {} };
const quando = chave => { const t = ultimo()[chave]; return t ? `Última exportação neste aparelho: ${new Date(t).toLocaleString("pt-BR")}` : "Ainda não exportado neste aparelho."; };

async function exportar(col, formato) {
    const a = ABAS[col];
    if (col === "users" && !await confirmar("Exportar usuários?", "<p>O arquivo terá nomes e e-mails das pessoas cadastradas. Guarde em local seguro e não compartilhe.</p>", "Exportar")) return;
    await carregar(col);                                   // dados atuais do Firestore
    if (col === "vehicles" || col === "compatibilities") await Promise.all(["engines", "parts"].map(carregar));
    const dados = E.dados[col].slice().sort(a.ordem);
    if (formato === "json") baixar(JSON.stringify(dados, null, 2), `mechkar-${col}-${hoje()}.json`, "application/json");
    else baixar(csv(dados, PLANILHAS[col]), `mechkar-${col}-${hoje()}.csv`, "text/csv;charset=utf-8");
    marcar(`${col}-${formato}`);
    toast(`${dados.length} registro(s) de ${a.titulo.toLowerCase()} exportados em ${formato.toUpperCase()}.`);
    telaBackup();
}

async function backupCompleto() {
    const cols = ["parts", "vehicles", "engines", "compatibilities"];
    await Promise.all(cols.map(carregar));
    const pacote = { sistema: "MechKar", exportadoEm: new Date().toISOString(), por: E.user.email };
    cols.forEach(c => pacote[c] = E.dados[c].slice().sort(ABAS[c].ordem));
    baixar(JSON.stringify(pacote, null, 2), `mechkar-backup-catalogo-${hoje()}.json`, "application/json");
    marcar("completo");
    toast(`Backup completo: ${cols.map(c => `${pacote[c].length} ${ABAS[c].titulo.toLowerCase()}`).join(", ")}.`);
    telaBackup();
}

function telaBackup() {
    const card = (col, desc) => `<section class="bk-card"><div><h3>${ABAS[col].titulo} <span class="n">${(E.dados[col] || []).length}</span></h3><p>${desc}</p>
        <small>${esc(quando(`${col}-json`))}</small></div>
        <div class="bk-bts"><button class="btn" data-exp="${col}" data-fmt="csv">${IC.baixar}Planilha (Excel)</button><button class="btn" data-exp="${col}" data-fmt="json">${IC.baixar}JSON</button></div></section>`;
    $("#conteudo").innerHTML = `${cabecalho("Backup e exportação", "Cópias de segurança e planilhas")}<p class="adm-aviso">Os arquivos são gerados com os dados atuais do Firestore e baixados neste aparelho. Use o <b>JSON</b> como cópia de segurança (ele guarda todos os campos) e a <b>planilha</b> para consultar ou conferir no Excel. Recomendo um backup completo por semana e antes de mudanças grandes.</p>
      <section class="bk-card destaque"><div><h3>Backup completo do catálogo</h3><p>Peças, veículos, motores e compatibilidades num único arquivo JSON. É o arquivo para restaurar o catálogo se algo der errado.</p>
        <small>${esc(quando("completo"))}</small></div><div class="bk-bts"><button class="btn pri" id="bk-completo">${IC.baixar}Baixar backup completo</button></div></section>
      <div class="bk-grade">
        ${card("parts", "Todas as peças com nome, código, categoria, compatibilidade, foto, fonte e notas. A planilha traz uma linha por peça.")}
        ${card("vehicles", "Veículos com origem, foto e ficha técnica. Na planilha, a ficha aparece resumida (número de seções e itens).")}
        ${card("engines", "Motorizações de cada veículo: motor, cilindrada, combustível e anos.")}
        ${card("compatibilities", "Ligações peça × veículo da coleção de compatibilidades.")}
      </div>
      <section class="bk-card alerta"><div><h3>Usuários <span class="n">${(E.dados.users || []).length}</span></h3><p>Perfis com nome, e-mail, favoritos e histórico. <b>Contém dados pessoais</b>: exporte só quando precisar e guarde em local seguro.</p>
        <small>${esc(quando("users-json"))}</small></div>
        <div class="bk-bts"><button class="btn" data-exp="users" data-fmt="csv">${IC.baixar}Planilha (Excel)</button><button class="btn" data-exp="users" data-fmt="json">${IC.baixar}JSON</button></div></section>`;
    document.querySelectorAll("[data-exp]").forEach(b => b.onclick = async () => {
        b.disabled = true;
        try { await exportar(b.dataset.exp, b.dataset.fmt); } catch (e) { toast(erroAuth(e)); b.disabled = false; }
    });
    $("#bk-completo").onclick = async ev => { ev.target.disabled = true; try { await backupCompleto(); } catch (e) { toast(erroAuth(e)); ev.target.disabled = false; } };
}

/* ---------- formulário ---------- */
function htmlCampo(c, v, novo) {
    const id = `f-${c.k}`, val = v ?? "";
    const ro = (c.fixoAoEditar && !novo) || c.somenteLeitura;
    const aj = c.ajuda ? `<small>${esc(c.ajuda)}</small>` : "";
    const cls = `campo${c.largo ? " largo" : ""}`;
    switch (c.tipo) {
        case "area": return `<div class="${cls}"><label for="${id}">${c.r}</label><textarea id="${id}">${esc(val)}</textarea>${aj}</div>`;
        case "listaTexto": return `<div class="${cls}"><label for="${id}">${c.r}</label><input id="${id}" value="${esc((val || []).join("; "))}">${aj}</div>`;
        case "select": return `<div class="${cls}"><label for="${id}">${c.r}</label><select id="${id}"><option value="">Escolha…</option>${c.opcoes.map(([o, t]) => `<option value="${esc(o)}"${o === val ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>${aj}</div>`;
        case "bool": return `<div class="${cls}"><label class="chk" style="font-size:14px;color:var(--tx)"><input id="${id}" type="checkbox"${val ? " checked" : ""}> ${c.r}</label>${aj}</div>`;
        case "compat": return `<div class="grupo"><b>${c.r}</b><small style="color:var(--tx2)">Veículo, anos (ex.: 2010–2014), motor e observação. Deixe o motor vazio para o site usar a coleção de motores.</small>
            <div class="linhas" id="compat" style="--cols:4">${(val || []).map(linhaCompat).join("")}</div>
            <div><button type="button" class="btn" id="add-compat">${IC.mais}Adicionar veículo</button></div>
            ${listaDatalist("dl-veic", veiculos().map(v => v.nome))}</div>`;
        case "secoes": return `<div class="grupo"><b>${c.r}</b><div id="secoes" class="linhas">${(val || []).map(htmlSecao).join("")}</div>
            <div><button type="button" class="btn" id="add-secao">${IC.mais}Adicionar seção</button></div></div>`;
        case "foto": { const f = val || {}; const atual = f.cloudId ? urlFoto(f.cloudId) : (f.url || "");
            return `<div class="grupo"><b>${c.r}</b>${campoArquivo("Escolher foto", atual, "Envie uma foto do dispositivo (vai para o Cloudinary ao salvar) ou use um link do Wikimedia Commons com o crédito abaixo.")}<small style="color:var(--tx2)">Crédito: obrigatório para fotos do Wikimedia; para foto própria, pode deixar em branco.</small>
            <div class="linhas"><div class="ln" style="--cols:2">${["url:Link da imagem", "pagina:Página da foto"].map(x => { const [k, r] = x.split(":"); return `<input data-foto="${k}" placeholder="${r}" value="${esc(f[k] || "")}">`; }).join("")}<span></span></div>
            <div class="ln" style="--cols:3">${["autor:Autor", "licenca:Licença", "fonte:Fonte"].map(x => { const [k, r] = x.split(":"); return `<input data-foto="${k}" placeholder="${r}" value="${esc(f[k] || "")}">`; }).join("")}<span></span></div></div></div>`; }
        case "fotoPeca": { const p = E.editando; const atual = p ? urlFoto(p.fotoId || `mechkar/pecas/${p.id}`) : "";
            return `<div class="grupo"><b>Foto da peça</b>${campoArquivo(p ? "Trocar foto" : "Escolher foto", atual, p ? "Foto atual no Cloudinary. Escolha outra no dispositivo para trocar (o envio acontece ao salvar). Sem foto própria, o site usa a foto da categoria." : "Escolha uma foto no dispositivo; ela vai para o Cloudinary ao salvar. Sem foto, o site usa a foto da categoria.")}</div>`; }
        case "limparUsuario": return `<div class="grupo"><b>Dados de uso</b><div style="display:flex;gap:8px;flex-wrap:wrap">
            <label class="chk" style="font-size:14px"><input type="checkbox" id="limpar-fav"> Limpar favoritos</label>
            <label class="chk" style="font-size:14px"><input type="checkbox" id="limpar-his"> Limpar histórico</label>
            <label class="chk" style="font-size:14px"><input type="checkbox" id="limpar-rs"> Limpar buscas recentes</label></div></div>`;
        default: {
            const dl = c.lista ? listaDatalist(`dl-${c.k}`, c.lista) : "";
            return `<div class="${cls}"><label for="${id}">${c.r}${c.obrig ? " *" : ""}</label><input id="${id}" type="${c.tipoInput || "text"}" value="${esc(val)}"${ro ? " readonly" : ""}${c.lista ? ` list="dl-${c.k}"` : ""}${c.tipoInput === "password" ? ' autocomplete="new-password"' : ""}>${aj}${dl}</div>`;
        }
    }
}
const linhaCompat = (c = {}) => `<div class="ln"><input data-c="m" list="dl-veic" placeholder="Veículo" value="${esc(c.m || "")}"><input data-c="a" placeholder="Anos" value="${esc(c.a || "")}"><input data-c="mot" placeholder="Motor (opcional)" value="${esc(c.mot || "")}"><input data-c="obs" placeholder="Observação" value="${esc(c.obs || "")}"><button type="button" class="x" aria-label="Remover linha">×</button></div>`;
const linhaItem = (i = {}) => `<div class="ln" style="--cols:2"><input data-i="r" placeholder="Rótulo (ex.: Motor)" value="${esc(i.r || "")}"><textarea data-i="v" placeholder="Texto">${esc(i.v || "")}</textarea><button type="button" class="x" aria-label="Remover item">×</button></div>`;
const htmlSecao = (s = {}) => `<div class="secao"><div class="topo"><input data-s="titulo" placeholder="Título da seção (ex.: Gol G5 (2009 a 2012))" value="${esc(s.titulo || "")}"><button type="button" class="x" data-rm-secao aria-label="Remover seção">×</button></div>
    <div class="linhas itens">${(s.itens || []).map(linhaItem).join("")}</div><div><button type="button" class="btn leve" data-add-item>${IC.mais}Item</button></div></div>`;

function formulario(item) {
    const a = ABAS[E.aba], novo = !item;
    E.editando = item;
    const campos = a.campos(novo);
    const d = $("#form");
    d.innerHTML = `<header><h2 id="form-titulo">${novo ? "Novo" : "Editar"}: ${a.titulo.toLowerCase().replace(/s$/, "")}</h2><button class="btn leve" data-fechar aria-label="Fechar">✕</button></header>
      <div class="corpo">${campos.map(c => htmlCampo(c, item ? item[c.k] : (c.k === "id" && a.novoId && E.aba === "parts" ? a.novoId({}) : undefined), novo)).join("")}</div>
      <footer>${novo ? "" : `<button class="btn perigo esq" id="f-excluir">${IC.lixo}Excluir</button>`}<button class="btn" data-fechar>Cancelar</button><button class="btn pri" id="f-salvar">Salvar</button></footer>`;
    d.querySelectorAll("[data-fechar]").forEach(b => b.onclick = () => d.close());
    d.onclick = ev => {
        const t = ev.target;
        if (t.closest(".x") && !t.closest("[data-rm-secao]")) t.closest(".ln")?.remove();
        if (t.closest("[data-rm-secao]")) t.closest(".secao").remove();
        if (t.closest("[data-add-item]")) t.closest(".secao").querySelector(".itens").insertAdjacentHTML("beforeend", linhaItem());
        if (t.closest("#add-compat")) $("#compat").insertAdjacentHTML("beforeend", linhaCompat());
        if (t.closest("#add-secao")) $("#secoes").insertAdjacentHTML("beforeend", htmlSecao({ itens: [{}] }));
    };
    E.fotoArquivo = null;
    const arq = $("#f-arquivo");
    if (arq) arq.onchange = () => {
        const f = arq.files[0]; if (!f) return;
        if (!f.type.startsWith("image/")) { toast("Escolha um arquivo de imagem."); arq.value = ""; return; }
        E.fotoArquivo = f;
        const pv = $("#foto-prev"); pv.src = URL.createObjectURL(f); pv.style.visibility = "visible";
        $("#foto-nome").textContent = `${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} MB · será enviada ao salvar`;
        // Foto própria: o crédito do Wikimedia deixa de valer.
        document.querySelectorAll("[data-foto]").forEach(i => { if (i.dataset.foto !== "autor") i.value = ""; });
        const autor = document.querySelector("[data-foto=autor]"); if (autor) autor.value = "";
    };
    if (!novo) $("#f-excluir").onclick = () => { d.close(); excluir(item); };
    $("#f-salvar").onclick = () => salvar(a, campos, item);
    d.showModal();
    d.querySelector("input:not([readonly]), select, textarea")?.focus();
}

function lerFormulario(campos) {
    const f = {};
    for (const c of campos) {
        const el = $(`#f-${c.k}`);
        if (c.tipo === "compat") f.compat = [...document.querySelectorAll("#compat .ln")].map(l => {
            const o = {}; l.querySelectorAll("[data-c]").forEach(i => { const v = i.value.trim(); if (v) o[i.dataset.c] = v; }); return o;
        }).filter(o => o.m);
        else if (c.tipo === "secoes") f.informacoes = [...document.querySelectorAll("#secoes .secao")].map(s => ({
            titulo: s.querySelector("[data-s=titulo]").value.trim(),
            itens: [...s.querySelectorAll(".itens .ln")].map(l => ({ r: l.querySelector("[data-i=r]").value.trim(), v: l.querySelector("[data-i=v]").value.trim() })).filter(i => i.r || i.v)
        })).filter(s => s.titulo || s.itens.length);
        else if (c.tipo === "foto") {
            const o = {}, ant = E.editando?.foto || {};
            if (ant.cloudId) { o.cloudId = ant.cloudId; if (ant.propria) o.propria = true; } // mantém a foto já enviada pelo painel
            document.querySelectorAll("[data-foto]").forEach(i => { const v = i.value.trim(); if (v) o[i.dataset.foto] = v; });
            f.foto = Object.keys(o).length ? o : null;
        }
        else if (c.tipo === "bool") f[c.k] = !!el?.checked;
        else if (c.tipo === "listaTexto") f[c.k] = (el?.value || "").split(";").map(s => s.trim()).filter(Boolean);
        else if (c.tipo === "fotoPeca" || c.tipo === "limparUsuario") continue;
        else if (el) f[c.k] = el.value.trim();
    }
    return f;
}

async function salvar(a, campos, item) {
    const btn = $("#f-salvar"), novo = !item;
    try {
        const f = lerFormulario(campos);
        const falta = campos.filter(c => c.obrig && !String(f[c.k] ?? "").trim()).map(c => c.r);
        if (falta.length) throw new Error(`Preencha: ${falta.join(", ")}.`);
        btn.disabled = true;
        if (a.col === "users") { await salvarUsuario(f, item); }
        else {
            a.antesDeGravar?.(f);
            const id = novo ? (f.id || a.novoId(f)) : item.id;
            if (!id || /[\/\s]/.test(id)) throw new Error("ID inválido: use letras, números e hífen.");
            if (novo && (await getDoc(doc(db, a.col, id))).exists()) throw new Error(`Já existe um registro com o ID ${id}.`);
            if (E.fotoArquivo) {
                btn.textContent = "Enviando foto…";
                const pid = await enviarFoto(E.fotoArquivo, a.col === "vehicles" ? "veiculos" : "pecas", id);
                if (a.col === "vehicles") {
                    const cred = f.foto || {};
                    f.foto = { ...(cred.autor ? { autor: cred.autor } : {}), ...(cred.licenca ? { licenca: cred.licenca } : {}), cloudId: pid, propria: !cred.autor };
                } else f.fotoId = pid;
            }
            const base = novo ? {} : { ...item };
            delete base.id; delete f.id;
            const dados = { ...base, ...f };
            for (const k of Object.keys(dados)) {
                const v = dados[k];
                if (v === "" || v === null || v === undefined || (Array.isArray(v) && !v.length && !["compat", "informacoes"].includes(k))) delete dados[k];
            }
            await setDoc(doc(db, a.col, id), dados);
            const lista = E.dados[a.col], pos = lista.findIndex(x => x.id === id);
            const reg = { ...dados, id };
            pos >= 0 ? lista.splice(pos, 1, reg) : lista.push(reg);
        }
        $("#form").close();
        toast(novo ? "Registro criado." : "Alterações salvas.");
        shell(); lista();
    } catch (e) {
        toast(erroAuth(e));
        btn.disabled = false;
        btn.textContent = "Salvar";
    }
}

async function salvarUsuario(f, item) {
    if (!item) {
        // Cria a conta numa instância separada, para o administrador continuar conectado.
        const sec = initializeApp(firebaseConfig, "criar-" + Date.now());
        const a2 = getAuth(sec);
        try {
            const cred = await createUserWithEmailAndPassword(a2, f.email, f._senha);
            await updateProfile(cred.user, { displayName: f.nome });
            await sendEmailVerification(cred.user);
            const perfil = { nome: f.nome, email: f.email, fav: [], his: [], rs: [] };
            await setDoc(doc(db, "users", cred.user.uid), perfil);
            E.dados.users.push({ ...perfil, id: cred.user.uid });
            await signOut(a2);
        } finally { await deleteApp(sec); }
        return;
    }
    const mud = {};
    if (f.nome !== (item.nome || "")) mud.nome = f.nome;
    if (f.bloqueado && !item.bloqueado) mud.bloqueado = true;
    if (!f.bloqueado && item.bloqueado) mud.bloqueado = deleteField();
    if ($("#limpar-fav")?.checked) mud.fav = [];
    if ($("#limpar-his")?.checked) mud.his = [];
    if ($("#limpar-rs")?.checked) mud.rs = [];
    if (!Object.keys(mud).length) return;
    if (item.id === E.user.uid && mud.bloqueado === true) throw new Error("Você não pode bloquear a própria conta.");
    await updateDoc(doc(db, "users", item.id), mud);
    Object.assign(item, mud);
    if (!f.bloqueado) delete item.bloqueado;
}

/* ---------- exclusão ---------- */
function confirmar(titulo, html, rotulo = "Excluir", classe = "perigo") {
    return new Promise(res => {
        const d = $("#confirma");
        d.classList.toggle("ok", classe === "pri");
        d.innerHTML = `<h2 id="confirma-titulo">${esc(titulo)}</h2>${html}<div class="bts"><button class="btn" data-r="0">Cancelar</button><button class="btn ${classe}" data-r="1">${esc(rotulo)}</button></div>`;
        d.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { d.close(); res(b.dataset.r === "1"); });
        d.onclose = () => res(false);
        d.showModal();
        d.querySelector("[data-r='0']").focus();
    });
}

async function excluir(item) {
    const a = ABAS[E.aba];
    if (a.col === "users" && item.id === E.user.uid) { toast("Você não pode excluir o seu próprio perfil."); return; }
    try {
        const extra = a.aoExcluir ? await a.aoExcluir(item) : { extras: [], texto: "" };
        const nome = a.nome(item);
        const aviso = a.col === "users" ? "<p>Isto apaga o perfil (favoritos, histórico e buscas). A conta de login continua existindo; para apagá-la, use o script js/definir-admin.js --excluir-conta.</p>" : "";
        const ok = await confirmar("Excluir de vez?", `<p><b>${esc(nome)}</b> (${esc(item.id)}) será apagado do Firestore e some do site. Não dá para desfazer, a não ser por uma cópia exportada.</p>${extra.texto ? `<p>${esc(extra.texto)}</p>` : ""}${aviso}`);
        if (!ok) return;
        const lote = writeBatch(db);
        lote.delete(doc(db, a.col, item.id));
        (extra.extras || []).forEach(r => lote.delete(r));
        await lote.commit();
        E.dados[a.col] = E.dados[a.col].filter(x => x.id !== item.id);
        if (a.col === "parts") E.dados.compatibilities = (E.dados.compatibilities || []).filter(c => c.partId !== item.id);
        if (a.col === "vehicles") {
            E.dados.engines = (E.dados.engines || []).filter(e => e.vehicleId !== item.id);
            E.dados.compatibilities = (E.dados.compatibilities || []).filter(c => c.vehicleId !== item.id);
        }
        toast("Excluído.");
        shell(); lista();
    } catch (e) { toast(erroAuth(e)); }
}

/* ---------- início ---------- */
onAuthStateChanged(auth, async u => {
    if (!u) { E.user = null; telaLogin(); return; }
    const tok = await u.getIdTokenResult(true);
    // Admin pela credencial (script) ou por um documento em admins/<uid> (pedido aprovado no painel).
    const ehAdmin = tok.claims.admin === true || await getDoc(doc(db, "admins", u.uid)).then(s => s.exists()).catch(() => false);
    if (!ehAdmin) { E.user = u; await telaSemPermissao(u, tok); return; }
    E.user = u;
    $("#app").innerHTML = '<p class="adm-carregando">Carregando os dados…</p>';
    try {
        await Promise.all(["parts", "vehicles", "engines", "compatibilities"].map(carregar));
        await carregar("categories").catch(() => { E.dados.categories = []; });
        // Usuários dependem das regras novas do Firestore; sem elas, o resto do painel continua funcionando.
        await carregar("users").catch(e => { E.dados.users = []; ABAS.users.aviso = "Não foi possível ler os usuários (" + erroAuth(e) + "). Publique as regras novas do Firestore."; });
        await carregar("pedidosAdmin").catch(e => { E.dados.pedidosAdmin = []; E.avisoPedidos = "Não foi possível ler os pedidos (" + erroAuth(e) + "). Publique as regras novas do Firestore."; });
        const adm = await getDocs(collection(db, "admins")).catch(() => null);
        E.dados.admins = adm ? adm.docs.map(d => ({ ...d.data(), id: d.id })) : [];
        E.admins = new Set(E.dados.admins.map(a => a.id));
        shell(); lista();
    } catch (e) {
        $("#app").innerHTML = `<main class="adm-login"><div class="box"><h1>Não foi possível carregar</h1><p>${esc(erroAuth(e))}</p><button class="btn" onclick="location.reload()">Tentar de novo</button></div></main>`;
    }
});
