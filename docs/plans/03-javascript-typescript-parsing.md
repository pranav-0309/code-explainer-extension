# Plan 3: JavaScript/TypeScript Parsing & Expanded Rules

## Overview
Implement JavaScript and TypeScript parsing using Babel parser, build AST-to-IR transformers for both languages, and expand the rule-based explanation engine to cover JS/TS syntax including ES6+ features.

## Dependencies
- Plan 1 (Project Setup) must be completed first
- Plan 2 (Python Parser) recommended before this (for reference patterns)

## Tech Stack
- Node.js + TypeScript
- Parser: `@babel/parser` (supports JS/TS with full AST)
- Additional packages: `@babel/types`, `@babel/parser` for TypeScript

---

## Phase 1: JavaScript Parser Integration

### Task 1.1: Set Up Babel Parser
- **Subtask 1.1.1**: Install Babel parser packages
  - `@babel/parser` (main parser)
  - `@babel/types` (AST node types)
  - `@babel/parser` for TypeScript support

- **Subtask 1.1.2**: Configure parser for JavaScript
  - Enable Flow annotations (optional)
  - Set source type to "module" for ES6+
  - Configure strict mode

- **Subtask 1.1.3**: Create JavaScript parser adapter
  - Implement `IParser` interface
  - Methods: `parse(code: string): BabelAST`
  - Error handling with user-friendly messages

### Task 1.2: Test JavaScript Parser
- **Subtask 1.2.1**: Create test fixtures with JavaScript samples
  - ES5 and ES6+ syntax
  - Arrow functions, destructuring
  - Classes, modules
  - Async/await, Promises

- **Subtask 1.2.2**: Verify AST output structure
- **Subtask 1.2.3**: Test error handling for invalid JS

---

## Phase 2: TypeScript Parser Integration

### Task 2.1: Set Up TypeScript Parser
- **Subtask 2.1.1**: Configure Babel for TypeScript
  - Use `@babel/parser` with TypeScript plugin
  - Enable parsing of `.ts` and `.tsx` files

- **Subtask 2.1.2**: Create TypeScript-specific handling
  - Handle type annotations (ignore for IR)
  - Handle interfaces and type aliases
  - Handle generics (ignore for explanation)

- **Subtask 2.1.3**: Test TypeScript parsing with samples
  - Basic types and annotations
  - Interfaces, type aliases
  - Generics, decorators

---

## Phase 3: JS/TS AST to IR Transformer

### Task 3.1: Create JavaScript AST Visitor
- **Subtask 3.1.1**: Define visitor interface for JS AST
  ```typescript
  interface JSASTVisitor {
    visitFunctionDeclaration(node: FunctionDeclaration): IRNode;
    visitArrowFunction(node: ArrowFunctionExpression): IRNode;
    visitVariableDeclaration(node: VariableDeclaration): IRNode;
    visitAssignmentExpression(node: AssignmentExpression): IRNode;
    visitCallExpression(node: CallExpression): IRNode;
    visitMemberExpression(node: MemberExpression): IRNode;
    visitIfStatement(node: IfStatement): IRNode;
    visitForStatement(node: ForStatement): IRNode;
    visitWhileStatement(node: WhileStatement): IRNode;
    visitReturnStatement(node: ReturnStatement): IRNode;
    visitClassDeclaration(node: ClassDeclaration): IRNode;
    // ... more node types
  }
  ```

- **Subtask 3.1.2**: Implement `JSASTToIRConverter` class
  - Walk JavaScript AST tree
  - Map JS node types to IR node types
  - Preserve line number mappings

### Task 3.2: Implement JS Node Transformations
- **Subtask 3.2.1**: Map FunctionDeclaration/ArrowFunction → IR FunctionDefinition
  - Extract function name (or "anonymous")
  - Extract parameters
  - Handle `this` binding for arrow functions

- **Subtask 3.2.2**: Map VariableDeclaration → IR VariableDeclaration
  - Handle `const`, `let`, `var`
  - Extract initializer
  - Handle destructuring: `{a, b} = obj`

- **Subtask 3.2.3**: Map AssignmentExpression → IR Assignment
  - Handle simple assignments: `a = b`
  - Handle compound assignments: `a += b`
  - Handle increment/decrement: `i++`

- **Subtask 3.2.4**: Map CallExpression → IR CallExpression
  - Extract callee (function name or method chain)
  - Extract arguments
  - Handle `new` keyword for constructor calls

- **Subtask 3.2.5**: Map ClassDeclaration → IR ClassDefinition
  - Extract class name
  - Extract methods and properties
  - Handle inheritance (extends)

### Task 3.3: Handle ES6+ Syntax
- **Subtask 3.3.1**: Implement template literals explanation
  - `\`string with ${expressions}\`` → "create string with embedded values"

- **Subtask 3.3.2**: Implement spread operator explanation
  - `...args` → "spread remaining arguments"

- **Subtask 3.3.3**: Implement async/await explanation
  - `async` → "marks function as asynchronous"
  - `await` → "wait for promise to resolve"

- **Subtask 3.3.4**: Implement import/export explanation
  - `import { x } from 'module'` → "import x from module"
  - `export default` → "export as default"

---

## Phase 4: TypeScript-Specific Transformations

### Task 4.1: Handle TypeScript Features
- **Subtask 4.1.1**: Create TypeScript-specific visitor extending JS visitor
  - TSInterfaceDeclaration → create interface IR
  - TSTypeAliasDeclaration → create type alias IR
  - TSEnumDeclaration → create enum IR

- **Subtask 4.1.2**: Handle type annotations in IR
  - Store type info in node metadata
  - Skip type-only constructs in explanation

- **Subtask 4.1.3**: Implement decorators
  - `@decorator` → "apply decorator to class/method"

### Task 4.2: Test TypeScript Transformations
- **Subtask 4.2.1**: Test interface to IR mapping
- **Subtask 4.2.2**: Test type alias handling
- **Subtask 4.2.3**: Test generics (should be explained simply)

---

## Phase 5: Explanation Templates for JS/TS

### Task 5.1: Create JavaScript Explanation Templates
- **Subtask 5.1.1**: Create templates/jstemplates.ts file
  ```typescript
  export const jsTemplates = {
    FunctionDefinition: "You define a function named {name} that takes {parameters}",
    ArrowFunction: "You define an anonymous function that takes {parameters}",
    VariableDeclaration: "You declare a variable {name} with value {value}",
    Assignment: "You assign {value} to {target}",
    CallExpression: "You call {callee} with arguments {args}",
    MemberExpression: "You access {object}.{property}",
    BinaryOperation: "You compute {left} {operator} {right}",
    IfStatement: "If {condition} is true, you execute {body}",
    ForLoop: "You loop from {init} while {condition}, doing {body}",
    ForInLoop: "You iterate over each {item} in {object}",
    WhileLoop: "You loop while {condition} is true, doing {body}",
    ReturnStatement: "You return {value}",
    ClassDefinition: "You define a class named {name}",
    TryStatement: "You try to execute {body} and handle errors with {handler}",
    // ... more templates
  };
  ```

### Task 5.2: Handle Special JavaScript Patterns
- **Subtask 5.2.1**: Implement callback explanation
  - `function(x, callback)` → "call callback with x when done"

- **Subtask 5.2.2**: Implement promise chain explanation
  - `.then().catch()` → "when complete, then do next step, catch errors"

- **Subtask 5.2.3**: Implement event listener explanation
  - `element.addEventListener('click', fn)` → "when element is clicked, execute fn"

- **Subtask 5.2.4**: Implement object/array methods
  - `[].map()`, `[].filter()`, `[].reduce()` → explain each

### Task 5.3: Create TypeScript-Specific Templates
- **Subtask 5.3.1**: Add templates for TS-specific constructs
  - Interface: "You define an interface named {name}"
  - TypeAlias: "You define a type alias {name}"
  - Enum: "You define an enum named {name}"

---

## Phase 6: Integration and Testing

### Task 6.1: Register Parsers in Factory
- **Subtask 6.1.1**: Add JS/TS parsers to ParserFactory
- **Subtask 6.1.2**: Implement language detection from file extension

### Task 6.2: End-to-End Testing
- **Subtask 6.2.1**: Test explainSelection with JavaScript code
- **Subtask 6.2.2**: Test explainSelection with TypeScript code
- **Subtask 6.2.3**: Verify all node types generate explanations

### Task 6.3: Cross-Language Consistency Testing
- **Subtask 6.3.1**: Verify similar constructs explain similarly across languages
  - Python `def foo(x):` vs JS `function foo(x) { }`
  - Python `if x:` vs JS `if (x) { }`

---

## Success Criteria
- [ ] Babel parser correctly parses JavaScript (ES6+)
- [ ] Babel parser correctly parses TypeScript
- [ ] All JS/TS node types map to appropriate IR nodes
- [ ] Explanation templates produce human-readable output
- [ ] Line numbers preserved in IR
- [ ] Integration tests pass for both JS and TS

## Dependencies
- Plan 1: Project Setup & Core Engine Architecture

## QA Verification
1. Parse `const add = (a, b) => a + b;` - should produce IR
2. Parse `function greet(name: string): string { return \`Hello, ${name}\`; }` - should produce IR
3. Test explainSelection with 20-line JS snippet
4. Test explainSelection with 20-line TS snippet
5. Verify similar code in Python/JS produces similar explanation style