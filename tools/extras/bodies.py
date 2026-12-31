"""Finds out how the mobs of Bedrock are put together, so that all of them can fall over. Reads the game that is installed and writes
bodies.json: only the names of the bones that hang on nothing, and the points they turn around. python tools/extras/bodies.py VANILLA_RESOURCE_PACKS"""
import glob, json, os, re, struct, sys


def loose(t):
    """The game's own files have comments, and commas too many."""
    t = re.sub(r'("(?:\\.|[^"\\])*")|//[^\n]*|/\*.*?\*/', lambda m: m[1] or '', t, flags=re.S)
    return json.loads(re.sub(r',(\s*[}\]])', r'\1', t), strict=False)


def archive(p):
    b = open(p, 'rb').read()
    n = struct.unpack_from('<I', b, 8)[0]
    for i in range(n):
        at = 16 + i * 256
        name = b[at + 1:at + 1 + b[at]].decode()
        off, size = struct.unpack_from('<II', b, at + 248)
        yield name, b[16 + n * 256 + off:16 + n * 256 + off + size].decode('utf-8-sig', 'replace')


def order(p):
    v = re.search(r'vanilla_([\d.]+)$', p)
    return tuple(map(int, v[1].split('.'))) if v else (0,)


if __name__ == '__main__':
    packs = sorted((p for p in glob.glob(sys.argv[1] + '/vanilla*') if re.search(r'vanilla(_[\d.]+)?$', p)), key=order)
    shapes, mobs, bad = {}, {}, []
    for p in packs:
        for a in glob.glob(p + '/__brarchive/**/*.brarchive', recursive=True):
            if not re.search(r'[/\\](models|entity)([/\\.])', a[len(p):]): continue
            for name, t in archive(a):
                try: o = loose(t)
                except ValueError: bad.append(name); continue
                if 'minecraft:client_entity' in o:
                    d = o['minecraft:client_entity']['description']
                    if isinstance(d.get('geometry'), dict): mobs[d['identifier']] = d['geometry']
                for g in o.get('minecraft:geometry', []):
                    if isinstance(g, dict): shapes[g['description']['identifier']] = (None, g.get('bones', []))
                for k, g in o.items():
                    if k.startswith('geometry.') and isinstance(g, dict): shapes[k.split(':')[0]] = (k.split(':')[1] if ':' in k else None, g.get('bones', []))

    def bones(k, seen=()):
        if k not in shapes or k in seen: return {}
        up, bs = shapes[k]
        all_ = bones(up, (*seen, k)) if up else {}
        for b in bs: all_[b['name']] = {**all_.get(b['name'], {}), **b}
        return all_

    def body(ids):
        """What hangs on nothing in the first shape, and in others as long as that does not hang on something in the first. And how wide and high it is."""
        roots, held, size = {}, set(), None
        for k in ids:
            bs = bones(k)
            have = {n.lower() for n in bs}
            free = {n: b.get('pivot', [0, 0, 0]) for n, b in bs.items() if (b.get('parent') or '').lower() not in have}
            for n, v in free.items():
                if n.lower() not in held and n.lower() not in {r.lower() for r in roots}: roots[n] = v
            held |= have
            cs = [c for b in bs.values() for c in b.get('cubes', []) if 'origin' in c and 'size' in c]
            if cs and not size: size = [max(max(abs(c['origin'][0]), abs(c['origin'][0] + c['size'][0])) for c in cs), max(c['origin'][1] + c['size'][1] for c in cs)]
        return [roots, size] if roots and size else None

    out = {}
    for m, g in sorted(mobs.items()):
        ids = sorted(((k != 'default', k, v) for k, v in g.items() if isinstance(v, str)))
        young = lambda k, v: 'baby' in (k + v).lower()
        grown, small = body([v for _, k, v in ids if not young(k, v)]), body([v for _, k, v in ids if young(k, v)])
        if grown and m.startswith('minecraft:'): out[m[10:]] = [grown, small] if small else [grown]
    open(os.path.dirname(os.path.abspath(__file__)) + '/bodies.json', 'w', newline='\n').write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in out.items()) + '\n}\n')
    print(len(out), 'mobs,', len({json.dumps(v, sort_keys=True) for v in out.values()}), 'kinds of bodies; not read:', [b for b in bad if b.endswith('json')][:8])
