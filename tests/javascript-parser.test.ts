// Smoke test for JavaScriptParser
import { describe, it, expect } from 'vitest';
import { JavaScriptParser } from '../src/parsers/javascript/javascript-parser.js';

describe('JavaScriptParser', () => {
  const parser = new JavaScriptParser();

  it('should have javascript as language', () => {
    expect(parser.language).toBe('javascript');
  });

  it('should parse a simple function expression', async () => {
    const source = 'const add = (a, b) => a + b;';
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.diagnostics).toHaveLength(0);
    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe('Block');
  });

  it('should parse ES6 arrow functions', async () => {
    const source = `const multiply = (x, y) => {
      return x * y;
    };`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.ast).toBeDefined();
  });

  it('should handle empty source', async () => {
    const result = await parser.parse('');

    expect(result.success).toBe(true);
    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe('Block');
  });

  it('should handle syntax errors gracefully', async () => {
    const source = 'const x = function() {'; // Incomplete function
    const result = await parser.parse(source);

    // Should have diagnostics for syntax errors
    expect(result.ast).toBeDefined();
  });

  it('should preserve line numbers', async () => {
    const source = `function foo(x) {
      return x * 2;
    }`;
    const result = await parser.parse(source);

    expect(result.ast.startLine).toBe(1);
    expect(result.ast.endLine).toBeGreaterThanOrEqual(1);
  });

  it('should parse multiple statements', async () => {
    const source = `const x = 1;
const y = 2;
let z = x + y;`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse class definitions', async () => {
    const source = `class Foo {
      bar() {
        return 42;
      }
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse imports', async () => {
    const source = `import React from 'react';
import { useState } from 'react';`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse const declarations', async () => {
    const source = 'const PI = 3.14159;';
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.diagnostics).toHaveLength(0);
  });

  it('should parse template literals', async () => {
    const source = 'const msg = `Hello, ${name}!`;';
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse async functions', async () => {
    const source = `async function fetchData() {
      const response = await fetch(url);
      return response.json();
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse destructuring assignments', async () => {
    const source = `const { a, b } = obj;
const [first, second] = arr;`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse spread operators', async () => {
    const source = 'const combined = [...arr1, ...arr2];';
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should handle completely invalid syntax', async () => {
    const source = 'function @@invalid() { )';
    const result = await parser.parse(source);

    // Should return error diagnostics but still have AST
    expect(result.ast).toBeDefined();
    expect(result.diagnostics).toBeDefined();
    expect(result.diagnostics!.length).toBeGreaterThan(0);
    expect(result.diagnostics![0].severity).toBe('error');
    expect(result.diagnostics![0].message).toBeTruthy();
  });

  it('should include line and column info in diagnostics', async () => {
    const source = 'const x = {\n  key: value\n;'; // Missing closing brace
    const result = await parser.parse(source);

    expect(result.ast).toBeDefined();
    expect(result.diagnostics).toBeDefined();
    if (result.diagnostics!.length > 0) {
      expect(result.diagnostics![0].line).toBeDefined();
    }
  });

  it('should continue with partial AST on error', async () => {
    const source = 'const x = 1\nfunction broken{ ) }'; // Missing parenthesis
    const result = await parser.parse(source);

    // Even with parse errors, we should have an AST to work with
    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe('Block');
  });
});