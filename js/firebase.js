import { firebaseConfig } from "./firebase-config.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    signInWithPopup,
    GoogleAuthProvider,
    OAuthProvider,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    sendEmailVerification,
    updateProfile
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";


/* Verifica se a configuração do Firebase está preenchida. */

if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("Censurado")) {
    root.innerHTML =
        '<div style="font:16px/1.5 system-ui,sans-serif;max-width:520px;margin:12vh auto;padding:24px">' +
        '<h1 style="font-size:22px;margin:0 0 12px">Falta configurar o Firebase</h1>' +
        '<p>Abra <b>js/firebase-config.js</b> e cole o <b>firebaseConfig</b> do seu projeto (Console do Firebase &gt; Configurações do projeto &gt; Seus apps).</p></div>';

    throw new Error("firebase-config.js ainda não foi preenchido.");
}


/* Verifica a versão do utilitarios.js. */

if (!sd.toString().includes('fbSalvar')) {
    console.error('[MechKar] ATENÇÃO: o navegador carregou um utilitarios.js ANTIGO (grava só no navegador). Feche todos os servidores, rode python/servidor.py numa porta nova e abra essa porta.');

    toast('Versão antiga dos arquivos carregada: veja o console.');
}


/* Inicialização do Firebase. */

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

auth.languageCode = 'pt-BR';


/* Carrega os dados do catálogo diretamente do Firestore. */

async function lerColecao(nome) {
    const consulta = await getDocs(collection(db, nome));
    return consulta.docs.map(documento => ({
        ...documento.data(),
        id: documento.id
    }));
}

function normalizarPeca(documento) {
    const dados = documento;
    return {
        ...dados,
        id: String(dados.id),
        nome: String(dados.nome || dados.name || 'Peça sem nome'),
        codigo: String(dados.codigo || dados.codigoOriginal || ''),
        categoria: String(dados.categoria || 'Outros'),
        compat: Array.isArray(dados.compat) ? dados.compat
            .filter(c => c && typeof c === 'object')
            .map(c => ({
                ...c,
                m: String(c.m || c.modelo || ''),
                a: String(c.a || c.anos || ''),
                mot: String(c.mot || c.motor || ''),
                obs: String(c.obs || ''),
                vehicleId: String(c.vehicleId || '')
            }))
            .filter(c => c.m) : [],
        alt: Array.isArray(dados.alt) ? dados.alt : [],
        eq: Array.isArray(dados.eq) ? dados.eq : []
    };
}

async function carregarCatalogoFirestore() {
    console.log('[MechKar] carregando coleções do Firestore...');

    const nomes = [
        'parts',
        'vehicles',
        'engines',
        'compatibilities',
        'genericCompatibilities',
        'categories'
    ];

    const resultados = await Promise.allSettled(nomes.map(lerColecao));
    const dados = {};

    resultados.forEach((resultado, indice) => {
        const nome = nomes[indice];
        if (resultado.status === 'fulfilled') {
            dados[nome] = resultado.value;
            console.log(`[MechKar] ${resultado.value.length} documentos carregados de ${nome}.`);
        } else {
            dados[nome] = [];
            console.error(`[MechKar] erro ao consultar ${nome}:`, resultado.reason);
        }
    });

    // Fotos de categoria enviadas pelo painel: nome da categoria -> imagem no Cloudinary.
    window.FOTOS_CATEGORIA = Object.fromEntries((dados.categories || []).filter(c => c.fotoId).map(c => [c.id, c.fotoId]));

    // Peças continuam sendo a coleção principal do catálogo.
    if (resultados[0].status === 'fulfilled') {
        const pecas = dados.parts.map(normalizarPeca);
        pecas.sort((a, b) => {
            const na = Number(String(a.id).replace(/^p/i, ''));
            const nb = Number(String(b.id).replace(/^p/i, ''));
            return (Number.isFinite(na) ? na : Number.MAX_SAFE_INTEGER) -
                   (Number.isFinite(nb) ? nb : Number.MAX_SAFE_INTEGER) ||
                   a.id.localeCompare(b.id, 'pt-BR');
        });
        window.PARTS = pecas;
        S.partsError = null;
    } else {
        window.PARTS = [];
        S.partsError = resultados[0].reason;
        toast('Não foi possível carregar as peças. Verifique as regras e a conexão do Firestore.');
    }

    window.VEHICLES = dados.vehicles.map(v => ({
        ...v,
        nome: String(v.nome || v.name || ''),
        id: String(v.id)
    })).filter(v => v.nome);

    window.ENGINES = dados.engines.map(e => ({
        ...e,
        vehicleId: String(e.vehicleId || ''),
        veiculo: String(e.veiculo || ''),
        motor: String(e.motor || ''),
        cil: String(e.cil ?? ''),
        comb: String(e.comb || ''),
        anos: e.anos ?? ''
    }));

    window.COMPATIBILITIES = dados.compatibilities.map(c => ({
        ...c,
        partId: String(c.partId || ''),
        vehicleId: String(c.vehicleId || ''),
        vehicleName: String(c.vehicleName || ''),
        sourceModel: String(c.sourceModel || ''),
        years: String(c.years || '')
    }));

    window.GENERIC_COMPATIBILITIES = dados.genericCompatibilities.map(c => ({
        ...c,
        partId: String(c.partId || ''),
        sourceModel: String(c.sourceModel || ''),
        years: String(c.years || '')
    }));

    // Mantém as coleções auxiliares associadas às peças sem apagar parts.compat.
    const porPeca = new Map((window.PARTS || []).map(p => [p.id, p]));
    window.COMPATIBILITIES.forEach(c => {
        const p = porPeca.get(c.partId);
        if (!p) return;
        const veiculo = window.VEHICLES.find(v => v.id === c.vehicleId);
        const nome = c.vehicleName || c.sourceModel || veiculo?.nome || '';
        if (!nome) return;
        const mesmoVeiculo = x => x.m.trim().toLocaleLowerCase('pt-BR') === nome.trim().toLocaleLowerCase('pt-BR');
        // Linha sem anos da coleção auxiliar: se a peça já tem esse veículo (com anos), só liga o vehicleId
        // à linha existente, em vez de criar uma linha duplicada com "Não informado".
        if (!String(c.years || '').trim()) {
            const existentes = p.compat.filter(mesmoVeiculo);
            if (existentes.length) {
                existentes.forEach(x => { if (!x.vehicleId) x.vehicleId = c.vehicleId; });
                return;
            }
        }
        if (!p.compat.some(x => mesmoVeiculo(x) && String(x.a || '') === c.years)) {
            p.compat.push({
                m: nome,
                a: c.years,
                mot: '',
                obs: '',
                vehicleId: c.vehicleId,
                sourceModel: c.sourceModel
            });
        }
    });

    window.GENERIC_COMPATIBILITIES.forEach(c => {
        const p = porPeca.get(c.partId);
        if (!p) return;
        if (!Array.isArray(p.genericCompat)) p.genericCompat = [];
        p.genericCompat.push(c);
    });

    if (resultados.slice(1).some(r => r.status === 'rejected')) {
        console.warn('[MechKar] uma ou mais coleções auxiliares não puderam ser carregadas. Confira as regras do Firestore.');
    }
}


/* Autenticação e dados do usuário. */

let pendingNome = null;
let ocupado = false;

const naoVerificado = u =>
    u.providerData.some(p => p.providerId === 'password') && !u.emailVerified;


async function hydrate(user) {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);

    let d;

    if (snap.exists()) {
        d = snap.data();
    } else {
        d = {
            nome: pendingNome || user.displayName || (user.email || 'usuário').split('@')[0],
            email: user.email || '',
            fav: [],
            his: [],
            rs: []
        };

        await setDoc(ref, d);
    }

    pendingNome = null;

    // Conta bloqueada pelo painel administrativo: encerra a sessão.
    if (d.bloqueado) {
        S.user = null;
        S.data = null;
        await signOut(auth);
        throw Object.assign(new Error('conta bloqueada'), { code: 'mk/bloqueado' });
    }

    S.user = {
        uid: user.uid,
        nome: d.nome,
        email: user.email || d.email || '',
        foto: user.photoURL || ''
    };

    S.data = {
        fav: Array.isArray(d.fav) ? d.fav : [],
        his: Array.isArray(d.his) ? d.his : [],
        rs: Array.isArray(d.rs) ? d.rs : []
    };

    console.log("[MechKar] dados carregados do Firestore para", user.uid);
}


/* Inicialização da aplicação. */

let started = false;
// O catálogo é o mesmo para todos: carrega uma vez só, e não a cada login ou logout.
let catalogoCarregado = false;

const limite = ms =>
    new Promise((_, rej) =>
        setTimeout(
            () => rej(new Error('Firestore não respondeu. Verifique se o banco foi criado no console e se as regras foram publicadas.')),
            ms
        )
    );


onAuthStateChanged(auth, async user => {

    try {

        /* Carrega as coleções do catálogo antes de abrir as telas. */
        if (!catalogoCarregado) {
            await carregarCatalogoFirestore();
            catalogoCarregado = !S.partsError;
        }

        if (user && naoVerificado(user)) {
            S.user = null;
            S.data = null;

            if (!ocupado) signOut(auth);

        } else if (user) {

            await Promise.race([
                hydrate(user),
                limite(6000)
            ]);

        } else {

            S.user = null;
            S.data = null;

        }

    } catch (e) {

        console.error('[MechKar] falha ao inicializar a sessão:', e);

        if (e && e.code === 'mk/bloqueado') {
            S.user = null;
            S.data = null;
            toast(fbErro(e));
        } else
        // Se a autenticação foi concluída, não devolve o usuário à tela de login
        // apenas porque a leitura do perfil falhou. Mantém uma sessão degradada.
        if (user && !naoVerificado(user)) {
            S.user = {
                uid: user.uid,
                nome: user.displayName || (user.email || 'usuário').split('@')[0],
                email: user.email || '',
                foto: user.photoURL || ''
            };
            S.data = { fav: [], his: [], rs: [] };
            toast('Sua sessão foi iniciada, mas não foi possível carregar seus dados salvos.');
        } else {
            S.user = null;
            S.data = null;
            toast('Erro ao carregar seus dados. Verifique as regras do Firestore.');
        }

    }

    if (!started) {
        started = true;
        addEventListener('hashchange', route);
    }

    window.__mkReady = true;

    route();
});


/* Login. */

window.fbEntrar = async (email, senha, lembrar) => {

    await setPersistence(
        auth,
        lembrar ? browserLocalPersistence : browserSessionPersistence
    );

    ocupado = true;

    try {

        const cred = await signInWithEmailAndPassword(auth, email, senha);

        if (naoVerificado(cred.user)) {

            await signOut(auth);

            throw Object.assign(
                new Error('email não verificado'),
                { code: 'mk/email-nao-verificado' }
            );

        }

        await garantirSessao(cred.user);

    } finally {

        ocupado = false;

    }

};

/* Depois de um login bem-sucedido, abre a sessão no site mesmo que o Firebase não avise
   (ele não avisa quando a mesma conta entra de novo sem ter saído). */
async function garantirSessao(user) {
    if (!user || naoVerificado(user)) return;
    if (S.user && S.user.uid === user.uid) return;
    try {
        await Promise.race([hydrate(user), limite(6000)]);
    } catch (e) {
        if (e && e.code === 'mk/bloqueado') throw e;
        console.error('[MechKar] falha ao carregar os dados após o login:', e);
        S.user = {
            uid: user.uid,
            nome: user.displayName || (user.email || 'usuário').split('@')[0],
            email: user.email || '',
            foto: user.photoURL || ''
        };
        S.data = { fav: [], his: [], rs: [] };
    }
    route();
}


/* Cadastro. */

window.fbCadastrar = async (nome, email, senha) => {

    await setPersistence(auth, browserLocalPersistence);

    ocupado = true;

    try {

        const cred = await createUserWithEmailAndPassword(auth, email, senha);

        try {

            await updateProfile(cred.user, { displayName: nome });

            await sendEmailVerification(cred.user);

        } catch (e) {

            await signOut(auth);

            throw Object.assign(
                new Error('envio falhou'),
                { code: 'mk/envio-falhou' }
            );

        }

        await signOut(auth);

    } finally {

        ocupado = false;

    }

};


/* Reenvio de verificação. */

window.fbReenviar = async (email, senha) => {

    ocupado = true;

    try {

        await setPersistence(auth, browserSessionPersistence);

        const cred = await signInWithEmailAndPassword(auth, email, senha);

        const ja = !naoVerificado(cred.user);

        if (!ja) {
            await sendEmailVerification(cred.user);
        }

        await signOut(auth);

        return ja ? 'ja' : 'enviado';

    } finally {

        ocupado = false;

    }

};


/* Login social e outras funções. */

window.fbSocial = k =>
    signInWithPopup(
        auth,
        k === 'Google'
            ? new GoogleAuthProvider()
            : new OAuthProvider('yahoo.com')
    ).then(cred => garantirSessao(cred.user));

window.fbReset = email => sendPasswordResetEmail(auth, email);

window.fbSair = () => signOut(auth);


/* Salvamento dos dados do usuário. */

let t;

window.fbSalvar = d => {

    if (!auth.currentUser) {
        console.warn("[MechKar] fbSalvar chamado sem usuário logado");
        return;
    }

    const uid = auth.currentUser.uid;

    clearTimeout(t);

    t = setTimeout(() => {

        console.log("[MechKar] gravando no Firestore…", uid, d);

        const aviso = setTimeout(
            () => console.warn("[MechKar] a gravação não foi confirmada em 8s: o Firestore parece inacessível (extensão/bloqueador de anúncios, rede ou banco não criado)."),
            8000
        );

        setDoc(
            doc(db, "users", uid),
            {
                fav: d.fav,
                his: d.his,
                rs: d.rs || []
            },
            { merge: true }
        )
        .then(() => {

            clearTimeout(aviso);

            console.log("[MechKar] gravado com sucesso");

        })
        .catch(e => {

            clearTimeout(aviso);

            console.error("[MechKar] falha ao gravar:", e);

            toast("Não foi possível salvar: " + (e.code || e.message));

        });

    }, 300);

};


/* Mensagens de erro. */

window.fbErro = e => ({

    'auth/invalid-credential': 'E-mail ou senha incorretos. Confira os dados ou cadastre-se.',

    'auth/invalid-email': 'Informe um e-mail válido, como nome@exemplo.com.',

    'auth/email-already-in-use': 'Já existe uma conta com esse e-mail.',

    'auth/weak-password': 'A senha deve ter ao menos 6 caracteres.',

    'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente novamente.',

    'auth/network-request-failed': 'Sem conexão. Tente novamente.',

    'auth/operation-not-allowed': 'Este método de login não está sendp utilizado no momento.',

    'mk/bloqueado': 'Esta conta foi bloqueada pela administração ao MechKar.',

    'mk/email-nao-verificado':'Confirme seu e-mail para entrar. Enviamos um link de confirmação quando você se cadastrou.',

    'mk/envio-falhou': 'Sua conta foi criada, mas não conseguimos enviar o e-mail de confirmação. Tente entrar e peça o reenvio.',

    'auth/popup-closed-by-user': 'Login cancelado.',

    'auth/popup-blocked': 'O navegador bloqueou a janela de login. Permita pop-ups para este site e tente de novo.',

    'auth/account-exists-with-different-credential': 'Já existe uma conta com este e-mail usando outro método de login. Entre com o método original.'

}[e.code] || 'Algo deu errado. Tente novamente.');