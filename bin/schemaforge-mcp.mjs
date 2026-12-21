#!/usr/bin/env node
// schemaforge-mcp: zero-dependency stdio <-> Streamable HTTP MCP bridge.
// Reads newline-delimited JSON-RPC 2.0 messages from stdin, POSTs each one to
// the SchemaForge remote MCP endpoint, and writes JSON responses to stdout.

import process from "node:process";
import readline from "node:readline";

const ENDPOINT =
  process.env.SCHEMAFORGE_MCP_URL || "https://schemaforge.apps.grok.bot/api/mcp";
const PROTOCOL_VERSION = "2025-03-26";

let sessionId = null;
let protocolVersion = null;
let pending = 0;
let stdinClosed = false;
let chain = Promise.resolve();

const log = (...args) => process.stderr.write("[schemaforge-mcp] " + args.join(" ") + "\n");

function writeMessage(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function maybeExit() {
  if (stdinClosed && pending === 0) process.exit(0);
}

function parseSse(text) {
  const messages = [];
  for (const block of text.split(/\r?\n\r?\n/)) {
    const data = block
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).replace(/^ /, ""))
      .join("\n");
    if (!data.trim()) continue;
    try {
      messages.push(JSON.parse(data));
    } catch {
      log("ignoring unparseable SSE data");
    }
  }
  return messages;
}

function isRequest(message) {
  if (Array.isArray(message)) return message.some(isRequest);
  return Boolean(message && typeof message === "object" && message.id !== undefined && message.method !== undefined);
}

async function forward(message) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": protocolVersion || PROTOCOL_VERSION,
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  const token = process.env.SCHEMAFORGE_LICENSE_TOKEN;
  if (token) headers.Authorization = "Bearer " + token;

  const request = isRequest(message);
  const id = !Array.isArray(message) && message && typeof message === "object" ? message.id ?? null : null;

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify(message),
    });
    const sid = res.headers.get("mcp-session-id");
    if (sid) sessionId = sid;

    if (res.status === 202 || res.status === 204) return; // notification accepted

    const text = await res.text();
    const ctype = res.headers.get("content-type") || "";
    let replies = [];
    if (ctype.includes("text/event-stream")) {
      replies = parseSse(text);
    } else if (text.trim()) {
      try {
        const parsed = JSON.parse(text);
        replies = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        replies = [];
      }
    }

    if (replies.length === 0 && !res.ok && request) {
      writeMessage({
        jsonrpc: "2.0",
        id,
        error: { code: -32603, message: "SchemaForge HTTP " + res.status },
      });
      return;
    }

    for (const reply of replies) {
      if (
        message && !Array.isArray(message) && message.method === "initialize" &&
        reply && reply.result && reply.result.protocolVersion
      ) {
        protocolVersion = reply.result.protocolVersion;
      }
      writeMessage(reply);
    }
  } catch (err) {
    log("request failed:", err && err.message ? err.message : String(err));
    if (request) {
      writeMessage({
        jsonrpc: "2.0",
        id,
        error: { code: -32603, message: "SchemaForge remote endpoint unreachable" },
      });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let message;
  try {
    message = JSON.parse(trimmed);
  } catch {
    writeMessage({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  pending++;
  // Serialize so initialize completes (and sets the session id) before later calls.
  chain = chain.then(() => forward(message)).finally(() => {
    pending--;
    maybeExit();
  });
});

rl.on("close", () => {
  stdinClosed = true;
  maybeExit();
});
