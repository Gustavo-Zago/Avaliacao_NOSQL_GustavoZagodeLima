import mongoose, { FilterQuery } from 'mongoose';
import { Product } from '../models/product.model';
import { Category } from '../models/category.model';
import { HttpError } from '../utils/http-error';
import { buildProductFilter as createProductFilter } from '../utils/query-builders';
import { parsePagination } from '../utils/pagination';

export async function createProduct(data: Record<string, unknown>) {
  const required = ['nome', 'preco', 'estoque', 'categoriaId'];
  for (const field of required) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      throw new HttpError(400, `O campo ${field} e obrigatorio.`);
    }
  }
  if (!mongoose.isValidObjectId(data.categoriaId)) {
    throw new HttpError(400, 'categoriaId deve ser um ObjectId valido.');
  }
  const category = await Category.findById(data.categoriaId);
  if (!category) {
    throw new HttpError(404, 'Categoria nao encontrada.');
  }
  try {
    return await Product.create({
      nome: data.nome,
      descricao: data.descricao,
      preco: data.preco,
      estoque: data.estoque,
      ativo: data.ativo,
      categoriaId: data.categoriaId,
      tags: data.tags,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      throw new HttpError(400, 'Dados invalidos: ' + Object.values(error.errors).map((item) => item.message).join('; '));
    }
    throw error;
  }
}
export async function getProductById(id: string) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, 'ID de produto invalido.');
  }
  const product = await Product.findById(id);
  if (!product) {
    throw new HttpError(404, 'Produto nao encontrado.');
  }
  return product;
}

export function buildProductFilter(query: Record<string, unknown>): FilterQuery<unknown> {
  return createProductFilter(query);
}

export async function updateProduct(id: string, data: Record<string, unknown>) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, 'ID de produto invalido.');
  }
  const product = await Product.findById(id);
  if (!product) {
    throw new HttpError(404, 'Produto nao encontrado.');
  }

  const allowed = ['nome', 'descricao', 'preco', 'estoque', 'ativo', 'categoriaId', 'tags'] as const;
  const setData: Record<string, unknown> = {};
  for (const field of allowed) {
    if (data[field] !== undefined) setData[field] = data[field];
  }
  if (setData.categoriaId !== undefined) {
    if (!mongoose.isValidObjectId(setData.categoriaId)) {
      throw new HttpError(400, 'categoriaId deve ser um ObjectId valido.');
    }
    if (!(await Category.findById(setData.categoriaId))) {
      throw new HttpError(404, 'Categoria nao encontrada.');
    }
  }

  const update: Record<string, Record<string, unknown>> = {};
  if (Object.keys(setData).length > 0) update.$set = setData;

  if (data.estoqueDelta !== undefined) {
    if (typeof data.estoqueDelta !== 'number' || !Number.isInteger(data.estoqueDelta)) {
      throw new HttpError(400, 'estoqueDelta deve ser um numero inteiro.');
    }
    if (setData.estoque !== undefined) {
      throw new HttpError(400, 'Nao informe estoque e estoqueDelta na mesma requisicao.');
    }
    const newStock = product.estoque + data.estoqueDelta;
    if (newStock < 0) {
      throw new HttpError(400, 'O estoque nao pode ficar negativo.');
    }
    update.$inc = { estoque: data.estoqueDelta };
  }

  if (setData.estoque !== undefined) {
    const estoque = setData.estoque;
    if (typeof estoque !== 'number' || !Number.isInteger(estoque) || estoque < 0) {
      throw new HttpError(400, 'estoque deve ser um numero inteiro nao negativo.');
    }
  }
  if (Object.keys(update).length === 0) {
    throw new HttpError(400, 'Informe ao menos um campo permitido para atualizar.');
  }
  try {
    return await Product.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      throw new HttpError(400, 'Dados invalidos: ' + Object.values(error.errors).map((item) => item.message).join('; '));
    }
    throw error;
  }
}
export async function deleteProduct(id: string) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, 'ID de produto invalido.');
  }
  const product = await Product.findByIdAndUpdate(id, { $set: { ativo: false } }, { new: true });
  if (!product) {
    throw new HttpError(404, 'Produto nao encontrado.');
  }
  return product;
}

export async function listProducts(query: Record<string, unknown>) {
  const filter = buildProductFilter(query);
  const pagination = parsePagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: 1, _id: 1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Product.countDocuments(filter),
  ]);
  return {
    items,
    page: pagination.page,
    limit: pagination.limit,
    total,
    totalPages: Math.ceil(total / pagination.limit),
  };
}

export async function stockByCategory() {
  return Product.aggregate([
    { $match: { ativo: true } },
    {
      $project: {
        categoriaId: 1,
        estoque: 1,
        valorEstoque: { $multiply: ['$preco', '$estoque'] },
      },
    },
    {
      $group: {
        _id: '$categoriaId',
        quantidadeProdutos: { $sum: 1 },
        unidadesEstoque: { $sum: '$estoque' },
        valorTotalEstoque: { $sum: '$valorEstoque' },
      },
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'categoria',
      },
    },
    { $unwind: '$categoria' },
    {
      $project: {
        _id: 0,
        categoriaId: '$_id',
        nomeCategoria: '$categoria.nome',
        quantidadeProdutos: 1,
        unidadesEstoque: 1,
        valorTotalEstoque: { $round: ['$valorTotalEstoque', 2] },
      },
    },
    { $sort: { nomeCategoria: 1 } },
  ]);
}
