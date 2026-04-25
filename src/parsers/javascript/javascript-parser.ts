// JavaScript Parser Implementation using Babel parser
// Converts JavaScript source code to IR (Intermediate Representation)

import { parse } from '@babel/parser';
import { BabelASTToIRConverter, type BabelESTreeNode } from './babel-to-ir.js';
import { IRBuilder } from '../../ir/builder.js';

import type { IParser, ParseResult } from '../interfaces.js';

// Profiling state
export interface ParseTiming {
  babelParseMs: number;
  irConversionMs: number;
  totalMs: number;
}

export interface ProfilingParseResult extends ParseResult {
  timing?: ParseTiming;
}

/**
 * JavaScript Parser using Babel parser
 * Implements IParser interface for JavaScript source code parsing
 */
export class JavaScriptParser implements IParser {
  readonly language: 'javascript' = 'javascript';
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
      // Parse JavaScript using Babel with ES6+ and JSX support
      const startBabel = this.enableProfiling ? performance.now() : 0;
      const ast = parse(source, {
        sourceType: 'module',
        plugins: ['jsx'],
      });
      const babelParseMs = this.enableProfiling ? performance.now() - startBabel : 0;

      // Convert to our internal IR format
      // Babel parse() returns a File node, we need to pass the Program
      const startIR = this.enableProfiling ? performance.now() : 0;
      const converter = new BabelASTToIRConverter();
      const ir = converter.convertProgram(ast.program as unknown as BabelESTreeNode);
      const irConversionMs = this.enableProfiling ? performance.now() - startIR : 0;

      const totalMs = this.enableProfiling ? performance.now() - startTotal : 0;

      if (this.enableProfiling) {
        console.log(`[JS Parser] Babel: ${babelParseMs.toFixed(2)}ms | IR Conversion: ${irConversionMs.toFixed(2)}ms | Total: ${totalMs.toFixed(2)}ms`);
      }

      return {
        ast: ir,
        diagnostics: [],
        success: true,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      // Extract line and column from error message
      // Babel uses format "(line:col)" or "line X"
      const babelMatch = errorMessage.match(/\((\d+):(\d+)\)/);
      const lineMatch = errorMessage.match(/line (\d+)/);
      let line: number | undefined;
      let column: number | undefined;

      if (babelMatch && babelMatch[1] && babelMatch[2]) {
        line = parseInt(babelMatch[1], 10);
        column = parseInt(babelMatch[2], 10);
      } else if (lineMatch && lineMatch[1]) {
        line = parseInt(lineMatch[1], 10);
      }

      // Log the error with context for debugging
      console.error(`[JavaScript Parser] Parse error at line ${line ?? 'unknown'}: ${errorMessage}`);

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