import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { projects } from "../src/data/projects.js"
import { profile, sections } from "../src/data/site.js"
import { projectIcons } from "../src/lib/projectIcons.js"

test("every project uses an icon defined in projectIcons", () => {
  for (const project of projects) {
    assert.ok(projectIcons[project.icon], `${project.slug} uses unknown icon "${project.icon}"`)
  }
})

test("every home section has menu, label, and title copy, and a matching section id", () => {
  for (const [id, copy] of Object.entries(sections)) {
    for (const field of ["nav", "label", "title"]) {
      assert.ok(copy[field]?.trim(), `sections.${id}.${field} is empty`)
    }
    const file = `../src/sections/${id[0].toUpperCase()}${id.slice(1)}.jsx`
    const source = readFileSync(new URL(file, import.meta.url), "utf8")
    assert.match(source, new RegExp(`id="${id}"`), `${file} should render id="${id}"`)
  }
})

test("contact details are well formed", () => {
  assert.ok(profile.emails.length > 0)
  for (const email of profile.emails) assert.match(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/)
  assert.match(profile.github, /^https:\/\/github\.com\/[\w-]+$/)
})
