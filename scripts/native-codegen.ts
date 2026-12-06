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
const declaration = await import(pathToFileURL(join(root, "native-view.ts")).href)
const name = identifier(declaration.name, "native-view.ts name")
// Match the author's primitive schemas, not a second copy shipped with the CLI.
const Schema: typeof import("effect/Schema") = await import(Bun.resolveSync("effect/Schema", root))

function record(schema: unknown, label: string) {
  if (!Schema.isSchema(schema) || !("fields" in schema) || schema.ast._tag !== "Objects" ||
      schema.ast.checks || schema.ast.encodingChecks || schema.ast.encoding || schema.ast.context ||
      schema.ast.annotations || schema.ast.indexSignatures.length) {
    throw new Error(`${label} must be a plain Schema.Struct with required Schema.String or Schema.Boolean fields`)
  }
  const fields = schema.fields as Record<PropertyKey, unknown>
  return Reflect.ownKeys(fields).map(key => {
    const field = identifier(key, `${label} field ${String(key)}`)
    const type = fields[key] === Schema.String ? "String" : fields[key] === Schema.Boolean ? "Bool" : undefined
    if (!type) throw new Error(`${label}.${field} must be a required Schema.String or Schema.Boolean`)
    return `    public let \`${field}\`: ${type}`
  })
}

function struct(type: string, protocol: string, fields: string[]) {
  return [`public struct ${type}: ${protocol} {`, ...fields, "}"].join("\n")
}

const props = struct(`${name}Props`, "Decodable", record(declaration.props, "props"))
const event = declaration.event === Schema.Boolean ? `public typealias ${name}Event = Bool` :
  struct(`${name}Event`, "Encodable", record(declaration.event, "event"))

const header = "// Generated from native-view.ts. Do not edit."
const ts = `${header}
import { defineNativeView } from "effect-swiftui"
import type { props, event } from "./native-view.js"

const builder = defineNativeView<typeof props.Type, typeof event.Type>("${name}")
export { builder as ${name} }
`
const swift = `${header}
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

const sources = join(root, "Sources", module)
mkdirSync(sources, { recursive: true })
writeFileSync(join(sources, "Bindings.swift"), swift)
writeFileSync(join(root, "index.ts"), ts)
