import { folioDatabase, type LocalTask, type PendingMutation } from './folioDatabase';

export type CreateLocalTask = Pick<LocalTask, 'workspaceId' | 'title'> &
  Partial<Pick<LocalTask, 'pageId' | 'description' | 'status' | 'priority' | 'dueDate'>>;

function createMutation(task: LocalTask, operation: PendingMutation['operation']): PendingMutation {
  return {
    id: crypto.randomUUID(),
    entityType: 'task',
    entityId: task.id,
    operation,
    payload: task,
    createdAt: new Date().toISOString(),
    attempts: 0
  };
}

/**
 * Writes the task and its sync-queue entry in one IndexedDB transaction.
 * The UI can safely report a successful local save before the server is reachable.
 */
export async function saveTask(input: CreateLocalTask & { id?: string }): Promise<LocalTask> {
  const now = new Date().toISOString();
  const existing = input.id ? await folioDatabase.tasks.get(input.id) : undefined;

  const task: LocalTask = {
    id: existing?.id ?? input.id ?? crypto.randomUUID(),
    workspaceId: input.workspaceId,
    pageId: input.pageId ?? existing?.pageId,
    title: input.title.trim(),
    description: input.description ?? existing?.description,
    status: input.status ?? existing?.status ?? 'todo',
    priority: input.priority ?? existing?.priority ?? 'medium',
    dueDate: input.dueDate ?? existing?.dueDate,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    version: existing?.version ?? 0,
    syncStatus: existing ? 'updated-offline' : 'created-offline'
  };

  if (!task.title) throw new Error('A task title is required.');

  await folioDatabase.transaction('rw', folioDatabase.tasks, folioDatabase.outbox, async () => {
    await folioDatabase.tasks.put(task);
    await folioDatabase.outbox.add(createMutation(task, 'upsert'));
  });

  return task;
}

export async function getTasks(workspaceId: string): Promise<LocalTask[]> {
  return folioDatabase.tasks
    .where('workspaceId')
    .equals(workspaceId)
    .and(task => task.syncStatus !== 'deleted-offline')
    .reverse()
    .sortBy('updatedAt');
}

export async function deleteTask(taskId: string): Promise<void> {
  await folioDatabase.transaction('rw', folioDatabase.tasks, folioDatabase.outbox, async () => {
    const task = await folioDatabase.tasks.get(taskId);
    if (!task) return;

    const deleted: LocalTask = {
      ...task,
      updatedAt: new Date().toISOString(),
      syncStatus: 'deleted-offline'
    };

    await folioDatabase.tasks.put(deleted);
    await folioDatabase.outbox.add(createMutation(deleted, 'delete'));
  });
}
