# Prepara los sitios de toda España para el buscador de zonas: carpeta espana/ con un archivo por cuadro de medio grado.
# Fuente: Overture Maps (https://overturemaps.org), datos abiertos publicados en AWS para leerlos con programas.
#   · Miradores, cumbres, playas, pueblos, hospitales y monumentos: © colaboradores de OpenStreetMap, vía Overture (ODbL).
#   · Tiendas y servicios (tema «places»): Overture Maps Foundation (CDLA Permissive 2.0 / Apache 2.0 según el origen).
#   · Lo conocido (monumentos, museos, castillos…): Wikidata (CC0).
# No se usa Geofabrik ni OpenStreetMap Francia: sus robots.txt no permiten la descarga automática.
# Uso:  python espana.py <carpeta de salida> [carpeta con los .parquet ya descargados]
import json, math, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from collections import defaultdict
import duckdb, shapely

SALIDA = sys.argv[1]; CACHE = sys.argv[2] if len(sys.argv) > 2 else 'cache'
PASO = .5   # grados de cada cuadro
os.makedirs(CACHE, exist_ok=True)
con = duckdb.connect()
con.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region='us-west-2'; SET enable_progress_bar=false")

def version():
    x = urllib.request.urlopen('https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/', timeout=60).read().decode()
    return sorted(re.findall(r'release/(\d{4}-[^/<]+)/', x))[-1]
R = None
CAJA = "((bbox.xmin between -9.6 and 4.7 and bbox.ymin between 35.1 and 44.0) or (bbox.xmin between -18.4 and -13.2 and bbox.ymin between 27.5 and 29.6))"
POS = "(bbox.ymin+bbox.ymax)/2 lat, (bbox.xmin+bbox.xmax)/2 lon, names.primary n, element_at(names.common,'es') es"
CONSULTAS = {
  'place': ('places', 'place', f"""{POS}, confidence c, taxonomy.primary t, basic_category b, websites[1] w, phones[1] tel, addresses[1].freeform d, operating_status os
    from S where {CAJA} and addresses[1].country='ES' and (basic_category in ('pharmacy_and_drug_store','food_and_beverage_store','hospital','outpatient_care_facility','hardware_home_and_garden_store','sporting_goods_store','electronics_store','laundry_service','museum','convenience_store')
    or regexp_matches(taxonomy.primary,'police|bus_station|laund|supermarket|castle|museum|department_store|emergency|medical_center|community_health'))"""),
  'infra': ('base', 'infrastructure', f"""{POS}, class t, source_tags['historic'] h, wikidata w from S where {CAJA} and names.primary is not null
    and (class in ('viewpoint','bus_station','ferry_terminal','lighthouse','airport','international_airport','regional_airport','municipal_airport') or source_tags['historic'] is not null or source_tags['man_made']='lighthouse')"""),
  'land': ('base', 'land', f"{POS}, class t, elevation e, wikidata w from S where {CAJA} and names.primary is not null and class in ('peak','volcano','beach')"),
  'uso': ('base', 'land_use', f"{POS}, class t, source_tags['historic'] h, wikidata w from S where {CAJA} and names.primary is not null and (class in ('hospital','clinic') or source_tags['historic'] is not null)"),
  'mar': ('base', 'water', f"ST_AsWKB(geometry) g from S where {CAJA.replace('bbox.xmin between -9.6 and', 'bbox.xmin between -10.6 and').replace('bbox.ymin between 35.1', 'bbox.ymin between 34.1').replace('-18.4 and', '-19.4 and').replace('between 27.5', 'between 26.5')} and subtype='ocean'"),
  'div': ('divisions', 'division', f"{POS}, class t, population p from S where {CAJA} and country='ES' and subtype='locality' and class in ('city','town','village','hamlet')"),
}
def leer(k):
    global R
    f = f'{CACHE}/{k}.parquet'
    if not os.path.exists(f) or not os.path.getsize(f):
        R = R or version(); tema, tipo, q = CONSULTAS[k]
        fuente = f"read_parquet('s3://overturemaps-us-west-2/release/{R}/theme={tema}/type={tipo}/*', hive_partitioning=1)"
        con.execute(f"copy (select {q.replace('from S', 'from ' + fuente)}) to '{f}' (format parquet)")
    c = con.execute(f"select * from '{f}'"); nom = [d[0] for d in c.description]
    uno = lambda v: (v[0] if v else None) if isinstance(v, list) else v   # element_at devuelve una lista
    l = [dict(zip(nom, map(uno, x))) for x in c.fetchall()]; print(k, len(l), flush=True); return l

plano = lambda s: re.sub(r'[^a-z0-9]+', ' ', ''.join(ch for ch in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(ch))).strip()
def limpio(s):   # «▷ Farmacia X – Ortopedia | León» → «Farmacia X»
    s = re.sub(r'\([^)]*\)?', '', s.replace('▷', '')); s = re.split(r'\s[-–—|·]\s|\||: ', s)[0]
    s = re.sub(r'\s+', ' ', re.sub(r'[^\w\s.,\'’´`·&/+ºª!¡¿?-]', '', s)).strip(' .,-–')
    return s.title().replace("'S", "'s") if s.isupper() and len(s) > 5 else s
celda = lambda la, lo: (math.floor(la / PASO), math.floor(lo / PASO))
km = lambda a, b: math.hypot((a[1] - b[1]) * 111.2, (a[2] - b[2]) * 111.2 * math.cos(math.radians(a[1])))

sitios = defaultdict(lambda: defaultdict(list)); serv = defaultdict(lambda: defaultdict(list)); total = defaultdict(int)
def pon(donde, tipo, d, *mas, lejos=None):
    """Añade [nombre, lat, lon, …]. «lejos»: km mínimos con otro del mismo tipo y nombre parecido (0 = cualquier nombre)"""
    n = limpio(d['n'] if donde is serv else (d['es'] or d['n']))
    if len(n) < 3 or re.search(r'[^\W\d_a-zA-Z\u00aa-\u024f]', n): return   # sin nombre útil, o en otro alfabeto
    x = [n, round(d['lat'], 5), round(d['lon'], 5), *mas]; cx = celda(x[1], x[2]); a = plano(n)
    for o in donde[cx][tipo]:
        if lejos and km(o, x) < lejos[0]: return
        if lejos and km(o, x) < lejos[1]:
            b = plano(o[0])
            if a == b or a.startswith(b) or b.startswith(a): return
    while len(x) > 3 and not x[-1]: x.pop()
    donde[cx][tipo].append(x); total[tipo] += 1

# ---- pueblos: dicen también qué cuadros son de España
HAB = {'city': 50000, 'town': 8000, 'village': 300, 'hamlet': 0}
de_aqui = set()
for d in sorted(leer('div'), key=lambda d: -(d['p'] or HAB.get(d['t'], 0))):
    cx = celda(d['lat'], d['lon']); de_aqui.add(cx)
    if d['t'] in ('city', 'town', 'village'): pon(sitios, 'pueblo', d, d['p'] or HAB.get(d['t'], 0), lejos=(.2, 2))
cerca = {(a + i, b + j) for a, b in de_aqui for i in (-1, 0, 1) for j in (-1, 0, 1)}

# ---- qué ver
MON = {'castle', 'monument', 'archaeological_site', 'fort', 'city_gate', 'monastery', 'ruins', 'tower', 'church', 'aqueduct', 'bridge', 'citywalls', 'megalith', 'palace'}
infra, uso = leer('infra'), leer('uso')
for d in infra:
    if d['t'] == 'viewpoint': pon(sitios, 'mirador', d, 1 if d['w'] else 0, lejos=(.05, 1))
    elif d['t'] == 'lighthouse' or re.match(r'far(o|ola|)\b', plano(d['es'] or d['n'])): pon(sitios, 'faro', d, 1 if d['w'] else 0, lejos=(.3, 1))
for d in sorted(infra + uso, key=lambda d: not d['w']):
    if d['h'] in MON and d['t'] != 'viewpoint': pon(sitios, 'monumento', d, 1 if d['w'] else 0, lejos=(.02, 1))
# Hacia dónde mira cada playa: se mira en 32 puntos alrededor (a 300 y 700 m) cuáles caen en el mar y se hace la media.
# 0 = no está claro o no hay mar (embalses, ríos); 1–360 = grados (360 = norte)
mares = [shapely.from_wkb(bytes(d['g'])) for d in leer('mar')]; arbol = shapely.STRtree(mares); [shapely.prepare(m) for m in mares]
def rumbo(d):
    c = math.cos(math.radians(d['lat'])); x = y = n = 0
    for r in (.3, .7):
        for i in range(16):
            a = i * math.pi / 8; q = shapely.Point(d['lon'] + math.sin(a) * r / 111.2 / c, d['lat'] + math.cos(a) * r / 111.2)
            if len(arbol.query(q, 'within')): x += math.sin(a); y += math.cos(a); n += 1
    if n: total['playas junto al mar'] += 1
    return (round(math.degrees(math.atan2(x, y))) % 360 or 360) if n and math.hypot(x, y) > max(1.5, n * .2) else 0
for d in leer('land'):
    if d['t'] == 'beach': pon(sitios, 'playa', d, rumbo(d), lejos=(.05, 1))
    elif d['e'] and 50 < d['e'] < 3720: pon(sitios, 'cumbre', d, int(d['e']), lejos=(.1, 1))

# ---- servicios: el nombre tiene que decir lo que es (la categoría sola trae mucho ruido)
CADENAS = r"supermerc|supermercat|hipermerc|mercadona|\blidl\b|\baldi\b|\bdia\b|eroski|consum\b|carrefour|alimerka|gadis\b|froiz|bonpreu|esclat|caprabo|dino\b|\bspar\b|coviran|masymas|\blupa\b|^bm\b|condis|alcampo|auchan|bonarea|plusfresc|ahorramas|hipercor|supercor|familia cash|la plaza de dia|simply|charter|sorli|suma\b|\bbip ?bip\b|el jamon|economy cash"
REG = {
  'farmacia': (r'\b(farmacia|farmazia|botica)\b', r'parafarm|veterin|hospital', .77),
  'super': (CADENAS, r'gasolin|parking|aparcam|viajes|optica|seguros|oficina', .77),
  'hospital': (r'^(hospital|complejo (asistencial|hospital)|clinica universi|ospital)', r'veterin|dental|animal|parking|cafeter|servicio|unidad|consulta|antiguo|urgenc|capilar|de dia|hotel|farmacia|gerencia|protesis', .95),
  'medico': (r'centro de salud|consultorio (local|medic)|centre de salut|centro de atencion primaria|centre d atencio primaria|^cap [a-z]|ambulatorio|osasun (zentro|etxe)|punto de atencion continuada|centro de especialidades', r'veterin|dental|capilar|mental|sexual|natural|joven|estetic', .77),
  'policia': (r'guardia civil|policia|comisaria|mossos|ertzaintza|foruzaingoa|udaltzain', r'registro|juzgado|asociac|academia|sindicato|extension|unidad|dni|museo|antigu|viviendas|quart de|casa cuartel vieja', .55),
  'bus': (r'estacion (de )?(autobus|bus|guagua|intermodal)|estacio d autobus|intercambiador|autobus geltoki', r'parada|cafeter|bar\b|parking|hotel|informacion', .77),
  'lava': (r'lavander|bugader|laundry|colada|\bwash|garbitegi', r'coche|car wash|automoc|tintoreria industrial|hotel', .77),
  'deporte': (r'decathlon|intersport|sprinter|forum sport|jd sport|decimas|deporte|esport|sport|montan|surf|outdoor', r'alquil|bar\b|polideport|club|gimnas|escuela|federac|s l$|distribu', .9),
  'electro': (r'media ?markt|\bfnac\b|worten|euronics|tien ?21|\bexpert\b|\bmilar\b|electrodomest|informatic|^el corte ingles$|pccomponentes|app informatica|^apple', r'servicio tecnico|reparac|sat\b|s l$|seguros|consult|viajes|academia', .9),
  'casa': (r'leroy merlin|\bikea\b|bricomart|obramat|bricodepot|brico depot|bricor|bauhaus|jysk|conforama|ferreter|bricolaje|^bricocentro', r'industrial|s l$|cerrajer', .9),
}
REG = {k: (re.compile(a), re.compile(b), c) for k, (a, b, c) in REG.items()}
DE = [('farmacia', 'pharmacy_and_drug_store'), ('super', 'food_and_beverage_store|convenience_store|department_store|supermarket'), ('hospital', 'hospital'), ('medico', 'hospital|outpatient|emergency|medical|health'), ('policia', 'police'), ('bus', 'bus_station|public_transit'), ('lava', 'laund'),
      ('deporte', 'sporting'), ('electro', 'electronics|hardware_home|department_store'), ('casa', 'hardware_home|department_store')]
DE = [(k, re.compile(v)) for k, v in DE]
for d in uso:   # hospitales y centros de salud de OpenStreetMap: van primero, son los más fiables
    a = plano(d['es'] or d['n'])
    for k in ('hospital', 'medico'):
        if d['t'] in ('hospital', 'clinic') and REG[k][0].search(a) and not REG[k][1].search(a): pon(serv, k, d, lejos=(.12, 1)); break
for d in infra:
    a = plano(d['es'] or d['n'])
    if d['t'] == 'bus_station' and not re.search(r'parada|marquesina|cochera', a): pon(serv, 'bus', d, lejos=(.15, 1))
    elif d['t'] == 'ferry_terminal' and not re.search(r'embarcadero|golondrina|pantalan', a): pon(serv, 'barco', d, lejos=(.3, 2))
    elif 'airport' in d['t'] and re.match(r'(aeropuerto|aeroport|aireportua)', a): pon(serv, 'aero', d, lejos=(3, 3))
ESPACIO = {'farmacia': .02, 'super': .03, 'hospital': .25, 'medico': .15, 'policia': .06, 'bus': .25}
for d in sorted(leer('place'), key=lambda d: -d['c']):
    if d['os'] in ('permanently_closed', 'temporarily_closed') or not d['n']: continue
    a, cat = plano(limpio(d['n'])), f"{d['b']} {d['t']}"
    for k, r in DE:
        si, no, c = REG[k]
        if d['c'] >= c and r.search(cat) and si.search(a) and not no.search(a):
            tel = re.sub(r'\D', '', d['tel'] or ''); tel = tel[-9:] if len(tel) >= 9 and tel[-9] in '6789' else ''
            web = d['w'] if re.match(r'https?://[^\s"<>]{4,90}$', d['w'] or '') else ''
            pon(serv, k, d, limpio(d['d'] or '')[:60], tel, web, lejos=(ESPACIO.get(k, .04), .4)); break
    if 'museum' in cat and d['c'] >= .9 and re.match(r'(museo|museu|museoa|centro de (interpretacion|arte)|centre d (interpretacio|art)|casa museo|ecomuseo|pinacoteca|fundacio)', a) and not re.search(r'amigos|tienda|cafe|restaurante|parking', a):
        pon(sitios, 'museo', d, '', '', d['w'] if re.match(r'https?://[^\s"<>]{4,90}$', d['w'] or '') else '', lejos=(.04, 1))

# ---- lo conocido, de Wikidata (CC0): una consulta por tipo. Mismos tipos que TIPO_WD en zona-osm.js.
# Fila: [tipo, nombre, lat, lon, en cuántas Wikipedias sale, artículo en español]. Cumbres y municipios no: ya vienen de Overture
WD = {'Q40080': 'playa', 'Q39715': 'faro', 'Q6017969': 'mirador', 'Q33506': 'museo', 'Q207694': 'museo', 'Q23413': 'monumento', 'Q57821': 'monumento', 'Q16560': 'monumento', 'Q2977': 'monumento', 'Q56242215': 'monumento',
      'Q163687': 'monumento', 'Q120560': 'monumento', 'Q16748868': 'monumento', 'Q92026': 'monumento', 'Q4989906': 'monumento', 'Q12518': 'monumento', 'Q44613': 'monumento', 'Q16970': 'monumento', 'Q839954': 'monumento', 'Q12280': 'monumento'}
FLOJO = {'Q16970', 'Q839954', 'Q12280'}   # iglesias, yacimientos y puentes: solo con artículo
def wikidata(q):
    art = '?w schema:about ?i; schema:isPartOf <https://es.wikipedia.org/>.'
    consulta = f'''SELECT ?i ?c ?s ?w ?es ?ca ?gl ?eu WHERE {{ ?i wdt:P31 wd:{q}; wdt:P17 wd:Q29; wdt:P625 ?c; wikibase:sitelinks ?s.
      {art if q in FLOJO else 'OPTIONAL { ' + art + ' }'}
      ''' + ' '.join(f'OPTIONAL {{ ?i rdfs:label ?{l}. FILTER(LANG(?{l})="{l}") }}' for l in ('es', 'ca', 'gl', 'eu')) + ' }'
    pet = urllib.request.Request('https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(consulta), headers={'User-Agent': 'menorca-live.github.io (github.com/Menorca-Live/menorca-live.github.io)'})
    for i in range(4):
        try: return json.load(urllib.request.urlopen(pet, timeout=75))['results']['bindings']
        except Exception as e: print('wikidata', q, e, flush=True); time.sleep(15 * (i + 1))
    sys.exit(f'Wikidata no responde ({q}): no se guarda nada')
conoc = defaultdict(list); vistos = set()
for q, k in WD.items():
    filas = wikidata(q); time.sleep(1)
    for x in filas:
        v = lambda c: x[c]['value'] if c in x else ''
        m = re.match(r'Point\(([-\d.]+) ([-\d.]+)\)', v('c')); n = v('es') or v('ca') or v('gl') or v('eu')
        if not m or not n or (v('i'), k) in vistos: continue
        vistos.add((v('i'), k)); lo, la = float(m[1]), float(m[2]); num = lambda c: round(float(v(c))) if re.fullmatch(r'[-+\d.eE]+', v(c)) else 0
        fila = [k, re.sub(r' \([^)]*\)$', '', n[0].upper() + n[1:]), round(la, 5), round(lo, 5), num('s'), v('w').replace('https://es.wikipedia.org/wiki/', '')]
        while not fila[-1]: fila.pop()
        conoc[celda(la, lo)].append(fila); total['conocidos'] += 1

# ---- guardar. Si sale mucho menos de lo normal, no se toca lo que había
MIN = {'pueblo': 6000, 'mirador': 1500, 'cumbre': 5000, 'playa': 1200, 'playas junto al mar': 1000, 'farmacia': 6000, 'super': 6000, 'hospital': 300, 'conocidos': 9000}
print(dict(total)); mal = {k: total[k] for k, v in MIN.items() if total[k] < v}
if mal: sys.exit(f'Muy pocos datos, no se guarda nada: {mal}')
os.makedirs(SALIDA, exist_ok=True)
for f in os.listdir(SALIDA):
    if re.fullmatch(r'[svw]_-?\d+_-?\d+\.json|indice\.json', f): os.remove(f'{SALIDA}/{f}')
indice = {'s': [], 'v': [], 'w': []}
for cx in sorted(conoc):
    cu = f'{cx[0]}_{cx[1]}'; indice['w'].append(cu)
    with open(f'{SALIDA}/w_{cu}.json', 'w', encoding='utf8') as h: json.dump(conoc[cx], h, ensure_ascii=False, separators=(',', ':'))
for pre, donde in (('s', sitios), ('v', serv)):
    for cx in sorted(donde):
        if cx not in cerca or not any(donde[cx].values()): continue
        cu = f'{cx[0]}_{cx[1]}'; indice[pre].append(cu)
        with open(f'{SALIDA}/{pre}_{cu}.json', 'w', encoding='utf8') as h: json.dump({k: v for k, v in donde[cx].items() if v}, h, ensure_ascii=False, separators=(',', ':'))
with open(f'{SALIDA}/indice.json', 'w', encoding='utf8') as h: json.dump({'version': R or 'local', 'paso': PASO, **indice}, h, separators=(',', ':'))
print('cuadros', {k: len(v) for k, v in indice.items()}, 'MB', round(sum(os.path.getsize(f'{SALIDA}/{f}') for f in os.listdir(SALIDA)) / 1e6, 1))
