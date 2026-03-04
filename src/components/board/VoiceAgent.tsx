import { Mic, Speaker, Square } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Row } from "../../types/board";
import { isBigRock, statusTone, toText } from "../../types/board";

type RecognitionResultEvent = Event & {
  results: SpeechRecognitionResultList;
  resultIndex: number;
};

type RecognitionErrorEvent = Event & { error?: string };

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

interface Props {
  rows: Row[];
  onUpdateRow: (rowId: string, key: string, value: unknown) => void;
}

const STATUS_SYNONYMS: Record<string, string> = {
  done: "Done",
  complete: "Done",
  completed: "Done",
  cancelled: "Cancelled",
  canceled: "Cancelled",
  blocked: "On Hold",
  "on hold": "On Hold",
  "in progress": "In Progress",
  started: "In Progress",
  working: "In Progress",
  "not started": "Not Started",
};

function getSpeechCtor(): BrowserSpeechCtor | null {
  const withSpeech = window as Window & {
    SpeechRecognition?: BrowserSpeechCtor;
    webkitSpeechRecognition?: BrowserSpeechCtor;
  };
  return withSpeech.SpeechRecognition ?? withSpeech.webkitSpeechRecognition ?? null;
}

function nameForRow(row: Row): string {
  return toText(row.bigRocks || row.milestone || row.description || row.id);
}

function normalizeStatus(value: string): string {
  const normalized = value.toLowerCase().trim();
  return STATUS_SYNONYMS[normalized] ?? value;
}

function summarize(rows: Row[]): string {
  const total = rows.length;
  const done = rows.filter((row) => statusTone(row.status) === "done" || statusTone(row.statusFromPillarLead) === "done").length;
  const active = rows.filter((row) => statusTone(row.status) === "working").length;
  const blocked = rows.filter((row) => statusTone(row.status) === "stuck" || statusTone(row.statusFromPillarLead) === "stuck").length;
  return `Summary: ${total} total items, ${done} done, ${active} in progress, and ${blocked} blocked/cancelled.`;
}

function findRow(rows: Row[], name: string): Row | null {
  const normalizedTarget = name.toLowerCase().trim();
  if (!normalizedTarget) return null;
  const exact = rows.find((row) => nameForRow(row).toLowerCase() === normalizedTarget);
  if (exact) return exact;
  return (
    rows.find((row) => nameForRow(row).toLowerCase().includes(normalizedTarget)) ??
    rows.find((row) => normalizedTarget.includes(nameForRow(row).toLowerCase())) ??
    null
  );
}

export default function VoiceAgent({ rows, onUpdateRow }: Props) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const lowercasedNames = useMemo(() => rows.map((row) => nameForRow(row).toLowerCase()), [rows]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const speak = (text: string) => {
    setResponse(text);
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  };

  const runCommand = (spokenText: string) => {
    const command = spokenText.toLowerCase().trim();
    if (!command) return;

    if (command.includes("how many blocked") || command.includes("how many at risk")) {
      const blockedCount = rows.filter((row) => {
        const status = statusTone(row.status);
        const pillar = statusTone(row.statusFromPillarLead);
        return status === "stuck" || status === "pending" || pillar === "stuck" || pillar === "pending";
      }).length;
      speak(`There are ${blockedCount} blocked or at risk items.`);
      return;
    }

    if (command.includes("how many big rocks")) {
      const count = rows.filter((row) => isBigRock(row.bigRock)).length;
      speak(`There are ${count} big rocks.`);
      return;
    }

    if (command.includes("how many total")) {
      speak(`There are ${rows.length} total items in this tracker.`);
      return;
    }

    const statusLookup = command.match(/^status of (.+)$/);
    if (statusLookup) {
      const row = findRow(rows, statusLookup[1]);
      if (!row) {
        speak(`I could not find an item matching ${statusLookup[1]}.`);
        return;
      }
      const status = toText(row.status || row.statusFromPillarLead || "Not Started");
      speak(`${nameForRow(row)} is currently ${status}.`);
      return;
    }

    const statusUpdate = command.match(/^set (.+) status to (.+)$/);
    if (statusUpdate) {
      const row = findRow(rows, statusUpdate[1]);
      if (!row) {
        speak(`I could not find an item matching ${statusUpdate[1]}.`);
        return;
      }
      const nextStatus = normalizeStatus(statusUpdate[2]);
      onUpdateRow(row.id, "status", nextStatus);
      speak(`Updated ${nameForRow(row)} status to ${nextStatus}.`);
      return;
    }

    const descriptionUpdate = command.match(/^set (.+) description to (.+)$/);
    if (descriptionUpdate) {
      const row = findRow(rows, descriptionUpdate[1]);
      if (!row) {
        speak(`I could not find an item matching ${descriptionUpdate[1]}.`);
        return;
      }
      onUpdateRow(row.id, "description", descriptionUpdate[2].trim());
      speak(`Updated description for ${nameForRow(row)}.`);
      return;
    }

    const ownerUpdate = command.match(/^set (.+) owner to (.+)$/);
    if (ownerUpdate) {
      const row = findRow(rows, ownerUpdate[1]);
      if (!row) {
        speak(`I could not find an item matching ${ownerUpdate[1]}.`);
        return;
      }
      onUpdateRow(row.id, "owner", ownerUpdate[2].trim());
      speak(`Updated owner for ${nameForRow(row)}.`);
      return;
    }

    if (command.includes("list all items") || command.includes("show all")) {
      if (rows.length === 0) {
        speak("No items found in this tracker.");
        return;
      }
      const list = rows.map((row) => nameForRow(row)).join(", ");
      speak(`Items: ${list}`);
      return;
    }

    if (command.includes("summary") || command.includes("overview")) {
      speak(summarize(rows));
      return;
    }

    const maybeName = lowercasedNames.find((name) => command.includes(name));
    if (maybeName) {
      const row = findRow(rows, maybeName);
      if (row) {
        speak(`${nameForRow(row)} is ${toText(row.status || "Not Started")}.`);
        return;
      }
    }

    speak("I heard you, but I couldn't match that command. Try asking for summary, status lookup, or updates.");
  };

  const toggleListening = () => {
    const ctor = getSpeechCtor();
    if (!ctor) {
      setError("Speech recognition is not supported in this browser.");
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
      const text = result?.[0]?.transcript ?? "";
      setTranscript(text);
      if (result?.isFinal) {
        runCommand(text.trim());
      }
    };

    recognition.onerror = (event) => {
      setError(event.error ?? "Unable to process speech command.");
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setTranscript("");
    };

    setError(null);
    setIsListening(true);
    recognition.start();
    recognitionRef.current = recognition;
  };

  return (
    <div className="panel p-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          className={[
            "focus-ring inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition",
            isListening
              ? "border-rose-400/50 bg-rose-500/20 text-rose-100"
              : "border-slate-700 bg-slate-900/70 text-slate-200 hover:border-blue-400/45",
          ].join(" ")}
          onClick={toggleListening}
          type="button"
        >
          {isListening ? (
            <>
              <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-rose-400" />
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
        {transcript && <span className="text-sm text-blue-200">Transcript: {transcript}</span>}
      </div>
      {response && (
        <p className="mt-2 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-2.5 py-1.5 text-sm text-slate-100">
          <Speaker className="h-4 w-4 text-blue-300" />
          {response}
        </p>
      )}
      {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
    </div>
  );
}
