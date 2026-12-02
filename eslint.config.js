import js from '@eslint/js'
import ts from 'typescript-eslint'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y'

export default ts.config(
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    plugins: {
      react,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // Test-only helpers: app code uses the app-side API instead (tests and fixtures may import them)
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/**/*.fixture.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            regex: '(^|/)breakpointStore$',
            importNames: ['resetBreakpointStores'],
            message: 'Tests only — app code reads breakpoints through getBreakpointStore / useBreakpoints.',
          },
          {
            regex: '(^|/)csvCache$',
            importNames: ['writeLocalSource'],
            message: 'Tests only (seeding exact records) — the app remembers a file through rememberLocalFile.',
          },
          {
            regex: '(^|/)tvDataStore$',
            importNames: ['createTvDataStore'],
            message: "Tests only — the app's store is getAppTvDataStore().",
          },
        ],
      }],
    },
  },
  // node_modules is ignored by default, dist/ is not (matters for `eslint .` / editor plugins)
  { ignores: ['dist/'] }
)
