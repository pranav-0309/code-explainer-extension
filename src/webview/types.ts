// Webview Panel Type Definitions
// Shared types for the explanation panel webview

/**
 * Represents a single line's explanation
 */
export interface LineExplanation {
  lineNumber: number;
  code: string;
  explanation: string;
}

/**
 * Data structure for the explanation panel
 */
export interface ExplanationPanelData {
  /** Name of the file being explained */
  fileName: string;
  /** Language ID (e.g., 'python', 'javascript') */
  language: string;
  /** Line-by-line explanations */
  lineExplanations: LineExplanation[];
  /** Brief summary of the snippet */
  snippetSummary: string;
  /** High-level overview */
  overview: string;
  /** Currently visible range in the editor (for scroll sync) */
  visibleRange?: {
    startLine: number;
    endLine: number;
  };
  /** Timestamp when explanation was generated (ISO string) */
  lastUpdated?: string;
}

/**
 * Message types sent between webview and extension
 */
export type WebviewMessageType =
  | 'explanationUpdate'
  | 'visibleRange'
  | 'ready'
  | 'scrollToLine'
  | 'refreshRequest'
  | 'panelClose';

/**
 * Message from webview to extension
 */
export interface WebviewToExtensionMessage {
  type: 'ready' | 'visibleRange' | 'scrollToLine' | 'refreshRequest' | 'panelClose';
  data?: { startLine: number; endLine: number } | number;
}

/**
 * Message from extension to webview
 */
export interface ExtensionToWebviewMessage {
  type: 'explanationUpdate' | 'visibleRange';
  data?: ExplanationPanelData | { startLine: number; endLine: number };
}

/**
 * Union type for all webview messages
 */
export type WebviewMessage = WebviewToExtensionMessage | ExtensionToWebviewMessage;

/**
 * Tab types available in the panel
 */
export type PanelTab = 'overview' | 'line-by-line' | 'summary';

/**
 * State for the webview panel
 */
export interface PanelState {
  /** Currently active tab */
  activeTab: PanelTab;
  /** Current explanation data */
  explanationData: ExplanationPanelData | null;
  /** Whether the panel is ready to receive messages */
  isReady: boolean;
}