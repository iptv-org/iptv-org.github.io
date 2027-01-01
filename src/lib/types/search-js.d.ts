declare module '@freearhey/search-js' {
  export interface SearchIndex<T> {
    search(query: string): T[]
  }

  export function createIndex<T>(
    items: T[],
    options?: { searchable?: string[] }
  ): SearchIndex<T>
}
