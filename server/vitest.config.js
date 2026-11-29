export default {
  test: {
    coverage: {
      exclude: ['src/test/**'],
      thresholds: {
        lines: 86,
        statements: 84,
        functions: 88,
        branches: 70,
      },
    },
  },
};
