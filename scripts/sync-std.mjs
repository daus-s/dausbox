import { cpSync, existsSync, rmSync } from "node:fs";

const from = "node_modules/dauslang/_std";
const to = "public/dasl/_std";

if (!existsSync(from)) throw new Error(`missing ${from}`);
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
