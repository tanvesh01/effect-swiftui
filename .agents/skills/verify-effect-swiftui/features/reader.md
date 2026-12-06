# Read a notebook document

Change the open document in the Travel Notebook reader without editing any notes.

## Sub-features

- Open a task queue document.
- Open a recent Inbox note.

## How to get to it (user POV)

Open Travel Notebook on My Mac. Click `Postcards from Naples` in Tasks, then `A reply from the rifugio` under Recent Inbox notes.

## Driving it with run.sh

Preconditions: built-in sample documents, default Tasks selection, and no server on port 47831.

Run `scripts/run.sh notebook` from the skill directory. Start with `model.documentID` equal to `alpine-trip` and the itinerary's `Trip planner` visible. Dispatch `OpenedDocument` for `naples`, then `OpenedInboxNote` for `hut-reply`. Require each ID in the root model and the corresponding native reader text: `I still have the paper bag from that first sfogliatella.` then `Ask which nights still have two bunks together.` This starts at the root message handler, not the queue or Inbox button.

## Gotchas

The note title is already visible on its button. Require text from the reader, not the button title. The disconnected banner is expected offline; this journey does not verify synchronized tasks.
