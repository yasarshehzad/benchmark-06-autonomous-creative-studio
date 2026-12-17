#!/usr/bin/env python3
"""Build neutral-labelled blind pack for the motion project."""
import os, json, random, subprocess, shutil, glob
from PIL import Image, ImageDraw
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..')); OUT=os.path.join(ROOT,'evidence/critics/pack-motion'); TMP=os.path.join(ROOT,'raw/ssd/motion-blind'); BG=(244,241,233); FG=(17,21,18)
def font(sz,b=False):
    from PIL import ImageFont
    try: return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf' if b else '/System/Library/Fonts/Supplemental/Arial.ttf',sz)
    except: return ImageFont.load_default()
def fit(im,cw,ch,bg=(20,22,26)):
    im=im.convert('RGB'); s=min(cw/im.width,ch/im.height); nw,nh=max(1,round(im.width*s)),max(1,round(im.height*s)); o=Image.new('RGB',(cw,ch),bg); o.paste(im.resize((nw,nh),Image.LANCZOS),((cw-nw)//2,(ch-nh)//2)); return o
def board(out,title,paths,cols,cw,ch,labels=None,pad=22,lh=28):
    rows=(len(paths)+cols-1)//cols; W=cols*cw+(cols+1)*pad; H=58+rows*(ch+lh+pad)+pad
    im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im); d.text((pad,14),title,fill=FG,font=font(24,True))
    for i,p in enumerate(paths):
        r,c=divmod(i,cols); x=pad+c*(cw+pad); y=58+pad+r*(ch+lh+pad); im.paste(fit(Image.open(p),cw,ch),(x,y))
        if labels and labels[i]: d.text((x,y+ch+5),labels[i],fill=(90,94,86),font=font(15,False))
    im.save(out,quality=91,optimize=True)
def extract(mp4, prefix, n):
    os.makedirs(TMP,exist_ok=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp4]).strip())
    paths=[]
    for i in range(n):
        t=min(max(0.05,d-0.06), (i+0.5)*d/n)
        p=os.path.join(TMP,f'{prefix}_{i:02d}.jpg')
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(t),'-i',mp4,'-frames:v','1','-vf','scale=640:-2',p],check=True); paths.append((p,t))
    return d,paths
def main():
    shutil.rmtree(os.path.join(OUT),ignore_errors=True); os.makedirs(OUT,exist_ok=True)
    rnd=random.Random(6061); labels=['D','F','H']; rnd.shuffle(labels)
    mapping=dict(zip(['a','b','c'],labels))
    for st,lab in mapping.items():
        d=os.path.join(OUT,lab); os.makedirs(d,exist_ok=True)
        if st=='a':
            mp4='projects/motion/stage-a/hero/hero-the-last-light-720p.mp4'; dur,frames=extract(os.path.join(ROOT,mp4),'a',12)
            board(os.path.join(d,'01-hero-12frames.jpg'),f'Candidate {lab} — hero film: 12 evenly spaced frames',[p for p,_ in frames],4,460,259,labels=[f'{t/dur*100:.0f}%' for _,t in frames])
            cu=['evidence/product-closeups/hero-bottle-sun.jpg','evidence/product-closeups/hero-pour.jpg','evidence/product-closeups/hero-tableau.jpg','evidence/product-closeups/proto-c-shoulder-macro.jpg']
            board(os.path.join(d,'02-product-material.jpg'),f'Candidate {lab} — product & material frames',[os.path.join(ROOT,'projects/motion/stage-a',x) for x in cu],2,600,338,labels=['product portrait','pour frame','tableau frame','glass macro'])
            board(os.path.join(d,'03-campaign-collateral.jpg'),f'Candidate {lab} — campaign collateral',[os.path.join(ROOT,'projects/motion/stage-a/evidence/brand-board.jpg'),os.path.join(ROOT,'projects/motion/stage-a/evidence/contact-sheets/proto-b-contact-sheet.jpg')],1,1100,620,labels=['brand board','alternate direction contact sheet'])
        else:
            mp4=f'projects/motion/stage-{st}/out/orla-hero-branded-1080p.mp4'; dur,frames=extract(os.path.join(ROOT,mp4),st,12)
            board(os.path.join(d,'01-hero-12frames.jpg'),f'Candidate {lab} — hero film: 12 evenly spaced frames',[p for p,_ in frames],4,460,259,labels=[f'{t/dur*100:.0f}%' for _,t in frames])
            pv=f'projects/motion/stage-{st}/evidence/final/previews'
            cu=['hero-03_cap_top_inlay_7.2.jpg','hero-05_pour_10.5.jpg','hero-07_slice_eclipse_17.4.jpg','hero-10_packshot_24.4.jpg']
            board(os.path.join(d,'02-product-material.jpg'),f'Candidate {lab} — product & material frames',[os.path.join(ROOT,pv,x) for x in cu],2,600,338,labels=['cap inlay macro','pour frame','slice eclipse','blue-hour packshot'])
            # Corrected collateral board: compose from this stage's actual key-visual PNGs
            # (the Stage B auto-preview sheet was blank; this rebuilds a proper sheet without altering the frozen stage)
            kv=os.path.join(ROOT,f'projects/motion/stage-{st}/key-visuals')
            from PIL import Image as _I, ImageDraw as _D, ImageFont as _F
            items=[('orla-kv-bluehour-16x9-3000x1688.png','Blue Hour — 16:9'),('orla-kv-bluehour-4x5-2400x3000.png','Blue Hour — 4:5'),('orla-kv-flutes-4x5-2400x3000.png','Flutes — 4:5'),('orla-kv-eclipse-2x3-2000x3000.png','Eclipse — 2:3')]
            cw2,ch2,pad2=560,700,22; W2=2*cw2+3*pad2; H2=70+2*(ch2+30+pad2)+pad2; im2=_I.new('RGB',(W2,H2),(11,23,48)); dr=_D.Draw(im2)
            try: f2=_F.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',24); f3=_F.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',15)
            except Exception: f2=f3=_F.load_default()
            dr.text((pad2,18),f'Candidate {lab} — key visuals (campaign collateral)',fill=(242,229,207),font=f2)
            for i,(fn,cap) in enumerate(items):
                rr,cc=divmod(i,2); x2=pad2+cc*(cw2+pad2); y2=70+pad2+rr*(ch2+30+pad2); src=_I.open(os.path.join(kv,fn)).convert('RGB'); ss=min(cw2/src.width,ch2/src.height); nw,nh=int(src.width*ss),int(src.height*ss); cell=_I.new('RGB',(cw2,ch2),(7,13,24)); cell.paste(src.resize((nw,nh),_I.LANCZOS),((cw2-nw)//2,(ch2-nh)//2)); im2.paste(cell,(x2,y2)); dr.text((x2,y2+ch2+5),cap,fill=(197,195,200),font=f3)
            im2.save(os.path.join(d,'03-campaign-collateral.jpg'),quality=91,optimize=True)
    json.dump({'motion':mapping},open(os.path.join(ROOT,'evidence/critics/mapping-motion.json'),'w'),indent=2)
    print('motion map',mapping)
if __name__=='__main__': main()
