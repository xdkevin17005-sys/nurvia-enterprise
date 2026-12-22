#!/usr/bin/env python3
"""Servidor MCP de NURVIA Enterprise.

Permite que Claude (u otra IA compatible con MCP) lea y registre movimientos en la app.
Los datos viven en data.json del repositorio privado de GitHub (el mismo que usa la app al sincronizar).
Token: variable NURVIA_TOKEN o, si no existe, el de `gh auth token`.
Sin dependencias externas: solo Python 3.
"""
import base64, datetime, json, os, random, re, string, subprocess, sys, time, unicodedata, urllib.error, urllib.request

REPO = os.environ.get('NURVIA_REPO', 'xdkevin17005-sys/nurvia-data')
API = f'https://api.github.com/repos/{REPO}/contents/data.json'
GROUPS = {'indispensable': 'Indispensables', 'necesario': 'Necesarios', 'innecesario': 'Innecesarios'}
_tok = None


# ---------------- GitHub ----------------
def token():
    global _tok
    if not _tok:
        _tok = os.environ.get('NURVIA_TOKEN') or subprocess.run(['gh', 'auth', 'token'], capture_output=True, text=True, check=True).stdout.strip()
    return _tok


def gh(method, body=None):
    url = API + (f'?ref=main&t={int(time.time())}' if method == 'GET' else '')
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body else None, headers={
        'Authorization': 'Bearer ' + token(), 'Accept': 'application/vnd.github+json',
        'User-Agent': 'nurvia-mcp', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read())


def load():
    try:
        j = gh('GET')
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise RuntimeError('Aún no hay datos en la nube. Abre la app → Ajustes → Sincronización y conéctala primero.')
        raise
    if _last and j['sha'] == _last['prev']:  # caché de GitHub tras escribir: usar lo último que guardamos
        return json.loads(json.dumps(_last['doc'])), _last['sha']
    return json.loads(base64.b64decode(j['content']).decode('utf-8')), j['sha']


_last = None


def mutate(fn, msg):
    for attempt in range(3):
        doc, sha = load()
        out = fn(doc)
        doc['updatedAt'] = int(time.time() * 1000)
        body = {'message': f'NURVIA (IA): {msg}', 'branch': 'main', 'sha': sha,
                'content': base64.b64encode(json.dumps(doc, ensure_ascii=False).encode('utf-8')).decode()}
        try:
            res = gh('PUT', body)
            global _last
            _last = {'prev': sha, 'sha': res['content']['sha'], 'doc': doc}
            return out
        except urllib.error.HTTPError as e:
            if e.code in (409, 422) and attempt < 2:
                continue
            raise


# ---------------- utilidades ----------------
def uid():
    return ''.join(random.choices(string.ascii_lowercase + string.digits, k=11))


def today():
    return datetime.date.today().isoformat()


def r2(n):
    return round(float(n or 0) + 1e-9, 2)


def money(n):
    return ('-' if n < 0 else '') + f'${abs(n):,.2f}'


def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFD', str(s or '').lower()) if unicodedata.category(c) != 'Mn').strip()


def period(iso, cut):
    d = datetime.date.fromisoformat(iso)
    y, m = d.year, d.month
    if d.day < cut:
        m -= 1
        if m == 0:
            m, y = 12, y - 1
    return f'{y}-{m:02d}'


class Ambiguo(ValueError):
    pass


def words(s):
    return norm(s).replace('/', ' ').split()


def matches(items, name, key='name'):
    """Coincidencias por palabras completas. Un nombre completo (2+ palabras) exacto gana."""
    if not name:
        return []
    for it in items:
        if it.get('id') == name:
            return [it]
    q = words(name)
    exact = [it for it in items if words(it.get(key)) == q]
    if exact and len(q) > 1:
        return exact
    return [it for it in items if q and all(w in words(it.get(key)) for w in q)]


def find(items, name, key='name'):
    m = matches(items, name, key)
    if len(m) > 1:
        raise Ambiguo(f'«{name}» puede ser varios: ' + ', '.join(f"{x.get(key)} [id {x['id']}]" for x in m) + '. Pregunta a Kevin cuál y usa el nombre completo o el id.')
    return m[0] if m else None


def must(items, name, what, key='name'):
    it = find(items, name, key)
    if not it:
        raise ValueError(f'No encontré {what} «{name}». Hay: ' + (', '.join(str(x.get(key)) for x in items) or '—'))
    return it


def new_client(doc, name, phone='', single_ok=False):
    name = name.strip()
    if len(name.split()) < 2 and not single_ok:
        raise ValueError(f'Para crear al cliente «{name}» falta el apellido. Pregúntalo.')
    c = {'id': uid(), 'name': name, 'phone': phone, 'note': ''}
    doc['clients'].append(c)
    return c


def account(doc, name, default_kind='main'):
    accs = doc['accounts']
    if name:
        n = norm(name)
        alias = {'banco': 'main', 'principal': 'main', 'cuenta': 'main', 'efectivo': 'cash', 'cash': 'cash', 'mami': 'external', 'mama': 'external', 'madre': 'external'}
        a = find(accs, name)
        if a:
            return a
        for k, kind in alias.items():
            if k in n:
                a = next((x for x in accs if x.get('kind') == kind), None)
                if a:
                    return a
        raise ValueError(f'No encontré la cuenta «{name}». Cuentas: ' + ', '.join(x['name'] for x in accs))
    return next(x for x in accs if x.get('kind') == default_kind)


def balances(doc):
    b = {a['id']: 0.0 for a in doc['accounts']}
    for t in doc['tx']:
        ty, amt = t['type'], t['amount']
        if ty in ('income', 'debt_in', 'adjust') and t.get('to') in b:
            b[t['to']] += amt
        elif ty in ('expense', 'debt_out', 'invest') and t.get('from') in b:
            b[t['from']] -= amt  # 'invest': el dinero sale de la cuenta hacia una inversión
        elif ty == 'divest' and t.get('to') in b:
            b[t['to']] += amt  # 'divest': vuelve de una inversión a la cuenta
        elif ty == 'transfer':
            if t.get('from') in b: b[t['from']] -= amt
            if t.get('to') in b: b[t['to']] += amt
    return {k: r2(v) for k, v in b.items()}


def mom_account(doc):
    ext = [x for x in doc['accounts'] if x.get('kind') == 'external']
    return next((x for x in ext if x['id'] == 'mami'), ext[0] if ext else None)


def mom_owed(doc, b):
    """Dinero de su madre que Kevin aún guarda: igual que la app, el saldo negativo de su cuenta."""
    m = mom_account(doc)
    return r2(max(0, -b.get(m['id'], 0))) if m else 0


def mom_reserve(doc, b):
    """En qué cuentas de Kevin está ese dinero (primero a las que ella transfirió). No se reparte."""
    out, left = {}, mom_owed(doc, b)
    if not left: return out
    mom, net = mom_account(doc)['id'], {}
    for t in doc['tx']:
        if t['type'] != 'transfer': continue
        if t.get('from') == mom: net[t.get('to')] = net.get(t.get('to'), 0) + t['amount']
        elif t.get('to') == mom: net[t.get('from')] = net.get(t.get('from'), 0) - t['amount']
    own = [x for x in doc['accounts'] if x.get('kind') in ('main', 'cash')]
    for x in sorted(own, key=lambda x: (-net.get(x['id'], 0), x.get('kind') == 'cash')):
        take = r2(min(left, max(0, b.get(x['id'], 0))))
        if take > 0:
            out[x['id']] = take
            left = r2(left - take)
    return out


def mom_text(doc, v):
    """Cómo está Kevin con su madre según el saldo v de la cuenta de ella."""
    if v < 0: return f'te queda por entregarle {money(-v)}'
    if v > 0:
        m = mom_account(doc)['id']
        if any(t['type'] == 'income' and t.get('to') == m for t in doc['tx']): return f'tiene {money(v)} tuyos'
        return f'le diste {money(v)} más de lo que te envió'
    return 'están a mano'


def flow_kind(doc, t):
    """'mine': retiro para Kevin · 'mom': entregado a su madre · 'fromMom': ella le transfirió."""
    if t['type'] != 'transfer' or t.get('ruleId'): return None
    kind = {x['id']: x.get('kind') for x in doc['accounts']}
    m = (mom_account(doc) or {}).get('id')
    f, to = kind.get(t.get('from')), kind.get(t.get('to'))
    if f == 'main' and to == 'cash': return 'mine'
    if m and t.get('to') == m and f in ('main', 'cash'): return 'mom'
    if m and t.get('from') == m and to in ('main', 'cash'): return 'fromMom'
    return None


def active_rules(doc):
    ids = {a['id'] for a in doc['accounts']}
    return [r for r in doc['rules'] if r.get('on', True) is not False and float(r.get('pct') or 0) > 0 and r.get('accountId') in ids]


def apply_rules(doc, parent_id, amount, frm, date):
    out = []
    for r in active_rules(doc):
        a = r2(amount * float(r['pct']) / 100)
        if a > 0:
            doc['tx'].append({'id': uid(), 'type': 'transfer', 'amount': a, 'from': frm, 'to': r['accountId'], 'date': date, 'ruleId': r['id'], 'parent': parent_id, 'note': r['name']})
            out.append(f"{r['name']} {r['pct']}% → {money(a)}")
    return out


def enrich_expense(doc, t):
    """Reglas automáticas: etiquetas y comercio según la nota (la categoría que se pidió no se cambia). Devuelve un aviso o ''."""
    n = norm(t.get('note') or '')
    tags = set(t.get('tags') or []) | {w.lower() for w in re.findall(r'#([\w-]+)', t.get('note') or '')}
    hit = None
    for r in doc.get('autoRules', []):
        if r.get('on', True) is False: continue
        if any(len(norm(w).strip()) > 1 and norm(w).strip() in n for w in r.get('words', [])):
            hit = r; break
    if hit:
        tags |= set(hit.get('tags') or [])
        if hit.get('merchant') and not t.get('merchant'): t['merchant'] = hit['merchant']
    if tags: t['tags'] = sorted(tags)
    return ' (regla automática aplicada)' if hit else ''


def budget_note(doc, cat_id, date):
    """Aviso si el gasto deja la categoría cerca o por encima de su presupuesto del periodo."""
    limit = float((doc.get('budgets') or {}).get(cat_id) or 0)
    if limit <= 0: return ''
    cut = doc.get('cutDay', 5); ym = period(date, cut)
    spent = r2(sum(t['amount'] for t in doc['tx'] if t['type'] == 'expense' and t.get('categoryId') == cat_id and period(t['date'], cut) == ym))
    if spent > limit: return f' 🚨 Te pasaste del presupuesto: {money(spent)} de {money(limit)}.'
    if spent >= limit * 0.8: return f' ⚠️ Ya gastaste {money(spent)} de {money(limit)} de presupuesto.'
    return ''


def paid(doc, pid, cid):
    return r2(sum(t['amount'] for t in doc['tx'] if t['type'] == 'income' and t.get('projectId') == pid and t.get('clientId') == cid))


# ---------------- herramientas ----------------
def t_resumen(a):
    doc, _ = load()
    b = balances(doc)
    cut = doc.get('cutDay', 5)
    ym = period(today(), cut)
    lines = ['## Saldos']
    total = 0
    mom, owed = mom_account(doc), mom_owed(doc, b)
    for acc in doc['accounts']:
        ext = acc.get('kind') == 'external'
        if not ext: total += b[acc['id']]
        if mom and acc['id'] == mom['id']:
            lines.append(f"- {acc['name']}: {mom_text(doc, b[acc['id']])} (externa, no suma)")
        else:
            lines.append(f"- {acc['name']}: {money(b[acc['id']])}" + (' (externa, no suma)' if ext else ''))
    lines.append(f'**Total tuyo: {money(r2(total - owed))}**' + (f' (sin contar {money(owed)} de tu madre que aún guardas)' if owed else ''))
    txs = [t for t in doc['tx'] if period(t['date'], cut) == ym]
    kind = {x['id']: x.get('kind') for x in doc['accounts']}
    inc = r2(sum(t['amount'] for t in txs if t['type'] == 'income' and kind.get(t.get('to')) != 'external'))
    dist = r2(sum(t['amount'] for t in txs if t['type'] == 'transfer' and t.get('ruleId')))
    cats = {c['id']: c for c in doc['categories']}
    groups = {}
    for t in txs:
        if t['type'] == 'expense' and kind.get(t.get('from')) in ('main', 'cash', None):
            g = cats.get(t.get('categoryId'), {}).get('group', 'necesario')
            groups[g] = r2(groups.get(g, 0) + t['amount'])
    spent = r2(sum(groups.values()))
    metas = r2(sum(t['amount'] for t in txs if t['type'] == 'expense' and kind.get(t.get('from')) not in ('main', 'cash', None)))
    lines += [f'\n## Mes actual ({ym}, inicia el día {cut})', f'- Ingresos A: {money(inc)}', f'- Págate primero: {money(dist)}', f'- Ingreso neto: {money(r2(inc - dist))}']
    for g, n in GROUPS.items():
        lines.append(f'- {n}: {money(groups.get(g, 0))}')
    lines.append(f'- Saldo del mes: {money(r2(inc - dist - spent))}')
    if metas:
        lines.append(f'- Pagado desde metas (no resta del saldo del mes): {money(metas)}')
    pend = [t for t in doc['tx'] if t['type'] == 'income' and t.get('pendingDist')]
    res = mom_reserve(doc, b)
    for acc in doc['accounts']:
        v = r2(min(sum(t['amount'] for t in pend if t.get('to') == acc['id']), max(0, b.get(acc['id'], 0) - res.get(acc['id'], 0))))  # nunca más de lo que hay y es suyo
        if v:
            where = 'en efectivo (billetes)' if acc.get('kind') == 'cash' else f"en el banco ({acc['name']})"
            lines.append(f'\nSin distribuir {where}: {money(v)}')
    fijos = [s for s in doc['sources'] if s.get('type') == 'fijo']
    if fijos:
        lines.append('\n## Ingresos fijos del mes')
        for s in fijos:
            got = r2(sum(t['amount'] for t in txs if t['type'] == 'income' and t.get('sourceId') == s['id']))
            lines.append(f"- {s['name']} {money(s.get('amount') or 0)}: " + (f'recibido {money(got)}' if got else 'pendiente'))
    fx = doc.get('fixedExp', [])
    if fx:
        lines.append('\n## Gastos fijos')
        for f in fx:
            ok = any(t['type'] == 'expense' and t.get('fixedId') == f['id'] and period(t['date'], cut) == ym for t in doc['tx'])
            lines.append(f"- {f['name']} {money(f['amount'])} (día {f['day']}): {'pagado' if ok else 'PENDIENTE'}")
    bud = {k: float(v) for k, v in (doc.get('budgets') or {}).items() if cats.get(k) and float(v or 0) > 0}
    if bud:
        lines.append('\n## Presupuesto del mes')
        for k, lim in bud.items():
            sp = r2(sum(t['amount'] for t in txs if t['type'] == 'expense' and t.get('categoryId') == k))
            lines.append(f"- {cats[k]['name']}: {money(sp)} de {money(lim)}" + (' 🚨 te pasaste' if sp > lim else ' ⚠️ casi' if sp >= lim * 0.8 else ''))
    clients = {c['id']: c for c in doc['clients']}
    owes = []
    for p in doc['projects']:
        for m in p['members']:
            o = r2(float(m.get('price') or 0) - paid(doc, p['id'], m['clientId']))
            if o > 0 and m['clientId'] in clients:
                owes.append(f"- {clients[m['clientId']]['name']} · {p['name']}: debe {money(o)}{' (trabajo hecho)' if m.get('done') else ''}")
    if owes:
        lines += ['\n## Clientes que deben'] + owes
    ds = []
    for d in doc['debts']:
        left = r2(d['total'] - sum(p['amount'] for p in d['payments']))
        if left > 0:
            extra = (f" · prometió {d['due']}" if d.get('due') and d['dir'] == 'medeben' else f" · pagar el {d['due']}" if d.get('due') else '') + (f" · recordar {d['remind']}" if d.get('remind') else '')
            ds.append(f"- {'Le debo a' if d['dir'] == 'debo' else 'Me debe'} {d['person']}: {money(left)}{' (' + d['concept'] + ')' if d.get('concept') else ''}{extra}")
    if ds:
        lines += ['\n## Deudas'] + ds
    return '\n'.join(lines)


def t_listar(a):
    doc, _ = load()
    q = norm(a.get('que', 'todo'))
    out = []
    if q in ('todo', 'cuentas'): out.append('Cuentas: ' + ', '.join(f"{x['name']} ({x.get('kind')})" for x in doc['accounts']))
    if q in ('todo', 'categorias'): out.append('Categorías de gasto: ' + ', '.join(f"{x['name']} [{GROUPS.get(x['group'], x['group'])}]" for x in doc['categories']))
    if q in ('todo', 'fuentes'): out.append('Fuentes de ingreso: ' + ', '.join(f"{x['name']} ({x['type']})" for x in doc['sources']))
    if q in ('todo', 'clientes'): out.append('Clientes: ' + (', '.join(x['name'] for x in doc['clients']) or '—'))
    if q in ('todo', 'proyectos'): out.append('Proyectos: ' + (', '.join(f"{x['name']} ({len(x['members'])} clientes, {money(x.get('price', 0))} c/u)" for x in doc['projects']) or '—'))
    return '\n'.join(out)


def t_gasto(a):
    amount = r2(a['monto'])
    if amount <= 0: raise ValueError('El monto debe ser mayor a 0')

    def fn(doc):
        name = (a.get('categoria') or '').strip()
        if not name: raise ValueError('Falta la categoría')
        c = find(doc['categories'], name)
        if not c:
            if not a.get('crear'):
                must(doc['categories'], name, 'la categoría (si es nueva, usa crear=true)')
            c = {'id': uid(), 'name': name.capitalize(), 'group': a.get('grupo') or 'necesario', 'icon': '🏷️'}
            doc['categories'].append(c)
        acc = account(doc, a.get('cuenta'))
        fx = [f for f in doc.get('fixedExp', []) if f.get('categoryId') == c['id'] or words(f['name']) == words(name)]
        t = {'id': uid(), 'type': 'expense', 'amount': amount, 'categoryId': c['id'], 'from': acc['id'], 'date': a.get('fecha') or today(), 'note': a.get('nota', ''), 'fixedId': fx[0]['id'] if fx else None}
        extra = enrich_expense(doc, t)
        doc['tx'].append(t)
        left = balances(doc)[acc['id']]
        warn = f' ⚠️ {acc["name"]} queda en {money(left)}.' if left < 0 else ''
        tags = f" Etiquetas: {' '.join('#' + x for x in t['tags'])}." if t.get('tags') else ''
        return f"✅ Gasto registrado: {money(amount)} en {c['name']} ({GROUPS.get(c['group'])}) desde {acc['name']}.{tags}{warn}{extra}{budget_note(doc, c['id'], t['date'])}"
    return mutate(fn, f'gasto {amount}')


def resolve_person(doc, name):
    """Busca en fuentes y clientes a la vez. Devuelve (fuente, cliente) de la misma persona."""
    s, c = matches(doc['sources'], name), matches(doc['clients'], name)
    people = {tuple(words(x['name'])): x['name'] for x in s + c}
    if len(people) > 1 or len(s) > 1 or len(c) > 1:
        raise Ambiguo(f'«{name}» puede ser varios: ' + ', '.join(f"{x['name']} [id {x['id']}]" for x in {tuple(words(y['name'])): y for y in s + c}.values()) + '. Pregunta a Kevin cuál y usa el nombre completo o el id.')
    s, c = (s[0] if s else None), (c[0] if c else None)
    if s and not c:
        c = next((x for x in doc['clients'] if words(x['name']) == words(s['name'])), None)
    if c and not s:
        s = next((x for x in doc['sources'] if words(x['name']) == words(c['name'])), None)
    return s, c


def t_ingreso(a):
    amount = r2(a['monto'])
    if amount <= 0: raise ValueError('El monto debe ser mayor a 0')
    name = (a.get('cliente') or a.get('fuente') or '').strip()
    if not name: raise ValueError('Falta de quién es el ingreso (cliente o fuente). Pregúntalo.')

    def fn(doc):
        date = a.get('fecha') or today()
        s, c = resolve_person(doc, name)
        p, note = None, a.get('nota', '')
        if not s and not c:
            if not a.get('crear'):
                raise ValueError(f'No conozco a «{name}». Confirma con Kevin; si es nuevo usa crear=true.')
            if a.get('cliente'):
                c = new_client(doc, name)
            else:
                s = {'id': uid(), 'name': name, 'type': 'variable', 'amount': 0}
                doc['sources'].append(s)
        if a.get('proyecto'):
            p = must(doc['projects'], a['proyecto'], 'el proyecto')
            if not c: c = new_client(doc, name, single_ok=True)
        elif c:
            mine = [x for x in doc['projects'] if not x.get('archived') and any(m['clientId'] == c['id'] for m in x['members'])]
            owing = [x for x in mine if any(m['clientId'] == c['id'] and float(m.get('price') or 0) - paid(doc, x['id'], c['id']) > 0 for m in x['members'])]
            if len(owing) > 1:
                raise Ambiguo(f"{c['name']} debe en varios proyectos: " + ', '.join(x['name'] for x in owing) + '. Pregunta cuál.')
            p = owing[0] if owing else None
        if p:
            if not any(m['clientId'] == c['id'] for m in p['members']):
                p['members'].append({'clientId': c['id'], 'price': p.get('price', 0), 'done': False})
            s = None
            msg_from = f"{c['name']} · {p['name']}"
            default_acc = next((x for x in doc['accounts'] if x['id'] == p.get('accountId')), None)
        else:
            if not s:  # cliente sin proyecto ni fijo: entra como ingreso del negocio, con su nombre en la nota
                s = next((x for x in doc['sources'] if x.get('type') == 'negocio'), None)
                note = f"{c['name']} · {note}" if note else c['name']
                msg_from = c['name']
            else:
                msg_from = s['name']
            default_acc = None
        acc = account(doc, a.get('cuenta')) if a.get('cuenta') else (default_acc or account(doc, None))
        pend = acc.get('kind') in ('main', 'cash') and a.get('distribuir', True)
        doc['tx'].append({'id': uid(), 'type': 'income', 'amount': amount, 'sourceId': s['id'] if s else None, 'projectId': p['id'] if p else None, 'clientId': c['id'] if c else None, 'to': acc['id'], 'date': date, 'note': note, 'pendingDist': bool(pend)})
        extra = ''
        if pend:
            extra = ' Quedó pendiente de distribuir: usa plan_distribucion para ver cuánto mover a cada meta.'
        elif acc.get('kind') == 'external':
            extra = ' (Cuenta externa: no suma a tu total.)'
        return f"✅ Ingreso registrado: {money(amount)} de {msg_from} → {acc['name']}.{extra}"
    return mutate(fn, f'ingreso {amount}')


def t_mover(a):
    amount = r2(a['monto'])

    def fn(doc):
        f, t = account(doc, a['desde']), account(doc, a['hacia'])
        if f['id'] == t['id']: raise ValueError('Origen y destino son la misma cuenta')
        doc['tx'].append({'id': uid(), 'type': 'transfer', 'amount': amount, 'from': f['id'], 'to': t['id'], 'date': a.get('fecha') or today(), 'note': a.get('nota', '')})
        return f"✅ Movidos {money(amount)} de {f['name']} a {t['name']}."
    return mutate(fn, f'mover {amount}')


def t_retiro(a):
    amount = r2(a['monto'])
    if amount <= 0: raise ValueError('El monto debe ser mayor a 0')
    fee = r2(max(0, a.get('comision') or 0))
    for_mom = a.get('para') == 'madre'
    her_fee = fee if for_mom and a.get('comision_la_paga', 'madre') == 'madre' else 0

    def fn(doc):
        frm = account(doc, a.get('desde'))
        dest = mom_account(doc) if for_mom else account(doc, None, 'cash')
        if not dest: raise ValueError('No existe la cuenta de su madre')
        date, rid = a.get('fecha') or today(), uid()
        note = ' · '.join(x for x in (a.get('nota', ''), f'Incluye {money(her_fee)} de comisión' if her_fee else '') if x)
        doc['tx'].append({'id': rid, 'type': 'transfer', 'amount': r2(amount + her_fee), 'from': frm['id'], 'to': dest['id'], 'date': date, 'note': note})
        extra = ''
        if fee and not her_fee:
            c = next((x for x in doc['categories'] if 'comision' in norm(x['name'])), None)
            if not c:
                c = {'id': uid(), 'name': 'Comisiones bancarias', 'group': 'necesario', 'icon': '🏦'}
                doc['categories'].append(c)
            # parent: si se borra el retiro, su comisión se borra con él
            doc['tx'].append({'id': uid(), 'type': 'expense', 'amount': fee, 'categoryId': c['id'], 'from': frm['id'], 'date': date, 'note': 'Comisión del retiro', 'parent': rid})
            extra = f' Comisión de {money(fee)} anotada como gasto.'
        b = balances(doc)
        state = f' Con su madre: {mom_text(doc, b[dest["id"]])}.' if for_mom else ''
        warn = f' ⚠️ {frm["name"]} queda en {money(b[frm["id"]])}.' if b[frm['id']] < 0 else ''
        return f"✅ Retiro de {money(amount)} {'para su madre' if for_mom else 'para Kevin'} desde {frm['name']}.{extra}{state}{warn}"
    return mutate(fn, f'retiro {amount}')


MIN_META = 1.0


PRIO_SHARE = 0.5


def personal_metas(doc):
    fixed = {r.get('accountId') for r in doc['rules']}
    return [a for a in doc['accounts'] if a.get('kind') == 'meta' and a['id'] not in fixed]


def priority_for(doc, ym):
    """Igual que la app: la elegida a mano, la ya usada este periodo, o la que lleva más tiempo sin ser prioridad."""
    metas = personal_metas(doc)
    if not metas: return None, False
    ids = {a['id'] for a in metas}
    prio, log = doc.get('prio') or {}, doc.get('prioLog') or {}
    if prio.get(ym) in ids: return prio[ym], True
    if log.get(ym) in ids: return log[ym], False
    b = balances(doc)
    open_ = [a for a in metas if not (float(a.get('goal') or 0) > 0 and b[a['id']] >= float(a['goal']))] or metas
    last = lambda i: max([k for k, v in log.items() if v == i and k < ym], default='')
    prog = lambda a: b[a['id']] / float(a['goal']) if float(a.get('goal') or 0) > 0 else b[a['id']] / 1000
    return sorted(open_, key=lambda a: (last(a['id']), prog(a)))[0]['id'], False


def personal_rules(doc, ym):
    metas = personal_metas(doc)
    pct = r2(max(0, 100 - sum(float(r['pct']) for r in active_rules(doc))))
    if not metas or pct <= 0: return []
    pid, _ = priority_for(doc, ym)
    n = len(metas)
    out = []
    for a in metas:
        w = 1 if n == 1 else (PRIO_SHARE if a['id'] == pid else (1 - PRIO_SHARE) / (n - 1))
        out.append({'id': 'p-' + a['id'], 'name': a['name'], 'pct': r2(pct * w), 'accountId': a['id'], 'personal': True, 'prio': a['id'] == pid})
    return out


def dist_plan(doc):
    pend = [t for t in doc['tx'] if t['type'] == 'income' and t.get('pendingDist')]
    accs = {x['id']: x for x in doc['accounts']}
    by = {}
    for t in pend:
        if t['to'] in accs:
            by.setdefault(t['to'], []).append(t)
    ids = list(by)
    main = next((i for i in ids if accs[i].get('kind') == 'main'), ids[0] if ids else None)
    carry = doc.get('carry') or {}
    groups = []
    bal = balances(doc)
    res = mom_reserve(doc, bal)
    for acc_id in ids:
        pend_sum = r2(sum(t['amount'] for t in by[acc_id]))
        avail = r2(max(0, bal.get(acc_id, 0) - res.get(acc_id, 0)))
        base = r2(min(pend_sum, avail))  # nunca más de lo que hay de verdad en la cuenta, sin lo de su madre
        rules = active_rules(doc) + personal_rules(doc, period(today(), doc.get('cutDay', 5)))
        pcts = {r['id']: float(r['pct']) for r in rules}
        cs = {r['id']: (r2(carry.get(r['id'], 0)) if acc_id == main else 0) for r in rules}
        # lo que dé menos de $1 no se transfiere: su porcentaje se reparte entre las demás
        for _ in range(20):
            tiny = [i for i in pcts if pcts[i] > 0 and base * pcts[i] / 100 + cs[i] < MIN_META]
            if not tiny: break
            freed = sum(pcts[i] for i in tiny)
            for i in tiny: pcts[i] = 0
            rw = sum(pcts.values())
            if not rw: break
            for i in pcts: pcts[i] += freed * pcts[i] / rw
        rows = []
        for r in rules:
            rr = dict(r, pct=r2(pcts[r['id']]))
            rows.append({'r': rr, 'raw': r2(base * pcts[r['id']] / 100 + cs[r['id']]) if pcts[r['id']] > 0 else 0, 'c': cs[r['id']]})
        want = r2(min(avail, base + sum(x['c'] for x in rows)))
        tot = r2(sum(x['raw'] for x in rows))
        if rows and tot > 0 and (abs(sum(float(r['pct']) for r in rules) - 100) < 0.01 or tot > want):
            k = max(range(len(rows)), key=lambda i: rows[i]['raw'])
            rows[k]['raw'] = r2(max(0, rows[k]['raw'] + want - tot))
        for x in rows:
            x['big'] = x['raw'] >= MIN_META
        groups.append({'acc': accs[acc_id], 'base': base, 'pend': pend_sum, 'avail': avail, 'rows': rows})
    return pend, groups, accs


def t_plan(a):
    if a.get('prioridad'):
        def setp(doc):
            ym = period(today(), doc.get('cutDay', 5))
            doc.setdefault('prio', {})
            if norm(a['prioridad']) in ('auto', 'automatica'):
                doc['prio'].pop(ym, None)
                return 'automática'
            m = must(personal_metas(doc), a['prioridad'], 'la meta personal')
            doc['prio'][ym] = m['id']
            return m['name']
        mutate(setp, 'prioridad de metas')
    doc, _ = load()
    pend, groups, accs = dist_plan(doc)
    if not pend: return 'No hay ingresos pendientes de distribuir.'
    out = [f'Por distribuir: {money(r2(sum(g["base"] for g in groups)))} de {len(pend)} ingreso(s). Mínimo del banco: $1 por movimiento.']
    for g in groups:
        out.append(f"\nDesde {g['acc']['name']} ({money(g['base'])}):")
        if g['base'] < g['pend']:
            out.append(f"(Ingresos pendientes {money(g['pend'])}, pero suyos en la cuenta hay {money(g['avail'])}: se reparte solo eso, sin el dinero de su madre.)")
        for x in g['rows']:
            dest = accs[x['r']['accountId']]['name']
            if not x['raw']: continue
            out.append(f"- {x['r']['name']} {x['r']['pct']}% → {dest}: {money(x['raw'])}" + (' ★ prioridad' if x['r'].get('prio') else ''))
    pid, manual = priority_for(doc, period(today(), doc.get('cutDay', 5)))
    if pid:
        out.append(f"\nPrioridad de este mes: {accs[pid]['name']} ({'elegida por Kevin' if manual else 'automática, rota cada mes'}). Para cambiarla, plan_distribucion con prioridad.")
    out.append('\nCuando Kevin confirme que lo hizo en el banco, usa confirmar_distribucion.')
    return '\n'.join(out)


def t_confirmar(a):
    skip = {norm(x) for x in (a.get('omitir') or [])}

    def fn(doc):
        pend, groups, accs = dist_plan(doc)
        if not pend: return 'No hay ingresos pendientes de distribuir.'
        carry, moved, lines, d = {}, 0, [], today()
        for g in groups:
            for x in g['rows']:
                r = x['r']
                if not x['big']:
                    continue  # 0: su parte ya se repartió entre las demás
                if norm(r['name']) in skip:
                    continue
                doc['tx'].append({'id': uid(), 'type': 'transfer', 'amount': x['raw'], 'from': g['acc']['id'], 'to': r['accountId'], 'date': d, 'ruleId': r['id'], 'batch': 'mcp', 'note': r['name']})
                moved += x['raw']
                lines.append(f"{r['name']} {money(x['raw'])}")
        for t in pend:
            t['pendingDist'] = False
        doc['carry'] = carry
        ym = period(d, doc.get('cutDay', 5))
        pid, _ = priority_for(doc, ym)
        if pid and any(x['r'].get('personal') and x['big'] and norm(x['r']['name']) not in skip for g in groups for x in g['rows']):
            doc.setdefault('prioLog', {})[ym] = pid
        return f'✅ Distribución confirmada ({money(r2(moved))}): ' + '; '.join(lines)
    return mutate(fn, 'confirmar distribución')


def t_trabajo(a):
    def fn(doc):
        c = must(doc['clients'], a['cliente'], 'al cliente')
        ps = [p for p in doc['projects'] if any(m['clientId'] == c['id'] for m in p['members'])]
        if a.get('proyecto'):
            p = must(ps, a['proyecto'], 'el proyecto del cliente')
        elif len(ps) == 1:
            p = ps[0]
        else:
            raise ValueError('Indica el proyecto: ' + (', '.join(x['name'] for x in ps) or 'no está en ninguno'))
        m = next(m for m in p['members'] if m['clientId'] == c['id'])
        m['done'] = bool(a.get('hecho', True))
        return f"✅ {c['name']} en «{p['name']}»: trabajo {'hecho' if m['done'] else 'pendiente'}."
    return mutate(fn, 'estado trabajo')


def t_agregar_cliente(a):
    def fn(doc):
        p = must(doc['projects'], a['proyecto'], 'el proyecto')
        c = find(doc['clients'], a['cliente'])
        if not c:
            c = new_client(doc, a['cliente'], a.get('telefono', ''))
        elif a.get('telefono'):
            c['phone'] = a['telefono']
        if any(m['clientId'] == c['id'] for m in p['members']):
            return f"{c['name']} ya está en «{p['name']}»."
        p['members'].append({'clientId': c['id'], 'price': r2(a['precio']) if a.get('precio') is not None else p.get('price', 0), 'done': False})
        return f"✅ {c['name']} agregado a «{p['name']}»."
    return mutate(fn, 'agregar cliente')


def t_proyecto(a):
    def fn(doc):
        if any(words(p['name']) == words(a['nombre']) for p in doc['projects']):
            raise ValueError(f"Ya existe el proyecto «{a['nombre']}»")
        if a.get('cuenta'):
            acc_id = account(doc, a['cuenta'])['id']
        else:
            acc_id = uid()
            doc['accounts'].append({'id': acc_id, 'name': a['nombre'], 'kind': 'project', 'icon': '📁', 'color': '#4d8dff', 'goal': 0})
        doc['projects'].append({'id': uid(), 'name': a['nombre'], 'price': r2(a.get('precio', 0)), 'accountId': acc_id, 'members': [], 'color': '#4d8dff', 'archived': False, 'created': today()})
        return f"✅ Proyecto «{a['nombre']}» creado ({money(r2(a.get('precio', 0)))} por cliente)."
    return mutate(fn, 'nuevo proyecto')


def t_movimientos(a):
    doc, _ = load()
    n = int(a.get('cantidad', 10))
    accs = {x['id']: x['name'] for x in doc['accounts']}
    cats = {x['id']: x['name'] for x in doc['categories']}
    srcs = {x['id']: x['name'] for x in doc['sources']}
    cls = {x['id']: x['name'] for x in doc['clients']}
    rows = sorted(doc['tx'], key=lambda t: t['date'], reverse=True)[:n]
    out = []
    for t in rows:
        if t['type'] == 'income': d = f"Ingreso {srcs.get(t.get('sourceId')) or cls.get(t.get('clientId'), '')} → {accs.get(t['to'])}"
        elif t['type'] == 'expense': d = f"Gasto {cats.get(t.get('categoryId'), '')} ← {accs.get(t['from'])}"
        elif t['type'] == 'transfer':
            label = {'mine': 'Retiro para mí', 'mom': 'Entregado a mi madre', 'fromMom': 'Me transfirió mi madre'}.get(flow_kind(doc, t), 'Mover')
            d = f"{label} {accs.get(t['from'])} → {accs.get(t['to'])}"
        else: d = t['type']
        out.append(f"{t['date']} · {d} · {money(t['amount'])}" + (f" · {t['note']}" if t.get('note') else '') + f" [id {t['id']}]")
    return '\n'.join(out) or 'Sin movimientos.'


def describe(doc, t):
    names = {x['id']: x['name'] for k in ('accounts', 'categories', 'sources', 'clients') for x in doc[k]}
    parts = [t['date'], t['type'], money(t['amount'])]
    parts += [names[t[k]] for k in ('categoryId', 'sourceId', 'clientId') if t.get(k) in names]
    if t.get('from') in names: parts.append('de ' + names[t['from']])
    if t.get('to') in names: parts.append('a ' + names[t['to']])
    if t.get('note'): parts.append(t['note'])
    return ' · '.join(parts)


def tx_by_id(doc, tid):
    t = next((x for x in doc['tx'] if x['id'] == tid), None)
    if not t: raise ValueError('No hay ningún movimiento con ese id. Usa movimientos_recientes.')
    return t


def t_borrar_mov(a):
    doc, _ = load()
    t = tx_by_id(doc, a['id'])
    if not a.get('confirmar'):
        return f'Se borraría: {describe(doc, t)}. Pregunta a Kevin y repite con confirmar=true.'

    def fn(doc):
        t = tx_by_id(doc, a['id'])
        doc['tx'] = [x for x in doc['tx'] if x['id'] != t['id'] and x.get('parent') != t['id']]
        if t.get('debtId'):
            for d in doc['debts']:
                d['payments'] = [p for p in d['payments'] if p.get('txId') != t['id']]
        return f'✅ Borrado: {describe(doc, t)}'
    return mutate(fn, 'borrar movimiento')


def t_corregir_mov(a):
    def change(doc):
        t = tx_by_id(doc, a['id'])
        before = describe(doc, t)
        if a.get('monto') is not None:
            if r2(a['monto']) <= 0 and t['type'] != 'adjust': raise ValueError('El monto debe ser mayor a 0')
            if t.get('debtId'): raise ValueError('Es de una deuda: bórralo y regístralo otra vez')
            t['amount'] = r2(a['monto'])
        if a.get('fecha'): t['date'] = a['fecha']
        if a.get('nota') is not None: t['note'] = a['nota']
        if a.get('categoria'): t['categoryId'] = must(doc['categories'], a['categoria'], 'la categoría')['id']
        if a.get('cuenta'):
            acc = account(doc, a['cuenta'])
            t['from' if t.get('from') else 'to'] = acc['id']
            if t['type'] == 'income':
                t['pendingDist'] = bool(t.get('pendingDist')) and acc.get('kind') in ('main', 'cash')
        return before, describe(doc, t)
    if not a.get('confirmar'):
        before, after = change(load()[0])
        return f'Antes: {before}\nDespués: {after}\nPregunta a Kevin y repite con confirmar=true.'

    def fn(doc):
        return '✅ Corregido: ' + change(doc)[1]
    return mutate(fn, 'corregir movimiento')


def t_ajustar(a):
    def fn(doc):
        acc = account(doc, a['cuenta'])
        diff = r2(r2(a['saldo_real']) - balances(doc)[acc['id']])
        if abs(diff) < 0.01: return f"{acc['name']} ya está en {money(r2(a['saldo_real']))}."
        doc['tx'].append({'id': uid(), 'type': 'adjust', 'amount': diff, 'to': acc['id'], 'date': today(), 'note': a.get('nota', '')})
        return f"✅ {acc['name']} ajustada a {money(r2(a['saldo_real']))} (diferencia {money(diff)})."
    return mutate(fn, 'ajustar saldo')


def t_crear_deuda(a):
    total = r2(a['monto'])
    if total <= 0: raise ValueError('El monto debe ser mayor a 0')

    def fn(doc):
        date, cu = a.get('fecha') or today(), int(a.get('cuotas') or 0)
        d = {'id': uid(), 'dir': a['direccion'], 'person': a['persona'].strip(), 'concept': a.get('concepto', ''), 'total': total, 'date': date, 'payments': [],
             'plan': {'cuotas': cu, 'freq': a.get('frecuencia', 'mensual'), 'start': a.get('primer_pago') or date} if cu > 0 else None}
        for k, f in (('fecha_promesa', 'due'), ('recordar', 'remind'), ('telefono', 'phone')):
            if a.get(k): d[f] = a[k]
        doc['debts'].append(d)
        if a.get('cuenta'):
            acc = account(doc, a['cuenta'])
            if d['dir'] == 'debo':
                doc['tx'].append({'id': uid(), 'type': 'debt_in', 'amount': total, 'to': acc['id'], 'date': date, 'debtId': d['id'], 'kindLabel': 'Préstamo recibido'})
            else:
                doc['tx'].append({'id': uid(), 'type': 'debt_out', 'amount': total, 'from': acc['id'], 'date': date, 'debtId': d['id'], 'kindLabel': 'Préstamo dado'})
        return f"✅ Deuda guardada: {'le debo a' if d['dir'] == 'debo' else 'me debe'} {d['person']} {money(total)}."
    return mutate(fn, 'nueva deuda')


def t_pagar_deuda(a):
    amount = r2(a['monto'])
    if amount <= 0: raise ValueError('El monto debe ser mayor a 0')

    def fn(doc):
        left = lambda d: r2(d['total'] - sum(p['amount'] for p in d['payments']))
        d = must([x for x in doc['debts'] if left(x) > 0], a['persona'], 'una deuda pendiente de', key='person')
        pay = {'id': uid(), 'amount': amount, 'date': a.get('fecha') or today(), 'txId': None}
        if a.get('mover', True):
            debo = d['dir'] == 'debo'
            acc = account(doc, a.get('cuenta') or ('deudas' if debo else None))
            t = {'id': uid(), 'type': 'debt_out' if debo else 'debt_in', 'amount': amount, 'date': pay['date'], 'debtId': d['id'], 'kindLabel': 'Pago de deuda' if debo else 'Cobro de préstamo'}
            t['from' if debo else 'to'] = acc['id']
            doc['tx'].append(t)
            pay['txId'] = t['id']
        d['payments'].append(pay)
        return f"✅ Pago de {money(amount)} ({d['person']}). Queda {money(max(0, left(d)))}."
    return mutate(fn, 'pago de deuda')


KINDS = {'categoria': 'categories', 'fuente': 'sources', 'regla': 'rules', 'gasto_fijo': 'fixedExp', 'cuenta': 'accounts', 'proyecto': 'projects', 'cliente': 'clients', 'deuda': 'debts'}
USED = {'categoria': ('categoryId',), 'fuente': ('sourceId',), 'cuenta': ('from', 'to'), 'proyecto': ('projectId',), 'cliente': ('clientId',), 'gasto_fijo': (), 'regla': (), 'deuda': ()}


def t_gestionar(a):
    kind, action = a['tipo'], a['accion']
    key, label = KINDS[kind], 'person' if kind == 'deuda' else 'name'

    def fields(doc, it):
        if a.get('nuevo_nombre'): it[label] = a['nuevo_nombre'].strip()
        if kind == 'categoria' and a.get('grupo'): it['group'] = a['grupo']
        if kind == 'fuente':
            if a.get('tipo_fuente'): it['type'] = a['tipo_fuente']
            if a.get('monto') is not None: it['amount'] = r2(a['monto'])
        if kind == 'regla':
            if a.get('porcentaje') is not None: it['pct'] = r2(a['porcentaje'])
            if a.get('cuenta'): it['accountId'] = account(doc, a['cuenta'])['id']
            if a.get('activo') is not None: it['on'] = bool(a['activo'])
        if kind == 'gasto_fijo':
            if a.get('monto') is not None: it['amount'] = r2(a['monto'])
            if a.get('dia') is not None:
                if not 1 <= int(a['dia']) <= 31: raise ValueError('El día va de 1 a 31')
                it['day'] = int(a['dia'])
            if a.get('categoria'): it['categoryId'] = must(doc['categories'], a['categoria'], 'la categoría')['id']
        if kind == 'cuenta' and a.get('meta') is not None: it['goal'] = r2(a['meta'])
        if kind == 'proyecto':
            if a.get('monto') is not None: it['price'] = r2(a['monto'])
            if a.get('cuenta'): it['accountId'] = account(doc, a['cuenta'])['id']
            if a.get('activo') is not None: it['archived'] = not a['activo']
        if kind == 'cliente':
            if a.get('telefono') is not None: it['phone'] = a['telefono']
            if a.get('nota') is not None: it['note'] = a['nota']
        if kind == 'deuda':
            if a.get('monto') is not None: it['total'] = r2(a['monto'])
            if a.get('nota') is not None: it['concept'] = a['nota']
            for k, f in (('fecha_promesa', 'due'), ('recordar', 'remind'), ('telefono', 'phone')):
                if a.get(k) is not None:
                    if a[k]: it[f] = a[k]
                    else: it.pop(f, None)

    def fn(doc):
        name = a['nombre'].strip()
        if action == 'crear':
            if kind in ('proyecto', 'deuda'): raise ValueError('Usa crear_proyecto o crear_deuda')
            if any(words(x.get(label)) == words(name) for x in doc[key]): raise ValueError(f'Ya existe «{name}»')
            if kind == 'cliente':
                it = new_client(doc, name)
            else:
                base = {'categoria': {'group': 'necesario', 'icon': '🏷️'}, 'fuente': {'type': 'variable', 'amount': 0},
                        'regla': {'pct': 0, 'accountId': 'principal', 'on': True}, 'gasto_fijo': {'amount': 0, 'categoryId': 'c-servicios', 'day': doc.get('cutDay', 5)},
                        'cuenta': {'kind': 'meta', 'icon': '🎯', 'color': '#4d8dff', 'goal': 0}}[kind]
                it = {'id': uid(), 'name': name, **base}
                doc[key].append(it)
            a2 = dict(a); a2.pop('nuevo_nombre', None)
            fields(doc, it)
            return f'✅ Creado ({kind}): {it[label]}'
        it = must(doc[key], name, kind, key=label)
        if action == 'editar':
            fields(doc, it)
            return f'✅ Actualizado ({kind}): {it[label]}'
        if any(t.get(f) == it['id'] for t in doc['tx'] for f in USED[kind]):
            raise ValueError(f'«{it[label]}» tiene movimientos, no se puede borrar')
        if kind == 'cuenta':
            if it.get('kind') == 'main': raise ValueError('La cuenta principal no se borra')
            if any(p.get('accountId') == it['id'] for p in doc['projects']): raise ValueError('Un proyecto usa esa cuenta')
            for r in doc['rules']:
                if r.get('accountId') == it['id']: r['accountId'] = 'principal'
        if kind == 'cliente':
            for p in doc['projects']:
                p['members'] = [m for m in p['members'] if m['clientId'] != it['id']]
        if kind == 'deuda':
            doc['tx'] = [t for t in doc['tx'] if t.get('debtId') != it['id']]
        doc[key] = [x for x in doc[key] if x['id'] != it['id']]
        return f'✅ Borrado ({kind}): {it[label]}'

    if action == 'borrar' and not a.get('confirmar'):
        doc, _ = load()
        it = must(doc[key], a['nombre'], kind, key=label)
        extra = ' (y sus movimientos de dinero)' if kind == 'deuda' else ''
        return f'Se borraría ({kind}): {it[label]}{extra}. Pregunta a Kevin y repite con confirmar=true.'
    return mutate(fn, f'{action} {kind}')


def t_presupuesto(a):
    def fn(doc):
        c = must(doc['categories'], a['categoria'], 'la categoría')
        doc.setdefault('budgets', {})
        monto = r2(a['monto'])
        if monto <= 0:
            doc['budgets'].pop(c['id'], None)
            return f"✅ Presupuesto quitado de {c['name']}"
        doc['budgets'][c['id']] = monto
        return f"✅ Presupuesto de {c['name']}: {money(monto)} al mes"
    return mutate(fn, 'presupuesto')


def t_regla_auto(a):
    """Crea o edita una regla automática que clasifica gastos por palabras de la nota."""
    def fn(doc):
        doc.setdefault('autoRules', [])
        palabras = [w.strip() for w in re.split(r'[,\n]+', a.get('palabras') or '') if w.strip()]
        if not palabras: raise ValueError('Faltan las palabras que activan la regla (ej: uber, cabify)')
        c = must(doc['categories'], a['categoria'], 'la categoría') if a.get('categoria') else None
        tags = [w.lower().lstrip('#') for w in re.split(r'[,\s]+', a.get('etiquetas') or '') if w.strip('# ')]
        rule = next((r for r in doc['autoRules'] if {norm(w) for w in r.get('words', [])} & {norm(w) for w in palabras}), None)
        if rule is None:
            rule = {'id': uid(), 'words': [], 'categoryId': None, 'tags': [], 'merchant': '', 'on': True}
            doc['autoRules'].append(rule)
        rule['words'] = sorted({*rule['words'], *palabras}, key=norm)
        if c: rule['categoryId'] = c['id']
        if tags: rule['tags'] = sorted({*rule.get('tags', []), *tags})
        if a.get('comercio'): rule['merchant'] = a['comercio'].strip()
        return f"✅ Regla automática: «{', '.join(rule['words'])}» → {next((x['name'] for x in doc['categories'] if x['id'] == rule.get('categoryId')), 'sin categoría')}" + (f" · etiquetas {' '.join('#' + x for x in rule['tags'])}" if rule.get('tags') else '')
    return mutate(fn, 'regla automática')


S_ = lambda d: {'type': 'string', 'description': d}
N_ = lambda d: {'type': 'number', 'description': d}
TOOLS = {
    'resumen_finanzas': (t_resumen, 'Resumen de NURVIA: saldos de cuentas y metas, mes actual (ingresos, págate primero, gastos), efectivo sin distribuir, gastos fijos, clientes que deben y deudas.', {}, []),
    'listar': (t_listar, 'Lista cuentas, categorías de gasto, fuentes de ingreso, clientes o proyectos existentes (útil antes de registrar).', {'que': {'type': 'string', 'enum': ['todo', 'cuentas', 'categorias', 'fuentes', 'clientes', 'proyectos']}}, []),
    'registrar_gasto': (t_gasto, 'Registra un gasto. Ej: "gasté 5 en comida en efectivo".', {'monto': N_('Monto en dólares'), 'categoria': S_('Categoría (ej: Comida, Claude, Salidas). Si no existe se crea.'), 'grupo': {'type': 'string', 'enum': list(GROUPS), 'description': 'Grupo si la categoría es nueva'}, 'cuenta': S_('Cuenta de donde sale: banco/principal (por defecto), efectivo, o nombre de meta'), 'nota': S_('Nota opcional'), 'fecha': S_('AAAA-MM-DD, por defecto hoy'), 'crear': {'type': 'boolean', 'description': 'Solo si Kevin quiere una categoría nueva'}}, ['monto', 'categoria']),
    'registrar_ingreso': (t_ingreso, 'Registra un ingreso. Para pagos de clientes usa "cliente" (y opcional "proyecto"). Si entra al banco o en efectivo queda pendiente de distribuir (Kevin lo hace en su banco y luego se confirma); si es a la Cuenta madre no suma.', {'monto': N_('Monto en dólares'), 'fuente': S_('Fuente: Tania, Yomaira, Paola, Papi, Kleber, Negocio, Regalo…'), 'cliente': S_('Nombre del cliente (pago de proyecto)'), 'proyecto': S_('Nombre del proyecto'), 'cuenta': S_('banco/principal, efectivo, madre o nombre de cuenta'), 'distribuir': {'type': 'boolean', 'description': 'Dejarlo pendiente de Págate primero (por defecto sí)'}, 'crear': {'type': 'boolean', 'description': 'Solo si es una persona o fuente nueva'}, 'nota': S_('Nota'), 'fecha': S_('AAAA-MM-DD')}, ['monto']),
    'mover_dinero': (t_mover, 'Mueve dinero entre cuentas o metas.', {'monto': N_('Monto'), 'desde': S_('Cuenta origen'), 'hacia': S_('Cuenta destino'), 'nota': S_('Nota')}, ['monto', 'desde', 'hacia']),
    'registrar_retiro': (t_retiro, 'Registra un retiro del cajero o banco. para="mi": pasa a efectivo de Kevin. para="madre": es dinero de su madre, no cuenta como gasto. Cuando ella le transfiera usa mover_dinero desde "madre" hacia "banco".', {'monto': N_('Monto retirado, sin la comisión'), 'para': {'type': 'string', 'enum': ['mi', 'madre']}, 'comision': N_('Comisión más IVA del cajero (opcional)'), 'comision_la_paga': {'type': 'string', 'enum': ['madre', 'yo'], 'description': 'Solo en retiros para su madre (por defecto la cubre ella)'}, 'desde': S_('Cuenta de donde sale (por defecto el banco)'), 'nota': S_('Nota'), 'fecha': S_('AAAA-MM-DD')}, ['monto', 'para']),
    'plan_distribucion': (t_plan, 'Muestra cuánto mover a cada meta (Págate primero): reglas fijas y metas personales con la prioridad del mes. Solo cambia algo si pasas prioridad.', {'prioridad': S_('Meta personal prioritaria este mes, o "auto" para que rote sola')}, []),
    'confirmar_distribucion': (t_confirmar, 'Marca como hecha la distribución después de que Kevin la hizo en su banco. Lo menor a $1 se reparte entre las demás metas.', {'omitir': {'type': 'array', 'items': {'type': 'string'}, 'description': 'Nombres de reglas que NO movió'}}, []),
    'marcar_trabajo': (t_trabajo, 'Marca el trabajo de un cliente en un proyecto como hecho o pendiente.', {'cliente': S_('Cliente'), 'proyecto': S_('Proyecto (si tiene varios)'), 'hecho': {'type': 'boolean', 'description': 'true = hecho'}}, ['cliente']),
    'agregar_cliente_a_proyecto': (t_agregar_cliente, 'Agrega un cliente (nuevo o guardado) a un proyecto.', {'cliente': S_('Nombre'), 'proyecto': S_('Proyecto'), 'precio': N_('Precio (opcional)'), 'telefono': S_('Teléfono (opcional)')}, ['cliente', 'proyecto']),
    'crear_proyecto': (t_proyecto, 'Crea un proyecto (ej: curso). Por defecto con cuenta propia.', {'nombre': S_('Nombre'), 'precio': N_('Precio por cliente'), 'cuenta': S_('Cuenta donde entra el dinero (opcional)')}, ['nombre']),
    'movimientos_recientes': (t_movimientos, 'Últimos movimientos registrados, con su id.', {'cantidad': N_('Cuántos (por defecto 10)')}, []),
    'borrar_movimiento': (t_borrar_mov, 'Borra un movimiento por id. Sin confirmar=true solo muestra qué se borraría.', {'id': S_('id del movimiento'), 'confirmar': {'type': 'boolean'}}, ['id']),
    'corregir_movimiento': (t_corregir_mov, 'Corrige monto, fecha, nota, categoría o cuenta de un movimiento. Sin confirmar=true solo muestra el cambio.', {'id': S_('id del movimiento'), 'monto': N_('Monto'), 'fecha': S_('AAAA-MM-DD'), 'nota': S_('Nota'), 'categoria': S_('Categoría'), 'cuenta': S_('Cuenta'), 'confirmar': {'type': 'boolean'}}, ['id']),
    'ajustar_saldo': (t_ajustar, 'Pone el saldo real de una cuenta.', {'cuenta': S_('Cuenta'), 'saldo_real': N_('Saldo que hay de verdad'), 'nota': S_('Nota')}, ['cuenta', 'saldo_real']),
    'crear_deuda': (t_crear_deuda, 'Anota una deuda o préstamo.', {'persona': S_('Quién'), 'monto': N_('Total'), 'direccion': {'type': 'string', 'enum': ['debo', 'medeben']}, 'concepto': S_('Concepto'), 'cuotas': N_('Número de cuotas'), 'frecuencia': {'type': 'string', 'enum': ['semanal', 'quincenal', 'mensual']}, 'primer_pago': S_('AAAA-MM-DD'), 'cuenta': S_('Solo si el dinero entró o salió de una cuenta'), 'fecha': S_('AAAA-MM-DD'), 'fecha_promesa': S_('AAAA-MM-DD: cuándo dijo que pagaría (o cuándo debo pagar)'), 'recordar': S_('AAAA-MM-DD: cuándo recordarle a Kevin que cobre'), 'telefono': S_('WhatsApp de la persona')}, ['persona', 'monto', 'direccion']),
    'pagar_deuda': (t_pagar_deuda, 'Registra un pago de una deuda pendiente.', {'persona': S_('Persona'), 'monto': N_('Monto'), 'cuenta': S_('Cuenta (por defecto: fondo para deudas si debo, banco si me deben)'), 'mover': {'type': 'boolean', 'description': 'false = no mover dinero'}, 'fecha': S_('AAAA-MM-DD')}, ['persona', 'monto']),
    'fijar_presupuesto': (t_presupuesto, 'Fija cuánto puede gastar Kevin al mes en una categoría (monto 0 lo quita). El aviso aparece al registrar gastos y en resumen_finanzas.', {'categoria': S_('Categoría existente'), 'monto': N_('Tope mensual en dólares; 0 para quitarlo')}, ['categoria', 'monto']),
    'regla_automatica': (t_regla_auto, 'Crea o amplía una regla que clasifica gastos solos: si la nota contiene alguna palabra, pone etiquetas y comercio. Sirve al registrar, dictar e importar el CSV de la app.', {'palabras': S_('Palabras separadas por coma, ej: uber, cabify'), 'categoria': S_('Categoría a aplicar (opcional)'), 'etiquetas': S_('Etiquetas separadas por espacio, ej: viaje trabajo (opcional)'), 'comercio': S_('Nombre del comercio (opcional)')}, ['palabras']),
    'gestionar': (t_gestionar, 'Crear, editar o borrar categorías, fuentes (ingresos fijos = tipo_fuente fijo), reglas, gastos fijos, cuentas/metas, proyectos, clientes y deudas. Borrar necesita confirmar=true.', {'tipo': {'type': 'string', 'enum': list(KINDS)}, 'accion': {'type': 'string', 'enum': ['crear', 'editar', 'borrar']}, 'nombre': S_('Nombre actual (o el nuevo al crear)'), 'nuevo_nombre': S_('Para renombrar'), 'monto': N_('Monto, precio o total'), 'grupo': {'type': 'string', 'enum': list(GROUPS)}, 'tipo_fuente': {'type': 'string', 'enum': ['fijo', 'variable', 'negocio', 'regalo']}, 'porcentaje': N_('Para reglas'), 'cuenta': S_('Cuenta destino'), 'categoria': S_('Categoría del gasto fijo'), 'dia': N_('Día de cobro del gasto fijo'), 'meta': N_('Meta a juntar'), 'activo': {'type': 'boolean'}, 'telefono': S_('Teléfono'), 'nota': S_('Nota o concepto'), 'fecha_promesa': S_('Deuda: AAAA-MM-DD en que dijo que pagaría ("" para quitar)'), 'recordar': S_('Deuda: AAAA-MM-DD para recordar cobrar ("" para quitar)'), 'confirmar': {'type': 'boolean'}}, ['tipo', 'accion', 'nombre']),
}


# ---------------- protocolo MCP (stdio, JSON-RPC) ----------------
def send(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + '\n')
    sys.stdout.flush()


def handle(msg):
    mid, method, params = msg.get('id'), msg.get('method'), msg.get('params') or {}
    if method == 'initialize':
        return {'protocolVersion': params.get('protocolVersion', '2024-11-05'), 'capabilities': {'tools': {}},
                'serverInfo': {'name': 'nurvia', 'version': '1.0.0'},
                'instructions': 'Finanzas de Kevin (NURVIA Enterprise). Montos en dólares. Usa resumen_finanzas o listar antes de registrar si dudas de nombres. Confirma al usuario lo registrado.'}
    if method == 'ping':
        return {}
    if method == 'tools/list':
        return {'tools': [{'name': n, 'description': d, 'inputSchema': {'type': 'object', 'properties': props, 'required': req}} for n, (_, d, props, req) in TOOLS.items()]}
    if method == 'tools/call':
        name, args = params.get('name'), params.get('arguments') or {}
        if name not in TOOLS:
            raise ValueError(f'Herramienta desconocida: {name}')
        try:
            text, err = TOOLS[name][0](args), False
        except Exception as e:  # el error se devuelve a la IA para que lo explique
            text, err = f'⚠️ {e}', True
        return {'content': [{'type': 'text', 'text': text}], 'isError': err}
    if mid is None:
        return None
    raise LookupError(method)


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stdin.reconfigure(encoding='utf-8')
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue
        if 'id' not in msg:
            continue  # notificaciones
        try:
            res = handle(msg)
            send({'jsonrpc': '2.0', 'id': msg['id'], 'result': res})
        except LookupError as e:
            send({'jsonrpc': '2.0', 'id': msg['id'], 'error': {'code': -32601, 'message': f'Método no soportado: {e}'}})
        except Exception as e:
            send({'jsonrpc': '2.0', 'id': msg['id'], 'error': {'code': -32603, 'message': str(e)}})


if __name__ == '__main__':
    main()
