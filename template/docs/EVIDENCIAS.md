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
- GET de ID válido inexistente (`/api/products/507f1f77bcf86cd799439011`): HTTP 404.
- Capturas das requisições e respostas do Thunder Client: feitas pelo estudante para anexar à entrega.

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
- Explain executado com `executionStats` para `{ ativo: true, preco: { $gte: 100, $lte: 1000 } }`:
  `executionTimeMillis=1`, `totalDocsExamined=2`, `totalKeysExamined=0`, plano `COLLSCAN`.
- O MongoDB examinou os dois documentos e não usou índice. O índice `{ categoriaId: 1, ativo: 1 }` começa por `categoriaId`, ausente neste filtro; a consulta examinou somente dois documentos neste conjunto pequeno.
- Índice do produto: `{ categoriaId: 1, ativo: 1 }`.

## 5. Backup e restauração

Aprovado

```powershell
node scripts/backup-restore-test.cjs
```

O script restaurou em `avaliacao_nosql_dsm_restore` e confirmou as contagens: `categories=1`, `products=2`, iguais às do banco de origem. Ele também preserva os índices e cancela a restauração se o banco de destino já contiver coleções.
