// Plays the add-on on Mojang's own server with a simulated player. Started by test/server.py, never part of the add-on.
import { world, system, ItemStack, BlockPermutation, EquipmentSlot, InputPermissionCategory } from "@minecraft/server";
import { spawnSimulatedPlayer } from "@minecraft/server-gametest";
import { ITEMS, BLOCKS, ENTITIES, PARTS } from "./lists.js";

let good = 0, bad = 0, dim, p;
const Y = 100, say = (t) => console.info("LW " + t);
const ok = (c, t) => { c ? good++ : bad++; say((c ? "ok " : "FAILED ") + t); return !!c; };
const wait = (n) => system.waitTicks(n);
const until = async (f, n = 100) => { for (let i = 0; i < n; i++) { try { if (f()) return true; } catch (e) { /* not yet */ } await wait(1); } return false; };
const hp = (e) => (e.isValid ? e.getComponent("minecraft:health")?.currentValue ?? 0 : 0);
const bag = () => p.getComponent("minecraft:inventory").container;
const count = (id) => { let n = 0; const c = bag(); for (let i = 0; i < c.size; i++) if (c.getItem(i)?.typeId === id) n += c.getItem(i).amount; return n; };
const near = (type, at, r = 6) => dim.getEntities({ ...(type ? { type } : {}), location: at, maxDistance: r });
const drops = (id, at, r = 8) => near("minecraft:item", at, r).filter((e) => e.getComponent("minecraft:item").itemStack.typeId === id);
const block = (x, y, z) => dim.getBlock({ x, y, z });
const fill = (a, b, id) => { for (let y = a[1]; y <= b[1]; y += 12) dim.runCommand(`fill ${a[0]} ${y} ${a[2]} ${b[0]} ${Math.min(b[1], y + 11)} ${b[2]} ${id}`); };
const holes = () => { let n = 0; for (let x = 20; x <= 60; x++) for (let z = 20; z <= 60; z++) if (block(x, Y - 1, z).isAir) n++; return n; };

let placed = 0; world.afterEvents.playerPlaceBlock.subscribe((e) => { placed++; say("placed " + e.block.typeId); });
/** A clean stone floor, nobody on it, and the player at one end of it with these things. */
async function fresh(...things) {
  fill([20, Y - 4, 20], [60, Y - 1, 60], "stone");
  fill([20, Y, 20], [60, Y + 23, 60], "air");
  for (const e of dim.getEntities({ location: { x: 40, y: Y, z: 40 }, maxDistance: 70 })) if (e.typeId !== "minecraft:player") e.remove();
  for (const e of p.getEffects()) p.removeEffect(e.typeId);
  bag().clearAll();
  p.stopUsingItem();
  p.selectedSlotIndex = 0;
  things.forEach(([id, n = 1], i) => bag().setItem(i, new ItemStack(id, n)));
  p.selectedSlotIndex = 0;
  p.extinguishFire?.();
  p.getComponent("minecraft:health").resetToMaxValue();
  p.teleport({ x: 40.5, y: Y, z: 30.5 }, { rotation: { x: 0, y: 0 } });
  p.setRotation?.({ x: 0, y: 0 });
  await wait(6);
}
const worn = (slot, id, who = p) => who.getComponent("minecraft:equippable").setEquipment(slot, id && new ItemStack(id));
/** Kept in a name of its own: the game forgets items that nobody holds. */
const dent = (slot = 0) => { const s = bag().getItem(slot), d = s?.getComponent("minecraft:durability"); return d?.damage; };
const mob = (type, x, z, y = Y) => dim.spawnEntity("minecraft:" + type, { x, y, z });
/** The simulated player only ever puts down what is in its first pocket. */
const put = async (slot, x, z, id, y = Y) => { if (slot) bag().swapItems(0, slot, bag()); p.selectedSlotIndex = 0; await wait(6); p.useItemInSlotOnBlock(0, { x, y: y - 1, z }, "Up", { x: 0.5, y: 1, z: 0.5 }); const r = await until(() => block(x, y, z).typeId === id, 10); await wait(2); p.stopUsingItem(); await wait(20); if (slot) bag().swapItems(0, slot, bag()); return r; };
/** What the lore of a box says. */
const boxed = (slot) => (bag().getItem(slot)?.getLore() ?? []).join().replace(/§./g, "");
const touch = async (x, z, y = Y) => { p.interactWithBlock({ x, y, z }, "Up"); await wait(4); };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Somebody who stays where they are. */
const stand = (z, type = "minecraft:cow", x = 40.5) => { const e = dim.spawnEntity(type, { x, y: Y, z }); e.addEffect("slowness", 9999, { amplifier: 20, showParticles: false }); return e; };
const aim = async (at) => { p.lookAtLocation(at); await wait(4); };
const use = async (slot = 0) => { const r = p.useItemInSlot(slot); await wait(1); p.stopUsingItem(); return r; };

const parts = {
  async things() {
    const no = [];
    for (const id of ITEMS) try { new ItemStack(id); } catch (e) { no.push(id); }
    ok(!no.length, `${ITEMS.length} items exist ${no}`);
    const nb = [];
    for (const id of BLOCKS) { try { block(40, Y, 45).setType(id); await wait(2); if (block(40, Y, 45).typeId !== id) nb.push(id); } catch (e) { nb.push(id + e); } }
    ok(!nb.length, `${BLOCKS.length} blocks stand ${nb}`);
    const ne = [];
    for (const id of ENTITIES) try { const e = dim.spawnEntity(id, { x: 45, y: Y, z: 45 }); if (!e.isValid) ne.push(id); e.remove(); } catch (e) { ne.push(id + e); }
    ok(!ne.length, `${ENTITIES.length} entities appear ${ne}`);
  },
  async throwing() {
    for (const [n, digs] of [["dynamite", true], ["hand_grenade", false]]) {
      await fresh(["ls:" + n, 3]); const cow = stand(39.5); await aim({ x: 40.5, y: Y + 1.6, z: 60 }); await use();
      ok(count("ls:" + n) === 2, `${n}: one is used up (${count("ls:" + n)})`);
      ok(await until(() => near("ls:thrown_" + n, p.location, 30).length, 5), `${n} flies`);
      let last; for (let i = 0; i < 130; i++) { const [e] = near("ls:thrown_" + n, p.location, 40); if (!e) break; last = { ...e.location }; await wait(1); }
      await wait(3); say(`${n} went off at ${JSON.stringify(last)}`);
      ok(hp(cow) < 10, `${n} hurts (${hp(cow)})`); ok(digs === holes() > 0, `${n}: ${holes()} blocks gone`);
    }
    await fresh(["ls:smoke_grenade", 2]); let z = stand(40.5, "minecraft:zombie"); await aim({ x: 40.5, y: Y, z: 38 }); await use();
    ok(await until(() => z.getEffect("slowness")?.amplifier === 6 || (z.removeEffect("slowness"), false), 160), "smoke stops a zombie");
    await fresh(["ls:flashbang", 2]); z = stand(38.5); await aim({ x: 40.5, y: Y, z: 37 }); await use();
    ok(await until(() => z.getEffect("blindness"), 130), "flashbang blinds a mob"); ok(p.getEffect("blindness"), "flashbang blinds the thrower");
    await fresh(["ls:fire_bottle", 2]); z = stand(39.5, "minecraft:cow", 41.5); await aim({ x: 40.5, y: Y + 1.6, z: 60 }); await use();
    ok(await until(() => { let n = 0; for (let x = 35; x < 46; x++) for (let q = 34; q < 46; q++) if (block(x, Y, q).typeId.endsWith("fire")) n++; return n > 4; }, 60), "fire bottle burns the ground"); ok(await until(() => hp(z) < 10, 40), `fire bottle hurts (${hp(z)})`);
    await fresh(["ls:sticky_bomb", 2]); z = stand(34.5); await aim({ x: 40.5, y: Y + 1, z: 34.5 }); await use();
    if (ok(await until(() => near("ls:stuck_bomb", z.location, 4).length, 40), "sticky bomb sticks to a cow")) { z.teleport({ x: 45.5, y: Y, z: 45.5 }); await wait(4); ok(near("ls:stuck_bomb", { x: 45.5, y: Y, z: 45.5 }, 3).length, "and goes along with it"); ok(await until(() => hp(z) < 10, 110), "and goes off"); }
    await fresh(["ls:sticky_bomb", 1]); fill([36, Y, 40], [45, Y + 5, 40], "stone"); await aim({ x: 40.5, y: Y + 2, z: 40 }); await use();
    ok(await until(() => near("ls:stuck_bomb", { x: 40.5, y: Y + 2, z: 40 }, 3).length, 40), "sticky bomb sticks to a wall"); await until(() => !near("ls:stuck_bomb", p.location, 30).length, 110);
    await fresh(["ls:throwing_knife", 4]); z = stand(36.5); await aim({ x: 40.5, y: Y + 0.9, z: 36.5 }); await use();
    ok(await until(() => hp(z) <= 5, 30), `throwing knife hurts (${hp(z)})`); ok(drops("ls:throwing_knife", z.isValid ? z.location : p.location, 9).length === 1, "and lies there");
  },
  async launchers() {
    await fresh(["ls:rocket_launcher"]); await use(); ok(!near("ls:thrown_rocket", p.location, 20).length, "no rocket without ammo");
    await fresh(["ls:rocket_launcher"], ["ls:rocket", 3]); let z = stand(52.5); await aim({ x: 40.5, y: Y + 0.5, z: 52.5 }); await use();
    ok(count("ls:rocket") === 2, `a rocket is used (${count("ls:rocket")})`); ok(await until(() => hp(z) <= 0, 60), "rocket kills"); ok(holes() > 0, `rocket digs (${holes()})`); const worn = bag().getItem(0); ok(worn.getComponent("minecraft:durability").damage === 1, "launcher wears");
    await fresh(["ls:grenade_launcher"], ["ls:hand_grenade", 3]); z = stand(43.5, "minecraft:cow", 41.8); await aim({ x: 40.5, y: Y + 1.6, z: 60 }); await use();
    ok(await until(() => hp(z) < 10, 60), "grenade launcher hurts"); ok(!holes(), "and digs nothing"); ok(count("ls:hand_grenade") === 2, "and uses a grenade");
  },
  async holding() {
    await fresh(["ls:flamethrower"], ["minecraft:blaze_powder", 5]); let z = stand(35.5); await aim({ x: 40.5, y: Y + 0.8, z: 35.5 });
    p.useItemInSlot(0); await wait(50); p.stopUsingItem(); await wait(2);
    ok(hp(z) < 10, `flamethrower burns (${hp(z)})`); ok(count("minecraft:blaze_powder") === 3, `flamethrower used ${5 - count("minecraft:blaze_powder")} powder in 2.5 s`);
    const left = count("minecraft:blaze_powder"); await wait(60); ok(count("minecraft:blaze_powder") === left, "and stops when let go");
    await fresh(["ls:compound_bow"], ["minecraft:arrow", 5]); z = stand(48.5, "minecraft:iron_golem"); await aim({ x: 40.5, y: Y + 1.6, z: 48.5 });
    p.useItemInSlot(0); await wait(25); p.stopUsingItem();
    ok(await until(() => hp(z) < 100, 40), `compound bow hits (${hp(z)})`); ok(count("minecraft:arrow") === 4, `and uses an arrow (${count("minecraft:arrow")})`);
  },
  async traps() {
    await fresh(["ls:remote_bomb", 4], ["ls:detonator"]); 
    ok(p.useItemInSlotOnBlock(0, { x: 40, y: Y - 1, z: 33 }, "Up", { x: 0.5, y: 1, z: 0.5 }) && await until(() => block(40, Y, 33).typeId === "ls:remote_bomb", 10), "remote bomb is placed");
    p.teleport({ x: 40.5, y: Y, z: 50.5 }); await wait(5); p.stopUsingItem(); p.selectedSlotIndex = 1; await wait(5); const r = await use(1); await wait(20); say(`detonator ${r}: ${block(40, Y, 33).typeId}, under it ${block(40, Y - 1, 33).typeId}, placed events ${placed}, hp ${hp(p)}`);
    ok(await until(() => block(40, Y, 33).isAir && block(40, Y - 1, 33).isAir, 30), "detonator sets it off"); ok(hp(p) > 0, "player lives");
    await fresh(["ls:land_mine", 4]); p.useItemInSlotOnBlock(0, { x: 40, y: Y - 1, z: 34 }, "Up", { x: 0.5, y: 1, z: 0.5 });
    ok(await until(() => block(40, Y, 34).typeId === "ls:land_mine", 10), "land mine is placed"); await wait(60);
    ok(block(40, Y, 34).typeId === "ls:land_mine", "and waits"); let z = dim.spawnEntity("minecraft:cow", { x: 40.5, y: Y + 0.3, z: 34.5 });
    ok(await until(() => hp(z) < 10 && block(40, Y, 34).isAir, 30), "a cow sets off the mine");
    await fresh(); block(40, Y, 40).setType("ls:bear_trap"); await wait(5); z = dim.spawnEntity("minecraft:zombie", { x: 40.5, y: Y + 0.2, z: 40.5 });
    ok(await until(() => hp(z) <= 15 && z.getEffect("slowness"), 30), `bear trap holds (${hp(z)})`); ok(block(40, Y, 40).permutation.getState("ls:set") === false, "and is shut");
    z.remove(); await aim({ x: 40.5, y: Y, z: 40.5 }); p.teleport({ x: 40.5, y: Y, z: 38.5 }); await wait(3); p.interactWithBlock({ x: 40, y: Y, z: 40 }, "Up"); ok(await until(() => block(40, Y, 40).permutation.getState("ls:set"), 20), "and can be set again");
    await fresh(); block(40, Y, 40).setType("ls:barbed_wire"); z = dim.spawnEntity("minecraft:zombie", { x: 40.5, y: Y + 0.2, z: 40.5 }); ok(await until(() => hp(z) < 20 && z.getEffect("slowness"), 60), `barbed wire hurts (${hp(z)})`);
  },
  async bags() {
    for (const [n, size] of [["book_bag", 9], ["big_book_bag", 18], ["hiking_backpack", 27], ["army_backpack", 54]]) {
      await fresh(["ls:" + n]); await aim({ x: 40.5, y: Y - 1, z: 33.5 }); await use();
      const look = () => near("ls:bag_" + n, p.location, 8)[0]; if (!ok(await until(look, 20), n + " is set down")) continue;
      ok(!count("ls:" + n), n + " left the hand"); let c = look().getComponent("minecraft:inventory").container; ok(c.size === size, `${n} has ${c.size} slots`);
      const sword = new ItemStack("minecraft:diamond_sword"); sword.nameTag = "Mine"; c.setItem(0, sword); c.setItem(size - 1, new ItemStack("minecraft:dirt", 33));
      dim.spawnEntity("minecraft:pig", { x: 41.5, y: Y, z: 33.5 });
      await wait(10); p.attackEntity(look()); ok(await until(() => !look() && count(`ls:${n}_full`) === 1, 20), n + " is taken along full");
      await wait(20); const pigs = near("minecraft:pig", p.location, 20).length; p.teleport({ x: 50.5, y: Y, z: 40.5 }, { rotation: { x: 0, y: 0 } }); await wait(5); await aim({ x: 50.5, y: Y - 1, z: 43.5 });
      let slot = 0; for (let i = 0; i < 36; i++) if (bag().getItem(i)?.typeId === `ls:${n}_full`) slot = i; await use(slot);
      if (!ok(await until(look, 80), n + " is set down again")) continue; await wait(3); c = look().getComponent("minecraft:inventory").container;
      ok(c.getItem(0)?.nameTag === "Mine" && c.getItem(size - 1)?.amount === 33, `${n} kept what is in it`); ok(near("minecraft:pig", p.location, 30).length === pigs, `${n}: no pig was doubled (${pigs}, ${near("minecraft:pig", p.location, 30).length})`); ok(near("ls:bag_" + n, p.location, 30).length === 1, n + " is there once");
    }
  },
  async swinging() {
    for (const [n, want] of [["combat_knife", 5], ["machete", 6], ["katana", 9], ["battle_axe", 12], ["war_hammer", 11], ["spiked_bat", 7], ["longsword", 8], ["flanged_mace", 8], ["halberd", 9], ["chainsaw", 8]]) {
      await wait(30); await fresh(["ls:" + n]); const z = stand(32.8, "minecraft:iron_golem"); await aim({ x: 40.5, y: Y + 1.3, z: 32.8 }); const a = p.attackEntity(z); await wait(3); const d = 100 - hp(z);
      ok(d >= want && d <= want + 2, `${n} hits for ${d}, wanted ${want} (${a})`);
      if (n === "flanged_mace") ok(z.getEffect("slowness") && z.getEffect("weakness"), "a mace dazes whoever it hits"); else ok(!z.getEffect("weakness"), `${n} does not`);
    }
    await fresh(["ls:war_hammer"]); const a = dim.spawnEntity("minecraft:cow", { x: 40.5, y: Y, z: 32.5 }), b = dim.spawnEntity("minecraft:cow", { x: 42, y: Y, z: 33.5 }); await wait(5); const z0 = b.isValid ? { ...b.location } : null; p.attackEntity(a); await wait(12);
    ok(b.isValid && Math.hypot(b.location.x - z0.x, b.location.z - z0.z) > 1, "war hammer throws back who stands near");
    const tree = (leaf) => { fill([40, Y, 33], [40, Y + 6, 33], "oak_log"); if (leaf) for (let x = 38; x <= 42; x++) for (let q = 31; q <= 35; q++) if (x !== 40 || q !== 33) block(x, Y + 5, q).setPermutation(BlockPermutation.resolve("minecraft:oak_leaves", { persistent_bit: false, update_bit: false })); };
    const logs = () => { let n = 0; for (let y = 0; y < 8; y++) if (block(40, Y + y, 33).typeId === "minecraft:oak_log") n++; return n; };
    for (const [leaf, left] of [[true, 0], [false, 6]]) { await fresh(["ls:chainsaw"]); tree(leaf); await aim({ x: 40.5, y: Y + 0.5, z: 33 }); p.breakBlock({ x: 40, y: Y, z: 33 }, "North"); await until(() => logs() < 7, 80); await wait(5); ok(logs() === left, `chainsaw: ${leaf ? "tree" : "log pillar"} has ${logs()} logs left, wanted ${left}`); p.stopBreakingBlock?.(); }
  },
  /** Whatever flies stops at a wall, however thin it is and however fast it comes. */
  async walls() {
    const seen = []; world.afterEvents.entitySpawn.subscribe(({ entity: e }) => { try { if (e.typeId === "ls:stuck_hook" || e.typeId === "ls:stuck_bomb" || (e.typeId === "minecraft:item" && /knife|bola/.test(e.getComponent("minecraft:item").itemStack.typeId))) seen.push({ ...e.location }); } catch (x) {} });
    for (const [id, up, z] of [["grappling_hook", 8, 30.5], ["grappling_hook", 1.6, 31.2], ["grappling_hook", 6, 35.5], ["bola", 5, 33.5], ["bola", 2, 34.1], ["sticky_bomb", 2, 30.5], ["sticky_bomb", 4, 34.5], ["sticky_bomb", 6, 35.8], ["throwing_knife", 5, 33.5], ["throwing_knife", 2, 31.7]]) {
      await fresh(["ls:" + id, 2]); fill([34, Y, 38], [47, Y + 12, 38], "obsidian"); p.teleport({ x: 40.5, y: Y, z }); await wait(5); await aim({ x: 40.5, y: Y + up, z: 38 }); seen.length = 0; await use(); await until(() => seen.length, 30); const l = seen[0]; ok(l && l.z > 37.4 && l.z < 38.1, `${id} stops at the wall (${l && [l.y - Y, l.z].map((n) => n.toFixed(1))})`); }
    for (const [id, ammo] of [["tranquilizer_gun", "tranquilizer_dart"], ["rocket_launcher", "rocket"]]) { await fresh(["ls:" + id], ["ls:" + ammo, 2]); fill([34, Y, 38], [47, Y + 12, 38], "obsidian"); const c = stand(40.2); await aim({ x: 40.5, y: Y + 0.9, z: 40 }); await use(); await wait(30); ok(c.getEffect("slowness")?.amplifier === 20 && block(40, Y, 38).typeId === "minecraft:obsidian", `${id} does not reach a cow behind it`); }
  },
  /** Trees with a trunk four logs thick, as the world grows them. */
  async thick() {
    const logs = () => { let n = 0; for (let x = 22; x <= 58; x++) for (let z = 22; z <= 58; z++) for (let y = 0; y < 23; y++) if (/_log$/.test(block(x, Y + y, z)?.typeId ?? "")) n++; return n; };
    for (const wood of ["spruce", "jungle", "dark_oak"]) {
      await fresh(["ls:chainsaw"]); fill([30, Y - 1, 30], [50, Y - 1, 50], "dirt"); const all = []; for (const [x, z] of [[40, 34], [41, 34], [40, 35], [41, 35]]) { block(x, Y, z).setType("minecraft:" + wood + "_sapling"); all.push([x, z]); }
      let grew = false; for (let i = 0; i < 60 && !grew; i++) { bag().setItem(1, new ItemStack("minecraft:bone_meal", 64)); p.useItemInSlotOnBlock(1, { x: 40, y: Y, z: 34 }, "Up", { x: 0.5, y: 0.5, z: 0.5 }); await wait(2); p.stopUsingItem(); await wait(2); grew = /_log$/.test(block(40, Y, 34).typeId); }
      const n = logs(), thick = all.every(([x, z]) => /_log$/.test(block(x, Y, z).typeId)); if (!ok(grew && thick, `${wood} grows thick (${n} logs, ${block(40, Y, 34).typeId})`)) continue;
      p.selectedSlotIndex = 0; p.teleport({ x: 40.5, y: Y, z: 31.5 }); await aim({ x: 40.5, y: Y + 0.5, z: 34 }); p.breakBlock({ x: 40, y: Y, z: 34 }, "North"); await until(() => block(41, Y, 35).isAir, 60); await wait(5); p.stopBreakingBlock?.(); ok(logs() === 0, `chainsaw fells all of it (${logs()} left)`);
    }
  },
  async taser() {
    await fresh(["ls:taser"], ["ls:battery", 2]); const z = mob("zombie", 40.5, 34.5), other = spawnSimulatedPlayer({ dimension: dim, x: 46.5, y: Y, z: 30.5 }, "Other", "Survival"); await wait(10);
    await aim({ x: z.location.x, y: Y + 1, z: z.location.z }); const at = { ...z.location }; await use(); await wait(3);
    ok(z.getEffect("slowness")?.amplifier === 9 && hp(z) >= 18, `taser drops a zombie and hardly hurts it (${hp(z)})`); const lay = { ...z.location }; p.teleport({ x: lay.x, y: Y, z: lay.z - 1.2 }); const h = hp(p); await wait(55);
    ok(flat(z.location, lay) < 0.3 && hp(p) === h, `it stays there and hurts nobody (${flat(z.location, lay).toFixed(2)}, ${hp(p)})`);
    ok(await until(() => flat(z.location, lay) > 0.5 || hp(p) < h, 140), "then it gets up and comes on"); z.remove(); p.getComponent("minecraft:health").resetToMaxValue();
    fill([42, Y, 33], [50, Y + 3, 33], "stone"); const far = mob("cow", 44.5, 34.7); p.teleport({ x: 44.5, y: Y, z: 30.5 }); await aim({ x: 44.5, y: Y + 1, z: 34.7 }); await wait(50); await use(); await wait(3); ok(!far.getEffect("slowness"), "taser does not go through walls"); far.remove(); await wait(60);
    p.teleport({ x: 43.5, y: Y, z: 30.5 }); other.teleport({ x: 46.5, y: Y, z: 30.5 }); await wait(20); await aim({ x: 46.5, y: Y + 1, z: 30.5 }); await use(); await wait(4);
    const can = () => other.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory.Movement); ok(!can() && hp(other) >= 18, `taser takes the legs from another player (${hp(other)})`);
    other.getComponent("minecraft:inventory").container.setItem(0, new ItemStack("ls:dynamite", 2)); other.useItemInSlot(0); await wait(3); ok(other.getComponent("minecraft:inventory").container.getItem(0)?.amount === 2, "who cannot throw anything");
    other.lookAtEntity(p); other.attackEntity(p); await wait(3); ok(hp(p) === 20, `nor hit (${hp(p)})`); await wait(85); ok(can(), "and after four seconds can walk again");
    await wait(10); await use(); await wait(3); ok(can(), "it does not work again right away"); await wait(100); await use(); await wait(3); ok(!can(), "but a little later"); await wait(90);
    const s = bag().getItem(0), d = s.getComponent("minecraft:durability"); ok(d.damage === 5, `five shots are gone (${d.damage})`); d.damage = d.maxDurability; bag().setItem(0, s); await use(); await wait(2);
    ok(count("ls:battery") === 1 && dent() === 1, `a new battery goes in by itself (${count("ls:battery")})`); other.disconnect?.();
  },
  async sleep() {
    await fresh(["ls:tranquilizer_gun"], ["ls:tranquilizer_dart", 3]); const c = mob("cow", 40.5, 36.5); await wait(5); await aim({ x: c.location.x, y: Y + 0.9, z: c.location.z }); await use();
    if (ok(await until(() => c.getEffect("slowness")?.amplifier === 9, 20), "a dart puts a cow to sleep")) { ok(hp(c) === 10 && count("ls:tranquilizer_dart") === 2, "without hurting it"); const l = { ...c.location }; await wait(100); ok(flat(l, c.location) < 0.3, "it sleeps on"); c.applyDamage(1); await wait(3); ok(!c.getEffect("slowness"), "and wakes when it is hurt"); }
    await fresh(["ls:bola", 3]); const g = mob("pig", 40.5, 35.5); await wait(5); await aim({ x: g.location.x, y: Y + 0.6, z: g.location.z }); await use(); ok(await until(() => g.getEffect("slowness"), 20), "a bola ties a pig"); const l = { ...g.location }; await wait(60);
    ok(flat(l, g.location) < 0.6 && drops("ls:bola", g.location, 9).length + (count("ls:bola") - 2) === 1, `it stays, and the bola lies there (${flat(l, g.location).toFixed(2)})`); ok(await until(() => !g.getEffect("slowness"), 140), "and is free after 8 seconds");
    await fresh(["ls:tactical_crossbow"], ["minecraft:arrow", 5]); const i = stand(42.5, "minecraft:iron_golem"); await aim({ x: 40.5, y: Y + 1.6, z: 42.5 }); p.useItemInSlot(0); await wait(8); const early = bag().getItem(0).typeId; await wait(8); p.stopUsingItem(); await wait(2);
    ok(early === "ls:tactical_crossbow" && bag().getItem(0)?.typeId === "ls:tactical_crossbow_full" && count("minecraft:arrow") === 4, `crossbow loads in under a second (${early}, ${bag().getItem(0)?.typeId})`); await wait(12); ok(hp(i) === 100, "and does not go off by itself"); await use();
    ok(await until(() => hp(i) < 92, 30), `and shoots hard (${hp(i)})`); const w = bag().getItem(0); ok(w?.typeId === "ls:tactical_crossbow" && w.getComponent("minecraft:durability").damage === 1, "it is empty then and wears");
  },
  async sight() {
    await fresh(["ls:tactical_crossbow"], ["ls:red_dot_sight", 1], ["minecraft:arrow", 3]); block(40, Y, 33).setType("ls:gunsmith_table"); await aim({ x: 40.5, y: Y + 0.5, z: 33 }); let held; const heard = world.beforeEvents.playerInteractWithBlock.subscribe((e) => { held = e.itemStack?.typeId; }); p.useItemInSlotOnBlock(0, { x: 40, y: Y, z: 33 }, "North", { x: 0.5, y: 0.5, z: 0 }); await wait(4); p.stopUsingItem(); await wait(10); world.beforeEvents.playerInteractWithBlock.unsubscribe(heard); const lore = () => (bag().getItem(0)?.getLore() ?? []).join();
    ok(!count("ls:red_dot_sight") && lore().includes("Red Dot"), `the table puts a sight on the crossbow (${lore()}, used with ${held})`); block(40, Y, 33).setType("air"); await wait(10); p.useItemInSlot(0); await wait(18); p.stopUsingItem(); await wait(2); ok(bag().getItem(0)?.typeId === "ls:tactical_crossbow_full" && lore().includes("Red Dot"), `it stays on when it is loaded (${bag().getItem(0)?.typeId}, ${lore()})`);
  },
  async snares() {
    await fresh(["ls:snare", 2], ["ls:rabbit_snare"], ["ls:deadfall"], ["ls:stakes", 5]); ok(await put(0, 40, 33, "ls:snare") && await put(1, 42, 33, "ls:rabbit_snare") && await put(2, 38, 33, "ls:deadfall"), "snares and deadfall are placed"); p.teleport({ x: 40.5, y: Y, z: 22.5 });
    let z = mob("husk", 40.5, 33.5), c = mob("chicken", 42.5, 33.5), g = mob("pig", 38.5, 33.5); const set = (x) => block(x, Y, 33).permutation.getState("ls:set");
    ok(await until(() => !set(40) && !set(42) && !set(38), 30), "all three snap shut"); ok(hp(g) <= 0 || !g.isValid, `deadfall kills a pig (${hp(g)})`); await wait(80); ok(flat(z.location, { x: 40.5, z: 33.5 }) < 0.7 && flat(c.location, { x: 42.5, z: 33.5 }) < 0.7 && hp(c) === 4, `both are held (${flat(z.location, { x: 40.5, z: 33.5 }).toFixed(2)}, ${flat(c.location, { x: 42.5, z: 33.5 }).toFixed(2)})`);
    block(42, Y, 33).setType("air"); await wait(3); ok(!c.getEffect("slowness"), "breaking it lets the hen go"); z.remove(); c.remove(); await wait(3); p.teleport({ x: 38.5, y: Y, z: 31.5 }); await wait(3); await touch(38, 33); ok(set(38), "the deadfall can be set again");
    p.teleport({ x: 30.5, y: Y, z: 22.5 }); g = mob("pig", 38.5, 39.5); ok(await until(() => !set(38), 200), "and its bait brings a pig");
    await fresh(["ls:stakes", 5]); for (let x = 36; x <= 45; x++) block(x, Y, 36).setType("ls:stakes"); p.teleport({ x: 40.5, y: Y, z: 31.5 }); z = mob("husk", 40.5, 41.5); ok(await until(() => hp(z) < 20, 160), `stakes hurt a husk that runs through (${hp(z)})`);
    await fresh(["ls:snare", 2]); p.teleport({ x: 40.5, y: Y, z: 33.5 }); block(40, Y, 33).setType("ls:snare"); await wait(12); const held = () => !p.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory.Movement); ok(held(), "a snare catches a player"); await wait(85); ok(!held(), "and lets go after four seconds");
    await fresh(); fill([39, Y - 3, 39], [41, Y - 1, 41], "air"); for (let x = 39; x <= 41; x++) for (let q = 39; q <= 41; q++) if (x !== 40 || q !== 40) block(x, Y - 1, q).setType("ls:pit_cover"); block(40, Y - 1, 40).setType("ls:pit_cover"); await wait(12);
    c = mob("chicken", 40.5, 40.5, Y + 0.1); await wait(15); ok(block(40, Y - 1, 40).typeId === "ls:pit_cover", "a pit cover lies there and carries a hen"); c.remove(); z = mob("husk", 40.5, 40.5, Y + 0.1); ok(await until(() => z.location.y < Y - 1.5 && block(39, Y - 1, 39).isAir, 40), `a husk falls in (${z.location.y})`);
  },
  async blasts() {
    await fresh(["ls:claymore", 2]); ok(await put(0, 40, 34, "ls:claymore"), "claymore is placed"); let b = stand(32.9, "minecraft:zombie"); p.teleport({ x: 30.5, y: Y, z: 24.5 }); await wait(70); ok(block(40, Y, 34).typeId === "ls:claymore", "it does not mind who is behind it"); const h = hp(b); let f = stand(37, "minecraft:zombie");
    ok(await until(() => block(40, Y, 34).isAir, 20), "it goes off at who walks in front"); await wait(3); ok(hp(f) <= 5 && hp(b) === h && !holes(), `it hurts only them and breaks nothing (${hp(f)}, ${hp(b)}, ${holes()})`);
    await fresh(["ls:c4_door_charge", 3]); fill([34, Y, 36], [46, Y + 4, 37], "stone_bricks"); block(40, Y + 1, 39).setType("glass"); await aim({ x: 40.5, y: Y + 1.5, z: 36 }); p.teleport({ x: 40.5, y: Y, z: 33.5 }); await wait(3); p.useItemInSlotOnBlock(0, { x: 40, y: Y + 1, z: 36 }, "North", { x: 0.5, y: 0.5, z: 0 });
    ok(await until(() => block(40, Y + 1, 35).typeId === "ls:c4_door_charge", 10), "door charge sticks to a wall"); await wait(5); p.stopUsingItem(); await touch(40, 35, Y + 1); p.teleport({ x: 40.5, y: Y, z: 25.5 }); await wait(50); ok(!block(40, Y + 1, 35).isAir, "and waits"); await wait(40);
    let gone = 0; for (let x = 34; x <= 46; x++) for (let y = 0; y < 5; y++) for (let q = 36; q <= 37; q++) if (block(x, Y + y, q).isAir) gone++; ok(gone === 4 && block(40, Y, 37).isAir && !block(40, Y + 1, 39).isAir, `it opens a way as big as a door (${gone})`);
    await fresh(["ls:c4_door_charge", 3]); fill([34, Y, 36], [46, Y + 4, 36], "stone_bricks"); dim.runCommand(`setblock 40 ${Y + 1} 36 iron_door ["upper_block_bit"=true]`); dim.runCommand(`setblock 40 ${Y} 36 iron_door`); dim.runCommand(`setblock 40 ${Y + 1} 36 iron_door ["upper_block_bit"=true]`); await wait(3); const door = block(40, Y, 36).typeId; block(40, Y + 1, 35).setPermutation(BlockPermutation.resolve("ls:c4_door_charge", { "minecraft:block_face": "north" })); await wait(3); p.teleport({ x: 40.5, y: Y, z: 33.5 }); await wait(3); await touch(40, 35, Y + 1); p.teleport({ x: 40.5, y: Y, z: 25.5 }); await wait(95); ok(door.includes("iron_door") && block(40, Y, 36).isAir && block(40, Y + 1, 36).isAir, `it opens an iron door (${door})`);
    await fresh(["ls:mortar"], ["ls:dynamite", 9]); p.teleport({ x: 40.5, y: Y, z: 22.5 }, { rotation: { x: 0, y: 0 } }); await wait(4); ok(await put(0, 40, 24, "ls:mortar"), "mortar is placed"); fill([30, Y - 4, 61], [50, Y - 1, 95], "stone"); await touch(40, 24); ok(block(40, Y, 24).permutation.getState("ls:far") === 3, `it is set further (${block(40, Y, 24).permutation.getState("ls:far")})`);
    for (const far of [1, 3, 6]) { const m = block(40, Y, 24); m.setPermutation(m.permutation.withState("ls:far", far)); p.selectedSlotIndex = 1; await wait(45); const n = count("ls:dynamite"); await touch(40, 24); let last, top = 0; for (let i = 0; i < 260; i++) { const [e] = dim.getEntities({ type: "ls:thrown_dynamite" }); if (!e && last) break; if (e) { last = { ...e.location }; top = Math.max(top, last.y - Y); } await wait(1); }
      ok(last && Math.abs(last.z - 24.5 - far * 10) < 3 + far && top > far * 3 && count("ls:dynamite") === n - 1, `mortar set to ${far * 10} lands at ${(last?.z - 24.5).toFixed(1)}, ${top.toFixed(0)} up, ${n - count("ls:dynamite")} used`); }
  },
  async armor() {
    const shot = async () => { p.getComponent("minecraft:health").resetToMaxValue(); await wait(12); };
    await fresh(["ls:riot_shield"]); worn(EquipmentSlot.Chest); worn(EquipmentSlot.Head); const z = stand(34.5, "minecraft:zombie"); await aim({ x: 40.5, y: Y + 1, z: 34.5 }); p.isSneaking = true; await wait(5); await shot(); p.applyDamage(8, { cause: "entityAttack", damagingEntity: z }); await wait(2); ok(hp(p) === 20 && dent() > 0, `riot shield stops what comes from the front (${hp(p)})`);
    z.teleport({ x: 40.5, y: Y, z: 26.5 }); await shot(); p.applyDamage(8, { cause: "entityAttack", damagingEntity: z }); await wait(2); ok(hp(p) < 20, `not from behind (${hp(p)})`); p.isSneaking = false; z.teleport({ x: 40.5, y: Y, z: 34.5 }); await shot(); p.applyDamage(8, { cause: "entityAttack", damagingEntity: z }); await wait(2); ok(hp(p) < 20, `nor when it is down (${hp(p)})`);
    const o = spawnSimulatedPlayer({ dimension: dim, x: 40.5, y: Y, z: 34.5 }, "Target", "Survival"); await wait(20); const hurt = async (chest, head) => { await fresh(["ls:mauser_98k"], ["ls:rifle_round", 40]); worn(EquipmentSlot.Chest, chest, o); worn(EquipmentSlot.Head, head, o); o.teleport({ x: 40.5, y: Y, z: 32.5 }); o.addEffect("health_boost", 9999, { amplifier: 9 }); o.getComponent("minecraft:health").resetToMaxValue(); await wait(5); const h0 = hp(o); await aim({ x: 40.5, y: Y + 1.2, z: 32.5 }); await use(); await wait(100); await use(); await wait(6); return h0 - hp(o); };
    const bare = await hurt(), vest = await hurt("ls:bulletproof_vest"), both = await hurt("ls:bulletproof_vest", "ls:combat_helmet"); ok(bare > 5 && vest < bare * 0.45 && both < vest, `a bullet takes ${bare}, with the vest ${vest}, with both ${both}`); o.disconnect?.();
    await fresh(); fill([38, Y, 28], [42, Y + 4, 32], "stone"); fill([40, Y, 30], [40, Y + 1, 30], "air"); p.teleport({ x: 40.5, y: Y, z: 30.5 }); await wait(10); ok(!p.getEffect("night_vision"), "dark without goggles"); worn(EquipmentSlot.Head, "ls:night_vision_goggles"); ok(await until(() => p.getEffect("night_vision"), 25), "goggles see in the dark"); await wait(115);
    const g = p.getComponent("minecraft:equippable").getEquipment(EquipmentSlot.Head); ok(g?.getComponent("minecraft:durability").damage === 5, `and use the battery (${g?.getComponent("minecraft:durability").damage})`); worn(EquipmentSlot.Head); ok(await until(() => !p.getEffect("night_vision"), 15), "off with them, and it is dark");
  },
  async turrets() {
    await fresh(["ls:machine_gun_turret"], ["ls:sniper_turret"], ["ls:rifle_round", 40], ["ls:ammo_box"], ["ls:heavy_round", 20]); ok(await put(0, 38, 33, "ls:machine_gun_turret") && await put(1, 42, 33, "ls:sniper_turret"), "turrets are placed"); await wait(3); const heads = () => near(undefined, { x: 40.5, y: Y, z: 33.5 }, 5).filter((e) => e.typeId.endsWith("_turret_head")); ok(heads().length === 2, `each has its head (${heads().length})`);
    let z = stand(45.5, "minecraft:husk"), c = stand(41.5, "minecraft:cow", 38.5); await wait(40); ok(hp(z) === 20, "without rounds nothing happens"); p.selectedSlotIndex = 2; await wait(3); await touch(38, 33); ok(!count("ls:rifle_round"), "rounds go in");
    ok(await until(() => hp(z) <= 0, 100), `the machine gun kills a husk (${hp(z)})`); await wait(20); ok(hp(c) === 10 && hp(p) === 20, "and leaves the cow and the player alone"); p.selectedSlotIndex = 3; await wait(6); await use(3); await wait(8); ok(!count("ls:heavy_round") && boxed(3) === "20 Heavy Round", "ammo goes into the box"); p.stopUsingItem(); await wait(10); await touch(42, 33); ok(boxed(3) === "", `and out of the box into a turret (${boxed(3)})`);
    c.remove(); z = stand(58.5, "minecraft:husk"); ok(await until(() => hp(z) <= 0, 220), `the sniper kills far away (${hp(z)})`); block(42, Y, 33).setType("air"); await wait(14); ok(heads().length === 1 && drops("ls:heavy_round", { x: 42.5, y: Y, z: 33.5 }).length, "a broken one drops its rounds");
    await fresh(["ls:ammo_box"], ["ls:glock_17"], ["ls:pistol_round", 30]); await wait(6); await use(); await wait(8); ok(boxed(0) === "30 Pistol Round" && !count("ls:pistol_round"), `the box says what is in it (${boxed(0)})`); p.selectedSlotIndex = 1; await wait(6); await use(1); await wait(70); ok(boxed(0) === "13 Pistol Round", `a gun loads straight from the box (${boxed(0)} left of 30)`);
  },
  async moving() {
    await fresh(["ls:grappling_hook"]); fill([36, Y, 38], [45, Y + 9, 42], "stone"); await aim({ x: 40.5, y: Y + 8, z: 38 }); await use(); ok(await until(() => near("ls:stuck_hook", { x: 40.5, y: Y + 8, z: 38 }, 3).length, 30), "the hook bites into a wall"); let top = 0; const s0 = system.currentTick; ok(await until(() => { top = Math.max(top, p.location.y - Y); return !dim.getEntities({ type: "ls:stuck_hook" }).length; }, 110), `it pulls and lets go (${system.currentTick - s0} ticks, ${top.toFixed(1)} up)`); ok(top > 5, "up the wall");
    await until(() => p.isOnGround, 100); await wait(10); ok(hp(p) === 20, `without a hurt leg (${hp(p)}), at ${JSON.stringify(p.location)}`); ok(!drops("minecraft:lead", p.location, 30).length && !count("minecraft:lead"), "and no lead is left over");
    await fresh(["ls:parachute"]); p.teleport({ x: 40.5, y: Y + 20, z: 25.5 }, { rotation: { x: 0, y: 0 } }); await wait(12); p.useItemInSlot(0); await wait(3); ok(dim.getEntities({ type: "ls:parachute" }).length === 1, "the parachute opens"); const a = { ...p.location }; await wait(40); const b = { ...p.location }; ok(a.y - b.y > 3 && a.y - b.y < 12 && b.z - a.z > 6, `it sinks slowly and glides (${(a.y - b.y).toFixed(1)} down, ${(b.z - a.z).toFixed(1)} ahead)`);
    ok(await until(() => !dim.getEntities({ type: "ls:parachute" }).length, 200), "and is gone on the ground"); await wait(15); ok(hp(p) === 20 && p.location.y < Y + 1.5, `safe (${hp(p)}, ${(p.location.y - Y).toFixed(1)})`);
  },
  async missile() {
    fill([30, Y - 4, 110], [50, Y - 1, 130], "stone"); fill([36, Y, 124], [44, Y + 14, 126], "stone"); await fresh(["ls:nuclear_missile"]);
    await aim({ x: 40.5, y: Y + 1, z: 36.5 }); fill([36, Y, 40], [44, Y + 5, 40], "stone"); await wait(3); await use(); ok(count("ls:nuclear_missile") === 1 && !dim.getEntities({ type: "ls:missile" }).length, "too close is refused");
    fill([36, Y, 40], [44, Y + 5, 40], "air"); await wait(25); await aim({ x: 40.5, y: Y + 7, z: 124 }); await use();
    if (!ok(await until(() => dim.getEntities({ type: "ls:missile" }).length === 1, 10), "missile flies")) return; ok(!count("ls:nuclear_missile"), "it is used up");
    let top = 0; ok(await until(() => { const [e] = dim.getEntities({ type: "ls:missile" }); if (e) top = Math.max(top, e.location.y); return !e; }, 200), "it comes down"); ok(top > Y + 30, `it went up to ${Math.round(top - Y)} above`);
    ok(await until(() => block(40, Y + 4, 125).isAir && block(40, Y - 2, 120).isAir, 300), "and leaves a crater"); await wait(20); ok(hp(p) > 0, "who launched it lives " + hp(p));
  },
  async nukes() {
    for (const [n, r, digs, t] of [["mini_nuke", 12, true, 700], ["neutron_bomb", 24, false, 700]]) {
      await fresh(["ls:" + n]); const mob = stand(45.5); p.useItemInSlotOnBlock(0, { x: 40, y: Y - 1, z: 33 }, "Up", { x: 0.5, y: 1, z: 0.5 }); await until(() => block(40, Y, 33).typeId === "ls:" + n, 10); p.interactWithBlock({ x: 40, y: Y, z: 33 }, "Up");
      if (!ok(await until(() => block(40, Y, 33).permutation.getState("ls:armed"), 60), n + " counts down")) continue; p.teleport({ x: 40.5, y: Y, z: 140.5 }); p.addEffect("slow_falling", 9999); p.addEffect("resistance", 9999, { amplifier: 255 });
      const s0 = system.currentTick; ok(await until(() => block(40, Y, 33).isAir, t), n + " goes off"); say(`${n} after ${system.currentTick - s0} ticks`); await wait(100); ok(hp(mob) <= 0, n + " kills"); ok(block(40, Y - 2, 33).isAir === digs && block(40 + Math.min(r - 3, 19), Y - 1, 33).isAir === digs, `${n} ${digs ? "leaves a crater" : "breaks no block"}`);
    }
  },
  /** Wider than the land that is awake: the rest of the crater comes once somebody is there. */
  async giant() {
    const g = 70, east = () => dim.runCommand(`tickingarea add 144 0 48 191 0 95 east true`);
    dim.runCommand("tickingarea remove_all"); dim.runCommand("tickingarea add 0 0 0 143 0 95 lw true"); east(); p.addEffect("resistance", 99999, { amplifier: 255 }); p.addEffect("slow_falling", 99999); p.teleport({ x: 40.5, y: Y, z: 40.5 });
    await until(() => block(160, g, 72) && block(72, g, 72), 300); fill([64, 20, 64], [80, g - 1, 80], "stone"); fill([64, g, 64], [80, g + 30, 80], "air"); fill([144, 50, 66], [152, g + 4, 78], "stone"); dim.runCommand("tickingarea remove east"); if (!ok(await until(() => { try { block(148, g, 72).setType("stone"); return false; } catch (e) { return true; } }, 600), "the edge fell asleep")) return;
    p.teleport({ x: 72.5, y: g, z: 70.5 }); block(72, g, 72).setType("ls:giant_nuke"); await wait(5); p.interactWithBlock({ x: 72, y: g, z: 72 }, "North");
    if (!ok(await until(() => block(72, g, 72).permutation.getState("ls:armed"), 60), "giant nuke counts down")) return; p.teleport({ x: 8, y: 150, z: 72 }); ok(await until(() => block(72, g, 72).isAir, 700), "giant nuke goes off");
    ok(await until(() => block(72, g - 38, 72).isAir, 200), "the middle is dug"); await wait(500); east(); ok(await until(() => block(147, g + 1, 72)?.isAir && block(146, g, 70)?.isAir, 600), "and the sleeping edge once it is awake");
  },
};

world.afterEvents.worldLoad.subscribe(() => system.run(async () => {
  try {
    dim = world.getDimension("overworld");
    world.gameRules.doMobSpawning = false; world.gameRules.doDayLightCycle = false; world.gameRules.doMobLoot = false; dim.runCommand("time set midnight"); dim.runCommand("difficulty easy");
    dim.runCommand("tickingarea add 0 0 0 143 0 143 lw true");
    if (!await until(() => block(0, Y, 0) && block(143, Y, 143) && block(40, Y, 40), 900)) say("FAILED land did not load");
    fill([20, Y - 4, 20], [60, Y - 1, 60], "stone");
    p = spawnSimulatedPlayer({ dimension: dim, x: 40.5, y: Y, z: 30.5 }, "Tester", "Survival"); await wait(20);
    for (const n of PARTS.length ? PARTS : Object.keys(parts)) { say("-- " + n); await fresh(); try { await parts[n](); } catch (e) { ok(false, `${n} stopped: ${e} ${e.stack}`); } }
  } catch (e) { ok(false, `${e} ${e.stack}`); }
  say(`${good} good, ${bad} bad`); console.info("LW-DONE");
}));
