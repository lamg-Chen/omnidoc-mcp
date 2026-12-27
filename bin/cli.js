#!/usr/bin/env node
"use strict";

const { spawn, execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const pkg = require("../package.json");

const DOWNLOAD_URL = "https://download.omnidoc.top/";

function isExecutableFile(filePath) {
  if (!filePath) return false;
  try {
    const st = fs.statSync(filePath);
    if (!st.isFile()) return false;
    if (process.platform !== "win32") {
      fs.accessSync(filePath, fs.constants.X_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function resolveCandidate(rawPath) {
  if (!rawPath) return null;
  const cleaned = String(rawPath).trim().replace(/^["']|["']$/g, "");
  if (!cleaned) return null;
  const binName = process.platform === "win32" ? "OmniDocAI.exe" : "OmniDocAI";
  try {
    const st = fs.statSync(cleaned);
    if (st.isFile() && isExecutableFile(cleaned)) return cleaned;
    if (st.isDirectory()) {
      const joined = path.join(cleaned, binName);
      if (isExecutableFile(joined)) return joined;
    }
  } catch {
    return null;
  }
  return null;
}

function probeWindowsRegistry() {
  if (process.platform !== "win32") return [];
  const found = [];
  const roots = [
    "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
    "HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
    "HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
  ];
  for (const root of roots) {
    try {
      const out = execFileSync(
        "reg",
        ["query", root, "/s", "/f", "OmniDoc", "/t", "REG_SZ"],
        { encoding: "utf8", timeout: 2500, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }
      );
      for (const line of out.split(/\r?\n/)) {
        const m = /\b(?:InstallLocation|DisplayIcon)\s+REG_SZ\s+(.+)$/i.exec(line);
        if (!m) continue;
        let val = m[1].trim().replace(/^["']|["']$/g, "").replace(/,\d+$/, "");
        if (/\.exe$/i.test(val)) val = path.dirname(val);
        const resolved = resolveCandidate(val);
        if (resolved) found.push(resolved);
      }
    } catch {
      // ignore missing keys or reg timeout
    }
  }
  return found;
}

function probePathEnv() {
  const names = process.platform === "win32" ? ["OmniDocAI.exe"] : ["OmniDocAI", "omnidoc-ai"];
  const dirs = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
  const found = [];
  for (const dir of dirs) {
    for (const name of names) {
      const p = path.join(dir, name);
      if (isExecutableFile(p)) found.push(p);
    }
  }
  return found;
}

function findOmniDocBinary() {
  // 1. Explicit env override (strict: if explicitly set, honor or fail clearly)
  const explicit = process.env.OMNIDOC_BIN || process.env.OMNIDOC_AI_BIN;
  if (explicit && explicit.trim()) {
    return {
      bin: resolveCandidate(explicit),
      explicit: explicit.trim(),
    };
  }

  const home = os.homedir();
  const candidates = [];

  if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA || path.join(home, "AppData", "Local");
    const programFiles = process.env.ProgramFiles || "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
    candidates.push(
      path.join(programFiles, "OmniDoc", "OmniDocAI.exe"),
      path.join(localAppData, "Programs", "OmniDoc", "OmniDocAI.exe"),
      path.join(localAppData, "OmniDoc", "OmniDocAI.exe"),
      path.join(programFilesX86, "OmniDoc", "OmniDocAI.exe"),
      "D:\\OmniDoc\\OmniDocAI.exe",
      "C:\\OmniDoc\\OmniDocAI.exe",
      "E:\\OmniDoc\\OmniDocAI.exe"
    );
  } else if (process.platform === "darwin") {
    candidates.push(
      "/Applications/OmniDoc.app/Contents/MacOS/OmniDocAI",
      path.join(home, "Applications", "OmniDoc.app", "Contents", "MacOS", "OmniDocAI"),
      "/opt/omnidoc/OmniDocAI",
      "/usr/local/bin/OmniDocAI"
    );
  } else {
    candidates.push(
      "/opt/omnidoc/OmniDocAI",
      "/usr/local/bin/OmniDocAI",
      "/usr/bin/OmniDocAI",
      path.join(home, ".local", "share", "omnidoc", "OmniDocAI"),
      path.join(home, ".local", "bin", "OmniDocAI")
    );
  }

  for (const c of candidates) {
    const resolved = resolveCandidate(c);
    if (resolved) return { bin: resolved, explicit: null };
  }

  for (const p of probePathEnv()) {
    return { bin: p, explicit: null };
  }

  for (const r of probeWindowsRegistry()) {
    return { bin: r, explicit: null };
  }

  return { bin: null, explicit: null };
}

function printHelp() {
  process.stderr.write(
    [
      `omnidoc-mcp v${pkg.version}`,
      "",
      "Launches the local OmniDoc MCP stdio server (OmniDocAI --mcp).",
      "",
      "Usage:",
      "  npx -y omnidoc-mcp              Start the MCP server over stdio",
      "  npx -y omnidoc-mcp --check      Check whether OmniDocAI is installed",
      "  npx -y omnidoc-mcp --version    Print package version",
      "",
      "Environment variables:",
      "  OMNIDOC_BIN   Path to OmniDocAI executable or OmniDoc install directory",
      "",
      `Download OmniDoc desktop (Windows / macOS / Linux): ${DOWNLOAD_URL}`,
      "",
    ].join("\n")
  );
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--version") || args.includes("-v")) {
    process.stdout.write(`${pkg.version}\n`);
    process.exit(0);
  }
  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    process.exit(0);
  }

  const { bin, explicit } = findOmniDocBinary();

  if (args.includes("--check")) {
    if (bin) {
      process.stdout.write(`OK: ${bin}\n`);
      process.exit(0);
    }
    process.stderr.write(
      explicit
        ? `omnidoc-mcp: OMNIDOC_BIN (${explicit}) does not point to an executable OmniDocAI binary.\n`
        : `omnidoc-mcp: OmniDoc desktop app not found. Install it from ${DOWNLOAD_URL} or set OMNIDOC_BIN.\n`
    );
    process.exit(1);
  }

  if (!bin) {
    process.stderr.write(
      [
        explicit
          ? `[omnidoc-mcp] OMNIDOC_BIN="${explicit}" was not found or is not executable.`
          : "[omnidoc-mcp] Could not find the OmniDoc desktop binary (OmniDocAI).",
        `[omnidoc-mcp] Install OmniDoc (free for Windows, macOS & Linux): ${DOWNLOAD_URL}`,
        "[omnidoc-mcp] Or set OMNIDOC_BIN to your OmniDoc install folder or OmniDocAI executable.",
        "",
      ].join("\n")
    );
    process.exit(1);
  }

  const passthrough = args.filter((a) => a !== "--mcp");
  const child = spawn(bin, ["--mcp", ...passthrough], {
    stdio: "inherit",
    windowsHide: true,
  });

  const forwardSignal = (sig) => {
    if (!child.killed) {
      try {
        child.kill(sig);
      } catch {
        // ignore
      }
    }
  };
  process.on("SIGINT", () => forwardSignal("SIGINT"));
  process.on("SIGTERM", () => forwardSignal("SIGTERM"));

  child.on("error", (err) => {
    process.stderr.write(`[omnidoc-mcp] Failed to start ${bin}: ${err.message}\n`);
    process.exit(1);
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main();
