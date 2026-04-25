// IR Node Tests
import { describe, it, expect } from 'vitest';
import { IRBuilder } from '../src/ir/builder.js';
import type { IRNode } from '../src/ir/types.js';

describe('IRBuilder', () => {
  describe('createNode', () => {
    it('should create a basic IR node with type and line range', () => {
      const node = IRBuilder.createNode('Identifier', 1, 1, { name: 'foo' });
      
      expect(node.type).toBe('Identifier');
      expect(node.name).toBe('foo');
      expect(node.startLine).toBe(1);
      expect(node.endLine).toBe(1);
    });

    it('should create node with children', () => {
      const child1 = IRBuilder.createNode('Literal', 1, 1, { name: '1' });
      const child2 = IRBuilder.createNode('Literal', 2, 2, { name: '2' });
      
      const parent = IRBuilder.createNode('Block', 1, 2, { children: [child1, child2] });
      
      expect(parent.type).toBe('Block');
      expect(parent.children).toHaveLength(2);
      expect(parent.children?.[0]?.name).toBe('1');
    });

    it('should create node with metadata', () => {
      const node = IRBuilder.createNode('Assignment', 1, 1, {
        name: 'x',
        metadata: { target: 'x', value: '42' },
      });
      
      expect(node.metadata).toBeDefined();
      expect(node.metadata?.['target']).toBe('x');
      expect(node.metadata?.['value']).toBe('42');
    });

    it('should freeze node to prevent mutation', () => {
      const node = IRBuilder.createNode('Identifier', 1, 1, { name: 'foo' });
      
      expect(Object.isFrozen(node)).toBe(true);
    });
  });

  describe('createFunctionDefinition', () => {
    it('should create a function definition node', () => {
      const body = IRBuilder.createNode('Block', 2, 5);
      const param1 = IRBuilder.createNode('Parameter', 1, 1, { name: 'x' });
      const param2 = IRBuilder.createNode('Parameter', 1, 1, { name: 'y' });
      
      const fn = IRBuilder.createFunctionDefinition(
        'add',
        [param1, param2],
        body,
        1,
        5
      );
      
      expect(fn.type).toBe('FunctionDefinition');
      expect(fn.name).toBe('add');
      expect(fn.parameters).toHaveLength(2);
      expect(fn.startLine).toBe(1);
      expect(fn.endLine).toBe(5);
      expect(fn.isAsync).toBe(false);
      expect(fn.isGenerator).toBe(false);
    });

    it('should support async function flag', () => {
      const body = IRBuilder.createNode('Block', 2, 3);
      const fn = IRBuilder.createFunctionDefinition('fetchData', [], body, 1, 3, true);
      
      expect(fn.isAsync).toBe(true);
    });
  });

  describe('createCallExpression', () => {
    it('should create a call expression node', () => {
      const arg1 = IRBuilder.createNode('Literal', 1, 1, { name: '1' });
      const arg2 = IRBuilder.createNode('Literal', 1, 1, { name: '2' });
      
      const call = IRBuilder.createCallExpression('console.log', [arg1, arg2], 1, 1);
      
      expect(call.type).toBe('CallExpression');
      expect(call.callee).toBe('console.log');
      expect(call.arguments).toHaveLength(2);
    });
  });

  describe('createBinaryOperation', () => {
    it('should create a binary operation node', () => {
      const left = IRBuilder.createNode('Literal', 1, 1, { name: '1' });
      const right = IRBuilder.createNode('Literal', 1, 1, { name: '2' });
      
      const binOp = IRBuilder.createBinaryOperation('+', left, right, 1, 1);
      
      expect(binOp.type).toBe('BinaryOperation');
      expect(binOp.operator).toBe('+');
      expect(binOp.left).toBe(left);
      expect(binOp.right).toBe(right);
    });
  });

  describe('mapLineToNodes', () => {
    it('should map nodes to their line numbers', () => {
      const node1 = IRBuilder.createNode('VariableDeclaration', 1, 2, { name: 'x' });
      const node2 = IRBuilder.createNode('Assignment', 3, 3, { name: 'y' });
      
      const lineMap = IRBuilder.mapLineToNodes([node1, node2]);
      
      expect(lineMap.get(1)).toContain(node1);
      expect(lineMap.get(2)).toContain(node1);
      expect(lineMap.get(3)).toContain(node2);
      expect(lineMap.get(4)).toBeUndefined();
    });
  });
});