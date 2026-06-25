# ServiceDesk Lite

![ServiceDesk Lite](assets/service-desk-lite.png)

## Português (PT-PT)

Mini aplicação de helpdesk para gerir tickets de suporte com **frontend em HTML/CSS/JavaScript** e **API em Node.js**.

Este projeto foi criado para demonstrar competências importantes para uma posição de **Junior Developer**: criação de API REST, operações CRUD, validação de dados, integração entre frontend e backend, persistência em JSON e interface responsiva.

## English

Mini helpdesk application for managing support tickets with an **HTML/CSS/JavaScript frontend** and a **Node.js API**.

This project was created to demonstrate important **Junior Developer** skills: REST API creation, CRUD operations, data validation, frontend/backend integration, JSON persistence, and responsive interface.

## Funcionalidades / Features

- Criar, editar, resolver e apagar tickets / Create, edit, resolve, and delete tickets
- API REST com endpoints para tickets e métricas / REST API with ticket and metrics endpoints
- Validação de campos obrigatórios / Required field validation
- Filtros por estado, prioridade, equipa e pesquisa / Filters by status, priority, team, and search
- Métricas automáticas / Automatic metrics
- Dados persistidos em ficheiro JSON / Data persisted in a JSON file
- Interface responsiva / Responsive interface

## Endpoints

```txt
GET    /api/tickets
GET    /api/tickets/:id
POST   /api/tickets
PATCH  /api/tickets/:id
DELETE /api/tickets/:id
GET    /api/metrics
```

## Tecnologias / Technologies

- Node.js
- JavaScript
- HTML
- CSS
- REST API
- JSON

## Como executar / How to Run

```bash
npm start
```

Depois abre / Then open:

```txt
http://localhost:4210
```

## Porque este projeto é relevante / Why This Project Matters

PT: Mostra a capacidade de construir uma aplicação completa, mesmo simples, com separação entre interface, API, validação e persistência de dados.

EN: Shows the ability to build a complete application, even if simple, with separation between interface, API, validation, and data persistence.
