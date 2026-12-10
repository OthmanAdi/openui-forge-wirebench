import React, { useState } from "react";
import { EventType } from "@openuidev/react-headless";
import { adapters } from "./wire.js";

const MAX_BYTES = 64 * 1024;
const sample =
  "data: " +
  JSON.stringify({
    choices: [
      {
        delta: {
          content: 'root = Checklist("Release", "Build", "Test", "Deploy")',
        },
      },
    ],
  }) +
  "\n\ndata: [DONE]\n\n";
export default function LocalTrace() {
  const [raw, setRaw] = useState(""),
    [results, setResults] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function inspect() {
    setError("");
    setResults(null);
    if (!raw.trim()) {
      setError("Paste a response body or load the sample.");
      return;
    }
    if (new Blob([raw]).size > MAX_BYTES) {
      setError("Choose a trace smaller than 64 KiB.");
      return;
    }
    setBusy(true);
    try {
      const pairs = await Promise.all(
        Object.entries(adapters).map(async ([wire, adapter]) => {
          let text = "";
          for await (const event of adapter.create().parse(new Response(raw))) {
            if (event.type === EventType.TEXT_MESSAGE_CONTENT)
              text += event.delta;
          }
          return { wire, text };
        }),
      );
      setResults(pairs);
    } catch {
      setError("Could not read the pasted stream.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="import">
      <summary>Inspect your own response body</summary>
      <div>
        <p>
          Paste a raw OpenAI-compatible SSE or NDJSON trace (64 KiB max). Both
          adapters run in this tab. The trace stays on your device.
        </p>
        <label htmlFor="raw">Response body</label>
        <textarea
          id="raw"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setResults(null);
            setError("");
          }}
          spellCheck={false}
          rows={4}
          maxLength={65537}
        />
        <div className="import-actions">
          <button onClick={inspect} disabled={busy}>
            Test both adapters
          </button>
          <button
            onClick={() => {
              setRaw(sample);
              setResults(null);
              setError("");
            }}
          >
            Load sample
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {results && (
          <div aria-live="polite">
            {results.map(({ wire, text }) => (
              <p key={wire}>
                <strong>
                  {adapters[wire].format} reader · {text.length} characters
                </strong>
                {text && <code>{text.slice(0, 200)}</code>}
              </p>
            ))}
            {results.every((row) => !row.text) && (
              <p>
                Neither reader found a text delta. Check that the body contains
                OpenAI Chat Completions chunks.
              </p>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
