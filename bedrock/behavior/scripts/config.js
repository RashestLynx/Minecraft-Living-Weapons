import { world, system, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, Player } from "@minecraft/server";

/** Off: a nuke still hurts and leaves radiation, but no block is touched. */
export const config = { nukesBreakLand: true };
const KEY = "ls:nukes_break_land";

export function start() {
  config.nukesBreakLand = world.getDynamicProperty(KEY) !== false;
}

export function registerCommands(registry) {
  registry.registerCommand({
    name: "lw:nukesbreakland", description: "Whether nukes break blocks. Off: they still hurt and leave radiation", permissionLevel: CommandPermissionLevel.GameDirectors, cheatsRequired: false,
    mandatoryParameters: [{ name: "on", type: CustomCommandParamType.Boolean }],
  }, (origin, on) => {
    const who = origin.sourceEntity ?? origin.initiator;
    system.run(() => {
      config.nukesBreakLand = on;
      world.setDynamicProperty(KEY, on);
      if (who instanceof Player) who.sendMessage(on ? "Nukes break land." : "Nukes no longer break land. They still hurt and leave radiation.");
    });
    return { status: CustomCommandStatus.Success };
  });
}
