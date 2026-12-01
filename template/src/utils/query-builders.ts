import { FilterQuery } from 'mongoose';
import { HttpError } from './http-error';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function buildProductFilter(query: Record<string, unknown>): FilterQuery<unknown> {
  const conditions: FilterQuery<unknown>[] = [];

  if (query.ativo !== undefined) {
    if (query.ativo !== 'true' && query.ativo !== 'false') {
      throw new HttpError(400, 'ativo deve ser true ou false.');
    }
    conditions.push({ ativo: query.ativo === 'true' });
  }

  if (query.estoqueMax !== undefined) {
    const estoqueMax = Number(query.estoqueMax);
    if (!Number.isInteger(estoqueMax) || estoqueMax < 0) {
      throw new HttpError(400, 'estoqueMax deve ser um numero inteiro nao negativo.');
    }
    conditions.push({ estoque: { $lte: estoqueMax } });
  }

  const parsePrice = (value: unknown, name: string) => {
    if (value === undefined) return undefined;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new HttpError(400, `${name} deve ser um numero nao negativo.`);
    }
    return parsed;
  };

  const precoMin = parsePrice(query.precoMin, 'precoMin');
  const precoMax = parsePrice(query.precoMax, 'precoMax');
  if (precoMin !== undefined && precoMax !== undefined && precoMin > precoMax) {
    throw new HttpError(400, 'precoMin nao pode ser maior que precoMax.');
  }
  if (precoMin !== undefined || precoMax !== undefined) {
    const range: Record<string, number> = {};
    if (precoMin !== undefined) range.$gte = precoMin;
    if (precoMax !== undefined) range.$lte = precoMax;
    conditions.push({ preco: range });
  }

  if (query.termo !== undefined) {
    if (typeof query.termo !== 'string' || query.termo.length === 0 || query.termo.length > 50) {
      throw new HttpError(400, 'termo deve ter entre 1 e 50 caracteres.');
    }
    conditions.push({ nome: { $regex: escapeRegex(query.termo), $options: 'i' } });
  }

  if (query.somenteComDescricao !== undefined) {
    if (query.somenteComDescricao !== 'true' && query.somenteComDescricao !== 'false') {
      throw new HttpError(400, 'somenteComDescricao deve ser true ou false.');
    }
    conditions.push({ descricao: { $exists: query.somenteComDescricao === 'true' } });
  }

  if (conditions.length === 0) return {};
  if (query.modo === 'ou') return { $or: conditions };
  if (query.modo !== undefined && query.modo !== 'e') {
    throw new HttpError(400, 'modo deve ser e ou ou.');
  }
  return conditions.length === 1 ? conditions[0] : { $and: conditions };
}
