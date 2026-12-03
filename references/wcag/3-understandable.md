---
title: "WCAG 2.2 principle 3: Understandable"
type: reference
provenance: w3c-published
reviewed_by_conor: n/a
confidence: high
source: W3C WCAG 2.2 Recommendation (official JSON)
related: ["[[wcag-index]]", "[[wcag-pour-in-practice]]"]
---

# 3 Understandable

*Copyright © 2023 World Wide Web Consortium. Source: Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation, https://www.w3.org/TR/WCAG22/ (data from https://www.w3.org/WAI/WCAG22/wcag.json). Status: W3C Recommendation. Licensed under the W3C Document License, https://www.w3.org/copyright/document-license-2023/. Criterion text is unmodified; only HTML markup was converted to plain text, and failure-technique titles and Understanding links were added from the same data.*

Information and the operation of the user interface must be understandable.

## Guideline 3.1 Readable

Make text content readable and understandable.

### 3.1.1 Language of Page (Level A)

The default human language of each web page can be programmatically determined.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html

### 3.1.2 Language of Parts (Level AA)

The human language of each passage or phrase in the content can be programmatically determined except for proper names, technical terms, words of indeterminate language, and words or phrases that have become part of the vernacular of the immediately surrounding text.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html

### 3.1.3 Unusual Words (Level AAA)

A mechanism is available for identifying specific definitions of words or phrases used in an unusual or restricted way, including idioms and jargon.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/unusual-words.html

### 3.1.4 Abbreviations (Level AAA)

A mechanism for identifying the expanded form or meaning of abbreviations is available.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/abbreviations.html

### 3.1.5 Reading Level (Level AAA)

When text requires reading ability more advanced than the lower secondary education level after removal of proper names and titles, supplemental content, or a version that does not require reading ability more advanced than the lower secondary education level, is available.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/reading-level.html

### 3.1.6 Pronunciation (Level AAA)

A mechanism is available for identifying specific pronunciation of words where meaning of the words, in context, is ambiguous without knowing the pronunciation.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/pronunciation.html

## Guideline 3.2 Predictable

Make web pages appear and operate in predictable ways.

### 3.2.1 On Focus (Level A)

When any user interface component receives focus, it does not initiate a change of context.

Documented failures:
- F55: Failure of Success Criteria 2.1.1, 2.4.7, 2.4.13, and 3.2.1 due to using script to remove focus when focus is received

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/on-focus.html

### 3.2.2 On Input (Level A)

Changing the setting of any user interface component does not automatically cause a change of context unless the user has been advised of the behavior before using the component.

Documented failures:
- F36: Failure of Success Criterion 3.2.2 due to automatically submitting a form and presenting new content without prior warning when the last field in the form is given a value
- F37: Failure of Success Criterion 3.2.2 due to launching a new window without prior warning when the selection of a radio button, check box or select list is changed

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/on-input.html

### 3.2.3 Consistent Navigation (Level AA)

Navigational mechanisms that are repeated on multiple web pages within a set of web pages occur in the same relative order each time they are repeated, unless a change is initiated by the user.

Documented failures:
- F66: Failure of Success Criterion 3.2.3 due to presenting navigation links in a different relative order on different pages

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html

### 3.2.4 Consistent Identification (Level AA)

Components that have the same functionality within a set of web pages are identified consistently.

Documented failures:
- F31: Failure of Success Criterion 3.2.4 due to using two different labels for the same function on different web pages within a set of web pages

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/consistent-identification.html

### 3.2.5 Change on Request (Level AAA)

Changes of context are initiated only by user request or a mechanism is available to turn off such changes.

Documented failures:
- F60: Failure of Success Criterion 3.2.5 due to launching a new window when a user enters text into an input field
- F61: Failure of Success Criterion 3.2.5 due to complete change of main content through an automatic update that the user cannot disable from within the content
- F9: Failure of Success Criterion 3.2.5 due to changing the context when the user removes focus from a form element
- F22: Failure of Success Criterion 3.2.5 due to opening windows that are not requested by the user
- F52: Failure of Success Criterion 3.2.5 due to opening a new window as soon as a new page is loaded
- F40: Failure due to using meta redirect with a time limit
- F41: Failure of Success Criterion 2.2.1, 2.2.4, and 3.2.5 due to using meta refresh to reload the page

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/change-on-request.html

### 3.2.6 Consistent Help (Level A, new in 2.2)

If a web page contains any of the following help mechanisms, and those mechanisms are repeated on multiple web pages within a set of web pages, they occur in the same order relative to other page content, unless a change is initiated by the user:
- Human contact details;
- Human contact mechanism;
- Self-help option;
- A fully automated contact mechanism.

> Note:

Help mechanisms may be provided directly on the page, or may be provided via a direct link to a different page containing the information.

> Note:

For this success criterion, "the same order relative to other page content" can be thought of as how the content is ordered when the page is serialized. The visual position of a help mechanism is likely to be consistent across pages for the same page variation (e.g., CSS break-point). The user can initiate a change, such as changing the page's zoom or orientation, which may trigger a different page variation. This criterion is concerned with relative order across pages displayed in the same page variation (e.g., same zoom level and orientation).

Documented failures:
- Inconsistent Help Location

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html

## Guideline 3.3 Input Assistance

Help users avoid and correct mistakes.

### 3.3.1 Error Identification (Level A)

If an input error is automatically detected, the item that is in error is identified and the error is described to the user in text.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html

### 3.3.2 Labels or Instructions (Level A)

Labels or instructions are provided when content requires user input.

Documented failures:
- F82: Failure of Success Criterion 3.3.2 by visually formatting a set of phone number fields but not including a text label

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html

### 3.3.3 Error Suggestion (Level AA)

If an input error is automatically detected and suggestions for correction are known, then the suggestions are provided to the user, unless it would jeopardize the security or purpose of the content.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html

### 3.3.4 Error Prevention (Legal, Financial, Data) (Level AA)

For web pages that cause legal commitments or financial transactions for the user to occur, that modify or delete user-controllable data in data storage systems, or that submit user test responses, at least one of the following is true:
- **Reversible:** Submissions are reversible.
- **Checked:** Data entered by the user is checked for input errors and the user is provided an opportunity to correct them.
- **Confirmed:** A mechanism is available for reviewing, confirming, and correcting information before finalizing the submission.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html

### 3.3.5 Help (Level AAA)

Context-sensitive help is available.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/help.html

### 3.3.6 Error Prevention (All) (Level AAA)

For web pages that require the user to submit information, at least one of the following is true:
- **Reversible:** Submissions are reversible.
- **Checked:** Data entered by the user is checked for input errors and the user is provided an opportunity to correct them.
- **Confirmed:** A mechanism is available for reviewing, confirming, and correcting information before finalizing the submission.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-all.html

### 3.3.7 Redundant Entry (Level A, new in 2.2)

Information previously entered by or provided to the user that is required to be entered again in the same process is either:
- auto-populated, or
- available for the user to select.

Except when:
- re-entering the information is essential,
- the information is required to ensure the security of the content, or
- previously entered information is no longer valid.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html

### 3.3.8 Accessible Authentication (Minimum) (Level AA, new in 2.2)

A cognitive function test (such as remembering a password or solving a puzzle) is not required for any step in an authentication process unless that step provides at least one of the following:
- **Alternative:** Another authentication method that does not rely on a cognitive function test.
- **Mechanism:** A mechanism is available to assist the user in completing the cognitive function test.
- **Object Recognition:** The cognitive function test is to recognize objects.
- **Personal Content:** The cognitive function test is to identify non-text content the user provided to the website.

> Note:

"Object recognition" and "Personal content" may be represented by images, video, or audio.

> Note: Examples of mechanisms that satisfy this criterion include:
- support for password entry by password managers to reduce memory need, and
- copy and paste to reduce the cognitive burden of re-typing.

Documented failures:
- F109: Failure of Success Criterion 3.3.8 and 3.3.9 due to preventing password or code re-entry in the same format

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html

### 3.3.9 Accessible Authentication (Enhanced) (Level AAA, new in 2.2)

A cognitive function test (such as remembering a password or solving a puzzle) is not required for any step in an authentication process unless that step provides at least one of the following:
- **Alternative:** Another authentication method that does not rely on a cognitive function test.
- **Mechanism:** A mechanism is available to assist the user in completing the cognitive function test.

Documented failures:
- F109: Failure of Success Criterion 3.3.8 and 3.3.9 due to preventing password or code re-entry in the same format

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-enhanced.html
