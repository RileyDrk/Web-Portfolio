import { CloudSun, Gamepad2, Gauge, LayoutGrid, Monitor, Route, Search, Server } from "lucide-react"

/**
 * One entry per `icon` value used in src/data/projects.js.
 * Icon: shown on cards and project pages.
 * coverIcon / label / initials: the illustrated cover shown when a project has no image.
 */
export const projectIcons = {
  game: { Icon: Gamepad2, label: "Game design" },
  blokus: { Icon: LayoutGrid, label: "Game systems" },
  weather: { Icon: CloudSun, label: "Weather & forecasts" },
  telemetry: { Icon: Gauge, label: "Vehicle telemetry" },
  search: { Icon: Search, coverIcon: Route, label: "Search & discovery" },
  server: { Icon: Server, label: "Self-hosted systems" },
  portfolio: { Icon: Monitor, initials: "RD", label: "Design & development" },
}

export function projectIcon(key) {
  return projectIcons[key] ?? projectIcons.blokus
}
