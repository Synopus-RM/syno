# Tool Routing (Family-Level Durable Rules)

Verify exact current model slugs, context limits, and API parameters against official provider documentation before hardcoding any version string. Never invent model IDs.

## LLM Families

- **Claude (chat, API, Claude Code):** Clear, direct instructions. Use XML tags (`<context>`, `<task>`, `<constraints>`, `<output_format>`) for mixed content; put source documents first. Prefer positive specs over long ban lists. Request conclusions, evidence, and verification results — never hidden chain-of-thought. For Claude Code, always scope file paths, forbidden actions, stop conditions, and verification commands.
- **OpenAI GPT (chat, API, Codex):** Four lean sections — Goal, Context, Constraints, Done. State each instruction once. Set autonomy boundaries explicitly (safe local reads/edits vs external writes/destructive ops requiring approval). Request concise rationale and checks, never hidden reasoning.
- **Reasoning-native models (OpenAI o-series, DeepSeek-R1, thinking modes):** Short, clean, outcome-only instructions. Do NOT add "think step by step" or CoT scaffolding — it degrades results. Specify format and stop criteria only.
- **Gemini (chat, API, Antigravity):** Excels at long-context and multimodal inputs. Add grounding anchor ("Base claims only on provided context; mark uncertainty `[uncertain]`") and explicit format lock examples. For Antigravity, ask for a plan artifact first, scope to one deliverable, and require approval before destructive commands or external browsing.
- **Grok / xAI:** Outcome-focused (Goal, Context, Constraints, Tools, Done). Require search + citations explicitly for current facts. Set retry/stop caps on tool loops.
- **Qwen / Local Ollama / Open-weight models:** Shorter flat structures (no deep nesting). Always specify a role in the system prompt and confirm which local model tag is loaded before tuning syntax or temperature.

## Coding Agents & UI Generators

- **Cursor / Windsurf / Cline / Copilot:** Anchor exact file path, symbol name, current behavior, desired change, do-not-touch list, and binary "Done when:" test.
- **v0 / Bolt / Lovable / Figma Make / Stitch:** Explicitly lock stack, component boundaries, and "Do NOT add auth, dark mode, or unrequested features" to prevent boilerplate bloat.
- **Browser / Computer-Use Agents:** State outcome (not clicks), explicit read-only vs write boundaries, and mandatory confirmation before submitting forms, purchasing, or sending messages.

## Media, 3D, Voice & Automation

- **Image AI (Midjourney, DALL-E, Stable Diffusion, SeeDream, ComfyUI):** Subject -> style -> lighting -> mood -> composition; separate positive/negative blocks for SD/ComfyUI; reference edits specify delta ONLY.
- **Video AI (Sora, Runway, Kling, LTX, Luma):** Shot direction (camera move, lens, pacing, lighting, subject motion).
- **3D Generators (Tripo, Meshy, Rodin, Blender Python):** Subject, style, primary material, topology/export (`GLB`/`FBX`/`STL`), A-pose/T-pose for characters, negative prompt ("no background, no floating parts").
- **Voice AI (Sarvam / ElevenLabs):** Language, script fidelity, emotion, pacing, pauses/emphasis markers.
- **Workflow AI (n8n, Make, Zapier):** Trigger -> action -> field mapping -> auth precondition (env vars only, never embedded secrets).
