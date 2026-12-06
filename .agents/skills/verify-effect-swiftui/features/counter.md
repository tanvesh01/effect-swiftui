# Increment the counter

Press the starter button once to increment the number on that button.

## Sub-features

- Display the initial count and update it after a press.

## How to get to it (user POV)

Launch the generated app. Click `Count: 0` in the main window.

## Driving it with run.sh

Preconditions: a fresh starter process and GUI permissions from doctor.

Run `scripts/run.sh counter` from the skill directory. The log must show a press on `Count: 0` and discovery of `Count: 1` in the same PID. Compare `before.png` and `after.png`.

## Gotchas

The repository's `EffectCounter` sample is not the generated starter.
