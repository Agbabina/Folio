import Dexie, { type EntityTable } from 'dexie';

export type LocalSyncStatus =
  | 'synced'
  | 'created-offline'
  | 'updated-offline'
  | 'deleted-offline'
  | 'conflict';

export interface LocalRecord {
  id: string;
  workspaceId: string;
  updatedAt: string;
  version: number;
  syncStatus: LocalSyncStatus;
  data: Record<string, unknown>;
}

export interface LocalTask {
  id: string;
  workspaceId: string;
  pageId?: string;
  title: string;
  description?: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  syncStatus: LocalSyncStatus;
}

export interface PendingMutation {
  id: string;
  entityType: 'workspace' | 'page' | 'block' | 'task';
  entityId: string;
  operation: 'upsert' | 'delete';
  payload: unknown;
  createdAt: string;
  attempts: number;
}

class FolioDatabase extends Dexie {
  workspaces!: EntityTable<LocalRecord, 'id'>;
  pages!: EntityTable<LocalRecord, 'id'>;
  blocks!: EntityTable<LocalRecord, 'id'>;
  tasks!: EntityTable<LocalTask, 'id'>;
  outbox!: EntityTable<PendingMutation, 'id'>;

  constructor() {
    super('folio-local');

    this.version(1).stores({
      workspaces: 'id, workspaceId, updatedAt, syncStatus',
      pages: 'id, workspaceId, updatedAt, syncStatus',
      blocks: 'id, workspaceId, updatedAt, syncStatus',
      tasks: 'id, workspaceId, pageId, status, priority, dueDate, updatedAt, syncStatus',
      outbox: 'id, entityType, entityId, createdAt'
    });
  }
}

export const folioDatabase = new FolioDatabase();
