package dev.livingweapons.arms;

import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.ItemSupplier;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.ItemUseAnimation;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.Vec3;

import java.util.Collection;
import java.util.List;

/** A spear that was thrown, or the stone out of a sling. It lies where it lands and can be picked up again. */
public class Hurled extends AbstractArrow implements ItemSupplier {
	private static final EntityDataAccessor<ItemStack> ITEM = SynchedEntityData.defineId(Hurled.class, EntityDataSerializers.ITEM_STACK);
	private float damage = 4;
	private boolean spent;

	public Hurled(EntityType<? extends Hurled> type, Level level) {
		super(type, level);
	}

	public Hurled(Level level, LivingEntity who, ItemStack s, float damage) {
		super(Forged.HURLED, who, level, s.copyWithCount(1), null);
		this.damage = damage;
		entityData.set(ITEM, s.copyWithCount(1));
	}

	@Override
	protected void defineSynchedData(SynchedEntityData.Builder b) {
		super.defineSynchedData(b);
		b.define(ITEM, ItemStack.EMPTY);
	}

	@Override
	protected ItemStack getDefaultPickupItem() {
		return new ItemStack(Forged.of("flint_spear"));
	}

	@Override
	public ItemStack getItem() {
		return entityData.get(ITEM);
	}

	public boolean stone() {
		return getItem().is(Forged.LOOSE_STONE);
	}

	public boolean stuck() {
		return isInGround();
	}

	@Override
	protected EntityHitResult findHitEntity(Vec3 from, Vec3 to) {
		return spent ? null : super.findHitEntity(from, to);
	}

	@Override
	protected Collection<EntityHitResult> findHitEntities(Vec3 from, Vec3 to) {
		return spent ? List.of() : super.findHitEntities(from, to);
	}

	@Override
	protected void onHitEntity(EntityHitResult hit) {
		if (!(level() instanceof ServerLevel level)) return;
		spent = true;
		Entity by = getOwner() == null ? this : getOwner();
		hit.getEntity().hurtServer(level, stone() ? damageSources().thrown(this, by) : damageSources().trident(this, by), damage);
		setDeltaMovement(getDeltaMovement().multiply(-0.02, -0.1, -0.02));
		playSound(stone() ? SoundEvents.STONE_HIT : SoundEvents.TRIDENT_HIT, 1, 1.2F);
	}

	@Override
	protected SoundEvent getDefaultHitGroundSoundEvent() {
		return SoundEvents.TRIDENT_HIT_GROUND;
	}

	@Override
	protected void addAdditionalSaveData(ValueOutput out) {
		super.addAdditionalSaveData(out);
		out.putFloat("hurts", damage);
		out.putBoolean("spent", spent);
	}

	@Override
	protected void readAdditionalSaveData(ValueInput in) {
		super.readAdditionalSaveData(in);
		damage = in.getFloatOr("hurts", 4);
		spent = in.getBooleanOr("spent", false);
		entityData.set(ITEM, getPickupItemStackOrigin().copy());
	}

	/** Held for half a second and let go, it flies. */
	public static class Spear extends Item {
		public static final int WAITS = 10;
		private final float damage;

		public Spear(float damage, Properties props) {
			super(props);
			this.damage = damage;
		}

		@Override
		public ItemUseAnimation getUseAnimation(ItemStack s) {
			return ItemUseAnimation.TRIDENT;
		}

		@Override
		public int getUseDuration(ItemStack s, LivingEntity who) {
			return 72000;
		}

		@Override
		public InteractionResult use(Level level, Player p, InteractionHand hand) {
			p.startUsingItem(hand);
			return InteractionResult.CONSUME;
		}

		@Override
		public boolean releaseUsing(ItemStack s, Level level, LivingEntity who, int left) {
			if (!(who instanceof Player p) || getUseDuration(s, who) - left < WAITS) return false;
			if (!(level instanceof ServerLevel server)) return true;
			s.hurtAndBreak(2, p, p.getUsedItemHand().asEquipmentSlot());
			if (s.isEmpty()) return true;
			Hurled h = new Hurled(level, p, s, damage);
			h.shootFromRotation(p, p.getXRot(), p.getYRot(), 0, 1.8F, 1);
			if (p.hasInfiniteMaterials()) h.pickup = Pickup.CREATIVE_ONLY;
			server.addFreshEntity(h);
			server.playSound(null, p.blockPosition(), SoundEvents.TRIDENT_THROW.value(), SoundSource.PLAYERS, 0.7F, 1.2F);
			s.consume(1, p);
			return true;
		}
	}
}
