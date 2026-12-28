package dev.livingweapons.block;

import com.mojang.serialization.MapCodec;
import dev.livingweapons.LivingWeapons;
import dev.livingweapons.item.Flashlight;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.IntegerProperty;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

import java.util.HashMap;
import java.util.Map;
import java.util.WeakHashMap;

/** The light of a flashlight in somebody's hand. Invisible, follows them around, and goes out by itself once they have gone. */
public class BeamBlock extends Block {
	public static final IntegerProperty LEVEL = BlockStateProperties.LEVEL;
	public static final MapCodec<BeamBlock> CODEC = simpleCodec(BeamBlock::new);

	public static final Block BEAM = Blocks.register(net.minecraft.resources.ResourceKey.create(net.minecraft.core.registries.Registries.BLOCK, LivingWeapons.id("flashlight_beam")), BeamBlock::new, Properties.of()
		.replaceable().forceSolidOff().noCollision().instabreak().noOcclusion().lightLevel(s -> s.getValue(LEVEL)).noLootTable().sound(net.minecraft.world.level.block.SoundType.EMPTY).pushReaction(net.minecraft.world.level.material.PushReaction.DESTROY));

	public static void init() {
	}

	public BeamBlock(Properties properties) {
		super(properties);
		registerDefaultState(defaultBlockState().setValue(LEVEL, 14));
	}

	/** Where each player's light falls right now, and how bright. */
	private static final Map<ServerPlayer, Map<BlockPos, Integer>> SHINING = new WeakHashMap<>();

	/** Called every tick for every player. */
	public static void follow(ServerLevel level, ServerPlayer p) {
		Map<BlockPos, Integer> lights = new HashMap<>();
		if (!p.isSpectator()) {
			Flashlight.shine(p, at -> free(level.getBlockState(at)), lights);
		}
		if (lights.isEmpty()) {
			SHINING.remove(p);
			return;
		}
		SHINING.put(p, lights);
		lights.forEach((at, bright) -> {
			BlockState was = level.getBlockState(at);
			if (!free(was) || was.is(BEAM) && was.getValue(LEVEL) >= bright) return;
			level.setBlock(at, BEAM.defaultBlockState().setValue(LEVEL, bright), UPDATE_CLIENTS | UPDATE_KNOWN_SHAPE);
			level.scheduleTick(at, BEAM, 4);
		});
	}

	private static boolean free(BlockState s) {
		return s.isAir() || s.is(BEAM);
	}

	@Override
	protected void tick(BlockState state, ServerLevel level, BlockPos pos, RandomSource random) {
		int bright = 0;
		for (ServerPlayer p : level.players()) bright = Math.max(bright, SHINING.getOrDefault(p, Map.of()).getOrDefault(pos, 0));
		if (bright != state.getValue(LEVEL)) level.setBlock(pos, bright == 0 ? Blocks.AIR.defaultBlockState() : state.setValue(LEVEL, bright), UPDATE_CLIENTS | UPDATE_KNOWN_SHAPE);
		if (bright > 0) level.scheduleTick(pos, this, 4);
	}

	@Override
	protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> b) {
		b.add(LEVEL);
	}

	@Override
	protected MapCodec<? extends Block> codec() {
		return CODEC;
	}

	@Override
	protected RenderShape getRenderShape(BlockState state) {
		return RenderShape.INVISIBLE;
	}

	@Override
	protected VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
		return Shapes.empty();
	}

	@Override
	protected boolean propagatesSkylightDown(BlockState state) {
		return true;
	}
}
