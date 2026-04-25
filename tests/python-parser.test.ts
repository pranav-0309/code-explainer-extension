// Smoke test for PythonParser
import { describe, it, expect } from 'vitest';
import { PythonParser } from '../src/parsers/python/python-parser.js';

describe('PythonParser', () => {
  const parser = new PythonParser();

  it('should have python as language', () => {
    expect(parser.language).toBe('python');
  });

  it('should parse a simple function definition', async () => {
    const source = 'def foo(x): return x * 2';
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.diagnostics).toHaveLength(0);
    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe('Block');
  });

  it('should parse a function with body', async () => {
    const source = `def foo(x):
    return x * 2`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.ast).toBeDefined();
    expect(result.ast.children).toBeDefined();
    expect(result.ast.children!.length).toBeGreaterThan(0);
  });

  it('should handle empty source', async () => {
    const result = await parser.parse('');

    expect(result.success).toBe(true);
    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe('Block');
  });

  it('should handle syntax errors gracefully', async () => {
    const source = 'def foo(x:'; // Incomplete function
    const result = await parser.parse(source);

    // Should either succeed with partial results or have diagnostics
    expect(result.ast).toBeDefined();
    expect(result.diagnostics).toBeDefined();
  });

  it('should preserve line numbers', async () => {
    const source = `def foo(x):
    return x * 2`;
    const result = await parser.parse(source);

    expect(result.ast.startLine).toBe(1);
    expect(result.ast.endLine).toBeGreaterThanOrEqual(1);
  });

  it('should parse multiple statements', async () => {
    const source = `def foo(x):
    return x * 2

def bar(y):
    return y + 1`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.ast.children!.length).toBe(2);
  });

  it('should parse class definitions', async () => {
    const source = `class Foo:
    def bar(self):
        return 42`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.ast.children![0].type).toBe('ClassDefinition');
  });

  it('should parse imports', async () => {
    const source = 'import os\nfrom sys import path';
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.ast.children!.length).toBe(2);
    expect(result.ast.children![0].type).toBe('Import');
  });

  it('should handle completely invalid syntax', async () => {
    const source = 'def @invalid syntax)';
    const result = await parser.parse(source);

    // Should return error diagnostics but still have AST
    expect(result.ast).toBeDefined();
    expect(result.diagnostics).toBeDefined();
    expect(result.diagnostics!.length).toBeGreaterThan(0);
    expect(result.diagnostics![0].severity).toBe('error');
    expect(result.diagnostics![0].message).toBeTruthy();
  });

  it('should include line and column info in diagnostics', async () => {
    const source = 'def foo(:\n    return x';
    const result = await parser.parse(source);

    expect(result.ast).toBeDefined();
    expect(result.diagnostics).toBeDefined();
    if (result.diagnostics!.length > 0) {
      expect(result.diagnostics![0].line).toBeDefined();
    }
  });

  it('should handle partial parse with warning', async () => {
    const source = 'def foo(x:'; // Incomplete - missing closing paren
    const result = await parser.parse(source);

    // Python parser may recover with partial results
    expect(result.ast).toBeDefined();
    expect(result.diagnostics).toBeDefined();
  });
});