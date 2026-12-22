"""A prop in Blender with Sollumz's normal_spec shader, for the artist to go on from there.

exports.Exporter.save_blender writes the prop's DDS textures (lcbake.fivem, in the imesh venv) beside
its other files, then this module runs Blender in the background
(launchers/blender/sollumz_normal_spec.py): it imports the model, gives every material the shader with
those textures, and saves a .blend - which is then opened in Blender.

Blender itself is looked for in this order: the LC_BLENDER environment variable (a blender.exe),
then the installed Blenders, one with the Sollumz add-on first.
"""

from __future__ import annotations

import json
import logging
import os
import subprocess
import threading
from pathlib import Path
from typing import Any

from . import paths
from .projects import ProjectError

log = logging.getLogger(__name__)

BLENDER_ENV = "LC_BLENDER"
SCRIPT: Path = paths.LAUNCHERS / "blender" / "sollumz_normal_spec.py"
TIMEOUT = 10 * 60.0
_DETACHED = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)


def _installed() -> list[Path]:
    root = Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Blender Foundation"
    return sorted(root.glob("Blender*/blender.exe"), reverse=True)     # the newest first


def _has_sollumz(exe: Path) -> bool:
    version = exe.parent.name.removeprefix("Blender").strip()
    home = Path(os.environ.get("APPDATA", "")) / "Blender Foundation" / "Blender" / version
    return (home / "scripts" / "addons" / "sollumz").is_dir() or any((home / "extensions").glob("*/sollumz"))


def blender_executable() -> Path:
    """The Blender to run. Raises ProjectError when there is none to run."""
    chosen = os.environ.get(BLENDER_ENV)
    if chosen:
        if not Path(chosen).is_file():
            raise ProjectError(f"{BLENDER_ENV} names {chosen}, which is not a Blender program.", 409)
        return Path(chosen)
    installed = _installed()
    if not installed:
        raise ProjectError("Blender was not found. Install Blender with the Sollumz add-on, or set "
                           f"{BLENDER_ENV} to its blender.exe.", 409)
    return next((exe for exe in installed if _has_sollumz(exe)), installed[0])


def build(blender: Path, glb: Path, blend: Path, folder: Path, materials: list[dict[str, str]],
          make_lods: bool = False) -> dict[str, Any]:
    """Blender in the background: the model `glb` with Sollumz's normal_spec shader and the DDS textures of
    `materials` (their file names in `folder`), saved as `blend` -> the script's answer. Blocking. Raises
    ProjectError with Blender's own words."""
    request = blend.with_name(f".{blend.name}.request.json")
    request.write_text(json.dumps({"glb": str(glb), "blend": str(blend), "make_lods": bool(make_lods), "materials": [
        {"material": entry["material"], **{key: str(folder / entry[key])
                                           for key in ("diffuse", "normal", "specular")}}
        for entry in materials]}), encoding="utf-8")
    timed_out = threading.Event()
    result: Any = None
    error: str | None = None
    try:
        process = subprocess.Popen([str(blender), "--background", "--python-exit-code", "1", "--python",
                                    str(SCRIPT), "--", str(request)], stdin=subprocess.DEVNULL,
                                   stdout=subprocess.PIPE, stderr=subprocess.STDOUT, cwd=str(blend.parent),
                                   creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))

        def stop() -> None:
            timed_out.set()
            process.kill()

        timer = threading.Timer(TIMEOUT, stop)
        timer.start()
        try:
            assert process.stdout is not None
            for raw in process.stdout:          # its one JSON line, and Blender's own output around it
                line = raw.decode("utf-8", "replace").strip()
                try:
                    message = json.loads(line) if line.startswith("{") else None
                except ValueError:
                    message = None
                if not isinstance(message, dict):
                    if line:
                        log.info("blender: %s", line)
                elif "result" in message:
                    result = message["result"]
                elif "error" in message:
                    error = str(message["error"])
            code = process.wait()
        finally:
            timer.cancel()
    except OSError as e:
        raise ProjectError(f"Blender could not be started ({e}).", 500) from e
    finally:
        request.unlink(missing_ok=True)
    if timed_out.is_set():
        raise ProjectError(f"Blender took longer than {TIMEOUT / 60:.0f} minutes, so it was stopped. Try again; "
                           f"the details are in code/logs/hub.log.", 504)
    if error is not None:
        log.error("blender: %s", error)
        raise ProjectError(error, 422)
    if code != 0 or not isinstance(result, dict):
        raise ProjectError(f"Blender stopped unexpectedly (exit code {code}). The details are in "
                           f"code/logs/hub.log.", 500)
    return result


def open_blender(blender: Path, blend: Path) -> bool:
    """Open Blender on the saved file, as a program of its own (it stays open when LodChong Studio closes) ->
    whether it was started. Never waits for it."""
    try:
        subprocess.Popen([str(blender), str(blend)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                         stderr=subprocess.DEVNULL, close_fds=True, creationflags=_DETACHED)
    except OSError as e:
        log.warning("Could not open Blender on %s (%s)", blend, e)
        return False
    return True
