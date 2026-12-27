"""Local monochrome geometry concept review and export. No network or browser."""
import argparse, base64, copy, hashlib, json, re, subprocess, sys
from pathlib import Path
from xml.etree import ElementTree as ET

NS='http://www.w3.org/2000/svg'
ET.register_namespace('',NS)
TAGS='svg title desc g path rect circle ellipse polygon polyline line'.split()
ATTRS='viewBox width height x y cx cy r rx ry x1 y1 x2 y2 points d fill fill-rule stroke stroke-width stroke-linejoin stroke-linecap transform'.split()

def check(path):
    raw=path.read_bytes()
    if len(raw)>131072 or re.search(r'<!|<\?',raw.decode('utf8')):
        raise ValueError('Use plain SVG geometry under 128 KiB without declarations')
    root=ET.fromstring(raw)
    if root.tag!='{'+NS+'}svg' or not root.findtext('{'+NS+'}title','').strip():
        raise ValueError('Require SVG namespace and title')
    box=root.get('viewBox','').split()
    if len(box)!=4 or not 0<float(box[2])==float(box[3])<=10000:
        raise ValueError('Expected a square viewBox')
    colors=set()
    for el in root.iter():
        if el.tag not in ['{'+NS+'}'+tag for tag in TAGS]: raise ValueError('Unsupported element')
        for k,v in el.attrib.items():
            if k not in ATTRS or not re.fullmatch(r'[a-zA-Z0-9.,# +()/-]+',v) or 'url' in v.lower(): raise ValueError('Unsupported attribute: '+k)
            if k in ('stroke','fill') and v!='none':
                if not re.fullmatch('#[a-fA-F0-9]{6}',v): raise ValueError('Use six-digit hex or none')
                colors.add(v.lower())
    if len(colors)>1: raise ValueError('Use one ink and transparent knockouts')
    return raw,root

def compare(args):
    files={}; reports=[]; tiles=[]; hashes={}
    for code,path in zip('ABC',args.files):
        raw,_=check(path)
        digest=hashlib.sha256(raw).hexdigest()
        if digest in hashes.values(): raise ValueError('Duplicate concept')
        hashes[code]=digest
        proc=subprocess.run([sys.executable,'-B',str(Path(__file__).with_name('svg_audit.py')),'--json',str(path.resolve())],capture_output=True,timeout=8,check=True)
        result=json.loads(proc.stdout)[0];result['file']=code+'.svg';reports.append(result)
        files[code+'.svg']=raw
        src='data:image/svg+xml;base64,'+base64.b64encode(raw).decode()
        tiles.append('<section><h2>'+code+'</h2>'+''.join(f'<img alt="{code}" width="{w}" src="{src}">' for w in (240,64,32,16))+'</section>')
    files['concepts.html']=('<!doctype html><meta charset="utf-8"><title>Brand review</title><style>body{font:16px system-ui;display:flex;flex-wrap:wrap;gap:3rem}img{display:block;margin:1rem}</style>'+''.join(tiles)).encode()
    files['audit.json']=json.dumps(reports,indent=2).encode()
    files['hashes.json']=json.dumps(hashes).encode()
    return files

def export(args):
    raw,root=check(args.review/(args.choice+'.svg'))
    if hashlib.sha256(raw).hexdigest()!=json.loads((args.review/'hashes.json').read_text())[args.choice]:
        raise ValueError('Concept changed; review again')
    files={'master.svg':raw}
    for name,color in [('black','#000000'),('white','#ffffff'),('brand',args.color)]:
        if not re.fullmatch('#[a-fA-F0-9]{6}',color): raise ValueError('Use #RRGGBB')
        mark=copy.deepcopy(root)
        if 'fill' not in mark.attrib: mark.set('fill',color)
        for el in mark.iter():
            for key in ('fill','stroke'):
                if el.get(key,'none')!='none':el.set(key,color)
        files[name+'.svg']=ET.tostring(mark,encoding='utf-8')
        if name=='brand':
            for icon,w in [('favicon',32),('app-icon',512)]:
                mark.set('width',str(w));mark.set('height',str(w));files[icon+'.svg']=ET.tostring(mark,encoding='utf-8')
    return files

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(required=True)
    comp=sub.add_parser('compare');comp.add_argument('files',type=Path,nargs=3);comp.set_defaults(action=compare)
    exp=sub.add_parser('export');exp.set_defaults(action=export);exp.add_argument('review',type=Path);exp.add_argument('choice',choices=list('ABC'))
    exp.add_argument('--approved',action='store_true',required=True);exp.add_argument('--color',default='#000000')
    for p in (comp,exp): p.add_argument('out',type=Path)
    args=parser.parse_args()
    try:
        outputs=args.action(args);args.out.mkdir(parents=True,exist_ok=False)
        for name,data in outputs.items():
            with (args.out/name).open('xb') as dest: dest.write(data)
    except (ValueError,KeyError,OSError,ET.ParseError,subprocess.SubprocessError) as err:parser.error(str(err))
