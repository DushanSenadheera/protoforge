# Workbench design

Use the animated diagram idea from [Designed to Scale](https://designed-to-scale.vercel.app/) for signal legibility. Only its JavaScript fallback was available during review. This layout is an original proposal based on the product brief.

- **Top bar** shows project name, build state, Run, Pause, Step and Reset. Show virtual time and playback ratio together.
- **Left library** offers search, categories and draggable parts with compact isometric silhouettes. Click or keyboard selection also places a part at the viewport center.
- **Center** is an unbounded plane with a faint adaptive dot grid. Use high-contrast labels, shallow isometric depth and flat, precise pin anchors. Prioritize legibility over texture. Zoom around the pointer, pan with Space and drag, fit selection and return to origin. Cull offscreen objects.
- **Right pane** switches between sketch and selection properties. Preserve editor cursor and scroll. Display units, pin aliases and model limitations. On narrow screens collapse side panes into drawers.
- **Bottom drawer** separates build diagnostics, serial and GPIO timeline. Clicking a diagnostic focuses the corresponding line, component or net. Show overflow and disconnected states.

Drag a body to move it. Select and press R to rotate a quarter turn. Start a wire at a pin, add optional bends, finish on a highlighted terminal or cancel with Escape. Pin hit targets stay usable across zoom. Preview the destination name and net merge. Moving a component preserves endpoints. Provide undo, redo, deletion and a keyboard pin list. Suppress canvas shortcuts while typing.

Use restrained teal pulses for observed transitions, steady labels for resolved levels and amber patterns for unknowns. Pulses indicate activity only. Do not imply propagation speed or current direction. LED light follows solved current. Reduced motion uses static badges. Provide focus outlines, textual status and a navigable component tree. Never use color as the only signal.

## Themes

Colors are tokens at the top of [style.css](../apps/web/src/style.css), written as `light-dark(light, dark)`. Use a token instead of a fixed color for anything drawn on a panel or directly on the canvas, including part labels outside the body. Part bodies keep their real colors in both themes. Check both themes before merging a visual change.

The theme follows the system until the user chooses. [theme.js](../apps/web/public/theme.js) applies a saved choice before the first paint and [theme.ts](../apps/web/src/workbench/theme.ts) handles the toggle. `light-dark()` needs Chrome 123, Firefox 120 or Safari 17.5.

## Code editor

[CodeEditor.tsx](../apps/web/src/editor/CodeEditor.tsx) is a native textarea with transparent text above a colored copy. This keeps the browser's undo, selection and accessibility. Both layers must share font, padding and tab size, so token styles may change color but not weight. [tokens.ts](../apps/web/src/editor/tokens.ts) splits lines by spelling and is display only.

Typing in a 1,500 line sketch stays within about 20 ms per key. At 6,000 lines it takes about 45 to 70 ms.
