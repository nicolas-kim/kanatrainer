/**
 * @type {import('prettier').Config}
 */
const config = {
  semi: true,
  singleQuote: true,
  trailingComma: 'all',
  printWidth: 100,
  tabWidth: 2,
  endOfLine: 'lf',
  insertFinalNewline: true,
  arrowParens: 'always',
  overrides: [
    {
      files: '*.component.html',
      options: {
        parser: 'angular',
      },
    },
    {
      files: '*.html',
      options: {
        parser: 'html',
      },
    },
    {
      files: '*.scss',
      options: {
        plugins: ['prettier', 'prettier-plugin-css-order'],
        cssDeclarationSorterOrder: 'concentric-css',
        cssDeclarationSorterKeepOverrides: true,
      },
    },
  ],
};

export default config;
