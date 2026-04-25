import { JavaScriptParser } from './dist/parsers/javascript/index.js';
import { ExplanationEngine } from './dist/engine/explanation-engine.js';

const jsParser = new JavaScriptParser();
const engine = new ExplanationEngine('detailed');

const jsSource = `function foo(x) {
    return x * 2;
}`;

const jsResult = await jsParser.parse(jsSource);

console.log('JS AST children:', JSON.stringify(jsResult.ast.children, null, 2));

if (jsResult.ast.children?.[0]) {
    console.log('JS child[0] type:', jsResult.ast.children[0].type);
    console.log('JS child[0] name:', jsResult.ast.children[0].name);
    console.log('JS child[0] parameters:', JSON.stringify(jsResult.ast.children[0].parameters, null, 2));
    console.log('JS child[0] raw:', jsResult.ast.children[0]);
}

const jsExpl = engine.explainNode(jsResult.ast.children[0]);
console.log('JS explanation:', jsExpl);