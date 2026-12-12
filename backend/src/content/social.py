"""Seeded achievements, leaderboard bots and the demo learner's starting state."""

from __future__ import annotations

ACHIEVEMENTS = [
    # key, title, description ({n} = threshold), icon, color, metric, tiers
    ("wildfire", "Wildfire", "Reach a {n} day streak", "flame", "red", "streak", [3, 7, 14, 30, 50]),
    ("sage", "Sage", "Earn {n} XP", "sage", "green", "xp", [100, 250, 500, 1000, 2000]),
    ("scholar", "Scholar", "Complete {n} skills", "scholar", "purple", "skills", [1, 3, 6, 10, 16]),
    ("sharpshooter", "Sharpshooter", "Complete {n} lessons without a mistake", "target", "blue",
     "perfect", [1, 5, 10, 25, 50]),
    ("polyglot", "Polyglot", "Learn {n} languages", "globe", "gold", "courses", [2]),
]

# username, display name, avatar color, weekly "activity level" (rough XP per active day)
BOTS = [
    ("marie_c", "Marie", "pink", 70), ("jules.v", "Jules", "blue", 55), ("sofia_l", "Sofía", "purple", 85),
    ("kenji", "Kenji", "orange", 40), ("amara_o", "Amara", "green", 95), ("liam_b", "Liam", "red", 30),
    ("noor.a", "Noor", "teal", 60), ("tomasz", "Tomasz", "gold", 25), ("chloe_d", "Chloé", "pink", 45),
    ("diego", "Diego", "blue", 75), ("aiko_t", "Aiko", "purple", 35), ("ravi_k", "Ravi", "orange", 50),
    ("emma.w", "Emma", "green", 20), ("yusuf", "Yusuf", "red", 65), ("lena_m", "Lena", "teal", 15),
]

DEMO_LEARNER = {
    "id": 1,
    "username": "alex_learns",
    "display_name": "Alex",
    "avatar_color": "green",
    "gems": 500,
    "hearts": 4,
    "streak_count": 6,
    "longest_streak": 12,
    "streak_freezes": 1,
    "daily_goal_xp": 20,
    # Progress in the French course: skills by path position in unit 1 → lessons done.
    "french_progress": {1: 3, 2: 3, 3: 1, 4: 1},  # position 3 is the chest (opened)
    # XP earned on each of the last six days (oldest first), ending yesterday.
    "xp_history": [30, 20, 45, 25, 30, 40],
}
