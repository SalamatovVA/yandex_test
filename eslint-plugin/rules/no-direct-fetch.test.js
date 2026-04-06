const { RuleTester } = require('eslint');
const rule = require('./no-direct-fetch.js');

/** Тут вы можете писать тесты */

const ruleTester = new RuleTester({
    languageOptions: {
        parser: require('@typescript-eslint/parser'),
        parserOptions: {
            ecmaVersion: 2020,
            sourceType: 'module',
            ecmaFeatures: {
                jsx: true,
            },
        },
    },
});

ruleTester.run('no-direct-fetch', rule, {
    valid: [
        {
            code: `import { fetchJSON } from '@introductory-assignment/common';
                export async function getData() {
                const data = await fetchJSON('/api/test', { method: 'GET' });
                return data;
            }`
        },
        {
            code: `import { fetchResponse } from '@introductory-assignment/common';
                export async function getData() {
                const response = await fetchResponse('/api/test');
                return response.json();
            }`
        }
    ],
    invalid: [
        {
            code: `export async function getData() {
                const response = await fetch('/api/test');
                return response.json();
            }`,

            errors: [{ messageId: 'noDirectFetch' }],
            
        },
        {
            code: `export function Component() {
                useEffect(() => {
                    fetch('/api/data').then((r) => r.json());
                }, []);
            }`,

            errors: [{ messageId: 'noDirectFetch' }],
        },
        {
            code: `function fetchJSON(...args) {
                return fetch(...args).then((r) => r.json());
            }`,

            errors: [
                { messageId: 'customImplementation', data: { name: 'fetchJSON' }  },
                { messageId: 'noDirectFetch' }
            ],
        },
        {
            code: `export async function getData() {
                const data = await fetchJSON('/api/test');
                return data;
            }`,

            errors: [
                { messageId: 'missingImport', data: { name: 'fetchJSON' }  },
            ],
        },
    ],
});

console.log('✅ Все тесты для правила no-direct-fetch прошли успешно');
