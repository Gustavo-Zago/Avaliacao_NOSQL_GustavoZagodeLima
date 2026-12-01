import { Schema, model } from 'mongoose';

// A referência para Category demonstra o relacionamento referencing.
const productSchema = new Schema(
  {
    nome: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    descricao: { type: String, trim: true, maxlength: 500 },
    preco: {
      type: Number,
      required: true,
      min: [0, 'O preco nao pode ser negativo'],
      validate: {
        validator: (value: number) => Number.isFinite(value),
        message: 'O preco deve ser um numero valido',
      },
    },
    estoque: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'O estoque nao pode ser negativo'],
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: 'O estoque deve ser um numero inteiro',
      },
    },
    ativo: { type: Boolean, default: true },
    categoriaId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true },
);

productSchema.index({ categoriaId: 1, ativo: 1 });
export const Product = model('Product', productSchema);
