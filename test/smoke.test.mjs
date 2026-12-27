import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "bin", "cli.js");

// 1. --version
const ver = execFileSync(process.execPath, [cli, "--version"], { encoding: "utf8" }).trim();
assert.match(ver, /^\d+\.\d+\.\d+$/, `unexpected version: ${ver}`);
console.log("1. --version OK:", ver);

// 2. --check finds local OmniDocAI.exe
const check = execFileSync(process.execPath, [cli, "--check"], { encoding: "utf8" }).trim();
assert.ok(check.startsWith("OK: "), `expected OK path, got: ${check}`);
console.log("2. --check OK:", check);

// 3. Invalid OMNIDOC_BIN fails cleanly with stderr guidance and exit code != 0
let badExit = 0;
let badStderr = "";
try {
  execFileSync(process.execPath, [cli], {
    env: { ...process.env, OMNIDOC_BIN: path.join(root, "does-not-exist") },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
} catch (err) {
  badExit = err.status;
  badStderr = String(err.stderr || "");
}
assert.notEqual(badExit, 0, "expected non-zero exit when OMNIDOC_BIN is invalid");
assert.ok(badStderr.includes("https://download.omnidoc.top/"), `missing download URL in stderr: ${badStderr}`);
console.log("3. invalid OMNIDOC_BIN guidance OK (exit=" + badExit + ")");

// 4. Full MCP stdio E2E: initialize + notifications/initialized + tools/list
await new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [cli], { stdio: ["pipe", "pipe", "pipe"] });
  let buf = "";
  let stderr = "";
  const responses = new Map();
  const timer = setTimeout(() => {
    child.kill();
    reject(new Error(`MCP timeout; stderr=${stderr}`));
  }, 15000);

  child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
  child.stdout.on("data", (d) => {
    buf += d.toString("utf8");
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined) responses.set(msg.id, msg);
    }
    if (responses.has(1) && !responses.has("sent2")) {
      responses.set("sent2", true);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) + "\n");
    }
    if (responses.has(2)) {
      clearTimeout(timer);
      const init = responses.get(1);
      const list = responses.get(2);
      const tools = list?.result?.tools || [];
      assert.ok(init?.result?.capabilities?.tools, "missing tools capability in initialize");
      assert.ok(tools.length >= 44, `expected >=44 tools, got ${tools.length}`);
      console.log(`4. MCP stdio E2E OK: ${tools.length} tools (sample: ${tools.slice(0, 5).map((t) => t.name).join(", ")})`);
      child.kill();
      resolve();
    }
  });
  child.on("error", (e) => { clearTimeout(timer); reject(e); });

  child.stdin.write(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "omnidoc-mcp-smoke", version: "0.1.0" } },
    }) + "\n"
  );
});

console.log("ALL OMNIDOC-MCP SMOKE TESTS PASSED!");
