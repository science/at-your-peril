"""The contact sheets of the night: a page to be judged in a browser (Good, or Again with a word; one button copies the answers, and night.py reads them: go --paste), and one picture of them all for an agent's eye."""
import html, json, os, subprocess

STYLE = """body{background:#15130f;color:#e6dcc6;font:19px/1.5 Georgia,serif;margin:0 auto;max-width:1500px;padding:20px 24px 120px}h1{font-size:30px;font-weight:normal;margin:0}
section{margin:34px 0 0}h3{font-size:22px;font-weight:normal;margin:0}p{margin:2px 0 8px;max-width:1100px}small{color:#a89c84;font-size:15px}img{width:100%;max-height:84vh;object-fit:contain;display:block;background:#0c0b09}.three img{width:33%;display:inline-block}
.row{display:flex;gap:10px;margin-top:8px}button{font:inherit;background:#2a251c;color:#e6dcc6;border:1px solid #5d5139;padding:6px 22px;cursor:pointer;border-radius:4px}button:focus-visible,textarea:focus-visible{outline:2px solid #e8b56c}
section.good .g{background:#3f5a34;border-color:#7da065}section.again .a{background:#6d3d28;border-color:#c07a55}textarea{flex:1;font:inherit;background:#1d1a14;color:#e6dcc6;border:1px solid #4a4132;border-radius:4px;padding:6px 10px;height:26px}
#bar{position:fixed;left:0;right:0;bottom:0;background:#221e16;border-top:1px solid #5d5139;padding:10px 24px;display:flex;gap:16px;align-items:center}"""
SCRIPT = """const S=JSON.parse(localStorage.getItem(K)||"{}"),all=[...document.querySelectorAll("section")],$=i=>document.getElementById(i);
const show=()=>{for(const s of all){const v=S[s.dataset.f]||{};s.className=v.v||"";const t=s.querySelector("textarea");if(document.activeElement!==t)t.value=v.t||""}$("n").textContent=all.filter(s=>(S[s.dataset.f]||{}).v).length+" of "+all.length+" judged";localStorage.setItem(K,JSON.stringify(S))};
for(const s of all){const f=s.dataset.f,put=x=>{S[f]={...S[f],...x};show()};s.querySelector(".g").onclick=()=>put({v:"good"});s.querySelector(".a").onclick=()=>{put({v:"again"});s.querySelector("textarea").focus()};s.querySelector("textarea").oninput=e=>put({t:e.target.value})}
$("rest").onclick=()=>{for(const s of all){const f=s.dataset.f;if(!(S[f]||{}).v)S[f]={...S[f],v:"good"}}show()};
$("copy").onclick=async()=>{const L=all.map(s=>[s.dataset.f,S[s.dataset.f]||{}]),of=w=>L.filter(x=>x[1].v===w).map(([f,x])=>"- "+f+((x.t||"").trim()?": "+x.t.trim().replace(/\\s+/g," "):""));
 const text=T+"\\nGOOD:\\n"+of("good").join("\\n")+"\\nAGAIN:\\n"+of("again").join("\\n");let ok=false;try{await navigator.clipboard.writeText(text);ok=true}catch{const t=document.createElement("textarea");t.value=text;document.body.append(t);t.select();ok=document.execCommand("copy");t.remove()}$("said").textContent=ok?"Copied. Paste it to Claude.":"Could not copy."};show();"""


def small(pictures, out, width=1600):
    """The pictures of one item made light, side by side in one file if there are several."""
    if not os.path.exists(out):
        os.makedirs(os.path.dirname(out), exist_ok=True); n = len(pictures)
        subprocess.run(["convert", *pictures, "-resize", f"{width // n}x", "+append", "-quality", "90", out], check=True)
    return out


def sheet(folder, stop, number, items, title, ask, beside=()):
    """items: (name, attempt, pictures, words, what it is called). `beside`: approved portraits, for a new face to be compared with. Writes look-<stop>-<number>.html and .jpg and gives their names."""
    e = html.escape; stem = f"look-{stop}-{number}"; shown = []
    for name, attempt, pictures, words, called in items:
        many = pictures if stop in ("faces",) or name.startswith("face-") and stop == "stills" else pictures[:1]
        f = small(many, f"{folder}/img/{stop}-{name}-{attempt}.jpg"); before = small(pictures[1:], f"{folder}/img/{stop}-{name}-{attempt}-from.jpg") if stop == "paintings" else None
        shown.append((name, attempt, os.path.relpath(f, folder), words, called, before and os.path.relpath(before, folder)))
    kin = beside and small(list(beside), f"{folder}/img/{stop}-beside-{len(beside)}.jpg", 1800)
    body = [f'<section data-f="{e(n)}"><h3>{e(c)}</h3><p>{e(w)}</p><a href="{e(i)}" target="_blank"><img src="{e(i)}" loading="lazy" alt="{e(c)}"></a><div class="row"><button class="g">Good</button><button class="a">Again</button><textarea placeholder="What to change, if anything" aria-label="What to change in {e(c)}"></textarea></div><small>{e(n)}, {["", "first", "second", "third", "fourth", "fifth"][min(a, 5)]} try' + (f' (<a href="{e(b)}" target="_blank" style="color:inherit">the photograph</a>)' if b else '') + '</small></section>' for n, a, i, w, c, b in shown]
    page = f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{e(title)}</title><style>{STYLE}</style><h1>{e(title)}: {len(shown)}</h1><p>{e(ask)} Press Good or Again under each, with a word if you like. At the end press Copy, and paste the answers to Claude.</p>' + (f'<p>Those who are made already, to compare:</p><img src="{e(os.path.relpath(kin, folder))}" alt="the approved portraits">' if kin else "") + "".join(body) + f'<div id="bar"><span id="n"></span><button id="rest">Mark all the others good</button><button id="copy">Copy my answers</button><span id="said"></span></div><script>const K={json.dumps(os.path.basename(folder) + "-" + stem)},T={json.dumps(title)};{SCRIPT}</script></html>'
    open(f"{folder}/{stem}.html", "w").write(page)
    cells = [x for n, a, i, *_ in shown for x in ("-label", f"{n} ({a})", f"{folder}/{i}")] + (["-label", "those who are made already", kin] if kin else [])
    subprocess.run(["montage", "-background", "#15130f", "-fill", "#e6dcc6", "-pointsize", "22", *cells, "-tile", "1x" if stop == "faces" else "2x" if len(shown) <= 6 else "3x", "-geometry", "900x+6+6" if len(shown) <= 6 else "640x+6+6", f"{folder}/{stem}.jpg"], check=True)
    json.dump([[n, a] for n, a, *_ in shown], open(f"{folder}/{stem}.json", "w"))
    return f"{folder}/{stem}"


def answers(text):
    """What the page's Copy button gave: {"good": {name: note}, "again": {name: why}}."""
    got, now = {"good": {}, "again": {}}, None
    for l in text.splitlines():
        l = l.strip()
        if l in ("GOOD:", "AGAIN:"): now = l[:-1].lower()
        elif now and l.startswith("- "): n, _, t = l[2:].partition(":"); got[now][n.strip()] = t.strip()
    return got
