# MechKar — revisão e publicação

## Alterações desta revisão

- Mantida a coleção principal `parts` e a coleção `users`.
- Criado `js/veiculos.js` para a navegação de veículos a partir das compatibilidades cadastradas.
- Normalização dos documentos de `parts` para evitar falhas quando campos opcionais estiverem ausentes.
- Pesquisa mais tolerante a acentos e caracteres especiais.
- Regras do Firestore ajustadas: leitura de `parts` liberada; gravação no catálogo bloqueada pelo cliente; cada usuário acessa somente seu documento em `users/{uid}`.
- Script de migração convertido para simulação por padrão; não remove documentos.
- Removida a chave privada de serviço do pacote.

## Antes de publicar

1. No Firebase Console, em IAM e administrador / Contas de serviço, revogue a chave privada que estava no ZIP original e gere outra somente se realmente precisar de acesso administrativo. Guarde-a fora da pasta pública do site.
2. Publique `firestore.rules` no projeto Firebase `mechkar-sys`.
3. Confirme no Console do Firebase que o provedor de autenticação usado está habilitado e que o Firestore está criado.
4. Sirva a pasta por HTTP local (não abra o HTML diretamente pelo `file://`).
5. Teste login, cadastro, leitura do catálogo, favoritos, histórico, pesquisa e consulta de veículos.

## Regras e modelo de dados

A aplicação continua usando `parts/{id}` para peças e `users/{uid}` para os dados pessoais. As regras não autorizam gravação de peças pelo navegador. Alterações administrativas no catálogo devem usar ambiente confiável com Firebase Admin.

## Migração

`js/migrar-pecas.js` não executa alterações sem duas confirmações: argumento `--confirmar` e variável de ambiente `MECHKAR_CONFIRMAR_GRAVACAO=SIM`. Mesmo quando habilitada, a rotina somente cria/atualiza documentos do catálogo; documentos ausentes no catálogo são preservados. Configure `GOOGLE_APPLICATION_CREDENTIALS` para um arquivo externo e protegido.

## Limitação conhecida

A base atual não contém uma tabela confiável de motores por veículo/ano. Por segurança, a tela de veículo lista somente as peças que têm compatibilidade cadastrada; não inventa motorização.
