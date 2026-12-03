---
title: Video without captions
type: issue
matches: ["captions", "player", "axe:video-caption", "track-empty", "track-unchecked", "video-silent", "video-loop"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 1.2.2; references/platforms/framer.md
related: ["[[wcag-index]]", "[[framer]]"]
---

# Video without captions

## Who it affects
People who are deaf or hard of hearing [1]. Also anyone watching with the sound off: on a train, in an office, in a second language.

## What it's like
The video plays, but the speech and meaningful sounds are missing. If the point of the video is what someone says, the point is lost.

**Show it (report idea):** play the clip muted with no captions: "this is all a Deaf viewer gets".

## The rule
1.2.2 Captions (Prerecorded), A: prerecorded video with audio needs captions. They should name who is speaking and describe meaningful sounds, not just dialogue [1]. Not needed when the video only repeats text already on the page and is labeled that way. Video with no sound doesn't need captions, but it may need a text description.

## How to fix
- **Code:** add a `<track kind="captions">` with a WebVTT file. Check the captions are accurate, not just auto-generated.
- **Framer:** the video help page covers upload, YouTube and Vimeo, but not captions. No documented way found for caption tracks ([[framer]] source 13). For silent video, add a text description under it (sources 1, 13). Captions from the host (for example YouTube) are not verified.

## How to check
motion.mjs plays each video muted for a moment and asks the browser whether it decoded any audio. Video with sound and no working captions track is `tool-verified`. A track that exists but loads no cues, or fails to load, is flagged too: it passes a simple "has a track" check but shows nothing. Silent video doesn't need captions; whether it needs a text description (1.2.1) is `needs-human-test`. Video that autoplays and loops is linked to 2.2.2 (a way to pause). Three frames per video (first 3) are saved so a person can look for burned-in captions; the report plays them as a short clip and previews captions over a frame. Embedded players (YouTube, Vimeo) are `not-checked`. Note: browsers often won't load caption tracks for pages opened from a local file (`file://`); test over `http://`.

## Sources
1. W3C. Understanding SC 1.2.2 Captions (Prerecorded). https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html (fetched 2026-11-07)
