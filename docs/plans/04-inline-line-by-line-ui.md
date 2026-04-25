# Plan 4: Inline Line-by-Line Explanation UI

## Overview
Implement the inline decoration system for VS Code that renders line-level explanations directly in the editor view, adjacent to the code lines they explain.

## Dependencies
- Plan 1 (Project Setup) must be completed
- Plan 2 (Python Parser) must be completed
- Plan 3 (JS/TS Parsing) must be completed

## Tech Stack
- Node.js + TypeScript
- VS Code Extension API (decoration API)
- VS Code Configuration (settings)

---

## Phase 1: VS Code Integration Foundation

### Task 1.1: Set Up Command Handlers
- **Subtask 1.1.1**: Create "ExplainSelectionCommand" handler
  - Get active editor and selection
  - Validate selection (non-empty, supported language)
  - Call explanation engine with selection

- **Subtask 1.1.2**: Create "ClearExplanationsCommand" handler
  - Remove all inline decorations
  - Clear explanation state

- **Subtask 1.1.3**: Create "ToggleInlineModeCommand" handler
  - Enable/disable inline explanation rendering
  - Respect configuration setting

### Task 1.2: Define Extension State Management
- **Subtask 1.2.1**: Create ExplanationState interface
  ```typescript
  interface ExplanationState {
    documentUri: vscode.Uri;
    decorations: vscode.DecorationOptions[];
    lineExplanations: Map<number, string>;
    summaryText: string;
  }
  ```

- **Subtask 1.2.2**: Create ExtensionState class
  - Manage active explanations per document
  - Handle multiple open documents
  - Clean up state on document close

- **Subtask 1.2.3**: Implement document URI tracking
  - Track which documents have active explanations
  - Invalidate explanations on document change

### Task 1.3: Set Up Editor Event Listeners
- **Subtask 1.3.1**: Listen to active editor changes
  - Update state when user switches files
  - Refresh decorations for new document

- **Subtask 1.3.2**: Listen to text document changes
  - Invalidate explanations on code edit
  - Prompt user to refresh or clear on edit

- **Subtask 1.3.3**: Listen to selection changes
  - Handle selection for context menu commands

---

## Phase 2: Decoration System

### Task 2.1: Create Decoration Type Configuration
- **Subtask 2.1.1**: Define explanation decoration style
  - Color: subtle gray or blue
  - Font style: italic
  - Prefix marker: "// ⟶ " or inline virtual text
  - Position: after line number or inline at line end

- **Subtask 2.1.2**: Configure VS Code DecorationOptions
  ```typescript
  const decorationType = vscode.window.createTextEditorDecorationType({
    after: {
      color: '#6B7280',
      fontStyle: 'italic',
      margin: '0 0 0 20px'
    },
    rangeBehavior: vscode.DecorationRangeBehavior.OpenBeforeClosed
  });
  ```

- **Subtask 2.1.3**: Create method to batch apply decorations
  - Apply to multiple lines efficiently
  - Handle large selections (100+ lines)

### Task 2.2: Implement Line-Level Decoration Rendering
- **Subtask 2.2.1**: Create `renderLineExplanations()` method
  - Input: lineExplanations Map<number, string>
  - Output: DecorationOptions[]
  - Position: end of each line

- **Subtask 2.2.2**: Implement explanation positioning
  - Calculate correct position for each line
  - Handle multi-line statements (single explanation for block)
  - Handle empty lines in selection

- **Subtask 2.2.3**: Add hover information for decorations
  - Show full explanation on hover
  - Support for longer explanations

### Task 2.3: Handle Decoration Edge Cases
- **Subtask 2.3.1**: Handle very long explanations
  - Truncate or wrap long text
  - Show full text on hover

- **Subtask 2.3.2**: Handle overlapping decorations
  - Stack multiple explanations on same line
  - Separate with " | "

- **Subtask 2.3.3**: Handle line deletions
  - Remove decorations for deleted lines
  - Recalculate positions on edit

---

## Phase 3: Snippet Summary Rendering

### Task 3.1: Implement Summary Decoration
- **Subtask 3.1.1**: Create summary decoration type
  - Position: after last line of selection
  - Style: slightly different (e.g., box or different color)
  - Content: 2-5 sentence summary paragraph

- **Subtask 3.1.2**: Generate summary from line explanations
  - Aggregate line-level explanations
  - Identify main purpose (function name, action)
  - Compose coherent paragraph

- **Subtask 3.1.3**: Add summary prefix marker
  - "Summary: " prefix
  - Visual separator from line explanations

### Task 3.2: Integrate Summary into Selection
- **Subtask 3.2.1**: Append summary after line decorations
- **Subtask 3.2.2**: Position summary at end of selection range
- **Subtask 3.2.3**: Update summary when selection changes

---

## Phase 4: Configuration Integration

### Task 4.1: Implement Inline Mode Toggle
- **Subtask 4.1.1**: Create configuration for inline mode
  - `codeExplainer.inlineEnabled`: boolean
  - Default: true

- **Subtask 4.1.2**: Respect configuration in command handlers
  - Skip decoration when disabled
  - Show status bar message

- **Subtask 4.1.3**: Add workspace configuration support

### Task 4.2: Implement Verbosity Configuration
- **Subtask 4.2.1**: Create verbosity levels
  - `brief`: short, single-line per node
  - `detailed`: longer, more descriptive

- **Subtask 4.2.2**: Pass verbosity to explanation engine
- **Subtask 4.2.3**: Update template rendering based on verbosity

### Task 4.3: Add Auto-Refresh Option
- **Subtask 4.3.1**: Implement `autoRefresh` configuration
  - When true, refresh on document change
  - When false, require manual refresh

- **Subtask 4.3.2**: Debounce auto-refresh to prevent excessive updates
- **Subtask 4.3.3**: Show notification when auto-refresh occurs

---

## Phase 5: Error States and Feedback

### Task 5.1: Handle Unsupported Language
- **Subtask 5.1.1**: Detect non-supported languages
- **Subtask 5.1.2**: Show status bar message
  - "Code Explainer: Language not supported"
  - Include list of supported languages

- **Subtask 5.1.3**: Prevent command execution for unsupported files

### Task 5.2: Handle Parse Errors
- **Subtask 5.2.1**: Catch parse errors from parser
- **Subtask 5.2.2**: Show inline message for problematic lines
  - "⚠️ Partial explanation available"
  - Highlight specific problematic code

- **Subtask 5.2.3**: Log detailed error for debugging
  - File, line number, error message
  - Stack trace

### Task 5.3: Clear Explanations UX
- **Subtask 5.3.1**: Implement "Clear explanations" command
- **Subtask 5.3.2**: Remove all decorations from current document
- **Subtask 5.3.3**: Clear state for current document
- **Subtask 5.3.4**: Show status bar confirmation

---

## Phase 6: Testing and Polish

### Task 6.1: Integration Testing
- **Subtask 6.1.1**: Test command palette invocation
- **Subtask 6.1.2**: Test context menu invocation
- **Subtask 6.1.3**: Verify decorations appear in correct positions

### Task 6.2: Visual Verification
- **Subtask 6.2.1**: Verify explanation styling is readable
- **Subtask 6.2.2**: Test with various screen resolutions
- **Subtask 6.2.3**: Verify hover information works

### Task 6.3: Performance Testing
- **Subtask 6.3.1**: Test with 100+ line selection
- **Subtask 6.3.2**: Verify response time < 1 second
- **Subtask 6.3.3**: Check memory usage with many decorations

---

## Success Criteria
- [ ] "Explain selection" command renders decorations correctly
- [ ] Line-level explanations appear inline with code
- [ ] Summary paragraph appears after selection
- [ ] Configuration options affect behavior correctly
- [ ] Error states handled gracefully
- [ ] Clear command removes all decorations
- [ ] Performance: < 1 second for 100-line selection

## Dependencies
- Plan 1: Project Setup & Core Engine Architecture
- Plan 2: Python Parser & Basic IR Implementation
- Plan 3: JavaScript/TypeScript Parsing & Expanded Rules

## QA Verification
1. Select 10 lines of Python code, run "Explain selection"
2. Verify inline decorations appear for each line
3. Verify summary appears at end of selection
4. Edit code - verify auto-refresh (if enabled)
5. Run "Clear explanations" - verify decorations removed
6. Test with unsupported language - verify error message
7. Toggle inline mode off in settings - verify no decorations