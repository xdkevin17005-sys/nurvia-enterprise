#!/usr/bin/env python3
"""Servidor MCP de NURVIA Enterprise.

Permite que Claude (u otra IA compatible con MCP) lea y registre movimientos en la app.
Los datos viven en data.json del repositorio privado de GitHub (el mismo que usa la app al sincronizar).
Token: variable NURVIA_TOKEN o, si no existe, el de `gh auth token`.
Sin dependencias externas: solo Python 3.
"""
import base64, datetime, json, os, random, string, subprocess, sys, time, unicodedata, urllib.error, urllib.request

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


def find(items, name, key='name'):
    if not name:
        return None
    n = norm(name)
    for it in items:
        if it.get('id') == name or norm(it.get(key)) == n:
            return it
    for it in items:
        v = norm(it.get(key))
        if v and (n in v or v in n):
            return it
    return None


def account(doc, name, default_kind='main'):
    accs = doc['accounts']
    if name:
        n = norm(name)
        alias = {'banco': 'main', 'principal': 'main', 'cuenta': 'main', 'efectivo': 'cash', 'cash': 'cash', 'mami': 'external', 'mama': 'external'}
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
        elif ty in ('expense', 'debt_out') and t.get('from') in b:
            b[t['from']] -= amt
        elif ty == 'transfer':
            if t.get('from') in b: b[t['from']] -= amt
            if t.get('to') in b: b[t['to']] += amt
    return {k: r2(v) for k, v in b.items()}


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
    for acc in doc['accounts']:
        ext = acc.get('kind') == 'external'
        if not ext: total += b[acc['id']]
        lines.append(f"- {acc['name']}: {money(b[acc['id']])}" + (' (externa, no suma)' if ext else ''))
    lines.append(f'**Total: {money(r2(total))}**')
    txs = [t for t in doc['tx'] if period(t['date'], cut) == ym]
    kind = {x['id']: x.get('kind') for x in doc['accounts']}
    inc = r2(sum(t['amount'] for t in txs if t['type'] == 'income' and kind.get(t.get('to')) != 'external'))
    dist = r2(sum(t['amount'] for t in txs if t['type'] == 'transfer' and t.get('ruleId')))
    cats = {c['id']: c for c in doc['categories']}
    groups = {}
    for t in txs:
        if t['type'] == 'expense':
            g = cats.get(t.get('categoryId'), {}).get('group', 'necesario')
            groups[g] = r2(groups.get(g, 0) + t['amount'])
    spent = r2(sum(groups.values()))
    lines += [f'\n## Mes actual ({ym}, inicia el día {cut})', f'- Ingresos A: {money(inc)}', f'- Págate primero: {money(dist)}', f'- Ingreso neto: {money(r2(inc - dist))}']
    for g, n in GROUPS.items():
        lines.append(f'- {n}: {money(groups.get(g, 0))}')
    lines.append(f'- Saldo del mes: {money(r2(inc - dist - spent))}')
    pend = [t for t in doc['tx'] if t['type'] == 'income' and t.get('pendingDist')]
    if pend:
        lines.append(f'\n💵 Efectivo sin distribuir: {money(r2(sum(t["amount"] for t in pend)))}')
    fx = doc.get('fixedExp', [])
    if fx:
        lines.append('\n## Gastos fijos')
        for f in fx:
            ok = any(t['type'] == 'expense' and t.get('fixedId') == f['id'] and period(t['date'], cut) == ym for t in doc['tx'])
            lines.append(f"- {f['name']} {money(f['amount'])} (día {f['day']}): {'pagado' if ok else 'PENDIENTE'}")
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
            ds.append(f"- {'Le debo a' if d['dir'] == 'debo' else 'Me debe'} {d['person']}: {money(left)}")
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
        c = find(doc['categories'], a.get('categoria'))
        if not c:
            c = {'id': uid(), 'name': (a.get('categoria') or 'Otros').strip().capitalize(), 'group': a.get('grupo') or 'necesario', 'icon': '🏷️'}
            doc['categories'].append(c)
        acc = account(doc, a.get('cuenta'))
        fixed = find(doc.get('fixedExp', []), a.get('categoria'))
        doc['tx'].append({'id': uid(), 'type': 'expense', 'amount': amount, 'categoryId': c['id'], 'from': acc['id'], 'date': a.get('fecha') or today(), 'note': a.get('nota', ''), 'fixedId': fixed['id'] if fixed else None})
        return f"✅ Gasto registrado: {money(amount)} en {c['name']} ({GROUPS.get(c['group'])}) desde {acc['name']}."
    return mutate(fn, f'gasto {amount}')


def t_ingreso(a):
    amount = r2(a['monto'])
    if amount <= 0: raise ValueError('El monto debe ser mayor a 0')

    def fn(doc):
        date = a.get('fecha') or today()
        pid = cid = sid = None
        msg_from = ''
        if a.get('cliente'):
            c = find(doc['clients'], a['cliente'])
            if not c:
                c = {'id': uid(), 'name': a['cliente'].strip(), 'phone': '', 'note': ''}
                doc['clients'].append(c)
            p = find(doc['projects'], a.get('proyecto')) if a.get('proyecto') else None
            if not p:
                mine = [x for x in doc['projects'] if any(m['clientId'] == c['id'] for m in x['members'])]
                p = next((x for x in mine if any(m['clientId'] == c['id'] and float(m.get('price') or 0) - paid(doc, x['id'], c['id']) > 0 for m in x['members'])), mine[0] if mine else None)
            if not p:
                raise ValueError(f"{c['name']} no está en ningún proyecto. Indica el proyecto.")
            if not any(m['clientId'] == c['id'] for m in p['members']):
                p['members'].append({'clientId': c['id'], 'price': p.get('price', 0), 'done': False})
            pid, cid = p['id'], c['id']
            msg_from = f"{c['name']} · {p['name']}"
            default_acc = next((x for x in doc['accounts'] if x['id'] == p.get('accountId')), None)
        else:
            s = find(doc['sources'], a.get('fuente'))
            if not s:
                s = {'id': uid(), 'name': (a.get('fuente') or 'Otro').strip().capitalize(), 'type': 'variable', 'amount': 0}
                doc['sources'].append(s)
            sid = s['id']
            msg_from = s['name']
            default_acc = None
        acc = account(doc, a.get('cuenta')) if a.get('cuenta') else (default_acc or account(doc, None))
        tid = uid()
        pend = acc.get('kind') in ('main', 'cash') and a.get('distribuir', True)
        doc['tx'].append({'id': tid, 'type': 'income', 'amount': amount, 'sourceId': sid, 'projectId': pid, 'clientId': cid, 'to': acc['id'], 'date': date, 'note': a.get('nota', ''), 'pendingDist': bool(pend)})
        extra = ''
        if pend:
            extra = ' Quedó pendiente de distribuir: usa plan_distribucion para ver cuánto mover a cada meta en el banco.'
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


MIN_META = 1.0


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
    for acc_id in ids:
        base = r2(sum(t['amount'] for t in by[acc_id]))
        rows = []
        for r in active_rules(doc):
            c = r2(carry.get(r['id'], 0)) if acc_id == main else 0
            raw = r2(base * float(r['pct']) / 100 + c)
            rows.append({'r': r, 'raw': raw, 'big': raw >= MIN_META})
        groups.append({'acc': accs[acc_id], 'base': base, 'rows': rows})
    return pend, groups, accs


def t_plan(a):
    doc, _ = load()
    pend, groups, accs = dist_plan(doc)
    if not pend: return 'No hay ingresos pendientes de distribuir.'
    out = [f'Por distribuir: {money(r2(sum(t["amount"] for t in pend)))} de {len(pend)} ingreso(s). Mínimo del banco: $1 por movimiento.']
    for g in groups:
        out.append(f"\nDesde {g['acc']['name']} ({money(g['base'])}):")
        for x in g['rows']:
            dest = accs[x['r']['accountId']]['name']
            out.append(f"- {x['r']['name']} {x['r']['pct']}% → {dest}: {money(x['raw'])}" + ('' if x['big'] else ' (menos de $1, se acumula)'))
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
                    carry[r['id']] = r2(carry.get(r['id'], 0) + x['raw'])
                    continue
                if norm(r['name']) in skip:
                    continue
                doc['tx'].append({'id': uid(), 'type': 'transfer', 'amount': x['raw'], 'from': g['acc']['id'], 'to': r['accountId'], 'date': d, 'ruleId': r['id'], 'note': r['name']})
                moved += x['raw']
                lines.append(f"{r['name']} {money(x['raw'])}")
        for t in pend:
            t['pendingDist'] = False
        doc['carry'] = carry
        return f'✅ Distribución confirmada ({money(r2(moved))}): ' + '; '.join(lines)
    return mutate(fn, 'confirmar distribución')


def t_trabajo(a):
    def fn(doc):
        c = find(doc['clients'], a['cliente'])
        if not c: raise ValueError(f"No encontré al cliente «{a['cliente']}»")
        ps = [p for p in doc['projects'] if any(m['clientId'] == c['id'] for m in p['members'])]
        p = find(ps, a.get('proyecto')) if a.get('proyecto') else (ps[0] if len(ps) == 1 else None)
        if not p: raise ValueError('Indica el proyecto: ' + ', '.join(x['name'] for x in ps))
        m = next(m for m in p['members'] if m['clientId'] == c['id'])
        m['done'] = bool(a.get('hecho', True))
        return f"✅ {c['name']} en «{p['name']}»: trabajo {'hecho' if m['done'] else 'pendiente'}."
    return mutate(fn, 'estado trabajo')


def t_agregar_cliente(a):
    def fn(doc):
        p = find(doc['projects'], a['proyecto'])
        if not p: raise ValueError(f"No encontré el proyecto «{a['proyecto']}»")
        c = find(doc['clients'], a['cliente'])
        if not c:
            c = {'id': uid(), 'name': a['cliente'].strip(), 'phone': a.get('telefono', ''), 'note': ''}
            doc['clients'].append(c)
        elif a.get('telefono'):
            c['phone'] = a['telefono']
        if any(m['clientId'] == c['id'] for m in p['members']):
            return f"{c['name']} ya está en «{p['name']}»."
        p['members'].append({'clientId': c['id'], 'price': r2(a['precio']) if a.get('precio') is not None else p.get('price', 0), 'done': False})
        return f"✅ {c['name']} agregado a «{p['name']}»."
    return mutate(fn, 'agregar cliente')


def t_proyecto(a):
    def fn(doc):
        pid = uid()
        acc_id = None
        if a.get('cuenta'):
            acc_id = account(doc, a['cuenta'])['id']
        else:
            acc = {'id': uid(), 'name': a['nombre'], 'kind': 'project', 'icon': '📁', 'color': '#4d8dff', 'goal': 0}
            doc['accounts'].append(acc)
            acc_id = acc['id']
        doc['projects'].append({'id': pid, 'name': a['nombre'], 'price': r2(a.get('precio', 0)), 'accountId': acc_id, 'members': [], 'color': '#4d8dff', 'archived': False, 'created': today()})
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
        elif t['type'] == 'transfer': d = f"Mover {accs.get(t['from'])} → {accs.get(t['to'])}"
        else: d = t['type']
        out.append(f"{t['date']} · {d} · {money(t['amount'])}" + (f" · {t['note']}" if t.get('note') else ''))
    return '\n'.join(out) or 'Sin movimientos.'


S_ = lambda d: {'type': 'string', 'description': d}
N_ = lambda d: {'type': 'number', 'description': d}
TOOLS = {
    'resumen_finanzas': (t_resumen, 'Resumen de NURVIA: saldos de cuentas y metas, mes actual (ingresos, págate primero, gastos), efectivo sin distribuir, gastos fijos, clientes que deben y deudas.', {}, []),
    'listar': (t_listar, 'Lista cuentas, categorías de gasto, fuentes de ingreso, clientes o proyectos existentes (útil antes de registrar).', {'que': {'type': 'string', 'enum': ['todo', 'cuentas', 'categorias', 'fuentes', 'clientes', 'proyectos']}}, []),
    'registrar_gasto': (t_gasto, 'Registra un gasto. Ej: "gasté 5 en comida en efectivo".', {'monto': N_('Monto en dólares'), 'categoria': S_('Categoría (ej: Comida, Claude, Salidas). Si no existe se crea.'), 'grupo': {'type': 'string', 'enum': list(GROUPS), 'description': 'Grupo si la categoría es nueva'}, 'cuenta': S_('Cuenta de donde sale: banco/principal (por defecto), efectivo, o nombre de meta'), 'nota': S_('Nota opcional'), 'fecha': S_('AAAA-MM-DD, por defecto hoy')}, ['monto', 'categoria']),
    'registrar_ingreso': (t_ingreso, 'Registra un ingreso. Para pagos de clientes usa "cliente" (y opcional "proyecto"). Si entra al banco o en efectivo queda pendiente de distribuir (Kevin lo hace en su banco y luego se confirma); si es a la cuenta de mami no suma.', {'monto': N_('Monto en dólares'), 'fuente': S_('Fuente: Tania, Yomaira, Paola, Papi, Kleber, Negocio, Regalo…'), 'cliente': S_('Nombre del cliente (pago de proyecto)'), 'proyecto': S_('Nombre del proyecto'), 'cuenta': S_('banco/principal, efectivo, mami o nombre de cuenta'), 'distribuir': {'type': 'boolean', 'description': 'Dejarlo pendiente de Págate primero (por defecto sí)'}, 'nota': S_('Nota'), 'fecha': S_('AAAA-MM-DD')}, ['monto']),
    'mover_dinero': (t_mover, 'Mueve dinero entre cuentas o metas.', {'monto': N_('Monto'), 'desde': S_('Cuenta origen'), 'hacia': S_('Cuenta destino'), 'nota': S_('Nota')}, ['monto', 'desde', 'hacia']),
    'plan_distribucion': (t_plan, 'Muestra cuánto mover a cada meta (Págate primero) de los ingresos pendientes, respetando el mínimo de $1 del banco. No cambia nada.', {}, []),
    'confirmar_distribucion': (t_confirmar, 'Marca como hecha la distribución después de que Kevin la hizo en su banco. Montos < $1 se acumulan.', {'omitir': {'type': 'array', 'items': {'type': 'string'}, 'description': 'Nombres de reglas que NO movió'}}, []),
    'marcar_trabajo': (t_trabajo, 'Marca el trabajo de un cliente en un proyecto como hecho o pendiente.', {'cliente': S_('Cliente'), 'proyecto': S_('Proyecto (si tiene varios)'), 'hecho': {'type': 'boolean', 'description': 'true = hecho'}}, ['cliente']),
    'agregar_cliente_a_proyecto': (t_agregar_cliente, 'Agrega un cliente (nuevo o guardado) a un proyecto.', {'cliente': S_('Nombre'), 'proyecto': S_('Proyecto'), 'precio': N_('Precio (opcional)'), 'telefono': S_('Teléfono (opcional)')}, ['cliente', 'proyecto']),
    'crear_proyecto': (t_proyecto, 'Crea un proyecto (ej: curso). Por defecto con cuenta propia.', {'nombre': S_('Nombre'), 'precio': N_('Precio por cliente'), 'cuenta': S_('Cuenta donde entra el dinero (opcional)')}, ['nombre']),
    'movimientos_recientes': (t_movimientos, 'Últimos movimientos registrados.', {'cantidad': N_('Cuántos (por defecto 10)')}, []),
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
