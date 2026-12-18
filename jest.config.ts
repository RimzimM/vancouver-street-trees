import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const config: Config = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^server-only$": "<rootDir>/src/test/empty.ts",
  },
};

// d3 is published as ES modules only, so let Jest transform it.
const esm = ["d3-.*", "internmap", "delaunator", "robust-predicates"].join("|");

const jestConfig = async () => {
  const resolved = await createJestConfig(config)();
  return {
    ...resolved,
    transformIgnorePatterns: [`/node_modules/(?!(${esm})/)`, "^.+\\.module\\.(css|sass|scss)$"],
  };
};

export default jestConfig;
