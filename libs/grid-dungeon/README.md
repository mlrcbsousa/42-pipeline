# grid-dungeon

Seeded levels for tile games, and the grid helpers their enemies need, in one dependency-free
TypeScript file.

- **`generate(options)`**: rooms and L-shaped corridors on a closed grid (`1` wall, `0` floor),
  doors (`D`) in one-cell doorways, the exit (`X`) on a wall of the room farthest from the
  start, and spawns placed by kind (`where: "start" | "far" | "any"`). Same seed, same level.
- **`distances` / `nextStep`**: breadth-first steps over the grid, so an enemy can follow the
  player through open doors.
- **`lineOfSight`**: is the straight line between two points clear.
- **`rng(seed)`**, **`seedOf(text)`**: a small seeded PRNG and a string-to-seed hash, so a
  level number or a shared link always rebuilds the same level.

The grid is a closed `.cub`-style map, so it renders with any grid raycaster.

```ts
import { generate, nextStep, lineOfSight, seedOf } from "./vendor/grid-dungeon/index";

const level = generate({
  seed: seedOf(`my-game-${n}`), width: 14 + 2 * n, height: 14 + 2 * n, rooms: 4 + n,
  place: [{ kind: "sword", count: 1, where: "start" }, { kind: "grunt", count: n + 1 }, { kind: "gun", count: 1, where: "far" }],
});
// level.grid, level.start, level.doors, level.exit, level.spawns
const walk = (c: string) => c === "0" || c === "O"; // floor and open doors
const step = nextStep(level.grid, walk, enemyCell, playerCell); // next cell, or null
```

## Test

```bash
node --experimental-strip-types --test test/*.test.ts   # 200 seeds: closed, connected, doors, exit, spawns
```

## Vendoring

Copy `src/index.ts` to `web/src/vendor/grid-dungeon/index.ts` and `VERSION` next to it.
A demo never edits its copy; fixes land here first, then every demo re-copies.

Used by: cub3d quest mode (`web/src/game/quest.ts`).
