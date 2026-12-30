# User guide

![The workbench with a running RGB mixer circuit](../images/workbench-light.png)

Start the workbench with `npm start` or [Docker](docker.md) and open http://127.0.0.1:4174/. See the [README](../../README.md) for setup.

A [hosted copy](netlify.md) has no **Compile sketch** button and no local test webhook. There, run the examples, load a HEX file or use an HTTPS webhook. Changed sketches and the multi-file example need a HEX file built elsewhere.

The layout has four areas: parts and examples on the left, the circuit in the center, **Code** and **Inspector** on the right, and monitors below. The moon or sun button in the top bar switches between light and dark. The theme follows your system until you choose one.

## Choosing a board

Use **Code → Board** or **Components → Boards & tools**. One board is active per project. Changing models preserves the sketch and matching pin names, clears the previous firmware and asks before removing incompatible wires. Undo restores the previous circuit. Example projects load their own board.

| Board                                                 | Simulation                                                                                                                                |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Uno R3, Uno Mini, original Uno WiFi Developer Edition | Arduino CLI + AVR8js, ATmega328P at 16 MHz. The WiFi edition uses the existing virtual gateway. Its ESP coprocessor is outside the model. |
| Classic Arduino Nano                                  | Arduino CLI + AVR8js, ATmega328P at 16 MHz. A6 and A7 support analog input only.                                                          |
| ESP32 DevKitC V4, ESP32-C3 DevKitM-1, ESP8266 D1 mini | Manual 3.3 V GPIO and DC circuit measurements. ESP compilation, CPU execution and radio services are unavailable.                         |

On an AVR board, choose **Compile sketch** after changing models, then **Run**. For a manual circuit open **ESP32 GPIO example** and choose **Run GPIO**. Select the board, open Inspector and change IO4 from Z (input) to High and Low. The lamp current follows the connected resistor and LED. The Pins tab shows measured voltages. The diagram uses GPIO numbers, simplified layouts and a subset of headers. Check the physical pinout before using hardware.

## Working with projects

The first visit opens an editable example. Run, pause, resume or stop from the header. Switching the built-in firmware to D8 replaces the source and HEX. With the original wiring the LED stays dark. Delete the D7 wire, then connect D8 to resistor terminal 1 and run again.

- Choose New for an empty workspace. Drag a part in or click to place it at the viewport center. A jumper is a connection tool. Click a pin, optionally click the plane for bends, then click the destination. Escape cancels. Tab and Enter also select pins.
- Drag a component to move it. Select it and press R to rotate. Delete removes a selected component and its attached wires or a single selected wire. Edit resistance in Inspector. Use Cmd/Ctrl+Z for undo and add Shift for redo outside text fields.
- Drag empty space to pan, hold Space to pan over parts, scroll to zoom, or choose Fit circuit. On small screens use the panel buttons around Workspace.
- Autosave keeps one project in the current browser and origin. Export JSON before changing browser or port. Open validates versions 1 and 2, geometry, IDs, endpoints and flash before replacing the project. Undo restores the previous design within a session.
- The console shows the newest 80 GPIO events. Animated marks highlight wires attached directly to high outputs. LED intensity follows current averaged over the playback batch. The ON indicator uses a 1 mA threshold. The meter sums LED branch currents. Select one LED to inspect its own current.

## Direct controls and measurements

Choose **RGB mixer example** and Run. Drag the dial vertically to mix red, green and blue through the compiled sketch. The Uno L light follows D13. Press the board’s red reset switch to start the sketch again. During playback you can hold the push button, click the slide switch handle or drag the face of either sensor vertically. Hold Shift for fine adjustment. Use Inspector to set starting values before running.

For a circuit without firmware, start blank, add a 5 V terminal and ground, and wire a resistor and LED between them. Run uses the passive DC solver when no board is present. The Code pane has no effect in that mode.

- Hover a pin to see its name and voltage. Hover a breadboard hole to highlight its connected strip. Crossing a wire or laying a component over a hole does not connect the pins. Explicitly wire the terminals.
- Click two pins or drag between them. Double-click a wire to add a bend, drag a bend to move it, and select a wire to change its color or straighten it.
- Select components to inspect solved terminal levels, branch measurements and power. Floating terminals have no defined voltage. Resistor and LED peak warnings remain until reset. These are modeled thresholds only.
- The default analog reference is 5 V. The display models PWM by averaging current over virtual time. Waveform edges in GPIO and the terminal voltage readings remain instantaneous.

## Try the interactive example

Choose **Button & serial example** at the bottom of Components. This replaces the open project and can be undone. Run, then hold and release the push button on the canvas. D2 uses INPUT_PULLUP. The sketch reads the pin, swaps D7 and D8, and writes Pressed or Released to Serial.

- **Pins** shows solved voltages. Floating inputs have a LOW fallback. A question mark indicates a voltage between 1.5 V and 3 V, where the preceding input state is retained.
- **Serial** shows the newest 4096 USART0 transmit bytes as text with the first byte time per line. There is no serial receive control.
- Pause and choose **Step** to execute one AVR instruction including clock and interrupt service. The display includes the cycle and program counter in words.
- **Replay** restarts the current firmware with recorded button changes at the original cycles. During replay live presses are disabled. Stop and Run to record again. Autosave and JSON include up to 4096 events. Overflow disables replay. Electrical and source edits clear the recording.

## Firmware workflow

The editor colors keywords, types, function calls, numbers, strings and comments. Colors follow spelling only and do not affect the build.

Use **Compile sketch** in Code for a reviewed sketch. It works on macOS with Apple silicon and in the [Docker setup](docker.md). The loopback server invokes Arduino CLI and replaces flash only on successful validation. Builds may be cancelled. Imported projects never compile automatically. Use `node apps/server/src/index.ts` instead of `npm start` to disable the build route. Keep this development server private. The compiler has no remote deployment or independent security review.

### Multiple source files

Open **Multi-file blink example** in Components, choose **Compile sketch** and press **Run**. Open the files under **Code → Sketch files** to explore the entry point, public declarations and implementation.

```text
sketch.ino
src/
  led/
    indicator.h
    indicator.cpp
```

- Use **New file** and enter a relative path like `src/sensors/light.cpp`. Missing folders are created automatically. **New folder** creates a directory under `src/`. Select a file or folder to rename, move or delete it. Update any affected `#include` lines yourself.
- Keep `setup()` and `loop()` in the sketch. Additional `.ino` files belong at the root. Use `.h`, `.hpp`, `.c` and `.cpp` at the root or inside `src/`. Include `<Arduino.h>` in C++ files that use Arduino functions. Include the example header from the sketch with `#include "src/led/indicator.h"`.
- Compile again after edits. The local compiler accepts 64 KiB of combined source and up to 96 additional files and folders. Download saves the open file. **Export project** saves the complete tree, circuit and firmware in JSON. Existing single-file projects open directly.

### Manual alternative

Code edits invalidate the current build. Download each source file, review it and reproduce its relative path inside a local folder named sketch. This needs the toolchain from `npm run setup`. From this repository compile only trusted code using the configured CLI. Replace the example directory below with the actual folder.

```sh
ARDUINO_DIRECTORIES_DATA="$PWD/.tools/data" .tools/arduino-cli compile --fqbn arduino:avr:uno --output-dir "$PWD/dist/custom" /path/to/sketch
```

Choose Load Uno HEX and select dist/custom/sketch.ino.hex without the bootloader. Imported HEX is structurally validated. Matching an externally built binary to the displayed source is the user's responsibility. Exported JSON includes source and HEX.

## Scope

One board per project supports branched resistor and red LED networks with ideal output drives and 30 kΩ input pull-ups. Mini breadboard holes A–E and F–J connect separately per column. Pressing a button joins the two internally connected pairs. The solver is an educational steady-state DC approximation. It excludes capacitance, damage, real supply limits and analog transients. The editor targets real-time playback and limits runs to one simulated hour, with a protective stop above 128 GPIO events per 10 ms batch. Files are limited to 2 MB, projects to 200 parts and 500 wires. Large designs have not been performance-qualified.

## Sensors and measurements

Select **Analog dial example** in Components and click Run. Move **Wiper** in Inspector. The voltmeter shows the voltage at A0 and Serial shows the sketch’s 10-bit analogRead result. Use the part category selector or search by name, LDR, NTC, SPDT, VCC or GND. Select a sensor or switch and use Inspector to adjust it. Settings edited before a run are the defaults. Changes during playback are recorded for Replay.

The [device models](../simulation.md) describe the nominal DC approximations. Use a fixed resistor and an LDR or thermistor as a divider with its midpoint on an analog input. Give each RGB LED channel its own series resistor and connect K to ground.

## Motion, switching and instruments

- **Joystick servo example** runs a compiled Uno sketch. Drag the stick horizontally during playback and release to center. Serial prints X and Y ADC readings. Inspector lets you keep a selected position and hold the SW contact. The sketch sends pulses on D9 without requiring an external library.
- **Magnetic motor example** is a standalone DC circuit. Click the reed switch to bring the magnet near or move it away. Check the relay contacts, motor motion and series ammeter.
- Find a tilt switch and force sensor under Inputs, a common-cathode seven-segment display under Outputs, and a logic probe and ammeter under Boards & tools. Each Inspector describes its terminals. The [model notes](../simulation.md) explain the approximations.

## Beginner IoT projects

Choose **Beginner IoT projects** in Components, select a project and press **Run**. Use the Inspector slider or motion button. Select a second sensor on the canvas to edit it. Open Code to change the sketch and rebuild after editing. The **Beginner IoT** category also lets you place the modules individually.

| Project               | Uno wiring beyond 5V and GND | Try this                                             |
| --------------------- | ---------------------------- | ---------------------------------------------------- |
| Room monitor          | Temperature A0, humidity A1  | Change the room temperature and watch both readings. |
| Motion alarm          | PIR D2, buzzer D7            | Click the dome. Enable sound if desired.             |
| Automatic night light | Light A0, lamp D7            | Lower brightness below 30%.                          |
| Plant care reminder   | Soil A0, lamp D7             | Lower moisture below 30%.                            |
| Flood warning         | Rain A0, water A1, buzzer D7 | Raise rain above 60% or water above 85%.             |
| Parking sensor        | TRIG D3, ECHO D2, buzzer D7  | Bring the target within 30 cm.                       |

Dashboard plots local serial readings. In your own sketch use `Serial.begin(9600);` in setup and print lines like `Serial.println("Light=80");`. No network or cloud service is involved. See the [module specifications](../simulation.md#beginner-modules-v1) for simulation limits.

## Virtual Wi-Fi and cloud webhooks

1. Open **Beginner IoT projects → Wi-Fi temperature station** and press **Run**.
2. In **Wi-Fi**, leave the webhook blank and click **Connect locally**. The server validates a POST and returns HTTP 204 without storing it. Change the A0 sensor to see new readings. The D7 lamp lights on success. Open **Serial** to see the sketch process replies.
3. For a real upload, disconnect and paste a trusted HTTPS webhook that accepts JSON from the browser. Check its hostname and click **Connect to cloud**. All numeric serial readings are shared with this destination. Use only sketches and endpoints you trust. URLs stay out of project exports and recordings. Disconnect or pause to end delivery.

The virtual adapter listens for newline-terminated numeric readings such as `Temperature=23`. It posts the most recent value per key, up to 12 keys per second, in a body like `{"readings":{"Temperature":23}}`. The sketch receives newline-terminated `WIFI CONNECTED`, `WIFI DISCONNECTED`, `HTTP 204` or `HTTP ERROR` messages via Serial. A successful endpoint may return the header `X-Protoforge-Command: 0` or `1`. This appends the digit to the status line, for example `HTTP 200 0`, to control the example lamp.

For browser uploads configure the receiver to allow the local app origin (normally http://127.0.0.1:4174, or the site address of a hosted copy), POST and the Content-Type header in its CORS preflight. Expose X-Protoforge-Command via Access-Control-Expose-Headers for commands. Redirects and browser credentials are disabled. Requests time out after eight seconds. HTTP ERROR may indicate a CORS issue, timeout or connectivity failure.

The adapter models a serial gateway. Actual radio propagation, ESP firmware, native WiFi.h APIs, MQTT and cloud account provisioning are outside this feature. Replay feeds recorded replies back at their original virtual cycles and sends no HTTP requests.
