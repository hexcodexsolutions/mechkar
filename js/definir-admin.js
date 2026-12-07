/*
  MechKar: dá ou tira a permissão de administrador de uma conta.

  A permissão é a credencial "admin" da conta no Firebase Auth (é ela que as regras
  do Firestore conferem). O script também mantém a coleção "admins", que o painel
  /admin.html usa só para mostrar quem é administrador.

  Credencial: GOOGLE_APPLICATION_CREDENTIALS com o caminho da chave de conta de serviço.

  Uso (na pasta mechkar):
    node js/definir-admin.js --listar
    node js/definir-admin.js --dar  pessoa@exemplo.com
    node js/definir-admin.js --tirar pessoa@exemplo.com
    node js/definir-admin.js --excluir-conta pessoa@exemplo.com   (apaga a conta e o perfil;
                                       exige também MECHKAR_CONFIRMAR_EXCLUSAO=SIM)

  Depois de dar ou tirar a permissão, a pessoa precisa sair e entrar de novo no painel.
*/
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp({ credential: applicationDefault() });
const auth = getAuth();
const db = getFirestore();

const [acao, email] = process.argv.slice(2);

async function listar() {
    let token, n = 0;
    do {
        const r = await auth.listUsers(1000, token);
        r.users.filter(u => u.customClaims && u.customClaims.admin).forEach(u => { n++; console.log(`  ${u.email}`); });
        token = r.pageToken;
    } while (token);
    console.log(n ? `${n} administrador(es).` : "Nenhum administrador.");
}

async function main() {
    if (acao === "--listar") return listar();
    if (!["--dar", "--tirar", "--excluir-conta"].includes(acao) || !email) {
        console.log("Uso: node js/definir-admin.js --listar | --dar <email> | --tirar <email> | --excluir-conta <email>");
        process.exitCode = 1;
        return;
    }
    const u = await auth.getUserByEmail(email);
    if (acao === "--dar") {
        await auth.setCustomUserClaims(u.uid, { ...(u.customClaims || {}), admin: true });
        await db.collection("admins").doc(u.uid).set({ email: u.email, desde: FieldValue.serverTimestamp() });
        console.log(`${email} agora é administrador. Saia e entre de novo no painel.`);
    } else if (acao === "--tirar") {
        const claims = { ...(u.customClaims || {}) };
        delete claims.admin;
        await auth.setCustomUserClaims(u.uid, claims);
        await db.collection("admins").doc(u.uid).delete();
        console.log(`${email} deixou de ser administrador.`);
    } else {
        if (process.env.MECHKAR_CONFIRMAR_EXCLUSAO !== "SIM") {
            console.log(`Isto apaga de vez a conta ${email} e o perfil dela. Para confirmar, defina MECHKAR_CONFIRMAR_EXCLUSAO=SIM e rode de novo.`);
            return;
        }
        await db.collection("users").doc(u.uid).delete();
        await db.collection("admins").doc(u.uid).delete();
        await auth.deleteUser(u.uid);
        console.log(`Conta ${email} e perfil apagados.`);
    }
}

main().catch(e => {
    console.error("ERRO:", e.code === "auth/user-not-found" ? "não existe conta com esse e-mail." : e.message);
    process.exitCode = 1;
});
