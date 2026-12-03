---
title: "WCAG 2.2 principle 1: Perceivable"
type: reference
provenance: w3c-published
reviewed_by_conor: n/a
confidence: high
source: W3C WCAG 2.2 Recommendation (official JSON)
related: ["[[wcag-index]]", "[[wcag-pour-in-practice]]"]
---

# 1 Perceivable

*Copyright © 2023 World Wide Web Consortium. Source: Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation, https://www.w3.org/TR/WCAG22/ (data from https://www.w3.org/WAI/WCAG22/wcag.json). Status: W3C Recommendation. Licensed under the W3C Document License, https://www.w3.org/copyright/document-license-2023/. Criterion text is unmodified; only HTML markup was converted to plain text, and failure-technique titles and Understanding links were added from the same data.*

Information and user interface components must be presentable to users in ways they can perceive.

## Guideline 1.1 Text Alternatives

Provide text alternatives for any non-text content so that it can be changed into other forms people need, such as large print, braille, speech, symbols or simpler language.

### 1.1.1 Non-text Content (Level A)

All non-text content that is presented to the user has a text alternative that serves the equivalent purpose, except for the situations listed below.
- **Controls, Input:** If non-text content is a control or accepts user input, then it has a name that describes its purpose. (Refer to Success Criterion 4.1.2 for additional requirements for controls and content that accepts user input.)
- **Time-Based Media:** If non-text content is time-based media, then text alternatives at least provide descriptive identification of the non-text content. (Refer to Guideline 1.2 for additional requirements for media.)
- **Test:** If non-text content is a test or exercise that would be invalid if presented in text, then text alternatives at least provide descriptive identification of the non-text content.
- **Sensory:** If non-text content is primarily intended to create a specific sensory experience, then text alternatives at least provide descriptive identification of the non-text content.
- **CAPTCHA:** If the purpose of non-text content is to confirm that content is being accessed by a person rather than a computer, then text alternatives that identify and describe the purpose of the non-text content are provided, and alternative forms of CAPTCHA using output modes for different types of sensory perception are provided to accommodate different disabilities.
- **Decoration, Formatting, Invisible:** If non-text content is pure decoration, is used only for visual formatting, or is not presented to users, then it is implemented in a way that it can be ignored by assistive technology.

Documented failures:
- F3: Failure of Success Criterion 1.1.1 due to conveying information exclusively using CSS background images
- F13: Failure of Success Criteria 1.1.1, 1.3.3, and 1.4.1 due to having a chart that conveys information by color, instructions that only refer to color, and a text alternative that does not include information that is conveyed by color differences in the image
- F20: Failure of Success Criterion 1.1.1 and 4.1.2 due to not updating text alternatives when changes to non-text content occur
- F30: Failure of Success Criterion 1.1.1 and 1.2.1 due to using text alternatives that are not alternatives (e.g., filenames or placeholder text)
- F38: Failure of Success Criterion 1.1.1 due to not marking up decorative images in HTML in a way that allows assistive technology to ignore them
- F39: Failure of Success Criterion 1.1.1 due to providing a text alternative that is not null (e.g., alt="spacer" or alt="image") for images that should be ignored by assistive technology
- F65: Failure of Success Criterion 1.1.1 due to omitting the alt attribute or text alternative on img elements, area elements, and input elements of type "image"
- F67: Failure of Success Criterion 1.1.1 and 1.2.1 due to providing long descriptions for non-text content that does not serve the same purpose or does not present the same information
- F71: Failure of Success Criterion 1.1.1 due to using text look-alikes to represent text without providing a text alternative
- F72: Failure of Success Criterion 1.1.1 due to using ASCII art without providing a text alternative

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html

## Guideline 1.2 Time-based Media

Provide alternatives for time-based media.

### 1.2.1 Audio-only and Video-only (Prerecorded) (Level A)

For prerecorded audio-only and prerecorded video-only media, the following are true, except when the audio or video is a media alternative for text and is clearly labeled as such:
- **Prerecorded Audio-only:** An alternative for time-based media is provided that presents equivalent information for prerecorded audio-only content.
- **Prerecorded Video-only:** Either an alternative for time-based media or an audio track is provided that presents equivalent information for prerecorded video-only content.

Documented failures:
- F30: Failure of Success Criterion 1.1.1 and 1.2.1 due to using text alternatives that are not alternatives (e.g., filenames or placeholder text)
- F67: Failure of Success Criterion 1.1.1 and 1.2.1 due to providing long descriptions for non-text content that does not serve the same purpose or does not present the same information

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded.html

### 1.2.2 Captions (Prerecorded) (Level A)

Captions are provided for all prerecorded audio content in synchronized media, except when the media is a media alternative for text and is clearly labeled as such.

Documented failures:
- F8: Failure of Success Criterion 1.2.2 due to captions omitting some dialogue or important sound effects
- F75: Failure of Success Criterion 1.2.2 by providing synchronized media without captions when the synchronized media presents more information than is presented on the page
- F74: Failure of Success Criterion 1.2.2 and 1.2.8 due to not labeling a synchronized media alternative to text as an alternative

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html

### 1.2.3 Audio Description or Media Alternative (Prerecorded) (Level A)

An alternative for time-based media or audio description of the prerecorded video content is provided for synchronized media, except when the media is a media alternative for text and is clearly labeled as such.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/audio-description-or-media-alternative-prerecorded.html

### 1.2.4 Captions (Live) (Level AA)

Captions are provided for all live audio content in synchronized media.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/captions-live.html

### 1.2.5 Audio Description (Prerecorded) (Level AA)

Audio description is provided for all prerecorded video content in synchronized media.

Documented failures:
- F113: Failure of Success Criterion 1.2.5 due to not using available pauses in dialogue to provide audio descriptions of important visual content

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/audio-description-prerecorded.html

### 1.2.6 Sign Language (Prerecorded) (Level AAA)

Sign language interpretation is provided for all prerecorded audio content in synchronized media.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/sign-language-prerecorded.html

### 1.2.7 Extended Audio Description (Prerecorded) (Level AAA)

Where pauses in foreground audio are insufficient to allow audio descriptions to convey the sense of the video, extended audio description is provided for all prerecorded video content in synchronized media.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/extended-audio-description-prerecorded.html

### 1.2.8 Media Alternative (Prerecorded) (Level AAA)

An alternative for time-based media is provided for all prerecorded synchronized media and for all prerecorded video-only media.

Documented failures:
- F74: Failure of Success Criterion 1.2.2 and 1.2.8 due to not labeling a synchronized media alternative to text as an alternative

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/media-alternative-prerecorded.html

### 1.2.9 Audio-only (Live) (Level AAA)

An alternative for time-based media that presents equivalent information for live audio-only content is provided.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/audio-only-live.html

## Guideline 1.3 Adaptable

Create content that can be presented in different ways (for example simpler layout) without losing information or structure.

### 1.3.1 Info and Relationships (Level A)

Information, structure, and relationships conveyed through presentation can be programmatically determined or are available in text.

Documented failures:
- F2: Failure of Success Criterion 1.3.1 due to using changes in text presentation to convey information without using the appropriate markup or text
- F33: Failure of Success Criterion 1.3.1 and 1.3.2 due to using white space characters to create multiple columns in plain text content
- F34: Failure of Success Criterion 1.3.1 and 1.3.2 due to using white space characters to format tables in plain text content
- F42: Failure of Success Criteria 1.3.1, 2.1.1, 2.1.3, or 4.1.2 when emulating links
- F43: Failure of Success Criterion 1.3.1 due to using structural markup in a way that does not represent relationships in the content
- F46: Failure of Success Criterion 1.3.1 due to using th elements, caption elements, or non-empty summary attributes in layout tables
- F48: Failure of Success Criterion 1.3.1 due to using the pre element to markup tabular information
- F90: Failure of Success Criterion 1.3.1 for incorrectly associating table headers and content via the headers and id attributes
- F91: Failure of Success Criterion 1.3.1 for not correctly marking up table headers
- F92: Failure of Success Criterion 1.3.1 due to the use of role presentation on content which conveys semantic information
- F111: Failure of Success Criteria 1.3.1, 2.5.3, and 4.1.2 due to a control with visible label text but no accessible name

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html

### 1.3.2 Meaningful Sequence (Level A)

When the sequence in which content is presented affects its meaning, a correct reading sequence can be programmatically determined.

Documented failures:
- F34: Failure of Success Criterion 1.3.1 and 1.3.2 due to using white space characters to format tables in plain text content
- F33: Failure of Success Criterion 1.3.1 and 1.3.2 due to using white space characters to create multiple columns in plain text content
- F32: Failure of Success Criterion 1.3.2 due to using white space characters to control spacing within a word
- F49: Failure of Success Criterion 1.3.2 due to using an HTML layout table that does not make sense when linearized
- F1: Failure of Success Criterion 1.3.2 due to changing the meaning of content by positioning information with CSS

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html

### 1.3.3 Sensory Characteristics (Level A)

Instructions provided for understanding and operating content do not rely solely on sensory characteristics of components such as shape, color, size, visual location, orientation, or sound.

> Note:

For requirements related to color, refer to Guideline 1.4.

Documented failures:
- F13: Failure of Success Criteria 1.1.1, 1.3.3, and 1.4.1 due to having a chart that conveys information by color, instructions that only refer to color, and a text alternative that does not include information that is conveyed by color differences in the image
- F14: Failure of Success Criterion 1.3.3 due to identifying content only by its shape or location
- F26: Failure of Success Criterion 1.3.3 due to using a graphical symbol alone to convey information

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/sensory-characteristics.html

### 1.3.4 Orientation (Level AA, new in 2.1)

Content does not restrict its view and operation to a single display orientation, such as portrait or landscape, unless a specific display orientation is essential.

> Note:

Examples where a particular display orientation may be essential are a bank check, a piano application, slides for a projector or television, or virtual reality content where content is not necessarily restricted to landscape or portrait display orientation.

Documented failures:
- F97: Failure due to locking the orientation to landscape or portrait view
- F100: Failure of Success Criterion 1.3.4 due to showing a message asking to reorient device

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/orientation.html

### 1.3.5 Identify Input Purpose (Level AA, new in 2.1)

The purpose of each input field collecting information about the user can be programmatically determined when:
- The input field serves a purpose identified in the Input Purposes for user interface components section; and
- The content is implemented using technologies with support for identifying the expected meaning for form input data.

Documented failures:
- F107: Failure of Success Criterion 1.3.5 due to incorrect autocomplete attribute values

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html

### 1.3.6 Identify Purpose (Level AAA, new in 2.1)

In content implemented using markup languages, the purpose of user interface components, icons, and regions can be programmatically determined.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/identify-purpose.html

## Guideline 1.4 Distinguishable

Make it easier for users to see and hear content including separating foreground from background.

### 1.4.1 Use of Color (Level A)

Color is not used as the only visual means of conveying information, indicating an action, prompting a response, or distinguishing a visual element.

> Note:

This success criterion addresses color perception specifically. Other forms of perception are covered in Guideline 1.3 including programmatic access to color and other visual presentation coding.

Documented failures:
- F13: Failure of Success Criteria 1.1.1, 1.3.3, and 1.4.1 due to having a chart that conveys information by color, instructions that only refer to color, and a text alternative that does not include information that is conveyed by color differences in the image
- F73: Failure of Success Criterion 1.4.1 due to creating links that are not visually evident without color vision
- F81: Failure of Success Criterion 1.4.1 due to identifying required or error fields using color differences only

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html

### 1.4.2 Audio Control (Level A)

If any audio on a web page plays automatically for more than 3 seconds, either a mechanism is available to pause or stop the audio, or a mechanism is available to control audio volume independently from the overall system volume level.

> Note:

Since any content that does not meet this success criterion can interfere with a user's ability to use the whole page, all content on the web page (whether or not it is used to meet other success criteria) must meet this success criterion. See Conformance Requirement 5: Non-Interference.

Documented failures:
- F23: Failure of 1.4.2 due to playing a sound longer than 3 seconds where there is no mechanism to turn it off
- F93: Failure of Success Criterion 1.4.2 for absence of a way to pause or stop an HTML5 media element that autoplays

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html

### 1.4.3 Contrast (Minimum) (Level AA)

The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for the following:
- **Large Text:** Large-scale text and images of large-scale text have a contrast ratio of at least 3:1;
- **Incidental:** Text or images of text that are part of an inactive user interface component, that are pure decoration, that are not visible to anyone, or that are part of a picture that contains significant other visual content, have no contrast requirement.
- **Logotypes:** Text that is part of a logo or brand name has no contrast requirement.

Documented failures:
- F24: Failure of Success Criterion 1.4.3, 1.4.6 and 1.4.8 due to specifying foreground colors without specifying background colors or vice versa
- F83: Failure of Success Criterion 1.4.3 and 1.4.6 due to using background images that do not provide sufficient contrast with foreground text (or images of text)

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html

### 1.4.4 Resize Text (Level AA)

Except for captions and images of text, text can be resized without assistive technology up to 200 percent without loss of content or functionality.

Documented failures:
- F69: Failure of Success Criterion 1.4.4 when resizing visually rendered text up to 200 percent causes the text, image or controls to be clipped, truncated or obscured
- F80: Failure of Success Criterion 1.4.4 when text-based form controls do not resize when visually rendered text is resized up to 200%
- F94: Failure of Success Criterion 1.4.4 due to incorrect use of viewport units to resize text

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html

### 1.4.5 Images of Text (Level AA)

If the technologies being used can achieve the visual presentation, text is used to convey information rather than images of text except for the following:
- **Customizable:** The image of text can be visually customized to the user's requirements;
- **Essential:** A particular presentation of text is essential to the information being conveyed.

> Note:

Logotypes (text that is part of a logo or brand name) are considered essential.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/images-of-text.html

### 1.4.6 Contrast (Enhanced) (Level AAA)

The visual presentation of text and images of text has a contrast ratio of at least 7:1, except for the following:
- **Large Text:** Large-scale text and images of large-scale text have a contrast ratio of at least 4.5:1;
- **Incidental:** Text or images of text that are part of an inactive user interface component, that are pure decoration, that are not visible to anyone, or that are part of a picture that contains significant other visual content, have no contrast requirement.
- **Logotypes:** Text that is part of a logo or brand name has no contrast requirement.

Documented failures:
- F24: Failure of Success Criterion 1.4.3, 1.4.6 and 1.4.8 due to specifying foreground colors without specifying background colors or vice versa
- F83: Failure of Success Criterion 1.4.3 and 1.4.6 due to using background images that do not provide sufficient contrast with foreground text (or images of text)

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html

### 1.4.7 Low or No Background Audio (Level AAA)

For prerecorded audio-only content that (1) contains primarily speech in the foreground, (2) is not an audio CAPTCHA or audio logo, and (3) is not vocalization intended to be primarily musical expression such as singing or rapping, at least one of the following is true:
- **No Background:** The audio does not contain background sounds.
- **Turn Off:** The background sounds can be turned off.
- **20 dB:** The background sounds are at least 20 decibels lower than the foreground speech content, with the exception of occasional sounds that last for only one or two seconds.

> Note:

Per the definition of "decibel," background sound that meets this requirement will be approximately four times quieter than the foreground speech content.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/low-or-no-background-audio.html

### 1.4.8 Visual Presentation (Level AAA)

For the visual presentation of blocks of text, a mechanism is available to achieve the following:
- Foreground and background colors can be selected by the user.
- Width is no more than 80 characters or glyphs (40 if CJK).
- Text is not justified (aligned to both the left and the right margins).
- Line spacing (leading) is at least space-and-a-half within paragraphs, and paragraph spacing is at least 1.5 times larger than the line spacing.
- Text can be resized without assistive technology up to 200 percent in a way that does not require the user to scroll horizontally to read a line of text on a full-screen window.

> Note:

Content is not required to use these values. The requirement is that a mechanism is available for users to change these presentation aspects. The mechanism can be provided by the browser or other user agent. Content is not required to provide the mechanism.

> Note:

Writing systems for some languages use different presentation aspects to improve readability and legibility. If a presentation aspect in this success criterion is not used in a writing system, content in that writing system does not need to use that presentation setting and can conform without it. Authors are encouraged to follow guidance for improving readability and legibility of text in their writing system.

Documented failures:
- F24: Failure of Success Criterion 1.4.3, 1.4.6 and 1.4.8 due to specifying foreground colors without specifying background colors or vice versa
- F88: Failure of Success Criterion 1.4.8 due to using text that is justified (aligned to both the left and the right margins)

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html

### 1.4.9 Images of Text (No Exception) (Level AAA)

Images of text are only used for pure decoration or where a particular presentation of text is essential to the information being conveyed.

> Note:

Logotypes (text that is part of a logo or brand name) are considered essential.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/images-of-text-no-exception.html

### 1.4.10 Reflow (Level AA, new in 2.1)

Content can be presented without loss of information or functionality, and without requiring scrolling in two dimensions for:
- Vertical scrolling content at a width equivalent to 320 CSS pixels;
- Horizontal scrolling content at a height equivalent to 256 CSS pixels.

Except for parts of the content which require two-dimensional layout for usage or meaning.

> Note:

320 CSS pixels is equivalent to a starting viewport width of 1280 CSS pixels wide at 400% zoom. For web content which is designed to scroll horizontally (e.g., with vertical text), 256 CSS pixels is equivalent to a starting viewport height of 1024 CSS pixels at 400% zoom.

> Note:

Examples of content which requires two-dimensional layout are images required for understanding (such as maps and diagrams), video, games, presentations, data tables (not individual cells), and interfaces where it is necessary to keep toolbars in view while manipulating content. It is acceptable to provide two-dimensional scrolling for such parts of the content.

Documented failures:
- F102: Failure of Success Criterion 1.4.10 due to content disappearing and not being available when content has reflowed

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html

### 1.4.11 Non-text Contrast (Level AA, new in 2.1)

The visual presentation of the following have a contrast ratio of at least 3:1 against adjacent color(s):
- **User Interface Components:** Visual information required to identify user interface components and states, except for inactive components or where the appearance of the component is determined by the user agent and not modified by the author;
- **Graphical Objects:** Parts of graphics required to understand the content, except when a particular presentation of graphics is essential to the information being conveyed.

Documented failures:
- F78: Failure of Success Criterion 1.4.11, 2.4.7 and 2.4.13 due to styling element outlines and borders in a way that removes or renders non-visible the visual focus indicator

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html

### 1.4.12 Text Spacing (Level AA, new in 2.1)

In content implemented using markup languages that support the following text style properties, no loss of content or functionality occurs by setting all of the following and by changing no other style property:
- Line height (line spacing) to at least 1.5 times the font size;
- Spacing following paragraphs to at least 2 times the font size;
- Letter spacing (tracking) to at least 0.12 times the font size;
- Word spacing to at least 0.16 times the font size.

Exception: Human languages and scripts that do not make use of one or more of these text style properties in written text can conform using only the properties that exist for that combination of language and script.

> Note:

Content is not required to use these text spacing values. The requirement is to ensure that when a user overrides the authored text spacing, content or functionality is not lost.

> Note:

Writing systems for some languages use different text spacing settings, such as paragraph start indent. Authors are encouraged to follow locally available guidance for improving readability and legibility of text in their writing system.

Documented failures:
- F104: Failure of Success Criterion 1.4.12 due to clipped or overlapped content when text spacing is adjusted

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html

### 1.4.13 Content on Hover or Focus (Level AA, new in 2.1)

Where receiving and then removing pointer hover or keyboard focus triggers additional content to become visible and then hidden, the following are true:
- **Dismissible:** A mechanism is available to dismiss the additional content without moving pointer hover or keyboard focus, unless the additional content communicates an input error or does not obscure or replace other content;
- **Hoverable:** If pointer hover can trigger the additional content, then the pointer can be moved over the additional content without the additional content disappearing;
- **Persistent:** The additional content remains visible until the hover or focus trigger is removed, the user dismisses it, or its information is no longer valid.

Exception: The visual presentation of the additional content is controlled by the user agent and is not modified by the author.

> Note:

Examples of additional content controlled by the user agent include browser tooltips created through use of the HTML title attribute [HTML].

> Note:

Custom tooltips, sub-menus, and other nonmodal popups that display on hover and focus are examples of additional content covered by this criterion.

> Note:

This criterion applies to content that appears in addition to the triggering component itself. Since hidden components that are made visible on keyboard focus (such as links used to skip to another part of a page) do not present additional content they are not covered by this criterion.

Documented failures:
- F95: Failure of Success Criterion 1.4.13 due to content shown on hover not being hoverable
- F114: Failure of Success Criterion 1.4.13 Content on hover or focus when content cannot be dismissed without moving the pointer or the keyboard focus
- Failure to meet by content on hover or focus not remaining visible until dismissed or invalid (Potential future technique)

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html
