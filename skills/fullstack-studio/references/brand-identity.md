# Stage 2A.1 — Brand Identity (optional)

Run only for an explicit new logo or rebrand request, before prototype work. Keep existing marks untouched. Skip by default, including API-only projects. This is an agent-led review, not a new blocking CLI gate. No account, network or provider required.

1. Read the approved PRD and existing DESIGN.md. Confirm exact spelling, audience, promise, constraints, smallest placement, existing rights and exclusions. Capture one short brief in `.studio/brand/brief.md`. Ask only about missing decisions.
2. Explore 8–12 one-line ideas across symbols, letters and negative space. Score distinctiveness, relevance, clarity, simplicity and legibility at small sizes. Pick three structurally different directions, not colour variations. Explain each and recommend one. Never trace or redistribute third-party logos.
3. Draw original square, black-first SVG symbols in `.studio/brand/` (a.svg, b.svg, c.svg). Use UTF-8 without declarations, SVG namespace, title, square viewBox, paths or simple shapes, one #RRGGBB ink or none. Use cutouts, not white overlays. Outline lettering only with appropriate rights. Keep full wordmark lockups separate. Do not run on untrusted uploads.
4. With KIT pointing to this skill’s scripts/logo/kit.py and working directory `.studio/brand/`:

```sh
python3 -B "$KIT" compare a.svg b.svg c.svg review-1
```

Read audit.json (advice, not certification). Inspect concepts.html locally or give it to the user, never run browser automation without permission. Check 240, 64, 32 and 16 px, spacing, optical balance and contrast. Iterate twice, each time in a fresh review directory. Without Python 3.8+, present three SVGs manually and flag the missing automated audit.

5. **Stop and ask.** Show the final comparison and short rationales. Record the user’s actual choice, revision and unresolved rights checks in brief.md. A recommendation is not approval. Recheck similarity including trademark databases (PDKI in Indonesia), image search and font licenses before commercial use; obtain permission before external uploads. A technical audit never proves ownership or clearance.
6. Only after explicit selection, substitute the actual reviewed folder, letter and agreed colour. Example:

```sh
python3 -B "$KIT" export review-3 B approved-1 --approved --color '#156B60'
```

The flag is an operator attestation, not authenticated sign-off. A changed snapshot requires a fresh comparison. Check master, brand, white, black, favicon and app-icon SVGs on contrasting backgrounds. If PNG is needed, use an approved local renderer and verify dimensions; never label SVG as PNG. Record any outstanding work.
7. For the target app, copy only approved outputs to its agreed asset folder. Update the existing DESIGN.md with paths, colour tokens, clear space, minimum size, allowed backgrounds, evidence and usage restrictions. Preserve unrelated design decisions. Follow the standard design sync and provider consent rules. Show an approved mark in the prototype; verify it at real size. Do not change the Studio plugin’s own logo.

## Provenance
Workflow adapted from [logo-design-skill](https://github.com/kaankiziltug/logo-design-skill/tree/9e92d677c1c4b971c13f492d62d81a3de7d27442). svg_audit.py and svglib.py are vendored under [MIT](../scripts/logo/LICENSE). No reference logos or catalog included; reference-distribution metrics are unavailable. kit.py is a Studio-specific local helper.
