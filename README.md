# Pantheon Chronicle (星界編年史)

Cyber Pantheon's first **Godot 4.8 (`gl_compatibility`, Single-Thread WebAssembly)** fantasy raising/shopkeeping simulation & 2.5D top-down dark dungeon RPG prototype.

## Architecture
- `godot/` — Full Godot 4.8 project (`project.godot`, `export_presets.cfg`, scenes, GDScript systems, CJK + Latin fonts, AI Apostle portraits & dungeon sprites).
- `dist/` — Pre-exported single-thread HTML5 WebAssembly build (zero COOP/COEP headers required; deploys directly to GitHub Pages).

## Local Headless Web Export
```bash
/media/zhuelly/Project/GodotProject/engine_linux/Godot_v4.8-stable_linux.x86_64 \
  --headless --path ./godot --export-release "Web" ../dist/index.html
```
