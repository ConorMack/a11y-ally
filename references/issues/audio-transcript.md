---
title: Audio without a transcript
type: issue
matches: ["transcript"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 1.2.1; WCAG 1.2.1 text; references/platforms/framer.md
related: ["[[wcag-index]]", "[[video-captions]]", "[[autoplay-sound]]"]
---

# Audio without a transcript

Covers: podcasts, interviews, recorded talks and other audio-only content: audio players, links to audio files, and embedded players (Spotify, SoundCloud, Apple Podcasts).

## Who it affects
People who are deaf or hard of hearing, people who have trouble understanding audio for any reason, and deaf-blind people who read braille [1]. A transcript also helps anyone who'd rather skim, search or quote it [1].

## What it's like
The page offers an episode, but there's no way to get what's said without hearing it. A deaf visitor sees a play button and nothing else.

## The rule
1.2.1 Audio-only and Video-only (Prerecorded), A: prerecorded audio-only content needs an alternative, such as a text transcript, that gives the same information [1]. It doesn't apply when the audio is itself an alternative to text already on the page and is clearly labeled that way [1]. Background music or sound effects that carry no content don't need one.

## How to fix
- **Code or any editor:** put the transcript on the same page (a collapsible section works), or link to it right next to the player with a clear label such as "Read the transcript".
- **Framer:** a transcript is ordinary text: add a text block or a page and link it. No platform feature is needed.

## How to check
motion.mjs lists `<audio>` elements, links to audio files (.mp3, .m4a, .wav, .ogg and similar) and embedded audio players from common podcast hosts. For each, it looks for the word "transcript" in the item's own section. None found is `needs-human-test`: a person decides whether the audio carries content and whether a transcript exists elsewhere. Found ones aren't listed as findings. Whether the transcript is complete and accurate is a person's check.

## Sources
1. W3C. Understanding SC 1.2.1 Audio-only and Video-only (Prerecorded). https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded.html (fetched 2026-11-08)
