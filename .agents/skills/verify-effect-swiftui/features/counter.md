# Increment the counter

Press the starter button once to increment the number on that button.

## Sub-features

- Display the initial count and update it after a press.

## How to get to it (user POV)

Launch the generated app. Click `Count: 0` in the main window.

## Driving it with run.sh

Preconditions: a fresh starter process and GUI permissions from doctor.

Run `scripts/run.sh counter` from the skill directory. Require DevTools to apply `Count` to `/App`, change `model.count` from 0 to 1, and show `Count: 1` on the native button. Compare `before.png` and `after.png`. Use `scripts/run.sh counter-click` only to check the button wiring itself.

## Gotchas

The repository's `EffectCounter` sample is not the generated starter.
