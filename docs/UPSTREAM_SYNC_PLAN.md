# Incremental Upstream VS Code Sync Plan

This document outlines the plan and approach for updating Void to the latest stable upstream VS Code version. The update will be done **incrementally** to manage risk and make conflict resolution tractable.

---

## Current State

| Item | Value |
|------|-------|
| **Void version** | 1.99.3 |
| **Distro hash** | `21c8d8ea1e46d97c5639a7cabda6c0e063cc8dd5` |
| **Upstream VS Code (target)** | 1.109.x (latest stable) |
| **Version gap** | ~10 major versions |
| **Void-specific code** | `src/vs/workbench/contrib/void/` |

---

## Strategy Overview

1. **Merge, don't rebase** — Preserve Void's commit history and avoid rewriting. Merges are easier to abort and retry.
2. **Incremental steps** — Sync 2–3 VS Code versions per step to limit conflicts per iteration.
3. **Checkpoint each step** — Build and test after each merge before proceeding.
4. **Prefer stable tags** — Use `.0` or `.2` release tags (e.g., `1.102.3`) for cleaner sync points.

---

## Prerequisites

### 1. Add Upstream Remote

```bash
git remote add upstream https://github.com/microsoft/vscode.git
git fetch upstream --tags
```

### 2. Identify Base Version

Void's `package.json` reports version `1.99.3`. The exact upstream base is unclear; it may align with VS Code 1.99.x or an earlier release. The first merge will clarify this.

### 3. Build Verification

Before starting, ensure the current tree builds and runs:

```bash
npm run buildreact
npm run compile
./scripts/code.sh
```

**Current build status:** After the Phase 1 merge, the compile has TypeScript errors. See **[docs/BUILD_STATUS.md](BUILD_STATUS.md)** for how to run the build (Node 22, 8GB heap) and **[docs/UPGRADE_PHASE_2_COMPILE_FIXES.md](UPGRADE_PHASE_2_COMPILE_FIXES.md)** for the fix plan.

---

## Incremental Sync Phases

### Phase 1: 1.99 → 1.102 (Warm-up)

**Target tag:** `1.102.3`

**Rationale:** Small jump to validate the process and see typical conflict patterns.

**Steps:**
1. Create branch: `git checkout -b sync/phase-1-1.102`
2. Merge: `git merge upstream/1.102.3 -m "Merge upstream 1.102.3 (Phase 1)"`
3. Resolve conflicts (see Conflict Resolution below)
4. Run `npm install` (dependencies may change)
5. Run `npm run buildreact && npm run compile`
6. Manual smoke test: `./scripts/code.sh`
7. If successful: commit, tag as `void-1.102-sync`, merge to `hhdev`

---

### Phase 2: 1.102 → 1.105

**Target tag:** `1.105.1`

**Steps:** Same as Phase 1, but merge from `1.102.3` base to `1.105.1`.

---

### Phase 3: 1.105 → 1.108

**Target tag:** `1.108.2`

**Steps:** Same pattern. Expect possible Electron and Node version bumps.

---

### Phase 4: 1.108 → 1.109 (Latest Stable)

**Target tag:** `1.109.4` (or latest stable)

**Steps:** Final merge to reach current upstream.

---

## Conflict Resolution Guidelines

### 1. Void-Specific Files

**Location:** `src/vs/workbench/contrib/void/`

- **Strategy:** Prefer Void's version. Upstream rarely touches this directory.
- If upstream modified a file Void extends, keep Void logic and integrate any API changes from upstream.

### 2. Product/Branding

- `product.json` — Keep Void branding, merge new keys from upstream.
- Icons, names, update URLs — Keep Void's.

### 3. Shared Core (e.g., `src/vs/` outside `void/`)

- **Strategy:** Prefer upstream for core editor/platform code.
- If Void has local patches, re-apply them on top of upstream or document why they're needed.

### 4. `package.json` / Dependencies

- Merge dependency changes from upstream.
- Preserve Void-specific deps (e.g., `@anthropic-ai/sdk`, `ollama`, etc.).
- Run `npm install` and fix any new peer/version issues.

### 5. Build / Gulp

- Prefer upstream build config.
- Restore Void-specific tasks or extensions if removed.

---

## Rollback

If a phase fails and cannot be fixed quickly:

```bash
git merge --abort   # if merge in progress
# or
git reset --hard <commit-before-merge>
```

Each phase branch is a checkpoint; you can always return to the last good state.

---

## Post-Sync Checklist (Per Phase)

- [ ] `npm install` completes
- [ ] `npm run buildreact` succeeds
- [ ] `npm run compile` succeeds (0 errors)
- [ ] `./scripts/code.sh` launches Void
- [ ] Chat, Apply, Cmd+K, and settings work
- [ ] No new console errors on startup
- [ ] Update `package.json` version if desired (e.g., `1.102.3-void`)

---

## VS Code Release Tags Reference

| Tag | Use Case |
|-----|----------|
| 1.102.3 | Phase 1 target |
| 1.105.1 | Phase 2 target |
| 1.108.2 | Phase 3 target |
| 1.109.4 | Phase 4 target (latest) |

Tags: https://github.com/microsoft/vscode/tags

---

## References

- [void-builder README](https://github.com/voideditor/void-builder) — Rebase notes: "copy vscode repo and search 'Void' to re-make changes"
- [HOW_TO_CONTRIBUTE.md](../HOW_TO_CONTRIBUTE.md) — Build instructions
- [VOID_CODEBASE_GUIDE.md](../VOID_CODEBASE_GUIDE.md) — Codebase layout

---

## Phase 1 Execution Notes (2026-02-16)

### Completed
- Added upstream remote, fetched tags
- Created `sync/phase-1-1.102` branch
- Merged 1.102.3 with `--allow-unrelated-histories` (Void has no common ancestor with upstream)
- Bulk-resolved 1861 conflicts: upstream for most files, ours for README, product.json, .nvmrc, LICENSE
- Restored Void package.json: buildreact scripts, AI/LLM deps (anthropic, ollama, openai, react, etc.)
- Added missing deps: scope-tailwind, tailwindcss, @tailwindcss/typography, tsup
- Updated .nvmrc to 22.15.1 (upstream 1.102 requires Node ≥22.15.1)
- npm install succeeds
- npm run buildreact succeeds
- Removed duplicate `vscode.proposed.mcpConfigurationProvider.d.ts` (MCP API promoted to main)

### Blockers
- **274 TypeScript errors** in `observableInternal` (derived.ts, autorun.ts, api.ts) — API changed between Void's base and upstream 1.102
- Suggests merge created inconsistent state: some modules from ours, some from theirs

### Next Steps for Phase 1
1. For `src/vs/base/common/observableInternal/`: take full upstream (theirs) — ensure all files in that module are from same version
2. Re-run compile; fix any remaining type errors
3. Consider smaller merge increments (e.g., 1.99 → 1.100 → 1.101 → 1.102) if conflicts persist

---

## Revision History

| Date | Author | Changes |
|------|--------|---------|
| 2026-02-16 | — | Initial plan created |
| 2026-02-16 | — | Phase 1 execution notes added |
