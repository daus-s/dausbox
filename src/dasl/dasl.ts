import { fileURLToPath } from "url";
import path from "path";

import fs from "fs";
import Lexer from "./lexer.ts";
import Parser from "./parser.ts";
import Interpreter from "./interpreter.ts";
import type { Module } from "./stmt.ts";

const lexer = new Lexer();
const parser = new Parser();
const interpreter = new Interpreter();

const exec = (code: string) => {
  const lexer = new Lexer();
  const parser = new Parser();

  const tokens = lexer.tokenize(code);
  const ast = parser.parse(tokens);

  const gen = interpreter.eval(ast);
  let r = gen.next();
  while (!r.done) {
    if (r.value.type !== "tick")
      throw new Error(
        `dasl-cli can only handle tick suspensions, got ${r.value.type}`,
      );
    r = gen.next();
  }

  interpreter.output().forEach((line) => console.log(line));
};

if (process.argv.length === 3) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const STDLIB_ROOT = path.resolve(here, "../../public/dasl");

  const withExt = (p: string) => (p.endsWith(".dasl") ? p : p + ".dasl");

  const entry = path.resolve(process.argv[2]);
  const baseDir = path.dirname(entry);

  if (!fs.existsSync(entry)) {
    console.error(`File not found: ${entry}`);
    process.exit(1);
  }

  let content = fs.readFileSync(entry, "utf-8");
  content = content.toString();

  const resolver = (src: string[]): Module => {
    const fromDir = interpreter.currentOrigin
      ? path.dirname(interpreter.currentOrigin)
      : baseDir;
    const build = (root: string) => {
      let target = root;
      for (const seg of src) {
        target =
          seg === "super" ? path.dirname(target) : path.join(target, seg);
      }
      return withExt(target);
    };

    const candidates =
      src[0] === "super"
        ? [build(fromDir)]
        : [build(fromDir), build(STDLIB_ROOT)];

    const file = candidates.find((p) => fs.existsSync(p));
    if (!file) {
      throw new Error(`Module not found: ${src.join("::")}`);
    }
    const mod = parser.parse(lexer.tokenize(fs.readFileSync(file, "utf-8")));
    mod.origin = file;
    return mod;
  };

  interpreter.currentOrigin = entry;
  interpreter.setResolver(resolver);

  try {
    exec(content);
  } catch (e) {
    interpreter.output().forEach((line) => console.log(line));
    throw e;
  }
} else {
  throw new Error("interactive mode not implemented yet.");
}
