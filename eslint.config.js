import eslint from '@eslint/js';
import angular from 'angular-eslint';
import eslintPluginPrettier from 'eslint-plugin-prettier';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import unusedImports from 'eslint-plugin-unused-imports';
import tseslint from 'typescript-eslint';

/**
 * Parser that produces an empty program, so ESLint can run prettier/prettier on
 * non-JS files (css, scss) instead of failing to parse them as JavaScript.
 */
const plainTextParser = {
  meta: { name: 'plain-text' },
  parseForESLint: (code) => ({
    ast: {
      type: 'Program',
      sourceType: 'module',
      body: [],
      comments: [],
      tokens: [],
      range: [0, code.length],
      loc: { start: { line: 1, column: 0 }, end: { line: 1, column: 0 } },
    },
    visitorKeys: { Program: [] },
  }),
};

export default tseslint.config(
  {
    files: ['**/*.ts'],
    plugins: {
      'unused-imports': unusedImports,
    },
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...tseslint.configs.stylistic,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'kat',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'kat',
          style: 'kebab-case',
        },
      ],
      'no-irregular-whitespace': 'off',
    },
  },
  {
    files: ['**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-empty-function': 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {
      'prettier/prettier': [
        'error',
        {
          parser: 'angular',
        },
      ],
    },
  },
  {
    files: ['**/*.{ts,js,html,css,scss}'],
    plugins: {
      prettier: eslintPluginPrettier,
    },
    extends: [eslintPluginPrettierRecommended],
    rules: {
      'prettier/prettier': ['error'],
    },
  },
  {
    files: ['**/*.{css,scss}'],
    languageOptions: {
      parser: plainTextParser,
    },
  },
);
