# CET NovaSP — Companhia de Engenharia de Tráfego

Sistema operacional da CET para o servidor FiveM GTA RP **NovaSP**: login e cadastro de agentes, talão eletrônico de multas, upload de provas, ficha do infrator, histórico por agente, relatório da diretoria e integração com Discord via webhook.

## Estrutura

- `frontend/` — React 19 + Tailwind (telas de acesso e painel do agente)
- `backend/` — FastAPI + MongoDB (`server.py` com toda a API sob `/api`, `storage.py` para as provas)
- `frontend/public/brasao-cet-novasp.png` — brasão oficial em PNG transparente

## Configuração

`backend/.env`:

```
MONGO_URL=mongodb://localhost:27017
DB_NAME=cet_novasp
CORS_ORIGINS=*
JWT_SECRET=<uma chave longa e aleatória>
DISCORD_WEBHOOK_URL=<opcional — URL do webhook do canal>
```

`frontend/.env`:

```
REACT_APP_BACKEND_URL=http://localhost:8001
```

## Rodando localmente

```
cd backend && pip install -r requirements.txt && uvicorn server:app --host 0.0.0.0 --port 8001
cd frontend && yarn install && yarn start
```

O primeiro agente cadastrado vira automaticamente **Diretor Operacional** (administrador).

## Observação sobre as provas

O upload de fotos e clipes usa o armazenamento gerenciado da Emergent (`EMERGENT_STORAGE_KEY`). Fora da Emergent, troque `backend/storage.py` por outro serviço de arquivos (por exemplo S3).

---

Site fictício para roleplay. Sem vínculo com órgãos governamentais reais.
