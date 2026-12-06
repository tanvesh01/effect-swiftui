import { afterEach, beforeEach, expect, test } from "bun:test"
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { build } from "effect/ui/View"

const repo = resolve(import.meta.dir, "../..")
let scratch: string, adapter: string, swift: string
beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), "native-codegen-"))
  adapter = join(scratch, "test adapter")
  swift = join(adapter, "Sources/ExampleKit/Bindings.swift")
  mkdirSync(join(adapter, "node_modules"), { recursive: true })
  // As with an independently installed CLI, only the adapter can resolve Effect.
  copyFileSync(join(repo, "scripts/native-codegen.ts"), join(scratch, "codegen.ts"))
  symlinkSync(join(repo, "node_modules/effect"), join(adapter, "node_modules/effect"))
  symlinkSync(repo, join(adapter, "node_modules/effect-swiftui"))
  writeFileSync(join(adapter, "package.json"), JSON.stringify({ type: "module", effectSwiftUI: { module: "ExampleKit" } }))
})
afterEach(() => rmSync(scratch, { recursive: true, force: true }))

function generate(event: string, props = "S.Struct({ title: S.String, checked: S.Boolean })") {
  writeFileSync(join(adapter, "native-view.ts"), `import { Schema as S } from "effect"
export const name = "ReviewToggle"
export const props = ${props}
export const event = ${event}
`)
  return Bun.spawnSync([process.execPath, "codegen.ts", adapter], { cwd: scratch })
}

test("generated record builder carries typed props and events under the registration's wire name", async () => {
  const result = generate("S.Struct({ value: S.Boolean, reason: S.String })")
  expect(result.exitCode, result.stderr.toString()).toBe(0)
  const { ReviewToggle } = await import(join(adapter, "index.ts"))
  const props = { title: "Review", checked: false }
  const handler = (event: { value: boolean, reason: string }) => event.reason
  expect(build(ReviewToggle(props, handler), [])).toMatchObject({
    tag: "custom:ReviewToggle", props: { props }, handlers: { event: handler }
  })
  writeFileSync(join(adapter, "consumer.ts"), `import { ReviewToggle } from "./index.js"
ReviewToggle({ title: "Review", checked: false }, e => e.value && e.reason.toUpperCase())
// @ts-expect-error checked is required
ReviewToggle({ title: "Review" })
// @ts-expect-error the callback takes the record, not a boolean
ReviewToggle({ title: "Review", checked: true }, (checked: boolean) => checked)
// @ts-expect-error reason is a string, not a number
ReviewToggle({ title: "Review", checked: true }, e => e.reason.toFixed())
`)
  const types = Bun.spawnSync([join(repo, "node_modules/.bin/tsc"), "--noEmit", "--skipLibCheck", "--strict",
    "--exactOptionalPropertyTypes", "--module", "preserve", "--target", "es2022", "--allowJs", "consumer.ts"], { cwd: adapter })
  expect(types.exitCode, types.stdout.toString() + types.stderr.toString()).toBe(0)
  const bindings = readFileSync(swift, "utf8")
  expect(bindings).toContain('name: "ReviewToggle"')
  expect(bindings).toContain("public struct ReviewToggleEvent: Encodable")
  expect(bindings).toContain("public let nativeViews = [ReviewToggleRegistration]")
})

test("boolean events use Swift Bool", () => {
  const result = generate("S.Boolean")
  expect(result.exitCode, result.stderr.toString()).toBe(0)
  expect(readFileSync(swift, "utf8")).toContain("public typealias ReviewToggleEvent = Bool")
})

test("unsupported schemas fail without writing either binding", () => {
  for (const [event, props] of [
    ["S.String"], ["S.Struct({ reason: S.NonEmptyString })"], ["S.Record(S.String, S.Boolean)"],
    ["S.Boolean", "S.Struct({ checked: S.optionalKey(S.Boolean) })"],
    ["S.Boolean", "S.Struct({ title: S.Trim })"], ["S.Boolean", "S.Struct({ data: S.Struct({}) })"],
    ["S.Boolean", "S.Struct({}).check(S.makeFilter(() => false))"]
  ]) {
    expect(generate(event, props).exitCode, props ?? event).not.toBe(0)
    expect(existsSync(swift)).toBe(false)
    expect(existsSync(join(adapter, "index.ts"))).toBe(false)
  }
})
