// Smoke test for TypeScriptParser
import { describe, it, expect } from 'vitest';
import { TypeScriptParser } from '../src/parsers/typescript/typescript-parser.js';

describe('TypeScriptParser', () => {
  const parser = new TypeScriptParser();

  it('should have typescript as language', () => {
    expect(parser.language).toBe('typescript');
  });

  it('should parse a simple function with type annotations', async () => {
    const source = `function add(a: number, b: number): number {
      return a + b;
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.diagnostics).toHaveLength(0);
    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe('Block');
  });

  it('should parse TypeScript specific syntax', async () => {
    const source = `interface Person {
      name: string;
      age: number;
    }`;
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
    const source = 'const x: string ='; // Incomplete
    const result = await parser.parse(source);

    // Should have diagnostics for syntax errors
    expect(result.ast).toBeDefined();
  });

  it('should preserve line numbers', async () => {
    const source = `function greet(name: string): void {
      console.log("Hello, " + name);
    }`;
    const result = await parser.parse(source);

    expect(result.ast.startLine).toBe(1);
    expect(result.ast.endLine).toBeGreaterThanOrEqual(1);
  });

  it('should parse multiple statements', async () => {
    const source = `const x: number = 1;
const y: number = 2;
let z: number = x + y;`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse enums', async () => {
    const source = `enum Color {
      Red = "red",
      Green = "green",
      Blue = "blue"
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse type aliases', async () => {
    const source = 'type ID = string | number;';
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse generic functions', async () => {
    const source = `function identity<T>(arg: T): T {
      return arg;
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse classes with implements', async () => {
    const source = `interface Serializable {
      serialize(): string;
    }
    class Person implements Serializable {
      serialize(): string {
        return "person";
      }
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse namespaces', async () => {
    const source = `namespace MathUtils {
      export function add(a: number, b: number): number {
        return a + b;
      }
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should parse readonly properties', async () => {
    const source = `class Config {
      readonly name: string = "default";
      constructor(readonly value: number) {}
    }`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });

  it('should strip type annotations and produce valid JS', async () => {
    const source = `const greet: (name: string) => string = (name: string): string => {
      return \`Hello, \${name}\`;
    };`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
    expect(result.diagnostics).toHaveLength(0);
  });

  it('should parse as keyword', async () => {
    const source = `const value: unknown = "hello";
const str = value as string;`;
    const result = await parser.parse(source);

    expect(result.success).toBe(true);
  });
});