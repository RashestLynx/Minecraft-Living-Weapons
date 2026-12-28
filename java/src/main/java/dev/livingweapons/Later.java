package dev.livingweapons;

import java.util.ArrayList;
import java.util.List;

/** Things that happen a few ticks from now. */
public class Later {
	private record Job(long when, Runnable run) {
	}

	private static final List<Job> JOBS = new ArrayList<>();
	private static long now;

	public static void in(int ticks, Runnable run) {
		JOBS.add(new Job(now + ticks, run));
	}

	static void tick() {
		now++;
		if (JOBS.isEmpty()) return;
		List<Job> due = JOBS.stream().filter(j -> j.when <= now).toList();
		JOBS.removeAll(due);
		due.forEach(j -> j.run.run());
	}

	static void clear() {
		JOBS.clear();
	}
}
