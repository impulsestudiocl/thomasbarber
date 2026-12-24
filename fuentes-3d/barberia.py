"""Barbería que se ve reflejada en el espejo. El espejo está en y=0 y la cámara mira hacia +Y desde ahí.
Uso: python barberia.py <carpeta> frente|pano [calidad 0..1] [con-sillon 1|0]"""
import bpy, sys, math, os, time, numpy as np
from mathutils import Vector
out, modo, Q = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1; os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; g = np.random.default_rng(4)
lin = lambda h: [(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))]

# ------------------------------------------------------------ materiales
def mat(n, c, r=.5, m=0, spec=.5, coat=0, emit=0, bump=0, esc=40, trans=0):
    a = bpy.data.materials.new(n); a.use_nodes = True; N, L = a.node_tree.nodes, a.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); I = b.inputs
    I['Base Color'].default_value = (*lin(c), 1); I['Roughness'].default_value = r; I['Metallic'].default_value = m; I['Specular IOR Level'].default_value = spec; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08; I['Transmission Weight'].default_value = trans
    if emit: I['Emission Color'].default_value = (*lin(c), 1); I['Emission Strength'].default_value = emit
    if bump:
        t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = esc; t.inputs['Detail'].default_value = 6; k = N.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = .004
        o = N.new('ShaderNodeTexCoord'); L.new(o.outputs['Object'], t.inputs['Vector']); L.new(t.outputs['Fac'], k.inputs['Height']); L.new(k.outputs[0], I['Normal'])
        q = N.new('ShaderNodeMapRange'); q.inputs[3].default_value = max(0, r - .10); q.inputs[4].default_value = min(1, r + .12); L.new(t.outputs['Fac'], q.inputs[0]); L.new(q.outputs[0], I['Roughness'])
    return a
CUERO = mat('cuero', '#8E1B20', .36, bump=.35, esc=95, coat=.12); CROMO = mat('cromo', '#DDE1E4', .10, 1); NEGRO = mat('negro', '#0C0D0F', .35); GOMA = mat('goma', '#111214', .7)
AZUL = mat('muro', '#1B4796', .62, bump=.25, esc=9); OSCURO = mat('zocalo', '#15171A', .42, bump=.15, esc=12); TECHO = mat('techo', '#101113', .8); MADERA = mat('madera', '#3B2417', .38, bump=.2, esc=14, coat=.2)
LUZ = mat('luz', '#FFF4E4', emit=14); CALIDA = mat('calida', '#FFB066', emit=9); ESPEJO = mat('espejo', '#C9CFD2', .02, 1); BLANCO = mat('blanco', '#E9E7E2', .3, coat=.3)

# ------------------------------------------------------------ piezas
def liga(o, m, suave=True):
    o.data.materials.append(m)
    if suave: o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool))
    return o
def caja(c, t, m, b=.006, s=3, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = t; bpy.ops.object.transform_apply(location=False, scale=True)
    if b: d = o.modifiers.new('b', 'BEVEL'); d.width = b; d.segments = s; d.limit_method = 'ANGLE'; o.modifiers.new('n', 'WEIGHTED_NORMAL')
    if rot: o.rotation_euler = rot
    return liga(o, m)
def cil(c, r, h, m, n=64, rot=None, b=.004):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=c); o = bpy.context.object
    if b: d = o.modifiers.new('b', 'BEVEL'); d.width = b; d.segments = 3; d.limit_method = 'ANGLE'
    if rot: o.rotation_euler = rot
    return liga(o, m)
def tubo(P, r, m, cerrado=False, plano=1):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; s = c.splines.new('NURBS'); s.points.add(len(P) - 1)
    for q, p in zip(s.points, P): q.co = (*p, 1)
    s.use_endpoint_u = not cerrado; s.use_cyclic_u = cerrado; s.order_u = 4; c.resolution_u = 16; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True
    o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); c.materials.append(m); return o
def cojin(ancho, alto, grueso, m, canales=0, hond=.018, n=150, e=.36, abomba=.35):
    """Cojín tapizado: superelipse con canales verticales y costura en el borde. Mira hacia -Y."""
    u = np.linspace(-1, 1, n); X, Z = np.meshgrid(u, u, indexing='ij'); V = []; F = []
    for lado in (-1, 1):
        k = (1 - np.abs(X) ** 5) .clip(0) * (1 - np.abs(Z) ** 5).clip(0); d = k ** e * (1 - abomba * (X ** 2 + Z ** 2) * .5)
        if canales and lado < 0: c = np.abs(np.sin(np.pi * (X + 1) / 2 * canales)) ** .45; d = d * (1 - hond / grueso * 2 * (1 - c) * np.clip(k * 1.6, 0, 1))
        V.append(np.stack([X * np.sqrt(1 - .17 * Z ** 6) * ancho / 2, lado * d * grueso / 2 - (.012 * (1 - Z ** 2) if canales else 0), Z * np.sqrt(1 - .17 * X ** 6) * alto / 2], -1).reshape(-1, 3))
        i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing='ij'); a = (i * n + j).ravel(); q = np.stack([a, a + n, a + n + 1, a + 1], -1); F.append((q if lado < 0 else q[:, ::-1]) + (0 if lado < 0 else n * n))
    V, F = np.concatenate(V), np.concatenate(F); me = bpy.data.meshes.new('cojin'); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new('cojin', me); sc.collection.objects.link(o)
    d = o.modifiers.new('w', 'WELD'); d.merge_threshold = .0008; return liga(o, m)

def sillon(x, y, giro=0, reclina=-.14, m=CUERO):
    antes = set(bpy.data.objects); raiz = bpy.data.objects.new('sillon', None); sc.collection.objects.link(raiz)
    r = cojin(.57, .61, .15, m, 6, .024); r.location = (0, .27, .885); r.rotation_euler = (reclina, 0, 0)                      # respaldo
    caja((0, .345, .875), (.50, .02, .54), NEGRO, .012, rot=(reclina, 0, 0)); tubo([(-.27, .30, .62), (-.285, .315, .75), (-.285, .345, 1.05), (-.25, .365, 1.185), (0, .37, 1.20), (.25, .365, 1.185), (.285, .345, 1.05), (.285, .315, .75), (.27, .30, .62)], .009, CROMO)
    c = cojin(.29, .165, .10, m, 0, abomba=.25); c.location = (0, .335, 1.285); c.rotation_euler = (reclina - .04, 0, 0)    # cabezal
    for s in (-1, 1): cil((.062 * s, .335, 1.17), .008, .16, CROMO, 24, (reclina, 0, 0), 0)
    a = cojin(.56, .52, .15, m, 0, abomba=.18); a.location = (0, -.02, .575); a.rotation_euler = (-math.pi / 2 - .06, 0, 0)  # asiento
    caja((0, 0, .485), (.54, .50, .04), NEGRO, .012)
    for s in (-1, 1):                                                                                                       # brazos
        X = .335 * s
        tubo([(X, .27, .50), (X, .30, .62), (X, .30, .76), (X, .20, .80), (X, .0, .80), (X, -.20, .80), (X, -.29, .785), (X, -.30, .70), (X, -.27, .56), (X, -.24, .49)], .017, CROMO)
        p = cojin(.085, .43, .062, m, 0, abomba=.12, n=70); p.location = (X, -.02, .832); p.rotation_euler = (-math.pi / 2, 0, 0)
        caja((X, 0, .492), (.03, .50, .022), CROMO, .008); cil((X - .02 * s, 0, .60), .034, .012, CROMO, 40, (0, math.pi / 2, 0))
        tubo([(.17 * s, -.25, .47), (.17 * s, -.36, .40), (.17 * s, -.46, .26), (.17 * s, -.52, .20)], .014, CROMO)          # apoyapiés
    caja((0, -.545, .185), (.42, .17, .022), CROMO, .009, rot=(.34, 0, 0))
    for k in range(7): caja((-.165 + .055 * k, -.548, .20), (.018, .145, .012), GOMA, .004, rot=(.34, 0, 0))
    cil((0, .02, .30), .062, .34, CROMO); cil((0, .02, .15), .085, .10, CROMO); cil((0, .02, .025), .315, .05, CROMO, 96, b=.018); cil((0, .02, .055), .20, .03, CROMO, 96, b=.012)
    tubo([(.10, .10, .13), (.24, .22, .15), (.34, .30, .20)], .010, CROMO); cil((.36, .315, .21), .02, .06, GOMA, 24, (0, 1.2, .7))
    for o in set(bpy.data.objects) - antes - {raiz}: o.parent = raiz
    raiz.location = (x, y, 0); raiz.rotation_euler = (0, 0, giro); return raiz

def botella(x, y, z, r, h, c, vidrio=False):
    m = mat('b', c, .08 if vidrio else .28, coat=.4); cil((x, y, z + h * .38), r, h * .76, m, 32, b=r * .3); cil((x, y, z + h * .82), r * .42, h * .16, m, 24, b=.002); cil((x, y, z + h * .93), r * .5, h * .14, NEGRO if g.random() < .6 else CROMO, 24, b=.002)

# ------------------------------------------------------------ sala
def sala():
    W, D, H = 3.1, 6.6, 2.95
    # piso damero
    pm = mat('piso', '#FFFFFF', .16, coat=.3); N, L = pm.node_tree.nodes, pm.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); ch = N.new('ShaderNodeTexChecker'); ch.inputs['Scale'].default_value = 1 / .42; ch.inputs['Color1'].default_value = (*lin('#A9A7A3'), 1); ch.inputs['Color2'].default_value = (*lin('#101114'), 1)
    tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], ch.inputs['Vector']); L.new(ch.outputs[0], b.inputs['Base Color'])
    caja((0, D / 2, -.0501), (2 * W, D, .1), pm, 0)
    caja((0, D / 2, H + .05), (2 * W, D, .1), TECHO, 0)
    for s in (-1, 1): caja((s * (W + .05), D / 2, H / 2), (.1, D, H), AZUL, 0); caja((s * (W - .012), D / 2, .52), (.03, D, 1.04), OSCURO, .004); caja((s * (W - .02), D / 2, 1.06), (.05, D, .045), MADERA, .008)
    caja((0, D + .05, H / 2), (2 * W, .1, H), AZUL, 0); caja((0, D - .012, .52), (2 * W, .03, 1.04), OSCURO, .004); caja((0, D - .02, 1.06), (2 * W, .05, .045), MADERA, .008)
    caja((0, -.05, H / 2), (2 * W, .1, H), AZUL, 0)
    # tubos de luz
    for x, y0, y1 in ((-1.35, .9, 3.1), (-1.35, 3.6, 5.8), (1.35, .9, 3.1), (1.35, 3.6, 5.8), (0, 2.6, 4.6)):
        caja((x, (y0 + y1) / 2, H - .09), (.075, y1 - y0, .035), NEGRO, .006); caja((x, (y0 + y1) / 2, H - .115), (.05, y1 - y0 - .04, .02), LUZ, 0)
    # muro del fondo: tres espejos con marco de luz, repisa y frascos
    for i, x in enumerate((-1.75, 0, 1.75)):
        if i != 1: caja((x, D - .05, 1.72), (.98, .03, 1.06), CALIDA, .01); caja((x, D - .075, 1.72), (.90, .03, .98), ESPEJO, .008)
        caja((x, D - .21, .98), (1.25, .34, .05), MADERA, .008); caja((x, D - .20, .74), (1.15, .30, .40), OSCURO, .01)
        for k in range(9): botella(x - .52 + .13 * k + g.uniform(-.02, .02), D - .19 + g.uniform(-.07, .07), 1.005, g.uniform(.022, .036), g.uniform(.13, .25), g.choice(['#E9E5DC', '#17191C', '#7A1A1C', '#1D4FA8', '#B98A3E', '#2F3A36', '#D8D3C8']))
    fm = mat('desinf', '#1F6BFF', .05, emit=.35, coat=.6); cil((.36, D - .30, 1.10), .05, .19, fm, 40); cil((.36, D - .30, 1.21), .052, .025, CROMO, 40)
    # poste de barbero encendido
    p = mat('poste', '#FFFFFF', .2, emit=1.6, coat=.5); N, L = p.node_tree.nodes, p.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], s.inputs[0])
    at = N.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; L.new(s.outputs[0], at.inputs[0]); L.new(s.outputs[1], at.inputs[1]); dv = N.new('ShaderNodeMath'); dv.operation = 'MULTIPLY_ADD'; dv.inputs[1].default_value = 1 / (2 * math.pi); L.new(at.outputs[0], dv.inputs[0]); zz = N.new('ShaderNodeMath'); zz.operation = 'MULTIPLY'; zz.inputs[1].default_value = 2.9; L.new(s.outputs[2], zz.inputs[0]); L.new(zz.outputs[0], dv.inputs[2])
    fr = N.new('ShaderNodeMath'); fr.operation = 'FRACT'; L.new(dv.outputs[0], fr.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements; e[0].color = (*lin('#D21F2B'), 1); e[1].position = .25; e[1].color = (1, 1, 1, 1)
    for q, c in ((.5, '#1747B5'), (.75, '#FFFFFF')): x = e.new(q); x.color = (*lin(c), 1)
    L.new(fr.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); L.new(r.outputs[0], b.inputs['Emission Color'])
    cil((2.62, 4.2, 1.95), .085, .62, p, 64, b=0); cil((2.62, 4.2, 2.30), .11, .08, CROMO); cil((2.62, 4.2, 1.60), .11, .08, CROMO); caja((2.88, 4.2, 1.95), (.42, .04, .04), CROMO, .008)
    # vitrina a la calle, izquierda: noche con luces desenfocadas
    vm = mat('calle', '#000000', .5, emit=1); img = bpy.data.images.new('calle', 512, 512, float_buffer=True); A = np.zeros((512, 512, 4), 'f4'); A[..., 3] = 1; yy, xx = np.mgrid[0:512, 0:512]; A[..., :3] = np.array(lin('#0C1830')) * (1 + 1.2 * (yy / 512))[..., None]
    for _ in range(130): cx, cy, rr = g.uniform(0, 512), 512 * (.22 + .40 * g.beta(2, 3)), g.uniform(2, 8); A[..., :3] += (np.hypot(xx - cx, yy - cy) < rr)[..., None] * np.array(lin(g.choice(['#FFB25E', '#FFC98A', '#FFE2B0', '#E8F1FF', '#FF5A3A', '#FFB25E']))) * g.uniform(.5, 2.2)
    img.pixels.foreach_set(A.ravel()); N, L = vm.node_tree.nodes, vm.node_tree.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); t = N.new('ShaderNodeTexImage'); t.image = img; L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2.2
    bpy.ops.mesh.primitive_plane_add(size=1, location=(-W + .012, 3.9, 1.62), rotation=(math.pi / 2, 0, math.pi / 2)); v = bpy.context.object; v.scale = (2.5, 1.6, 1); liga(v, vm)
    for y in (2.65, 3.9, 5.15): caja((-W + .03, y, 1.62), (.05, .05, 1.68), NEGRO, .006)
    for z in (.80, 2.44): caja((-W + .03, 3.9, z), (.05, 2.55, .05), NEGRO, .006)
    # sillones del fondo y banca de espera
    sillon(-1.72, 5.0, math.pi - .35); sillon(1.72, 5.05, math.pi + .3); caja((2.72, 2.4, .43), (.48, 1.5, .10), CUERO, .035, 5); caja((2.72, 2.4, .20), (.40, 1.4, .36), OSCURO, .01); caja((2.97, 2.4, .72), (.10, 1.5, .42), CUERO, .035, 5)
    # carrito a la derecha, cerca
    for z in (.42, .82): caja((1.02, 2.15, z), (.40, .32, .02), CROMO, .006)
    for a, c in ((-1, -1), (-1, 1), (1, -1), (1, 1)): cil((1.02 + .185 * a, 2.15 + .145 * c, .47), .010, .92, CROMO, 20, b=0)
    for k in range(5): botella(.88 + .07 * k, 2.15 + .05 * (k % 2), .83, .024, .13 + .03 * (k % 3), ['#E9E5DC', '#17191C', '#1D4FA8', '#7A1A1C', '#D8D3C8'][k])
    cil((1.12, 2.06, .89), .034, .12, fm, 32)

sala()
if len(sys.argv) < 5 or sys.argv[4] == '1': sillon(0, 1.72, 0)
def foco(p, t, e, tam, c):
    l = bpy.data.lights.new('f', 'AREA'); l.energy = e; l.size = tam; l.color = c; o = bpy.data.objects.new('f', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False
foco((.9, .35, 2.5), (0, 1.8, .9), 22, .7, (1, .95, .88)); foco((-1.5, 1.2, 2.4), (0, 1.9, .8), 16, .5, (.72, .84, 1)); foco((0, 3.1, 2.7), (0, 1.9, 1.1), 26, .5, (1, .86, .70))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.01, .012, .016, 1)

cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_euler = (math.pi / 2, 0, 0)
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 6; cy.sample_clamp_indirect = 6; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
if modo == 'frente':
    cam.location = (0, .0, 1.09); cd.sensor_width = 36; cd.lens = 18 / math.tan(math.radians(36)); cd.clip_start = .02; cd.dof.use_dof = True; cd.dof.focus_distance = 1.95; cd.dof.aperture_fstop = .30
    sc.render.resolution_x, sc.render.resolution_y = int(1920 * Q), int(1440 * Q); cy.samples = 72
else:
    cam.location = (0, .75, 1.25); cd.type = 'PANO'; cd.panorama_type = 'EQUIRECTANGULAR'; sc.render.resolution_x, sc.render.resolution_y = int(1024 * Q), int(512 * Q); cy.samples = 96
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; sc.view_settings.view_transform = 'Raw'
sc.render.filepath = f'{out}/{modo}{"" if len(sys.argv) < 5 or sys.argv[4] == "1" else "-vacio"}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', modo, round(time.time() - t), 's')
