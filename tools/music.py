#!/usr/bin/env python3
"""Makes web/music/*.mp3 from free recordings: fetches them into music/source/ (not kept in the repository), evens out loud and soft a little, because a phone in a street has no room for
a pianissimo, brings all to the same loudness, and takes silence off the ends and the rumble of the room from under the lowest notes.   tools/music.py [name ...]      Needs ffmpeg. Who plays what under which licence: web/music/programme.js."""
import re, subprocess, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; SRC, OUT = ROOT / 'music/source', ROOT / 'web/music'
WIKI, ARCHIVE = 'https://upload.wikimedia.org/wikipedia/commons/', 'https://archive.org/download/'
# name: address, and what else is to be done to it. The Pavane: off a record, without the hum of the mains. The kantele: the first tune only, and less of the hard edge of its steel strings.
PIECES = {
    'gallery': (WIKI + 'a/aa/Satie_Gymnop%C3%A8die_n.1_DariaBaiocchi.wav',),
    'field': (WIKI + '9/91/Satie_-_Gnossienne_1.ogg',),
    'garden': (WIKI + '1/10/Gnossienne_3_%28Satie%29.ogg',),
    'church': (WIKI + 'c/c8/Gnossienne_2_%28Satie%29.ogg',),
    'stacks': (WIKI + 'b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg',),
    'harbour': (WIKI + '0/0f/Claude_Debussy_-_Premi%C3%A8re_Arabesque_-_Patrizia_Prati.ogg',),
    'jatte': (WIKI + 'd/db/Satie_Gymnopedie_No_3_performed_by_Michael_Laucke.flac',),
    'victoire': (WIKI + 'd/d6/Maurice_Ravel_-_Th%C3%A9r%C3%A8se_Dussaut_-_Pavane_pour_une_infante_d%C3%A9funte.ogg', 'equalizer=f=60:width_type=q:w=14:g=-20'),
    'train': (ARCHIVE + 'musopen-chopin/Nocturne%20Op.%2055%20no.%201%20in%20F%20minor.m4a',),
    'rocket': (ARCHIVE + 'musopen-chopin/Nocturne%20B.%2049%20in%20C%20sharp%20minor%20%27Lento%20con%20gran%20espressione%27%20%281%29.m4a',),
    'shower': (ARCHIVE + 'musopen-chopin/Prelude%20Op.%2028%20no.%2015.mp3',),
    'ejiri': (WIKI + '0/07/Gnossienne_5_%28Satie%29.ogg',),
    'birches': (ARCHIVE + 'MusopenCollectionAsFlac/Schubert_SonataInAMajorD.664/FranzSchubert-SonataInAMajorD.664-02-Andante.flac',),
    'keitele': (WIKI + '3/3e/DIY_kantele_sample_raw.ogg', 'atrim=0:48.5,afade=out:st=45.5:d=3,treble=g=-6:f=3500'),
    'jungle': (WIKI + 'e/e9/Gnossienne_4_%28Satie%29.ogg',),
    'winter': (WIKI + 'f/fe/Grieg%2C_Folkevise_Op_12_No_5.ogg',),
    'murnau': (WIKI + '7/70/Scriabin.11.04.sarefo.ogg',),
    'sun': (ARCHIVE + 'MusopenCollectionAsFlac/Greig_PeerGynt/EdvardGrieg-PeerGyntSuiteNo.1Op.46-01-Morning.flac',),
}
LOUD = -17      # LUFS, a little above the weather


def fetch(name, url):
    f = SRC / (name + Path(url).suffix)
    if not f.exists():
        SRC.mkdir(parents=True, exist_ok=True); part = f.with_suffix('.part')
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'vanishing-day-music/1.0 (build script)'})) as r: part.write_bytes(r.read())
        part.rename(f); time.sleep(5)
    return f


def loudness(f, chain):
    t = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-map', '0:a:0', '-af', chain + 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+)', t)[-1])


for name in sys.argv[1:] or PIECES:
    url, *more = PIECES[name]; f = fetch(name, url)
    trim = 'silenceremove=start_periods=1:start_threshold=-52dB:start_silence=0.25:detection=rms'; chain = 'aresample=44100,highpass=f=38,highpass=f=38,' + ''.join(m + ',' for m in more) + f'{trim},areverse,{trim},afade=in:d=1.2,areverse,'
    chain += f'volume={-20 - loudness(f, chain):.2f}dB,acompressor=threshold=-32dB:ratio=1.7:attack=50:release=900:knee=6,'
    chain += f'volume={LOUD - loudness(f, chain):.2f}dB,alimiter=limit=.8:level=0:attack=4:release=120'
    mp3 = OUT / (name + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-map', '0:a:0', '-map_metadata', '-1', '-af', chain, '-c:a', 'libmp3lame', '-q:a', '6', mp3], check=True)
    print(f'{name:9} {mp3.stat().st_size / 1e6:.1f} MB  {loudness(mp3, ""):.1f} LUFS', flush=True)
