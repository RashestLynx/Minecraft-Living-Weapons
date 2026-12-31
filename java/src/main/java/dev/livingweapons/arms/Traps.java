package dev.livingweapons.arms;

import com.mojang.serialization.MapCodec;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.BlockParticleOption;
import net.minecraft.core.particles.ParticleTypes;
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
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.OwnableEntity;
import net.minecraft.world.entity.animal.Animal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.LevelReader;
import net.minecraft.world.level.ScheduledTickAccess;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.Mirror;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.level.block.state.properties.EnumProperty;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

import java.util.ArrayDeque;
import java.util.List;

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

	/** Somebody's own animal knows better. */
	static boolean tame(Entity who) {
		return who instanceof OwnableEntity o && o.getOwnerReference() != null;
	}

	/** Rabbits, hens and the like. */
	static boolean small(Entity who) {
		return !(who instanceof Player) && who.getBbWidth() < 0.75F && who.getBbHeight() < 0.75F;
	}

	/** Set, it waits. Sprung, it has to be set again by hand. */
	public abstract static class Once extends Traps {
		public static final BooleanProperty SET = Bear.SET;
		public static final EnumProperty<Direction> FACING = HorizontalDirectionalBlock.FACING;
		/** How far away animals smell the bait. */
		public static final int SMELL = 10;
		private static final int EVERY = 5;
		private final VoxelShape shape;

		protected Once(Properties props, VoxelShape shape) {
			super(props);
			this.shape = shape;
			registerDefaultState(defaultBlockState().setValue(SET, true).setValue(FACING, Direction.NORTH));
		}

		protected abstract void spring(ServerLevel level, BlockPos pos, LivingEntity who);

		protected abstract boolean minds(LivingEntity who);

		/** Whether an animal comes for the bait. */
		protected boolean baits(Animal a) {
			return false;
		}

		@Override
		protected VoxelShape getShape(BlockState s, BlockGetter level, BlockPos pos, CollisionContext c) {
			return shape;
		}

		@Override
		public BlockState getStateForPlacement(BlockPlaceContext c) {
			return defaultBlockState().setValue(FACING, c.getHorizontalDirection().getOpposite());
		}

		@Override
		protected BlockState rotate(BlockState s, Rotation r) {
			return s.setValue(FACING, r.rotate(s.getValue(FACING)));
		}

		@Override
		protected BlockState mirror(BlockState s, Mirror m) {
			return s.rotate(m.getRotation(s.getValue(FACING)));
		}

		@Override
		protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> b) {
			b.add(SET, FACING);
		}

		@Override
		protected void onPlace(BlockState s, Level level, BlockPos pos, BlockState old, boolean moved) {
			super.onPlace(s, level, pos, old, moved);
			level.scheduleTick(pos, this, EVERY);
		}

		@Override
		protected void entityInside(BlockState s, Level level, BlockPos pos, Entity who, InsideBlockEffectApplier effects, boolean whole) {
			BlockState now = level.getBlockState(pos);
			if (!(level instanceof ServerLevel server) || !catches(who) || tame(who) || !now.is(this) || !now.getValue(SET) || !minds((LivingEntity) who)) return;
			level.setBlockAndUpdate(pos, now.setValue(SET, false));
			spring(server, pos, (LivingEntity) who);
		}

		private List<LivingEntity> caught(ServerLevel level, BlockPos pos) {
			return level.getEntitiesOfClass(LivingEntity.class, new AABB(pos).inflate(0.7, 0.3, 0.7), e -> e.isAlive() && e.hasEffect(Bola.TANGLED));
		}

		/** Baits while it is set, and keeps what it caught in its place. */
		@Override
		protected void tick(BlockState s, ServerLevel level, BlockPos pos, RandomSource random) {
			if (s.getValue(SET)) {
				if (random.nextInt(8) == 0) level.getEntitiesOfClass(Animal.class, new AABB(pos).inflate(SMELL, 3, SMELL), a -> a.isAlive() && !tame(a) && baits(a)).stream().findFirst()
					.ifPresent(a -> a.getNavigation().moveTo(pos.getX() + 0.5, pos.getY(), pos.getZ() + 0.5, 0, 1.1));
			} else {
				List<LivingEntity> in = caught(level, pos);
				if (in.isEmpty()) return;
				double x = pos.getX() + 0.5, z = pos.getZ() + 0.5;
				for (LivingEntity e : in) if (e instanceof Mob m) {
					if (Math.abs(m.getX() - x) > 0.3 || Math.abs(m.getZ() - z) > 0.3) m.teleportTo(x, m.getY(), z);
					m.setDeltaMovement(0, Math.min(0, m.getDeltaMovement().y), 0);
				}
			}
			level.scheduleTick(pos, this, EVERY);
		}

		@Override
		protected InteractionResult useWithoutItem(BlockState s, Level level, BlockPos pos, Player p, BlockHitResult hit) {
			if (s.getValue(SET)) return InteractionResult.PASS;
			if (level instanceof ServerLevel server) {
				if (!caught(server, pos).isEmpty()) return InteractionResult.CONSUME;
				level.setBlockAndUpdate(pos, s.setValue(SET, true));
				level.playSound(null, pos, SoundEvents.TRIPWIRE_ATTACH, SoundSource.BLOCKS, 1, 0.8F);
			}
			return InteractionResult.SUCCESS;
		}

		/** Who breaks the trap lets go of what is in it. */
		@Override
		protected void affectNeighborsAfterRemoval(BlockState s, ServerLevel level, BlockPos pos, boolean moved) {
			super.affectNeighborsAfterRemoval(s, level, pos, moved);
			if (!s.getValue(SET) && !level.getBlockState(pos).is(this)) caught(level, pos).forEach(e -> e.removeEffect(Bola.TANGLED));
		}
	}

	/** A loop on a bent stick. Pulls tight around a leg. */
	public static class Snare extends Once {
		public static final int HOLDS = 300, PEOPLE = 80;

		public Snare(Properties props) {
			super(props, Block.box(1, 0, 2, 15, 4, 14));
		}

		@Override
		protected MapCodec<? extends Block> codec() {
			return simpleCodec(Snare::new);
		}

		@Override
		protected boolean minds(LivingEntity who) {
			return !Down.big(who);
		}

		@Override
		protected void spring(ServerLevel level, BlockPos pos, LivingEntity who) {
			Bola.tie(who, who instanceof Player ? PEOPLE : HOLDS);
			level.playSound(null, pos, SoundEvents.LEAD_TIED, SoundSource.BLOCKS, 1.2F, 0.8F);
		}
	}

	/** A small one with a carrot. Holds rabbits and hens and does them no harm. */
	public static class RabbitSnare extends Once {
		public static final int HOLDS = 6000;

		public RabbitSnare(Properties props) {
			super(props, Block.box(1, 0, 6, 15, 11, 14));
		}

		@Override
		protected MapCodec<? extends Block> codec() {
			return simpleCodec(RabbitSnare::new);
		}

		@Override
		protected boolean minds(LivingEntity who) {
			return small(who);
		}

		@Override
		protected boolean baits(Animal a) {
			return small(a);
		}

		@Override
		protected void spring(ServerLevel level, BlockPos pos, LivingEntity who) {
			Bola.tie(who, HOLDS);
			level.playSound(null, pos, SoundEvents.LEAD_TIED, SoundSource.BLOCKS, 1, 1.3F);
		}
	}

	/** A heavy rock on a thin stick, and an apple under it. */
	public static class Deadfall extends Once {
		public static final float CRUSHES = 14, PEOPLE = 7;

		public Deadfall(Properties props) {
			super(props, Block.box(1, 0, 1, 15, 11, 15));
		}

		@Override
		protected MapCodec<? extends Block> codec() {
			return simpleCodec(Deadfall::new);
		}

		@Override
		protected boolean minds(LivingEntity who) {
			return who.getBbWidth() < 1.6F;
		}

		@Override
		protected boolean baits(Animal a) {
			return minds(a);
		}

		@Override
		protected void spring(ServerLevel level, BlockPos pos, LivingEntity who) {
			level.playSound(null, pos, SoundEvents.ANVIL_LAND, SoundSource.BLOCKS, 0.5F, 0.6F);
			level.sendParticles(new BlockParticleOption(ParticleTypes.BLOCK, Blocks.STONE.defaultBlockState()), pos.getX() + 0.5, pos.getY() + 0.3, pos.getZ() + 0.5, 25, 0.4, 0.1, 0.4, 0.1);
			who.hurtServer(level, level.damageSources().fallingBlock(who), who instanceof Player ? PEOPLE : CRUSHES);
		}
	}

	/** Sharp ends toward whoever comes. Standing still in them is safe, running is not. */
	public static class Stakes extends Traps {
		public static final EnumProperty<Direction> FACING = HorizontalDirectionalBlock.FACING;
		public static final float HURTS = 4;
		private static final VoxelShape SHAPE = Block.box(0, 0, 0, 16, 14, 16);

		public Stakes(Properties props) {
			super(props);
			registerDefaultState(defaultBlockState().setValue(FACING, Direction.NORTH));
		}

		@Override
		protected MapCodec<? extends Block> codec() {
			return simpleCodec(Stakes::new);
		}

		/** They point away from whoever puts them up. */
		@Override
		public BlockState getStateForPlacement(BlockPlaceContext c) {
			return defaultBlockState().setValue(FACING, c.getHorizontalDirection());
		}

		@Override
		protected VoxelShape getShape(BlockState s, BlockGetter level, BlockPos pos, CollisionContext c) {
			return SHAPE;
		}

		@Override
		protected void entityInside(BlockState s, Level level, BlockPos pos, Entity who, InsideBlockEffectApplier effects, boolean whole) {
			if (!catches(who)) return;
			Vec3 v = who.isClientAuthoritative() ? who.getKnownMovement() : who.oldPosition().subtract(who.position());
			who.makeStuckInBlock(s, new Vec3(0.5, 0.8, 0.5));
			if (level instanceof ServerLevel server && v.lengthSqr() > 0.0009) who.hurtServer(server, server.damageSources().cactus(), HURTS);
		}

		@Override
		protected BlockState rotate(BlockState s, Rotation r) {
			return s.setValue(FACING, r.rotate(s.getValue(FACING)));
		}

		@Override
		protected BlockState mirror(BlockState s, Mirror m) {
			return s.rotate(m.getRotation(s.getValue(FACING)));
		}

		@Override
		protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> b) {
			b.add(FACING);
		}
	}

	/** Sticks and leaves over a hole. They look like ground, and give way under all but the smallest and those who sneak. */
	public static class PitCover extends Block {
		private static final VoxelShape SHAPE = Block.box(0, 13, 0, 16, 16, 16);
		/** How many pieces next to each other fall in at once. */
		private static final int MOST = 25;

		public PitCover(Properties props) {
			super(props);
		}

		@Override
		protected MapCodec<? extends Block> codec() {
			return simpleCodec(PitCover::new);
		}

		@Override
		protected VoxelShape getShape(BlockState s, BlockGetter level, BlockPos pos, CollisionContext c) {
			return SHAPE;
		}

		/** It lies on the edge of the hole, or on another piece. */
		@Override
		protected boolean canSurvive(BlockState s, LevelReader level, BlockPos pos) {
			for (Direction d : Direction.Plane.HORIZONTAL) {
				BlockState b = level.getBlockState(pos.relative(d));
				if (b.is(this) || b.isFaceSturdy(level, pos.relative(d), d.getOpposite())) return true;
			}
			return false;
		}

		@Override
		protected BlockState updateShape(BlockState s, LevelReader level, ScheduledTickAccess ticks, BlockPos pos, Direction side, BlockPos other, BlockState now, RandomSource random) {
			return canSurvive(s, level, pos) ? super.updateShape(s, level, ticks, pos, side, other, now, random) : Blocks.AIR.defaultBlockState();
		}

		@Override
		public void stepOn(Level level, BlockPos pos, BlockState s, Entity who) {
			if (level instanceof ServerLevel server && catches(who) && !tame(who) && !small(who)) fall(server, pos);
			super.stepOn(level, pos, s, who);
		}

		/** This piece and all that touch it. */
		private void fall(ServerLevel level, BlockPos from) {
			ArrayDeque<BlockPos> next = new ArrayDeque<>(List.of(from));
			for (int n = 0; n < MOST && !next.isEmpty(); ) {
				BlockPos at = next.poll();
				if (!level.getBlockState(at).is(this)) continue;
				n++;
				level.levelEvent(2001, at, Block.getId(defaultBlockState()));
				level.setBlock(at, Blocks.AIR.defaultBlockState(), Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
				for (Direction d : Direction.Plane.HORIZONTAL) next.add(at.relative(d));
			}
			level.playSound(null, from, SoundEvents.BAMBOO_WOOD_BREAK, SoundSource.BLOCKS, 1, 0.7F);
		}
	}
}
