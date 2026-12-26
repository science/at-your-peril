import html,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from story import CARDS,ACTS,FACES,AFTER
OUT=Path(__file__).parent.parent/"m3/docs/design"; (OUT/"mission-3").mkdir(parents=True,exist_ok=True)
import re
def e(t):
    t=re.sub(r'(^|[\s(])"',lambda m:m[1]+chr(0x201c),t).replace('"',chr(0x201d))
    t=re.sub("(^|[\\s("+chr(0x201c)+"])'",lambda m:m[1]+chr(0x2018),t).replace("'",chr(0x2019))
    return html.escape(t,quote=False)
ROAD={"a":"Falmouth and London","b":"The admiral","c":"After the fleet"}
items=[i for a in ACTS for i in a[2]]
ids=[i["id"] for i in items]; assert len(set(ids))==len(ids)
used=[c for i in items if i["k"]=="s" for c,_ in i["moments"]]
mentioned=set(used)|{c for v in AFTER.values() for c,_ in v}|{c for c in CARDS if any(c in i.get("variants","") for i in items)}
assert set(used)<=set(CARDS),set(used)-set(CARDS)
print("cards",len(CARDS),"not placed",set(CARDS)-mentioned)
num={i["id"]:n+1 for n,i in enumerate(items)}

def card(c,extra=""):
    t,who,seen=CARDS[c]
    return f'<figure id="{c}"><div class="pic"><b>{e(t)}</b><p>{e(seen)}</p>{f"<i>{e(who)}</i>" if who else ""}</div><figcaption>{c}{extra}</figcaption></figure>'
def scene(i):
    m="".join(f'<div class="moment">{card(c)}<div class="words">{"".join(f"<p>{e(l)}</p>" for l in ls)}</div></div>' for c,ls in i["moments"])
    v=""
    for c in CARDS:
        if c in i["variants"] and c not in used: v+=f'<div class="moment">{card(c)}<div class="words note"><p>Shown only if the gold was lost and nobody ever landed.</p></div></div>'
    ch=""
    if i["choices"]:
        ch=f'<div class="ask"><p class="q">{e(i["q"])}</p><ol>'+"".join(f'<li><b>{e(w)}</b><span>{e(r)}</span></li>' for w,r in i["choices"])+'</ol></div>'
    return f'<p class="job">{e(i["job"])}</p>{m}{ch}<p class="var"><b>When it differs.</b> {e(i["variants"])}</p>{v}'
def beat(i):
    return (f'<div class="beat"><div class="see"><b>What he sees</b><p>{e(i["seen"])}</p><b>What he hears</b>'+"".join(f"<p class=said>{e(w)}</p>" for w in i["words"])+
      f'</div><div class="does"><b>What he does with his hands</b><ul>'+"".join(f"<li>{e(d)}</li>" for d in i["do"])+f'</ul><p><b>What hangs on it.</b> {e(i["stake"])}</p><p><b>To build.</b> {e(i["size"][0].upper()+i["size"][1:])}.</p></div></div>')
def after(i):
    a=AFTER.get(i["id"]); 
    return '<div class="after">'+"".join(card(c,f"<br><span>{e(w)}</span>") for c,w in a)+"</div>" if a else ""
def block(i):
    r=f'<em class="road r{i["road"]}">{ROAD[i["road"]]}</em>' if "road" in i else ""
    return f'<section class="{i["k"]}" id="{i["id"]}"><header><span class="n">{num[i["id"]]}</span><div><h3>{e(i["t"])}</h3><p>{e(i.get("place") or i["when"])}</p></div><span class="tag">{"scene" if i["k"]=="s" else "played"}, about {i["mins"]} min {r}</span></header>{scene(i) if i["k"]=="s" else beat(i)}{after(i)}</section>'
def chip(i): return f'<a class="chip {i["k"]}" href="#{i["id"]}"><b>{num[i["id"]]}. {e(i["t"])}</b><small>{i["mins"]} min {"scene" if i["k"]=="s" else "played"}</small></a>'
mapp=""
for t,when,its in ACTS:
    if t=="One of three roads":
        row="".join(f'<div class="lane r{r}"><h4>{ROAD[r]}</h4>'+"".join(chip(i) for i in its if i["road"]==r)+"</div>" for r in "abc")
        row=f'<div class="lanes">{row}</div>'
    elif t.startswith("The night"):
        by={i["id"]:i for i in its}
        row='<div class="row">'+"".join(chip(by[k]) for k in ["plan-of-the-night","among-them","false-lights","guns-from-the-rock"])+'</div><div class="lanes two"><div class="lane"><h4>If he goes to her</h4>'+chip(by["down-the-tide"])+chip(by["gunroom-floor"])+'</div><div class="lane"><h4>If he stands on</h4>'+chip(by["through-the-raz"])+chip(by["three-slates"])+'</div></div>'
    else: row='<div class="row">'+"".join(map(chip,its))+'</div>'
    mapp+=f'<div class="act"><div class="when"><b>{e(t)}</b><small>{e(when)}</small></div><div>{row}</div></div>'
def total(skip):
    s=p=0
    for i in items:
        if i["id"] in skip or i.get("road") in skip: continue
        if i["k"]=="s": s+=i["mins"]
        else: p+=i["mins"]
    return s,p
for n,sk in [("rescue+a",("through-the-raz","three-slates","b","c")),("rescue+b",("through-the-raz","three-slates","a","c")),("rescue+c",("through-the-raz","three-slates","a","b")),("on+a",("down-the-tide","gunroom-floor","b","c")),("on+c",("down-the-tide","gunroom-floor","a","b"))]: print(n,total(sk),sum(total(sk)))
CSS="""
:root{--ink:#1d2427;--dim:#58656a;--line:#c3cbcc;--paper:#f4f6f5;--card:#fff;--sea:#1f4e5f;--lamp:#a85a12;--a:#3c6e47;--b:#5b5a8c;--c:#a13d2d}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.55 Georgia,"DejaVu Serif",serif}
main{max-width:1180px;margin:0 auto;padding:36px 28px 80px}h1{font-size:38px;line-height:1.15;margin:0 0 8px}h2{font-size:27px;margin:56px 0 4px}h3{font-size:22px;margin:0}h4{margin:0 0 6px;font-size:15px}
.lead{max-width:68ch}.sub{color:var(--dim);margin:0 0 14px}
.act{display:grid;grid-template-columns:150px 1fr;gap:18px;padding:14px 0;border-top:1px solid var(--line)}.when small{display:block;color:var(--dim)}
.row{display:flex;flex-wrap:wrap;gap:8px}.chip{flex:1 1 150px;max-width:230px;padding:8px 11px;text-decoration:none;color:var(--ink);background:var(--card);border:1px solid var(--line);line-height:1.3;font-size:15px}.chip small{display:block;color:var(--dim);margin-top:2px}
.chip.p{background:var(--sea);border-color:var(--sea);color:#fff}.chip.p small{color:#cfe0e5}.chip:hover,.chip:focus-visible{outline:3px solid var(--lamp)}
.lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.lanes.two{grid-template-columns:repeat(2,1fr);margin-top:10px}.lane{border-top:4px solid var(--dim);padding-top:7px;display:flex;flex-direction:column;gap:7px}.lane .chip{max-width:none;flex:none}
.lane.ra{border-color:var(--a)}.lane.rb{border-color:var(--b)}.lane.rc{border-color:var(--c)}
section{background:var(--card);border:1px solid var(--line);margin:20px 0;padding:20px 22px;scroll-margin-top:12px}section.p{border-left:8px solid var(--sea)}
header{display:flex;gap:14px;align-items:flex-start;margin-bottom:12px}header>div{flex:1}header p{margin:2px 0 0;color:var(--dim);font-size:15.5px}.n{font-size:24px;line-height:1.2;color:var(--dim);min-width:30px}.tag{font-size:14px;color:var(--dim);text-align:right;white-space:nowrap}
.road{display:block;font-style:normal;color:#fff;padding:2px 8px;margin-top:4px}.road.ra{background:var(--a)}.road.rb{background:var(--b)}.road.rc{background:var(--c)}
.job{font-style:italic;margin:0 0 14px;max-width:75ch}.moment{display:grid;grid-template-columns:440px 1fr;gap:24px;margin:0 0 20px}
figure{margin:0}.pic{aspect-ratio:16/9;background:#2a2723;color:#e6dcc6;padding:16px 18px;border:7px solid #46403a;display:flex;flex-direction:column;overflow:hidden}.pic b{font-size:17px;color:#f0b765;line-height:1.25}.pic p{margin:7px 0 0;font-size:14.5px;line-height:1.4}.pic i{margin-top:auto;font-size:13.5px;color:#bdb19b}
figcaption{font:12.5px/1.4 "DejaVu Sans Mono",monospace;color:var(--dim);margin-top:4px}.words p{margin:0 0 10px;max-width:62ch}.note{color:var(--dim);font-style:italic}
.after{display:flex;flex-wrap:wrap;gap:20px;margin-top:14px}.after figure{width:440px;max-width:100%}.after span{font:italic 15px/1.4 Georgia,"DejaVu Serif",serif}
.ask{border-top:2px solid var(--lamp);padding-top:12px;margin-top:4px}.q{font-size:19px;margin:0 0 10px}.ask ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.ask li{border:1px solid var(--lamp);padding:11px 13px;font-size:15.5px;line-height:1.45}.ask li b{display:block;color:#81430a;margin-bottom:6px}
.var{font-size:15.5px;color:var(--dim);max-width:88ch;margin:16px 0}.beat{display:grid;grid-template-columns:1fr 1.25fr;gap:28px}.beat p{margin:4px 0 12px}.said{font-style:italic}.does ul{margin:4px 0 12px;padding-left:20px}.does li{margin-bottom:5px}
.faces{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}.faces div{background:var(--card);border:1px solid var(--line);padding:12px 15px;font-size:15.5px;line-height:1.45}.faces b{display:block}
@media(max-width:860px){.moment,.beat,.act,.lanes,.lanes.two{grid-template-columns:1fr}.tag{white-space:normal}header{flex-wrap:wrap}main{padding:20px 14px 60px}}
@media print{body{background:#fff;font-size:11pt}section{break-inside:auto}.moment,.ask li,.beat,.act{break-inside:avoid}.pic,.chip.p{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
"""
story="".join(f'<h2>{e(t)}</h2><p class="sub">{e(w)}</p>'+"".join(map(block,its)) for t,w,its in ACTS)
faces="".join(f"<div><b>{e(n)}</b>{e(w)}</div>" for n,w in FACES)
nc=len(CARDS); 
(OUT/"mission-3/storyboard.html").write_text(f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mission 3: the storyboard</title><style>{CSS}</style></head><body><main>
<h1>Mission 3: the night the French came out</h1>
<p class="lead">A sketch for the interview, December 1796. Dark blue is sailed or fought by the player; white is a scene. Every picture is a stub that says what will be there. The words beside it are the words on the screen. A game takes one road of the three, and one side of the rock, so nobody sees all of this in one sitting.</p>
<h2>The shape of it</h2>{mapp}{story}<h2>The faces</h2><p class="sub">New ones, and old ones that nobody has drawn yet. Those already made are not listed.</p><div class="faces">{faces}</div></main></body></html>""")

# the document's scenes section
L=[]
for t,w,its in ACTS:
    L+=[f"### {t} ({w})",""]
    for i in its:
        r=f" Road: {ROAD[i['road']]}." if "road" in i else ""
        if i["k"]=="p": L+=[f"**{num[i['id']]}. {i['t']}** (`{i['id']}`), played, about {i['mins']} minutes, {i['when']}.{r} See the fun budget.",""]+[x for c,w in AFTER.get(i["id"],[]) for x in (f"- **Card `{c}`, {CARDS[c][0]}.** {CARDS[c][2]} {w}","")]; continue
        L+=[f"#### {num[i['id']]}. {i['t']} (`{i['id']}`)","",f"{i['place']}. About {i['mins']} minutes.{r} {i['job']}",""]
        for c,ls in i["moments"]:
            ct,who,seen=CARDS[c]; L+=[f"- **Card `{c}`, {ct}.** {seen}{' (Who: '+who+'.)' if who else ''}",""]
            for l in ls: L+=[f"  > {l}","  >"]
            L[-1]=""
        for c in CARDS:
            if c in i["variants"] and c not in used: L+=[f"- **Card `{c}`, {CARDS[c][0]}** (only in the variant below). {CARDS[c][2]}",""]
        if i["choices"]:
            L+=[f"{i['q']}",""]+[f"{n}. **{a}** {b}" for n,(a,b) in enumerate(i["choices"],1)]+[""]
        L+=[x for c,w in AFTER.get(i["id"],[]) for x in (f"- **Card `{c}`, {CARDS[c][0]}.** {CARDS[c][2]} {w}","")]
        L+=[f"*When it differs.* {i['variants']}",""]
(Path(__file__).parent/"scenes.md").write_text("\n".join(L))
(Path(__file__).parent/"faces.md").write_text("\n".join(f"- **{n}.** {w}" for n,w in FACES)+"\n")
B=[]
print("faces",len(FACES),"scenes",sum(i["k"]=="s" for i in items),"beats",sum(i["k"]=="p" for i in items))
