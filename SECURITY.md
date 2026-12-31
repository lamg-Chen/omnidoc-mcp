# Security Policy

## Supported Versions

Security updates are applied to the latest release on the `main` branch of `lamg-Chen/omnidoc-mcp`.

## Reporting a Vulnerability

If you discover a security vulnerability in `omnidoc-mcp`, please report it privately rather than opening a public issue:

- **Email:** `support@omnidoc.top` (Subject: `[Security] omnidoc-mcp`)
- Please include reproduction steps, affected version, and potential impact.

We aim to acknowledge security reports within 72 hours and coordinate a fix before public disclosure.

## Scope & Execution Model

- `omnidoc-mcp` is a local stdio MCP launcher (`npx -y github:lamg-Chen/omnidoc-mcp`) that communicates with the local OmniDoc Desktop runtime over stdio.
- It does not open inbound network listeners and does not store payment credentials.
