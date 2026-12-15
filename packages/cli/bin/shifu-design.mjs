#!/usr/bin/env node
import { run } from "../src/cli.mjs";

const [major] = process.versions.node.split(".").map(Number);
if (major < 18) {
  console.error(`shifu-design needs Node.js 18 or later (you have ${process.versions.node}).`);
  process.exit(1);
}

run(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
