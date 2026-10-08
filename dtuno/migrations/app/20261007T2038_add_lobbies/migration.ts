#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/ae432858287aaeb59f9af10cb129db5cc9f2ba9414504475930487edbe8a8d69/contract';
import startContract from '../../snapshots/ae432858287aaeb59f9af10cb129db5cc9f2ba9414504475930487edbe8a8d69/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/dc73e1860d776cb62f8767b1e65a9b2f0399e25acfd9da6a8d37b5be74445ad1/contract';
import endContract from '../../snapshots/dc73e1860d776cb62f8767b1e65a9b2f0399e25acfd9da6a8d37b5be74445ad1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'lobby',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'lobbyMember',
        columns: [
          col('joinedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('lobbyId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['lobbyId', 'userId'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'lobbyMember',
        constraint: 'lobbyMember_userId_key',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lobby',
        index: 'lobby_ownerId_idx_e2d0c1ef',
        columns: ['ownerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lobbyMember',
        index: 'lobbyMember_lobbyId_idx_603b63ab',
        columns: ['lobbyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lobby',
        foreignKey: {
          name: 'lobby_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lobbyMember',
        foreignKey: {
          name: 'lobbyMember_lobbyId_fkey',
          columns: ['lobbyId'],
          references: { schema: 'public', table: 'lobby', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lobbyMember',
        foreignKey: {
          name: 'lobbyMember_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
