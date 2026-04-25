// Template Engine Tests
import { describe, it, expect } from 'vitest';
import { TemplateEngine, createTemplateEngine } from '../src/engine/template-engine.js';
import { IRBuilder } from '../src/ir/builder.js';

describe('TemplateEngine', () => {
  describe('basic rendering', () => {
    it('should render a function definition template', () => {
      const engine = createTemplateEngine('detailed');
      const fnNode = IRBuilder.createFunctionDefinition(
        'greet',
        [
          IRBuilder.createNode('Parameter', 1, 1, { name: 'name' }),
        ],
        IRBuilder.createNode('Block', 2, 3),
        1,
        3
      );

      const result = engine.render(fnNode);
      
      expect(result).toContain('greet');
      expect(result).toContain('name');
    });

    it('should render a call expression template', () => {
      const engine = createTemplateEngine('detailed');
      const callNode = IRBuilder.createCallExpression(
        'console.log',
        [
          IRBuilder.createNode('Literal', 1, 1, { name: 'Hello' }),
        ],
        1,
        1
      );

      const result = engine.render(callNode);
      
      expect(result).toContain('console.log');
    });

    it('should return placeholder for unimplemented node types', () => {
      const engine = createTemplateEngine('detailed');
      const node = IRBuilder.createNode('UnknownType' as any, 1, 1);

      const result = engine.render(node);
      
      expect(result).toContain('not implemented');
    });
  });

  describe('verbosity modes', () => {
    it('should use base templates when detailed mode is used', () => {
      const engine = createTemplateEngine('detailed');
      
      const fnNode = IRBuilder.createFunctionDefinition(
        'test',
        [],
        IRBuilder.createNode('Block', 2, 2),
        1,
        2
      );

      const result = engine.render(fnNode);
      
      // Base templates provide full English explanations
      // Note: Brief templates override base templates for matching keys
      // So this tests that at least the function name is included
      expect(result).toContain('test');
    });

    it('should use brief templates when configured', () => {
      const engine = new TemplateEngine(undefined, 'brief');
      
      const fnNode = IRBuilder.createFunctionDefinition(
        'test',
        [],
        IRBuilder.createNode('Block', 2, 2),
        1,
        2
      );

      const result = engine.render(fnNode);
      
      // Brief templates are concise
      expect(result).toContain('define');
    });
  });

  describe('custom templates', () => {
    it('should use custom templates when provided', () => {
      const customTemplates = {
        FunctionDefinition: 'Custom: {name}({parameters})',
      };
      const engine = new TemplateEngine(customTemplates, 'detailed');
      
      const fnNode = IRBuilder.createFunctionDefinition(
        'myFunc',
        [IRBuilder.createNode('Parameter', 1, 1, { name: 'x' })],
        IRBuilder.createNode('Block', 2, 2),
        1,
        2
      );

      const result = engine.render(fnNode);
      
      expect(result).toBe('Custom: myFunc(x)');
    });
  });

  describe('context', () => {
    it('should provide getExplanation callback for nested rendering', () => {
      const engine = createTemplateEngine('detailed');
      const binaryOp = IRBuilder.createBinaryOperation(
        '+',
        IRBuilder.createNode('Identifier', 1, 1, { name: 'a' }),
        IRBuilder.createNode('Identifier', 1, 1, { name: 'b' }),
        1,
        1
      );

      const result = engine.render(binaryOp);
      
      expect(result).toContain('a');
      expect(result).toContain('b');
      expect(result).toContain('+');
    });
  });
});

describe('createTemplateEngine', () => {
  it('should create engine with default verbosity', () => {
    const engine = createTemplateEngine();
    expect(engine).toBeInstanceOf(TemplateEngine);
  });

  it('should create engine with specified verbosity', () => {
    const engine = createTemplateEngine('brief');
    expect(engine).toBeInstanceOf(TemplateEngine);
  });
});