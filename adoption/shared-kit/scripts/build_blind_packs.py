#!/usr/bin/env python3
"""Build neutral-labelled blind critic packs for Benchmark 06 (website + game + optional motion)."""
import os, json, shutil, random, subprocess, glob
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'evidence/critics')
BG=(244,241,233); FG=(17,21,18); MUT=(100,104,96)
def font(sz, bold=False):
    for p in ['/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf']:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()
def fit(im, cw, ch, bg=(225,221,211)):
    im=im.convert('RGB'); s=min(cw/im.width, ch/im.height); nw,nh=max(1,round(im.width*s)),max(1,round(im.height*s))
    out=Image.new('RGB',(cw,ch),bg); out.paste(im.resize((nw,nh),Image.LANCZOS),((cw-nw)//2,(ch-nh)//2)); return out
def board(out, title, cells, cols, cw, ch, labels=None, pad=22, lab_h=30):
    rows=(len(cells)+cols-1)//cols; W=cols*cw+(cols+1)*pad; H=58+rows*(ch+lab_h+pad)+pad
    im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im); d.text((pad,14),title,fill=FG,font=font(25,True))
    for i,p in enumerate(cells):
        r,c=divmod(i,cols); x=pad+c*(cw+pad); y=58+pad+r*(ch+lab_h+pad)
        im.paste(fit(Image.open(p),cw,ch),(x,y))
        if labels and i<len(labels) and labels[i]: d.text((x,y+ch+5),labels[i],fill=FG,font=font(16,True))
    os.makedirs(os.path.dirname(out),exist_ok=True); im.save(out,quality=91,optimize=True); return im.size
def fullpage_board(out, src, label):
    im=Image.open(src).convert('RGB'); W,H=im.size; n=3; sh=H//n
    tmp=os.path.join(OUT,'_tmp'); os.makedirs(tmp,exist_ok=True); parts=[]
    for i in range(n):
        c=im.crop((0,i*sh,W,min(H,(i+1)*sh))); p=os.path.join(tmp,f'{label}-{i}.jpg'); c.save(p,quality=90); parts.append(p)
    # put three slices next to each other with labels top->bottom outside each slice
    cw=430; ch=1180; pad=16
    boardW=3*cw+4*pad; boardH=58+ch+46
    b=Image.new('RGB',(boardW,boardH),BG); d=ImageDraw.Draw(b); d.text((pad,14),f'Candidate {label} — full-page overview (left to right: top → bottom of page)',fill=FG,font=font(24,True))
    for i,p in enumerate(parts):
        x=pad+i*(cw+pad); y=58
        b.paste(fit(Image.open(p),cw,ch),(x,y)); d.text((x,y+ch+6),['top of page','middle','bottom of page'][i],fill=MUT,font=font(15,False))
    b.save(out,quality=91,optimize=True); return b.size

def web_pack(label, stage):
    d=os.path.join(OUT,'pack-website',label); os.makedirs(d,exist_ok=True)
    if stage=='a':
        hero='projects/website/stage-a/evidence/prototype-desktop-hero.png'; full='projects/website/stage-a/evidence/prototype-full-page.png'
        basin='projects/website/stage-a/evidence/proto-3d-basin.png'; shallow='projects/website/stage-a/evidence/proto-3d-shallow-water.png'; zoom='projects/website/stage-a/evidence/proto-3d-drag-zoom.png'; fb='projects/website/stage-a/evidence/prototype-fallback.png'
        mob=['projects/website/stage-a/evidence/prototype-mobile-390.png','projects/website/stage-a/evidence/prototype-mobile-basin.png']
    else:
        st=f'projects/website/stage-{stage}/evidence'
        hero=f'{st}/desktop-hero.png'; full=f'{st}/desktop-full-page.png'; basin=f'{st}/view-whole-basin.png'; shallow=f'{st}/view-shallow-water.png'; zoom=f'{st}/max-zoom-shallow-water.png'; fb=f'{st}/fallback.png'; mob=[f'{st}/mobile-hero.png',f'{st}/mobile-basin-section.png']
    shutil.copyfile(os.path.join(ROOT,hero), os.path.join(d,'01-desktop-hero.jpg')) if not hero.endswith('.jpg') else None
    # convert hero to jpg
    Image.open(os.path.join(ROOT,hero)).convert('RGB').save(os.path.join(d,'01-desktop-hero.jpg'),quality=92)
    fullpage_board(os.path.join(d,'02-page-overview.jpg'), os.path.join(ROOT,full), label)
    board(os.path.join(d,'03-basin-and-fallback.jpg'), f'Candidate {label} — 3D basin views, zoom and fallback', [os.path.join(ROOT,p) for p in [basin,shallow,zoom,fb]], 2, 860, 500, labels=['3D view 1','3D view 2','zoom / drag test','fallback state'])
    board(os.path.join(d,'04-mobile.jpg'), f'Candidate {label} — mobile 390×844 (hero, basin)', [os.path.join(ROOT,p) for p in mob], 2, 390, 844, labels=['mobile hero','mobile basin'], pad=28)

def game_pack(label, stage):
    d=os.path.join(OUT,'pack-game',label); os.makedirs(d,exist_ok=True)
    if stage=='a':
        base='projects/game/stage-a/evidence'; img=lambda n: os.path.join(ROOT,base,n)
        hero=img('01_overview_hero_1440.png'); ground=img('05_belfry_ground_level_1440.png'); chars=img('03_characters_wick_pell_1440.png'); progress=img('07_ember_collected_progress_1440.png'); comp=img('14_completion_card_1440.png'); cine=img('13_completion_cinematic_1440.png'); mob=[img('m01_title_390.png'),img('m07_completion_card_390.png')]
        wick='projects/game/stage-a/blender/wick_preview.png'; pell='projects/game/stage-a/blender/pell_preview.png'
    else:
        base=f'projects/game/stage-{stage}/evidence/env'; img=lambda n: os.path.join(ROOT,base,n)
        hero=img('01_title_hero_1440.png'); ground=img('14_ground_belfry_vista_1440.png'); chars=img('02_start_pell_speech_1440.png'); progress=img('07_after_ember_outside_reedmere_1440.png'); comp=img('12_completion_card_1440.png'); cine=img('11_bell_plus5_1440.png'); mob=[img('m01_title_390.png'),img('m08_completion_card_390.png')]
        wick='projects/game/stage-b/blender/wick_preview.png'; pell='projects/game/stage-b/blender/pell_preview.png'
    Image.open(hero).convert('RGB').save(os.path.join(d,'01-title-hero.jpg'),quality=92)
    board(os.path.join(d,'02-gameplay.jpg'), f'Candidate {label} — characters, ground view, after pickup, completion card', [chars,ground,progress,comp], 2, 900, 563, labels=['characters / arrival','ground-level architecture','after first pickup / progress','completion card'])
    board(os.path.join(d,'03-waking-and-characters.jpg'), f'Candidate {label} — waking state + character models', [cine,wick,pell], 3, 600, 600, labels=['waking / completion cinematic','playable character model','supporting character model'])
    board(os.path.join(d,'04-mobile.jpg'), f'Candidate {label} — mobile 390×844', mob, 2, 390, 844, labels=['mobile title','mobile completion'], pad=28)

def main():
    if os.path.exists(OUT):
        for sub in ['pack-website','pack-game']:
            shutil.rmtree(os.path.join(OUT,sub),ignore_errors=True)
    os.makedirs(OUT,exist_ok=True)
    # shuffled labels (deterministic seed from benchmark)
    rnd=random.Random(606); letters=['K','M','P']; rnd.shuffle(letters)
    web_map=dict(zip(['a','b','c'], letters))
    letters2=['T','V','W']; rnd.shuffle(letters2)
    game_map=dict(zip(['a','b','c'], letters2))
    for st,lab in web_map.items(): web_pack(lab,st)
    for st,lab in game_map.items(): game_pack(lab,st)
    json.dump({'website':web_map,'game':game_map}, open(os.path.join(OUT,'mapping-website-game.json'),'w'), indent=2)
    print('website map', web_map, 'game map', game_map)

if __name__=='__main__': main()
