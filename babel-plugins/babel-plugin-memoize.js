const t = require('@babel/types');

function hasMemoizedComment(node) {
    return (node.leadingComments || []).some((c) => c.value.trim() === '@memoized');
}

function buildWrapper(originalName, cacheName) {
    return t.functionExpression(
        null,
        [t.restElement(t.identifier('args'))],
        t.blockStatement([
            t.variableDeclaration('const', [
                t.variableDeclarator(
                    t.identifier('key'),
                    t.callExpression(
                        t.memberExpression(t.identifier('JSON'), t.identifier('stringify')),
                        [t.identifier('args')]
                    )
                ),
            ]),
            t.ifStatement(
                t.callExpression(t.memberExpression(t.identifier(cacheName), t.identifier('has')), [
                    t.identifier('key'),
                ]),
                t.blockStatement([
                    t.returnStatement(
                        t.callExpression(t.memberExpression(t.identifier(cacheName), t.identifier('get')), [
                            t.identifier('key'),
                        ])
                    ),
                ])
            ),
            t.variableDeclaration('const', [
                t.variableDeclarator(
                    t.identifier('result'),
                    t.callExpression(
                        t.memberExpression(t.identifier(originalName), t.identifier('apply')),
                        [t.thisExpression(), t.identifier('args')]
                    )
                ),
            ]),
            t.expressionStatement(
                t.callExpression(t.memberExpression(t.identifier(cacheName), t.identifier('set')), [
                    t.identifier('key'),
                    t.identifier('result'),
                ])
            ),
            t.returnStatement(t.identifier('result')),
        ])
    );
}
module.exports = function memoizePlugin() {
    return {
        visitor: {
            FunctionDeclaration(path) {
                const { node } = path;
                if (!node.id || !hasMemoizedComment(node)) return;
                const fnName = node.id.name;
                const cacheName = `_cache_${fnName}`;
                const originalName = `_original_${fnName}`;
                path.replaceWithMultiple([
                    t.variableDeclaration('const', [
                        t.variableDeclarator(
                            t.identifier(cacheName),
                            t.newExpression(t.identifier('Map'), [])
                        ),
                    ]),
                    t.functionDeclaration(
                        t.identifier(originalName),
                        node.params,
                        node.body,
                        node.generator,
                        node.async
                    ),
                    t.variableDeclaration('const', [
                        t.variableDeclarator(
                            t.identifier(fnName),
                            buildWrapper(originalName, cacheName)
                        ),
                    ]),
                ]);
            },
            VariableDeclarator(path) {
                const { node, parentPath } = path;
                if (!t.isIdentifier(node.id)) return;
                if (!t.isArrowFunctionExpression(node.init) && !t.isFunctionExpression(node.init)) return;
                if (!hasMemoizedComment(parentPath.node)) return;
                const fnName = node.id.name;
                const cacheName = `_cache_${fnName}`;
                const originalName = `_original_${fnName}`;
                parentPath.replaceWithMultiple([
                    t.variableDeclaration('const', [
                        t.variableDeclarator(
                            t.identifier(cacheName),
                            t.newExpression(t.identifier('Map'), [])
                        ),
                    ]),
                    t.variableDeclaration('const', [
                        t.variableDeclarator(t.identifier(originalName), node.init),
                    ]),
                    t.variableDeclaration(parentPath.node.kind, [
                        t.variableDeclarator(
                            t.identifier(fnName),
                            buildWrapper(originalName, cacheName)
                        ),
                    ]),
                ]);
            },
        },
    };
};