# Evidências do estudante

Nome: Gustavo Zago de Lima  
Turma: DSM  
Data: 30/11/2026

## 1. API e CRUD

Testes HTTP executados contra `http://localhost:3000`:

- Health `GET /api/health`: HTTP 200; `status=ok`, `database=true`.
- Categoria de teste: `6b0e0dc1d99ef34b1327996d`.
- Produto inicial: `6b0e0dd943dffae9a2459808` (`Monitor Teste`).
- `POST /api/products`: HTTP 201; produto de CRUD criado com ID `6b0e0f0113ea7a47a04f672b`.
- `GET /api/products/6b0e0f0113ea7a47a04f672b`: HTTP 200.
- `PATCH /api/products/6b0e0f0113ea7a47a04f672b`: HTTP 200; preço 150, estoque 3.
- PATCH com `estoqueDelta=-999`: HTTP 400; estoque negativo recusado.
- `DELETE /api/products/6b0e0f0113ea7a47a04f672b`: HTTP 200; produto desativado, preservado com `ativo=false`.
- GET de ID malformado (`/api/products/123`): HTTP 400.
- Capturas do Thunder Client: pendentes.

## 2. Filtros e paginação

Os seguintes GETs retornaram HTTP 200 e encontraram `Monitor Teste`:

- `/api/products?ativo=true`
- `/api/products?estoqueMax=10`
- `/api/products?precoMin=100&precoMax=1000`
- `/api/products?termo=monitor`
- `/api/products?ativo=true&precoMin=800`
- `/api/products?ativo=false&precoMin=800&modo=ou`
- `/api/products?somenteComDescricao=true`

`/api/products?ativo=talvez` retornou HTTP 400.  
`/api/products?page=1&limit=5` retornou HTTP 200.  
`/api/products?page=1&limit=100` retornou HTTP 200 e aplicou `limit=50`.

## 3. Aggregation

`GET /api/reports/stock-by-category` retornou HTTP 200. Resultado observado:

| Categoria | Produtos ativos | Unidades | Valor total em estoque |
|---|---:|---:|---:|
| Categoria Teste | 1 | 10 | 8999 |

O relatório foi consultado antes de desativar o produto de CRUD.

## 4. Segurança e explain

- `MONGODB_URI` está no `.env`, ignorado pelo Git; nenhuma credencial real foi usada nos testes.
- Payloads, IDs e filtros permitidos são validados; a API não aceita operadores MongoDB arbitrários.
- O middleware de erro não devolve stack trace nem URI.
- Explain: pendente. Executar no `mongosh` ou MongoDB Compass:
  `db.products.find({ ativo: true, preco: { $gte: 100, $lte: 1000 } }).explain("executionStats")`
- Registrar `executionTimeMillis`, `totalDocsExamined`, `totalKeysExamined` e estágio/plano após executar.
- Índice do produto: `{ categoriaId: 1, ativo: 1 }`.

## 5. Backup e restauração

Backup e restauração: pendentes; ainda não executados.

```powershell
mongodump --uri="mongodb://127.0.0.1:27017/avaliacao_nosql_dsm" --out=".\backup"
mongorestore --uri="mongodb://127.0.0.1:27017/avaliacao_nosql_dsm_restore" --nsFrom="avaliacao_nosql_dsm.*" --nsTo="avaliacao_nosql_dsm_restore.*" .\backup\avaliacao_nosql_dsm
```

Após executar em banco de teste, confirmar as coleções e registrar as contagens no banco restaurado.
