// QA Verification Script for Plan 3 (CommonJS)
const { JavaScriptParser } = require('./dist/parsers/javascript/index.js');
const { TypeScriptParser } = require('./dist/parsers/typescript/index.js');
const { ExplanationEngine } = require('./dist/engine/explanation-engine.js');
const { PythonParser } = require('./dist/parsers/python/index.js');

async function runQA() {
  const parserJS = new JavaScriptParser();
  const parserTS = new TypeScriptParser();
  const parserPY = new PythonParser();
  const engine = new ExplanationEngine('detailed');

  console.log('=== QA 1: JS Arrow Function ===');
  const source1 = 'const add = (a, b) => a + b;';
  const result1 = await parserJS.parse(source1);
  console.log('Source:', source1);
  console.log('Parse success:', result1.success);
  console.log('AST type:', result1.ast.type);
  console.log('AST children:', result1.ast.children?.length);
  if (result1.ast.children?.length > 0) {
    console.log('First child type:', result1.ast.children[0].type);
    console.log('First child metadata:', JSON.stringify(result1.ast.children[0].metadata));
  }
  console.log('');

  console.log('=== QA 2: TS Function with Types ===');
  const source2 = `function greet(name: string): string {
  return "Hello, " + name;
}`;
  const result2 = await parserTS.parse(source2);
  console.log('Parse success:', result2.success);
  console.log('AST type:', result2.ast.type);
  console.log('AST children:', result2.ast.children?.length);
  console.log('');

  console.log('=== QA 3: JS snippet ===');
  const source3 = `const fetchData = async (url) => {
  const response = await fetch(url);
  const data = await response.json();
  return data;
};

const processItems = (items) => {
  return items.map(item => ({
    ...item,
    processed: true
  }));
};`;
  const result3 = await parserJS.parse(source3);
  console.log('Parse success:', result3.success);
  const explanation3 = engine.explainSelection(result3.ast, 1, 14);
  console.log('Line explanations:', explanation3.lineExplanations.length);
  explanation3.lineExplanations.forEach(le => {
    console.log(`  Line ${le.lineNumber}: ${le.explanation}`);
  });
  console.log('Summary:', explanation3.summary);
  console.log('');

  console.log('=== QA 4: Cross-language consistency ===');
  const pySrc = `def foo(x):
    return x * 2`;
  const jsSrc = `function foo(x) {
    return x * 2;
}`;
  const resultPy = await parserPY.parse(pySrc);
  const resultJs = await parserJS.parse(jsSrc);
  console.log('Python parse success:', resultPy.success);
  console.log('JS parse success:', resultJs.success);
  const pyChild = resultPy.ast.children?.[0] ?? resultPy.ast;
  const jsChild = resultJs.ast.children?.[0] ?? resultJs.ast;
  const explPy = engine.explainNode(pyChild);
  const explJs = engine.explainNode(jsChild);
  console.log('Python explanation:', explPy);
  console.log('JS explanation:', explJs);
  console.log('');

  console.log('=== QA 5: TS Interface and Types ===');
  const source5 = `interface Person {
  name: string;
  age: number;
}
type ID = string | number;`;
  const result5 = await parserTS.parse(source5);
  console.log('Parse success:', result5.success);
  const explanation5 = engine.explainSelection(result5.ast, 1, 6);
  console.log('Line explanations:', explanation5.lineExplanations.length);
  explanation5.lineExplanations.forEach(le => {
    console.log(`  Line ${le.lineNumber}: ${le.explanation}`);
  });
  console.log('');

  console.log('=== ALL QA TESTS COMPLETE ===');
}

runQA().catch(console.error);