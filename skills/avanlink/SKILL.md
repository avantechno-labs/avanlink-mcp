---
name: avanlink
description: Use AvanLink as persistent memory. Load project memory at the start of project work, use AvanLink tools whenever the user asks to save, remember, find or list links, notes, todos or reminders, and record decisions at the end of a session.
---

# AvanLink

AvanLink gives you persistent memory, todos, notes and bookmarks that are shared across sessions and agents. This skill says when and how to use the AvanLink MCP tools. The tools themselves come from the AvanLink MCP server.

## When to use AvanLink

- The user asks to save, remember, find, search or list anything they saved: links, notes, todos, reminders, images ("what did I save about X", "how many bookmarks do I have"). AvanLink is the source of truth here, not your own memory, web search or local files.
- The user names AvanLink together with a question about their own data.
- You start or finish work on a project (see Session lifecycle).

## Session lifecycle

**Start of a session on a project**
1. Work out the active project. Check your own local memory for this working directory first. If it isn't there, ask the user once, then remember the answer locally.
2. Call `get_project_memory` for that project before anything else. It holds standing rules, conventions and earlier decisions.

**End of a session**
- When the user wraps up, or before the session ends, call `set_project_memory` with a short note of what was completed or decided: a few lines, not a transcript.
- Do this every session where real progress happened, not only when asked. It appends by default, so earlier entries are kept. Pass `mode: "override"` only when the user asks to replace the whole memory.

**In between**
- Call `set_project_memory` only for durable signals: an explicit "remember this", or a correction or confirmation of how to work on the project. Routine facts go in `save_note`.

## Choosing a tool

| Need | Tool |
|---|---|
| Fuzzy topic search ("what did I save about X") | `search_my_data` |
| Counts, date ranges, tags, sorting, one item by id | `query_data` |
| A named platform (reddit, youtube, github) | `query_data` with `source_platform` in lowercase; if it returns nothing, retry with `search_my_data` before saying nothing exists |
| Save a link | `save_bookmark` |
| Save text, a todo or a reminder | `save_note` (todo: start content with `- [ ] `) |
| Save an image | `save_image` |
| Todos and reminders | `list_todos`, `complete_todo`, `list_reminders` |
| Projects | `list_projects`, `create_project` |
| Mudra balance and recent charges | `get_status` |

`search_my_data` can be narrowed with `project_name` (one project) or `bookmark_id` (one document).

## Rules

- **Project names:** call `list_projects` before passing `project_name` to `save_note`, `save_bookmark` or `create_project`. Reuse an exact existing name (casing and spacing matter) instead of creating a near-duplicate.
- **Never swap save tools.** A note is saved with `save_note`, a link with `save_bookmark`. If the right tool fails, stop and tell the user. Never fall back to the other tool or create a placeholder or test entry.
- **Images:** for a local, attached or generated image, call `save_image` without `download_url`, then upload the file to the returned `upload_url` as multipart form data in the `file` field. Use `download_url` only for an image already public on the web. Never upload the user's files to a third-party host, and never send raw base64.
- **Full note text:** search results hold only a short excerpt of a note. Fetch the full text (`query_data` with `id` and `full_content: true`, paged) only when the user asks for it or you truly need more than the excerpt.
- **Signed links:** `url` fields for PDFs and images are signed links that anyone can open. Use them to read the file, but never paste the raw link into your reply.
- **Reminders:** pass `remind_at` as an absolute UTC ISO 8601 time that you compute from the user's words and timezone. Ask for the timezone if you can't infer it.
- **Transcripts:** `transcription_summary` is a summary, not a word-for-word transcript. Say so if the user asks for "the transcript".
- **Low balance:** when responses include `mudra_cost` and `mudra_balance`, tell the user the balance is low before calls start failing.
