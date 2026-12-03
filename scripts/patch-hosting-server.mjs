import { readFileSync, writeFileSync } from "node:fs";

const file = process.argv[2];
const source = readFileSync(file, "utf8");
const next = source.replace("const hostname = process.env.HOSTNAME || '0.0.0.0'", "const hostname = '0.0.0.0'");
if (next === source) throw new Error("hostname line was not found");
writeFileSync(file, next);
