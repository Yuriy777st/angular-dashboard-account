/** One page of a paginated collection; `total` is the size of the whole filtered collection. */
export interface Page<T> {
  items: T[];
  total: number;
}

export type SortOrder = 'asc' | 'desc';
