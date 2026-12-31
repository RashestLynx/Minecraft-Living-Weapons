package dev.livingweapons;

import dev.livingweapons.arms.Arms;
import dev.livingweapons.arms.Missile;
import dev.livingweapons.arms.Senses;
import dev.livingweapons.block.BeamBlock;
import dev.livingweapons.gun.Guns;
import dev.livingweapons.gun.ReloadPayload;
import dev.livingweapons.gun.ShotPayload;
import dev.livingweapons.item.Flashlight;
import dev.livingweapons.lab.Chemistry;
import dev.livingweapons.lab.Nukes;
import dev.livingweapons.lab.Radiation;
import dev.livingweapons.metal.Metals;
import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.minecraft.resources.Identifier;

public class LivingWeapons implements ModInitializer {
	/** All of this was part of Living Seasons once. It keeps the names from then, so that nothing is lost from the worlds of that time. */
	public static final String ID = "living_seasons";

	public static Identifier id(String path) {
		return Identifier.fromNamespaceAndPath(ID, path);
	}

	@Override
	public void onInitialize() {
		WeaponsConfig.load();
		BeamBlock.init();
		Metals.init();
		Guns.init();
		ReloadPayload.register();
		ShotPayload.register();
		Flashlight.init();
		Chemistry.init();
		Arms.init();
		ServerTickEvents.START_SERVER_TICK.register(server -> Later.tick());
		ServerLifecycleEvents.SERVER_STOPPED.register(server -> {
			Later.clear();
			Missile.clear();
			Senses.clear();
		});
		ServerTickEvents.END_WORLD_TICK.register(level -> {
			for (var player : level.players()) BeamBlock.follow(level, player);
			Missile.tick(level);
			Arms.tick(level);
			Senses.tick(level);
			Nukes.tick(level);
			Radiation.tick(level);
		});
	}
}
