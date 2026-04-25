import { parse } from '@babel/parser';

const code = `function foo(x) {
    return x * 2;
}`;

console.log('Code:', code);
const ast = parse(code);
console.log('Babel AST program body:');
console.log(JSON.stringify(ast.program.body.map(n => ({
    type: n.type,
    id: n.id,
    start: n.start,
    end: n.end
})), null, 2));