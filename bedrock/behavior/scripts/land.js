import { system, BlockTypes } from "@minecraft/server";

/** What the weapons have to know about the land. Living Seasons may be there with ground of its own, or not. */
export const GRASS = "minecraft:grass_block", DRY = "ls:dry_grass", FROZEN = "ls:frozen_ground", FIRE = "ls:wildfire";
const LOOSE = new Set(["ls:snow", "ls:dune_sand", "ls:leaf_pile", "ls:floodwater", FIRE, "minecraft:light_block_14", "minecraft:light_block_8", "minecraft:snow_layer"]);
const PLANTS = new Set(("allium azure_bluet beetroot blue_orchid brown_mushroom bush carrots closed_eyeblossom cornflower dandelion deadbush fern firefly_bush " +
  "golden_dandelion large_fern leaf_litter lilac lily_of_the_valley melon_stem open_eyeblossom orange_tulip oxeye_daisy peony pink_petals pink_tulip pitcher_crop poppy " +
  "potatoes pumpkin_stem red_mushroom red_tulip rose_bush short_dry_grass short_grass sunflower sweet_berry_bush tall_dry_grass tall_grass torchflower " +
  "torchflower_crop wheat white_tulip wildflowers").split(" ").map((n) => "minecraft:" + n));

export const isPlant = (t) => PLANTS.has(t);
export const isLoose = (t) => LOOSE.has(t);
export const isLeaf = (t) => t === "ls:leaves" || /leaves(_flowered)?$/.test(t);
export const isLog = (t) => /(_log|_wood)$/.test(t);
export const isWater = (t) => t === "minecraft:water" || t === "minecraft:flowing_water";

let burned;
/** Burned ground where there are seasons, for them to heal. */
export const scorched = () => (burned ??= BlockTypes.get("ls:burned_ground") ? "ls:burned_ground" : "minecraft:coarse_dirt");

/** Tells the seasons that the land here is no longer what it was. */
export const changed = (x, z, r) => system.sendScriptEvent("ls:land_changed", JSON.stringify([Math.floor(x), Math.floor(z), Math.ceil(r)]));
