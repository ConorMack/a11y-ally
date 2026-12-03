---
title: Limits of automated testing, and accessibility overlays
type: concept
provenance: ai-summary-of-public-sources
reviewed_by_conor: false
confidence: high
source: WebAIM Million 2026, W3C WAI Easy Checks, FTC press release (2025), Overlay Fact Sheet
related: ["[[wcag-pour-in-practice]]", "[[ui-accessibility-review]]", "[[wcag-index]]"]
---

# Limits of automated testing, and accessibility overlays

Automated tools find real problems. They do not find all of them.

WebAIM's 2026 survey of one million home pages found detectable WCAG 2 failures on 95.9% of them [1]. The most common were low-contrast text (83.9%), missing image alt text (53.1%), missing form labels (51%), empty links (46.3%), empty buttons (30.6%) and missing page language (13.5%). Pages averaged 56.1 errors [1]. Each has an issue page under `references/issues/`. WebAIM states that not every failure can be detected automatically. It also says a page with no detected errors is not thereby accessible or conformant [1]. WAI makes a similar point about its own quick checks [2].

## Overlays

An overlay is a script added to a site that promises to fix accessibility automatically. In April 2025 the FTC approved a final order against accessiBe. It requires a $1 million payment. It bars claims that its automated products can make any site WCAG-compliant, unless it has evidence [3]. The FTC's complaint said its plug-in did not make all sites compliant [3].

The Overlay Fact Sheet is a statement signed by accessibility professionals, including WCAG contributors. It says overlays cannot make a site fully compliant and cannot reliably fix things like form labels or keyboard access. It also raises privacy concerns [4]. It is an advocacy document, so read it as a position.

## For a review

- Run an automated scan, then test by hand. Never write "passes" because the scan was clean.
- Say which findings came from a tool and which from a person.
- If the owner asks about an overlay, point to the FTC order and recommend fixing the underlying code and design.
- Note in the report if the site already loads an overlay.

See [[wcag-pour-in-practice]] for the hand checks.

## Open questions

- Detection rates are often quoted as a percentage of problems found. The sources above give no measured figure, so this page gives none.
- The WebAIM figure counts only automatically detectable failures, and it changes each year.

## Sources

1. "The WebAIM Million: The 2026 report on the accessibility of the top 1,000,000 home pages." WebAIM, 2026. https://webaim.org/projects/million/
2. "Easy Checks: A First Review of Web Accessibility." W3C WAI. https://www.w3.org/WAI/test-evaluate/easy-checks/
3. "FTC Approves Final Order Requiring accessiBe to pay $1 Million." U.S. Federal Trade Commission, April 22, 2025. https://www.ftc.gov/node/88115
4. "Overlay Fact Sheet." Signed by accessibility professionals. https://overlayfactsheet.com/en/
