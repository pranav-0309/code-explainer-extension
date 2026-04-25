// Webview Panel Manager
// Handles creation, lifecycle, and messaging for the explanation panel

import * as vscode from 'vscode';
import * as path from 'path';
import { ExtensionToWebviewMessage, ExplanationPanelData, WebviewToExtensionMessage } from './types.js';
import type { SnippetExplanation } from '../engine/explanation-engine.js';

/** Panel instance state */
interface PanelInstance {
  panel: vscode.WebviewPanel;
  disposables: vscode.Disposable[];
}

/**
 * Manages the webview panel for code explanations
 */
export class ExplanationPanelManager {
  private static instance: ExplanationPanelManager | null = null;
  private panelInstance: PanelInstance | null = null;
  private currentDocumentUri: vscode.Uri | null = null;
  private onDidChangeVisibleRange: ((range: { startLine: number; endLine: number }) => void) | null = null;
  private onDidRequestRefresh: (() => void) | null = null;
  private onDidRequestPanelClose: (() => void) | null = null;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): ExplanationPanelManager {
    if (!ExplanationPanelManager.instance) {
      ExplanationPanelManager.instance = new ExplanationPanelManager();
    }
    return ExplanationPanelManager.instance;
  }

  /**
   * Set callback for when user scrolls to a line in the panel (requests editor scroll)
   */
  setOnDidScrollToLine(callback: (lineNumber: number) => void): void {
    this.scrollToLineCallback = callback;
  }

  /**
   * Set callback for when user requests refresh
   */
  setOnDidRequestRefresh(callback: () => void): void {
    this.onDidRequestRefresh = callback;
  }

  /**
    * Set callback for when panel requests close
    */
  setOnDidRequestPanelClose(callback: () => void): void {
    this.onDidRequestPanelClose = callback;
  }

  /**
   * Set callback for when visible range changes in panel (bi-directional scroll sync)
   */
  setOnDidChangeVisibleRange(callback: (range: { startLine: number; endLine: number }) => void): void {
    this.onDidChangeVisibleRange = callback;
  }

  private scrollToLineCallback: ((lineNumber: number) => void) | null = null;

  /**
   * Create or show the webview panel
   * @param context VS Code extension context
   * @returns The webview panel
   */
  createOrShowPanel(context: vscode.ExtensionContext): vscode.WebviewPanel {
    // If panel already exists, reveal it
    if (this.panelInstance) {
      this.panelInstance.panel.reveal(vscode.ViewColumn.Beside, true);
      return this.panelInstance.panel;
    }

    // Create new panel
    const panel = vscode.window.createWebviewPanel(
      'codeExplainerPanel',
      'Code Explainer',
      {
        viewColumn: vscode.ViewColumn.Beside,
        preserveFocus: true,
      },
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [this.getWebviewResourceRoot(context)],
      }
    );

    // Set panel icon (uses default VS Code icon)
    panel.iconPath = vscode.Uri.file(path.join(context.extensionPath, 'media', 'icon.png'));

    // Set HTML content
    panel.webview.html = this.getHtmlContent(panel.webview, context);

    // Track current panel
    const disposables: vscode.Disposable[] = [];

    // Handle messages from webview
    disposables.push(
      panel.webview.onDidReceiveMessage(this.handleWebviewMessage.bind(this))
    );

    // Handle panel close
    disposables.push(
      panel.onDidDispose(() => {
        this.disposePanel();
        this.onDidRequestPanelClose?.();
      })
    );

    // Handle visibility change
    disposables.push(
      panel.onDidChangeViewState((e) => {
        if (e.webviewPanel.visible) {
          // Refresh content when panel becomes visible
          const currentUri = this.currentDocumentUri;
          if (currentUri) {
            this.currentDocumentUri = null; // Force refresh
            this.refreshPanelContent(currentUri);
          }
        }
      })
    );

    this.panelInstance = { panel, disposables };

    return panel;
  }

  /**
   * Get the current panel if it exists
   */
  getPanel(): vscode.WebviewPanel | null {
    return this.panelInstance?.panel ?? null;
  }

  /**
   * Check if panel exists and is visible
   */
  isPanelVisible(): boolean {
    return this.panelInstance?.panel.visible ?? false;
  }

  /**
   * Dispose the panel
   */
  disposePanel(): void {
    if (this.panelInstance) {
      for (const disposable of this.panelInstance.disposables) {
        disposable.dispose();
      }
      this.panelInstance.panel.dispose();
      this.panelInstance = null;
    }
  }

  /**
   * Update the panel content with explanation data
   */
  updateExplanation(
    documentUri: vscode.Uri,
    fileName: string,
    language: string,
    explanation: SnippetExplanation,
    visibleRange?: { startLine: number; endLine: number }
  ): void {
    this.currentDocumentUri = documentUri;

    if (!this.panelInstance) {
      // Panel will be created with content when shown
      return;
    }

    const panelData: ExplanationPanelData = {
      fileName,
      language,
      lineExplanations: explanation.lineExplanations.map((le) => ({
        lineNumber: le.lineNumber,
        code: '', // Code will be populated from editor in extension
        explanation: le.explanation,
      })),
      snippetSummary: explanation.summary,
      overview: explanation.overview,
      visibleRange,
      lastUpdated: new Date().toISOString(),
    };

    const message: ExtensionToWebviewMessage = {
      type: 'explanationUpdate',
      data: panelData,
    };

    this.panelInstance.panel.webview.postMessage(message);
  }

  /**
   * Update the visible range in the panel (for scroll sync)
   */
  updateVisibleRange(startLine: number, endLine: number): void {
    if (!this.panelInstance) return;

    const message: ExtensionToWebviewMessage = {
      type: 'visibleRange',
      data: { startLine, endLine },
    };

    this.panelInstance.panel.webview.postMessage(message);
  }

  /**
   * Refresh panel content for current document
   */
  private refreshPanelContent(_uri: vscode.Uri): void {
    if (!this.panelInstance) return;

    // The actual refresh is handled by the extension command
    // This just notifies that we want a refresh
    this.onDidRequestRefresh?.();
  }

  /**
   * Handle messages received from webview
   */
  private async handleWebviewMessage(message: WebviewToExtensionMessage): Promise<void> {
    switch (message.type) {
      case 'ready':
        // Webview is ready - can send initial data if needed
        break;

      case 'scrollToLine':
        // User clicked a line in the panel, scroll editor to that line
        if (typeof message.data === 'number') {
          this.scrollToLineCallback?.(message.data);
        }
        break;

      case 'visibleRange':
        // User scrolled in the panel, update visible range
        if (message.data && typeof message.data === 'object' && 'startLine' in message.data) {
          this.onDidChangeVisibleRange?.({
            startLine: message.data.startLine,
            endLine: message.data.endLine,
          });
        }
        break;

      case 'refreshRequest':
        this.onDidRequestRefresh?.();
        break;

      case 'panelClose':
        this.disposePanel();
        this.onDidRequestPanelClose?.();
        break;

      default:
        vscode.window.showWarningMessage(`Unknown message type from webview: ${(message as { type: string }).type}`);
    }
  }

  /**
   * Get the HTML content for the webview
   */
  private getHtmlContent(_webview: vscode.Webview, _context: vscode.ExtensionContext): string {
    // Using inline HTML for simplicity
    // In production, could read from file using fs.readFileSync
    // But keeping it inline ensures the extension works without additional file loading
    return this.getInlineHtml();
  }

  /**
   * Get inline HTML content
   */
  private getInlineHtml(): string {
    // Inline HTML template

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;">
  <title>Code Explainer</title>
  <style>
    :root {
      --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      --font-mono: 'SF Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
      /* Dark theme (VS Code default dark) */
      --bg-primary: #1e1e1e;
      --bg-secondary: #252526;
      --bg-tertiary: #2d2d30;
      --bg-hover: #37373d;
      --text-primary: #d4d4d4;
      --text-secondary: #9d9d9d;
      --text-muted: #6e6e6e;
      --accent-blue: #4fc1ff;
      --accent-green: #89d185;
      --accent-orange: #cca700;
      --accent-red: #f48771;
      --border-color: #3c3c3c;
      --code-bg: #1a1a1a;
      --line-number-color: #858585;
      --explanation-bg: #2d2d30;
    }

    /* Light theme override */
    @media (prefers-color-scheme: light) {
      :root {
        --bg-primary: #ffffff;
        --bg-secondary: #f3f3f3;
        --bg-tertiary: #e8e8e8;
        --bg-hover: #e0e0e0;
        --text-primary: #333333;
        --text-secondary: #6e6e6e;
        --text-muted: #999999;
        --accent-blue: #007acc;
        --accent-green: #16825d;
        --accent-orange: #b07d00;
        --accent-red: #d32f2f;
        --border-color: #d4d4d4;
        --code-bg: #f5f5f5;
        --line-number-color: #999999;
        --explanation-bg: #f3f3f3;
      }
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: var(--font-sans);
      font-size: 13px;
      line-height: 1.5;
      color: var(--text-primary);
      background-color: var(--bg-primary);
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background-color: var(--bg-secondary);
      border-bottom: 1px solid var(--border-color);
      flex-shrink: 0;
    }

    .header-info {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .file-name {
      font-weight: 600;
      color: var(--text-primary);
    }

    .language-badge {
      padding: 2px 6px;
      background-color: var(--bg-tertiary);
      border-radius: 3px;
      font-size: 11px;
      color: var(--text-secondary);
      text-transform: uppercase;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .help-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      background: transparent;
      border: 1px solid var(--border-color);
      border-radius: 3px;
      color: var(--text-secondary);
      font-size: 14px;
      cursor: pointer;
      transition: all 0.15s;
    }

    .help-btn:hover {
      background-color: var(--bg-hover);
      color: var(--text-primary);
      border-color: var(--text-muted);
    }

    .last-updated {
      font-size: 11px;
      color: var(--text-muted);
      font-style: italic;
    }

    .refresh-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      background-color: var(--bg-tertiary);
      border: 1px solid var(--border-color);
      border-radius: 3px;
      color: var(--text-primary);
      font-size: 12px;
      cursor: pointer;
      transition: background-color 0.15s;
    }

    .refresh-btn:hover {
      background-color: var(--bg-hover);
    }

    .refresh-btn svg {
      width: 14px;
      height: 14px;
    }

    .tab-nav {
      display: flex;
      gap: 2px;
      padding: 8px 12px 0;
      background-color: var(--bg-secondary);
      border-bottom: 1px solid var(--border-color);
      flex-shrink: 0;
    }

    .tab-btn {
      padding: 8px 16px;
      background: transparent;
      border: none;
      border-bottom: 2px solid transparent;
      color: var(--text-secondary);
      font-size: 13px;
      cursor: pointer;
      transition: all 0.15s;
    }

    .tab-btn:hover {
      color: var(--text-primary);
    }

    .tab-btn.active {
      color: var(--accent-blue);
      border-bottom-color: var(--accent-blue);
    }

    .content {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
    }

    .tab-content {
      display: none;
      opacity: 0;
      animation: fadeIn 0.3s ease-out forwards;
    }

    .tab-content.active {
      display: block;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .overview-section {
      margin-bottom: 20px;
    }

    .overview-title {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-muted);
      margin-bottom: 8px;
    }

    .overview-text {
      color: var(--text-primary);
      line-height: 1.6;
    }

    .summary-box {
      background-color: var(--bg-tertiary);
      border-left: 3px solid var(--accent-blue);
      padding: 12px 16px;
      border-radius: 0 4px 4px 0;
    }

    .summary-text {
      color: var(--text-primary);
      line-height: 1.6;
    }

    .line-explanations {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .line-item {
      background-color: var(--explanation-bg);
      border-radius: 4px;
      overflow: hidden;
      cursor: pointer;
      transition: box-shadow 0.15s, transform 0.15s;
      animation: fadeInUp 0.3s ease-out forwards;
      opacity: 0;
    }

    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(4px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .line-item:hover {
      box-shadow: 0 0 0 1px var(--accent-blue);
    }

    .line-header {
      display: flex;
      align-items: stretch;
      background-color: var(--bg-tertiary);
    }

    .line-number {
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 48px;
      padding: 8px;
      background-color: var(--code-bg);
      color: var(--line-number-color);
      font-family: var(--font-mono);
      font-size: 12px;
      border-right: 1px solid var(--border-color);
      user-select: none;
    }

    .line-code {
      flex: 1;
      padding: 8px 12px;
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--accent-green);
      overflow-x: auto;
      white-space: pre;
    }

    .line-explanation {
      padding: 10px 12px;
      color: var(--text-primary);
      border-top: 1px solid var(--border-color);
      line-height: 1.6;
    }

    .line-explanation-text {
      line-height: 1.5;
      color: var(--text-primary);
    }

    .summary-content {
      background-color: var(--bg-tertiary);
      border-radius: 4px;
      padding: 16px;
    }

    .summary-section {
      margin-bottom: 16px;
    }

    .summary-section:last-child {
      margin-bottom: 0;
    }

    .summary-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-muted);
      margin-bottom: 6px;
    }

    .summary-value {
      color: var(--text-primary);
      line-height: 1.6;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--text-muted);
      text-align: center;
      padding: 20px;
    }

    .empty-state-icon {
      font-size: 48px;
      margin-bottom: 12px;
      opacity: 0.5;
    }

    .empty-state-text {
      font-size: 14px;
      margin-bottom: 8px;
    }

    .empty-state-hint {
      font-size: 12px;
      color: var(--text-muted);
    }

    ::-webkit-scrollbar {
      width: 10px;
      height: 10px;
    }

    ::-webkit-scrollbar-track {
      background: var(--bg-primary);
    }

    ::-webkit-scrollbar-thumb {
      background: var(--bg-tertiary);
      border-radius: 5px;
    }

    ::-webkit-scrollbar-thumb:hover {
      background: var(--bg-hover);
    }

    .line-item.visible-range {
      box-shadow: 0 0 0 2px var(--accent-blue);
    }

    .loading {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
    }

    .spinner {
      width: 24px;
      height: 24px;
      border: 2px solid var(--border-color);
      border-top-color: var(--accent-blue);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (max-width: 400px) {
      .header {
        flex-direction: column;
        gap: 8px;
        align-items: flex-start;
      }

      .tab-btn {
        padding: 6px 12px;
        font-size: 12px;
      }
    }

    .help-modal {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .help-content {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      max-width: 420px;
      max-height: 80vh;
      overflow: auto;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }

    .help-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      border-bottom: 1px solid var(--border-color);
    }

    .help-header h2 {
      font-size: 15px;
      font-weight: 600;
      color: var(--text-primary);
      margin: 0;
    }

    .help-close {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      border-radius: 3px;
      color: var(--text-secondary);
      font-size: 16px;
      cursor: pointer;
    }

    .help-close:hover {
      background: var(--bg-hover);
      color: var(--text-primary);
    }

    .help-body {
      padding: 16px;
    }

    .help-body section {
      margin-bottom: 16px;
    }

    .help-body section:last-child {
      margin-bottom: 0;
    }

    .help-body h3 {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 0 0 8px;
    }

    .help-body p {
      color: var(--text-primary);
      line-height: 1.5;
      margin: 0;
    }

    .help-body ol, .help-body ul {
      margin: 0;
      padding-left: 20px;
      color: var(--text-primary);
      line-height: 1.6;
    }

    .help-body li {
      margin-bottom: 4px;
    }

    .help-body strong {
      color: var(--accent-blue);
    }
  </style>
</head>
<body>
  <header class="header">
    <div class="header-info">
      <span class="file-name" id="fileName">No file selected</span>
      <span class="language-badge" id="languageBadge">-</span>
    </div>
    <div class="header-right">
      <span class="last-updated" id="lastUpdated"></span>
      <button class="help-btn" id="helpBtn" title="What is this?">
        ?
      </button>
      <button class="refresh-btn" id="refreshBtn" title="Refresh explanations (Ctrl+Shift+R)">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2.5 8a5.5 5.5 0 1 0 1-3.5M2.5 2.5V6h3.5"/>
        </svg>
        Refresh
      </button>
    </div>
  </header>

  <nav class="tab-nav">
    <button class="tab-btn active" data-tab="overview">Overview</button>
    <button class="tab-btn" data-tab="line-by-line">Line-by-Line</button>
    <button class="tab-btn" data-tab="summary">Summary</button>
  </nav>

  <main class="content" id="content">
    <div class="empty-state" id="emptyState">
      <div class="empty-state-icon">&#x1F4DD;</div>
      <div class="empty-state-text">No explanations yet</div>
      <div class="empty-state-hint">Select code and run "Explain Selection"</div>
    </div>

    <div class="tab-content" id="overviewTab">
      <div class="overview-section">
        <div class="overview-title">Overview</div>
        <div class="overview-text" id="overviewText"></div>
      </div>
      <div class="overview-section">
        <div class="overview-title">Summary</div>
        <div class="summary-box">
          <div class="summary-text" id="summaryText"></div>
        </div>
      </div>
    </div>

    <div class="tab-content" id="lineByLineTab">
      <div class="line-explanations" id="lineExplanations"></div>
    </div>

    <div class="tab-content" id="summaryTab">
      <div class="summary-content">
        <div class="summary-section">
          <div class="summary-label">Snippet Summary</div>
          <div class="summary-value" id="snippetSummary"></div>
        </div>
        <div class="summary-section">
          <div class="summary-label">Full Overview</div>
          <div class="summary-value" id="fullOverview"></div>
        </div>
      </div>
    </div>

    <div class="loading" id="loadingState" style="display: none;">
      <div class="spinner"></div>
    </div>

    <div class="help-modal" id="helpModal" style="display: none;">
      <div class="help-content">
        <div class="help-header">
          <h2>What is Code Explainer?</h2>
          <button class="help-close" id="helpCloseBtn" title="Close">x</button>
        </div>
        <div class="help-body">
          <section>
            <h3>What it does</h3>
            <p>Code Explainer provides human-readable explanations for code snippets directly in your editor. It helps you understand what code does without leaving VS Code.</p>
          </section>
          <section>
            <h3>How to use</h3>
            <ol>
              <li>Select code in the editor</li>
              <li>Press <strong>Ctrl+Shift+E</strong> (or right-click and choose "Explain Selection")</li>
              <li>View explanations inline or in the side panel</li>
            </ol>
          </section>
          <section>
            <h3>Features</h3>
            <ul>
              <li><strong>Inline mode:</strong> See explanations next to each line</li>
              <li><strong>Side panel:</strong> Click the status bar item for detailed view</li>
              <li><strong>Scroll sync:</strong> Panel follows your cursor position</li>
            </ul>
          </section>
          <section>
            <h3>Limitations</h3>
            <ul>
              <li>Works best with Python, JavaScript, and TypeScript</li>
              <li>Complex code may have simplified explanations</li>
              <li>Explanations refresh when you edit code</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  </main>

  <script>
    (function() {
      const fileNameEl = document.getElementById('fileName');
      const languageBadgeEl = document.getElementById('languageBadge');
      const refreshBtn = document.getElementById('refreshBtn');
      const emptyStateEl = document.getElementById('emptyState');
      const overviewTab = document.getElementById('overviewTab');
      const lineByLineTab = document.getElementById('lineByLineTab');
      const summaryTab = document.getElementById('summaryTab');
      const overviewTextEl = document.getElementById('overviewText');
      const summaryTextEl = document.getElementById('summaryText');
      const lineExplanationsEl = document.getElementById('lineExplanations');
      const snippetSummaryEl = document.getElementById('snippetSummary');
const fullOverviewEl = document.getElementById('fullOverview');
      const lastUpdatedEl = document.getElementById('lastUpdated');
      const helpBtn = document.getElementById('helpBtn');
      const helpModal = document.getElementById('helpModal');
      const helpCloseBtn = document.getElementById('helpCloseBtn');

      let currentTab = 'overview';
      let explanationData = null;
      let isReady = false;

      tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const tab = btn.dataset.tab;
          switchTab(tab);
        });
      });

      function switchTab(tab) {
        currentTab = tab;
        tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        overviewTab.classList.toggle('active', tab === 'overview');
        lineByLineTab.classList.toggle('active', tab === 'line-by-line');
        summaryTab.classList.toggle('active', tab === 'summary');
      }

      refreshBtn.addEventListener('click', () => {
        if (isReady) {
          window.parent.postMessage({ type: 'refreshRequest' }, '*');
        }
      });

      helpBtn.addEventListener('click', () => {
        helpModal.style.display = 'flex';
      });

      helpCloseBtn.addEventListener('click', () => {
        helpModal.style.display = 'none';
      });

      helpModal.addEventListener('click', (e) => {
        if (e.target === helpModal) {
          helpModal.style.display = 'none';
        }
      });

      function renderExplanationData(data) {
        if (!data) return;
        explanationData = data;
        emptyStateEl.style.display = 'none';

        fileNameEl.textContent = data.fileName || 'Unknown file';
        languageBadgeEl.textContent = data.language || '-';

        // Update last updated timestamp
        if (data.lastUpdated) {
          const date = new Date(data.lastUpdated);
          lastUpdatedEl.textContent = 'Updated: ' + date.toLocaleTimeString();
        } else {
          lastUpdatedEl.textContent = '';
        }

        overviewTextEl.textContent = data.overview || 'No overview available';
        summaryTextEl.textContent = data.snippetSummary || 'No summary available';

        renderLineExplanations(data.lineExplanations || []);

        snippetSummaryEl.textContent = data.snippetSummary || 'No summary available';
        fullOverviewEl.textContent = data.overview || 'No overview available';

        if (data.visibleRange) {
          highlightVisibleRange(data.visibleRange.startLine, data.visibleRange.endLine);
        }
      }

      function renderLineExplanations(lineExplanations) {
        const VIRTUALIZATION_THRESHOLD = 100;
        const BATCH_SIZE = 50;

        lineExplanationsEl.innerHTML = '';

        // For small selections, render all at once
        if (lineExplanations.length <= VIRTUALIZATION_THRESHOLD) {
          lineExplanations.forEach(item => {
            lineExplanationsEl.appendChild(createLineItem(item));
          });
          return;
        }

        // Virtualization for large selections
        let renderedCount = 0;
        let observer = null;

        function createLineItem(item) {
          const lineItem = document.createElement('div');
          lineItem.className = 'line-item';
          lineItem.dataset.lineNumber = item.lineNumber;
          lineItem.innerHTML = '<div class="line-header"><div class="line-number">' + item.lineNumber + '</div><div class="line-code">' + escapeHtml(item.code || '') + '</div></div><div class="line-explanation"><div class="line-explanation-text">' + escapeHtml(item.explanation || '') + '</div></div>';
          lineItem.style.opacity = '0';

          lineItem.addEventListener('click', () => {
            window.parent.postMessage({ type: 'scrollToLine', data: item.lineNumber }, '*');
          });

          return lineItem;
        }

        function renderBatch(startIndex: number): void {
          const endIndex = Math.min(startIndex + BATCH_SIZE, lineExplanations.length);

          for (let i = startIndex; i < endIndex; i++) {
            const item = lineExplanations[i];
            const lineItem = createLineItem(item);
            lineExplanationsEl.appendChild(lineItem);

            // Trigger fade-in animation
            requestAnimationFrame(() => {
              lineItem.style.opacity = '';
            });

            renderedCount++;
          }

          // Set up intersection observer for remaining items
          if (renderedCount < lineExplanations.length) {
            const lastRendered = lineExplanationsEl.children[lineExplanationsEl.children.length - 1];
            if (lastRendered && observer) {
              observer.observe(lastRendered);
            }
          }
        }

        // Create intersection observer for lazy loading
        observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting && renderedCount < lineExplanations.length) {
              renderBatch(renderedCount);
            }
          });
        }, {
          root: lineExplanationsEl,
          rootMargin: '100px',
          threshold: 0
        });

        // Render first batch immediately
        renderBatch(0);

        console.log('[Panel] Virtualized rendering: ' + lineExplanations.length + ' items, threshold=' + VIRTUALIZATION_THRESHOLD + ', batchSize=' + BATCH_SIZE);
      }

      function highlightVisibleRange(startLine, endLine) {
        document.querySelectorAll('.line-item.visible-range').forEach(el => el.classList.remove('visible-range'));
        document.querySelectorAll('.line-item').forEach(el => {
          const lineNum = parseInt(el.dataset.lineNumber, 10);
          if (lineNum >= startLine && lineNum <= endLine) {
            el.classList.add('visible-range');
          }
        });

        const firstVisible = document.querySelector('.line-item[data-line-number="' + startLine + '"]');
        if (firstVisible) {
          firstVisible.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }

      function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
      }

      function showEmptyState() {
        emptyStateEl.style.display = 'flex';
        overviewTab.classList.remove('active');
        lineByLineTab.classList.remove('active');
        summaryTab.classList.remove('active');
      }

      window.addEventListener('message', (event) => {
        const message = event.data;
        if (!message || !message.type) return;

        switch (message.type) {
          case 'explanationUpdate':
            if (message.data) {
              renderExplanationData(message.data);
            } else {
              showEmptyState();
            }
            break;

          case 'visibleRange':
            if (message.data) {
              highlightVisibleRange(message.data.startLine, message.data.endLine);
            }
            break;
        }
      });

      window.addEventListener('load', () => {
        isReady = true;
        window.parent.postMessage({ type: 'ready' }, '*');
      });

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && explanationData) {
          renderExplanationData(explanationData);
        }
      });
    })();
  </script>
</body>
</html>`;
  }

  /**
   * Get the resource root for webview files
   */
  private getWebviewResourceRoot(context: vscode.ExtensionContext): vscode.Uri {
    return vscode.Uri.file(path.join(context.extensionPath, 'src', 'webview'));
  }
}

/**
 * Convenience function to get the panel manager instance
 */
export function getPanelManager(): ExplanationPanelManager {
  return ExplanationPanelManager.getInstance();
}