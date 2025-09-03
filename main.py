from fastapi import (
    FastAPI,
    status,
    Form,
    HTTPException,
)
from typing import Optional
from fastapi.middleware.cors import CORSMiddleware

from dotenv import load_dotenv
import os
import lyricsgenius
import random

load_dotenv()

token = os.getenv("GENIUS_ACCESS_TOKEN")

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


genius = lyricsgenius.Genius(token)
genius.remove_section_headers = True
songs = ["Mockingbird", "Lose Yourself", "Rap God", "Stan", "Slim Shady"]


@app.post("/get-lyrics", status_code=status.HTTP_200_OK)
async def get_lyrics(
    artist_choice: Optional[str] = Form(None), song_choice: Optional[str] = Form(None)
):
    if artist_choice and song_choice:
        song = genius.search_song(song_choice, artist_choice)
        if not song:
            raise HTTPException(status_code=404, detail="Song not found")
    else:
        song = genius.search_song(random.choice(songs), "Eminem")
    return {
        "lyrics": song.lyrics,
        "songName": song.title,
        "artist": song.artist,
    }
