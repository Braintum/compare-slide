# Accessibility

The slider is a real `<input type="range">` inside the handle, so browsers and screen readers treat it as a standard control.

## Keyboard

| Key                 | Horizontal   | Vertical     |
| ------------------- | ------------ | ------------ |
| Left / Right        | Move by step | Nothing      |
| Up / Down           | Nothing      | Move by step |
| Shift with an arrow | Ten steps    | Ten steps    |
| Home / End          | 0 / 100      | 0 / 100      |

Keys follow what is on screen. This differs from a plain range input in two ways: Down increases a vertical slider, because its position counts from the top, and Right always moves right, even in right-to-left pages.

## What you should do

- Write useful `alt` text for both images.
- Give each comparison its own `sliderLabel` if a page has several.
- Translate `sliderLabel`, `labels.before` and `labels.after`. Screen readers hear "30% Before, 70% After"; use `valueText` for different wording.
- Do not rely on the slider alone for essential information. Describe the difference in text too.

## Built in

- A 44px handle and a visible focus ring
- No glide when the user prefers reduced motion
- System colors in Windows high contrast mode
- Labels hidden from screen readers, since the alt text and spoken value cover them

## Test status

| Check                                                        | Status                                |
| ------------------------------------------------------------ | ------------------------------------- |
| axe rules in Chromium, Firefox and WebKit                    | Automated, no violations              |
| Keyboard, focus ring, spoken value, disabled, reduced motion | Automated                             |
| VoiceOver on macOS and iOS, TalkBack, NVDA                   | **Not tested yet.** Needed before 1.0 |
| High contrast mode                                           | **Not tested yet**                    |

Automated checks cannot prove WCAG conformance, so we do not claim it.
