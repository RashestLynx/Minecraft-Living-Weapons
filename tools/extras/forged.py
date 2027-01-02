"""The older weapons and armor that came from the Stone Age Mod, for both games: names, numbers and recipes, and the files made from them.
Their pictures were drawn there and lie under java/. python tools/extras/forged.py"""
import json, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import java as J
from java import AS, DA, RES, ROOT, wr

BP, RP = ROOT + '/bedrock/behavior/', ROOT + '/bedrock/resource/'
ls, mc = (lambda n: 'living_seasons:' + n), (lambda n: 'minecraft:' + n)
STICK, STRING, LEATHER, BONE, PLANKS, WOOL = mc('stick'), mc('string'), mc('leather'), mc('bone'), '#minecraft:planks', '#minecraft:wool'
PARTS = ('helmet', 'chestplate', 'leggings', 'boots')
# name, ingot, uses, how much harder it hits, how well it takes enchanting
METALS = {m[0]: m for m in (('copper', mc('copper_ingot'), 220, 1.5, 10), ('bronze', ls('bronze_ingot'), 420, 2.5, 13), ('bismuth_bronze', ls('bismuth_bronze_ingot'), 480, 2.5, 13),
    ('black_bronze', ls('black_bronze_ingot'), 560, 2.8, 16), ('iron', mc('iron_ingot'), 250, 2, 14), ('steel', ls('steel_ingot'), 1100, 3, 12))}
STRONG = ('bismuth_bronze', 'black_bronze', 'steel')
title = lambda n: n.replace('_', ' ').title()

# ------------------------------------------------------------------ weapons
# name: (damage on Bedrock, uses, repaired with, enchanting, kind, seconds a swing on Bedrock, how fast it cuts wood)
ARMS, NAMES, TIPS, SHAPED, SHAPELESS = {}, {}, {}, {}, {}


def arm(n, damage, uses, fix, magic, kind, pattern, key, tip, wait=0, wood=0, name=None):
    ARMS[n], NAMES[n], TIPS[n] = (damage, uses, fix, magic, kind, wait, wood), name or title(n), tip
    SHAPED[n] = (pattern, key, 1)


F, C = mc('flint'), mc('cobblestone')
KNIFE, AXE, SWORD, HAMMER, SPEAR = [' X', '/ '], ['XX', 'X/', ' /'], ['X', 'X', '/'], ['XXX', 'X/X', ' / '], ['  X', ' / ', '/  ']
T_KNIFE, T_AXE, T_SWORD, T_HAMMER, T_SPEAR = 'Quick and light', 'Hits hard and fells trees', 'A good blade', 'Slow, and hits hard', 'Stab with it, or hold use and let go to throw it'
arm('flint_knife', 3, 80, F, 5, 'sword', KNIFE, {'X': F, '/': STICK}, T_KNIFE)
arm('stone_knife', 2, 50, C, 5, 'sword', KNIFE, {'X': C, '/': STICK}, T_KNIFE)
for m, i, uses, bonus, magic in METALS.values(): arm(m + '_knife', int(2 + bonus), uses, i, magic, 'sword', KNIFE, {'X': i, '/': STICK}, T_KNIFE)
arm('bronze_sword', 6, 230, ls('bronze_ingot'), 14, 'sword', SWORD, {'X': ls('bronze_ingot'), '/': STICK}, T_SWORD)
for m in STRONG: _, i, uses, bonus, magic = METALS[m]; arm(m + '_blade', int(4 + bonus), uses, i, magic, 'sword', SWORD, {'X': i, '/': STICK}, T_SWORD)
arm('flint_axe', 4, 80, F, 5, 'axe', AXE, {'X': F, '/': STICK}, T_AXE, wood=3)
arm('bronze_axe', 5, 230, ls('bronze_ingot'), 14, 'axe', AXE, {'X': ls('bronze_ingot'), '/': STICK}, T_AXE, wood=5)
for m, d, w in (('bismuth_bronze', 8, 7), ('black_bronze', 8, 7), ('steel', 9, 8)): _, i, uses, bonus, magic = METALS[m]; arm(m + '_axe', d, uses, i, magic, 'axe', AXE, {'X': i, '/': STICK}, T_AXE, 1, w)
for m, i, uses, bonus, magic in METALS.values(): arm(m + '_hammer', int(6 + bonus), uses, i, magic, 'heavy', HAMMER, {'X': i, '/': STICK}, T_HAMMER, 1.25)
arm('flint_spear', 4, 70, F, 5, 'spear', SPEAR, {'X': F, '/': STICK}, T_SPEAR)
for m in ('bismuth_bronze', 'black_bronze'): _, i, uses, bonus, magic = METALS[m]; arm(m + '_spear', int(4 + bonus), uses, i, magic, 'spear', SPEAR, {'X': i, '/': STICK}, T_SPEAR)
arm('wooden_club', 4, 59, PLANKS, 15, 'heavy', [' P', 'P '], {'P': PLANKS}, 'Better than bare hands')
arm('fang_dagger', 5, 160, BONE, 5, 'sword', ['B', 'S', '/'], {'B': BONE, 'S': STRING, '/': STICK}, 'The quickest of them all')
arm('tusk_club', 9, 240, mc('bone_block'), 5, 'heavy', ['B', 'S', '/'], {'B': mc('bone_block'), 'S': STRING, '/': STICK}, 'Very slow, and hits very hard', 1.1)
# What is hurt by a thrown one: 4, and what its tip adds.
THROWN = {'flint_spear': 4.5, 'bismuth_bronze_spear': 6.5, 'black_bronze_spear': 6.8}
ARROWS = [m + '_arrow' for m in METALS]
for m, i, *_ in METALS.values(): NAMES[m + '_arrow'], TIPS[m + '_arrow'], SHAPED[m + '_arrow'] = title(m) + ' Arrow', 'Hits harder than a flint arrow' if m != 'copper' else 'A little better than a flint arrow', (['X', '/', 'F'], {'X': i, '/': STICK, 'F': mc('feather')}, 4)
NAMES.update(longbow='Longbow', recurve_bow='Recurve Bow', sling='Sling', loose_stone='Loose Stone', wooden_shield='Wooden Shield', banded_shield='Banded Shield', scout_drone='Scout Drone', catapult='Catapult')
TIPS.update(longbow='Shoots a fifth faster than a bow', recurve_bow='Shoots two fifths faster than a bow', sling='Hold use and let go. Needs Loose Stones', loose_stone='For the Sling. Pick it up again', wooden_shield='Hold it up to stop what comes from the front', banded_shield='Like a wooden one, and lasts much longer',
    scout_drone='Flies up and tells you which enemies are around', catapult='Use it with cobblestone, TNT or a fire charge. Look up to throw further')
SHAPED.update(longbow=([' PS', 'P S', ' PS'], {'P': PLANKS, 'S': STRING}, 1), recurve_bow=([' LS', 'BHS', ' LS'], {'L': LEATHER, 'S': STRING, 'B': ls('longbow'), 'H': BONE}, 1), wooden_shield=(['P/P', 'PPP', ' P '], {'P': PLANKS, '/': STICK}, 1),
    catapult=(['IC ', 'PPP', 'O O'], {'I': mc('iron_ingot'), 'P': PLANKS, 'O': '#minecraft:logs', 'C': STRING}, 1), scout_drone=(['PAP', 'ABA', 'PSP'], {'P': ls('plastic'), 'A': ls('aluminum_ingot'), 'B': ls('battery'), 'S': ls('silicon')}, 1))
SHAPELESS.update(sling=([LEATHER, STRING], 1), loose_stone=([C], 4), banded_shield=([ls('wooden_shield'), mc('iron_ingot'), mc('iron_ingot'), LEATHER], 1))

# ------------------------------------------------------------------ armor
# name: (how it is called, its four values, durability, enchanting, repaired with, what it does, its four recipes, what goes in)
SETS = {}
PLATE = (['XXX', 'X X'], ['X X', 'XXX', 'XXX'], ['XXX', 'X X', 'X X'], ['X X', 'X X'])
CHAIN = (['XLX', 'X X'], ['X X', 'LXL', 'XXX'], ['XLX', 'X X', 'L L'], ['X X', 'L L'])
SCALE = (['XXX', 'XWX'], ['XWX', 'XXX', 'XXX'], ['XXX', 'X X', 'XWX'], ['X X', 'XWX'])
WICKER = (['/S/', '/ /'], ['/ /', '/S/', '/S/'], ['/S/', '/ /', '/ /'], ['S S', '/ /'])
KNIGHT = (['IGI', 'ILI'], ['ILI', 'IGI', 'III'], ['IGI', 'ILI', 'I I'], ['IGI', 'L L'])
SETS['wicker'] = ('Wicker', (1, 2, 2, 1), 4, 5, STICK, 'Woven twigs. Better than nothing', WICKER, {'/': STICK, 'S': STRING})
for m, v, d in (('bronze', (2, 5, 4, 2), 17), ('bismuth_bronze', (2, 5, 4, 2), 18), ('black_bronze', (2, 6, 4, 2), 20), ('steel', (3, 7, 6, 3), 28)): SETS[m] = (title(m), v, d, 9, METALS[m][1], 'Solid plates', PLATE, {'X': METALS[m][1]})
for m, i, uses, *_ in METALS.values():
    k = 2 if m == 'steel' else 0 if m == 'copper' else 1
    SETS[m + '_chain'] = (title(m) + ' Chain', (1 + k // 2, 3 + k, 3 + k // 2, 1), 8 + uses // 60, 9, i, 'Light, and takes little metal', CHAIN, {'X': i, 'L': LEATHER})
    SETS[m + '_scale'] = (title(m) + ' Scale', (2 + k // 2, 5 + k, 4 + k, 1 + k), 12 + uses // 45, 9, i, 'Scales sewn onto wool. Stronger than plates', SCALE, {'X': i, 'W': WOOL})
SETS['knight'] = ('Knight', (3, 7, 5, 3), 22, 10, mc('iron_ingot'), 'Stronger than iron', KNIGHT, {'I': mc('iron_ingot'), 'G': mc('gold_ingot'), 'L': LEATHER})
CALLED = dict(knight_chestplate='Knight Breastplate', knight_leggings='Knight Leg Armor')
WEAR = []
for s, (name, _, _, _, _, tip, shapes, key) in SETS.items():
    for p, rows in zip(PARTS, shapes):
        n = f'{s}_{p}'
        WEAR.append(n)
        NAMES[n], TIPS[n] = CALLED.get(n, f'{name} {p.title()}'), tip
        SHAPED[n] = (rows, {c: v for c, v in key.items() if any(c in r for r in rows)}, 1)

# The two mixes that were not here yet: how many of what, makes how many, color on a map
MIXES = dict(black_bronze=('Black Bronze', [(mc('copper_ingot'), 6), (ls('silver_ingot'), 1), (mc('gold_ingot'), 1)], 8, '#54424f'), bismuth_bronze=('Bismuth Bronze', [(mc('copper_ingot'), 3), (ls('zinc_ingot'), 1), (ls('bismuth_ingot'), 1)], 5, '#b8ac5c'))
MIX_TEXT = {n: ', '.join(f"{k} {v.split(':')[1].replace('_ingot', '')}" for v, k in m[1]) for n, m in MIXES.items()}
SAYS = {'living_seasons.sling.empty': 'Needs Loose Stones', 'living_seasons.catapult.needs': 'Use it with cobblestone, stone, TNT or a fire charge', 'living_seasons.catapult.winding': 'It is still being wound up', 'living_seasons.scout.roof': 'The drone needs open sky', 'living_seasons.scout.clear': 'No enemies within %s blocks',
    'living_seasons.scout.enemies': 'Enemies within %s blocks: %s', 'living_seasons.scout.one': '%s, %s blocks %s', **{'living_seasons.scout.' + k: v for k, v in dict(n='north', ne='northeast', e='east', se='southeast', s='south', sw='southwest', w='west', nw='northwest').items()}}


def rd(p):
    return json.load(open(p, encoding='utf8'))


def tag(path, names):
    p = RES + f'data/{path}.json'
    o = rd(p) if os.path.exists(p) else {'replace': False, 'values': []}
    o['values'] += [ls(n) for n in names if ls(n) not in o['values']]
    wr(p, o)


def first(things):
    return next((v for v in things if v[0] != '#' and v not in (STICK, STRING, LEATHER)), next((v for v in things if v[0] != '#'), STICK))


def java():
    for n, (rows, key, k) in SHAPED.items():
        wr(DA + f'recipe/{n}.json', {'type': 'minecraft:crafting_shaped', 'category': 'misc' if n == 'catapult' else 'equipment', 'pattern': rows, 'key': key, 'result': {'count': k, 'id': ls(n)}})
        J.unlock(n, first(list(key.values())))
    for n, (parts, k) in SHAPELESS.items():
        wr(DA + f'recipe/{n}.json', {'type': 'minecraft:crafting_shapeless', 'category': 'equipment', 'ingredients': parts, 'result': {'count': k, 'id': ls(n)}})
        J.unlock(n, first(parts))
    of = lambda *kinds: [n for n, a in ARMS.items() if a[4] in kinds]
    tag('minecraft/tags/item/swords', of('sword'))
    tag('minecraft/tags/item/axes', of('axe'))
    tag('minecraft/tags/item/arrows', ARROWS)
    for t in ('weapon', 'melee_weapon', 'sharp_weapon', 'fire_aspect', 'durability'): tag('minecraft/tags/item/enchantable/' + t, of('heavy', 'spear'))
    tag('minecraft/tags/item/enchantable/bow', ['longbow', 'recurve_bow'])
    tag('minecraft/tags/item/enchantable/durability', ['longbow', 'recurve_bow', 'sling', 'wooden_shield', 'banded_shield', 'scout_drone'])
    for p, t in zip(PARTS, ('head', 'chest', 'leg', 'foot')): tag(f'minecraft/tags/item/{t}_armor', [n for n in WEAR if n.endswith(p)])
    fix = {**{'forged/' + n: a[2] for n, a in ARMS.items()}, **{'forged/' + s: v[4] for s, v in SETS.items()}}
    for n, v in fix.items(): wr(DA + f'tags/item/repairs/{n}.json', {'values': [v]})
    tag('minecraft/tags/block/mineable/axe', ['catapult'])
    wr(DA + 'loot_table/blocks/catapult.json', {'type': 'minecraft:block', 'pools': [{'rolls': 1, 'entries': [{'type': 'minecraft:item', 'name': ls('catapult')}], 'conditions': [{'condition': 'minecraft:survives_explosion'}]}]})
    # the mixes and their blocks are like bronze
    for m in MIXES:
        for p in (AS + 'blockstates/{}_block.json', AS + 'items/{}_block.json', AS + 'models/block/{}_block.json', DA + 'recipe/{}_block.json', DA + 'recipe/{}_ingot_from_block.json', DA + 'advancement/recipes/{}_block.json', DA + 'advancement/recipes/{}_ingot_from_block.json', DA + 'loot_table/blocks/{}_block.json'):
            wr(p.format(m), json.loads(open(p.format('bronze'), encoding='utf8').read().replace('bronze', m)))
    tag('minecraft/tags/block/mineable/pickaxe', [m + '_block' for m in MIXES])
    tag('minecraft/tags/block/needs_stone_tool', [m + '_block' for m in MIXES])
    p = DA + 'recipe/metal_handbook.json'
    o = rd(p)
    pages = o['result']['components']['minecraft:written_book_content']['pages']
    page = '\n\n'.join(f'{MIXES[m][0]}\n{MIX_TEXT[m]}, makes {MIXES[m][2]}' for m in sorted(MIXES))
    if page not in pages: pages.insert(next(i for i, q in enumerate(pages) if q.startswith('Alnico')) + 1, page)
    wr(p, o)
    p = AS + 'lang/en_us.json'
    o = rd(p)
    o.update({f"{'block' if n == 'catapult' else 'item'}.living_seasons.{n}": v for n, v in NAMES.items()})
    o.update({'living_seasons.tip.' + n: v for n, v in TIPS.items()})
    o.update({f'item.living_seasons.{m}_ingot': v[0] + ' Ingot' for m, v in MIXES.items()})
    o.update({f'block.living_seasons.{m}_block': 'Block of ' + v[0] for m, v in MIXES.items()})
    o.update(SAYS)
    o.update({'itemGroup.living_seasons.forged': 'Living Weapons: Blades, Bows and Armor', 'entity.living_seasons.hurled': 'Spear', 'entity.living_seasons.catapult_stone': 'Catapult Stone', 'entity.living_seasons.flying_drone': 'Scout Drone'})
    wr(p, o)


# ------------------------------------------------------------------ Bedrock

ident = lambda v: v.replace('living_seasons:', 'ls:')
what = lambda v: {'tag': v[1:]} if v[0] == '#' else {'item': ident(v)}
WOODS = ['minecraft:%s_planks' % w for w in 'oak spruce birch jungle acacia dark_oak mangrove cherry pale_oak bamboo crimson warped'.split()]


def bedrock():
    lang, items, terrain = {}, {}, {}
    picture = lambda n: 'textures/items/forged/' + n

    def pic(n, to=None):
        p = RP + (to or picture(n)) + '.png'
        os.makedirs(os.path.dirname(p), exist_ok=True)
        shutil.copyfile(AS + f'textures/item/{n}.png', p)
        if not to: items['ls_' + n] = {'textures': picture(n)}

    def item(n, comps, cat='equipment', folder='forged'):
        lang['item.ls:' + n] = NAMES.get(n) or MIXES[n[:-6]][0] + ' Ingot'
        wr(BP + f'items/{folder}/{n}.json', {'format_version': '1.21.120', 'minecraft:item': {'description': {'identifier': 'ls:' + n, 'menu_category': {'category': cat}}, 'components': {'minecraft:icon': 'ls_' + n, 'minecraft:display_name': {'value': 'item.ls:' + n}, **comps}}})

    fix = lambda v: {'minecraft:repairable': {'repair_items': [{'items': WOODS if v == PLANKS else [ident(v)], 'repair_amount': 'query.max_durability * 0.25'}]}}
    lasts = lambda uses: {'minecraft:max_stack_size': 1, 'minecraft:durability': {'max_durability': uses, 'damage_chance': {'min': 0, 'max': 100}}}
    tags = lambda *t: {'minecraft:tags': {'tags': ['minecraft:' + x for x in t]}}
    # as in hand
    for n, (damage, uses, v, magic, kind, wait, wood) in ARMS.items():
        pic(n)
        o = {**lasts(uses), **fix(v), 'minecraft:hand_equipped': True, 'minecraft:can_destroy_in_creative': False, 'minecraft:damage': {'value': damage}, 'minecraft:enchantable': {'slot': 'axe' if kind == 'axe' else 'sword', 'value': magic}, **tags(*{'sword': ('is_sword', 'is_tool'), 'axe': ('is_axe', 'is_tool')}.get(kind, ('is_tool',)))}
        if wait: o.update({'minecraft:cooldown': {'category': 'ls_melee', 'duration': wait, 'type': 'attack'}, 'minecraft:swing_duration': {'value': wait}})
        if wood: o['minecraft:digger'] = {'use_efficiency': True, 'destroy_speeds': [{'block': {'tags': "q.any_tag('minecraft:is_axe_item_destructible', 'wood', 'log')"}, 'speed': wood}]}
        if kind == 'spear': o.update({'minecraft:use_modifiers': {'use_duration': 72000, 'movement_modifier': .5}, 'minecraft:use_animation': 'spear'})
        item(n, o)
    # arrows, and what shoots them
    load = lambda a, free=False: {'item': a, 'search_inventory': True, 'use_offhand': True, 'use_in_creative': free}
    for n in ARROWS:
        pic(n)
        item(n, {'minecraft:max_stack_size': 64, 'minecraft:projectile': {'projectile_entity': 'ls:' + n}, **tags('arrow')}, 'items')
        hurt = [4, 7] if n == 'steel_arrow' else [3.5, 6.5] if n == 'iron_arrow' else [3, 6]
        wr(BP + f'entities/forged/{n}.json', {'format_version': '1.21.100', 'minecraft:entity': {'description': {'identifier': 'ls:' + n, 'is_spawnable': False, 'is_summonable': True, 'runtime_identifier': 'minecraft:arrow'}, 'components': {**BOX, 'minecraft:projectile': {'on_hit': {'impact_damage': {'damage': hurt, 'knockback': True, 'semi_random_diff_damage': True, 'destroy_on_hit': True}, 'stick_in_ground': {'shake_time': .35}, 'arrow_effect': {}},
            'power': 3, 'gravity': .05, 'inertia': .99, 'liquid_inertia': .6, 'uncertainty_base': 1, 'uncertainty_multiplier': 0, 'offset': [0, -.1, 0], 'anchor': 1, 'hit_sound': 'bow.hit', 'should_bounce': True}}}})
        client(n, {'materials': {'default': 'arrow'}, 'textures': {'default': 'textures/entity/arrows'}, 'geometry': {'default': 'geometry.arrow'}, 'animations': {'move': 'animation.arrow.move'}, 'scripts': {'pre_animation': ['variable.shake = query.shake_time - query.frame_alpha;', 'variable.shake_power = variable.shake > 0.0 ? -Math.sin(variable.shake * 200.0) * variable.shake : 0.0;'], 'animate': ['move']}, 'render_controllers': ['controller.render.arrow']})
        lang[f'entity.ls:{n}.name'] = NAMES[n]
    for n, uses in (('longbow', 520), ('recurve_bow', 800)):
        for q in ('', '_pulling_0', '_pulling_1', '_pulling_2'): pic(n + q)
        item(n, {**lasts(uses), **fix(STICK if n == 'longbow' else BONE), 'minecraft:hand_equipped': True, 'minecraft:can_destroy_in_creative': False, 'minecraft:shooter': {'ammunition': [load('ls:' + a) for a in ARROWS] + [load('minecraft:arrow', True)], 'max_draw_duration': 1.0, 'charge_on_draw': False, 'scale_power_by_draw_duration': True},
            'minecraft:use_modifiers': {'use_duration': 72000, 'movement_modifier': .35}, 'minecraft:use_animation': 'bow', 'minecraft:enchantable': {'slot': 'bow', 'value': 1}, **tags('is_tool')})
        wr(RP + f'attachables/forged/{n}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {'identifier': 'ls:' + n, 'materials': {'default': 'entity_alphatest', 'enchanted': 'entity_alphatest_glint'}, 'textures': {'default': picture(n), **{f'bow_pulling_{i}': picture(f'{n}_pulling_{i}') for i in range(3)}, 'enchanted': 'textures/misc/enchanted_item_glint'},
            'geometry': {'default': 'geometry.bow_standby', **{f'bow_pulling_{i}': f'geometry.bow_pulling_{i}' for i in range(3)}}, 'animations': {'wield': 'animation.bow.wield', 'wield_first_person_pull': 'animation.bow.wield_first_person_pull'},
            'scripts': {'pre_animation': ['v.charge_amount = math.clamp((q.main_hand_item_max_duration - (q.main_hand_item_use_duration - q.frame_alpha + 1.0)) / 10.0, 0.0, 1.0f);'], 'animate': ['wield', {'wield_first_person_pull': 'q.main_hand_item_use_duration > 0.0f && c.is_first_person'}]}, 'render_controllers': ['controller.render.bow']}}})
    for n in ('sling', 'loose_stone', 'scout_drone'): pic(n)
    # On Java the shields are shapes. Their flat pictures for Bedrock came ready made.
    for n in ('wooden_shield', 'banded_shield'): items['ls_' + n] = {'textures': picture(n)}
    item('sling', {**lasts(160), **fix(LEATHER), 'minecraft:hand_equipped': True, 'minecraft:use_modifiers': {'use_duration': 72000, 'movement_modifier': .5}, 'minecraft:use_animation': 'bow', **tags('is_tool')})
    item('loose_stone', {'minecraft:max_stack_size': 64}, 'items')
    for n, uses, v in (('wooden_shield', 130, PLANKS), ('banded_shield', 480, mc('iron_ingot'))): item(n, {**lasts(uses), **fix(v), 'minecraft:use_modifiers': {'use_duration': 72000, 'movement_modifier': .3}, 'minecraft:use_animation': 'block', 'minecraft:allow_off_hand': True, **tags('is_tool')})
    item('scout_drone', {**lasts(60), **fix(ls('plastic'))})
    # what flies
    still = {'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False}, 'minecraft:conditional_bandwidth_optimization': {}}
    def flies(n, comps, props=None, family='inanimate'):
        d = {'identifier': 'ls:' + n, 'is_spawnable': False, 'is_summonable': True}
        if props: d['properties'] = props
        wr(BP + f'entities/forged/{n}.json', {'format_version': '1.21.100', 'minecraft:entity': {'description': d, 'components': {'minecraft:type_family': {'family': [family]}, **comps, **still}}})
    shot = lambda g, hit, **more: {'on_hit': hit, 'power': 1.6, 'gravity': g, 'inertia': .99, 'liquid_inertia': .6, 'uncertainty_base': 0, 'uncertainty_multiplier': 0, 'offset': [0, -.1, 0], 'anchor': 1, **more}
    small = {'minecraft:collision_box': {'width': .25, 'height': .25}, 'minecraft:physics': {}}
    SPEARS = list(THROWN)
    flies('hurled_spear', {**small, 'minecraft:persistent': {}, 'minecraft:projectile': shot(.05, {'stick_in_ground': {'shake_time': .35}}, hit_sound='item.trident.hit')}, {'ls:kind': {'type': 'int', 'range': [0, len(SPEARS) - 1], 'default': 0, 'client_sync': True}})
    flies('sling_stone', {**small, 'minecraft:projectile': shot(.03, {'stick_in_ground': {'shake_time': 0}}, hit_sound='hit.stone')})
    flies('catapult_stone', {'minecraft:collision_box': {'width': .6, 'height': .6}, 'minecraft:physics': {}, 'minecraft:projectile': shot(.05, {'stick_in_ground': {'shake_time': 0}}, offset=[0, 0, 0])})
    flies('flying_drone', {'minecraft:collision_box': {'width': .6, 'height': .3}, 'minecraft:physics': {'has_gravity': False, 'has_collision': False}, 'minecraft:health': {'value': 1, 'max': 1}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]}})
    client('hurled_spear', {'materials': {'default': 'entity_alphatest'}, 'textures': {n if i else 'default': 'textures/entity/forged/' + n for i, n in enumerate(SPEARS)}, 'geometry': {'default': 'geometry.ls.hurled_spear'}, 'animations': {'move': 'animation.ls.hurled_spear'}, 'scripts': {'animate': ['move']}, 'render_controllers': ['controller.render.ls_hurled_spear']})
    client('sling_stone', {'materials': {'default': 'snowball'}, 'textures': {'default': picture('loose_stone')}, 'geometry': {'default': 'geometry.item_sprite'}, 'animations': {'flying': 'animation.actor.billboard'}, 'scripts': {'animate': ['flying']}, 'render_controllers': ['controller.render.item_sprite']})
    client('catapult_stone', {'materials': {'default': 'entity_alphatest'}, 'textures': {'default': 'textures/blocks/cobblestone'}, 'geometry': {'default': 'geometry.ls.catapult_stone'}, 'animations': {'rolls': 'animation.ls.catapult_stone.rolls'}, 'scripts': {'animate': ['rolls']}, 'render_controllers': ['controller.render.default']})
    client('flying_drone', {'materials': {'default': 'entity_alphatest'}, 'textures': {'default': 'textures/entity/forged/flying_drone'}, 'geometry': {'default': 'geometry.ls.flying_drone'}, 'animations': {'spins': 'animation.ls.flying_drone.spins'}, 'scripts': {'animate': ['spins']}, 'render_controllers': ['controller.render.default']})
    wr(RP + 'models/entity/ls_hurled_spear.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [{'description': {'identifier': 'geometry.ls.hurled_spear', 'texture_width': 16, 'texture_height': 16, 'visible_bounds_width': 3, 'visible_bounds_height': 3, 'visible_bounds_offset': [0, 1, 0]},
        'bones': [{'name': 'body', 'pivot': [0, 0, 0]}, {'name': 'picture', 'parent': 'body', 'pivot': [0, 0, 0], 'rotation': [-45, 0, 0], 'cubes': [{'origin': [0, -8, -8], 'size': [0, 16, 16], 'uv': {'east': {'uv': [0, 0], 'uv_size': [16, 16]}, 'west': {'uv': [16, 0], 'uv_size': [-16, 16]}}}]}]}]})
    wr(RP + 'animations/ls_hurled_spear.animation.json', {'format_version': '1.8.0', 'animations': {'animation.ls.hurled_spear': {'loop': True, 'bones': {'body': {'rotation': ['-q.target_x_rotation', '-q.target_y_rotation', 0], 'scale': 1.3}}}}})
    wr(RP + 'render_controllers/ls_hurled_spear.json', {'format_version': '1.8.0', 'render_controllers': {'controller.render.ls_hurled_spear': {'arrays': {'textures': {'Array.looks': ['Texture.default' if not i else 'Texture.' + n for i, n in enumerate(SPEARS)]}}, 'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ["Array.looks[q.property('ls:kind')]"]}}})
    lang.update({'entity.ls:hurled_spear.name': 'Spear', 'entity.ls:sling_stone.name': 'Loose Stone', 'entity.ls:catapult_stone.name': 'Catapult Stone', 'entity.ls:flying_drone.name': 'Scout Drone'})
    # worn
    LONG, SLOT, ENCHANT, LAYER = (11, 16, 15, 13), ('head', 'chest', 'legs', 'feet'), ('head', 'torso', 'legs', 'feet'), ('helmet', 'chest', 'leg', 'boot')
    for s, (_, values, d, magic, v, *_) in SETS.items():
        for k, part in enumerate(('humanoid', 'humanoid_leggings'), 1):
            to = RP + f'textures/models/armor/forged/{s}_{k}.png'
            os.makedirs(os.path.dirname(to), exist_ok=True)
            shutil.copyfile(AS + f'textures/entity/equipment/{part}/{s}.png', to)
        for i, p in enumerate(PARTS):
            n = f'{s}_{p}'
            pic(n)
            item(n, {'minecraft:max_stack_size': 1, 'minecraft:durability': {'max_durability': d * LONG[i]}, **fix(v), 'minecraft:wearable': {'slot': 'slot.armor.' + SLOT[i], 'protection': values[i]}, 'minecraft:enchantable': {'slot': 'armor_' + ENCHANT[i], 'value': magic}, **tags('is_armor')})
            wr(RP + f'attachables/forged/{n}.json', {'format_version': '1.8.0', 'minecraft:attachable': {'description': {'identifier': 'ls:' + n, 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'}, 'textures': {'default': f'textures/models/armor/forged/{s}_{2 if p == "leggings" else 1}', 'enchanted': 'textures/misc/enchanted_actor_glint'},
                'geometry': {'default': 'geometry.humanoid.armor.' + p}, 'scripts': {'parent_setup': f'variable.{LAYER[i]}_layer_visible = 0.0;'}, 'render_controllers': ['controller.render.armor']}}})
    # the catapult
    for t in ('beam', 'planks', 'iron', 'rope'): terrain['ls_ca_' + t] = {'textures': 'textures/blocks/forged/ca_' + t}
    skin = {'*': {'texture': 'ls_ca_beam', 'render_method': 'opaque'}, **{'ca_' + t: {'texture': 'ls_ca_' + t, 'render_method': 'opaque'} for t in ('beam', 'planks', 'iron', 'rope')}}
    wr(BP + 'blocks/forged/catapult.json', {'format_version': '1.21.120', 'minecraft:block': {'description': {'identifier': 'ls:catapult', 'menu_category': {'category': 'items'}, 'traits': {'minecraft:placement_direction': {'enabled_states': ['minecraft:cardinal_direction'], 'y_rotation_offset': 0}}, 'states': {'ls:thrown': [False, True]}},
        'components': {'minecraft:geometry': 'geometry.ls.catapult', 'minecraft:material_instances': skin, 'minecraft:display_name': 'tile.ls:catapult.name', 'minecraft:light_dampening': 0, 'minecraft:map_color': '#7f5a34', 'minecraft:destructible_by_explosion': {'explosion_resistance': 6},
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 2.5, 'item_specific_speeds': [{'item': {'tags': "q.any_tag('minecraft:is_axe')"}, 'destroy_speed': .625}]}, 'tag:minecraft:is_axe_item_destructible': {}, 'ls:catapult': {}, 'minecraft:tick': {'interval_range': [10, 10], 'looping': True}},
        'permutations': [{'condition': f"q.block_state('minecraft:cardinal_direction') == '{w}'", 'components': {'minecraft:transformation': {'rotation': [0, a, 0]}}} for w, a in (('west', 90), ('south', 180), ('east', 270))] + [{'condition': "q.block_state('ls:thrown')", 'components': {'minecraft:geometry': 'geometry.ls.catapult_thrown', 'minecraft:material_instances': skin}}]}})
    lang['tile.ls:catapult.name'] = 'Catapult'
    # the mixes, like bronze
    for m, (name, _, _, color) in MIXES.items():
        pic(m + '_ingot', f'textures/items/metals/{m}_ingot')
        items[f'ls_{m}_ingot'] = {'textures': f'textures/items/metals/{m}_ingot'}
        item(m + '_ingot', {'minecraft:max_stack_size': 64}, 'items', 'metals')
        shutil.copyfile(AS + f'textures/block/{m}_block.png', RP + f'textures/blocks/metals/{m}_block.png')
        terrain[f'ls_{m}_block'] = {'textures': f'textures/blocks/metals/{m}_block'}
        lang[f'tile.ls:{m}_block.name'] = 'Block of ' + name
        for p in ('blocks/metals/{}_block.json', 'recipes/metals/{}_block.json', 'recipes/metals/{}_ingot_from_block.json'): wr(BP + p.format(m), json.loads(open(BP + p.format('bronze'), encoding='utf8').read().replace('bronze', m).replace('#c98a3c', color)))
    # recipes
    for n, (rows, key, k) in SHAPED.items(): wr(BP + f'recipes/forged/{n}.json', {'format_version': '1.21.0', 'minecraft:recipe_shaped': {'description': {'identifier': 'ls:' + n}, 'tags': ['crafting_table'], 'unlock': [{'item': ident(first(list(key.values())))}], 'pattern': rows, 'key': {c: what(v) for c, v in key.items()}, 'result': {'item': 'ls:' + n, 'count': k}}})
    for n, (parts, k) in SHAPELESS.items(): wr(BP + f'recipes/forged/{n}.json', {'format_version': '1.21.0', 'minecraft:recipe_shapeless': {'description': {'identifier': 'ls:' + n}, 'tags': ['crafting_table'], 'unlock': [{'item': ident(first(parts))}], 'ingredients': [what(v) for v in parts], 'result': {'item': 'ls:' + n, 'count': k}}})
    for p, key, new in (('textures/item_texture.json', 'texture_data', items), ('textures/terrain_texture.json', 'texture_data', terrain), ('blocks.json', None, {'ls:catapult': {'sound': 'wood'}, **{f'ls:{m}_block': rd(RP + 'blocks.json')['ls:bronze_block'] for m in MIXES}})):
        o = rd(RP + p)
        (o[key] if key else o).update(new)
        wr(RP + p, o)
    for p in (RP + 'texts/en_US.lang', BP + 'texts/en_US.lang'):
        if not os.path.exists(p): continue
        s = open(p, encoding='utf8', newline='').read()
        nl = '\r\n' if '\r\n' in s else '\n'
        have = [l for l in s.splitlines() if l.split('=')[0] not in lang]
        if p.startswith(RP): open(p, 'w', encoding='utf8', newline='').write(nl.join(have + [f'{k}={v}' for k, v in lang.items()]) + nl)
    # the mixes of the furnace, and their pages
    p = BP + 'scripts/metals/table.js'
    raw = open(p, encoding='utf8', newline='').read()
    s = raw.replace('\r\n', '\n')
    for m, (name, needs, k, _) in reversed(MIXES.items()):
        row = f'  ["ls:{m}_ingot", {k}, {json.dumps([[ident(v), q] for v, q in needs])}, false],\n'
        if f'["ls:{m}_ingot"' not in s: s = s.replace('export const ALLOYS = [\n', 'export const ALLOYS = [\n' + row, 1)
        if f'"{name}",' not in s:
            before = ' [\n  "Brass",\n'
            assert before in s
            s = s.replace(before, ' ' + json.dumps([name, f'textures/items/metals/{m}_ingot', MIX_TEXT[m], k], indent=1).replace('\n', '\n ') + ',\n' + before, 1)
    open(p, 'w', encoding='utf8', newline='').write(s.replace('\n', '\r\n') if '\r\n' in raw else s)
    # the book
    word = lambda v: v.split(':')[1].replace('_ingot', '').replace('_', ' ')
    def shape(n):
        rows, key, _ = SHAPED[n]
        return '\n'.join(f"{('Top', 'Middle', 'Bottom')[i]}: {', '.join('-' if c == ' ' else word(key[c]) for c in r)}" for i, r in enumerate(rows))
    def page(n):
        k = SHAPED[n][2] if n in SHAPED else SHAPELESS[n][1]
        text = 'At the crafting table:\n\n' + shape(n) if n in SHAPED else 'At the crafting table, in any order:\n\n' + ', '.join(map(word, SHAPELESS[n][0]))
        return [NAMES[n], picture(n) if n != 'catapult' else 'textures/blocks/forged/ca_planks', f'{TIPS[n]}.\n\n{text}\n\nMakes {k}.\n']
    def suit(s):
        name, values, *_, tip, _, _ = SETS[s]
        return [name + ' Armor', picture(s + '_chestplate'), f'{tip}.\n\nAll four together: {sum(values)} armor. Iron has 15.\n\nAt the crafting table:\n\n' + '\n\n'.join(f"{NAMES[f'{s}_{p}']}\n{shape(f'{s}_{p}')}" for p in PARTS) + '\n']
    book = [['Blades, axes and clubs', picture('steel_blade'), [page(n) for n in ARMS]], ['Bows, slings and shields', picture('recurve_bow'), [page(n) for n in ('longbow', 'recurve_bow', *ARROWS, 'sling', 'loose_stone', 'wooden_shield', 'banded_shield', 'catapult', 'scout_drone')]], ['Old armor', picture('knight_helmet'), [suit(s) for s in SETS]]]
    os.makedirs(BP + 'scripts/forged', exist_ok=True)
    open(BP + 'scripts/forged/table.js', 'w', encoding='utf8', newline='\n').write('/** Made by a script, like the pictures: pages of the Gun Handbook, what spears do when thrown, and the arrows. */\nexport const SPEARS = ' + json.dumps({'ls:' + n: v for n, v in THROWN.items()}) + ';\nexport const ARROWS = ' + json.dumps(['ls:' + a for a in ARROWS]) + ';\nexport const CHAPTERS = [\n' + '\n'.join('  ' + json.dumps(c, ensure_ascii=False) + ',' for c in book) + '\n];\n')


BOX = {'minecraft:collision_box': {'width': .25, 'height': .25}, 'minecraft:physics': {}, 'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False}, 'minecraft:conditional_bandwidth_optimization': {}}


def client(n, c):
    wr(RP + f'entity/forged/{n}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': {'identifier': 'ls:' + n, **c}}})


if __name__ == '__main__':
    java()
    bedrock()
    print(len(ARMS), 'weapons,', len(WEAR), 'pieces of armor,', len(NAMES), 'things in all,', len(SHAPED) + len(SHAPELESS), 'recipes')
