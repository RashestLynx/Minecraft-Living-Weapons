package dev.livingweapons.test;

import dev.livingweapons.arms.*;
import dev.livingweapons.gun.Gun;
import dev.livingweapons.gun.Guns;
import net.fabricmc.fabric.api.event.player.AttackEntityCallback;
import net.fabricmc.fabric.api.event.player.UseItemCallback;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.component.DataComponents;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.CrossbowItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.ItemContainerContents;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;

import java.util.ArrayList;
import java.util.List;

/** What 1.2.0 brought: falling over, traps, armor, turrets and the rest. */
public class GearTest {
	private static ArmsTest.Claims claims() {
		return new ArmsTest.Claims();
	}

	private static ItemStack give(ServerPlayer p, Item i, int n) {
		return ArmsTest.give(p, i, n);
	}

	private static ServerPlayer player(ServerLevel level, BlockPos at, float yaw, float pitch) {
		ServerPlayer p = ArmsTest.player(level, at, yaw, pitch);
		p.connection.handleAcceptPlayerLoad(new net.minecraft.network.protocol.game.ServerboundPlayerLoadedPacket());
		return p;
	}

	private static <T extends Mob> T awakeMob(ServerLevel level, EntityType<T> type, Vec3 at) {
		T m = ArmsTest.mob(level, type, at);
		m.setNoAi(false);
		m.setPersistenceRequired();
		return m;
	}

	private static Vec3 at(BlockPos p, double x, double z) {
		return p.getBottomCenter().add(x, 0, z);
	}

	private static InteractionResult use(ServerPlayer p, BlockPos pos, Item with, boolean sneak) {
		p.setShiftKeyDown(sneak);
		ServerLevel level = p.level();
		BlockHitResult hit = new BlockHitResult(Vec3.atCenterOf(pos), Direction.UP, pos, false);
		InteractionResult r = with == null ? level.getBlockState(pos).useWithoutItem(level, p, hit) : level.getBlockState(pos).useItemOn(p.getMainHandItem(), level, p, InteractionHand.MAIN_HAND, hit);
		p.setShiftKeyDown(false);
		return r;
	}

	private static ItemStack box(ItemStack... in) {
		ItemStack s = new ItemStack(Arms.AMMO_BOX);
		s.set(DataComponents.CONTAINER, ItemContainerContents.fromItems(List.of(in)));
		return s;
	}

	private static int in(ItemStack box) {
		return box.get(DataComponents.CONTAINER).nonEmptyStream().mapToInt(ItemStack::getCount).sum();
	}

	private static void clear(ServerLevel level, BlockPos at) {
		for (Entity e : level.getEntities((Entity) null, new AABB(at).inflate(20), e -> !(e instanceof ServerPlayer))) e.discard();
	}

	@GameTest(maxTicks = 600)
	public void taser(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 2600);
			ServerPlayer p = player(level, at, 0, 0), other = player(level, at.offset(6, 0, 0), 90, 0);
			ItemStack s = give(p, Arms.TASER, 1);
			Mob husk = awakeMob(level, EntityType.HUSK, at(at, 0, 4));
			husk.setTarget(p);
			s.use(level, p, InteractionHand.MAIN_HAND);
			c.check(Down.is(husk) && husk.getHealth() >= 18, "a taser drops a monster and hardly hurts it", husk.getHealth());
			c.check(!Taser.shock(level, p, husk), "one that lies there is not tased again", "");
			float before = p.getHealth();
			husk.doHurtTarget(level, p);
			c.check(p.getHealth() == before, "it cannot hit anybody while it lies there", p.getHealth());
			// The other player
			c.check(Taser.shock(level, p, other) && Down.is(other), "a taser drops another player", "");
			give(other, Items.SNOWBALL, 1);
			c.check(AttackEntityCallback.EVENT.invoker().interact(other, level, InteractionHand.MAIN_HAND, husk, null) == InteractionResult.FAIL && UseItemCallback.EVENT.invoker().interact(other, level, InteractionHand.MAIN_HAND) == InteractionResult.FAIL
				&& AttackEntityCallback.EVENT.invoker().interact(p, level, InteractionHand.MAIN_HAND, husk, null) == InteractionResult.PASS, "who lies there can neither hit nor use anything", "");
			LivingEntity warden = ArmsTest.mob(level, EntityType.WARDEN, at(at, -6, 6));
			c.check(!Taser.shock(level, p, warden) && !Down.is(warden), "a Warden is too big", "");
			warden.discard();
			Vec3 lay = husk.position();
			ArmsTest.later(h, 60, () -> c.check(Down.is(husk) && husk.position().distanceTo(lay) < 0.2, "it stays where it fell for 3 seconds", husk.position().distanceTo(lay)));
			ArmsTest.later(h, 90, () -> c.check(!Down.is(husk) && !Down.is(other) && !Down.can(husk) && !Taser.shock(level, p, husk), "after 4 seconds they are up, and it does not work again right away", ""));
			ArmsTest.later(h, 150, () -> {
				c.check(husk.position().distanceTo(lay) > 1, "then it comes after you again", husk.position().distanceTo(lay));
				husk.discard();
			});
			ArmsTest.later(h, 190, () -> {
				c.check(Down.can(other), "5 seconds after getting up it works again", "");
				s.setDamageValue(s.getMaxDamage());
				p.getInventory().clearContent();
				p.setItemInHand(InteractionHand.MAIN_HAND, s);
				c.check(s.use(level, p, InteractionHand.MAIN_HAND) == InteractionResult.FAIL, "an empty one does nothing", "");
				ItemStack battery = new ItemStack(net.minecraft.core.registries.BuiltInRegistries.ITEM.getValue(dev.livingweapons.LivingWeapons.id("battery")), 2);
				p.getInventory().setItem(9, battery);
				p.getCooldowns().removeCooldown(net.minecraft.core.registries.BuiltInRegistries.ITEM.getKey(Arms.TASER));
				s.use(level, p, InteractionHand.MAIN_HAND);
				c.check(battery.getCount() == 1 && s.getDamageValue() == 1, "a new battery goes in by itself and gives 10 shots", battery.getCount() + " " + s.getDamageValue());
				p.discard();
				other.discard();
				c.done(h);
			});
		}, 2600);
	}

	@GameTest(maxTicks = 400)
	public void sleepAndBola(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 2700);
			ServerPlayer p = player(level, at, 0, 5);
			Mob cow = awakeMob(level, EntityType.COW, at(at, 0, 6));
			ItemStack gun = give(p, Arms.TRANQUILIZER_GUN, 1);
			c.check(gun.use(level, p, InteractionHand.MAIN_HAND) == InteractionResult.FAIL, "without darts it does not shoot", "");
			p.getInventory().setItem(9, new ItemStack(Arms.TRANQUILIZER_DART, 3));
			gun.use(level, p, InteractionHand.MAIN_HAND);
			ArmsTest.later(h, 20, () -> {
				c.check(Down.is(cow) && cow.getHealth() == cow.getMaxHealth() && p.getInventory().getItem(9).getCount() == 2, "a dart puts a cow to sleep and does not hurt it", cow.getHealth());
				Vec3 lay = cow.position();
				ArmsTest.later(h, 100, () -> {
					c.check(Down.is(cow) && cow.position().distanceTo(lay) < 0.2, "it goes on sleeping", "");
					cow.hurtServer(level, level.damageSources().playerAttack(p), 1);
					ArmsTest.later(h, 20, () -> {
						c.check(!Down.is(cow), "it wakes up when it is hurt", "");
						cow.discard();
						// Bola
						Mob pig = awakeMob(level, EntityType.PIG, at(at, 0, 5));
						give(p, Arms.BOLA, 2).use(level, p, InteractionHand.MAIN_HAND);
						ArmsTest.later(h, 20, () -> {
							c.check(pig.hasEffect(Bola.TANGLED) && pig.getAttributeValue(net.minecraft.world.entity.ai.attributes.Attributes.MOVEMENT_SPEED) == 0 && pig.getEffect(Bola.TANGLED).getDuration() > 130, "a bola ties the legs for 8 seconds", pig.getActiveEffects());
							c.check(!level.getEntitiesOfClass(ItemEntity.class, new AABB(at).inflate(12), e -> e.getItem().is(Arms.BOLA)).isEmpty() && p.getMainHandItem().getCount() == 1, "and can be picked up again", "");
							c.check(Bola.holds(p) == 60 && Bola.holds(ArmsTest.mob(level, EntityType.IRON_GOLEM, at(at, 7, 7))) == 60, "people and the big are free after 3", "");
							clear(level, at);
							p.discard();
							c.done(h);
						});
					});
				});
			});
		}, 2700);
	}

	@GameTest(maxTicks = 300)
	public void crossbow(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 2800);
			ServerPlayer p = player(level, at, 0, 0);
			ItemStack ours = new ItemStack(Arms.TACTICAL_CROSSBOW), theirs = new ItemStack(Items.CROSSBOW);
			int a = CrossbowItem.getChargeDuration(ours, p), b = CrossbowItem.getChargeDuration(theirs, p);
			c.check(b == 25 && a <= 13, "it loads in half the time", a + " " + b);
			double[] fast = new double[2];
			int i = 0;
			for (Item kind : List.of(Items.CROSSBOW, Arms.TACTICAL_CROSSBOW)) {
				ItemStack s = give(p, kind, 1);
				p.getInventory().setItem(9, new ItemStack(Items.ARROW, 4));
				s.use(level, p, InteractionHand.MAIN_HAND);
				s.onUseTick(level, p, s.getUseDuration(p) - 40);
				s.releaseUsing(level, p, s.getUseDuration(p) - 40);
				p.stopUsingItem();
				c.check(CrossbowItem.isCharged(s), "loaded with an arrow", kind);
				s.use(level, p, InteractionHand.MAIN_HAND);
				var arrows = level.getEntitiesOfClass(net.minecraft.world.entity.projectile.arrow.AbstractArrow.class, new AABB(at).inflate(6));
				fast[i++] = arrows.isEmpty() ? 0 : arrows.getFirst().getDeltaMovement().length();
				arrows.forEach(Entity::discard);
			}
			c.check(fast[0] > 2.9 && fast[1] > fast[0] * 1.4, "and shoots harder", fast[0] + " " + fast[1]);
			ItemStack scoped = Guns.join(List.of(ours, new ItemStack(Guns.ITEMS.get("scope"))));
			c.check(Guns.on(scoped, "sight").equals("scope") && Guns.join(List.of(ours, new ItemStack(Guns.ITEMS.get("suppressor")))).isEmpty(), "takes a scope at the Gunsmith Table, and no suppressor", scoped);
			p.setItemInHand(InteractionHand.MAIN_HAND, scoped);
			p.setPose(Pose.CROUCHING);
			c.check(Gun.zoom(p) == 3, "sneaking looks through it", Gun.zoom(p));
			c.check(Guns.join(List.of(scoped)).is(Arms.TACTICAL_CROSSBOW) && Guns.leftover(List.of(scoped)).size() == 1, "and it comes off again", "");
			p.discard();
			c.done(h);
		}, 2800);
	}

	@GameTest(maxTicks = 500)
	public void traps(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 2900);
			ServerPlayer p = player(level, at.offset(0, 0, -8), 0, 0);
			BlockPos snare = at.offset(-6, 0, 0), rabbit = at.offset(-2, 0, 0), fall = at.offset(2, 0, 0), stakes = at.offset(6, 0, 0), snare2 = at.offset(-6, 0, 6);
			level.setBlockAndUpdate(snare, Arms.SNARE.defaultBlockState());
			level.setBlockAndUpdate(snare2, Arms.SNARE.defaultBlockState());
			level.setBlockAndUpdate(rabbit, Arms.RABBIT_SNARE.defaultBlockState());
			level.setBlockAndUpdate(fall, Arms.DEADFALL.defaultBlockState());
			level.setBlockAndUpdate(stakes, Arms.STAKES.defaultBlockState());
			Mob husk = awakeMob(level, EntityType.HUSK, at(snare, 0, 0)), hen = awakeMob(level, EntityType.CHICKEN, at(rabbit, 0, 0)), pig = awakeMob(level, EntityType.PIG, at(fall, 0, 0));
			ServerPlayer victim = player(level, snare2, 0, 0), sly = player(level, at.offset(8, 0, 8), 0, 0);
			sly.setShiftKeyDown(true);
			c.check(!touch(level, snare2, sly).hasEffect(Bola.TANGLED), "who sneaks is not caught", "");
			touch(level, snare2, victim);
			ArmsTest.later(h, 20, () -> {
				c.check(husk.hasEffect(Bola.TANGLED) && !level.getBlockState(snare).getValue(Traps.Once.SET), "a snare catches a monster", husk.getActiveEffects());
				c.check(victim.hasEffect(Bola.TANGLED), "and a player", victim.getActiveEffects());
				c.check(hen.hasEffect(Bola.TANGLED) && hen.getHealth() == hen.getMaxHealth(), "a rabbit snare holds a hen and does it no harm", hen.getHealth());
				c.check(!pig.isAlive() || pig.getHealth() <= 0, "a deadfall kills a pig", pig.getHealth());
				husk.setTarget(p);
				use(p, fall, null, false);
				c.check(level.getBlockState(fall).getValue(Traps.Once.SET), "it can be set again", "");
				Mob cow = awakeMob(level, EntityType.COW, at(at, 0, 5));
				touch(level, rabbit, cow);
				c.check(!cow.hasEffect(Bola.TANGLED), "a cow just walks over a rabbit snare", "");
				cow.discard();
			});
			ArmsTest.later(h, 80, () -> {
				c.check(husk.position().distanceTo(at(snare, 0, 0)) < 0.6 && hen.position().distanceTo(at(rabbit, 0, 0)) < 0.6, "both are still in it", husk.position() + " " + hen.position());
				level.setBlockAndUpdate(rabbit, Blocks.AIR.defaultBlockState());
				c.check(!hen.hasEffect(Bola.TANGLED), "breaking the snare lets it go", "");
				clear(level, at);
				// Stakes
				LivingEntity still = ArmsTest.mob(level, EntityType.HUSK, at(stakes, 0, 0));
				touch(level, stakes, still);
				float before = still.getHealth();
				still.setOldPosAndRot();
				still.setPos(still.position().add(0.2, 0, 0));
				touch(level, stakes, still);
				c.check(before == 20 && still.getHealth() <= 17, "stakes hurt who runs into them, not who stands there", before + " " + still.getHealth());
				// One that really runs through them
				still.discard();
				BlockPos row = at.offset(6, 0, 6);
				for (int x = -1; x <= 1; x++) level.setBlockAndUpdate(row.offset(x, 0, 0), Arms.STAKES.defaultBlockState());
				Mob runner = awakeMob(level, EntityType.HUSK, at(row, 0, -3));
				h.onEachTick(() -> {
					if (runner.isAlive()) runner.getMoveControl().setWantedPosition(row.getX() + 0.5, row.getY(), row.getZ() + 4, 1.2);
				});
				ArmsTest.later(h, 80, () -> c.check(runner.getHealth() < 20, "a monster that runs into stakes gets hurt", runner.getHealth() + " " + runner.position()));
				// The bait brings animals
				Mob rabbitMob = awakeMob(level, EntityType.PIG, at(fall, 0, 6));
				// A pit
				for (int x = -1; x <= 1; x++) for (int z = -1; z <= 1; z++) for (int y = 1; y <= 3; y++) level.setBlockAndUpdate(at.offset(-6 + x, -y, 5 + z), y == 1 && !(x == 0 && z == 0) ? Blocks.AIR.defaultBlockState() : Blocks.AIR.defaultBlockState());
				for (int x = -1; x <= 1; x++) for (int z = -1; z <= 1; z++) level.setBlockAndUpdate(at.offset(-6 + x, -1, 5 + z), x == 0 && z == 0 ? Blocks.STONE.defaultBlockState() : Arms.PIT_COVER.defaultBlockState());
				level.setBlockAndUpdate(at.offset(-6, -1, 5), Arms.PIT_COVER.defaultBlockState());
				BlockPos mid = at.offset(-6, -1, 5);
				boolean lies = level.getBlockState(mid).is(Arms.PIT_COVER);
				Arms.PIT_COVER.stepOn(level, mid, level.getBlockState(mid), hen);
				boolean small = level.getBlockState(mid).is(Arms.PIT_COVER);
				Mob faller = awakeMob(level, EntityType.HUSK, at(mid.above(), 0, 0));
				ArmsTest.later(h, 30, () -> c.check(lies && small && level.getBlockState(mid).isAir() && level.getBlockState(mid.offset(1, 0, 1)).isAir() && faller.getY() < mid.getY() - 0.5, "a pit cover carries a hen, and a monster falls in with all of it", lies + " " + small + " " + faller.getY()));
				ArmsTest.later(h, 200, () -> {
					c.check(!level.getBlockState(fall).getValue(Traps.Once.SET), "a pig comes for the bait by itself", rabbitMob.position());
					clear(level, at);
					for (ServerPlayer q : List.of(p, victim, sly)) q.discard();
					c.done(h);
				});
			});
		}, 2900);
	}

	/** Trees as the world grows them, with a trunk four logs thick. */
	@GameTest(maxTicks = 300)
	public void thickTrees(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			var features = level.registryAccess().lookupOrThrow(net.minecraft.core.registries.Registries.CONFIGURED_FEATURE);
			for (var kind : List.of(net.minecraft.data.worldgen.features.TreeFeatures.MEGA_SPRUCE, net.minecraft.data.worldgen.features.TreeFeatures.MEGA_JUNGLE_TREE, net.minecraft.data.worldgen.features.TreeFeatures.DARK_OAK)) for (int seed = 1; seed <= 4; seed++) {
				BlockPos at = ArmsTest.place(level, h, 3500);
				for (BlockPos q : BlockPos.betweenClosed(at.offset(-20, 0, -20), at.offset(20, 50, 20))) if (!level.getBlockState(q).isAir()) level.setBlock(q, Blocks.AIR.defaultBlockState(), Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
				for (BlockPos q : BlockPos.betweenClosed(at.offset(-9, -1, -9), at.offset(9, -1, 9))) level.setBlockAndUpdate(q, Blocks.DIRT.defaultBlockState());
				boolean grew = features.getOrThrow(kind).value().place(level, level.getChunkSource().getGenerator(), net.minecraft.util.RandomSource.create(seed), at);
				int before = logs(level, at);
				ServerPlayer p = player(level, at.offset(0, 0, -3), 0, 0);
				ItemStack saw = ArmsTest.give(p, Arms.CHAINSAW, 1);
				var log = level.getBlockState(at);
				level.removeBlock(at, false);
				saw.getItem().mineBlock(saw, level, log, at, p);
				c.check(grew && before > 20 && logs(level, at) == 0, "chainsaw fells all of a " + kind.identifier().getPath(), before + " logs, " + logs(level, at) + " left");
				p.discard();
				clear(level, at);
			}
			c.done(h);
		}, 3500);
	}

	private static int logs(ServerLevel level, BlockPos at) {
		return (int) BlockPos.betweenClosedStream(at.offset(-20, 0, -20), at.offset(20, 50, 20)).filter(q -> level.getBlockState(q).is(net.minecraft.tags.BlockTags.LOGS)).count();
	}

	private static <T extends LivingEntity> T touch(ServerLevel level, BlockPos pos, T who) {
		level.getBlockState(pos).entityInside(level, pos, who, InsideBlockEffectApplier.NOOP, true);
		return who;
	}

	@GameTest(maxTicks = 500)
	public void blasts(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 3000);
			ServerPlayer p = player(level, at.offset(0, 0, -8), 0, 0);
			BlockPos clay = at.offset(-5, 0, 0);
			level.setBlockAndUpdate(clay, Arms.CLAYMORE.defaultBlockState().setValue(Claymore.FACING, Direction.SOUTH));
			LivingEntity behind = ArmsTest.mob(level, EntityType.HUSK, at(clay, 0, -2));
			ArmsTest.later(h, 60, () -> {
				c.check(level.getBlockState(clay).is(Arms.CLAYMORE) && level.getBlockState(clay).getValue(Claymore.READY), "a claymore does not mind who stands behind it", "");
				LivingEntity front = ArmsTest.mob(level, EntityType.HUSK, at(clay, 0.5, 3));
				ArmsTest.later(h, 8, () -> {
					c.check(level.getBlockState(clay).isAir() && front.getHealth() <= 5 && behind.getHealth() == 20, "it blasts who walks in front, and only them", front.getHealth() + " " + behind.getHealth());
					c.check(ArmsTest.holes(level, at) == 0, "and breaks nothing", ArmsTest.holes(level, at));
					clear(level, at);
				});
			});
			// A wall two thick with an iron door beside it
			for (int x = 0; x <= 6; x++) for (int y = 0; y < 4; y++) for (int z = 3; z <= 4; z++) level.setBlockAndUpdate(at.offset(x, y, z), Blocks.STONE_BRICKS.defaultBlockState());
			level.setBlockAndUpdate(at.offset(2, 1, 6), Blocks.GLASS.defaultBlockState());
			BlockPos charge = at.offset(2, 1, 2);
			level.setBlockAndUpdate(charge, Arms.C4_DOOR_CHARGE.defaultBlockState().setValue(DoorCharge.FACING, Direction.NORTH));
			for (int y = 0; y < 2; y++) for (int z = 3; z <= 4; z++) level.setBlockAndUpdate(at.offset(6, y, z), Blocks.AIR.defaultBlockState());
			BlockState door = Blocks.IRON_DOOR.defaultBlockState();
			level.setBlock(at.offset(6, 0, 3), door, 18);
			level.setBlock(at.offset(6, 1, 3), door.setValue(net.minecraft.world.level.block.DoorBlock.HALF, net.minecraft.world.level.block.state.properties.DoubleBlockHalf.UPPER), 18);
			BlockPos onDoor = at.offset(6, 1, 2);
			level.setBlockAndUpdate(onDoor, Arms.C4_DOOR_CHARGE.defaultBlockState().setValue(DoorCharge.FACING, Direction.NORTH));
			use(p, charge, null, false);
			use(p, onDoor, null, false);
			ArmsTest.later(h, 60, () -> c.check(level.getBlockState(charge).is(Arms.C4_DOOR_CHARGE), "a door charge waits", ""));
			ArmsTest.later(h, 100, () -> {
				int gone = 0;
				for (int x = 0; x <= 5; x++) for (int y = 0; y < 4; y++) for (int z = 3; z <= 4; z++) if (level.getBlockState(at.offset(x, y, z)).isAir()) gone++;
				c.check(gone == 4 && level.getBlockState(at.offset(2, 0, 4)).isAir() && level.getBlockState(at.offset(2, 1, 6)).is(Blocks.GLASS), "after 4 seconds there is a way through as big as a door, no more", gone);
				c.check(level.getBlockState(at.offset(6, 0, 3)).isAir() && level.getBlockState(at.offset(6, 1, 3)).isAir(), "it opens an iron door", level.getBlockState(at.offset(6, 0, 3)));
				// The mortar, over a wall
				BlockPos m = at.offset(0, 0, -6);
				level.setBlockAndUpdate(m, Arms.MORTAR.defaultBlockState().setValue(Mortar.FACING, Direction.SOUTH));
				use(p, m, null, false);
				c.check(level.getBlockState(m).getValue(Mortar.FAR) == 3, "using a mortar sets it further", "");
				use(p, m, null, true);
				use(p, m, null, true);
				c.check(level.getBlockState(m).getValue(Mortar.FAR) == 1, "sneaking sets it nearer", "");
				ItemStack bombs = give(p, Arms.HAND_GRENADE, 3);
				List<String> seen = new ArrayList<>();
				boolean ok = true;
				for (int far : new int[]{1, 4, 8}) {
					level.setBlockAndUpdate(m, level.getBlockState(m).setValue(Mortar.FAR, far));
					p.getCooldowns().removeCooldown(net.minecraft.core.registries.BuiltInRegistries.ITEM.getKey(Arms.HAND_GRENADE));
					use(p, m, Arms.HAND_GRENADE, false);
					ThrownBomb b = level.getEntitiesOfClass(ThrownBomb.class, new AABB(m).inflate(3)).getFirst();
					double top = 0;
					Vec3 last = b.position();
					// By hand, and only as far as it is above the ground: the land out there is asleep.
					for (int i = 0; i < 199 && !b.isRemoved() && (b.getY() > m.getY() + 0.7 || b.getDeltaMovement().y > 0); i++) {
						last = b.position();
						b.tick();
						top = Math.max(top, b.getY() - m.getY());
					}
					double reached = last.subtract(m.getBottomCenter()).horizontalDistance();
					seen.add(far * 10 + ": " + Math.round(reached * 10) / 10.0 + " up " + Math.round(top));
					ok &= Math.abs(reached - far * 10) < 1.5 + far * 0.5 && top > far * 4;
					b.discard();
				}
				c.check(ok && bombs.getCount() == 0, "a mortar throws high and as far as it is set", seen);
				clear(level, at);
				p.discard();
				c.done(h);
			});
		}, 3000);
	}

	@GameTest(maxTicks = 300)
	public void armor(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 3100);
			ServerPlayer p = player(level, at, 0, 0);
			LivingEntity husk = ArmsTest.mob(level, EntityType.HUSK, at(at, 0, 1.6));
			float bare = Gear.bullet(husk, 10);
			husk.setItemSlot(EquipmentSlot.CHEST, new ItemStack(Arms.BULLETPROOF_VEST));
			float vest = Gear.bullet(husk, 10);
			husk.setItemSlot(EquipmentSlot.HEAD, new ItemStack(Arms.COMBAT_HELMET));
			float both = Gear.bullet(husk, 10);
			c.check(bare == 10 && Math.abs(vest - 4) < 0.01 && Math.abs(both - 2) < 0.01, "a vest stops 60 percent of a bullet, with the helmet 80", bare + " " + vest + " " + both);
			ItemStack gun = give(p, Guns.ITEMS.get("mauser_98k"), 1);
			gun.set(Guns.LOADED, 5);
			gun.use(level, p, InteractionHand.MAIN_HAND);
			c.check(husk.getHealth() > 18 && husk.getHealth() < 20, "somebody in both hardly feels a rifle", husk.getHealth());
			husk.discard();
			c.check(p.getEquipmentSlotForItem(new ItemStack(Arms.NIGHT_VISION_GOGGLES)) == EquipmentSlot.HEAD && p.getEquipmentSlotForItem(new ItemStack(Arms.BULLETPROOF_VEST)) == EquipmentSlot.CHEST, "they are worn where they belong", "");
			// The shield
			ItemStack shield = give(p, Arms.RIOT_SHIELD, 1);
			LivingEntity ahead = ArmsTest.mob(level, EntityType.HUSK, at(at, 0, 3)), back = ArmsTest.mob(level, EntityType.HUSK, at(at, 0, -3));
			p.startUsingItem(InteractionHand.MAIN_HAND);
			c.check(p.isBlocking(), "a riot shield is up at once", "");
			p.hurtServer(level, new DamageSource(level.registryAccess().getOrThrow(Guns.BULLET), ahead), 10);
			float front = p.getHealth();
			int worn = shield.getDamageValue();
			p.invulnerableTime = 0;
			p.hurtServer(level, new DamageSource(level.registryAccess().getOrThrow(Guns.BULLET), back), 10);
			c.check(front == 20 && worn > 0 && p.getHealth() == 10, "it stops bullets from the front, not from behind", front + " " + worn + " " + p.getHealth());
			p.setHealth(20);
			p.invulnerableTime = 0;
			c.check(!Taser.shock(level, player(level, at.offset(0, 0, 3), 180, 0), p), "and the needles of a taser", "");
			p.stopUsingItem();
			clear(level, at);
			// The goggles
			ItemStack g = new ItemStack(Arms.NIGHT_VISION_GOGGLES);
			p.setItemSlot(EquipmentSlot.HEAD, g);
			for (BlockPos q : BlockPos.betweenClosed(at.offset(-1, 0, -1), at.offset(1, 3, 1))) if (!q.equals(at) && !q.equals(at.above())) level.setBlockAndUpdate(q, Blocks.STONE.defaultBlockState());
			// Nobody is connected, so nothing ticks this player by itself.
			for (int i = 1; i < 100; i++) ArmsTest.later(h, i, () -> {
				if (!p.isRemoved()) p.doTick();
			});
			ArmsTest.later(h, 30, () -> {
				c.check(p.hasEffect(MobEffects.NIGHT_VISION) && g.getDamageValue() > 0, "goggles see in the dark and use their battery", g.getDamageValue());
				p.setItemSlot(EquipmentSlot.HEAD, ItemStack.EMPTY);
				ArmsTest.later(h, 12, () -> {
					c.check(!p.hasEffect(MobEffects.NIGHT_VISION), "without them it is dark again", "");
					g.setDamageValue(g.getMaxDamage());
					p.setItemSlot(EquipmentSlot.HEAD, g);
					ArmsTest.later(h, 30, () -> {
						c.check(!p.hasEffect(MobEffects.NIGHT_VISION), "with an empty battery they do nothing", "");
						p.discard();
						for (ServerPlayer q : List.copyOf(level.players())) if (q.blockPosition().closerThan(at, 12)) q.discard();
						c.done(h);
					});
				});
			});
		}, 3100);
	}

	@GameTest(maxTicks = 500)
	public void turrets(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 3200), mg = at.offset(-7, 0, -7), sniper = at.offset(7, 0, -7);
			ServerPlayer p = player(level, at.offset(0, 0, -3), 0, 0);
			for (var e : java.util.Map.of(mg, Arms.MACHINE_GUN_TURRET, sniper, Arms.SNIPER_TURRET).entrySet()) {
				level.setBlockAndUpdate(e.getKey(), e.getValue().defaultBlockState());
				e.getValue().setPlacedBy(level, e.getKey(), level.getBlockState(e.getKey()), p, ItemStack.EMPTY);
			}
			TurretEntity a = (TurretEntity) level.getBlockEntity(mg), b = (TurretEntity) level.getBlockEntity(sniper);
			LivingEntity cow = ArmsTest.mob(level, EntityType.COW, at(at, -3, -3)), husk = ArmsTest.mob(level, EntityType.HUSK, at(at, 0, 4));
			ArmsTest.later(h, 30, () -> {
				c.check(husk.getHealth() == 20, "without rounds they do nothing", husk.getHealth());
				ItemStack rounds = give(p, Guns.ITEMS.get("rifle_round"), 40);
				use(p, mg, rounds.getItem(), false);
				c.check(a.rounds() == 40 && p.getMainHandItem().isEmpty(), "rounds go in by hand", a.rounds());
				ArmsTest.later(h, 60, () -> {
					c.check(!husk.isAlive() && a.rounds() < 40, "a machine gun turret kills a monster", husk.getHealth() + " " + a.rounds());
					c.check(cow.getHealth() == cow.getMaxHealth() && p.getHealth() == 20, "and leaves cows and players alone", cow.getHealth() + " " + p.getHealth());
					ItemStack box = box(new ItemStack(Guns.ITEMS.get("heavy_round"), 20), new ItemStack(Guns.ITEMS.get("pistol_round"), 5));
					p.setItemInHand(InteractionHand.MAIN_HAND, box);
					use(p, sniper, box.getItem(), false);
					c.check(b.rounds() == 20 && in(box) == 5, "or straight out of an Ammo Box", b.rounds() + " " + in(box));
					int before = a.rounds();
					use(p, mg, null, true);
					c.check(a.rounds() == 0 && p.getInventory().countItem(Guns.ITEMS.get("rifle_round")) == before, "sneaking takes them out again", before);
					LivingEntity hidden = ArmsTest.mob(level, EntityType.HUSK, at(at, 0, 7));
					for (int x = -2; x <= 2; x++) for (int y = 0; y < 3; y++) level.setBlockAndUpdate(at.offset(x, y, 5), Blocks.STONE.defaultBlockState());
					ArmsTest.later(h, 70, () -> {
						c.check(hidden.getHealth() == 20 && b.rounds() == 20, "it does not shoot at walls", hidden.getHealth());
						hidden.setPos(at(at, 6, 7));
						ArmsTest.later(h, 130, () -> {
							c.check(!hidden.isAlive() && b.rounds() >= 17, "a sniper turret needs two shots", hidden.getHealth() + " " + b.rounds());
							level.destroyBlock(sniper, false);
							c.check(level.getEntitiesOfClass(ItemEntity.class, new AABB(sniper).inflate(3), e -> e.getItem().is(Guns.ITEMS.get("heavy_round"))).stream().mapToInt(e -> e.getItem().getCount()).sum() >= 17, "a broken one drops its rounds", "");
							clear(level, at);
							p.discard();
							c.done(h);
						});
					});
				});
			});
		}, 3200);
	}

	@GameTest(maxTicks = 400)
	public void ropeParachuteAndBox(GameTestHelper h) {
		ArmsTest.awake(h, () -> {
			ArmsTest.Claims c = claims();
			ServerLevel level = h.getLevel();
			BlockPos at = ArmsTest.place(level, h, 3300);
			ServerPlayer p = player(level, at.offset(0, 0, -5), 0, -30);
			for (int x = -2; x <= 2; x++) for (int y = 0; y < 7; y++) level.setBlockAndUpdate(at.offset(x, y, 3), Blocks.STONE.defaultBlockState());
			ItemStack hook = give(p, Arms.GRAPPLING_HOOK, 1);
			hook.use(level, p, InteractionHand.MAIN_HAND);
			ArmsTest.later(h, 15, () -> {
				Vec3 to = p.getAttached(Grapple.PULL);
				c.check(to != null && to.y > at.getY() + 4 && hook.getDamageValue() == 1, "the hook bites into the wall", to);
				if (to != null) {
					// The computer of the player does this; here there is none.
					int n = 0;
					for (; n < 60 && !Grapple.there(p, to); n++) {
						p.setDeltaMovement(Grapple.pull(p, to));
						p.move(MoverType.SELF, p.getDeltaMovement());
					}
					c.check(Grapple.there(p, to) && n < 30, "and pulls its owner there", n + " ticks " + p.position());
				}
				ArmsTest.later(h, 5, () -> {
					c.check(p.getAttached(Grapple.PULL) == null && level.getEntitiesOfClass(Grapple.class, new AABB(at).inflate(20)).isEmpty(), "there it lets go", "");
					// The parachute
					p.getInventory().clearContent();
					p.snapTo(at.getX() + 0.5, at.getY() + 30, at.getZ() - 4.5, 0, 0);
					p.setOnGround(false);
					p.setDeltaMovement(0, -1, 0);
					c.check(!Parachute.ready(p), "no parachute, no luck", "");
					p.getInventory().setItem(20, new ItemStack(Arms.PARACHUTE));
					c.check(Parachute.ready(p), "carrying one is enough", "");
					Parachute.open(p);
					p.fallDistance = 25;
					Parachute.tick(p, false);
					Vec3 v = new Vec3(0, -1.5, 0);
					for (int i = 0; i < 40; i++) v = Parachute.drift(v.add(0, -0.08, 0), 0, 0);
					c.check(Parachute.isOpen(p) && p.fallDistance == 0 && v.y > -0.3 && v.z > 0.3, "it opens, slows the fall and glides", v);
					Parachute.tick(p, true);
					c.check(!Parachute.isOpen(p), "sneaking lets go of it", "");
					// The box
					ItemStack gun = give(p, Guns.ITEMS.get("glock_17"), 1), box = box(new ItemStack(Guns.ITEMS.get("pistol_round"), 30), new ItemStack(Arms.ROCKET, 2));
					p.getInventory().setItem(12, box);
					((Gun) gun.getItem()).reload(p, gun);
					Long ready = gun.get(Guns.READY);
					c.check(ready != null, "a gun finds rounds in an Ammo Box", ready);
					gun.set(Guns.READY, 0L);
					gun.inventoryTick(level, p, EquipmentSlot.MAINHAND);
					c.check(gun.get(Guns.LOADED) == 17 && in(box) == 15, "and loads straight from it", gun.get(Guns.LOADED) + " " + in(box));
					AmmoBox b = (AmmoBox) Arms.AMMO_BOX;
					c.check(AmmoBox.has(p, Arms.ROCKET) && b.takes(new ItemStack(Items.ARROW)) && !b.takes(new ItemStack(Items.DIRT)) && !b.takes(new ItemStack(Arms.BOOK_BAG)), "only what can be shot goes into it", "");
					p.discard();
					c.done(h);
				});
			});
		}, 3300);
	}
}
