"""Render a six-shot ink-and-light film from local artwork and cues."""
import argparse
import json
import math
import os
from pathlib import Path
import subprocess
import sys

import moderngl as gl
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

here = Path(__file__).resolve().parent
assets = here.parent/'assets'
cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('mode', choices=['preview', 'render'])
cli.add_argument('output', type=Path, help='New .jpg or .mp4 output path')
cli.add_argument('--config', type=Path, default=assets/'poem.json')
cli.add_argument('--art', type=Path, default=assets)
cli.add_argument('--audio', type=Path)
cli.add_argument('--frame', type=int, help='One zero-based preview frame')
cli.add_argument('--clean', action='store_true', help='Hide typography and seal')
args = cli.parse_args()
def require(test, message):
    if not test:
        cli.error(message)
require(not args.output.exists(), 'Output already exists. Choose another filename.')
require(args.output.suffix.lower()==('.mp4' if args.mode=='render' else '.jpg'), 'Use .mp4 for render or .jpg for preview')
require(args.audio is None or (args.audio.is_file() and args.mode=='render'), 'Use an existing audio file in render mode')
require(args.config.is_file(), 'Missing JSON project')
cfg = json.loads(args.config.read_text('utf-8-sig'))
fps = cfg['fps']
require(isinstance(fps,int) and 12<=fps<=60,'fps must be an integer from 12 to 60')
shots = cfg['shots']
require(len(shots)==6, 'Provide six shots')
seal=cfg.get('seal','')
require(len(seal) in (0,2),'Use two seal characters or an empty string')
cuts=[0]
elapsed=0.
for i,x in enumerate(shots,1):
    d=x['seconds']
    require(2<=d<=60,f'Shot {i} needs 2 to 60 seconds')
    elapsed+=d
    cuts.append(round(elapsed*fps))
    require(1<=len(x['title'])<=4 and len(x['line'])<=9, f'Shot {i} needs 1–4 title characters and up to 9 lead characters')
    at=x['at']
    require(len(at)==3 and 0<=at[0]<=at[1]<=at[2] and at[1]+.65<d and at[2]+.3<d,f'Check cue times in shot {i}')
require(args.frame is None or (args.mode=='preview' and 0<=args.frame<cuts[-1]),'Invalid preview frame')
for c in 'ABCDEFG':
    f=args.art/(c+'.png')
    require(f.is_file(),f'Missing artwork {f}')
    with Image.open(f) as im:
        if c=='G':
            require('A' in im.getbands() and im.getextrema()[-1][0]==0,'G.png needs a transparent background')
def font_path(name, candidates):
    specified=cfg.get('fonts',{}).get(name)
    if specified:
        path=args.config.resolve().parent/specified
        require(path.is_file(),f'Cannot find {path}')
        return str(path)
    dirs=[Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts',Path('/System/Library/Fonts/Supplemental'),Path('/usr/share/fonts/opentype/noto'),Path('/usr/share/fonts/truetype/dejavu')]
    for filename in candidates:
        for folder in dirs:
            if (folder/filename).is_file():
                return str(folder/filename)
    cli.error(f'Set fonts.{name} to a valid font path in the project JSON')
if not args.clean:
    chinese=['simkai.ttf','simsun.ttc','Songti.ttc','NotoSerifCJK-Regular.ttc']
    xingshu=font_path('title',['STXINGKA.TTF']+chinese)
    song=font_path('line',['STZHONGS.TTF']+chinese)
    stamp=font_path('seal',['STLITI.TTF']+chinese) if seal else song
    en=font_path('subtitle',['BOD_I.TTF','timesi.ttf','Times New Roman Italic.ttf','DejaVuSerif-Italic.ttf']) if any(x['subtitle'] for x in shots) else song
ff=imageio_ffmpeg.get_ffmpeg_exe()
args.output.parent.mkdir(parents=True,exist_ok=True)
W,H=1920,816
ctx=gl.create_standalone_context(require=330)
print(ctx.info['GL_RENDERER'],flush=True)
vs="""#version 330
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID==1)?2:0,(gl_VertexID==2)?2:0);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}"""
def prog(path):
 p=ctx.program(vertex_shader=vs,fragment_shader=(here/path).read_text(encoding='utf8'))
 return p,ctx.vertex_array(p,[])
p,va=prog('scene.frag')
q,end=prog('finish.frag')
pt=ctx.program(vertex_shader=(here/'dust.vert').read_text(),fragment_shader=(here/'dust.frag').read_text())
dust=ctx.vertex_array(pt,[])
def tex(im):
 t=ctx.texture(im.size,len(im.getbands()),im.tobytes(),alignment=1)
 t.repeat_x=t.repeat_y=False
 t.build_mipmaps()
 t.filter=gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR
 return t
arts=[tex(Image.open(args.art/(k+'.png')).convert('RGBA' if k=='G' else 'RGB')) for k in "ABCDEFG"]
def uniform(pr,**kw):
 for name,v in kw.items():
  if name in pr: pr[name].value=v
for i,k in enumerate('ABCDEFG'):
 uniform(p,**{'tex'+k:i})
uniform(p,ink=7,cue=8)
uniform(q,first=0,second=1)
# Layout is typeset once, arrivals are a second channel read by the shader.
def titles(k):
 mx=[1390,415,1370,488,390,1380][k]
 my=[360,397,385,385,388,380][k]
 vivid=k in (0,3,5)
 dark='#462627' if vivid else '#fff0cb'
 red='#a72220' if vivid else ['','#ffad8c','#ffb362','','#ffbc88'][k]
 gold='#ac7134' if vivid else '#f7c989'
 x=shots[k]
 phrase,big,lyric=x['line'],x['title'],x['subtitle']
 scale=lengths[k]/x['seconds']
 t1,t2,t3=[v*scale for v in x['at']]
 if args.clean:
  return tex(Image.new('RGBA',(W,H))),tex(Image.new('L',(W,H),255))
 img=Image.new('RGBA',(W,H))
 tm=Image.new('L',(W,H),255)
 dr,dd=ImageDraw.Draw(img),ImageDraw.Draw(tm)
 def textword(x,y,word,f,sz,color,t,stroke=0):
  font=ImageFont.truetype(f,sz)
  box=font.getbbox(word)
  org=round(x-(box[0]+box[2])/2),round(y-(box[1]+box[3])/2)
  dr.text(org,word,font=font,fill=color,stroke_width=stroke)
  dd.rectangle((org[0]+box[0]-2,org[1]+box[1]-2,org[0]+box[2]+2,org[1]+box[3]+2),fill=round(t*48))
 def line(x1,x2,y,t):
  dr.line((x1,y,x2,y),fill=gold,width=2)
  dd.rectangle((x1,y-1,x2,y+3),fill=round(t*48))
 for i,c in enumerate(phrase):
  x=mx+(i-(len(phrase)-1)*.5)*59
  textword(x,my-145,c,song,43,dark,t1+i*min(.17,(t2-t1)/len(phrase)))
 advance=144 if len(big)>2 and k!=5 else 153
 for i,c in enumerate(big):
  off=(i-(len(big)-1)*.5)*advance
  textword(mx+off,my+12+[-9,8,-6,6][i],c,xingshu,201 if len(big)==1 else [178,158,177,160][i],red,t2+i*.115,1)
 # Carved vertical name seal
 sx=int(mx+advance*len(big)*.5+42)
 sy=my-35
 if seal:
  dr.rounded_rectangle((sx-19,sy-33,sx+19,sy+33),radius=5,fill='#ac3223',outline='#e69268',width=1)
  dr.rounded_rectangle((sx-16,sy-30,sx+16,sy+30),radius=3,outline='#ffe3b7')
  dd.rectangle((sx-20,sy-34,sx+20,sy+34),fill=round((t2+.56)*48))
  for j,c in enumerate(seal):textword(sx,sy-14+j*27,c,stamp,26,'#ffefd0',t2+.56)
 line(mx-140,mx-13,my+125,t2+.25)
 line(mx+13,mx+140,my+125,t2+.25)
 dr.polygon([(mx-8,my+125),(mx,my+114),(mx+8,my+125),(mx,my+136)],fill=gold)
 dd.rectangle((mx-10,my+113,mx+10,my+137),fill=round((t2+.25)*48))
 if lyric:
  sz=48
  while sz>25 and ImageFont.truetype(en,sz).getlength(lyric)>635: sz-=1
  require(ImageFont.truetype(en,sz).getlength(lyric)<=635,f'Shorten subtitle in shot {k+1}')
  textword(mx,my+178,lyric,en,sz,dark,t3)
 return tex(img),tex(tm)
lengths=[5.,5.,3.6,2.9,5.,6.8]
words=[titles(k) for k in range(6)]
buffers=[ctx.texture((W,H),4) for _ in range(3)]
targets=[ctx.framebuffer([b]) for b in buffers]
for b in buffers:b.repeat_x=b.repeat_y=False
spans=[0]+[round(fps*x) for x in (.30,.28,.20,.26,.54)]
def shot(k,n,b):
 dur=lengths[k]
 t=(n-cuts[k])*dur/(cuts[k+1]-cuts[k])
 targets[b].use()
 ctx.disable(gl.BLEND)
 for j,a in enumerate(arts+list(words[k])):a.use(j)
 uniform(p,k=k,t=t,dur=dur)
 va.render(vertices=3)
 uniform(pt,k=k,t=t)
 ctx.enable(gl.BLEND)
 ctx.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA
 dust.render(mode=gl.TRIANGLE_STRIP,vertices=4,instances=610)
 ctx.disable(gl.BLEND)
def draw(n):
 k=sum(x<=n for x in cuts)-1
 cut=next((j for j in range(1,6) if abs(n-cuts[j])<=spans[j]),0)
 shot(cut-1 if cut else k,n,0)
 if cut:shot(cut,n,1)
 targets[2].use()
 buffers[0].use(0);buffers[1].use(1)
 uniform(q,n=n*499./(cuts[-1]-1),cut=cut,u=(.5+.5*(n-cuts[cut])/spans[cut]) if cut else 0.)
 end.render(vertices=3)
 return targets[2].read(components=3,alignment=1)
if args.mode=='render':
    cmd=[ff,'-hide_banner','-loglevel','error','-n','-f','rawvideo','-pix_fmt','rgb24','-s','1920x816','-r',str(fps),'-i','-']
    if args.audio:
        cmd+=['-i',str(args.audio),'-map','0:v:0','-map','1:a:0','-af','apad','-c:a','aac','-b:a','192k','-t',str(cuts[-1]/fps)]
    cmd+=['-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(args.output)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for n in range(cuts[-1]):
            proc.stdin.write(draw(n))
    if proc.returncode:
        raise SystemExit(f'FFmpeg failed with {proc.returncode}')
    subprocess.run([ff,'-v','error','-xerror','-i',str(args.output),'-f','null','-'],check=True)
    print(f'{cuts[-1]} frames, {fps} fps, {cuts[-1]/fps:.3f}s',args.output)
elif args.frame is not None:
    Image.frombytes('RGB',(W,H),draw(args.frame)).save(args.output,quality=94)
else:
    sheet=Image.new('RGB',(1600,1020))
    for i,shot_data in enumerate(shots):
        frame=cuts[i]+round((cuts[i+1]-cuts[i])*.70)
        frame=max(frame,cuts[i]+round((shot_data['at'][2]+.3)*fps))
        frame=min(frame,cuts[i+1]-1)
        img=Image.frombytes('RGB',(W,H),draw(frame))
        sheet.paste(img.resize((800,340),Image.Resampling.LANCZOS),(i%2*800,i//2*340))
    sheet.save(args.output,quality=94)
