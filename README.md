# Code Explainer for VS Code

Get instant, human-readable explanations for Python, JavaScript, and TypeScript code directly in your editor. Perfect for learning new codebases, understanding complex logic, or helping beginners.

![Code Explainer in Action](https://raw.githubusercontent.com/developer/code-explainer-extension/main/docs/demo.gif)

## Features

- **Multi-Language Support**: Works with Python, JavaScript, and TypeScript
- **Inline Explanations**: Hover over code to see line-by-line explanations directly in the editor
- **Side Panel Mode**: Toggle a dedicated panel for detailed explanations
- **Keyboard Shortcuts**: Press `Ctrl+Shift+E` (or `Cmd+Shift+E` on Mac) to explain selected code
- **Smart Summaries**: Get coherent 2-5 sentence descriptions of what your code does
- **Configurable Verbosity**: Choose between `brief` and `detailed` explanation levels
- **Performance Optimized**: Handles large selections efficiently with caching and virtualized rendering

## Installation

### From VS Code Marketplace

1. Open VS Code
2. Go to the Extensions view (`Ctrl+Shift+X` or `Cmd+Shift+X`)
3. Search for "Code Explainer"
4. Click **Install**

### From .vsix File

1. Download the `.vsix` file from the releases page
2. In VS Code, go to Extensions view
3. Click the `...` menu in the top-right corner
4. Select "Install from VSIX..."
5. Choose your downloaded `.vsix` file

## Usage

### Basic Usage

1. **Select code** in your editor (Python, JavaScript, or TypeScript)
2. **Press** `Ctrl+Shift+E` (or `Cmd+Shift+E` on Mac)
3. **View** the explanation in the side panel or as inline annotations

### Commands

| Command | Shortcut | Description |
|---------|----------|-------------|
| `Explain Selection` | `Ctrl+Shift+E` | Explain selected code |
| `Clear Explanations` | - | Remove all explanations from editor |
| `Toggle Side Panel` | - | Show/hide the explanation panel |
| `Refresh Explanations` | - | Regenerate explanations for current selection |
| `Toggle Inline Mode` | - | Enable/disable inline line annotations |
| `Show Help` | - | Display usage instructions |

### Configuration

Go to **File > Preferences > Settings** and search for "Code Explainer":

| Setting | Default | Description |
|---------|---------|-------------|
| `codeExplainer.inlineEnabled` | `true` | Enable inline line-by-line explanations |
| `codeExplainer.verbosity` | `detailed` | Verbosity level: `brief` or `detailed` |
| `codeExplainer.autoOpenPanel` | `false` | Automatically open side panel after explanation |
| `codeExplainer.debugMode` | `false` | Enable debug mode for verbose logging |

## How It Works

Code Explainer uses a rule-based explanation engine that:

1. **Parses** the selected code into an Abstract Syntax Tree (AST)
2. **Converts** the AST into an Intermediate Representation (IR)
3. **Applies** pattern-based templates to generate explanations
4. **Renders** explanations inline and/or in the side panel

No internet connection required - all processing happens locally!

## Requirements

- VS Code version 1.85.0 or higher
- No additional dependencies needed

## Known Issues

None reported. If you find a bug, please report it on the [GitHub issues page](https://github.com/developer/code-explainer-extension/issues).

## Release Notes

### 1.0.0
- Initial release
- Python, JavaScript, and TypeScript support
- Inline line-by-line code explanations
- Side panel mode for detailed explanations
- Keyboard shortcuts (Ctrl+Shift+E)
- Configurable verbosity levels (brief/detailed)
- Auto-open panel option
- Status bar integration

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request on [GitHub](https://github.com/developer/code-explainer-extension).
