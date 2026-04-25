// Template Engine for Explanation Generation
// Rule-based template system for generating human-readable explanations

import type { IRNode, IRBinaryOperation } from '../ir/types.js';

export interface TemplateContext {
  node: IRNode;
  verbosity: 'brief' | 'detailed';
  getExplanation: (node: IRNode) => string;
}

export interface Template {
  render(node: IRNode, context: TemplateContext): string;
}

export interface RenderTiming {
  renderMs: number;
  nodeCount: number;
}

export interface ProfilingRenderResult {
  explanation: string;
  timing: RenderTiming;
}

type TemplateMap = Record<string, string>;

const baseTemplates: TemplateMap = {
  FunctionDefinition: 'You define a function named {name} that takes {parameters}',
  Parameter: 'parameter {name}',
  VariableDeclaration: 'You create a variable called {name}',
  Assignment: 'You assign {value} to {target}',
  IfStatement: 'If {condition} is true, you execute {body}',
  Loop: 'You loop while {condition} is true, doing {body}',
  ReturnStatement: 'You return {value}',
  CallExpression: 'You call the function {callee} with arguments {args}',
  BinaryOperation: 'You compute {left} {operator} {right}',
  Literal: '{value}',
  Identifier: '{name}',
  Block: '{body}',
  Import: 'You import {name}',
  ClassDefinition: 'You define a class named {name}',
  Comment: '{content}',
};

const briefTemplates: TemplateMap = {
  FunctionDefinition: 'define {name}({parameters})',
  VariableDeclaration: 'var {name}',
  Assignment: '{target} = {value}',
  CallExpression: 'call {callee}',
  BinaryOperation: '{left} {operator} {right}',
};

export class TemplateEngine {
  private templates: TemplateMap;
  private verbosity: 'brief' | 'detailed' = 'detailed';
  private enableProfiling: boolean = false;
  private nodeCount: number = 0;
  private renderCache = new Map<string, string>();
  private inRecursiveRender: boolean = false;

  constructor(customTemplates?: TemplateMap, verbosity: 'brief' | 'detailed' = 'detailed') {
    this.templates = { ...baseTemplates, ...briefTemplates, ...customTemplates };
    this.verbosity = verbosity;
  }

  setVerbosity(v: 'brief' | 'detailed'): void {
    this.verbosity = v;
  }

  setProfiling(enabled: boolean): void {
    this.enableProfiling = enabled;
  }

  clearCache(): void {
    this.renderCache.clear();
  }

  render(node: IRNode, context?: Partial<TemplateContext>): string {
    const start = this.enableProfiling ? performance.now() : 0;
    this.nodeCount = 0;

    const template = this.templates[node.type];
    const cacheKey = template && !this.inRecursiveRender ? `${template}:${JSON.stringify(context)}` : null;

    // Check cache for template hits (skip cache when profiling is enabled or in recursive render)
    if (cacheKey && !this.enableProfiling && this.renderCache.has(cacheKey)) {
      return this.renderCache.get(cacheKey)!;
    }

    // Mark that we're now in a recursive render (for nested getExplanation calls)
    const wasRecursive = this.inRecursiveRender;
    this.inRecursiveRender = true;

    if (!template) {
      this.inRecursiveRender = wasRecursive; // Restore previous state
      const result = `[Explanation for ${node.type} not implemented]`;
      if (this.enableProfiling) {
        const renderMs = performance.now() - start;
        console.log(`[Template Engine] Render: ${renderMs.toFixed(2)}ms | Nodes: ${this.nodeCount}`);
      }
      return result;
    }

    const fullContext: TemplateContext = {
      node,
      verbosity: this.verbosity,
      getExplanation: (n: IRNode) => {
        if (this.enableProfiling) this.nodeCount++;
        return this.render(n);
      },
      ...context,
    };

    const result = this.substitute(template, node, fullContext);

    // Restore previous recursive state
    this.inRecursiveRender = wasRecursive;

    // Cache the result (skip caching when profiling is enabled or in recursive render)
    if (cacheKey && !this.enableProfiling) {
      this.renderCache.set(cacheKey, result);
    }

    if (this.enableProfiling) {
      const renderMs = performance.now() - start;
      console.log(`[Template Engine] Render: ${renderMs.toFixed(2)}ms | Nodes visited: ${this.nodeCount}`);
    }

    return result;
  }

  renderWithTiming(node: IRNode, context?: Partial<TemplateContext>): ProfilingRenderResult {
    const start = performance.now();
    this.nodeCount = 0;

    const template = this.templates[node.type];
    if (!template) {
      return {
        explanation: `[Explanation for ${node.type} not implemented]`,
        timing: { renderMs: performance.now() - start, nodeCount: this.nodeCount },
      };
    }

    const fullContext: TemplateContext = {
      node,
      verbosity: this.verbosity,
      getExplanation: (n: IRNode) => {
        this.nodeCount++;
        return this.render(n);
      },
      ...context,
    };

    const explanation = this.substitute(template, node, fullContext);

    return {
      explanation,
      timing: { renderMs: performance.now() - start, nodeCount: this.nodeCount },
    };
  }

  private substitute(
    template: string,
    node: IRNode,
    context: TemplateContext
  ): string {
    let result = template;
    const replacements: Record<string, string> = {};

    // Extract properties from node
    if (node.name) {
      replacements['{name}'] = node.name;
    }
    if ('parameters' in node && Array.isArray(node.parameters)) {
      replacements['{parameters}'] = this.formatParameters(node.parameters as IRNode[]);
    }
    if ('callee' in node) {
      replacements['{callee}'] = String(node.callee);
    }
    if ('arguments' in node && Array.isArray(node.arguments)) {
      replacements['{args}'] = this.formatArguments(node.arguments as IRNode[]);
    }
    if ('operator' in node) {
      replacements['{operator}'] = String(node.operator);
    }
    if ('left' in node && 'right' in node) {
      replacements['{left}'] = context.getExplanation((node as IRBinaryOperation).left);
      replacements['{right}'] = context.getExplanation((node as IRBinaryOperation).right);
    }
    if ('value' in node) {
      replacements['{value}'] = context.getExplanation((node as { value: IRNode }).value);
    }
    if ('body' in node && node.type !== 'FunctionDefinition') {
      replacements['{body}'] = this.renderBody((node as { body: IRNode }).body, context);
    }
    if ('condition' in node) {
      replacements['{condition}'] = context.getExplanation((node as { condition: IRNode }).condition);
    }
    if ('content' in node) {
      replacements['{content}'] = String((node as { content: string }).content);
    }
    if ('metadata' in node && node.metadata) {
      const meta = node.metadata as Record<string, unknown>;
      if (meta['target']) replacements['{target}'] = String(meta['target']);
      if (meta['value']) replacements['{value}'] = meta['value'] as string;
    }

    // Apply replacements
    for (const [placeholder, value] of Object.entries(replacements)) {
      result = result.split(placeholder).join(value);
    }

    return result;
  }

  private formatParameters(params: IRNode[]): string {
    return params
      .map((p) => p.name ?? this.render(p))
      .join(', ');
  }

  private formatArguments(args: IRNode[]): string {
    return args
      .map((arg) => {
        if (arg.type === 'Literal') {
          return String((arg as { value?: unknown }).value ?? arg);
        }
        if (arg.type === 'Identifier') {
          return arg.name ?? 'unknown';
        }
        return this.render(arg);
      })
      .join(', ');
  }

  private renderBody(body: IRNode, context: TemplateContext): string {
    if (body.type === 'Block' && body.children) {
      return body.children
        .slice(0, 2)
        .map((child) => context.getExplanation(child))
        .join('; ') + (body.children.length > 2 ? '...' : '');
    }
    return context.getExplanation(body);
  }
}

export function createTemplateEngine(verbosity: 'brief' | 'detailed' = 'detailed'): TemplateEngine {
  return new TemplateEngine(undefined, verbosity);
}