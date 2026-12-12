import js from '@eslint/js'
import ts from 'typescript-eslint'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import globals from 'globals'

const TEST_ONLY_IMPORTS = [
  // Fixtures (v0.4.151): test data and helpers — tvId() / isoDate() mint branded values the app gets
  // only from the parser or parseTvId
  {
    regex: '\\.fixture$',
    message: 'Test fixtures are for tests only.',
  },
  {
    regex: '(^|/)breakpointStore$',
    importNames: ['resetBreakpointStores'],
    message: 'Tests only — app code reads breakpoints through getBreakpointStore / useBreakpoints.',
  },
  {
    regex: '(^|/)csvCache$',
    importNames: ['writeLocalSource'],
    message:
      'Tests only (seeding exact records) — the app remembers a file through rememberLocalFile.',
  },
  {
    regex: '(^|/)tvDataStore$',
    importNames: ['createTvDataStore'],
    message: "Tests only — the app's store is getAppTvDataStore().",
  },
]

// The data store's internals (v0.4.202): its source modules and their shared context are for
// src/data only — the app reads the store through getAppTvDataStore() / the context hooks. Matches
// `../data/<module>` (from outside src/data), not `./<module>` (inside it)
const DATA_INTERNAL_IMPORT = {
  regex:
    '(^|/)data/(storeContext|localSource|demoSource|bootSources|sourcePhase|launchSource|storeLog)$',
  message:
    'Internal to the TV data store (src/data) — use getAppTvDataStore() / useTvData() / useTvMeta().',
}

// Typed routes (v0.4.152): navigation goes through useGo (routes/useGo.ts), the one useNavigate caller
const RAW_NAVIGATE_IMPORT = {
  regex: '^react-router-dom$',
  importNames: ['useNavigate'],
  message: 'Navigate with useGo() (routes/useGo.ts) — its targets are typed (AppTo).',
}

const RAW_SETTINGS_IMPORT = {
  regex: '(^|/)settings$',
  importNames: ['getSettings', 'saveSetting', 'subscribeSettings'],
  message:
    'Read / write / subscribe with readSetting / writeSetting / subscribeSetting (utils/settingsSchema.ts) — a new setting is a SETTINGS_SCHEMA row.',
}

// Layout conventions as constants (constants/layout.ts, constants/motion.ts): a value on the scale must use its name.
// FONT_SCALE mirrors FONT's values except `stat` (20 is also a one-off icon / headline size) —
// keep the two in sync. Flat config replaces a rule's options per block, so every src block that
// uses no-restricted-syntax must spread LAYOUT_SYNTAX too.
const FONT_SCALE = [10, 11, 12, 13, 14]
const ON_SCALE = FONT_SCALE.map((v) => `[value=${v}]`).join(', ')
const LAYOUT_SYNTAX = [
  {
    selector: `Property:matches([key.name='fontSize'], [key.value='fontSize']) Literal:matches(${ON_SCALE})`,
    message: 'Use FONT.* (constants/layout.ts) for a font size on the scale.',
  },
  {
    selector: `JSXAttribute[name.name='fontSize'] Literal:matches(${ON_SCALE})`,
    message: 'Use FONT.* (constants/layout.ts) for a font size on the scale.',
  },
  {
    selector: "JSXAttribute[name.name='gutter'] Literal",
    message: 'Use GUTTER.outer / GUTTER.inner (constants/layout.ts) for a Row gutter.',
  },
  {
    selector: "JSXAttribute[name.name='debounce'] > JSXExpressionContainer > Literal",
    message:
      'Use TIMING.chartResizeDebounce (constants/motion.ts) for a ResponsiveContainer debounce.',
  },
  // Typed routes (v0.4.152): a show URL comes from showPath() (routes/paths.ts)
  {
    selector: 'TemplateLiteral[quasis.0.value.raw=/^\\/shows\\//]',
    message: 'Build a show URL with showPath(tvId) (routes/paths.ts).',
  },
  // ES2023 (v0.4.148): copy-then-sort / copy-then-reverse → toSorted / toReversed
  {
    selector:
      "CallExpression[callee.property.name=/^(sort|reverse)$/][callee.object.type='ArrayExpression'][callee.object.elements.length=1][callee.object.elements.0.type='SpreadElement']",
    message: 'Use toSorted / toReversed instead of copying with a spread first.',
  },
  // v0.4.248: antd Badge hands its `style` to a custom count element, so a positioned badge falls
  // into the flow (the ShowCard rating badge, 0.4.5x–0.4.241)
  {
    selector:
      "JSXOpeningElement[name.name='Badge']:has(JSXAttribute[name.name='count'] > JSXExpressionContainer > JSXElement):has(JSXAttribute[name.name='style'])",
    message:
      'antd Badge passes `style` to a custom count element: wrap the count in a positioned element instead.',
  },
]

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
  // Test-only helpers: app code uses the app-side API instead (tests and fixtures may import them).
  // Settings (v0.4.107): app code reads / writes through settingsSchema.ts' readSetting / writeSetting
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/**/*.test.{ts,tsx}',
      'src/**/*.fixture.{ts,tsx}',
      'src/**/*.bench.{ts,tsx}',
      'src/utils/settingsSchema.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...TEST_ONLY_IMPORTS,
            RAW_SETTINGS_IMPORT,
            RAW_NAVIGATE_IMPORT,
            DATA_INTERNAL_IMPORT,
          ],
        },
      ],
    },
  },
  // useGo.ts wraps useNavigate; the other fences still apply
  {
    files: ['src/routes/useGo.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...TEST_ONLY_IMPORTS, RAW_SETTINGS_IMPORT, DATA_INTERNAL_IMPORT] },
      ],
    },
  },
  // settingsSchema.ts is the one module on top of the raw settings API; the test-only fence still applies
  {
    files: ['src/utils/settingsSchema.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: TEST_ONLY_IMPORTS }] },
  },
  // Layout constants: font sizes on the scale come from FONT (v0.4.136), Row gutters from GUTTER (v0.4.137)
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/**/*.test.{ts,tsx}',
      'src/**/*.fixture.{ts,tsx}',
      'src/**/*.bench.{ts,tsx}',
      'src/constants/layout.ts',
      'src/routes/paths.ts',
    ],
    rules: { 'no-restricted-syntax': ['error', ...LAYOUT_SYNTAX] },
  },
  // Boot-script modules (v0.4.158): vite.config.ts bundles themes.ts + settings.ts into the inline
  // index.html script, so they import nothing but the import-free types/theme.ts
  {
    files: ['src/themes.ts', 'src/utils/settings.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              // `.ts` allowed: vite.config.ts's import graph spells it out (native config loader)
              regex: '^(?!\\.\\.?/types/theme(\\.ts)?$)',
              message: 'themes.ts / settings.ts may import only types/theme.ts (boot script).',
            },
          ],
        },
      ],
    },
  },
  // noUncheckedIndexedAccess (v0.4.156): app code handles a missing index instead of asserting it
  // away with `!` (tests may use it)
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/**/*.fixture.{ts,tsx}', 'src/**/*.bench.{ts,tsx}'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'error' },
  },
  // Playwright specs + configs (v0.4.166): Node code with browser callbacks (page.evaluate), not
  // React — Playwright's fixture `use()` isn't a hook, and `!` is allowed as in unit tests
  {
    files: ['e2e/**/*.ts', 'playwright*.config.ts'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      'react-hooks/rules-of-hooks': 'off',
      'react-hooks/exhaustive-deps': 'off',
    },
  },
  // v0.4.167: raw DOM reads run once — specs read through fixtures.ts' stable* helpers (fixtures.ts
  // is where those wrap the raw reads); a read inside expect.poll(…) is retried already
  {
    files: ['e2e/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.property.name=/^(evaluateAll|allTextContents|allInnerTexts|boundingBox)$/]:not(CallExpression[callee.property.name='poll'] *)",
          message:
            'One-shot DOM read: use stableList / stableTexts / stableInnerTexts / stableBox (e2e/fixtures.ts), or read inside expect.poll.',
        },
        {
          selector:
            "Property[key.name='once'][value.value=true]:not(CallExpression[callee.property.name='poll'] *)",
          message:
            '{ once: true } skips settling — only inside an expect.poll, which retries the read.',
        },
      ],
    },
  },
  // node_modules is ignored by default, dist/ is not (matters for `eslint .` / editor plugins)
  { ignores: ['dist/'] }
)
