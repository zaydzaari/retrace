"""Render A Little Blue Hat. Run in a scratch directory with Python 3.11, FFmpeg and Kokoro v1.0."""
from pathlib import Path
import os, sys, subprocess, math
import numpy as np
import soundfile as sf
from scipy import signal
from PIL import Image, ImageDraw, ImageFont, ImageOps
import cv2 as cv
ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / 'web/public'
CACHE = Path('blue-hat-cache')
CACHE.mkdir(exist_ok=True)
SR = 24000
LINES = [
    (1.2, "What do you remember about a photograph you can no longer hold?"),
    (1.25, "A little blue hat."),
    (0.85, "A blanket, pulled up to your nose."),
    (0.85, "And the way the world looked, over his shoulder."),
    (1.55, "In Japan, after the tsunami of twenty eleven,"),
    (0.14, "volunteers saved hundreds of thousands of photographs."),
    (1.1, "Fifteen years later, many are still waiting to go home."),
    (1.5, "Start with what you remember."),
    (0.9, "Even if it's just..."),
    (0.56, "a little blue hat."),
]
def voice():
    from kokoro_onnx import Kokoro
    path = Path(os.getenv('KOKORO_DIR', Path('models')))
    k = Kokoro(str(path/'kokoro-v1.0.onnx'), str(path/'voices-v1.0.bin'))
    for i, (_, line) in enumerate(LINES):
        samples, rate = k.create(line,voice="af_heart",speed=.9)
        assert rate == SR
        sf.write(CACHE / f'{i}.wav', samples, SR)
        print(i, len(samples)/SR, line, flush=True)
if 'voice' in sys.argv:
    voice()
    sys.exit()

# Time each shot and cue to the actual voice takes.
cues = []
clock = 0.
for i,(gap,line) in enumerate(LINES):
    snd, sr = sf.read(CACHE / f'{i}.wav')
    snd = signal.resample_poly(snd, 25, 24)
    clock += gap
    cues.append((clock,clock+len(snd)/SR,line,snd))
    clock += len(snd)/SR
FPS = 24
DURATION = math.ceil(clock + 4.0)
rng = np.random.default_rng(7)
def stamp(t):
    return f"00:00:{t:06.3f}"
def mix():
    n = DURATION*SR
    vox = np.zeros(n)
    bed = np.zeros((n,2))
    subs = ['WEBVTT','']
    for i,(start,end,line,snd) in enumerate(cues):
        print(i, round(start,2),round(end,2))
        j = round(start*SR)
        vox[j:j+len(snd)] = snd * (.115 / np.sqrt(np.mean(snd**2)))
        subs.extend([f'{stamp(start)} --> {stamp(end+.10)}',line,''])
    (CACHE/'blue-hat.vtt').write_text('\n'.join(subs),encoding='utf8')
    def note(start,key,vol,soft=False):
        j = int(start*SR)
        t = np.arange(min(n-j,SR*7))/SR
        f = 440*2**((key-69)/12)
        if soft:
            tone = np.sin(2*np.pi*f*t+.002*f*np.sin(4*t)) * (1-np.exp(-t*1.2))*np.exp(-t*.51)
        else:
            tone = sum(a*np.cos(2*np.pi*f*h*(1+.00016*h*h)*t)*np.exp(-t*(.68+h*.32)) for h,a in enumerate([0,1,.4,.21,.065,.06,.022]) if h)
            tone *= (1-np.exp(-t*75))
            tone += .009*rng.normal(size=t.size)*np.exp(-t*40)
        pan = np.clip((key-56)/58,-.45,.45)
        bed[j:j+len(t)] += vol*tone[:,None]*np.array([1-pan,1+pan])
    chords = [(38,57,62,66,73),(33,52,59,61,69),(35,54,57,62,66),(31,50,57,59,69),
              (38,57,62,66,73),(33,52,57,61,69),(35,54,57,62,66),(31,50,57,59,66),
              (31,50,57,62,71),(33,52,59,61,69),(38,57,62,66,69)]
    for i,c in enumerate(chords):
        at = .12+i*3.45
        for k,v in enumerate(c):
            note(at+[0,.09,.62,1.29,2.08][k],v,[.037,.024,.024,.024,.021][k])
            if k<3: note(at+.035,v+12,.026,True)
    for at,key in [(4.98,76),(5.5,74),(11.75,71),(12.56,69),(22.53,69),(23.14,71),(26.7,69),(29.48,74),(32.5,76),(33,74),(34.7,74)]:
        note(at,key,.032)
    t = np.arange(n)/SR
    for side in range(2):
        impulse = rng.normal(size=SR*4)*np.exp(-np.arange(SR*4)/(SR*.85))
        impulse = signal.sosfilt(signal.butter(2,3500,fs=SR,output='sos'),impulse)
        impulse[:1200] = 0
        impulse /= np.linalg.norm(impulse)
        bed[:,side] += signal.fftconvolve(bed[:,side]*.32 + vox*.027,impulse)[:n]
        air = signal.sosfilt(signal.butter(2,[150,1300],btype='band',fs=SR,output='sos'),rng.normal(size=n))
        bed[:,side] += air*.009*(1+.6*np.sin(1.3*t))
    duck = signal.fftconvolve(abs(vox),np.ones(14000)/14000,mode='same')
    out = bed*(1-.46*np.clip(duck[:,None]*17,0,1))+vox[:,None]
    out *= np.minimum(1,t[:,None]*3)*np.clip((DURATION-t[:,None])/2.4,0,1)
    out = np.tanh(out*1.25)*.95
    sf.write(CACHE/'mix.wav',out,SR)
    print('Duration',DURATION)
if 'mix' in sys.argv:
    mix()
    sys.exit()

W,H=1440,810
cv.setNumThreads(4)
def clamp(x): return max(0,min(1,x))
def smooth(x):
    x=clamp(x)
    return x*x*(3-2*x)
def ease(x):return 1-(1-clamp(x))**3
def blend(a,b,x):return cv.addWeighted(a,1-x,b,x,0)
def photo(id):
    im=cv.imread(str(PUB/f'photos/full/{id}.jpg'))
    return cv.cvtColor(im,cv.COLOR_BGR2RGB)
main=photo('p3306')
def view(src,px,py,span,angle=0):
    mat=cv.getRotationMatrix2D((px,py),angle,W/span)
    mat[:,2] += (W*.5-px,H*.5-py)
    return cv.warpAffine(src,mat,(W,H),flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REFLECT_101)
def label(im,txt,y,size,opacity=1,face='georgia',x=.5,tracking=0,col=(255,244,215)):
    font=ImageFont.truetype('C:/Windows/Fonts/'+face+'.ttf',size)
    lengths=[font.getlength(c) for c in txt]
    w=int(sum(lengths)+len(txt)*tracking+size*2)
    mask=Image.new('L',(w,size*2))
    draw=ImageDraw.Draw(mask)
    cursor=size
    for c,s in zip(txt,lengths):
        draw.text((cursor,size),c,font=font,anchor='lm',fill=255)
        cursor+=s+tracking
    l=int(W*x-w/2); top=int(H*y-size)
    region=im[top:top+2*size,l:l+w]
    a=np.asarray(mask,dtype=np.float32)[:,:,None]*clamp(opacity)/255
    region[:]=region*(1-a)+a*np.array(col,dtype='f')
def card(im,src,x,y,width,rot):
    w=int(width); h=round(w*src.shape[0]/src.shape[1]); pad=max(3,round(w*.03))
    pic=cv.copyMakeBorder(cv.resize(src,(w,h)),pad,pad*2,pad,pad,cv.BORDER_CONSTANT,value=(244,236,212))
    ph,pw=pic.shape[:2]
    mat=cv.getRotationMatrix2D((pw/2,ph/2),rot,1)
    mat[:,2]+=(x-pw/2,y-ph/2)
    mask=cv.warpAffine(np.full((ph,pw),255,'uint8'),mat,(W,H))
    shadow=cv.GaussianBlur(cv.resize(mask,(W//6,H//6)),(0,0),3)
    shadow=cv.resize(np.pad(shadow[:-3],((3,0),(0,0))),(W,H))
    im[:]=cv.subtract(im,cv.multiply(im,cv.cvtColor(shadow,cv.COLOR_GRAY2RGB),scale=.48/255))
    cv.copyTo(cv.warpAffine(pic,mat,(W,H),borderMode=cv.BORDER_REPLICATE),mask,im)
yy,xx=np.mgrid[0:H,0:W].astype('f')
xx/=W;yy/=H
vign=np.clip(1.07-.92*((xx-.5)**2+(yy-.46)**2),.42,1)
light=np.exp(-((xx-.42+.35*(yy-.5))**2*4+(yy-.34)**2*2.5))
paper=np.uint8(np.array([14,20,24])+light[:,:,None]*[33,41,49]+rng.normal(0,1.1,(H,W,1)))
desk=np.uint8(np.array([28,23,20])+light[:,:,None]*[114,81,47]+rng.normal(0,1.8,(H,W,1)))
dust=rng.uniform(size=(115,6))
grains=[rng.normal(0,2.3,(H,W)).astype('int16') for _ in range(8)]
def grade(im,t):
    glint=(1+math.sin(.74*t))*.5
    flare=np.exp(-((xx+.12-.06*math.sin(.5*t))**2*6+(yy-.26)**2*3))
    mat=np.array([[.88,.12,.04,5],[.05,.88,.06,4],[.05,.12,.8,5]],'f')
    im=cv.transform(im,mat)
    im=cv.multiply(im,cv.cvtColor(vign,cv.COLOR_GRAY2RGB),dtype=cv.CV_8U)
    gain=(grains[int(t*24)%8]+flare*(12+23*glint)).astype('int16')
    im=cv.add(im,cv.merge([gain,gain//2,gain//5]),dtype=cv.CV_8U)
    dustlayer=im.copy()
    for a,b,c,d,e,f in dust:
        px=(a+.006*t*(c+.25)+.01*math.sin(d*9+t*.63))%1
        py=(b-.012*t*(1+e))%1
        cv.circle(dustlayer,(int(px*W),int(py*H)),1+int(f*2),(255,232,184),-1,cv.LINE_AA)
    return blend(im,dustlayer,.13)
# Pencil strokes follow the photograph in native 640 x 438 coordinates.
paths=[
[(276,169),(278,147),(288,135),(313,127),(341,126),(369,130),(389,138),(399,158),(411,205),(411,233)],
[(277,166),(288,154),(310,144),(333,143),(360,147),(387,159),(403,181)],
[(276,155),(293,143),(311,136),(340,134),(369,140),(395,155)],
[(304,127),(307,119),(314,114),(327,110),(339,111),(351,119),(355,128)],
[(281,206),(296,188),(318,182),(341,183),(367,191),(391,213),(410,233)],
[(268,222),(276,253),(292,275),(322,274),(362,253),(395,252),(403,232)],
[(288,217),(302,213),(311,217)],[(340,211),(351,208),(370,214)],
[(290,234),(302,230),(311,234)],[(341,230),(350,226),(361,228)],
[(319,239),(316,257),(327,259),(338,257)],[(323,273),(341,267),(362,252)],
[(250,364),(288,315),(340,267),(381,249),(416,244),(438,253),(456,270),(477,347),(496,438)],
[(268,369),(324,328),(387,300),(464,281)],[(309,302),(333,362),(351,438)],
[(385,249),(402,324),(442,413)],[(273,407),(337,378),(405,354),(485,346)],
[(83,438),(94,374),(112,343),(124,290),(128,270),(108,235),(103,189),(105,150),(125,88),(153,58),(189,44),(231,48),(254,67),(273,106),(274,177)],
[(108,156),(119,121),(150,79),(187,87),(232,96),(250,136),(254,194),(274,174),(282,190),(252,237)],
[(111,156),(136,148),(153,154)],[(179,154),(200,151),(222,162)],
[(117,169),(137,163),(150,168)],[(184,175),(199,171),(217,180)],
[(148,181),(138,207),(156,214),(184,212)],[(130,243),(151,239),(189,245)],
[(130,272),(163,286),(206,279),(230,260),(250,230)],[(148,353),(228,381),(275,437)]]
from scipy.interpolate import make_interp_spline
strokes=[]
for path in paths:
    v=np.array(path)
    points=make_interp_spline(np.arange(len(v)),v,k=2)(np.linspace(0,len(v)-1,len(v)*12))
    strokes.append(points)
def sketch(cx,cy,span,amount):
    im=paper.copy()
    for i,pts in enumerate(strokes):
        n=int(clamp(amount*len(strokes)-i)*len(pts))
        if n<2: continue
        xy=(pts[:n]-[cx,cy])*(W/span)+[W/2,H/2]
        cv.polylines(im,[xy.astype('int32')],False,(166,202,236) if i<5 else (243,224,188),2,cv.LINE_AA)
        cv.polylines(im,[(xy+[2,3]).astype('int32')],False,(100,114,124),1,cv.LINE_AA)
    return im
def opening(t):
    if t<5:
        im=paper.copy()
        label(im,'What do you remember',.414,74,smooth((t-.42)/1.1),'georgia',tracking=0)
        label(im,'about a photograph?',.54,78,smooth((t-1.68)/1.05),'georgiai',col=(243,195,146))
        label(im,'A   R E T R A C E   F I L M',.236,19,smooth(t/.7),'bahnschrift',tracking=3)
        label(im,'Illustrative photographs  /  Imagined memory',.735,24,smooth(t/1.2),'georgia')
        return blend(im,paper,smooth((t-4.05)/.95))
    q=smooth((t-6)/3.9)
    x,y=342-9*q,177+64*q
    s=330-50*q
    if t<7.4:
        sk=sketch(x,y,s,clamp((t-5)/1.65)*5/len(paths))
        return blend(sk,view(main,x,y,s),smooth((t-6.15)/1.25))
    return view(main,x,y,s)
def shoulder(t):
    u=clamp((t-10)/5)
    return view(main,263+15*u,223-7*u,502+117*u,-1+u)
def sample(im,name):
    cv.imwrite(str(CACHE/(name+'.jpg')),cv.cvtColor(im,cv.COLOR_RGB2BGR))
if 'test' in sys.argv:
    for t in [3,6.34,6.89,8.9,12.3]:
        sample(cv.resize(grade(opening(t) if t<10 else shoulder(t),t),(640,360)),str(t))
    sys.exit()

group=photo('p3291')
bridge=photo('p3408')
family=photo('p3338')
ice=photo('p3348')
def history(t):
    u=clamp((t-14)/5)
    im=view(group,group.shape[1]*.5,group.shape[0]*(.64-.08*u),group.shape[1]*(.89+.1*u))
    im=blend(im,paper,.72)
    label(im,'JAPAN',.355,28,smooth((t-14.9)/.68),'bahnschrift',tracking=12)
    label(im,'11 March 2011',.49,90,smooth((t-15.24)/.9))
    label(im,'The earthquake and tsunami',.615,34,smooth((t-15.92)/.8),'georgiai')
    return im
def albums(t):
    im=desk.copy()
    for i,(src,x,y,w,angle) in enumerate([(group,270,315,654,12),(bridge,1150,230,685,-9),(ice,441,637,660,-4),(family,922,433,402,7)]):
        p=ease((t-17.9-i*.79)/1.74)
        if p:
            card(im,src,x+(1-p)*(1000 if i%2 else -1000),y-(1-p)*380,w,angle+(1-p)*22+.19*(t-20))
    return im
# A contact sheet recedes, leaving the centre of the table empty.
sheet=np.full((2200,4000,3),[35,32,25],dtype='uint8')
for r in range(10):
    for c in range(13):
        if 3<=r<=6 and 3<=c<=9:continue
        a=[group,main,ice,bridge,family][(r*2+c*3)%5]
        y,x=r*220+10, c*307+10
        sheet[y:y+199,x:x+286]=[192,180,153]
        sheet[y+8:y+188,x+8:x+278]=np.array(ImageOps.fit(Image.fromarray(a),(270,180)))
def years(t):
    span=2010+1500*ease((t-22)/6.4)
    im=blend(view(sheet,2000,1100,span,3-(t-22)*.65),paper,.5)
    label(im,'Fifteen years later,',.429,70,smooth((t-23)/.75))
    label(im,'many still wait.',.55,73,smooth((t-24.33)/1.1),'georgiai',col=(237,191,152))
    return im
def return_home(t):
    p=smooth((t-27.25)/6)
    x,y,s=328-29*p,184+31*p,354+235*p
    return blend(sketch(x,y,s,clamp((t-27.4)/4.65)),view(main,x,y,s),smooth((t-31.85)/1.48))
def ending(t):
    im=paper.copy()
    label(im,'RETRACE',.416,93,smooth((t-34.6)/.84),tracking=18)
    label(im,'Find a photo from memory.',.557,43,smooth((t-35.1)/.86),'georgiai',col=(249,199,160))
    label(im,'Illustrative photos  ·  Marie-Sophie Mejan, Jorge Hernández Valiñani, MIKI Yoshihito & public domain',.781,21,smooth((t-35.36)/.6),'bahnschrift')
    label(im,'Crops & colour grading  ·  CC BY 4.0 / 2.0  ·  Full credits in the RETRACE archive',.82,21,smooth((t-35.36)/.6),'bahnschrift')
    return im
def frame(t):
    shots=[(0,0,opening),(10.12,1.1,shoulder),(14.0,1.16,history),(17.93,.83,albums),(22.28,1.02,years),(26.96,1.05,return_home),(34.3,1.23,ending)]
    for i,(start,dur,fn) in reversed(list(enumerate(shots))):
        if t>=start:
            im=fn(t)
            if t<start+dur: im=blend(shots[i-1][2](t),im,smooth((t-start)/dur))
            return cv.convertScaleAbs(grade(im,t),alpha=min(smooth(t/.65),smooth((DURATION-t)/.92)))
if 'proof' in sys.argv:
    for t in [6.89,16.9,19.6,21.9,25.9,29.6,31.83,32.68,36.8]:
        sample(cv.resize(frame(t),(512,288)),str(t))
    sys.exit()
def render():
    target=CACHE/'blue-hat.mp4'
    cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(CACHE/'mix.wav'),'-i',str(CACHE/'blue-hat.vtt'),'-map','0:v','-map','1:a','-map','2:s','-c:s','mov_text','-metadata:s:s:0','language=eng','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','144k','-ar','48000','-movflags','+faststart',str(target)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for i in range(DURATION*FPS):
            proc.stdin.write(frame(i/FPS).tobytes())
        proc.stdin.close()
        assert proc.wait()==0
    print(target, target.stat().st_size)
render()
