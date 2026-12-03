---
title: Missing image alt text
type: issue
matches: ["axe:image-alt", "axe:role-img-alt", "axe:input-image-alt", "axe:svg-img-alt", "alt-quality", "alt-duplicate", "alt-large-decorative"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 1.1.1; WebAIM Million 2026; references/platforms/framer.md
related: ["[[wcag-index]]", "[[framer]]"]
---

# Missing image alt text

**How common.** 53.1% of the top one million home pages in 2026 [2].

## Who it affects
Blind and low-vision people using screen readers. Deaf-blind people, who can read alt text in braille. Some people who struggle to understand photos or charts [1]. Text alternatives can be spoken, shown, or turned into braille [1].

## What it's like
The image is skipped, or the screen reader may read the file name instead, such as "IMG_4021.jpg". Exact speech varies by screen reader and browser. If the image is a link with no text, the link has no name too (see [[unnamed-links-and-buttons]]).

**Hear it (report idea):** play the image as announced now, then with the suggested alt text. Label it `tool-simulated`.

## The rule
1.1.1 Non-text Content, A. Meaningful images need a text alternative that serves the same purpose. Pure decoration should be marked so assistive tech ignores it. In HTML that is usually `alt=""` [1].

## How to fix
- **Code:** add `alt` that says what the image is for, not how it looks. Use `alt=""` for decoration.
- **Framer:** on the canvas, select the image and type the alt text from `Styles → Fill`. For CMS images, use `Choose Image` ([[framer]] source 2). No documented way was found to mark an image decorative.
- Alt text is the owner's writing. An agent can draft it, but the owner approves it.

## How to check
axe `image-alt`, `role-img-alt`, `input-image-alt` and `svg-img-alt` are `tool-verified` for missing alt. scan.mjs also lists every image (`images` in the JSON) with its alt, nearby caption and a crop (first 20), and flags alt that looks like a file name, starts with "image of", repeats its caption, runs over 150 characters, or is shared by different images: all `inferred`. It also asks for a `needs-human-test` review when an `<img alt="">` is at least 200 × 200 CSS pixels: a large decorative image may be fine, and size does not prove the image has meaning. This check includes full-width images; their purpose still depends on context. Smaller images can carry meaning too, so this is a prompt to review, not a complete check. Whether an image is decorative, and whether the alt is *good*, is a person's call. The reviewer looks at each available crop and can write draft alt in notes.json `proposals` (by selector, `#id` or crop file name); on alt-text cards with a draft, the report's "Hear it" plays it as a preview.

## Sources
1. W3C. Understanding SC 1.1.1 Non-text Content. https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html (fetched 2026-11-07)
2. WebAIM. The WebAIM Million, 2026. https://webaim.org/projects/million/ (fetched 2026-11-07)
