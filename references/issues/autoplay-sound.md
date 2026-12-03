---
title: Sound that plays on its own
type: issue
matches: ["autoplay"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 1.4.2; WCAG 1.4.2 text; references/platforms/framer.md
related: ["[[wcag-index]]", "[[video-captions]]", "[[framer]]"]
---

# Sound that plays on its own

Covers: audio or video that starts playing sound when the page loads, without the visitor pressing play.

## Who it affects
Screen reader users most: the page's sound and the screen reader's speech come out of the same speakers, often at the same system volume, so the speech gets hard to hear [1]. Also people who find it hard to focus with sound in the background [1].

## What it's like
A screen reader user lands on the page and starts listening for the heading, but music is playing over it. Turning the computer's volume down turns the screen reader down too. They have to find the player to stop it while barely hearing where they are.

**Hear it (report idea):** a few lines of screen reader speech with a tone playing underneath, then the same lines alone.

## The rule
1.4.2 Audio Control, A: if audio plays automatically for more than 3 seconds, there's a way to pause or stop it, or a volume control separate from the system volume [1]. It covers sound that starts without a deliberate action by the visitor [1]. W3C's guidance prefers sound the visitor starts themselves [1].

## How to fix
- **Code:** don't autoplay with sound. If it must start on its own, start muted and show a clear unmute button, or put a pause control at the very top of the page.
- **Framer:** the video help page covers autoplay settings for video ([[framer]] source 13): turn autoplay off, or keep the video muted. No documented way was found for audio elements.

## How to check
motion.mjs looks at each audio and video element before touching it: playing with sound (`tool-verified`), or set to autoplay unmuted but blocked by this browser (`inferred`: many visitors' browsers allow it). It notes whether it runs over 3 seconds (or loops), and whether there are native controls or a nearby pause, stop or mute button (`inferred`). Whether the control is easy to find before the sound gets in the way is `needs-human-test`.

## Sources
1. W3C. Understanding SC 1.4.2 Audio Control. https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html (fetched 2026-11-08)
