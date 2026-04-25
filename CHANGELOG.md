# Changelog

All notable changes to this extension will be documented in this file.

## [1.0.0] - 2026-04-25

### Added
- **Multi-Language Support**: Works with Python, JavaScript, and TypeScript
- **Inline Explanations**: Hover over code to see line-by-line explanations directly in the editor
- **Side Panel Mode**: Toggle a dedicated panel for detailed explanations
- **Keyboard Shortcuts**: Press `Ctrl+Shift+E` (or `Cmd+Shift+E` on Mac) to explain selected code
- **Smart Summaries**: Get coherent 2-5 sentence descriptions of what your code does
- **Configurable Verbosity**: Choose between `brief` and `detailed` explanation levels
- **Performance Optimized**: Handles large selections efficiently with caching and virtualized rendering
- **Auto-open Panel Option**: Automatically open side panel after explanation
- **Status Bar Integration**: Shows when explanations are active

### Features
- Rule-based explanation engine (no internet required)
- AST parsing for Python (py-ast), JavaScript and TypeScript (Babel)
- Template-based explanation generation
- 129 passing tests across all parsers and engines
- Comprehensive inline and panel UI modes

### Commands
- `Explain Selection`: Explain selected code (`Ctrl+Shift+E`)
- `Clear Explanations`: Remove all explanations from editor
- `Toggle Side Panel`: Show/hide the explanation panel
- `Refresh Explanations`: Regenerate explanations for current selection
- `Toggle Inline Mode`: Enable/disable inline line annotations

### Configuration
- `codeExplainer.inlineEnabled`: Enable inline line-by-line explanations
- `codeExplainer.verbosity`: Verbosity level (brief/detailed)
- `codeExplainer.autoOpenPanel`: Automatically open side panel
- `codeExplainer.debugMode`: Enable debug mode for verbose logging

## [0.1.0] - Previous Development Version

Initial development builds with basic Python and JavaScript parsing support.

---

## Release Notes Format

Changes are categorized as:
- **Added**: New features
- **Changed**: Changes in existing functionality
- **Deprecated**: Soon-to-be removed features
- **Removed**: Removed features
- **Fixed**: Bug fixes
- **Security**: Vulnerability fixes
