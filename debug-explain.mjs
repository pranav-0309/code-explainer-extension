import { JavaScriptParser } from './dist/parsers/javascript/index.js';
import { PythonParser } from './dist/parsers/python/index.js';
import { ExplanationEngine } from './dist/engine/explanation-engine.js';

const jsParser = new JavaScriptParser();
const pyParser = new PythonParser();
const engine = new ExplanationEngine('detailed');

const pySource = `def foo(x):
    return x * 2`;
const jsSource = `function foo(x) {
    return x * 2;
}`;

const pyResult = await pyParser.parse(pySource);
const jsResult = await jsParser.parse(jsSource);

console.log('Py AST children:', JSON.stringify(pyResult.ast.children, null, 2));
console.log('JS AST children:', JSON.stringify(jsResult.ast.children, null, 2));

if (pyResult.ast.children?.[0]) {
    console.log('Py child[0] name:', pyResult.ast.children[0].name);
    console.log('Py child[0] parameters:', JSON.stringify(pyResult.ast.children[0].parameters, null, 2));
}
if (jsResult.ast.children?.[0]) {
    console.log('JS child[0] name:', jsResult.ast.children[0].name);
    console.log('JS child[0] parameters:', JSON.stringify(jsResult.ast.children[0].parameters, null, 2));
}