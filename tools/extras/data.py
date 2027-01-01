"""Names, recipes and shapes of the hand weapons, bombs and bags, for both games."""

NAMES = dict(combat_knife='Combat Knife', machete='Machete', katana='Katana', battle_axe='Battle Axe', war_hammer='War Hammer', spiked_bat='Spiked Bat', longsword='Longsword', flanged_mace='Flanged Mace', halberd='Halberd', throwing_knife='Throwing Knife', compound_bow='Compound Bow',
    rocket_launcher='Rocket Launcher', grenade_launcher='Grenade Launcher', flamethrower='Flamethrower', chainsaw='Chainsaw', rocket='Rocket',
    dynamite='Dynamite', hand_grenade='Hand Grenade', smoke_grenade='Smoke Grenade', flashbang='Flashbang', fire_bottle='Fire Bottle', sticky_bomb='Sticky Bomb', detonator='Detonator', nuclear_missile='Nuclear Missile',
    book_bag='Book Bag', big_book_bag='Big Book Bag', hiking_backpack='Hiking Backpack', army_backpack='Army Backpack')
BLOCK_NAMES = dict(land_mine='Land Mine', remote_bomb='Remote Bomb', mini_nuke='Mini Nuke', neutron_bomb='Neutron Bomb', giant_nuke='Giant Nuke', bear_trap='Bear Trap', barbed_wire='Barbed Wire')

# What it does, shown when you point at it.
TIPS = dict(combat_knife='Stabs fast', machete='Cuts leaves, vines and webs at once', katana='Reaches further than a sword', battle_axe='Slow, and breaks shields', war_hammer='Knocks back everything around', spiked_bat='Knocks hard', longsword='Reaches a block further than a sword', flanged_mace='Dazes whoever it hits', halberd='Slow, but reaches the furthest, and breaks shields',
    throwing_knife='Throw it, then pick it up again', compound_bow='Shoots further and straighter than a bow', rocket_launcher='Needs a Rocket', grenade_launcher='Shoots Hand Grenades', flamethrower='Hold to spray fire. Burns Blaze Powder',
    chainsaw='Fells a whole tree. Sneak to cut one log', rocket='For the Rocket Launcher', dynamite='Goes off where it lands', hand_grenade='Goes off after 4 seconds', smoke_grenade='Mobs lose sight of you in the smoke', flashbang='Blinds and slows whoever sees it',
    fire_bottle='Burns where it breaks', sticky_bomb='Sticks to what it hits, goes off after 4 seconds', detonator='Sets off your Remote Bombs', nuclear_missile='Look at a place at least 64 blocks away and use it',
    book_bag='9 slots', big_book_bag='18 slots', hiking_backpack='27 slots', army_backpack='54 slots', land_mine='Goes off when stepped on. Sneak past it', remote_bomb='Place it, then use the Detonator', mini_nuke='Half as wide as a Nuke',
    neutron_bomb='Radiation, but breaks no blocks', giant_nuke='Twice as wide as a Hydrogen Bomb', bear_trap='Holds who steps in it. Use it to set it again', barbed_wire='Slows and hurts who walks through')

S, W, A, T, M, D = ('living_seasons:%s_ingot' % n for n in ('steel', 'tungsten_steel', 'aluminum', 'titanium', 'chromoly_steel', 'duralumin'))
ls = lambda n: 'living_seasons:' + n
mc = lambda n: 'minecraft:' + n
P, G, L, STR = '#minecraft:planks', mc('gunpowder'), mc('leather'), mc('string')
# (pattern, key, how many, where)
SHAPED = dict(
    combat_knife=(['S', 'S', 'L'], dict(S=S, L=L), 1, 'table'),
    machete=([' SS', ' S ', 'P  '], dict(S=S, P=P), 1, 'table'),
    katana=(['  M', ' M ', 'L  '], dict(M=M, L=L), 1, 'table'),
    battle_axe=(['SPS', 'SPS', ' P '], dict(S=S, P=P), 1, 'table'),
    war_hammer=(['WWW', 'WPW', ' P '], dict(W=W, P=P), 1, 'table'),
    spiked_bat=(['NPN', 'NPN', ' P '], dict(N=mc('iron_nugget'), P=P), 1, 'table'),
    longsword=([' S ', ' S ', 'SLS'], dict(S=S, L=L), 1, 'table'),
    flanged_mace=(['SSS', ' S ', ' L '], dict(S=S, L=L), 1, 'table'),
    halberd=([' SS', ' PS', 'P  '], dict(S=S, P=P), 1, 'table'),
    throwing_knife=([' S', 'S '], dict(S=S), 4, 'table'),
    compound_bow=([' DT', 'D T', ' DT'], dict(D=D, T=STR), 1, 'table'),
    chainsaw=(['SP ', 'CSS'], dict(S=S, P=mc('piston'), C=mc('coal')), 1, 'table'),
    rocket_launcher=(['hhr', ' tg'], dict(h=ls('heavy_barrel'), r=ls('receiver'), t=ls('trigger_group'), g=ls('grip')), 1, 'gunsmith'),
    grenade_launcher=(['lrk', ' t '], dict(l=ls('long_barrel'), r=ls('receiver'), k=ls('stock'), t=ls('trigger_group')), 1, 'gunsmith'),
    flamethrower=([' tS', 'FSB', ' g '], dict(t=ls('trigger_group'), S=S, F=ls('gas_tank'), B=mc('blaze_rod'), g=ls('grip')), 1, 'gunsmith'),
    rocket=([' S ', 'SGS', ' G '], dict(S=S, G=G), 4, 'gunsmith'),
    hand_grenade=([' S ', 'SGS', ' S '], dict(S=S, G=G), 2, 'table'),
    smoke_grenade=([' S ', 'CDC', ' S '], dict(S=S, C=mc('coal'), D=mc('gray_dye')), 2, 'table'),
    flashbang=([' A ', 'AMA', ' A '], dict(A=A, M=ls('magnesium_ingot')), 2, 'table'),
    land_mine=([' P ', 'SGS'], dict(P=mc('stone_pressure_plate'), S=S, G=G), 2, 'table'),
    remote_bomb=(['GRG', 'GCG'], dict(G=G, R=mc('redstone'), C=mc('copper_ingot')), 1, 'table'),
    detonator=(['R', 'C'], dict(R=mc('redstone'), C=mc('copper_ingot')), 1, 'table'),
    mini_nuke=(['SDS', 'DUD', 'SDS'], dict(S=S, D=ls('dynamite'), U=ls('uranium_ingot')), 1, 'table'),
    neutron_bomb=([' B ', 'BNB', ' B '], dict(B=ls('beryllium_ingot'), N=ls('nuke')), 1, 'table'),
    nuclear_missile=([' T ', 'TNT', 'BTB'], dict(T=T, N=ls('nuke'), B=mc('blaze_rod')), 1, 'table'),
    giant_nuke=(['WHW', 'H H', 'WHW'], dict(W=ls('tungsten_steel_block'), H=ls('hydrogen_bomb')), 1, 'table'),
    book_bag=(['LTL', 'L L', 'LLL'], dict(L=L, T=STR), 1, 'table'),
    big_book_bag=(['LWL', 'LBL', 'LLL'], dict(L=L, W='#minecraft:wool', B=ls('book_bag')), 1, 'bag'),
    hiking_backpack=([' A ', 'ABA', ' A '], dict(A=A, B=ls('big_book_bag')), 1, 'bag'),
    army_backpack=([' T ', 'TBT', ' T '], dict(T=T, B=ls('hiking_backpack')), 1, 'bag'),
    bear_trap=(['S S', 'SHS', 'S S'], dict(S=S, H=mc('tripwire_hook')), 1, 'table'),
    barbed_wire=(['N N', ' I ', 'N N'], dict(N=mc('iron_nugget'), I=mc('iron_ingot')), 4, 'table'))
SHAPELESS = dict(
    dynamite=([G, G, mc('paper'), STR], 2),
    fire_bottle=([mc('glass_bottle'), mc('blaze_powder')], 1),
    sticky_bomb=([ls('hand_grenade'), mc('slime_ball')], 1))

# Boxes of the blocks, in sixteenths, the front to the north: from, to, texture
B = lambda x, y, z, X, Y, Z, t: ((x, y, z), (X, Y, Z), t)
SHAPES = dict(
    land_mine=[B(2, 0, 2, 14, 1.6, 14, 'c_green'), B(1, 0, 4, 15, 1.4, 12, 'c_green'), B(4, 0, 1, 12, 1.4, 15, 'c_green'), B(4, 1.6, 4, 12, 2.4, 12, 'c_dark'), B(5.5, 2.4, 5.5, 10.5, 2.8, 10.5, 'c_steel'), B(7.2, 2.8, 7.2, 8.8, 3.2, 8.8, 'c_red')],
    remote_bomb=[B(2, 0, 4, 6, 5, 12, 'x_putty'), B(6, 0, 4, 10, 5, 12, 'x_putty'), B(10, 0, 4, 14, 5, 12, 'x_putty'), B(1.8, 1.6, 3.8, 14.2, 3.2, 12.2, 'c_dark'), B(5, 5, 5.5, 11, 7, 10.5, 'c_steel'), B(6, 7, 6.2, 8.5, 7.3, 7.7, 'c_dark'),
        B(9, 7, 8, 10.2, 7.7, 9.2, 'c_red'), B(3, 5, 7, 5, 5.5, 7.6, 'c_red'), B(3, 5, 8.6, 5, 5.5, 9.2, 'c_blue'), B(11, 5, 7.5, 13, 5.5, 8.1, 'c_yellow'), B(10.2, 7, 5.8, 10.6, 11, 6.2, 'c_steel')],
    mini_nuke=[B(5, 0, 4, 11, 2, 6, 'c_dark'), B(5, 0, 9, 11, 2, 11, 'c_dark'), B(5, 2, 3, 11, 8, 12, 'c_green'), B(6, 3, 1, 10, 7, 3, 'c_green'), B(7, 4, 0, 9, 6, 1, 'c_red'), B(4.8, 1.8, 6, 11.2, 8.2, 7.2, 'c_yellow'), B(6.5, 3.5, 12, 9.5, 6.5, 15, 'c_steel'),
        B(7.6, 1, 13, 8.4, 9, 16, 'c_dark'), B(4, 4.6, 13, 12, 5.4, 16, 'c_dark'), B(6.5, 8, 8.3, 9.5, 8.2, 11.3, 'c_rad')],
    neutron_bomb=[B(3, 0, 2, 13, 2, 5, 'c_dark'), B(3, 0, 11, 13, 2, 14, 'c_dark'), B(3.5, 2, 0, 12.5, 11, 15, 'c_blue'), B(4.5, 3, -3, 11.5, 10, 0, 'c_white'), B(6, 4.5, -4.5, 10, 8.5, -3, 'c_steel'), B(3.3, 1.8, 2, 12.7, 11.2, 3.2, 'c_white'), B(3.3, 1.8, 11.5, 12.7, 11.2, 12.7, 'c_white'),
        B(6, 11, 5.2, 10, 11.3, 9.2, 'c_rad'), B(12.5, 4.5, 5.2, 12.8, 8.5, 9.2, 'c_rad'), B(3.2, 4.5, 5.2, 3.5, 8.5, 9.2, 'c_rad'), B(6, 4.5, 15, 10, 8.5, 18, 'c_steel'), B(7.5, .5, 16, 8.5, 12.5, 20, 'c_white'), B(2, 6, 16, 14, 7, 20, 'c_white')],
    giant_nuke=[B(-3, 0, -2, 19, 3, 2, 'c_dark'), B(-3, 0, 10, 19, 3, 14, 'c_dark'), B(-3, 3, -4, 19, 23, 16, 'c_steel'), B(-1, 5, -6, 17, 21, -4, 'c_steel'), B(2, 8, -7, 14, 18, -6, 'c_red'), B(-3.3, 2.7, -1, 19.3, 23.3, 1.5, 'c_haz'), B(-3.3, 2.7, 10.5, 19.3, 23.3, 13, 'c_haz'),
        B(4, 23, 2, 12, 23.4, 10, 'c_rad'), B(19, 9, 2, 19.4, 17, 10, 'c_rad'), B(-3.4, 9, 2, -3, 17, 10, 'c_rad'), B(3, 8, 16, 13, 18, 19, 'c_dark'), B(7, 1, 17, 9, 25, 22, 'c_red'), B(-4, 12, 17, 20, 14, 22, 'c_red')])
_teeth = lambda z, y, dy: [B(x, y, z, x + .9, y + dy, z + .5, 'c_steel') for x in (2.6, 5, 7.5, 10, 12.4)]
SHAPES['bear_trap'] = [B(5.5, 0, 5.5, 10.5, .8, 10.5, 'c_steel'), B(1, 0, 7.2, 15, .5, 8.8, 'c_dark'), B(1.5, .4, 1.2, 14.5, 1.5, 2.2, 'c_dark'), B(1.5, .4, 13.8, 14.5, 1.5, 14.8, 'c_dark'), B(.8, .4, 2, 1.8, 1.4, 14, 'c_dark'), B(14.2, .4, 2, 15.2, 1.4, 14, 'c_dark'),
    B(-.6, 0, 6.6, 1, 1.8, 9.4, 'c_steel'), B(15, 0, 6.6, 16.6, 1.8, 9.4, 'c_steel')] + _teeth(1.5, 1.5, 1.7) + _teeth(14, 1.5, 1.7)
SHAPES['bear_trap_sprung'] = [B(1, 0, 7.2, 15, .5, 8.8, 'c_dark'), B(5.5, 0, 5.5, 10.5, .6, 10.5, 'c_steel'), B(-.6, 0, 6.6, 1, 1.8, 9.4, 'c_steel'), B(15, 0, 6.6, 16.6, 1.8, 9.4, 'c_steel'), B(1, .5, 6.8, 2, 8, 7.8, 'c_dark'), B(14, .5, 6.8, 15, 8, 7.8, 'c_dark'), B(1, .5, 8.2, 2, 8, 9.2, 'c_dark'),
    B(14, .5, 8.2, 15, 8, 9.2, 'c_dark'), B(1, 7.6, 6.8, 15, 8.6, 7.8, 'c_dark'), B(1, 7.6, 8.2, 15, 8.6, 9.2, 'c_dark')] + _teeth(7.6, 6, 1.6) + _teeth(8.2, 8.6, 1.2)

BOMBS_ = {'rocket', 'detonator', 'hand_grenade', 'smoke_grenade', 'flashbang', 'nuclear_missile'}

# ------------------------------------------------------------------ 1.2.0
NAMES.update(tactical_crossbow='Tactical Crossbow', taser='Taser', tranquilizer_gun='Tranquilizer Gun', tranquilizer_dart='Tranquilizer Dart', bola='Bola',
    bulletproof_vest='Bulletproof Vest', combat_helmet='Combat Helmet', riot_shield='Riot Shield', night_vision_goggles='Night Vision Goggles', grappling_hook='Grappling Hook', parachute='Parachute', ammo_box='Ammo Box')
BLOCK_NAMES.update(mortar='Mortar', claymore='Claymore', c4_door_charge='C4 Door Charge', deadfall='Deadfall', snare='Snare', rabbit_snare='Rabbit Snare', pit_cover='Pit Cover', stakes='Stakes', sniper_turret='Sniper Turret', machine_gun_turret='Machine Gun Turret')
TIPS.update(tactical_crossbow='Loads faster and shoots harder. Takes a scope', taser='Drops whoever it hits to the ground. Runs on a Battery', tranquilizer_gun='Puts one to sleep. Needs Tranquilizer Darts', tranquilizer_dart='For the Tranquilizer Gun', bola='Tangles the legs. Pick it up again',
    bulletproof_vest='Stops most of a bullet', combat_helmet='Stops some of a bullet. Best with the vest', riot_shield='Hold it up to stop what comes from the front', night_vision_goggles='See in the dark. Runs on a Battery', grappling_hook='Pulls you to where it hits. Sneak to let go',
    parachute='Carry it and jump while you fall. Sneak to let go', ammo_box='Holds a lot. Guns reload straight from it',
    mortar='Use it to set how far. Use it with a bomb to fire', claymore='Blasts what walks in front of it', c4_door_charge='Put it on a door or wall and use it. 4 seconds', deadfall='Drops a rock on whoever takes the bait. Use it to set it again', snare='Catches a leg and holds it. Use it to set it again',
    rabbit_snare='Catches rabbits and other small animals. Use it to set it again', pit_cover='Hides a hole. Falls in when stepped on', stakes='Hurts whoever runs into them', sniper_turret='Shoots monsters from far away. Fill it with Heavy Rounds', machine_gun_turret='Shoots monsters nearby, fast. Fill it with Rifle Rounds')
STK, C = mc('stick'), mc('cobblestone')
SHAPED.update(
    tactical_crossbow=(['DTD', ' r ', ' k '], dict(D=D, T=STR, r=ls('receiver'), k=ls('stock')), 1, 'gunsmith'),
    taser=(['CPP', 'CBt', '  g'], dict(C=mc('copper_ingot'), P=ls('plastic'), B=ls('battery'), t=ls('trigger_group'), g=ls('grip')), 1, 'gunsmith'),
    tranquilizer_gun=(['lrk', ' tF'], dict(l=ls('long_barrel'), r=ls('receiver'), k=ls('stock'), t=ls('trigger_group'), F=ls('gas_tank')), 1, 'gunsmith'),
    tranquilizer_dart=(['F', 'M', 'N'], dict(F=mc('feather'), M=ls('medicine'), N=mc('iron_nugget')), 4, 'table'),
    bola=(['C C', ' T ', ' C '], dict(C=C, T=STR), 2, 'table'),
    mortar=(['  h', ' h ', 'SSS'], dict(h=ls('heavy_barrel'), S=S), 1, 'gunsmith'),
    claymore=(['SSS', 'GGG', 'S S'], dict(S=S, G=G), 2, 'table'),
    c4_door_charge=(['GCG', 'PRP'], dict(G=G, C=mc('clock'), P=mc('clay_ball'), R=mc('redstone')), 2, 'table'),
    deadfall=(['CCC', 'K  ', 'A K'], dict(C=C, K=STK, A=mc('apple')), 1, 'table'),
    snare=(['KK', 'KT', 'KT'], dict(K=STK, T=STR), 1, 'table'),
    rabbit_snare=(['K K', 'TCT'], dict(K=STK, T=STR, C=mc('carrot')), 1, 'table'),
    pit_cover=(['LLL', 'KKK'], dict(L='#minecraft:leaves', K=STK), 4, 'table'),
    stakes=(['KKK', 'TPT'], dict(K=STK, T=STR, P='#minecraft:logs'), 2, 'table'),
    bulletproof_vest=(['W W', 'SSS', 'WSW'], dict(W='#minecraft:wool', S=S), 1, 'table'),
    combat_helmet=(['SSS', 'SLS'], dict(S=S, L=L), 1, 'table'),
    riot_shield=(['SVS', 'SVS', 'SLS'], dict(S=S, V=mc('glass_pane'), L=L), 1, 'table'),
    night_vision_goggles=(['LBL', 'VSV'], dict(L=L, B=ls('battery'), V=mc('glass'), S=S), 1, 'table'),
    sniper_turret=(['s  ', 'lrB', 'S S'], dict(s=ls('scope'), l=ls('long_barrel'), r=ls('receiver'), B=ls('battery'), S=S), 1, 'gunsmith'),
    machine_gun_turret=(['hrB', 'SSS', 'S S'], dict(h=ls('heavy_barrel'), r=ls('receiver'), B=ls('battery'), S=S), 1, 'gunsmith'),
    grappling_hook=([' SS', ' TS', 'T  '], dict(S=S, T=STR), 1, 'table'),
    parachute=(['WWW', 'T T', ' L '], dict(W='#minecraft:wool', T=STR, L=L), 1, 'table'),
    ammo_box=(['SCS', 'SSS'], dict(S=S, C=mc('chest')), 1, 'table'))


def R(b, axis, angle, *at):
    """A box that leans, by the rule of the right hand, around a point."""
    return (*b, (axis, angle, at))


SHAPES.update(
    mortar=[B(3, 0, 9, 13, 1, 16, 'c_steel'), B(5, 1, 11, 11, 2, 15, 'c_dark'), R(B(6, 1, 11, 10, 19, 15, 'x_olive'), 'x', -22.5, 8, 1, 13), R(B(5.7, 10, 10.7, 10.3, 11.5, 15.3, 'c_dark'), 'x', -22.5, 8, 1, 13), R(B(5.7, 18, 10.7, 10.3, 19.5, 15.3, 'c_dark'), 'x', -22.5, 8, 1, 13), R(B(6.8, 19.5, 11.8, 9.2, 19.6, 14.2, 'x_black'), 'x', -22.5, 8, 1, 13),
        R(B(3, 0, 4, 4, 13, 5, 'c_steel'), 'z', -22.5, 3.5, 0, 4.5), R(B(12, 0, 4, 13, 13, 5, 'c_steel'), 'z', 22.5, 12.5, 0, 4.5), B(2.4, 0, 3.4, 4.6, .6, 5.6, 'c_dark'), B(11.4, 0, 3.4, 13.6, .6, 5.6, 'c_dark')],
    claymore=[B(5, 3, 6.4, 11, 11, 8, 'x_olive'), R(B(1, 3, 6.4, 5, 11, 8, 'x_olive'), 'y', 22.5, 5, 3, 6.4), R(B(11, 3, 6.4, 15, 11, 8, 'x_olive'), 'y', -22.5, 11, 3, 6.4), B(5.5, 8.4, 6.2, 10.5, 9.2, 6.4, 'c_yellow'), B(6.5, 6.6, 6.2, 9.5, 7.2, 6.4, 'c_yellow'),
        R(B(4, 0, 6.6, 4.6, 4, 7.2, 'c_steel'), 'x', 22.5, 4, 4, 7), R(B(4, 0, 7.4, 4.6, 4, 8, 'c_steel'), 'x', -22.5, 4, 4, 7.6), R(B(11.4, 0, 6.6, 12, 4, 7.2, 'c_steel'), 'x', 22.5, 12, 4, 7), R(B(11.4, 0, 7.4, 12, 4, 8, 'c_steel'), 'x', -22.5, 12, 4, 7.6),
        B(7.2, 11, 6.6, 8.8, 12.2, 7.8, 'c_dark'), B(5.4, 11, 6.8, 6.2, 12.6, 7.6, 'c_steel'), B(9.8, 11, 6.8, 10.6, 12.6, 7.6, 'c_steel'), B(10, 12.3, 7, 14, 12.6, 7.3, 'c_red')],
    c4_door_charge=[B(3, 4, 13, 13, 12, 16, 'x_putty'), B(4, 3.7, 12.8, 5.5, 12.3, 16, 'c_dark'), B(10.5, 3.7, 12.8, 12, 12.3, 16, 'c_dark'), B(5.8, 5.6, 12, 10.2, 10.4, 13, 'c_steel'), B(6.2, 7.4, 11.8, 9.8, 9.8, 12, 'x_black'), B(6.6, 8, 11.6, 9.4, 9.2, 11.8, 'c_red'), B(6.4, 6, 11.7, 7.2, 6.8, 12, 'c_green'), B(8.6, 6, 11.7, 9.4, 6.8, 12, 'c_red'),
        B(6.6, 10.4, 12.4, 7, 12.6, 12.8, 'c_red'), B(9, 10.4, 12.4, 9.4, 12.6, 12.8, 'c_blue'), B(4.5, 12.3, 13.4, 7, 12.7, 13.8, 'c_red'), B(9, 12.3, 13.4, 11.5, 12.7, 13.8, 'c_blue')],
    deadfall=[R(B(1, 1, 1, 15, 5.5, 15, 'x_rock'), 'x', 22.5, 8, 1, 15), R(B(2.5, 5.5, 3, 13, 6.5, 13, 'x_rock'), 'x', 22.5, 8, 1, 15), B(7.4, 0, 2.6, 8.6, 6.4, 3.8, 'x_wood'), B(3, .6, 5, 13, 1.2, 5.8, 'x_wood'), B(7.6, .4, 3.8, 8.4, 1, 9, 'x_wood'), B(6.8, .4, 8, 9.2, 2.8, 10.4, 'c_red')],
    deadfall_down=[B(1, 0, 1, 15, 4.5, 15, 'x_rock'), B(2.5, 4.5, 3, 13, 5.5, 13, 'x_rock'), B(3, 0, 0, 10, .8, .8, 'x_wood')],
    snare=[B(1, 0, 7, 2.6, 15, 8.6, 'x_wood'), R(B(1.4, 14.2, 7.2, 9, 15.4, 8.4, 'x_wood'), 'z', -22.5, 2, 15, 8), B(8, 1, 7.5, 8.5, 12.2, 8, 'x_rope'), B(3.5, 0, 3.5, 13.5, .7, 4.2, 'x_rope'), B(3.5, 0, 12.3, 13.5, .7, 13, 'x_rope'), B(3.5, 0, 4.2, 4.2, .7, 12.3, 'x_rope'), B(12.8, 0, 4.2, 13.5, .7, 12.3, 'x_rope'), B(8, .2, 7.5, 12.8, .7, 8, 'x_rope'), B(.6, 0, 6.6, 3, 1, 9, 'x_bark')],
    snare_sprung=[B(1, 0, 7, 2.6, 16, 8.6, 'x_wood'), B(1.4, 15, 7.2, 9, 16.2, 8.4, 'x_wood'), B(8, 7, 7.5, 8.5, 15, 8, 'x_rope'), B(6.6, 3.4, 7.4, 7.2, 7, 8.1, 'x_rope'), B(9.3, 3.4, 7.4, 9.9, 7, 8.1, 'x_rope'), B(6.6, 6.6, 7.4, 9.9, 7.2, 8.1, 'x_rope'), B(6.6, 2.8, 7.4, 9.9, 3.4, 8.1, 'x_rope'), B(.6, 0, 6.6, 3, 1, 9, 'x_bark')],
    rabbit_snare=[B(1.5, 0, 7.3, 2.9, 11, 8.7, 'x_wood'), B(13.1, 0, 7.3, 14.5, 11, 8.7, 'x_wood'), B(2.9, 9.4, 7.8, 13.1, 9.9, 8.3, 'x_rope'), B(5.5, 8.6, 7.7, 10.5, 9.2, 8.4, 'x_rope'), B(5.5, 2.2, 7.7, 10.5, 2.8, 8.4, 'x_rope'), B(4.9, 2.8, 7.7, 5.5, 8.6, 8.4, 'x_rope'), B(10.5, 2.8, 7.7, 11.1, 8.6, 8.4, 'x_rope'), B(7.3, 0, 8.6, 8.7, 1.4, 12, 'x_carrot'), B(7.6, .3, 12, 8.4, 1.1, 13.6, 'x_leaf')],
    rabbit_snare_sprung=[B(1.5, 0, 7.3, 2.9, 11, 8.7, 'x_wood'), B(13.1, 0, 7.3, 14.5, 11, 8.7, 'x_wood'), B(2.9, 9.4, 7.8, 13.1, 9.9, 8.3, 'x_rope'), B(7.7, 5.6, 7.8, 8.3, 9.4, 8.3, 'x_rope'), B(6.6, 5, 7.7, 9.4, 5.6, 8.4, 'x_rope'), B(6.6, 3, 7.7, 9.4, 3.6, 8.4, 'x_rope'), B(6.6, 3.6, 7.7, 7.2, 5, 8.4, 'x_rope'), B(8.8, 3.6, 7.7, 9.4, 5, 8.4, 'x_rope')],
    pit_cover=[B(0, 15, 0, 16, 16, 16, 'x_leaf')] + [B(x, 14, 0, x + 1.2, 15, 16, 'x_wood') for x in (1.5, 7.4, 13.3)] + [B(0, 13, z, 16, 14, z + 1.2, 'x_wood') for z in (1.5, 7.4, 13.3)],
    stakes=[B(0, 0, 9, 16, 3.4, 12.4, 'x_bark')] + [R(b, 'x', -45 if i < 0 else -22.5, 8, 1, 11) for i, x in enumerate((1.2, 6.8, 12.4)) for b in (B(x, 0, 9.8, x + 2.2, 14, 12, 'x_wood'), B(x + .4, 14, 10.2, x + 1.8, 16, 11.6, 'x_wood'), B(x + .8, 16, 10.6, x + 1.4, 17.6, 11.2, 'x_wood'))] + [B(x, -.0, 8.8, x + 1, 3.6, 12.6, 'x_rope') for x in (4.2, 10.8)])
_legs = [B(7, 5, 7, 9, 10, 9, 'c_steel'), B(5.4, 6, 5.4, 10.6, 7.4, 10.6, 'c_dark'), R(B(7.3, 0, 1, 8.7, 8, 2.4, 'c_steel'), 'x', 22.5, 8, 0, 1.7), R(B(7.3, 0, 13.6, 8.7, 8, 15, 'c_steel'), 'x', -22.5, 8, 0, 14.3),
    R(B(1, 0, 7.3, 2.4, 8, 8.7, 'c_steel'), 'z', -22.5, 1.7, 0, 8), R(B(13.6, 0, 7.3, 15, 8, 8.7, 'c_steel'), 'z', 22.5, 14.3, 0, 8), B(6.8, 0, .6, 9.2, .6, 3, 'c_dark'), B(6.8, 0, 13, 9.2, .6, 15.4, 'c_dark'), B(.6, 0, 6.8, 3, .6, 9.2, 'c_dark'), B(13, 0, 6.8, 15.4, .6, 9.2, 'c_dark')]
SHAPES['sniper_turret'] = SHAPES['machine_gun_turret'] = _legs
# These turn around the middle, 12 high.
SHAPES['sniper_turret_head'] = [B(5, 10, 4, 11, 14.4, 13, 'x_olive'), B(4.8, 10.8, 6, 11.2, 12, 9, 'c_dark'), B(7.4, 11.5, -9, 8.6, 12.7, 4, 'c_dark'), B(6.8, 10.9, 2, 9.2, 13.3, 4, 'c_steel'), B(7, 11.1, -12, 9, 13.1, -9, 'c_steel'), B(7, 15.4, 2.6, 9, 17.4, 11, 'c_dark'), B(6.7, 15.1, 1, 9.3, 17.7, 2.6, 'c_dark'), B(7.1, 15.5, .8, 8.9, 17.3, 1, 'c_red'),
    B(7.5, 14.4, 4, 8.5, 15.4, 5, 'c_steel'), B(7.5, 14.4, 9, 8.5, 15.4, 10, 'c_steel'), B(11, 10.4, 6, 13, 13.6, 11, 'c_dark')]
SHAPES['machine_gun_turret_head'] = [B(5, 10, 4, 11, 15, 13, 'c_steel'), B(5.4, 11.4, -5, 7.2, 13.2, 4, 'c_dark'), B(8.8, 11.4, -5, 10.6, 13.2, 4, 'c_dark'), B(5.8, 11.8, -7, 6.8, 12.8, -5, 'c_steel'), B(9.2, 11.8, -7, 10.2, 12.8, -5, 'c_steel'), B(3, 9.4, 2.4, 13, 17, 3.4, 'x_olive'), B(7, 14, 1.8, 9, 16, 2.4, 'c_red'), B(11, 8, 5, 15, 13, 11, 'x_olive'), B(10.4, 13, 6.4, 13.4, 13.7, 9.6, 'c_yellow'),
    B(5, 15, 6, 11, 15.8, 11, 'c_dark')]
# Held up in front of one. Its middle is in the hand.
SHIELD = [B(-5, -11, 1.2, 5, 12, 1.7, 'x_clear'), R(B(5, -11, 1.2, 8, 12, 1.7, 'x_clear'), 'y', 22.5, 5, 0, 1.4), R(B(-8, -11, 1.2, -5, 12, 1.7, 'x_clear'), 'y', -22.5, -5, 0, 1.4), B(-5.2, 12, 1, 5.2, 13, 1.9, 'x_black'), B(-5.2, -12, 1, 5.2, -11, 1.9, 'x_black'),
    R(B(5, 12, 1, 8.6, 13, 1.9, 'x_black'), 'y', 22.5, 5, 0, 1.4), R(B(5, -12, 1, 8.6, -11, 1.9, 'x_black'), 'y', 22.5, 5, 0, 1.4), R(B(-8.6, 12, 1, -5, 13, 1.9, 'x_black'), 'y', -22.5, -5, 0, 1.4), R(B(-8.6, -12, 1, -5, -11, 1.9, 'x_black'), 'y', -22.5, -5, 0, 1.4),
    R(B(8, -11, 1, 8.6, 12, 1.9, 'x_black'), 'y', 22.5, 5, 0, 1.4), R(B(-8.6, -11, 1, -8, 12, 1.9, 'x_black'), 'y', -22.5, -5, 0, 1.4), B(-5, 3, 1.1, 5, 6.5, 1.9, 'x_black'), B(-3.6, 4.2, 1.9, 3.6, 5.2, 2, 'c_white'), B(-3, -4, .6, 3, 2.6, 1.2, 'x_black'), B(-1, -3, -4, 1, 2, -3, 'x_black'), B(-1, 1.6, -4, 1, 2.6, 1, 'x_black'), B(-1, -4, -4, 1, -3, 1, 'x_black')]
