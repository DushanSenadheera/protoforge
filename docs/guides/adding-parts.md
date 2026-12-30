# Adding a part

TypeScript lists every place that still needs an entry, so start with the kind and follow the errors from `npm run typecheck`.

1. **Electrical model.** Add the kind to `models` in [devices.ts](../../packages/core/src/devices.ts). A model adds resistors, diodes and closed contacts between its own terminals.

   ```ts
   thermostat({ value, join }) {
     if (value >= 25) join('1', '2')
   },
   ```

   Add the kind to `Actuator` or `Instrument` in the same file. If users can adjust it, add its range to `controls` instead. A range of 0 to 1 becomes a click toggle. Other ranges become a drag and a slider.

2. **Catalog entry.** Add the kind to `library` in [catalog.ts](../../packages/workspace/src/catalog.ts) with its name, size, terminal positions, categories, search keywords and help text. Terminal names must match the model. They are saved in project files, so choose them carefully.

3. **Artwork.** Add the kind to `artwork` in [Art.tsx](../../apps/web/src/art/Art.tsx). Artwork receives solved values as `ArtProps`. Use the [theme tokens](../ui.md#themes) for labels drawn outside the body. Mark the draggable or clickable area of an adjustable part with `data-adjust`.

4. **Optional reading.** Add an Inspector line to `readings` in [Inspector.tsx](../../apps/web/src/panels/Inspector.tsx).

5. **Tests and contract.** Test the model in [devices.test.ts](../../tests/unit/devices.test.ts) and describe its limits in [simulation.md](../simulation.md). A catalog test already places and solves every part. Update the part counts in [library.test.ts](../../tests/e2e/library.test.ts).

Powered sensor modules with VCC, GND and an output belong in [modules.ts](../../packages/core/src/modules.ts). Their output formula goes in `output`.

Parts that move over time, such as motors, advance in [motion.ts](../../packages/core/src/motion.ts) on virtual cycles.
