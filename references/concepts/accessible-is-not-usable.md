---
title: Accessible is not the same as usable
type: concept
provenance: ai-summary-of-public-sources
reviewed_by_conor: false
confidence: medium
source: W3C WAI "Accessibility, Usability, and Inclusion"; Das, Gergle and Piper, CSCW 2019
related: ["[[audit-vs-critique]]", "[[wcag-pour-in-practice]]", "[[design-frameworks]]"]
---

# Accessible is not the same as usable

Meeting a technical standard does not mean people can get their work done.

W3C WAI treats accessibility and usability as separate but overlapping [1]. Accessibility is about people with disabilities using a product on equal terms. Usability is about whether a product is effective, efficient and satisfying. WAI notes that usability work often overlooks people with disabilities. It recommends addressing both, with inclusion, together [1].

A research example comes from collaborative writing. Das, Gergle and Piper interviewed 20 blind or visually impaired academics and professionals who write with sighted colleagues [2]. They describe people learning an ecosystem of tools that are accessible in some places and not in others. People also adapt to complex collaborative features, and weigh the cost and benefit of asking for accessibility [2]. Earlier work they cite found that collaborative features in Google Docs and Word pose significant difficulties for screen reader users [2]. The point is not that a tool fails a checklist. The point is that daily work stays costly.

## For a review

After the standards checks in [[wcag-pour-in-practice]], ask three questions about the main task.
- Is it efficient? Compare steps and time with and without assistive technology.
- Is it equal? Does the person reach the same result, or a worse path to it?
- Is it tolerable every day, not just once?

Look hard at custom controls, unusual shortcuts and live updates that a screen reader may not announce. Label each finding as tool-verified, inferred or needs a human test. Most usability findings need a person who uses assistive tech.

## Open questions

- The three questions above are a review aid written for this skill. They are not from the sources.
- The sources used here don't show that a specific product both publishes a conformance report and fails users. Do not assert that for any named product without evidence.

## Sources

1. "Accessibility, Usability, and Inclusion." W3C WAI. https://www.w3.org/WAI/fundamentals/accessibility-usability-inclusion/
2. Das, M., Gergle, D., Piper, A. M. "It doesn't win you friends": Understanding Accessibility in Collaborative Writing for People with Vision Impairments. Proc. ACM HCI 3 (CSCW), 2019. https://doi.org/10.1145/3359293
