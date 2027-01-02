"""Plays the add-on on Mojang's Bedrock server, in a world of its own. Usage: python bedrock/test/server.py SERVERFOLDER [PART...]
The server comes from https://www.minecraft.net/download/server/bedrock. PLAIN=1 only starts the add-on exactly as players get it."""
import subprocess, sys, threading, time, os, re, json, shutil
PORT = int(os.environ.get('PORT', '19640')); B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = os.path.abspath(sys.argv[1]); PARTS = sys.argv[2:]; PLAIN = 'PLAIN' in os.environ
W = S + '/worlds/lw'; U = '5b0c7d1e-2a44-4f0e-9a53-6d1f0c2b7e0'
ids = lambda d: sorted(x['description']['identifier'] for f in os.listdir(B + '/behavior/' + d) for j in [json.load(open(f'{B}/behavior/{d}/{f}', encoding='utf-8'))] for k, x in j.items() if k != 'format_version')

def packs():
    l = {}
    for k, n in (('behavior', 'lw_bp'), ('resource', 'lw_rp')):
        to = f'{S}/{k}_packs/{n}'; shutil.rmtree(to, ignore_errors=True); shutil.copytree(f'{B}/{k}', to)
        h = json.load(open(to + '/manifest.json', encoding='utf-8'))['header']; l[k] = [{'pack_id': h['uuid'], 'version': h['version']}]
    to = S + '/behavior_packs/lw_driver'; shutil.rmtree(to, ignore_errors=True)
    if not PLAIN:
        shutil.copytree(B + '/test/server', to + '/scripts'); 
        for n in ('lab/nukes.js', 'arms/gear.js', 'guns/main.js'):
            f = S + '/behavior_packs/lw_bp/scripts/' + n
            shutil.copy(B + '/test/server/ui.js', os.path.dirname(f)); t = open(f, encoding='utf-8').read(); assert t.count('"@minecraft/server-ui"') == 1; open(f, 'w', encoding='utf-8').write(t.replace('"@minecraft/server-ui"', '"./ui.js"'))
        open(to + '/scripts/lists.js', 'w').write(f"export const ITEMS = {json.dumps(ids('items/arms') + ids('items/forged'))}, BLOCKS = {json.dumps(ids('blocks/arms') + ids('blocks/forged'))}, ENTITIES = {json.dumps(ids('entities/arms') + ids('entities/forged'))}, PARTS = {json.dumps(PARTS)};")
        json.dump({'format_version': 2, 'header': {'name': 'driver', 'description': 'test only', 'uuid': U + '1', 'version': [1, 0, 0], 'min_engine_version': [1, 26, 30]}, 'modules': [{'type': 'script', 'language': 'javascript', 'entry': 'scripts/driver.js', 'uuid': U + '2', 'version': [1, 0, 0]}], 'dependencies': [{'module_name': '@minecraft/server', 'version': 'beta'}, {'module_name': '@minecraft/server-gametest', 'version': 'beta'}]}, open(to + '/manifest.json', 'w'))
        l['behavior'].append({'pack_id': U + '1', 'version': [1, 0, 0]})
    os.makedirs(W, exist_ok=True)
    for k in l: json.dump(l[k], open(f'{W}/world_{k}_packs.json', 'w'))

def beta():
    """Simulated players need the "Beta APIs" switch of the world."""
    p = W + '/level.dat'; b = bytearray(open(p, 'rb').read()); k = b'\n\x0b\x00experiments'; i = b.find(k); assert i > 0
    for n in (b'experiments_ever_used', b'saved_with_toggled_experiments'): b[b.find(n, i) + len(n)] = 1
    if b.find(b'gametest', i, i + 200) < 0: b[i + len(k):i + len(k)] = b'\x01\x08\x00gametest\x01'; b[4:8] = (len(b) - 8).to_bytes(4, 'little')
    open(p, 'wb').write(b)

def run(limit, stop):
    t0 = time.time(); out = []; ev = threading.Event()
    p = subprocess.Popen([S + '/bedrock_server.exe'], cwd=S, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', creationflags=0x4000 if os.name == 'nt' else 0)
    def read():
        for x in p.stdout:
            out.append(x.rstrip())
            if stop in x: ev.set()
        ev.set()
    threading.Thread(target=read, daemon=True).start(); hit = ev.wait(limit)
    if stop != 'LW-DONE': time.sleep(4)
    try: p.stdin.write('stop\n'); p.stdin.flush(); p.wait(20)
    except Exception: p.kill()
    print(f'{time.time() - t0:.0f} s'); return out, hit

q = S + '/server.properties'; t = open(q, encoding='utf-8').read()
for k, v in {'server-port': PORT, 'server-portv6': PORT + 1, 'level-name': 'lw', 'level-seed': 12345, 'enable-lan-visibility': 'false', 'allow-cheats': 'true', 'view-distance': 8, 'max-threads': 4, 'content-log-console-output-enabled': 'true', 'content-log-level': 'verbose'}.items(): t = re.sub(rf'(?m)^{k}=.*$', f'{k}={v}', t)
open(q, 'w', encoding='utf-8').write(t); shutil.rmtree(W, ignore_errors=True); packs(); out, hit = run(60, 'Server started')
if not PLAIN: beta(); out, hit = run(float(os.environ.get('LIMIT', '240')), 'LW-DONE')
open(S + '/last.log', 'w', encoding='utf-8').write('\n'.join(out)); seen = {}
for x in out:
    if 'LW ' in x: print(x[x.index('LW ') + 3:][:500])
    elif re.search(r'ERROR|WARN|rror:', x) and 'allowlist' not in x: seen.setdefault(re.sub(r'^\[[^]]*\]\s*', '', x)[:420], 0)
print('\n'.join(list(seen)[:40]))
if not hit: print('NOT FINISHED; last:', *out[-4:], sep='\n')
