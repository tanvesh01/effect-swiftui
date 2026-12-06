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
const previews = Object.fromEntries(
  [...Object.entries(pkg.dependencies), ...Object.entries(pkg.devDependencies), ...Object.entries(pkg.overrides)]
    .filter(([, spec]) => spec.startsWith("https://pkg.pr.new/"))
)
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
  { name: "@effect/ui upstream commit", re: /upstream commit `(\w+)`/g, want: pkg.dependencies["@effect/ui"].split("@").pop() },
  { name: "Swift tools version", re: /Swift tools (\d+\.\d+)/g, want: swiftTools },
  ...Object.entries(previews).map(([name, spec]) => ({
    name: `${name} preview`,
    re: new RegExp(`pkg\\.pr\\.new/Effect-TS/ui/${name.replace("/", "\\/")}@(\\w+)`, "g"),
    want: spec.slice(spec.lastIndexOf("@") + 1)
  }))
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

// Pins these files must keep; a rewrite must not silently drop them.
const required = [
  ["README.md", `effect-swiftui@${version} effect-swiftui-init`],
  ["README.md", `Bun ${bun}`],
  ["docs/docs/quickstart.mdx", `effect-swiftui@${version} effect-swiftui-init`],
  ["docs/docs/quickstart.mdx", pkg.dependencies["@effect/ui"]],
  ["scripts/starter/project.pbxproj", `version = "STARTER_VERSION"`]
]
for (const [file, text] of required) {
  if (!read(file).includes(text)) errors.push(`${file}: missing ${JSON.stringify(text)}`)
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
    const missing = pages.filter(page => !listed.includes(page))
    const extra = listed.filter(page => !pages.includes(page))
    errors.push(`${llms}: page index does not match docs/docs.json navigation` +
      (missing.length ? `\n  missing: ${missing.join(", ")}` : "") +
      (extra.length ? `\n  extra: ${extra.join(", ")}` : "") +
      (!missing.length && !extra.length ? "\n  same pages, different order" : ""))
  }
}

if (errors.length) {
  console.error(errors.join("\n"))
  process.exit(1)
}
console.log(`Pins match package.json ${version}${llms ? "; llms.txt matches docs.json" : ""}.`)
