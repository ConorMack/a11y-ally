---
title: "WCAG 2.2 principle 2: Operable"
type: reference
provenance: w3c-published
reviewed_by_conor: n/a
confidence: high
source: W3C WCAG 2.2 Recommendation (official JSON)
related: ["[[wcag-index]]", "[[wcag-pour-in-practice]]"]
---

# 2 Operable

*Copyright © 2023 World Wide Web Consortium. Source: Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation, https://www.w3.org/TR/WCAG22/ (data from https://www.w3.org/WAI/WCAG22/wcag.json). Status: W3C Recommendation. Licensed under the W3C Document License, https://www.w3.org/copyright/document-license-2023/. Criterion text is unmodified; only HTML markup was converted to plain text, and failure-technique titles and Understanding links were added from the same data.*

User interface components and navigation must be operable.

## Guideline 2.1 Keyboard Accessible

Make all functionality available from a keyboard.

### 2.1.1 Keyboard (Level A)

All functionality of the content is operable through a keyboard interface without requiring specific timings for individual keystrokes, except where the underlying function requires input that depends on the path of the user's movement and not just the endpoints.

> Note:

This exception relates to the underlying function, not the input technique. For example, if using handwriting to enter text, the input technique (handwriting) requires path-dependent input but the underlying function (text input) does not.

> Note:

This does not forbid and should not discourage providing mouse input or other input methods in addition to keyboard operation.

Documented failures:
- F54: Failure of Success Criterion 2.1.1 due to using only pointing-device-specific event handlers (including gesture) for a function
- F55: Failure of Success Criteria 2.1.1, 2.4.7, 2.4.13, and 3.2.1 due to using script to remove focus when focus is received
- F42: Failure of Success Criteria 1.3.1, 2.1.1, 2.1.3, or 4.1.2 when emulating links

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html

### 2.1.2 No Keyboard Trap (Level A)

If keyboard focus can be moved to a component of the page using a keyboard interface, then focus can be moved away from that component using only a keyboard interface, and, if it requires more than unmodified arrow or tab keys or other standard exit methods, the user is advised of the method for moving focus away.

> Note:

Since any content that does not meet this success criterion can interfere with a user's ability to use the whole page, all content on the web page (whether it is used to meet other success criteria or not) must meet this success criterion. See Conformance Requirement 5: Non-Interference.

Documented failures:
- F10: Failure of Success Criterion 2.1.2 and Conformance Requirement 5 due to combining multiple content formats in a way that traps users inside one format type

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html

### 2.1.3 Keyboard (No Exception) (Level AAA)

All functionality of the content is operable through a keyboard interface without requiring specific timings for individual keystrokes.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/keyboard-no-exception.html

### 2.1.4 Character Key Shortcuts (Level A, new in 2.1)

If a keyboard shortcut is implemented in content using only letter (including upper- and lower-case letters), punctuation, number, or symbol characters, then at least one of the following is true:
- **Turn off:** A mechanism is available to turn the shortcut off;
- **Remap:** A mechanism is available to remap the shortcut to include one or more non-printable keyboard keys (e.g., Ctrl, Alt);
- **Active only on focus:** The keyboard shortcut for a user interface component is only active when that component has focus.

Documented failures:
- F99: Failure of Success Criterion 2.1.4 due to implementing character key shortcuts that cannot be turned off or remapped

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html

## Guideline 2.2 Enough Time

Provide users enough time to read and use content.

### 2.2.1 Timing Adjustable (Level A)

For each time limit that is set by the content, at least one of the following is true:
- **Turn off:** The user is allowed to turn off the time limit before encountering it; or
- **Adjust:** The user is allowed to adjust the time limit before encountering it over a wide range that is at least ten times the length of the default setting; or
- **Extend:** The user is warned before time expires and given at least 20 seconds to extend the time limit with a simple action (for example, "press the space bar"), and the user is allowed to extend the time limit at least ten times; or
- **Real-time Exception:** The time limit is a required part of a real-time event (for example, an auction), and no alternative to the time limit is possible; or
- **Essential Exception:** The time limit is essential and extending it would invalidate the activity; or
- **20 Hour Exception:** The time limit is longer than 20 hours.

> Note:

This success criterion helps ensure that users can complete tasks without unexpected changes in content or context that are a result of a time limit. This success criterion should be considered in conjunction with Success Criterion 3.2.1, which puts limits on changes of content or context as a result of user action.

Documented failures:
- F40: Failure due to using meta redirect with a time limit
- F41: Failure of Success Criterion 2.2.1, 2.2.4, and 3.2.5 due to using meta refresh to reload the page
- F58: Failure of Success Criterion 2.2.1 due to using server-side techniques to automatically redirect pages after a time-out

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html

### 2.2.2 Pause, Stop, Hide (Level A)

For moving, blinking, scrolling, or auto-updating information, all of the following are true:
- **Moving, blinking, scrolling:** For any moving, blinking or scrolling information that (1) starts automatically, (2) lasts more than five seconds, and (3) is presented in parallel with other content, there is a mechanism for the user to pause, stop, or hide it unless the movement, blinking, or scrolling is part of an activity where it is essential; and
- **Auto-updating:** For any auto-updating information that (1) starts automatically and (2) is presented in parallel with other content, there is a mechanism for the user to pause, stop, or hide it or to control the frequency of the update unless the auto-updating is part of an activity where it is essential.

> Note:

For requirements related to flickering or flashing content, refer to Guideline 2.3.

> Note:

Since any content that does not meet this success criterion can interfere with a user's ability to use the whole page, all content on the web page (whether it is used to meet other success criteria or not) must meet this success criterion. See Conformance Requirement 5: Non-Interference.

> Note:

Content that is updated periodically by software or that is streamed to the user agent is not required to preserve or present information that is generated or received between the initiation of the pause and resuming presentation, as this may not be technically possible, and in many situations could be misleading to do so.

> Note:

An animation that occurs as part of a preload phase or similar situation can be considered essential if interaction cannot occur during that phase for all users and if not indicating progress could confuse users or cause them to think that content was frozen or broken.

Documented failures:
- F16: Failure of Success Criterion 2.2.2 due to including scrolling content where movement is not essential to the activity without also including a mechanism to pause and restart the content
- F112: Failure of Success Criterion 2.2.2 due to using blinking content that lasts for more than five seconds without a mechanism to stop it
- F50: Failure of Success Criterion 2.2.2 due to a script that causes a blink effect without a mechanism to stop the blinking at 5 seconds or less
- F7: Failure of Success Criterion 2.2.2 due to an object or applet that has blinking content without a mechanism to pause the content that blinks for more than five seconds

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html

### 2.2.3 No Timing (Level AAA)

Timing is not an essential part of the event or activity presented by the content, except for non-interactive synchronized media and real-time events.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/no-timing.html

### 2.2.4 Interruptions (Level AAA)

Interruptions can be postponed or suppressed by the user, except interruptions involving an emergency.

Documented failures:
- F40: Failure due to using meta redirect with a time limit
- F41: Failure of Success Criterion 2.2.1, 2.2.4, and 3.2.5 due to using meta refresh to reload the page

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/interruptions.html

### 2.2.5 Re-authenticating (Level AAA)

When an authenticated session expires, the user can continue the activity without loss of data after re-authenticating.

Documented failures:
- F12: Failure of Success Criterion 2.2.5 due to having a session time limit without a mechanism for saving user's input and re-establishing that information upon re-authentication

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/re-authenticating.html

### 2.2.6 Timeouts (Level AAA, new in 2.1)

Users are warned of the duration of any user inactivity that could cause data loss, unless the data is preserved for more than 20 hours when the user does not take any actions.

> Note:

Privacy regulations may require explicit user consent before user identification has been authenticated and before user data is preserved. In cases where the user is a minor, explicit consent may not be solicited in most jurisdictions, countries or regions. Consultation with privacy professionals and legal counsel is advised when considering data preservation as an approach to satisfy this success criterion.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/timeouts.html

## Guideline 2.3 Seizures and Physical Reactions

Do not design content in a way that is known to cause seizures or physical reactions.

### 2.3.1 Three Flashes or Below Threshold (Level A)

Web pages do not contain anything that flashes more than three times in any one second period, or the flash is below the general flash and red flash thresholds.

> Note:

Since any content that does not meet this success criterion can interfere with a user's ability to use the whole page, all content on the web page (whether it is used to meet other success criteria or not) must meet this success criterion. See Conformance Requirement 5: Non-Interference.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html

### 2.3.2 Three Flashes (Level AAA)

Web pages do not contain anything that flashes more than three times in any one second period.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes.html

### 2.3.3 Animation from Interactions (Level AAA, new in 2.1)

Motion animation triggered by interaction can be disabled, unless the animation is essential to the functionality or the information being conveyed.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html

## Guideline 2.4 Navigable

Provide ways to help users navigate, find content, and determine where they are.

### 2.4.1 Bypass Blocks (Level A)

A mechanism is available to bypass blocks of content that are repeated on multiple web pages.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html

### 2.4.2 Page Titled (Level A)

Web pages have titles that describe topic or purpose.

Documented failures:
- F25: Failure of Success Criterion 2.4.2 due to the title of a web page not identifying the contents

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html

### 2.4.3 Focus Order (Level A)

If a web page can be navigated sequentially and the navigation sequences affect meaning or operation, focusable components receive focus in an order that preserves meaning and operability.

Documented failures:
- F44: Failure of Success Criterion 2.4.3 due to using tabindex to create a tab order that does not preserve meaning and operability
- F85: Failure of Success Criterion 2.4.3 due to using dialogs or menus that are not adjacent to their trigger control in the sequential navigation order

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html

### 2.4.4 Link Purpose (In Context) (Level A)

The purpose of each link can be determined from the link text alone or from the link text together with its programmatically determined link context, except where the purpose of the link would be ambiguous to users in general.

Documented failures:
- F63: Failure of Success Criterion 2.4.4 due to providing link context only in content that is not related to the link
- F89: Failure of Success Criteria 2.4.4, 2.4.9 and 4.1.2 due to not providing an accessible name for an image which is the only content in a link

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html

### 2.4.5 Multiple Ways (Level AA)

More than one way is available to locate a web page within a set of web pages except where the web page is the result of, or a step in, a process.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/multiple-ways.html

### 2.4.6 Headings and Labels (Level AA)

Headings and labels describe topic or purpose.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html

### 2.4.7 Focus Visible (Level AA)

Any keyboard operable user interface has a mode of operation where the keyboard focus indicator is visible.

Documented failures:
- F55: Failure of Success Criteria 2.1.1, 2.4.7, 2.4.13, and 3.2.1 due to using script to remove focus when focus is received
- F78: Failure of Success Criterion 1.4.11, 2.4.7 and 2.4.13 due to styling element outlines and borders in a way that removes or renders non-visible the visual focus indicator

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html

### 2.4.8 Location (Level AAA)

Information about the user's location within a set of web pages is available.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/location.html

### 2.4.9 Link Purpose (Link Only) (Level AAA)

A mechanism is available to allow the purpose of each link to be identified from link text alone, except where the purpose of the link would be ambiguous to users in general.

Documented failures:
- F84: Failure of Success Criterion 2.4.9 due to using a non-specific link such as "click here" or "more" without a mechanism to change the link text to specific text.
- F89: Failure of Success Criteria 2.4.4, 2.4.9 and 4.1.2 due to not providing an accessible name for an image which is the only content in a link

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-link-only.html

### 2.4.10 Section Headings (Level AAA)

Section headings are used to organize the content.

> Note:

"Heading" is used in its general sense and includes titles and other ways to add a heading to different types of content.

> Note:

This success criterion covers sections within writing, not user interface components. User interface components are covered under Success Criterion 4.1.2.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/section-headings.html

### 2.4.11 Focus Not Obscured (Minimum) (Level AA, new in 2.2)

When a user interface component receives keyboard focus, the component is not entirely hidden due to author-created content.

> Note:

Where content in a configurable interface can be repositioned by the user, then only the initial positions of user-movable content are considered for testing and conformance of this success criterion.

> Note:

Content opened by the user may obscure the component receiving focus. If the user can reveal the focused component without advancing the keyboard focus, the component with focus is not considered visually hidden due to author-created content.

Documented failures:
- F110: Failure of Success Criterion 2.4.11 Focus Not Obscured (Minimum) due to a sticky footer or header completely hiding focused elements

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html

### 2.4.12 Focus Not Obscured (Enhanced) (Level AAA, new in 2.2)

When a user interface component receives keyboard focus, no part of the component is hidden by author-created content.

Documented failures:
- An interaction that causes content to appear over the component with keyboard focus, visually covering part of the focus indicator. This behavior might be encountered with advertising or promotional material meant to provide more information about a product as the user navigates through a catalogue.
- A page has a sticky footer (attached to the bottom of the viewport). When tabbing down the page, a focused item is partially obscured by the footer because content in the viewport scrolls without sufficient scroll padding.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-enhanced.html

### 2.4.13 Focus Appearance (Level AAA, new in 2.2)

When the keyboard focus indicator is visible, an area of the focus indicator meets all the following:
- is at least as large as the area of a 2 CSS pixel thick perimeter of the unfocused component or sub-component, and
- has a contrast ratio of at least 3:1 between the same pixels in the focused and unfocused states.

Exceptions:
- The focus indicator is determined by the user agent and cannot be adjusted by the author, or
- The focus indicator and the indicator's background color are not modified by the author.

> Note:

What is perceived as the user interface component or sub-component (to determine the perimeter) depends on its visual presentation. The visual presentation includes the component's visible content, border, and component-specific background. It does not include shadow and glow effects outside the component's content, background, or border.

> Note:

Examples of sub-components that may receive a focus indicator are menu items in an opened drop-down menu, or focusable cells in a grid.

> Note:

Contrast calculations can be based on colors defined within the technology (such as HTML, CSS, and SVG). Pixels modified by user agent resolution enhancements and anti-aliasing can be ignored.

Documented failures:
- F55: Failure of Success Criteria 2.1.1, 2.4.7, 2.4.13, and 3.2.1 due to using script to remove focus when focus is received
- F78: Failure of Success Criterion 1.4.11, 2.4.7 and 2.4.13 due to styling element outlines and borders in a way that removes or renders non-visible the visual focus indicator

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html

## Guideline 2.5 Input Modalities

Make it easier for users to operate functionality through various inputs beyond keyboard.

### 2.5.1 Pointer Gestures (Level A, new in 2.1)

All functionality that uses multipoint or path-based gestures for operation can be operated with a single pointer without a path-based gesture, unless a multipoint or path-based gesture is essential.

> Note:

This requirement applies to web content that interprets pointer actions (i.e., this does not apply to actions that are required to operate the user agent or assistive technology).

Documented failures:
- F105: Failure of Success Criterion 2.5.1 due to providing functionality via a path-based gesture without simple pointer alternative

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html

### 2.5.2 Pointer Cancellation (Level A, new in 2.1)

For functionality that can be operated using a single pointer, at least one of the following is true:
- **No Down-Event:** The down-event of the pointer is not used to execute any part of the function;
- **Abort or Undo:** Completion of the function is on the up-event, and a mechanism is available to abort the function before completion or to undo the function after completion;
- **Up Reversal:** The up-event reverses any outcome of the preceding down-event;
- **Essential:** Completing the function on the down-event is essential.

> Note:

Functions that emulate a keyboard or numeric keypad key press are considered essential.

> Note:

This requirement applies to web content that interprets pointer actions (i.e., this does not apply to actions that are required to operate the user agent or assistive technology).

Documented failures:
- F101: Failure of Success Criterion 2.5.2 due to activating a control on the down-event

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html

### 2.5.3 Label in Name (Level A, new in 2.1)

For user interface components with labels that include text or images of text, the name contains the text that is presented visually.

> Note:

A best practice is to have the text of the label at the start of the name.

Documented failures:
- F96: Failure due to the accessible name not containing the visible label text
- F111: Failure of Success Criteria 1.3.1, 2.5.3, and 4.1.2 due to a control with visible label text but no accessible name
- Accessible name contains the visible label text, but the words of the visible label are not in the same order as they are in the visible label text (Potential future technique)
- Accessible name contains the visible label text, but one or more other words are interspersed in the label (Potential future technique)

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html

### 2.5.4 Motion Actuation (Level A, new in 2.1)

Functionality that can be operated by device motion or user motion can also be operated by user interface components and responding to the motion can be disabled to prevent accidental actuation, except when:
- **Supported Interface:** The motion is used to operate functionality through an accessibility supported interface;
- **Essential:** The motion is essential for the function and doing so would invalidate the activity.

Documented failures:
- F106: Failure due to inability to deactivate motion actuation
- FXXX: Failure of Success Criterion 2.5.4 due to disrupting or disabling system level features which allow the user to disable motion actuation

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/motion-actuation.html

### 2.5.5 Target Size (Enhanced) (Level AAA, new in 2.1)

The size of the target for pointer inputs is at least 44 by 44 CSS pixels except when:
- **Equivalent:** The target is available through an equivalent link or control on the same page that is at least 44 by 44 CSS pixels;
- **Inline:** The target is in a sentence or block of text;
- **User Agent Control:** The size of the target is determined by the user agent and is not modified by the author;
- **Essential:** A particular presentation of the target is essential to the information being conveyed.

Documented failures:
- Failure of Success Criterion 2.5.5 due to target being less than 44 by 44 CSS pixels

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html

### 2.5.6 Concurrent Input Mechanisms (Level AAA, new in 2.1)

Web content does not restrict use of input modalities available on a platform except where the restriction is essential, required to ensure the security of the content, or required to respect user settings.

Documented failures:
- F98: Failure due to interactions being limited to touch-only on touchscreen devices

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/concurrent-input-mechanisms.html

### 2.5.7 Dragging Movements (Level AA, new in 2.2)

All functionality that uses a dragging movement for operation can be achieved by a single pointer without dragging, unless dragging is essential or the functionality is determined by the user agent and not modified by the author.

> Note:

This requirement applies to web content that interprets pointer actions (i.e., this does not apply to actions that are required to operate the user agent or assistive technology).

Documented failures:
- F108: Failure of Success Criterion 2.5.7 Dragging Movements due to not providing a single pointer method that does not require a dragging movement

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html

### 2.5.8 Target Size (Minimum) (Level AA, new in 2.2)

The size of the target for pointer inputs is at least 24 by 24 CSS pixels, except when:
- **Spacing:** Undersized targets (those less than 24 by 24 CSS pixels) are positioned so that if a 24 CSS pixel diameter circle is centered on the bounding box of each, the circles do not intersect another target or the circle for another undersized target;
- **Equivalent:** The function can be achieved through a different control on the same page that meets this criterion;
- **Inline:** The target is in a sentence or its size is otherwise constrained by the line-height of non-target text;
- **User Agent Control:** The size of the target is determined by the user agent and is not modified by the author;
- **Essential:** A particular presentation of the target is essential or is legally required for the information being conveyed.

> Note:

Targets that allow for values to be selected spatially based on position within the target are considered one target for the purpose of the success criterion. Examples include sliders, color pickers displaying a gradient of colors, or editable areas where you position the cursor.

> Note:

For inline targets the line-height should be interpreted as perpendicular to the flow of text. For example, in a language displayed vertically, the line-height would be horizontal.

Understanding: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
