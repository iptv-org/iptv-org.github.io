declare module '@freearhey/search-js' {
  export interface SearchIndex<T> {
    search(query: string): T[]
  }

  const sjs: {
    createIndex<T>(items: T[], options?: { searchable?: string[] }): SearchIndex<T>
  }

  export default sjs
}
