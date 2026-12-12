"""End-to-end API flows against an in-memory SQLite database."""

import json

API = "/api/v1"


def _solve(client, exercise):
    """Build a correct response using the solution stored in the database."""
    db = client.app.state.local_db
    row = db._conn.execute("SELECT solution_json FROM exercises WHERE id = ?", (exercise["id"],)).fetchone()
    sol = json.loads(row[0])
    t = exercise["type"]
    if t == "multiple_choice":
        return {"option_id": sol["option_id"]}
    if t in ("translate", "type_answer"):
        return {"text": sol["answers"][0]}
    if t == "fill_blank":
        return {"text": sol["answer"]}
    return {"pairs": [[int(k), v] for k, v in sol["pairs"].items()]}


def _wrong(exercise):
    if exercise["type"] == "multiple_choice":
        return {"option_id": -1}
    if exercise["type"] == "match_pairs":
        return {"pairs": []}
    return {"text": "zzz"}


def _active_skill(client):
    path = client.get(f"{API}/path").json()
    return next(s for u in path["units"] for s in u["skills"] if s["state"] == "active")


def test_demo_learner_is_seeded(client):
    me = client.get(f"{API}/me").json()
    assert me["username"] == "alex_learns"
    assert me["streak"]["count"] == 6 and not me["streak"]["active_today"]
    assert me["hearts"]["count"] == 4
    assert {c["code"] for c in me["courses"]} == {"fr-en", "en-fr"}
    skill = _active_skill(client)
    assert skill["kind"] == "lesson" and skill["lessons_completed"] == 1


def test_full_lesson_awards_xp_extends_streak_and_progresses_skill(client):
    skill = _active_skill(client)
    attempt = client.post(f"{API}/skills/{skill['id']}/attempts").json()
    # Solutions ship separately from the payload so the client can grade instantly.
    assert all("solution" not in json.dumps(e["payload"]) and e["solution"] for e in attempt["exercises"])
    first = attempt["exercises"][0]
    wrong = client.post(f"{API}/attempts/{attempt['attempt_id']}/answers",
                        json={"exercise_id": first["id"], "response": _wrong(first)}).json()
    assert not wrong["correct"] and wrong["hearts"] == 3 and wrong["solution"]

    early = client.post(f"{API}/attempts/{attempt['attempt_id']}/complete")
    assert early.status_code == 400

    for ex in attempt["exercises"]:
        r = client.post(f"{API}/attempts/{attempt['attempt_id']}/answers",
                        json={"exercise_id": ex["id"], "response": _solve(client, ex)}).json()
        assert r["correct"], ex
    summary = client.post(f"{API}/attempts/{attempt['attempt_id']}/complete").json()
    assert summary["xp_earned"] == 10 and summary["mistakes"] == 1
    assert summary["streak"] == {"count": 7, "extended": True}
    assert summary["skill"]["lessons_completed"] == 2
    assert summary["daily_goal"]["after"] == 10 and isinstance(summary["achievements"], list)

    me = client.get(f"{API}/me").json()
    assert me["streak"]["active_today"] and me["daily_goal"]["today_xp"] == 10


def test_running_out_of_hearts_blocks_until_refill(client):
    skill = _active_skill(client)
    attempt = client.post(f"{API}/skills/{skill['id']}/attempts").json()
    ex = attempt["exercises"][0]
    last = None
    for _ in range(4):
        last = client.post(f"{API}/attempts/{attempt['attempt_id']}/answers",
                           json={"exercise_id": ex["id"], "response": _wrong(ex)}).json()
    assert last["out_of_hearts"] and last["hearts"] == 0
    blocked = client.post(f"{API}/attempts/{attempt['attempt_id']}/answers",
                          json={"exercise_id": ex["id"], "response": _solve(client, ex)})
    assert blocked.status_code == 409 and blocked.json()["error"]["code"] == "out_of_hearts"
    me = client.post(f"{API}/hearts/refill", json={"method": "gems"}).json()
    assert me["hearts"]["count"] == 5 and me["gems"] == 150


def test_locked_skill_cannot_start_and_chest_opens_once(client):
    path = client.get(f"{API}/path").json()
    locked = next(s for u in path["units"] for s in u["skills"] if s["state"] == "locked")
    assert client.post(f"{API}/skills/{locked['id']}/attempts").status_code == 403
    opened_chest = path["units"][0]["skills"][2]
    assert opened_chest["kind"] == "chest" and opened_chest["state"] == "completed"
    assert client.post(f"{API}/skills/{opened_chest['id']}/chest").status_code == 403


def test_simulated_days_break_streak_without_freeze(client):
    # The demo learner last practiced yesterday and owns one streak freeze.
    me = client.post(f"{API}/debug/advance-day").json()  # today is skipped → freeze consumed
    assert me["streak"]["count"] == 6 and me["streak"]["freezes"] == 0
    me = client.post(f"{API}/debug/advance-day").json()  # another missed day, no freeze left
    assert me["streak"]["count"] == 0
    assert me["hearts"]["count"] == 5  # regenerated over the simulated time
    reset = client.post(f"{API}/debug/reset").json()
    assert reset["streak"]["count"] == 6 and reset["day_offset"] == 0


def test_course_switch_leaderboard_profile_practice(client):
    me = client.put(f"{API}/me/course", json={"course_id": 2}).json()
    assert me["active_course"]["code"] == "en-fr"
    path = client.get(f"{API}/path").json()
    assert path["units"][0]["skills"][0]["state"] == "active"
    assert "Lequel" in client.post(f"{API}/skills/{path['units'][0]['skills'][0]['id']}/attempts").json()["exercises"][0]["prompt"]

    board = client.get(f"{API}/leaderboard").json()
    assert len(board["entries"]) == 16 and sum(e["is_me"] for e in board["entries"]) == 1
    prof = client.get(f"{API}/users/alex_learns").json()
    assert prof["is_me"] and len(prof["week_xp"]) == 7 and prof["achievements"]

    client.put(f"{API}/me/course", json={"course_id": 1})
    practice = client.post(f"{API}/practice/attempts").json()
    assert practice["mode"] == "practice" and practice["exercises"]
    assert client.get(f"{API}/quests").json()[0]["key"] == "xp"
    assert client.post(f"{API}/shop/purchase", json={"item": "streak_freeze"}).json()["gems"] == 300


def test_starting_a_second_lesson_keeps_the_first_one_open(client):
    # The hosted demo shares one learner; two tabs must not cut each other's lesson short.
    skill = _active_skill(client)
    first = client.post(f"{API}/skills/{skill['id']}/attempts").json()
    client.post(f"{API}/skills/{skill['id']}/attempts")
    ex = first["exercises"][0]
    r = client.post(f"{API}/attempts/{first['attempt_id']}/answers",
                    json={"exercise_id": ex["id"], "response": _solve(client, ex)})
    assert r.status_code == 200 and r.json()["correct"]
