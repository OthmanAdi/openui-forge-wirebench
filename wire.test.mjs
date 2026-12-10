import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { adapters, stacks, replay } from "./wire.js";

for (const [id, type, expected] of [
  ["checks", "Checklist", 4],
  ["compare", "Comparison", 5],
]) {
  const capture = JSON.parse(
    await readFile(new URL("./captures/" + id + ".json", import.meta.url)),
  );
  const program = capture.response.trim();
  test(id + " contains a valid original model call", () => {
    const match = program.match(/^root\s*=\s*(\w+)\((.*)\)$/s);
    assert.ok(match);
    assert.equal(match[1], type);
    const args = JSON.parse("[" + match[2] + "]");
    assert.equal(args.length, expected);
    assert.ok(args.every((arg) => typeof arg === "string" && arg.trim()));
  });
  for (const [name, stack] of Object.entries(stacks)) {
    for (const reader of Object.keys(adapters)) {
      test(id + " / " + name + " / " + reader, async () => {
        const frames = [];
        const output = await replay({
          program,
          stack,
          adapter: reader,
          onFrame: (x) => frames.push(x),
          onText: () => {},
          delay: 0,
        });
        assert.ok(frames.length > 1);
        assert.equal(output, reader === stack.wire ? program : "");
      });
    }
  }
}
