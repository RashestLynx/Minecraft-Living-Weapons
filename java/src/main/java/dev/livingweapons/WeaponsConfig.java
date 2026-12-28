package dev.livingweapons;

import com.google.gson.GsonBuilder;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.fabricmc.loader.api.FabricLoader;

import java.nio.file.Files;
import java.nio.file.Path;

/** config/living_weapons.json. Read when the game starts. */
public class WeaponsConfig {
	/** Off: a nuke still hurts and leaves radiation, but no block is touched. */
	public static boolean nukesBreakLand = true;

	static void load() {
		Path file = FabricLoader.getInstance().getConfigDir().resolve("living_weapons.json");
		try {
			if (Files.exists(file)) {
				JsonObject o = JsonParser.parseString(Files.readString(file)).getAsJsonObject();
				if (o.has("nukesBreakLand")) nukesBreakLand = o.get("nukesBreakLand").getAsBoolean();
				return;
			}
			JsonObject o = new JsonObject();
			o.addProperty("nukesBreakLand", nukesBreakLand);
			Files.createDirectories(file.getParent());
			Files.writeString(file, new GsonBuilder().setPrettyPrinting().create().toJson(o));
		} catch (Exception e) {
			// Left as it is, so that whoever mistyped something can still put it right.
			System.err.println("[Living Weapons] Could not read " + file + ", using the defaults: " + e);
		}
	}
}
