<p align="center">
  <img src="code/lc/static/img/logo.png" width="96" height="96" alt="LodChong Studio Logo">
</p>

<h1 align="center">LodChong Studio</h1>

<p align="center">
  <b>ฟรี 100% · Open-Source AI 3D Prop Creation Studio สำหรับเกม & FiveM (GTA V)</b><br>
  สร้างภาพ → ปั้น 3D → ขัดรายละเอียด → ทำสี Omni-Texture → Retopo Low-Poly → Bake PBR → ส่งเข้า Blender + Sollumz (DDS ครบ 3 ช่อง)
</p>

<p align="center">
  <a href="https://github.com/lodchong-studio/LodChongStudio/releases"><b>⬇️ ดาวน์โหลดเวอร์ชันพร้อมใช้ (Windows)</b></a> ·
  <a href="https://discord.gg/Yr4x6sEDdX"><b>💬 Discord</b></a> ·
  <a href="https://sociabuzz.com/lodchong_studio/tribe"><b>🐱 ช่วยค่าเปียกแมว (Support)</b></a>
</p>

---

## ✨ ฟีเจอร์เด่นของ LodChong Studio

- **ครบจบในโปรแกรมเดียว (รันบนเครื่องตัวเอง ไม่เสียค่า Subscription):**
  - **Images:** สร้างภาพจากข้อความด้วย Qwen-Image 2.1 / FLUX.3 Klein (หรือ Forge Neo)
  - **✨ AI Prompt (Gemini):** พิมพ์ภาษาไทยพูดง่าย ๆ แล้วแปลงเป็น English 3D-Asset Prompt อัตโนมัติ (ใส่ Gemini API Key ฟรีของตัวเองใน Settings)
  - **3D & 3D-Refine:** สร้างโมเดล 3D ด้วย Pixal3D และขัดรายละเอียดเพิ่มด้วย Hi3D 1.0
  - **Omni-Texture:** เพนต์เท็กซ์เจอร์หลายมุมมองอัตโนมัติ
  - **Retopo & Projection:** ลดจำนวนโพลีกอนด้วย LATO.2 / Instant Meshes / TriFlow และ Bake PBR Maps ลง Low-Poly
  - **All Pivots:** จัดตำแหน่ง-วางบนพื้น + ปุ่มตัวเลขเปลี่ยนมุมกล้องแบบ Blender (`1` Front, `3` Right, `7` Top, `9` Opposite, `Ctrl+1/3/7` ด้านตรงข้าม)
  - **Export & Blender/Sollumz (FiveM / GTA V):**
    - เลือกฟอร์แมตได้อิสระ: `.glb`, `.fbx`, `.obj`, `.blend`
    - ปุ่ม **Blender / `.blend`** สร้างไฟล์ DDS ครบ 3 ช่อง (`_diff.dds` DXT1, `_n.dds` DXT5 DirectX Normal, `_s.dds` DXT5 Spec/Gloss) พร้อมเปิด **Blender 5.0 + Sollumz (`normal_spec.sps`)** ใส่รูปครบทั้ง 3 ช่องทันที

---

## 🚀 วิธีติดตั้งและใช้งาน (Windows + การ์ดจอ NVIDIA)

1. ไปที่หน้า **[Releases](https://github.com/lodchong-studio/LodChongStudio/releases)** แล้วดาวน์โหลดไฟล์ซิปเวอร์ชันล่าสุด (เช่น **`LodChongStudio-v1.1.0-windows.zip`**)
2. แตกไฟล์ซิปไปไว้ในไดรฟ์ที่มีพื้นที่ว่างอย่างน้อย **110–120 GB** (แนะนำวางไว้เช่น `G:\LodChongStudio` หรือ `D:\LodChongStudio`)
3. ดับเบิลคลิก **`run-browser\run-lodchong-studio.bat`**
4. ในการเปิดครั้งแรก โปรแกรมจะติดตั้งสภาพแวดล้อม Python และดาวน์โหลดโมเดล AI ให้อัตโนมัติ จากนั้นจะเปิดหน้าเว็บใช้งานบนเบราว์เซอร์ให้เลย (ตั้งแต่ครั้งที่ 2 เป็นต้นไปจะเปิดแบบซ่อนหน้าต่าง CMD สีดำอัตโนมัติ และปิดแอปได้จากปุ่ม **`⏻ ปิดแอป`** มุมขวาบน)

> **หมายเหตุ:** หากต้องการใช้ปุ่ม **Blender / `.blend`** ให้ติดตั้ง Blender 5.0 พร้อม Add-on **Sollumz** ไว้ในเครื่องก่อน

---

## 📝 ประวัติการอัปเดตและแก้ไข (Changelog)

### v1.1.0 (ล่าสุด)
- **✏️ โหมดแก้ไขโมเดล 3D ในโปรแกรม (`EDIT` Mode):**
  - เพิ่มปุ่ม **`✏️ EDIT`** ในหน้า `3D` กางแถบเครื่องมือภาษาไทยแนวตั้งด้านซ้ายครบชุด (`หมุนกล้อง`, `ขยับ (Grab)`, `ลบ (Erase)`, `ปิดรู (Patch)`, `เกลี่ย (Smooth)`, `คม (Sharpen)`, `แสง (Light)`, `ลบเศษลอย`, `คืนทรงเดิม`)
  - รองรับ `Ctrl+Z` / `Ctrl+Y`, คืนทรงเดิม (`Reset shape`) และบันทึกกลับลง `mesh.glb` อัตโนมัติเพื่อส่งต่อไปยัง `Omni-Texture` และ `Retopo`
- **👀 ดูพรอบอื่นได้อิสระระหว่างที่ AI กำลังสร้าง + ตัวกัน VRAM เต็ม:**
  - ปลดล็อกให้คลิกหมุนดูพรอบอื่นและสลับแท็บไปมาได้ขณะรอประมวลผล (`3D`, `3D-Refine`, `Omni-Texture`, `Retopo`, `Projection`) พร้อมล็อกให้กดสร้างได้ทีละ 1 งานเพื่อป้องกัน VRAM เต็ม
- **✨ `Hard-surface smooth` (`Off / Light / Medium / Strong`) ในหน้า Retopo (TriFlow):**
  - ใช้ MeshLib `meshDenoiseViaNormals` (Edge-Preserving Bilateral Normal Denoising) ช่วยรีดผิวระนาบที่ควรจะเรียบ (หีบ กล่อง ตู้ อาคาร) ให้ตึงเรียบพร้อมรักษาสันมุมคม
- **📉 `Auto-LOD (LOD1–LOD3)` ในหน้า Export สำหรับ FiveM:**
  - เพิ่มตัวเลือก **`Auto-LOD (LOD1–3)`** ในหน้า Export เพื่อสร้าง `_LOD1 (50%)`, `_LOD2 (25%)`, `_LOD3 (12.5%)` ที่แชร์ Sollumz `normal_spec.sps` และเท็กซ์เจอร์ DDS ชุดเดียวกันไว้ในไฟล์ `.blend` อัตโนมัติ (ซ่อน LOD1–3 ใน viewport ให้เรียบร้อย)
- **🔍 Pre-Export QA Badge & Post-Export Mesh QA:**
  - แสดงแถบตรวจสุขภาพโมเดลก่อน Export (จำนวน verts, สถานะ Watertight/ขอบเปิด, สถานะ Bake/DDS/LOD) และสแกนหา Z-fighting, Normal กลับด้าน, ขอบเปิด, Non-manifold และเศษเมชลอยตอนสร้าง `.blend` (ดัดแปลงบางส่วนจาก [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) ภายใต้ MIT License)

### v1.0.2
- **ลดปัญหาโมเดลเป็นรูตั้งแต่ต้นทาง + อุดรูอัตโนมัติในหน้า Retopo:**
  - ปรับปรุงระบบ **`✨ AI Prompt`** ให้สร้างพรอมต์วัตถุ 3D แบบปิดทึบสมบูรณ์ ไม่มีฐานขาด/ขอบตัด และรองรับการสร้างภาพ 4 มุมมอง (`4 views`)
  - เพิ่มชิปพรอมต์ **`Solid 3D`** ในหน้า `Images` เพื่อช่วยสร้างภาพวัตถุปิดทึบได้ในคลิกเดียว
  - เพิ่มสวิตช์ **`Fill holes (Watertight)`** (เปิดเป็นค่าเริ่มต้น) ในหน้า **`Retopo` (TriFlow)** ใช้อุดรูขอบเปิดอัตโนมัติทั้งก่อนและหลัง Retopo เพื่อให้โมเดลที่ Bake และ Export ออกมาตันสนิทไม่มีรู
- **แก้ปัญหานำเข้าโมเดล FBX/OBJ แล้วเท็กซ์เจอร์ไม่ตามมา:**
  - เพิ่มระบบสแกนและจับคู่ไฟล์เท็กซ์เจอร์ PBR ที่อัปโหลดมาพร้อมกัน (`albedo`, `normal`, `roughness`, `metallic`, `AO` ฯลฯ) ให้อัตโนมัติ แม้ไฟล์ `.fbx`/`.obj` ต้นฉบับจะไม่ได้ฝังลิงก์เท็กซ์เจอร์ไว้ข้างใน
- **ซ่อนจอ CMD สีดำ + เปิดซ้อนแล้วรีสตาร์ตอัตโนมัติ + ปุ่มปิดแอป:**
  - เปิดแอปผ่าน `run-lodchong-studio.bat` แบบซ่อนหน้าต่างดำสนิท (แสดงเฉพาะครั้งแรกตอนติดตั้ง)
  - หากเผลอเปิดซ้อน ระบบจะปิดตัวเก่าอย่างนุ่มนวลและรันตัวใหม่ให้อัตโนมัติ (`--replace`)
  - เพิ่มปุ่ม **`⏻ ปิดแอป`** มุมขวาบนสำหรับปิดเซิร์ฟเวอร์และเบราว์เซอร์ได้ทันที
- **แสดงชื่อการ์ดจอและ VRAM ที่เหลือแบบเรียลไทม์บนแถบหัวเว็บ:**
  - เพิ่มแถบแสดงรุ่นการ์ดจอ + `VRAM เหลือ X / Y GB` พร้อมสีสถานะบนแถบด้านบน (คลิกเพื่อเปิดหน้า Debugging ได้ทันที)
- **ปลดล็อกข้ามจากหน้า Retopo ไป Projection / Export ได้ทีละชิ้น:**
  - ไม่ต้องรอ Retopo ครบทุกพรอบในโปรเจกต์ก่อน สามารถทำและ Export ทีละชิ้นได้เลย
- **แก้ปัญหาปุ่ม `✨ AI Prompt` ค้าง (`กำลังแปลง…`):**
  - เพิ่ม timeout ฝั่งเบราว์เซอร์ (18 วินาที) และเซิร์ฟเวอร์ (15 วินาที) พร้อมข้อความแจ้งเตือนชัดเจนหากเชื่อมต่อไม่สำเร็จ

### v1.0.1
- แก้บั๊กโฟลเดอร์ `code\triflow\checkpoints` หายในการติดตั้งใหม่ครั้งแรก
- เพิ่มแอนิเมชันจุดแสง **`LC`** บนหน้าจอระหว่างประมวลผล

### v1.0.0
- เปิดตัว **LodChong Studio** (Fork จาก Spellcast3D 1.1.2 ภายใต้ GNU AGPL-3.0)
- เพิ่มตัวเลือกฟอร์แมตหน้า Export (`.glb`, `.fbx`, `.obj`, `.blend`) พร้อมระบบส่งออก **Blender + Sollumz (`normal_spec.sps` + DDS ครบ 3 ช่อง)**
- เพิ่มผู้ช่วยแปลงพรอมต์ภาษาไทย **`✨ AI Prompt` (Gemini)** และคีย์ลัดมุมกล้องแบบ Blender (`1 / 3 / 7 / 9`, `Ctrl+1/3/7`)

---

## 📜 ลิขสิทธิ์และเครดิต (License & Credits)

**LodChong Studio** เผยแพร่ภายใต้ลิขสิทธิ์ **GNU AGPL-3.0** (ดูรายละเอียดเต็มใน [LICENSE](LICENSE) และ [README - LICENSE.txt](README%20-%20LICENSE.txt))

- ต่อยอด (Fork) จาก **[Spellcast3D](https://github.com/IgorAherne/spellcast3d)** (`Copyright (c) 2026 Igor Aherne`, AGPL-3.0)
- โมเดลและเครื่องมือ AI ภายในยังคงใช้ลิขสิทธิ์ของแต่ละเจ้าของผลงานตามที่ระบุใน [README - LICENSE.txt](README%20-%20LICENSE.txt) (Qwen-Image 2.1, FLUX.3 Klein, Pixal3D, Hi3D 1.0, LATO.2, Instant Meshes, TriFlow, stable-diffusion.cpp)

---

## 💬 ชุมชนและสนับสนุนผู้พัฒนา

- **Discord:** https://discord.gg/Yr4x6sEDdX
- **🐱 ช่วยค่าเปียกแมว (SociaBuzz — รองรับพร้อมเพย์ไทย, บัตรเครดิต, PayPal):** https://sociabuzz.com/lodchong_studio/tribe
