"""Build a clean, redistributable Windows release zip of LodChong Studio.

Excludes personal data (settings.json / Gemini API key, projects, exports, logs),
machine-specific files (venvs, GPU calibration.json, MODELS junction), and downloaded
AI weights (~100 GB) so the recipient gets a clean portable zip that auto-installs
everything on first launch via run-browser/run-lodchong-studio.bat.
"""
import os
import sys
import zipfile
from pathlib import Path

ROOT = Path(r"G:\LodChongStudio")
VERSION = sys.argv[1] if len(sys.argv) > 1 else "v1.0.2"
OUT_ZIP = Path(rf"G:\LodChongStudio-{VERSION}-windows.zip")
TOP_NAME = "LodChongStudio"

SKIP_TOP_DIRS = {".git", ".github", "exports", "models", "projects"}
SKIP_TOP_FILES = {
    "HANDOVER-LodChong-Studio.md",
    "RELEASE-WORKFLOW.md",
    "spellcast3d-stage-by-stage.gif",
    "spellcast_yt_video_demo_banner.jpg",
    "lodchong-studio-config.ini",  # written fresh from code/lc/config-template.ini
}
SKIP_CODE_DIRS = {"venvs", "logs", "tmp", "release"}
SKIP_CODE_FILES = {"settings.json"}  # NEVER ship personal settings / Gemini API key!
SKIP_TOOLS_FILES = {"update.bat", "spellcast-internal.sh", "build-release-zip.py"}
SKIP_RUN_FILES = {"run-spellcast3d.sh", "support & donations.txt"}
SKIP_ANY_DIRS = {".git", "__pycache__", ".pytest_cache", "node_modules"}
SKIP_REL_PATHS = {
    "code/pixal3d/MODELS",
    "code/pixal3d/calibration.json",
    "code/pixal3d/autotune_cache.json",
    "code/triflow/checkpoints",
}


def should_skip_dir(rel_posix: str, name: str, full_path: Path) -> bool:
    if name in SKIP_ANY_DIRS:
        return True
    if os.path.islink(full_path):
        return True
    parts = rel_posix.split("/")
    if len(parts) == 1 and name in SKIP_TOP_DIRS:
        return True
    if len(parts) == 2 and parts[0] == "code" and name in SKIP_CODE_DIRS:
        return True
    if rel_posix in SKIP_REL_PATHS:
        return True
    return False


def should_skip_file(rel_posix: str, name: str) -> bool:
    if name.endswith((".pyc", ".pyo")):
        return True
    parts = rel_posix.split("/")
    if len(parts) == 1 and name in SKIP_TOP_FILES:
        return True
    if len(parts) == 2 and parts[0] == "code" and name in SKIP_CODE_FILES:
        return True
    if len(parts) == 2 and parts[0] == "tools" and name in SKIP_TOOLS_FILES:
        return True
    if len(parts) == 2 and parts[0] == "run-browser" and name in SKIP_RUN_FILES:
        return True
    if rel_posix in SKIP_REL_PATHS:
        return True
    return False


def build() -> None:
    count = 0
    total_bytes = 0
    if OUT_ZIP.exists():
        OUT_ZIP.unlink()

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dp = Path(dirpath)
            rel_dir = "" if dp == ROOT else dp.relative_to(ROOT).as_posix()

            # Prune directories in place
            kept_dirs = []
            for d in sorted(dirnames):
                child_rel = f"{rel_dir}/{d}" if rel_dir else d
                if not should_skip_dir(child_rel, d, dp / d):
                    kept_dirs.append(d)
            dirnames[:] = kept_dirs

            for fn in sorted(filenames):
                file_rel = f"{rel_dir}/{fn}" if rel_dir else fn
                if should_skip_file(file_rel, fn):
                    continue
                fp = dp / fn
                zf.write(fp, f"{TOP_NAME}/{file_rel}")
                count += 1
                total_bytes += fp.stat().st_size

        # Write clean default lodchong-studio-config.ini from template
        tpl = ROOT / "code" / "lc" / "config-template.ini"
        if tpl.is_file():
            zf.write(tpl, f"{TOP_NAME}/lodchong-studio-config.ini")
            count += 1

        # Add clean empty folders
        for empty_dir in ("models", "projects", "exports", "code/triflow/checkpoints"):
            zf.writestr(f"{TOP_NAME}/{empty_dir}/.gitkeep", "")

    zip_mb = OUT_ZIP.stat().st_size / (1024 * 1024)
    print(f"BUILT: {OUT_ZIP} ({zip_mb:.1f} MB, {count} files, {total_bytes / (1024*1024):.1f} MB uncompressed)")


if __name__ == "__main__":
    build()
