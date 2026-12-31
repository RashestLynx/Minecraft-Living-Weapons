package dev.livingweapons.arms;

import dev.livingweapons.LivingWeapons;
import net.minecraft.core.Holder;
import net.minecraft.core.Registry;
import net.minecraft.core.particles.ItemParticleOption;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.effect.MobEffectCategory;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.entity.projectile.throwableitemprojectile.ThrowableItemProjectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.HitResult;

/** Stones on cords, from the Stone Age Mod. Thrown at the legs of something it cannot run or jump until it has torn itself loose. */
public class Bola extends ThrowableItemProjectile {
	/** Ticks it holds: the strong and people get out sooner. */
	public static final int HOLDS = 160, STRONG = 60;

	public static class Tangled extends MobEffect {
		Tangled() {
			super(MobEffectCategory.HARMFUL, 0x9a8a5c);
		}

		@Override
		public boolean shouldApplyEffectTickThisTick(int left, int level) {
			return left % 10 == 0;
		}

		/** Bits of cord fly while it struggles. */
		@Override
		public boolean applyEffectTick(ServerLevel level, LivingEntity who, int amplifier) {
			level.sendParticles(new ItemParticleOption(ParticleTypes.ITEM, new ItemStack(net.minecraft.world.item.Items.STRING)), who.getX(), who.getY() + 0.3, who.getZ(), 4, who.getBbWidth() * 0.4, 0.1, who.getBbWidth() * 0.4, 0.03);
			return true;
		}
	}

	public static final Holder<MobEffect> TANGLED = Registry.registerForHolder(BuiltInRegistries.MOB_EFFECT, LivingWeapons.id("tangled"), new Tangled()
		.addAttributeModifier(Attributes.MOVEMENT_SPEED, LivingWeapons.id("tangled"), -1, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL)
		.addAttributeModifier(Attributes.FLYING_SPEED, LivingWeapons.id("tangled"), -1, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL)
		.addAttributeModifier(Attributes.JUMP_STRENGTH, LivingWeapons.id("tangled"), -1, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));

	public Bola(EntityType<? extends Bola> type, Level level) {
		super(type, level);
	}

	public Bola(ServerLevel level, LivingEntity who, ItemStack stack) {
		super(Arms.THROWN_BOLA, who, level, stack);
	}

	@Override
	protected Item getDefaultItem() {
		return Arms.BOLA;
	}

	/** Ties the legs of somebody. While they are tied another one does not hold any longer. */
	public static boolean tie(LivingEntity who, int ticks) {
		if (who.hasEffect(TANGLED) || who instanceof Player p && (p.isCreative() || p.isSpectator())) return false;
		who.addEffect(new MobEffectInstance(TANGLED, ticks, 0, false, false, true));
		who.setDeltaMovement(0, Math.min(0, who.getDeltaMovement().y), 0);
		who.hurtMarked = true;
		return true;
	}

	public static int holds(LivingEntity who) {
		return who instanceof Player || who.getMaxHealth() >= 50 ? STRONG : HOLDS;
	}

	@Override
	protected void onHitEntity(EntityHitResult hit) {
		super.onHitEntity(hit);
		if (!(level() instanceof ServerLevel level) || !(hit.getEntity() instanceof LivingEntity who) || !mayHarm(getOwner(), who)) return;
		// It does no harm, but nobody likes it.
		who.hurtServer(level, damageSources().thrown(this, getOwner()), 0);
		tie(who, holds(who));
	}

	static boolean mayHarm(net.minecraft.world.entity.Entity by, LivingEntity who) {
		return !(by instanceof Player a && who instanceof Player b) || a == b || a.canHarmPlayer(b);
	}

	@Override
	protected void onHit(HitResult hit) {
		super.onHit(hit);
		if (!(level() instanceof ServerLevel level)) return;
		playSound(SoundEvents.LEAD_TIED, 1, 0.8F);
		if (!(getOwner() instanceof Player p && p.hasInfiniteMaterials())) spawnAtLocation(level, getItem().copyWithCount(1));
		discard();
	}

	public static class Thrown extends Item {
		public Thrown(Properties props) {
			super(props);
		}

		@Override
		public InteractionResult use(Level level, Player who, InteractionHand hand) {
			ItemStack held = who.getItemInHand(hand);
			level.playSound(null, who.getX(), who.getY(), who.getZ(), SoundEvents.FISHING_BOBBER_THROW, SoundSource.PLAYERS, 0.7F, 0.6F);
			if (level instanceof ServerLevel server) Projectile.spawnProjectileFromRotation(Bola::new, server, held.copyWithCount(1), who, 0, 1.3F, 1);
			who.getCooldowns().addCooldown(held, 30);
			held.consume(1, who);
			return InteractionResult.SUCCESS;
		}
	}
}
