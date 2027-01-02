package dev.livingweapons.arms;

import dev.livingweapons.LivingWeapons;
import dev.livingweapons.metal.Metals;
import net.fabricmc.fabric.api.itemgroup.v1.FabricItemGroup;
import net.minecraft.core.Direction;
import net.minecraft.core.Holder;
import net.minecraft.core.Position;
import net.minecraft.core.Registry;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.tags.BlockTags;
import net.minecraft.tags.ItemTags;
import net.minecraft.tags.TagKey;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.entity.projectile.arrow.Arrow;
import net.minecraft.world.item.ArrowItem;
import net.minecraft.world.item.AxeItem;
import net.minecraft.world.item.BowItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.ShieldItem;
import net.minecraft.world.item.ToolMaterial;
import net.minecraft.world.item.equipment.ArmorMaterial;
import net.minecraft.world.item.equipment.ArmorType;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DispenserBlock;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import org.jspecify.annotations.Nullable;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

/** The older weapons, from flint to steel: blades, axes, hammers, spears, bows, a sling, shields, a catapult, and armor. Their recipes and names come from tools/extras/forged.py. */
public final class Forged {
	/** By name, in the order of the creative tab. */
	public static final Map<String, Item> ITEMS = new LinkedHashMap<>();

	/** What a metal lasts, how fast it cuts, how much harder it hits, how well it takes enchanting, and how much better its chain and scales are. */
	private record Metal(String name, int uses, float speed, float bonus, int magic, TagKey<Block> tier, int better) {
	}

	private static final Metal FLINT = new Metal("flint", 80, 3, 0, 5, BlockTags.INCORRECT_FOR_STONE_TOOL, 0), SHARD = new Metal("flint", 70, 2.5F, 0.5F, 5, BlockTags.INCORRECT_FOR_STONE_TOOL, 0), STONE = new Metal("stone", 50, 2.2F, 0, 5, BlockTags.INCORRECT_FOR_STONE_TOOL, 0),
		CAST = new Metal("bronze", 230, 5.5F, 1.5F, 14, BlockTags.INCORRECT_FOR_IRON_TOOL, 0), TOOTH = new Metal("tooth", 160, 3, 1, 5, BlockTags.INCORRECT_FOR_WOODEN_TOOL, 0), IVORY = new Metal("ivory", 240, 3, 1, 5, BlockTags.INCORRECT_FOR_WOODEN_TOOL, 0), WOOD = new Metal("wood", 59, 2, 0, 15, BlockTags.INCORRECT_FOR_WOODEN_TOOL, 0);
	private static final List<Metal> METALS = List.of(new Metal("copper", 220, 5, 1.5F, 10, BlockTags.INCORRECT_FOR_STONE_TOOL, 0), new Metal("bronze", 420, 6.5F, 2.5F, 13, BlockTags.INCORRECT_FOR_IRON_TOOL, 1), new Metal("bismuth_bronze", 480, 6.7F, 2.5F, 13, BlockTags.INCORRECT_FOR_IRON_TOOL, 1),
		new Metal("black_bronze", 560, 7, 2.8F, 16, BlockTags.INCORRECT_FOR_IRON_TOOL, 1), new Metal("iron", 250, 6, 2, 14, BlockTags.INCORRECT_FOR_IRON_TOOL, 1), new Metal("steel", 1100, 7.5F, 3, 12, BlockTags.INCORRECT_FOR_DIAMOND_TOOL, 2));
	private static final List<Metal> STRONG = List.of(METALS.get(2), METALS.get(3), METALS.get(5));

	public static final EntityType<Hurled> HURLED = Arms.entity("hurled", Hurled::new, 0.5F, 0.5F, 6, 20);
	public static final EntityType<Catapult.Stone> CATAPULT_STONE = Arms.entity("catapult_stone", Catapult.Stone::new, 0.6F, 0.6F, 10, 2);
	public static final EntityType<ScoutDrone.Flying> FLYING_DRONE = Registry.register(BuiltInRegistries.ENTITY_TYPE, LivingWeapons.id("flying_drone"),
		EntityType.Builder.<ScoutDrone.Flying>of(ScoutDrone.Flying::new, MobCategory.MISC).noLootTable().noSave().sized(0.6F, 0.3F).clientTrackingRange(8).updateInterval(1).build(ResourceKey.create(Registries.ENTITY_TYPE, LivingWeapons.id("flying_drone"))));

	static {
		sword("flint_knife", FLINT, 2, -1.8F);
		sword("stone_knife", STONE, 2, -2);
		for (Metal m : METALS) sword(m.name + "_knife", m, 1, -1.8F);
		sword("bronze_sword", CAST, 3, -2.4F);
		for (Metal m : STRONG) sword(m.name + "_blade", m, 3, -2.4F);
		axe("flint_axe", FLINT, 5, -3.2F);
		axe("bronze_axe", CAST, 6.5F, -3.1F);
		for (Metal m : STRONG) axe(m.name + "_axe", m, m.name.equals("steel") ? 5 : 6, m.name.equals("steel") ? -3 : -3.1F);
		for (Metal m : METALS) sword(m.name + "_hammer", m, 5, -3.2F);
		spear("flint_spear", SHARD);
		spear("bismuth_bronze_spear", METALS.get(2));
		spear("black_bronze_spear", METALS.get(3));
		sword("wooden_club", WOOD, 3, -2.6F);
		sword("fang_dagger", TOOTH, 3, -1.6F);
		sword("tusk_club", IVORY, 7, -3.1F);
		item("longbow", p -> new StrongBow(1.2F, p), new Item.Properties().durability(520).enchantable(1).repairable(Items.STICK));
		item("recurve_bow", p -> new StrongBow(1.4F, p), new Item.Properties().durability(800).enchantable(1).repairable(Items.BONE));
		for (Metal m : METALS) DispenserBlock.registerProjectileBehavior(item(m.name + "_arrow", p -> new MetalArrow(2.2 + m.bonus * 0.35, p), new Item.Properties()));
	}

	public static final Item SLING = item("sling", Sling::new, new Item.Properties().durability(160).repairable(Items.LEATHER));
	public static final Item LOOSE_STONE = item("loose_stone", Item::new, new Item.Properties());
	public static final Item WOODEN_SHIELD = item("wooden_shield", ShieldItem::new, shield(130).repairable(ItemTags.PLANKS)), BANDED_SHIELD = item("banded_shield", ShieldItem::new, shield(480).repairable(Items.IRON_INGOT));
	public static final Block CATAPULT = Blocks.register(ResourceKey.create(Registries.BLOCK, LivingWeapons.id("catapult")), Catapult::new, BlockBehaviour.Properties.of().mapColor(MapColor.WOOD).strength(2.5F, 6).sound(SoundType.WOOD).noOcclusion().ignitedByLava());
	public static final Item SCOUT_DRONE;

	static {
		ITEMS.put("catapult", Items.registerBlock(CATAPULT));
		SCOUT_DRONE = item("scout_drone", ScoutDrone::new, new Item.Properties().durability(60).repairable(BuiltInRegistries.ITEM.getValue(LivingWeapons.id("plastic"))));
		armor("wicker", 4, 5, SoundEvents.ARMOR_EQUIP_LEATHER, 0, 0, 1, 2, 2, 1);
		armor("bronze", 17, 9, SoundEvents.ARMOR_EQUIP_IRON, 0, 0, 2, 5, 4, 2);
		armor("bismuth_bronze", 18, 9, SoundEvents.ARMOR_EQUIP_IRON, 0, 0, 2, 5, 4, 2);
		armor("black_bronze", 20, 9, SoundEvents.ARMOR_EQUIP_IRON, 0, 0, 2, 6, 4, 2);
		armor("steel", 28, 9, SoundEvents.ARMOR_EQUIP_IRON, 0, 0, 3, 7, 6, 3);
		for (Metal m : METALS) {
			int k = m.better;
			armor(m.name + "_chain", 8 + m.uses / 60, 9, SoundEvents.ARMOR_EQUIP_CHAIN, 0, 0, 1 + k / 2, 3 + k, 3 + k / 2, 1);
			armor(m.name + "_scale", 12 + m.uses / 45, 9, SoundEvents.ARMOR_EQUIP_CHAIN, 0, 0, 2 + k / 2, 5 + k, 4 + k, 1 + k);
		}
		armor("knight", 22, 10, SoundEvents.ARMOR_EQUIP_IRON, 0.5F, 0.05F, 3, 7, 5, 3);
	}

	private Forged() {
	}

	public static Item of(String name) {
		return ITEMS.get(name);
	}

	private static Item item(String name, Function<Item.Properties, Item> factory, Item.Properties props) {
		Item i = Items.registerItem(ResourceKey.create(Registries.ITEM, LivingWeapons.id(name)), factory, props);
		ITEMS.put(name, i);
		return i;
	}

	private static TagKey<Item> repairs(String name) {
		return TagKey.create(Registries.ITEM, LivingWeapons.id("repairs/forged/" + name));
	}

	private static ToolMaterial material(String name, Metal m) {
		return new ToolMaterial(m.tier, m.uses, m.speed, m.bonus, m.magic, repairs(name));
	}

	private static void sword(String name, Metal m, float damage, float speed) {
		item(name, Item::new, new Item.Properties().sword(material(name, m), damage, speed));
	}

	private static void axe(String name, Metal m, float damage, float speed) {
		item(name, p -> new AxeItem(material(name, m), damage, speed, p), new Item.Properties());
	}

	private static void spear(String name, Metal m) {
		item(name, p -> new Hurled.Spear(4 + m.bonus, p), new Item.Properties().sword(material(name, m), 3, -2.8F));
	}

	/** Stops blows like the game's own. */
	private static Item.Properties shield(int lasts) {
		return new Item.Properties().durability(lasts).component(DataComponents.BLOCKS_ATTACKS, Items.SHIELD.components().get(DataComponents.BLOCKS_ATTACKS)).equippableUnswappable(EquipmentSlot.OFFHAND);
	}

	private static void armor(String name, int lasts, int magic, Holder<SoundEvent> sound, float tough, float firm, int head, int chest, int legs, int feet) {
		ArmorMaterial m = new ArmorMaterial(lasts, Map.of(ArmorType.HELMET, head, ArmorType.CHESTPLATE, chest, ArmorType.LEGGINGS, legs, ArmorType.BOOTS, feet), magic, sound, tough, firm, repairs(name), Gear.asset(name));
		for (ArmorType t : List.of(ArmorType.HELMET, ArmorType.CHESTPLATE, ArmorType.LEGGINGS, ArmorType.BOOTS)) item(name + "_" + t.getName(), Item::new, new Item.Properties().humanoidArmor(m, t));
	}

	/** Hits harder than one of flint. */
	static class MetalArrow extends ArrowItem {
		private final double damage;

		MetalArrow(double damage, Properties props) {
			super(props);
			this.damage = damage;
		}

		@Override
		public AbstractArrow createArrow(Level level, ItemStack ammo, LivingEntity who, @Nullable ItemStack weapon) {
			Arrow a = new Arrow(level, who, ammo.copyWithCount(1), weapon);
			a.setBaseDamage(damage);
			return a;
		}

		@Override
		public Projectile asProjectile(Level level, Position at, ItemStack s, Direction way) {
			Arrow a = new Arrow(level, at.x(), at.y(), at.z(), s.copyWithCount(1), null);
			a.setBaseDamage(damage);
			a.pickup = AbstractArrow.Pickup.ALLOWED;
			return a;
		}
	}

	/** Harder to draw than a bow, so the arrow leaves it faster. */
	static class StrongBow extends BowItem {
		private final float pull;

		StrongBow(float pull, Properties props) {
			super(props);
			this.pull = pull;
		}

		@Override
		protected void shootProjectile(LivingEntity who, Projectile arrow, int i, float power, float stray, float angle, @Nullable LivingEntity at) {
			super.shootProjectile(who, arrow, i, power * pull, stray * 0.8F, angle, at);
		}
	}

	static void init() {
		if (Metals.of("black_bronze") == null) throw new IllegalStateException("forged");
		Registry.register(BuiltInRegistries.CREATIVE_MODE_TAB, LivingWeapons.id("forged"), FabricItemGroup.builder().title(Component.translatable("itemGroup.living_seasons.forged"))
			.icon(() -> new ItemStack(of("black_bronze_blade"))).displayItems((params, out) -> ITEMS.values().forEach(out::accept)).build());
	}
}
