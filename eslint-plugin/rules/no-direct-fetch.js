/**
 * ESLint правило: no-direct-fetch
 *
 * Запрещает использование нативного fetch API и требует использовать
 * fetchJSON или fetchResponse из @introductory-assignment/common
 *
 * @type {import('eslint').Rule.RuleModule}
 */

module.exports = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Запрещает использование нативного fetch, требует использовать fetchJSON или fetchResponse',
            category: 'Best Practices',
            recommended: true,
        },
        messages: {
            noDirectFetch:
                'Использование нативного fetch запрещено. Используйте fetchJSON или fetchResponse из @introductory-assignment/common',
            missingImport:
                'Необходимо импортировать fetchJSON или fetchResponse из @introductory-assignment/common',
            customImplementation:
                'Создание собственной реализации {{ name }} запрещено. Используйте импортированную версию из "@introductory-assignment/common"',
        },
        schema: [],
    },

    create(context) {
        
        const importedWrappers = new Set();
        const allowedWrappers = ['fetchJSON', 'fetchResponse'];
        const requiredModule = '@introductory-assignment/common';

        return {
            ImportDeclaration(node) {
                if (node.source.value === requiredModule) {
                    node.specifiers.forEach(specifier => {
                        if (specifier.type === 'ImportSpecifier') {
                            const importedName = specifier.imported.name;
                            if (allowedWrappers.includes(importedName)) {
                                importedWrappers.add(importedName);
                            }
                        }
                    });
                }
            },

            CallExpression(node) {
                if (node.callee.type === 'Identifier' && node.callee.name === 'fetch') {
                    context.report({
                        node,
                        messageId: 'noDirectFetch',
                    });
                    return;
                }

                if (node.callee.type === 'Identifier' && allowedWrappers.includes(node.callee.name)) {
                    const functionName = node.callee.name;
                    if (!importedWrappers.has(functionName)) {
                        context.report({
                            node,
                            messageId: 'missingImport',
                            data: { name: functionName },
                        });
                    }
                }

                if (node.callee.type === 'MemberExpression' &&
                    node.callee.property.type === 'Identifier' &&
                    node.callee.property.name === 'fetch') {
                    context.report({
                        node,
                        messageId: 'noDirectFetch',
                    });
                }
            },

            FunctionDeclaration(node) {
                if (node.id && allowedWrappers.includes(node.id.name)) {
                    context.report({
                        node,
                        messageId: 'customImplementation',
                        data: { name: node.id.name },
                    });
                }
            },

            VariableDeclarator(node) {
                if (node.id.type === 'Identifier' && allowedWrappers.includes(node.id.name)) {
                    context.report({
                        node,
                        messageId: 'customImplementation',
                        data: { name: node.id.name },
                    });
                }
            }
        }
    },
};
