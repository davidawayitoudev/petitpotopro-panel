export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginationQuery {
  page: number;
  limit: number;
  search?: string;
  organizationId?: string;
  tournoiId?: string;
  status?: string;
  type?: string;
  duration?: string;
  startDate?: string;
  endDate?: string;
  period?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface OrganizationRanking {
  organizationId: string;
  organizationName: string;
  tickets: number;
  coupons: number;
  tournoiCoupons: number;
  total: number;
  rank: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const findCollection = <T,>(response: unknown): T[] | undefined => {
  let current = response;
  for (let depth = 0; depth < 5; depth += 1) {
    if (Array.isArray(current)) return current as T[];
    if (!isRecord(current)) return undefined;
    if (Array.isArray(current.data)) return current.data as T[];
    if (Array.isArray(current.items)) return current.items as T[];
    if (Array.isArray(current.results)) return current.results as T[];
    current = current.data;
  }
  return undefined;
};

const hasPageMetadata = (response: unknown): boolean => {
  let current = response;
  for (let depth = 0; depth < 5 && isRecord(current); depth += 1) {
    const metadataCandidates = [
      current,
      isRecord(current.pagination) ? current.pagination : undefined,
      isRecord(current.meta) ? current.meta : undefined,
    ];
    if (metadataCandidates.some((candidate) =>
      candidate !== undefined
      && readInteger(candidate, [
        'total', 'totalItems', 'totalCount', 'itemCount',
        'page', 'currentPage', 'limit', 'itemsPerPage', 'perPage', 'pageSize',
        'totalPages', 'pageCount',
      ]) !== undefined,
    )) return true;
    current = current.data;
  }
  return false;
};

const readInteger = (record: Record<string, unknown>, keys: string[]): number | undefined => {
  for (const key of keys) {
    const value = record[key];
    const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
    if (Number.isInteger(number)) return number;
  }
  return undefined;
};

export const fetchAllPaginatedItems = async <T, U>(
  fetchPage: (query: PaginationQuery) => Promise<unknown>,
  mapItem: (item: T) => U,
  baseQuery: Partial<PaginationQuery> = {},
): Promise<U[]> => {
  const pageSize = 100;
  const firstResponse = await fetchPage({ ...baseQuery, page: 1, limit: pageSize });
  if (!hasPageMetadata(firstResponse)) {
    const items = findCollection<T>(firstResponse);
    if (!items) throw new Error('La réponse de l’API ne contient pas de liste exploitable.');
    return items.map(mapItem);
  }

  const firstPage = mapPaginatedResponse<T, U>(firstResponse, mapItem);
  const allItems = [...firstPage.data];
  for (let page = firstPage.page + 1; page <= firstPage.totalPages; page += 1) {
    const response = await fetchPage({ ...baseQuery, page, limit: firstPage.limit });
    const result = mapPaginatedResponse<T, U>(response, mapItem);
    if (result.page !== page || result.data.length === 0) {
      throw new Error('L’API n’a pas renvoyé la page demandée.');
    }
    allItems.push(...result.data);
  }
  return allItems;
};

export const mapPaginatedResponse = <T, U>(
  response: unknown,
  mapItem: (item: T) => U,
): PaginatedResponse<U> => {
  const envelopes: Record<string, unknown>[] = [];
  let current: unknown = response;

  for (let depth = 0; depth < 5 && isRecord(current); depth += 1) {
    envelopes.push(current);
    if (isRecord(current.data)) {
      current = current.data;
    } else {
      break;
    }
  }

  const dataEnvelope = [...envelopes].reverse().find((envelope) =>
    Array.isArray(envelope.data) || Array.isArray(envelope.items) || Array.isArray(envelope.results),
  );
  const items = dataEnvelope
    ? (Array.isArray(dataEnvelope.data)
        ? dataEnvelope.data
        : Array.isArray(dataEnvelope.items)
          ? dataEnvelope.items
          : dataEnvelope.results) as T[]
    : undefined;

  const metadata = [...envelopes].reverse().flatMap((envelope) => [
    isRecord(envelope.pagination) ? envelope.pagination : undefined,
    isRecord(envelope.meta) ? envelope.meta : undefined,
    envelope,
  ]).filter((value): value is Record<string, unknown> => value !== undefined);

  const readMetadata = (keys: string[]): number | undefined => {
    for (const candidate of metadata) {
      const value = readInteger(candidate, keys);
      if (value !== undefined) return value;
    }
    return undefined;
  };

  const total = readMetadata(['total', 'totalItems', 'totalCount', 'itemCount']);
  const page = readMetadata(['page', 'currentPage']) ?? 1;
  const limit = readMetadata(['limit', 'itemsPerPage', 'perPage', 'pageSize']);
  const totalPages = readMetadata(['totalPages', 'pageCount'])
    ?? (total !== undefined && limit ? Math.ceil(total / limit) : undefined);

  if (!items
    || total === undefined
    || total < 0
    || !limit
    || limit < 1
    || page < 1
    || totalPages === undefined
    || totalPages < 0) {
    throw new Error('La réponse paginée de l’API est invalide ou ne contient pas ses métadonnées.');
  }

  return {
    data: items.map(mapItem),
    total,
    page,
    limit,
    totalPages,
  };
};
