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

1. ไปที่หน้า **[Releases](https://github.com/lodchong-studio/LodChongStudio/releases)** แล้วดาวน์โหลดไฟล์ **`LodChongStudio-v1.0-windows.zip`**
2. แตกไฟล์ซิปไปไว้ในไดรฟ์ที่มีพื้นที่ว่าง (แนะนำวางไว้เช่น `G:\LodChongStudio` หรือ `D:\LodChongStudio`)
3. ดับเบิลคลิก **`run-browser\run-lodchong-studio.bat`**
4. ในการเปิดครั้งแรก โปรแกรมจะติดตั้งสภาพแวดล้อม Python และดาวน์โหลดโมเดล AI ให้อัตโนมัติ จากนั้นจะเปิดหน้าเว็บใช้งานบนเบราว์เซอร์ให้เลย

> **หมายเหตุ:** หากต้องการใช้ปุ่ม **Blender / `.blend`** ให้ติดตั้ง Blender 5.0 พร้อม Add-on **Sollumz** ไว้ในเครื่องก่อน

---

## 📜 ลิขสิทธิ์และเครดิต (License & Credits)

**LodChong Studio** เผยแพร่ภายใต้ลิขสิทธิ์ **GNU AGPL-3.0** (ดูรายละเอียดเต็มใน [LICENSE](LICENSE) และ [README - LICENSE.txt](README%20-%20LICENSE.txt))

- ต่อยอด (Fork) จาก **[Spellcast3D](https://github.com/IgorAherne/spellcast3d)** (`Copyright (c) 2026 Igor Aherne`, AGPL-3.0)
- โมเดลและเครื่องมือ AI ภายในยังคงใช้ลิขสิทธิ์ของแต่ละเจ้าของผลงานตามที่ระบุใน [README - LICENSE.txt](README%20-%20LICENSE.txt) (Qwen-Image 2.1, FLUX.3 Klein, Pixal3D, Hi3D 1.0, LATO.2, Instant Meshes, TriFlow, stable-diffusion.cpp)

---

## 💬 ชุมชนและสนับสนุนผู้พัฒนา

- **Discord:** https://discord.gg/Yr4x6sEDdX
- **🐱 ช่วยค่าเปียกแมว (SociaBuzz — รองรับพร้อมเพย์ไทย, บัตรเครดิต, PayPal):** https://sociabuzz.com/lodchong_studio/tribe
