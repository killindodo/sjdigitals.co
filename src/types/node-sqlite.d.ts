declare module "node:sqlite" {
  export type SqliteParam = string | number | bigint | Uint8Array | null;

  export interface StatementSync {
    get(...params: SqliteParam[]): Record<string, unknown> | undefined;
    all(...params: SqliteParam[]): Record<string, unknown>[];
    run(...params: SqliteParam[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  }

  export class DatabaseSync {
    constructor(location: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}
