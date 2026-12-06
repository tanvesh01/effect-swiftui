import { readFileSync } from "node:fs"

// Every case in this describe block, including its nested selection group.
// Source: https://github.com/Effect-TS/effect/blob/effect%404.2.0/packages/effect/test/ui/html/BrowserHost.test.ts#L358-L778
const pin = "4.2.0"
const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"))
if (pkg.devDependencies.effect !== pin) {
  throw new Error(`Reconcile the BrowserHost controlled-property cases with the new effect pin (inventory: effect@${pin}).`)
}
const cases = [
  ["native multiline editor: testControlledEditorRestoresRejectedDraftAndSubmitsCurrentText", "a field keeps the Model's value when update rejects what the user typed"],
  ["gap: select and unhandled text changes", "an ignored or unhandled change is put back"],
  ["native test: testBrowserHostControlledCheckbox", "a checkbox keeps the Model's state when update rejects the click"],
  ["web only: HTML form reset", "a form reset is put back to what the Model says"],
  ["native multiline editor: testFocusedDraftSurvivesEchoAndCompositionThenSubmitsOnce", "accepting what the user typed leaves the caret where it is"],
  ["gap: text selection", "a rejected edit puts back the selection it started from"],
  ["gap: text selection", "a normalized value keeps the caret with the text around it, and at the end"],
  ["native multiline editor: testFocusedDraftSurvivesEchoAndCompositionThenSubmitsOnce", "a value the Model pushes keeps a focused field's selection, clamped"],
  ["gap: text selection", "an edit the Model takes after it was put back gets its caret back"],
  ["gap: IME composition", "a rejected composition puts back the selection it started from after compositionend"],
  ["web only: HTML details toggle", "a details the browser toggled keeps its state until its toggle is sent"],
  ["web only: HTML details toggle", "a details the browser toggled is reset when the Model stops controlling it, and set when it takes it back"]
]
console.log(`effect/ui @ effect@${pin} — BrowserHost / controlled properties (not the entire web suite)`)
for (const [status, title] of cases) console.log(`  ${title} — ${status}`)
