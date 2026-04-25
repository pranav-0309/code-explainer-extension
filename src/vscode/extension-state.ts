// Extension State Management
// Manages active explanations per document

import * as vscode from 'vscode';
import type { SnippetExplanation } from '../engine/explanation-engine.js';

/**
 * Tracks line-level explanation text for a document.
 * Key = line number (1-indexed), Value = explanation text
 */
export type LineExplanationsMap = Map<number, string>;

export interface DocumentState {
  uri: vscode.Uri;
  decorations: vscode.TextEditorDecorationType[];
  explanation: SnippetExplanation | null;
  /** Flat map of line number to explanation text for quick lookup */
  lineExplanations: LineExplanationsMap;
  /** The document's current line count for detecting deletions */
  lineCount: number;
}

export class ExtensionState {
  private documents = new Map<string, DocumentState>();
  private decorationTypes = new Map<string, vscode.TextEditorDecorationType>();
  /** Track which URIs have inline mode enabled */
  private inlineModeEnabled = new Set<string>();

  constructor() {
    // Create decoration types for inline explanations
    this.createDecorationTypes();
  }

  private createDecorationTypes(): void {
    const start = performance.now();

    // Standard line explanation decoration - theme-aware
    const lineDecoration = vscode.window.createTextEditorDecorationType({
      after: {
        color: new vscode.ThemeColor('editorLineNumber.foreground'),
        fontStyle: 'italic',
        margin: '0 0 0 20px',
      },
      rangeBehavior: vscode.DecorationRangeBehavior.ClosedOpen,
    });
    this.decorationTypes.set('line', lineDecoration);

    // Summary decoration (different style) - theme-aware
    const summaryDecoration = vscode.window.createTextEditorDecorationType({
      after: {
        color: new vscode.ThemeColor('textLink.foreground'),
        fontStyle: 'normal',
        fontWeight: 'bold',
        margin: '10px 0 0 0',
      },
      rangeBehavior: vscode.DecorationRangeBehavior.ClosedOpen,
    });
    this.decorationTypes.set('summary', summaryDecoration);

    // Error decoration - theme-aware
    const errorDecoration = vscode.window.createTextEditorDecorationType({
      after: {
        color: new vscode.ThemeColor('errorForeground'),
        fontStyle: 'italic',
      },
      rangeBehavior: vscode.DecorationRangeBehavior.ClosedOpen,
    });
    this.decorationTypes.set('error', errorDecoration);

    const duration = performance.now() - start;
    console.log(`[Decoration] Created ${this.decorationTypes.size} decoration types in ${duration.toFixed(2)}ms`);
  }

  getDecorationType(type: string): vscode.TextEditorDecorationType | undefined {
    return this.decorationTypes.get(type);
  }

  /**
   * Set explanation for a document, including building the line explanations map
   */
  setExplanation(
    documentUri: vscode.Uri,
    explanation: SnippetExplanation,
    lineCount?: number
  ): void {
    const key = documentUri.toString();

    // Build line explanations map from SnippetExplanation
    const lineExplanations = new Map<number, string>();
    for (const lineExp of explanation.lineExplanations) {
      lineExplanations.set(lineExp.lineNumber, lineExp.explanation);
    }

    const state: DocumentState = {
      uri: documentUri,
      decorations: [],
      explanation,
      lineExplanations,
      lineCount: lineCount ?? 0,
    };
    this.documents.set(key, state);
  }

  getExplanation(documentUri: vscode.Uri): SnippetExplanation | null {
    const key = documentUri.toString();
    return this.documents.get(key)?.explanation ?? null;
  }

  /**
   * Get line explanations map for a document
   */
  getLineExplanations(documentUri: vscode.Uri): LineExplanationsMap {
    const key = documentUri.toString();
    return this.documents.get(key)?.lineExplanations ?? new Map();
  }

  /**
   * Get explanation for a specific line in a document
   */
  getExplanationForLine(documentUri: vscode.Uri, lineNumber: number): string | undefined {
    const key = documentUri.toString();
    return this.documents.get(key)?.lineExplanations.get(lineNumber);
  }

  /**
   * Update line count for a document (for detecting line deletions)
   */
  updateLineCount(uri: vscode.Uri, lineCount: number): void {
    const key = uri.toString();
    const state = this.documents.get(key);
    if (state) {
      state.lineCount = lineCount;
    }
  }

  /**
   * Check if a line has been deleted and update line explanations accordingly
   * Returns true if any lines were removed
   */
  handleLineDeletion(uri: vscode.Uri, deletedLineNumber: number): boolean {
    const key = uri.toString();
    const state = this.documents.get(key);
    if (!state || !state.explanation) return false;

    // Remove the deleted line's explanation
    state.lineExplanations.delete(deletedLineNumber);

    // Renumber lines after the deleted line
    const newLineExplanations = new Map<number, string>();
    for (const [lineNum, explanation] of state.lineExplanations) {
      if (lineNum > deletedLineNumber) {
        newLineExplanations.set(lineNum - 1, explanation);
      } else {
        newLineExplanations.set(lineNum, explanation);
      }
    }
    state.lineExplanations = newLineExplanations;

    // Also update the explanation's lineExplanations array
    const updatedLineExplanations = state.explanation.lineExplanations
      .filter(le => le.lineNumber !== deletedLineNumber)
      .map(le => {
        if (le.lineNumber > deletedLineNumber) {
          return { ...le, lineNumber: le.lineNumber - 1 };
        }
        return le;
      });
    state.explanation = {
      ...state.explanation,
      lineExplanations: updatedLineExplanations,
    };

    return true;
  }

  clearForDocument(uri: vscode.Uri): void {
    const key = uri.toString();
    const state = this.documents.get(key);
    if (state) {
      // Dispose decorations
      for (const decoration of state.decorations) {
        decoration.dispose();
      }
      this.documents.delete(key);
      this.inlineModeEnabled.delete(key);
    }
  }

  invalidateForDocument(uri: vscode.Uri): void {
    // Mark as needing refresh - actual refresh handled by command
    const key = uri.toString();
    const state = this.documents.get(key);
    if (state) {
      state.explanation = null; // Mark as stale
    }
  }

  disposeDecorationTypes(): void {
    for (const decorationType of this.decorationTypes.values()) {
      decorationType.dispose();
    }
    this.decorationTypes.clear();
  }

  clearAll(): void {
    for (const [, state] of this.documents) {
      for (const decoration of state.decorations) {
        decoration.dispose();
      }
    }
    this.documents.clear();
    this.inlineModeEnabled.clear();
  }

  hasExplanation(uri: vscode.Uri): boolean {
    const key = uri.toString();
    const state = this.documents.get(key);
    return state !== undefined && state.explanation !== null;
  }

  isStale(uri: vscode.Uri): boolean {
    const key = uri.toString();
    const state = this.documents.get(key);
    return state?.explanation === null;
  }

  /**
   * Set inline mode enabled state for a document
   */
  setInlineModeEnabled(uri: vscode.Uri, enabled: boolean): void {
    const key = uri.toString();
    if (enabled) {
      this.inlineModeEnabled.add(key);
    } else {
      this.inlineModeEnabled.delete(key);
    }
  }

  /**
   * Check if inline mode is enabled for a document
   */
  isInlineModeEnabled(uri: vscode.Uri): boolean {
    const key = uri.toString();
    return this.inlineModeEnabled.has(key);
  }

  /**
   * Get all document URIs that have explanations
   */
  getDocumentUris(): vscode.Uri[] {
    return Array.from(this.documents.values()).map(state => state.uri);
  }

  /**
   * Check if a document exists in state
   */
  hasDocument(uri: vscode.Uri): boolean {
    const key = uri.toString();
    return this.documents.has(key);
  }
}