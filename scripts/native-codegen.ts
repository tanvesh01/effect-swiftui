#!/usr/bin/env bun
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const [directory, ...extra] = process.argv.slice(2)
if (!directory || extra.length) {
  console.error("Usage: effect-swiftui-codegen <adapter-dir>")
  process.exit(64)
}

function identifier(value: unknown, label: string): string {
  if (typeof value !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(value) || value === "_") {
    throw new Error(`${label} must be an ASCII identifier`)
  }
  return value
}

const root = resolve(directory)
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const module = identifier(pkg.effectSwiftUI?.module, "package.json effectSwiftUI.module")
const kind = pkg.effectSwiftUI.kind === undefined ? "view" : pkg.effectSwiftUI.kind
if (kind !== "view" && kind !== "service") throw new Error("effectSwiftUI.kind must be view or service")
const file = `native-${kind}.ts`
const declaration = await import(pathToFileURL(join(root, file)).href)
const name = identifier(declaration.name, `${file} name`)
// Match the author's primitive schemas, not a second copy shipped with the CLI.
const Schema: typeof import("effect/Schema") = await import(Bun.resolveSync("effect/Schema", root))

function plain(ast: import("effect/SchemaAST").Arrays | import("effect/SchemaAST").Objects) {
  return !ast.checks && !ast.encodingChecks && !ast.encoding && !ast.context && !ast.annotations
}

function swiftType(schema: unknown, label: string): string {
  if (schema === Schema.String) return "String"
  if (schema === Schema.Boolean) return "Bool"
  if (schema === Schema.Number) return "Double"
  if (Schema.isSchema(schema) && "value" in schema && schema.ast._tag === "Arrays" && plain(schema.ast) &&
      !schema.ast.isMutable && schema.ast.elements.length === 0 && schema.ast.rest.length === 1 &&
      Schema.isSchema(schema.value) && schema.ast.rest[0] === schema.value.ast) {
    return `[${swiftType(schema.value, `${label}[]`)}]`
  }
  throw new Error(`${label} must be a required Schema.String, Boolean, Number or plain Array of supported values`)
}

function record(schema: unknown, label: string) {
  if (!Schema.isSchema(schema) || !("fields" in schema) || schema.ast._tag !== "Objects" ||
      !plain(schema.ast) || schema.ast.indexSignatures.length) {
    throw new Error(`${label} must be a plain Schema.Struct with required fields`)
  }
  const fields = schema.fields as Record<PropertyKey, unknown>
  return Reflect.ownKeys(fields).map(key => {
    const field = identifier(key, `${label} field ${String(key)}`)
    const type = swiftType(fields[key], `${label}.${field}`)
    return `    public let \`${field}\`: ${type}`
  })
}

function struct(type: string, protocol: string, fields: string[]) {
  return [`public struct ${type}: ${protocol} {`, ...fields, "}"].join("\n")
}

const header = `// Generated from ${file}. Do not edit.`
let ts: string, swift: string
if (kind === "service") {
  const input = struct(`${name}Input`, "Decodable", record(declaration.input, "input"))
  const output = struct(`${name}Output`, "Encodable", record(declaration.output, "output"))
  ts = `${header}
import { defineNativeService } from "effect-swiftui/service"
import type { input, output } from "./native-service.js"

const operation = defineNativeService<typeof input.Type, typeof output.Type>("${name}")
export { operation as ${name} }
`
  swift = `${header}
import EffectSwiftUI

${input}

${output}

@MainActor public let nativeServices = [NativeServiceRegistration(name: "${name}",
    call: call${name} as @MainActor (${name}Input) async throws -> ${name}Output)]
`
} else {
  const props = struct(`${name}Props`, "Decodable", record(declaration.props, "props"))
  const event = declaration.event === Schema.Boolean ? `public typealias ${name}Event = Bool` :
    struct(`${name}Event`, "Encodable", record(declaration.event, "event"))
  ts = `${header}
import { defineNativeView } from "effect-swiftui"
import type { props, event } from "./native-view.js"

const builder = defineNativeView<typeof props.Type, typeof event.Type>("${name}")
export { builder as ${name} }
`
  swift = `${header}
import EffectSwiftUI
import SwiftUI

${props}

${event}

@MainActor public let ${name}Registration = NativeViewRegistration(name: "${name}") {
    props, emit in
    make${name}(props as ${name}Props) { (event: ${name}Event) in emit(event) }
}

@MainActor public let nativeViews = [${name}Registration]
`
}

const sources = join(root, "Sources", module)
mkdirSync(sources, { recursive: true })
writeFileSync(join(sources, "Bindings.swift"), swift)
writeFileSync(join(root, "index.ts"), ts)
