# OpenUI Forge Wirebench

Wirebench helps developers diagnose a streaming API that returns HTTP 200 while an OpenUI screen stays blank. Replay a local model’s answer through two different backend formats, inspect the bytes, and try the same readers against your own response body.

**[Open the live Wirebench](https://bold-reef-8b7y.here.now/) · [Watch the demo](https://youtu.be/yS5j5vOO9kY) · [Reproduce a run](QUICKSTART.md) · [OpenUI Forge](https://github.com/OthmanAdi/openui-forge)**

## Try the failure and repair

1. Open the demo and select **Run stream**. The preselected FastAPI example sends server-sent events. Its deliberately mismatched NDJSON reader receives the frames and produces zero characters.
2. Select **Apply suggested adapter**. Wirebench replays the same model response with the matching reader. The rendered release checklist appears. Check a task and watch the count change.
3. Switch the wire inspector to **OpenUI Lang** to see the decoded model output. **Export trace** downloads the frames, selected adapter and decoded program.
4. Choose **Node · Next.js** and **Compare stream formats**. Run and repair again. This backend emits NDJSON. The second model response renders as a two-column comparison.

**Inspect your own response body** runs both official adapters on a pasted OpenAI-compatible Chat Completions trace. It reports the number of characters each recovered and shows a text excerpt. Input stays in the browser.

## What runs

Qwen2.5 3B generated two [saved OpenUI Lang responses](captures/) locally via Ollama. Each capture includes its actual prompt, settings, timestamp and unedited model output. The browser wraps that text in deterministic SSE or NDJSON frames modelled on [Forge’s backend templates](https://github.com/OthmanAdi/openui-forge/tree/977180d4d3e94f75f4f255ba9d0bf91040318dc5/skills/openui-forge/templates). Playback timing and frame boundaries are synthetic.

The selected [OpenUI headless adapter](wire.js) parses a real Web Streams response. The official React renderer reads the resulting program and instantiates the [registered components](components.jsx). Hosting is static and running the public demo requires no account or model key.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the local URL that Vite prints. To run the transport and capture checks, use `npm test`. For browser verification and optional local model generation, read the [quickstart](QUICKSTART.md).

Built for the **Application** track of [Burn the Chat](https://burnthechat.com/) as a standalone companion to [OpenUI Forge](https://github.com/OthmanAdi/openui-forge). MIT licensed.
