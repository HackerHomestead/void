# Phase 2: Compile Fixes

This document is the plan for resolving the TypeScript errors that remain after the Phase 1 upstream sync (Void → VS Code 1.102.3). The goal is to get `npm run compile` to complete with **0 errors** so the app can be built and tested.

**See [BUILD_STATUS.md](BUILD_STATUS.md) for current build status and how to run the build.**

---

## Status (last updated)

| Metric | Initial | Current |
|--------|---------|---------|
| **Compile errors** | 110 | **96** |
| **Build passes** | No | No |

### Completed (14 errors fixed)
- **Quick wins:** arrays `pick` (incl. 1-arg form for `.map(pick('text'))`), driver `override` removed, process.contribution `stopTracing` return, working copy test `assertIsDefined` + return, urlService `force` → `FocusMode.Force`.
- **Core services:** nativeHostService `focus`/`getScreenshot`, clipboard `triggerPaste`, workbenchTestServices stubs (always-on-top, triggerPaste, killProcess, isPortFree, etc.).
- **Titlebar:** Resolve `'main'` to `editorGroupService.mainPart`; 17-arg `super` for MainNativeTitlebarPart / AuxiliaryNativeTitlebarPart.
- **Terminal:** LocalPty `sendSignal` in electron-sandbox.

### Remaining (96 errors)
- Chat / prompt / attach (~40)
- Chat tools (~8)
- Editor inline + markdown (~15)
- MCP (~12)
- Workbench: watcher, tasks, terminalKeybindings, tree-sitter (~10)
- extHost API / node (~6)
- Other (~5)

---

## Error summary by area

| Area | Files | Error count (approx) | Strategy |
|------|--------|----------------------|----------|
| Chat / prompt / attach | 10+ | ~45 | Align with upstream chat/prompt APIs; add stubs or rename types where upstream changed |
| Chat tools (invoke, ToolDataSource) | 4 | ~10 | Add `progress` param to `invoke`; add `label` to internal ToolDataSource; fix imports |
| MCP | 2 | ~12 | Add missing types/exports (IMcpConfiguration, McpConfigurationServer, configTarget, etc.); fix discovery types |
| Editor (inline completions, markdown) | 4 | ~15 | Stub or re-export missing editor types; fix test types; add `pick` or equivalent |
| Workbench services (host, clipboard, terminal, tasks, driver, titlebar, watcher, url, tests) | 10+ | ~20 | Align with upstream interfaces (focus options, getScreenshot, triggerPaste, sendSignal, argument counts, override) |
| extHost API / node | 2 | ~6 | workspace decode/encode overloads; notebook event type; extHostMpcNode args and URI types |
| Tree-sitter | 2 | ~4 | guessTokensForLinesContent return `null` instead of `undefined`; optional captureAtRangeTree / tokenizeEncodedInstrumented |

---

## 1. Chat / prompt / attach (chat contrib)

### 1.1 URI and optional handling
- **handleButtonClick.ts** (5): `URI | undefined` not assignable to `string | URI` or `URI`; `'value' is possibly 'undefined'`.  
  **Fix:** Guard with `if (!uri) return;` or `uri!` where logically safe; ensure callers pass defined URI.
- **askForPromptSourceFolder.ts** (1), **askToSelectPrompt.ts** (1): Same pattern.  
  **Fix:** Add null checks or narrow type before passing to functions that require `URI`.

### 1.2 IChatService / ChatAttachmentModel
- **createPlaceholderText.ts** (1): `Property 'unifiedViewEnabled' does not exist on type 'IChatService'`.  
  **Fix:** Add optional `unifiedViewEnabled` to IChatService (or stub in chat service impl) if used by Void-only UI.
- **attachPrompts.ts** (4): Missing `showEditsView` (from chat.js); `ACTION_ID_NEW_CHAT` / `ACTION_ID_NEW_EDIT_SESSION` not exported from chatClearActions; `ChatAttachmentModel.promptInstructions` missing; `unifiedViewEnabled` again.  
  **Fix:** Export action IDs from chatClearActions; add or alias `showEditsView`; add optional `promptInstructions` on ChatAttachmentModel or refactor usage; add `unifiedViewEnabled` as above.

### 1.3 Chat content parts
- **chatToolInvocationPart.ts** (7):  
  - Import `ChatCollapsibleEditorContentPart` → should be `ChatCollapsibleContentPart` (or export alias).  
  - Constructor/calls: Expected 6 arguments, but got 4 or 5 → add missing args (likely `chatSessionId` and one more).  
  - `ICodeBlockData` / `IChatCodeBlockInfo`: add `chatSessionId` to object literals.  
  **Fix:** Fix import name; look at upstream ChatTreeRenderer/part constructor and add the new parameters; add `chatSessionId` to all code block data/code block info literals.

### 1.4 Prompt parsers and references
- **chatPromptAttachmentsCollection.ts** (5): `IChatRequestVariableEntry` → use `IChatRequestVariableData` or add type alias; `keyof IPromptFileReference` doesn’t include `isPromptFile` → add to interface or use different key set; `FilePromptParser.allValidReferences` missing → use upstream name (e.g. `references` or adapter); parameter `link` any type; `FilePromptParser` not assignable to `Pick<IPromptFileReference, ...>`.  
  **Fix:** Align with upstream chat model and prompt parser types; add missing properties or use correct parser/reference types.
- **chatPromptAttachmentModel.ts** (4): `allValidReferencesUris` → likely `allValidReferences` or URIs from parser; `allSettled` → `settled`; return type `IDisposable` vs `FilePromptParser`; `IPromptParserOptions` vs `never[]`.  
  **Fix:** Use correct parser API names; return or use correct parser type; pass proper options object.

### 1.5 Prompt syntax (language features)
- **promptPathAutocompletion.ts** (2): `IPromptReference` not in parsers/types → use `TPromptReference` or export `IPromptReference`; `references` on type `Boolean`.  
  **Fix:** Import or define correct reference type; fix variable type so it has `references`.
- **promptLinkProvider.ts** (3): `references` on Boolean; parameter `reference` implicitly any.  
  **Fix:** Type the parser/reference correctly; add explicit types for `reference`.
- **promptLinkDiagnosticsProvider.ts** (4): `onDispose` on IDisposable → use `dispose` or Event; `allSettled` → `settled`; `topError` not on `IPromptFileReference`.  
  **Fix:** Use upstream disposal pattern; rename to `settled`; add optional `topError` to interface or remove usage.

### 1.6 Dynamic variables
- **chatFileReference.ts** (2): Constructor expected 5 arguments, got 4; `Property 'prefix' does not exist on type 'IDynamicVariable'`.  
  **Fix:** Add the 5th constructor argument; add optional `prefix` to IDynamicVariable or use correct property name from upstream.

---

## 2. Chat tools (invoke signature, ToolDataSource)

### 2.1 IToolImpl.invoke signature
Upstream signature is:  
`(invocation, countTokens, progress: ToolProgress, token: CancellationToken) => Promise<IToolResult>`.  
Void tools use 3 params (no `progress`). **Fix:** Add `progress: IProgress<IToolProgressStep>` as the third parameter in:
- **fetchPageTool.ts** (2): Add `label` to `dataSource`; add `progress` to `invoke`.
- **insertNotebookCellsTool.ts** (3): Fix `IToolInputProcessor` import (or remove if renamed); add `label` to dataSource; add `progress` to `invoke`.
- **EditTool** (insertNotebookCellsTool.ts) (1): Same `invoke` signature fix.
- **chat.contribution.ts** (1): Registers FetchWebPageTool; fix will follow from fetchPageTool.

### 2.2 Other tool-related
- **voiceChatActions.ts** (2): `ChatAgentLocation.EditingSession` does not exist.  
  **Fix:** Use the replacement enum value from upstream (e.g. a different location name) or define EditingSession on Void’s ChatAgentLocation if it’s intentional.

---

## 3. MCP

- **configMcpDiscovery.ts** (11): Missing `IMcpConfiguration` export; `value` unknown (narrow type); `McpServerTransportType.SSE`; `url`/`headers` on record; `McpCollectionDefinition` missing `configTarget`.  
  **Fix:** Export or define `IMcpConfiguration`; add proper typing for config value; add SSE to transport type if needed; add `configTarget` to collection definition.
- **mcpUrlHandler.ts** (1): `McpConfigurationServer` not exported from mcpPlatformTypes.  
  **Fix:** Export from platform or define in workbench MCP contrib.

---

## 4. Editor (inline completions, markdown)

### 4.1 Inline completions tests
- **inlineCompletionsProvider.test.ts** (2): `SingleTextEdit` not assignable to `TextReplacement` (toEdit() shape); expected 0 arguments, got 1.  
  **Fix:** Use the replacement type from upstream or cast; fix call to use 0 args.
- **inlineCompletionsModel.test.ts** (3): Same `SingleTextEdit` vs `TextReplacement` in three places.

### 4.2 inlineEditsAdapter
- **inlineEditsAdapter.ts** (10): Missing exports from languages.js: `IInlineEdit`, `InlineEditProvider`, `InlineEditTriggerKind`; `ILanguageFeaturesService.inlineEditProvider` missing; implicit `any` on provider and `e`; `freeInlineCompletions` not in provider type (should be `disposeInlineCompletions` or similar).  
  **Fix:** Re-export or stub the three types in languages.ts; add optional `inlineEditProvider` on ILanguageFeaturesService or stub adapter; add explicit types; use correct method name from upstream (e.g. disposeInlineCompletions).

### 4.3 Markdown
- **markdownComment.ts** (1): `pick` not exported from arrays.js.  
  **Fix:** Implement `pick` in base/common/arrays or use an equivalent (e.g. destructuring or small helper).

---

## 5. Workbench services

### 5.1 Host / native host
- **nativeHostService.ts** (5): `focus` uses `{ force: boolean }` but upstream uses `{ mode?: FocusMode }`; `getScreenshot` return `ArrayBufferLike` vs `VSBuffer`, and no `rect` param.  
  **Fix:** Change focus to accept `mode?: FocusMode` and map internally if needed; change getScreenshot to `(rect?: IRectangle) => Promise<VSBuffer | undefined>` and convert buffer to VSBuffer.
- **urlService.ts** (1): `force` does not exist on options.  
  **Fix:** Use `mode` (FocusMode) instead of `force` when calling focus.
- **workbenchTestServices.ts** (1): TestNativeHostService missing: onDidChangeWindowAlwaysOnTop, isWindowAlwaysOnTop, toggleWindowAlwaysOnTop, setWindowAlwaysOnTop, +3 more.  
  **Fix:** Add stub implementations for the new INativeHostService members.

### 5.2 Clipboard
- **clipboardService.ts** (2): `triggerPaste` missing on NativeClipboardService and IClipboardService.  
  **Fix:** Add `triggerPaste` to interface and implement (can be no-op or delegate to native host if available).

### 5.3 Terminal
- **localTerminalBackend.ts** (2), **localPty.ts** (1): `sendSignal` missing on ITerminalChildProcess / LocalPty.  
  **Fix:** Add `sendSignal(signal: number): void` (or upstream signature) to LocalPty and use in backend.
- **terminalKeybindings.ts** (1): `terminalSendSequenceCommand` not exported from terminalActions.  
  **Fix:** Export from terminalActions or import from the correct module.

### 5.4 Tasks
- **taskService.ts** (1): Expected 38 arguments, but got 36.  
  **Fix:** Find the constructor or call site and add the two missing arguments (check upstream TaskService).

### 5.5 Driver / titlebar / watcher
- **driver.ts** (1): Override modifier not in base.  
  **Fix:** Remove `override` or add the method to the base class. ✅ **DONE**
- **titlebarPart.ts** (3): `editorGroupsContainer` type `'main' | IEditorGroupsContainer` not assignable to `IEditorGroupsContainer`; MainNativeTitlebarPart and AuxiliaryNativeTitlebarPart expect 17 arguments but got 15.  
  **Fix:** Resolve `'main'` to actual container (e.g. editorGroupService.mainPart) where required; check if base BrowserTitlebarPart now has 17 params and pass the extra two (e.g. nativeHostService, editorGroupService) in electron-sandbox. ✅ **DONE**
- **watcherClient.ts** (1): Argument missing `name` for IUtilityProcessWorkerProcess.  
  **Fix:** Add `name` to the object passed to the worker process factory.

### 5.6 Issue / process
- **process.contribution.ts** (1): `Promise<void> | undefined` not assignable to `Promise<void>`.  
  **Fix:** Return a resolved Promise when the optional chain yields undefined. ✅ **DONE**

### 5.7 Working copy test
- **workingCopyHistoryTracker.test.ts** (2): Type 'void' not assignable to IWorkingCopyHistoryEntry; expected 2 arguments, but got 1.  
  **Fix:** Return the correct entry type and pass 2 arguments to the API used. ✅ **DONE**

---

## 6. extHost API and node

- **extHost.api.impl.ts** (3):  
  - workspace `decode`/`encode`: overloads expect `(content, uri?, options?)` in some forms; current impl uses single `options` param. Adapt to overloads or add wrapper.  
  - `onDidChangeNotebookCellExecutionState`: Event<unknown> not assignable to Event<NotebookCellExecutionStateChangeEvent>. Use correct generic when exposing the event.  
  **Fix:** Implement decode/encode with correct overload signatures; type the notebook event as `Event<NotebookCellExecutionStateChangeEvent>`.
- **extHostMpcNode.ts** (3): Expected 3 arguments, but got 1; string not assignable to URI | UriComponents.  
  **Fix:** Pass the two additional arguments to the constructor/call; convert string to URI or UriComponents where required.

---

## 7. Tree-sitter

- **treeSitterTokenizationFeature.ts** (3): `guessTokensForLinesContent` returns `undefined` but type expects `null`; `captureAtRangeTree` not on ITreeSitterTokenizationSupport.  
  **Fix:** Return `null` instead of `undefined`; add optional `captureAtRangeTree` to interface or guard usage.
- **treeSitterTokenizationFeature.contribution.ts** (1): `tokenizeEncodedInstrumented` does not exist on ITreeSitterTokenizationSupport.  
  **Fix:** Add as optional on interface or use existing method name (e.g. tokenizeEncoded) with adapter.

---

## Execution order (suggested)

1. **Quick wins (single-file, low risk):** arrays `pick`, driver override, process.contribution return, working copy test, urlService force → mode. ✅ **DONE**
2. **Core services (needed for many features):** nativeHostService (focus + getScreenshot), clipboard triggerPaste, host service types; workbenchTestServices stubs. ✅ **DONE**
3. **Titlebar:** Resolve editorGroupsContainer and 17 vs 15 args (align with base class). ✅ **DONE**
4. **Terminal:** sendSignal ✅ **DONE**; terminalSendSequenceCommand (remaining).
5. **Tasks:** Add 2 constructor/call arguments.
6. **Watcher:** Add `name` to worker process.
7. **extHost API:** workspace decode/encode overloads; notebook event type; extHostMpcNode args and URI.
8. **Tree-sitter:** null vs undefined; optional captureAtRangeTree and tokenizeEncodedInstrumented.
9. **Editor:** inlineEditsAdapter (stub types + API); markdown pick; inline completion tests (TextReplacement + 0 args).
10. **Chat tools:** ToolDataSource label; invoke(..., progress, token) in all tools; IToolInputProcessor; voiceChatActions EditingSession.
11. **Chat / prompt (largest):** URI guards; unifiedViewEnabled; showEditsView; action IDs; promptInstructions; chatSessionId and 6-arg constructors; IChatRequestVariableEntry; parser/reference types (allValidReferences, allSettled, topError, etc.); chatFileReference; prompt syntax providers.
12. **MCP:** IMcpConfiguration, McpConfigurationServer, config discovery types, configTarget.

---

## Notes

- **Don’t go overboard:** Prefer minimal fixes (stubs, optional props, type assertions where safe) so the project compiles and runs. Deeper refactors can follow once the build is green.
- **Ask before large refactors:** If a fix would touch many files or change product behavior, confirm with maintainers before proceeding.
- **Regression checks:** After each group, run `NODE_OPTIONS=--max-old-space-size=8192 npm run compile` and fix any new errors before moving on.
