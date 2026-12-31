import { world, system } from "@minecraft/server";
import * as Config from "./config.js";
import * as Storage from "./work/storage.js";
import { read as readMetals } from "./metals/handbook.js";
import * as Ores from "./metals/ores.js";
import * as Flashlight from "./flashlight.js";
import * as Lab from "./lab/main.js";
import * as Guns from "./guns/main.js";
import * as Arms from "./arms/main.js";

system.beforeEvents.startup.subscribe(({ blockComponentRegistry, itemComponentRegistry, customCommandRegistry }) => {
  Storage.register(blockComponentRegistry);
  Lab.register(blockComponentRegistry, itemComponentRegistry);
  Arms.register(blockComponentRegistry);
  Config.registerCommands(customCommandRegistry);
});

function every(run) {
  let told = 0;
  system.runInterval(() => {
    try {
      run();
    } catch (e) {
      if (told++ < 20) console.warn(`Living Weapons: ${e} ${e.stack}`);
    }
  }, 1);
}

world.afterEvents.worldLoad.subscribe(() => {
  Config.start();
  Flashlight.start();
  Lab.start();
  Arms.start();
  every(Flashlight.tick);
  every(Guns.tick);
  every(Lab.tick);
  every(Arms.tick);
});

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId === "ls:metal_handbook") readMetals(source);
  Guns.used(source, itemStack);
  Flashlight.used(source, itemStack);
  Lab.used(source, itemStack);
  Arms.used(source, itemStack);
});
world.afterEvents.itemStartUse.subscribe(({ source, itemStack }) => {
  if (Arms.isDown(source)) return;
  Guns.held(source, itemStack);
  Arms.held(source, itemStack);
});
world.afterEvents.itemStopUse.subscribe(({ source }) => {
  Guns.letGo(source);
  Arms.letGo(source);
});
world.afterEvents.itemReleaseUse.subscribe(({ source }) => {
  Guns.letGo(source);
  Arms.letGo(source);
});
world.afterEvents.playerSwingStart?.subscribe(({ player }) => Guns.swung(player));
world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
  if (Guns.atTable(e)) e.cancel = true;
});

world.afterEvents.playerInteractWithBlock.subscribe(({ block }) => Storage.usedBlock(block));
world.afterEvents.entityContainerOpened?.subscribe(({ entity, openSource }) => Storage.opened(openSource?.entity, entity));
world.afterEvents.entityContainerClosed?.subscribe(({ entity, closeSource }) => Storage.closed(closeSource?.entity, entity));
world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
  Storage.struck(damagingEntity, hitEntity);
  Guns.struck(damagingEntity, hitEntity);
  Arms.struck(damagingEntity, hitEntity);
});
world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
  Lab.placed(player, block);
  Arms.placed(player, block);
  Storage.placed(block);
});
world.afterEvents.playerBreakBlock.subscribe(({ player, block, brokenBlockPermutation, itemStackBeforeBreak }) => {
  Ores.mined(player, block, brokenBlockPermutation, itemStackBeforeBreak);
  Arms.broken(player, block, brokenBlockPermutation, itemStackBeforeBreak);
  Storage.broken(player, block, brokenBlockPermutation);
});
world.afterEvents.blockExplode.subscribe(({ block, explodedBlockPermutation }) => {
  Ores.blownUp(block, explodedBlockPermutation);
  Arms.blownUp(block, explodedBlockPermutation);
});
