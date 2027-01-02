package dev.livingweapons.arms;

import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.ItemUseAnimation;
import net.minecraft.world.level.Level;

/** The longer it swings, the harder the stone flies. */
public class Sling extends Item {
	/** Ticks it has to swing at least, and after how many it gets no faster. */
	public static final int WAITS = 8, MOST = 25;

	public Sling(Properties props) {
		super(props);
	}

	@Override
	public ItemUseAnimation getUseAnimation(ItemStack s) {
		return ItemUseAnimation.BOW;
	}

	@Override
	public int getUseDuration(ItemStack s, LivingEntity who) {
		return 72000;
	}

	@Override
	public InteractionResult use(Level level, Player p, InteractionHand hand) {
		if (!AmmoBox.has(p, Forged.LOOSE_STONE)) {
			if (!level.isClientSide()) p.displayClientMessage(Component.translatable("living_seasons.sling.empty"), true);
			return InteractionResult.FAIL;
		}
		p.startUsingItem(hand);
		return InteractionResult.CONSUME;
	}

	@Override
	public boolean releaseUsing(ItemStack s, Level level, LivingEntity who, int left) {
		int held = Math.min(MOST, getUseDuration(s, who) - left);
		if (!(who instanceof Player p) || held < WAITS) return false;
		if (!(level instanceof ServerLevel server)) return true;
		if (AmmoBox.take(p, Forged.LOOSE_STONE, 1) < 1) return false;
		Hurled h = new Hurled(level, p, new ItemStack(Forged.LOOSE_STONE), 2 + held / 10F);
		h.shootFromRotation(p, p.getXRot(), p.getYRot(), 0, 0.7F + held * 0.05F, 1.5F);
		if (p.hasInfiniteMaterials()) h.pickup = AbstractArrow.Pickup.CREATIVE_ONLY;
		server.addFreshEntity(h);
		s.hurtAndBreak(1, p, p.getUsedItemHand().asEquipmentSlot());
		server.playSound(null, p.blockPosition(), SoundEvents.WITCH_THROW, SoundSource.PLAYERS, 0.7F, 0.8F);
		return true;
	}
}
