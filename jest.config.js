/** @type {import('jest').Config} */
const config = {
  testEnvironment: "node",
  watchman: false,
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1"
  },
  modulePathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/"],
  testMatch: ["**/__tests__/**/*.test.ts"],
  transformIgnorePatterns: ["/node_modules/"],
  preset: "ts-jest",
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: { module: "commonjs" } }]
  }
};

module.exports = config;
