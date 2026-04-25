// IRNode Factory and Builder
// Utilities for creating and composing IR nodes

import type { IRNode, IRNodeType, IRFunctionDefinition, IRCallExpression, IRBinaryOperation } from './types.js';

export class IRBuilder {

  static createNode(
    type: IRNodeType,
    startLine: number,
    endLine: number,
    options?: {
      name?: string;
      children?: readonly IRNode[];
      metadata?: Record<string, unknown>;
    }
  ): IRNode {
    return Object.freeze({
      type,
      ...(options?.name && { name: options.name }),
      startLine,
      endLine,
      ...(options?.children && { children: options.children }),
      ...(options?.metadata && { metadata: Object.freeze({ ...options.metadata }) }),
    }) as IRNode;
  }

  static createFunctionDefinition(
    name: string,
    parameters: IRNode[],
    body: IRNode,
    startLine: number,
    endLine: number,
    isAsync = false,
    isGenerator = false
  ): IRFunctionDefinition {
    return Object.freeze({
      type: 'FunctionDefinition',
      name,
      parameters,
      body,
      startLine,
      endLine,
      isAsync,
      isGenerator,
    });
  }

  static createCallExpression(
    callee: string,
    arguments_: IRNode[],
    startLine: number,
    endLine: number
  ): IRCallExpression {
    return Object.freeze({
      type: 'CallExpression',
      callee,
      arguments: arguments_,
      startLine,
      endLine,
    });
  }

  static createBinaryOperation(
    operator: string,
    left: IRNode,
    right: IRNode,
    startLine: number,
    endLine: number
  ): IRBinaryOperation {
    return Object.freeze({
      type: 'BinaryOperation',
      operator,
      left,
      right,
      startLine,
      endLine,
    });
  }

  static createVariableDeclaration(
    name: string,
    value: IRNode | undefined,
    startLine: number,
    endLine: number
  ): IRNode {
    return this.createNode('VariableDeclaration', startLine, endLine, {
      name,
      children: value ? [value] : undefined,
    });
  }

  static createAssignment(
    target: string,
    value: IRNode,
    startLine: number,
    endLine: number
  ): IRNode {
    return this.createNode('Assignment', startLine, endLine, {
      name: target,
      children: [value],
    });
  }

  static mapLineToNodes(nodes: readonly IRNode[]): Map<number, IRNode[]> {
    const lineMap = new Map<number, IRNode[]>();
    
    for (const node of nodes) {
      for (let line = node.startLine; line <= node.endLine; line++) {
        const existing = lineMap.get(line) ?? [];
        existing.push(node);
        lineMap.set(line, existing);
      }
    }
    
    return lineMap;
  }
}