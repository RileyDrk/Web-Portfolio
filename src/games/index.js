/** Playable games by key (`play.game` in projects.js). Each is its own bundle, fetched on demand. */
export const games = {
  blokus: () => import("./blokus/BlokusGame.jsx"),
  sigkill: () => import("./sigkill/SigkillGame.jsx"),
}
