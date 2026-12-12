"""An off-screen material preview using the GLSL passes from ASTRA...ASTARTES."""
import argparse
import ctypes as ct
from pathlib import Path
import sys

import moderngl as gl
import numpy as np
from PIL import Image

root=Path(__file__).resolve().parent
library={"win32":"gate.dll","darwin":"gate.dylib"}.get(sys.platform,"gate.so")
dll=ct.CDLL(str(root/"build"/library))
dll.vertices.restype=ct.c_void_p
dll.stage.argtypes=(ct.c_double,ct.POINTER(ct.c_float))

def shader(name):
    return Path(root,'src',name).read_text(encoding="utf8").replace('#include',Path(root,'src','light.glsl').read_text(encoding="utf8"))

# Offscreen linear-light passes. All share a single exposure time.
class Projector:
    def __init__(self,width):
        self.size=width,width*9//16
        self.ctx=ctx=gl.create_standalone_context(require=430)
        print(ctx.info['GL_RENDERER'],self.size,flush=True)
        shadow=ctx.program(vertex_shader=shader('shadow.vert'),fragment_shader=shader('shadow.frag'))
        self.shade=ctx.depth_texture((2048,2048))
        self.shadow=ctx.framebuffer(depth_attachment=self.shade)
        self.program=ctx.program(vertex_shader=shader('world.vert'),fragment_shader=shader('world.frag'))
        self.full={}
        for name in ['sky','ground','print','grade']:
            program=ctx.program(vertex_shader=shader('screen.vert'),fragment_shader=shader(name+'.frag'))
            self.full[name]=ctx.vertex_array(program,[])
        self.noise=ctx.texture((512,512),1,np.random.default_rng(535).integers(256,size=(512,512),dtype='u1').tobytes())
        self.noise.filter=(gl.LINEAR,gl.LINEAR)
        dll.wear.restype=ct.c_void_p
        self.scars=ctx.texture((2048,2048),4,ct.string_at(dll.wear(),2048*2048*4))
        self.scars.build_mipmaps(0,9)
        self.scars.anisotropy=8
        self.vapor=ctx.texture3d((64,64,64),1,np.random.default_rng(128).integers(256,size=(64,64,64),dtype='u1').tobytes())
        self.negative=ctx.framebuffer([ctx.texture(self.size,4,dtype='f2')])
        self.air=self.buffer(self.size)
        self.mirror=self.buffer((width//2,width*9//32))
        self.print=ctx.simple_framebuffer(self.size,components=4)
        self.depth=self.air.depth_attachment
        self.depth.compare_func=''
        self.depth.filter=(gl.NEAREST,gl.NEAREST)
        self.canvas=self.air.color_attachments[0]
        self.reflection=self.mirror.color_attachments[0]
        count=dll.terrain()
        self.land=self.array(ctx.buffer(ct.string_at(dll.vertices(),count*52)))
        self.batch=ctx.buffer(reserve=52*1250000,dynamic=True)
        self.hero=self.array(self.batch)
        self.caster=ctx.vertex_array(shadow,[(self.batch,'3f 40x','pos')])
        print('Terrain vertices',count,flush=True)
    def array(self,buffer):
        return self.ctx.vertex_array(self.program,[(buffer,'3f 3f 3f 3f 1f','pos','nor','colour','local','material')])
    def buffer(self,size):
        color=self.ctx.texture(size,4,dtype="f2")
        color.repeat_x=color.repeat_y=False
        return self.ctx.framebuffer([color],self.ctx.depth_texture(size))
    def uniforms(self,program):
        for key,value in self.values.items():
            if key in program:
                program[key].value=value
    def screen(self,name):
        item=self.full[name]
        self.uniforms(item.program)
        item.render(vertices=3)
    def frame(self,frame):
        self.negative.clear()
        for sample in range(3):
            self.expose((frame+.14*sample)/24,1/3)
        self.print.use()
        self.ctx.enable_only(0)
        self.negative.color_attachments[0].use(7)
        self.screen('grade')
        return self.print.read(components=3,alignment=1)

    def expose(self,time,weight):
        data=(ct.c_float*16)()
        count=dll.stage(time,data)
        size=count*52
        self.batch.orphan(size)
        self.batch.write(ct.string_at(dll.vertices(),size))
        self.values={name:tuple(data[k:k+3]) for k,name in zip(
            range(1,16,3),['eye','rightward','up','look','hip'])}
        self.values.update(t=time,lens=.43,flash=0.,source=(1.,2.,1.),
            storm=float(.47*np.exp(-((time-2.37)/.069)**2)),region=1.,
            footA=(15.,0.,15.),footB=(15.,0.,15.),
            noiseMap=0,reflected=1,canvas=2,depthMap=3,shade=4,scars=5,
            vapor=6,plate=7,focus=3.04,weight=weight)
        n=int(data[0])
        ctx=self.ctx
        self.noise.use(0)
        self.scars.use(5)
        self.shadow.use()
        ctx.enable_only(gl.DEPTH_TEST)
        self.shadow.clear()
        self.uniforms(self.caster.program)
        self.caster.render(vertices=n)
        self.shade.use(4)
        for target,sign in [(self.mirror,-1.),(self.air,1.)]:
            target.use()
            target.clear()
            self.values['mirror']=sign
            ctx.enable_only(0)
            self.screen('sky')
            ctx.enable_only(gl.DEPTH_TEST)
            self.uniforms(self.program)
            self.hero.render(vertices=n)
            self.land.render()
            if sign>0:
                self.reflection.use(1)
                self.screen('ground')
                ctx.enable(gl.BLEND)
                ctx.blend_func=gl.ONE,gl.ONE
                target.depth_mask=False
                self.hero.render(vertices=count-n,first=n)
                target.depth_mask=True
            else:
                self.reflection.build_mipmaps(0,5)
        self.negative.use()
        ctx.enable_only(gl.BLEND)
        ctx.blend_func=gl.ONE,gl.ONE
        self.vapor.use(6)
        self.canvas.build_mipmaps(0,7)
        self.canvas.use(2)
        self.depth.use(3)
        self.screen('print')

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frame",type=int,metavar="FRAME")
    parser.add_argument("output",type=Path,metavar="OUTPUT")
    parser.add_argument("--width",type=int,default=1280)
    args=parser.parse_args()
    if args.frame not in range(144):
        parser.error("Choose a frame between 0 and 143")
    if args.width<320 or args.width>3840 or args.width%16:
        parser.error("Choose a multiple of 16 between 320 and 3840")
    device=Projector(args.width)
    pixels=device.frame(args.frame)
    Image.frombytes("RGB",device.size,pixels).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(args.output)
