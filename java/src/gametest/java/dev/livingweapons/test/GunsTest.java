package dev.livingweapons.test;

import dev.livingweapons.gun.Gun;
import dev.livingweapons.gun.Guns;
import dev.livingweapons.metal.GunsmithMenu;
import dev.livingweapons.metal.GunsmithRecipe;
import dev.livingweapons.metal.Metals;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.core.BlockPos;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.inventory.ClickType;
import net.minecraft.world.inventory.ContainerLevelAccess;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.LeavesBlock;
import net.minecraft.world.phys.AABB;

import java.util.*;

/** Every gun and attachment is made at the gunsmith's, fits, shoots and reloads. */
public class GunsTest {
	private final List<String> wrong = new ArrayList<>();

	private void check(boolean ok, String claim, Object seen) {
		System.out.println((ok ? "[claim ok]   " : "[claim FAIL] ") + claim + "  (" + seen + ")");
		if (!ok) wrong.add(claim);
	}

	private void done(GameTestHelper helper) {
		String all = wrong.toString();
		wrong.clear();
		if (all.equals("[]")) helper.succeed();
		else helper.fail(Component.literal(all));
	}

	private static String id(Item i) {
		return BuiltInRegistries.ITEM.getKey(i).getPath();
	}

	@SuppressWarnings("removal")
	private static ServerPlayer player(GameTestHelper helper) {
		ServerPlayer p = helper.makeMockServerPlayerInLevel();
		p.setGameMode(GameType.SURVIVAL);
		return p;
	}

	private static int count(ServerPlayer p, Item i) {
		int n = 0;
		for (int k = 0; k < p.getInventory().getContainerSize(); k++) if (p.getInventory().getItem(k).is(i)) n += p.getInventory().getItem(k).getCount();
		return n;
	}

	private static GunsmithMenu table(GameTestHelper helper, ServerPlayer p) {
		BlockPos at = helper.absolutePos(new BlockPos(1, 1, 1));
		helper.getLevel().setBlockAndUpdate(at, Metals.GUNSMITH_TABLE.defaultBlockState());
		return new GunsmithMenu(1, p.getInventory(), ContainerLevelAccess.create(helper.getLevel(), at));
	}

	@GameTest
	public void everythingIsMadeAtTheGunsmiths(GameTestHelper helper) {
		ServerPlayer p = player(helper);
		GunsmithMenu menu = table(helper, p);
		Set<String> made = new HashSet<>(), needed = new HashSet<>();
		int recipes = 0;
		for (var holder : helper.getLevel().recipeAccess().getRecipes()) {
			if (!(holder.value() instanceof GunsmithRecipe r)) continue;
			recipes++;
			String want = holder.id().identifier().getPath();
			for (int i = 0; i < r.getIngredients().size(); i++) {
				var in = r.getIngredients().get(i);
				Item one = in.map(x -> x.items().findFirst().orElseThrow().value()).orElse(Items.AIR);
				if (one != Items.AIR && BuiltInRegistries.ITEM.getKey(one).getNamespace().equals("living_seasons")) needed.add(id(one));
				menu.getSlot(1 + i % r.getWidth() + i / r.getWidth() * 3).set(new ItemStack(one));
			}
			menu.slotsChanged(null);
			ItemStack out = menu.getSlot(0).getItem().copy();
			made.add(id(out.getItem()));
			p.getInventory().clearContent();
			menu.clicked(0, 0, ClickType.QUICK_MOVE, p);
			boolean empty = true;
			for (int i = 1; i < 10; i++) empty &= menu.getSlot(i).getItem().isEmpty();
			if (!id(out.getItem()).equals(want) || count(p, out.getItem()) != out.getCount() || !empty) check(false, want + " is made", out + " got " + count(p, out.getItem()));
			for (int i = 1; i < 10; i++) menu.getSlot(i).set(ItemStack.EMPTY);
		}
		check(recipes == 14 + 45 + 4 + 6, "every recipe of the table gives what it should", recipes);
		check(Guns.ALL.size() == 30 && made.containsAll(Guns.ITEMS.keySet()), "30 guns, 11 attachments and 5 kinds of ammo can all be made", Guns.ITEMS.size());
		needed.removeIf(n -> made.contains(n) || n.equals("gas_tank") || Metals.of(n.replace("_ingot", "")) != null);
		// Batteries and plastic come out of the Chemistry Lab.
		needed.removeIf(n -> dev.livingweapons.lab.Chemistry.RECIPES.stream().anyMatch(r -> r.outs().stream().anyMatch(o -> o.what().stream().anyMatch(i -> id(i).equals(n)))));
		check(needed.isEmpty(), "and all they need can be made, too", needed);
		done(helper);
	}

	@GameTest
	public void attachmentsGoOnAndComeOff(GameTestHelper helper) {
		ServerPlayer p = player(helper);
		GunsmithMenu menu = table(helper, p);
		int pairs = 0, bad = 0, refused = 0;
		for (Gun g : Guns.ALL) for (String a : Guns.PLACES.keySet()) {
			p.getInventory().clearContent();
			menu.getSlot(1).set(new ItemStack(g));
			menu.getSlot(5).set(new ItemStack(Guns.ITEMS.get(a)));
			menu.slotsChanged(null);
			ItemStack out = menu.getSlot(0).getItem().copy();
			if (!g.kind.fits().contains(a)) {
				refused++;
				if (!out.isEmpty()) bad++;
			} else {
				pairs++;
				menu.clicked(0, 0, ClickType.QUICK_MOVE, p);
				if (!Guns.on(out, Guns.PLACES.get(a)).equals(a) || count(p, g) != 1 || !menu.getSlot(5).getItem().isEmpty()) bad++;
				// The gun alone: it comes off again.
				p.getInventory().clearContent();
				menu.getSlot(5).set(out);
				menu.slotsChanged(null);
				menu.clicked(0, 0, ClickType.QUICK_MOVE, p);
				if (count(p, g) != 1 || count(p, Guns.ITEMS.get(a)) != 1) bad++;
			}
			for (int i = 1; i < 10; i++) menu.getSlot(i).set(ItemStack.EMPTY);
		}
		check(bad == 0 && pairs == 198, "every attachment goes on every gun it fits and comes off again", pairs + " fit, " + refused + " do not, " + bad + " wrong");
		p.getInventory().clearContent();
		String[] all = {"scope", "suppressor", "drum_magazine", "foregrip"};
		ItemStack ak = new ItemStack(Guns.ITEMS.get("ak_47"));
		menu.getSlot(1).set(ak);
		for (int i = 0; i < 4; i++) menu.getSlot(2 + i).set(new ItemStack(Guns.ITEMS.get(all[i])));
		menu.slotsChanged(null);
		ItemStack full = menu.getSlot(0).getItem().copy();
		check(Gun.shots(full) == 75 && Guns.on(full, "muzzle").equals("suppressor") && Guns.on(full, "under").equals("foregrip"), "four at once, one on each place", Gun.shots(full));
		check(Gun.kick(full, p) < Gun.kick(ak, p), "a foregrip kicks less", Gun.kick(full, p));
		for (int i = 1; i < 10; i++) menu.getSlot(i).set(ItemStack.EMPTY);
		// Swapping gives back the old one and the shots that no longer fit.
		full.set(Guns.LOADED, 75);
		menu.getSlot(1).set(full);
		menu.getSlot(2).set(new ItemStack(Guns.ITEMS.get("extended_magazine")));
		menu.slotsChanged(null);
		menu.clicked(0, 0, ClickType.QUICK_MOVE, p);
		check(count(p, Guns.ITEMS.get("drum_magazine")) == 1 && count(p, Guns.ITEMS.get("rifle_round")) == 30, "swapping a magazine gives back the old one and the shots left over", count(p, Guns.ITEMS.get("rifle_round")));
		menu.getSlot(1).set(new ItemStack(Guns.ITEMS.get("mauser_98k")));
		menu.getSlot(2).set(new ItemStack(Guns.ITEMS.get("bayonet")));
		menu.slotsChanged(null);
		check(menu.getSlot(0).getItem().has(DataComponents.ATTRIBUTE_MODIFIERS), "a bayonet stabs", menu.getSlot(0).getItem());
		for (int i = 1; i < 10; i++) menu.getSlot(i).set(ItemStack.EMPTY);
		done(helper);
	}

	@GameTest(maxTicks = 400)
	public void everyGunShoots(GameTestHelper helper) {
		ServerLevel l = helper.getLevel();
		ServerPlayer p = player(helper);
		p.setNoGravity(true);
		BlockPos at = helper.absolutePos(new BlockPos(1, 40, 1));
		p.teleportTo(at.getX() + 0.5, at.getY(), at.getZ() + 0.5);
		for (Gun g : Guns.ALL) {
			var pig = EntityType.IRON_GOLEM.create(l, net.minecraft.world.entity.EntitySpawnReason.COMMAND);
			pig.setNoAi(true);
			pig.setNoGravity(true);
			pig.snapTo(at.getX() + 0.5, at.getY() - 0.5, at.getZ() + 4.5);
			l.addFreshEntity(pig);
			p.setYRot(0);
			p.setXRot(0);
			p.setYHeadRot(0);
			p.getInventory().clearContent();
			ItemStack s = new ItemStack(g);
			p.setItemInHand(InteractionHand.MAIN_HAND, s);
			Item ammo = Guns.ITEMS.get(g.kind.ammo());
			g.use(l, p, InteractionHand.MAIN_HAND);
			boolean dry = !s.has(Guns.READY);
			for (int n = g.kind.shots() + 5; n > 0; n -= 64) p.getInventory().add(new ItemStack(ammo, Math.min(64, n)));
			g.use(l, p, InteractionHand.MAIN_HAND);
			boolean loading = s.has(Guns.READY) && s.getOrDefault(Guns.LOADED, 0) == 0;
			s.set(Guns.READY, l.getGameTime());
			g.inventoryTick(s, l, p, net.minecraft.world.entity.EquipmentSlot.MAINHAND);
			int in = s.getOrDefault(Guns.LOADED, 0), left = count(p, ammo);
			float was = pig.getHealth();
			int shots;
			if (g.kind.auto()) {
				g.use(l, p, InteractionHand.MAIN_HAND);
				// One second of holding on.
				for (int t = 0; t < 20; t++) g.onUseTick(l, p, s, 72000 - t);
				shots = (int) g.kind.rate();
				p.stopUsingItem();
			} else {
				g.use(l, p, InteractionHand.MAIN_HAND);
				shots = 1;
			}
			float hurt = was - pig.getHealth(), want = Math.min(was, shots * g.kind.damage());
			int used = in - s.getOrDefault(Guns.LOADED, 0);
			check(dry && loading && in == g.kind.shots() && left == 5 && used == shots && Math.abs(hurt - want) <= want * 0.25F + 0.01F, id(g) + " loads " + in + ", shoots " + shots + " in a go and hurts", hurt + " of " + want + ", left " + left + ", used " + used);
			pig.discard();
		}
		done(helper);
	}
}
