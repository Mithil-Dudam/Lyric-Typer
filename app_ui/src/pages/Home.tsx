import api from "../Api";
import { useEffect, useState, useRef } from "react";
    // Track start time and WPM (moved inside Home)

function Home(){
    // User input for custom song/artist
    const [customSong, setCustomSong] = useState("");
    const [customArtist, setCustomArtist] = useState("");

    // Track start time and WPM (must be inside Home)
    const [startTime, setStartTime] = useState<number | null>(null);
    const [wpm, setWpm] = useState<number>(0);
    // Remove timer selection
    const [testStarted, setTestStarted] = useState<boolean>(false);
    const [testEnded, setTestEnded] = useState<boolean>(false);
    const [finalStats, setFinalStats] = useState<{wpm:number, accuracy:number, correct:number, total:number} | null>(null);

    const [error,setError] = useState<string|null>(null)
    const [spinner,setSpinner] = useState<boolean>(false)
    const [lyrics, setLyrics] = useState("");
    const [songName, setSongName] = useState<string>("");
    const [artist, setArtist] = useState<string>("");
    const [inputLyric, setInputLyric] = useState("");
    const [currentWordIndex, setCurrentWordIndex] = useState(0);
    const [typedWords, setTypedWords] = useState<string[]>([]);

    const getLyrics = async () => {
        setError(null)
        setSpinner(true)
        const formData = new FormData();
        if(customSong && customArtist){
            formData.append("song_choice", customSong);
            formData.append("artist_choice", customArtist);
        }
        try{
            let response;
            if (customSong && customArtist) {
                response = await api.post("/get-lyrics", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            } else {
                response = await api.post("/get-lyrics");
            }
            if(response.status === 200){
                setLyrics(response.data.lyrics)
                setSongName(response.data.songName || "")
                setArtist(response.data.artist || "")
                setSpinner(false)
                setCustomArtist("")
                setCustomSong("")
            }
        }catch(error:any){
            if(error.response){
                setError(error.response.data.detail)
            }else{
                setError("Failed to fetch lyrics")
            }
        }
        finally{
            setSpinner(false)
        }
    }

    // Removed auto-fetch on page load. Lyrics are fetched only when user clicks a button.

    // End test if user pauses for 3 seconds
    useEffect(() => {
        if (!testStarted || testEnded) return;
        if (inputLyric.length > 0 || typedWords.length > 0) {
            const timeout = setTimeout(() => {
                setTestEnded(true);
            }, 3000);
            return () => clearTimeout(timeout);
        }
    }, [inputLyric, typedWords, testStarted, testEnded]);

    // Calculate final stats when test ends
    useEffect(() => {
        if (testEnded && startTime !== null) {
            // Flatten lyrics
            const lyricLines = lyrics.split("\n");
            let flatWords: string[] = [];
            lyricLines.forEach(line => {
                flatWords = flatWords.concat((line.match(/[^\s]+/g) || []));
            });
            // Count correct words
            let correct = 0;
            for (let i = 0; i < typedWords.length; i++) {
                if (typedWords[i] && typedWords[i] === flatWords[i]) correct++;
            }
            const total = typedWords.length;
            const elapsedMinutes = (Date.now() - startTime) / 60000;
            const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
            const wpmFinal = elapsedMinutes > 0 ? Math.round(total / elapsedMinutes) : 0;
            setFinalStats({wpm: wpmFinal, accuracy, correct, total});
        } else {
            setFinalStats(null);
        }
    }, [testEnded, startTime, lyrics, typedWords]);


    const lyricsContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Scroll the underlined word into view
        const container = lyricsContainerRef.current;
        if (container) {
            const el = container.querySelector('.current-word');
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
            }
        }
    }, [currentWordIndex, inputLyric]);

    const renderLyrics = () => {
        // Split lyrics into lines, then words (preserve punctuation)
        const lyricLines = lyrics.split("\n");
        let wordIdx = 0;
        // Use regex to split on spaces but keep punctuation attached to words
        const splitLineToWords = (line: string) => line.match(/[^\s]+/g) || [];
        return (
            <div ref={lyricsContainerRef} className="flex flex-col gap-2 h-full overflow-auto">
                {lyricLines.map((line, lineIdx) => {
                    const words = splitLineToWords(line);
                    return (
                        <div key={lineIdx} className="flex flex-wrap gap-2">
                            {words.map((word) => {
                                // For each word, use wordIdx for global index
                                if (typedWords[wordIdx] !== undefined) {
                                    const typed = typedWords[wordIdx] || "";
                                    const isCurrent = wordIdx === currentWordIndex;
                                    const underline = isCurrent ? "underline underline-offset-4 current-word" : "";
                                    // Only green if exact match, else red
                                    const wordColor = (typed === word) ? "text-green-600" : "text-red-600";
                                    const wordSpan = (
                                        <span key={wordIdx} className={`text-2xl ${underline} ${wordColor}`}>
                                            {/* Show typed letters and compare to expected word */}
                                            {word.split("").map((char, cidx) => {
                                                let charClass = "text-black";
                                                if (typed[cidx] !== undefined) {
                                                    charClass = typed[cidx] === char ? "text-green-600" : "text-red-600";
                                                } else {
                                                    // If user missed letters, show them in yellow and underline
                                                    charClass = "text-yellow-500 underline decoration-yellow-500 decoration-2";
                                                }
                                                return <span key={cidx} className={charClass}>{char}</span>;
                                            })}
                                            {/* If extra characters, show them in red */}
                                            {typed.length > word.length && (
                                                <span className="text-red-600">{typed.slice(word.length)}</span>
                                            )}
                                        </span>
                                    );  
                                    wordIdx++;
                                    return wordSpan;
                                }
                                // Always underline the current word, even if inputLyric is empty
                                if (wordIdx === currentWordIndex) {
                                    const wordSpan = (
                                        <span key={wordIdx} className="text-2xl underline underline-offset-4 current-word">
                                            {word.split("").map((char, cidx) => {
                                                let charClass = "text-black";
                                                if (inputLyric[cidx] !== undefined) {
                                                    charClass = inputLyric[cidx] === char ? "text-green-600" : "text-red-600";
                                                } else {
                                                    charClass = "text-yellow-500 underline";
                                                }
                                                return <span key={cidx} className={charClass}>{char}</span>;
                                            })}
                                            {/* If extra characters, show them in red */}
                                            {inputLyric.length > word.length && (
                                                <span className="text-red-600">{inputLyric.slice(word.length)}</span>
                                            )}
                                        </span>
                                    );
                                    wordIdx++;
                                    return wordSpan;
                                }
                                // Untyped words
                                const wordSpan = (
                                    <span key={wordIdx} className="text-black text-2xl">{word}</span>
                                );
                                wordIdx++;
                                return wordSpan;
                            })}
                        </div>
                    );
                })}
            </div>
        );
    }

    // Handle input change and spacebar
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (testEnded) return;
        const value = e.target.value;
        // Start timer on first input
        if (!testStarted && value.length > 0) {
            setTestStarted(true);
            setStartTime(Date.now());
        }
        // Get expected word length
        const lyricLines = lyrics.split("\n");
        let flatWords: string[] = [];
        lyricLines.forEach(line => {
            flatWords = flatWords.concat((line.match(/[^\s]+/g) || []));
        });
        const expectedWord = flatWords[currentWordIndex] || "";
        const maxLen = expectedWord.length + 5; // allow a small buffer for mistakes
        if (value.length <= maxLen) {
            setInputLyric(value);
        }
    };

    // Handle backspace to previous word and seamless transition between lines
    const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (testEnded) return;
        // Get the expected word
        const lyricLines = lyrics.split("\n");
        let flatWords: string[] = [];
        lyricLines.forEach(line => {
            flatWords = flatWords.concat((line.match(/[^\s]+/g) || []));
        });
        const expectedWord = flatWords[currentWordIndex] || "";

        if (e.key === " " && inputLyric.length > 0) {
            // Move to next word regardless of correctness
            const word = inputLyric.trim();
            setTypedWords(prev => {
                const updated = [...prev];
                updated[currentWordIndex] = word;
                return updated;
            });
            // Find the next non-empty word index
            let nextIdx = currentWordIndex + 1;
            while (nextIdx < flatWords.length && flatWords[nextIdx].trim() === "") {
                nextIdx++;
            }
            setCurrentWordIndex(nextIdx);
            setInputLyric("");

            // Update WPM
            if (startTime !== null) {
                const elapsedMinutes = (Date.now() - startTime) / 60000;
                const wordsTyped = typedWords.length + 1; // +1 for current word
                setWpm(Math.round(wordsTyped / elapsedMinutes));
            }

            // End test if last word reached
            if (nextIdx >= flatWords.length) {
                setTestEnded(true);
            }

            e.preventDefault();
        } else if (e.key === "Backspace" && inputLyric.length === 0 && currentWordIndex > 0) {
            // Backspace at empty input, go to previous word
            setCurrentWordIndex(currentWordIndex - 1);
            setInputLyric(typedWords[currentWordIndex - 1] || "");
            setTypedWords(prev => {
                const updated = [...prev];
                updated.splice(currentWordIndex - 1, 1);
                return updated;
            });
            e.preventDefault();
        }
    };

    return(
        <div className="min-h-screen w-full bg-gradient-to-br from-gray-100 via-blue-100 to-gray-300 flex flex-col items-center justify-start font-sans">
            <header className="w-full py-8 mb-4 bg-white/90 shadow-lg rounded-b-3xl">
                <h1 className="text-5xl font-extrabold text-center text-blue-700 tracking-tight drop-shadow-lg">Lyric Typer</h1>
                <p className="text-center text-lg text-gray-600 mt-2">Type the lyrics and test your speed & accuracy!</p>
            </header>
            <main className="flex flex-col items-center w-full px-4">
                {spinner && (
                    <div className="flex flex-col items-center justify-center mt-16">
                        <svg
                            className="animate-spin h-8 w-8 text-blue-500"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                            ></circle>
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v8H4z"
                            ></path>
                        </svg>
                        <p className="mt-4 text-blue-700 text-lg font-semibold">Fetching Lyrics...</p>
                    </div>
                )}
                {/* Song title and artist card always looks the same; button replaced by WPM when typing starts */}
                {!lyrics && (
                    <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center mt-10">
                        {!testStarted && !testEnded && (!lyrics || lyrics.length === 0) ? (
                            <div className="w-full bg-white/90 rounded-2xl shadow-xl px-10 py-8 flex flex-col items-center gap-6">
                                <div className="w-full flex flex-row items-center gap-4">
                                    <input
                                        type="text"
                                        className="flex-1 h-14 px-4 rounded-xl border border-gray-300 text-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all duration-150 bg-gray-50"
                                        placeholder="Song Title (optional)"
                                        value={customSong}
                                        onChange={e => setCustomSong(e.target.value)}
                                    />
                                    <input
                                        type="text"
                                        className="flex-1 h-14 px-4 rounded-xl border border-gray-300 text-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all duration-150 bg-gray-50"
                                        placeholder="Artist (optional)"
                                        value={customArtist}
                                        onChange={e => setCustomArtist(e.target.value)}
                                    />
                                </div>
                                <button
                                    className="w-full h-14 mt-4 rounded-xl bg-blue-500 text-white text-lg font-bold shadow-lg hover:bg-blue-600 transition-all duration-150"
                                    onClick={() => {
                                        setTestStarted(false);
                                        setStartTime(null);
                                        setTestEnded(false);
                                        setInputLyric("");
                                        setCurrentWordIndex(0);
                                        setTypedWords([]);
                                        setWpm(0);
                                        setFinalStats(null);
                                        getLyrics();
                                    }}
                                    disabled={spinner}
                                >
                                    Fetch Lyrics
                                </button>
                                <div className="w-full flex items-center justify-center my-2">
                                    <span className="text-gray-400 font-semibold text-lg">or</span>
                                </div>
                                <button
                                    className="w-full h-14 rounded-xl bg-blue-500 text-white text-lg font-bold shadow-lg hover:bg-blue-600 transition-all duration-150"
                                    onClick={() => {
                                        setTestStarted(false);
                                        setStartTime(null);
                                        setTestEnded(false);
                                        setInputLyric("");
                                        setCurrentWordIndex(0);
                                        setTypedWords([]);
                                        setWpm(0);
                                        setFinalStats(null);
                                        setCustomSong("");
                                        setCustomArtist("");
                                        getLyrics();
                                    }}
                                    disabled={spinner}
                                >
                                    Generate Random
                                </button>
                            </div>
                        ) : (
                            <span className="h-14 px-6 flex items-center justify-center rounded-lg bg-blue-50 text-gray-700 text-lg font-semibold shadow">WPM: {wpm}</span>
                        )}
                    </div>
                )}
                {lyrics && (
                    <div className="w-full max-w-3xl mx-auto mt-8">
                        {/* Song name and artist card always visible after lyrics are fetched */}
                        {(songName || artist) && lyrics.length > 0 && (
                            <div className="flex flex-row items-center justify-center bg-white/80 rounded-xl shadow px-8 h-14 mb-6 gap-6">
                                <span className="text-xl font-bold text-blue-700">{songName}</span>
                                <span className="text-xl text-gray-500 italic font-medium">{artist}</span>
                                {!testEnded && testStarted && (
                                    <span className="text-xl font-semibold text-blue-600 bg-blue-100 rounded-lg px-4 py-1 shadow">WPM: {wpm}</span>
                                )}
                            </div>
                        )}
                        {/* Lyrics display */}
                        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-300 h-[350px] overflow-auto">
                            {renderLyrics()}
                        </div>
                        {/* Input box during test */}
                        {!testEnded && (
                            <div className="w-full mt-8">
                                <input
                                    type="text"
                                    className="w-full text-2xl px-4 py-3 rounded-xl border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 shadow-md text-gray-700 transition-all duration-150 outline-none"
                                    disabled={spinner || testEnded}
                                    value={inputLyric}
                                    onChange={handleInputChange}
                                    onKeyDown={handleInputKeyDown}
                                    autoFocus
                                    placeholder={spinner ? "Loading..." : "Type the next word here..."}
                                />
                            </div>
                        )}
                        {/* Final WPM, accuracy, and summary after test ends */}
                        {testEnded && (
                            <div className="flex flex-col items-center mt-8 gap-6 bg-gradient-to-br from-blue-50 via-gray-100 to-blue-100 rounded-2xl shadow-xl p-10 border border-blue-200">
                                <span className="text-4xl font-extrabold text-blue-700 drop-shadow mb-2">🎉 Test Complete!</span>
                                <div className="flex flex-col items-center gap-2">
                                    <span className="text-2xl text-gray-800">Final <span className="font-bold text-blue-600">WPM</span>: <span className="font-bold text-blue-700">{finalStats?.wpm ?? wpm}</span></span>
                                    <span className="text-2xl text-gray-800">Accuracy: <span className="font-bold text-green-600">{finalStats?.accuracy ?? 0}%</span></span>
                                </div>
                                <div className="w-full max-w-md bg-white rounded-xl shadow p-6 mt-4">
                                    <h2 className="text-xl font-semibold text-blue-700 mb-2">Summary</h2>
                                    <ul className="text-lg text-gray-700 list-disc list-inside">
                                        <li>Words Typed: <span className="font-bold">{finalStats?.total ?? typedWords.length}</span></li>
                                        <li>Correct Words: <span className="font-bold text-green-600">{finalStats?.correct ?? 0}</span></li>
                                        <li>Incorrect Words: <span className="font-bold text-red-600">{(finalStats?.total ?? typedWords.length) - (finalStats?.correct ?? 0)}</span></li>
                                        <li>Test Duration: <span className="font-bold">{
                                            finalStats && startTime ? (() => {
                                                const totalSec = Math.floor((Date.now() - startTime) / 1000);
                                                const min = Math.floor(totalSec / 60);
                                                const sec = totalSec % 60;
                                                return `${min > 0 ? min + 'm ' : ''}${sec}s`;
                                            })() : "-"
                                        }</span></li>
                                    </ul>
                                </div>
                                <button
                                    className="px-8 py-3 rounded-xl bg-blue-600 text-white font-bold shadow-lg hover:bg-blue-700 transition mt-6 text-lg"
                                    onClick={() => {
                                        setTestStarted(false);
                                        setStartTime(null);
                                        setTestEnded(false);
                                        setInputLyric("");
                                        setCurrentWordIndex(0);
                                        setTypedWords([]);
                                        setWpm(0);
                                        setFinalStats(null);
                                        setLyrics("");
                                    }}
                                    disabled={spinner}
                                >
                                    New Test
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    )
}

export default Home;