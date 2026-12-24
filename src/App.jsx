import { useEffect } from "react"
import Navbar from "./components/Navbar"
import Footer from "./components/Footer"
import HomePage from "./pages/HomePage"
import ProjectPage from "./pages/ProjectPage"
import ProjectsPage from "./pages/ProjectsPage"
import PhotosPage from "./pages/PhotosPage"
import { getProjectBySlug } from "./data/projects"
import { profile } from "./data/site"
import { goHome, useRoute } from "./router/useRoute"

export default function App() {
  const route = useRoute()
  const project = route.page === "project" ? getProjectBySlug(route.slug) : null

  useEffect(() => {
    document.title = project
      ? `${project.title} | ${profile.name}`
      : route.page === "projects" ? `Projects | ${profile.name}`
        : route.page === "photos" ? `Photos | ${profile.name}` : `${profile.name} | Portfolio`
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    if (route.page === "project") {
      if (!project) {
        goHome()
        return
      }
      window.scrollTo({ top: 0, behavior })
      return
    }

    const hash = window.location.hash
    if (!hash || hash.startsWith("#/")) {
      window.scrollTo({ top: 0, behavior })
      return
    }

    const id = hash.replace(/^#/, "")
    document.getElementById(id)?.scrollIntoView({ behavior, block: "start" })
  }, [route, project])

  return (
    <div className="bg-theme text-theme min-h-screen transition-[background-color,color] duration-500 ease-out relative">
      <a href="#main-content" className="skip-link" onClick={(event) => {
        event.preventDefault()
        document.getElementById("main-content")?.focus()
      }}>Skip to content</a>

      <Navbar />

      <main id="main-content" tabIndex={-1} className="relative z-10">
        {route.page === "project" && project ? (
          <ProjectPage key={project.slug} project={project} />
        ) : route.page === "projects" ? (
          <ProjectsPage />
        ) : route.page === "photos" ? (
          <PhotosPage />
        ) : (
          <HomePage />
        )}
      </main>

      <Footer />
    </div>
  )
}
