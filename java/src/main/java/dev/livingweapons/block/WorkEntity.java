package dev.livingweapons.block;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.ToIntFunction;
import net.minecraft.core.BlockPos;
import net.minecraft.core.NonNullList;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.ItemTags;
import net.minecraft.world.CompoundContainer;
import net.minecraft.world.Container;
import net.minecraft.world.ContainerHelper;
import net.minecraft.world.entity.ContainerUser;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.ChestMenu;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.crafting.RecipeType;
import net.minecraft.world.item.crafting.SingleRecipeInput;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.ChestLidController;
import net.minecraft.world.level.block.entity.ContainerOpenersCounter;
import net.minecraft.world.level.block.entity.RandomizableContainerBlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;

/** The 27 slots inside a machine, and the work it does with them while nobody has it open. */
public abstract class WorkEntity extends RandomizableContainerBlockEntity {
	private NonNullList<ItemStack> items = NonNullList.withSize(27, ItemStack.EMPTY);
	private final ContainerOpenersCounter openers = new ContainerOpenersCounter() {
		@Override
		protected void onOpen(Level level, BlockPos pos, BlockState s) {
			door(s, true, SoundEvents.BARREL_OPEN);
		}

		@Override
		protected void onClose(Level level, BlockPos pos, BlockState s) {
			door(s, false, SoundEvents.BARREL_CLOSE);
		}

		@Override
		protected void openerCountChanged(Level level, BlockPos pos, BlockState s, int was, int is) {
			level.blockEvent(pos, s.getBlock(), 1, is);
		}

		@Override
		public boolean isOwnContainer(Player p) {
			return p.containerMenu instanceof ChestMenu m
				&& (m.getContainer() == WorkEntity.this || m.getContainer() instanceof CompoundContainer both && both.contains(WorkEntity.this));
		}
	};

	protected WorkEntity(net.minecraft.world.level.block.entity.BlockEntityType<?> type, BlockPos pos, BlockState s) {
		super(type, pos, s);
	}

	/** Shuts the block once nobody has it open. */
	private void shut() {
		BlockState s = getBlockState();
		if (remove || openers.getOpenerCount() > 0 || !(s.getBlock() instanceof WorkBlock b) || !s.getValue(WorkBlock.OPEN)) return;
		b.setOpen(level, worldPosition, s, false);
	}

	private void door(BlockState s, boolean open, SoundEvent sound) {
		if (open && s.getBlock() instanceof WorkBlock b) b.setOpen(level, worldPosition, s, true);
		if (!open) shut();
		level.playSound(null, worldPosition, sound, SoundSource.BLOCKS, 0.35F, level.getRandom().nextFloat() * 0.1F + 1.3F);
	}

	@Override
	protected void saveAdditional(ValueOutput out) {
		super.saveAdditional(out);
		if (!trySaveLootTable(out)) ContainerHelper.saveAllItems(out, items);
		out.putInt("heat", heat);
	}

	@Override
	protected void loadAdditional(ValueInput in) {
		super.loadAdditional(in);
		items = NonNullList.withSize(getContainerSize(), ItemStack.EMPTY);
		if (!tryLoadLootTable(in)) ContainerHelper.loadAllItems(in, items);
		heat = in.getIntOr("heat", 0);
	}

	@Override
	public int getContainerSize() {
		return 27;
	}

	@Override
	protected NonNullList<ItemStack> getItems() {
		return items;
	}

	@Override
	protected void setItems(NonNullList<ItemStack> all) {
		items = all;
	}

	@Override
	protected Component getDefaultName() {
		return getBlockState().getBlock().getName();
	}

	@Override
	protected AbstractContainerMenu createMenu(int id, Inventory inventory) {
		return ChestMenu.threeRows(id, inventory, this);
	}

	@Override
	public void startOpen(ContainerUser u) {
		if (!remove && !u.getLivingEntity().isSpectator()) openers.incrementOpeners(u.getLivingEntity(), level, worldPosition, getBlockState(), u.getContainerInteractionRange());
	}

	@Override
	public void stopOpen(ContainerUser u) {
		if (!remove && !u.getLivingEntity().isSpectator()) openers.decrementOpeners(u.getLivingEntity(), level, worldPosition, getBlockState());
	}

	void recheckOpen() {
		if (!remove) openers.recheckOpeners(level, worldPosition, getBlockState());
		shut();
	}

	/** Ticks between two looks. */
	private static final int LOOK = 20;
	/** How many things the fire still lasts for, and how far this one is. */
	protected int heat;
	private int done;

	/** What comes out, and how much of which slot goes into it. */
	public record Job(ItemStack out, int[] take) {
	}

	/** How many things one piece of this keeps it going for. */
	protected abstract int burns(ItemStack s);

	public static void tick(Level level, BlockPos pos, BlockState s, WorkEntity stove) {
		if ((level.getGameTime() + pos.asLong()) % LOOK == 0) stove.look((ServerLevel) level, pos, s);
	}

	public void look(ServerLevel level, BlockPos pos, BlockState s) {
		if (s.getValue(WorkBlock.OPEN)) return;
		Job job = job(level);
		boolean on = job != null && fire(job);
		if (s.getValue(WorkBlock.LIT) != glows(on)) level.setBlock(pos, s.setValue(WorkBlock.LIT, glows(on)), Block.UPDATE_ALL);
		if (!on) {
			done = 0;
			return;
		}
		if (++done < looks()) {
			setChanged();
			return;
		}
		done = 0;
		for (int i = 0; i < job.take.length; i++) if (job.take[i] > 0) getItems().get(i).shrink(job.take[i]);
		put(job.out);
		finish(level, job);
		setChanged();
		level.playSound(null, pos, SoundEvents.FIRE_EXTINGUISH, SoundSource.BLOCKS, 0.2F, 1.8F);
	}

	/** Looks until something is done: five seconds, twice as fast as a furnace. */
	protected int looks() {
		return 5;
	}

	/** Whether it looks as if it is on. */
	protected boolean glows(boolean working) {
		return working;
	}

	/** Whether there is a fire for this, with new fuel on it if it has gone out. */
	protected boolean fire(Job job) {
		if (heat == 0) heat = light(job, this::burns);
		return heat > 0;
	}

	/** One thing is done. */
	protected void finish(ServerLevel level, Job job) {
		heat--;
	}

	/** Burns one piece of fuel, but nothing that the job itself needs. */
	protected final int light(Job job, ToIntFunction<ItemStack> burns) {
		List<ItemStack> in = getItems();
		for (int i = 0; i < in.size(); i++) {
			ItemStack one = in.get(i);
			int n = burns.applyAsInt(one);
			if (n == 0 || one.getCount() <= job.take[i]) continue;
			ItemStack rest = one.getItem().getCraftingRemainder();
			one.shrink(1);
			if (one.isEmpty() && !rest.isEmpty()) in.set(i, rest.copy());
			return n;
		}
		return 0;
	}

	/** What can be made of what lies in it now, or null. */
	protected abstract Job job(ServerLevel level);

	protected static boolean gather(List<ItemStack> in, Need need, int[] take) {
		int left = need.count();
		for (int i = 0; i < take.length && left > 0; i++) {
			if (!need.is(in.get(i))) continue;
			int n = Math.min(left, in.get(i).getCount() - take[i]);
			take[i] += n;
			left -= n;
		}
		return left == 0;
	}

	/** Whether there is a place for it once what goes in is gone. */
	protected boolean fits(Job j) {
		List<ItemStack> in = getItems();
		for (int i = 0; i < in.size(); i++) if (in.get(i).getCount() == j.take[i] || joins(in.get(i), j.out)) return true;
		return false;
	}

	private static boolean joins(ItemStack a, ItemStack b) {
		return ItemStack.isSameItemSameComponents(a, b) && a.getCount() + b.getCount() <= a.getMaxStackSize();
	}

	/** False if there is no room. */
	protected boolean put(ItemStack out) {
		List<ItemStack> in = getItems();
		for (ItemStack i : new ArrayList<>(in)) if (joins(i, out)) {
			i.grow(out.getCount());
			return true;
		}
		for (int i = 0; i < in.size(); i++) if (in.get(i).isEmpty()) {
			in.set(i, out);
			return true;
		}
		return false;
	}
}
