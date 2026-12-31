"""What 1.2.0 adds on Bedrock. Used by bedrock.py, which writes it all."""
import json, os, re
from math import cos, pi, radians, sin
from PIL import Image
import art, art2, data as D
import bedrock as M

HERE = os.path.dirname(os.path.abspath(__file__))
ALL = {**art2.WEAPONS, **art2.ARMOR, **art2.TOOLS, **art2.MORE}
TEX = M.ROOT + '/java/src/main/resources/assets/living_seasons/textures/block/'


# ------------------------------------------------------------------ falling over

# People and the like fall on their back, everything else on its side.
BACK = set('''player zombie husk drowned skeleton stray bogged parched wither_skeleton creeper enderman villager villager_v2 wandering_trader pillager vindicator evocation_illager
    witch zombie_villager zombie_villager_v2 zombie_pigman piglin piglin_brute iron_golem vex snow_golem copper_golem'''.split())
FALLS, RISES = .35, .7


def over(t, all_):
    """The same as in Down.java: 0 stands, 1 lies. It bounces once."""
    left = all_ - t
    if left <= 0: return 0
    if left < RISES: return sin(left / RISES * pi / 2)
    if t < FALLS: return (t / FALLS) ** 2
    return 1 - .09 * sin((t - FALLS) / .3 * pi) if t < FALLS + .3 else 1


def fall(roots, wide, back, long, shakes):
    """Turns a whole body around the point it stands on, though every part of it turns around a point of its own."""
    times = [0, .1, .2, .28, .35, .42, .5, .58, .65, long - RISES, long - .55, long - .4, long - .25, long - .12, long]
    lift, bones = 2.2 if back else min(wide, 9) * .92, {}
    for n, (px, py, pz) in roots.items():
        rot, pos = {}, {}
        for t in times:
            o = over(t, long)
            a = radians(90 * o)
            # x counts the other way round in these files.
            x, y, z = -px, py, pz
            if back: q = (x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a))
            else: q = (x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z)
            k, r = f'{round(t, 3)}', lambda v: round(v, 2) + 0.0
            pos[k] = [r(-(q[0] - x)), r(q[1] - y + lift * o), r(q[2] - z)]
            v = r((-90 if back else 90) * o)
            if shakes and FALLS < t <= long - RISES:
                s = f'{v} + {{}} * math.sin(query.anim_time * {{}})'
                rot[k] = [s.format(3, 1370), f'2 * math.sin(query.anim_time * 1010)', 0] if back else [0, '2 * math.sin(query.anim_time * 1010)', s.format(3, 1370)]
            else: rot[k] = [v, 0, 0] if back else [0, 0, v]
        bones[n] = {'rotation': rot, 'position': pos}
    return {'loop': False, 'animation_length': long, 'bones': bones}


def limbs(long):
    """Arms and legs of people kick while the current is on."""
    f = lambda k, w: {'0.0': [0, 0, 0], '0.35': [f'{w} * math.sin(query.anim_time * {k})', 0, 0], f'{long - RISES}': [f'{w} * math.sin(query.anim_time * {k})', 0, 0], f'{long - .4}': [0, 0, 0]}
    return {n: {'rotation': f(k, w)} for n, k, w in (('rightArm', 1500, 13), ('leftArm', 1330, 13), ('rightLeg', 1240, 9), ('leftLeg', 1420, 9), ('head', 1100, 5))}


def falling():
    bodies, anims, names, table = json.load(open(HERE + '/bodies.json')), {}, {}, {}
    for m, all_ in bodies.items():
        for grown, (roots, (wide, _)) in enumerate(all_):
            pair = [fall(roots, wide, m in BACK, 4.0, True), fall(roots, wide, m in BACK, 30.0, False)]
            if m == 'player': pair[0]['bones'].update(limbs(4.0))
            k = json.dumps(pair)
            if k not in names:
                names[k] = len(names)
                for kind, a in zip(('tased', 'asleep'), pair): anims[f'animation.ls.down.{kind}_{names[k]}'] = a
            table.setdefault(m, []).append(names[k])
    M.wr(M.RP + 'animations/ls_down.json', json.dumps({'format_version': '1.8.0', 'animations': anims}, separators=(',', ':')))
    M.wr(M.BP + 'scripts/arms/bodies.js', '/** Which animation makes whom fall over: the grown ones, then the young. Made by a script. */\nexport const BODIES = ' + json.dumps(table, separators=(',', ':')) + ';')


# ------------------------------------------------------------------ shapes with several pictures on one sheet

def sheet(names, path):
    im = Image.new('RGBA', (16 * len(names), 16))
    for i, t in enumerate(names): im.paste(Image.open(TEX + t + '.png').convert('RGBA').crop((0, 0, 16, 16)), (16 * i, 0))
    M.pic(im, path)


def cube(a, b, lean, uv, turned=False, side=1):
    """A box of the Java shapes. turned: its front looks the other way."""
    w, h, d = (round(b[i] - a[i], 3) for i in range(3))
    mid = 8 if side == 1 else 0
    x, z = round(mid - b[0], 3), round(a[2] - mid, 3)
    if turned: z = round(-b[2], 3)
    c = {'origin': [x, a[1], z], 'size': [w, h, d], 'uv': uv(a, (w, h, d))}
    if lean:
        axis, angle, at = lean[0]
        r = {'x': [-angle, 0, 0], 'y': [0, -angle, 0], 'z': [0, 0, angle]}[axis]
        if turned: r = {'x': [angle, 0, 0], 'y': [0, angle, 0], 'z': [0, 0, angle]}[axis]
        c.update(pivot=[round(mid - at[0], 3), at[1], round(at[2] - mid, 3) if not turned else -at[2]], rotation=r)
    return c


def faces(a, size, one):
    w, h, d = size
    fit = lambda v, l: [round(min(max(0, v), max(0, 16 - l)), 3), min(16, l)]
    u, v, z = fit(a[0], w), fit(16 - a[1] - h, h), fit(a[2], d)
    return {'north': one(u, v), 'south': one(u, v), 'west': one(z, v), 'east': one(z, v), 'up': one(u, z), 'down': one(u, z)}


def block_cube(box):
    a, b, tex, *lean = box
    return cube(a, b, lean, lambda a, s: faces(a, s, lambda p, q: {'uv': [p[0], q[0]], 'uv_size': [p[1], q[1]], 'material_instance': tex}))


def sheet_cubes(boxes, names, **how):
    out = []
    for a, b, tex, *lean in boxes:
        i = names.index(tex) * 16
        out.append(cube(a, b, lean, lambda a, s: faces(a, s, lambda p, q: {'uv': [i + p[0], q[0]], 'uv_size': [p[1], q[1]]}), **how))
    return out


# ------------------------------------------------------------------ everything else

def flat_crossbow(loaded):
    """The picture seen from above, but straight: its front to the right."""
    real, got = art2.slant, []
    def straight(f, n=32):
        p = art2.Pic(64)
        for s in range(64):
            for k in range(-23, 24):
                c = f(s, k)
                if c: p.dot(c[0], c[1], s, 32 + k)
        got.append(p.edge())
        return got[-1]
    art2.slant = straight
    try: art2.crossbow(loaded)
    finally: art2.slant = real
    return got[0].image()


def attach(n, geo, tex, first, third, material='entity_alphatest', more=None):
    M.wr(M.RP + f'attachables/arms/{n}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {'identifier': 'ls:' + n, 'materials': {'default': material}, 'textures': {'default': tex}, 'geometry': {'default': geo},
        'animations': {'first': first, 'third': third, **(more or {})}, 'scripts': {'animate': [{'first': 'c.is_first_person'}, {'third': '!c.is_first_person'}]}, 'render_controllers': ['controller.render.default']}}})


def durable(uses, metal, extra=None):
    return {'minecraft:max_stack_size': 1, 'minecraft:hand_equipped': True, 'minecraft:can_destroy_in_creative': False, 'minecraft:durability': {'max_durability': uses}, **({'minecraft:repairable': {'repair_items': [{'items': [metal], 'repair_amount': 'query.max_durability * 0.25'}]}} if metal else {}), **(extra or {})}


def worn(slot, protection, uses, metal, enchant, value=9):
    return {'minecraft:max_stack_size': 1, 'minecraft:wearable': {'slot': 'slot.armor.' + slot, 'protection': protection}, 'minecraft:durability': {'max_durability': uses, **({} if metal else {'damage_chance': {'min': 0, 'max': 0}})},
        **({'minecraft:enchantable': {'slot': enchant, 'value': value}, 'minecraft:repairable': {'repair_items': [{'items': [metal], 'repair_amount': 'q.max_durability * 0.25'}]}, 'minecraft:tags': {'tags': ['minecraft:is_armor']}} if metal else {})}


def write(models, anims):
    N, S = D.NAMES, 'ls:steel_ingot'
    falling()
    # pictures
    for n, p in ALL.items():
        im = p.image()
        if p.n == 64: im = M.slanted(im)
        M.pic(im, 'textures/items/arms/' + n)
        M.items['ls_' + n] = {'textures': 'textures/items/arms/' + n}
    for n in art2.SKINS:
        M.pic(Image.open(TEX + n + '.png'), 'textures/blocks/arms/' + n)
        M.terrain['ls_' + n] = {'textures': 'textures/blocks/arms/' + n}
    # held: the taser and the tranquilizer gun like guns, the crossbow lying flat
    third = 'animation.ls.arms.third'
    def held(n, im, grip, u, thick, at, bones=None, pics=None):
        M.pic(im, 'textures/entity/arms/' + n)
        cs = M.cubes(im, grip, thick, u)
        g = {'name': 'gun', 'binding': 'q.item_slot_to_bone_name(c.item_slot)'}
        models.append(M.geometry(n, im.width, im.height, [{**g, 'cubes': cs}] if not bones else [g, {'name': 'lay', 'parent': 'gun', 'pivot': [0, 0, 0], 'rotation': [0, 0, 90], 'cubes': cs}]))
        anims['animation.ls.arms.first_' + n] = {'loop': True, 'bones': {'gun': M.solve(at)}}
        attach(n, 'geometry.ls.' + n, 'textures/entity/arms/' + n, 'animation.ls.arms.first_' + n, third)
    held('taser', art2.WEAPONS['taser'].image(), (6, 21), .32, 2, (-6.5, 22, 13))
    held('tranquilizer_gun', art2.WEAPONS['tranquilizer_gun'].image(), M.GRIP['tranquilizer_gun'], .3, 2, (-6.5, 22, 13))
    for n, loaded in (('tactical_crossbow', False), ('tactical_crossbow_full', True)): held(n, flat_crossbow(loaded), (16, 36), .3, 2, (-5.5, 21.5, 12), True)
    # the shield: its front to the north like everything that is held
    tex = sorted({b[2] for b in D.SHIELD})
    sheet(tex, 'textures/entity/arms/riot_shield')
    models.append(M.geometry('riot_shield', 16 * len(tex), 16, [{'name': 'gun', 'binding': 'q.item_slot_to_bone_name(c.item_slot)', 'cubes': sheet_cubes(D.SHIELD, tex, turned=True, side=0)}]))
    down, up = M.solve((-9, 15, 17)), M.solve((-1, 21.5, 15))
    mix = lambda k: [f"{down[k][i]} + {round(up[k][i] - down[k][i], 2)} * c.owning_entity->q.is_sneaking" for i in range(3)]
    anims['animation.ls.arms.first_riot_shield'] = {'loop': True, 'bones': {'gun': {'position': mix('position'), 'rotation': down['rotation']}}}
    # The arm hangs down, and it stands upright in front of the body.
    anims['animation.ls.arms.third_riot_shield'] = {'loop': True, 'bones': {'gun': {'position': [0, '22 + 5 * c.owning_entity->q.is_sneaking', -4], 'rotation': [0, 0, 0]}}}
    attach('riot_shield', 'geometry.ls.riot_shield', 'textures/entity/arms/riot_shield', 'animation.ls.arms.first_riot_shield', 'animation.ls.arms.third_riot_shield', 'entity_alphablend')
    # worn
    for n, part, layer in (('bulletproof_vest', 'chestplate', 'chest'), ('combat_helmet', 'helmet', 'helmet'), ('night_vision_goggles', 'helmet', 'helmet')):
        M.pic(art2.worn(n), 'textures/models/armor/ls_' + n)
        M.wr(M.RP + f'attachables/arms/{n}.json', {'format_version': '1.8.0', 'minecraft:attachable': {'description': {'identifier': 'ls:' + n, 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'}, 'textures': {'default': 'textures/models/armor/ls_' + n, 'enchanted': 'textures/misc/enchanted_actor_glint'},
            'geometry': {'default': 'geometry.humanoid.armor.' + part}, 'scripts': {'parent_setup': f'variable.{layer}_layer_visible = {"1.0" if n == "night_vision_goggles" else "0.0"};'}, 'render_controllers': ['controller.render.armor']}}})
    # items
    LOAD = {'minecraft:use_modifiers': {'use_duration': 3600, 'movement_modifier': .5}, 'minecraft:use_animation': {'value': 'none'}}
    for n, c in dict(tactical_crossbow=durable(900, 'ls:duralumin_ingot', LOAD), tactical_crossbow_full=durable(900, 'ls:duralumin_ingot'), taser=durable(10, None), tranquilizer_gun=durable(400, S), tranquilizer_dart={'minecraft:max_stack_size': 64},
            bola={'minecraft:max_stack_size': 16}, bulletproof_vest=worn('chest', 7, 512, S, 'armor_torso'), combat_helmet=worn('head', 3, 352, S, 'armor_head'), night_vision_goggles=worn('head', 0, 900, None, None),
            riot_shield=durable(1200, S, {'minecraft:allow_off_hand': True}), grappling_hook=durable(250, S), parachute={'minecraft:max_stack_size': 1}, ammo_box={'minecraft:max_stack_size': 1}).items():
        M.item(n, N[n.replace('_full', '')], c)
    for n, f in (('tactical_crossbow', lambda o: o['minecraft:item']['components'].update({'minecraft:icon': 'ls_tactical_crossbow_empty'})), ('tactical_crossbow_full', lambda o: o['minecraft:item']['description'].update(menu_category={'category': 'none'}))):
        p = M.BP + f'items/arms/{n}.json'
        o = json.load(open(p, encoding='utf8')); f(o); M.wr(p, o)
    # what flies, and what hangs on a rope
    box = {'minecraft:collision_box': {'width': .25, 'height': .25}}
    for n, picture, g in (('bola', 'bola', .04), ('dart', 'tranquilizer_dart', .015), ('hook', 'grapple_claw', .03)):
        M.entity('thrown_' + n, {**box, 'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False}, 'minecraft:projectile': {'on_hit': {'stick_in_ground': {'shake_time': 0}}, 'power': 1.1, 'gravity': g, 'inertia': .99, 'liquid_inertia': .6, 'uncertainty_base': 0, 'uncertainty_multiplier': 0, 'offset': [0, -.1, 0], 'anchor': 1}, 'minecraft:conditional_bandwidth_optimization': {}}, M.sprite(picture))
    M.entity('stuck_hook', {**box, 'minecraft:health': {'value': 1, 'max': 1}, 'minecraft:physics': {'has_gravity': False, 'has_collision': False}, 'minecraft:leashable': {'presets': [{'soft_distance': 60, 'hard_distance': 70, 'max_distance': 90}]}, **M.STILL}, M.sprite('grapple_claw'))
    # the parachute: whoever hangs under it sits in it
    s = open(M.ROOT + '/java/src/main/java/dev/livingweapons/client/ParachuteShapes.java', encoding='utf8').read()
    num, bones = r'(-?[\d.]+)F', [{'name': 'canopy', 'pivot': [0, 0, 0]}]
    for m in re.finditer(r'addOrReplaceChild\("(\w+)", CubeListBuilder.create\(\).texOffs\((\d+), (\d+)\).addBox\(' + ', '.join([num] * 6) + r'\), PartPose.offset(?:AndRotation)?\(' + ', '.join([num] * 3) + '(?:, ' + ', '.join([num] * 3) + r')?\)', s):
        n, u, v, *f = m.groups()
        x, y, z, w, h, d, ox, oy, oz, rx, ry, rz = (float(q or 0) for q in f)
        # Java draws with y pointing down from 24 up.
        bones.append({'name': n + '_', 'parent': 'canopy', 'pivot': [ox, 24 - oy, oz], 'rotation': [round(rx * 180 / pi, 2), round(ry * 180 / pi, 2), round(rz * 180 / pi, 2)], 'cubes': [{'origin': [ox + x, 24 - oy - y - h, oz + z], 'size': [w, h, d], 'uv': [int(u), int(v)]}]})
    assert len(bones) == 18, len(bones)
    models.append(M.geometry('parachute', 128, 256, bones, 7))
    M.pic(Image.open(M.ROOT + '/java/src/main/resources/assets/living_seasons/textures/entity/parachute.png'), 'textures/entity/arms/parachute')
    anims['animation.ls.arms.parachute'] = {'loop': True, 'bones': {'canopy': {'scale': ['0.15 + 0.85 * math.min(1, q.life_time * 2.5)', '0.4 + 0.6 * math.min(1, q.life_time * 2.5)', '0.15 + 0.85 * math.min(1, q.life_time * 2.5)']}}}
    M.entity('parachute', {'minecraft:collision_box': {'width': .6, 'height': 1.8}, 'minecraft:health': {'value': 20, 'max': 20}, 'minecraft:physics': {'has_gravity': False}, 'minecraft:rideable': {'seat_count': 1, 'family_types': ['player'], 'seats': {'position': [0, 0, 0]}}, **M.STILL},
        {'materials': {'default': 'entity_alphatest'}, 'textures': {'default': 'textures/entity/arms/parachute'}, 'geometry': {'default': 'geometry.ls.parachute'}, 'render_controllers': ['controller.render.default'], 'animations': {'open': 'animation.ls.arms.parachute'}, 'scripts': {'animate': ['open']}})
    # the parts of the turrets that turn
    anims['animation.ls.arms.turret'] = {'loop': True, 'bones': {'head': {'rotation': ["q.property('ls:pitch')", 0, 0]}}}
    for n in ('sniper_turret', 'machine_gun_turret'):
        bs = D.SHAPES[n + '_head']
        tex = sorted({b[2] for b in bs})
        sheet(tex, f'textures/entity/arms/{n}_head')
        models.append(M.geometry(n + '_head', 16 * len(tex), 16, [{'name': 'head', 'pivot': [0, 12, 0], 'cubes': sheet_cubes(bs, tex)}], 3))
        M.entity(n + '_head', {'minecraft:collision_box': {'width': .2, 'height': .2}, 'minecraft:health': {'value': 20, 'max': 20}, 'minecraft:physics': {'has_gravity': False, 'has_collision': False}, 'minecraft:persistent': {}, **M.STILL},
            {'materials': {'default': 'entity_alphatest'}, 'textures': {'default': f'textures/entity/arms/{n}_head'}, 'geometry': {'default': f'geometry.ls.{n}_head'}, 'render_controllers': ['controller.render.default'], 'animations': {'aim': 'animation.ls.arms.turret'}, 'scripts': {'animate': ['aim']}},
            props={'ls:pitch': {'type': 'float', 'range': [-90.0, 90.0], 'default': 0.0, 'client_sync': True}})
        M.lang[f'entity.ls:{n}_head.name'] = D.BLOCK_NAMES[n]
    M.lang['entity.ls:parachute.name'] = N['parachute']


def blocks(block, skins, low, every_):
    """The traps and what else is put down."""
    def turned(offset): return {'minecraft:placement_direction': {'enabled_states': ['minecraft:cardinal_direction'], 'y_rotation_offset': offset}}
    TURN = [{'condition': f"q.block_state('minecraft:cardinal_direction') == '{d}'", 'components': {'minecraft:transformation': {'rotation': [0, a, 0]}}} for d, a in (('west', 90), ('south', 180), ('east', -90))]
    look = lambda n, *more: {'minecraft:geometry': 'geometry.ls.' + n, 'minecraft:material_instances': skins(n, *more)}
    sel = lambda o, s: {'minecraft:selection_box': {'origin': o, 'size': s}}
    solid = lambda o, s: {**sel(o, s), 'minecraft:collision_box': {'origin': o, 'size': s}}
    ground = {'minecraft:placement_filter': {'conditions': [{'allowed_faces': ['up']}]}}
    sprung = lambda n: [{'condition': "q.block_state('ls:set') == false", 'components': {'minecraft:geometry': f'geometry.ls.{n}'}}]
    set_ = {'ls:set': [True, False]}
    block('mortar', {**look('mortar'), 'minecraft:map_color': '#5c6470', **solid([-5, 0, -5], [10, 16, 13]), **ground, 'minecraft:destructible_by_mining': {'seconds_to_destroy': 2}, 'ls:mortar': {}}, {'ls:far': [2, 1, 3, 4, 5, 6]}, TURN, turned(0))
    block('claymore', {**look('claymore'), 'minecraft:map_color': '#54603a', **low(12), **sel([-7, 0, -3], [14, 12, 6]), **every_(4), 'ls:claymore': {}}, {'ls:wait': list(range(11))}, TURN, turned(0))
    block('stakes', {**look('stakes'), 'minecraft:map_color': '#8f7748', **low(14), **every_(3), 'ls:stakes': {}}, None, TURN, turned(0))
    block('deadfall', {**look('deadfall', 'deadfall_down'), 'minecraft:map_color': '#707070', **low(11), **every_(4), 'ls:deadfall': {}}, set_, TURN + sprung('deadfall_down'), turned(180))
    block('snare', {**look('snare', 'snare_sprung'), 'minecraft:map_color': '#8f7748', **low(4), **every_(4), 'ls:snare': {}}, set_, TURN + sprung('snare_sprung'), turned(180))
    block('rabbit_snare', {**look('rabbit_snare', 'rabbit_snare_sprung'), 'minecraft:map_color': '#8f7748', **low(11), **every_(4), 'ls:rabbit_snare': {}}, set_, TURN + sprung('rabbit_snare_sprung'), turned(180))
    block('pit_cover', {**look('pit_cover'), 'minecraft:map_color': '#4a7a2c', **solid([-8, 13, -8], [16, 3, 16]), **every_(4), 'ls:pit_cover': {}})
    block('c4_door_charge', {**look('c4_door_charge'), 'minecraft:map_color': '#c4a878', **sel([-5, 3, 3], [10, 10, 5]), 'minecraft:collision_box': False, **every_(20), 'ls:c4_door_charge': {}}, {'ls:left': [0, 4, 3, 2, 1]},
        [{'condition': f"q.block_state('minecraft:block_face') == '{d}'", 'components': {'minecraft:transformation': {'rotation': a}}} for d, a in (('west', [0, 90, 0]), ('south', [0, 180, 0]), ('east', [0, -90, 0]), ('up', [90, 0, 0]), ('down', [-90, 0, 0]))],
        {'minecraft:placement_position': {'enabled_states': ['minecraft:block_face']}})
    for n in ('sniper_turret', 'machine_gun_turret'):
        # In the pocket one sees all of it, on the ground only the legs: the rest is alive.
        block(n, {**look(n), 'minecraft:item_visual': {'geometry': f'geometry.ls.{n}_whole', 'material_instances': skins(n, n + '_head')}, 'minecraft:map_color': '#5c6470', **solid([-5, 0, -5], [10, 16, 10]), **ground, 'minecraft:destructible_by_mining': {'seconds_to_destroy': 3}, **every_(20), 'ls:turret': {}})


TIPS = dict(tactical_crossbow='Hold use until it is loaded, let go, and use it again to shoot. Loads in half the time of the game\'s own and shoots harder. Use the Gunsmith Table with it in your hand to put a sight on it',
    riot_shield='Hold it in either hand and sneak: it stops everything that comes from the front', ammo_box='Use it to put all your ammo in or take it out. It holds 1728 rounds, and guns, launchers and turrets load straight out of it',
    parachute='Carry it anywhere. Jump while you fall and it opens. Look where you want to go, and sneak to let go',
    mortar='Points where you look when you put it down. Use it to set the distance, 10 to 60 blocks, sneak to set it back. Use it with any bomb you can throw to fire')
CHAPTERS = [('Weapons', ['tactical_crossbow', 'taser', 'tranquilizer_gun', 'tranquilizer_dart', 'bola', 'mortar']), ('Bombs and traps', ['claymore', 'c4_door_charge', 'deadfall', 'snare', 'rabbit_snare', 'pit_cover', 'stakes']),
    ('Armor', ['bulletproof_vest', 'combat_helmet', 'riot_shield', 'night_vision_goggles']), ('Turrets and tools', ['sniper_turret', 'machine_gun_turret', 'grappling_hook', 'parachute', 'ammo_box'])]
