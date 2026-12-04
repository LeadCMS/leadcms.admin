// @mdx-js/mdx is ESM-only; stubbed so the @hooks barrel (use-syntax-validation) can load.
module.exports = {
  compile: async (source) => ({ toString: () => String(source), value: String(source) }),
  compileSync: (source) => ({ toString: () => String(source), value: String(source) }),
};
