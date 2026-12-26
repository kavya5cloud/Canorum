import json, os, random, subprocess, sys, tempfile, threading, unittest, collections
import canorum as c

class T(unittest.TestCase):
    def setUp(s):
        s.d = tempfile.TemporaryDirectory(); os.environ["CANORUM_HOME"] = s.d.name; s.db = c.connect(); c.rng.seed(1)
    def tearDown(s): s.db.close(); s.d.cleanup()
    def call(s, n, **a):
        r = c.handle(s.db, {"method": "tools/call", "params": {"name": n, "arguments": a}}); return r["content"][0]["text"] if r.get("isError") else r["structuredContent"]
    def I(s, *p): return [{"idea": f"idea {i} {x}", "promise": x} for i, x in enumerate(p)]
    def test_solo_loop(s):
        a = s.call("start", goal="fix it", ideas=s.I(9, 8, 1)); n = s.call("next", session=a["session"]); s.assertIn(n["promise"], (9, 8, 1))
        s.assertIn("how you checked", s.call("report", session=a["session"], idea_id=n["idea_id"], outcome="solved"))
        s.call("report", session=a["session"], idea_id=n["idea_id"], outcome="solved", note="tests pass"); s.assertTrue(s.call("next", session=a["session"])["stop"])
    def test_rule(s):
        r = random.Random(0); f = lambda **k: collections.Counter(c.choose([9, 8, 1], rng=r, **k) for _ in range(20000))
        calm, stuck, dr = f(stuck=0), f(stuck=4), f(stuck=0, role="dreamer")
        d = lambda x: sum(v for (m, _), v in x.items() if m == "long_shot") / 20000
        s.assertAlmostEqual(d(calm), .125, delta=.01); s.assertAlmostEqual(d(stuck), .5, delta=.015); s.assertEqual(d(dr), 1)
        for l in (9, 8, 1): s.assertAlmostEqual(dr[("long_shot", l)] / 20000, 1 / 3, delta=.015)
    def test_stuck_counts_and_resets(s):
        x = s.call("start", goal="g", ideas=s.I(*[9] * 6))["session"]
        for k in range(4): n = s.call("next", session=x); r = s.call("report", session=x, idea_id=n["idea_id"], outcome="dead_end"); s.assertEqual(r["results_without_progress"], k + 1)
        s.assertTrue(s.call("next", session=x)["sleep"]); n = s.call("next", session=x); s.assertEqual(s.call("report", session=x, idea_id=n["idea_id"], outcome="progress")["results_without_progress"], 0)
    def test_swarm(s):
        ss = [s.call("start", goal="g", project="p", ideas=s.I(9, 5) if k in (0, 7) else None) for k in range(16)]
        s.assertEqual([k for k, x in enumerate(ss) if x["role"] == "dreamer"], [7, 15])
        n = s.call("next", session=ss[7]["session"]); s.assertEqual(n["mode"], "long_shot")
        s.assertIn("isn't on this board", s.call("report", session=ss[0]["session"], idea_id=n["idea_id"], outcome="dead_end"))
        s.call("report", session=ss[7]["session"], idea_id=n["idea_id"], outcome="solved", note="checked"); s.assertTrue(s.call("next", session=ss[0]["session"])["stop"])
        s.assertEqual(s.call("journal", session=ss[3]["session"])["tried"], 1)
    def test_bad_input_changes_nothing(s):
        x = s.call("start", goal="g")["session"]
        for bad in ([{"idea": "ok", "promise": 5}, {"idea": "", "promise": 5}], [{"idea": "x", "promise": 11}], [{"idea": "x", "promise": True}], "x", [1], s.I(*[1] * 21)): s.assertIsInstance(s.call("report", session=x, ideas=bad), str)
        s.assertIsNone(s.call("next", session=x)["idea"]); s.assertIsInstance(s.call("next", session=99), str); s.assertIsInstance(s.call("next", session="1; drop table ideas"), str); s.assertIsInstance(s.call("start"), str)
    def test_duplicates(s):
        x = s.call("start", goal="g", ideas=[{"idea": "Check the cache!", "promise": 5}, {"idea": "check the cache", "promise": 9}]); s.assertEqual(x["ideas_added"], 1)
    def test_no_idea_given_twice(s):
        ss = [s.call("start", goal="g", project="q", ideas=[{"idea": f"i{k}-{j}", "promise": j % 10} for j in range(20)])["session"] for k in range(6)]; got = []; err = []
        def w(x):
            try:
                db = c.connect()
                for _ in range(20): got.append(c.handle(db, {"method": "tools/call", "params": {"name": "next", "arguments": {"session": x}}})["structuredContent"]["idea_id"])
                db.close()
            except Exception as e: err.append(e)
        t = [threading.Thread(target=w, args=(x,)) for x in ss]; [k.start() for k in t]; [k.join() for k in t]; s.assertEqual(err, []); s.assertEqual(len(set(got)), 120)
    def test_dream(s):
        x = s.call("start", goal="g", ideas=s.I(9, 9, 9, 9, 9))["session"]
        for _ in range(4): n = s.call("next", session=x); s.call("report", session=x, idea_id=n["idea_id"], outcome="dead_end", note="no luck")
        s.assertTrue(s.call("next", session=x)["sleep"]); d = s.call("dream", session=x); s.assertIn("no luck", d["from_your_day"]); w = dict(session=x, dream_id=d["dream_id"], story="A bell rings.")
        s.assertIn("at least one idea", s.call("wake", **w)); s.assertIn("already on the board", s.call("wake", ideas=s.I(9), **w))
        s.assertEqual(s.call("wake", ideas=[{"idea": "new", "promise": 1}, {"idea": "newer", "promise": 1}], **w)["new_ideas"], 2); s.assertIn("already woke", s.call("wake", ideas=[{"idea": "z", "promise": 1}], **w))
        n = s.call("next", session=x); s.assertEqual((n["idea"], n["mode"]), ("new", "dream")); s.call("report", session=x, idea_id=n["idea_id"], outcome="solved", note="seen working")
        j = s.call("journal", session=x); s.assertEqual((j["from_dreams"], j["dreams"][0]["story"]), (1, "A bell rings."))
        y = s.call("start", goal="other")["session"]; s.assertIn("isn't one of yours", s.call("wake", session=y, dream_id=d["dream_id"], story="x", ideas=s.I(1)))
        s.assertEqual(s.call("dream", session=y)["from_your_day"], ["other"])
    def test_old_database(s):
        import sqlite3; s.db.close(); os.remove(os.path.join(s.d.name, "canorum.db")); o = sqlite3.connect(os.path.join(s.d.name, "canorum.db"))
        o.executescript("""create table sessions(id integer primary key, project text, goal text, agent text, role text, board text, stuck integer default 0, created real);create table ideas(id integer primary key, board text, project text, text text, key text, promise integer, status text default 'waiting', mode text, session integer, note text, created real, closed real, unique(board, key));insert into sessions values(1,'p','g','a','solo','p#main',0,1);insert into ideas(board,project,text,key,promise) values('p#main','p','old','old',5)"""); o.close()
        s.db = c.connect(); s.assertEqual(s.call("next", session=1)["idea"], "old"); s.assertIn("dream_id", s.call("dream", session=1))
    def test_wire(s):
        msgs = ['{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}', '{"jsonrpc":"2.0","method":"notifications/initialized"}', 'junk', '[]', '{"jsonrpc":"2.0","id":2,"method":"tools/list"}', '{"jsonrpc":"2.0","id":3,"method":"nope"}', '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"start","arguments":{"goal":"ünïcode 🌊"}}}']
        o = subprocess.run([sys.executable, c.__file__], input="\n".join(msgs).encode(), capture_output=True, timeout=20); r = [json.loads(l) for l in o.stdout.decode().splitlines()]
        s.assertEqual(o.stderr, b""); s.assertEqual([x.get("id") for x in r], [1, None, None, 2, 3, 4]); s.assertEqual(len(r[3]["result"]["tools"]), 6)
    @unittest.skipIf(os.name == "nt", "file modes are a Unix idea")
    def test_files_are_private(s):
        s.call("start", goal="secret"); f = [x for x in os.listdir(s.d.name) if x.startswith("canorum.db")]; s.assertTrue(f)
        for x in f: s.assertEqual(os.stat(os.path.join(s.d.name, x)).st_mode & 0o077, 0, x)
        os.chmod(os.path.join(s.d.name, "canorum.db"), 0o644); c.connect().close(); s.assertEqual(os.stat(os.path.join(s.d.name, "canorum.db")).st_mode & 0o777, 0o600)
    def test_limit(s):
        old, c.MOST_IDEAS = c.MOST_IDEAS, 5
        try: x = s.call("start", goal="g", ideas=s.I(1, 2, 3))["session"]; s.assertIn("already holds", s.call("report", session=x, ideas=s.I(4, 5, 6)))
        finally: c.MOST_IDEAS = old
    def test_journal_needs_the_link(s):
        import http.client, re
        s.call("start", goal="<img src=x onerror=alert(1)>")
        p = subprocess.Popen([sys.executable, "-u", c.__file__, "ui"], stdout=subprocess.PIPE, env={**os.environ, "CANORUM_NO_BROWSER": "1"})
        try:
            key = re.search(r"key=(\S+)", p.stdout.readline().decode()).group(1)
            def get(path, host="127.0.0.1:4177"):
                h = http.client.HTTPConnection("127.0.0.1", 4177, timeout=5); h.request("GET", path, headers={"Host": host}); r = h.getresponse(); b = r.read(); h.close(); return r, b
            for path in ("/", "/data", "/?key=", "/data?key=wrong", "/data?key=%ff", f"/../data?x={key}"): s.assertEqual(get(path)[0].status, 403, path)
            s.assertEqual(get(f"/data?key={key}", "evil.example")[0].status, 403); s.assertEqual(get(f"/nope?key={key}")[0].status, 404)
            r, b = get(f"/data?key={key}"); s.assertEqual(r.status, 200); s.assertEqual(json.loads(b)[0]["goal"], "<img src=x onerror=alert(1)>")
            r, b = get(f"/?key={key}"); s.assertNotIn(b"onerror", b); s.assertIn("default-src 'none'", r.getheader("Content-Security-Policy")); s.assertEqual(r.getheader("X-Frame-Options"), "DENY"); s.assertIsNone(r.getheader("Access-Control-Allow-Origin"))
        finally: p.terminate(); p.wait(); p.stdout.close()
    def test_forget(s):
        run = lambda a: subprocess.run([sys.executable, c.__file__, "forget"], input=a, capture_output=True, timeout=20).stdout.decode()
        s.db.close(); keep = os.path.join(s.d.name, "mine.txt"); open(keep, "w").close(); s.assertIn("Nothing was deleted", run(b"no\n")); s.assertIn("Nothing was deleted", run(b"")); s.assertIn("Deleted", run(b"yes\n"))
        s.assertEqual(os.listdir(s.d.name), ["mine.txt"]); s.assertIn("hasn't saved", run(b"yes\n")); s.db = c.connect()
    def test_hostile_messages(s):
        bad = ['{"id":1,"method":"tools/call","params":[1]}', '{"id":2,"method":"tools/call","params":{"name":[]}}', '{"id":3,"method":"tools/call","params":{"name":"next","arguments":{"session":' + "9" * 60 + '}}}', '{"id":4,"method":"tools/call","params":{"name":"start","arguments":{"goal":"\\ud800"}}}', "[" * 100000, '{"id":5,"method":"ping"}']
        o = subprocess.run([sys.executable, c.__file__], input="\n".join(bad).encode(), capture_output=True, timeout=30); r = [json.loads(l) for l in o.stdout.decode().splitlines()]
        s.assertEqual(len(r), 6); s.assertEqual(r[-1], {"jsonrpc": "2.0", "id": 5, "result": {}}); s.assertTrue(all("error" in x for x in r[:5]))
if __name__ == "__main__": unittest.main()
