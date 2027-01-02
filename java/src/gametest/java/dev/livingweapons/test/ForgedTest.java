package dev.livingweapons.test;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import dev.livingweapons.arms.*;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.core.BlockPos;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.Registries;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.enchantment.Enchantments;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;

import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** The older weapons and armor hit, hold and fly as they should, and nothing about them is missing. */
public class ForgedTest {
	private static JsonObject json(String path) {
		try (var in = Forged.class.getResourceAsStream("/" + path)) {
			return in == null ? null : JsonParser.parseReader(new InputStreamReader(in, StandardCharsets.UTF_8)).getAsJsonObject();
		} catch (java.io.IOException e) {
			return null;
		}
	}

	/** Every "living_seasons:item/x" in there. */
	private static void names(JsonElement e, Set<String> out) {
		if (e instanceof JsonObject o) o.entrySet().forEach(x -> names(x.getValue(), out));
		else if (e instanceof JsonArray a) a.forEach(x -> names(x, out));
		else if (e.isJsonPrimitive() && e.getAsString().matches("living_seasons:(item|block)/\\w+")) out.add(e.getAsString().substring(15));
	}

	@GameTest
	public void nothingIsMissing(GameTestHelper h) {
		ArmsTest.Claims c = new ArmsTest.Claims();
		String as = "assets/living_seasons/";
		JsonObject lang = json(as + "lang/en_us.json");
		List<String> no = new ArrayList<>();
		for (String n : Forged.ITEMS.keySet()) {
			if (!lang.has("item.living_seasons." + n) && !lang.has("block.living_seasons." + n)) no.add("name of " + n);
			if (!lang.has("living_seasons.tip." + n)) no.add("tip of " + n);
			JsonObject item = json(as + "items/" + n + ".json");
			if (item == null) {
				no.add("item " + n);
				continue;
			}
			Set<String> models = new HashSet<>(), done = new HashSet<>();
			names(item, models);
			if (models.isEmpty()) no.add("model of " + n);
			for (Deque<String> left = new ArrayDeque<>(models); !left.isEmpty(); ) {
				String m = left.pop();
				if (!done.add(m)) continue;
				JsonObject model = json(as + "models/" + m + ".json");
				if (model == null) {
					no.add(m);
					continue;
				}
				if (model.has("parent") && model.get("parent").getAsString().startsWith("living_seasons:")) left.push(model.get("parent").getAsString().substring(15));
				Set<String> pictures = new HashSet<>();
				if (model.has("textures")) names(model.get("textures"), pictures);
				for (String t : pictures) if (Forged.class.getResource("/" + as + "textures/" + t + ".png") == null) no.add("picture " + t);
			}
			var worn = new ItemStack(Forged.of(n)).get(DataComponents.EQUIPPABLE);
			if (worn != null && worn.slot() != EquipmentSlot.OFFHAND) {
				String s = worn.assetId().orElseThrow().identifier().getPath();
				if (json(as + "equipment/" + s + ".json") == null) no.add("equipment " + s);
				for (String k : List.of("humanoid", "humanoid_leggings")) if (Forged.class.getResource("/" + as + "textures/entity/equipment/" + k + "/" + s + ".png") == null) no.add(k + " " + s);
			}
		}
		c.check(no.isEmpty() && Forged.ITEMS.size() == 115, "all 115 have a name, a tip, a model and pictures", Forged.ITEMS.size() + " " + no);
		c.done(h);
	}

	@GameTest
	public void hitAndHold(GameTestHelper h) {
		ArmsTest.Claims c = new ArmsTest.Claims();
		ServerLevel level = h.getLevel();
		BlockPos at = h.absolutePos(new BlockPos(1, 2, 1));
		ServerPlayer p = ArmsTest.player(level, at, 0, 0);
		// name, damage, hits a second, uses, repaired with
		Object[][] all = {{"flint_knife", 3, 2.2, 80, "minecraft:flint"}, {"stone_knife", 3, 2, 50, "minecraft:cobblestone"}, {"copper_knife", 3.5, 2.2, 220, "minecraft:copper_ingot"}, {"steel_knife", 5, 2.2, 1100, "living_seasons:steel_ingot"},
			{"bronze_sword", 5.5, 1.6, 230, "living_seasons:bronze_ingot"}, {"bismuth_bronze_blade", 6.5, 1.6, 480, "living_seasons:bismuth_bronze_ingot"}, {"black_bronze_blade", 6.8, 1.6, 560, "living_seasons:black_bronze_ingot"}, {"steel_blade", 7, 1.6, 1100, "living_seasons:steel_ingot"},
			{"flint_axe", 6, 0.8, 80, "minecraft:flint"}, {"bronze_axe", 9, 0.9, 230, "living_seasons:bronze_ingot"}, {"steel_axe", 9, 1, 1100, "living_seasons:steel_ingot"}, {"iron_hammer", 8, 0.8, 250, "minecraft:iron_ingot"}, {"steel_hammer", 9, 0.8, 1100, "living_seasons:steel_ingot"},
			{"flint_spear", 4.5, 1.2, 70, "minecraft:flint"}, {"wooden_club", 4, 1.4, 59, "minecraft:oak_planks"}, {"fang_dagger", 5, 2.4, 160, "minecraft:bone"}, {"tusk_club", 9, 0.9, 240, "minecraft:bone_block"}};
		var enchantments = level.registryAccess().lookupOrThrow(Registries.ENCHANTMENT);
		for (Object[] o : all) {
			ItemStack s = ArmsTest.give(p, Forged.of((String) o[0]), 1);
			double[] is = {1, 4};
			s.forEachModifier(EquipmentSlot.MAINHAND, (a, m) -> {
				if (a.is(Attributes.ATTACK_DAMAGE)) is[0] += m.amount();
				if (a.is(Attributes.ATTACK_SPEED)) is[1] += m.amount();
			});
			Item fix = net.minecraft.core.registries.BuiltInRegistries.ITEM.getValue(net.minecraft.resources.Identifier.parse((String) o[4]));
			c.check(Math.abs(is[0] - ((Number) o[1]).doubleValue()) < 0.01 && Math.abs(is[1] - ((Number) o[2]).doubleValue()) < 0.01 && s.getMaxDamage() == (int) o[3] && s.isValidRepairItem(new ItemStack(fix)), o[0] + " is what it should be", is[0] + " " + is[1] + " " + s.getMaxDamage());
		}
		List<String> no = new ArrayList<>();
		for (var e : Forged.ITEMS.entrySet()) {
			ItemStack s = new ItemStack(e.getValue());
			if (!s.isDamageableItem()) continue;
			boolean bow = e.getKey().endsWith("bow"), worn = s.has(DataComponents.EQUIPPABLE) && s.get(DataComponents.EQUIPPABLE).slot() != EquipmentSlot.OFFHAND;
			if (!enchantments.getOrThrow(Enchantments.UNBREAKING).value().canEnchant(s)) no.add(e.getKey() + " unbreaking");
			if (bow && !enchantments.getOrThrow(Enchantments.POWER).value().canEnchant(s)) no.add(e.getKey() + " power");
			if (worn && !enchantments.getOrThrow(Enchantments.PROTECTION).value().canEnchant(s)) no.add(e.getKey() + " protection");
			if (s.has(DataComponents.WEAPON) && !enchantments.getOrThrow(Enchantments.SHARPNESS).value().canEnchant(s)) no.add(e.getKey() + " sharpness");
		}
		c.check(no.isEmpty(), "all take their enchantments", no);
		// armor: the sum of all four, and how long the breastplate lasts
		Object[][] suits = {{"wicker", 6, 64}, {"bronze", 13, 272}, {"bismuth_bronze", 13, 288}, {"black_bronze", 14, 320}, {"steel", 19, 448}, {"copper_chain", 8, 176}, {"iron_chain", 9, 192}, {"steel_chain", 12, 416}, {"copper_scale", 12, 256}, {"iron_scale", 15, 272}, {"steel_scale", 19, 576}, {"knight", 18, 352}};
		for (Object[] o : suits) {
			double[] sum = {0, 0};
			for (EquipmentSlot slot : List.of(EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET)) {
				ItemStack s = new ItemStack(Forged.of(o[0] + "_" + Map.of(EquipmentSlot.HEAD, "helmet", EquipmentSlot.CHEST, "chestplate", EquipmentSlot.LEGS, "leggings", EquipmentSlot.FEET, "boots").get(slot)));
				s.forEachModifier(slot, (a, m) -> sum[a.is(Attributes.ARMOR) ? 0 : 1] += m.amount());
				p.setItemSlot(slot, s);
			}
			int lasts = p.getItemBySlot(EquipmentSlot.CHEST).getMaxDamage();
			c.check(sum[0] == (int) o[1] && lasts == (int) o[2] && (sum[1] > 0) == o[0].equals("knight"), o[0] + " armor", sum[0] + " " + lasts + " " + sum[1]);
		}
		for (Item s : List.of(Forged.WOODEN_SHIELD, Forged.BANDED_SHIELD)) c.check(new ItemStack(s).get(DataComponents.BLOCKS_ATTACKS).equals(new ItemStack(Items.SHIELD).get(DataComponents.BLOCKS_ATTACKS)), s + " stops what a shield stops", "");
		// An axe cuts wood, and strips it.
		c.check(new ItemStack(Forged.of("steel_axe")).getDestroySpeed(Blocks.OAK_LOG.defaultBlockState()) == 7.5F, "a steel axe cuts wood", "");
		p.discard();
		c.done(h);
	}

	private static Hurled one(ServerLevel level, BlockPos at) {
		var all = level.getEntitiesOfClass(Hurled.class, new AABB(at).inflate(20));
		return all.size() == 1 ? all.getFirst() : null;
	}

	private static void hold(ServerLevel level, ServerPlayer p, int ticks) {
		ItemStack s = p.getMainHandItem();
		s.use(level, p, InteractionHand.MAIN_HAND);
		if (p.isUsingItem()) s.releaseUsing(level, p, s.getUseDuration(p) - ticks);
		p.stopUsingItem();
	}

	@GameTest(maxTicks = 300)
	public void flying(GameTestHelper h) {
		ArmsTest.awake(h, () -> flyingNow(h), 3700);
	}

	private void flyingNow(GameTestHelper h) {
		ArmsTest.Claims c = new ArmsTest.Claims();
		ServerLevel level = h.getLevel();
		BlockPos at = ArmsTest.place(level, h, 3700);
		ServerPlayer p = ArmsTest.player(level, at.offset(0, 0, -6), 0, 0);
		Map<String, Float> spears = Map.of("flint_spear", 4.5F, "bismuth_bronze_spear", 6.5F, "black_bronze_spear", 6.8F);
		for (String n : spears.keySet()) {
			LivingEntity golem = ArmsTest.mob(level, EntityType.IRON_GOLEM, at.getBottomCenter());
			ArmsTest.give(p, Forged.of(n), 1);
			hold(level, p, 5);
			c.check(one(level, at) == null && !p.getMainHandItem().isEmpty(), n + " stays when let go at once", "");
			hold(level, p, 15);
			Hurled s = one(level, at);
			c.check(s != null && p.getMainHandItem().isEmpty(), n + " flies", s);
			if (s != null) {
				for (int i = 0; i < 80 && !s.stuck(); i++) s.tick();
				c.check(Math.abs(golem.getMaxHealth() - golem.getHealth() - spears.get(n)) < 0.01 && s.stuck(), n + " hurts and lies there", golem.getMaxHealth() - golem.getHealth());
				for (int i = 0; i < 10; i++) s.tick();
				s.playerTouch(p);
				ItemStack back = p.getInventory().getNonEquipmentItems().stream().filter(x -> x.is(Forged.of(n))).findFirst().orElse(ItemStack.EMPTY);
				c.check(s.isRemoved() && back.getDamageValue() == 2, n + " comes back a little worn", back.getDamageValue());
				s.discard();
			}
			golem.discard();
			p.getInventory().clearContent();
		}
		// the sling
		ArmsTest.give(p, Forged.SLING, 1);
		hold(level, p, 25);
		c.check(one(level, at) == null, "no stone, no throw", "");
		p.getInventory().add(new ItemStack(Forged.LOOSE_STONE, 3));
		LivingEntity golem = ArmsTest.mob(level, EntityType.IRON_GOLEM, at.getBottomCenter());
		hold(level, p, 40);
		Hurled stone = one(level, at);
		if (stone != null) for (int i = 0; i < 80 && !stone.stuck(); i++) stone.tick();
		c.check(stone != null && golem.getMaxHealth() - golem.getHealth() == 4.5F && p.getInventory().countItem(Forged.LOOSE_STONE) == 2 && p.getMainHandItem().getDamageValue() == 1, "a sling throws one stone for 4.5", golem.getMaxHealth() - golem.getHealth());
		if (stone != null) stone.discard();
		golem.discard();
		// bows, and every arrow out of them
		double[] speed = new double[3];
		Item[] bows = {Items.BOW, Forged.of("longbow"), Forged.of("recurve_bow")};
		for (int i = 0; i < 3; i++) {
			p.getInventory().clearContent();
			ArmsTest.give(p, bows[i], 1);
			p.getInventory().add(new ItemStack(Items.ARROW, 2));
			hold(level, p, 30);
			var shot = level.getEntitiesOfClass(AbstractArrow.class, new AABB(at).inflate(20));
			if (shot.size() == 1) speed[i] = shot.getFirst().getDeltaMovement().length();
			shot.forEach(net.minecraft.world.entity.Entity::discard);
		}
		c.check(Math.abs(speed[1] / speed[0] - 1.2) < 0.05 && Math.abs(speed[2] / speed[0] - 1.4) < 0.05, "a longbow shoots a fifth faster and a recurve bow two fifths", Arrays.toString(speed));
		Map<String, Float> hurt = new LinkedHashMap<>();
		for (String n : List.of("", "copper_", "bronze_", "bismuth_bronze_", "black_bronze_", "iron_", "steel_")) {
			p.getInventory().clearContent();
			Item a = n.isEmpty() ? Items.ARROW : Forged.of(n + "arrow");
			ArmsTest.give(p, Items.BOW, 1);
			p.getInventory().add(new ItemStack(a, 2));
			LivingEntity g = ArmsTest.mob(level, EntityType.IRON_GOLEM, at.getBottomCenter());
			// Half drawn, or chance makes it hit harder now and then.
			hold(level, p, 14);
			var shot = level.getEntitiesOfClass(AbstractArrow.class, new AABB(at).inflate(20));
			for (var e : shot) {
				c.check(e.getPickupItemStackOrigin().is(a), n + "arrow can be picked up again", e.getPickupItemStackOrigin());
				for (int i = 0; i < 60 && !e.isRemoved(); i++) e.tick();
				e.discard();
			}
			c.check(p.getInventory().countItem(a) == 1, n + "arrow is used", shot.size());
			hurt.put(n + "arrow", g.getMaxHealth() - g.getHealth());
			g.discard();
		}
		c.check(hurt.get("arrow") > 0 && hurt.entrySet().stream().allMatch(e -> e.getValue() >= hurt.get("arrow")) && hurt.get("steel_arrow") > hurt.get("arrow"), "metal arrows hit harder", hurt);
		p.getInventory().clearContent();
		c.check(((AmmoBox) Arms.AMMO_BOX).takes(new ItemStack(Forged.of("steel_arrow"))) && ((AmmoBox) Arms.AMMO_BOX).takes(new ItemStack(Forged.LOOSE_STONE)), "an ammo box takes both", "");
		p.discard();
		c.done(h);
	}

	@GameTest(maxTicks = 400)
	public void catapultAndDrone(GameTestHelper h) {
		ArmsTest.awake(h, () -> catapultNow(h), 3900);
	}

	private void catapultNow(GameTestHelper h) {
		ArmsTest.Claims c = new ArmsTest.Claims();
		ServerLevel level = h.getLevel();
		BlockPos at = ArmsTest.place(level, h, 3900), foot = at.offset(0, 0, -7);
		BlockState s = Forged.CATAPULT.defaultBlockState().setValue(Catapult.FACING, net.minecraft.core.Direction.SOUTH);
		ServerPlayer p = ArmsTest.player(level, foot.offset(0, 0, -2), 0, 0);
		Map<Item, Double> far = new LinkedHashMap<>();
		for (Item what : List.of(Items.COBBLESTONE, Items.TNT, Items.FIRE_CHARGE)) {
			level.setBlockAndUpdate(foot, s);
			Catapult.Stone stone = Catapult.shoot(level, foot, s, p, new ItemStack(what), 0, 0);
			c.check(!level.getBlockState(foot).getValue(Catapult.READY), what + " leaves it unwound", "");
			c.check(stone.getDeltaMovement().z > 1 && Math.abs(stone.getDeltaMovement().length() - 1.8) < 0.01, what + " flies ahead", stone.getDeltaMovement());
			// Onto the floor in front, by hand.
			stone.setPos(at.getX() + 0.5, at.getY() + 3, at.getZ() + 0.5);
			stone.setDeltaMovement(0, -1, 0);
			ArmsTest.fly(level, stone, 50);
			far.put(what, (double) ArmsTest.holes(level, at));
			for (BlockPos q : BlockPos.betweenClosed(at.offset(-9, -3, -9), at.offset(9, -1, 9))) level.setBlockAndUpdate(q, Blocks.STONE.defaultBlockState());
		}
		c.check(far.get(Items.TNT) > far.get(Items.COBBLESTONE) && far.get(Items.COBBLESTONE) > 0, "TNT digs more than a stone", far);
		c.check(!Catapult.throwsIt(new ItemStack(Items.DIRT)), "it throws no dirt", "");
		level.setBlockAndUpdate(foot, s);
		ArmsTest.give(p, Items.COBBLESTONE, 2);
		var hit = new net.minecraft.world.phys.BlockHitResult(foot.getCenter(), net.minecraft.core.Direction.UP, foot, false);
		level.getBlockState(foot).useItemOn(p.getMainHandItem(), level, p, InteractionHand.MAIN_HAND, hit);
		level.getBlockState(foot).useItemOn(p.getMainHandItem(), level, p, InteractionHand.MAIN_HAND, hit);
		var out = level.getEntitiesOfClass(Catapult.Stone.class, new AABB(foot).inflate(20));
		c.check(p.getMainHandItem().getCount() == 1 && out.size() == 1, "one click throws one, the next has to wait", p.getMainHandItem().getCount() + " " + out.size());
		out.forEach(net.minecraft.world.entity.Entity::discard);
		// the drone: above the clouds, where nobody else is
		LivingEntity near = ArmsTest.mob(level, EntityType.HUSK, at.offset(0, 0, 4).getBottomCenter()), cow = ArmsTest.mob(level, EntityType.COW, at.offset(3, 0, 4).getBottomCenter());
		ArmsTest.give(p, Forged.SCOUT_DRONE, 1);
		p.getMainHandItem().use(level, p, InteractionHand.MAIN_HAND);
		var up = level.getEntitiesOfClass(ScoutDrone.Flying.class, new AABB(foot).inflate(20));
		c.check(up.size() == 1 && near.hasEffect(MobEffects.GLOWING) && !cow.hasEffect(MobEffects.GLOWING) && p.getCooldowns().isOnCooldown(p.getMainHandItem()) && p.getMainHandItem().getDamageValue() == 1, "a drone marks the enemy and not the cow", up.size());
		if (!up.isEmpty()) {
			double y = up.getFirst().getY();
			for (int i = 0; i < 60; i++) {
				up.getFirst().tickCount++;
				up.getFirst().tick();
			}
			c.check(up.getFirst().getY() > y + 8, "it goes up", up.getFirst().getY() - y);
			c.check(ArmsTest.fly(level, up.getFirst(), 300) < 250 && up.getFirst().isRemoved(), "and is gone after a while", "");
		}
		c.check(ScoutDrone.way(0, -5).equals("n") && ScoutDrone.way(5, 5).equals("se") && ScoutDrone.way(-5, 0).equals("w"), "it knows its way", "");
		near.discard();
		cow.discard();
		ArmsTest.later(h, 60, () -> {
			c.check(level.getBlockState(foot).getValue(Catapult.READY), "the catapult is wound up again after a while", level.getBlockState(foot));
			level.setBlockAndUpdate(foot, Blocks.AIR.defaultBlockState());
			p.discard();
			c.done(h);
		});
	}
}
