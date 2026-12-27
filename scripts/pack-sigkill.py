"""Pack one SIGKILL level for the browser version in src/games/sigkill.

Reads the C++ project's bin/ folder (assets.txt, images, sounds, levels) and writes a sprite sheet,
its frame map, the level as JSON, the backdrop, and the sound effects. Only needed when those change:

    python scripts/pack-sigkill.py "<COMP4300-Project>/2026-12-19 - Final Project/bin"

Needs Pillow. Music and the third-party sound pack are left out on purpose.
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

LEVEL = "levels/loading_dock/loading_dockNormal.txt"
BACKDROP = "DockBgYard"
ROOM = (1280, 768)
TILE = 64
SHEET_WIDTH = 2048
WEAPONS = ["Pistol", "SMG", "Shotgun", "GrenadeLauncher"]
BOTS = ["PistolBot", "SMGBot", "ShotgunBot"]
WEAPON_BY_ID = {1: "Pistol", 2: "SMG", 3: "Shotgun", 4: "GrenadeLauncher"}
EXTRA = ["Run", "Stand", "Bullet", "BulletGrenadeLauncher", "MuzzleFlash", "ShieldArc"]
SOUNDS = ["pistol", "smg", "shotgun", "grenade_launch", "grenade_bounce", "explosion", "robot_hit",
          "robot_destroyed", "player_hurt", "weapon_pickup", "powerup_pickup", "shield_reflect",
          "time_slow", "dash"]

source = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "src/games/sigkill/assets"
(out / "sounds").mkdir(parents=True, exist_ok=True)

textures, animations = {}, {}
for line in (source / "assets.txt").read_text().splitlines():
    parts = line.split()
    if parts and parts[0] == "Texture":
        textures[parts[1]] = parts[2]
    elif parts and parts[0] == "Animation":
        animations[parts[1]] = (parts[2], int(parts[3]), int(parts[4]))


def number(text):
    value = float(text)
    return int(value) if value.is_integer() else value


def position(rx, ry, tx, ty):
    return [int(rx) * ROOM[0] + int(tx) * TILE + TILE // 2, int(ry) * ROOM[1] + int(ty) * TILE + TILE // 2]


level = {"backdrops": [], "tiles": [], "pickups": [], "doors": [], "keys": [], "npcs": []}
rooms = []
for line in (source / LEVEL).read_text().splitlines():
    parts = line.split()
    if not parts:
        continue
    kind = parts[0]
    if kind == "Player":
        level["player"] = {"x": int(parts[1]), "y": int(parts[2]), "size": int(parts[3]), "speed": number(parts[5])}
        continue
    name, pos = parts[1], position(*parts[2:6])
    if kind == "Tile":
        rooms.append((int(parts[2]), int(parts[3])))
        blocks_move, blocks_vision = int(parts[6]), int(parts[7])
        angle = number(parts[10]) if len(parts) > 10 else 0
        if name == BACKDROP:
            level["backdrops"].append(pos)
        elif name in WEAPONS or name == "Heart" or name.endswith("Pickup"):
            level["pickups"].append([name, *pos])
        else:
            level["tiles"].append([name, *pos, angle, blocks_move, blocks_vision])
    elif kind == "Door":
        level["doors"].append([name, *pos, int(parts[6])])
    elif kind == "Key":
        level["keys"].append([name, *pos, int(parts[6])])
    elif kind == "NPC":
        npc = {"name": name, "x": pos[0], "y": pos[1], "health": int(parts[8]), "damage": int(parts[9]),
               "speed": number(parts[11]), "weapon": WEAPON_BY_ID[int(parts[-1])]}
        if parts[10] == "Patrol":
            points = list(map(int, parts[13:13 + 2 * int(parts[12])]))
            npc["patrol"] = [position(parts[2], parts[3], *points[i:i + 2]) for i in range(0, len(points), 2)]
        level["npcs"].append(npc)

# Same padding as the game: one empty room on every side of the level.
min_x, max_x = min(r[0] for r in rooms) - 1, max(r[0] for r in rooms) + 1
min_y, max_y = min(r[1] for r in rooms) - 1, max(r[1] for r in rooms) + 1
columns, rows = ROOM[0] // TILE, ROOM[1] // TILE
level["grid"] = {"x": min_x * columns, "y": min_y * rows,
                 "width": columns * (max_x - min_x + 1), "height": rows * (max_y - min_y + 1)}

names = {entry[0] for group in ("tiles", "pickups", "doors", "keys") for entry in level[group]}
names |= {*EXTRA, *WEAPONS, *BOTS}
names |= {prefix + weapon for prefix in ("Run", "Stand") for weapon in WEAPONS}
names |= {bot + suffix for bot in BOTS for suffix in ("Death", "Dead")}

# Lay each animation out as a block of frames, tallest first, in rows across the sheet.
blocks = []
for name in names:
    texture, count, speed = animations[name]
    image = Image.open(source / textures[texture]).convert("RGBA")
    width, height = image.width // count, image.height
    per_row = min(count, SHEET_WIDTH // width)
    blocks.append((name, image, width, height, count, speed, per_row, -(-count // per_row)))
blocks.sort(key=lambda b: (-b[3] * b[7], b[0]))

frames, x, y, shelf, placed = {}, 0, 0, 0, []
for name, image, width, height, count, speed, per_row, lines in blocks:
    if x + width * per_row > SHEET_WIDTH:
        x, y, shelf = 0, y + shelf, 0
    frames[name] = [x, y, width, height, count, speed, per_row]
    placed.append((image, x, y, width, height, count, per_row))
    x, shelf = x + width * per_row, max(shelf, height * lines)

sheet = Image.new("RGBA", (SHEET_WIDTH, y + shelf))
for image, x, y, width, height, count, per_row in placed:
    for i in range(count):
        frame = image.crop((i * width, 0, (i + 1) * width, height))
        sheet.paste(frame, (x + i % per_row * width, y + i // per_row * height))
sheet.save(out / "sprites.webp", lossless=True, quality=100, method=6, exact=False)

backdrop = Image.open(source / textures[animations[BACKDROP][0]]).convert("RGB")
backdrop.resize((backdrop.width // 2, backdrop.height // 2), Image.LANCZOS).save(out / "backdrop.webp", quality=80, method=6)

(out / "level.json").write_text(json.dumps(level, separators=(",", ":")) + "\n", newline="\n")
(out / "sprites.json").write_text(json.dumps(dict(sorted(frames.items())), separators=(",", ":")) + "\n", newline="\n")
for sound in SOUNDS:
    shutil.copyfile(source / f"sounds/sigkill/{sound}.wav", out / f"sounds/{sound}.wav")

print(f"sheet {sheet.size}, {len(level['tiles'])} tiles, {len(level['npcs'])} enemies")
