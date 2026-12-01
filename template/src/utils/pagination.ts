import { HttpError } from './http-error';

export function parsePagination(page?: unknown, limit?: unknown) {
  const parsePositiveInteger = (value: unknown, defaultValue: number, name: string) => {
    if (value === undefined || value === '') return defaultValue;
    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new HttpError(400, `${name} deve ser um numero inteiro positivo.`);
    }
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new HttpError(400, `${name} deve ser um numero inteiro positivo.`);
    }
    return parsed;
  };

  const parsedPage = parsePositiveInteger(page, 1, 'page');
  const parsedLimit = parsePositiveInteger(limit, 10, 'limit');
  const cappedLimit = Math.min(parsedLimit, 50);

  return {
    page: parsedPage,
    limit: cappedLimit,
    skip: (parsedPage - 1) * cappedLimit,
  };
}
