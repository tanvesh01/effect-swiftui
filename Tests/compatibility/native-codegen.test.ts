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

function service(input: string, output: string) {
  writeFileSync(join(adapter, "package.json"), JSON.stringify({ type: "module", effectSwiftUI: { module: "ExampleKit", kind: "service" } }))
  writeFileSync(join(adapter, "native-service.ts"), `import { Schema as S } from "effect"
export const name = "Analyze"
export const input = ${input}
export const output = ${output}
`)
  return Bun.spawnSync([process.execPath, "codegen.ts", adapter], { cwd: scratch })
}

function checkConsumer(source: string) {
  writeFileSync(join(adapter, "consumer.ts"), source)
  const types = Bun.spawnSync([join(repo, "node_modules/.bin/tsc"), "--noEmit", "--skipLibCheck", "--strict",
    "--exactOptionalPropertyTypes", "--module", "preserve", "--target", "es2022", "--allowJs", "consumer.ts"], { cwd: adapter })
  expect(types.exitCode, types.stdout.toString() + types.stderr.toString()).toBe(0)
}

test("generated record builder carries typed props and events under the registration's wire name", async () => {
  const result = generate("S.Struct({ value: S.Boolean, reasons: S.Array(S.String), score: S.Number })",
    "S.Struct({ title: S.String, weights: S.Array(S.Array(S.Number)) })")
  expect(result.exitCode, result.stderr.toString()).toBe(0)
  const { ReviewToggle } = await import(join(adapter, "index.ts"))
  const props = { title: "Review", weights: [[0.5]] }
  const handler = (event: { reasons: readonly string[] }) => event.reasons[0]
  expect(build(ReviewToggle(props, handler), [])).toMatchObject({
    tag: "custom:ReviewToggle", props: { props }, handlers: { event: handler }
  })
  checkConsumer(`import { ReviewToggle } from "./index.js"
const props = { title: "Review", weights: [[0.5]] } as const
ReviewToggle(props, e => e.value && e.reasons[0].toUpperCase() + e.score.toFixed())
// @ts-expect-error weights is required
ReviewToggle({ title: "Review" })
// @ts-expect-error weights contains nested arrays of numbers
ReviewToggle({ title: "Review", weights: [2] })
// @ts-expect-error reason elements are strings, not numbers
ReviewToggle(props, e => e.reasons[0].toFixed())
`)
  const bindings = readFileSync(swift, "utf8")
  expect(bindings).toContain('name: "ReviewToggle"')
  expect(bindings).toContain("`weights`: [[Double]]")
  expect(bindings).toContain("public struct ReviewToggleEvent: Encodable")
  expect(bindings).toContain("`score`: Double")
  expect(bindings).toContain("`reasons`: [String]")
  expect(bindings).toContain("public let nativeViews = [ReviewToggleRegistration]")
})

test("boolean events use Swift Bool", () => {
  const result = generate("S.Boolean")
  expect(result.exitCode, result.stderr.toString()).toBe(0)
  expect(readFileSync(swift, "utf8")).toContain("public typealias ReviewToggleEvent = Bool")
})

test("service adapters expose a typed operation and matching Swift registration", () => {
  const result = service("S.Struct({ weights: S.Array(S.Array(S.Number)), scale: S.Number })",
    "S.Struct({ flags: S.Array(S.Boolean), score: S.Number })")
  expect(result.exitCode, result.stderr.toString()).toBe(0)
  checkConsumer(`import { Analyze } from "./index.js"
import { Effect } from "effect"
Effect.gen(function*() {
  const result = yield* Analyze({ weights: [[1.5]], scale: 2 })
  const flag: boolean = result.flags[0]
  result.score.toFixed()
  // @ts-expect-error the operation returns boolean elements
  result.flags[0].toFixed()
})
// @ts-expect-error missing required scale
Analyze({ weights: [[]] })
// @ts-expect-error sparse arrays are not numeric matrices
Analyze({ weights: [[1,,3]], scale: 2 })
`)
  const bindings = readFileSync(swift, "utf8")
  expect(bindings).toContain("public struct AnalyzeInput: Decodable")
  expect(bindings).toContain("`weights`: [[Double]]")
  expect(bindings).toContain("public struct AnalyzeOutput: Encodable")
  expect(bindings).toContain("`flags`: [Bool]")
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

test.each([
  ["S.Array(S.String)", "S.Struct({})"],
  ["S.Struct({})", "S.Boolean"],
  ["S.Struct({ a: S.Array(S.UndefinedOr(S.Number)) })", "S.Struct({})"],
  ["S.Struct({ a: S.Array(S.Number).check(S.isMinLength(1)) })", "S.Struct({})"],
  ["S.Struct({})", "S.Struct({ a: S.optionalKey(S.Array(S.Number)) })"],
  ["S.Struct({})", "S.Struct({ a: S.Array(S.Array(S.Trim)) })"],
  ["S.Struct({})", "S.Struct({ a: S.NonEmptyArray(S.Number) })"],
  ["S.Struct({ a: S.Tuple([S.String]) })", "S.Struct({})"]
])("unsupported service schemas fail without output: %s → %s", (input, output) => {
  expect(service(input, output).exitCode).not.toBe(0)
  expect(existsSync(swift)).toBe(false)
  expect(existsSync(join(adapter, "index.ts"))).toBe(false)
})
