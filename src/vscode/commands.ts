// VS Code Command Handlers
// Registers and handles all extension commands

import * as vscode from 'vscode';
import type { ExtensionState } from './extension-state.js';
import type { Logger } from './logger.js';
import { ExplanationEngine } from '../engine/explanation-engine.js';
import { ParserRegistry } from '../parsers/parser-registry.js';
import { PythonParser } from '../parsers/python/index.js';
import { JavaScriptParser } from '../parsers/javascript/index.js';
import { TypeScriptParser } from '../parsers/typescript/index.js';
import { getPanelManager } from '../webview/index.js';

/**
 * Check if content appears to be binary (contains null bytes or high ratio of non-printable chars)
 */
function checkBinaryContent(text: string): boolean {
  // Check for null bytes (strong indicator of binary)
  if (text.includes('\x00')) {
    return true;
  }

  // Check ratio of non-printable characters (excluding common whitespace)
  const nonPrintableCount = [...text].filter(char => {
    const code = char.charCodeAt(0);
    // Allow: tab, newline, carriage return, and all printable ASCII (32-126) and Unicode
    return code < 32 && code !== 9 && code !== 10 && code !== 13;
  }).length;

  // If more than 10% of characters are non-printable, consider it binary
  const threshold = 0.1;
  if (text.length > 0 && nonPrintableCount / text.length > threshold) {
    return true;
  }

  return false;
}

export function registerCommands(
  context: vscode.ExtensionContext,
  extensionState: ExtensionState,
  logger: Logger
): void {
  // Explain Selection Command
  const explainSelectionCommand = vscode.commands.registerCommand(
    'code-explainer.explainSelection',
    async () => {
      const perfName = 'explainSelection';
      logger.perfStart(perfName);

      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('No active editor');
        logger.debug('No active editor - skipping');
        logger.perfEnd(perfName);
        return;
      }

      const selection = editor.selection;
      if (selection.isEmpty) {
        vscode.window.showInformationMessage('Select code to explain');
        logger.debug('Empty selection - skipping');
        logger.perfEnd(perfName);
        return;
      }

      const document = editor.document;
      const languageId = document.languageId;

      // Check if language is supported
      if (!['python', 'javascript', 'typescript'].includes(languageId)) {
        vscode.window.showInformationMessage(
          `Code Explainer: Language '${languageId}' is not supported. Supported: Python, JavaScript, TypeScript.`
        );
        logger.debug(`Unsupported language: ${languageId}`);
        logger.perfEnd(perfName);
        return;
      }

      const startLine = selection.start.line + 1; // 1-indexed
      const endLine = selection.end.line + 1;

      logger.info(`Explaining selection: lines ${startLine}-${endLine}, language: ${languageId}`, {
        startLine,
        endLine,
        languageId,
      });

      try {
        // Get configuration
        const config = vscode.workspace.getConfiguration('codeExplainer');
        const verbosity = config.get<'brief' | 'detailed'>('verbosity', 'detailed');
        const inlineEnabled = config.get<boolean>('inlineEnabled', true);
        const debugMode = config.get<boolean>('debugMode', false);

        if (debugMode) {
          logger.setLevel('debug');
        }

        // Create explanation engine
        const engine = new ExplanationEngine(verbosity);

        // Create parser registry and register parsers
        const registry = new ParserRegistry();
        registry.register('python', new PythonParser());
        registry.register('javascript', new JavaScriptParser());
        registry.register('typescript', new TypeScriptParser());

        // Get parser for the current language
        const parser = registry.getParser(languageId);
        if (!parser) {
          vscode.window.showInformationMessage(
            `Code Explainer: No parser available for '${languageId}'`
          );
          logger.error('No parser available', { languageId });
          logger.perfEnd(perfName);
          return;
        }

        // Get selected text
        const selectedText = document.getText(selection);

        // Edge case: Check for binary content (null bytes or high ratio of non-printable chars)
        const isBinary = checkBinaryContent(selectedText);
        if (isBinary) {
          vscode.window.showErrorMessage('Cannot explain binary files');
          logger.debug('Binary content detected - skipping');
          logger.perfEnd(perfName);
          return;
        }

        // Edge case: Check for very long lines (>1000 chars)
        const lines = selectedText.split('\n');
        const hasLongLine = lines.some(line => line.length > 1000);
        if (hasLongLine) {
          vscode.window.showWarningMessage('Selection contains very long lines. Explanations may be truncated for clarity.');
          logger.debug('Very long lines detected - continuing with truncation');
        }

        // Parse the code
        logger.perfStart('parse');
        const parseResult = await parser.parse(selectedText);
        logger.perfEnd('parse', { success: parseResult.success, hasAst: !!parseResult.ast });

        if (!parseResult.success) {
          const firstDiagnostic = parseResult.diagnostics?.[0];
          const errorMsg = firstDiagnostic?.message ?? 'Parse failed';
          const lineInfo = firstDiagnostic?.line ? ` (line ${firstDiagnostic.line}` : '';
          const colInfo = firstDiagnostic?.column ? `, column ${firstDiagnostic.column})` : ')';
          const locationInfo = firstDiagnostic?.line ? lineInfo + (firstDiagnostic.column ? colInfo : ')') : '';

          logger.error('Parse failed', {
            error: errorMsg,
            line: firstDiagnostic?.line,
            column: firstDiagnostic?.column,
            severity: firstDiagnostic?.severity
          });

          // Continue with partial result if we have AST
          if (!parseResult.ast) {
            vscode.window.showErrorMessage(`Unable to parse code${locationInfo}: ${errorMsg}`);
            logger.perfEnd(perfName);
            return;
          }

          // We have partial AST with warnings - continue but notify user
          if (firstDiagnostic?.severity === 'warning') {
            vscode.window.showWarningMessage(`Partial parse${locationInfo}: ${errorMsg}`);
          }
        }

        // Generate explanation using the parsed AST
        const explanation = engine.explainSelection(parseResult.ast, startLine, endLine);

        // Store explanation with line count for tracking
        extensionState.setExplanation(document.uri, explanation, document.lineCount);

        // Show inline decorations if enabled
        if (inlineEnabled) {
          extensionState.setInlineModeEnabled(document.uri, true);
          await showInlineExplanations(editor, explanation, extensionState, logger);
        } else {
          extensionState.setInlineModeEnabled(document.uri, false);
        }

        // Show side panel if configured
        if (config.get<boolean>('autoOpenPanel', false)) {
          vscode.commands.executeCommand('code-explainer.toggleSidePanel');
        }

        logger.info('Explanation generated successfully', {
          lineCount: explanation.lineExplanations.length,
        });
        logger.perfEnd(perfName, { success: true });
      } catch (error) {
        logger.error('Failed to generate explanation', {
          error: error instanceof Error ? error.message : String(error),
        });
        vscode.window.showErrorMessage('Failed to explain code. Check output for details.');
        logger.perfEnd(perfName, { success: false });
      }
    }
  );

  // Clear Explanations Command
  const clearExplanationsCommand = vscode.commands.registerCommand(
    'code-explainer.clearExplanations',
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }

      extensionState.setInlineModeEnabled(editor.document.uri, false);
      extensionState.clearForDocument(editor.document.uri);

      // Clear all decorations
      const lineDecorationType = extensionState.getDecorationType('line');
      const summaryDecorationType = extensionState.getDecorationType('summary');
      if (lineDecorationType) {
        editor.setDecorations(lineDecorationType, []);
      }
      if (summaryDecorationType) {
        editor.setDecorations(summaryDecorationType, []);
      }

      vscode.window.showInformationMessage('Explanations cleared');
      logger.info('Explanations cleared');
    }
  );

  // Toggle Side Panel Command
  const toggleSidePanelCommand = vscode.commands.registerCommand(
    'code-explainer.toggleSidePanel',
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('No active editor');
        return;
      }

      const panelManager = getPanelManager();

      // Create or show the panel
      panelManager.createOrShowPanel(context);

      // Get current explanation and update panel
      const explanation = extensionState.getExplanation(editor.document.uri);
      if (explanation) {
        panelManager.updateExplanation(
          editor.document.uri,
          editor.document.fileName,
          editor.document.languageId,
          explanation
        );
      }

      // Set up scroll sync callback
      panelManager.setOnDidScrollToLine((lineNumber: number) => {
        const activeEditor = vscode.window.activeTextEditor;
        if (activeEditor) {
          // lineNumber is 1-indexed, convert to 0-indexed for lineAt
          const lineIndex = lineNumber - 1;
          if (lineIndex >= 0 && lineIndex < activeEditor.document.lineCount) {
            const range = activeEditor.document.lineAt(lineIndex).range;
            // Use revealRange instead of revealLine
            activeEditor.revealRange(
              range,
              vscode.TextEditorRevealType.InCenterIfOutsideViewport
            );
            // Temporarily highlight the line - setSelection takes a Selection
            activeEditor.selection = new vscode.Selection(range.start, range.end);
          }
        }
      });

      // Set up refresh callback
      panelManager.setOnDidRequestRefresh(() => {
        vscode.commands.executeCommand('code-explainer.refreshExplanations');
      });

      // Set up visible range change callback (bi-directional scroll sync)
      panelManager.setOnDidChangeVisibleRange((range: { startLine: number; endLine: number }) => {
        const activeEditor = vscode.window.activeTextEditor;
        if (activeEditor) {
          // Highlight the visible range in the editor
          const startLineIndex = range.startLine - 1;
          const endLineIndex = range.endLine - 1;
          if (startLineIndex >= 0 && endLineIndex < activeEditor.document.lineCount) {
            const startPos = activeEditor.document.lineAt(startLineIndex).range.start;
            const endPos = activeEditor.document.lineAt(endLineIndex).range.end;
            const selection = new vscode.Selection(startPos, endPos);
            activeEditor.selection = selection;
          }
        }
      });

      logger.info('Side panel toggled');
    }
  );

  // Refresh Explanations Command
  const refreshCommand = vscode.commands.registerCommand(
    'code-explainer.refreshExplanations',
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }

      // Re-run explainSelection
      await vscode.commands.executeCommand('code-explainer.explainSelection');
    }
  );

  // Toggle Inline Mode Command
  const toggleInlineModeCommand = vscode.commands.registerCommand(
    'code-explainer.toggleInlineMode',
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }

      const document = editor.document;
      const config = vscode.workspace.getConfiguration('codeExplainer');
      const currentEnabled = config.get<boolean>('inlineEnabled', true);

      // Toggle the setting
      await config.update('inlineEnabled', !currentEnabled, vscode.ConfigurationTarget.Workspace);

      if (!currentEnabled) {
        // Was disabled, now enabled - show explanations
        const explanation = extensionState.getExplanation(document.uri);
        if (explanation) {
          extensionState.setInlineModeEnabled(document.uri, true);
          await showInlineExplanations(editor, explanation, extensionState, logger);
          vscode.window.showInformationMessage('Inline explanations enabled');
        } else {
          // No existing explanation, run explainSelection
          await vscode.commands.executeCommand('code-explainer.explainSelection');
        }
      } else {
        // Was enabled, now disabled - clear decorations
        extensionState.setInlineModeEnabled(document.uri, false);
        const lineDecorationType = extensionState.getDecorationType('line');
        const summaryDecorationType = extensionState.getDecorationType('summary');
        if (lineDecorationType) {
          editor.setDecorations(lineDecorationType, []);
        }
        if (summaryDecorationType) {
          editor.setDecorations(summaryDecorationType, []);
        }
        vscode.window.showInformationMessage('Inline explanations disabled');
      }

      logger.info(`Inline mode toggled: ${!currentEnabled}`);
    }
  );

  // Show Help Command
  const showHelpCommand = vscode.commands.registerCommand(
    'code-explainer.showHelp',
    async () => {
      vscode.window.showInformationMessage(
        'Code Explainer: Select code and run "Explain Selection" to see explanations. Keyboard: Ctrl+Shift+E (Cmd+Shift+E on Mac). Toggle inline mode with the status bar item.',
        { modal: false }
      );
      logger.info('Help displayed');
    }
  );

  // Register all commands
  context.subscriptions.push(
    explainSelectionCommand,
    clearExplanationsCommand,
    toggleSidePanelCommand,
    refreshCommand,
    toggleInlineModeCommand,
    showHelpCommand
  );

  logger.info('Commands registered successfully');
}

export async function showInlineExplanations(
  editor: vscode.TextEditor,
  explanation: import('../engine/explanation-engine.js').SnippetExplanation,
  extensionState: ExtensionState,
  logger: Logger
): Promise<void> {
  const decorationStart = performance.now();

  const lineDecorationType = extensionState.getDecorationType('line');
  const summaryDecorationType = extensionState.getDecorationType('summary');

  if (!lineDecorationType || !summaryDecorationType) {
    logger.error('Decoration types not initialized');
    return;
  }

  // Track explanations per line to handle overlapping (multiple nodes per line)
  const lineToExplanations = new Map<number, string[]>();

  // Group explanations by line
  for (const lineExp of explanation.lineExplanations) {
    const existing = lineToExplanations.get(lineExp.lineNumber) || [];
    existing.push(lineExp.explanation);
    lineToExplanations.set(lineExp.lineNumber, existing);
  }

  const lineDecorations: vscode.DecorationOptions[] = [];
  const summaryDecorations: vscode.DecorationOptions[] = [];

  // Configuration for truncation
  const MAX_SINGLE_EXPLANATION_LENGTH = 80;
  const MAX_COMBINED_EXPLANATION_LENGTH = 150;
  const SEPARATOR = ' | ';

  // Create decorations for each line
  for (const [lineNumber, explanations] of lineToExplanations) {
    const line = editor.document.lineAt(lineNumber - 1);
    if (line.isEmptyOrWhitespace) {
      continue;
    }

    // Build combined explanation text
    let combinedText = explanations.join(SEPARATOR);

    // Truncate if too long
    if (combinedText.length > MAX_COMBINED_EXPLANATION_LENGTH) {
      // First explanation + truncation indicator
      if (explanations.length > 1) {
        combinedText = explanations[0] + SEPARATOR + `... (+${explanations.length - 1} more)`;
      } else {
        combinedText = combinedText.substring(0, MAX_SINGLE_EXPLANATION_LENGTH - 3) + '...';
      }
    }

    const range = new vscode.Range(line.range.end, line.range.end);

    // Create hover message with full explanation
    const hoverMessage = new vscode.MarkdownString();
    hoverMessage.appendText(`Line ${lineNumber}:\n`);
    for (const exp of explanations) {
      hoverMessage.appendText(`• ${exp}\n`);
    }

    lineDecorations.push({
      range,
      hoverMessage,
      renderOptions: {
        after: {
          contentText: ` // ⟶ ${combinedText}`,
        },
      },
    });
  }

  // Add summary decoration at end
  const lastLineExp = explanation.lineExplanations[explanation.lineExplanations.length - 1];
  if (lastLineExp?.lineNumber) {
    const lastLine = editor.document.lineAt(lastLineExp.lineNumber - 1);
    if (lastLine) {
      // Truncate summary if too long
      let summaryText = explanation.summary;
      if (summaryText.length > 200) {
        summaryText = summaryText.substring(0, 197) + '...';
      }

      const summaryRange = new vscode.Range(lastLine.range.end, lastLine.range.end);
      const summaryHover = new vscode.MarkdownString();
      summaryHover.appendText('**Summary:**\n');
      summaryHover.appendText(explanation.summary);

      summaryDecorations.push({
        range: summaryRange,
        hoverMessage: summaryHover,
        renderOptions: {
          after: {
            contentText: `\n// Summary: ${summaryText}`,
          },
        },
      });
    }
  }

  const decorationBuildDuration = performance.now() - decorationStart;

  // Apply decorations in a single batch operation
  const setDecorationsStart = performance.now();
  editor.setDecorations(lineDecorationType, lineDecorations);
  editor.setDecorations(summaryDecorationType, summaryDecorations);
  const setDecorationsDuration = performance.now() - setDecorationsStart;

  const totalDuration = performance.now() - decorationStart;
  console.log(`[Decoration] Built ${lineDecorations.length} decorations in ${decorationBuildDuration.toFixed(2)}ms, set in ${setDecorationsDuration.toFixed(2)}ms (total: ${totalDuration.toFixed(2)}ms)`);

  logger.debug(`Applied ${lineDecorations.length} line decorations, ${summaryDecorations.length} summary decorations`);
}