package dev.livingweapons.block;

import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

/** So many of any of these. */
public record Need(int count, Item... any) {
	public boolean is(ItemStack s) {
		for (Item i : any) if (s.is(i)) return true;
		return false;
	}
}
