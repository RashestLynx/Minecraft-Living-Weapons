// Plays the add-on's scripts against a small pretend world: node bedrock/test/simulate.mjs
// It checks our own logic. It cannot tell whether Minecraft itself agrees.
import { cpSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const pack = fileURLToPath(new URL("../behavior/", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "lw-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
cpSync(join(pack, "scripts"), join(dir, "scripts"), { recursive: true });
writeFileSync(join(dir, "package.json"), '{"type":"module"}');
for (const [name, what] of [["server", "world, system, ItemStack, BlockTypes, BlockVolume, MolangVariableMap, EquipmentSlot, EntityDamageCause, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, Player, StructureSaveMode, InputPermissionCategory, EnchantmentTypes"], ["server-ui", "ActionFormData"]]) {
  const d = join(dir, "node_modules/@minecraft", name);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "package.json"), '{"type":"module","exports":"./index.js"}');
  writeFileSync(join(d, "index.js"), `export const { ${what} } = globalThis.mc;`);
}

const files = (d) => readdirSync(join(pack, d), { recursive: true }).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(pack, d, f))));
const blocks = Object.fromEntries(files("blocks").map((o) => o["minecraft:block"]).map((b) => [b.description.identifier, b]));
const items = new Set([...files("items").map((o) => o["minecraft:item"].description.identifier), ...Object.keys(blocks)]);
const durable = Object.fromEntries(files("items").map((o) => o["minecraft:item"]).map((i) => [i.description.identifier, i.components["minecraft:durability"]?.max_durability]));
const entities = Object.fromEntries(files("entities").map((o) => o["minecraft:entity"]).map((e) => [e.description.identifier, e.components]));
const signal = () => { const all = []; return { subscribe: (f) => all.push(f), fire: (e) => all.forEach((f) => f(e)) }; };
const signals = () => new Proxy({}, { get: (t, k) => (t[k] ??= signal()) });
const components = {}, commands = {}, props = new Map(), intervals = [], timeouts = [], events = [];
const known = (id) => { if (/^l[sf]:/.test(id) && !items.has(id)) throw new Error("no item " + id); };
class ItemStack {
  constructor(typeId, amount = 1) { known(typeId); Object.assign(this, { typeId, amount, lore: [], props: {}, maxAmount: 64 }); }
  getLore() { return [...this.lore]; }
  setLore(l) { this.lore = [...l]; }
  getDynamicProperty(k) { return this.props[k]; }
  setDynamicProperty(k, v) { this.props[k] = v; }
  getDynamicPropertyIds() { return Object.keys(this.props).filter((k) => this.props[k] !== undefined); }
  hasTag(t) { return this.tags?.includes(t) ?? false; }
  getComponent(n) { return n === "minecraft:durability" && durable[this.typeId] ? (this.wear ??= { damage: 0, maxDurability: durable[this.typeId] }) : undefined; }
  clone() { const s = new ItemStack(this.typeId, this.amount); return Object.assign(s, { wear: this.wear && { ...this.wear }, nameTag: this.nameTag, lore: [...this.lore], props: { ...this.props }, tags: this.tags }); }
}
class Perm {
  constructor(id, states) { this.type = { id }; this.states = states; }
  getState(k) { return this.states[k]; }
  withState(k, v) {
    if (!blocks[this.type.id]?.description.states?.[k]?.includes(v)) throw new Error(`${this.type.id} has no ${k} = ${v}`);
    return new Perm(this.type.id, { ...this.states, [k]: v });
  }
}
const grid = new Map(), key = (p) => `${Math.floor(p.x)},${Math.floor(p.y)},${Math.floor(p.z)}`, AIR = new Perm("minecraft:air", {});
class Block {
  constructor(p) { Object.assign(this, { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z), dimension: dim, isValid: true }); }
  get location() { return { x: this.x, y: this.y, z: this.z }; }
  get permutation() { return grid.get(key(this)) ?? AIR; }
  get typeId() { return this.permutation.type.id; }
  get isAir() { return this.typeId === "minecraft:air"; }
  get isLiquid() { return this.typeId === "minecraft:water"; }
  offset(d) { return new Block({ x: this.x + d.x, y: this.y + d.y, z: this.z + d.z }); }
  below() { return new Block({ ...this.location, y: this.y - 1 }); }
  get isSolid() { return !this.isAir && !this.isLiquid; }
  above() { return new Block({ ...this.location, y: this.y + 1 }); }
  center() { return { x: this.x + 0.5, y: this.y + 0.5, z: this.z + 0.5 }; }
  setPermutation(p) { p.type.id === "minecraft:air" ? grid.delete(key(this)) : grid.set(key(this), p); }
  setType(id) { this.setPermutation(new Perm(id, Object.fromEntries(Object.entries(blocks[id]?.description.states ?? {}).map(([k, v]) => [k, v[0]])))); }
}
class Box {
  constructor(size) { this.size = size; this.s = Array(size); }
  getItem(i) { return this.s[i]?.clone(); }
  setItem(i, s) { if (!(i >= 0 && i < this.size)) throw new Error("slot " + i); this.s[i] = s?.clone(); }
  isSlotEmpty(i) { return !this.s[i]; }
  addItem(s) { const i = this.s.findIndex((o) => o?.typeId === s.typeId && o.amount + s.amount <= 64); if (i >= 0) return void (this.s[i].amount += s.amount); for (let k = 0; k < this.size; k++) if (!this.s[k]) return void (this.s[k] = s.clone()); return s; }
  all() { const o = {}; for (const s of this.s) if (s) o[s.typeId] = (o[s.typeId] ?? 0) + s.amount; return o; }
}
let live = [], dropped = [], serial = 0, bangs = [];
class Entity {
  constructor(typeId, location) {
    const c = entities[typeId]; if (!c && !typeId.startsWith("minecraft:")) throw new Error("no entity " + typeId);
    Object.assign(this, { typeId, location: { ...location }, id: String(++serial), dimension: dim, isValid: true, props: {}, health: 1000 });
    if (c?.["minecraft:inventory"]) this.box = new Box(c["minecraft:inventory"].inventory_size);
  }
  getComponent(n) { return n === "minecraft:inventory" && this.box ? { container: this.box } : n === "minecraft:projectile" && (this.typeId === "minecraft:arrow" || this.typeId === "minecraft:snowball" || entities[this.typeId]?.[n]) ? (this.fly ??= { shoot: (v) => (this.speed = v) }) : n === "minecraft:health" && !this.typeId.endsWith("item") ? { currentValue: this.health } : undefined; }
  getDynamicProperty(k) { return this.props[k]; }
  setDynamicProperty(k, v) { this.props[k] = v; }
  getHeadLocation() { return this.location; }
  matches({ families }) { return families.every((f) => entities[this.typeId]?.["minecraft:type_family"]?.family.includes(f)); }
  applyDamage(n) { this.health -= n; }
  applyKnockback(v) { this.pushed = v; }
  setOnFire() { this.burning = true; }
  addEffect(n) { (this.effects ??= {})[n] = true; }
  applyImpulse(v) { this.speed = v; }
  teleport(l) { this.location = { ...l }; }
  setProperty(k, v) { (this.states ??= {})[k] = v; }
  getVelocity() { return this.speed ?? { x: 0, y: 0, z: 0 }; }
  remove() { this.isValid = false; live = live.filter((e) => e !== this); }
}
const dim = {
  id: "minecraft:overworld", heightRange: { min: -64, max: 320 }, getBlock: (p) => new Block(p), playSound() {}, spawnParticle() {},
  spawnEntity: (t, l) => { const e = new Entity(t, l); live.push(e); return e; }, spawnItem: (s) => (dropped.push(s.clone()), { clearVelocity() {} }),
  getEntities: ({ type, families, location: l, maxDistance: d = 1e9 }) => live.filter((e) => (!type || e.typeId === type) && (!families || families.every((f) => e.families?.includes(f))) && (!l || Math.hypot(e.location.x - l.x, e.location.y - l.y, e.location.z - l.z) <= d)),
  getBlockBelow: ({ x, y, z }) => { for (let k = Math.min(y, 80); k >= -64; k--) if (grid.has(key({ x, y: k, z }))) return new Block({ x, y: k, z }); },
  getBlockFromRay: () => undefined,
  getTopmostBlock: ({ x, z }) => { for (let k = 80; k >= -64; k--) if (grid.has(key({ x, y: k, z }))) return new Block({ x, y: k, z }); },
  getEntitiesFromRay: () => live.filter((e) => e.typeId === "minecraft:pig").map((entity) => ({ entity, distance: 5 })),
  createExplosion: (at, power, how) => bangs.push({ at, power, ...how }), runCommand: (c) => { const [, x, y, z] = c.split(" ").map(Number); new Block({ x, y, z }).setType("minecraft:air"); }, getPlayers: () => [player],
  fillBlocks: (v, t) => { for (let y = v.from.y; y <= v.to.y; y++) new Block({ x: v.from.x, y, z: v.from.z }).setType(t); },
};
class Player { getRotation() { return { x: 0, y: 0 }; } clearEffects() {} constructor() { Object.assign(this, { id: "p", typeId: "minecraft:player", isValid: true, dimension: dim, location: { x: 0.5, y: 0, z: -2 }, mode: "Survival", box: new Box(36), worn: {}, props: {}, selectedSlotIndex: 0, health: 20, bar: "", chat: [], onScreenDisplay: { setActionBar: (t) => (this.bar = t) }, camera: { fade() {} } }); }
  getGameMode() { return this.mode; } getHeadLocation() { return { ...this.location, y: this.location.y + 1.6 }; } getViewDirection() { return { x: 0, y: 0, z: 1 }; } getBlockFromViewDirection() { return this.aim && { block: new Block(this.aim) }; }
  getDynamicProperty(k) { return this.props[k]; } setDynamicProperty(k, v) { this.props[k] = v; } sendMessage(t) { this.chat.push(t); }
  playAnimation() {} playSound() {} spawnParticle() {} runCommand() {} addEffect() {} removeEffect() {} applyDamage(n) { this.health -= n; } matches() { return false; } applyKnockback() {} setOnFire() {}
  getComponent(n) { return n === "minecraft:inventory" ? { container: this.box } : n === "minecraft:health" ? { currentValue: this.health } : n === "minecraft:equippable" ? { getEquipment: (s) => this.worn[s]?.clone(), setEquipment: (s, i) => (this.worn[s] = i?.clone()) } : undefined; } }
const player = new Player();
const saved = new Map(), structureManager = {
  createFromWorld: (n, d, a) => saved.set(n, live.filter((e) => key(e.location) === key(a)).map((e) => ({ typeId: e.typeId, props: { ...e.props }, box: e.box?.s.map((s) => s?.clone()), nameTag: e.nameTag }))),
  get: (n) => saved.get(n), delete: (n) => saved.delete(n),
  place: (n, d, at) => saved.get(n).forEach((o) => { const e = dim.spawnEntity(o.typeId, { x: at.x + 0.5, y: at.y, z: at.z + 0.5 }); Object.assign(e, { props: { ...o.props }, nameTag: o.nameTag }); o.box?.forEach((s, i) => (e.box.s[i] = s?.clone())); }),
};
const world = { gameRules: { pvp: true }, structureManager, beforeEvents: signals(), afterEvents: signals(), getPlayers: () => [player], getAllPlayers: () => [player], getDimension: () => dim, getEntity: (id) => live.find((e) => e.id === id), getDynamicProperty: (k) => props.get(k), setDynamicProperty: (k, v) => props.set(k, v) };
const system = { currentTick: 0, beforeEvents: signals(), run: (f) => system.runTimeout(f, 1), runInterval: (f) => intervals.push(f), runTimeout: (f, t = 1) => timeouts.push([system.currentTick + Math.max(t, 1), f]), sendScriptEvent: (id, text) => events.push([id, text]) };
let answers = [];
class ActionFormData { constructor() { this.b = []; } title() { return this; } body() { return this; } button(t) { this.b.push(t); return this; } async show() { const a = answers.shift(); return { selection: a === undefined ? undefined : typeof a === "number" ? a : this.b.findIndex((t) => t.includes(a)) }; } }
const names = new Proxy({}, { get: (t, k) => k });
globalThis.mc = { EnchantmentTypes: { get: (id) => ({ id }) }, world, system, ItemStack, Player, ActionFormData, BlockTypes: { get: () => undefined }, BlockVolume: class { constructor(from, to) { Object.assign(this, { from, to }); } }, MolangVariableMap: class { setVector3() {} setFloat() {} }, EquipmentSlot: names, EntityDamageCause: names, CommandPermissionLevel: names, CustomCommandParamType: names, CustomCommandStatus: names, StructureSaveMode: names, InputPermissionCategory: names };
let failed = 0;
console.warn = (m) => { failed++; console.log("WARN " + m); };
const ok = (yes, claim, seen = "") => { if (!yes) failed++; console.log(`${yes ? "ok  " : "FAIL"} ${claim}  (${typeof seen === "string" ? seen : JSON.stringify(seen)})`); };
function go(n = 1) {
  for (; n > 0; n--) {
    system.currentTick++;
    for (const f of intervals) f();
    for (const t of timeouts.splice(0)) t[0] <= system.currentTick ? t[1]() : timeouts.push(t);
    if (system.currentTick % 20 === 0) for (const [k, p] of [...grid]) for (const c of Object.keys(blocks[p.type.id]?.components ?? {})) { const [x, y, z] = k.split(",").map(Number); components[c]?.onTick?.({ block: new Block({ x, y, z }), dimension: dim }); }
  }
}
const O = { x: 0, y: 0, z: 0 };
const place = (id, p = O) => { const block = new Block(p); block.setType(id); world.afterEvents.playerPlaceBlock.fire({ player, block }); return live.find((e) => e.typeId === id + "_store"); };
const clear = () => { grid.clear(); live = []; dropped = []; bangs = []; player.box = new Box(36); player.worn = {}; };

await import(pathToFileURL(join(dir, "scripts/main.js")));
const register = { registerCustomComponent: (n, c) => (components[n] = c) };
system.beforeEvents.startup.fire({ blockComponentRegistry: register, itemComponentRegistry: register, customCommandRegistry: { registerCommand: (c, run) => (commands[c.name] = run) } });
world.afterEvents.worldLoad.fire({});
for (const b of Object.values(blocks)) for (const k of Object.keys(b.components)) if (/^l\w:/.test(k)) ok(!!components[k], "component of " + b.description.identifier, k);

// ---------------------------------------------------------------- every machine
const table = await import(pathToFileURL(join(dir, "scripts/lab/table.js"))), metals = await import(pathToFileURL(join(dir, "scripts/metals/table.js")));
for (const [out, count, needs, hot] of metals.ALLOYS) {
  clear(); const box = place("ls:arc_furnace").box; needs.forEach(([id, n], i) => box.setItem(i, new ItemStack(id, n))); box.setItem(20, new ItemStack(hot ? "minecraft:blaze_rod" : "minecraft:charcoal", 1));
  go(140); ok(box.all()[out] === count, "the arc furnace mixes " + out, box.all());
}
for (const [kind, outs, needs] of table.RECIPES) {
  clear(); const p = { ...O, y: kind === "ls:gas_well" ? -5 : 0 }, box = place(kind, p).box, first = outs[0][0], any = typeof first === "string" ? [first] : first.map(([id]) => id);
  needs.forEach(([id, n], i) => box.setItem(i, new ItemStack(id, n))); box.setItem(26, new ItemStack(kind === "ls:nuclear_reactor" ? "ls:fuel_rod" : "minecraft:redstone_block", 4));
  go(20 * (table.MACHINES[kind][0] + 3)); ok(any.some((id) => box.all()[id] >= outs[0][1]), `${kind.slice(3)} makes ${any.length > 1 ? "one of " + any.length : any[0]}`, box.all());
}
{
  clear(); const e = place("ls:arc_furnace"); e.box.setItem(0, new ItemStack("ls:steel_ingot", 3));
  world.afterEvents.entityContainerOpened.fire({ entity: e, openSource: { entity: player } }); go(25); const open = new Block(O).permutation.getState("lf:open");
  world.afterEvents.entityContainerClosed.fire({ entity: e, closeSource: { entity: player } }); go(2); ok(open && !new Block(O).permutation.getState("lf:open"), "it opens and shuts");
  for (let i = 0; i < 3; i++) world.afterEvents.entityHitEntity.fire({ damagingEntity: player, hitEntity: e });
  ok(new Block(O).isAir && !live.length && dropped.some((s) => s.typeId === "ls:steel_ingot" && s.amount === 3) && dropped.some((s) => s.typeId === "ls:arc_furnace"), "three hits take it down with everything in it", dropped.map((s) => s.typeId));
}

// ---------------------------------------------------------------- guns
const { GUNS, NAMES, PLACES } = await import(pathToFileURL(join(dir, "scripts/guns/table.js")));
const use = () => world.afterEvents.itemUse.fire({ source: player, itemStack: player.worn.Mainhand?.clone() });
for (const [id, kind] of Object.entries(GUNS)) {
  clear(); const pig = dim.spawnEntity("minecraft:pig", { x: 0, y: 0, z: 5 }); player.worn.Mainhand = new ItemStack(id); go(5); use(); const dry = /Needs/.test(player.bar); go(12);
  player.box.addItem(new ItemStack("ls:" + kind.ammo, 64)); player.box.setItem(1, new ItemStack("ls:" + kind.ammo, 64)); player.box.setItem(2, new ItemStack("ls:" + kind.ammo, 64)); player.box.setItem(3, new ItemStack("ls:" + kind.ammo, 64)); player.box.setItem(4, new ItemStack("ls:" + kind.ammo, 64));
  use(); go(Math.ceil(kind.reload * 20) + 5); const full = player.bar; use(); go(3);
  ok(dry && full.endsWith(`${kind.shots} / ${kind.shots}`) && pig.health < 1000, `${NAMES[id]} needs ammo, loads and hits`, `${full.trim()}, ${1000 - pig.health} damage`);
}
{
  clear(); player.worn.Mainhand = new ItemStack("ls:ak_47"); go(5); player.box.addItem(new ItemStack("ls:scope", 1)); player.box.addItem(new ItemStack("ls:suppressor", 1)); new Block(O).setType("ls:gunsmith_table"); answers = ["Put on: " + NAMES.scope, "Take off: " + NAMES.scope];
  const e = { player, block: new Block(O), itemStack: player.worn.Mainhand, isFirstEvent: true, cancel: false }; world.beforeEvents.playerInteractWithBlock.fire(e); go(2); await new Promise((r) => setTimeout(r, 20));
  ok(e.cancel && player.box.all()["ls:scope"] === 1, "a scope goes on at the Gunsmith Table and comes off again", player.box.all());
}

// ---------------------------------------------------------------- nukes, radiation, light
{
  clear(); for (let x = -45; x <= 45; x++) for (let z = -45; z <= 45; z++) for (let y = -2; y < 0; y++) grid.set(key({ x, y, z }), new Perm("minecraft:dirt", {}));
  const all = grid.size; place("ls:nuke"); answers = [0]; components["ls:nuke"].onPlayerInteract({ player, block: new Block(O) }); await new Promise((r) => setTimeout(r, 20)); player.location = { x: 20, y: 0, z: 0 }; player.health = 20;
  go(590); const before = new Block(O).typeId; go(60); ok(before === "ls:nuke" && grid.size < all - 1000, "a nuke waits 30 seconds, then digs a crater", `${all - grid.size} blocks gone`);
  ok(events.some(([id]) => id === "ls:land_changed"), "and tells the seasons", events.at(-1)); go(60); ok(player.props["ls:dose"] > 0, "whoever stands there is irradiated", String(player.props["ls:dose"]));
  commands["lw:nukesbreakland"]({ sourceEntity: player }, false); go(2); const left = grid.size; place("ls:nuke"); answers = [0]; components["ls:nuke"].onPlayerInteract({ player, block: new Block(O) }); await new Promise((r) => setTimeout(r, 20)); go(700); ok(grid.size === left && new Block(O).isAir, "switched off, no block is touched", player.chat.at(-1));
}
{
  clear(); player.location = { x: 0.5, y: 0, z: 0.5 }; player.worn.Mainhand = new ItemStack("ls:flashlight"); use(); go(4); const on = [...grid.values()].filter((p) => p.type.id.includes("light_block")).length; use(); go(4);
  ok(on >= 2 && player.worn.Mainhand.typeId === "ls:flashlight" && ![...grid.values()].some((p) => p.type.id.includes("light_block")), "a flashlight shines and leaves nothing behind", on + " lights");
}

// ---------------------------------------------------------------- weapons, bombs, traps and bags
{
  const hold = (id, n = 1) => { go(60); player.worn.Mainhand = new ItemStack(id, n); }, flying = () => live.filter((e) => /thrown|shot|stuck/.test(e.typeId)), left = () => player.worn.Mainhand?.amount ?? 0;
  const hits = (e, at, entity) => (entity ? world.afterEvents.projectileHitEntity : world.afterEvents.projectileHitBlock).fire({ projectile: e, location: at, getEntityHit: () => ({ entity }) }), pig = (x, z) => dim.spawnEntity("minecraft:pig", { x, y: 0, z });
  const floor = () => { for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) new Block({ x, y: -1, z }).setType("minecraft:stone"); };
  const reset = () => { go(400); clear(); floor(); player.location = { x: 0.5, y: 0, z: -2 }; };
  reset(); hold("ls:hand_grenade", 3); use(); go(1); const n = flying().length; go(75); const early = bangs.length; go(8);
  ok(n === 1 && left() === 2 && !early && bangs.length === 1 && bangs[0].breaksBlocks === false && !flying().length, "a grenade waits 4 seconds and leaves the ground whole", bangs[0]);
  reset(); hold("ls:dynamite"); use(); hits(flying()[0], { x: 0, y: 0, z: 4 }); ok(bangs.length === 1 && bangs[0].breaksBlocks && !left(), "dynamite goes off where it lands, and digs", bangs[0]);
  reset(); hold("ls:sticky_bomb"); use(); const who = pig(3, 3); hits(flying()[0], { x: 3, y: 0.5, z: 3 }, who); who.location = { x: 9, y: 0, z: 9 }; go(2); const with_ = flying()[0]; const near = Math.hypot(with_.location.x - 9, with_.location.z - 9); go(85);
  ok(near < 1 && bangs.length === 1 && bangs[0].at.x > 8, "a sticky bomb goes along with whom it hit", bangs[0]);
  reset(); hold("ls:fire_bottle"); use(); const hot = pig(0.5, 1); hits(flying()[0], { x: 0.5, y: 0, z: 0.5 }); ok([...grid.values()].filter((p) => p.type.id === "minecraft:fire").length > 8 && hot.burning, "a fire bottle burns where it breaks");
  reset(); hold("ls:flashbang"); use(); const seer = pig(2, 2); go(82); ok(seer.effects?.slowness && seer.effects?.blindness, "a flashbang blinds and slows");
  reset(); hold("ls:smoke_grenade"); use(); const lost = pig(0, 0), far = pig(20, 20); lost.target = player; go(100); ok(lost.effects?.slowness && !far.effects, "smoke stops who is in it");
  reset(); hold("ls:throwing_knife", 2); use(); const hurt = pig(3, 3); hits(flying()[0], { x: 3, y: 0, z: 3 }, hurt); ok(hurt.health === 995 && dropped[0]?.typeId === "ls:throwing_knife" && left() === 1, "a knife hits for 5 and lies there");
  reset(); hold("ls:rocket_launcher"); use(); const none = !flying().length && /Needs a Rocket/.test(player.bar); go(60); player.box.addItem(new ItemStack("ls:rocket", 2)); use(); const r = flying()[0]; hits(r, { x: 0, y: 0, z: 9 });
  ok(none && bangs[0]?.power === 4.5 && player.box.all()["ls:rocket"] === 1 && player.worn.Mainhand.wear.damage === 1, "the rocket launcher needs a rocket, and shoots it", bangs[0]);
  reset(); hold("ls:grenade_launcher"); player.box.addItem(new ItemStack("ls:hand_grenade", 1)); use(); hits(flying()[0], { x: 0, y: 0, z: 9 }); ok(bangs[0]?.power === 3 && !player.box.all()["ls:hand_grenade"], "the grenade launcher shoots grenades that go off at once", bangs[0]);
  reset(); hold("ls:compound_bow"); player.box.addItem(new ItemStack("minecraft:arrow", 5)); const bow = { source: player, itemStack: player.worn.Mainhand }; world.afterEvents.itemStartUse.fire(bow); go(25); world.afterEvents.itemReleaseUse.fire(bow); world.afterEvents.itemStopUse.fire(bow);
  const arrows = live.filter((e) => e.typeId === "minecraft:arrow"); ok(arrows.length === 1 && arrows[0].speed.z === 4.5 && player.box.all()["minecraft:arrow"] === 4, "the compound bow shoots one arrow, half as fast again", arrows[0]?.speed);
  reset(); hold("ls:flamethrower"); player.box.addItem(new ItemStack("minecraft:blaze_powder", 9)); const ahead = pig(0.5, 4), beside = pig(5, -2), fire = { source: player, itemStack: player.worn.Mainhand }; world.afterEvents.itemStartUse.fire(fire); go(60); world.afterEvents.itemStopUse.fire(fire); go(60);
  ok(ahead.burning && !beside.burning && player.box.all()["minecraft:blaze_powder"] === 7, "the flamethrower burns what is ahead, and two powders in three seconds", player.box.all());
  reset(); hold("ls:war_hammer"); const a = pig(0, 0), b = pig(2, 0), c = pig(9, 9); world.afterEvents.entityHitEntity.fire({ damagingEntity: player, hitEntity: a }); ok(a.pushed && b.pushed && !c.pushed, "the hammer throws back who stands around");
  const log = (p) => grid.set(key(p), new Perm("minecraft:oak_log", {})), cut = () => world.afterEvents.playerBreakBlock.fire({ player, block: new Block(O), brokenBlockPermutation: new Perm("minecraft:oak_log", {}), itemStackBeforeBreak: player.worn.Mainhand });
  reset(); hold("ls:chainsaw"); for (let y = 1; y < 6; y++) log({ x: 0, y, z: 0 }); cut(); const stays = !new Block({ x: 0, y: 3, z: 0 }).isAir; grid.set(key({ x: 0, y: 6, z: 0 }), new Perm("minecraft:oak_leaves", { persistent_bit: false })); cut(); go(2);
  ok(stays && new Block({ x: 0, y: 5, z: 0 }).isAir && dropped.length === 5 && player.worn.Mainhand.wear.damage === 5, "the chainsaw fells a tree, not a pillar", dropped.length + " logs");
  reset(); place("ls:land_mine"); player.location = { x: 0.5, y: 0, z: 0.5 }; const cow = pig(0.5, 0.5); go(100); const waits = bangs.length === 0; go(120); ok(waits && bangs.length === 1 && new Block(O).isAir, "a land mine gets ready, then goes off under feet", bangs[0]);
  reset(); place("ls:bear_trap"); const caught = pig(0.5, 0.5); go(25); const shut = new Block(O).permutation.getState("ls:set") === false, h = caught.health; go(40); components["ls:bear_trap"].onPlayerInteract({ block: new Block(O) }); ok(shut && h === 994 && caught.health === 994 && caught.effects.slowness && new Block(O).permutation.getState("ls:set"), "a bear trap snaps shut once, holds, and can be set again", h);
  reset(); place("ls:barbed_wire"); const torn = pig(0.5, 0.5); go(21); ok(torn.health < 1000 && torn.effects.slowness, "barbed wire hurts and slows"); new Block({ x: 0, y: -1, z: 0 }).setType("minecraft:air"); go(21); ok(new Block(O).isAir, "and does not hang in the air");
  reset(); place("ls:remote_bomb"); place("ls:remote_bomb", { x: 2, y: 0, z: 0 }); hold("ls:detonator"); use(); go(8); ok(bangs.length === 2 && new Block(O).isAir, "the detonator sets off every remote bomb", bangs.length); go(20); use(); go(5); ok(bangs.length === 2 && /None/.test(player.bar), "and says when there is none", player.bar);
  reset(); commands["lw:nukesbreakland"]({ sourceEntity: player }, true); hold("ls:nuclear_missile"); player.getBlockFromViewDirection = () => ({ block: new Block({ x: 0, y: -1, z: 20 }), face: "Up" }); use(); const close = live.filter((e) => e.typeId === "ls:missile").length === 0 && left() === 1; go(30);
  player.getBlockFromViewDirection = () => ({ block: new Block({ x: 0, y: -1, z: 150 }), face: "Up" }); use(); const up = live.find((e) => e.typeId === "ls:missile"); go(60); const high = up.location.y; go(100); ok(close && high > 20 && !up.isValid && !left() && props.get("ls:blasts")?.includes('"z":150'), "a missile refuses to land close, else flies there and goes off", "up to " + Math.round(high)); delete player.getBlockFromViewDirection;
  reset(); const size = grid.size, victim = pig(6, 0); grid.set(key({ x: 1, y: 0, z: 0 }), new Perm("minecraft:dirt", {})); place("ls:neutron_bomb"); answers = [0]; components["ls:nuke"].onPlayerInteract({ player, block: new Block(O) }); await new Promise((r) => setTimeout(r, 20)); go(640); ok(grid.size === size + 1 && victim.health < 900 && new Block(O).isAir, "a neutron bomb kills and breaks no block", 1000 - victim.health + " damage");
  for (const [id, slots] of [["ls:book_bag", 9], ["ls:big_book_bag", 18], ["ls:hiking_backpack", 27], ["ls:army_backpack", 54]]) {
    reset(); const bag = () => live.find((e) => e.typeId.startsWith("ls:bag_")), hit = () => { go(10); world.afterEvents.entityHitEntity.fire({ damagingEntity: player, hitEntity: bag() }); };
    hold(id); use(); const size = bag()?.box.size, gone = !left(); hit(); const back = player.worn.Mainhand?.typeId === id && !bag(); go(10); use(); go(2); bag().box.setItem(4, new ItemStack("minecraft:diamond", 7)); bag().box.setItem(5, new ItemStack("ls:book_bag")); hit();
    const full = player.worn.Mainhand?.typeId, stored = saved.size; const sheep = pig(0.5, -2); go(10); use(); go(2); const inside = bag()?.box.all();
    ok(size === slots && gone && back && full === id + "_full" && stored === 1 && inside?.["minecraft:diamond"] === 7 && !inside["ls:book_bag"] && dropped[0]?.typeId === "ls:book_bag" && !player.worn.Mainhand && live.filter((e) => e.typeId.startsWith("ls:bag_")).length === 1 && sheep.isValid && !saved.size, `${id.slice(3)} holds ${slots} and keeps what is in it when taken along`, inside);
  }
  const made = new Set(files("recipes").map((r) => (r["minecraft:recipe_shaped"] ?? r["minecraft:recipe_shapeless"])).filter(Boolean).flatMap((r) => [r.result].flat().map((x) => x.item))), mine = [...files("items/arms"), ...files("items/forged")].map((o) => o["minecraft:item"].description.identifier).filter((id) => !id.endsWith("_full")).concat([...files("blocks/arms"), ...files("blocks/forged")].map((o) => o["minecraft:block"].description.identifier));
  ok(mine.length >= 147 && mine.every((id) => made.has(id)), "all of them can be made", mine.filter((id) => !made.has(id)).join() || mine.length + "");
  const needs = [...files("recipes/arms"), ...files("recipes/forged")].flatMap((r) => { const s = r["minecraft:recipe_shaped"], l = r["minecraft:recipe_shapeless"]; return s ? Object.values(s.key) : l.ingredients; }).map((i) => i.item).filter((id) => id?.startsWith("ls:") && !items.has(id)); ok(!needs.length, "out of things that exist", needs);
}

// ---------------------------------------------------------------- the older weapons
{
  const reset = (id, n) => { go(60); clear(); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) new Block({ x, y: -1, z }).setType("minecraft:stone"); player.location = { x: 0.5, y: 0, z: -2 }; if (id) player.worn.Mainhand = new ItemStack(id, n); };
  const hold = (ticks) => { const e = { source: player, itemStack: player.worn.Mainhand }; world.afterEvents.itemStartUse.fire(e); go(ticks); world.afterEvents.itemReleaseUse.fire(e); world.afterEvents.itemStopUse.fire(e); }, all = (id) => live.filter((e) => e.typeId === id);
  const hits = (e, at, entity) => (entity ? world.afterEvents.projectileHitEntity : world.afterEvents.projectileHitBlock).fire({ projectile: e, source: player, dimension: dim, location: at, getEntityHit: () => ({ entity }) }), pig = (x, z) => dim.spawnEntity("minecraft:pig", { x, y: 0, z });
  for (const [id, kind, hurts] of [["ls:flint_spear", 0, 4.5], ["ls:bismuth_bronze_spear", 1, 6.5], ["ls:black_bronze_spear", 2, 6.8]]) {
    reset(id); player.worn.Mainhand.nameTag = "Mine"; hold(4); const soon = all("ls:hurled_spear").length === 0 && !!player.worn.Mainhand; hold(15); const s = all("ls:hurled_spear")[0], p = pig(0.5, 3); hits(s, p.location, p); go(3);
    ok(soon && s?.states["ls:kind"] === kind && Math.abs(1000 - p.health - hurts) < 1e-9 && !player.worn.Mainhand && !s.isValid && dropped[0]?.typeId === id && dropped[0].wear.damage === 2 && dropped[0].nameTag === "Mine", `${id.slice(3)} flies, hurts and falls down as itself`, 1000 - p.health);
  }
  reset("ls:flint_spear"); hold(12); const s = all("ls:hurled_spear")[0]; s.speed = undefined; s.location = { x: 0.5, y: 0, z: 9 }; hits(s, s.location); go(10); const lies = s.isValid; player.location = { x: 0.5, y: 0, z: 9 }; go(5); ok(lies && !s.isValid && player.worn.Mainhand?.typeId === "ls:flint_spear", "a spear in the ground waits until somebody comes for it");
  reset("ls:sling"); hold(25); const no = /Needs/.test(player.bar) && !all("ls:sling_stone").length; player.box.addItem(new ItemStack("ls:loose_stone", 3)); hold(40); const st = all("ls:sling_stone")[0], p = pig(0.5, 3); hits(st, p.location, p); go(3);
  ok(no && p.health === 995.5 && player.box.all()["ls:loose_stone"] === 2 && dropped[0]?.typeId === "ls:loose_stone" && player.worn.Mainhand.wear.damage === 1, "a sling throws one stone for 4.5", 1000 - p.health);
  for (const [id, pull] of [["minecraft:bow", 0], ["ls:longbow", 0.2], ["ls:recurve_bow", 0.4]]) { reset(id); const a = dim.spawnEntity("minecraft:arrow", O); a.getComponent("minecraft:projectile").owner = player; a.speed = { x: 0, y: 0, z: 3 }; let push = 0; a.applyImpulse = (v) => (push = v.z); world.afterEvents.entitySpawn.fire({ entity: a }); ok(Math.abs(push - 3 * pull) < 1e-9, `${id} pushes its arrow on`, push); }
  reset("ls:compound_bow"); player.box.addItem(new ItemStack("minecraft:arrow", 5)); player.box.addItem(new ItemStack("ls:steel_arrow", 1)); hold(25); hold(25); ok(all("ls:steel_arrow").length === 1 && all("minecraft:arrow").length === 1, "the compound bow shoots metal arrows first", player.box.all());
  reset("ls:tactical_crossbow"); player.box.addItem(new ItemStack("ls:iron_arrow", 1)); hold(20); const full = player.worn.Mainhand.typeId; go(20); use(); go(2); ok(full === "ls:tactical_crossbow_full" && all("ls:iron_arrow").length === 1 && player.worn.Mainhand.typeId === "ls:tactical_crossbow" && !player.worn.Mainhand.getDynamicPropertyIds().length, "the crossbow shoots the arrow it was loaded with", live.map((e) => e.typeId));
  reset("ls:ammo_box"); player.box.s[0] = player.worn.Mainhand.clone(); player.box.addItem(new ItemStack("ls:steel_arrow", 9)); player.box.addItem(new ItemStack("ls:loose_stone", 9)); answers = ["Put all"]; use(); await new Promise((r) => setTimeout(r, 20)); ok(!player.box.all()["ls:steel_arrow"] && !player.box.all()["ls:loose_stone"], "an ammo box takes arrows and stones", player.box.all());
  for (const id of ["ls:wooden_shield", "ls:banded_shield"]) {
    reset(id); const foe = pig(0.5, 3), blow = (damage) => { const e = { hurtEntity: player, damage, damageSource: { damagingEntity: foe }, cancel: false }; world.beforeEvents.entityHurt.fire(e); go(2); return e.cancel; };
    const down = blow(5); world.afterEvents.itemStartUse.fire({ source: player, itemStack: player.worn.Mainhand }); const up = blow(5), worn = player.worn.Mainhand.wear.damage, weak = blow(1) && player.worn.Mainhand.wear.damage === worn; foe.location = { x: 0.5, y: 0, z: -9 }; const back = blow(5); world.afterEvents.itemStopUse.fire({ source: player }); foe.location = { x: 0.5, y: 0, z: 3 };
    ok(!down && up && worn === 6 && weak && !back && !blow(5), `${id.slice(3)} stops what comes from the front while it is up`, worn);
  }
  const C = { x: 0, y: 0, z: 0 }, click = () => { components["ls:catapult"].onPlayerInteract({ player, block: new Block(C) }); go(2); }, turn = (w) => grid.set(key(C), new Perm("ls:catapult", { "ls:thrown": false, "minecraft:cardinal_direction": w }));
  for (const [id, power] of [["minecraft:cobblestone", 2.2], ["minecraft:tnt", 4], ["minecraft:fire_charge", 1.5]]) {
    reset(id, 5); turn("south"); click(); const stone = all("ls:catapult_stone")[0], left = player.worn.Mainhand.amount; go(6); click(); const waits = all("ls:catapult_stone").length === 1 && /wound/.test(player.bar); hits(stone, { x: 0, y: 0, z: 30 }); go(2); const thrown = new Block(C).permutation.getState("ls:thrown"); go(80);
    ok(stone?.speed.z > 1 && left === 4 && waits && bangs.length === 1 && bangs[0].power === power && bangs[0].causesFire === (power === 1.5) && !stone.isValid && thrown && !new Block(C).permutation.getState("ls:thrown"), `a catapult throws ${id.slice(10)}, then winds up again`, bangs[0]);
  }
  reset("minecraft:dirt"); turn("east"); click(); ok(!all("ls:catapult_stone").length && /Use it with/.test(player.bar), "it throws no dirt"); player.worn.Mainhand = new ItemStack("minecraft:cobblestone"); go(6); click(); ok(all("ls:catapult_stone")[0]?.speed.x > 0.5, "one that looks east throws east", all("ls:catapult_stone")[0]?.speed);
  reset("ls:scout_drone"); const foe = dim.spawnEntity("minecraft:zombie", { x: 0.5, y: 0, z: 8 }); foe.families = ["monster"]; pig(3, 3); player.chat = []; use(); const d = all("ls:flying_drone")[0], said = JSON.stringify(player.chat); go(60); const high = d.location.y; use(); const one = all("ls:flying_drone").length === 1; go(160);
  ok(high > 9 && one && !d.isValid && said.includes("entity.zombie.name") && !said.includes("pig") && said.includes("10 blocks south"), "the drone flies up, tells of the zombie, and comes down", said);
  reset("ls:scout_drone"); go(400); new Block({ x: 0, y: 5, z: -2 }).setType("minecraft:stone"); use(); ok(!all("ls:flying_drone").length && /open sky/.test(player.bar), "under a roof it stays in the hand");
}
console.log(failed ? `${failed} FAILED` : "all passed");
process.exitCode = failed ? 1 : 0;
