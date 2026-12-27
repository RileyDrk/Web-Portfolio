/**
 * Projects: edit summaries here; add screenshots & snippets per project.
 * Screenshots: public/projects/<slug>/your-image.png OR src/assets/projects/<slug>/
 * src in each screenshot must match the real filename (case-sensitive on some hosts).
 */

export const projects = [
  {
    slug: "sigkill",
    featured: true,
    title: "SIGKILL",
    subtitle: "Top-down twin-stick shooter · team of 4 · Fall 2026",
    description:
      "A fast top-down shooter inspired by Hotline Miami: a fed-up computer science student fights through a factory and a data centre to shut down the AI running it. You can only take a hit or two, so time slow and a dash are how you survive.",
    overview:
      "SIGKILL was the COMP4300 (Game Programming) final project, built in C++ with SFML and ImGui by a team of four. The core loop comes from Hotline Miami: fights are fast and health is scarce. Most enemies go down in two or three hits, and the player survives only two on Normal and one on Hard, so every room is a puzzle you read before you act. Time slow (inspired by F.E.A.R.) and a dash give the player room to plan. Enemies stay passive until ray-cast line of sight finds the player; turrets fire on sight, and mobile enemies follow a vector-field path to the player. The player picks up a pistol, shotgun, SMG, a grenade launcher that bounces off walls, and a railgun that passes through multiple enemies, plus power-ups for rage, speed, infinite ammo, and a shield. Progress runs through an overworld map with saved progress, and every level is built in an in-game ImGui level editor. The final level is a boss fight against the AI core, with homing missiles that steer toward the player.",
    tech: ["C++", "SFML", "ImGui", "GLSL shaders", "Game design"],
    demo: "https://www.youtube.com/watch?v=9fGoqw9Gr2c",
    demoLabel: "Watch trailer",
    highlight: "Course Final",
    icon: "game",
    play: {
      game: "sigkill",
      needsMouse: true,
      intro:
        "The game's first level, Loading Dock, rebuilt in JavaScript with our original art, level layout, and enemy behaviour. Find a weapon, collect the two keycards, and reach the exit. Press F while you play to see the flow field the enemies use to find you.",
      note:
        "This is a JavaScript rewrite of one level, not a perfect copy of the C++ game. The main mechanics, like enemy pathfinding, weapons, dash, and time slow, are carried straight over from the original code, but some details differ and there is no music, overworld, or boss fight.",
    },
    screenshots: [
      {
        src: "projects/sigkill/title-screen.jpg",
        alt: "SIGKILL title screen: the game's logo over pixel art of a broken robot slumped among server racks in a red-lit factory",
        caption: "Title screen from the SIGKILL trailer.",
      },
    ],
    contributions: [
      {
        title: "Flow-field pathfinding",
        body:
          "Every enemy shares one map instead of running its own search. A breadth-first search spreads out from the player's tile across the whole level and stores each tile's distance to the player. It only reruns when the player moves to a new tile, and the map is padded by a room on every side so nothing can walk off it.",
      },
      {
        title: "Waypoints that cut corners",
        body:
          "Enemies walk downhill on that distance map, then skip ahead to the farthest point they can reach in a straight line, so they move like people instead of along grid lines. Each shortcut is checked with three parallel rays (centre and both sides) so the enemy's body actually fits through the gap.",
      },
      {
        title: "Steering",
        body:
          "Enemies ease their velocity toward where they want to go instead of snapping to it, using the steering formula from the course, changed so it also works when an enemy starts from a standstill. They slow to a stop the same way.",
      },
      {
        title: "Sight, memory, and range",
        body:
          "Enemies stay put until a ray cast against vision-blocking tiles finds the player. Once they've seen you they keep chasing. Armed enemies stop at their weapon's range when they have a clear shot, and patrolling enemies turn to face you and fire.",
      },
      {
        title: "Keeping it fast",
        body:
          "Line checks first skip every wall outside the line's bounding box, enemies re-plan on staggered frames so they don't all recalculate at once, and an enemy that gets stuck re-centres itself on its tile to recover its path.",
      },
      {
        title: "Enemy weapons and drops",
        body:
          "Enemies carry the same weapons the player uses, set per enemy in the level editor. When one dies it drops its weapon with 75 to 100% of the magazine left, and the player can pick it up.",
      },
      {
        title: "Overworld map",
        body:
          "Built the overworld level that ties the game's levels together, along with the level editor changes it needed.",
      },
    ],
    snippets: [
      {
        title: "Flow field (BFS from the player)",
        language: "cpp",
        caption:
          "Scene_Play.cpp: one breadth-first search gives every tile its distance to the player. It returns early unless the player has moved to a new tile.",
        code: `void Scene_Play::sVectorField()
{
    const auto& player = m_player->get<CTransform>();
    Vec2i goal = getGrid(player.pos);
    Vec2i previous = getGrid(player.prevPos);

    // bounds check, player shouldnt be outside the map
    if (goal.x < 0 || goal.x >= m_mapWidth || goal.y < 0 || goal.y >= m_mapHeight) { return; }

    // check for any changes to player pos
    if (!m_distances.empty() && goal.x == previous.x && goal.y == previous.y) { return; }

    float unvisited = -1.0f;
    float blocked = 1000.0f;
    m_distances.assign(m_mapHeight, std::vector<float>(m_mapWidth, unvisited));

    // mark every wall cell as blocked
    for (const auto& tile : m_solidTiles)
    {
        if (!tile->isActive()) { continue; }

        Vec2i cell = getGrid(tile->get<CTransform>().pos);
        if (cell.x >= 0 && cell.x < m_mapWidth && cell.y >= 0 && cell.y < m_mapHeight)
        {
            m_distances[cell.y][cell.x] = blocked;
        }
    }

    // BFS outward from the players cell
    Vec2i directions[] = { {0, -1}, {-1, 0}, {1, 0}, {0, 1} };
    std::queue<Vec2i> gridsToExplore;
    m_distances[goal.y][goal.x] = 0.0f;
    gridsToExplore.push(goal);

    while (!gridsToExplore.empty())
    {
        Vec2i current = gridsToExplore.front();
        gridsToExplore.pop();

        float nextDistance = m_distances[current.y][current.x] + 1.0f;

        for (const auto& direction : directions)
        {
            Vec2i neighbor = current + direction;

            // bounds check
            if (neighbor.x < 0 || neighbor.x >= m_mapWidth || neighbor.y < 0 || neighbor.y >= m_mapHeight) { continue; }

            // explored or wall check
            if (m_distances[neighbor.y][neighbor.x] != unvisited) { continue; }

            m_distances[neighbor.y][neighbor.x] = nextDistance;
            gridsToExplore.push(neighbor);
        }
    }
}`,
      },
      {
        title: "Does the enemy fit?",
        language: "cpp",
        caption:
          "Scene_Play.cpp: a shortcut only counts if the centre line and both side lines are clear, so wide enemies don't clip corners.",
        code: `// checks the path between two points if its got any obsticles
bool Scene_Play::canWalk(const Vec2f& from, const Vec2f& to, const Vec2f& halfSize)
{
    Vec2f dir = to - from;
    if (dir.length() == 0.0f) { return true; }
    dir.normalize();

    // we also check the path of two lines on either side of the NPC or rather its sides
    // so we can make sure we fit in, we also subtract a little to make it so if it perfectly fits
    // it will still return as a possible path instead of thinking its blocked
    const Vec2f side = Vec2f{ -dir.y, dir.x } * (std::max(halfSize.x, halfSize.y) - 2);

    if (lineClear(from, to) && lineClear(from + side, to + side) && lineClear(from - side, to - side)) { return true; }
    return false;
}`,
      },
    ],
  },
  {
    slug: "blokus",
    title: "Blokus",
    subtitle: "Desktop game remake · team of 4",
    description:
      "Rebuilt the Blokus board game in Java alongside three classmates, from game rules and turn logic to a playable UI that handles piece placement, collisions, and win conditions.",
    overview:
      "We built this over four full iterations with three classmates in my Java class. The goal was to recreate Blokus as a desktop Swing game, from an empty board through legal placement, turn order, piece state, and win checking. The course also required design work alongside the runnable build: logical architecture, sequence, class, and related UML diagrams that show how the UI, controller, and domain model fit together. I contributed to game logic and computer-player heuristics; the diagrams below summarize the layered structure of the app and the click-to-place flow on the board.",
    tech: ["Java", "Swing", "OOP", "Game logic"],
    highlight: "Course Project",
    icon: "blokus",
    play: {
      game: "blokus",
      intro:
        "Play against three computer players that use the same move heuristic shown below. Cover your corner first. After that, every piece has to touch one of your own at a corner, but never along an edge.",
      note:
        "This is a JavaScript rewrite, not a perfect copy of the Java game. The rules, scoring, and computer players are carried straight over from the original code, but the interface is new and there are no saved games or 2 and 3 player modes.",
    },
    screenshots: [
      {
        src: "projects/blokus/screenshot-1.png",
        alt: "Blokus default board at the start of a new game",
        caption:
          "Default board with corner start markers, player piece trays, and turn controls before the first move.",
      },
      {
        src: "projects/blokus/screenshot-2.png",
        alt: "Blokus board while placing a piece",
        caption:
          "Placing a piece: a selected shape from the tray with a preview on the grid before the move is confirmed.",
      },
      {
        src: "projects/blokus/logical-arch.png",
        alt: "Logical architecture diagram for the Blokus desktop application",
        caption:
          "Layered design: Swing presentation (frames, panels, saved-games dialog), application control (GameController and startup), domain model (board, pieces, players), and foundation services (graphics assets and saved games).",
      },
      {
        src: "projects/blokus/sequence-diagram.png",
        alt: "Sequence diagram for placing a piece after a board click",
        caption:
          "Click handling on GameBoard: validate placement with GameController, update Piece and Player state, repaint, then advance the turn.",
      },
    ],
    snippets: [
      {
        title: "Computer player move heuristic",
        language: "java",
        caption:
          "From Group 1 Iteration 4 (GameController.java): scores each legal move by piece size, board center, blocking rivals, and opening new corner attachment points.",
        code: `private double evaluateMove(MoveOption move, int playerIdx) {
    double score = 0;

    // copying it so we dont mess anything up till we actually wanna make the move
    Piece test = move.piece.copy();
    if (move.flipped) test.flip();
    for (int i = 0; i < move.rotations; i++) test.rotate();

    // just multiplies by the length so if its 5 length the piece is prefered but it still
    // will play a smaller piece if its a way better move
    score += test.getCells().length * 5;

    // added a small reward for going for the middle of the board
    int center = GameBoard.GRID_SIZE / 2;
    for (int[] cell : test.getCells()) {
        int row = move.row + cell[0];
        int col = move.col + cell[1];

        int dist = Math.abs(center - row) + Math.abs(center - col);
        score += (20 - dist);
    }

    // the blocking hueristic
    // made the bot maximize bloking since it more fun if its aggressive
    score += countBlockedCorners(move, test, playerIdx) * 15;

    // the new corners heuristic
    score += countNewCorners(move, test, playerIdx) * 3;

    return score;
}

private int countBlockedCorners(MoveOption move, Piece test, int playerIdx) {
    int blocked = 0;

    // gets the cells of a move then will check the diagonals and then checks to see if it blocks anyone
    // if it did it adds the to the blocked counter which we apply in the evaluate move function ( * 15 )
    for (int[] cell : test.getCells()) {
        int row = move.row + cell[0];
        int col = move.col + cell[1];

        int[][] diagonals = {{-1,-1},{-1,1},{1,-1},{1,1}};

        for (int[] d : diagonals) {
            int newrow = row + d[0];
            int newcol = col + d[1];

            if (newrow >= 0 && newrow < GameBoard.GRID_SIZE && newcol >= 0 && newcol < GameBoard.GRID_SIZE) {

                int occupant = board[newrow][newcol];

                if (occupant != 0 && occupant != players[playerIdx].getPlayerNum()) {
                    blocked++;
                }
            }
        }
    }
    return blocked;
}

private int countNewCorners(MoveOption move, Piece test, int playerIdx) {
    int newcorners = 0;

    // works almost identical to the bloking but just checks for if its empty and then adds to the newcorners score
    for (int[] cell : test.getCells()) {
        int row = move.row + cell[0];
        int col = move.col + cell[1];

        int[][] diagonals = {{-1,-1},{-1,1},{1,-1},{1,1}};

        for (int[] d : diagonals) {
            int newrow = row + d[0];
            int newcol = col + d[1];

            if (newrow >= 0 && newrow < GameBoard.GRID_SIZE && newcol >= 0 && newcol < GameBoard.GRID_SIZE && board[newrow][newcol] == 0) {
                newcorners++;
            }
        }
    }
    return newcorners;
}`,
      },
    ],
  },
  {
    slug: "fsae-dashboard-telemetry",
    featured: true,
    title: "FSAE Dashboard & Telemetry",
    subtitle: "FormulaMUN electric vehicle software | 2026-present",
    description:
      "Developing the dashboard and telemetry software for FormulaMUN's electric vehicle, turning live CAN data into clear vehicle and driver information for a 60FPS display.",
    overview:
      "As a FormulaMUN software team member, I am developing a dashboard using Qt/QML and C++ for displaying vehicle data and driver information, alongside telemetry software that collects, processes, and displays live data from the CAN system. I also built a testing interface and reusable modules to support future vehicle integration and development.",
    tech: ["C++", "Qt/QML", "CAN", "Real-time data"],
    highlight: "FormulaMUN",
    icon: "telemetry",
    screenshots: [
      {
        src: "projects/fsae-dashboard-telemetry/dashboard.png",
        alt: "FSAE dashboard showing system status, speed, battery state of charge, lap time, and motor, inverter, and battery temperatures",
        caption: "Qt/QML dashboard with system status, speed, battery charge, lap time, and temperature monitoring for the motor, inverter, and battery.",
      },
    ],
  },
  {
    slug: "weather-dashboard",
    featured: true,
    title: "Weather Dashboard",
    subtitle: "Personal Project",
    description:
      "A responsive weather dashboard built with React and Vite, styled with Tailwind CSS. Learning experience to teach myself API usage as well as web development.",
    overview:
      "Hosted at weather.rileydrake.ca on an NGINX-backed deployment. The React and Vite front end geocodes city search, pulls multi-day forecast and environmental data from Open-Meteo, and keeps hourly charts and day summaries readable on phone and desktop.",
    tech: ["React", "Vite", "Tailwind CSS", "APIs"],
    github: "https://github.com/RileyDrk/Weather-Dashboard",
    demo: "https://weather.rileydrake.ca",
    highlight: "Solo build",
    icon: "weather",
    screenshots: [
      {
        src: "projects/weather-dashboard/screenshot-1.png",
        alt: "Weather Dashboard showing current conditions in St. John's, Newfoundland and Labrador, in dark mode",
        caption: "City search, saved locations, and current conditions including temperature, humidity, wind, and visibility.",
      },
    ],
    snippets: [
      {
        title: "Resilient Open-Meteo requests",
        language: "javascript",
        caption:
          "From App.jsx: shared fetch helper with abort timeouts and short backoff between retries before surfacing an error.",
        code: `async function fetchJsonWithRetry(url, retries = 2, timeoutMs = 10000) {
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(\`Request failed (\${response.status})\`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
  }

  throw lastError ?? new Error("Request failed");
}`,
      },
      {
        title: "Ranked city search",
        language: "javascript",
        caption:
          "Open-Meteo geocode hits are merged and scored locally so queries like “St Johns Newfoundland” prefer the right settlement.",
        code: `function rankGeocodeResults(originalQuery, results) {
  const tokens = tokenizeGeoQuery(originalQuery);
  const origNorm = normalizeGeoMatchString(originalQuery);
  const scored = [];

  for (const item of results) {
    const haystack = [item.name, item.admin1, item.admin2, item.country].filter(Boolean).join(" ");
    const hayNorm = normalizeGeoMatchString(haystack);
    let score = 0;

    for (const token of tokens) {
      if (geoTokenHitsHaystack(token, hayNorm)) score += 28;
    }
    if (origNorm.length >= 4 && hayNorm.includes(origNorm)) score += 100;

    const population = Number(item.population) || 0;
    if (population > 0) score += Math.min(36, Math.log10(population + 1) * 7);

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score || (Number(b.item.population) || 0) - (Number(a.item.population) || 0));
  return scored.map(({ item }) => item);
}`,
      },
      {
        title: "Forecast load pipeline",
        language: "javascript",
        caption:
          "Search resolves to coordinates, then the forecast request runs with a request id so stale responses cannot overwrite newer searches.",
        code: `async function fetchWeather(searchTarget) {
  const requestId = ++latestRequestRef.current;
  const trimmedCity = String(searchTarget).trim();
  if (!trimmedCity) return;

  setError("");
  setIsLoading(true);

  try {
    const ranked = await fetchRankedGeocodeResults(trimmedCity);
    const location = ranked[0];
    if (!location) throw new Error("City not found. Try another name.");

    const weatherData = await fetchJsonWithRetry(
      \`https://api.open-meteo.com/v1/forecast?latitude=\${location.latitude}&longitude=\${location.longitude}&forecast_days=\${FORECAST_API_DAYS}&current=temperature_2m,apparent_temperature,relative_humidity_2m,windspeed_10m,weathercode&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,windspeed_10m,weathercode&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,windspeed_10m_max,uv_index_max,sunrise,sunset&timezone=auto&temperature_unit=\${unit}\`
    );
    if (requestId !== latestRequestRef.current) return;

    setWeather(weatherData);
    setActiveCity(\`\${location.name}\${location.admin1 ? \`, \${location.admin1}\` : ""}\${location.country ? \`, \${location.country}\` : ""}\`);
    fetchEnvironmentalData(location.latitude, location.longitude, requestId);
  } catch {
    if (requestId !== latestRequestRef.current) return;
    setError("Unable to fetch weather right now. Please try again.");
    setWeather(null);
  } finally {
    if (requestId !== latestRequestRef.current) return;
    setIsLoading(false);
  }
}`,
      },
    ],
  },
  {
    slug: "portfolio-website",
    title: "Portfolio Website",
    subtitle: "Responsive personal portfolio",
    description:
      "The website you are viewing, built both to experiment with web development and to display my projects and skills.",
    overview:
      "I built this portfolio as a central place for my work and as a project in its own right. The site is composed of reusable React components and data-driven content, making it straightforward to add projects without duplicating page layouts. Each project gets its own route for a fuller write-up, screenshots, links, and code examples while the main page stays focused and easy to browse.",
    tech: ["React", "JavaScript", "HTML", "CSS"],
    demo: "https://rileydrake.ca",
    highlight: "Solo Build",
    icon: "portfolio",
    screenshots: [
      {
        src: "projects/portfolio-website/home.jpg",
        alt: "Portfolio home page in dark mode: the name Riley Drake in purple monospace beside a travel photo carousel",
        caption: "The home page hero in dark mode.",
      },
    ],
  },
  {
    slug: "nginx-hosting-server",
    title: "Home Lab",
    subtitle: "Self-hosted websites, game servers",
    description:
      "A self-managed home lab hosting websites, applications, and game servers, with AMP server management.",
    overview:
      "I host game servers for my friends and me to play games such as Minecraft, Project Zomboid, and Rust. The same server also hosts this site and my other web projects, each in its own Docker container behind Nginx Proxy Manager.",
    tech: ["Ubuntu", "Docker", "NGINX", "Nginx Proxy Manager", "AMP", "SteamCMD", "SSL"],
    highlight: "Solo Build",
    icon: "server",
    screenshots: [
      {
        src: "projects/nginx-hosting-server/terminal.png",
        alt: "Terminal on the home server showing Kubuntu 26.04 system details, five Docker containers that have been up for three days, and the Java and AMP processes",
        caption: "The server's specs, the Docker containers running my sites, and the AMP and game server processes.",
      },
    ],
  },
]

export function getProjectBySlug(slug) {
  return projects.find((project) => project.slug === slug)
}

/** Home page: `featured: true` projects get the large layout, the rest are small cards. The archive shows all. */
export const featuredProjects = projects.filter((project) => project.featured)
export const otherProjects = projects.filter((project) => !project.featured)
