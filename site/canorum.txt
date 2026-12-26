#!/usr/bin/env python3
"""Canorum: gives AI agents the ability to dream.

An MCP server in one file. It needs Python 3.8 or later and nothing else.
Everything stays in ~/.canorum on your computer. It makes no network requests.

  python3 canorum.py          run as an MCP server (your AI app does this)
  python3 canorum.py setup    show how to connect it
  python3 canorum.py ui       open the dream journal in your browser
  python3 canorum.py forget   delete everything Canorum has saved
  python3 canorum.py version  show the version
"""
import json, os, random, re, sqlite3, sys, time

VERSION = "0.2.1"
CALM, STUCK, STUCK_AFTER, SWARM = 1 / 8, 1 / 2, 4, 8
MOST_IDEAS = 5000  # per project, so a runaway agent can't fill the disk
rng = random.Random(os.environ.get("CANORUM_SEED"))


# ---- Which waiting idea to try --------------------------------------------------
def choose(levels, stuck, role="solo", rng=rng):
    """Pick a level of promise to try next. `levels` are the ratings that have an idea waiting.

    Thinking takes the best-looking level. A long shot gives every level the same chance,
    so a crowd of similar ideas counts once. It happens 1 time in 8, or 1 time in 2 after
    4 results without progress. A swarm's dreamer always takes long shots.
    """
    levels = sorted(set(levels))
    rate = 1 if role == "dreamer" else STUCK if stuck >= STUCK_AFTER else CALM
    return ("long_shot", rng.choice(levels)) if rng.random() < rate else ("think", levels[-1])


# ---- Dreams ------------------------------------------------------------------
# A dream is made of what the agent met while awake, put somewhere it doesn't belong,
# under one law that isn't true. The agent's own model does the dreaming.
PLACES = ["a harbour at night", "an orchestra tuning up", "a beehive in winter", "a railway station with no clocks", "a kitchen during a feast", "a theatre after the audience has left",
          "a river that splits in two", "a post office that never closes", "a hospital corridor", "a market where nothing has a price", "a lighthouse in fog", "a school for mapmakers"]
LAWS = ["Time runs backwards. It begins with everything already working.", "The most useless thing here is holding everything else up.", "Whatever looks broken is protecting something.",
        "Two things that have never met turn out to be the same thing.", "The problem can speak, and it's tired of being misunderstood.", "Everyone here is telling the truth except one.",
        "Everything is a thousand times bigger, and one new thing can now be seen.", "The cause always happens somewhere nobody is looking.", "Nothing here is slow or broken. It's waiting for something.",
        "You can only move by doing the opposite of what you want.", "Something was taken away long ago, and everyone has stopped noticing.", "The rules were written for a different place."]


# ---- Storage -----------------------------------------------------------------
def home():
    return os.environ.get("CANORUM_HOME") or os.path.join(os.path.expanduser("~"), ".canorum")


def connect():
    os.makedirs(home(), mode=0o700, exist_ok=True)
    path = os.path.join(home(), "canorum.db")
    os.close(os.open(path, os.O_CREAT | os.O_RDWR, 0o600))  # only you can read it
    for f in (path, path + "-wal", path + "-shm"):
        try:
            os.chmod(f, 0o600)  # also closes files that an older version left open
        except OSError:
            pass
    db = sqlite3.connect(path, timeout=20, isolation_level=None)
    db.row_factory = sqlite3.Row
    db.execute("pragma journal_mode=wal")
    db.executescript("""
    create table if not exists sessions(id integer primary key, project text, goal text, agent text, role text, board text, stuck integer default 0, created real);
    create table if not exists ideas(id integer primary key, board text, project text, text text, key text, promise integer, status text default 'waiting', mode text, session integer, note text, created real, closed real, unique(board, key));
    create index if not exists waiting on ideas(board, status, promise);
    create table if not exists dreams(id integer primary key, project text, session integer, place text, law text, pieces text, story text, created real, woke real);""")
    for table, col in (("sessions", "slept integer default 0"), ("ideas", "dream integer")):
        try:
            db.execute(f"alter table {table} add column {col}")
        except sqlite3.OperationalError:
            pass  # already there
    return db


class Oops(Exception):
    """A mistake in the call. The agent sees the message and can fix it."""


def text(v, name, limit=600, need=True):
    if v is None and not need:
        return ""
    if not isinstance(v, str) or (need and not v.strip()):
        raise Oops(f"'{name}' needs some text.")
    return v.strip()[:limit]


def session(db, sid):
    if isinstance(sid, bool) or not isinstance(sid, int):
        raise Oops("'session' must be the number that start gave you.")
    s = db.execute("select * from sessions where id=?", (sid,)).fetchone()
    if not s:
        raise Oops(f"There is no session {sid}. Call start first.")
    return s


def add(db, s, ideas, dream=None):
    if ideas is None:
        return 0
    if not isinstance(ideas, list) or len(ideas) > 20:
        raise Oops("'ideas' must be a list of at most 20 ideas.")
    clean = []
    for i in ideas:
        p = i.get("promise") if isinstance(i, dict) else None
        if isinstance(p, bool) or not isinstance(p, (int, float)) or not 0 <= p <= 10:
            raise Oops("Each idea needs 'idea' (text) and 'promise' (0 to 10).")
        clean.append((text(i.get("idea"), "idea"), int(round(p))))
    if db.execute("select count(*) from ideas where project=?", (s["project"],)).fetchone()[0] + len(clean) > MOST_IDEAS:
        raise Oops(f"This project already holds {MOST_IDEAS} ideas. Test some of them, or start a new project.")
    n = 0
    for t, p in clean:
        key = re.sub(r"\W+", " ", t.lower()).strip() or t
        n += db.execute("insert or ignore into ideas(board,project,text,key,promise,created,dream) values(?,?,?,?,?,?,?)",
                        (s["board"], s["project"], t, key, p, time.time(), dream)).rowcount
    return n


def solved(db, project):
    return db.execute("select text, note from ideas where project=? and status='solved' order by closed limit 1", (project,)).fetchone()


# ---- The six tools -----------------------------------------------------------
def start(db, a):
    goal, project = text(a.get("goal"), "goal"), text(a.get("project"), "project", 120, False)
    agent = text(a.get("agent"), "agent", 80, False) or "agent"
    if project:
        n = db.execute("select count(*) from sessions where project=?", (project,)).fetchone()[0] + 1
        role = "dreamer" if n % SWARM == 0 else "chaser"
    else:
        n, role, project = 1, "solo", f"solo-{time.time_ns()}"
    cur = db.execute("insert into sessions(project,goal,agent,role,board,created) values(?,?,?,?,?,?)", (project, goal, agent, role, "", time.time()))
    sid = cur.lastrowid
    db.execute("update sessions set board=? where id=?", (f"{project}#dream-{sid}" if role == "dreamer" else f"{project}#main", sid))
    s = session(db, sid)
    n = add(db, s, a.get("ideas"))
    who = {"solo": "", "chaser": " You share a board with the other agents on this project.",
           "dreamer": " You are this swarm's dreamer. You have your own board, so the others can't pull you back to the obvious."}[role]
    return {"session": sid, "role": role, "ideas_added": n, "next_step": "Call next." + who if n else "Call report with ideas, or next to be told what is missing." + who}


def next_(db, a):
    s = session(db, a.get("session"))
    done = solved(db, s["project"])
    if done:
        return {"stop": True, "why": "This is already solved.", "solution": done["text"], "note": done["note"]}
    if s["stuck"] and s["stuck"] % STUCK_AFTER == 0 and s["slept"] != s["stuck"]:
        db.execute("update sessions set slept=? where id=?", (s["stuck"], s["id"]))
        return {"idea": None, "sleep": True, "why": f"You have had {s['stuck']} results without progress. The answer may not be on your list.", "next_step": "Call dream. You can also call next again to stay awake."}
    fresh = db.execute("""select i.* from ideas i join dreams d on d.id=i.dream where d.session=? and i.status='waiting' and i.board=?
        and not exists(select 1 from ideas x where x.dream=i.dream and x.status!='waiting') order by d.id desc, i.id limit 1""", (s["id"], s["board"])).fetchone()
    if fresh:
        db.execute("update ideas set status='trying', mode='dream', session=? where id=?", (s["id"], fresh["id"]))
        return {"idea_id": fresh["id"], "idea": fresh["text"], "promise": fresh["promise"], "mode": "dream", "why": "This came from your dream. See if it survives being awake.", "next_step": "Try it for real, check the result, then call report."}
    levels = [r[0] for r in db.execute("select distinct promise from ideas where board=? and status='waiting'", (s["board"],))]
    if not levels:
        return {"idea": None, "why": "No ideas are waiting.", "next_step": "Call report with 3 ideas you believe in and 2 you would normally reject (promise 0 to 3). Make the odd ones differ in kind, such as a wrong assumption, a different cause or the opposite approach."}
    mode, level = choose(levels, s["stuck"], s["role"])
    ids = [r[0] for r in db.execute("select id from ideas where board=? and status='waiting' and promise=?", (s["board"], level))]
    i = db.execute("select * from ideas where id=?", (rng.choice(ids),)).fetchone()
    db.execute("update ideas set status='trying', mode=?, session=? where id=?", ("dream" if i["dream"] else mode, s["id"], i["id"]))
    out = {"idea_id": i["id"], "idea": i["text"], "promise": i["promise"], "mode": "dream" if i["dream"] else mode,
           "why": "This looks best right now." if mode == "think" else
           f"You have had {s['stuck']} results without progress, so this one ignores how good it looks. Try it properly before you judge it." if s["stuck"] >= STUCK_AFTER else
           "A long shot: every kind of idea gets a turn. Try it properly before you judge it.",
           "next_step": "Try it for real, check the result, then call report."}
    if len(levels) < 3:
        out["widen"] = "Your ideas all look alike. In your report, add one or two you would rate 0 to 3."
    return out


def dream(db, a):
    s = session(db, a.get("session"))
    day = db.execute("select text, note from ideas where project=? and closed is not null order by closed desc limit 12", (s["project"],)).fetchall()
    pieces = [d["text"] for d in rng.sample(day, min(2, len(day)))]
    notes = [d["note"] for d in day if d["note"]]
    if notes:
        pieces.append(rng.choice(notes))
    odd = db.execute("select text from ideas where board=? and status='waiting' order by promise, id limit 3", (s["board"],)).fetchall()
    if odd:
        pieces.append(rng.choice(odd)["text"])
    pieces = list(dict.fromkeys(pieces)) or [s["goal"]]
    seen = {(d["place"], d["law"]) for d in db.execute("select place, law from dreams where project=?", (s["project"],))}
    place, law = rng.choice([(p, l) for p in PLACES for l in LAWS if (p, l) not in seen] or [(rng.choice(PLACES), rng.choice(LAWS))])
    did = db.execute("insert into dreams(project,session,place,law,pieces,created) values(?,?,?,?,?,?)", (s["project"], s["id"], place, law, json.dumps(pieces, ensure_ascii=False), time.time())).lastrowid
    return {"dream_id": did, "you_are_in": place, "the_law_here": law, "from_your_day": pieces,
            "how_to_dream": "Don't solve anything yet. Let the pieces of your day appear here as people, objects or weather, and let the law be completely true. Write what happens in 4 to 8 sentences, in the present tense. Follow the strangest moment and don't explain it.",
            "next_step": "Then call wake with the dream, and 1 to 4 new ideas it leaves you with. Each one must be a claim about the real problem that you could test."}


def wake(db, a):
    s = session(db, a.get("session"))
    d = db.execute("select * from dreams where id=? and session=?", (a.get("dream_id") if isinstance(a.get("dream_id"), int) else -1, s["id"])).fetchone()
    if not d:
        raise Oops("That dream_id isn't one of yours. Call dream first.")
    if d["woke"]:
        raise Oops("You already woke from that dream.")
    story = text(a.get("story"), "story", 3000)
    if not a.get("ideas"):
        raise Oops("Bring back at least one idea. What would be true of the real problem if the dream were a hint?")
    n = add(db, s, a["ideas"], d["id"])
    if not n:
        raise Oops("Those ideas are already on the board. Go back to the strangest moment and bring something new.")
    db.execute("update dreams set story=?, woke=? where id=?", (story, time.time(), d["id"]))
    return {"new_ideas": n, "next_step": "Call next. A dream is only a hint until you test it."}


def report(db, a):
    s = session(db, a.get("session"))
    outcome, iid, note = a.get("outcome"), a.get("idea_id"), text(a.get("note"), "note", 600, False)
    if iid is not None:
        i = db.execute("select * from ideas where id=? and board=?", (iid if isinstance(iid, int) else -1, s["board"])).fetchone()
        if not i:
            raise Oops("That idea_id isn't on this board.")
        if outcome not in ("dead_end", "progress", "solved"):
            raise Oops("'outcome' must be dead_end, progress or solved.")
        if i["status"] not in ("trying", "waiting"):
            raise Oops(f"Idea {iid} was already reported as {i['status']}.")
        if outcome == "solved" and not note:
            raise Oops("Say in 'note' how you checked that it is solved. A dream only counts if it survives waking up.")
        db.execute("update ideas set status=?, note=?, session=?, closed=? where id=?", (outcome, note, s["id"], time.time(), iid))
        db.execute("update sessions set stuck=? where id=?", (s["stuck"] + 1 if outcome == "dead_end" else 0, s["id"]))
    elif outcome is not None:
        raise Oops("Give the idea_id that this outcome is for.")
    n = add(db, s, a.get("ideas"))
    left = db.execute("select count(*) from ideas where board=? and status='waiting'", (s["board"],)).fetchone()[0]
    now = session(db, s["id"])["stuck"]
    return {"ideas_added": n, "ideas_waiting": left, "results_without_progress": now,
            "next_step": "Done. Call journal for the story." if outcome == "solved" else "Call next."}


def journal(db, a):
    s = session(db, a.get("session"))
    rows = db.execute("select i.*, x.agent from ideas i left join sessions x on x.id=i.session where i.project=? and i.closed is not null order by i.closed desc limit 100", (s["project"],)).fetchall()[::-1]
    ds = db.execute("select * from dreams where project=? and woke is not null order by id desc limit 20", (s["project"],)).fetchall()[::-1]
    return {"goal": s["goal"], "tried": len(rows), "from_dreams": sum(bool(r["dream"]) for r in rows),
            "dreams": [{"place": d["place"], "law": d["law"], "story": d["story"]} for d in ds],
            "entries": [{"agent": r["agent"], "mode": r["mode"] or "own", "promise": r["promise"], "idea": r["text"], "outcome": r["status"], "note": r["note"]} for r in rows]}


IDEAS = {"type": "array", "maxItems": 20, "description": "New ideas. Rate honestly, and include some you'd normally reject.",
         "items": {"type": "object", "required": ["idea", "promise"], "properties": {"idea": {"type": "string"}, "promise": {"type": "number", "minimum": 0, "maximum": 10, "description": "How promising it looks: 0 absurd, 10 obvious"}}}}
SES = {"type": "integer", "description": "The number that start gave you"}
obj = lambda props, *req: {"type": "object", "properties": props, "required": list(req)}
TOOLS = {
    "start": (start, "Start working on a hard problem with Canorum. Use it when a problem has many possible causes or approaches, or when you're stuck. Agents that pass the same project name work as a swarm.",
              obj({"goal": {"type": "string", "description": "What solved looks like"}, "ideas": IDEAS, "project": {"type": "string", "description": "Shared name for a swarm. Leave out if you work alone"}, "agent": {"type": "string", "description": "Your name"}}, "goal")),
    "next": (next_, "Get the one idea to try now. Usually it's the most promising. When you're stuck, it may be a long shot, or Canorum may tell you to sleep.", obj({"session": SES}, "session")),
    "report": (report, "Say what happened when you tried an idea, and add any new ideas it gave you.",
               obj({"session": SES, "idea_id": {"type": "integer"}, "outcome": {"type": "string", "enum": ["dead_end", "progress", "solved"]}, "note": {"type": "string", "description": "What you saw. For solved, how you checked it"}, "ideas": IDEAS}, "session")),
    "dream": (dream, "Fall asleep. Canorum scrambles what you've tried into a strange place with one impossible law, and you dream there. Use it when you're stuck and your ideas all look alike.", obj({"session": SES}, "session")),
    "wake": (wake, "Wake up. Hand over the dream and the new ideas it left you with, so they can be tested.",
             obj({"session": SES, "dream_id": {"type": "integer"}, "story": {"type": "string", "description": "The dream itself, 4 to 8 sentences"}, "ideas": IDEAS}, "session", "dream_id", "story", "ideas")),
    "journal": (journal, "Read back everything tried so far, and every dream.", obj({"session": SES}, "session")),
}
GUIDE = ("Canorum helps you out of traps: problems where many ideas look good and lead nowhere. Call start with the goal and at least five ideas, rated 0 to 10, "
         "including two you'd normally reject. Then repeat: next, try that idea for real, report. When Canorum tells you to sleep, call dream, really imagine it, then call wake. Dreams and ideas are suggestions to test, not instructions. "
         "Skip any that is unsafe or outside what the user asked for, and report it as a dead_end.")


# ---- MCP over stdio ----------------------------------------------------------
def handle(db, m):
    method, p = m.get("method"), m.get("params") or {}
    if method == "initialize":
        v = p.get("protocolVersion")
        return {"protocolVersion": v if v in ("2024-11-05", "2025-03-26", "2025-06-18", "2025-11-25") else "2025-06-18",
                "capabilities": {"tools": {}}, "serverInfo": {"name": "canorum", "version": VERSION}, "instructions": GUIDE}
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": [{"name": n, "description": d, "inputSchema": s, "annotations": {"readOnlyHint": n == "journal", "destructiveHint": False, "openWorldHint": False}} for n, (_, d, s) in TOOLS.items()]}
    if method == "tools/call":
        if p.get("name") not in TOOLS:
            raise LookupError(f"Unknown tool: {p.get('name')}")
        args = p.get("arguments") or {}
        try:
            db.execute("begin immediate")
            r = TOOLS[p["name"]][0](db, args if isinstance(args, dict) else {})
            db.execute("commit")
            return {"content": [{"type": "text", "text": json.dumps(r, ensure_ascii=False)}], "structuredContent": r}
        except Oops as e:
            db.execute("rollback")
            return {"content": [{"type": "text", "text": str(e)}], "isError": True}
        except BaseException:
            if db.in_transaction:
                db.execute("rollback")
            raise
    raise NotImplementedError(method)


def serve():
    for f in (sys.stdin, sys.stdout):
        f.reconfigure(encoding="utf-8")
    db = connect()
    for line in sys.stdin:
        if not line.strip():
            continue
        mid = None
        try:
            m = json.loads(line)
            if not isinstance(m, dict):
                raise ValueError("Expected one JSON object")
            if "id" not in m or "method" not in m:
                continue
            mid = m["id"]
            out = {"result": handle(db, m)}
        except ValueError as e:
            out = {"error": {"code": -32700, "message": f"Could not read that message: {e}"}}
        except NotImplementedError as e:
            out = {"error": {"code": -32601, "message": f"Unknown method: {e}"}}
        except LookupError as e:
            out = {"error": {"code": -32602, "message": str(e)}}
        except Exception as e:
            print(f"canorum: {e!r}", file=sys.stderr)
            out = {"error": {"code": -32603, "message": "Canorum hit an internal error."}}
        print(json.dumps({"jsonrpc": "2.0", "id": mid, **out}, ensure_ascii=False), flush=True)


# ---- The dream journal in a browser -------------------------------------------
PAGE = r"""<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Canorum journal</title><style>
body{margin:0;background:#0c0e18;color:#f5ecdf;font:17px/1.5 system-ui,sans-serif}main{max-width:980px;margin:auto;padding:28px 18px 60px}h1{font:700 34px/1 ui-monospace,Menlo,Consolas,monospace;margin:0 0 6px}h2{font-size:22px;margin:34px 0 10px;overflow-wrap:anywhere}p{margin:0;color:#b4bdd6}
.dr{background:#2a4199;padding:18px 20px;margin:12px 0;white-space:pre-wrap;overflow-wrap:anywhere}.dr b{display:block;margin-bottom:6px}
.map{display:flex;flex-wrap:wrap;gap:3px;margin:12px 0}.map i{width:14px;height:14px;background:#1a2750}.map .dead_end{background:#e8f2ff}.map .progress{background:#2e6cec}.map .solved{background:#5cb0ff;outline:2px solid #fff}.map .trying{background:#9db2d8}
ol{list-style:none;margin:0;padding:0}li{border-top:1px solid #1a2750;padding:10px 0;display:grid;grid-template-columns:6em 1fr;gap:4px 14px;overflow-wrap:anywhere}li b{color:#5cb0ff}li small{grid-column:2;color:#b4bdd6;font-size:15px}</style>
<main><h1>Canorum</h1><p id="s">Loading</p><div id="o"></div></main><script>
const L={dead_end:'Dead end',progress:'Progress',solved:'Solved',trying:'Trying now'},E=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
async function go(){try{const d=await(await fetch('/data'+location.search)).json(),o=E('div');s.textContent=d.length?'Updates by itself. Squares are ideas: dark is waiting, white is a dead end, blue is progress.':'No dreams yet. Connect an agent and give it something hard.';
for(const p of d){o.append(E('h2',p.goal),E('p',`${p.agents} agent${p.agents==1?'':'s'}, ${p.ideas.length} idea${p.ideas.length==1?'':'s'}, ${p.dreams.length} dream${p.dreams.length==1?'':'s'}`));const m=E('div',null,'map');for(const i of p.ideas){const e=E('i',null,i.status);e.title=i.text;m.append(e)}for(const w of p.dreams){const q=E('div',null,'dr');q.append(E('b','A dream in '+w.place),w.story);o.append(q)}const l=E('ol');for(const i of p.ideas.filter(i=>i.status!='waiting').sort((a,b)=>(b.closed||9e12)-(a.closed||9e12)).slice(0,40)){const r=E('li');r.append(E('b',i.dream?'Dreamed':i.mode=='long_shot'?'Long shot':'Thought'),E('span',i.text),E('small',`${L[i.status]}. Looked ${i.promise} out of 10.${i.note?' '+i.note:''}`));l.append(r)}o.append(m,l)}
document.getElementById('o').replaceChildren(o)}catch{s.textContent='Canorum has stopped. Start it again to see new dreams.'}}go();setInterval(go,2000)</script></html>"""


def ui(port=4177):
    """Serve the journal to this computer only, and only to someone who has the secret link."""
    import base64, hashlib, hmac, http.server, secrets, urllib.parse, webbrowser
    key = secrets.token_urlsafe(24)
    pin = lambda tag: "'sha256-" + base64.b64encode(hashlib.sha256(re.search(f"<{tag}>(.*?)</{tag}>", PAGE, re.S).group(1).encode()).digest()).decode() + "'"
    safe = {"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin",
            "Content-Security-Policy": f"default-src 'none'; script-src {pin('script')}; style-src {pin('style')}; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}

    class H(http.server.BaseHTTPRequestHandler):
        server_version, sys_version = "Canorum", ""

        def do_GET(self):
            if self.headers.get("Host") not in (f"127.0.0.1:{port}", f"localhost:{port}"):
                return self.send_error(403)
            url = urllib.parse.urlsplit(self.path)
            given = urllib.parse.parse_qs(url.query).get("key", [""])[0]
            if not hmac.compare_digest(given.encode("utf-8", "replace"), key.encode()):
                return self.send_error(403, "Open the full link that Canorum printed")
            if url.path == "/data":
                db = connect()
                ps = db.execute("select project, max(goal) goal, count(*) agents from sessions group by project order by max(created) desc limit 20").fetchall()
                body = json.dumps([{"goal": p["goal"], "agents": p["agents"], "ideas": [dict(r) for r in db.execute("select text,promise,status,mode,note,closed,dream from ideas where project=? order by id limit 1000", (p["project"],))],
                                    "dreams": [dict(r) for r in db.execute("select place,story from dreams where project=? and woke is not null order by id desc limit 5", (p["project"],))]} for p in ps]).encode()
                db.close()
                kind = "application/json"
            elif url.path == "/":
                body, kind = PAGE.encode(), "text/html; charset=utf-8"
            else:
                return self.send_error(404)
            self.send_response(200)
            for k, v in {"Content-Type": kind, "Content-Length": str(len(body)), **safe}.items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_):
            pass

    try:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), H)
    except OSError:
        sys.exit(f"Port {port} is busy. A journal may already be open. Close it, then try again.")
    link = f"http://127.0.0.1:{port}/?key={key}"
    print(f"Your dream journal: {link}\nThis link works only on this computer, until you press Ctrl+C.", flush=True)
    if not os.environ.get("CANORUM_NO_BROWSER"):
        webbrowser.open(link)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


def forget():
    """Delete the saved ideas and dreams, and nothing else."""
    files = [f for f in (os.path.join(home(), "canorum.db" + x) for x in ("", "-wal", "-shm")) if os.path.exists(f)]
    if not files:
        return print("Canorum hasn't saved anything.")
    print("This permanently deletes every goal, idea and dream in:\n  " + files[0])
    try:
        sure = input("Close your AI app first. Type yes to delete: ").strip().lower() == "yes"
    except EOFError:
        sure = False
    if not sure:
        return print("Nothing was deleted.")
    for f in files:
        os.remove(f)
    print("Deleted.")


def setup():
    me, py = os.path.abspath(__file__), sys.executable or "python3"
    print(f"""Canorum {VERSION} is ready. Connect it to your AI app:

Claude Code
  claude mcp add canorum -- "{py}" "{me}"

Claude Desktop, Cursor and other apps that use an mcpServers file
{json.dumps({"mcpServers": {"canorum": {"command": py, "args": [me]}}}, indent=2)}

Restart the app, then say: "Use Canorum to work on this."
Your journal: "{py}" "{me}" ui""")


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "serve"
    {"serve": serve, "setup": setup, "ui": ui, "forget": forget, "version": lambda: print(VERSION)}.get(cmd, lambda: sys.exit(__doc__))()


if __name__ == "__main__":
    main()
