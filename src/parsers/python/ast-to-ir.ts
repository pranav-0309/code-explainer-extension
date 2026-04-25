// Python AST to IR Converter
// Converts Python AST nodes from py-ast to IR nodes
// py-ast uses lineno/end_lineno (not start.line/end.line)

import type { IRNode, IRNodeType, IRBranch, IRLoop } from '../../ir/index.js';
import { IRBuilder } from '../../ir/builder.js';

// py-ast node structure
export type PythonASTNode = {
  readonly type: string;
  readonly lineno: number;
  readonly end_lineno?: number;
  readonly col_offset?: number;
  readonly end_col_offset?: number;
  readonly _fields?: readonly string[];
  readonly [key: string]: unknown;
};

export class PythonASTToIRConverter {
  constructor() {}

  /**
   * Get line info from a Python AST node
   */
  private getLineInfo(node: PythonASTNode): { startLine: number; endLine: number } {
    const startLine = node.lineno ?? 1;
    const endLine = node.end_lineno ?? startLine;
    return { startLine, endLine };
  }

  /**
   * Get a child node by field name
   */
  private getChild(node: PythonASTNode, field: string): PythonASTNode | undefined {
    const value = node[field];
    if (value === undefined || value === null) return undefined;
    if (typeof value === 'object' && !Array.isArray(value)) return value as PythonASTNode;
    return undefined;
  }

  /**
   * Get children nodes by field name (for array fields)
   */
  private getChildren(node: PythonASTNode, field: string): PythonASTNode[] {
    const value = node[field];
    if (!value) return [];
    if (Array.isArray(value)) {
      return value.filter((v): v is PythonASTNode => typeof v === 'object' && v !== null);
    }
    if (typeof value === 'object') return [value as PythonASTNode];
    return [];
  }

  /**
   * Convert a Python AST node to an IR node
   */
  convert(node: PythonASTNode): IRNode {
    const nodeType = node.nodeType;

    switch (nodeType) {
      case 'Module':
        return this.convertModule(node);
      case 'FunctionDef':
      case 'AsyncFunctionDef':
        return this.convertFunctionDef(node);
      case 'Assign':
        return this.convertAssign(node);
      case 'AnnAssign':
        return this.convertAnnAssign(node);
      case 'Call':
        return this.convertCall(node);
      case 'If':
        return this.convertIf(node);
      case 'For':
      case 'AsyncFor':
        return this.convertFor(node);
      case 'While':
        return this.convertWhile(node);
      case 'Return':
        return this.convertReturn(node);
      case 'BinOp':
        return this.convertBinOp(node);
      case 'BoolOp':
        return this.convertBoolOp(node);
      case 'Compare':
        return this.convertCompare(node);
      case 'Name':
        return this.convertName(node);
      case 'Constant':
      case 'Num':
      case 'Str':
      case 'Bytes':
        return this.convertConstant(node);
      case 'arguments':
        return this.convertArguments(node);
      case 'Arg':
        return this.convertArg(node);
      case 'Import':
      case 'ImportFrom':
        return this.convertImport(node);
      case 'ClassDef':
        return this.convertClassDef(node);
      case 'Expr':
        return this.convertExpr(node);
      case 'UnaryOp':
        return this.convertUnaryOp(node);
      default:
        return this.convertGeneric(node);
    }
  }

  /**
   * Convert Module node to Block
   */
  private convertModule(node: PythonASTNode): IRNode {
    const body = this.getChildren(node, 'body');
    const children = body.map((child) => this.convert(child));
    const { startLine, endLine } = this.getLineInfo(node);
    // If endLine equals startLine, try to get better range from children
    const actualEndLine = children.length > 0 && children[children.length - 1]!.endLine > endLine
      ? children[children.length - 1]!.endLine
      : endLine;
    return IRBuilder.createNode('Block', startLine, actualEndLine, { children });
  }

  /**
   * Convert FunctionDef node to FunctionDefinition
   */
  private convertFunctionDef(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const name = (node.name as string) ?? 'anonymous';
    // py-ast uses 'args' property, not 'arguments'
    const argsNode = this.getChild(node, 'args');
    // Extract individual Arg nodes from the arguments container
    const parameters: IRNode[] = [];
    if (argsNode) {
      const args = this.getChildren(argsNode, 'args');
      for (const arg of args) {
        parameters.push(this.convert(arg));
      }
    }
    const bodyNode = this.getChild(node, 'body');
    const body = bodyNode ? this.convert(bodyNode) : IRBuilder.createNode('Block', startLine, endLine);
    const isAsync = node.nodeType === 'AsyncFunctionDef';

    return IRBuilder.createFunctionDefinition(
      name,
      parameters,
      body,
      startLine,
      endLine,
      isAsync
    );
  }

  /**
   * Convert Assign node to VariableDeclaration
   */
  private convertAssign(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const targets = this.getChildren(node, 'targets');
    const value = this.getChild(node, 'value');

    if (targets.length !== 1) {
      const targetNames = targets.map((t) => {
        if (t.nodeType === 'Name') return t.id as string;
        return this.convert(t);
      });
      const valueNode = value ? this.convert(value) : IRBuilder.createNode('Literal', startLine, endLine);
      return IRBuilder.createAssignment(
        targetNames.join(', '),
        valueNode,
        startLine,
        endLine
      );
    }

    const target = targets[0]!;
    if (target.nodeType === 'Name') {
      const varName = target.id as string;
      const valueNode = value ? this.convert(value) : IRBuilder.createNode('Literal', startLine, endLine);
      return IRBuilder.createVariableDeclaration(varName, valueNode, startLine, endLine);
    }

    const valueNode = value ? this.convert(value) : IRBuilder.createNode('Literal', startLine, endLine);
    return IRBuilder.createAssignment(this.convert(target).name ?? 'unknown', valueNode, startLine, endLine);
  }

  /**
   * Convert AnnAssign node (annotated assignment) to VariableDeclaration
   */
  private convertAnnAssign(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const target = this.getChild(node, 'target');
    const value = this.getChild(node, 'value');

    const varName = target?.nodeType === 'Name' ? (target.id as string) : 'unknown';
    const valueNode = value ? this.convert(value) : IRBuilder.createNode('Literal', startLine, endLine);
    return IRBuilder.createVariableDeclaration(varName, valueNode, startLine, endLine);
  }

  /**
   * Convert Call node to CallExpression
   */
  private convertCall(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const func = this.getChild(node, 'func');
    const args = this.getChildren(node, 'args');

    const callee = func?.nodeType === 'Name' ? (func.id as string) : 'unknown';
    const arguments_ = args.map((arg) => this.convert(arg));

    return IRBuilder.createCallExpression(callee, arguments_, startLine, endLine);
  }

  /**
   * Convert If node to IfStatement
   */
  private convertIf(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const test = this.getChild(node, 'test');
    const body = this.getChildren(node, 'body');
    const orelse = this.getChildren(node, 'orelse');

    const condition = test ? this.convert(test) : IRBuilder.createNode('Literal', startLine, endLine);
    const bodyBlock = IRBuilder.createNode(
      'Block',
      body[0]?.lineno ?? startLine,
      body[body.length - 1]?.end_lineno ?? endLine,
      { children: body.map((b) => this.convert(b)) }
    );
    const elseBody = orelse.length > 0
      ? IRBuilder.createNode(
          'Block',
          orelse[0]!.lineno,
          orelse[orelse.length - 1]!.end_lineno ?? endLine,
          { children: orelse.map((e) => this.convert(e)) }
        )
      : undefined;

    const branch: IRBranch = {
      condition,
      body: bodyBlock,
      elseBody,
    };

    return {
      type: 'IfStatement',
      ...branch,
      startLine,
      endLine,
    };
  }

  /**
   * Convert For/AsyncFor node to Loop
   */
  private convertFor(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const target = this.getChild(node, 'target');
    const iter = this.getChild(node, 'iter');
    const body = this.getChildren(node, 'body');
    const orelse = this.getChildren(node, 'orelse');

    const init = target ? this.convert(target) : undefined;
    const condition = iter ? this.convert(iter) : undefined;
    const bodyBlock = IRBuilder.createNode(
      'Block',
      body[0]?.lineno ?? startLine,
      body[body.length - 1]?.end_lineno ?? endLine,
      { children: body.map((b) => this.convert(b)) }
    );
    const update = orelse.length > 0
      ? IRBuilder.createNode(
          'Block',
          orelse[0]!.lineno,
          orelse[orelse.length - 1]!.end_lineno ?? endLine,
          { children: orelse.map((e) => this.convert(e)) }
        )
      : undefined;

    const loop: IRLoop = {
      type: 'Loop',
      init,
      condition,
      body: bodyBlock,
      update,
      startLine,
      endLine,
    };

    return loop;
  }

  /**
   * Convert While node to Loop
   */
  private convertWhile(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const test = this.getChild(node, 'test');
    const body = this.getChildren(node, 'body');
    const orelse = this.getChildren(node, 'orelse');

    const condition = test ? this.convert(test) : undefined;
    const bodyBlock = IRBuilder.createNode(
      'Block',
      body[0]?.lineno ?? startLine,
      body[body.length - 1]?.end_lineno ?? endLine,
      { children: body.map((b) => this.convert(b)) }
    );
    const update = orelse.length > 0
      ? IRBuilder.createNode(
          'Block',
          orelse[0]!.lineno,
          orelse[orelse.length - 1]!.end_lineno ?? endLine,
          { children: orelse.map((e) => this.convert(e)) }
        )
      : undefined;

    const loop: IRLoop = {
      type: 'Loop',
      condition,
      body: bodyBlock,
      update,
      startLine,
      endLine,
    };

    return loop;
  }

  /**
   * Convert Return node to ReturnStatement
   */
  private convertReturn(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const value = this.getChild(node, 'value');

    const valueNode = value ? this.convert(value) : undefined;
    return {
      type: 'ReturnStatement',
      ...(valueNode && { name: valueNode.name }),
      startLine,
      endLine,
      ...(valueNode && { children: valueNode.children ? [valueNode] : undefined }),
    };
  }

  /**
   * Convert BinOp node to BinaryOperation
   */
  private convertBinOp(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const left = this.getChild(node, 'left');
    const op = this.getChild(node, 'op');
    const right = this.getChild(node, 'right');

    const operator = this.getOperatorString(op);
    const leftNode = left ? this.convert(left) : IRBuilder.createNode('Literal', startLine, endLine);
    const rightNode = right ? this.convert(right) : IRBuilder.createNode('Literal', startLine, endLine);

    return IRBuilder.createBinaryOperation(operator, leftNode, rightNode, startLine, endLine);
  }

  /**
   * Convert BoolOp node (and/or) to BinaryOperation
   */
  private convertBoolOp(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const op = this.getChild(node, 'op');
    const values = this.getChildren(node, 'values');

    if (values.length < 2) {
      return IRBuilder.createNode('Literal', startLine, endLine);
    }

    const operator = this.getOperatorString(op);
    let result = this.convert(values[0]!);

    for (let i = 1; i < values.length; i++) {
      const rightNode = this.convert(values[i]!);
      result = IRBuilder.createBinaryOperation(operator, result, rightNode, startLine, endLine);
    }

    return result;
  }

  /**
   * Convert Compare node to BinaryOperation
   */
  private convertCompare(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const left = this.getChild(node, 'left');
    const ops = this.getChildren(node, 'ops');
    const comparators = this.getChildren(node, 'comparators');

    const leftNode = left ? this.convert(left) : IRBuilder.createNode('Literal', startLine, endLine);

    if (ops.length === 1 && comparators.length === 1) {
      const operator = this.getOperatorString(ops[0]!);
      const rightNode = this.convert(comparators[0]!);
      return IRBuilder.createBinaryOperation(operator, leftNode, rightNode, startLine, endLine);
    }

    let result = leftNode;
    for (let i = 0; i < ops.length && i < comparators.length; i++) {
      const operator = this.getOperatorString(ops[i]!);
      const rightNode = this.convert(comparators[i]!);
      result = IRBuilder.createBinaryOperation(operator, result, rightNode, startLine, endLine);
    }

    return result;
  }

  /**
   * Convert Name node to Identifier
   */
  private convertName(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const name = (node.id as string) ?? 'unknown';
    return IRBuilder.createNode('Identifier', startLine, endLine, { name });
  }

  /**
   * Convert Constant node to Literal
   */
  private convertConstant(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const value = node.value;
    let literalValue: string | number | boolean | null = null;

    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      literalValue = value;
    } else if (value === null) {
      literalValue = null;
    }

    return IRBuilder.createNode('Literal', startLine, endLine, {
      name: String(literalValue),
    });
  }

  /**
   * Convert arguments node to parameters array of Parameter nodes
   */
  private convertArguments(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const args = this.getChildren(node, 'args');
    const parameters = args.map((arg) => this.convert(arg));

    return IRBuilder.createNode('Block', startLine, endLine, { children: parameters });
  }

  /**
   * Convert Arg node to Parameter
   */
  private convertArg(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const name = (node.arg as string) ?? 'unknown';
    return IRBuilder.createNode('Parameter', startLine, endLine, { name });
  }

  /**
   * Convert Import node to Import
   */
  private convertImport(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const names = this.getChildren(node, 'names');
    const moduleName = names[0]?.name as string ?? 'unknown';

    return IRBuilder.createNode('Import', startLine, endLine, { name: moduleName });
  }

  /**
   * Convert ClassDef node to ClassDefinition
   */
  private convertClassDef(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const name = (node.name as string) ?? 'UnknownClass';
    const body = this.getChildren(node, 'body');
    const children = body.map((b) => this.convert(b));

    return IRBuilder.createNode('ClassDefinition', startLine, endLine, {
      name,
      children,
    });
  }

  /**
   * Convert Expr node (expression statement) - unwraps to its value
   */
  private convertExpr(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const value = this.getChild(node, 'value');

    if (value) {
      return this.convert(value);
    }

    return IRBuilder.createNode('Literal', startLine, endLine);
  }

  /**
   * Convert UnaryOp node to BinaryOperation
   */
  private convertUnaryOp(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const op = this.getChild(node, 'op');
    const operand = this.getChild(node, 'operand');

    const operator = this.getOperatorString(op);
    const operandNode = operand ? this.convert(operand) : IRBuilder.createNode('Literal', startLine, endLine);
    const zero = IRBuilder.createNode('Literal', startLine, endLine, { name: '0' });

    if (operator === 'not') {
      return IRBuilder.createBinaryOperation(operator, operandNode, operandNode, startLine, endLine);
    }

    return IRBuilder.createBinaryOperation(operator, zero, operandNode, startLine, endLine);
  }

  /**
   * Generic conversion for unhandled node types
   */
  private convertGeneric(node: PythonASTNode): IRNode {
    const { startLine, endLine } = this.getLineInfo(node);
    const children: IRNode[] = [];

    for (const key of Object.keys(node)) {
      if (key === 'type' || key === 'lineno' || key === 'end_lineno' || key === '_fields') continue;
      const value = node[key];
      if (typeof value === 'object' && value !== null) {
        if (Array.isArray(value)) {
          children.push(...value.filter((v): v is PythonASTNode => typeof v === 'object' && v !== null).map((v) => this.convert(v)));
        } else {
          children.push(this.convert(value as PythonASTNode));
        }
      }
    }

    return IRBuilder.createNode(node.nodeType as IRNodeType, startLine, endLine, { children });
  }

  /**
   * Get operator string from an operator node
   */
  private getOperatorString(op: PythonASTNode | undefined): string {
    if (!op) return 'unknown';
    const opType = op.nodeType as string;
    const operators: Record<string, string> = {
      Add: '+',
      Sub: '-',
      Mult: '*',
      Div: '/',
      Mod: '%',
      Pow: '**',
      FloorDiv: '//',
      And: 'and',
      Or: 'or',
      Not: 'not',
      USub: '-',
      UAdd: '+',
      Eq: '==',
      NotEq: '!=',
      Lt: '<',
      LtE: '<=',
      Gt: '>',
      GtE: '>=',
      Is: 'is',
      In: 'in',
      NotIn: 'not in',
      IsNot: 'is not',
    };
    return operators[opType as keyof typeof operators] ?? opType;
  }

  /**
   * Convert a complete Python AST to an IR tree
   */
  convertAST(ast: PythonASTNode): IRNode {
    return this.convert(ast);
  }
}
