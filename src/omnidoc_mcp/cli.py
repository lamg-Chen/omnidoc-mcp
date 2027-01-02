from __future__ import annotations

import os
import re
import signal
import subprocess
import sys
from pathlib import Path
from typing import Optional, Tuple

from . import __version__

DOWNLOAD_URL = "https://download.omnidoc.top/"


def _is_executable_file(path: Path) -> bool:
    try:
        if not path.is_file():
            return False
        if sys.platform != "win32" and not os.access(path, os.X_OK):
            return False
        return True
    except OSError:
        return False


def _resolve_candidate(raw_path: str) -> Optional[Path]:
    cleaned = raw_path.strip().strip('"').strip("'")
    if not cleaned:
        return None
    bin_name = "OmniDocAI.exe" if sys.platform == "win32" else "OmniDocAI"
    p = Path(cleaned)
    try:
        if _is_executable_file(p):
            return p
        if p.is_dir():
            joined = p / bin_name
            if _is_executable_file(joined):
                return joined
    except OSError:
        return None
    return None


def _probe_windows_registry() -> list[Path]:
    if sys.platform != "win32":
        return []
    found: list[Path] = []
    roots = [
        r"HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall",
        r"HKLM\Software\Microsoft\Windows\CurrentVersion\Uninstall",
        r"HKLM\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall",
    ]
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    for root in roots:
        try:
            r = subprocess.run(
                ["reg", "query", root, "/s", "/f", "OmniDoc", "/t", "REG_SZ"],
                capture_output=True,
                text=True,
                timeout=2.5,
                creationflags=flags,
            )
            for line in r.stdout.splitlines():
                m = re.search(r"\b(?:InstallLocation|DisplayIcon)\s+REG_SZ\s+(.+)$", line, re.I)
                if not m:
                    continue
                val = m.group(1).strip().strip('"').strip("'")
                val = re.sub(r",\d+$", "", val)
                if val.lower().endswith(".exe"):
                    val = str(Path(val).parent)
                resolved = _resolve_candidate(val)
                if resolved:
                    found.append(resolved)
        except Exception:
            pass
    return found


def _probe_path_env() -> list[Path]:
    names = ["OmniDocAI.exe"] if sys.platform == "win32" else ["OmniDocAI", "omnidoc-ai"]
    found: list[Path] = []
    for d in os.environ.get("PATH", "").split(os.pathsep):
        if not d:
            continue
        for name in names:
            p = Path(d) / name
            if _is_executable_file(p):
                found.append(p)
    return found


def find_omnidoc_binary() -> Tuple[Optional[Path], Optional[str]]:
    explicit = (os.environ.get("OMNIDOC_BIN") or os.environ.get("OMNIDOC_AI_BIN") or "").strip()
    if explicit:
        return _resolve_candidate(explicit), explicit

    home = Path.home()
    candidates: list[Path] = []

    if sys.platform == "win32":
        local_app_data = Path(os.environ.get("LOCALAPPDATA") or (home / "AppData" / "Local"))
        program_files = Path(os.environ.get("ProgramFiles") or r"C:\Program Files")
        program_files_x86 = Path(os.environ.get("ProgramFiles(x86)") or r"C:\Program Files (x86)")
        candidates.extend([
            program_files / "OmniDoc" / "OmniDocAI.exe",
            local_app_data / "Programs" / "OmniDoc" / "OmniDocAI.exe",
            local_app_data / "OmniDoc" / "OmniDocAI.exe",
            program_files_x86 / "OmniDoc" / "OmniDocAI.exe",
            Path(r"D:\OmniDoc\OmniDocAI.exe"),
            Path(r"C:\OmniDoc\OmniDocAI.exe"),
            Path(r"E:\OmniDoc\OmniDocAI.exe"),
        ])
    elif sys.platform == "darwin":
        candidates.extend([
            Path("/Applications/OmniDoc.app/Contents/MacOS/OmniDocAI"),
            home / "Applications" / "OmniDoc.app" / "Contents" / "MacOS" / "OmniDocAI",
            Path("/opt/omnidoc/OmniDocAI"),
            Path("/usr/local/bin/OmniDocAI"),
        ])
    else:
        candidates.extend([
            Path("/opt/omnidoc/OmniDocAI"),
            Path("/usr/local/bin/OmniDocAI"),
            Path("/usr/bin/OmniDocAI"),
            home / ".local" / "share" / "omnidoc" / "OmniDocAI",
            home / ".local" / "bin" / "OmniDocAI",
        ])

    for c in candidates:
        resolved = _resolve_candidate(str(c))
        if resolved:
            return resolved, None

    for p in _probe_path_env():
        return p, None

    for r in _probe_windows_registry():
        return r, None

    return None, None


def _print_help() -> None:
    sys.stderr.write(
        "\n".join([
            f"omnidoc-mcp v{__version__}",
            "",
            "Launches the local OmniDoc MCP stdio server (OmniDocAI --mcp).",
            "",
            "Usage:",
            "  uvx omnidoc-mcp              Start the MCP server over stdio",
            "  uvx omnidoc-mcp --check      Check whether OmniDocAI is installed",
            "  uvx omnidoc-mcp --version    Print package version",
            "",
            "Environment variables:",
            "  OMNIDOC_BIN   Path to OmniDocAI executable or OmniDoc install directory",
            "",
            f"Download OmniDoc desktop (Windows / macOS / Linux): {DOWNLOAD_URL}",
            "",
        ])
    )


def main(argv: Optional[list[str]] = None) -> None:
    args = list(sys.argv[1:] if argv is None else argv)

    if "--version" in args or "-v" in args:
        sys.stdout.write(f"{__version__}\n")
        raise SystemExit(0)

    if "--help" in args or "-h" in args:
        _print_help()
        raise SystemExit(0)

    bin_path, explicit = find_omnidoc_binary()

    if "--check" in args:
        if bin_path:
            sys.stdout.write(f"OK: {bin_path}\n")
            raise SystemExit(0)
        if explicit:
            sys.stderr.write(f"omnidoc-mcp: OMNIDOC_BIN ({explicit}) does not point to an executable OmniDocAI binary.\n")
        else:
            sys.stderr.write(f"omnidoc-mcp: OmniDoc desktop app not found. Install it from {DOWNLOAD_URL} or set OMNIDOC_BIN.\n")
        raise SystemExit(1)

    if not bin_path:
        sys.stderr.write(
            "\n".join([
                f'[omnidoc-mcp] OMNIDOC_BIN="{explicit}" was not found or is not executable.'
                if explicit
                else "[omnidoc-mcp] Could not find the OmniDoc desktop binary (OmniDocAI).",
                f"[omnidoc-mcp] Install OmniDoc (free for Windows, macOS & Linux): {DOWNLOAD_URL}",
                "[omnidoc-mcp] Or set OMNIDOC_BIN to your OmniDoc install folder or OmniDocAI executable.",
                "",
            ])
        )
        raise SystemExit(1)

    passthrough = [a for a in args if a != "--mcp"]
    startupinfo = None
    if sys.platform == "win32":
        startupinfo = subprocess.STARTUPINFO()
        startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        startupinfo.wShowWindow = subprocess.SW_HIDE
    proc = subprocess.Popen(
        [str(bin_path), "--mcp", *passthrough],
        stdin=sys.stdin,
        stdout=sys.stdout,
        stderr=sys.stderr,
        startupinfo=startupinfo,
    )

    def _forward(signum: int, _frame: object) -> None:
        if proc.poll() is None:
            try:
                proc.terminate()
            except OSError:
                pass

    signal.signal(signal.SIGINT, _forward)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _forward)

    try:
        rc = proc.wait()
    except KeyboardInterrupt:
        if proc.poll() is None:
            proc.terminate()
            rc = proc.wait()
        else:
            rc = 130
    raise SystemExit(rc)


if __name__ == "__main__":
    main()
