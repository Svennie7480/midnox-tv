# Original art for Tiny City 0.4

The painted sprite sets were generated specifically for MIDNOX Tiny City with
OpenAI image generation. No existing game artwork was copied. Each sprite was
isolated, cropped with transparency and converted to WebP for the game.
The ground texture was generated procedurally.

Art direction: storybook gouache, muted moss and sage green, earthy wood and
stone, warm natural daylight, consistent isometric three-quarter viewpoint,
soft shadows and readable silhouettes. Detailed brushwork, no neon colors,
no typography or backgrounds in the object sprites.

Sheets commissioned:
- Early landscape and structures: oak, pine, birch, stone, wildflowers, fruit
  trees, berries, wheat, hut, campfire, garden and wooden bridge.
- Later era architecture: home, market, workshop, well, school, castle,
  factory, laboratory, office, future dome and path.
- Friendly characters and animals: cat, dog, monkey, bird, bee, sheep, horse,
  elephant, chicken, cow and two human outfits.

Runtime files: `art/*.webp`. The source project is compatible with Godot 4.7.2.

## 0.5 Family expansion

Built-in OpenAI image generation, with a montage of the existing character and hut
sprites as style reference. Prompt: transparent 3x2 isolated sprite atlas;
stone-age woman in hide clothing, later-era man in linen, mossy natural cave
with straw bedding; two fully dressed children in period clothing; warm heart
cluster. Matching original gouache, gentle earth tones, readable silhouettes,
three-quarter isometric perspective, no backgrounds/text. Six separated assets,
cropped and optimized to transparent WebP: `art/human_woman_early.webp`,
`art/human_man_late.webp`, `art/hoehle.webp`, `art/child_early.webp`,
`art/child_late.webp`, `art/heart.webp`.

## 0.6 Living world

The two new romantic couple sprites in `art/couple_early.webp` and
`art/couple_late.webp` were made with built-in OpenAI image generation, using
the original Tiny City character art as the style/proportion reference.
Prompt: two separate full-body adult couples in stone-age hides / later-era
linen, fully clothed, standing and embracing with a gentle cheek kiss, matching
soft gouache brushwork, three-quarter view, transparent background, no text or
scenery. Alpha-preserving crops optimized as WebP. Fences are native isometric
wooden rail drawings; motion is procedural interpolation with step bounce,
body tilt and facing. The four original non-verbal village voices in
`audio/chatter_*.wav` are synthesized by `tools/make_chatter.py`.

## 0.7 Grounded animation
Three original reference-guided illustrated sheets commissioned with built-in
OpenAI image generation: six fully dressed human variants, six quadrupeds,
two small walking animals and two winged creatures, two opposing action poses
each, matching the earlier gentle painted sprites. The atlas is prepared
by tools/pack_walks.py, which isolates the figures, packs 32 poses in
art/walk_atlas.webp, and records alpha-based bounds and contact pivots for
every illustration in art/sprites.json. Ground creatures alternate action
and standing poses, without translation-based bouncing. Wings alternate
up/down; only flying animals have deliberate altitude.
Original non-verbal synthetic voices expanded to 16 in tools/make_chatter.py.
