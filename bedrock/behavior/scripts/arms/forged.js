import { world, system, EntityDamageCause, EnchantmentTypes, ItemStack } from "@minecraft/server";
import { later } from "../later.js";
import { SPEARS } from "../forged/table.js";
import * as Bombs from "./bombs.js";
import { add, draw, free, give, hand, owns, pay, say, wear } from "./hands.js";

/** The older weapons: spears to throw, the sling, strong bows, the catapult and the drone that looks around. */
const SLING = "ls:sling", STONE = "ls:loose_stone", KINDS = Object.keys(SPEARS), ITEM = "ls:item", HURTS = "ls:hurts", FLIES = /^ls:(hurled_spear|sling_stone)$/;
const now = () => system.currentTick;
/** Since when who holds what back, and the spears that stick somewhere. */
const since = new Map(), stuck = new Set();

// ------------------------------------------------------------------ spears and the sling

/** An item as plain text, and back. */
function pack(s) {
  const own = s.getDynamicPropertyIds(), magic = s.getComponent("minecraft:enchantable")?.getEnchantments() ?? [];
  return JSON.stringify({ id: s.typeId, worn: s.getComponent("minecraft:durability")?.damage, name: s.nameTag, lore: s.getLore(), magic: magic.map((e) => [e.type.id, e.level]), own: own.map((k) => [k, s.getDynamicProperty(k)]) });
}
function unpack(text) {
  const o = JSON.parse(text), s = new ItemStack(o.id, 1);
  if (o.worn) s.getComponent("minecraft:durability").damage = o.worn;
  if (o.name) s.nameTag = o.name;
  if (o.lore?.length) s.setLore(o.lore);
  for (const [k, v] of o.own ?? []) s.setDynamicProperty(k, v);
  for (const [id, level] of o.magic ?? []) try {
    s.getComponent("minecraft:enchantable").addEnchantment({ type: EnchantmentTypes.get(id), level });
  } catch (e) {
    // An enchantment the game no longer has.
  }
  return s;
}

function hurl(p, type, speed, stray) {
  const look = p.getViewDirection(), from = add(p.getHeadLocation(), look, 1), e = p.dimension.spawnEntity(type, { ...from, y: from.y - 0.1 }), fly = e.getComponent("minecraft:projectile");
  fly.owner = p;
  fly.shoot({ x: look.x * speed, y: look.y * speed, z: look.z * speed }, { uncertainty: stray });
  return e;
}

export function held(p, item) {
  if (item?.typeId === SLING && !free(p) && !owns(p, STONE)) return say(p, "§cNeeds Loose Stones");
  if (item?.typeId === SLING || item?.typeId in SPEARS) since.set(p.id, { id: item.typeId, at: now() });
}

export function letGo(p) {
  const h = since.get(p?.id), s = h && hand(p);
  since.delete(p?.id);
  if (!h || s?.typeId !== h.id) return;
  const long = now() - h.at;
  if (h.id !== SLING) return void (long >= 10 && spear(p, s));
  if (long < 8 || (!free(p) && !draw(p, STONE, 1))) return;
  const far = Math.min(25, long), e = hurl(p, "ls:sling_stone", 0.7 + far * 0.05, 1.5);
  e.setDynamicProperty(HURTS, 2 + far / 10);
  if (!free(p)) e.setDynamicProperty(ITEM, pack(new ItemStack(STONE, 1)));
  wear(p, 1);
  p.dimension.playSound("random.bow", p.location, { volume: 0.7, pitch: 0.6 });
}

function spear(p, s) {
  wear(p, 2);
  const left = hand(p);
  if (!left) return;
  const e = hurl(p, "ls:hurled_spear", 1.8, 1);
  e.setProperty("ls:kind", KINDS.indexOf(s.typeId));
  e.setDynamicProperty(HURTS, SPEARS[s.typeId]);
  if (!free(p)) e.setDynamicProperty(ITEM, pack(left));
  pay(p, s.typeId);
  p.dimension.playSound("item.trident.throw", p.location, { volume: 0.7, pitch: 1.2 });
}

/** It falls down as an item, where it can be picked up. */
function leave(e, at) {
  const o = e.getDynamicProperty(ITEM), dim = e.dimension;
  e.remove();
  if (o) dim.spawnItem(unpack(o), at);
}

function struckBy(e) {
  const a = e.projectile, by = e.source, who = e.getEntityHit()?.entity;
  if (!a?.isValid || !FLIES.test(a.typeId)) return;
  if (who?.isValid && who.getComponent("minecraft:health") && (by?.typeId !== "minecraft:player" || Bombs.mayHurt(by, who))) who.applyDamage(a.getDynamicProperty(HURTS) ?? 2, by?.isValid ? { cause: EntityDamageCause.projectile, damagingEntity: by } : { cause: EntityDamageCause.projectile });
  later(0, () => a.isValid && leave(a, e.location));
}
function landedOn(e) {
  const a = e.projectile;
  if (!a?.isValid || !FLIES.test(a.typeId)) return;
  if (a.typeId === "ls:sling_stone") later(0, () => a.isValid && leave(a, e.location));
  else stuck.add(a.id);
}

/** A spear that sticks somewhere is picked up by walking to it. */
function collect() {
  for (const id of stuck) {
    const e = world.getEntity(id);
    if (!e?.isValid) {
      stuck.delete(id);
      continue;
    }
    const v = e.getVelocity(), l = e.location;
    if (Math.hypot(v.x, v.y, v.z) > 0.05) continue;
    const p = world.getPlayers().find((q) => q.dimension.id === e.dimension.id && Math.hypot(q.location.x - l.x, q.location.y + 0.8 - l.y, q.location.z - l.z) < 1.8);
    if (!p) continue;
    const o = e.getDynamicProperty(ITEM);
    stuck.delete(id);
    e.remove();
    if (!o) continue;
    give(p, unpack(o));
    p.dimension.playSound("random.pop", l, { volume: 0.4, pitch: 1.5 });
  }
}

/** A stronger bow sends its arrow off faster. */
const PULL = { "ls:longbow": 1.2, "ls:recurve_bow": 1.4 };
function shot({ entity: e }) {
  if (!e?.isValid || !/arrow$/.test(e.typeId)) return;
  const by = e.getComponent("minecraft:projectile")?.owner, pull = by?.isValid && by.typeId === "minecraft:player" && PULL[hand(by)?.typeId];
  if (!pull) return;
  const v = e.getVelocity();
  e.applyImpulse({ x: v.x * (pull - 1), y: v.y * (pull - 1), z: v.z * (pull - 1) });
}

// ------------------------------------------------------------------ the catapult

const CATAPULT = "ls:catapult", WINDS = 50, SIDE = 40, SPEED = 1.8, AHEAD = { north: 180, south: 0, east: -90, west: 90 };
const LOADS = { "minecraft:cobblestone": 2.2, "minecraft:stone": 2.2, "minecraft:cobbled_deepslate": 2.2, "minecraft:tnt": 4, "minecraft:fire_charge": 1.5 };
/** What it has thrown, by entity. Until when each one is wound up, by place. When who used one last. */
const out = new Map(), winds = new Map(), last = new Map();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), spot = (b) => `${b.dimension.id} ${b.x},${b.y},${b.z}`;

export function fling(b, who, id, yaw, pitch) {
  const ahead = AHEAD[b.permutation.getState("minecraft:cardinal_direction")] ?? 0, side = ((((yaw - ahead + 180) % 360) + 360) % 360) - 180, way = ((ahead + clamp(side, -SIDE, SIDE)) * Math.PI) / 180;
  // Looking straight at the catapult is a flat throw, looking at the sky a high one.
  const up = (clamp(20 - pitch, 15, 60) * Math.PI) / 180, from = { x: b.x + 0.5, y: b.y + 1.6, z: b.z + 0.5 };
  const v = { x: -Math.sin(way) * Math.cos(up) * SPEED, y: Math.sin(up) * SPEED, z: Math.cos(way) * Math.cos(up) * SPEED };
  const e = Bombs.keep(b.dimension.spawnEntity("ls:catapult_stone", from)), fly = e.getComponent("minecraft:projectile");
  fly.owner = who;
  fly.shoot(v);
  out.set(e.id, { e, id, until: now() + 400, v });
  b.setPermutation(b.permutation.withState("ls:thrown", true));
  winds.set(spot(b), now() + WINDS);
  b.dimension.playSound("crossbow.shoot", from, { volume: 2, pitch: 0.5 });
  b.dimension.playSound("open.wooden_trapdoor", from, { volume: 1.5, pitch: 0.6 });
}

function crash(e) {
  const o = out.get(e.projectile?.id);
  if (!o) return;
  out.delete(e.projectile.id);
  const n = Math.hypot(o.v.x, o.v.z) || 1, l = e.location, at = { x: l.x - (o.v.x / n) * 0.3, y: l.y + 0.3, z: l.z - (o.v.z / n) * 0.3 }, dim = e.dimension, stone = e.projectile;
  later(0, () => {
    if (stone.isValid) stone.remove();
    dim.createExplosion(at, LOADS[o.id], { breaksBlocks: true, causesFire: o.id === "minecraft:fire_charge" });
  });
}

export function register(blocks) {
  blocks.registerCustomComponent(CATAPULT, {
    onPlayerInteract({ player: p, block: b }) {
      // Who holds the button down would throw everything at once.
      const before = last.get(p?.id) ?? -99;
      if (!p) return;
      last.set(p.id, now());
      if (now() - before < 5) return;
      later(0, () => {
        if (!p.isValid || !b.isValid || b.typeId !== CATAPULT) return;
        const id = hand(p)?.typeId, r = p.getRotation();
        if (!(id in LOADS)) return say(p, "Use it with cobblestone, stone, TNT or a fire charge");
        if (b.permutation.getState("ls:thrown")) return say(p, "It is still being wound up");
        fling(b, p, id, r.y, r.x);
        pay(p, id);
      });
    },
    onTick({ block: b }) {
      // One that threw before the world was closed has nobody who remembers when.
      if (!b.permutation.getState("ls:thrown") || now() < (winds.get(spot(b)) ?? 0)) return;
      winds.delete(spot(b));
      b.setPermutation(b.permutation.withState("ls:thrown", false));
      b.dimension.playSound("crossbow.loading.end", b.center(), { pitch: 0.6 });
    },
  });
}

// ------------------------------------------------------------------ the drone

const DRONE = "ls:scout_drone", FAR = 64, RESTS = 400, flying = new Map(), rested = new Map();
const WAYS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
export const way = (x, z) => WAYS[(((Math.round((Math.atan2(x, -z) * 4) / Math.PI) % 8) + 8) % 8)];
const named = (e) => (e.nameTag ? { text: e.nameTag } : { translate: `entity.${e.typeId.replace("minecraft:", "")}.name` });
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function scout(p) {
  if (now() < (rested.get(p.id) ?? 0)) return;
  const l = p.location, dim = p.dimension, top = dim.getTopmostBlock({ x: Math.floor(l.x), z: Math.floor(l.z) });
  if (dim.id !== "minecraft:overworld" || (top && top.y > l.y + 1.8)) return say(p, "The drone needs open sky");
  rested.set(p.id, now() + RESTS);
  wear(p, 1);
  const found = dim.getEntities({ location: l, maxDistance: FAR, families: ["monster"] }).filter((e) => e.isValid && !Bombs.isOurs(e)).sort((a, b) => apart(a.location, l) - apart(b.location, l)), eye = p.getHeadLocation();
  const e = Bombs.keep(dim.spawnEntity("ls:flying_drone", eye));
  flying.set(e.id, { e, from: now(), found: found.slice(0, 12) });
  dim.playSound("mob.bee.loop", eye, { pitch: 1.8 });
  if (!found.length) return p.sendMessage(`No enemies within ${FAR} blocks`);
  const many = new Map();
  for (const m of found) many.set(m.typeId, { name: named(m), n: (many.get(m.typeId)?.n ?? 0) + 1 });
  p.sendMessage({ rawtext: [{ text: `Enemies within ${FAR} blocks: ` }, ...[...many.values()].flatMap((o, i) => [...(i ? [{ text: ", " }] : []), o.name, { text: ` ${o.n}` }])] });
  for (const m of found.slice(0, 3)) p.sendMessage({ rawtext: [{ text: "- " }, named(m), { text: `, ${Math.round(apart(m.location, l))} blocks ${way(m.location.x - l.x, m.location.z - l.z)}` }] });
}

/** Up, around for a while, and down again. A glow stands over what it has seen. */
function fly(id, o) {
  const age = now() - o.from, e = o.e;
  if (!e.isValid) return void flying.delete(id);
  if (age > 200) return void (flying.delete(id), e.remove());
  const q = e.location, up = age < 40 ? 0.5 : age > 160 ? -0.5 : 0, a = age / 12;
  e.teleport({ x: q.x + (up ? 0 : Math.cos(a) * 0.7), y: q.y + up, z: q.z + (up ? 0 : Math.sin(a) * 0.7) });
  if (age % 10 === 0) for (const m of o.found) if (m.isValid) for (let i = 1; i < 6; i++) try {
    m.dimension.spawnParticle("minecraft:endrod", { x: m.location.x, y: m.location.y + 2 + i * 0.6, z: m.location.z });
  } catch (x) {
    // Outside the loaded world.
  }
}

// ------------------------------------------------------------------ everything together

export function start() {
  world.afterEvents.projectileHitEntity.subscribe((e) => (struckBy(e), crash(e)));
  world.afterEvents.projectileHitBlock.subscribe((e) => (landedOn(e), crash(e)));
  world.afterEvents.entitySpawn.subscribe(shot);
  world.afterEvents.entityLoad.subscribe(({ entity: e }) => e.isValid && e.typeId === "ls:hurled_spear" && stuck.add(e.id));
  // Those that lay around when the scripts started are loaded already.
  for (const d of ["overworld", "nether", "the_end"]) for (const e of world.getDimension(d).getEntities({ type: "ls:hurled_spear" })) stuck.add(e.id);
}

export function used(p, item) {
  if (item?.typeId === DRONE) scout(p);
}

export function tick() {
  const t = now();
  if (t % 2 === 0) for (const [id, o] of flying) fly(id, o);
  if (stuck.size && t % 4 === 0) collect();
  if (t % 20 === 0) for (const [id, o] of out) if (!o.e.isValid) out.delete(id);
  else if (t > o.until) o.e.remove(), out.delete(id);
}
