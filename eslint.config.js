import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const KEY_LITERAL = '^(Key[A-Z]|Arrow(Left|Right|Up|Down)|Space|Escape|Enter)$';

export default tseslint.config(
  {
    ignores: ['dist/', 'node_modules/', 'test-results/', 'playwright-report/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/core/input/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Identifier[name='KeyboardEvent']",
          message: 'Đọc phím chỉ qua src/core/input (ADR 004).',
        },
        {
          selector: "MemberExpression[property.name='addKey']",
          message: 'Đọc phím chỉ qua src/core/input (ADR 004).',
        },
        {
          selector: `Literal[value=/${KEY_LITERAL}/]`,
          message: 'Tên phím chỉ nằm trong data/input_map.json (ADR 004).',
        },
      ],
    },
  },
  {
    files: [
      'src/player/**/*.ts',
      'src/combat/**/*.ts',
      'src/enemies/**/*.ts',
      'src/bosses/**/*.ts',
      'src/visuals/**/*.ts',
      'src/camera/**/*.ts',
      'src/companion/**/*.ts',
      'src/world/**/*.ts',
      'src/zones/**/*.ts',
      'src/audio/**/*.ts',
    ],
    rules: {
      'no-magic-numbers': [
        'error',
        { ignore: [-1, 0, 1], ignoreArrayIndexes: true, enforceConst: true },
      ],
    },
  },
);
