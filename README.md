# Bisca Game – DAD 2025/26 (Grupo 6)

Plataforma web para jogar **Bisca** (jogo de cartas português), feita para a unidade curricular de **Desenvolvimento de Aplicações Distribuídas (DAD)**, 2025/26.

A aplicação tem três serviços:

- uma **API REST** em Laravel;
- uma **SPA** em Vue 3;
- um **servidor de WebSockets** em Socket.io para o multijogador em tempo real.

Inclui modo singleplayer contra um bot, partidas multijogador com apostas em moedas, loja de moedas e de baralhos, histórico, estatísticas, leaderboard e uma área de administração.

---

## Índice

- [Funcionalidades](#funcionalidades)
- [Regras da Bisca implementadas](#regras-da-bisca-implementadas)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Requisitos](#requisitos)
- [Instalação e execução local](#instalação-e-execução-local)
- [Contas de teste](#contas-de-teste)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [API REST](#api-rest)
- [Eventos WebSocket](#eventos-websocket)
- [Economia de moedas](#economia-de-moedas)
- [Deployment (Docker + Kubernetes)](#deployment-docker--kubernetes)
- [Testes da API (Bruno)](#testes-da-api-bruno)

---

## Funcionalidades

### Jogadores
- Registo e login com autenticação por token (Laravel Sanctum). O registo dá **10 moedas de bónus**.
- Perfil com edição de dados e upload de fotografia (avatar).
- **Singleplayer** contra um bot, sem login.
- **Multijogador** em tempo real: lobby com jogos abertos, criação de jogos com aposta e cancelamento.
- Modos **Bisca de 3** e **Bisca de 9** cartas.
- **Loja de moedas** (1 € = 10 moedas) com pagamento simulado por MBWAY, PayPal, IBAN, MB ou VISA.
- **Loja de baralhos**: comprar e equipar baralhos de cartas personalizados (Standard, Rainbow, Carnival, Ancient, ...).
- Coleção pessoal de baralhos.
- Histórico de jogos e partidas, e histórico de transações.
- Estatísticas pessoais e **leaderboard global**.

### Administradores
- Lista de utilizadores, com bloqueio/desbloqueio e remoção de contas (soft delete).
- Criação de novos administradores.
- Estatísticas de cada jogador.
- Dashboard de transações e estatísticas globais da plataforma, com gráficos (Chart.js).

### Público
- Página inicial, página "About" com o estado da API, estatísticas públicas e leaderboard.

---

## Regras da Bisca implementadas

- Baralho de **40 cartas**: 4 naipes × 10 cartas.
- Hierarquia, da mais baixa para a mais alta: `2, 3, 4, 5, 6, Dama, Valete, Rei, 7 (Bisca), Ás`.
- Pontos das cartas:

  | Carta | Ás | 7 | Rei | Valete | Dama | 2–6 |
  |-------|----|---|-----|--------|------|-----|
  | Pontos | 11 | 10 | 4 | 3 | 2 | 0 |

- Há um **trunfo** por jogo. Quando o baralho acaba, é obrigatório **assistir ao naipe**.
- Cada jogo vale 120 pontos no total. Ganha quem fizer **61 ou mais**.
- **Riscas (marcas)** por jogo ganho:
  - 61–90 pontos: **1 risca**
  - 91–119 pontos (*capote*): **2 riscas**
  - 120 pontos (*bandeira*): **4 riscas**
- Uma **partida** termina quando um jogador chega a **4 riscas**.

---

## Arquitetura

```
 ┌──────────────────┐   HTTP (REST + Bearer token)  ┌─────────────────────┐
 │  Frontend (Vue)  │ ────────────────────────────▶ │  API (Laravel 12)   │
 │  Vite · Pinia    │                               │  Sanctum · Eloquent │
 └────────┬─────────┘                               └──────────┬──────────┘
          │ WebSocket (Socket.io)                              │
          ▼                                                    ▼
 ┌──────────────────┐   HTTP (guardar jogos/saldos)  ┌─────────────────────┐
 │ WebSockets (Node)│ ─────────────────────────────▶ │  SQLite / MySQL     │
 │ Socket.io        │                                └─────────────────────┘
 └──────────────────┘
```

- O **frontend** fala com a API para autenticação, perfil, loja, histórico e estatísticas. Fala com o servidor de WebSockets para o jogo multijogador.
- O **servidor de WebSockets** guarda em memória o estado dos jogos ativos (lobby, mãos, mesa, trunfo, pontuação). No fim de cada jogo chama a API para gravar o resultado (`POST /api/games`) e atualizar os saldos (`POST /api/users/{id}/update-balance`).
- A **API** é a fonte de verdade para utilizadores, jogos, partidas, transações e baralhos.

---

## Tecnologias

| Camada | Stack |
|--------|-------|
| API | PHP 8.2+, Laravel 12, Laravel Sanctum, Eloquent ORM, Pest |
| Frontend | Vue 3, Vite 7, Vue Router, Pinia, Tailwind CSS 4, shadcn-vue (reka-ui), Chart.js, Axios, socket.io-client, vue-sonner |
| WebSockets | Node.js, Socket.io 4, Axios |
| Base de dados | SQLite (desenvolvimento) / MySQL (produção) |
| Deployment | Docker (FrankenPHP, Nginx, Bun), Kubernetes, `just` |
| Testes de API | Bruno |

---

## Estrutura do repositório

```
code/
├── api/                    # API REST Laravel
│   ├── app/
│   │   ├── Http/Controllers/   # Auth, Game, User, Transaction, CardDeck, History, Statistics, Admin, ...
│   │   ├── Http/Requests/      # Validação (StoreGameRequest, StoreCoinPurchaseRequest, ...)
│   │   ├── Http/Resources/     # Transformação JSON
│   │   ├── Models/             # User, Game, GameMatch, CoinTransaction, CardDeck, ...
│   │   └── Policies/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/            # Utilizadores, jogos, transações, baralhos
│   └── routes/api.php
├── frontend/               # SPA Vue 3
│   └── src/
│       ├── components/game/    # BiscaBoard, PlayingCard, ...
│       ├── pages/              # game, history, profile, transactions, Statistics, login, register, ...
│       ├── stores/             # auth, api, game (bot singleplayer), socket
│       └── router/
├── websockets/             # Servidor Socket.io
│   ├── events/             # connection.js, game.js
│   ├── state/              # estado em memória dos utilizadores e jogos
│   └── index.js
├── deployment/             # Dockerfiles e manifestos Kubernetes
├── bruno_collection/       # Coleção de pedidos para testar a API
└── justfile                # Atalhos de build/push/deploy
```

---

## Requisitos

- **PHP 8.2+** e **Composer**
- **Node.js** `^20.19.0` ou `>=22.12.0` e **npm**
- (opcional) **Bun**, para correr o servidor de WebSockets em produção
- (opcional) **Docker**, **kubectl** e **just** para deployment

---

## Instalação e execução local

Siga os passos por esta ordem. Cada serviço corre num terminal próprio.

### 1. API (Laravel)

```bash
cd code/api
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite        # base de dados SQLite
php artisan migrate --seed            # cria tabelas e dados de teste
php artisan storage:link              # serve fotos e imagens dos baralhos
php artisan serve                     # http://localhost:8000
```

> As fotos de avatar e as imagens dos baralhos vêm em arquivos à parte (`photos_avatars.zip` e `card_decks.zip`). Extraia-os para `api/storage/app/public/` antes de correr os seeders, para as imagens aparecerem.

### 2. Servidor de WebSockets

```bash
cd code/websockets
npm install
# Linux/macOS
API_URL=http://localhost:8000 npm run dev
# Windows (PowerShell)
$env:API_URL="http://localhost:8000"; npm run dev
```

Arranca em `ws://localhost:3000`. Defina outra porta com a variável `PORT`.

### 3. Frontend (Vue)

```bash
cd code/frontend
npm install
npm run dev                           # http://localhost:5173
```

O ficheiro `frontend/.env` já aponta para os serviços locais:

```env
VITE_API_DOMAIN=localhost:8000
VITE_WS_CONNECTION=ws://localhost:3000
```

### Outros comandos

```bash
# Frontend
npm run build        # build de produção
npm run lint         # ESLint
npm run format       # Prettier

# API
php artisan test     # testes (Pest)
```

---

## Contas de teste

Os seeders criam estas contas. A password de todas é **`123`**.

| Tipo | Email |
|------|-------|
| Administrador | `a1@mail.pt`, `a2@mail.pt`, `a3@mail.pt` |
| Jogador | `pa@mail.pt`, `pb@mail.pt`, `pc@mail.pt`, `pe@mail.pt` |

As contas `a4`, `pd` e `pf` estão em *soft delete*. Os seeders também geram mais jogadores aleatórios, com histórico de jogos e transações.

---

## Variáveis de ambiente

### API (`code/api/.env`)
Use `.env.example` como base. As variáveis principais:

| Variável | Descrição |
|----------|-----------|
| `APP_KEY` | Gerada com `php artisan key:generate` |
| `DB_CONNECTION` | `sqlite` em local, `mysql` em produção |
| `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Ligação MySQL (produção) |

### WebSockets

| Variável | Descrição |
|----------|-----------|
| `PORT` | Porta do servidor (padrão: `3000`) |
| `API_URL` | URL base da API, por exemplo `http://localhost:8000` |
| `API_BEARER_TOKEN` | (opcional) Token usado para gravar jogos na API |

### Frontend

| Variável | Descrição |
|----------|-----------|
| `VITE_API_DOMAIN` | Domínio da API, sem protocolo |
| `VITE_WS_CONNECTION` | URL do servidor de WebSockets |

---

## API REST

Prefixo base: `/api`. As rotas protegidas exigem `Authorization: Bearer <token>`.

### Públicas

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/login` | Login, devolve o token |
| POST | `/register` | Registo (+10 moedas de bónus) |
| GET | `/metadata` | Nome e versão da API |
| GET | `/public-statistics` | Estatísticas públicas |
| GET | `/games`, `/games/{id}` | Listar e ver jogos |
| POST | `/games` | Gravar jogo (usado pelo servidor WS) |
| GET | `/leaderboard/global` | Leaderboard global |
| POST | `/users/{id}/update-balance` | Atualizar saldo (usado pelo servidor WS) |

### Autenticadas

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/users/me` | Utilizador autenticado |
| POST | `/logout` | Logout |
| GET | `/player-statistics` | Estatísticas do jogador |
| GET | `/statistics/personal` | Estatísticas pessoais detalhadas |
| GET | `/history` | Histórico de jogos e partidas |
| POST | `/files/userphoto` | Upload da foto de perfil |
| POST | `/files/cardfaces` | Upload de faces de cartas |
| CRUD | `/users`, `/card-faces`, `/board-themes` | Recursos gerais |
| PATCH | `/users/{user}/photo-url` | Atualizar URL da foto |
| GET / POST | `/transactions` | Listar transações / comprar moedas |
| GET | `/card-decks` | Listar baralhos |
| POST | `/card-decks/{deck}/purchase` | Comprar baralho |
| POST | `/card-decks/{deck}/equip` | Equipar baralho |

### Administração (`/admin`)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/admin-statistics` | Estatísticas globais |
| GET | `/admin/stats/{user}` | Estatísticas de um jogador |
| GET | `/admin/users/list` | Lista de utilizadores |
| POST | `/admin/users` | Criar utilizador |
| POST | `/admin/create-admin` | Criar administrador |
| PATCH | `/admin/users/{user}/block` | Bloquear / desbloquear |
| DELETE | `/admin/users/{user}` | Remover conta |
| GET | `/admin/transactions/stats` | Dashboard de transações |

---

## Eventos WebSocket

| Evento (cliente → servidor) | Descrição |
|-----------------------------|-----------|
| `join` | Liga o utilizador ao servidor |
| `leave` | Sai do servidor |
| `create-game` | Cria um jogo `{ difficulty, betAmount }` (3 ou 9 cartas) |
| `join-game` | Entra num jogo do lobby (cobra a aposta) |
| `cancel-game` | Cancela um jogo criado (devolve a aposta) |
| `play-card` | Joga uma carta (a vaza é resolvida no servidor) |
| `next-round` | Começa a ronda seguinte da partida |

| Evento (servidor → cliente) | Descrição |
|-----------------------------|-----------|
| `player-joined` | Novo jogador online |
| `games` | Lista atualizada de jogos no lobby |
| `game-change` | Estado atualizado do jogo |
| `game-cancelled` | O jogo foi cancelado |
| `user-update` | Saldo do utilizador atualizado |
| `error` | Mensagem de erro (ex.: "Moedas insuficientes!") |

---

## Economia de moedas

| Tipo de transação | Sentido |
|-------------------|---------|
| Bonus | Crédito (10 moedas no registo) |
| Coin purchase | Crédito (1 € = 10 moedas, de 1 € a 99 €) |
| Game fee | Débito |
| Match stake | Débito (aposta da partida) |
| Game payout | Crédito |
| Match payout | Crédito (prémio da partida) |
| Card Deck Purchase | Débito |

Validação das referências de pagamento simulado:
- **MBWAY**: 9 dígitos, começa por `9`.
- **PAYPAL**: email válido.
- **IBAN**: 2 letras + 23 dígitos.
- **MB**: `5 dígitos-9 dígitos` (ex.: `12345-123456789`).
- **VISA**: 16 dígitos, começa por `4`.

---

## Deployment (Docker + Kubernetes)

O diretório `code/deployment/` tem:

- `DockerfileLaravel`: API em FrankenPHP (PHP 8.3).
- `DockerfileVue`: build Vite servido por Nginx.
- `DockerfileWS`: servidor Socket.io.
- `kubernetes-*.yml`: Deployments, Services e Ingress para os três serviços.

Build e push das imagens com [`just`](https://github.com/casey/just), a partir de `code/`:

```bash
just laravel-build && just laravel-push
just vue-build     && just vue-push
just ws-build      && just ws-push

just kubectl-apply      # aplica os manifestos
just kubectl-update     # recria os recursos
just kubectl-pods       # estado dos pods
```

As variáveis `GROUP` (padrão `dad-group-6`) e `VERSION` controlam a tag das imagens. Por exemplo: `just vue-build dad-group-6 1.0.4`.

---

## Testes da API (Bruno)

A pasta `code/bruno_collection/` tem uma coleção [Bruno](https://www.usebruno.com/) com pedidos de autenticação, jogos e transações, e um ambiente `Local` pronto a usar.

---

## Licença

Projeto académico, desenvolvido no âmbito da UC de DAD (Engenharia Informática, 2025/26).
