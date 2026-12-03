---
title: Accessibility audit vs accessibility critique
type: concept
provenance: ai-summary-of-public-sources
reviewed_by_conor: false
confidence: medium
source: W3C WCAG-EM; W3C WAI evaluation tools guidance; WCAG 2.2; W3C WAI accessibility, usability and inclusion; Jackson, Haagaard and Williams
related: ["[[accessible-is-not-usable]]", "[[wcag-pour-in-practice]]", "[[positive-exposure-pre-visit]]"]
---

# Audit vs critique

Two jobs. An audit checks conformance. A critique asks who the design leaves out. "Critique" in this sense is a working label used in this skill. The public sources describe the parts, not a named method.

**Audit.** WCAG-EM is W3C's method for judging how well a product meets WCAG. You set scope and target level, sample key views, evaluate the sample and report [1]. It adds no new requirements [1]. It suits existing products and does not replace building accessibility in from the start [1]. It calls for expertise and recommends involving disabled users [1].

**Limits of an audit.**
- Automated tools cannot check everything. They can give false results. They assist a person and do not decide [2].
- Tool results should not outweigh how disabled people experience the site [2].
- Even content at the highest WCAG level will not work for everyone, especially for cognitive, language and learning needs [3].
- Accessibility and usability overlap but differ. Usability work often overlooks disabled people [4].

**Critique.** It asks what the design assumes and who pays for it. Jackson and colleagues show one form: products praised by designers while disabled people object. They urge treating disabled people as experts [5].

## For a review

1. Audit first. Run the checks in [[wcag-pour-in-practice]]. Criterion text is in `references/wcag/` and [[wcag-index]].
2. Pick one real task. Walk it with keyboard and screen reader.
3. Ask critique questions: what does this assume about vision, memory, attention, dexterity, time and confidence? Who would stop?
4. Label what you could not test. Do not claim conformance from a sample.

## Open questions

- Sources do not define "critique" as a formal method.
- WCAG versions change. Check which one a target cites [3].

## Sources

1. W3C WAI. "Website Accessibility Conformance Evaluation Methodology (WCAG-EM) Overview." https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/
2. W3C WAI. "Selecting Web Accessibility Evaluation Tools." https://www.w3.org/WAI/test-evaluate/tools/selecting/
3. W3C. "Web Content Accessibility Guidelines 2.2," Introduction. https://www.w3.org/TR/WCAG22/
4. W3C WAI. "Accessibility, Usability, and Inclusion." https://www.w3.org/WAI/fundamentals/accessibility-usability-inclusion/
5. Jackson, Haagaard, Williams. "Disability Dongle." Platypus, 2022 (date from URL). https://blog.castac.org/2022/04/disability-dongle/
