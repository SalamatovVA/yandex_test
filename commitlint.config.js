module.exports = {
    extends: ['@commitlint/config-conventional'],
    rules: {
         'type-enum': [
            2, // error
            'always',
            [
                'feat',
                'fix',
                'docs',
                'style',
                'refactor',
                'perf',  
                'test',
                'build',
                'ci',
                'chore',
                'revert',
            ],
        ],

        'type-case': [2, 'always', 'lower-case'],

        'scope-case': [2, 'always', 'lower-case'],

        'scope-empty': [0, 'never'],

        'subject-empty': [2, 'never'],

        'subject-case': [2, 'never', ['upper-case', 'start-case', 'pascal-case', 'sentence-case']],

        'subject-full-stop': [2, 'never', '.'],

        'header-max-length': [2, 'always', 100],

        'body-leading-blank': [2, 'always'],

        'footer-leading-blank': [2, 'always'],

        'subject-exclamation-mark': [0, 'never'],
        
        'footer-max-line-length': [2, 'always', 100],
        
        'body-empty': [0, 'always'],

        'footer-empty': [0, 'always'],
        
        'body-max-line-length': [0, 'always'],
    },
};
