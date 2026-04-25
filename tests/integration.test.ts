// Integration test: Python parser to explanation flow
import { describe, it, expect } from 'vitest';
import { PythonParser } from '../src/parsers/python/python-parser.js';
import { ExplanationEngine } from '../src/engine/explanation-engine.js';
import { ParserRegistry } from '../src/parsers/parser-registry.js';

describe('Integration: Python Parser + Explanation Engine', () => {
  const parser = new PythonParser();
  const engine = new ExplanationEngine('detailed');
  const registry = new ParserRegistry();

  registry.register('python', parser);

  it('should explain a simple function', async () => {
    const source = `def greet(name):
    return "Hello, " + name`;

    const parseResult = await parser.parse(source);
    expect(parseResult.success).toBe(true);

    const explanation = engine.explainSelection(parseResult.ast, 1, 2);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
    expect(explanation.summary).toContain('greet');
  });

  it('should explain a function call', async () => {
    const source = `result = print("Hello")`;

    const parseResult = await parser.parse(source);
    expect(parseResult.success).toBe(true);

    const explanation = engine.explainSelection(parseResult.ast, 1, 1);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  it('should explain multiple functions', async () => {
    const source = `def add(a, b):
    return a + b

def multiply(a, b):
    return a * b`;

    const parseResult = await parser.parse(source);
    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children?.length).toBe(2);

    const explanation = engine.explainSelection(parseResult.ast, 1, 5);
    expect(explanation.summary).toContain('add');
    expect(explanation.summary).toContain('multiply');
  });

  it('should use ParserRegistry to get Python parser', () => {
    const pyParser = registry.getParser('python');
    expect(pyParser).toBeDefined();
    expect(pyParser?.language).toBe('python');

    const jsParser = registry.getParser('javascript');
    expect(jsParser).toBeUndefined(); // Not implemented yet
  });

  it('should handle class definitions', async () => {
    const source = `class Calculator:
    def add(self, a, b):
        return a + b`;

    const parseResult = await parser.parse(source);
    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children?.[0].type).toBe('ClassDefinition');
    expect(parseResult.ast.children?.[0].name).toBe('Calculator');

    const explanation = engine.explainSelection(parseResult.ast, 1, 3);
    expect(explanation.lineExplanations.length).toBeGreaterThan(0);
  });

  it('should generate overview for imports', async () => {
    const source = `import os
from sys import path`;

    const parseResult = await parser.parse(source);
    expect(parseResult.success).toBe(true);
    expect(parseResult.ast.children?.length).toBe(2);
    expect(parseResult.ast.children?.[0].type).toBe('Import');
    expect(parseResult.ast.children?.[0].name).toBe('os');

    const explanation = engine.explainSelection(parseResult.ast, 1, 2);
    expect(explanation.overview).toContain('2 module(s)');
  });
});