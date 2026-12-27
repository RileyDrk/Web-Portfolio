/**
 * Site-wide copy and contact details: everything on the page that isn't a
 * project, a skill, an organization, or the About content.
 */

export const profile = {
  name: "Riley Drake",
  emails: ["rileydrk123@gmail.com", "radrake@mun.ca"],
  github: "https://github.com/RileyDrk",
  linkedin: "https://www.linkedin.com/in/riley-drk/",
}

export const hero = {
  /** Shown above the name like a shell prompt. */
  prompt: "riley@paradise:~$ whoami",
  eyebrow: "Game development | AI | Computer vision",
  description:
    "A student at Memorial University of Newfoundland who loves playing and making video games as well as experimenting with AI and computer vision.",
}

/** Heading copy for each home section, in page order. `nav` is the menu label. */
export const sections = {
  projects: {
    nav: "Projects",
    label: "cd ~/projects",
    title: "School and personal projects",
  },
  about: {
    nav: "About",
    label: "cd ~/about",
    title: "A bit about me",
  },
  skills: {
    nav: "Skills",
    label: "cd ~/skills",
    title: "Tools I have experience using",
  },
  organizations: {
    nav: "Organizations",
    label: "cd ~/community",
    title: "Community & involvement",
    intro: "Communities where I work with others to make some cool stuff.",
  },
  contact: {
    nav: "Socials",
    title: "My Socials",
    intro:
      "Open to collaborations or a simple introduction. Feel free to reach out and I'll reply when I can.",
  },
}

export const photosPage = {
  label: "ls ~/photos",
  title: "Photos",
  intro: "Places I've been, away from the keyboard.",
}

export const projectsPage = {
  label: "ls ~/projects",
  title: "All projects",
}
