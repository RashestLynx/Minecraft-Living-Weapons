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
for (const [name, what] of [["server", "world, system, ItemStack, BlockTypes, BlockVolume, MolangVariableMap, EquipmentSlot, EntityDamageCause, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, Player"], ["server-ui", "ActionFormData"]]) {
  const d = join(dir, "node_modules/@minecraft", name);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "package.json"), '{"type":"module","exports":"./index.js"}');
  writeFileSync(join(d, "index.js"), `export const { ${what} } = globalThis.mc;`);
}

const files = (d) => readdirSync(join(pack, d), { recursive: true }).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(pack, d, f))));
const blocks = Object.fromEntries(files("blocks").map((o) => o["minecraft:block"]).map((b) => [b.description.identifier, b]));
const items = new Set([...files("items").map((o) => o["minecraft:item"].description.identifier), ...Object.keys(blocks)]);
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
  hasTag(t) { return this.tags?.includes(t) ?? false; }
  getComponent() { return undefined; }
  clone() { const s = new ItemStack(this.typeId, this.amount); return Object.assign(s, { lore: [...this.lore], props: { ...this.props }, tags: this.tags }); }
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
let live = [], dropped = [], serial = 0;
class Entity {
  constructor(typeId, location) {
    const c = entities[typeId]; if (!c && !typeId.startsWith("minecraft:")) throw new Error("no entity " + typeId);
    Object.assign(this, { typeId, location: { ...location }, id: String(++serial), dimension: dim, isValid: true, props: {}, health: 1000 });
    if (c?.["minecraft:inventory"]) this.box = new Box(c["minecraft:inventory"].inventory_size);
  }
  getComponent(n) { return n === "minecraft:inventory" && this.box ? { container: this.box } : n === "minecraft:health" ? { currentValue: this.health } : undefined; }
  getDynamicProperty(k) { return this.props[k]; }
  setDynamicProperty(k, v) { this.props[k] = v; }
  getHeadLocation() { return this.location; }
  matches({ families }) { return families.every((f) => entities[this.typeId]?.["minecraft:type_family"]?.family.includes(f)); }
  applyDamage(n) { this.health -= n; }
  applyKnockback() {}
  setOnFire() {}
  remove() { this.isValid = false; live = live.filter((e) => e !== this); }
}
const dim = {
  id: "minecraft:overworld", heightRange: { min: -64, max: 320 }, getBlock: (p) => new Block(p), playSound() {}, spawnParticle() {},
  spawnEntity: (t, l) => { const e = new Entity(t, l); live.push(e); return e; }, spawnItem: (s) => dropped.push(s.clone()),
  getEntities: ({ type, location: l, maxDistance: d = 1e9 }) => live.filter((e) => (!type || e.typeId === type) && (!l || Math.hypot(e.location.x - l.x, e.location.y - l.y, e.location.z - l.z) <= d)),
  getBlockBelow: ({ x, y, z }) => { for (let k = Math.min(y, 80); k >= -64; k--) if (grid.has(key({ x, y: k, z }))) return new Block({ x, y: k, z }); },
  getBlockFromRay: () => undefined,
  getEntitiesFromRay: () => live.filter((e) => e.typeId === "minecraft:pig").map((entity) => ({ entity, distance: 5 })),
  fillBlocks: (v, t) => { for (let y = v.from.y; y <= v.to.y; y++) new Block({ x: v.from.x, y, z: v.from.z }).setType(t); },
};
class Player { constructor() { Object.assign(this, { id: "p", typeId: "minecraft:player", isValid: true, dimension: dim, location: { x: 0.5, y: 0, z: -2 }, mode: "Survival", box: new Box(36), worn: {}, props: {}, selectedSlotIndex: 0, health: 20, bar: "", chat: [], onScreenDisplay: { setActionBar: (t) => (this.bar = t) }, camera: { fade() {} } }); }
  getGameMode() { return this.mode; } getHeadLocation() { return { ...this.location, y: this.location.y + 1.6 }; } getViewDirection() { return { x: 0, y: 0, z: 1 }; } getBlockFromViewDirection() { return this.aim && { block: new Block(this.aim) }; }
  getDynamicProperty(k) { return this.props[k]; } setDynamicProperty(k, v) { this.props[k] = v; } sendMessage(t) { this.chat.push(t); }
  playAnimation() {} playSound() {} spawnParticle() {} runCommand() {} addEffect() {} removeEffect() {} applyDamage(n) { this.health -= n; } matches() { return false; } applyKnockback() {} setOnFire() {}
  getComponent(n) { return n === "minecraft:inventory" ? { container: this.box } : n === "minecraft:health" ? { currentValue: this.health } : n === "minecraft:equippable" ? { getEquipment: (s) => this.worn[s]?.clone(), setEquipment: (s, i) => (this.worn[s] = i?.clone()) } : undefined; } }
const player = new Player();
const world = { beforeEvents: signals(), afterEvents: signals(), getPlayers: () => [player], getAllPlayers: () => [player], getDimension: () => dim, getDynamicProperty: (k) => props.get(k), setDynamicProperty: (k, v) => props.set(k, v) };
const system = { currentTick: 0, beforeEvents: signals(), run: (f) => system.runTimeout(f, 1), runInterval: (f) => intervals.push(f), runTimeout: (f, t = 1) => timeouts.push([system.currentTick + Math.max(t, 1), f]), sendScriptEvent: (id, text) => events.push([id, text]) };
let answers = [];
class ActionFormData { constructor() { this.b = []; } title() { return this; } body() { return this; } button(t) { this.b.push(t); return this; } async show() { const a = answers.shift(); return { selection: a === undefined ? undefined : typeof a === "number" ? a : this.b.findIndex((t) => t.includes(a)) }; } }
const names = new Proxy({}, { get: (t, k) => k });
globalThis.mc = { world, system, ItemStack, Player, ActionFormData, BlockTypes: { get: () => undefined }, BlockVolume: class { constructor(from, to) { Object.assign(this, { from, to }); } }, MolangVariableMap: class { setVector3() {} setFloat() {} }, EquipmentSlot: names, EntityDamageCause: names, CommandPermissionLevel: names, CustomCommandParamType: names, CustomCommandStatus: names };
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
const clear = () => { grid.clear(); live = []; dropped = []; player.box = new Box(36); player.worn = {}; };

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
console.log(failed ? `${failed} FAILED` : "all passed");
process.exitCode = failed ? 1 : 0;
