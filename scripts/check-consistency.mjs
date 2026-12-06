// Checks that user-facing version pins match package.json and, when given a
// built llms.txt, that its page index matches docs/docs.json navigation.
//
//   node scripts/check-consistency.mjs [path/to/llms.txt]
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

const root = join(import.meta.dirname, "..")
const read = file => readFileSync(join(root, file), "utf8")
const pkg = JSON.parse(read("package.json"))
const errors = []

const version = pkg.version
const effect = pkg.devDependencies.effect
const bun = pkg.packageManager.replace(/^bun@/, "")
const uiCommit = pkg.dependencies["@effect/ui"].split("@").pop()
const swiftTools = read("Package.swift").match(/^\/\/ swift-tools-version: *([\d.]+)/)?.[1]

// Each rule: a regex whose first group is a pin, and the value it must equal.
const rules = [
  { name: "effect-swiftui npm version", re: /effect-swiftui@(\d[\w.-]*)/g, want: version },
  { name: "Swift package exact version", re: /exact: "(\d[\w.-]*)"/g, want: version },
  { name: "Xcode exact version", re: /Exact Version: (\d[\w.-]*)/g, want: version },
  { name: "release tag clone", re: /--branch (\d[\w.-]*)/g, want: version },
  { name: "release tag source link", re: /effect-swiftui\/(?:blob|tree)\/(\d[\w.-]*)\//g, want: version },
  { name: "effect version", re: /(?<![\w/-])effect@(\d[\w.-]*)/g, want: effect },
  { name: "Bun version", re: /\bBun (\d+\.\d+\.\d+)/g, want: bun },
  { name: "Effect SwiftUI version", re: /Effect SwiftUI (\d+\.\d+\.\d+)/g, want: version },
  { name: "Effect UI commit", re: /Effect UI commit `(\w+)`/g, want: uiCommit },
  { name: "@effect/ui preview", re: /pkg\.pr\.new\/Effect-TS\/ui\/@effect\/ui@(\w+)/g, want: uiCommit },
  { name: "Swift tools version", re: /Swift tools (\d+\.\d+)/g, want: swiftTools },
]

const starter = readdirSync(join(root, "scripts/starter")).map(file => `scripts/starter/${file}`)
const files = ["README.md", "AGENTS.md", "CONTRIBUTING.md", ".github/drafts/quickstart-feedback-issue.md", "docs/docs/quickstart.mdx", ...starter]
for (const file of files) {
  const text = read(file)
  for (const { name, re, want } of rules) {
    for (const match of text.matchAll(re)) {
      if (match[1] !== want) {
        const line = text.slice(0, match.index).split("\n").length
        errors.push(`${file}:${line}: ${name} is ${match[1]}, package.json has ${want}`)
      }
    }
  }
}

const llms = process.argv[2]
if (llms) {
  const pages = []
  const walk = items => {
    for (const item of items) typeof item === "string" ? pages.push(item) : walk(item.pages ?? item.groups ?? [])
  }
  walk(JSON.parse(read("docs/docs.json")).navigation.tabs)
  const index = readFileSync(llms, "utf8").split("## Page index")[1]?.split(/\n## /)[0] ?? ""
  const listed = [...index.matchAll(/\]\(https:\/\/tanvesh01\.github\.io\/effect-swiftui\/(.+?)\.md\)/g)].map(m => m[1])
  if (listed.join("\n") !== pages.join("\n")) {
    errors.push(`${llms}: page index does not match docs/docs.json\n  llms.txt:  ${listed.join(", ")}\n  docs.json: ${pages.join(", ")}`)
  }
}

if (errors.length) {
  console.error(errors.join("\n"))
  process.exit(1)
}
console.log(`Pins match package.json ${version}${llms ? "; llms.txt matches docs.json" : ""}.`)
