"""Tijera, navaja y máquina (y una peineta que hoy no se usa), livianas para dibujarse en vivo. Unidades: centímetros.
Cada pieza es una malla con: posición, normal, material y sombra propia (AO). Uso: python herramientas.py  ->  modelos/*.json"""
import numpy as np, json, base64, os, sys, math
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos'); os.makedirs(SAL, exist_ok=True)
ACERO, OSCURO, NEGRO, ROJO, GOMA, HUESO, SATIN = range(7)
pi = np.pi; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

class Malla:
    def __init__(s): s.V, s.N, s.M, s.F, s.n = [], [], [], [], 0
    def suma(s, V, N, F, m): V, N, F = np.asarray(V, float).reshape(-1, 3), np.asarray(N, float).reshape(-1, 3), np.asarray(F, int).reshape(-1, 3); s.V.append(V); s.N.append(N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)); s.M.append(np.full(len(V), m)); s.F.append(F + s.n); s.n += len(V)
    def rejilla(s, P, m, cu=False, cv=False, inv=False, N=None):
        """Superficie a partir de una grilla de puntos P[u,v]; normales suaves dentro de la grilla."""
        nu, nv = P.shape[:2]
        if N is None:
            d = lambda A, ax, c: (np.roll(A, -1, ax) - np.roll(A, 1, ax)) if c else np.gradient(A, axis=ax)
            N = np.cross(d(P, 0, cu), d(P, 1, cv)); q = np.linalg.norm(N, axis=2) < 1e-9
            if q.any(): c = P.reshape(-1, 3).mean(0); N[q] = (P - c)[q]
        i, j = np.meshgrid(np.arange(nu if cu else nu - 1), np.arange(nv if cv else nv - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); a, b, c, d = i * nv + j, (i + 1) % nu * nv + j, (i + 1) % nu * nv + (j + 1) % nv, i * nv + (j + 1) % nv
        F = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); X = P.reshape(-1, 3); ar = np.linalg.norm(np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]), axis=1); F = F[ar > 1e-10]
        if inv: N = -N; F = F[:, ::-1]
        s.suma(P, N, F, m)
    def mueve(s, f, desde=0):  # f(V)->V rígido, desde una parte dada
        for k in range(desde, len(s.V)): o = f(np.zeros((1, 3))); s.N[k] = f(s.N[k]) - o; s.V[k] = f(s.V[k])
    def espejo_x(s, desde): 
        for k in range(desde, len(s.V)): s.V[k] = s.V[k] * [-1, 1, 1]; s.N[k] = s.N[k] * [-1, 1, 1]; s.F[k] = s.F[k][:, ::-1]
    def guarda(s, nombre):
        V, N, M, F = map(np.concatenate, (s.V, s.N, s.M, s.F)); c = (V.max(0) + V.min(0)) / 2; e = np.abs(V).max()
        t = BVHTree.FromPolygons(V.tolist(), F.tolist()); g = np.random.default_rng(1); D = g.normal(size=(40, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); A = np.zeros(len(V))
        for i, (p, n) in enumerate(zip(V, N)):
            d = D + n * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); o = Vector(p + n * .02); A[i] = sum(1 - min(1, (h[3] or 9) / 2.2) if (h := t.ray_cast(o, Vector(q), 2.2))[0] is not None else 0 for q in d) / len(D)
        ao = np.clip(1 - A * 1.15, 0, 1); b = np.zeros(len(V), dtype=[('p', '<i2', 4), ('n', 'i1', 4)]); b['p'][:, :3] = np.round(V / e * 32767); b['p'][:, 3] = np.round(ao * 32767); b['n'][:, :3] = np.round(N * 127); b['n'][:, 3] = M
        # orden de triángulos y vértices tal cual: son pocas piezas
        assert len(V) < 65536; datos = b.tobytes() + F.astype('<u2').tobytes(); json.dump(dict(e=round(float(e), 4), v=len(V), i=int(F.size), datos=base64.b64encode(datos).decode()), open(f'{SAL}/{nombre}.json', 'w')); print(nombre, len(V), 'vértices', len(F), 'triángulos', os.path.getsize(f'{SAL}/{nombre}.json') // 1024, 'KB', np.round(V.min(0), 1), np.round(V.max(0), 1))

def curva(P, n):  # Catmull-Rom por puntos
    P = np.asarray(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, len(P) - 3 - 1e-9, n); i = t.astype(int); f = (t - i)[:, None]; a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def barra(m, C, W, H, mat, nv=20, ex=2.4, tapas=True, cerrado=False, arriba=(0, 0, 1)):
    """Sección superelíptica a lo largo de una curva. W = ancho en el plano, H = alto."""
    C = np.asarray(C, float); T = (np.roll(C, -1, 0) - np.roll(C, 1, 0)) if cerrado else np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); U = np.broadcast_to(np.array(arriba, float), T.shape); B = np.cross(U, T); B /= np.linalg.norm(B, axis=1, keepdims=True); U = np.cross(T, B)
    a = np.linspace(0, 2 * pi, nv, endpoint=False); ca, sa = np.cos(a), np.sin(a); q = lambda v: np.sign(v) * np.abs(v) ** (2 / ex); W, H = np.broadcast_to(W, len(C)), np.broadcast_to(H, len(C))
    P = C[:, None] + B[:, None] * (q(ca)[None, :] * W[:, None] / 2)[..., None] + U[:, None] * (q(sa)[None, :] * H[:, None] / 2)[..., None]
    m.rejilla(P, mat, cu=cerrado, cv=True, inv=True)
    if tapas and not cerrado:
        for k, s in ((0, -1), (-1, 1)): m.suma(np.vstack([P[k], C[k]]), np.tile(T[k] * s, (nv + 1, 1)), [[i, (i + 1) % nv, nv] if s > 0 else [(i + 1) % nv, i, nv] for i in range(nv)], mat)
def torno(m, R, Z, mat, c=(0, 0, 0), eje='z', n=40, moleteo=0):  # perfil girado; corta el perfil en esquinas para que se vean firmes
    a = np.linspace(0, 2 * pi, n, endpoint=False); lado = -1 if Z[0] > Z[-1] else 1   # que la normal mire siempre hacia afuera
    for k in range(len(R) - 1):
        r = np.array([R[k], R[k + 1]])[:, None] * (1 + (moleteo * ((np.arange(n) % 2) * 2 - 1) if moleteo else 0)); z = np.repeat(np.array([Z[k], Z[k + 1]])[:, None], n, 1); P = np.stack([r * np.cos(a), r * np.sin(a), z], -1); dr, dz = R[k + 1] - R[k], Z[k + 1] - Z[k]; N = np.stack([np.cos(a) * dz, np.sin(a) * dz, np.full(n, -dr)], -1) * lado; N = np.stack([N, N])
        if eje == 'x': P, N = P[..., [2, 0, 1]], N[..., [2, 0, 1]]
        if eje == 'y': P, N = P[..., [1, 2, 0]], N[..., [1, 2, 0]]
        m.rejilla(P + np.array(c), mat, cv=True, N=N, inv=False)
        F = m.F[-1]; V, Nn = m.V[-1], m.N[-1]; f0 = F - F.min(); q = np.einsum('ij,ij->i', np.cross(V[f0[:, 1]] - V[f0[:, 0]], V[f0[:, 2]] - V[f0[:, 0]]), Nn[f0[:, 0]]); m.F[-1] = np.where((q < 0)[:, None], F[:, ::-1], F)
def caja(m, c, t, mat, b=.05):  # caja con cantos biselados
    c, t = np.array(c, float), np.array(t, float) / 2; b = min(b, *(t * .9))
    for ax in range(3):
        for s in (-1, 1):
            u, v = [(1, 2), (2, 0), (0, 1)][ax]; P = np.zeros((4, 4, 3)); N = np.zeros((4, 4, 3)); k = [-1, -1, 1, 1]; w = [0, 1, 1, 0]
            for i in range(4):
                for j in range(4): P[i, j, u] = k[i] * (t[u] - b * (w[i])) ; P[i, j, v] = k[j] * (t[v] - b * w[j]); P[i, j, ax] = s * (t[ax] - b * (.5 if 0 in (w[i], w[j]) else 0)); P[i, j, u] = k[i] * (t[u] - (b if w[i] else b * .5)); P[i, j, v] = k[j] * (t[v] - (b if w[j] else b * .5)); N[i, j, ax] = s; N[i, j, u] = k[i] * (0 if w[i] else 1); N[i, j, v] = k[j] * (0 if w[j] else 1)
            m.rejilla(P + c, mat, N=N, inv=False)
            if s < 0: m.F[-1] = m.F[-1][:, ::-1]

# ------------------------------------------------------------------ tijera
def media(m, lado):
    z0 = .012
    y = np.concatenate([np.linspace(-.55, 7.3, 34), 7.3 + .75 * np.sin(np.linspace(.1, 1, 8) * pi / 2)]); w = 1.06 - .60 * ss(-.5, 7.6, y) ** 1.0; w = w * np.sqrt(np.clip(1 - ((y - 7.3) / .76).clip(0) ** 2, .0004, 1)); filo = -.13 + .0 * y + .04 * np.sin((y / 7.6).clip(0, 1) * pi); h = .27 - .13 * ss(0, 8, y)
    v = np.linspace(0, 1, 9)
    ext = np.stack([np.stack([filo + w * t, y, z0 + h * (1 - (1 - np.clip(t / .72, 0, 1)) ** 1.7) * (1 - .10 * max(0, (t - .72) / .28) ** 2)], -1) for t in v], 1); m.rejilla(ext, ACERO, inv=True)             # cara de afuera, curva
    m.rejilla(np.stack([np.stack([filo + w * t, y, np.full_like(y, z0) + .02 * math.sin(pi * t)], -1) for t in (0, .5, 1)], 1), SATIN)                                                                    # cara plana
    lom = np.stack([ext[:, -1], ext[:, -1] * [1, 1, 0] + [0, 0, z0]], 1); m.rejilla(lom, ACERO, inv=True)
    C = curva([(.36, .35), (.30, -.5), (-.05, -1.7), (-.62, -3.2), (-1.02, -4.6), (-1.02, -5.55)], 30); t = np.linspace(0, 1, 30); zc = .16 - .16 * ss(.25, .8, t)
    barra(m, np.column_stack([C, zc]), 1.02 - .50 * ss(0, .6, t) + .05 * ss(.8, 1, t), .27 + .20 * ss(.15, .8, t), ACERO, 18, 2.7)
    a = np.linspace(0, 2 * pi, 44, endpoint=False); cx, cy, rx, ry = -1.72, -7.0, 1.27, 1.56 if lado > 0 else 1.44
    barra(m, np.column_stack([cx + rx * np.cos(a) - .10 * np.sin(a), cy + ry * np.sin(a), 0 * a]), .46, .50, ACERO, 16, 2.3, cerrado=True)
    barra(m, np.column_stack([cx + (rx - .20) * np.cos(a) - .10 * np.sin(a), cy + (ry - .20) * np.sin(a), 0 * a]), .26, .40, ROJO, 10, 2, cerrado=True)
    if lado > 0: C = curva([(-1.95, -8.45), (-2.12, -9.0), (-2.62, -9.55), (-3.25, -9.62)], 14); barra(m, np.column_stack([C, 0 * C[:, 0]]), .40 - .16 * np.linspace(0, 1, 14), .34 - .10 * np.linspace(0, 1, 14), ACERO, 12)
def tijera():
    m = Malla(); ab = math.radians(13)
    rot = lambda an: (lambda V: np.column_stack([V[:, 0] * math.cos(an) - V[:, 1] * math.sin(an), V[:, 0] * math.sin(an) + V[:, 1] * math.cos(an), V[:, 2]]))
    media(m, 1); m.mueve(rot(-ab)); k = len(m.V); media(m, -1)
    for i in range(k, len(m.V)): m.V[i] = m.V[i] * [-1, 1, -1]; m.N[i] = m.N[i] * [-1, 1, -1]
    m.mueve(rot(ab), k)
    for i in range(k, len(m.M)): m.M[i] = m.M[i] + 16
    torno(m, [0, .20, .24, .40, .43, .43], [.42, .42, .38, .38, .35, .22], OSCURO, moleteo=0); torno(m, [.30, .30], [.386, .40], ROJO); torno(m, [.43, .40, 0], [-.24, -.33, -.33], OSCURO); caja(m, (0, 0, .425), (.34, .06, .012), NEGRO, .004)
    m.mueve(lambda V: V + [0, .9, 0]); m.guarda('tijera')

# ------------------------------------------------------------------ navaja
def navaja(ab=148):
    m = Malla(); L = 7.4; x = np.concatenate([np.linspace(0, L - .8, 26), L - .8 + .8 * np.sin(np.linspace(.12, 1, 9) * pi / 2)]); pun = np.sqrt(np.clip(1 - ((x - (L - .8)) / .81).clip(0) ** 2, .001, 1))
    alto = 1.80 * (.30 + .70 * pun) * (1 - .42 * (1 - ss(-.1, .75, x))); v = np.linspace(0, 1, 15); g = (.20 * np.exp(-(v / .20) ** 2) + .055 * np.exp(-((v - .20) / .5) ** 2) * (1 - v) + .004)
    for s in (-1, 1): P = np.stack([np.stack([x + .10 * t, .30 - alto * t, np.full_like(x, s * q) * (.12 + .88 * pun)], -1) for t, q in zip(v, g)], 1); m.rejilla(P, ACERO, inv=s > 0)
    m.rejilla(np.stack([np.stack([x, np.full_like(x, .30) + .07 * math.cos(q), .20 * math.sin(q) * (.12 + .88 * pun)], -1) for q in np.linspace(-pi / 2, pi / 2, 7)], 1), ACERO)
    C = curva([(.35, .02), (-.7, .02), (-1.9, .0), (-3.2, .02), (-4.2, .22), (-5.2, .85), (-5.95, 1.7)], 30); t = np.linspace(0, 1, 30); barra(m, np.column_stack([C, 0 * t]), .78 - .16 * ss(0, .3, t) - .16 * ss(.55, 1, t), .40 - .16 * ss(.45, 1, t), ACERO, 16, 2.6)
    m.mueve(lambda V: V + [3.05, 0, 0]); an = math.radians(-ab); m.mueve(lambda V: np.column_stack([V[:, 0] * math.cos(an) - V[:, 1] * math.sin(an), V[:, 0] * math.sin(an) + V[:, 1] * math.cos(an), V[:, 2]]))
    for i in range(len(m.M)): m.M[i] = m.M[i] + 16
    n = 56; t = (1 - np.cos(np.linspace(0, pi, n))) / 2; xs = .70 - 14.1 * t; cy = -.42 * np.sin(pi * t) + .30 * np.sin(2 * pi * t); W = 1.12 + .34 * np.sin(pi * t) ** 2 + .22 * ss(.72, .98, t); q = W / 2 / 14.1; W = W * np.sqrt(np.clip(1 - (1 - np.minimum(t, 1 - t) / q).clip(0) ** 2, .0004, 1))
    for s in (-1, 1): barra(m, np.column_stack([xs, cy, np.full(n, s * (.44 + .02 * np.sin(pi * t)))]), W, .24 * np.sqrt(np.clip(W / W.max() * 1.6, .02, 1)), ROJO, 20, 2.5)
    for px in (0, -7.0, -13.0):
        py = float(np.interp(-px, -xs, cy)); r = .25 if px != -7 else .15
        for s in (-1, 1): torno(m, [.0, r * .6, r, r], [s * .70, s * .685, s * .62, s * .5], ACERO, (px, py, 0), n=24)
    barra(m, np.column_stack([np.linspace(-13.35, -12.2, 6), np.interp(np.linspace(13.35, 12.2, 6), -xs, cy), np.zeros(6)]), 1.0, .60, OSCURO, 14, 3)
    m.mueve(lambda V: V + [4.2, 1.2, 0]); m.guarda('navaja')

# ------------------------------------------------------------------ máquina
def maquina():
    m = Malla(); n = 44; t = np.linspace(0, 1, n); y = -8.2 + 13.6 * t
    W = 3.75 + .95 * ss(.55, .98, t) - .42 * np.exp(-((t - .52) / .20) ** 2) + .25 * np.exp(-((t - .12) / .2) ** 2); H = 3.05 + .22 * np.exp(-((t - .2) / .25) ** 2) - .55 * ss(.62, 1, t); fin = np.sqrt(np.clip(1 - (1 - (t / .085).clip(0, 1)) ** 2.4, .02, 1)); zc = .25 * np.sin(pi * t) - .30 * ss(.6, 1, t)
    barra(m, np.column_stack([0 * t, y, zc]), W * fin, H * fin, NEGRO, 40, 2.9)
    # tapa metálica de adelante, apenas levantada del cuerpo
    u = np.linspace(-1, 1, 25); T = np.linspace(.30, .985, 26); w = np.interp(T, t, W) * .5 * (.80 - .10 * (1 - ss(.30, .42, T))); h = np.interp(T, t, H) / 2; c = np.interp(T, t, zc); f = np.sqrt(np.clip(1 - ((.36 - T) / .062).clip(0) ** 2, .02, 1))
    tz = lambda k: c + h * (1 - np.abs(k * .80 * f) ** 2.9) ** (1 / 2.9) + .055 * (1 - abs(k) ** 14)
    m.rejilla(np.stack([np.stack([w * f * k, -8.2 + 13.6 * T, tz(k)], -1) for k in u], 1), SATIN, inv=True)
    for k in range(5): yy = -2.55 + .42 * k; barra(m, np.column_stack([np.linspace(-.95, .95, 8), np.full(8, yy), np.full(8, float(np.interp((yy + 8.2) / 13.6, t, zc) + np.interp((yy + 8.2) / 13.6, t, H) / 2) + .05)]), .13, .10, OSCURO, 8, 2)
    # interruptor y luz
    zz = float(np.interp(.30, t, zc) + np.interp(.30, t, H) / 2); barra(m, np.column_stack([np.zeros(12), np.linspace(-6.2, -4.7, 12), np.full(12, zz - .04)]), .72 * np.sqrt(np.clip(1 - np.linspace(-1, 1, 12) ** 6, .05, 1)), .30, OSCURO, 14, 2.4); barra(m, np.column_stack([np.zeros(8), np.linspace(-5.45, -4.95, 8), np.full(8, zz + .10)]), .52, .22, ROJO, 12, 2.4)
    # anillo rojo de la base y palanca lateral
    k = .115; W1, H1, z1 = (float(np.interp(k, t, q)) for q in (W * fin, H * fin, zc)); a = np.linspace(0, 2 * pi, 60, endpoint=False); q = lambda v: np.sign(v) * np.abs(v) ** (2 / 2.9); barra(m, np.column_stack([q(np.cos(a)) * W1 / 2, np.full(60, y[0] + 13.6 * k), z1 + q(np.sin(a)) * H1 / 2]), .10, .20, ROJO, 8, 2, cerrado=True, arriba=(0, 1, 0))
    torno(m, [0, .40, .46, .46], [2.70, 2.70, 2.64, 2.1], ACERO, (0, 3.55, -.05), 'x', 30); C = curva([(2.55, 3.55, -.05), (2.62, 2.7, .05), (2.60, 1.7, .10), (2.46, .9, .1)], 16); barra(m, C, .42 - .08 * np.linspace(0, 1, 16), .17, ACERO, 12, 2.4, arriba=(1, 0, 0))
    # cabezal: base, cuchilla fija y cuchilla móvil con dientes
    caja(m, (0, 5.45, -.22), (4.35, .70, 1.85), OSCURO, .10)
    def cuchilla(z, y0, y1, W, e, nd, largo, mat, frac=.52):
        caja(m, (0, (y0 + y1) / 2, z), (W, y1 - y0, e), mat, .035); p = W / nd
        for i in range(nd):
            x = -W / 2 + p * (i + .5); a = p * frac / 2; B = np.array([[x - a, y1 - .02, z - e / 2], [x + a, y1 - .02, z - e / 2], [x + a, y1 - .02, z + e / 2], [x - a, y1 - .02, z + e / 2]]); T_ = np.array([[x - a * .55, y1 + largo, z - e / 2], [x + a * .55, y1 + largo, z - e / 2], [x + a * .55, y1 + largo, z - e * .22], [x - a * .55, y1 + largo, z - e * .22]])
            for i0, i1 in ((0, 1), (1, 2), (2, 3), (3, 0)): Q = np.array([B[i0], B[i1], T_[i1], T_[i0]]); N = np.cross(Q[1] - Q[0], Q[3] - Q[0]); m.suma(Q, np.tile(N, (4, 1)), [[0, 1, 2], [0, 2, 3]], mat)
            N = np.array([0, 1, 0.]); m.suma(T_, np.tile(N, (4, 1)), [[0, 2, 1], [0, 3, 2]], mat)
    cuchilla(.16, 5.05, 6.35, 4.65, .26, 25, .62, ACERO); cuchilla(.43, 4.95, 6.12, 3.55, .24, 17, .48, SATIN)
    for x in (-1.25, 1.25): torno(m, [0, .20, .24, .24], [.66, .66, .62, .5], OSCURO, (x, 5.35, 0), n=18)
    m.mueve(lambda V: V + [0, .7, 0]); m.guarda('maquina')

# ------------------------------------------------------------------ peineta
def peineta():
    m = Malla(); L = 17.6; n = 30; t = np.linspace(0, 1, n); x = -L / 2 + L * t; al = 1.02 * np.sqrt(np.clip(1 - np.abs(2 * t - 1) ** 16, .02, 1)); barra(m, np.column_stack([x, .82 + .10 * np.sin(pi * t), 0 * t]), al, .36, NEGRO, 14, 2.6)
    for s in (-1, 1): barra(m, np.column_stack([np.full(8, s * (L / 2 - .28)), np.linspace(.6, -1.62, 8), np.zeros(8)]), .42 - .1 * np.linspace(0, 1, 8), .32 - .10 * np.linspace(0, 1, 8), NEGRO, 10)
    xs = [-8.05]
    while xs[-1] < 7.95: xs.append(xs[-1] + (.205 if xs[-1] < 0 else .32))
    for q in xs:
        a, l = (.062, 1.95) if q < 0 else (.10, 1.95); B = np.array([[q - a, .45, -.13], [q + a, .45, -.13], [q + a, .45, .13], [q - a, .45, .13]]); T_ = np.array([[q - a * .45, .45 - l, -.05], [q + a * .45, .45 - l, -.05], [q + a * .45, .45 - l, .05], [q - a * .45, .45 - l, .05]])
        for i0, i1 in ((0, 1), (1, 2), (2, 3), (3, 0)): Q = np.array([B[i1], B[i0], T_[i0], T_[i1]]); m.suma(Q, np.tile(np.cross(Q[1] - Q[0], Q[3] - Q[0]), (4, 1)), [[0, 1, 2], [0, 2, 3]], NEGRO)
    m.guarda('peineta')
if __name__ == '__main__':
    for f in (sys.argv[1:] or ['tijera', 'navaja', 'maquina']): globals()[f]()
