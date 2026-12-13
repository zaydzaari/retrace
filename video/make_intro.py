"""Build a 45-second silent introduction from the existing demo archive.
Run: python video/make_intro.py (Pillow and ffmpeg must already be available).
No network access, generated imagery, or changes to archive files.
"""
from pathlib import Path
import json, os, re, shutil, subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'video'
WORK = OUT / 'frames'
WORK.mkdir(exist_ok=True)
FFMPEG = shutil.which('ffmpeg') or r'C:\ffmpeg\ffmpeg.exe'
FONTS = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts'
PAPER, INK, SEAL, MUTED = '#f3f0e8', '#242521', '#b53226', '#606058'
W, H, FPS = 1920, 1080, 30
archive = json.loads((ROOT / 'web/public/index.json').read_text(encoding='utf-8'))
other = re.compile(r'relocation|evacuee|evacuation|internment|incarcerat|manzanar|amache|assembly center|soldier|army|marine|military|war\b|wwii|navy|mcas|naf |bombing', re.I)
photos = {p['id']: p for p in archive['photos'] if p['src'].startswith('wc') and not other.search(p['credit']['title'] + ' ' + p['credit']['author'])}

def font(size, serif=False):
    return ImageFont.truetype(str(FONTS / ('georgia.ttf' if serif else 'arial.ttf')), size)

def wrap(draw, text, f, width):
    lines = []
    for paragraph in text.split('\n'):
        line = ''
        for word in paragraph.split():
            trial = (line + ' ' + word).strip()
            if draw.textlength(trial, font=f) > width and line:
                lines.append(line)
                line = word
            else:
                line = trial
        lines.append(line)
    return lines

def block(draw, text, xy, size, width=1640, serif=False, fill=INK, leading=1.3):
    x, y = xy
    f = font(size, serif)
    for line in wrap(draw, text, f, width):
        draw.text((x,y), line, font=f, fill=fill)
        y += round(size * leading)
    return y

# Durations sum to exactly 45 seconds. Sources are visible on every fact frame.
shots = [
    dict(seconds=3, photo='p3306', narration='In 2011, the tsunami swept away family albums.'),
    dict(seconds=6, title='11 March 2011', body='The Great East Japan Earthquake and tsunami swept away homes and family albums. Volunteers recovered, cleaned and digitised photographs.\nOne volunteer project alone digitised more than 750,000 images.', source='NPR, 2021', narration='Volunteers saved the photographs. One project digitised more than seven hundred and fifty thousand images.'),
    dict(seconds=2, photo='p3302', narration='Fifteen years later,'),
    dict(seconds=5, title='About 790,000 keepsakes', body='Still stored in Iwate, Miyagi and Fukushima.\nIncluding about 68,000 photographs in Rikuzentakata alone.', source='Kyodo News, survey of 37 municipalities, March 2026', accent=True, narration='about seven hundred and ninety thousand keepsakes are still in storage.'),
    dict(seconds=2, photo='p3408', narration='To find yours,'),
    dict(seconds=4, title='You still have to visit.', body='Families travel there and look through photographs by hand.\nMany moved away; many are elderly.', source='Kyodo News, March 2026', narration='you travel there and look by hand. Many families moved away.'),
    dict(seconds=2, photo='p3348', narration='Some collections are being lost.'),
    dict(seconds=4, title='14 municipalities', body='Have already disposed of stored items, citing deterioration, fewer people coming to collect, and storage costs.', source='Kyodo News, 2026', narration='Fourteen municipalities have already disposed of stored items.'),
    dict(seconds=2, photo='p3306', narration='The problem keeps recurring.'),
    dict(seconds=5, title='Helene, 2024. Los Angeles, 2025.', body='Volunteers posted found photos online one at a time after Hurricane Helene and the Los Angeles fires.\nOne had returned about 70 of more than 500.', source='Associated Press, 2025', narration='After Helene and the Los Angeles fires, volunteers posted found photos one at a time.'),
    dict(seconds=6, title='Search with what you remember.', body='Draw, type or speak in English or Japanese. Say how sure you are. RETRACE handles a detail remembered wrong and prepares a claim request the archive verifies.', source='RETRACE demonstration | Openly licensed photos; real rescued photos are private.', narration='RETRACE accepts memory. Draw, type or speak. Mark uncertainty. The archive verifies your claim.'),
    dict(seconds=4, title='RETRACE', body="The photos were saved. The families still can't find them.", source='Designed to run inside the archive.', ending=True, narration="The photos were saved. The families still can't find them."),
]

def run(args):
    subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', *map(str,args)], check=True)

clips=[]
for i,s in enumerate(shots):
    clip=WORK / f'{i:02}.mp4'
    frames=s['seconds']*FPS
    if 'photo' in s:
        p=photos[s['photo']]
        src=ROOT / 'web/public/photos/full' / (p['id']+'.jpg')
        # Photograph fills the frame with a gentle 2% push. A solid credit band
        # labels these as demo photos, never as documentary disaster footage.
        overlay=Image.new('RGBA',(W,H),(0,0,0,0))
        d=ImageDraw.Draw(overlay)
        d.rectangle((0,934,W,H), fill=PAPER)
        block(d, 'Demonstration photograph, not a rescued photograph', (64,950),24)
        credit=p['credit']
        block(d, f"No. {p['id'][1:]} | {credit['title']} | {credit['author']} | {credit['license']}", (64,994),22,width=1792,fill=MUTED)
        label=WORK / f'{i:02}-credit.png'
        overlay.save(label)
        vf=f"[0:v]scale=2400:1350:force_original_aspect_ratio=increase,crop=2400:1350,zoompan=z='1+0.02*on/{frames-1}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={frames}:s=1920x1080:fps=30[photo];[photo][1:v]overlay=0:0,format=yuv420p[v]"
        run(['-i',src,'-i',label,'-filter_complex',vf,'-map','[v]','-frames:v',frames,'-an','-c:v','libx264','-preset','fast','-crf','19','-threads','4',clip])
    else:
        im=Image.new('RGB',(W,H),PAPER)
        d=ImageDraw.Draw(im)
        d.line((140,140,1780,140),fill=INK,width=2)
        title_size=100 if s.get('ending') else 76
        y=block(d,s['title'],(140,248),title_size,serif=not s.get('ending'),fill=SEAL if s.get('accent') or s.get('ending') else INK)
        # Keep the final requested sentence on one line.
        block(d,s['body'],(140,y+60),48 if s.get('ending') else 46)
        d.line((140,910,1780,910),fill='#c7c5bb',width=2)
        block(d,s['source'],(140,950),26,fill=MUTED)
        still=WORK/f'{i:02}.png'
        im.save(still)
        run(['-loop','1','-framerate',FPS,'-i',still,'-frames:v',frames,'-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-threads','4',clip])
    clips.append(clip)
    print(f'Rendered shot {i+1}/{len(shots)}',flush=True)
concat=WORK/'concat.txt'
concat.write_text(''.join(f"file '{p.name}'\n" for p in clips),encoding='utf-8')
run(['-f','concat','-safe','0','-i',concat,'-c','copy','-an','-movflags','+faststart',OUT/'retrace-intro.mp4'])
# Keep the shot list and credit manifest beside the deliverable for reuse.
(OUT/'shots.json').write_text(json.dumps(shots,ensure_ascii=False,indent=2),encoding='utf-8')
lines=['# RETRACE story introduction','', '45 seconds. 1920 x 1080. 30 fps. H.264 / yuv420p. No audio track.', '', 'Run from the repository root: `python video/make_intro.py`. Requires the existing Pillow installation, Windows Georgia/Arial fonts and ffmpeg on PATH (or C:/ffmpeg/ffmpeg.exe). No installs or downloads are performed. Outputs stay in video/.', '', 'The photographs are openly licensed demo material, not rescued photos or footage of any disaster. Each photo shot has an on-screen credit; full original source links are below. Photos are cropped to fill the frame and slowly enlarged by 2%. Text frames use paper, ink, upright Georgia and Arial, with one vermilion accent. Cuts are direct. Intermediate frames and clips are retained in frames/.', '', '## Shot list and suggested English narration', '', 'The narration is a concise draft for the owner to record. More detail remains on the sourced text frames. Suggested pace is brisk; pause briefly between sections.', '', '| Time | Picture or text | Suggested narration |','|---|---|---|']
t=0
for s in shots:
    lines.append(f"| {t:02d}-{t+s['seconds']:02d}s | {('Photo No. '+s['photo'][1:]) if 'photo' in s else s['title']} | {s['narration']} |")
    t+=s['seconds']
lines+=['','## Sources','','- NPR (2021): https://www.npr.org/sections/pictureshow/2021/03/10/973020150/10-years-later-the-rescued-snapshots-damaged-in-japans-tsunami','- Kyodo News, survey of 37 municipalities (March 2026): https://www.bernama.com/tv/news.php?id=2532759','- AP (2025): https://www.hawaiinewsnow.com/2025/02/13/how-photos-lost-american-disasters-find-their-way-home-with-little-help-people-who-care/','','## Photograph credits','']
for id in dict.fromkeys(s['photo'] for s in shots if 'photo' in s):
    c=photos[id]['credit']
    lines.append(f"- No. {id[1:]}: [{c['title']}]({c['url']}) by {c['author']}. {c['license']}. Cropped and slowly zoomed for this video.")
lines+=['','The original files remain unchanged in web/public/photos/full/. No AI-generated imagery or music is used.']
(OUT/'README.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print('Produced video/retrace-intro.mp4 (45 seconds)',flush=True)
