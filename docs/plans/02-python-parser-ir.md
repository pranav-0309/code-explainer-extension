# Plan 2: Python Parser & Basic IR Implementation

## Overview
Implement Python parsing using a robust AST parser (Python AST), build the AST-to-IR transformer, and create the initial set of explanation rules covering Python syntax.

## Dependencies
- Plan 1 (Project Setup) must be completed first

## Tech Stack
- Node.js + TypeScript
- Parser: `@python-parser` or similar npm package for Python AST
- IR definitions from engine module

---

## Phase 1: Python Parser Integration

### Task 1.1: Evaluate and Select Python Parser Library
- **Subtask 1.1.1**: Research Python parser options for Node.js
  - Options: `@python-parser/parser`, `python-parser`, AST from Python's own parser
  - Evaluate: syntax coverage, maintained, TypeScript support
  - Decision: Select primary parser library

- **Subtask 1.1.2**: Install and configure parser dependency
  - Add to package.json
  - Create parser configuration file

- **Subtask 1.1.3**: Create ParserFactory interface
  ```typescript
  interface IParser {
    parse(code: string): ASTNode;
    getLanguage(): string;
  }
  ```

### Task 1.2: Build Python Parser Adapter
- **Subtask 1.2.1**: Create `PythonParser` class implementing IParser
  - Methods: `parse(code: string): PythonAST`
  - Handle syntax errors gracefully
  - Support for partial code snippets

- **Subtask 1.2.2**: Implement error handling for parse failures
  - Catch syntax errors
  - Return partial results with error markers
  - Log parsing issues for debugging

- **Subtask 1.2.3**: Write unit tests for PythonParser
  - Test valid Python code parsing
  - Test error handling for invalid code
  - Test partial snippet parsing

### Task 1.3: Test Parser with Sample Python Code
- **Subtask 1.3.1**: Create test fixture with sample Python files
  - Simple function definitions
  - Variable assignments
  - If statements, loops
  - Function calls
  - Class definitions (basic)

- **Subtask 1.3.2**: Verify parser handles all expected node types
  - Verify AST output structure
  - Verify line numbers are captured correctly

---

## Phase 2: AST to IR Transformer

### Task 2.1: Create Python AST Visitor
- **Subtask 2.1.1**: Define visitor interface for Python AST traversal
  ```typescript
  interface ASTVisitor {
    visitFunctionDef(node: FunctionDef): IRNode;
    visitAssign(node: Assign): IRNode;
    visitCall(node: Call): IRNode;
    visitIf(node: If): IRNode;
    visitFor(node: For): IRNode;
    visitWhile(node: While): IRNode;
    visitReturn(node: Return): IRNode;
    visitExpr(node: Expr): IRNode;
    // ... other node types
  }
  ```

- **Subtask 2.1.2**: Implement `PythonASTToIRConverter` class
  - Walk the Python AST tree
  - Map each Python AST node to corresponding IR node type
  - Preserve line number mappings

### Task 2.2: Implement Python Node Transformations
- **Subtask 2.2.1**: Map Python FunctionDef → IR FunctionDefinition
  - Extract function name
  - Extract parameters (name, default values)
  - Extract body (recursively transform)
  - Map line range

- **Subtask 2.2.2**: Map Python Assign → IR VariableDeclaration/Assignment
  - Extract target variable name
  - Extract value expression
  - Handle multiple assignment (a = b = 1)

- **Subtask 2.2.3**: Map Python Call → IR CallExpression
  - Extract callee function name
  - Extract arguments
  - Handle method calls (obj.method())

- **Subtask 2.2.4**: Map Python If/For/While → IR control structures
  - Extract condition
  - Extract body
  - Map else/elif branches

- **Subtask 2.2.5**: Map other expressions to IR
  - BinOp → BinaryOperation
  - BoolOp → BinaryOperation (with operator)
  - Compare → BinaryOperation
  - Subscript → IndexAccess (later extension)
  - Lambda → FunctionDefinition (later extension)

### Task 2.3: Test AST-to-IR Transformation
- **Subtask 2.3.1**: Write transformation tests for each node type
- **Subtask 2.3.2**: Test line number preservation
- **Subtask 2.3.3**: Test nested structures (functions inside functions, etc.)

---

## Phase 3: Explanation Rules for Python

### Task 3.1: Create Python Explanation Templates
- **Subtask 3.1.1**: Create templates/pythontemplates.ts file
  ```typescript
  export const pythonTemplates = {
    FunctionDefinition: "You define a function named {name} that takes {parameters}",
    VariableDeclaration: "You create a variable called {name} and assign it {value}",
    Assignment: "You assign {value} to {target}",
    CallExpression: "You call the function {callee} with arguments {args}",
    BinaryOperation: "You compute {left} {operator} {right}",
    IfStatement: "If {condition} is true, you execute {body}",
    ForLoop: "You iterate over {iterable}, and for each item you do {body}",
    WhileLoop: "You loop while {condition} is true, doing {body}",
    ReturnStatement: "You return {value}",
    // ... more templates
  };
  ```

- **Subtask 3.1.2**: Handle Python-specific formatting in templates
  - f-strings: "formatted string containing {expressions}"
  - List comprehensions: "create a list where each item is {expression}"
  - Decorators: "apply {name} decorator to function"
  - Lambda: "create anonymous function that does {body}"

### Task 3.2: Implement Template Variable Extraction
- **Subtask 3.2.1**: Create variable extractors for each node type
  - Extract function name, parameters
  - Extract variable names, values
  - Extract operators, operands

- **Subtask 3.2.3**: Implement smart formatting
  - Handle None, True, False
  - Format lists, dicts, sets
  - Handle string quotes appropriately

### Task 3.3: Test Template Rendering
- **Subtask 3.3.1**: Test each template with sample IR nodes
- **Subtask 3.3.2**: Verify output is human-readable
- **Subtask 3.3.3**: Test edge cases (empty bodies, complex expressions)

---

## Phase 4: Integration and Testing

### Task 4.1: Integrate Python Parser into Explanation Engine
- **Subtask 4.1.1**: Register PythonParser in parser factory
- **Subtask 4.1.2**: Connect AST-to-IR converter to engine
- **Subtask 4.1.3**: Wire up template system

### Task 4.2: End-to-End Testing
- **Subtask 4.2.1**: Create integration test with sample Python code
- **Subtask 4.2.2**: Test explainSelection() with various code patterns
- **Subtask 4.2.3**: Verify line-level explanations are accurate

### Task 4.3: Error Case Handling
- **Subtask 4.3.1**: Test with incomplete code (unclosed parenthesis, etc.)
- **Subtask 4.3.2**: Test with syntax errors
- **Subtask 4.3.3**: Verify graceful error messages

---

## Success Criteria
- [x] Python parser successfully parses valid Python code
- [x] AST-to-IR transformation produces correct IR nodes
- [x] All supported Python node types have explanation templates
- [x] Line numbers are correctly preserved in IR
- [x] Integration test passes with sample Python code
- [x] Error handling works for invalid/incomplete code

## Completion Notes (2026-04-25)
- Python parser implemented using `py-ast` npm package
- AST-to-IR converter handles: Module, FunctionDef, AsyncFunctionDef, ClassDef, Assign, AnnAssign, Call, If, For, AsyncFor, While, Return, BinOp, BoolOp, Compare, Name, Constant, arguments, Arg, Import, ImportFrom, Expr, UnaryOp
- Integration with VS Code extension commands complete
- ParserRegistry wired up for language-based parser selection
- All 44 tests passing (38 original + 6 new integration tests)
- py-ast uses `nodeType` property (not `type`) for node identification

## Dependencies
- Plan 1: Project Setup & Core Engine Architecture

## QA Verification
1. Run `npm test` - Python parser tests should pass
2. Run `npm run test:integration` - end-to-end test should pass
3. Test parsing `def foo(x): return x * 2` - should produce IR
4. Test explainSelection with 20-line Python snippet
5. Verify explanations are human-readable and accurate