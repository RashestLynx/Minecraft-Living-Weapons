package dev.livingweapons.arms;

import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.throwableitemprojectile.ThrowableItemProjectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Flies up, and what is dangerous glows for a while. */
public class ScoutDrone extends Item {
	/** How far it sees, for how long they glow, and how long it rests. */
	public static final int FAR = 64, GLOWS = 200, RESTS = 400;

	public ScoutDrone(Properties props) {
		super(props);
	}

	private static MutableComponent text(String key, Object... with) {
		return Component.translatable("living_seasons.scout." + key, with);
	}

	@Override
	public InteractionResult use(Level level, Player p, InteractionHand hand) {
		if (!(level instanceof ServerLevel l) || !(p instanceof ServerPlayer sp)) return InteractionResult.SUCCESS;
		if (!l.canSeeSky(p.blockPosition().above())) {
			p.displayClientMessage(text("roof"), true);
			return InteractionResult.FAIL;
		}
		p.getCooldowns().addCooldown(p.getItemInHand(hand), RESTS);
		p.getItemInHand(hand).hurtAndBreak(1, p, hand.asEquipmentSlot());
		Flying f = new Flying(Forged.FLYING_DRONE, l);
		f.setPos(p.getX(), p.getEyeY(), p.getZ());
		l.addFreshEntity(f);
		l.playSound(null, p.blockPosition(), SoundEvents.BEE_LOOP, SoundSource.PLAYERS, 1, 1.8F);
		scout(l, sp);
		return InteractionResult.SUCCESS;
	}

	/** Says what is around, the nearest first with its way. */
	public static List<LivingEntity> scout(ServerLevel level, ServerPlayer p) {
		List<LivingEntity> all = level.getEntitiesOfClass(LivingEntity.class, AABB.ofSize(p.position(), FAR * 2, FAR * 2, FAR * 2), e -> e instanceof Enemy && e.isAlive() && !e.isInvisible() && e.distanceTo(p) <= FAR)
			.stream().sorted(Comparator.comparingDouble(e -> e.distanceToSqr(p))).toList();
		if (all.isEmpty()) p.sendSystemMessage(text("clear", FAR));
		else {
			// Zombie 3, Creeper 1
			Map<EntityType<?>, Integer> many = new LinkedHashMap<>();
			for (LivingEntity e : all) many.merge(e.getType(), 1, Integer::sum);
			MutableComponent list = Component.empty();
			many.forEach((t, n) -> list.append(list.getSiblings().isEmpty() ? "" : ", ").append(t.getDescription()).append(" " + n));
			p.sendSystemMessage(text("enemies", FAR, list));
		}
		for (LivingEntity e : all) e.addEffect(new MobEffectInstance(MobEffects.GLOWING, GLOWS, 0, false, false));
		for (LivingEntity e : all.subList(0, Math.min(3, all.size()))) p.sendSystemMessage(Component.literal("- ").append(text("one", e.getType().getDescription(), Math.round(e.distanceTo(p)), text(way(e.getX() - p.getX(), e.getZ() - p.getZ())))));
		return all;
	}

	/** n, ne, e and so on. North is where z gets smaller. */
	public static String way(double x, double z) {
		return List.of("n", "ne", "e", "se", "s", "sw", "w", "nw").get(Math.floorMod(Math.round(Math.toDegrees(Math.atan2(x, -z)) / 45), 8));
	}

	/** Only to look at: up, around for a while, and down again. */
	public static class Flying extends ThrowableItemProjectile {
		public Flying(EntityType<? extends Flying> type, Level level) {
			super(type, level);
			noPhysics = true;
			setNoGravity(true);
		}

		@Override
		protected Item getDefaultItem() {
			return Forged.SCOUT_DRONE;
		}

		@Override
		public void tick() {
			baseTick();
			if (level().isClientSide()) return;
			double up = tickCount < 40 ? 0.25 : tickCount > 160 ? -0.25 : 0, a = tickCount / 12.0;
			setPos(getX() + (up == 0 ? Math.cos(a) * 0.35 : 0), getY() + up, getZ() + (up == 0 ? Math.sin(a) * 0.35 : 0));
			if (tickCount > 200) discard();
		}
	}
}
