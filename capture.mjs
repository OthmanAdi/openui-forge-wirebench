import fs from "node:fs/promises";

const model = process.env.WIREBENCH_MODEL || "qwen2.5:3b";
const endpoint = "http://127.0.0.1:11434";
const system =
  'Output exactly one line of OpenUI Lang. Start with root = . Only emit the requested call. All arguments must be JSON strings with double quotes. No other text. Available components: Checklist(title, first, second, third) with three practical checks; Comparison(title, firstName, firstDetail, secondName, secondDetail) showing two alternatives. Example: root = Checklist("Release review", "Run tests", "Inspect logs", "Tag release").';
const prompts = {
  checks:
    "Use Checklist to answer: What three things should I check before shipping a streaming interface? Include the HTTP content type, the stream adapter and the rendered screen. Return only the one OpenUI Lang statement.",
  compare:
    "Compare how to recognize SSE and NDJSON on the wire. Output exactly five quoted strings in a Comparison call. Arg 1 is the short heading. Arg 2 is the name SSE. Arg 3 explains its data: prefix. Arg 4 is the name NDJSON. Arg 5 explains one JSON object per line. Return only the single OpenUI Lang statement.",
};
await fs.mkdir("captures", { recursive: true });
for (const [id, prompt] of Object.entries(prompts)) {
  if (process.argv[2] && process.argv[2] !== id) continue;
  const request = {
    model,
    system,
    prompt,
    stream: false,
    options: { temperature: 0, seed: 42, num_predict: 200 },
    keep_alive: 0,
  };
  const response = await fetch(endpoint + "/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(await response.text());
  const output = await response.json();
  const call = output.response
    .trim()
    .match(/^root\s*=\s*(Checklist|Comparison)\((.*)\)$/s);
  const args = call && JSON.parse("[" + call[2] + "]");
  if (
    !args ||
    args.length !== (id === "checks" ? 4 : 5) ||
    args.some((value) => typeof value !== "string" || !value.trim())
  )
    throw Error("Model returned an invalid program: " + output.response);
  await fs.writeFile(
    "captures/" + id + ".json",
    JSON.stringify(
      {
        request,
        model: output.model,
        generatedAt: output.created_at,
        response: output.response,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(id, output.response);
}
