# History Atlas

History Atlas é um atlas histórico interativo para explorar acontecimentos, civilizações e processos históricos por tempo e espaço. O projeto combina uma linha do tempo 2D/3D, mapas, fronteiras históricas, registros com fontes citadas e uma área editorial para revisão de conteúdo.

> Estado atual: MVP em preparação para implantação. Os registros de exemplo são demonstrativos; conteúdo importado de fontes externas entra como pendente e precisa de revisão editorial antes de ser publicado.

## Funcionalidades

- Exploração pública de registros históricos verificados, publicados ou contestados.
- Linha do tempo 2D e visualização 3D com seleção de registros.
- Mapa MapLibre com pontos históricos e fronteiras por ano.
- Intervalos temporais inclusivos para civilizações e processos de longa duração.
- Registro de fontes, citações, licenças, status de direitos e versionamento.
- Ingestão de Library of Congress e Wikidata sem chave; Europeana com chave opcional.
- Fila editorial com fluxo importado → em revisão → verificado → publicado.
- Persistência PostgreSQL/PostGIS, Redis/BullMQ e implantação Docker Compose.

## Stack

- Backend: NestJS, TypeScript, TypeORM e JWT.
- Banco: PostgreSQL 16 + PostGIS.
- Fila: Redis 7 + BullMQ.
- Frontend: React 18, Vite, React Three Fiber, Three.js e MapLibre GL.
- Entrega web: Nginx em imagem de produção, com proxy reverso para a API.

## Requisitos

- Docker Engine com Docker Compose v2.
- Portas 8080, 5432 e 6379 disponíveis. PostgreSQL e Redis são publicados apenas em 127.0.0.1.
- Para publicação pública: domínio, HTTPS via proxy reverso, backup do banco e política de privacidade/licenciamento adequada ao conteúdo.

## Executar localmente com Docker

1. Crie o arquivo de ambiente:

       cp .env.example .env

2. Gere dois segredos aleatórios com:

       openssl rand -hex 32

Substitua os valores de exemplo no arquivo .env:

- POSTGRES_PASSWORD: senha hexadecimal aleatória.
- JWT_SECRET: segredo hexadecimal aleatório com pelo menos 32 caracteres.
- BOOTSTRAP_ADMIN_EMAIL: e-mail do primeiro administrador.
- BOOTSTRAP_ADMIN_PASSWORD: senha exclusiva com pelo menos 16 caracteres.

Não reutilize os valores ilustrativos do .env.example.

3. Construa e inicie:

       docker compose up --build -d
       docker compose ps

4. Acesse:

- Aplicação: http://localhost:8080
- Health check: http://localhost:8080/api/health
- Área editorial: http://localhost:8080/editorial

O primeiro administrador é criado/atualizado a partir de BOOTSTRAP_ADMIN_EMAIL e BOOTSTRAP_ADMIN_PASSWORD. A aplicação não cria mais contas públicas ou credenciais padrão. A senha desse administrador é sincronizada com o valor do ambiente a cada inicialização; atualize o .env para rotacioná-la.

As migrations TypeORM são executadas automaticamente quando TYPEORM_SYNCHRONIZE=false (padrão do Compose). Três registros demonstrativos são inseridos quando a tabela de registros está vazia.

## Importar fronteiras históricas

Depois que a aplicação estiver em execução, importe um conjunto de anos:

       ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=sua-senha node scripts/seed-borders.mjs 1200 1500 1800

O script usa a aplicação em http://localhost:8080. Ajuste API_URL se necessário. A fonte é historical-basemaps (https://github.com/aourednik/historical-basemaps); mantenha atribuição e licença CC-BY-SA ao redistribuir esses dados.

## Ingestão editorial

1. Entre em /editorial com a conta administrativa.
2. Selecione LoC ou Wikidata e informe um termo de pesquisa.
3. Execute a ingestão.
4. Os registros aparecem na fila com estado imported.
5. Envie para revisão, marque como verificado e publique.

Europeana requer EUROPEANA_API_KEY. Importações não são publicadas automaticamente. Verifique precisão histórica, fonte original e direitos de uso antes de publicar.

## Desenvolvimento sem Docker para o frontend

O backend continua dependendo de PostgreSQL/PostGIS e Redis. Com esses serviços disponíveis e as variáveis do backend configuradas:

       cd backend
       npm ci
       npm run start:dev

Em outro terminal:

       cd frontend
       npm ci
       npm run dev

O servidor Vite encaminha /api para http://localhost:3000. Para desenvolvimento local, backend/.env.example contém valores ilustrativos; ajuste-os. TYPEORM_SYNCHRONIZE=true pode ser usado apenas em banco descartável de desenvolvimento.

## Testes e CI

       cd backend
       npm ci
       npm test

       cd ../frontend
       npm ci
       npm run build

O GitHub Actions executa testes/build do backend e build TypeScript/Vite do frontend em pushes e pull requests.

## API principal

| Método | Endpoint | Acesso |
|---|---|---|
| GET | /api/health | Público |
| GET | /api/records | Público, somente registros revisados |
| GET | /api/records/:id | Público, somente registros revisados |
| GET | /api/records/:id/versions | Público, somente registros revisados |
| POST | /api/auth/login | Público, com limite de tentativas |
| GET | /api/auth/me | Autenticado |
| POST | /api/ingestion/enqueue | Admin/editor |
| POST | /api/ingestion/run-now | Admin/editor |
| GET | /api/editorial/queue | Admin/editor/reviewer |
| PATCH | /api/editorial/records/:id/status | Admin/editor/reviewer |
| GET | /api/geography/borders?year=1200 | Público |
| GET | /api/geography/years | Público |
| POST | /api/geography/borders/import | Admin/editor |

## Implantação pública

O Compose entrega o frontend através do Nginx e mantém a API na rede interna do Docker. Antes de expor a aplicação na internet:

1. Coloque um proxy reverso com TLS (Caddy, Traefik ou Nginx) na frente da porta configurada em APP_PORT.
2. Restrinja o acesso administrativo e defina uma política de criação e rotação de contas.
3. Faça backups recorrentes do PostgreSQL e teste a restauração.
4. Monitore CPU, memória, espaço em disco, filas e logs.
5. Configure um provedor de tiles adequado à sua escala. O mapa usa os tiles padrão do OpenStreetMap para desenvolvimento/demonstração; respeite a política de uso (https://operations.osmfoundation.org/policies/tiles/) e não trate o serviço público como CDN de produção.
6. Revise licenças, atribuição, direitos de imagem e qualidade das fontes antes de publicar conteúdo.
7. Use rate limiting compartilhado (por exemplo, Redis/WAF) caso execute múltiplas réplicas. O limitador de login incluído é por processo.

Os volumes pgdata e redisdata preservam dados durante recriações de containers, mas não substituem backups externos.

## Limitações conhecidas do MVP

- A ingestão é um ponto de partida, não uma validação historiográfica automática.
- Os adaptadores normalizam apenas um subconjunto dos metadados das fontes.
- As fronteiras dependem dos conjuntos disponíveis em historical-basemaps; períodos sem dataset retornam mapa base sem fronteira histórica.
- O gerenciamento de usuários adicionais ainda é operacional e não possui tela de convite/gestão.
- O projeto não fornece hospedagem, domínio, certificado TLS ou credenciais de terceiros.

## Licenças

Este repositório ainda não declara uma licença de código própria. Isso não altera as licenças das fontes de dados e imagens incorporadas. Confira os termos de cada provedor e dataset antes de redistribuir conteúdo.
