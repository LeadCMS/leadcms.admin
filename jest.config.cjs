module.exports = {
  testEnvironment: "jsdom",
  // jsdom defaults to the "browser" export condition, which resolves ESM builds (yaml/browser).
  testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] },
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  testMatch: ["**/__tests__/**/*.(ts|tsx)", "**/?(*.)+(spec|test).(ts|tsx)"],
  transform: {
    // TODO: set `diagnostics: true` once typescript 6 is in and the fix of every test here is
    // merged. Until then a type error must not fail a test: TypeScript 4.9 cannot parse the
    // typings of zod, MUI X and react-hook-form, and a test written before its fix may import
    // code that exists only on the fix branch, so the whole file would fail to compile instead
    // of the one test going red. Check the types with `npx tsc --noEmit -p tsconfig.jest.json`.
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.jest.json", diagnostics: false }],
  },
  moduleNameMapper: {
    "\\.(css|scss|less)$": "<rootDir>/tests/__mocks__/style-mock.js",
    "\\.(png|jpe?g|gif|webp|ico|svg)$": "<rootDir>/tests/__mocks__/file-mock.js",
    "^@mdx-js/mdx$": "<rootDir>/tests/__mocks__/mdx-js-mdx.js",
    "^@providers/(.*)$": "<rootDir>/src/providers/$1",
    "^@lib/(.*)$": "<rootDir>/src/lib/$1",
    "^@features/(.*)$": "<rootDir>/src/features/$1",
    "^@components/(.*)$": "<rootDir>/src/components/$1",
    "^@utils/(.*)$": "<rootDir>/src/utils/$1",
    "^@hooks$": "<rootDir>/src/hooks/index",
    // bare baseUrl (./src) imports used by the app, e.g. "providers/theme-provider"
    "^(providers|lib|features|components|utils|hooks|types)/(.*)$": "<rootDir>/src/$1/$2",
  },
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  testTimeout: 15000,
};
