package dev.livingweapons.arms;

import dev.livingweapons.LivingWeapons;
import io.netty.buffer.ByteBuf;
import net.fabricmc.fabric.api.attachment.v1.AttachmentRegistry;
import net.fabricmc.fabric.api.attachment.v1.AttachmentSyncPredicate;
import net.fabricmc.fabric.api.attachment.v1.AttachmentType;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.network.chat.Component;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import net.minecraft.world.phys.Vec3;

/** From the Stone Age Mod, but it needs no backpack: whoever carries one jumps while they fall and it opens. Sneaking lets go of it. */
public class Parachute extends Item {
	/** Blocks a tick: how fast one sinks, and how fast one drifts. */
	public static final double SINKS = 0.17, GLIDES = 0.4;
	private static final int HIGH = 4;
	public static final AttachmentType<Boolean> OPEN = AttachmentRegistry.create(LivingWeapons.id("parachute"), b -> b.syncWith(ByteBufCodecs.BOOL.cast(), AttachmentSyncPredicate.all()));

	public Parachute(Properties p) {
		super(p);
	}

	/** Only ever drawn: each computer has its own over everybody whose parachute is open. */
	public static class Canopy extends Entity {
		public Player owner;
		public float opened, openedO;

		public Canopy(EntityType<? extends Canopy> type, Level level) {
			super(type, level);
			noPhysics = true;
		}

		/** Exactly where its owner is, also between two ticks. */
		@Override
		public void tick() {
			if (owner == null) return;
			openedO = opened;
			opened += (1 - opened) * 0.3F;
			setPos(owner.position());
			xo = xOld = owner.xo;
			yo = yOld = owner.yo;
			zo = zOld = owner.zo;
			yRotO = owner.yBodyRotO;
			setYRot(owner.yBodyRot);
		}

		@Override
		protected void defineSynchedData(SynchedEntityData.Builder b) {
		}

		@Override
		protected void readAdditionalSaveData(ValueInput in) {
		}

		@Override
		protected void addAdditionalSaveData(ValueOutput out) {
		}

		@Override
		public boolean hurtServer(ServerLevel level, DamageSource source, float amount) {
			return false;
		}

		@Override
		public boolean isPickable() {
			return false;
		}
	}

	public static boolean isOpen(Player p) {
		return p.getAttachedOrElse(OPEN, false);
	}

	private static boolean falls(Player p) {
		return p.isAlive() && !p.isSpectator() && !p.onGround() && !p.isInWater() && !p.isInLava() && !p.getAbilities().flying && !p.isPassenger() && !p.onClimbable() && !p.isSleeping() && !p.isFallFlying();
	}

	private static ItemStack carried(Player p) {
		for (ItemStack s : p.getInventory()) if (s.is(Arms.PARACHUTE)) return s;
		return ItemStack.EMPTY;
	}

	/** Somebody pressed jump in the air. Their own computer tells: however short they press it, it counts. */
	public record Jump() implements CustomPacketPayload {
		public static final Type<Jump> TYPE = new Type<>(LivingWeapons.id("parachute"));
		public static final StreamCodec<ByteBuf, Jump> CODEC = StreamCodec.unit(new Jump());

		@Override
		public Type<? extends CustomPacketPayload> type() {
			return TYPE;
		}
	}

	/** Whether a jump would open it now: there has to be room below. */
	public static boolean ready(Player p) {
		return !isOpen(p) && falls(p) && p.getDeltaMovement().y < 0 && !carried(p).isEmpty() && p.level().noCollision(p, p.getBoundingBox().expandTowards(0, -HIGH, 0));
	}

	public static void open(Player p) {
		if (isOpen(p) || !falls(p) || carried(p).isEmpty() || !p.level().noCollision(p, p.getBoundingBox().expandTowards(0, -HIGH + 1, 0))) return;
		p.setAttached(OPEN, true);
		p.resetFallDistance();
		p.level().playSound(null, p.blockPosition(), SoundEvents.ARMOR_EQUIP_ELYTRA.value(), SoundSource.PLAYERS, 1, 0.7F);
		p.displayClientMessage(Component.translatable("living_seasons.parachute.open"), true);
	}

	/** Once a tick for everybody. */
	public static void tick(Player p, boolean sneak) {
		if (!isOpen(p)) return;
		if (carried(p).isEmpty() || sneak || !falls(p)) p.removeAttached(OPEN);
		// Also in the tick in which one lands.
		if (!sneak) p.resetFallDistance();
	}

	/** How somebody under an open one moves: down slowly, and to where they look. */
	public static Vec3 drift(Vec3 v, float yaw, float ahead) {
		double goes = GLIDES * (1 + 0.7 * Mth.clamp(ahead, -0.8, 1)), turn = yaw * Mth.DEG_TO_RAD;
		return new Vec3(v.x + (-Math.sin(turn) * goes - v.x) * 0.1, v.y < -SINKS ? v.y + (-SINKS - v.y) * 0.4 : v.y, v.z + (Math.cos(turn) * goes - v.z) * 0.1);
	}

	/** In the hand it opens the same way. */
	@Override
	public InteractionResult use(Level level, Player p, InteractionHand hand) {
		if (!falls(p)) return InteractionResult.PASS;
		if (!level.isClientSide()) open(p);
		return InteractionResult.SUCCESS;
	}

	static void init() {
		PayloadTypeRegistry.playC2S().register(Jump.TYPE, Jump.CODEC);
		ServerPlayNetworking.registerGlobalReceiver(Jump.TYPE, (payload, context) -> open(context.player()));
	}
}
