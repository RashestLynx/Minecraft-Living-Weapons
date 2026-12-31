// Plays the add-on on Mojang's own server with a simulated player. Started by test/server.py, never part of the add-on.
import { world, system, ItemStack, BlockPermutation } from "@minecraft/server";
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
  things.forEach(([id, n = 1], i) => bag().setItem(i, new ItemStack(id, n)));
  p.selectedSlotIndex = 0;
  p.extinguishFire?.();
  p.getComponent("minecraft:health").resetToMaxValue();
  p.teleport({ x: 40.5, y: Y, z: 30.5 }, { rotation: { x: 0, y: 0 } });
  p.setRotation?.({ x: 0, y: 0 });
  await wait(6);
}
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
    await fresh(["ls:fire_bottle", 2]); z = stand(38.5, "minecraft:cow", 41.5); await aim({ x: 40.5, y: Y + 1.6, z: 60 }); await use();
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
    for (const [n, want] of [["combat_knife", 5], ["machete", 6], ["katana", 9], ["battle_axe", 12], ["war_hammer", 11], ["spiked_bat", 7], ["chainsaw", 8]]) {
      await wait(30); await fresh(["ls:" + n]); const z = stand(32.8, "minecraft:iron_golem"); await aim({ x: 40.5, y: Y + 1.3, z: 32.8 }); const a = p.attackEntity(z); await wait(3); const d = 100 - hp(z);
      ok(d >= want && d <= want + 2, `${n} hits for ${d}, wanted ${want} (${a})`);
    }
    await fresh(["ls:war_hammer"]); const a = dim.spawnEntity("minecraft:cow", { x: 40.5, y: Y, z: 32.5 }), b = dim.spawnEntity("minecraft:cow", { x: 42, y: Y, z: 33.5 }); await wait(5); const z0 = b.isValid ? { ...b.location } : null; p.attackEntity(a); await wait(12);
    ok(b.isValid && Math.hypot(b.location.x - z0.x, b.location.z - z0.z) > 1, "war hammer throws back who stands near");
    const tree = (leaf) => { fill([40, Y, 33], [40, Y + 6, 33], "oak_log"); if (leaf) for (let x = 38; x <= 42; x++) for (let q = 31; q <= 35; q++) if (x !== 40 || q !== 33) block(x, Y + 5, q).setPermutation(BlockPermutation.resolve("minecraft:oak_leaves", { persistent_bit: false, update_bit: false })); };
    const logs = () => { let n = 0; for (let y = 0; y < 8; y++) if (block(40, Y + y, 33).typeId === "minecraft:oak_log") n++; return n; };
    for (const [leaf, left] of [[true, 0], [false, 6]]) { await fresh(["ls:chainsaw"]); tree(leaf); await aim({ x: 40.5, y: Y + 0.5, z: 33 }); p.breakBlock({ x: 40, y: Y, z: 33 }, "North"); await until(() => logs() < 7, 80); await wait(5); ok(logs() === left, `chainsaw: ${leaf ? "tree" : "log pillar"} has ${logs()} logs left, wanted ${left}`); p.stopBreakingBlock?.(); }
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
