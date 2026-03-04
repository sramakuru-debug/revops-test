import { format } from "date-fns";
import { Mic, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createId } from "../types/slate";

type RecognitionResultEvent = Event & {
  results: SpeechRecognitionResultList;
  resultIndex: number;
};

type RecognitionErrorEvent = Event & {
  error?: string;
};

type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type BrowserSpeechCtor = new () => BrowserSpeechRecognition;

interface LogNote {
  id: string;
  content: string;
  type: "text" | "voice";
  createdAt: number;
}

function getSpeechCtor(): BrowserSpeechCtor | null {
  const windowWithSpeech = window as Window & {
    SpeechRecognition?: BrowserSpeechCtor;
    webkitSpeechRecognition?: BrowserSpeechCtor;
  };
  return windowWithSpeech.SpeechRecognition ?? windowWithSpeech.webkitSpeechRecognition ?? null;
}

function Dot({ type }: { type: LogNote["type"] }) {
  const color = type === "voice" ? "bg-violet-400" : "bg-blue-400";
  return <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />;
}

export default function CaptainsLog() {
  const [draft, setDraft] = useState("");
  const [transcript, setTranscript] = useState("");
  const [notes, setNotes] = useState<LogNote[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const addNote = (content: string, type: LogNote["type"]) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    setNotes((prev) => [{ id: createId("log"), content: trimmed, type, createdAt: Date.now() }, ...prev]);
  };

  const saveDraft = () => {
    addNote(draft, "text");
    setDraft("");
  };

  const toggleVoice = () => {
    const ctor = getSpeechCtor();
    if (!ctor) {
      setSpeechError("Speech recognition is not supported in this browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new ctor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      const result = event.results[event.resultIndex];
      const text = result?.[0]?.transcript?.trim() ?? "";
      setTranscript(text);
      if (result?.isFinal && text) {
        addNote(text, "voice");
        setTranscript("");
      }
    };

    recognition.onerror = (event) => {
      setSpeechError(event.error ?? "Unable to capture voice note.");
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    setSpeechError(null);
    setIsListening(true);
    recognition.start();
    recognitionRef.current = recognition;
  };

  return (
    <section className="panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="focus-ring h-10 min-w-[260px] flex-1 rounded-lg border border-slate-700 bg-slate-900/70 px-3 text-sm text-slate-100 placeholder:text-slate-500"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") saveDraft();
          }}
          placeholder="Write a note and hit Enter..."
          value={draft}
        />
        <button
          className={[
            "focus-ring inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition",
            isListening
              ? "border-rose-400/60 bg-rose-500/20 text-rose-100"
              : "border-slate-700 bg-slate-900/70 text-slate-200 hover:border-blue-400/50",
          ].join(" ")}
          onClick={toggleVoice}
          type="button"
        >
          {isListening ? (
            <>
              <span className="inline-flex h-2 w-2 animate-ping rounded-full bg-rose-400" />
              <Square className="h-4 w-4" />
              Stop
            </>
          ) : (
            <>
              <Mic className="h-4 w-4" />
              Voice
            </>
          )}
        </button>
      </div>
      {transcript && <p className="mt-2 text-sm text-blue-200">Listening: {transcript}</p>}
      {speechError && <p className="mt-2 text-sm text-rose-300">{speechError}</p>}

      <div className="mt-4 space-y-2">
        {notes.length === 0 && <p className="text-sm text-slate-500">No notes yet.</p>}
        {notes.map((note) => (
          <article
            key={note.id}
            className="group flex items-start gap-3 rounded-xl border border-slate-800/85 bg-slate-900/50 px-3 py-2.5"
          >
            <Dot type={note.type} />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-100">{note.content}</p>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                <span>{format(note.createdAt, "MMM d, h:mm a")}</span>
                {note.type === "voice" && (
                  <span className="badge border border-violet-400/30 bg-violet-500/20 text-violet-100">Voice</span>
                )}
              </div>
            </div>
            <button
              className="focus-ring invisible inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 text-slate-400 transition hover:text-rose-200 group-hover:visible"
              onClick={() => setNotes((prev) => prev.filter((entry) => entry.id !== note.id))}
              title="Delete note"
              type="button"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
