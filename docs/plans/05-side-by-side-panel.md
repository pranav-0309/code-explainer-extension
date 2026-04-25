# Plan 5: Side-by-Side Explanation Panel

## Overview
Implement the side panel webview that displays structured, scroll-synchronized explanations alongside the code editor, similar to markdown preview behavior.

## Dependencies
- Plan 1 (Project Setup) must be completed
- Plan 2 (Python Parser) must be completed
- Plan 3 (JS/TS Parsing) must be completed
- Plan 4 (Inline UI) should be completed

## Tech Stack
- Node.js + TypeScript
- VS Code Webview API
- HTML/CSS/JS for webview content

---

## Phase 1: Webview Infrastructure

### Task 1.1: Create Webview Panel Structure
- **Subtask 1.1.1**: Create side panel column definition
  - Use `vscode.ViewColumn.Beside` or configurable side column
  - Create panel with title "Code Explanation"

- **Subtask 1.1.2**: Implement WebviewPanel lifecycle
  - Create panel on command execution
  - Preserve panel state when switching editors
  - Dispose panel on VS Code close or explicit close

- **Subtask 1.1.3**: Set up webview HTML structure
  ```html
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <style>/* CSS for explanation panel */</style>
  </head>
  <body>
    <div id="explanation-container"></div>
    <script>/* JS for receiving and rendering explanations */</script>
  </body>
  </html>
  ```

### Task 1.2: Configure Webview Resources
- **Subtask 1.2.1**: Set up content security policy
  - Allow inline scripts
  - Restrict external resource loading
  - Enable VS Code API access

- **Subtask 1.2.2**: Configure local resource paths
  - Use `webview.asWebviewUri()` for resources
  - Load CSS/JS from extension directory

- **Subtask 1.2.3**: Implement webview message handling
  - Receive explanations from extension
  - Handle refresh requests
  - Handle panel close notification

### Task 1.3: Design Panel Layout
- **Subtask 1.3.1**: Create CSS styling for explanation panel
  - Clean, readable typography
  - Proper spacing between sections
  - Syntax highlighting for code references

- **Subtask 1.3.2**: Implement structured layout
  - Header with document name
  - Navigation: Overview | Line-by-Line | Summary
  - Content area with scrolling

- **Subtask 1.3.3**: Add responsive design
  - Adjust for panel width
  - Handle narrow panels gracefully

---

## Phase 2: Explanation Data Structure

### Task 2.1: Define Panel Data Format
- **Subtask 2.1.1**: Create ExplanationPanelData interface
  ```typescript
  interface ExplanationPanelData {
    fileName: string;
    language: string;
    lineExplanations: LineExplanation[];
    snippetSummary: string;
    overview: string;
  }

  interface LineExplanation {
    lineNumber: number;
    code: string;
    explanation: string;
  }
  ```

- **Subtask 2.1.2**: Create data serialization method
  - Convert explanation engine output to panel format
  - Handle encoding for webview transfer

- **Subtask 2.1.3**: Implement diff/patch for updates
  - Only send changed explanations
  - Reduce data transfer for large files

### Task 2.2: Create Panel State Management
- **Subtask 2.2.1**: Track current document in panel
- **Subtask 2.2.2**: Track visible line range
- **Subtask 2.2.3**: Handle panel resize events

---

## Phase 3: Scroll Synchronization

### Task 3.1: Implement Editor Scroll Listener
- **Subtask 3.1.1**: Set up `onDidChangeTextEditorVisibleRanges` listener
  - Detect when visible lines change
  - Extract visible line range

- **Subtask 3.1.2**: Calculate visible explanation range
  - Map visible lines to explanation lines
  - Handle partially visible lines

- **Subtask 3.1.3**: Send visible range to webview
  - Send message: `{ type: 'visibleRange', startLine, endLine }`
  - Throttle updates to prevent excessive messages

### Task 3.2: Implement Panel Scroll Sync
- **Subtask 3.2.1**: Add webview scroll handler
  - Track which explanation is at top of panel
  - Send message to extension

- **Subtask 3.2.2**: Map explanation position to code position
  - Highlight corresponding code line in editor
  - Use `setSelectionRanges` to highlight

- **Subtask 3.2.3**: Implement bi-directional sync
  - Editor scroll → panel update
  - Panel scroll → editor highlight

### Task 3.3: Optimize Scroll Performance
- **Subtask 3.3.1**: Throttle scroll events
  - Limit updates to 60fps
  - Debounce rapid scrolling

- **Subtask 3.3.2**: Implement virtual scrolling
  - Only render visible explanations
  - Handle large files efficiently

- **Subtask 3.3.3**: Cache rendered content
  - Reuse rendered explanations on scroll
  - Invalidate cache on edit

---

## Phase 4: Panel Content Rendering

### Task 4.1: Render Overview Section
- **Subtask 4.1.1**: Display overall file/scope purpose
  - "This code defines a function that..."
  - Show extracted function/variable names

- **Subtask 4.1.2**: Show structure summary
  - List functions, classes
  - Show call graph (what calls what)

- **Subtask 4.1.3**: Style overview section distinctly
  - Box or card for overview
  - Different background color

### Task 4.2: Render Line-by-Line Section
- **Subtask 4.2.1**: Display each line with explanation
  - Format: `01 | def foo(x): | You define a function named foo`
  - Show line numbers aligned

- **Subtask 4.2.2**: Implement collapsible sections
  - Collapse function bodies
  - Expand on click

- **Subtask 4.2.3**: Add code highlighting
  - Use basic syntax highlighting for code snippets
  - Color keywords, strings, comments

### Task 4.3: Render Summary Section
- **Subtask 4.3.1**: Display snippet summary paragraph
- **Subtask 4.3.2**: Format as readable prose
- **Subtask 4.3.3**: Style summary section

---

## Phase 5: Interactive Features

### Task 5.1: Implement Line Click Navigation
- **Subtask 5.1.1**: Add click handler to line explanations
  - When user clicks explanation line
  - Navigate to corresponding code line in editor
  - Use `revealLine` and `setSelection`

- **Subtask 5.1.2**: Add hover highlight on click
  - Temporarily highlight code line
  - Fade highlight after 2 seconds

- **Subtask 5.1.3**: Show line reference badge
  - Display line number badge on each explanation
  - Click badge to jump to line

### Task 5.2: Implement Refresh Functionality
- **Subtask 5.2.1**: Add "Refresh" button in panel header
  - Re-run explanation on click
  - Update panel content

- **Subtask 5.2.2**: Add "Auto-refresh" toggle
  - Sync with editor changes automatically
  - Respect configuration setting

- **Subtask 5.2.3**: Show "Last updated" timestamp
  - Display when explanations were generated
  - Update on refresh

### Task 5.3: Implement Panel Navigation
- **Subtask 5.3.1**: Add keyboard navigation
  - Up/Down arrows to navigate explanations
  - Enter to jump to line
  - Escape to close panel

- **Subtask 5.3.2**: Add quick jump to line
  - Press `G` then line number
  - Focus specific line explanation

---

## Phase 6: Configuration Integration

### Task 6.1: Add Panel Preferences
- **Subtask 6.1.1**: Add `autoOpenPanel` setting
  - Automatically open panel after explanation
  - Default: false

- **Subtask 6.1.2**: Add panel position setting
  - Choose side (left/right/beside)
  - Remember preference

- **Subtask 6.1.3**: Add verbosity for panel explanations

### Task 6.2: Handle Panel State Persistence
- **Subtask 6.2.1**: Remember panel visibility on restart
- **Subtask 6.2.2**: Restore panel content when reopening

---

## Phase 7: Testing and Polish

### Task 7.1: Panel Integration Testing
- **Subtask 7.1.1**: Test panel opens on command
- **Subtask 7.1.2**: Test panel displays correct content
- **Subtask 7.1.3**: Test panel closes properly

### Task 7.2: Scroll Sync Testing
- **Subtask 7.2.1**: Test scroll in editor updates panel
- **Subtask 7.2.2**: Test scroll in panel highlights editor
- **Subtask 7.2.3**: Verify sync is smooth and accurate

### Task 7.3: Error Handling Testing
- **Subtask 7.3.1**: Test panel when code changes
- **Subtask 7.3.2**: Test panel when file is deleted
- **Subtask 7.3.3**: Test graceful degradation

---

## Success Criteria
- [ ] Side panel opens with command
- [ ] Panel shows structured explanation (Overview, Line-by-Line, Summary)
- [ ] Scroll synchronization works in both directions
- [ ] Line click navigates to code
- [ ] Refresh button updates explanations
- [ ] Configuration affects panel behavior
- [ ] Panel handles large files without lag

## Dependencies
- Plan 1: Project Setup & Core Engine Architecture
- Plan 2: Python Parser & Basic IR Implementation
- Plan 3: JavaScript/TypeScript Parsing & Expanded Rules
- Plan 4: Inline Line-by-Line Explanation UI

## QA Verification
1. Run "Explain selection" command
2. Verify panel opens beside editor
3. Scroll in editor - verify panel updates
4. Scroll in panel - verify editor highlights
5. Click explanation line - verify jump to code
6. Edit code, click refresh - verify update
7. Close panel, run command - verify panel reopens