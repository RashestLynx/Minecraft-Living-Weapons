package dev.livingweapons.client;

import dev.livingweapons.lab.PeriodicTableBlock;
import dev.livingweapons.metal.Metals;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.rendering.v1.BlockRenderLayerMap;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.chunk.ChunkSectionLayer;

public class LivingWeaponsClient implements ClientModInitializer {
	@Override
	public void onInitializeClient() {
		Metals.ORE_BLOCKS.forEach(b -> BlockRenderLayerMap.putBlock(b, ChunkSectionLayer.CUTOUT));
		ArmsClient.register();
		GunHud.register();
		GunFire.register();
		MushroomCloud.register();
		PeriodicTableBlock.open = () -> Minecraft.getInstance().setScreen(new PeriodicTableScreen());
		ClientTickEvents.END_WORLD_TICK.register(level -> {
			Minecraft mc = Minecraft.getInstance();
			if (!mc.isPaused()) MushroomCloud.tick(mc, level);
		});
	}
}
