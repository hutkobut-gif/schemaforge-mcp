// Live smoke test: pipes initialize + tools/list through the stdio bridge.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const bin = fileURLToPath(new URL("../bin/schemaforge-mcp.mjs", import.meta.url));
const child = spawn(process.execPath, [bin], { stdio: ["pipe", "pipe", "inherit"] });
let out = "";
child.stdout.on("data", (d) => (out += d));
child.stdin.end(
  [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "bridge-test", version: "1.0.0" } } }),
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
  ].join("\n") + "\n",
);
const code = await new Promise((res) => child.on("close", res));
assert.equal(code, 0);
const msgs = out.trim().split("\n").map((l) => JSON.parse(l));
const init = msgs.find((m) => m.id === 1);
const list = msgs.find((m) => m.id === 2);
assert.equal(init.result.serverInfo.name, "schemaforge-mcp");
const names = list.result.tools.map((t) => t.name).sort();
assert.deepEqual(names, ["analyze_cron", "convert_schema", "diff_schemas", "get_pro_pricing", "get_webhook_kit"]);
console.log("bridge smoke test passed:", names.join(", "));
