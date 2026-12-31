package dev.livingweapons.arms;

import com.mojang.serialization.MapCodec;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.BlockTags;
import net.minecraft.util.RandomSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.InsideBlockEffectApplier;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.LevelReader;
import net.minecraft.world.level.ScheduledTickAccess;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.level.block.state.properties.EnumProperty;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

/** Lie on the ground and wait for feet. Who sneaks gets across. Both come from the Stone Age Mod, where they catch animals and keep raiders out. */
public abstract class Traps extends Block {
	protected Traps(Properties props) {
		super(props);
	}

	/** Whether it does anything to this one. */
	static boolean catches(Entity who) {
		return who instanceof LivingEntity l && l.isAlive() && !(l instanceof Player p && (p.isShiftKeyDown() || p.isCreative() || p.isSpectator()));
	}

	@Override
	protected boolean canSurvive(BlockState s, LevelReader level, BlockPos pos) {
		return level.getBlockState(pos.below()).isFaceSturdy(level, pos.below(), Direction.UP);
	}

	@Override
	protected BlockState updateShape(BlockState s, LevelReader level, ScheduledTickAccess ticks, BlockPos pos, Direction side, BlockPos other, BlockState now, RandomSource random) {
		return side == Direction.DOWN && !canSurvive(s, level, pos) ? Blocks.AIR.defaultBlockState() : super.updateShape(s, level, ticks, pos, side, other, now, random);
	}

	@Override
	protected VoxelShape getCollisionShape(BlockState s, BlockGetter level, BlockPos pos, CollisionContext c) {
		return Shapes.empty();
	}

	/** Iron jaws. They snap shut once, hold on for six seconds, and have to be set again. */
	public static class Bear extends Traps {
		public static final BooleanProperty SET = BooleanProperty.create("set");
		public static final float HURTS = 6;
		public static final int HOLDS = 120;
		private static final VoxelShape SHAPE = Block.box(0, 0, 1, 16, 3, 15);

		public Bear(Properties props) {
			super(props);
			registerDefaultState(defaultBlockState().setValue(SET, true));
		}

		@Override
		protected MapCodec<? extends Block> codec() {
			return simpleCodec(Bear::new);
		}

		@Override
		protected VoxelShape getShape(BlockState s, BlockGetter level, BlockPos pos, CollisionContext c) {
			return SHAPE;
		}

		@Override
		protected void entityInside(BlockState s, Level level, BlockPos pos, Entity who, InsideBlockEffectApplier effects, boolean whole) {
			BlockState now = level.getBlockState(pos);
			if (!(level instanceof ServerLevel server) || !catches(who) || !now.is(this) || !now.getValue(SET)) return;
			level.setBlockAndUpdate(pos, now.setValue(SET, false));
			level.playSound(null, pos, SoundEvents.IRON_TRAPDOOR_CLOSE, SoundSource.BLOCKS, 1.2F, 0.6F);
			LivingEntity l = (LivingEntity) who;
			l.hurtServer(server, server.damageSources().cactus(), HURTS);
			// So slow that it is no walking any more.
			l.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, HOLDS, 7, false, false, true));
			l.setDeltaMovement(0, Math.min(0, l.getDeltaMovement().y), 0);
			l.hurtMarked = true;
		}

		@Override
		protected InteractionResult useWithoutItem(BlockState s, Level level, BlockPos pos, Player p, BlockHitResult hit) {
			if (s.getValue(SET)) return InteractionResult.PASS;
			if (!level.isClientSide()) {
				level.setBlockAndUpdate(pos, s.setValue(SET, true));
				level.playSound(null, pos, SoundEvents.TRIPWIRE_ATTACH, SoundSource.BLOCKS, 1, 0.8F);
			}
			return InteractionResult.SUCCESS;
		}

		@Override
		protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> b) {
			b.add(SET);
		}
	}

	/** Rolls of it. Goes on top of a fence or a wall too. */
	public static class Wire extends Traps {
		public static final EnumProperty<Direction.Axis> AXIS = BlockStateProperties.HORIZONTAL_AXIS;
		public static final float HURTS = 2;
		private static final VoxelShape SHAPE = Block.box(0, 0, 0, 16, 14, 16);

		public Wire(Properties props) {
			super(props);
			registerDefaultState(defaultBlockState().setValue(AXIS, Direction.Axis.X));
		}

		@Override
		protected MapCodec<? extends Block> codec() {
			return simpleCodec(Wire::new);
		}

		/** Across the way somebody looks. */
		@Override
		public BlockState getStateForPlacement(BlockPlaceContext c) {
			return defaultBlockState().setValue(AXIS, c.getHorizontalDirection().getClockWise().getAxis());
		}

		@Override
		protected boolean canSurvive(BlockState s, LevelReader level, BlockPos pos) {
			BlockState under = level.getBlockState(pos.below());
			return under.is(BlockTags.FENCES) || under.is(BlockTags.WALLS) || under.is(BlockTags.FENCE_GATES) || super.canSurvive(s, level, pos);
		}

		@Override
		protected VoxelShape getShape(BlockState s, BlockGetter level, BlockPos pos, CollisionContext c) {
			return SHAPE;
		}

		@Override
		protected void entityInside(BlockState s, Level level, BlockPos pos, Entity who, InsideBlockEffectApplier effects, boolean whole) {
			if (!catches(who)) return;
			who.makeStuckInBlock(s, new Vec3(0.2, 0.6, 0.2));
			if (level instanceof ServerLevel server) who.hurtServer(server, server.damageSources().cactus(), HURTS);
		}

		@Override
		protected BlockState rotate(BlockState s, Rotation r) {
			return r == Rotation.CLOCKWISE_90 || r == Rotation.COUNTERCLOCKWISE_90 ? s.cycle(AXIS) : s;
		}

		@Override
		protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> b) {
			b.add(AXIS);
		}
	}
}
