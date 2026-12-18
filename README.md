# History Atlas — MVP estendido

Monorepo executável com:
- **Backend NestJS** (auth JWT, versionamento, BullMQ, PostGIS, editorial)
- **Frontend React** (timeline 3D com R3F, mapa MapLibre com fronteiras do PostGIS)
- **Ingestão** de LoC (sem chave), Wikidata (SPARQL, sem chave), Europeana (precisa chave)
- **Fronteiras históricas** via `historical-basemaps` (CC-BY-SA)

## Subir

```bash
cp backend/.env.example backend/.env
docker compose up --build