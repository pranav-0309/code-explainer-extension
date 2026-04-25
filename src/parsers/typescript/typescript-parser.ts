// TypeScript Parser Implementation using Babel parser
// Converts TypeScript source code to IR (Intermediate Representation)

import { parse } from '@babel/parser';
import { BabelASTToIRConverter, type BabelESTreeNode } from '../javascript/babel-to-ir.js';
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
 * TypeScript Parser using Babel parser with TypeScript plugin
 * Implements IParser interface for TypeScript source code parsing
 */
export class TypeScriptParser implements IParser {
  readonly language: 'typescript' = 'typescript';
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
      // Parse TypeScript using Babel with TypeScript plugin
      const startBabel = this.enableProfiling ? performance.now() : 0;
      const ast = parse(source, {
        sourceType: 'module',
        plugins: ['typescript'],
      });
      const babelParseMs = this.enableProfiling ? performance.now() - startBabel : 0;

      // Convert to our internal IR format (same converter as JS)
      // Babel parse() returns a File node, we need to pass the Program
      const startIR = this.enableProfiling ? performance.now() : 0;
      const converter = new BabelASTToIRConverter();
      const ir = converter.convertProgram(ast.program as unknown as BabelESTreeNode);
      const irConversionMs = this.enableProfiling ? performance.now() - startIR : 0;

      const totalMs = this.enableProfiling ? performance.now() - startTotal : 0;

      if (this.enableProfiling) {
        console.log(`[TS Parser] Babel: ${babelParseMs.toFixed(2)}ms | IR Conversion: ${irConversionMs.toFixed(2)}ms | Total: ${totalMs.toFixed(2)}ms`);
      }

      return {
        ast: ir,
        diagnostics: [],
        success: true,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      // Extract line and column from error message
      const lineMatch = errorMessage.match(/line (\d+)/);
      const colMatch = errorMessage.match(/column (\d+)/);
      const line = lineMatch?.[1] ? parseInt(lineMatch[1], 10) : undefined;
      const column = colMatch?.[1] ? parseInt(colMatch[1], 10) : undefined;

      // Log the error with context for debugging
      console.error(`[TypeScript Parser] Parse error at line ${line ?? 'unknown'}: ${errorMessage}`);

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