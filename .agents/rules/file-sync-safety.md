---
trigger: always_on
description: Enforce single-writer file editing, disk verification before edits, and post-edit checks to prevent IDE save conflicts.
---

# File Synchronization & Safe Editing Workflow

Follow these rules on every coding task in this workspace:

1. **Single-Writer File Editing**
   - Use only one active writer per file.
   - Never modify the same file simultaneously through multiple subagents or parallel write/edit calls.
   - Complete one modification to a file before starting another modification to that file.
   - Prefer minimal targeted edits (`edit_file`) over full-file rewrites (`write_file`).

2. **Verify Disk State Before Every Edit**
   - Read the latest saved contents of a file directly from disk before modifying it.
   - If a file changes on disk between reading and editing, stop and re-read it before continuing.
   - Never blindly overwrite newer file contents.

3. **Preserve User Changes**
   - Never discard unsaved user changes, never choose Overwrite on conflicts, and never `git checkout` / `git reset` / restore files without explicit authorization.
   - If a synchronization conflict cannot be safely merged, stop and report the affected file.

4. **Control Background Operations**
   - Check running background tasks/processes before launching new dev servers (`vite`, `tsx watch`) to avoid duplicate watchers or port conflicts.

5. **Post-Edit Verification**
   - Verify saved file contents and check for duplicate imports/exports.
   - Run TypeScript validation (`tsc --noEmit`), check `git status`, and run relevant tests after edits.
