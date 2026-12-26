"""Build the Spark test locomotive in Blender 4.3+. Run with the command in preview/README.md.
Workshop units match the main game. Geometry below uses +X forward, +Y up, +Z starboard.
The editable blend keeps wheelsets, cranks, gun trunnion, sleeve, ports and emission separate.
"""
from math import pi, sin, cos, tau, radians, sqrt, ceil
from pathlib import Path
import sys
import bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
out = Path(__file__).resolve().parent
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
source = Path(args[0]).resolve() if args else out / 'Spark.blend'
source.parent.mkdir(exist_ok=True, parents=True)
far='--far' in args

# Enamel, gunmetal, silver trim and machined brass.
red, vermilion, ruby, deep = 'd34226','fc6130','99232a','591d29'
black, iron, graphite, steel, rim = '0c1521','172534','2a3d50','587488','98adbb'
brass, honey, bronze, leather = 'ffae34','ffcf68','af5b29','60372a'
white, ivory, amber, fire = 'fffae3','ffdb90','ff982d','fc3d0e'
cyan, ice, blue, navy = '27eaff','b6ffff','1689bb','16395e'
sides=(-1,1)
bones=[]
def xyz(a):
    return Vector((a[0],-a[2],a[1]))

def base_mat(name, glow=False):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    tree=mat.node_tree
    p=tree.nodes.get('Principled BSDF')
    color=tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name='Paint'
    color.location=(-460,140)
    tree.links.new(color.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Metallic'].default_value=.24 if not glow else .04
    p.inputs['Roughness'].default_value=.36
    if glow:
        tree.links.new(color.outputs['Color'],p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value=1.5
    return mat

enamel=base_mat('Baked enamel • Paint')
bright=base_mat('Glass • emission',True)
def attach(obj, parent=None, pos=(0,0,0)):
    scene.collection.objects.link(obj)
    if parent: obj.parent=parent.obj
    obj.location=xyz(pos)
    return obj

class Part:
    def __init__(self,name,parent=None,pos=(0,0,0),lamp=False):
        self.v,self.f,self.t=[],[],[]
        self.mesh=bpy.data.meshes.new(name+'_mesh')
        self.obj=attach(bpy.data.objects.new(name,self.mesh),parent,pos)
        self.lamp=lamp
        self.mesh.materials.append(bright if lamp else enamel)
        bones.append(self)
    def add(self,c,verts,faces):
        n=len(self.v)
        self.v.extend(xyz(v) for v in verts)
        self.f.extend(tuple(n+i for i in face) for face in faces)
        self.t.extend([c]*len(faces))
    def loft(self,c,rings):
        # Connect successive equal-size cross-sections, then cap.
        n=len(rings[0])
        ends=[tuple(range(n-1,-1,-1)),tuple(range(n*(len(rings)-1),n*len(rings)))]
        for i in range(len(rings)-1):
            for j in range(n):
                a=i*n+j
                b=i*n+(j+1)%n
                ends.append((a,b,b+n,a+n))
        self.add(c,[v for ring in rings for v in ring],ends)
    def box(self,c,p,d,b=0,rz=0,ry=0,rx=0):
        if far:
            b=0
            if not self.lamp and sorted(d)[1] < .115 and max(d)<1.36: return
        x,y,z=(val/2 for val in d)
        b=min(b,x*.85,y*.85,z*.85)
        rot=Matrix.Rotation(ry,3,'Y')@Matrix.Rotation(rx,3,'X')@Matrix.Rotation(rz,3,'Z')
        M=lambda v:Vector(p)+rot@Vector(v)
        if not b:
            self.loft(c, [[M((x*i,y*j,z*k)) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))] for k in sides])
            return
        # Single bevel, all twelve edges. This avoids a modifier per panel.
        verts=[]
        corners=[(-1,-1),(1,-1),(1,1),(-1,1)]
        fs=[]
        for k in sides:
            for i,j in corners:
                verts.extend([M((i*(x-b),j*(y-b),k*z)),M((i*(x-b),j*y,k*(z-b))),M((i*x,j*(y-b),k*(z-b)))])
        for off in [0,12]:
            fs.append(tuple(off+3*i for i in range(4)))
            for i in range(4):
                a=off+3*i
                b1=off+3*((i+1)%4)
                m=1+i%2
                fs.extend([(a,a+1,a+2),(a,b1,b1+m,a+m)])
                if off==0:
                    fs.extend([(a+m,b1+m,b1+12+m,a+12+m),(a+1,a+2,a+14,a+13)])
        self.add(c,verts,fs)
    def pipe(self,c,a,b,r,n=10,r2=None):
        if far:
            if r<.102 and not self.lamp: return
            n=max(5,round(n*.375))
        a,b=Vector(a),Vector(b)
        u=(b-a).normalized()
        t=Vector((0,1,0) if abs(u.y)<.95 else (0,0,1))
        v=u.cross(t).normalized()
        w=u.cross(v)
        self.loft(c,[[p+(v*cos(tau*i/n)+w*sin(tau*i/n))*rad for i in range(n)]
                     for p,rad in [(a,r),(b,r2 if r2 is not None else r)]])
    def x(self,c,x,y,z,r,d,n=14,r2=None):
        self.pipe(c,(x-d/2,y,z),(x+d/2,y,z),r,n,r2)
    def y(self,c,x,y,z,r,d,n=14,r2=None):
        self.pipe(c,(x,y-d/2,z),(x,y+d/2,z),r,n,r2)
    def z(self,c,x,y,z,r,d,n=14,r2=None):
        self.pipe(c,(x,y,z-d/2),(x,y,z+d/2),r,n,r2)
    def plate(self,c,outline,z,d):
        self.loft(c,[[(x,y,z+o*d/2) for x,y in outline] for o in sides])
    def solid(self):
        self.mesh.from_pydata(self.v,[],self.f)
        self.mesh.update()
        bm=bmesh.new()
        bm.from_mesh(self.mesh)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        bm.to_mesh(self.mesh)
        bm.free()
        self.mesh.update()
        assert not self.mesh.validate(verbose=True),self.obj.name

body=Part('Ember')
glass=Part('Lanterns',body,lamp=True)
w=body.box
g=glass.box
# Main load-bearing frame and suspended deck.
w(iron,(-.14,1.05,0),(5.82,.43,2.10),.068)
w(black,(-.16,.814,0),(5.45,.26,1.56),.065)
w(graphite,(-.01,1.255,0),(6.05,.226,2.58),.06)
w(ruby,(0,1.41,0),(5.93,.14,2.50),.033)
w(iron,(-3.10,.78,0),(.44,.24,.36),.04)
w(steel,(-3.26,.78,0),(.15,.37,.52),.035)
for s in sides:
    w(brass,(.03,1.305,s*1.285),(5.93,.049,.034))
    w(iron,(-.60,.975,s*1.09),(4.16,.096,.084))
    w(black,(.13,1.12,s*1.161),(5.35,.104,.156))
    for i in range(10):
        body.z(rim,-2.65+i*.56,1.224,s*1.293,.033,.038,6)
    for i in (-2.44,2.27):
        w(steel,(i,.92,s*1.04),(.9,.38,.37),.065)
        w(black,(i,.9,s*1.22),(.67,.18,.073))
    # Rear steps and handrails.
    for j in range(2):
        w(steel,(-2.74,.74+j*.276,s*1.276),(.46,.07,.22))
        body.pipe(bronze,(-2.96,.76,s*1.29),(-2.96,1.25,s*1.29),.031,7)
    body.z(iron,-2.73,1.61,s*1.21,.125,.214,10)
    glass.z(fire,-2.73,1.61,s*1.332,.087,.041,10)

# Three drivers with steel tires, cast spokes and separately animated side rods.
for i,x in enumerate((-1.25,-.14,.97)):
    a=Part('Driver'+str(i),body,(x,.642,0))
    a.z(black,0,0,0,.11,2.12,8)
    for s in sides:
        if far:
            a.z(steel,0,0,1.003*s,.528,.218,12)
            a.z(iron,0,0,1.137*s,.423,.086,10)
            a.z(bronze,0,0,1.211*s,.169,.092,8)
            continue
        a.z(iron,0,0,.89*s,.553,.065,20)
        a.z(steel,0,0,1.001*s,.528,.219,24)
        a.z(black,0,0,1.12*s,.467,.05,24)
        a.z(ruby,0,0,1.151*s,.419,.032,20)
        a.z(iron,0,0,1.175*s,.374,.027,20)
        for j in range(5):
            a.box(vermilion,(0,0,s*1.197),(.784,.056,.034),0,pi*j/5)
        a.z(bronze,0,0,s*1.218,.178,.065,14)
        a.z(brass,0,0,s*1.252,.120,.029,12)
        a.z(black,0,0,s*1.277,.080,.043,8)
        a.z(rim,0,.237*s,1.25*s,.103,.102,10)
for i,x in enumerate((-2.31,2.025)):
    a=Part('Truck'+str(i),body,(x,.494,0))
    a.z(iron,0,0,0,.106,2.26,8)
    for s in sides:
        a.z(steel,0,0,.965*s,.381,.25,16)
        if far: continue
        a.z(iron,0,0,1.126*s,.322,.13,16)
        a.z(bronze,0,0,1.201*s,.22,.08,12)
        a.z(black,0,0,1.231*s,.132,.1,10)
        a.box(steel,(0,0,1.296*s),(.313,.075,.048))
for s,key in zip(sides,'LR'):
    a=Part('Link'+key,body,(-.14,.642+.237*s,1.335*s))
    a.box(rim,(0,0,0),(2.325,.131,.069),.02)
    a.box(graphite,(0,0,.035*s),(2.10,.037,.019))
    for x in (() if far else (-1.11,0,1.11)):
        a.z(bronze,x,0,0,.123,.107,12)
        a.z(brass,x,0,.066*s,.083,.048,8)
        a.z(iron,x,0,.10*s,.052,.037,6)
    # A crosshead and a fixed length main rod hinged to the central driver.
    a=Part('Rod'+key,body,(-.14,.642+.237*s,1.449*s))
    a.obj.rotation_euler.y=s*.13
    a.box(steel,(.91,0,0),(1.82,.10,.065),.017)
    a.box(ivory,(.91,.032,.035*s),(1.68,.022,.021))
    for x in (0,1.82):
        a.z(iron,x,0,0,.11,.084,12)
        a.z(honey,x,0,.061*s,.062,.05,8)
    w(iron,(2.07,.716,s*1.334),(.76,.47,.48),.095)
    body.x(graphite,2.054,.725,s*1.337,.241,.64,12)
    for x in (1.801,2.329):
        body.x(brass,x,.725,s*1.337,.248,.06,12)
    w(steel,(1.601,.646,s*1.44),(.643,.092,.12))
    body.x(black,2.454,.725,s*1.337,.167,.063,12)


# Reinforced cab, warm inset glass, brass gutters, louvers, handles and plates.
w(ruby,(-2.046,2.087,0),(1.83,1.234,2.261),.109)
w(red,(-2.054,2.084,0),(1.818,1.162,2.389),.066)
w(iron,(-2.061,2.967,0),(1.763,.972,2.204),.11)
w(graphite,(-2.104,3.474,0),(2.011,.294,2.636),.108)
w(iron,(-2.146,3.635,0),(1.844,.13,2.38),.054)
w(brass,(-2.04,3.365,0),(2.006,.068,2.599),.03)
w(red,(-2.17,3.726,0),(1.132,.137,1.915),.059)
for j in range(5):
    w(iron,(-2.589+j*.21,3.798,0),(.117,.052,1.513))
for s in sides:
    w(vermilion,(-2.034,2.47,s*1.202),(1.834,.131,.093),.031)
    w(brass,(-2.045,2.374,1.218*s),(1.841,.061,.054))
    w(bronze,(-2.028,2.964,1.11*s),(1.697,.81,.11),.036)
    for j,x in enumerate([-2.432,-1.657]):
        w(iron,(x,2.956,s*1.186),(.721,.729,.11),.043)
        g(amber,(x,2.956,s*1.249),(.61,.627,.048),.019)
        g(ivory,(x,2.843,s*1.275),(.603,.354,.017))
        w(leather,(x,3.099,s*1.292),(.623,.043,.046))
        g(white,(x+.166,2.892,s*1.288),(.045,.42,.014),0,-.31)
    # Front and rear windshields.
    for j in sides:
        w(iron,(-2.061+j*.89,2.943,s*.544),(.068,.76,.947))
        g(amber,(-2.061+j*.943,2.937,s*.549),(.04,.605,.795))
        g(ivory,(-2.061+j*.972,2.841,s*.549),(.026,.373,.776))
        w(graphite,(-2.061+j*.99,3.051,s*.549),(.029,.047,.81))
        w(red,(-2.062+j*.851,2.918,s*1.102),(.145,.901,.193),.048)
    for y in (1.51,2.363,3.236):
        body.z(honey,-2.844,y,s*1.29,.037,.04,6)
    body.pipe(brass,(-2.948,1.522,s*1.313),(-2.948,2.92,s*1.313),.031,8)
    for y in (1.51,2.9):
        body.z(bronze,-2.943,y,s*1.232,.054,.215,8)
    # Raised brass fleet number and borders.
    w(brass,(-2.085,1.938,1.21*s),(1.27,.678,.088),.04)
    w(iron,(-2.085,1.938,1.261*s),(1.143,.549,.062),.022)
    for dz in (-.166,.166):
        w(ivory,(-2.085-.141*s,1.938+dz,1.303*s),(.244,.065,.027))
    for dx in (-.107,.107):
        w(ivory,(-2.085+(-.141+dx)*s,1.938,1.303*s),(.064,.293,.027))
    w(ivory,(-2.085+.201*s,1.938,1.303*s),(.072,.392,.027))
    w(ivory,(-2.085+.152*s,2.07,1.303*s),(.127,.078,.031),0,s*.496)
    for side in sides:
        body.z(honey,-2.084+.465*side,1.938,1.302*s,.035,.03,6)
    # Loudhailer and roof side running lights.
    body.x(bronze,-1.401,3.661,s*.884,.102,.42,10,.151)
    body.x(brass,-1.157,3.661,s*.884,.152,.129,12,.178)
    body.x(black,-1.084,3.661,s*.884,.135,.025,12)
    glass.x(amber,-1.061,3.661,s*.884,.075,.023,8)

# Cab rear is visible from the running battle camera.
w(deep,(-2.988,1.949,0),(.088,1.057,1.842),.038)
w(graphite,(-3.054,1.956,0),(.116,.932,1.779),.044)
for s in sides:
    w(red,(-3.114,1.969,.462*s),(.08,.838,.768),.034)
    for j in range(3):
        w(iron,(-3.168,1.777+j*.171,.473*s),(.053,.078,.575))
    body.x(black,-3.051,1.861,s*.995,.153,.167,10)
    glass.x(fire,-3.148,1.861,s*.995,.106,.046,10)
    w(steel,(-3.015,1.012,.731*s),(.246,.414,.279),.046)
    body.x(iron,-3.213,1.047,s*.728,.181,.215,10)
    w(brass,(-3.014,1.311,.916*s),(.165,.135,.654))
    body.pipe(brass,(-3.029,1.49,s*1.136),(-3.029,2.615,s*1.136),.035,7)
body.x(bronze,-3.209,1.96,0,.187,.093,14)
body.x(honey,-3.277,1.96,0,.122,.075,12)
body.x(iron,-3.322,1.96,0,.061,.048,6)

# Long two-piece steam jacket. The steep flutes and panel gaps help the model
# stay readable when it is small on screen.
body.x(iron,.622,2.238,0,1.074,3.778,24)
for mid,length in [(-.761,.648),(.105,.88),(1.114,.916),(2.043,.763)]:
    body.x(red,mid,2.238,0,1.112,length,24)
    body.x(vermilion,mid+length*.47,2.238,0,1.116,.049,24)
for x in (-1.063,-.392,.603,1.638,2.456):
    body.x(graphite,x,2.238,0,1.153,.112,24)
    body.x(brass,x,2.238,0,1.163,.062,24)
for s in sides:
    body.plate(ruby,[(-1.156,1.457),(2.526,1.457),(2.316,2.263),(1.954,2.56),
                     (1.551,2.56),(1.183,2.263),(-1.027,2.263)],s*1.045,.286)
    w(iron,(.366,1.826,1.202*s),(2.857,.64,.173),.06)
    for i in range(3):
        x=-.554+i*.897
        w(red,(x,1.847,1.323*s),(.823,.586,.13),.042)
        for j in range(3):
            w(deep,(x+.217*(j-1),1.838,1.391*s),(.129,.381,.033),0,-.314)
            w(iron,(x+.217*(j-1),1.86,1.422*s),(.062,.341,.05),0,-.314)
    # Copper bypass and insulated feed lines hugged to the boiler.
    for off,c,r in [(0,bronze,.099),(.197,iron,.068)]:
        y,z=2.367+off,1.302-0.079*(off>0)
        body.x(c,.347,y,z*s,r,2.856,10)
        body.pipe(c,(1.765,y,z*s),(2.032,y+.232,z*s),r,9)
        body.pipe(c,(2.008,y+.231,z*s),(2.1,y+.232,.835*s),r,9)
        for x in (-.948,-.337,.592,1.54):
            body.x(honey if off==0 else steel,x,y,z*s,r*1.232,.104,10)
    body.x(brass,.66,2.997,s*.974,.042,3.016,8)
    for x in (-.82,-.168,.649,1.412,2.131):
        body.pipe(bronze,(x,2.59,s*.877),(x,2.992,s*.974),.033,8)
    # Vertical exhaust stacks clear the horizontal recoil travel.
    for x in (1.885,):
        body.y(black,x,2.969,s*.846,.224,.967,12)
        body.y(bronze,x,3.278,s*.846,.238,.317,12,.27)
        body.y(iron,x,3.501,s*.846,.282,.193,12,.33)
        body.y(brass,x,3.612,s*.846,.336,.077,12)
        body.y(black,x,3.654,s*.846,.256,.021,12)
    # Independent armored cylinder casing and hazard marks.
    w(graphite,(2.217,1.795,s*1.179),(.772,.68,.419),.097)
    w(ruby,(2.217,1.814,s*1.373),(.696,.592,.164),.048)
    w(vermilion,(2.216,1.821,s*1.475),(.545,.433,.052),.024)
    for j in range(2):
        w(honey,(2.112+j*.22,1.812,s*1.506),(.094,.364,.023),0,-.339)
    for x in (-1.033,-.506,.04,.557,1.006,1.582):
        body.z(honey,x,1.447,1.258*s,.032,.06,6)

# Round front furnace door, grille, bezel, star-shaped reflector and safety lamps.
for x,rad,d,c in [(2.56,1.159,.194,deep),(2.663,1.128,.092,red),(2.708,1.036,.099,iron),
                   (2.76,.951,.048,graphite),(2.795,.832,.058,bronze),(2.842,.752,.082,black),
                   (2.925,.647,.114,brass),(2.997,.552,.083,honey),(3.036,.497,.064,black)]:
    body.x(c,x,2.238,0,rad,d,32)
for i in range(16):
    q=tau*i/16
    body.x(brass,2.806,2.238+.905*cos(q),.905*sin(q),.054,.076,7)
for x,rad,d,c in [(3.091,.446,.074,amber),(3.134,.397,.052,ivory),(3.165,.28,.029,white)]:
    glass.x(c,x,2.238,0,rad,d,24)
for i in range(3):
    w(bronze,(3.194,2.238+i*.174-.174,0),(.024,.024,.908-i%2*(-.068)))
for s in sides:
    w(iron,(2.624,2.362,s*.966),(.186,.501,.252),.071)
    body.x(bronze,2.791,2.279,s*.987,.14,.221,10)
    glass.x(fire,2.925,2.279,s*.987,.117,.072,10)
    w(steel,(2.941,1.446,s*1.024),(.452,.579,.538),.076)
    body.x(black,3.184,1.554,s*1.025,.232,.105,16)
    body.x(honey,3.259,1.554,s*1.025,.201,.098,16)
    glass.x(ivory,3.329,1.554,s*1.025,.154,.07,16)


# Two swept halves of a striped plow. Map bands into the sloping surface so
# they stay flush instead of crossing the fins at a three-quarter angle.
w(red,(2.996,1.253,0),(.294,.254,2.86),.059)
w(black,(3.116,1.142,0),(.187,.266,2.704),.05)
w(brass,(3.207,1.283,0),(.035,.073,2.639))
for s in sides:
    def shield(c,outline,offset,depth):
        def point(y,u,delta):
            return (3.854-.518*y-.247*u+delta,y,s*u)
        body.loft(c,[[point(y,u,offset+d) for y,u in outline] for d in (0,depth)])
    shield(iron,[(.202,.024),(1.19,.024),(1.19,1.264),(.202,1.492)],-.19,.19)
    shield(graphite,[(.249,.065),(1.135,.065),(1.135,1.16),(.249,1.389)],.004,.022)
    for i in range(3):
        u=.304+i*.402
        shield(brass,[(.288,u),(.288,u+.199),(1.093,u-.028),(1.093,u-.227)],.03,.027)
        shield(honey,[(.288,u),(.288,u+.026),(1.093,u-.201),(1.093,u-.227)],.06,.011)
    shield(steel,[(.185,0),(.294,0),(.294,1.495),(.185,1.506)],.045,.08)
    shield(bronze,[(.22,1.39),(1.204,1.168),(1.204,1.272),(.22,1.51)],.055,.072)
    body.x(rim,3.318,1.269,s*.285,.06,.162,8)
    for y in (.37,.738,1.047):
        u=1.45-.22*y
        body.x(honey,4.005-.518*y-.247*u,y,s*u,.037,.06,7)
w(graphite,(3.548,.72,0),(.188,1.119,.14),.038,.474)
w(brass,(3.383,1.309,0),(.129,.297,.404),.04)
body.x(black,3.475,1.293,0,.09,.073,10)

# Traverse, elevation and recoil are independent, preserving the live
# Star Pierce spec (four inductors, split rails, a central muzzle socket).
body.y(iron,.158,3.287,0,.912,.279,20)
body.y(brass,.158,3.429,0,.823,.071,24)
yaw=Part('Traverse',body,(.158,3.485,0))
yaw.y(graphite,0,.049,0,.788,.173,20)
yaw.y(black,0,.16,0,.687,.138,20)
pivot=Part('Elevation',yaw,(0,.749,0))
slide=Part('Slide',pivot)
coils=Part('Inductors',slide,lamp=True)
for s in sides:
    yaw.plate(iron,[(-.677,.093),(.647,.093),(.456,.908),(.185,1.164),(-.39,1.089),(-.621,.736)],s*.626,.289)
    yaw.z(bronze,0,.749,.827*s,.404,.147,20)
    yaw.z(honey,0,.749,.916*s,.322,.127,20)
    yaw.z(black,0,.749,1.001*s,.259,.094,20)
    pivot.z(steel,0,0,1.072*s,.209,.105,12)
    pivot.z(ice,0,0,1.143*s,.129,.05,8)
    for j in (-1,1):
        pivot.box(iron,(0,.097*j,1.156*s),(.255,.038,.035))
slide.box(iron,(-.302,0,0),(1.396,.86,.97),.121)
slide.box(red,(-.691,.403,0),(.968,.389,1.123),.077)
slide.box(graphite,(-.747,.596,0),(.767,.115,.921),.041)
for i in range(4):
    coils.box(cyan,(-.982+.161*i,.657,0),(.081,.022,.729))
slide.x(black,-1.047,0,0,.414,.205,16)
slide.x(steel,-1.184,0,0,.345,.119,16)
coils.x(cyan,-1.27,0,0,.255,.068,16)
slide.x(navy,1.212,0,0,.233,2.102,16)
for i in range(4):
    x=.492+i*.416
    slide.x(graphite,x,0,0,.407,.255,16)
    slide.x(brass,x+.063,0,0,.436,.077,16)
    coils.x(cyan,x+.172,0,0,.374,.125,16)
for s in sides:
    # Upper and lower rails separate to vent during the wind-up.
    a=Part('Rail'+('Top' if s>0 else 'Base'),slide,(.212,.396*s,0))
    l=Part('Flux'+('Top' if s>0 else 'Base'),a,lamp=True)
    a.box(iron,(1.444,0,0),(2.951,.204,.637),.054)
    a.box(steel,(1.342,.117*s,0),(2.614,.114,.411),.041)
    a.box(red,(2.421,.042*s,0),(.705,.342,.751),.064)
    a.box(brass,(2.829,.032*s,0),(.135,.362,.76),.049)
    a.box(graphite,(2.995,0,0),(.256,.267,.612),.033)
    for j in sides:
        l.box(cyan,(1.082,.017*s,.32*j),(1.879,.069,.032))
        l.box(ice,(2.94,.01*s,.31*j),(.188,.078,.024))
        l.box(cyan,(2.388,.019*s,.38*j),(.467,.079,.024))
    for i in range(4):
        a.box(graphite,(.259+i*.43,.13*s,0),(.118,.155,.559),.022)
    l.box(ice,(2.558,-.107*s,0),(1.10,.024,.396))
slide.x(black,2.093,0,0,.296,.195,16)
coils.x(ice,2.246,0,0,.198,.186,16)
rotor=Part('Rotor',slide,(2.198,0,0))
for i in range(8):
    q=tau*i/8
    rotor.box(brass if i%2 else steel,(0,.663*cos(q),.663*sin(q)),(.135,.062,.464),.019,rx=q)
    if i%2==0:
        rotor.box(bronze,(0,.722*cos(q),.722*sin(q)),(.189,.082,.198),.025,rx=q)
        rotor.box(ice,(.102,.722*cos(q),.722*sin(q)),(.038,.061,.119))
muzzle=attach(bpy.data.objects.new('Muzzle',None),slide,(3.337,0,0))
muzzle.empty_display_size=.111
# Far meshes merge parts that are sub-pixel or hidden in the chase camera.
# Keep the full turret, elevation, slide, lights and muzzle socket live.
if far:
    for part in bones[:]:
        name=part.obj.name
        if name.startswith(('Link','Rod','Driver','Truck')):
            target=body
        elif name.startswith('Rail') or name=='Rotor':
            target=slide
        elif name.startswith('Flux'):
            target=coils
        else:
            continue
        bpy.context.view_layer.update()
        transform=target.obj.matrix_world.inverted()@part.obj.matrix_world
        off=len(target.v)
        target.v.extend(transform@v for v in part.v)
        target.t.extend(part.t)
        target.f.extend(tuple(off+i for i in face) for face in part.f)
        bones.remove(part)
    for name in ['LinkL','LinkR','RodL','RodR','Driver0','Driver1','Driver2','Truck0','Truck1',
                 'FluxTop','FluxBase','RailTop','RailBase','Rotor']:
        bpy.data.objects.remove(bpy.data.objects[name],do_unlink=True)
for a in bones:
    a.solid()
bpy.context.view_layer.update()

# Sample occlusion directly on the assembled meshes. Store it in the vertex
# finish, including bevels, so mobile browsers need neither textures nor SSAO.
verts,polys=[],[]
for part in bones:
    if part.lamp: continue
    offset=len(verts)
    verts.extend(part.obj.matrix_world@v.co for v in part.mesh.vertices)
    polys.extend(tuple(offset+i for i in p.vertices) for p in part.mesh.polygons)
tree=BVHTree.FromPolygons(verts,polys)
count=22
rays=[Vector((cos(i*2.39996)*sqrt(1-z*z),sin(i*2.39996)*sqrt(1-z*z),z))
      for i in range(count) for z in [(i+.5)*2/count-1]]
def lin(x):
    v=x/255.
    return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
palette={}
tri=0
for part in bones:
    mesh=part.mesh
    mesh.calc_loop_triangles()
    tri+=len(mesh.loop_triangles)
    col=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='CORNER')
    mesh.color_attributes.active_color=col
    mat=part.obj.matrix_world
    rot=mat.to_3x3()
    for k,face in enumerate(mesh.polygons):
        name=part.t[k]
        if name not in palette: palette[name]=tuple(lin(c) for c in bytes.fromhex(name))
        rgb=palette[name]
        normal=rot@face.normal
        center=mat@face.center
        for i in face.loop_indices:
            strength=1
            if not part.lamp:
                pos=mat@mesh.vertices[mesh.loops[i].vertex_index].co
                origin=pos.lerp(center,.108)+normal*.014
                shadow=weight=0.
                for ray in rays:
                    d=ray.dot(normal)
                    if d<.13: continue
                    dist=tree.ray_cast(origin,ray,.854)[3]
                    if dist is not None: shadow+=d*(1-dist/.854)
                    weight+=d
                strength=(1-.73*shadow/weight)*(.925+.075*normal.z)
            col.data[i].color=(*(x*strength for x in rgb),1)
    mesh.update()

print('Spark:',len(bones),'mesh nodes,',tri,'triangles in Blender')
bpy.context.view_layer.objects.active=body.obj
# The glTF contains only the game parts. No art lights or playback drivers.
bpy.ops.export_scene.gltf(filepath=str(out/('spark-far.glb' if far else 'spark.glb')),export_format='GLB',export_yup=True,
    export_animations=False,export_vertex_color='ACTIVE',export_texcoords=False,
    export_materials='NONE',export_active_vertex_color_when_no_material=True,
    export_copyright='HonmaMeike Studio',export_extras=False,check_existing=False)


if far:
    sys.exit(0)

# Local authoring file. The optional rotating wheel proof uses only native
# keyframes, so opening it requires no trusted add-ons or auto-run scripts.
scene.render.fps=30
scene.frame_end=120
scene.unit_settings.system='METRIC'
def point_at(obj,target):
    obj.rotation_euler=(xyz(target)-obj.location).to_track_quat('-Z','Y').to_euler()
world=bpy.data.worlds.new('Evening sky')
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.098,.145,.235,1.)
world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.721
scene.world=world
def softbox(name,position,color,power,size):
    d=bpy.data.lights.new(name,'AREA')
    d.energy,d.size,d.color=power,size,color
    light=attach(bpy.data.objects.new(name,d),pos=position)
    point_at(light,(0,1.42,0))
softbox('Sunset key',(6,9,4),(1,.75,.54),1450,5)
softbox('Northern light',(-4,6,9),(.33,.65,1),1550,5)
softbox('Copper rim',(-2,6,-5),(1,.33,.114),2300,4)
cam=attach(bpy.data.objects.new('Cab portrait',bpy.data.cameras.new('Lens')),pos=(11.63,5.77,12.82))
point_at(cam,(.39,2.178,0))
cam.data.lens=53
scene.camera=cam
def studio(c,p,d):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz(p))
    ob=bpy.context.object
    ob.scale=(d[0],d[2],d[1])
    ob.name='Display'
    m=bpy.data.materials.get(c)
    if not m:
        m=bpy.data.materials.new(c)
        m.diffuse_color=(*(lin(a) for a in bytes.fromhex(c)),1)
        m.roughness=.45
    ob.data.materials.append(m)
studio('182434',(0,-.341,0),(1300,.05,1300))
for j in range(21):
    studio('3f3736',((j-10)*.73,-.206,0),(.32,.22,3.23))
for s in sides:
    studio('627083',(0,-.034,.99*s),(16,.173,.12))
    studio('9aa4b5',(0,.074,.99*s),(16,.08,.182))

for frame in range(1,122,2):
    angle=-(frame-1)/120*tau*2
    for part in bones:
        ob=part.obj
        if ob.name.startswith(('Driver','Truck')):
            ob.rotation_euler.y=-angle*(.528/.381 if ob.name.startswith('Truck') else 1)
            ob.keyframe_insert('rotation_euler',index=1,frame=frame)
        elif ob.name.startswith(('Rod','Link')):
            s=-1 if ob.name.endswith('L') else 1
            dx=-sin(angle)*.237*s
            dy=cos(angle)*.237*s
            ob.location.x=-.14+dx
            ob.location.z=.642+dy
            ob.keyframe_insert('location',index=0,frame=frame)
            ob.keyframe_insert('location',index=2,frame=frame)
            if ob.name.startswith('Rod'):
                import math
                ob.rotation_euler.y=math.asin(dy/1.82)
                ob.keyframe_insert('rotation_euler',index=1,frame=frame)
scene.frame_set(1)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.shading.show_cavity=True
        area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.object.select_all(action='DESELECT')
body.obj.select_set(True)
bpy.context.view_layer.objects.active=body.obj
scene.render.resolution_x=1440
scene.render.resolution_y=920
scene.render.resolution_percentage=100
try:
    scene.render.engine='CYCLES'
    scene.cycles.samples=30
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=3
except TypeError:
    scene.render.engine='BLENDER_EEVEE_NEXT'
scene.view_settings.view_transform='AgX'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
if '--render' in args:
    scene.render.filepath=str(source.with_suffix('.png'))
    bpy.ops.render.render(write_still=True)
