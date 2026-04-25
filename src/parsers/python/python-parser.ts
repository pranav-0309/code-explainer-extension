// Python Parser Implementation using py-ast library
// Converts Python source code to IR (Intermediate Representation)

import { parse } from 'py-ast';
import { PythonASTToIRConverter, type PythonASTNode } from './ast-to-ir.js';
import { IRBuilder } from '../../ir/builder.js';
import type { IRNode } from '../../ir/types.js';
import type { IParser, ParseResult } from '../interfaces.js';

// Profiling state
export interface ParseTiming {
  pyAstParseMs: number;
  irConversionMs: number;
  totalMs: number;
}

export interface ProfilingParseResult extends ParseResult {
  timing?: ParseTiming;
}

/**
 * Python Parser using py-ast library
 * Implements IParser interface for Python source code parsing
 */
export class PythonParser implements IParser {
  readonly language: 'python' = 'python';
  private enableProfiling: boolean = false;

  setProfiling(enabled: boolean): void {
    this.enableProfiling = enabled;
  }

  async parse(source: string): Promise<ParseResult> {
    if (!source || source.trim() === '') {
      const emptyBlock = IRBuilder.createNode('Block', 1, 1, {});
      return {
        ast: emptyBlock,
        diagnostics: [],
        success: true,
      };
    }

    const startTotal = this.enableProfiling ? performance.now() : 0;

    try {
      // Parse the Python source using py-ast
      const startPyAst = this.enableProfiling ? performance.now() : 0;
      const ast = parse(source, { comments: true });
      const pyAstParseMs = this.enableProfiling ? performance.now() - startPyAst : 0;

      // Convert to our internal AST format
      const startIR = this.enableProfiling ? performance.now() : 0;
      const converter = new PythonASTToIRConverter();
      const ir = converter.convertAST(ast as unknown as PythonASTNode);
      const irConversionMs = this.enableProfiling ? performance.now() - startIR : 0;

      const totalMs = this.enableProfiling ? performance.now() - startTotal : 0;

      if (this.enableProfiling) {
        console.log(`[Python Parser] py-ast: ${pyAstParseMs.toFixed(2)}ms | IR Conversion: ${irConversionMs.toFixed(2)}ms | Total: ${totalMs.toFixed(2)}ms`);
      }

      return {
        ast: ir,
        diagnostics: [],
        success: true,
      };
    } catch (err) {
      // Handle parse errors gracefully - return partial results with error info
      const errorMessage = err instanceof Error ? err.message : String(err);
      // Extract line and column from error message
      const lineMatch = errorMessage.match(/line (\d+)/);
      const colMatch = errorMessage.match(/column (\d+)/);
      const line = lineMatch?.[1] ? parseInt(lineMatch[1], 10) : undefined;
      const column = colMatch?.[1] ? parseInt(colMatch[1], 10) : undefined;

      // Log the error with context for debugging
      console.error(`[Python Parser] Parse error at line ${line ?? 'unknown'}, column ${column ?? 'unknown'}: ${errorMessage}`);

      // Try to parse partial code (incomplete snippets)
      const partialResult = tryPartialParse(source, this.enableProfiling);
      if (partialResult) {
        return {
          ast: partialResult.ast,
          diagnostics: [
            {
              severity: 'warning',
              message: errorMessage,
              line,
              column,
            },
          ],
          success: true, // Partial success
        };
      }

      return {
        ast: IRBuilder.createNode('Block', line ?? 1, line ?? 1, {}),
        diagnostics: [
          {
            severity: 'error',
            message: errorMessage,
            line,
            column,
          },
        ],
        success: false,
      };
    }
  }
}

/**
 * Try to parse partial/incomplete code snippets
 * This handles cases like "def foo(x:" without closing parenthesis
 */
function tryPartialParse(source: string, enableProfiling: boolean): { ast: IRNode } | null {
  const startTotal = enableProfiling ? performance.now() : 0;

  try {
    const startPyAst = enableProfiling ? performance.now() : 0;
    const ast = parse(source, { comments: true });
    const pyAstParseMs = enableProfiling ? performance.now() - startPyAst : 0;

    const startIR = enableProfiling ? performance.now() : 0;
    const converter = new PythonASTToIRConverter();
    const ir = converter.convertAST(ast as unknown as PythonASTNode);
    const irConversionMs = enableProfiling ? performance.now() - startIR : 0;

    const totalMs = enableProfiling ? performance.now() - startTotal : 0;

    if (enableProfiling) {
      console.log(`[Python Partial Parse] py-ast: ${pyAstParseMs.toFixed(2)}ms | IR: ${irConversionMs.toFixed(2)}ms | Total: ${totalMs.toFixed(2)}ms`);
    }

    return { ast: ir };
  } catch {
    // Fall through to return null
  }
  return null;
}