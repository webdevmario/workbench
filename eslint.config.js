import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettierConfig from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import sortExports from 'eslint-plugin-sort-exports';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  {
    ignores: [
      '**/node_modules/',
      '**/dist/',
      '**/coverage/',
      '**/*.config.ts',
      '**/*.config.js',
      // ESLint 8 skipped dotfiles and dot-folders (such as .claude/) by default.
      '**/.*',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  importPlugin.flatConfigs.errors,
  importPlugin.flatConfigs.warnings,
  importPlugin.flatConfigs.typescript,
  jsxA11y.flatConfigs.recommended,
  react.configs.flat.recommended,
  reactHooks.configs['recommended-latest'],
  prettierRecommended,
  prettierConfig,
  {
    plugins: {
      'sort-exports': sortExports,
    },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.es2021,
        ...globals.browser,
        ...globals.node,
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
      },
    },
    rules: {
      camelcase: ['error', { properties: 'always' }],
      curly: 'error',
      eqeqeq: 'warn',
      'linebreak-style': ['error', 'unix'],
      'import/no-unresolved': [
        'error',
        {
          ignore: ['~', '@'],
        },
      ],
      'import/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'sibling',
            'parent',
            'index',
          ],
          pathGroups: [
            {
              pattern: '**/*.types',
              group: 'internal',
              position: 'after',
            },
            {
              pattern: '**/components/**',
              group: 'internal',
              position: 'before',
            },
            {
              pattern: '**/contexts/**',
              group: 'internal',
              position: 'before',
            },
            {
              pattern: '**/services/**',
              group: 'internal',
              position: 'before',
            },
            {
              pattern: '**/hooks/**',
              group: 'internal',
              position: 'before',
            },
          ],
          pathGroupsExcludedImportTypes: ['internal'],
          'newlines-between': 'always',
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],
      'newline-after-var': 'error',
      'newline-before-return': 'error',
      'no-console': [
        'warn',
        {
          allow: ['warn', 'error'],
        },
      ],
      'prettier/prettier': 'error',
      'react/jsx-sort-props': 'warn',
      'react/prop-types': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/self-closing-comp': 'error',
      'sort-imports': [
        'error',
        {
          ignoreCase: true,
          ignoreDeclarationSort: true,
          ignoreMemberSort: true,
          memberSyntaxSortOrder: ['none', 'all', 'multiple', 'single'],
        },
      ],
      'sort-exports/sort-exports': ['error', { sortDir: 'asc' }],
      'jsx-a11y/media-has-caption': 'off',
    },
  },
  {
    files: ['**/*.test.ts', '**/*.test.tsx'],
    languageOptions: {
      globals: {
        ...globals.jest,
      },
    },
  },
]);
