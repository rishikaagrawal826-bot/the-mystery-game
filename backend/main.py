from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import random
import string
import json
import re
from pathlib import Path as FilePath

app = FastAPI(title="The Mystery Game")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rooms = {}

# Load mysteries from the same folder as this file.
mystery_file = FilePath(__file__).with_name("mysteries.json")
with open(mystery_file, "r", encoding="utf-8") as file:
    mysteries = json.load(file)

used_mystery_ids = []


def make_id(length=5):
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=length))


def select_mystery():
    """Select a mystery without repeating until all mysteries are used."""
    global used_mystery_ids

    available = [
        mystery for mystery in mysteries
        if mystery["id"] not in used_mystery_ids
    ]

    if not available:
        used_mystery_ids = []
        available = mysteries.copy()

    selected = random.choice(available)
    used_mystery_ids.append(selected["id"])
    return selected


def assign_roles(players):
    """Assign exactly one Holder, one Helper, and the remaining Investigators."""
    shuffled = [player.copy() for player in players]
    random.shuffle(shuffled)

    shuffled[0]["role"] = "Holder"
    shuffled[1]["role"] = "Helper"

    for player in shuffled[2:]:
        player["role"] = "Investigator"

    return shuffled


def find_player(players, player_id):
    return next(
        (player for player in players if player["player_id"] == player_id),
        None
    )


def contains_word(text, word):
    """Check for a complete word, case-insensitively."""
    return bool(re.search(rf"\b{re.escape(word)}\b", text, re.IGNORECASE))


def get_clue_for_player(room, player_id):
    return next(
        (
            item["clue"] for item in room["clues"]
            if item["player_id"] == player_id
        ),
        None
    )


def build_shortlisted_details(room, shortlisted):
    """Return shortlisted players' exact clues for anonymous display."""
    return [
        {
            "player_id": player_id,
            "clue": get_clue_for_player(room, player_id) or "No clue submitted"
        }
        for player_id in shortlisted
    ]


def eligible_first_voters(room):
    # Holder cannot vote in the first round. Helper and Investigators can.
    return [p for p in room["players"] if p["role"] != "Holder"]


def eligible_investigators(room):
    return [p for p in room["players"] if p["role"] == "Investigator"]


def public_players(room):
    """Do not expose roles or private information in the room lobby."""
    return [
        {
            "player_id": player["player_id"],
            "name": player["name"],
            "is_host": player["player_id"] == room["host_id"],
        }
        for player in room["players"]
    ]


@app.get("/")
def home():
    return {"message": "Welcome to The Mystery Game!", "status": "ok"}


@app.post("/create-room")
def create_room(player_name: str = "Host"):
    """Create a room and register its creator as the host/player 1."""
    room_id = make_id(6)
    while room_id in rooms:
        room_id = make_id(6)

    host_id = make_id(5)
    rooms[room_id] = {
        "players": [
            {
                "player_id": host_id,
                "name": player_name.strip() or "Host",
                "is_host": True,
            }
        ],
        "host_id": host_id,
        "max_players": 10,
        "status": "waiting",
        "phase": "waiting",
        "mystery": None,
        "clues": [],
        "votes": [],
        "final_votes": [],
        "revote_votes": [],
        "shortlisted": [],
        "shortlisted_details": [],
        "tied_players": [],
        "first_vote_results": None,
        "final_vote_results": None,
        "revote_results": None,
        "winner": None,
    }

    return {
        "message": "Room created successfully!",
        "room_id": room_id,
        "player_id": host_id,
        "host_id": host_id,
        "is_host": True,
        "players_count": 1,
        "max_players": 10,
        "status": "waiting",
        "phase": "waiting",
    }


@app.post("/join-room/{room_id}")
def join_room(room_id: str, player_name: str = "Player"):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]

    if room["status"] != "waiting":
        return {"error": "This game has already started!"}

    if len(room["players"]) >= room["max_players"]:
        return {"error": "Room is full!"}

    player_id = make_id(5)
    existing_ids = {p["player_id"] for p in room["players"]}
    while player_id in existing_ids:
        player_id = make_id(5)

    room["players"].append({
        "player_id": player_id,
        "name": player_name.strip() or "Player",
        "is_host": False,
    })

    return {
        "message": "Joined successfully!",
        "room_id": room_id,
        "player_id": player_id,
        "is_host": False,
        "players_count": len(room["players"]),
        "max_players": room["max_players"],
        "status": room["status"],
        "phase": room["phase"],
    }


@app.get("/room/{room_id}")
def get_room(room_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    return {
        "room_id": room_id,
        "players": public_players(room),
        "players_count": len(room["players"]),
        "max_players": room["max_players"],
        "host_id": room["host_id"],
        "status": room["status"],
        "phase": room["phase"],
    }


@app.post("/start-game/{room_id}")
def start_game(room_id: str, player_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]

    # Make retries from the host safe after a successful start.
    if room["status"] == "started":
        if player_id != room["host_id"]:
            return {"error": "Only the host can start this game!"}
        return {
            "message": "The Mystery Game has already started!",
            "room_id": room_id,
            "players_count": len(room["players"]),
            "status": room["status"],
            "phase": room["phase"],
        }

    if room["status"] != "waiting":
        return {"error": "This game has already finished!"}

    if player_id != room["host_id"]:
        return {"error": "Only the host can start this game!"}

    players = room["players"]
    if len(players) < 5:
        return {
            "error": "At least 5 players are required!",
            "players_count": len(players),
            "required_players": 5,
        }

    room["players"] = assign_roles(players)
    room["mystery"] = select_mystery()
    room["status"] = "started"
    room["phase"] = "clues"

    room["clues"] = []
    room["votes"] = []
    room["final_votes"] = []
    room["revote_votes"] = []
    room["shortlisted"] = []
    room["shortlisted_details"] = []
    room["tied_players"] = []
    room["first_vote_results"] = None
    room["final_vote_results"] = None
    room["revote_results"] = None
    room["winner"] = None

    return {
        "message": "The Mystery Game has started!",
        "room_id": room_id,
        "players_count": len(players),
        "status": "started",
        "phase": "clues",
    }


@app.get("/my-role/{room_id}/{player_id}")
def get_my_role(room_id: str, player_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    player = find_player(room["players"], player_id)

    if player is None:
        return {"error": "Player not found!"}

    if room["status"] == "waiting":
        return {
            "status": "waiting",
            "started": False,
            "message": "Waiting for the host to start the game.",
        }

    if room["status"] != "started" or room["mystery"] is None:
        return {
            "status": room["status"],
            "started": False,
            "message": "This game is no longer active.",
        }

    mystery = room["mystery"]
    role = player["role"]

    if role == "Holder":
        return {
            "player_id": player_id,
            "role": role,
            "situation": mystery["situation"],
            "truth": mystery["truth"],
            "secret_word": mystery["secret_word"],
        }

    if role == "Helper":
        holder = next(p for p in room["players"] if p["role"] == "Holder")
        return {
            "player_id": player_id,
            "role": role,
            "situation": mystery["situation"],
            "holder_id": holder["player_id"],
            "banned_word": mystery["secret_word"],
        }

    return {
        "player_id": player_id,
        "role": role,
        "situation": mystery["situation"],
    }


@app.get("/holder-clue/{room_id}/{player_id}")
def get_holder_clue(room_id: str, player_id: str):
    """Only the Helper can request the Holder's clue."""
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room["status"] != "started":
        return {
            "submitted": False,
            "message": "The game has not started yet.",
        }

    player = find_player(room["players"], player_id)
    if player is None:
        return {"error": "Player not found!"}

    if player["role"] != "Helper":
        return {"error": "Only the Helper can view the Holder's clue!"}

    holder = next(p for p in room["players"] if p["role"] == "Holder")
    holder_clue = get_clue_for_player(room, holder["player_id"])

    if holder_clue is None:
        return {
            "submitted": False,
            "holder_id": holder["player_id"],
            "message": "Waiting for the Holder to submit their clue.",
        }

    return {
        "submitted": True,
        "holder_id": holder["player_id"],
        "clue": holder_clue,
    }


@app.post("/submit-clue/{room_id}/{player_id}")
def submit_clue(room_id: str, player_id: str, clue: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room["status"] != "started":
        return {"error": "Game has not started!"}

    if room["phase"] != "clues":
        return {"error": "Clue submission has ended!"}

    if not clue or not clue.strip():
        return {"error": "Clue cannot be empty!"}

    player = find_player(room["players"], player_id)
    if player is None:
        return {"error": "Player not found!"}

    if get_clue_for_player(room, player_id) is not None:
        return {"error": "You have already submitted your clue!"}

    secret_word = room["mystery"]["secret_word"]

    # Holder can submit at any time, even if other players submitted first.
    if player["role"] == "Holder":
        if not contains_word(clue, secret_word):
            return {"error": "Your clue must contain the secret word!"}

    # Helper waits only for the Holder and must not use the banned word.
    elif player["role"] == "Helper":
        holder = next(p for p in room["players"] if p["role"] == "Holder")
        if get_clue_for_player(room, holder["player_id"]) is None:
            return {
                "error": "Wait for the Holder to submit their clue first!"
            }
        if contains_word(clue, secret_word):
            return {"error": "Your clue cannot contain the banned word!"}

    # Investigators may submit independently.
    elif player["role"] == "Investigator":
        pass

    room["clues"].append({
        "player_id": player_id,
        "clue": clue.strip(),
    })

    if len(room["clues"]) == len(room["players"]):
        room["phase"] = "first_voting"

    return {
        "message": "Clue received successfully!",
        "player_id": player_id,
        "clue": clue.strip(),
        "clues_received": len(room["clues"]),
        "required_clues": len(room["players"]),
        "phase": room["phase"],
    }


@app.get("/clues/{room_id}")
def get_clues(room_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room["status"] != "started":
        return {"error": "Game has not started!"}

    if len(room["clues"]) < len(room["players"]):
        return {
            "message": "Waiting for all players to submit their clues!",
            "total_clues": len(room["clues"]),
            "required_clues": len(room["players"]),
            "phase": room["phase"],
        }

    return {
        "room_id": room_id,
        "total_clues": len(room["clues"]),
        "clues": room["clues"],
        "evidence": room["mystery"]["evidence"],
        "phase": room["phase"],
    }


@app.post("/vote/{room_id}/{player_id}")
def vote(room_id: str, player_id: str, target_player_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room["status"] != "started":
        return {"error": "Game has not started!"}
    if room["phase"] != "first_voting":
        return {"error": "First voting is not active!"}

    voter = find_player(room["players"], player_id)
    if voter is None:
        return {"error": "Player not found!"}
    if voter["role"] == "Holder":
        return {"error": "Holder cannot vote!"}

    if find_player(room["players"], target_player_id) is None:
        return {"error": "Suspect not found!"}

    if any(v["voter_id"] == player_id for v in room["votes"]):
        return {"error": "You have already voted!"}

    room["votes"].append({
        "voter_id": player_id,
        "target_id": target_player_id,
    })

    return {
        "message": "Vote submitted successfully!",
        "votes_received": len(room["votes"]),
        "votes_required": len(eligible_first_voters(room)),
    }


@app.get("/vote-results/{room_id}")
def get_vote_results(room_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room.get("first_vote_results") is not None:
        return room["first_vote_results"]

    if room["status"] != "started" or room["phase"] != "first_voting":
        return {"error": "First voting is not active!"}

    eligible = eligible_first_voters(room)
    votes = room["votes"]
    if len(votes) < len(eligible):
        return {
            "message": "Waiting for all eligible players to vote!",
            "votes_received": len(votes),
            "votes_required": len(eligible),
            "complete": False,
        }

    counts = {p["player_id"]: 0 for p in room["players"]}
    for vote_item in votes:
        if vote_item["target_id"] in counts:
            counts[vote_item["target_id"]] += 1

    # Shortlist the top three vote-getters, including ties at third place.
    positive_counts = sorted(
        (count for count in counts.values() if count > 0),
        reverse=True,
    )
    if len(positive_counts) >= 3:
        cutoff = positive_counts[2]
    elif positive_counts:
        cutoff = positive_counts[-1]
    else:
        cutoff = 0

    shortlisted = [
        player_id for player_id, count in counts.items()
        if count > 0 and count >= cutoff
    ]

    room["shortlisted"] = shortlisted
    room["shortlisted_details"] = build_shortlisted_details(room, shortlisted)

    holder = next(p for p in room["players"] if p["role"] == "Holder")

    if holder["player_id"] not in shortlisted:
        room["status"] = "finished"
        room["phase"] = "finished"
        room["winner"] = "Holder and Helper"
        result = {
            "message": "Holder was not shortlisted!",
            "shortlisted": shortlisted,
            "shortlisted_details": room["shortlisted_details"],
            "winner": room["winner"],
            "truth": room["mystery"]["truth"],
            "vote_counts": counts,
            "complete": True,
        }
    else:
        room["phase"] = "final_voting"
        result = {
            "message": "Holder is shortlisted! Final voting begins.",
            "shortlisted": shortlisted,
            "shortlisted_details": room["shortlisted_details"],
            "next_phase": "final_voting",
            "vote_counts": counts,
            "complete": True,
        }

    room["first_vote_results"] = result
    return result


@app.post("/final-vote/{room_id}/{player_id}")
def final_vote(room_id: str, player_id: str, target_player_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room["status"] != "started" or room["phase"] != "final_voting":
        return {"error": "Final voting is not active!"}

    voter = find_player(room["players"], player_id)
    if voter is None:
        return {"error": "Player not found!"}
    if voter["role"] != "Investigator":
        return {"error": "Only Investigators can vote!"}
    if target_player_id not in room["shortlisted"]:
        return {"error": "You can only vote for shortlisted players!"}
    if any(v["voter_id"] == player_id for v in room["final_votes"]):
        return {"error": "You have already voted!"}

    room["final_votes"].append({
        "voter_id": player_id,
        "target_id": target_player_id,
    })

    return {
        "message": "Final vote submitted successfully!",
        "votes_received": len(room["final_votes"]),
        "votes_required": len(eligible_investigators(room)),
    }


@app.get("/final-results/{room_id}")
def get_final_results(room_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room.get("final_vote_results") is not None:
        return room["final_vote_results"]

    if room["status"] != "started" or room["phase"] != "final_voting":
        return {"error": "Final voting is not active!"}

    investigators = eligible_investigators(room)
    votes = room["final_votes"]
    if len(votes) < len(investigators):
        return {
            "message": "Waiting for all Investigators to vote!",
            "votes_received": len(votes),
            "votes_required": len(investigators),
            "complete": False,
        }

    counts = {player_id: 0 for player_id in room["shortlisted"]}
    for vote_item in votes:
        if vote_item["target_id"] in counts:
            counts[vote_item["target_id"]] += 1

    highest = max(counts.values()) if counts else 0
    top_players = [
        player_id for player_id, count in counts.items()
        if count == highest
    ]

    holder = next(p for p in room["players"] if p["role"] == "Holder")

    if len(top_players) > 1:
        room["phase"] = "revote"
        room["tied_players"] = top_players
        result = {
            "message": "There is a tie! A revote is required.",
            "tied_players": top_players,
            "vote_counts": counts,
            "next_phase": "revote",
            "complete": True,
        }
    else:
        winner = (
            "Investigators"
            if top_players and top_players[0] == holder["player_id"]
            else "Holder and Helper"
        )
        room["status"] = "finished"
        room["phase"] = "finished"
        room["winner"] = winner
        result = {
            "message": "The Mystery Game has ended!",
            "winner": winner,
            "vote_counts": counts,
            "truth": room["mystery"]["truth"],
            "complete": True,
        }

    room["final_vote_results"] = result
    return result


@app.post("/revote/{room_id}/{player_id}")
def submit_revote(room_id: str, player_id: str, target_player_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room["status"] != "started" or room["phase"] != "revote":
        return {"error": "Revote is not active!"}

    voter = find_player(room["players"], player_id)
    if voter is None:
        return {"error": "Player not found!"}
    if voter["role"] != "Investigator":
        return {"error": "Only Investigators can vote!"}
    if target_player_id not in room["tied_players"]:
        return {"error": "You can only vote for tied players!"}
    if any(v["voter_id"] == player_id for v in room["revote_votes"]):
        return {"error": "You have already voted in the revote!"}

    room["revote_votes"].append({
        "voter_id": player_id,
        "target_id": target_player_id,
    })

    return {
        "message": "Revote submitted successfully!",
        "votes_received": len(room["revote_votes"]),
        "votes_required": len(eligible_investigators(room)),
    }


@app.get("/revote-results/{room_id}")
def get_revote_results(room_id: str):
    if room_id not in rooms:
        return {"error": "Room not found!"}

    room = rooms[room_id]
    if room.get("revote_results") is not None:
        return room["revote_results"]

    if room["status"] != "started" or room["phase"] != "revote":
        return {"error": "Revote is not active!"}

    investigators = eligible_investigators(room)
    votes = room["revote_votes"]
    if len(votes) < len(investigators):
        return {
            "message": "Waiting for all Investigators to vote!",
            "votes_received": len(votes),
            "votes_required": len(investigators),
            "complete": False,
        }

    tied = room["tied_players"]
    counts = {player_id: 0 for player_id in tied}
    for vote_item in votes:
        if vote_item["target_id"] in counts:
            counts[vote_item["target_id"]] += 1

    highest = max(counts.values()) if counts else 0
    winners = [
        player_id for player_id, count in counts.items()
        if count == highest
    ]

    holder = next(p for p in room["players"] if p["role"] == "Holder")

    if len(winners) > 1:
        winner = "Holder and Helper"
    elif winners and winners[0] == holder["player_id"]:
        winner = "Investigators"
    else:
        winner = "Holder and Helper"

    room["status"] = "finished"
    room["phase"] = "finished"
    room["winner"] = winner

    result = {
        "message": "The Mystery Game has ended!",
        "winner": winner,
        "vote_counts": counts,
        "truth": room["mystery"]["truth"],
        "complete": True,
    }
    room["revote_results"] = result
    return result
