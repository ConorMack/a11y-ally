---
title: "Framer: where to fix accessibility problems"
type: reference
provenance: ai-summary-of-public-sources
reviewed_by_conor: false
confidence: medium
source: framer help center and developer docs, fetched 2026-11-06
related: ["[[wcag-index]]"]
---

Editor menus change. If a path below does not match, check the linked help page.

Framer has an **Accessibility panel** in the right-hand properties panel. Several fixes below start there. Where the docs do not name a click path, this page says so.

## Detecting a Framer site
Checked on `https://atlas-studio.framer.website/` and `https://arpeggio.framer.website/` (template demos), and on framer.com itself:
- `<meta name="generator" content="Framer <hash>">` (the hash differs per site).
- Asset URLs on `framerusercontent.com`.
- Attributes such as `data-framer-component-type`, `data-framer-breakpoint-css`, `data-framer-css-ssr-minified`.
- Both template demos used `<html lang="en" data-redirect-timezone="1">`.

## Test sites
- https://atlas-studio.framer.website/
- https://arpeggio.framer.website/

## Image alt text and decorative images
WCAG 1.1.1 Non-text Content. [1][2]
- Canvas image: select it, open `Styles → Fill`, and type the alt text in the pop-up. [2]
- CMS image: open the CMS item and use `Choose Image` to set alt text. [2]
- Image inside a CMS rich-text field: click the image and type alt text in the pop-up. [2]
- Decorative images: Framer's alt-text page gives no steps. The Academy lesson says to hide decorative media from screen readers, with no menu path. [12] The search summary suggested leaving alt empty, but I did not confirm that on a fetched page. Treat as no documented way found.

## Heading levels
WCAG 1.3.1 Info and Relationships. [1][15]
- Heading level comes from the text style. `Assets → Styles → + → Text`, then pick h1–h6 or paragraph. [15]
- Apply it with `Text → Styles` on the selected text. [15]
- Override the tag on one layer in the Accessibility panel. [1]
- Limit: Framer duplicates some elements per breakpoint and hides them with CSS, so raw HTML can show several H1s. Framer says search engines ignore the hidden copies. [6] It does not say the owner can remove them.

## Link and button text, icon-only labels
WCAG 2.4.4 Link Purpose (In Context), 4.1.2 Name, Role, Value. [3][12]
- Buttons take their name from visible text. Icon-only controls need an `aria-label`. [3]
- The ARIA help page gives the concept only. [3] The Academy lesson says icon-only controls need accessible labels but gives no click path. [12] The Accessibility panel is where Framer's other guide places ARIA-related settings. [1] Confirm the field in the editor.

## Color contrast
WCAG 1.4.3 Contrast (Minimum). [14][15]
- Text color lives in the text style (`Assets → Styles`). Editing the style updates every use. [15]
- Color Styles and Link Styles are reusable. The Academy page does not name the menu. [14]
- Framer's guide points to the Lighthouse report in Chrome DevTools for checking contrast. It has no built-in checker. [1]

## Form labels and error messages
WCAG 3.3.2 Labels or Instructions, 3.3.1 Error Identification. [10][11]
- Native form: select the form, click `+` in the bottom toolbar, pick a field type. Set required, placeholder and field name in the properties panel. [10]
- The native form page says nothing about visible labels or error messages. [10] No documented way found for native forms.
- For custom inputs, build Variants for default, focused, error and disabled. Connect Component properties for label, placeholder and message. Show errors after the visitor leaves the field, and say how to fix them. [11]

## Page language and page titles
WCAG 3.1.1 Language of Page, 2.4.2 Page Titled. [4][5]
- Language: set a site language in site settings. Framer writes it to `lang` for the whole site. With Localization, `lang` follows the visitor's locale. [4]
- You cannot edit `lang` or `hreflang` yourself. [4] No custom-code fix.
- Site-wide title: open site settings, enter the name and summary, publish. [5]
- Per page: open project settings, pick the page, enter a title, save, republish. [5]

## Navigation and menus
WCAG 2.4.1 Bypass Blocks, 2.1.1 Keyboard. [1][16]
- Frame tags in the Accessibility panel include Header, Nav, Footer, Article and Section. Use Nav around all navigation. [1]
- Mobile menu: add phone Variants to the nav Component, show the trigger, stack links vertically, connect open and closed states. [16]
- The lesson says to check that focus order follows visual order and the trigger stays reachable. It does not cover keyboard handling, ARIA state or Escape to close. [16] No documented way found.

## Focus styles and keyboard access
WCAG 2.4.7 Focus Visible, 2.4.3 Focus Order. [1][14]
- Default focus order follows the layer order. Change it in the Accessibility panel. [1]
- The styles lesson says to define focus along with hover and pressed states for links. It names no menu. [14]
- No documented way found for a global focus-ring setting.

## Motion and animation
WCAG 2.3.3 Animation from Interactions. [7][1]
- Open `site settings → General → Accessibility`. When Reduced Motion is on and the visitor's device asks for it, animations are limited to fades. [7]
- Framer's guide describes the same setting as covering parallax, transform and layout animations. [1]

## Video captions
WCAG 1.2.2 Captions (Prerecorded). [13][1]
- Framer's video help page covers upload, YouTube and Vimeo, autoplay and poster. It does not cover captions or subtitles. [13]
- For video without sound, add a text description under it. [13][1]
- No documented way found for caption tracks. Captions would have to come from the host (for example a YouTube embed), which I have not verified.

## Custom code
- Site-wide: site settings → Custom Code. One page: that page's settings → Custom Code. Place it at the start or end of head or body. [8]
- It does not run in the canvas. Publish and test the live page. [8]
- Plugins can insert HTML into those same four spots. [9]
- The docs I fetched name no plan requirement. [8][9][17] No documented plan found; check the pricing page.
- Reasonable fix when the editor has no setting, for example adding a skip link or a visible focus rule. It cannot change `lang` or generated tags. [4]
- Code components (React) are a separate route. I did not read the code-component docs.

## What the owner can't fix
- The `lang` and `hreflang` attributes. [4]
- Duplicate hidden headings per breakpoint, from Framer's responsive output. [6]
- Everything else: no source found. Do not claim other markup is locked.

## Sources
1. Guide to web accessibility in Framer. https://www.framer.com/help/articles/guide-to-web-accessibility-in-framer/ (2026-11-06)
2. How to add alt tags to images. https://www.framer.com/help/articles/how-to-add-alt-tags-to-images/ (2026-11-06)
3. Improving accessibility with ARIA labels. https://www.framer.com/help/articles/improving-accessibility-with-aria-labels/ (2026-11-06)
4. Language attribute. https://www.framer.com/help/articles/language-attribute/ (2026-11-06)
5. Update page titles, descriptions, social images. https://www.framer.com/help/articles/how-to-update-page-titles-descriptions-and-social-images/ (2026-11-06)
6. Are multiple H1 tags a problem? https://www.framer.com/help/articles/are-multiple-h1-tags-in-framer-a-problem/ (2026-11-06)
7. Troubleshooting animation issues. https://www.framer.com/help/articles/troubleshooting-animation-issues/ (2026-11-06)
8. Academy: Custom code. https://www.framer.com/academy/lessons/custom-code (2026-11-06)
9. Developers: Custom code. https://www.framer.com/developers/custom-code (2026-11-06)
10. Add field types to a native form. https://www.framer.com/help/articles/add-different-field-types-to-native-form/ (2026-11-06)
11. Academy: Input variants and validation. https://www.framer.com/academy/lessons/input-variants-and-validation (2026-11-06)
12. Academy: Optimizing images and graphics. https://www.framer.com/academy/lessons/framer-seo-optimizing-images (2026-11-06)
13. Adding videos. https://www.framer.com/help/articles/how-to-add-video/ (2026-11-06)
14. Academy: Link and color styles. https://www.framer.com/academy/lessons/framer-fundamentals-styles (2026-11-06)
15. Using text styles. https://www.framer.com/help/articles/how-to-use-text-styles/ (2026-11-06)
16. Academy: Scrollable mobile menu. https://www.framer.com/academy/lessons/mobile-menu (2026-11-06)
17. Site plans overview. https://www.framer.com/help/articles/site-plans-explained/ (2026-11-06)
