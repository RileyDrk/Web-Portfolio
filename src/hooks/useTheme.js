import { useEffect, useState } from "react"

const THEME_COLORS = { dark: "#111214", light: "#f1f8f5" }

function readStoredDarkMode() {
  try {
    return localStorage.getItem("theme") !== "light"
  } catch {
    return true
  }
}

/** Dark/light theme: stored in localStorage, applied as .dark on <html>. Dark is the default. */
export function useTheme() {
  const [darkMode, setDarkMode] = useState(readStoredDarkMode)

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", darkMode ? THEME_COLORS.dark : THEME_COLORS.light)
    try {
      localStorage.setItem("theme", darkMode ? "dark" : "light")
    } catch {
      // Theme switching still works when browser storage is unavailable.
    }
  }, [darkMode])

  return { darkMode, toggleTheme: () => setDarkMode((value) => !value) }
}
