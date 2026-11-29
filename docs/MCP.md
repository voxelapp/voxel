# MCP server

The sync Worker (`server/cloudflare`) also serves a Model Context Protocol endpoint at `/mcp` (streamable HTTP, JSON responses). It lets an AI assistant work with your notes, tasks, calendar, goals, focus log and files.

## Tokens

Create tokens in the app: Sync settings, AI agents, Manage agents. A token has a scope:

| Scope | Can |
| --- | --- |
| Read | search, list, get |
| Read and write | create and edit, never delete |
| Read, write, delete | also delete (soft: trash, restorable for 30 days) |

Tokens are separate from your sync token. Revoke or rotate one at any time; a rotated token replaces the old one at once. A token is shown once when created.

Every write is logged with its before and after state. The Activity list in the same dialog can undo any change.

## Connect a client

```json
{ "mcpServers": { "voxel": { "type": "http", "url": "https://YOUR-WORKER/mcp", "headers": { "Authorization": "Bearer TOKEN" } } } }
```

## Tools

`voxel_list_spaces`, `voxel_search`, `voxel_list_tasks`, `voxel_get_item`, `voxel_create_note`, `voxel_create_task`, `voxel_update_item`, `voxel_delete_item`, `voxel_restore_item`, `voxel_list_trash`, `voxel_list_events`, `voxel_create_event`, `voxel_update_event`, `voxel_delete_event`, `voxel_goals_progress`, `voxel_log_focus`, `voxel_list_files`, `voxel_create_folder`, `voxel_move_file`, `voxel_delete_file`.

MCP needs server-readable data, so it works only when sync runs without an encryption passphrase.

## Tested with a real client
The Worker was driven by the official MCP TypeScript SDK client (streamable HTTP) against a local copy of the Worker on SQLite. It listed all 20 tools, searched, created a note, updated a task, trashed and restored an item, and read the trash. A read-only token was refused on a write with a clear message, and the owner activity log recorded the 4 writes. Not yet tested: a desktop client such as Claude Desktop or Cursor, and the live Cloudflare deployment. Not available yet: reading file contents, and an annotation tool.
