# IF Solidário

Sistema para organizar voluntariados do IFRS. Permite gerenciar **voluntários** e **eventos sociais**, com autenticação JWT e controle de acesso por papel (`admin` / `user`).

Aplicação **monolítica**: back-end em Node.js/Express com MySQL (via **Prisma ORM**) e front-end em React.

## Tecnologias

| Camada         | Tecnologias                                                          |
| -------------- | -------------------------------------------------------------------- |
| Back-end       | Node.js, Express, JWT (`jsonwebtoken`), bcrypt                       |
| Banco de dados | MySQL, **Prisma ORM 7** (schema, migrations e seed)                  |
| Front-end      | React, Vite, React Router                                            |
| Documentação   | Swagger (OpenAPI), JSDoc                                             |
| Qualidade      | ESLint, Prettier                                                     |
| Testes         | **Jest** (unitários), **Supertest** (integração), **Selenium** (E2E) |
| Logs           | **Winston** (logs estruturados em JSON)                              |

## Estrutura

```
if-solidario-app/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma  # modelos do banco (tabelas, relações, enum de papéis)
│   │   ├── migrations/    # migrations geradas pelo Prisma (estrutura do banco)
│   │   └── seed.js        # dados fictícios (usuários, eventos, voluntários, inscrições)
│   ├── src/
│   │   ├── config/        # cliente Prisma, logger Winston e especificação Swagger
│   │   ├── controllers/   # recebem a requisição e chamam o service
│   │   ├── docs/          # schemas OpenAPI reutilizáveis
│   │   ├── errors/        # AppError (erro com status HTTP)
│   │   ├── middlewares/   # autenticação/autorização JWT, log de requisições e tratamento de erros
│   │   ├── models/        # acesso ao banco (Prisma Client)
│   │   ├── routes/        # endpoints + anotações @openapi
│   │   ├── services/      # regras de negócio
│   │   ├── utils/         # validações reutilizáveis
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── unit/          # testes unitários (Jest, com mocks)
│   │   ├── integration/   # testes de integração (Jest + Supertest)
│   │   └── e2e/           # teste de ponta a ponta do login (Selenium)
│   ├── logs/              # combined.log e error.log (gerados em execução)
│   ├── prisma.config.js   # configuração do Prisma CLI (migrations e seed)
│   ├── jest.config.js     # projetos de teste "unit" e "integration"
│   ├── jest.e2e.config.js # configuração do teste E2E
│   ├── tests.rest         # requisições de exemplo (REST Client)
│   └── eslint.config.js / .prettierrc
├── frontend/
│   └── src/
│       ├── api/           # cliente HTTP (fetch + token)
│       ├── components/    # Layout, ProtectedRoute, formulários...
│       ├── context/       # AuthContext (login/logout)
│       ├── hooks/         # useApi
│       └── pages/         # Login, Dashboard, Eventos, Detalhe do evento, Voluntários
└── video.txt              # link do vídeo de apresentação
```

### Arquitetura em camadas

```
Rota → Middleware (JWT) → Controller → Service (regras de negócio) → Model (Prisma) → MySQL
```

As regras de negócio (como o **limite máximo de voluntários por evento**) ficam nos services. Os models e o logger são injetados pelo construtor dos services, o que facilita os testes unitários.

## Instalação e execução

### Pré-requisitos

- Node.js 20 ou superior
- MySQL 8 rodando localmente
- Firefox (apenas para o teste E2E)

### 1. Variáveis de ambiente

Em `backend/`, copie o `.env.example` para `.env` e preencha:

```
PORT=3000
DATABASE_URL="mysql://USUARIO:SENHA@localhost:3306/voluntariado"
JWT_SECRET=uma_chave_secreta_muito_forte
```

> Se a senha tiver caracteres especiais (`@ : / # ?`), escreva-os codificados na URL (ex.: `@` vira `%40`).

### 2. Banco de dados (Prisma)

A estrutura do banco é definida em [backend/prisma/schema.prisma](backend/prisma/schema.prisma) e criada pelas **migrations** em [backend/prisma/migrations](backend/prisma/migrations). Os dados fictícios ficam no **seed** em [backend/prisma/seed.js](backend/prisma/seed.js).

```bash
cd backend
npm install               # instala as dependências e gera o Prisma Client
npm run db:reset          # cria o banco "voluntariado", aplica as migrations e roda o seed
```

### 3. Back-end

```bash
npm run dev               # aplica migrations pendentes, roda o seed (se o banco estiver vazio) e sobe com nodemon
```

API em `http://localhost:3000` · Swagger em **`http://localhost:3000/api-docs`**

### 4. Front-end

```bash
cd frontend
npm install
npm run dev
```

Aplicação em `http://localhost:5173`.

### Scripts úteis

| Projeto  | Comando                 | Descrição                                                    |
| -------- | ----------------------- | ------------------------------------------------------------ |
| backend  | `npm run start`         | inicializa somente a aplicação                               |
| backend  | `npm run dev`           | aplica migrations, roda o seed e sobe com nodemon            |
| backend  | `npm run db:migrate`    | cria e aplica uma nova migration (`prisma migrate dev`)      |
| backend  | `npm run db:deploy`     | aplica as migrations pendentes (`prisma migrate deploy`)     |
| backend  | `npm run db:seed`       | insere os dados fictícios (ignora se o banco já tiver dados) |
| backend  | `npm run db:reset`      | apaga e recria o banco com as migrations e o seed            |
| backend  | `npm run db:studio`     | abre o Prisma Studio para visualizar o banco                 |
| backend  | `npm run db:generate`   | gera o Prisma Client                                         |
| backend  | `npm test`              | testes unitários e de integração                             |
| backend  | `npm run test:coverage` | testes com relatório de cobertura                            |
| backend  | `npm run test:e2e`      | teste de ponta a ponta do login (Selenium)                   |
| backend  | `npm run lint`          | ESLint                                                       |
| backend  | `npm run format`        | Prettier                                                     |
| frontend | `npm run dev`           | servidor de desenvolvimento Vite                             |
| frontend | `npm run build`         | build de produção                                            |
| frontend | `npm run lint`          | ESLint                                                       |

## Banco de dados

O banco é gerenciado pelo **Prisma ORM**. Os modelos mantêm os nomes das tabelas em português (`@@map`):

| Model              | Tabela                | Descrição                                                      |
| ------------------ | --------------------- | -------------------------------------------------------------- |
| `Usuario`          | `usuarios`            | usuários que fazem login (`cargo`: `admin` ou `user`)          |
| `Evento`           | `eventos`             | eventos sociais com `maximo_voluntarios`                       |
| `Voluntario`       | `voluntarios`         | voluntários cadastrados (e-mail único)                         |
| `EventoVoluntario` | `eventos_voluntarios` | inscrições (N:N), removidas em cascata com o evento/voluntário |

Para alterar a estrutura: edite o `schema.prisma` e rode `npm run db:migrate -- --name descricao_da_mudanca`.

## Usuários

| E-mail                | Senha    | Papel   |
| --------------------- | -------- | ------- |
| `admin@ifrs.edu.br`   | `123456` | `admin` |
| `usuario@ifrs.edu.br` | `123456` | `user`  |

## API REST

Todas as respostas são JSON. Erros seguem o formato `{ "error": "mensagem" }`.
Rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`.

### Autenticação

| Método | Rota          | Acesso      | Descrição                                                 |
| ------ | ------------- | ----------- | --------------------------------------------------------- |
| POST   | `/auth/login` | público     | Recebe `{ email, password }` e retorna `{ token, user }`. |
| GET    | `/auth/me`    | autenticado | Retorna o payload do token.                               |

### Dashboard

| Método | Rota         | Acesso      | Descrição                                                                        |
| ------ | ------------ | ----------- | -------------------------------------------------------------------------------- |
| GET    | `/dashboard` | autenticado | Saudação, totais (eventos, voluntários, inscrições, lotados) e próximos eventos. |

### Eventos

| Método | Rota                                  | Acesso      | Descrição                                      |
| ------ | ------------------------------------- | ----------- | ---------------------------------------------- |
| GET    | `/events`                             | autenticado | Lista eventos com `total_voluntarios`.         |
| GET    | `/events/:id`                         | autenticado | Detalhe do evento + lista `voluntarios`.       |
| POST   | `/events`                             | **admin**   | Cadastra evento.                               |
| PUT    | `/events/:id`                         | **admin**   | Atualiza evento.                               |
| DELETE | `/events/:id`                         | **admin**   | Exclui evento.                                 |
| POST   | `/events/:id/volunteers`              | autenticado | Inscreve voluntário: `{ "voluntario_id": 1 }`. |
| DELETE | `/events/:id/volunteers/:volunteerId` | autenticado | Cancela inscrição.                             |

### Voluntários

| Método | Rota              | Acesso      | Descrição            |
| ------ | ----------------- | ----------- | -------------------- |
| GET    | `/volunteers`     | autenticado | Lista voluntários.   |
| GET    | `/volunteers/:id` | autenticado | Busca voluntário.    |
| POST   | `/volunteers`     | **admin**   | Cadastra voluntário. |
| PUT    | `/volunteers/:id` | **admin**   | Atualiza voluntário. |
| DELETE | `/volunteers/:id` | **admin**   | Exclui voluntário.   |

### Documentação e testes manuais

- **Swagger:** `http://localhost:3000/api-docs` (JSON em `/api-docs.json`). Use o botão **Authorize** com o token retornado pelo login.
- **REST Client:** abra [backend/tests.rest](backend/tests.rest) no VS Code com a extensão _REST Client_, execute primeiro os dois logins e depois as demais requisições (os tokens são reaproveitados automaticamente).

## Telas do front-end

| Rota          | Descrição                                                                        |
| ------------- | -------------------------------------------------------------------------------- |
| `/login`      | Login com e-mail e senha.                                                        |
| `/dashboard`  | Indicadores e próximos eventos (rota protegida).                                 |
| `/events`     | Lista de eventos com ocupação das vagas; admin cria, edita e exclui.             |
| `/events/:id` | Detalhes do evento, inscrição e remoção de voluntários (bloqueia quando lotado). |
| `/volunteers` | Lista de voluntários; admin cria, edita e exclui.                                |

## Testes e Logs

### Testes

| Comando                    | O que roda                                         | Pré-requisitos                     |
| -------------------------- | -------------------------------------------------- | ---------------------------------- |
| `npm run test:unit`        | Testes unitários (Jest, com mocks)                 | nenhum                             |
| `npm run test:integration` | Testes de integração (Jest + Supertest)            | MySQL rodando (o banco é resetado) |
| `npm test`                 | Unitários + integração                             | MySQL rodando                      |
| `npm run test:coverage`    | Unitários + integração com relatório de cobertura  | MySQL rodando                      |
| `npm run test:e2e`         | Teste de ponta a ponta do login (Selenium/Firefox) | backend e frontend rodando         |
| `npm run test:e2e:visual`  | Mesmo teste, com o navegador visível               | backend e frontend rodando         |

- **Unitários:** services (`auth`, `event`, `volunteer`), middlewares (`auth`, `error`), validadores e `AppError`, com cenários de sucesso e erro. Os models são substituídos por objetos falsos, sem acesso ao banco.
- **Integração:** requisições HTTP reais (Supertest) passando por rotas, middlewares, controllers, services, models e banco. Cobrem autenticação, permissões (401/403), CRUD de eventos e voluntários, limite de vagas (409) e exclusão em cascata.
- **Ponta a ponta:** o Selenium abre o Firefox e testa o login válido, o login com senha incorreta e o acesso a rota protegida sem sessão.

O relatório HTML de cobertura fica em `backend/coverage/lcov-report/index.html`.

**Atenção:** os testes de integração executam o `db:reset` antes de rodar, recriando o banco com os dados fictícios.

### Logs

Logs estruturados em JSON com **Winston**, gravados em `backend/logs/`:

- `combined.log`: todos os níveis (`info`, `warn`, `error`)
- `error.log`: somente erros

São registrados: requisições HTTP (método, rota, status, duração, usuário), tentativas de login (sucesso e falha, com o motivo) e erros da aplicação (com stack). Senhas, tokens JWT e o cabeçalho `Authorization` **nunca** são registrados.

## Limitações conhecidas

- O Prisma Client usa o gerador `prisma-client-js`, marcado como descontinuado no Prisma 7. Ele foi mantido por ser o gerador compatível com um projeto JavaScript em CommonJS (`require`); o gerador novo produz apenas TypeScript.
- A verificação de vagas e a inscrição do voluntário não rodam em uma única transação: em teoria, duas inscrições simultâneas na última vaga poderiam ser aceitas.
- Os testes de integração usam o mesmo banco do desenvolvimento (que é recriado com os dados fictícios antes dos testes).
