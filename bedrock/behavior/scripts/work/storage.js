import { system, ItemStack } from "@minecraft/server";
import { cook } from "./cook.js";
import { ARC } from "../metals/arc.js";
import { work } from "../lab/machine.js";
import { MACHINES } from "../lab/table.js";

/**
 * The Arc Furnace and the machines of the laboratory. A block of our own cannot hold things on Bedrock, so the blocks are
 * only what people see: what is inside belongs to an unseen helper standing in them, which is also what people touch.
 */
const HOME = { "ls:arc_furnace": "ls:arc_furnace_store" };
for (const id of Object.keys(MACHINES)) HOME[id] = `${id}_store`;
const HELPERS = new Set(Object.values(HOME)), OPEN = "lf:open";
const using = new Map(), hits = new Map();

const at = (dim, p) => {
  try {
    return dim.getBlock(p);
  } catch (e) {
    return undefined;
  }
};
const same = (a, b) => a.x === b.x && a.y === b.y && a.z === b.z;
const cell = ({ x, y, z }) => ({ x, y, z });
const middle = ({ x, y, z }) => ({ x: x + 0.5, y, z: z + 0.5 });
const footOf = ({ location: { x, y, z } }) => ({ x: Math.floor(x), y: Math.floor(y + 0.01), z: Math.floor(z) });
const inside = (e) => e?.getComponent("minecraft:inventory")?.container;
const find = (dim, id, p) => dim.getEntities({ type: HOME[id], location: middle(p), maxDistance: 0.4 })[0];
const need = (dim, id, p) => find(dim, id, p) ?? dim.spawnEntity(HOME[id], middle(p));

/** Whether somebody has this one open. Whoever left the game does not. */
function inUse(dim, p) {
  for (const [id, u] of using) if (!u.player.isValid || !u.entity.isValid) using.delete(id);
  return [...using.values()].some((u) => u.dim.id === dim.id && same(u.p, p));
}

export function register(registry) {
  registry.registerCustomComponent("ls:work", {
    onTick({ block }) {
      const id = block.typeId, dim = block.dimension, p = cell(block);
      if (block.permutation.getState(OPEN)) {
        // Left open with nobody at it: it falls shut.
        if (!inUse(dim, p)) door(dim, p, false);
      } else if (MACHINES[id]) work(block, find(dim, id, p));
      else cook(block, find(dim, id, p), ARC);
    },
  });
}

function door(dim, p, open) {
  const b = at(dim, p);
  if (!HOME[b?.typeId] || b.permutation.getState(OPEN) === open) return;
  b.setPermutation(b.permutation.withState(OPEN, open));
  dim.playSound(`block.barrel.${open ? "open" : "close"}`, middle(p), { volume: 0.35, pitch: 1.4 });
}

export function placed(block) {
  if (HOME[block.typeId]) need(block.dimension, block.typeId, cell(block));
}

/** Touching the block itself only happens when its helper is gone. */
export const usedBlock = placed;

export function opened(player, entity) {
  if (!player || !HELPERS.has(entity?.typeId)) return;
  const dim = entity.dimension, p = footOf(entity);
  if (!at(dim, p)) return;
  // The block was taken away from around it.
  if (HOME[at(dim, p).typeId] !== entity.typeId) return empty(entity);
  using.set(player.id, { player, entity, dim, p });
  door(dim, p, true);
}

/** The door shuts behind the last one. */
export function closed(player, entity) {
  const u = player && using.get(player.id);
  if (!u || u.entity.id !== entity?.id) return;
  using.delete(player.id);
  if (!inUse(u.dim, u.p)) door(u.dim, u.p, false);
}

/** Hitting it hits the helper. Three quick hits take it down, one in creative. */
export function struck(player, entity) {
  if (player?.typeId !== "minecraft:player" || !HELPERS.has(entity?.typeId)) return;
  const mode = player.getGameMode(), t = system.currentTick, dim = entity.dimension;
  if (mode !== "Survival" && mode !== "Creative") return;
  const h = hits.get(entity.id), n = h && t - h.t < 40 ? h.n + 1 : 1;
  if (mode === "Survival" && n < 3) {
    hits.set(entity.id, { t, n });
    dim.playSound("hit.iron", entity.location);
    return;
  }
  hits.delete(entity.id);
  dim.playSound("dig.stone", entity.location);
  const p = footOf(entity), b = at(dim, p), id = b?.typeId;
  if (HOME[id] !== entity.typeId) return empty(entity);
  b.setType("minecraft:air");
  takeDown(dim, p, id, mode !== "Creative");
}

function empty(entity) {
  const c = inside(entity), { x, y, z } = entity.location;
  for (let i = 0; c && i < c.size; i++) {
    const s = c.getItem(i);
    if (!s) continue;
    c.setItem(i, undefined);
    entity.dimension.spawnItem(s, { x, y: y + 0.5, z });
  }
  entity.remove();
}

function takeDown(dim, p, id, drop) {
  const e = find(dim, id, p);
  if (e) empty(e);
  if (drop) dim.spawnItem(new ItemStack(id, 1), { x: p.x + 0.5, y: p.y + 0.5, z: p.z + 0.5 });
}

export function broken(player, block, perm) {
  if (HOME[perm.type.id]) takeDown(block.dimension, cell(block), perm.type.id, player.getGameMode() !== "Creative");
}
