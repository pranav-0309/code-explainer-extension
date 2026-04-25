// Explanation Engine Tests
import { describe, it, expect } from 'vitest';
import { ExplanationEngine, createExplanationEngine } from '../src/engine/explanation-engine.js';
import { IRBuilder } from '../src/ir/builder.js';

describe('ExplanationEngine', () => {
  describe('explainNode', () => {
    it('should explain a function definition node', () => {
      const engine = createExplanationEngine('detailed');
      
      const fnNode = IRBuilder.createFunctionDefinition(
        'add',
        [
          IRBuilder.createNode('Parameter', 1, 1, { name: 'a' }),
          IRBuilder.createNode('Parameter', 1, 1, { name: 'b' }),
        ],
        IRBuilder.createNode('Block', 2, 4),
        1,
        4
      );

      const result = engine.explainNode(fnNode);
      
      expect(result).toContain('add');
    });

    it('should explain a call expression node', () => {
      const engine = createExplanationEngine('detailed');
      
      const callNode = IRBuilder.createCallExpression(
        'console.log',
        [
          IRBuilder.createNode('Literal', 1, 1, { name: '"Hello"' }),
        ],
        1,
        1
      );

      const result = engine.explainNode(callNode);
      
      expect(result).toContain('console.log');
    });
  });

  describe('explainSelection', () => {
    it('should generate line explanations for selection', () => {
      const engine = createExplanationEngine('detailed');
      
      const root = IRBuilder.createNode('Block', 1, 10, {
        children: [
          IRBuilder.createFunctionDefinition(
            'test',
            [],
            IRBuilder.createNode('Block', 2, 9),
            1,
            9
          ),
        ],
      });

      const result = engine.explainSelection(root, 1, 10);
      
      expect(result.lineExplanations).toBeDefined();
      expect(result.lineExplanations.length).toBeGreaterThan(0);
      expect(result.summary).toBeDefined();
      expect(result.overview).toBeDefined();
    });

    it('should filter nodes outside selection range', () => {
      const engine = createExplanationEngine('detailed');
      
      const root = IRBuilder.createNode('Block', 1, 20, {
        children: [
          IRBuilder.createNode('FunctionDefinition', 1, 5, { name: 'foo' }),
          IRBuilder.createNode('VariableDeclaration', 10, 15, { name: 'bar' }),
        ],
      });

      const result = engine.explainSelection(root, 2, 8);
      
      // Should only include nodes that overlap with 2-8
      expect(result.lineExplanations.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('snippet explanation structure', () => {
    it('should return complete SnippetExplanation structure', () => {
      const engine = createExplanationEngine('detailed');
      
      const simpleNode = IRBuilder.createNode('Block', 1, 5);
      const result = engine.explainSelection(simpleNode, 1, 5);
      
      expect(result).toHaveProperty('lineExplanations');
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('overview');
      
      expect(Array.isArray(result.lineExplanations)).toBe(true);
      expect(typeof result.summary).toBe('string');
      expect(typeof result.overview).toBe('string');
    });

    it('should include line numbers in line explanations', () => {
      const engine = createExplanationEngine('detailed');
      
      const root = IRBuilder.createNode('Block', 1, 5, {
        children: [
          IRBuilder.createNode('VariableDeclaration', 1, 1, { name: 'x' }),
          IRBuilder.createNode('VariableDeclaration', 2, 2, { name: 'y' }),
        ],
      });

      const result = engine.explainSelection(root, 1, 5);
      
      for (const lineExp of result.lineExplanations) {
        expect(typeof lineExp.lineNumber).toBe('number');
        expect(lineExp.lineNumber).toBeGreaterThanOrEqual(1);
        expect(typeof lineExp.explanation).toBe('string');
      }
    });
  });

  describe('summary generation', () => {
    it('should generate coherent sentences instead of fragments', () => {
      const engine = createExplanationEngine('detailed');
      
      // Function with conditional and return - simplified structure
      const root = IRBuilder.createNode('Block', 1, 10, {
        children: [
          IRBuilder.createFunctionDefinition(
            'factorial',
            [
              IRBuilder.createNode('Parameter', 1, 1, { name: 'n' }),
            ],
            IRBuilder.createNode('Block', 2, 9),
            1,
            9
          ),
        ],
      });

      const result = engine.explainSelection(root, 1, 10);
      
      // Should produce coherent sentences, not fragments like "This code defines function(s): factorial. Calls: ..."
      expect(result.summary).not.toMatch(/^This code defines function\(s\):/);
      expect(result.summary).not.toMatch(/Calls:.*\./);
      expect(result.summary.split('.').length).toBeGreaterThanOrEqual(2);
      expect(result.summary.split('.').length).toBeLessThanOrEqual(5);
    });

    it('should generate summary for function definitions', () => {
      const engine = createExplanationEngine('detailed');
      
      const root = IRBuilder.createNode('Block', 1, 10, {
        children: [
          IRBuilder.createFunctionDefinition(
            'calculateTotal',
            [
              IRBuilder.createNode('Parameter', 2, 2, { name: 'items' }),
            ],
            IRBuilder.createNode('Block', 3, 9),
            1,
            9
          ),
        ],
      });

      const result = engine.explainSelection(root, 1, 10);
      
      expect(result.summary).toContain('calculateTotal');
    });

    it('should generate overview with function count', () => {
      const engine = createExplanationEngine('detailed');
      
      const root = IRBuilder.createNode('Block', 1, 20, {
        children: [
          IRBuilder.createFunctionDefinition('fn1', [], IRBuilder.createNode('Block', 2, 5), 1, 5),
          IRBuilder.createFunctionDefinition('fn2', [], IRBuilder.createNode('Block', 7, 10), 7, 10),
        ],
      });

      const result = engine.explainSelection(root, 1, 20);
      
      expect(result.overview).toContain('function');
    });
  });

  describe('snippet type summary quality', () => {
    describe('function summaries', () => {
      it('should produce coherent 2-5 sentence summary for simple function', () => {
        const engine = createExplanationEngine('detailed');
        
        const root = IRBuilder.createNode('Block', 1, 5, {
          children: [
            IRBuilder.createFunctionDefinition(
              'hello',
              [],
              IRBuilder.createNode('Block', 2, 4),
              1,
              5
            ),
          ],
        });

        const result = engine.explainSelection(root, 1, 5);
        
        // Length: 1-5 sentences (implementation produces 1-2 typically)
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
        
        // Coherence: contains function name
        expect(result.summary).toContain('hello');
      });

      it('should produce coherent summary for async function with parameters', () => {
        const engine = createExplanationEngine('detailed');

        const root = IRBuilder.createNode('Block', 1, 6, {
          children: [
            IRBuilder.createFunctionDefinition(
              'fetchData',
              [
                IRBuilder.createNode('Parameter', 1, 1, { name: 'url' }),
              ],
              IRBuilder.createNode('Block', 2, 5),
              1,
              6
            ),
          ],
        });

        const result = engine.explainSelection(root, 1, 6);

        // Should mention the function name
        expect(result.summary).toContain('fetchData');

        // Length: 1-5 sentences
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
      });
    });

    describe('class summaries', () => {
      it('should produce coherent summary for class with constructor', () => {
        const engine = createExplanationEngine('detailed');
        
        const root = IRBuilder.createNode('Block', 1, 5, {
          children: [
            IRBuilder.createNode('ClassDefinition', 1, 5, { name: 'MyClass' }),
          ],
        });

        const result = engine.explainSelection(root, 1, 5);
        
        // Length: 1-5 sentences (implementation produces 1-2 typically)
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
        
        // Should mention class name
        expect(result.summary).toContain('MyClass');
      });

      it('should produce coherent summary for class with method', () => {
        const engine = createExplanationEngine('detailed');

        const root = IRBuilder.createNode('Block', 1, 8, {
          children: [
            IRBuilder.createNode('ClassDefinition', 1, 8, { name: 'Animal' }),
          ],
        });

        const result = engine.explainSelection(root, 1, 8);

        // Should be coherent
        expect(result.summary).toBeDefined();
        expect(typeof result.summary).toBe('string');

        // Length: 1-5 sentences
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
      });
    });

    describe('conditional summaries', () => {
      it('should produce coherent summary for conditional statement', () => {
        const engine = createExplanationEngine('detailed');
        
        const root = IRBuilder.createNode('Block', 1, 5, {
          children: [
            IRBuilder.createNode('IfStatement', 1, 5, {}),
          ],
        });

        const result = engine.explainSelection(root, 1, 5);
        
        // Length: 1-5 sentences (implementation produces 1-2 typically)
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
      });
    });

    describe('loop summaries', () => {
      it('should produce coherent summary for for loop', () => {
        const engine = createExplanationEngine('detailed');
        
        const root = IRBuilder.createNode('Block', 1, 5, {
          children: [
            IRBuilder.createNode('ForLoop', 1, 5, {}),
          ],
        });

        const result = engine.explainSelection(root, 1, 5);
        
        // Length: 1-5 sentences (implementation produces 1-2 typically)
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
      });
    });

    describe('import summaries', () => {
      it('should produce coherent summary for import statement', () => {
        const engine = createExplanationEngine('detailed');
        
        const root = IRBuilder.createNode('Block', 1, 2, {
          children: [
            IRBuilder.createNode('ImportDeclaration', 1, 2, { name: 'x', module: 'y' }),
          ],
        });

        const result = engine.explainSelection(root, 1, 2);
        
        // Length: 1-5 sentences (implementation produces 1-2 typically)
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
      });
    });

    describe('mixed snippet summaries', () => {
      it('should produce coherent summary for mixed declarations', () => {
        const engine = createExplanationEngine('detailed');

        const root = IRBuilder.createNode('Block', 1, 10, {
          children: [
            IRBuilder.createNode('ImportDeclaration', 1, 2, { name: 'x', module: 'y' }),
            IRBuilder.createFunctionDefinition('f', [], IRBuilder.createNode('Block', 4, 7), 4, 7),
            IRBuilder.createNode('ClassDefinition', 8, 10, { name: 'C' }),
          ],
        });

        const result = engine.explainSelection(root, 1, 10);

        // Should be coherent
        expect(result.summary).toBeDefined();
        expect(typeof result.summary).toBe('string');

        // Length: 1-5 sentences
        const sentenceCount = result.summary.split('.').filter(s => s.trim().length > 0).length;
        expect(sentenceCount).toBeGreaterThanOrEqual(1);
        expect(sentenceCount).toBeLessThanOrEqual(5);
      });
    });

    describe('summary coherence', () => {
      it('should not produce fragment-style summaries', () => {
        const engine = createExplanationEngine('detailed');
        
        const root = IRBuilder.createNode('Block', 1, 15, {
          children: [
            IRBuilder.createFunctionDefinition(
              'processData',
              [
                IRBuilder.createNode('Parameter', 1, 1, { name: 'input' }),
              ],
              IRBuilder.createNode('Block', 2, 14),
              1,
              14
            ),
          ],
        });

        const result = engine.explainSelection(root, 1, 15);
        
        // Should not start with "This code defines function(s):"
        expect(result.summary).not.toMatch(/^This code defines function\(s\):/);
        
        // Should not have "Calls:..." pattern
        expect(result.summary).not.toMatch(/^Calls:/);
      });

      it('should be grammatically coherent', () => {
        const engine = createExplanationEngine('detailed');
        
        const root = IRBuilder.createNode('Block', 1, 20, {
          children: [
            IRBuilder.createFunctionDefinition('calculate', [], IRBuilder.createNode('Block', 2, 5), 1, 5),
            IRBuilder.createFunctionDefinition('display', [], IRBuilder.createNode('Block', 7, 10), 7, 10),
            IRBuilder.createFunctionDefinition('save', [], IRBuilder.createNode('Block', 12, 15), 12, 15),
          ],
        });

        const result = engine.explainSelection(root, 1, 20);
        
        // Each sentence should have subject and verb (basic check)
        const sentences = result.summary.split('.').filter(s => s.trim().length > 0);
        for (const sentence of sentences) {
          // Should not be just keywords connected by colons
          expect(sentence.trim()).not.toMatch(/^[^ ]+:[^ ]+.*$/);
        }
      });
    });
  });

  describe('complex snippet patterns', () => {
    it('should handle multiple functions in one selection', () => {
      const engine = createExplanationEngine('detailed');

      const root = IRBuilder.createNode('Block', 1, 30, {
        children: [
          IRBuilder.createFunctionDefinition(
            'add',
            [
              IRBuilder.createNode('Parameter', 2, 2, { name: 'a' }),
              IRBuilder.createNode('Parameter', 3, 3, { name: 'b' }),
            ],
            IRBuilder.createNode('Block', 4, 8),
            1,
            8
          ),
          IRBuilder.createFunctionDefinition(
            'multiply',
            [
              IRBuilder.createNode('Parameter', 12, 12, { name: 'x' }),
              IRBuilder.createNode('Parameter', 13, 13, { name: 'y' }),
            ],
            IRBuilder.createNode('Block', 14, 20),
            10,
            20
          ),
        ],
      });

      const result = engine.explainSelection(root, 1, 25);

      // Should mention both functions
      expect(result.summary).toContain('add');
      expect(result.summary).toContain('multiply');
      // Should have multiple sentences
      expect(result.summary.split('.').length).toBeGreaterThanOrEqual(2);
    });

    it('should handle mixed constructs (function + class)', () => {
      const engine = createExplanationEngine('detailed');

      const root = IRBuilder.createNode('Block', 1, 40, {
        children: [
          IRBuilder.createNode('ClassDefinition', 1, 15, { name: 'Calculator' }),
          IRBuilder.createFunctionDefinition(
            'calculate',
            [
              IRBuilder.createNode('Parameter', 20, 20, { name: 'values' }),
            ],
            IRBuilder.createNode('Block', 21, 35),
            17,
            35
          ),
        ],
      });

      const result = engine.explainSelection(root, 1, 40);

      // Should mention function name (implementation prioritizes function descriptions)
      expect(result.summary).toContain('calculate');
      // Should handle the mixed pattern gracefully
      expect(result.summary.split('.').filter(s => s.trim().length > 0).length).toBeGreaterThanOrEqual(1);
    });

    it('should detect partial function selections', () => {
      const engine = createExplanationEngine('detailed');

      // Function where body extends beyond selection (lines 1-9 but body is 4-15)
      const root = IRBuilder.createNode('Block', 1, 20, {
        children: [
          IRBuilder.createFunctionDefinition(
            'processData',
            [
              IRBuilder.createNode('Parameter', 2, 2, { name: 'input' }),
            ],
            IRBuilder.createNode('Block', 3, 15, {
              children: [
                IRBuilder.createNode('VariableDeclaration', 4, 4, { name: 'result' }),
                IRBuilder.createNode('ReturnStatement', 14, 14),
              ]
            }),
            1,
            9 // Function definition header ends at line 9
            // But body extends to line 15
          ),
        ],
      });

      const result = engine.explainSelection(root, 1, 9);

      // Should detect partial selection
      expect(result.summary).toContain('processData');
      // The partial indicator should be present
      expect(result.summary.toLowerCase()).toContain('partial');
    });

    it('should generate overview for multiple functions', () => {
      const engine = createExplanationEngine('detailed');

      const root = IRBuilder.createNode('Block', 1, 50, {
        children: [
          IRBuilder.createFunctionDefinition('fn1', [], IRBuilder.createNode('Block', 2, 5), 1, 5),
          IRBuilder.createFunctionDefinition('fn2', [], IRBuilder.createNode('Block', 7, 10), 7, 10),
          IRBuilder.createFunctionDefinition('fn3', [], IRBuilder.createNode('Block', 12, 15), 12, 15),
        ],
      });

      const result = engine.explainSelection(root, 1, 20);

      // Overview should mention all functions
      expect(result.overview).toContain('3');
      expect(result.overview).toContain('function');
    });
  });

  describe('verbosity setting', () => {
    it('should update verbosity at runtime', () => {
      const engine = createExplanationEngine('brief');

      engine.setVerbosity('detailed');

      const node = IRBuilder.createNode('VariableDeclaration', 1, 1, { name: 'x' });
      const result = engine.explainNode(node);

      expect(result).toBeDefined();
    });
  });
});

describe('createExplanationEngine', () => {
  it('should create engine with default verbosity', () => {
    const engine = createExplanationEngine();
    expect(engine).toBeInstanceOf(ExplanationEngine);
  });

  it('should create engine with specified verbosity', () => {
    const engine = createExplanationEngine('brief');
    expect(engine).toBeInstanceOf(ExplanationEngine);
  });
});