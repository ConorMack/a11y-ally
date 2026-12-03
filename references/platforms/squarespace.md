---
title: "Squarespace: where to fix accessibility problems"
type: reference
provenance: ai-summary-of-public-sources
reviewed_by_conor: false
confidence: medium
source: Squarespace help center (support.squarespace.com), fetched 2026-11-06
related: ["[[wcag-index]]"]
---

Warning: editor menus change. If a path below does not match, check the linked help page.

Squarespace has version 7.0 and version 7.1. Fluid Engine is the 7.1 layout editor. I say which version applies where the docs do. Where the docs say nothing, the step is not tied to a version.

## Image alt text and decorative images
WCAG 1.1.1 Non-text Content.
- Image block: Pages panel → page → Edit → select block → pencil → Content tab → "Image alt text" [1].
- Auto layouts (7.1 only): Edit Content → Content tab → each image → "Image alt text" [1].
- Product images: store page → image "..." → Edit metadata → Alt text (200 characters max). Blank falls back to the product name [1].
- Gallery blocks use the image title, or description if no title. Gallery sections use the description. No exact click path found [1].
- Decorative images: the docs say leave alt text out [4]. They describe no explicit empty-alt control [1]. Section background images have no alt text field [1].

## Heading levels
WCAG 1.3.1 Info and Relationships.
- Select text → Format dropdown in the text toolbar → pick a heading. 7.1 has H1–H4. 7.0 has H1–H3 [7].
- Use one H1 per page, in order [3]. Don't use bold for structure [3].
- Site Styles fonts change size only. They do not change the level [3].
- No documented way found to get H5 or H6.

## Link and button text, icon-only buttons
WCAG 2.4.4 Link Purpose (In Context); 4.1.2 Name, Role, Value.
- Edit a link: select text → link icon in the toolbar [7].
- Squarespace advises descriptive link text and no "click here" [3].
- No documented way found to edit button block text or to set accessible names on icon-only buttons or social icons.

## Color contrast
WCAG 1.4.3 Contrast (Minimum).
- 7.1: Site styles → Colors → Edit palette. Section colors: edit section → choose a color theme [14].
- Some text and button colors flip to black or white automatically. No built-in contrast checker is documented [14]. The help center suggests the external WAVE tool [3].
- For text over images, add a block background or change text color [3].
- No documented way found for 7.0 color steps.

## Form labels and error messages
WCAG 1.3.1; 3.3.2 Labels or Instructions; 3.3.1 Error Identification.
- Pages → page → Edit → form block → pencil → Content tab → Edit Form Fields → click a field → label, description, Required toggle → Save [6].
- Placeholder text should not replace the label [3].
- Post-submit message: Content tab → Edit Post-Submit → Message [6].
- No documented way found to change error message wording.

## Page language and page titles
WCAG 3.1.1 Language of Page; 2.4.2 Page Titled.
- Language: 7.1 Site Languages panel → Site language. 7.0 Language & region panel. This sets the HTML `lang` value [5].
- Per-page language: no documented setting [5]. Languages are limited to a supported list [5].
- Page title: Pages panel → gear beside page → SEO tab → SEO title → Save. Homepages have no SEO title field [9]. Screen readers read the SEO title when set [3].

## Navigation and mobile menus
WCAG 2.4.1 Bypass Blocks; 2.1.1 Keyboard.
- Menu items come from the Pages panel [13].
- Header editor: Pages → Edit → hover header → Edit site header → Mobile View icon → mobile menu → pencil → icon style and line thickness [13].
- Nothing in the docs covers mobile menu keyboard or screen reader behavior.

## Focus styles and keyboard access
WCAG 2.4.7 Focus Visible; 2.1.1 Keyboard.
- The platform shows a focus outline and a "Skip to Content" link on Tab [2].
- Owners cannot change the outline color or thickness through the editor [3]. Custom CSS is the only route (see below). The docs do not say it is supported.
- In Fluid Engine, check that overlapping blocks stay usable [3].

## Motion and animation
WCAG 2.2.2 Pause, Stop, Hide; 2.3.3 Animation from Interactions.
- 7.1: Site styles → Animations → None → Save [8]. Block-level animations override this. Some blog, store and portfolio pages may still animate [8].
- Background image effects: set the effect to None [4].
- On 7.1, device reduced-motion settings stop image block animations and background image effects [4]. That does not cover every animation.
- Add pause controls to autoplay loops and slideshows [2].

## Video captions
WCAG 1.2.2 Captions (Prerecorded).
- Add captions in YouTube or Vimeo. Viewers toggle them in the video block [4].
- No documented way found to upload caption files to Squarespace-hosted video.

## Custom code
- Custom CSS editor: Pages panel → Custom Code → Custom CSS → Save. The article gives no plan list [12]. Squarespace support will not help with it [12].
- Code injection (header, footer, per-page Advanced): Core, Plus, Advanced and some legacy plans. Not on checkout pages [10].
- Code blocks: JavaScript or iframes need Core, Plus or Advanced [11].
- Reasonable fixes: a focus outline in CSS, or a `lang` fix. Squarespace advises CSS for fonts, colors and backgrounds [12]. Treat anything else as fragile, and tell the owner support will not help.

## What the owner can't fix
- Section background images cannot take alt text [1].
- Focus outline color and thickness have no editor control [3].
- Built-in labels and buttons follow the site language, and the owner does not edit that markup [5].
- No documented way found to edit generated markup beyond the CSS and code options above.

## Detection
Checked on https://stnsvn.squarespace.com/wilder-squarespace-71 (a template seller's page on Squarespace hosting) and https://www.squarespace.com/templates, fetched 2026-11-06.
- Response header `server: Squarespace`.
- Inline `Static.SQUARESPACE_CONTEXT`, and its `"templateVersion":"7.1"` on the first site.
- Asset hosts `assets.squarespace.com`, `static1.squarespace.com`, `images.squarespace-cdn.com`.
- Classes like `sqs-block`, `sqs-block-content`, `fluid-engine`, and `data-block-type`.
- No `<meta name="generator">` was present, so don't rely on it.

## Test sites
- https://stnsvn.squarespace.com/wilder-squarespace-71 (verified; a template shop, not the platform's own).
- https://www.squarespace.com/templates/carroll-fluid-demo (loads; it is a marketing wrapper page, and I did not verify it shows the template itself).

## Sources
1. Add alt text to images for accessibility and SEO. https://support.squarespace.com/hc/en-us/articles/206542357-Adding-alt-text-to-images. 2026-11-06
2. Make your site accessible with built-in features. https://support.squarespace.com/hc/en-us/articles/215129127-Accessibility-resources-at-Squarespace. 2026-11-06
3. Make your site accessible with inclusive design practices. https://support.squarespace.com/hc/en-us/articles/13638524256397-Improving-site-accessibility-with-inclusive-design. 2026-11-06
4. Making audio, images, and videos more accessible. https://support.squarespace.com/hc/en-us/articles/13630857891981-Making-audio-images-and-videos-more-accessible. 2026-11-06
5. Changing your account and site language. https://support.squarespace.com/hc/en-us/articles/360000177507-Changing-your-account-and-site-language. 2026-11-06
6. Form blocks. https://support.squarespace.com/hc/en-us/articles/206566737-Form-blocks. 2026-11-06
7. Formatting text. https://support.squarespace.com/hc/en-us/articles/115012080887-Formatting-text. 2026-11-06
8. Site-wide animations. https://support.squarespace.com/hc/en-us/articles/360040839591-Site-wide-animations. 2026-11-06
9. Page settings. https://support.squarespace.com/hc/en-us/articles/206543657-Page-settings. 2026-11-06
10. Customize parts of your site with code injection. https://support.squarespace.com/hc/en-us/articles/205815908-Using-code-injection. 2026-11-06
11. Add custom code to a page with code blocks. https://support.squarespace.com/hc/en-us/articles/206543167-Add-custom-code-to-a-page-with-code-blocks. 2026-11-06
12. Add custom CSS to your site. https://support.squarespace.com/hc/en-us/articles/206545567-Add-custom-CSS-to-your-site. 2026-11-06
13. Build your site header. https://support.squarespace.com/hc/en-us/articles/360000667707-Build-your-site-header. 2026-11-06
14. Change your site's colors. https://support.squarespace.com/hc/en-us/articles/205815278-Changing-colors. 2026-11-06
