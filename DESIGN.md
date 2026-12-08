---
name: "12A2 — The Sunlit Window Index"
description: "A tactile digital yearbook for class memories, in warm paper and late-afternoon light."
colors:
  ink: "#342d24"
  ink-soft: "#665a4a"
  green: "#555641"
  sky: "#eee5d3"
  sky-deep: "#d9c9ad"
  sun: "#d2a253"
  sun-soft: "#e6c982"
  sun-deep: "#79582f"
  danger: "#a54f42"
  danger-border: "#b86858"
  error: "#963b31"
  success: "#355a3b"
  success-soft: "#e0eee0"
  warning: "#805a25"
  warning-soft: "#fbf0cc"
  paper: "#f8f0df"
  paper-shadow: "#e9dcc3"
  line: "rgba(77, 62, 42, 0.25)"
  line-light: "rgba(255, 255, 245, 0.62)"
  canvas: "#e8deca"
typography:
  display:
    fontFamily: '"Cormorant Garamond", Georgia, "Times New Roman", serif'
    fontSize: "clamp(3.2rem, 5.6vw, 5rem)"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  headline:
    fontFamily: 'Georgia, "Times New Roman", serif'
    fontSize: "clamp(2.6rem, 5.7vw, 5.75rem)"
    fontWeight: 600
    lineHeight: 0.97
    letterSpacing: "-0.04em"
  body:
    fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif'
    fontSize: "0.76rem"
    fontWeight: 700
    letterSpacing: "0.08em"
rounded:
  square: "0"
  circle: "50%"
  switch-pill: "20px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.sun-deep}"
    textColor: "{colors.paper}"
    rounded: "{rounded.square}"
    padding: "0 22px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "#614421"
  navigation-link:
    textColor: "{colors.ink}"
    padding: "0 clamp(8px, 1.1vw, 16px)"
  text-field:
    backgroundColor: "rgba(255, 249, 235, 0.94)"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "7px 10px"
    height: "40px"
  filter-tag:
    backgroundColor: "{colors.sun-soft}"
    textColor: "#433727"
    rounded: "{rounded.square}"
    padding: "6px 8px 6px 13px"
    width: "104px"
  album-spread:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.square}"
    padding: "10px"
  success-receipt:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.success}"
    rounded: "{rounded.square}"
    padding: "11px 20px 11px 52px"
---

# Design System: 12A2 — The Sunlit Window Index

## Overview

**Creative North Star: "The Sunlit Window Index"**

The yearbook should feel like a real class keepsake opened in the quiet after the final bell. Warm paper, graphite-brown ink, muted ochre, and a restrained olive note carry the original photographs and student words without competing with them.

Ruled margins, a single book gutter, taped paper details, and softly lifted photographs make the digital archive feel handled. Navigation and controls stay clear and familiar; the tactile character belongs in their surfaces and responses, not at the expense of their function.

**Key Characteristics:**
- Warm, readable paper and ink form the ground for real 12A2 memories.
- Open editorial layouts replace repeated boxed sections.
- Paper rules, photo frames, and gentle light make depth feel material.

## Colors

The palette draws from late-afternoon classroom light: dark brown ink for reading, softened ivory for paper, and ochre for small moments of emphasis.

### Primary
- **Graphite-brown ink** (`{colors.ink}`): titles, body text, and primary interface labels.
- **Deep ochre** (`{colors.sun-deep}`): primary actions and selected album details; pair with paper-colored text.

### Secondary
- **Sun-warmed gold** (`{colors.sun}`): focus accents and light.
- **Soft gold** (`{colors.sun-soft}`): selected filter tags and the pending-review summary.
- **Quiet olive** (`{colors.green}`): restrained supporting labels and secondary cues.

### Semantic
- **Success** (`{colors.success}` and `{colors.success-soft}`), **warning** (`{colors.warning}` and `{colors.warning-soft}`), and **error** (`{colors.error}` and `{colors.danger}`) keep status colors consistent across forms and moderation.
- **Destructive actions** use `{colors.danger}` with `{colors.danger-border}`; label the action so red is never the only cue.

### Neutral
- **Soft brown ink** (`{colors.ink-soft}`): supporting copy.
- **Warm paper** (`{colors.paper}`): reading surfaces, open pages, and controls.
- **Paper edge** (`{colors.paper-shadow}`): album edges and layered surfaces.
- **Pale classroom light** (`{colors.sky}` and `{colors.sky-deep}`): atmospheric washes, never the main text color.
- **Rule line** (`{colors.line}` and `{colors.line-light}`): subtle paper dividers and highlights.
- **Canvas** (`{colors.canvas}`): the page surround behind the yearbook.

### Named Rules
**The Legible Ink Rule.** Keep text dark against paper; reserve ochre for concise actions and accents.

## Typography

**Display Font:** Cormorant Garamond (with Georgia and Times New Roman fallbacks)  
**Body Font:** Trebuchet MS (with Segoe UI fallbacks)  
**Label Font:** Trebuchet MS, shared with the body.

**Character:** Cormorant Garamond gives the class title a literary, keepsake quality. Georgia supports section headings and quotations; the sans-serif voice keeps navigation, metadata, and forms practical.

### Hierarchy
- **Display** (600, responsive clamp, tight line-height): the yearbook's main title.
- **Headline** (600, responsive clamp, tight tracking): section headings in Georgia.
- **Body** (400, 16px, generous line-height): memories, instructions, and longer reading.
- **Label** (700, compact with restrained tracking): metadata and short utility labels.

### Named Rules
**The Two Serif Rule.** Use Cormorant Garamond for the prominent title, Georgia for editorial headings and quotations, and the sans family for utility text.

## Layout

On wide screens, the home opens as an editorial spread: the real classroom photograph on the left and class identity, title, action, and a real memory on the right. At narrower widths the photograph moves above the copy, the primary navigation becomes a compact menu, and album filters and page controls adapt to touch.

The guestbook precedes the contribution flow. Center its writing form at a comfortable reading width, place entries beneath it, and show entries in one column on narrow screens.

Use open sections, a single gutter, fine rules, and fluid spacing. Keep the reading measure comfortable and preserve the original Vietnamese content and interaction order at every breakpoint.

### Named Rules
**The Open-Page Rule.** Let spacing and paper rules organize memories; do not turn every section into a card.

## Elevation & Depth

Depth comes from warm tonal layers and soft, offset shadows. Lift photographs, the yearbook spread, and focused overlays; keep reading surfaces quiet. Dust and light-ray effects remain optional and respect reduced-motion preferences.

### Shadow Vocabulary
- **Spread lift** (`0 22px 54px rgba(66, 49, 27, 0.2)`): the open yearbook against the classroom background.
- **Photograph lift** (`0 14px 32px rgba(48, 37, 24, 0.2)`): the framed classroom image.
- **Album lift** (`0 24px 58px rgba(55, 41, 24, 0.25)`): the two-page media album.
- **Success slip** (`0 8px 18px rgba(55, 41, 24, 0.12)`): a just-submitted contribution receipt.

### Named Rules
**The Soft-Offset Rule.** Use a blurred, offset shadow only to clarify a genuinely lifted surface.

## Shapes

Square corners and fine edges define paper, fields, and actions. Circular forms belong to compact icon controls; the switch pill stays local to the effects settings. Photos may tilt slightly inside a warm frame, while tags use a small taped edge.

## Components

### Buttons
- **Primary:** square-edged, deep ochre with paper-colored type; 46px minimum height.
- **Hover / Focus:** deepen the fill and lift subtly; keep the shared visible amber focus ring.
- **Secondary:** transparent ink action with a fine border.

### Inputs / Fields
- **Style:** square paper-tinted fields with a quiet border.
- **Focus:** use the shared high-visibility outline without changing field geometry.
- **Error / Disabled:** keep validation messages explicit; disabled album controls visibly recede.

### Chips
- **Style:** paper-like tag with muted gold fill and a short translucent tape detail.
- **State:** selected tags widen and deepen to ochre; on mobile, arrange them in a horizontal scrolling row.
- **Touch targets:** filter notes, album pagination, and their close controls are at least 44px high.

### Guestbook Writing Surface
Use the pale classroom sky for the writing form so composing a memory is distinct from the warm-paper slips that hold submitted entries.

### Navigation
- **Style:** a slim, sticky paper bar with ink links and a small ochre underline.
- **Mobile:** preserve the direct album action and place the remaining links in the expandable menu.

### Album Spread
The media archive is a ruled, two-page album with a central gutter. Photos appear in paper frames with a small tape detail; page turns move the right leaf over the stationary left page before media is revealed.

### Contribution Receipt
A successful upload receives a small, ruled-paper slip with a drawn check seal. Keep the existing confirmation text so the receipt makes the pending administrator review clear.

### Contribution Drop
While a file is dragged over the upload area, the existing photo-frame mark lifts slightly to signal that a memory can be filed there. Keep the response brief and honor reduced-motion preferences.

### Administration
The review dashboard belongs to the same yearbook world: warm paper, graphite-brown ink, deep-ochre primary actions, and quiet olive supporting cues. Use soft gold to make pending reviews easy to spot. Keep destructive actions clearly red and retain the existing review workflow.

### Subalbum Menu
The album index opens a dedicated paper overlay with two clear paths: browse approved subalbums or request a new one. Existing media can be linked through the source picker, whose close control stays pinned while its contents scroll; tapping its backdrop dismisses the picker and create flow. New uploads use the shared contribution form. Uploads made before a subalbum is approved remain in the root submission flow and can be linked after approval.

## Do's and Don'ts

### Do:
- **Do** keep the real classroom, class logo, media, and student memories as the visual focus.
- **Do** use paper rules, photo frames, and ochre details as tactile materials.
- **Do** retain visible focus, readable contrast, touch-sized controls, and reduced-motion behavior.

### Don't:
- **Don't** replace the archive's content or interactions with decorative placeholders.
- **Don't** wrap every memory in a repeated card or apply photo tape to ordinary text.
- **Don't** use dark text on the deep-ochre primary action.
