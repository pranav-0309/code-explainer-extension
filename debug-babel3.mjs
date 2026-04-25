import { parse } from '@babel/parser';

const pySource = `def foo(x):
    return x * 2`;
const jsSource = `function foo(x) {
    return x * 2;
}`;

console.log('JS Code:', jsSource);
const jsAst = parse(jsSource);
console.log('JS Babel AST body types:', jsAst.program.body.map(n => n.type));
console.log('JS first node id:', jsAst.program.body[0].id);
console.log('JS first node id.name:', jsAst.program.body[0].id.name);

console.log('\n---\n');

console.log('Py Code:', pySource);
const { parse: pyParse } = await import('py-ast');
const pyAst = pyParse(pySource);
console.log('Py AST body nodeTypes:', pyAst.body.map(n => n.nodeType));
console.log('Py first node:', pyAst.body[0]);