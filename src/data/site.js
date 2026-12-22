/**
 * Site-wide copy and contact details: everything on the page that isn't a
 * project, a skill, an organization, or the About content.
 */

export const profile = {
  name: "Riley Drake",
  emails: ["rileydrk123@gmail.com", "radrake@mun.ca"],
  github: "https://github.com/RileyDrk",
}

export const hero = {
  eyebrow: "Game development / Robotics / Computer vision",
  greeting: "I am",
  description:
    "A developer with a curious mind. Building software, exploring new places, and figuring things out along the way.",
  photoCaption: "Away from the keyboard",
}

/** Heading copy for each home section, in page order. `nav` is the menu label. */
export const sections = {
  projects: {
    nav: "Projects",
    label: "Projects",
    title: "Highlights from recent builds",
    intro: "Explore what I've been building. Open a card for the full story, or browse the complete collection.",
  },
  about: {
    nav: "About",
    label: "About",
    title: "A bit about me",
  },
  skills: {
    nav: "Skills",
    label: "Skills",
    title: "Reliable craft, room to grow",
    intro:
      "Technical foundations alongside the everyday strengths that help teams ship on time—communication, collaboration, and dependable follow-through.",
  },
  organizations: {
    nav: "Organizations",
    label: "Beyond the classroom",
    title: "Community & involvement",
    intro: "Communities where I contribute to software, collaborate with peers, and keep learning.",
  },
  contact: {
    nav: "Contact",
    label: "Contact",
    title: "Available for thoughtful opportunities",
    intro:
      "Roles, internships, collaborations, or a simple introduction—feel free to reach out and I'll reply when I can.",
  },
}

export const projectsPage = {
  label: "Project archive",
  title: "All projects",
  intro: "Every project in one place. Select a card for its complete write-up, screenshots, code snippets, and links.",
}
