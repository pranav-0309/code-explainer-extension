// Explanation Engine
// Core engine for generating code explanations

import type { IRNode, IRFunctionDefinition, IRCallExpression } from '../ir/types.js';
import { TemplateEngine } from './template-engine.js';

export interface LineExplanation {
  lineNumber: number;
  explanation: string;
}

export interface SnippetExplanation {
  lineExplanations: LineExplanation[];
  summary: string;
  overview: string;
}

export interface ExplanationTiming {
  collectNodesMs: number;
  generateLineExplanationsMs: number;
  generateSummaryMs: number;
  generateOverviewMs: number;
  totalMs: number;
}

export interface ProfilingExplanationResult {
  explanation: SnippetExplanation;
  timing: ExplanationTiming;
  nodeCount: number;
}

export class ExplanationEngine {
  private templateEngine: TemplateEngine;

  constructor(verbosity: 'brief' | 'detailed' = 'detailed') {
    this.templateEngine = new TemplateEngine(undefined, verbosity);
  }

  setVerbosity(v: 'brief' | 'detailed'): void {
    this.templateEngine.setVerbosity(v);
  }

  setProfiling(enabled: boolean): void {
    this.templateEngine.setProfiling(enabled);
  }

  explainNode(node: IRNode): string {
    return this.templateEngine.render(node);
  }

  explainSelection(rootNode: IRNode, startLine: number, endLine: number): SnippetExplanation {
    const startTotal = performance.now();

    // Get all nodes that overlap with the selection range
    const startCollect = performance.now();
    const relevantNodes = this.collectNodesInRange(rootNode, startLine, endLine);
    const collectNodesMs = performance.now() - startCollect;

    // Generate line-level explanations
    const startLineExplanations = performance.now();
    const lineExplanations = this.generateLineExplanations(relevantNodes, startLine, endLine);
    const generateLineExplanationsMs = performance.now() - startLineExplanations;

    // Generate snippet summary
    const startSummary = performance.now();
    const summary = this.generateSummary(relevantNodes);
    const generateSummaryMs = performance.now() - startSummary;

    // Generate overview
    const startOverview = performance.now();
    const overview = this.generateOverview(relevantNodes);
    const generateOverviewMs = performance.now() - startOverview;

    const totalMs = performance.now() - startTotal;

    console.log(`[Explanation Engine] collectNodes: ${collectNodesMs.toFixed(2)}ms | lineExplanations: ${generateLineExplanationsMs.toFixed(2)}ms | summary: ${generateSummaryMs.toFixed(2)}ms | overview: ${generateOverviewMs.toFixed(2)}ms | TOTAL: ${totalMs.toFixed(2)}ms`);

    return {
      lineExplanations,
      summary,
      overview,
    };
  }

  explainSelectionWithTiming(rootNode: IRNode, startLine: number, endLine: number): ProfilingExplanationResult {
    const startTotal = performance.now();
    let nodeCount = 0;

    // Get all nodes that overlap with the selection range
    const startCollect = performance.now();
    const relevantNodes = this.collectNodesInRange(rootNode, startLine, endLine);
    nodeCount = relevantNodes.length;
    const collectNodesMs = performance.now() - startCollect;

    // Generate line-level explanations
    const startLineExplanations = performance.now();
    const lineExplanations = this.generateLineExplanations(relevantNodes, startLine, endLine);
    const generateLineExplanationsMs = performance.now() - startLineExplanations;

    // Generate snippet summary
    const startSummary = performance.now();
    const summary = this.generateSummary(relevantNodes);
    const generateSummaryMs = performance.now() - startSummary;

    // Generate overview
    const startOverview = performance.now();
    const overview = this.generateOverview(relevantNodes);
    const generateOverviewMs = performance.now() - startOverview;

    const totalMs = performance.now() - startTotal;

    return {
      explanation: { lineExplanations, summary, overview },
      timing: {
        collectNodesMs,
        generateLineExplanationsMs,
        generateSummaryMs,
        generateOverviewMs,
        totalMs,
      },
      nodeCount,
    };
  }

  private collectNodesInRange(node: IRNode, startLine: number, endLine: number): IRNode[] {
    const result: IRNode[] = [];

    // Check if this node overlaps with the range
    if (node.endLine < startLine || node.startLine > endLine) {
      return result;
    }

    result.push(node);

    // Recurse into children
    if (node.children) {
      for (const child of node.children) {
        result.push(...this.collectNodesInRange(child, startLine, endLine));
      }
    }

    return result;
  }

  private generateLineExplanations(
    nodes: IRNode[],
    startLine: number,
    endLine: number
  ): LineExplanation[] {
    const lineMap = new Map<number, string[]>();

    // Group explanations by line
    for (const node of nodes) {
      const primaryLine = this.getPrimaryLine(node);
      if (primaryLine >= startLine && primaryLine <= endLine) {
        const explanation = this.templateEngine.render(node);
        const existing = lineMap.get(primaryLine) ?? [];
        existing.push(explanation);
        lineMap.set(primaryLine, existing);
      }
    }

    // Convert to LineExplanation array
    const result: LineExplanation[] = [];
    for (let line = startLine; line <= endLine; line++) {
      const explanations = lineMap.get(line);
      if (explanations && explanations.length > 0) {
        result.push({
          lineNumber: line,
          explanation: explanations.join(' | '),
        });
      }
    }

    return result;
  }

  private getPrimaryLine(node: IRNode): number {
    // For nodes that span multiple lines, return the first line
    return node.startLine;
  }

  private generateSummary(nodes: IRNode[]): string {
    const functions = nodes.filter((n) => n.type === 'FunctionDefinition');
    const calls = nodes.filter((n) => n.type === 'CallExpression');
    const returns = nodes.filter((n) => n.type === 'ReturnStatement');
    const conditionals = nodes.filter((n) => n.type === 'IfStatement');
    const loops = nodes.filter((n) => n.type === 'Loop');
    const variables = nodes.filter((n) => n.type === 'VariableDeclaration');
    const classes = nodes.filter((n) => n.type === 'ClassDefinition');

    // Build coherent sentences based on code patterns
    const sentences: string[] = [];

    // Handle multiple function definitions
    if (functions.length > 0) {
      const funcNames = functions.map((f) => (f as IRFunctionDefinition).name).filter(Boolean);

      if (functions.length === 1) {
        // Single function - describe it fully
        const func = functions[0];
        const funcDef = func as IRFunctionDefinition;
        const funcName = funcDef.name;
        const params = funcDef.parameters;
        const paramDesc = (params && params.length > 0)
          ? `that takes ${this.describeParameters(params)}`
          : 'that takes no parameters';

        sentences.push(`This function ${funcName || 'that'} ${paramDesc}`);

        // Detect partial selection - function body extends beyond selection
        const bodyEndLine = funcDef.body?.endLine ?? funcDef.endLine;
        if (bodyEndLine > funcDef.endLine) {
          sentences.push('(partial - function body extends beyond selection)');
        }

        // Describe what it does based on other nodes
        if (conditionals.length > 0) {
          sentences.push(`It ${this.describeConditionals(conditionals)}`);
        }
        if (loops.length > 0) {
          sentences.push(`It ${this.describeLoops(loops)}`);
        }
        if (calls.length > 0) {
          const uniqueCalls = [...new Set(calls.map((c) => (c as IRCallExpression).callee).filter(Boolean))];
          sentences.push(`It calls ${this.formatList(uniqueCalls)}`);
        }
        if (returns.length > 0) {
          sentences.push(`It ${this.describeReturns(returns, calls)}`);
        }
      } else {
        // Multiple functions - create summary for each
        sentences.push(`This code defines ${this.formatList(funcNames)}`);

        // Handle mixed constructs: functions + classes
        if (classes.length > 0) {
          const classNames = classes.map((c) => c.name).filter((n): n is string => Boolean(n));
          sentences.push(`It also defines class(es) ${this.formatList(classNames)}`);
        }

        if (calls.length > 0) {
          const uniqueCalls = [...new Set(calls.map((c) => (c as IRCallExpression).callee).filter(Boolean))];
          sentences.push(`It calls ${this.formatList(uniqueCalls)}`);
        }

        // Add brief description of each function's purpose
        for (const func of functions) {
          const funcDef = func as IRFunctionDefinition;
          const funcName = funcDef.name;
          const funcCalls = calls.filter((c) => {
            const callExpr = c as IRCallExpression;
            return callExpr.callee && funcDef.startLine <= c.startLine && funcDef.endLine >= c.endLine;
          });

          if (funcCalls.length > 0) {
            const uniqueCalls = [...new Set(funcCalls.map((c) => (c as IRCallExpression).callee).filter(Boolean))];
            sentences.push(`${funcName || 'A function'} calls ${this.formatList(uniqueCalls)}`);
          }
        }
      }
    } else {
      // No function definitions - check for classes first (mixed constructs without functions)
      if (classes.length > 0) {
        const classNames = classes.map((c) => c.name).filter((n): n is string => Boolean(n));
        sentences.push(`This code defines class(es) ${this.formatList(classNames)}`);

        // Handle calls within classes
        if (calls.length > 0) {
          const uniqueCalls = [...new Set(calls.map((c) => (c as IRCallExpression).callee).filter(Boolean))];
          sentences.push(`It calls ${this.formatList(uniqueCalls)}`);
        }
      }

      // Describe the code structure
      if (calls.length > 0 && classes.length === 0) {
        const uniqueCalls = [...new Set(calls.map((c) => (c as IRCallExpression).callee).filter(Boolean))];
        sentences.push(`This code calls ${this.formatList(uniqueCalls)}`);
      }
      if (conditionals.length > 0) {
        sentences.push(`It ${this.describeConditionals(conditionals)}`);
      }
      if (loops.length > 0) {
        sentences.push(`It ${this.describeLoops(loops)}`);
      }
      if (variables.length > 0 && functions.length === 0) {
        const varNames = variables.map((v) => v.name).filter((n): n is string => Boolean(n));
        sentences.push(`It declares variable(s) ${this.formatList(varNames)}`);
      }
      if (returns.length > 0) {
        sentences.push(`It ${this.describeReturns(returns, calls)}`);
      }
    }

    // Ensure we have 2-5 sentences
    if (sentences.length === 0) {
      return 'This code performs various operations.';
    }
    if (sentences.length === 1) {
      // Expand single sentence with additional context
      if (calls.length > 0) {
        const uniqueCalls = [...new Set(calls.map((c) => (c as IRCallExpression).callee).filter(Boolean))];
        sentences.push(`It calls ${this.formatList(uniqueCalls)}`);
      }
      if (returns.length > 0) {
        sentences.push(`It ${this.describeReturns(returns, calls)}`);
      }
    }

    // Join sentences with proper punctuation
    return this.joinSentences(sentences);
  }

  private generateOverview(nodes: IRNode[]): string {
    const functions = nodes.filter((n) => n.type === 'FunctionDefinition');
    const classes = nodes.filter((n) => n.type === 'ClassDefinition');
    const imports = nodes.filter((n) => n.type === 'Import');

    const parts: string[] = [];

    if (classes.length > 0) {
      parts.push(`Defines class(es): ${classes.map((c) => c.name).filter(Boolean).join(', ')}`);
    }

    if (functions.length > 0) {
      parts.push(`Contains ${functions.length} function(s)`);
    }

    if (imports.length > 0) {
      parts.push(`Imports ${imports.length} module(s)`);
    }

    return parts.join('. ') || 'Code structure overview';
  }

  private describeParameters(params: IRNode[]): string {
    const names = params.map((p) => p.name).filter(Boolean);
    if (names.length === 0) return 'no parameters';
    if (names.length === 1) return `parameter ${names[0]}`;
    return `parameters ${names.join(', ')}`;
  }

  private describeConditionals(conditionals: IRNode[]): string {
    if (conditionals.length === 1) {
      return `checks a condition (${conditionals.length} if statement)`;
    }
    return `has ${conditionals.length} conditional branches`;
  }

  private describeLoops(loops: IRNode[]): string {
    if (loops.length === 1) {
      return 'loops over a collection or condition';
    }
    return `contains ${loops.length} loops`;
  }

  private describeReturns(returns: IRNode[], calls: IRNode[]): string {
    if (returns.length === 1) {
      return 'returns a value';
    }
    if (calls.length > 0) {
      return 'returns a result from calling another function';
    }
    return `has ${returns.length} return statements`;
  }

  private formatList(items: string[]): string {
    const unique = [...new Set(items)];
    if (unique.length === 0) return 'nothing';
    if (unique.length === 1) return unique[0] ?? 'unknown';
    if (unique.length === 2) return `${unique[0] ?? 'unknown'} and ${unique[1] ?? 'unknown'}`;
    return `${unique.slice(0, -1).join(', ')}, and ${unique[unique.length - 1] ?? 'unknown'}`;
  }

  private joinSentences(sentences: string[]): string {
    // Capitalize first letter
    const capitalized = sentences.map((s, i) => {
      if (i === 0) {
        return s.charAt(0).toUpperCase() + s.slice(1);
      }
      return s;
    });

    // Limit to 5 sentences max
    const limited = capitalized.slice(0, 5);

    // Join with proper spacing and ensure it ends properly
    const result = limited.join('. ');
    return result.endsWith('.') ? result : result + '.';
  }
}

export function createExplanationEngine(verbosity?: 'brief' | 'detailed'): ExplanationEngine {
  return new ExplanationEngine(verbosity);
}
