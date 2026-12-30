import js from '@eslint/js'
import compat from 'eslint-plugin-compat'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', '.worktrees', '.shots', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    extends: [compat.configs['flat/recommended']],
    languageOptions: { globals: globals.browser },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXOpeningElement[name.name="a"]',
          message: 'No links: they can bounce the Home Screen app out to Safari. Use go() from core/route.',
        },
        {
          selector: 'JSXOpeningElement[name.name=/^(filter|feGaussianBlur|feTurbulence|dialog)$/]',
          message: 'Too slow or missing on the old iPad. Paper shadows are drawn as stacked shapes.',
        },
        {
          selector: 'JSXOpeningElement[name.name=/^(linearGradient|radialGradient)$/]',
          message: 'Paper is flat. Only light is soft: use Halo, or LightFill for many small lights, from art/scenery.',
        },
      ],
    },
  },
  { files: ['src/app/sw.js'], languageOptions: { globals: { ...globals.serviceworker, SAVED: 'readonly' } } },
  {
    // Games stand alone: core and art only, never each other or the hub.
    files: ['src/games/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/app/*', '**/games/*'], message: 'A game may only import from core and art.' }] },
      ],
    },
  },
  { files: ['scripts/**', '*.config.*'], languageOptions: { globals: globals.node } },
)
