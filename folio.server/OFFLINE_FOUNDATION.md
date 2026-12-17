# Folio offline foundation

This branch introduces the first local-first persistence layer.

## Included

- Dexie-backed IndexedDB database with versioned schema.
- Local tables for workspaces, pages, blocks, tasks, and pending mutations.
- Task repository operations that commit the local task and its outbox mutation in a single IndexedDB transaction.
- Explicit local sync states and version metadata.

## Current boundary

This is the persistence foundation, not the complete sync engine. It does not yet upload mutations, resolve conflicts, register a service worker, or replace the current demo editor state. Those steps require API contracts and integration tests before they should be advertised as complete.

## Install

From `folio.server`:

```powershell
pnpm install
pnpm dev
```

Dexie is the only new runtime dependency in this foundation commit.
