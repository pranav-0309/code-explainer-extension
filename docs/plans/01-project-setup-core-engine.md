# Plan 1: Project Setup & Core Engine Architecture

## Overview
Set up the VS Code extension project structure, establish the modular architecture for the explanation engine, and create foundational infrastructure.

## Tech Stack
- Node.js + TypeScript
- VS Code Extension API
- Package manager: npm

---

## Phase 1: Project Initialization

### Task 1.1: Initialize VS Code Extension Project
- **Subtask 1.1.1**: Create project directory structure
  - `src/` - main extension code
  - `src/engine/` - explanation engine (language-agnostic core)
  - `src/parsers/` - language-specific parsers
  - `src/ir/` - intermediate representation definitions
  - `src/vscode/` - VS Code integration (commands, decorators, webviews)
  - `src/templates/` - explanation templates
  - `tests/` - unit tests
  - `docs/` - documentation

- **Subtask 1.1.2**: Initialize npm project with package.json
  - Add VS Code extension dependencies
  - Add TypeScript, ts-node for development
  - Add testing framework (Vitest or Jest)

- **Subtask 1.1.3**: Set up TypeScript configuration (tsconfig.json)
  - Target ES2020+
  - Enable strict mode
  - Configure paths for clean imports

### Task 1.2: Configure VS Code Extension Manifest
- **Subtask 1.2.1**: Create package.json with extension metadata
  - Name, version, description, author
  - Publisher information for marketplace

- **Subtask 1.2.2**: Define extension contributions
  - Commands: "Explain selection", "Clear explanations", "Toggle side panel"
  - Context menu entry for editor
  - Status bar item
  - Settings (enable inline, verbosity level, auto-open panel)

- **Subtask 1.2.3**: Create activation logic
  - Register commands on activation
  - Set up editor change listeners
  - Initialize extension state

### Task 1.3: Set Up Logging and Error Handling
- **Subtask 1.3.1**: Implement logger utility
  - Log levels (debug, info, warn, error)
  - File output for debugging
  - Console output in dev mode

- **Subtask 1.3.2**: Create error handling wrapper
  - Graceful degradation on parse failures
  - User-friendly error messages in status bar

---

## Phase 2: Core Engine Architecture

### Task 2.1: Define Intermediate Representation (IR)
- **Subtask 2.1.1**: Create IR node type definitions
  ```typescript
  type IRNodeType =
    | 'FunctionDefinition'
    | 'Parameter'
    | 'VariableDeclaration'
    | 'Assignment'
    | 'IfStatement'
    | 'Loop'
    | 'ReturnStatement'
    | 'CallExpression'
    | 'BinaryOperation'
    | 'Literal'
    | 'Identifier'
    | 'Block'
    | 'Import'
    | 'ClassDefinition'
    | 'Comment'
  ```

- **Subtask 2.1.2**: Define IRNode interface
  ```typescript
  interface IRNode {
    type: IRNodeType;
    name?: string;
    startLine: number;
    endLine: number;
    children?: IRNode[];
    metadata?: Record<string, any>;
  }
  ```

- **Subtask 2.1.3**: Create IRBuilder class
  - Methods to create and compose nodes
  - Line number mapping utilities

### Task 2.2: Create Explanation Template System
- **Subtask 2.2.1**: Define TemplateEngine interface
  ```typescript
  interface TemplateEngine {
    render(node: IRNode, context: TemplateContext): string;
  }
  ```

- **Subtask 2.2.2**: Create template definitions for each IR node type
  - FunctionDefinition: "You define a function named {name} that takes {parameters}"
  - VariableDeclaration: "You create a variable called {name} and assign it {value}"
  - Assignment: "You assign {value} to {target}"
  - CallExpression: "You call the function {callee} with arguments {args}"
  - BinaryOperation: "You compute {left} {operator} {right}"
  - IfStatement: "If {condition} is true, you do {thenBlock}"
  - Loop: "You loop while {condition} is true, doing {body}"

- **Subtask 2.2.3**: Implement template variable substitution
  - Support for named placeholders {name}, {value}, etc.
  - Handle pluralization and articles (a/an)

### Task 2.3: Build Explanation Generator
- **Subtask 2.3.1**: Create ExplanationEngine class
  - Methods: explainNode(), explainSelection(), generateSummary()

- **Subtask 2.3.2**: Implement line-to-explanation mapping
  - Map each IR node to source line numbers
  - Aggregate explanations for multi-line nodes

- **Subtask 2.3.3**: Implement snippet-level summary generation
  - Identify main function/purpose
  - Aggregate line-level explanations into 2-5 sentence summary

### Task 2.4: Create Engine Module Structure
- **Subtask 2.4.1**: Export core interfaces and classes
- **Subtask 2.4.2**: Create barrel exports for clean imports
- **Subtask 2.4.3**: Document engine API

---

## Phase 3: Testing Infrastructure

### Task 3.1: Set Up Test Framework
- **Subtask 3.1.1**: Install and configure Vitest
- **Subtask 3.1.2**: Create test configuration (vitest.config.ts)
- **Subtask 3.1.3**: Set up test utilities and fixtures

### Task 3.2: Write Core Engine Tests
- **Subtask 3.2.1**: Test IR node creation and line mapping
- **Subtask 3.2.2**: Test template rendering with various inputs
- **Subtask 3.2.3**: Test explanation aggregation for selections
- **Subtask 3.2.4**: Test snippet summary generation

---

## Success Criteria
- [ ] Extension project initializes without errors
- [ ] TypeScript compiles with strict mode
- [ ] Extension activates and registers commands
- [ ] Core engine can parse code and generate explanations
- [ ] Tests pass for IR, templates, and engine
- [ ] Extension can be packaged with `vsce package`

## Dependencies
- None (this is the foundation phase)

## QA Verification
1. Run `npm install` - should complete without errors
2. Run `npm run compile` - TypeScript should compile cleanly
3. Run `npm test` - all tests should pass
4. Open VS Code in development mode - extension should activate
5. Verify commands appear in Command Palette