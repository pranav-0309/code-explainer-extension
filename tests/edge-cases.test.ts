// Edge case tests for command handlers
import { describe, it, expect } from 'vitest';
import { PythonParser } from '../src/parsers/python/index.js';
import { JavaScriptParser } from '../src/parsers/javascript/index.js';
import { TypeScriptParser } from '../src/parsers/typescript/index.js';
import { ExplanationEngine } from '../src/engine/explanation-engine.js';

// Test binary detection helper directly
function checkBinaryContent(text: string): boolean {
  // Check for null bytes (strong indicator of binary)
  if (text.includes('\x00')) {
    return true;
  }

  // Check ratio of non-printable characters (excluding common whitespace)
  const nonPrintableCount = [...text].filter(char => {
    const code = char.charCodeAt(0);
    // Allow: tab, newline, carriage return, and all printable ASCII (32-126) and Unicode
    return code < 32 && code !== 9 && code !== 10 && code !== 13;
  }).length;

  // If more than 10% of characters are non-printable, consider it binary
  const threshold = 0.1;
  if (text.length > 0 && nonPrintableCount / text.length > threshold) {
    return true;
  }

  return false;
}

describe('Edge Cases', () => {
  const pythonParser = new PythonParser();
  const jsParser = new JavaScriptParser();
  const tsParser = new TypeScriptParser();
  const engine = new ExplanationEngine('detailed');

  describe('Empty selection', () => {
    it('should handle empty string input', async () => {
      const parseResult = await pythonParser.parse('');
      // Empty input may fail parsing but should be handled gracefully
      // The actual empty selection check happens in commands.ts before parsing
      expect(parseResult).toBeDefined();
    });

    it('should handle whitespace-only input', async () => {
      const parseResult = await pythonParser.parse('   \n\n   \t  ');
      // Whitespace-only should also be handled gracefully
      expect(parseResult).toBeDefined();
    });
  });

  describe('Very long lines', () => {
    it('should handle very long lines (>1000 chars)', async () => {
      // Create a line with 1500 characters
      const longLine = 'x'.repeat(1500);
      const parseResult = await pythonParser.parse(longLine);

      // Should still parse (AST may vary but shouldn't crash)
      expect(parseResult).toBeDefined();
    });

    it('should handle multiple long lines', async () => {
      const longLines = ['a'.repeat(1200), 'b'.repeat(800), 'c'.repeat(1500)].join('\n');
      const parseResult = await pythonParser.parse(longLines);
      expect(parseResult).toBeDefined();
    });

    it('should handle long line with unicode', async () => {
      // Unicode characters should not cause issues
      const unicodeLine = '日本語コメント' + 'x'.repeat(980) + '中文';
      const parseResult = await pythonParser.parse(unicodeLine);
      expect(parseResult).toBeDefined();
    });
  });

  describe('Binary content detection', () => {
    it('should detect null bytes as binary', () => {
      expect(checkBinaryContent('hello\x00world')).toBe(true);
      expect(checkBinaryContent('\x00\x00\x00')).toBe(true);
    });

    it('should not flag normal text as binary', () => {
      expect(checkBinaryContent('hello world')).toBe(false);
      expect(checkBinaryContent('console.log("test")')).toBe(false);
    });

    it('should not flag unicode as binary', () => {
      expect(checkBinaryContent('你好世界')).toBe(false);
      expect(checkBinaryContent('こんにちは世界')).toBe(false);
      expect(checkBinaryContent('🎉🚀🌟')).toBe(false);
    });

    it('should not flag normal whitespace as binary', () => {
      expect(checkBinaryContent('hello\nworld\ttab')).toBe(false);
      expect(checkBinaryContent('line1\nline2\nline3')).toBe(false);
    });

    it('should detect high ratio of non-printable chars as binary', () => {
      // Create string with more than 10% non-printable
      const nonPrintable = '\x01\x02\x03\x04\x05\x06\x07\x08\x0b\x0c';
      const text = 'hello world' + nonPrintable.repeat(10);
      expect(checkBinaryContent(text)).toBe(true);
    });

    it('should handle python parser with binary-like content', async () => {
      // This should parse without crashing (even if parse fails)
      const parseResult = await pythonParser.parse('print(\x00hello)');
      expect(parseResult).toBeDefined();
    });
  });

  describe('Unicode handling', () => {
    it('should handle unicode identifiers in Python', async () => {
      // Unicode identifiers are technically valid in Python 3
      const code = '# unicode comments\ndef 函数(): pass';
      const parseResult = await pythonParser.parse(code);
      expect(parseResult).toBeDefined();
    });

    it('should handle unicode in string literals', async () => {
      const code = 'message = "你好世界"';
      const parseResult = await pythonParser.parse(code);
      expect(parseResult.success).toBe(true);
    });

    it('should handle emoji in code', async () => {
      const code = 'flag = "🇺🇸"';
      const parseResult = await pythonParser.parse(code);
      expect(parseResult.success).toBe(true);
    });

    it('should handle emoji identifiers in JS/TS', async () => {
      const code = 'const π = 3.14;';
      const parseResult = await jsParser.parse(code);
      expect(parseResult).toBeDefined();
    });

    it('should handle multiple unicode scripts', async () => {
      const code = `
msg = "English"
msg2 = "日本語"
msg3 = "한국어"
msg4 = "Ελληνικά"
      `;
      const parseResult = await pythonParser.parse(code);
      expect(parseResult.success).toBe(true);
    });
  });

  describe('Explanation truncation', () => {
    it('should generate explanation for long code', async () => {
      const longCode = `
def process_data(items):
    result = []
    for item in items:
        if item > 0:
            result.append(item * 2)
        else:
            result.append(0)
    return result
      `.trim();

      const parseResult = await pythonParser.parse(longCode);
      expect(parseResult.success).toBe(true);

      const explanation = engine.explainSelection(parseResult.ast, 1, 8);
      expect(explanation.lineExplanations.length).toBeGreaterThan(0);
    });
  });

  describe('Parsing Performance', () => {
    it('should parse small JavaScript snippet (<50 chars) under 20ms', async () => {
      const smallSnippet = 'const x = 1;';
      expect(smallSnippet.length).toBeLessThan(50);

      const start = performance.now();
      const result = await jsParser.parse(smallSnippet);
      const parseTime = performance.now() - start;

      expect(result.success).toBe(true);
      expect(parseTime).toBeLessThan(20);
    });

    it('should parse medium JavaScript snippet (~300 chars) under 30ms', async () => {
      const mediumSnippet = `function calculateTotal(items) {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    total += items[i].price * items[i].quantity;
  }
  return total;
}
const items = [
  { price: 10.99, quantity: 2 },
  { price: 5.50, quantity: 3 },
  { price: 15.00, quantity: 1 }
];
console.log(calculateTotal(items));`;
      expect(mediumSnippet.length).toBeGreaterThan(250);
      expect(mediumSnippet.length).toBeLessThan(400);

      const start = performance.now();
      const result = await jsParser.parse(mediumSnippet);
      const parseTime = performance.now() - start;

      expect(result.success).toBe(true);
      expect(parseTime).toBeLessThan(30);
    });

    it('should parse large JavaScript snippet (~1200 chars) under 80ms', async () => {
      const largeSnippet = `class DataProcessor {
  constructor(name) {
    this.name = name;
    this.data = [];
    this.processed = false;
  }

  addItem(item) {
    this.data.push(item);
    this.processed = false;
  }

  process() {
    if (this.data.length === 0) { return null; }
    const results = [];
    for (let i = 0; i < this.data.length; i++) {
      const item = this.data[i];
      const processed = {
        id: item.id || i,
        value: item.value * 2,
        timestamp: new Date().toISOString(),
        metadata: {
          originalIndex: i,
          processedBy: this.name,
          validated: this.validateItem(item)
        }
      };
      results.push(processed);
    }
    this.processed = true;
    return results;
  }

  validateItem(item) {
    return item && item.value !== undefined && item.value !== null;
  }

  getStats() {
    return {
      totalItems: this.data.length,
      processed: this.processed,
      name: this.name
    };
  }
}

const processor = new DataProcessor('MainProcessor');
processor.addItem({ id: 1, value: 100 });
processor.addItem({ id: 2, value: 200 });
processor.addItem({ id: 3, value: 150 });
const results = processor.process();
const stats = processor.getStats();
console.log('Results:', results);
console.log('Stats:', stats);`;
      expect(largeSnippet.length).toBeGreaterThan(1000);
      expect(largeSnippet.length).toBeLessThan(1400);

      const start = performance.now();
      const result = await jsParser.parse(largeSnippet);
      const parseTime = performance.now() - start;

      expect(result.success).toBe(true);
      expect(parseTime).toBeLessThan(80);
    });

    it('should parse small TypeScript snippet (<50 chars) under 20ms', async () => {
      const smallSnippet = 'const x: number = 1;';
      expect(smallSnippet.length).toBeLessThan(50);

      const start = performance.now();
      const result = await tsParser.parse(smallSnippet);
      const parseTime = performance.now() - start;

      expect(result.success).toBe(true);
      expect(parseTime).toBeLessThan(20);
    });

    it('should parse medium TypeScript snippet (~300 chars) under 30ms', async () => {
      const mediumSnippet = `interface Item {
  id: number;
  price: number;
  quantity: number;
}

function calculateTotal(items: Item[]): number {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    total += items[i].price * items[i].quantity;
  }
  return total;
}

const items: Item[] = [
  { id: 1, price: 10.99, quantity: 2 },
  { id: 2, price: 5.50, quantity: 3 },
  { id: 3, price: 15.00, quantity: 1 }
];

console.log(calculateTotal(items));`;
      expect(mediumSnippet.length).toBeGreaterThan(250);
      expect(mediumSnippet.length).toBeLessThan(500);

      const start = performance.now();
      const result = await tsParser.parse(mediumSnippet);
      const parseTime = performance.now() - start;

      expect(result.success).toBe(true);
      expect(parseTime).toBeLessThan(30);
    });

    it('should parse large TypeScript snippet (~1200 chars) under 80ms', async () => {
      const largeSnippet = `interface ProcessedItem {
  id: number;
  value: number;
  timestamp: string;
  metadata: {
    originalIndex: number;
    processedBy: string;
    validated: boolean;
  };
}

class DataProcessor {
  private name: string;
  private data: Item[];
  private processed: boolean;

  constructor(name: string) {
    this.name = name;
    this.data = [];
    this.processed = false;
  }

  addItem(item: Item): void {
    this.data.push(item);
    this.processed = false;
  }

  process(): ProcessedItem[] | null {
    if (this.data.length === 0) { return null; }
    const results: ProcessedItem[] = [];
    for (let i = 0; i < this.data.length; i++) {
      const item = this.data[i];
      const processed: ProcessedItem = {
        id: item.id || i,
        value: item.value * 2,
        timestamp: new Date().toISOString(),
        metadata: {
          originalIndex: i,
          processedBy: this.name,
          validated: this.validateItem(item)
        }
      };
      results.push(processed);
    }
    this.processed = true;
    return results;
  }

  private validateItem(item: Item): boolean {
    return item && item.value !== undefined && item.value !== null;
  }

  getStats(): { totalItems: number; processed: boolean; name: string } {
    return {
      totalItems: this.data.length,
      processed: this.processed,
      name: this.name
    };
  }
}

const processor = new DataProcessor('MainProcessor');
processor.addItem({ id: 1, value: 100 });
processor.addItem({ id: 2, value: 200 });
processor.addItem({ id: 3, value: 150 });
const results = processor.process();
const stats = processor.getStats();
console.log('Results:', results);
console.log('Stats:', stats);`;
      expect(largeSnippet.length).toBeGreaterThan(1000);
      expect(largeSnippet.length).toBeLessThan(2000);

      const start = performance.now();
      const result = await tsParser.parse(largeSnippet);
      const parseTime = performance.now() - start;

      expect(result.success).toBe(true);
      expect(parseTime).toBeLessThan(80);
    });
  });
});
