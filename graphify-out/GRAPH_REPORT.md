# Graph Report - .  (2026-04-25)

## Corpus Check
- 35 files · ~28,644 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 203 nodes · 331 edges · 26 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## God Nodes (most connected - your core abstractions)
1. `BabelASTToIRConverter` - 31 edges
2. `PythonASTToIRConverter` - 29 edges
3. `ExtensionState` - 20 edges
4. `ExplanationEngine` - 18 edges
5. `ExplanationPanelManager` - 18 edges
6. `Logger` - 13 edges
7. `TemplateEngine` - 10 edges
8. `getNestedString()` - 9 edges
9. `IRBuilder` - 8 edges
10. `getStringProperty()` - 5 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities

### Community 0 - "Community 0"
Cohesion: 0.13
Nodes (3): BabelASTToIRConverter, getNestedString(), getStringProperty()

### Community 1 - "Community 1"
Cohesion: 0.23
Nodes (1): PythonASTToIRConverter

### Community 2 - "Community 2"
Cohesion: 0.1
Nodes (1): ExtensionState

### Community 3 - "Community 3"
Cohesion: 0.18
Nodes (1): ExplanationEngine

### Community 4 - "Community 4"
Cohesion: 0.13
Nodes (2): ExplanationPanelManager, getPanelManager()

### Community 5 - "Community 5"
Cohesion: 0.25
Nodes (1): Logger

### Community 6 - "Community 6"
Cohesion: 0.24
Nodes (1): TemplateEngine

### Community 7 - "Community 7"
Cohesion: 0.28
Nodes (1): IRBuilder

### Community 8 - "Community 8"
Cohesion: 0.29
Nodes (1): ParserRegistry

### Community 9 - "Community 9"
Cohesion: 0.5
Nodes (2): PythonParser, tryPartialParse()

### Community 10 - "Community 10"
Cohesion: 0.83
Nodes (3): generateJsCode(), printSummary(), runBenchmark()

### Community 11 - "Community 11"
Cohesion: 0.5
Nodes (0): 

### Community 12 - "Community 12"
Cohesion: 0.5
Nodes (1): JavaScriptParser

### Community 13 - "Community 13"
Cohesion: 0.5
Nodes (0): 

### Community 14 - "Community 14"
Cohesion: 0.67
Nodes (1): TypeScriptParser

### Community 15 - "Community 15"
Cohesion: 1.0
Nodes (0): 

### Community 16 - "Community 16"
Cohesion: 1.0
Nodes (0): 

### Community 17 - "Community 17"
Cohesion: 1.0
Nodes (0): 

### Community 18 - "Community 18"
Cohesion: 1.0
Nodes (0): 

### Community 19 - "Community 19"
Cohesion: 1.0
Nodes (0): 

### Community 20 - "Community 20"
Cohesion: 1.0
Nodes (0): 

### Community 21 - "Community 21"
Cohesion: 1.0
Nodes (0): 

### Community 22 - "Community 22"
Cohesion: 1.0
Nodes (0): 

### Community 23 - "Community 23"
Cohesion: 1.0
Nodes (0): 

### Community 24 - "Community 24"
Cohesion: 1.0
Nodes (0): 

### Community 25 - "Community 25"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **Thin community `Community 15`** (2 nodes): `edge-cases.test.ts`, `checkBinaryContent()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 16`** (1 nodes): `vitest.config.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (1 nodes): `index.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 18`** (1 nodes): `explanation-engine.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 19`** (1 nodes): `integration.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (1 nodes): `ir.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 21`** (1 nodes): `javascript-parser.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (1 nodes): `js-ts-integration.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 23`** (1 nodes): `python-parser.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 24`** (1 nodes): `template-engine.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 25`** (1 nodes): `typescript-parser.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._