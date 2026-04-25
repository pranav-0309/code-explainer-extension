// Integration tests for JavaScript/TypeScript parsers and explanation engine
import { describe, it, expect } from 'vitest';
import { JavaScriptParser } from '../src/parsers/javascript/index.js';
import { TypeScriptParser } from '../src/parsers/typescript/index.js';
import { ExplanationEngine } from '../src/engine/explanation-engine.js';
import { ParserRegistry } from '../src/parsers/parser-registry.js';

describe('Integration: JS/TS Parsers + Explanation Engine', () => {
  const jsParser = new JavaScriptParser();
  const tsParser = new TypeScriptParser();
  const engine = new ExplanationEngine('detailed');
  const registry = new ParserRegistry();

  registry.register('javascript', jsParser);
  registry.register('typescript', tsParser);

  // QA Item 1: Parse arrow function
  it('QA1: should parse and explain arrow function', async () => {
    const source = 'const add = (a, b) => a + b;';
    const parseResult = await jsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();
    expect(parseResult.ast.children!.length).toBeGreaterThan(0);

    const explanation = engine.explainSelection(parseResult.ast, 1, 1);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  // QA Item 2: TS function with type annotations
  it('QA2: should parse TS function with type annotations', async () => {
    const source = `function greet(name: string): string {
  return "Hello, " + name;
}`;
    const parseResult = await tsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();
    expect(parseResult.ast.children!.length).toBeGreaterThan(0);

    const explanation = engine.explainSelection(parseResult.ast, 1, 3);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  // QA Item 3: 20-line JS snippet
  it('QA3: should explain 20-line JS snippet', async () => {
    const source = `const fetchData = async (url) => {
  const response = await fetch(url);
  const data = await response.json();
  return data;
};

const processItems = (items) => {
  return items.map(item => ({
    ...item,
    processed: true
  }));
};`;
    const parseResult = await jsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();

    const explanation = engine.explainSelection(parseResult.ast, 1, 14);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
    expect(explanation.summary).toBeDefined();
  });

  // QA Item 4: 20-line TS snippet
  it('QA4: should explain 20-line TS snippet', async () => {
    const source = `interface User {
  id: number;
  name: string;
  email: string;
}

function getUser(id: number): Promise<User> {
  return fetch(\`/api/users/\${id}\`)
    .then(response => response.json());
}

function processUsers(users: User[]): string[] {
  return users
    .filter(user => user.id > 0)
    .map(user => user.name);
}`;
    const parseResult = await tsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();

    const explanation = engine.explainSelection(parseResult.ast, 1, 18);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  // QA Item 5: Cross-language consistency
  it('QA5: Python and JS function definitions should explain similarly', async () => {
    const { PythonParser } = await import('../src/parsers/python/index.js');
    const pyParser = new PythonParser();

    const pySource = `def foo(x):
    return x * 2`;
    const jsSource = `function foo(x) {
    return x * 2;
}`;

    const pyResult = await pyParser.parse(pySource);
    const jsResult = await jsParser.parse(jsSource);

    expect(pyResult.success).toBe(true);
    expect(jsResult.success).toBe(true);
    expect(pyResult.ast.children?.length).toBeGreaterThan(0);
    expect(jsResult.ast.children?.length).toBeGreaterThan(0);

    // Clear template engine cache to avoid stale results from previous tests
    engine.templateEngine.clearCache();

    const pyExpl = engine.explainNode(pyResult.ast.children![0]);
    const jsExpl = engine.explainNode(jsResult.ast.children![0]);

    // Both should explain function definition - verify names are present
    expect(pyExpl).toContain('foo');
    expect(jsExpl).toContain('foo');
  });

  it('should use ParserRegistry to get JS/TS parsers', () => {
    const jsParserFromReg = registry.getParser('javascript');
    expect(jsParserFromReg).toBeDefined();
    expect(jsParserFromReg?.language).toBe('javascript');

    const tsParserFromReg = registry.getParser('typescript');
    expect(tsParserFromReg).toBeDefined();
    expect(tsParserFromReg?.language).toBe('typescript');
  });

  it('should explain JS class definition', async () => {
    const source = `class Calculator {
  add(a, b) {
    return a + b;
  }
}`;
    const parseResult = await jsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();
    expect(parseResult.ast.children![0].type).toBe('ClassDefinition');

    const explanation = engine.explainSelection(parseResult.ast, 1, 4);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  it('should explain JS async function', async () => {
    const source = `async function fetchData(url) {
  const response = await fetch(url);
  return response.json();
}`;
    const parseResult = await jsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();

    const explanation = engine.explainSelection(parseResult.ast, 1, 4);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  it('should explain TS interface', async () => {
    const source = `interface Person {
  name: string;
  age: number;
}`;
    const parseResult = await tsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();

    const explanation = engine.explainSelection(parseResult.ast, 1, 4);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  it('should explain JS template literal', async () => {
    const source = 'const msg = `Hello, ${name}!`;';
    const parseResult = await jsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();
  });

  it('should explain TS type alias', async () => {
    const source = 'type ID = string | number;';
    const parseResult = await tsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();
  });

  it('should explain JS try-catch', async () => {
    const source = `try {
  riskyOperation();
} catch (error) {
  console.error(error);
}`;
    const parseResult = await jsParser.parse(source);

    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children).toBeDefined();
  });
});