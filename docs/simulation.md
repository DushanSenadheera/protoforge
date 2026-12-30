# Simulation and component contract

## Deterministic execution

Target one ATmega328P at 16 MHz. Use integer CPU cycles, a stable event queue ordered by requested cycle then sequence, and an explicit cycle limit within safe integer precision. Reject invalid timestamps. At reset initialize board, drives and nets before the first instruction.

1. At each instruction boundary apply due stimuli in order and settle electrical changes. Record actual application cycle for interactive events.
2. Execute one AVR8js instruction and service emulator clock events and interrupts per the pinned library contract. Instantiate ports B/C/D and Timer0 for Arduino timekeeping. Add USART0 for serial. Verify additional timers before claiming PWM.
3. Collect changed drive modes and values, including peripheral overrides. Resolve dirty networks, update input levels through the emulator and repeat until stable. Halt on unresolved feedback after 32 passes with affected nets and cycle. Preserve ordered GPIO events even if display frames coalesce.
4. Publish traces and advance. Yield between bounded batches for browser controls. Wall time controls pacing only. Pause freezes cycles. Step includes settlement. Replay uses identical artifacts, model versions and applied events.

This is instruction-boundary co-simulation. No promise of sub-instruction timing. Reject unsupported features when detected and display the tested peripheral list even when automatic detection is impossible.

## Registry

A versioned definition declares type ID, parameter validation, stable local pin IDs, electrical capabilities, conductive groups, model factory and view key. Keep local anchor coordinates in view metadata. Models supply primitive branches or drives and consume solved values. Register trusted modules only. Projects contain data, never executable plugins.

| Part             | Electrical contract                                                                                                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uno R3           | Implicit power. GND pins common, 5V ideal. D0–7 map to PD0–7, D8–13 to PB0–5, A0–5 to PC0–5 as digital pins. Inputs high impedance, optional nominal 30 kΩ pull-up to 5 V. Outputs ideal 0 or 5 V. Label reserved or unmodeled pins. Exclude onboard LED and USB circuitry from external load model. |
| Resistor         | Two interchangeable terminals. Finite positive resistance in ohms. Reject zero and invalid values.                                                                                                                                                                                                   |
| Red LED          | A and K. Proposed piecewise linear model, current in amperes equals max(0, (VA − VK − 2 V) / 10 Ω). Indicate on at 1 mA. Display actual current and flag above 20 mA as a model warning. No thermal or breakdown behavior.                                                                           |
| Momentary button | Four pins in two permanent pairs. Press joins pairs, release separates them. Record both edges. No bounce by default.                                                                                                                                                                                |
| Breadboard       | Explicit per-layout hole groups. For a split-rail layout, each five-hole strip is independent across the trench and each rail segment is distinct. Expose groups on hover.                                                                                                                           |
| Jumper           | Ideal conductor between terminals. Bends and crossings create no junction. Shared terminal IDs make a junction.                                                                                                                                                                                      |

## Electrical limits and solver choice

Merge ideal conductors, breadboard groups and closed contacts by union-find. Rebuild after removal or release so nets can split. Use sorted terminal IDs for reproducibility. Preserve resistor and LED branches. A direct conflict between ideal sources stops simulation with a short diagnostic. Treat undriven islands as floating. Never report a floating input as a measured low. Flag it and use a documented deterministic emulator fallback of low. Use nominal digital thresholds at or below 1.5 V and at or above 3 V. Flag intermediate levels and retain previous input, initially low.

For the spike support a single series path of resistors and one LED between known drives, either polarity and either drive direction. Traverse connectivity, sum resistance and include LED slope resistance. Open paths carry zero current. Diagnose unsupported branching explicitly. For MVP evaluate nodal DC analysis with fixed source voltages, resistor conductances and iterative LED conduction states. Check current balance, singular systems, ambiguous floating nodes and convergence limits. Do not publish stale solutions on failure. Treat these values as educational approximations. Exclude analog transients, capacitance, power integrity and damage prediction.

**Separate solver study.** Compare a small typed nodal solver and maintained circuit libraries on reference accuracy, deterministic ordering, singular-node diagnostics, license and worker cost. Prefer the simplest passing option.

**Separate ngspice study.** Evaluate [ngspice](https://ngspice.sourceforge.io/) offline as a reference for DC sweeps with matching device equations. Independently assess native service isolation versus WebAssembly build reproducibility, binary size, startup, model licenses and time synchronization before any runtime use. No runtime dependency proposed.

## Phase 3 implementation

The series traversal is retired. The solver merges jumpers, breadboard strips and closed contacts, fixes ideal drives, and stamps resistor conductances and 30 kΩ pull-ups into a nodal matrix. An active red LED contributes a 2 V drop and 10 Ω slope resistance. Partial-pivot elimination solves the linearized circuit. Conduction states are updated until stable with a 64-pass ceiling. The solver rejects direct conflicts, singular matrices, nonfinite results, current imbalance above 100 nA at unknown nodes and nonconvergence. Resistors must be in the range 0.001 Ω to 10 GΩ.

A numerical reference of 1 pS is added only to undriven islands. Input classification excludes LED branches with zero measured current when checking connectivity to known drives. Solved levels feed AVR8js port inputs after drive or switch changes. The current component set has no instantaneous active feedback devices. Firmware observes inputs on subsequent instructions. The implementation has no transient integration or general SPICE support.

One worker handles each run. Live button edges are applied at the next available instruction boundary between worker batches. Their applied cycles and array order form the replay schedule. Replay stops instruction batches before the next scheduled stimulus. Step uses a one-cycle advance limit and finishes the current instruction. USART0 transmission callbacks record cycle and byte, independently of display batching. Timestamps reflect the emulator callback, with no physical USB transport model.

## Library additions · model version 1

The netlist optionally includes additional devices. Each device contributes DC branches, ideal conductor joins or a measurement. Analog inputs A0–A5 pass their solved voltages to the AVR8js ADC, with a zero fallback for floating pins. The supplied example uses the default 5 V reference. No sampling capacitor, noise or sensor delay is modeled.

| Part                    | Model                                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Potentiometer           | 10 kΩ linear track split at W. At 0% W joins terminal 1 and at 100% W joins terminal 2.                                                                |
| Photoresistor           | Nominal LDR curve of 10 kΩ at 100 lx, scaling with illuminance to the power −0.7 and capped at 1 MΩ in darkness.                                       |
| Thermistor              | NTC beta approximation using 3950 K and 10 kΩ at 25 °C.                                                                                                |
| Slide switch            | Ideal SPDT. C joins A or B. No bounce.                                                                                                                 |
| RGB LED                 | Three branches share cathode K. Nominal drops of 2.0, 2.2 and 3.1 V for red, green and blue with 10 Ω slope resistance. Display color is illustrative. |
| Diode                   | Piecewise linear silicon approximation with 0.7 V drop and 1 Ω slope. Stripe denotes K. Excluded from LED current.                                     |
| Voltmeter               | Ideal differential reading, positive terminal minus negative terminal. Floating readings are unavailable.                                              |
| 5 V terminal and ground | Aliases of the implicit Uno supply rails. No independent supply or current limit.                                                                      |

Adjustable parts store an integer starting value. During a run, Inspector changes become ordered, cycle-stamped input events and replay alongside button events. A fresh run uses the starting values. Stopped edits set new starting values and clear the prior recording. Existing version 1 projects need no conversion.

## Workbench behavior and electrical readings

Timer0, Timer1 and Timer2 are provided by AVR8js. The RGB fixture reads A0, drives PWM on D9–D11 and sets D13. The visual ON and L indicators follow the modeled rail and D13 level. Board reset recreates the worker and starts the same flash from cycle zero with initial control positions. It does not model physical reset timing or retain EEPROM.

The paced worker integrates each LED branch current against elapsed CPU cycles between drive changes and publishes a mean per nominal 10 ms batch. The light appearance and LED meter use that mean. The solver evaluates feedback on each transition, including individual PWM edges. The GPIO log keeps edge times and instantaneous LED totals. Terminal voltages and branch power show the last settled state. Resistors, diodes and variable resistances report current magnitude and absorbed power. The two potentiometer track segments report maximum branch magnitude and combined power. Net voltage is meaningful for an ideal wire, but branch current cannot be uniquely assigned to arbitrary parallel ideal wires.

A peak above 20 mA per LED channel or 250 mW per fixed resistor raises a persistent educational warning for the current run. No current limiting, thermal dynamics, failure, reverse breakdown, sensor inertia, supply sag or optical calibration is simulated. Board markings and noninteractive mechanical details are illustrative.

Without an Uno, supply and ground terminals provide fixed DC references. The worker advances a virtual stimulus clock without executing instructions. Input recording and replay retain cycle order. Ideal wires and the two five-hole groups in each mini breadboard column are explicit connections. Geometry never creates a hidden electrical connection.

## Motion, switching and instruments · model version 1

The motion adapter samples solved terminal voltages on electrical transitions and advances positions using elapsed AVR cycles. Playback, pause and replay share the same virtual clock. These are educational models with nominal values selected for the simulator.

| Item                   | Electrical and interaction model                                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Micro servo            | V+ relative to GND must reach 4.5 V. A SIG pulse above the 3 V threshold commands 0–180° over 1–2 ms. Accept widths from 0.5 to 2.5 ms and clamp the target. Travel limit 500°/s. Fixed 500 Ω supply load. Holds the last target until power loss. |
| DC gearmotor           | 50 Ω equivalent load. No-load shaft speed is 12 rpm per signed volt. No inertia, back EMF or stall modeling.                                                                                                                                       |
| 5 V relay              | Coil A1–A2 is 125 Ω. At 28 mA the ideal COM contact transfers from NC to NO. Contact topology is recalculated until stable, with an error after 16 passes. No contact bounce, hysteresis or coil transient.                                        |
| Joystick               | Two 10 kΩ divider tracks with center-return canvas interaction and persistent Inspector positions. The packed input value is X + 101 × Y with each axis in 0–100. SW closes to GND while pressed.                                                  |
| Reed and tilt switches | Ideal dry contacts. The reed switch closes with the virtual magnet present. Tilt closes at +30° and above.                                                                                                                                         |
| Force sensor           | Nominal resistance of 1 MΩ divided by (1 + 10 × force in N), adjustable from 0 to 100 N.                                                                                                                                                           |
| Seven-segment display  | Eight independently solved red LED branches a through g and dp share K. Give each active segment a series resistor.                                                                                                                                |
| Ammeter                | 0.1 Ω shunt. Signed milliamps from + to −. Insert in series. No fuse or range protection.                                                                                                                                                          |
| Logic probe            | High impedance referenced to global ground. LOW at or below 1.5 V, HIGH from 3 V, ? in between and Z when floating.                                                                                                                                |

## Beginner modules v1

Projects keep schema v1. New device kinds use existing IDs, terminal names and integer stimulus values. Older clients will reject unknown kinds. The module model uses a 1 kΩ supply load and 100 kΩ input pulldowns on IN and TRIG. A module requires at least 4.5 V across VCC and GND. Unpowered sensor outputs float. Powered outputs are ideal sources relative to local ground, limited by VCC. Supply and signal nets are solved together with a bounded settling loop. These are nominal educational models without calibration, noise, warm-up or realistic actuator load curves.

| Kind                                 | Interface and behavior                                                                                                                                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| temperature                          | −20 to 100 °C, OUT = 0.5 V + 10 mV/°C                                                                                                                                                                                 |
| humidity, soil, rain, water, ambient | Increasing 0–100% maps to 0–5 V. Humidity uses analog OUT without a digital sensor protocol.                                                                                                                          |
| pir                                  | User-controlled motion drives OUT to 3.3 V, idle drives 0 V.                                                                                                                                                          |
| ranger                               | TRIG ≥3 V for at least 160 Uno cycles. The falling edge latches 2–400 cm. After 200 µs, ECHO rises for 58 µs per cm. Busy triggers are ignored. The worker schedules edges in virtual time at instruction boundaries. |
| lamp, buzzer                         | IN ≥3 V relative to GND activates a powered module. Audio is an optional browser indication at 1.2 kHz.                                                                                                               |

The dashboard reads complete numeric key=value lines from the serial buffer and plots up to 48 samples per series for 12 keys. Each sparkline scales independently by sample order. Rendering and audio never feed back into simulation.
