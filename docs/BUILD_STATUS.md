# Build process & status report

Current state of the Void build after the Phase 1 upstream sync (1.102.3) and Phase 2 compile-fix work.

---

## How to build

### Prerequisites
- **Node.js 22** (see `.nvmrc`). The build uses syntax (e.g. optional chaining) that requires Node 14+; the full compile needs more memory than the default heap.
- Install dependencies: `npm install`

### Compile (TypeScript)
Use an increased Node heap to avoid out-of-memory during `compile-src`:

```bash
# Use Node 22 (nvm example)
source ~/.nvm/nvm.sh && nvm use 22

# Compile with 8GB heap
NODE_OPTIONS=--max-old-space-size=8192 npm run compile
```

Without `NODE_OPTIONS=--max-old-space-size=8192`, the compile may hit **JavaScript heap out of memory** during the main `src` compilation step.

### Other commands
- **Void React UI:** `npm run buildreact`
- **Watch (dev):** Uses 8GB in scripts: `npm run watch-client`, `npm run watch-extensions`
- **Run app (after successful compile):** `./scripts/code.sh` or `npm run electron` (see repo scripts)

---

## Current status

| Check | Status |
|-------|--------|
| **Compile** | ❌ **Fails** — 96 TypeScript errors |
| **Run app** | ❌ Blocked (requires clean compile) |
| **Automated tests** | ❌ Blocked (require build) |

### Error count
- **Started (Phase 2):** 110 errors  
- **Current:** 96 errors  
- **Fixed so far:** 14 (quick wins, core services, titlebar, terminal sendSignal)

### What works
- Extensions compile (0 errors).
- Monaco typecheck and api-proposal-names compile (0 errors).
- The 14 fixed areas typecheck (driver, process, working copy test, urlService, host, clipboard, test native host, titlebar, terminal LocalPty.sendSignal, arrays pick).

### What does not work
- Full `src` compilation (96 errors in chat, chat tools, editor, MCP, workbench, extHost).
- Running the app or full test suite until the build is green.

---

## Where the 96 errors are

| Area | Approx. count | Notes |
|------|----------------|--------|
| Chat / prompt / attach | ~40 | URI guards, unifiedViewEnabled, showEditsView, action IDs, chatSessionId, parser types, etc. |
| Chat tools | ~8 | ToolDataSource label, invoke(progress), IToolInputProcessor, ChatAgentLocation.EditingSession |
| Editor (inline + markdown) | ~15 | inlineEditsAdapter types/API, tests (TextReplacement), markdown pick usage |
| MCP | ~12 | IMcpConfiguration, McpConfigurationServer, configTarget, config discovery types |
| Workbench | ~10 | watcher `name`, tasks 38 vs 36 args, terminalSendSequenceCommand, tree-sitter |
| extHost API / node | ~6 | workspace decode/encode overloads, notebook event type, extHostMpcNode |
| Other | ~5 | Misc. |

Details and fix strategies are in **[UPGRADE_PHASE_2_COMPILE_FIXES.md](UPGRADE_PHASE_2_COMPILE_FIXES.md)**.

---

## After the build is green

1. Run a quick smoke test: `./scripts/code.sh`
2. Run tests as needed (e.g. `npm run test-node`, or test scripts under `scripts/`).
3. Proceed with later sync phases per [UPSTREAM_SYNC_PLAN.md](UPSTREAM_SYNC_PLAN.md).

---

*Last updated: Phase 2 compile-fix execution; 96 errors remaining.*
