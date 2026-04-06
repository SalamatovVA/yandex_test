import type { FilterNode } from './types';

function resolveFieldPath(obj: Record<string, unknown>, path: string[]): unknown {
    if (path[0] !== undefined) {
        const key = path[0];
        const value = obj[key];

        if (path.length === 1) {
            return value;
        }

        if (typeof value !== 'object' || value === null) {
            return undefined;
        }
        return resolveFieldPath(value as Record<string, unknown>, path.slice(1));
    }
    return undefined;
}

function compareValues(
    left: unknown,
    operator: '=' | '!=' | '>=' | '<=' | '>' | '<',
    right: string | number
): boolean {
    if (left === undefined || left === null) {
        return operator === '!=';
    }

    if (operator === '=') {
        return left === right || String(left) === String(right);
    }
    if (operator === '!=') {
        return left !== right && String(left) !== String(right);
    }

    const numLeft = typeof left === 'number' ? left : parseFloat(String(left));
    const numRight = typeof right === 'number' ? right : parseFloat(String(right));

    if (isNaN(numLeft) || isNaN(numRight)) {
        return false;
    }

    switch (operator) {
        case '>':
            return numLeft > numRight;
        case '<':
            return numLeft < numRight;
        case '>=':
            return numLeft >= numRight;
        case '<=':
            return numLeft <= numRight;
        default:
            return false;
    }
}

function evaluateNode(event: Record<string, unknown>, node: FilterNode): boolean {
    switch (node.type) {
        case 'comparison': {
            const value = resolveFieldPath(event, node.field);
            return compareValues(value, node.operator, node.value);
        }
        case 'and':
            return evaluateNode(event, node.left) && evaluateNode(event, node.right);
        case 'or':
            return evaluateNode(event, node.left) || evaluateNode(event, node.right);
    }
}

export function matchesFilter(event: Record<string, unknown>, ast: FilterNode | null): boolean {
    if (ast === null) {
        return true;
    }
    return evaluateNode(event, ast);
}
