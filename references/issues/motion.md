---
title: Motion that won't stop
type: issue
matches: ["motion", "motion-load", "motion-scroll", "anim-image", "anim-image-short"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 2.2.2 and 2.3.3; references/platforms/framer.md
related: ["[[wcag-index]]", "[[framer]]"]
---

# Motion that won't stop

Covers: animation that keeps going, and animation that ignores the "reduce motion" setting on the visitor's device.

## Who it affects
- Moving content distracts people with attention deficit disorders, cognitive and intellectual disabilities, and reading disabilities [1].
- Motion can make people with vestibular (inner ear) disorders dizzy or nauseous, or give them headaches [2].

## What it's like
The eye keeps getting pulled back to the movement, so reading the rest of the page is hard. For someone with a vestibular disorder, it can make them feel ill. They may have turned on "reduce motion" for exactly this reason.

**Show it (report idea):** frames at 1, 3 and 6 s with reduce motion on (exists in report.mjs).

## The rule
- 2.2.2 Pause, Stop, Hide, A: motion that starts on its own, runs beside other content and lasts **more than 5 seconds** needs a way to pause, stop or hide it. Motion that ends within 5 seconds isn't covered [1].
- 2.3.3 Animation from Interactions, AAA: motion triggered by interaction can be turned off. Respecting `prefers-reduced-motion` is one technique [2]. AAA, so it's a comfort choice for the owner, not a failure.

## How to fix
- **Code:** check `prefers-reduced-motion: reduce` and show a still version. For long motion, add a visible pause button.
- **Framer:** turn on `site settings → General → Accessibility → Reduced Motion`. It limits Framer's own animations to fades ([[framer]] sources 1, 7). Motion from custom code or code components needs its own check in that code.

## How to check
motion.mjs loads the page with and without reduced motion and reports what still moves (`tool-verified`). It counts real movement only: over 2 px, 1 degree of rotation, or a 0.05 opacity change in 0.8 s, so sub-pixel jitter doesn't count. If anything is still moving at about 6 s, it watches to about 10 s. Three outcomes: stopped within about 6 s (a comfort choice, 2.3.3 AAA); moved past 5 s then settled (2.2.2 relevant); still moving at 10 s. With reduced motion on it also scrolls the page in steps and lists motion that starts on scroll. Timing comes from a headless browser and can differ a lot from a real one (on one site: phone emulation moving 6.6 px at 6 s, a real browser at phone width stopped within 4 s), so how long something moves stays `needs-human-test` unless a real device confirms it. Animated images (GIF, animated PNG, animated WebP) are read from the file itself: frame count, time per loop, loop setting and size (`tool-verified`). One that loops forever or runs over 5 s is flagged under 2.2.2; reduced motion can't stop an image. The scan tries the file without resize parameters first, since image CDNs can take longer than the timeout to resize a large GIF. Hover- and click-started motion isn't checked. The report plays the saved frames as a short clip (not with reduced motion on).

## Sources
1. W3C. Understanding SC 2.2.2 Pause, Stop, Hide. https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html (fetched 2026-11-07)
2. W3C. Understanding SC 2.3.3 Animation from Interactions. https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html (fetched 2026-11-07)
