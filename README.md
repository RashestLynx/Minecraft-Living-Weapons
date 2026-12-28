# Living Weapons

30 guns with 11 attachments, 12 spears, 16 new ores, 21 alloys, a laboratory that makes all 118 elements, and nukes. For Minecraft Java and
Bedrock. It works by itself, or next to [Living Seasons](https://github.com/RashestLynx/Minecraft-Living-Season) and
[Living Furniture](https://github.com/RashestLynx/Minecraft-Furniture-mod).

**[Download](#download)** · [Install](#install) · [Controls](#controls) · [Guns](#guns) · [Spears](#spears) · [Metals](#metals) · [Laboratory](#laboratory) · [Nukes](#nukes) · [Settings](#settings)

![The 30 guns](docs/guns.png)

## Download

| | For | Direct download |
|---|---|---|
| **Java** | Minecraft Java Edition 1.21.11 with [Fabric](https://fabricmc.net/use/) and [Fabric API](https://maven.fabricmc.net/net/fabricmc/fabric-api/fabric-api/0.141.7+1.21.11/fabric-api-0.141.7+1.21.11.jar) | **[⬇ living-weapons-java.jar](../../raw/main/download/living-weapons-java.jar)** |
| **Bedrock** | Bedrock 1.26.30 (also written 26.30) or newer | **[⬇ living-weapons-bedrock.mcaddon](../../raw/main/download/living-weapons-bedrock.mcaddon)** |

## Install

**Java:** put the jar and Fabric API in your `mods` folder. On a server, both the server and every player need it.

**Bedrock:** open the file, then turn on **Living Weapons** under your world's Behavior Packs and **Living Weapons Resources** under Resource
Packs. No experiments needed.

**Coming from Living Seasons 1?** These weapons used to be part of it. Back up your world, then add this mod together with Living Seasons 2.
Do not use it with a Living Seasons older than 2.0.0.

## Controls

These are the game's normal buttons. If you changed yours, use your own.

### Keyboard and mouse

| | Java | Bedrock |
|---|---|---|
| **Shoot** | Right mouse button. Hold it for guns that keep firing | The same |
| **Aim, look through a scope** | Hold Left Shift (sneak) | The same |
| **Reload** | R. An empty gun reloads by itself | Left mouse button in the air. An empty gun reloads by itself |
| **Hit with a bayonet** | Left mouse button | The same |
| **Put attachments on, take them off** | Right-click the Gunsmith Table, then put the gun and the attachments in it | Right-click the Gunsmith Table with the gun in your hand, then choose |
| **Flashlight on and off** | Right mouse button | The same |
| **Nuke: choose the time** | Right-click it | Right-click it, then choose. This starts it |
| **Nuke: start or stop** | Left Shift and right-click with an empty hand | Right-click it again to stop it |

On Java you can change the reload key under Options, Controls, Key Binds.

### Controller

**Bedrock** has controller support built in:

| | Xbox | PlayStation | Switch |
|---|---|---|---|
| **Shoot** (hold it for guns that keep firing) | LT | L2 | ZL |
| **Aim, look through a scope** (sneak) | B | Circle | B |
| **Reload early** (hit the air) | RT | R2 | ZR |
| **Hit with a bayonet** | RT | R2 | ZR |
| **Gunsmith Table, flashlight, nuke** | LT | L2 | ZL |
| **Switch to another gun** | LB, RB | L1, R1 | L, R |

An empty gun reloads by itself.

**Java** has no controller support of its own. You need a separate mod for it, such as [Controlify](https://modrinth.com/mod/controlify). Shooting is
its button for use, and aiming its button for sneak. Reload is a key of this mod, so add it to Controlify's radial menu.

## Guns

30 guns, from the Brown Bess Musket to the Minigun. All of them are made at the **Gunsmith Table** (two steel ingots over a crafting table and
three planks): first the parts, then the gun, its ammo and its attachments.

| Gun | Ammo | Damage | Shots | Shots a minute | Keeps firing |
|---|---|---|---|---|---|
| Colt Single Action Army | Pistol Rounds | 5 | 6 | 100 |  |
| Colt Python | Pistol Rounds | 6 | 6 | 160 |  |
| Colt 1911 | Pistol Rounds | 4 | 7 | 240 |  |
| Luger P08 | Pistol Rounds | 4 | 8 | 240 |  |
| Glock 17 | Pistol Rounds | 3 | 17 | 300 |  |
| Beretta 92 | Pistol Rounds | 4 | 15 | 300 |  |
| Desert Eagle | Pistol Rounds | 8 | 7 | 150 |  |
| Thompson | Pistol Rounds | 4 | 30 | 700 | Yes |
| MP40 | Pistol Rounds | 4 | 32 | 500 | Yes |
| MP5 | Pistol Rounds | 4 | 30 | 800 | Yes |
| Uzi | Pistol Rounds | 3 | 32 | 600 | Yes |
| P90 | Pistol Rounds | 3 | 50 | 900 | Yes |
| Winchester 1873 | Rifle Rounds | 8 | 12 | 120 |  |
| Mauser 98k | Rifle Rounds | 10 | 5 | 40 |  |
| Lee-Enfield | Rifle Rounds | 10 | 10 | 60 |  |
| M1 Garand | Rifle Rounds | 9 | 8 | 150 |  |
| Dragunov SVD | Rifle Rounds | 11 | 10 | 120 |  |
| StG 44 | Rifle Rounds | 6 | 30 | 550 | Yes |
| AK-47 | Rifle Rounds | 7 | 30 | 600 | Yes |
| M16 | Rifle Rounds | 6 | 30 | 800 | Yes |
| FAMAS | Rifle Rounds | 6 | 25 | 950 | Yes |
| Steyr AUG | Rifle Rounds | 6 | 30 | 700 | Yes |
| SCAR-L | Rifle Rounds | 6 | 30 | 600 | Yes |
| MG 42 | Rifle Rounds | 6 | 100 | 1200 | Yes |
| Minigun | Rifle Rounds | 5 | 300 | 3000 | Yes |
| Double Barrel | Shotgun Shells | 12 | 2 | 150 |  |
| Remington 870 | Shotgun Shells | 10 | 6 | 80 |  |
| SPAS-12 | Shotgun Shells | 10 | 8 | 240 |  |
| Barrett M82 | Heavy Rounds | 18 | 10 | 60 |  |
| Brown Bess Musket | Musket Balls | 14 | 1 | 4 |  |

Damage is for one shot: 2 is one heart. A shotgun splits it over eight pellets, so it only does all of it up close.

How to shoot, aim and reload is under [Controls](#controls).

- **Ammo:** pistol rounds, rifle rounds, shotgun shells, heavy rounds or musket balls. Without the right one the gun does nothing and tells you what it needs.
- **Like the real ones:** each fires about as fast and kicks about as hard as the real gun. The musket takes 14 seconds to load.
- **Fire at the barrel:** bigger for bigger guns, and other players see it too. A suppressor hides it.
- **11 attachments:** put the gun and up to four of them on the Gunsmith Table, one for each place. They show on the gun in your hand.
- On Bedrock a scope zooms in less than on Java.
- On Java, monsters hear shots from far away, unless you use a suppressor.
- The **Gun Handbook**, a book and gunpowder, has every recipe.

![The attachments and how they look on a gun](docs/attachments.png)

| Attachment | Goes on | What it does |
|---|---|---|
| Red Dot Sight | Top | Aims 30% straighter |
| Scope | Top | Zooms in 3 times when you crouch |
| Long Range Scope | Top | Zooms in 8 times when you crouch |
| Suppressor | Barrel | Mobs far away do not hear it |
| Compensator | Barrel | Kicks half as much |
| Bayonet | Barrel | Hit things with the gun: 7 damage |
| Extended Magazine | Magazine | Half as many shots again |
| Drum Magazine | Magazine | Two and a half times the shots |
| Foregrip | Under the barrel | Kicks a third less |
| Bipod | Under the barrel | Crouch: hardly any spread or kick |
| Laser Sight | Under the barrel | Shoots straight from the hip |

Not every gun takes every attachment. The Gun Handbook says which ones fit.

## Spears

Twelve spears, made like the game's own: an ingot on two sticks. They stab, charge, lunge and take enchantments like any spear, and
their own ingot repairs them.

| Spear | Damage | Stabs before it breaks | Seconds between stabs |
|---|---|---|---|
| Lead | 2 | 140 | 1.2 |
| Aluminum | 2 | 220 | 0.75 |
| Silver | 3 | 180 | 0.85 |
| Bronze | 3 | 320 | 0.9 |
| Platinum | 3 | 450 | 0.95 |
| Steel | 4 | 800 | 1 |
| Stainless Steel | 4 | 1100 | 1 |
| Titanium | 4 | 1300 | 0.85 |
| Titanium Alloy | 5 | 1700 | 0.9 |
| Uranium | 5 | 600 | 1.2 |
| Tungsten | 5 | 1900 | 1.25 |
| Tungsten Carbide | 6 | 2500 | 1.2 |

Silver and platinum take enchantments best.

## Metals

16 new ores lie in the ground, in stone and in deepslate: aluminum, tin, zinc, lead, silver, nickel, manganese, magnesium, lithium,
chromium, titanium, molybdenum, tungsten, platinum, uranium and rare earth. Mine them with a stone pickaxe; the hard ones need an iron one.
They are only in land nobody has explored yet.

- Raw ore of the softer metals melts in any furnace. The **Arc Furnace** melts all of them, and rarer metals turn up now and then in what
  it melts: gallium in aluminum, palladium in nickel and platinum, and so on.
- It also mixes **21 alloys**. Two iron ingots and a coal make steel. Tungsten and a few others take a hotter fire: a blaze rod or lava.
- The **Gunsmith Table** makes [guns](#guns) from them.
- The **flashlight** lights what you point it at. Use it to turn it on and off.
- The **Metal Handbook**, a book and an iron ingot, tells where every metal comes from and what goes into every alloy.

## Laboratory

![The machines of the laboratory, with two bombs beside them](docs/laboratory.jpg)

Metals are 63 of the 118 elements. These machines make the rest:

| Machine | What it does | Power |
|---|---|---|
| **Chemistry Lab** | Splits things into elements and mixes elements into useful things | None |
| **Air Separator** | Fills empty Gas Tanks with nitrogen, oxygen, argon, neon, krypton or xenon | Yes |
| **Electrolyzer** | Splits water into hydrogen and oxygen, and salt into chlorine and sodium | Yes |
| **Gas Well** | Fills Gas Tanks with helium. Only below height 0 | Yes |
| **Centrifuge** | Enriches uranium | Yes |
| **Nuclear Reactor** | Burns one Fuel Rod a day and makes the heavy elements | Makes it |
| **Particle Accelerator** | Shoots elements at each other and makes the 18 heaviest | A lot |

Put what they need inside and close them. For power, put in redstone (4 jobs), a redstone block (36) or a battery (100). Within 16 blocks of a
running reactor all machines have free power.

- Hang up a **Periodic Table** and use it. Every element you have carried lights up, and it says where the others come from.
- The **Chemistry Handbook**, a book and a glass bottle, has every recipe of every machine.
- The Chemistry Lab also makes **fertilizer** (grows nine crops at once), **medicine**, **batteries**, **plastic**, **glow sticks** and
  **dry ice** (puts out fires and freezes water).

**Radiation:** jars with a yellow lid, enriched uranium, fuel rods and running reactors make you ill, and so does the ground where a nuke went off. A
**Gas Mask**, **Hazmat Suit**, **Pants** and **Boots** together keep all of it out. Medicine helps, and a **Geiger Counter** in your hand
shows how bad it is.

![Every recipe for the crafting table](docs/recipes-lab.png)

## Nukes

![A mushroom cloud over a jungle](docs/nuke.jpg)

Set one down, choose 30, 60 or 120 seconds, start it and run. The buttons are under [Controls](#controls).

A Nuke hurts everything within 48 blocks and digs a crater 48 blocks across. A Hydrogen Bomb reaches 80 blocks and digs one 80 across. The land
around it burns, and the place stays radioactive for three days. Walls between you and the blast help.

**A crater is for good.** Back up your world first, or [turn craters off](#settings). On a server, anybody who can
craft one can set it off, so do that there if you do not trust everybody.

## Settings

Only one: whether nukes break land. They always hurt and leave radiation.

- **Java:** set `nukesBreakLand` to `false` in `config/living_weapons.json` and start the game again.
- **Bedrock:** `/lw:nukesbreakland false`

## With Living Seasons

Both can be in one world. Nukes then leave its burned ground, which heals with the years, and the metals here carry its ages on past iron.

## Good to know on Bedrock

- Take an Arc Furnace or a machine down by hitting it three times. What is inside drops.
- Hoppers do not work with them.

## Build it yourself

```
cd java
./gradlew build                  # the mod, tested in a real server: java/build/libs
cd ..
node bedrock/test/simulate.mjs   # tries the Bedrock scripts
python3 tools/package.py         # puts both in download
```

This is an unofficial fan mod, not made or approved by Mojang or Microsoft.
