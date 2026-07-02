interface PutItemParams {
  pk: string;
  sk: string;
  [key: string]: any;
}

interface QueryParams {
  pk: string;
  skPrefix?: string;
  indexName?: string;
  gsi1pk?: string;
  gsi1skPrefix?: string;
  limit?: number;
  scanForward?: boolean;
}

class Database {
  private store: Map<string, any> = new Map();

  private getKey(pk: string, sk: string): string {
    return `${pk}::${sk}`;
  }

  async putItem(item: PutItemParams): Promise<any> {
    const key = this.getKey(item.pk, item.sk);
    this.store.set(key, { ...item });
    return item;
  }

  async getItem(pk: string, sk: string): Promise<any> {
    const key = this.getKey(pk, sk);
    return this.store.get(key) || null;
  }

  async updateItem(pk: string, sk: string, updates: Record<string, any>): Promise<any> {
    const key = this.getKey(pk, sk);
    const existing = this.store.get(key);
    if (!existing) return null;

    const updated = { ...existing, ...updates };
    this.store.set(key, updated);
    return updated;
  }

  async deleteItem(pk: string, sk: string): Promise<any> {
    const key = this.getKey(pk, sk);
    const item = this.store.get(key);
    this.store.delete(key);
    return item;
  }

  async query(params: QueryParams): Promise<any[]> {
    const results: any[] = [];

    if (params.pk) {
      for (const [key, value] of this.store.entries()) {
        if (key.startsWith(`${params.pk}::`)) {
          const sk = key.split('::')[1];
          if (!params.skPrefix || sk.startsWith(params.skPrefix)) {
            results.push(value);
          }
        }
      }
    } else if (params.gsi1pk) {
      for (const [key, value] of this.store.entries()) {
        if (value.gsi1pk === params.gsi1pk) {
          if (!params.gsi1skPrefix || (value.gsi1sk && value.gsi1sk.startsWith(params.gsi1skPrefix))) {
            results.push(value);
          }
        }
      }
    }

    return results;
  }

  async scan(filterExpression?: string, expressionAttributeValues?: Record<string, any>, expressionAttributeNames?: Record<string, string>): Promise<any[]> {
    const results: any[] = [];
    const filterField = filterExpression?.split(' ')[0]?.trim() || '';
    const filterValue = expressionAttributeValues?.[Object.keys(expressionAttributeValues || {})[0]];

    for (const [key, value] of this.store.entries()) {
      if (filterField && value[filterField] !== filterValue) {
        continue;
      }
      results.push(value);
    }

    return results;
  }

  clear(): void {
    this.store.clear();
  }
}

export const db = new Database();
export const TABLE_NAME = 'mentormesh-dev';
