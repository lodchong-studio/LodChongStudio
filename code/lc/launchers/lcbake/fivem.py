"""A model's textures as GTA V wants them: DDS files for Sollumz's normal_spec shader.

launchers/export_worker.py runs textures() in the imesh venv. The model is read the way convert.py reads
it (instant_meshes_brush.assets.load_source), so every material's maps come in the canonical layout
(basecolor RGBA sRGB, normal OpenGL, ORM linear). Three DDS files are written per material, each with a
full mip chain:

    DiffuseSampler   <name>_diff.dds   the base colour; DXT5 when the material is not opaque
    BumpSampler      <name>_n.dds      the tangent-space normal map with its green flipped (GTA V reads
                                       DirectX normals); DXT5
    SpecSampler      <name>_s.dds      DXT5: RGB the specular colour (white, the base colour where the
                                       material is metallic), A the gloss (1 - roughness)

A map the material does not have is written as a flat one of the right colour, so all three samplers are
always filled. An emissive map has no slot in normal_spec.sps and is left out.
"""

from __future__ import annotations

import io
import struct
import time
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from instant_meshes_brush.assets import AssetError, load_source
from instant_meshes_brush.materials import ImageError, MaterialSpec

from . import BakeError
from .convert import _bands, _scaled_colour, _scaled_data, _scaled_normals, _unique_names
from .sampling import linear_to_srgb8, unorm8

FLAT_NORMAL = (128, 128, 255)
_FORMATS = ("DXT1", "DXT5")
_BLOCK = {"DXT1": 8, "DXT5": 16}                       # bytes per 4 x 4 block
_FOURCC = {fmt: struct.unpack("<I", fmt.encode("ascii"))[0] for fmt in _FORMATS}
_DDSD_CAPS, _DDSD_HEIGHT, _DDSD_WIDTH, _DDSD_PIXELFORMAT = 0x1, 0x2, 0x4, 0x1000
_DDSD_MIPMAPCOUNT, _DDSD_LINEARSIZE = 0x20000, 0x80000
_DDPF_FOURCC = 0x4
_DDSCAPS_COMPLEX, _DDSCAPS_TEXTURE, _DDSCAPS_MIPMAP = 0x8, 0x1000, 0x400000


def dds(image: np.ndarray, fmt: str) -> bytes:
    """`image` (H x W x 3 or 4, uint8) as a DDS file in `fmt` ("DXT1" or "DXT5") with every mip level."""
    if fmt not in _FORMATS:
        raise ValueError(f"a DDS format must be one of {_FORMATS}, not {fmt!r}")
    if image.ndim != 3 or image.shape[2] not in (3, 4) or image.dtype != np.uint8:
        raise ValueError("a DDS is written from an (H, W, 3 or 4) uint8 array")
    first = Image.fromarray(np.ascontiguousarray(image))
    levels = [first]
    while levels[-1].size != (1, 1):
        width, height = levels[-1].size
        levels.append(levels[-1].resize((max(1, width // 2), max(1, height // 2)), Image.BOX))
    data = b"".join(_blocks(level, fmt) for level in levels)
    blocks = -(-levels[0].size[0] // 4) * -(-levels[0].size[1] // 4)
    return _header(levels[0].size, fmt, len(levels), blocks * _BLOCK[fmt]) + data


def _blocks(level: Image.Image, fmt: str) -> bytes:
    """The compressed blocks of one mip level: Pillow writes a whole DDS file, whose header is dropped."""
    buffer = io.BytesIO()
    level.save(buffer, "DDS", pixel_format=fmt)
    written = buffer.getvalue()
    if written[:4] != b"DDS " or struct.unpack_from("<I", written, 84)[0] != _FOURCC[fmt]:
        raise BakeError(f"Pillow did not write a {fmt} DDS file, so the texture cannot be saved.")
    return written[128:]


def _header(size: tuple[int, int], fmt: str, levels: int, linear_size: int) -> bytes:
    """A DDS header (128 bytes) for a mip-mapped texture of `size`."""
    (width, height) = size
    flags = _DDSD_CAPS | _DDSD_HEIGHT | _DDSD_WIDTH | _DDSD_PIXELFORMAT | _DDSD_LINEARSIZE | _DDSD_MIPMAPCOUNT
    caps = _DDSCAPS_TEXTURE | _DDSCAPS_COMPLEX | _DDSCAPS_MIPMAP
    header = struct.pack("<7I", 124, flags, height, width, linear_size, 0, levels)
    header += b"\0" * 44                                             # dwReserved1
    header += struct.pack("<8I", 32, _DDPF_FOURCC, _FOURCC[fmt], 0, 0, 0, 0, 0)
    header += struct.pack("<5I", caps, 0, 0, 0, 0)                   # dwCaps..dwReserved2
    return b"DDS " + header


def _flat(size: tuple[int, int], colour: tuple[int, ...]) -> np.ndarray:
    return np.broadcast_to(np.array(colour, dtype=np.uint8), (*size[::-1], len(colour))).copy()


def _size(maps: Any) -> tuple[int, int]:
    """(width, height) of the material's largest map."""
    for image in (maps.basecolor, maps.normal, maps.orm):
        if image is not None:
            return image.shape[1], image.shape[0]
    return 64, 64


def _diffuse(spec: MaterialSpec, maps: Any, size: tuple[int, int]) -> tuple[np.ndarray, bool]:
    """The DiffuseSampler: (image, has alpha). The base colour factor is folded into the map; a material
    without a map gets a flat texture of its colour."""
    base = np.asarray(spec.base_color_factor, dtype=np.float64)
    blend = spec.alpha_mode != "OPAQUE"
    if maps.basecolor is None:
        colour = linear_to_srgb8(np.broadcast_to(base[:3], (size[1], size[0], 3)).copy())
        alpha = _flat(size, (int(round(float(base[3]) * 255)),))
        return np.concatenate([colour, alpha], axis=-1), blend
    colour = _scaled_colour(maps.basecolor[..., :3], base[:3])
    if not blend:
        return colour, False
    alpha = _scaled_data(maps.basecolor[..., 3], float(base[3]))
    return np.concatenate([colour, alpha[..., None]], axis=-1), True


def _normal(spec: MaterialSpec, maps: Any, size: tuple[int, int]) -> np.ndarray:
    """The BumpSampler: the tangent-space normal map, its scale folded in and its green flipped for GTA V.
    A material without one gets a flat normal."""
    if maps.normal is None or maps.normal_space != "tangent":
        return _flat(size, FLAT_NORMAL)
    image = _scaled_normals(maps.normal, float(spec.normal_scale)).copy()
    image[..., 1] = 255 - image[..., 1]
    return image


def _specular(spec: MaterialSpec, maps: Any, diffuse: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    """The SpecSampler: RGB the specular colour, A the gloss. The colour is white, turned into the base
    colour where the material is metallic; the gloss is 1 - roughness."""
    roughness = _flat(size, (int(round((1.0 - float(spec.roughness)) * 255)),))[..., 0]
    metallic = _flat(size, (int(round(float(spec.metallic) * 255)),))[..., 0]
    if maps.orm is not None:
        if "roughness" in maps.orm_sources:
            roughness = maps.orm[..., 1]
        if "metallic" in maps.orm_sources:
            metallic = maps.orm[..., 2]
    gloss = 255 - roughness
    weight = (metallic.astype(np.float32) / 255.0)[..., None]
    colour = np.round(255.0 + (diffuse[..., :3].astype(np.float32) - 255.0) * weight).astype(np.uint8)
    return np.concatenate([colour, gloss[..., None]], axis=-1)


def textures(src: str | Path, folder: str | Path, *, name: str) -> dict[str, Any]:
    """Write the DDS textures of the model ``src`` into ``folder``, named from ``name``: <name>_diff.dds,
    <name>_n.dds and <name>_s.dds (with several materials: <name>_<material>_<map>.dds).

    Returns {"files": [names written], "materials": [{"material", "diffuse", "normal", "specular"}],
    "warnings": [...]}. Raises BakeError, with a message for the artist, when the model cannot be read."""
    started = time.perf_counter()
    src, folder = Path(src), Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    written: list[str] = []
    try:
        source = load_source(src)
    except AssetError as exc:
        raise BakeError(f"The 3D model {src.name} could not be read: {exc}.") from exc
    warnings = list(source.warnings)
    materials: list[dict[str, str]] = []
    for spec, material_name in zip(source.materials, _unique_names(source.materials)):
        try:
            maps = spec.canonical(None)
        except ImageError as exc:
            raise BakeError(f"The maps of material '{spec.name}' could not be read ({exc}).") from exc
        size = _size(maps)
        diffuse, alpha = _diffuse(spec, maps, size)
        files = {"diffuse": (diffuse, "DXT5" if alpha else "DXT1"), "normal": (_normal(spec, maps, size), "DXT5"),
                 "specular": (_specular(spec, maps, diffuse, size), "DXT5")}
        if maps.emissive is not None:
            warnings.append(f"The glow of material '{spec.name}' is left out: normal_spec.sps has no "
                            f"emissive texture.")
        entry = {"material": spec.name}
        for key, (image, fmt) in files.items():
            suffix = {"diffuse": "diff", "normal": "n", "specular": "s"}[key]
            file = f"{name}_{suffix}.dds" if len(source.materials) == 1 else f"{name}_{material_name}_{suffix}.dds"
            (folder / file).write_bytes(dds(image, fmt))
            written.append(file)
            entry[key] = file
        materials.append(entry)
        spec.clear_cache()
    return {"files": written, "materials": materials, "warnings": warnings,
            "stats": {"materials": len(materials), "seconds": round(time.perf_counter() - started, 2)}}


__all__ = ["dds", "textures"]
