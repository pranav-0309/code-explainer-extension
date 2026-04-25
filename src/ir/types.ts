// Intermediate Representation (IR) Node Types
// Language-agnostic representation of code structure

export type IRNodeType =
  | 'FunctionDefinition'
  | 'Parameter'
  | 'VariableDeclaration'
  | 'Assignment'
  | 'IfStatement'
  | 'Loop'
  | 'ReturnStatement'
  | 'CallExpression'
  | 'BinaryOperation'
  | 'Literal'
  | 'Identifier'
  | 'Block'
  | 'Import'
  | 'ClassDefinition'
  | 'Comment';

export interface IRNode {
  readonly type: IRNodeType;
  readonly name?: string;
  readonly startLine: number;
  readonly endLine: number;
  readonly children?: readonly IRNode[];
  readonly metadata?: Readonly<Record<string, unknown>>;
}

export interface IRBranch {
  condition?: IRNode;
  body: IRNode;
  elseBody?: IRNode;
}

export interface IRLoop extends IRNode {
  type: 'Loop';
  condition?: IRNode;
  body: IRNode;
  init?: IRNode;
  update?: IRNode;
}

export interface IRFunctionDefinition extends IRNode {
  type: 'FunctionDefinition';
  name: string;
  parameters: IRNode[];
  body: IRNode;
  isAsync?: boolean;
  isGenerator?: boolean;
}

export interface IRCallExpression extends IRNode {
  type: 'CallExpression';
  callee: string;
  arguments: IRNode[];
}

export interface IRBinaryOperation extends IRNode {
  type: 'BinaryOperation';
  operator: string;
  left: IRNode;
  right: IRNode;
}