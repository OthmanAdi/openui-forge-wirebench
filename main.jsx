import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Renderer } from "@openuidev/react-lang";
import checks from "./captures/checks.json";
import compare from "./captures/compare.json";
import { adapters, stacks, replay } from "./wire.js";
import { library } from "./components.jsx";
import "./style.css";
import LocalTrace from "./local-trace.jsx";

const captures = { checks, compare };
const source = "https://github.com/OthmanAdi/openui-forge-wirebench";
function Pulse({ active = false }) {
  return (
    <span aria-hidden="true" className={"pulse " + (active ? "active" : "")}>
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
function App() {
  const [stack, setStack] = useState("python"),
    [adapter, setAdapter] = useState("ndjson"),
    [task, setTask] = useState("checks");
  const [stage, setStage] = useState("idle"),
    [frames, setFrames] = useState([]),
    [program, setProgram] = useState(""),
    [runId, setRunId] = useState(0),
    [details, setDetails] = useState("wire");
  const [failure, setFailure] = useState("");
  const current = stacks[stack],
    capture = captures[task],
    running = stage === "running",
    broken = stage === "empty",
    ok = stage === "done";
  function reset() {
    setStage("idle");
    setFrames([]);
    setProgram("");
    setFailure("");
  }
  async function run(override) {
    const selected = override || adapter;
    setFrames([]);
    setProgram("");
    setFailure("");
    setStage("running");
    setRunId((n) => n + 1);
    try {
      const decoded = await replay({
        program: capture.response.trim(),
        stack: current,
        adapter: selected,
        onFrame: (wire) => setFrames((old) => [...old, wire]),
        onText: setProgram,
      });
      setStage(decoded ? "done" : "empty");
    } catch (err) {
      setStage("error");
      setFailure(err.message);
    }
  }
  function repair() {
    setAdapter(current.wire);
    run(current.wire);
  }
  function save() {
    const report = {
      backend: current.name,
      contentType: current.mime,
      adapter: adapters[adapter].name,
      frameCount: frames.length,
      decodedCharacters: program.length,
      status: stage,
      program,
      frames,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "wirebench-trace.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const stateName = {
    idle: "Ready",
    running: "Receiving",
    empty: "No text decoded",
    done: "Rendering",
    error: "Run failed",
  }[stage];
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="https://github.com/OthmanAdi/openui-forge">
            <b className="forge">F</b>OpenUI Forge
          </a>
          <span className="slash">/</span>
          <strong>Wirebench</strong>
          <a className="source" href={source}>
            Source ↗
          </a>
        </nav>
      </header>
      <main>
        <section className="intro">
          <div className="eyebrow">
            <span className="live-dot" /> STREAM DIAGNOSTICS
          </div>
          <h1>
            Wirebench<span>.</span>
          </h1>
          <p>
            The API returns 200. The screen stays blank.
            <br />
            Replay the failure, fix its adapter, then try your own trace.
          </p>
        </section>
        <section className="instrument" aria-label="Stream controls">
          <div className="controls">
            <label>
              <span>Backend template</span>
              <select
                value={stack}
                disabled={running}
                onChange={(e) => {
                  setStack(e.target.value);
                  reset();
                }}
              >
                {Object.entries(stacks).map(([v, s]) => (
                  <option key={v} value={v}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Frontend adapter</span>
              <select
                value={adapter}
                disabled={running}
                onChange={(e) => {
                  setAdapter(e.target.value);
                  reset();
                }}
              >
                {Object.entries(adapters).map(([v, a]) => (
                  <option key={v} value={v}>
                    {a.format} reader
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Model response</span>
              <select
                value={task}
                disabled={running}
                onChange={(e) => {
                  setTask(e.target.value);
                  reset();
                }}
              >
                <option value="checks">Release checklist</option>
                <option value="compare">Compare stream formats</option>
              </select>
            </label>
            <button className="run" disabled={running} onClick={() => run()}>
              {running ? "Replaying…" : "▶  Run stream"}
            </button>
          </div>
          <div className="pipeline">
            <div>
              <small>01 / HTTP RESPONSE</small>
              <strong>
                {frames.length ? "200 OK" : current.name.split(" · ")[0]}
              </strong>
              <code>{current.mime}</code>
            </div>
            <i className={"cable " + (frames.length ? "flow" : "")} />
            <div>
              <small>02 / DECODER</small>
              <strong>{adapters[adapter].format} reader</strong>
              <code>{adapters[adapter].name}</code>
            </div>
            <i className={"cable " + (broken ? "cut" : ok ? "flow" : "")} />
            <div>
              <small>03 / RENDERER</small>
              <strong>{stateName}</strong>
              <code>{program.length} characters decoded</code>
            </div>
          </div>
        </section>
        <div className="outputs">
          <section className="trace-panel">
            <div className="panel-title">
              <span className="label">WIRE INSPECTOR</span>
              <small>{frames.length} frames</small>
            </div>
            <div className="tabs" aria-label="Inspector view">
              {[
                ["wire", "Frames"],
                ["lang", "OpenUI Lang"],
              ].map(([v, name]) => (
                <button
                  key={v}
                  aria-pressed={v === details}
                  onClick={() => setDetails(v)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="terminal" tabIndex="0" aria-label="Trace output">
              {details === "wire" ? (
                frames.length ? (
                  frames.map((line, i) => (
                    <div className="frame" key={i}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <code>{line.trimEnd()}</code>
                    </div>
                  ))
                ) : (
                  <p>Waiting for the first frame…</p>
                )
              ) : (
                <pre>{program || "Waiting for decoded model text…"}</pre>
              )}
            </div>
            <div className="trace-footer">
              <a href={current.source}>Inspect Forge template ↗</a>
              <button onClick={save} disabled={!frames.length || running}>
                Export trace ↓
              </button>
            </div>
          </section>
          <section className="preview" aria-label="Rendered interface">
            <div className="panel-title">
              <span className="label">RENDERED INTERFACE</span>
              <span className={"lamp " + (broken ? "warn" : ok ? "good" : "")}>
                {broken
                  ? "Blocked"
                  : ok
                    ? "Connected"
                    : running
                      ? "Replaying"
                      : "Standby"}
              </span>
            </div>
            {program ? (
              <Renderer
                key={runId}
                library={library}
                response={program}
                isStreaming={running}
              />
            ) : (
              <div className={"empty " + (broken ? "mismatch" : "")}>
                <Pulse active={running} />
                <h2>
                  {broken
                    ? "Adapter mismatch"
                    : stage === "error"
                      ? "Replay failed"
                      : running
                        ? "Reading the stream…"
                        : "Ready to replay"}
                </h2>
                <p>
                  {broken
                    ? "The " +
                      current.name.split(" · ")[0] +
                      " template sent " +
                      adapters[current.wire].format +
                      " frames. The " +
                      adapters[adapter].format +
                      " reader decoded zero characters."
                    : stage === "error"
                      ? failure
                      : running
                        ? "The selected adapter is reading the response bytes."
                        : "Run the stream to see what the current adapter can decode."}
                </p>
                {broken && (
                  <button className="fix" onClick={repair}>
                    Apply suggested adapter →
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
        <LocalTrace />
        <footer>
          <span>Replayed local {capture.model} output · no API key</span>
          <a href={source + "/blob/main/QUICKSTART.md"}>Reproduce the run ↗</a>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
