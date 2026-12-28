package dev.livingweapons;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;

/** Blocks of Living Seasons, which may or may not be there. */
public class Seasons {
	public static Block block(String name, Block otherwise) {
		return BuiltInRegistries.BLOCK.getOptional(LivingWeapons.id(name)).orElse(otherwise);
	}

	public static boolean is(BlockState s, String name) {
		return BuiltInRegistries.BLOCK.getKey(s.getBlock()).equals(LivingWeapons.id(name));
	}
}
