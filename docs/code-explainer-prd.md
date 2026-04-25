# Code Explainer VS Code Extension – Product Requirements Document

## 1. Overview

This document describes the requirements for a "Code Explainer" extension for Visual Studio Code that provides human-readable explanations of code directly inside the editor.
The first version will support Python, JavaScript, and TypeScript only, and will be implemented as a VS Code extension that you build with the help of an AI coding assistant.[web:7][web:13]

## 2. Problem Statement

Reading and understanding unfamiliar code is slow and cognitively demanding, especially for beginners and for developers jumping into new codebases.
Existing explainers are often chat-style, detached from the actual code context, and do not provide fine-grained, line-level explanations embedded in the source file.
Developers need a way to quickly understand what each line or small block of code is doing, while staying in flow inside their IDE.

## 3. Vision and Goals

The vision is to create an always-available assistant within VS Code that can translate code into clear natural-language explanations, directly in context.
The extension will:
- Explain selected code line-by-line with inline annotations next to each line.
- Provide a summarized paragraph that explains the entire selected snippet as a whole.
- Offer a side-by-side, scroll-synced view of the original code and its explanation, similar to markdown preview behavior in VS Code.[web:7][web:13]

### Success Criteria (v1)

- A user can select a block of Python/JS/TS code, trigger the extension, and see line-level explanations appear inline, plus a snippet-level summary.
- A user can open a side panel that shows a synchronized explanation view; scrolling the code keeps the explanation view in sync.
- Explanations are deterministic, template-based, and do not require live network calls to LLMs.

## 4. Scope

### In Scope (v1)

- Platform: Visual Studio Code extension only.
- Languages: Python, JavaScript, TypeScript.
- Core explanation engine:
  - Parse code into AST.
  - Convert AST into a simplified intermediate representation (IR).
  - Apply rule-based templates to generate explanations.
- Two main UX modes:
  - Inline annotations next to each selected line.
  - Side-by-side scroll-synced explanation panel.
- Configuration surface for basic options (e.g., enable/disable inline mode, explanation verbosity level).

### Out of Scope (v1)

- Support for other IDEs (Zed, Cursor, JetBrains, etc.).
- Support for additional languages (Rust, C, C++, Java, etc.).
- LLM-backed or network-dependent explanations.
- Framework-specific or domain-specific explanations (e.g., React, Django) beyond what basic syntax & semantics provide.

## 5. Target Users

- Beginner and intermediate developers learning Python/JS/TS.
- Experienced developers onboarding to a new codebase and wanting quick clarity on unfamiliar sections.
- Instructors and mentors who want to demonstrate code behavior with in-editor explanations.

## 6. User Stories

1. As a developer, when I select several lines of code and invoke "Explain selection", I want each line to have an inline explanation so that I can understand the code without leaving the editor.
2. As a developer, after getting line-by-line explanations, I want a paragraph at the bottom of the selection that summarizes what the entire snippet does in plain English.
3. As a developer, I want to click a button that opens a side-by-side explanation view so that I can read a clean, continuous explanation while keeping the original code visible.
4. As a developer, I want the side-by-side explanation view to stay roughly in sync with my scroll position in the code editor, so that the visible explanations correspond to the visible code.
5. As a developer working offline or with limited connectivity, I want explanations to work without calling external APIs.
6. As a developer using an AI coding assistant, I want the codebase to be simple enough that the assistant can reliably help me implement and extend the extension.

## 7. High-Level UX Requirements

### 7.1 Entry Points

- Command Palette: "Explain selection" command available in the VS Code Command Palette.
- Editor Context Menu: Right-click on selection → "Explain selection".
- Side Panel Button: A toolbar or status bar button to toggle the side-by-side explanation panel.

### 7.2 Inline Line-by-Line Explanation

- When the user selects a contiguous range of lines and runs "Explain selection":
  - The extension parses only the selected range (plus minimal context if needed for parsing).
  - For each line involved in the selection, the extension generates an explanation string.
  - Explanations are rendered inline, visually aligned with or immediately to the right of each line.
- Rendering options (implementation detail, but captured as requirements):
  - Use decorators, code lenses, or inline virtual text (if supported) to render explanations without modifying the underlying file contents.
  - Explanations must be visually distinct from code (e.g., different color, font style, or prefixed with a marker like "// ⟶"), but should not interfere with editing.
- Snippet-level summary:
  - After line-by-line explanations, a single paragraph explanation is shown at the end of the selection area.
  - This summary should describe the overall purpose and flow of the snippet (e.g., "This function adds two numbers and prints the result").

### 7.3 Side-by-Side Explanation Panel

- A command or button opens an explanation view in a side panel (e.g., a webview) next to the active code editor.[web:7][web:13]
- Behavior should be similar to the built-in markdown preview:
  - The panel shows explanations corresponding to the current file (and selection or viewport).
  - Scrolling the code view updates the explanation panel to show the relevant parts.
  - When the user edits the code, explanations can be refreshed via a manual action (e.g., "Refresh explanation") or, later, optionally auto-refresh.
- The side panel should:
  - Show a structured explanation (sections like "Overview", "Line by line", etc.) for the current selection or file.
  - Allow the user to click within the explanation to highlight or navigate to corresponding code lines (stretch goal).

### 7.4 Error States and Feedback

- If parsing fails (e.g., incomplete or syntactically invalid selection), show a clear message and highlight that the selection cannot be fully explained.
- If the language is not supported, show a non-intrusive notice (e.g., status bar or inline message).
- Provide a lightweight way to clear explanations (e.g., "Clear explanations" command).

## 8. Functional Requirements

### 8.1 Language Detection

- Detect the language of the active document using VS Code APIs (file extension, languageId).
- Only proceed with explanation if the language is one of Python, JavaScript, or TypeScript.

### 8.2 Parsing and Intermediate Representation

- For each supported language:
  - Use a parser (e.g., built-in libraries, external NPM packages, or a shared parsing library) to produce an AST for the selected range.
  - Map AST nodes into a language-agnostic IR with node types like:
    - FunctionDefinition, Parameter, VariableDeclaration, Assignment, IfStatement, Loop, ReturnStatement, CallExpression, BinaryOperation, Literal, Identifier.
- The IR should include:
  - Node type.
  - Human-friendly names/labels (e.g., variable names, function names).
  - Relationships (e.g., which assignments occur inside which functions).

### 8.3 Rule-Based Explanation Engine

- Implement a tree/graph walker that traverses the IR and emits explanation fragments.
- For each IR node type, define template-based rules, e.g.:
  - FunctionDefinition → "You define a function named {name} that takes {parameters}"
  - VariableDeclaration/Assignment → "You create a variable called {name} and assign it the value {expression}"
  - CallExpression → "You call the function {callee} with arguments {args}"
- The engine must be deterministic given a particular input (no randomness).
- Line mapping:
  - Maintain a mapping between IR nodes and source code line numbers.
  - For each line in the selection, aggregate explanations for all nodes primarily associated with that line.

### 8.4 Snippet-Level Summary

- Based on the IR, generate a higher-level summary using:
  - Heuristics: e.g., identify main function(s), output operations, return values.
  - Aggregation of line-level explanations.
- Keep summary concise (2–5 sentences) and focused on the purpose and overall flow.

### 8.5 Side Panel Synchronization

- Listen to editor scroll/selection change events.
- Map the currently visible range of lines to the corresponding explanations.
- Update the side panel view (e.g., via message passing to a webview) so that the visible explanations track the visible code region.

### 8.6 Configuration and Settings

- Provide basic configuration options via `package.json` contributions and VS Code settings:
  - Enable/disable inline explanations.
  - Default verbosity (e.g., "brief", "detailed").
  - Whether to auto-open the side panel after explanation.

## 9. Non-Functional Requirements

- Performance:
  - Explanations for typical selections (e.g., up to 100 lines) should be generated within a reasonable time (target < 1 second on a modern laptop).
- Reliability:
  - The extension should fail gracefully when faced with unsupported language features or syntax errors.
- Offline operation:
  - All v1 functionality must work without network connectivity.
- Maintainability:
  - Architect the explanation engine as a separate module/package so it can later be reused by other IDE adapters.

## 10. Technical Architecture (High Level)

- VS Code Extension (TypeScript):
  - Entry point that registers commands and contributes UI elements.
  - Uses VS Code APIs to access the active editor, selections, document text, and to render inline decorations and side panel webviews.[web:7][web:13]
  - Calls into the explanation engine with `{ code, language, selectionRange }`.
- Explanation Engine (TypeScript/Node):
  - Language-specific parsers producing ASTs.
  - AST → IR transformers.
  - IR → Explanation generator (line-level + snippet-level).
- Side Panel:
  - Implemented as a webview using HTML/CSS/JS.
  - Receives explanation data and state updates from the extension host.

## 11. Development Approach

This project is intended to be built by you as a solo developer, heavily assisted by an AI coding assistant.
The design should therefore:
- Favor clear modular boundaries (parsing, IR, explanation, VS Code integration) so you can implement each layer iteratively with AI assistance.
- Use widely adopted libraries and patterns that AI tools understand well (e.g., TypeScript + common parsing libraries).
- Keep the initial feature set small but well-defined (Python/JS/TS in VS Code, inline + side-by-side modes).

### Iterative Milestones

1. **Milestone 1 – Minimal Inline Explanation (Python only)**
   - Implement Python parser integration.
   - Build a minimal IR and a few basic rules (function definitions, assignments, calls).
   - Wire up a VS Code command to explain selection and render inline decorations.

2. **Milestone 2 – Expand Rules and Add JS/TS Support**
   - Add JavaScript/TypeScript parsing and AST→IR mapping.
   - Expand rule set to cover conditionals, loops, returns, and simple expressions.
   - Refine inline rendering (styling, toggling, clearing explanations).

3. **Milestone 3 – Side-by-Side Panel**
   - Implement the side panel webview.
   - Add scroll synchronization and manual refresh.
   - Render structured explanations (overview + line-by-line) in the panel.

4. **Milestone 4 – Polish and Developer Experience**
   - Improve performance and handle error states cleanly.
   - Add configuration options and basic telemetry/logging (local) for debugging.
   - Prepare for publishing to the VS Code Marketplace.

## 12. Risks and Assumptions

- Risk: Parsing partial selections may be tricky if the selection cuts across syntactic boundaries; mitigated by expanding the parse range slightly and/or showing partial explanations with clear messaging.
- Risk: Keeping explanations in sync with frequently edited code may require careful invalidation and refresh logic.
- Assumption: VS Code APIs (decorations, webviews, scroll events) are sufficient to implement the desired UX, based on how markdown preview and existing extensions behave.[web:7][web:13]
- Assumption: For v1, deterministic, rule-based explanations are “good enough” for target users, with LLM-based enhancements deferred to later phases.

## 13. Future Enhancements (Post-v1)

- Support for additional languages (Rust, C, C++, Java, etc.).
- IDE adapters for Zed, Cursor, and JetBrains.
- Optional LLM-backed explanation mode for high-level summaries or tricky constructs.
- Detection and explanation of higher-level patterns (e.g., API calls, database queries, framework-specific idioms).
- Interactive mode where users can ask follow-up questions about the explanation.
