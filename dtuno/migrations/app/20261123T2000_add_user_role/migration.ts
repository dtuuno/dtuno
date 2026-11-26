#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/236f1511ee05deac0d52f5fb302bc66d60616c2084cdae2db96a1d5864d17b8b/contract';
import startContract from '../../snapshots/236f1511ee05deac0d52f5fb302bc66d60616c2084cdae2db96a1d5864d17b8b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/80ca52c921201c1853437209ee4f6fde04a100ec88b16300526204a6bae504b6/contract';
import endContract from '../../snapshots/80ca52c921201c1853437209ee4f6fde04a100ec88b16300526204a6bae504b6/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('role', 'text', {
          notNull: true,
          default: lit('USER'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
