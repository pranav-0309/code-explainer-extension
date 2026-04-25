import { JavaScriptParser } from './src/parsers/javascript/index.js';
import { ExplanationEngine } from './src/engine/explanation-engine.js';

const parser = new JavaScriptParser();
const engine = new ExplanationEngine('detailed');

const code = `function foo(x) {
    return x * 2;
}`;

console.log('Code:', code);
const result = await parser.parse(code);
console.log('Success:', result.success);
console.log('AST children:', JSON.stringify(result.ast.children?.map(c => ({type: c.type, name: c.name, nodeType: c.nodeType})), null, 2));
if (result.ast.children?.length > 0) {
    const explanation = engine.explainNode(result.ast.children[0]);
    console.log('Explanation:', explanation);
}