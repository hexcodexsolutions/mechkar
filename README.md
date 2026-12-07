# MechKar

Catálogo de peças automotivas com foco em carros Volkswagen: identificação de peças, consulta de compatibilidade e dados técnicos, e apoio à gestão de oficinas.

O MechKar é um produto da **Hex Codex**, desenvolvido como Trabalho de Conclusão de Curso (TCC) na ETEC de Heliópolis, Arq. Ruy Ohtake, em São Paulo (2026).

- **Sistema publicado:** https://mechkar-sys.web.app
- **Site da empresa:** https://nicolasdavimourasousa-hue.github.io/Mechkar-Systems/

## Equipe

- Eduardo Donato: líder, desenvolvimento front-end e documentação
- Anderson Beloti: desenvolvimento back-end e análise
- Daniel Faleia: desenvolvimento back-end e análise de dados
- Guilherme Reis: desenvolvimento front-end
- Nicolas Sousa: desenvolvimento back-end e análise de dados

## Funcionalidades

- Cadastro e login (e-mail e senha, Google e Yahoo), com recuperação de senha
- Catálogo de peças com pesquisa tolerante a acentos e navegação por veículo
- Favoritos e histórico de consultas por usuário
- Painel administrativo (`admin.html`) para gerenciar o catálogo, restrito a administradores
- Formulário de contato com envio por e-mail e resposta automática
- Tema claro e escuro
- Recursos de acessibilidade: tamanho do texto, alto contraste, fonte de fácil leitura, leitura em voz alta e VLibras

## Tecnologias

- HTML, CSS e JavaScript puros (sem framework), com módulos ES no navegador
- Firebase Authentication (contas) e Cloud Firestore (dados), com regras de segurança em `firestore.rules`
- Firebase Hosting (publicação)
- Cloudinary (imagens das peças) e EmailJS (envio de e-mails)
- Node.js com `firebase-admin` apenas para scripts administrativos

## Estrutura

```
index.html            Página principal (catálogo)
admin.html            Painel administrativo
css/                  Estilos (base, componentes, painel, acessibilidade, animações)
js/
  main.js             Inicialização da aplicação
  firebase.js         Autenticação e acesso ao Firestore
  firebase-config.js  Configuração pública do projeto Firebase
  rotas.js            Navegação entre telas
  telas.js            Montagem das telas
  componentes.js      Componentes da interface
  eventos.js          Tratamento de eventos
  veiculos.js         Navegação por veículo a partir das compatibilidades
  dados.js            Dados auxiliares do catálogo
  admin.js            Lógica do painel administrativo
  legal.js            Privacidade, termos e formulário de contato
  acessibilidade.js   Painel de acessibilidade
  definir-admin.js    Script Node para dar ou tirar permissão de administrador
assets/               Logo e imagens das categorias de peças
firestore.rules       Regras de segurança do banco de dados
firebase.json         Configuração do Firebase Hosting
```

## Como rodar localmente

O site precisa ser servido por HTTP (abrir o arquivo direto pelo `file://` não funciona por causa dos módulos JavaScript):

```
python -m http.server 8765
```

Depois, abra http://localhost:8765 no navegador.

## Segurança

- A configuração em `js/firebase-config.js` é pública por natureza: quem protege os dados são as regras do Firestore (`firestore.rules`).
- Os códigos do EmailJS no código também são públicos. A chave privada do EmailJS e a chave de conta de serviço do Firebase **não** fazem parte do repositório.
- Scripts administrativos usam credenciais externas, indicadas pela variável `GOOGLE_APPLICATION_CREDENTIALS`.
