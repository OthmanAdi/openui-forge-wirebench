import {
  EventType,
  openAIAdapter,
  openAIReadableStreamAdapter,
} from "@openuidev/react-headless";

export const adapters = {
  sse: { name: "openAIAdapter()", format: "SSE", create: openAIAdapter },
  ndjson: {
    name: "openAIReadableStreamAdapter()",
    format: "NDJSON",
    create: openAIReadableStreamAdapter,
  },
};
const templateRoot =
  "https://github.com/OthmanAdi/openui-forge/blob/977180d4d3e94f75f4f255ba9d0bf91040318dc5/skills/openui-forge/templates/";
export const stacks = {
  python: {
    name: "Python · FastAPI",
    wire: "sse",
    mime: "text/event-stream",
    source: templateRoot + "handler-python.py.template",
  },
  node: {
    name: "Node · Next.js",
    wire: "ndjson",
    mime: "application/x-ndjson",
    source: templateRoot + "api-route-openai.ts.template",
  },
};

function frameParts(program, wire) {
  const tokens = program.match(/.{1,14}/gs) || [];
  const frames = tokens.map((content) => ({
    choices: [{ index: 0, delta: { content }, finish_reason: null }],
  }));
  frames.push({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }] });
  const encoded = frames.map((item) =>
    wire === "sse"
      ? "data: " + JSON.stringify(item) + "\n\n"
      : JSON.stringify(item) + "\n",
  );
  if (wire === "sse") encoded.push("data: [DONE]\n\n");
  return encoded;
}

// Replay the captured model text in the two Forge templates' wire formats.
// Every response passes through the official OpenUI adapter selected by the visitor.
export async function replay({
  program,
  stack,
  adapter,
  onFrame,
  onText,
  delay = 65,
}) {
  const packets = frameParts(program, stack.wire);
  let index = 0;
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async pull(controller) {
      if (index === packets.length) {
        controller.close();
        return;
      }
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      const wire = packets[index++];
      onFrame(wire);
      controller.enqueue(encoder.encode(wire));
    },
  });
  const result = new Response(stream, {
    headers: { "Content-Type": stack.mime },
  });
  let decoded = "";
  for await (const event of adapters[adapter].create().parse(result)) {
    if (event.type === EventType.TEXT_MESSAGE_CONTENT) {
      decoded += event.delta;
      onText(decoded);
    }
  }
  return decoded;
}
