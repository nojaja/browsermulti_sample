export default {
  entryPoints: ['src'],
  entryPointStrategy: 'expand',
  out: 'docs/typedoc-md',
  plugin: ['typedoc-plugin-markdown'],
  excludeInternal: true,
  excludePrivate: true,
  excludeProtected: true,
  readme: 'none',
  skipErrorChecking: false,
  exclude: ['**/*.test.ts', '**/*.d.ts'],
};
