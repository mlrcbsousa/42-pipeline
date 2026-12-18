"""Convert MkDocs Material markdown to Fumadocs MDX (in place: x.md -> x.mdx).
Handles: front matter title, === tabs, !!! admonitions, ++key++, attr lists,
[text](href){ .md-button } -> <ButtonLink>. Usage: mkdocs2mdx.py docs/*.md"""
import re, sys, pathlib

def dedent4(lines):
    return [l[4:] if l.startswith("    ") else l.lstrip() if not l.strip() else l for l in lines]

def blocks(lines, start_re, render):
    out, i = [], 0
    while i < len(lines):
        m = start_re.match(lines[i])
        if not m:
            out.append(lines[i]); i += 1; continue
        group = []
        while i < len(lines) and (m := start_re.match(lines[i])):
            i += 1
            body = []
            while i < len(lines) and (lines[i].startswith("    ") or not lines[i].strip()):
                if not lines[i].strip() and i + 1 < len(lines) and not lines[i + 1].startswith("    ") and not start_re.match(lines[i + 1]):
                    break
                body.append(lines[i]); i += 1
            while body and not body[-1].strip(): body.pop()
            group.append((m, dedent4(body)))
            while i < len(lines) and not lines[i].strip() and i + 1 < len(lines) and start_re.match(lines[i + 1]): i += 1
        out += render(group)
    return out

def tabs(group):
    names = [m.group(1) for m, _ in group]
    out = ["<Tabs items={[" + ", ".join(f'"{n}"' for n in names) + "]}>"]
    for (m, body) in group:
        out += [f'<Tab value="{m.group(1)}">', ""] + body + ["", "</Tab>"]
    return out + ["</Tabs>"]

def admon(group):
    out = []
    kinds = {"tip": "info", "note": "info", "info": "info", "warning": "warn", "danger": "error", "success": "success"}
    for m, body in group:
        t = m.group(2)
        out += [f'<Callout type="{kinds.get(m.group(1), "info")}"' + (f' title="{t}"' if t else "") + ">", ""] + body + ["", "</Callout>"]
    return out

def convert(text, path):
    text = re.sub(r"\A---\n.*?\n---\n", "", text, flags=re.S)
    title = re.search(r"^# (.+)$", text, flags=re.M)
    t = title.group(1).strip() if title else path.stem.title()
    if title: text = text.replace(title.group(0) + "\n", "", 1)
    lines = text.split("\n")
    lines = blocks(lines, re.compile(r'^=== "(.+)"\s*$'), tabs)
    lines = blocks(lines, re.compile(r'^!!! (\w+)(?: "(.*)")?\s*$'), admon)
    text = "\n".join(lines)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)\{ *\.md-button[^}]*\}", lambda m: f'<ButtonLink href="{m.group(2)}"' + (' primary' if 'primary' in m.group(0) else '') + f'>{m.group(1)}</ButtonLink>', text)
    text = re.sub(r"\{ *(width|height|\.|#)[^}]*\}", "", text)
    text = re.sub(r"\+\+([a-z0-9-]+)\+\+", lambda m: f"<kbd>{m.group(1).replace('arrow-left','←').replace('arrow-right','→').replace('arrow-up','↑').replace('arrow-down','↓').upper() if len(m.group(1))==1 else m.group(1).replace('arrow-left','←').replace('arrow-right','→').replace('arrow-up','↑').replace('arrow-down','↓').capitalize()}</kbd>", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"
    return f'---\ntitle: {t}\n---\n\n{text}'

for p in map(pathlib.Path, sys.argv[1:]):
    p.with_suffix(".mdx").write_text(convert(p.read_text(), p))
    print("converted", p)
