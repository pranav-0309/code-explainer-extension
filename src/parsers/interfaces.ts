import type { IRNode } from '../ir/types';

// Diagnostic represents a parsing or analysis issue
export interface Diagnostic {
  readonly severity: 'error' | 'warning' | 'information';
  readonly message: string;
  readonly line?: number;
  readonly column?: number;
}

// ParseResult is the output of a parser's parse operation
export interface ParseResult {
  readonly ast: IRNode;
  readonly diagnostics?: Diagnostic[];
  readonly success: boolean;
}

// IParser is the interface all language parsers must implement
export interface IParser {
  readonly language: string;
  parse(source: string): Promise<ParseResult>;
}