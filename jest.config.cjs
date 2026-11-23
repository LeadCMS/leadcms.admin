module.exports = {
  testEnvironment: "jsdom",
  // jsdom defaults to the "browser" export condition, which resolves ESM builds (yaml/browser).
  testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] },
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  testMatch: ["**/__tests__/**/*.(ts|tsx)", "**/?(*.)+(spec|test).(ts|tsx)"],
  transform: {
    // diagnostics are off on purpose: `tsc` and ts-jest type-checking currently fail on
    // existing src/ errors (e.g. components/error-details Fade props) and on TS 4.9 vs newer
    // lib typings. Turn them on once the codebase type-checks cleanly.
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
