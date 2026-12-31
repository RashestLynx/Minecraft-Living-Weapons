import { world, EntityDamageCause } from "@minecraft/server";
import { later } from "../later.js";
import { bang, isOurs } from "./bombs.js";
import { say } from "./hands.js";

/** What lies on the ground and waits: for feet, or for a button. */
const MINE = "ls:land_mine", REMOTE = "ls:remote_bomb", BEAR = "ls:bear_trap", KEY = "ls:remote_bombs";
const HOLDS = 120, mid = (b) => ({ x: b.x + 0.5, y: b.y + 0.1, z: b.z + 0.5 });

export function register(blocks) {
  blocks.registerCustomComponent(MINE, { onTick: ({ block }) => mine(block) });
  blocks.registerCustomComponent(BEAR, { onTick: ({ block }) => bear(block), onPlayerInteract: ({ block }) => reset(block) });
  blocks.registerCustomComponent("ls:barbed_wire", { onTick: ({ block }) => wire(block) });
}

/** Whoever stands on or in it and does not sneak. */
export function feet(b, high) {
  return b.dimension.getEntities({ location: { x: b.x + 0.5, y: b.y + 0.5, z: b.z + 0.5 }, maxDistance: 2 }).filter((e) => {
    if (!e.getComponent("minecraft:health") || isOurs(e) || e.isSneaking) return false;
    if (e.typeId === "minecraft:player" && e.getGameMode() !== "Survival" && e.getGameMode() !== "Adventure") return false;
    const l = e.location;
    return Math.abs(l.x - b.x - 0.5) < 0.75 && Math.abs(l.z - b.z - 0.5) < 0.75 && l.y > b.y - 0.3 && l.y < b.y + high;
  });
}

/** Without ground under it, it falls apart. */
export function hangs(b) {
  const under = b.below();
  if (!under?.isAir) return false;
  b.dimension.runCommand(`setblock ${b.x} ${b.y} ${b.z} air destroy`);
  return true;
}

function mine(b) {
  if (hangs(b)) return;
  const n = b.permutation.getState("ls:wait");
  if (n < 8) {
    b.setPermutation(b.permutation.withState("ls:wait", n + 1));
    if (n === 7) b.dimension.playSound("random.click", mid(b), { volume: 0.6, pitch: 1.6 });
  } else if (feet(b, 0.4).length) {
    const at = mid(b);
    b.setType("minecraft:air");
    bang(b.dimension, at, 3, true);
  }
}

function bear(b) {
  if (hangs(b) || !b.permutation.getState("ls:set")) return;
  const [e] = feet(b, 0.5);
  if (!e) return;
  b.setPermutation(b.permutation.withState("ls:set", false));
  b.dimension.playSound("close.iron_trapdoor", mid(b), { volume: 1.2, pitch: 0.6 });
  e.applyDamage(6, { cause: EntityDamageCause.contact });
  if (e.isValid) e.addEffect("slowness", HOLDS, { amplifier: 7, showParticles: false });
}

function reset(b) {
  if (b.permutation.getState("ls:set")) return;
  b.setPermutation(b.permutation.withState("ls:set", true));
  b.dimension.playSound("random.click", mid(b), { volume: 1, pitch: 0.8 });
}

function wire(b) {
  if (hangs(b)) return;
  for (const e of feet(b, 0.9)) {
    e.applyDamage(2, { cause: EntityDamageCause.contact });
    if (e.isValid) e.addEffect("slowness", 15, { amplifier: 4, showParticles: false });
  }
}

const read = () => JSON.parse(world.getDynamicProperty(KEY) ?? "[]");
const write = (all) => world.setDynamicProperty(KEY, all.length ? JSON.stringify(all) : undefined);

export function placed(p, block) {
  if (block.typeId !== REMOTE || !p) return;
  const { x, y, z } = block, d = block.dimension.id;
  write([...read().filter((o) => !(o.d === d && o.x === x && o.y === y && o.z === z)), { d, x, y, z, by: p.id }]);
  say(p, "Use the Detonator to set it off.");
}

/** Sets off all that somebody has here, one after the other. Those in land that is asleep wait. */
export function press(p) {
  const keep = [], dim = p.dimension;
  let n = 0;
  for (const o of read()) {
    let b;
    try {
      b = o.by === p.id && o.d === dim.id ? dim.getBlock(o) : undefined;
    } catch (e) {
      // Asleep.
    }
    if (!b) keep.push(o);
    else if (b.typeId === REMOTE) later(1 + 3 * n++, () => {
      if (dim.getBlock(o)?.typeId !== REMOTE) return;
      dim.getBlock(o).setType("minecraft:air");
      bang(dim, { x: o.x + 0.5, y: o.y + 0.3, z: o.z + 0.5 }, 5, true);
    });
  }
  write(keep);
  return n;
}

/** One mine sets off the next. */
export function blownUp(block, was) {
  if (was.type.id !== MINE) return;
  const dim = block.dimension, at = mid(block);
  later(3, () => {
    for (const e of dim.getEntities({ type: "minecraft:item", location: at, maxDistance: 2 })) if (e.getComponent("minecraft:item")?.itemStack.typeId === MINE) e.remove();
    bang(dim, at, 3, true);
  });
}
