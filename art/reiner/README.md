# Reiner Braun artwork for Skywall Rush

## Deliverable

- File: `reiner-sprites.png`
- One full-body front-facing figure; this is a single illustration, not an animation sheet.
- Generated on 2026-12-20 with built-in `image_gen__imagegen` (documented as `image_gen.imagegen`), invoked twice: initial generation and refinement.
- Exact underlying model/version: not exposed by the tool interface or response; no model selector is available. No claim of a specific model version is made.
- Returned and saved dimensions: **1024 × 1536 pixels**, PNG, RGBA.
- Final output copied byte-for-byte, with no resizing, cropping, alpha cleanup, recompression, or other modification.
- SHA-256: `4b70160b8c19a21a3f84a211cbcab86e3e4ca680d6115e3198a24fb15e498bcb`

## Alpha verification and limitations

The final image contains genuine transparency: 1,166,963 fully transparent pixels and 405,901 partially transparent pixels. Alpha ranges from 0 to 254; there are no pixels at alpha 255. The nonzero-alpha bounding box is (25, 55, 928, 1486), with right and bottom coordinates exclusive. The alpha-above-127 bounding box is (246, 113, 769, 1476).

The tool did not fully satisfy the request for an opaque character interior and strictly clean alpha outside the silhouette: faint nonzero-alpha pixels remain outside the main figure. RGB data behind transparent pixels may look like a backdrop in previews that ignore alpha. The original PNG remains unmodified. Generated derivatives conservatively remove faint outside-silhouette alpha, center the figure on a transparent canvas, and are embedded for local source/standalone use. No optional separate bust was generated; the portrait is a crop of the same illustration.

Optimized delivery: `reiner-character.webp` (384 × 609), `reiner-portrait.webp` (384 × 267). Browser artwork integration and verification are tracked separately from this retained generation report.

Best supported native resolution was requested in the prompts. The tool exposes no explicit resolution or quality controls, so its maximum supported resolution cannot be verified. This provenance record documents generation; runtime artwork checks are maintained separately in `reiner-regressions.cjs`.

## Exact initial generation prompt

```text
Use case: stylized-concept
Asset type: original transparent character artwork for the mobile game Skywall Rush.
Generate ONE full-body, front-facing Reiner Braun from Attack on Titan: recognizable young adult broad-shouldered muscular male, short blond undercut, stern determined face, tanned skin, brown scout military jacket, beige trousers, brown harness and brown boots. Neutral heroic stance with feet apart, arms naturally at his sides. Professional polished cel-shaded game illustration with crisp facial and outfit detail readable at phone scale.
Composition: exactly one complete figure centered, entirely uncropped from hair to boot soles, with generous transparent padding on all sides. Straight front view.
Background: genuine fully transparent PNG alpha background, including the space between limbs; no painted checkerboard or backdrop, no ground plane or cast shadow.
Constraints: original newly generated illustration; no background, text, logo, watermark, border, weapons, gore, extra people, duplicate figures, inset portraits, panels, or sprite-sheet grid. Use the best supported native resolution and high visual quality. Preserve a clean silhouette and detailed face.
```

Initial output: `/Users/kevinlau/.codex/generated_images/01a29479-d8ff-7c63-9556-7bb9f99bc14e/exec-d437e244-0aed-4cc9-a39c-180dc27421b0.png`

Initial output was 1024 × 1536 RGBA, alpha range 0–254. It had insufficient padding, nonzero alpha reaching the canvas boundary, and jacket emblems. It remains unmodified in the tool's output directory.

## Exact refinement prompt

```text
Refine this generated Reiner Braun artwork for Skywall Rush. Preserve the single recognizable young adult broad muscular man, short blond undercut, tanned skin, stern determined face, brown scout military jacket, beige trousers, brown harness and boots, front-facing neutral heroic stance feet apart, polished crisp cel-shaded game illustration. Show exactly ONE full-body figure. Make the figure occupy only 80 percent of the canvas height so there is generous empty transparent padding above the hair and below the boot soles and on both sides. Entire figure uncropped. Remove all backdrop, glow, floor and shadow; every pixel outside the clean character silhouette must have alpha exactly zero, including between limbs. Character interior should be opaque. Genuine transparent PNG, not a checkerboard picture. Remove emblem/logo designs from jacket patches, leaving plain fabric patches. No text, logos, watermark, border, weapons, gore, extra people or panels. Best supported native resolution; crisp face and outfit detail at phone scale.
```

The refinement call supplied the initial output path through `referenced_image_paths`.

Selected final source: `/Users/kevinlau/.codex/generated_images/01a29479-d8ff-7c63-9556-7bb9f99bc14e/exec-4a52fddd-7c42-4a6e-862f-2c454b2e3ae1.png`

## Failures and scope

Both image-generation calls returned images successfully. The installed Codex wrapper used `gpt-6-astra`; that is the wrapper selection, not a claim about the image backend, whose model/version is not exposed. An earlier wrapper invocation failed with the literal argument error `error: unexpected argument '-a' found`; the successful generation invocations are recorded separately. No credentials or purchases were used.

Generation was initially scoped to the original PNG and this report. The optimized WebP derivatives and browser integration were created afterward as part of the playable-character task.

