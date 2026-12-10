# Reproduce the blank screen and repair

[Launch Wirebench](https://bold-reef-8b7y.here.now/) or run `npm ci` and `npm run dev` with Node.js 22.12 or newer.

## Follow one response

Leave **Python · FastAPI**, **NDJSON reader** and **Release checklist** selected. Click **Run stream**. Inspect the first frame in **Frames**. Its `data: ` prefix is part of the SSE envelope. The NDJSON reader expects each nonempty line to start with a JSON object. The initial result should show 13 frames, zero decoded characters and **Adapter mismatch**.

Click **Apply suggested adapter**. The application switches to `openAIAdapter()` and automatically replays the identical payload. **Connected** appears. Select one task and confirm **1 of 3 checked**. Open **OpenUI Lang** to read the complete statement. Use **Export trace** to save a JSON copy including the raw frames.

Next select **Node · Next.js** and **Compare stream formats**. Keep the SSE reader and run it once. These frames begin directly with a JSON object. Apply the suggested NDJSON reader to see the comparison. The decoded root is now `Comparison`.

| Forge template | Body framing | Successful reader |
| --- | --- | --- |
| [Python / FastAPI](https://github.com/OthmanAdi/openui-forge/blob/977180d4d3e94f75f4f255ba9d0bf91040318dc5/skills/openui-forge/templates/handler-python.py.template) | `data: {…}\n\n` | `openAIAdapter()` |
| [Node / Next.js](https://github.com/OthmanAdi/openui-forge/blob/977180d4d3e94f75f4f255ba9d0bf91040318dc5/skills/openui-forge/templates/api-route-openai.ts.template) | `{…}\n` | `openAIReadableStreamAdapter()` |

A backend language can serve either format. Use the actual response bytes to choose the reader.

## Check a response from your own app

Expand **Inspect your own response body**, paste up to 64 KiB of raw OpenAI-compatible Chat Completions stream data, then select **Test both adapters**. **Load sample** supplies a small SSE example. Expect 54 decoded characters for SSE and zero for NDJSON. Both readers run in the current tab. The inspector displays decoded text and never renders pasted programs. For tool-only chunks, empty deltas and unsupported protocols, both counts may be zero.

## Reproduce the capture

[Checklist capture](captures/checks.json) and [comparison capture](captures/compare.json) contain the two successful local model responses. The hosted demo uses the recorded text. Each backend example wraps it into 14-character pieces, adds finish frames and reads those bytes through the chosen official OpenUI adapter. Published replay latency is intentional. It measures neither network nor model performance.

To generate your own output, install [Ollama](https://ollama.com/) locally, start it on its standard loopback port and run:

```sh
ollama pull qwen2.5:3b
npm run capture
npm test
```

These commands replace the two local capture JSON files on successful generation. To regenerate only one response, run `node capture.mjs checks` or `node capture.mjs compare`. The shipped model digest was `357c53fb659c5076de1d65ccb0b397446227b71a42be9d1603d46168015c9e4b`. The script saves the raw response only after verifying its shape. An invalid response stops the capture. A different Ollama runtime or model build can yield different wording.

## Verify the app

```sh
npm test
npm run build
node browser-check.mjs http://localhost:5173/
```

The browser check uses a locally installed Chromium-based Microsoft Edge. Set `WIREBENCH_BROWSER=chrome` to use an installed Google Chrome instead. It tests failure, automatic replay after repair, checklist interaction, trace download, an alternate response, a local-only sample and mobile layout. The transport tests exercise both formats against both readers for both captures. A mismatched reader may log parse warnings during the intentionally failing case.

The public demo never calls a model endpoint or probes an external API. Use [OpenUI Forge](https://github.com/OthmanAdi/openui-forge) for application scaffolding, backend integration and production setup.
