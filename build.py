#!/usr/bin/env python3
# 將 template.html 的圖片佔位符換成實際的圖片畫廊
import json, re, sys, html, os

# 2026-12 更新：BASE 改為 build.py 所在資料夾，整個資料夾搬到哪裡都能直接執行
BASE = os.path.dirname(os.path.abspath(__file__)) + os.sep
man = json.load(open(BASE + 'manifest.json', encoding='utf-8'))
# manifest 中標記 "skip": true 的圖（例如已改用重繪圖表取代、或檔案遺失）不放進網頁
IMGDIR = BASE + 'images' + os.sep
_have = set(f for f in os.listdir(IMGDIR) if f.endswith('.jpg')) if os.path.isdir(IMGDIR) else None
man = [m for m in man if not m.get('skip') and (_have is None or m['file'] in _have)]
by_page = {}
for m in man:
    by_page.setdefault(m['page'], []).append(m)

def good_lines(lines):
    out = []
    for l in lines:
        l = l.strip()
        if not l: continue
        if len(l) <= 1: continue
        if re.fullmatch(r'[\d\s\-–—.,%()]+', l): continue
        if l.startswith('http'): continue
        out.append(l)
    return out

def cap_text(page, fallback):
    lines = good_lines(by_page.get(page, [{}])[0].get('lines', []) if page in by_page else [])
    if not lines:
        return fallback
    title = max(lines, key=len)
    others = [l for l in lines if l != title and len(l) <= 14 and l not in title]
    s = title
    if others:
        s += '｜圖中另見：' + '、'.join(dict.fromkeys(others))[:60]
    return s

def thumb(m):
    # 網頁上先顯示縮圖（images/thumb/），點開燈箱才載入原尺寸；沒有縮圖時直接用原圖
    if _have is None or os.path.exists(IMGDIR + 'thumb' + os.sep + m['file']):
        return 'images/thumb/' + m['file']
    return 'images/' + m['file']

def esc(t):
    return html.escape(t, quote=True)

def figures(pages, fallback, cls=''):
    out = []
    for p in pages:
        ms = by_page.get(p, [])
        n = len(ms)
        for i, m in enumerate(ms):
            cap = cap_text(p, fallback)
            if n > 1:
                sfx = '（%d/%d）' % (i + 1, n)
                cap = cap.replace('｜', sfx + '｜', 1) if '｜' in cap else cap + sfx
            out.append(
                f'<figure class="shot{(" " + cls) if cls else ""}">'
                f'<img loading="lazy" decoding="async" src="{thumb(m)}" data-full="images/{m["file"]}" width="{m["w"]}" height="{m["h"]}" alt="{esc(cap)}" data-page="{p}">'
                f'<figcaption data-page="p.{p}">{esc(cap)}</figcaption></figure>'
            )
    return out

def grid(pages, fallback, per_chunk=0):
    figs = figures(pages, fallback)
    if per_chunk and len(figs) > per_chunk:
        chunks = [figs[i:i+per_chunk] for i in range(0, len(figs), per_chunk)]
        return '\n'.join('<div class="gallery g-photo">' + ''.join(c) + '</div>' for c in chunks)
    return '<div class="gallery g-photo">' + ''.join(figs) + '</div>'

def topics(a, b):
    out = []
    for p in range(a, b + 1):
        ms = by_page.get(p)
        if not ms: continue
        lines = good_lines(ms[0]['lines'])
        title = max(lines, key=len) if lines else f'研究主題（簡報 p.{p}）'
        sub = [l for l in lines if l != title and len(l) <= 20]
        head = f'<h3 class="topic-title"><span class="pg">p.{p}</span>{esc(title)}</h3>'
        if sub:
            head += '<p class="topic-sub">' + esc('、'.join(dict.fromkeys(sub))) + '</p>'
        note = topic_notes.get(str(p))
        if note:
            head += '<p class="topic-note">' + esc(note) + '</p>'
        imgs = ''.join(
            f'<img loading="lazy" decoding="async" src="{thumb(m)}" data-full="images/{m["file"]}" width="{m["w"]}" height="{m["h"]}" alt="{esc(title)}">'
            for m in ms
        )
        out.append(f'<div class="topic">{head}<div class="shots">{imgs}</div></div>')
    return '\n'.join(out)

pages_all = {p['page']: p['lines'] for p in json.load(open(BASE + 'pagelist.json', encoding='utf-8'))}
topic_notes = json.load(open(BASE + 'topics.json', encoding='utf-8'))

def page_index():
    rows = []
    for p in range(1, 253):
        lines = good_lines(pages_all.get(p, []))
        if lines:
            first = lines[0].lstrip('➢⚫▪●◆ ').strip()
            title = first if len(first) >= 4 else max(lines, key=len)
        else:
            title = '（照片頁）'
        if len(title) > 34:
            title = title[:34] + '…'
        rows.append(f'<span class="pi"><b>p.{p}</b> {esc(title)}</span>')
    return '<div class="pidx">' + ''.join(rows) + '</div>'

tpl = open(BASE + 'template.html', encoding='utf-8').read()

def repl_g(m):
    a = int(m.group(1)); b = int(m.group(2)) if m.group(2) else a; fb = m.group(3)
    pages = [p for p in range(a, b + 1) if p in by_page]
    return grid(pages, fb)

def repl_t(m):
    return topics(int(m.group(1)), int(m.group(2)))

out = re.sub(r'<!--G:(\d+)(?:-(\d+))?:([^>]*)-->', repl_g, tpl)
out = re.sub(r'<!--T:(\d+)-(\d+)-->', repl_t, out)
out = out.replace('<!--PAGEINDEX-->', page_index())
out = out.replace('{{PHOTOS}}', str(len(man)))
open(BASE + 'index.html', 'w', encoding='utf-8').write(out)

imgs = len(re.findall(r'<img ', out))
print('wrote index.html: %d chars, %d images' % (len(out), imgs))
left = re.findall(r'<!--[GT]:[^>]*-->', out)
if left:
    print('UNRESOLVED:', left[:5])
