// Code Explainer - VS Code Extension
// Main entry point

import * as vscode from 'vscode';
import { registerCommands, showInlineExplanations } from './vscode/commands.js';
import { ExtensionState } from './vscode/extension-state.js';
import { Logger } from './vscode/logger.js';
import { getPanelManager } from './webview/index.js';

let logger: Logger;
let extensionState: ExtensionState;
let activeEditorChangeListener: vscode.Disposable;
let selectionChangeListener: vscode.Disposable;
let statusBarItem: vscode.StatusBarItem;
let visibleRangeChangeListener: vscode.Disposable;

/** Debounce timer for auto-refresh */
let autoRefreshDebounceTimer: NodeJS.Timeout | null = null;
const AUTO_REFRESH_DEBOUNCE_MS = 500;

/** Throttle timer for scroll sync */
let scrollSyncDebounceTimer: NodeJS.Timeout | null = null;
const SCROLL_SYNC_DEBOUNCE_MS = 100;

export function activate(context: vscode.ExtensionContext): void {
  // Initialize logger
  logger = new Logger('info');
  logger.info('Code Explainer extension activating...');

  // Initialize extension state
  extensionState = new ExtensionState();

  // Register commands
  registerCommands(context, extensionState, logger);

  // Set up status bar
  statusBarItem = vscode.window.createStatusBarItem(
    'code-explainer-status',
    vscode.StatusBarAlignment.Right,
    0
  );
  statusBarItem.text = '$(info) Code Explainer';
  statusBarItem.tooltip = 'Code Explainer: Click to toggle side panel';
  statusBarItem.command = 'code-explainer.toggleSidePanel';
  statusBarItem.show();

  context.subscriptions.push(statusBarItem);

  // Listen for document changes to invalidate explanations
  vscode.workspace.onDidChangeTextDocument(async (event) => {
    const config = vscode.workspace.getConfiguration('codeExplainer');
    const autoRefresh = config.get<boolean>('autoRefresh', false);

    if (autoRefresh && extensionState.hasExplanation(event.document.uri)) {
      // Debounce auto-refresh to prevent excessive updates
      if (autoRefreshDebounceTimer) {
        clearTimeout(autoRefreshDebounceTimer);
      }

      autoRefreshDebounceTimer = setTimeout(async () => {
        autoRefreshDebounceTimer = null;

        // Check for line deletions and update state
        for (const change of event.contentChanges) {
          if (change.text === '' && change.rangeLength > 0) {
            // Lines were deleted
            const deletedLines = change.range.end.line - change.range.start.line + 1;
            for (let i = 0; i < deletedLines; i++) {
              extensionState.handleLineDeletion(event.document.uri, change.range.start.line + 1);
            }
          }
        }

        // Re-render decorations to reflect any line number changes
        const editor = vscode.window.activeTextEditor;
        if (editor && editor.document.uri.toString() === event.document.uri.toString()) {
          const explanation = extensionState.getExplanation(event.document.uri);
          if (explanation && extensionState.isInlineModeEnabled(event.document.uri)) {
            await showInlineExplanations(editor, explanation, extensionState, logger);
          }
        }

        // Show notification that auto-refresh occurred (note: updates positions, doesn't regenerate text)
        vscode.window.showInformationMessage('Code Explainer: Decorations repositioned after edit. Run "Refresh Explanations" to regenerate.');

        logger.info('Auto-refresh triggered for document changes');
      }, AUTO_REFRESH_DEBOUNCE_MS);
    } else if (extensionState.hasExplanation(event.document.uri)) {
      // Without auto-refresh: mark as stale only if we have an explanation
      extensionState.invalidateForDocument(event.document.uri);
      // Update status bar to show stale state
      updateStatusBar(event.document.uri, 'stale');
    }
  });

  // Listen for active editor changes to refresh decorations
  activeEditorChangeListener = vscode.window.onDidChangeActiveTextEditor((editor) => {
    if (editor) {
      // Update status bar based on current document state
      updateStatusBar(editor.document.uri, 'active');
      logger.debug(`Active editor changed to: ${editor.document.uri}`);
    }
  });
  context.subscriptions.push(activeEditorChangeListener);

  // Listen for selection changes (for context menu commands)
  selectionChangeListener = vscode.window.onDidChangeTextEditorSelection((event) => {
    if (event.textEditor) {
      logger.debug(`Selection changed in: ${event.textEditor.document.uri}`);
    }
  });
  context.subscriptions.push(selectionChangeListener);

  // Listen for document close to clean up state
  vscode.workspace.onDidCloseTextDocument((event) => {
    extensionState.clearForDocument(event.uri);
  });

  // Handle window focus change
  vscode.window.onDidChangeWindowState((windowState) => {
    if (windowState.focused && vscode.window.activeTextEditor) {
      const editor = vscode.window.activeTextEditor;
      updateStatusBar(editor.document.uri, 'active');
    }
  });

  // Set up scroll synchronization with panel
  visibleRangeChangeListener = vscode.window.onDidChangeTextEditorVisibleRanges((event) => {
    if (!event.textEditor) return;

    const panelManager = getPanelManager();
    if (!panelManager.isPanelVisible()) return;

    // Throttle scroll updates
    if (scrollSyncDebounceTimer) {
      clearTimeout(scrollSyncDebounceTimer);
    }

    scrollSyncDebounceTimer = setTimeout(() => {
      scrollSyncDebounceTimer = null;

      const visibleRanges = event.textEditor.visibleRanges;
      if (visibleRanges.length > 0 && visibleRanges[0]) {
        const firstRange = visibleRanges[0];
        const startLine = firstRange.start.line + 1; // 1-indexed
        const endLine = firstRange.end.line + 1;
        panelManager.updateVisibleRange(startLine, endLine);
      }
    }, SCROLL_SYNC_DEBOUNCE_MS);
  });
  context.subscriptions.push(visibleRangeChangeListener);

  logger.info('Code Explainer extension activated successfully');
}

/**
 * Update status bar based on current document state
 */
function updateStatusBar(uri: vscode.Uri, state: 'active' | 'stale' | 'cleared'): void {
  if (!statusBarItem) return;

  const hasExplanation = extensionState.hasExplanation(uri);
  const isStale = extensionState.isStale(uri);
  const inlineEnabled = extensionState.isInlineModeEnabled(uri);

  switch (state) {
    case 'stale':
      statusBarItem.text = '$(warning) Code Explainer';
      statusBarItem.tooltip = 'Code Explainer: Explanations may be stale. Click to refresh.';
      break;
    case 'cleared':
      statusBarItem.text = '$(info) Code Explainer';
      statusBarItem.tooltip = 'Code Explainer: Click to toggle side panel';
      break;
    case 'active':
    default:
      if (!hasExplanation) {
        statusBarItem.text = '$(info) Code Explainer';
        statusBarItem.tooltip = 'Code Explainer: Select code and run "Explain Selection"';
      } else if (isStale) {
        statusBarItem.text = '$(warning) Code Explainer';
        statusBarItem.tooltip = 'Code Explainer: Explanations are stale. Run "Refresh Explanations" to update.';
      } else if (inlineEnabled) {
        statusBarItem.text = '$(check) Code Explainer';
        statusBarItem.tooltip = 'Code Explainer: Inline mode active. Run "Clear Explanations" to remove.';
      } else {
        statusBarItem.text = '$(pass) Code Explainer';
        statusBarItem.tooltip = 'Code Explainer: Explanations available. Run "Toggle Inline Mode" to show.';
      }
      break;
  }
}

export function deactivate(): void {
  logger?.info('Code Explainer extension deactivating...');
  if (autoRefreshDebounceTimer) {
    clearTimeout(autoRefreshDebounceTimer);
  }
  if (scrollSyncDebounceTimer) {
    clearTimeout(scrollSyncDebounceTimer);
  }
  getPanelManager().disposePanel();
  extensionState?.disposeDecorationTypes();
  extensionState?.clearAll();
  activeEditorChangeListener?.dispose();
  selectionChangeListener?.dispose();
  visibleRangeChangeListener?.dispose();
  logger?.info('Code Explainer extension deactivated');
}