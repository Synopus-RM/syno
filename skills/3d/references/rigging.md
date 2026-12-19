# Rigging and character clips

## Rig

| Route (from `route.mjs`) | How |
|---|---|
| UniRig (8 GB or more) | Below. Free, MIT, local |
| Blender Rigify | Through Blender MCP: add a Rigify human meta-rig, fit it to the model, generate the rig, then parent with automatic weights. Free and slower, but it works on any machine |
| Tripo | `tripo_job.py rig <root> --spend <n> --id <id>-rig --task <Tripo model task>`. Paid, only after a costed yes |

### UniRig

Set it up once from github.com/VAST-AI-Research/UniRig (Python 3.11, CUDA PyTorch, spconv, torch_scatter/torch_cluster; follow its README). It needs at least 8 GB of GPU memory, so close other GPU apps first, including a running Hunyuan3D server. Run each step through the Governor, one at a time:

```bash
gov run --label "3d: unirig skeleton" -- 'bash launch/inference/generate_skeleton.sh --input <model.glb> --output <out>/skeleton.fbx'
gov run --label "3d: unirig skin"     -- 'bash launch/inference/generate_skin.sh --input <out>/skeleton.fbx --output <out>/skin.fbx'
gov run --label "3d: unirig merge"    -- 'bash launch/inference/merge.sh --source <out>/skin.fbx --target <model.glb> --output <out>/rigged.glb'
```

- Merge the **skin** result, not the skeleton result: a skeleton file has no skin weights.
- Check the skeleton before skinning. Missing limbs ruin the skin, so try another `--seed` instead.
- Record it with `manifest.mjs add <root> --id <id>-rigged --kind model --path <rigged.glb> --source unirig --from <id>`. It keeps the model's licence; UniRig's own code is MIT.

UniRig's authors have since released SkinTokens, a successor. Syno uses UniRig until SkinTokens is checked.

## Clips (idle, talk, wave, point)

Key them in Blender with `scripts/blender/clips.py` (through Blender MCP's `execute_blender_code`, or headless):

1. **Map the bones.** Run with `{"suggest_only": True}`. The script prints a bone map worked out from the skeleton's shape: root, spine, neck, head, jaw, and each arm's upper arm, forearm and hand. UniRig names bones by number, so check the map. Select a suggested bone in Blender and look, or render a frame for the owner. Fix any wrong entry.
2. **Key the clips.** Run with `{"map": {...}, "clips": ["idle", "talk", "wave", "point"]}`. Each clip becomes its own action on an NLA track: idle 4 s, talk 3 s, wave 2.5 s, point 2 s, all loopable.
3. **Export** with `export_web.py`, then the optimise step. The GLB carries every clip by name, and the site plays them with drei's `useAnimations`.

The poses are set by direction in the character's own space (Z up, facing -Y), so they work with T-pose or A-pose rest skeletons and any bone roll. The talk clip moves the jaw only when a jaw bone exists. Under narration, the site's `Mouth` component moves the jaw (or a mouth morph target) in time with the voice (see `voice.md`), so use the talk clip for body and head motion and leave its jaw still if a narration plays over it.

If a character needs realistic motion (walk cycles, dances), Tripo's preset clips (`tripo_job.py animate`, paid) are the step up.
