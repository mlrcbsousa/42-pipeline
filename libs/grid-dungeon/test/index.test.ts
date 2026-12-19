// node --experimental-strip-types --test test/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { distances, generate, lineOfSight, nextStep, rng, seedOf } from "../src/index.ts";

const opts = (seed: number, n = 6) => ({
  seed, width: 16 + n * 2, height: 16 + n * 2, rooms: 4 + n,
  place: [{ kind: "sword", count: 1, where: "start" as const }, { kind: "enemy", count: n + 1 }, { kind: "gun", count: 1, where: "far" as const }],
});

test("same seed, same level; other seed, other level", () => {
  assert.deepEqual(generate(opts(7)), generate(opts(7)));
  assert.notDeepEqual(generate(opts(7)).grid, generate(opts(8)).grid);
  assert.equal(rng(1)(), rng(1)());
  assert.notEqual(seedOf("a"), seedOf("b"));
});

for (let seed = 1; seed <= 200; seed++) {
  test(`level ${seed} is closed, connected and has doors, an exit and spawns`, () => {
    const d = generate(opts(seed, seed % 10));
    const { grid, width: W, height: H } = d;
    for (let x = 0; x < W; x++) assert.ok(grid[0][x] === "1" && grid[H - 1][x] === "1");
    for (let y = 0; y < H; y++) assert.ok(grid[y][0] === "1" && grid[y][W - 1] === "1");
    assert.ok(d.doors.length >= 1, "at least one door");
    for (const c of d.doors) assert.equal(grid[c.y][c.x], "D");
    assert.equal(grid[d.exit.y][d.exit.x], "X");
    // Everything open is reachable from the start once doors open, and so is the exit.
    const dist = distances(grid, (c) => c !== "1", d.start);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (grid[y][x] !== "1") assert.ok(dist[y * W + x] >= 0, `cell ${x},${y} unreachable`);
    assert.equal(grid[d.start.y][d.start.x], "0");
    assert.ok(d.spawns.some((s) => s.kind === "sword" && s.room === 0));
    const cells = new Set(d.spawns.map((s) => `${s.x},${s.y}`));
    assert.equal(cells.size, d.spawns.length, "one thing per cell");
    for (const s of d.spawns) assert.equal(grid[s.y][s.x], "0");
  });
}

test("paths and sight", () => {
  const grid = ["11111", "10001", "10101", "10001", "11111"];
  assert.deepEqual(nextStep(grid, (c) => c === "0", { x: 1, y: 1 }, { x: 3, y: 3 }) !== null, true);
  assert.equal(nextStep(grid, (c) => c === "0", { x: 1, y: 1 }, { x: 1, y: 1 }), null);
  assert.equal(lineOfSight(grid, (c) => c === "1", 1.5, 1.5, 3.5, 1.5), true);
  assert.equal(lineOfSight(grid, (c) => c === "1", 1.5, 2.5, 3.5, 2.5), false);
});
