const t = require('@babel/types');
const DEBUG_METHODS = new Set(['log', 'debug', 'info', 'trace']);
const DEBUG_IF_NAMES = new Set(['isDebug', 'isDev', '__DEBUG__', 'DEBUG']);
function hasDebugComment(node) {
    return (node?.leadingComments || []).some((c) => c.value.trim() === '@debug');
}
function isProtectedByDebugComment(path) {
    let p = path;
    while (p) {
        if (hasDebugComment(p.node)) return true;
        p = p.parentPath;
    }
    return false;
}
function isConsoleDebugCall(node) {
    return (
        t.isCallExpression(node) &&
        t.isMemberExpression(node.callee) &&
        !node.callee.computed &&
        t.isIdentifier(node.callee.object, { name: 'console' }) &&
        t.isIdentifier(node.callee.property) &&
        DEBUG_METHODS.has(node.callee.property.name)
    );
}
function isDebugIf(test) {
    if (t.isIdentifier(test)) return DEBUG_IF_NAMES.has(test.name);
    if (
        t.isMemberExpression(test) &&
        !test.computed &&
        t.isIdentifier(test.object, { name: 'window' }) &&
        t.isIdentifier(test.property, { name: '__DEBUG__' })
    ) {
        return true;
    }
    return false;
}
module.exports = function removeDebugPlugin() {
    return {
        visitor: {
            DebuggerStatement(path) {
                if (!isProtectedByDebugComment(path)) path.remove();
            },
            IfStatement(path) {
                if (!isProtectedByDebugComment(path) && isDebugIf(path.node.test)) {
                    path.remove();
                }
            },
            CallExpression(path) {
                if (!isConsoleDebugCall(path.node) || isProtectedByDebugComment(path)) return;
                if (path.parentPath.isExpressionStatement()) {
                    path.parentPath.remove();
                } else {
                    path.replaceWith(t.identifier('undefined'));
                }
            },
        },
    };
};