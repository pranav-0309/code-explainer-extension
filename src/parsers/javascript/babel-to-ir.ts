// Babel AST to IR Converter for JavaScript
// Maps Babel ESTree nodes to language-agnostic IR nodes

import { IRBuilder } from '../../ir/builder.js';
import type { IRNode, IRNodeType, IRBranch, IRLoop } from '../../ir/types.js';

/**
 * Babel ESTree AST node type - flexible type for Babel parser output
 */
export type BabelESTreeNode = {
  type: string;
  start?: number;
  end?: number;
  loc?: {
    start: { line: number; column: number };
    end: { line: number; column: number };
  };
  [key: string]: unknown;
};

/**
 * Helper to safely get string property from node
 */
function getStringProperty(node: BabelESTreeNode, key: string): string {
  const val = node[key];
  return typeof val === 'string' ? val : '';
}

/**
 * Helper to safely get nested string property
 */
function getNestedString(obj: unknown, ...keys: string[]): string {
  let current: unknown = obj;
  for (const key of keys) {
    if (current && typeof current === 'object') {
      current = (current as Record<string, unknown>)[key];
    } else {
      return '';
    }
  }
  return typeof current === 'string' ? current : '';
}

/**
 * Converter from Babel ESTree AST to IR
 */
export class BabelASTToIRConverter {
  /**
   * Convert a Babel Program node to IR Block
   */
  convertProgram(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;

    const body = (node.body as BabelESTreeNode[] | undefined) ?? [];
    const children = body
      .filter((n): n is BabelESTreeNode => typeof n === 'object' && n !== null)
      .map((n) => this.convert(n));

    return IRBuilder.createNode('Block', startLine, endLine, { children });
  }

  /**
   * Convert a Babel AST node to IR node
   */
  convert(node: BabelESTreeNode): IRNode {
    const nodeType = node.type;
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;

    switch (nodeType) {
      case 'Program':
        return this.convertProgram(node);
      case 'FunctionDeclaration':
        return this.convertFunctionDeclaration(node);
      case 'ArrowFunctionExpression':
        return this.convertArrowFunction(node);
      case 'VariableDeclaration':
        return this.convertVariableDeclaration(node);
      case 'ExpressionStatement':
        return this.convertExpressionStatement(node);
      case 'CallExpression':
        return this.convertCallExpression(node);
      case 'MemberExpression':
        return this.convertMemberExpression(node);
      case 'Identifier':
        return this.convertIdentifier(node);
      case 'StringLiteral':
      case 'NumericLiteral':
      case 'BooleanLiteral':
      case 'NullLiteral':
        return this.convertLiteral(node);
      case 'BinaryExpression':
      case 'LogicalExpression':
        return this.convertBinaryExpression(node);
      case 'UnaryExpression':
        return this.convertUnaryExpression(node);
      case 'AssignmentExpression':
        return this.convertAssignmentExpression(node);
      case 'IfStatement':
        return this.convertIfStatement(node);
      case 'BlockStatement':
        return this.convertBlockStatement(node);
      case 'WhileStatement':
        return this.convertWhileStatement(node);
      case 'ForStatement':
        return this.convertForStatement(node);
      case 'ForInStatement':
      case 'ForOfStatement':
        return this.convertForInOfStatement(node);
      case 'ReturnStatement':
        return this.convertReturnStatement(node);
      case 'ClassDeclaration':
        return this.convertClassDeclaration(node);
      case 'MethodDefinition':
        return this.convertMethodDefinition(node);
      case 'ImportDeclaration':
        return this.convertImportDeclaration(node);
      case 'ExportNamedDeclaration':
      case 'ExportDefaultDeclaration':
        return this.convertExportDeclaration(node);
      case 'ArrayExpression':
        return this.convertArrayExpression(node);
      case 'ObjectExpression':
        return this.convertObjectExpression(node);
      case 'TemplateLiteral':
        return this.convertTemplateLiteral(node);
      case 'NewExpression':
        return this.convertNewExpression(node);
      case 'TryStatement':
        return this.convertTryStatement(node);
      // TypeScript-specific node types
      case 'TSInterfaceDeclaration':
      case 'TSTypeAliasDeclaration':
      case 'TSEnumDeclaration':
      case 'TSDeclareFunction':
      case 'TSModuleDeclaration':
        return this.convertGeneric(node, startLine, endLine);
      default:
        return this.convertGeneric(node, startLine, endLine);
    }
  }

  // Convert FunctionDeclaration to IR FunctionDefinition
  private convertFunctionDeclaration(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const name = getNestedString(node, 'id', 'name') || 'anonymous';
    const params = (node.params as BabelESTreeNode[] ?? []).map((p) => this.convert(p));
    const body = node.body ? this.convert(node.body as BabelESTreeNode) : IRBuilder.createNode('Block', startLine, endLine, {});

    return IRBuilder.createFunctionDefinition(name, params, body, startLine, endLine, false);
  }

  // Convert ArrowFunctionExpression to IR FunctionDefinition
  private convertArrowFunction(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const params = (node.params as BabelESTreeNode[] ?? []).map((p) => this.convert(p));
    const body = node.body ? this.convert(node.body as BabelESTreeNode) : IRBuilder.createNode('Block', startLine, endLine, {});

    return IRBuilder.createFunctionDefinition('anonymous', params, body, startLine, endLine, node.async === true);
  }

  // Convert VariableDeclaration to IR VariableDeclaration or Block
  private convertVariableDeclaration(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const declarations = node.declarations as BabelESTreeNode[] ?? [];

    if (declarations.length === 1) {
      const decl = declarations[0]!;
      const varName = getNestedString(decl, 'id', 'name') || 'unknown';
      const init = decl.init ? this.convert(decl.init as BabelESTreeNode) : IRBuilder.createNode('Literal', startLine, endLine, { name: '' });
      return IRBuilder.createVariableDeclaration(varName, init, startLine, endLine);
    }

    // Multiple declarations - create a Block with multiple VariableDeclarations
    const children = declarations.map((d) => {
      const dName = getNestedString(d, 'id', 'name') || 'unknown';
      const dInit = d.init ? this.convert(d.init as BabelESTreeNode) : IRBuilder.createNode('Literal', startLine, endLine, { name: '' });
      return IRBuilder.createVariableDeclaration(dName, dInit, startLine, endLine);
    });

    return IRBuilder.createNode('Block', startLine, endLine, { children });
  }

  // Convert CallExpression to IR CallExpression
  private convertCallExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const calleeNode = node.callee as BabelESTreeNode;
    const callee = this.getCalleeName(calleeNode);
    const args = (node.arguments as BabelESTreeNode[] ?? []).map((a) => this.convert(a));

    return IRBuilder.createCallExpression(callee, args, startLine, endLine);
  }

  // Get the callee name from MemberExpression or Identifier
  private getCalleeName(callee: BabelESTreeNode): string {
    if (callee.type === 'Identifier') {
      return getStringProperty(callee, 'name');
    }
    if (callee.type === 'MemberExpression') {
      const obj = callee.object as BabelESTreeNode;
      const prop = callee.property as BabelESTreeNode;
      const objName = this.getCalleeName(obj);
      const propName = getNestedString(prop, 'name') || getNestedString(prop, 'value') || 'unknown';
      return `${objName}.${propName}`;
    }
    return 'unknown';
  }

  // Convert BinaryExpression and LogicalExpression to IR BinaryOperation
  private convertBinaryExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const operator = getStringProperty(node, 'operator') || 'unknown';
    const left = this.convert(node.left as BabelESTreeNode);
    const right = this.convert(node.right as BabelESTreeNode);

    return IRBuilder.createBinaryOperation(operator, left, right, startLine, endLine);
  }

  // Convert Identifier to IR Identifier
  private convertIdentifier(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const name = getStringProperty(node, 'name') || 'unknown';

    return IRBuilder.createNode('Identifier', startLine, endLine, { name });
  }

  // Convert Literal nodes to IR Literal
  private convertLiteral(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const value = node.value;
    const strValue = value !== undefined && value !== null ? String(value) : '';

    return IRBuilder.createNode('Literal', startLine, endLine, { name: strValue });
  }

  // Convert ReturnStatement to IR ReturnStatement
  private convertReturnStatement(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const value = node.argument ? this.convert(node.argument as BabelESTreeNode) : IRBuilder.createNode('Literal', startLine, endLine, { name: '' });

    return {
      type: 'ReturnStatement',
      startLine,
      endLine,
      children: value ? [value] : undefined,
    };
  }

  // Convert IfStatement to IR IfStatement
  private convertIfStatement(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const condition = this.convert(node.test as BabelESTreeNode);
    const body = this.convert(node.consequent as BabelESTreeNode);
    const elseBody = node.alternate ? this.convert(node.alternate as BabelESTreeNode) : undefined;

    const branch: IRBranch = {
      condition,
      body,
      elseBody,
    };

    return {
      type: 'IfStatement',
      ...branch,
      startLine,
      endLine,
    };
  }

  // Convert BlockStatement to IR Block
  private convertBlockStatement(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const body = (node.body as BabelESTreeNode[] ?? []).map((s) => this.convert(s));

    return IRBuilder.createNode('Block', startLine, endLine, { children: body });
  }

  // Convert WhileStatement to IR Loop
  private convertWhileStatement(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const condition = this.convert(node.test as BabelESTreeNode);
    const body = this.convert(node.body as BabelESTreeNode);

    const loop: IRLoop = {
      type: 'Loop',
      condition,
      body,
      startLine,
      endLine,
    };

    return loop;
  }

  // Convert ForStatement to IR Loop
  private convertForStatement(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const init = node.init ? this.convert(node.init as BabelESTreeNode) : undefined;
    const condition = node.test ? this.convert(node.test as BabelESTreeNode) : undefined;
    const update = node.update ? this.convert(node.update as BabelESTreeNode) : undefined;
    const body = this.convert(node.body as BabelESTreeNode);

    const loop: IRLoop = {
      type: 'Loop',
      init,
      condition,
      update,
      body,
      startLine,
      endLine,
    };

    return loop;
  }

  // Convert ForInStatement and ForOfStatement to IR Loop
  private convertForInOfStatement(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const left = node.left ? this.convert(node.left as BabelESTreeNode) : undefined;
    const right = this.convert(node.right as BabelESTreeNode);
    const body = this.convert(node.body as BabelESTreeNode);

    const loop: IRLoop = {
      type: 'Loop',
      init: left,
      condition: right, // Use condition slot to hold the iterable for for-of
      body,
      startLine,
      endLine,
    };

    return loop;
  }

  // Convert ClassDeclaration to IR ClassDefinition
  private convertClassDeclaration(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const name = getNestedString(node, 'id', 'name') || 'AnonymousClass';
    const body = this.convert(node.body as BabelESTreeNode);

    return IRBuilder.createNode('ClassDefinition', startLine, endLine, { name, children: [body] });
  }

  // Convert MethodDefinition to IR FunctionDefinition
  private convertMethodDefinition(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const name = getNestedString(node, 'key', 'name') || 'anonymous';
    const methodValue = node.value as BabelESTreeNode | undefined;
    const params = methodValue?.params as BabelESTreeNode[] ?? [];
    const parameters = params.map((p) => this.convert(p));
    const body = methodValue?.body ? this.convert(methodValue.body as BabelESTreeNode) : IRBuilder.createNode('Block', startLine, endLine, {});

    return IRBuilder.createFunctionDefinition(name, parameters, body, startLine, endLine);
  }

  // Convert ImportDeclaration to IR Import
  private convertImportDeclaration(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const source = getNestedString(node, 'source', 'value') || 'unknown';
    const specifiers = (node.specifiers as BabelESTreeNode[] ?? []).map((s) => {
      const local = getNestedString(s, 'local', 'name') || 'unknown';
      return local;
    }).join(', ');

    return IRBuilder.createNode('Import', startLine, endLine, { name: `${specifiers} from '${source}'` });
  }

  // Convert Export declarations to IR Block
  private convertExportDeclaration(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const declaration = node.declaration ? this.convert(node.declaration as BabelESTreeNode) : undefined;

    return IRBuilder.createNode('Block', startLine, endLine, { children: declaration ? [declaration] : [] });
  }

  // Convert ExpressionStatement - unwrap to inner expression
  private convertExpressionStatement(node: BabelESTreeNode): IRNode {
    return node.expression ? this.convert(node.expression as BabelESTreeNode) : IRBuilder.createNode('Block', 1, 1, {});
  }

  // Convert MemberExpression to IR Identifier
  private convertMemberExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const object = this.convert(node.object as BabelESTreeNode);
    const property = this.convert(node.property as BabelESTreeNode);

    return IRBuilder.createNode('Identifier', startLine, endLine, { name: `${getNestedString(object, 'name') || 'obj'}.${getNestedString(property, 'name') || 'prop'}` });
  }

  // Convert UnaryExpression to IR BinaryOperation
  private convertUnaryExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const operator = getStringProperty(node, 'operator');
    const argument = this.convert(node.argument as BabelESTreeNode);
    const zero = IRBuilder.createNode('Literal', startLine, endLine, { name: '0' });

    return IRBuilder.createBinaryOperation(operator, argument, zero, startLine, endLine);
  }

  // Convert AssignmentExpression to IR Assignment
  private convertAssignmentExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const target = node.left ? this.convert(node.left as BabelESTreeNode) : IRBuilder.createNode('Identifier', startLine, endLine, { name: 'unknown' });
    const value = node.right ? this.convert(node.right as BabelESTreeNode) : IRBuilder.createNode('Literal', startLine, endLine, { name: '' });
    const targetName = getNestedString(target, 'name') || 'unknown';

    return IRBuilder.createAssignment(targetName, value, startLine, endLine);
  }

  // Convert ArrayExpression to IR Block (as array literal)
  private convertArrayExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const elements = (node.elements as BabelESTreeNode[] ?? []).map((e) => e ? this.convert(e) : IRBuilder.createNode('Literal', startLine, endLine, { name: '' }));

    return IRBuilder.createNode('Block', startLine, endLine, { children: elements });
  }

  // Convert ObjectExpression to IR Block (as object literal)
  private convertObjectExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const properties = (node.properties as BabelESTreeNode[] ?? []).map((p) => {
      const key = getNestedString(p, 'key', 'name') || 'unknown';
      const value = p.value ? this.convert(p.value as BabelESTreeNode) : IRBuilder.createNode('Literal', startLine, endLine, { name: '' });
      return IRBuilder.createVariableDeclaration(key, value, startLine, endLine);
    });

    return IRBuilder.createNode('Block', startLine, endLine, { children: properties });
  }

  // Convert TemplateLiteral to IR Literal
  private convertTemplateLiteral(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const quasis = (node.quasis as BabelESTreeNode[] ?? []).map((q) => getNestedString(q, 'value', 'cooked')).join('');
    // expressions are not fully supported in IR, just capture the template string
    return IRBuilder.createNode('Literal', startLine, endLine, { name: `\`${quasis}\`` });
  }

  // Convert NewExpression to IR CallExpression
  private convertNewExpression(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const callee = this.getCalleeName(node.callee as BabelESTreeNode);
    const args = (node.arguments as BabelESTreeNode[] ?? []).map((a) => this.convert(a));

    return IRBuilder.createCallExpression(`new ${callee}`, args, startLine, endLine);
  }

  // Convert TryStatement to IR node
  private convertTryStatement(node: BabelESTreeNode): IRNode {
    const startLine = node.loc?.start.line ?? 1;
    const endLine = node.loc?.end.line ?? startLine;
    const body = node.block ? this.convert(node.block as BabelESTreeNode) : IRBuilder.createNode('Block', startLine, endLine, {});
    const handler = node.handler ? this.convert(node.handler as BabelESTreeNode) : undefined;

    return IRBuilder.createNode('Block', startLine, endLine, {
      metadata: {
        tryBody: body,
        catchHandler: handler,
      },
    });
  }

  // Generic fallback converter for unhandled node types
  private convertGeneric(node: BabelESTreeNode, startLine: number, endLine: number): IRNode {
    const children: IRNode[] = [];

    for (const [, value] of Object.entries(node)) {
      if (value && typeof value === 'object') {
        if (Array.isArray(value)) {
          for (const item of value) {
            if (item && typeof item === 'object' && 'type' in item) {
              children.push(this.convert(item as BabelESTreeNode));
            }
          }
        } else if ('type' in value) {
          children.push(this.convert(value as BabelESTreeNode));
        }
      }
    }

    return IRBuilder.createNode(node.type as IRNodeType ?? 'Block', startLine, endLine, { children });
  }
}