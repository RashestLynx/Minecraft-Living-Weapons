import { ItemStack } from "@minecraft/server";

/** Mods cannot make a furnace on Bedrock, so this looks once a second at what lies in one, and does it by hand. */
const LIT = "lf:lit";
export const HEAT = "lf:heat";
/** Looks until something is done: five seconds, twice as fast as a furnace. */
const DONE = 5;
/** How far each furnace is with what it melts. */
const far = new Map();

/** How much of which slot goes into it, if there is enough of everything. */
export function gather(items, needs) {
  const take = new Map();
  const all = needs.every(([ids, count]) => {
    let left = count;
    for (const [i, s] of items) {
      if (left <= 0) break;
      if (!ids.includes(s.typeId)) continue;
      const n = Math.min(left, s.amount - (take.get(i) ?? 0));
      if (n > 0) take.set(i, (take.get(i) ?? 0) + n);
      left -= n;
    }
    return left <= 0;
  });
  return all ? take : undefined;
}

/** Where it goes: onto a fresh stack of its kind, or into a slot that is empty once what goes in is gone. */
function place(c, items, { out, count, take }) {
  for (const [i, s] of items) if (s.typeId === out && s.amount + count <= 64 && !s.getLore().length) return i;
  for (let i = 0; i < c.size; i++) if (!items.has(i) || items.get(i).amount === take.get(i)) return i;
  return -1;
}

function less(c, i, s, n) {
  if (s.amount <= n) return c.setItem(i, undefined);
  s.amount -= n;
  c.setItem(i, s);
}

/** A fire that burns or can be lit for this, and the slot of the fuel. Nothing the job itself needs is burnt. */
function fireFor(store, items, j, how) {
  for (const [name, fuels] of how.fires(j)) {
    if ((store.getDynamicProperty(name) ?? 0) > 0) return { name };
    for (const [i, s] of items) if (fuels[s.typeId] && s.amount > (j.take.get(i) ?? 0)) return { name, i, n: fuels[s.typeId] };
  }
}

/** Once a second, for every furnace that is shut. */
export function cook(block, store, how) {
  const c = store?.getComponent("minecraft:inventory")?.container, items = new Map();
  for (let i = 0; c && i < c.size; i++) {
    const s = c.getItem(i);
    if (s) items.set(i, s);
  }
  let j, fire;
  if (items.size) for (const one of how.jobs(items, store)) {
    if (place(c, items, one) < 0 || !(fire = fireFor(store, items, one, how))) continue;
    j = one;
    break;
  }
  if (block.permutation.getState(LIT) !== !!j) block.setPermutation(block.permutation.withState(LIT, !!j));
  if (!j) return void (store && far.delete(store.id));
  if (fire.n) {
    const s = items.get(fire.i), lava = s.typeId === "minecraft:lava_bucket";
    less(c, fire.i, s, 1);
    if (lava) c.setItem(fire.i, new ItemStack("minecraft:bucket"));
    store.setDynamicProperty(fire.name, fire.n);
  }
  const n = (far.get(store.id) ?? 0) + 1;
  if (n < DONE) return void far.set(store.id, n);
  far.delete(store.id);
  store.setDynamicProperty(fire.name, store.getDynamicProperty(fire.name) - 1);
  const to = place(c, items, j);
  for (const [i, k] of j.take) less(c, i, c.getItem(i), k);
  const there = c.getItem(to);
  c.setItem(to, new ItemStack(j.out, there ? there.amount + j.count : j.count));
  how.done?.(j, c, block, store);
  block.dimension.playSound("random.fizz", block.center(), { volume: 0.2, pitch: 1.8 });
}
