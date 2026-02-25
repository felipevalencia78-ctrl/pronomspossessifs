import React, { useEffect, useMemo, useState } from "react";

// =====================================================
// App Grammaire FLE — LES PRONOMS POSSESSIFS
// - Fond dégradé + carte centrée (plein écran)
// - 20 questions + feedback immédiat
// - Boutons : Accueil (sans perdre la progression), Précédent, Suivant
// - Rappel express (modal)
// - Écran final : Score + XP + Revoir les réponses (modal scroll)
// - Progression sauvegardée (localStorage)
// - Questions + options mélangées à chaque nouvelle session
// =====================================================

type Question = {
  id: string;
  type: string;
  prompt: string; // "Phrase → Phrase à compléter"
  options: string[];
  correct: string;
  explanation: string;
  tip?: string;
};

type AnswersMap = Record<string, string>; // questionId -> chosen option

const STORAGE_KEY = "possessifs-progress-v1";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalizeApostrophe(s: string): string {
  return String(s ?? "").replaceAll("'", "’");
}

function splitPrompt(prompt: string): { before: string; after: string } {
  const raw = String(prompt ?? "");
  const parts = raw.split("→");
  if (parts.length < 2) return { before: raw.trim(), after: "" };
  return { before: parts[0].trim(), after: parts.slice(1).join("→").trim() };
}

const QUESTIONS: Question[] = [
  {
    id: "q1",
    type: "Masculin singulier",
    prompt: "C’est mon livre. → C’est ___ .",
    options: ["le mien", "la mienne", "les miens"],
    correct: "le mien",
    explanation: "‘Livre’ est masculin singulier → le mien.",
    tip: "m.s. → le mien / le tien / le sien",
  },
  {
    id: "q2",
    type: "Féminin singulier",
    prompt: "C’est ma voiture. → C’est ___ .",
    options: ["la mienne", "le mien", "les miennes"],
    correct: "la mienne",
    explanation: "‘Voiture’ est féminin singulier → la mienne.",
    tip: "f.s. → la mienne / la tienne / la sienne",
  },
  {
    id: "q3",
    type: "Masculin pluriel",
    prompt: "Ce sont mes amis. → Ce sont ___ !",
    options: ["les miens", "la mienne", "le mien"],
    correct: "les miens",
    explanation: "‘Amis’ est masculin pluriel → les miens.",
    tip: "m.pl. → les miens / les tiens / les siens",
  },
  {
    id: "q4",
    type: "Féminin pluriel",
    prompt: "Ce sont mes clés. → Ce sont ___ .",
    options: ["les miennes", "les miens", "la mienne"],
    correct: "les miennes",
    explanation: "‘Clés’ est féminin pluriel → les miennes.",
    tip: "f.pl. → les miennes / les tiennes / les siennes",
  },
  {
    id: "q5",
    type: "Masculin singulier",
    prompt: "C’est ton stylo. → C’est ___ .",
    options: ["le tien", "la tienne", "les tiens"],
    correct: "le tien",
    explanation: "‘Stylo’ est masculin singulier → le tien.",
  },
  {
    id: "q6",
    type: "Féminin singulier",
    prompt: "C’est ta chaise. → C’est ___ .",
    options: ["la tienne", "le tien", "les tiennes"],
    correct: "la tienne",
    explanation: "‘Chaise’ est féminin singulier → la tienne.",
  },
  {
    id: "q7",
    type: "Masculin pluriel",
    prompt: "Ce sont tes frères. → Ce sont ___ .",
    options: ["les tiens", "les tiennes", "le tien"],
    correct: "les tiens",
    explanation: "‘Frères’ est masculin pluriel → les tiens.",
  },
  {
    id: "q8",
    type: "Féminin pluriel",
    prompt: "Ce sont tes sœurs. → Ce sont ___ .",
    options: ["les tiennes", "les tiens", "la tienne"],
    correct: "les tiennes",
    explanation: "‘Sœurs’ est féminin pluriel → les tiennes.",
  },
  {
    id: "q9",
    type: "Masculin singulier",
    prompt: "C’est son passeport. → C’est ___ .",
    options: ["le sien", "la sienne", "les siens"],
    correct: "le sien",
    explanation: "‘Passeport’ est masculin singulier → le sien.",
  },
  {
    id: "q10",
    type: "Féminin singulier",
    prompt: "C’est sa valise. → C’est ___ .",
    options: ["la sienne", "le sien", "les siennes"],
    correct: "la sienne",
    explanation: "‘Valise’ est féminin singulier → la sienne.",
  },
  {
    id: "q11",
    type: "Masculin pluriel",
    prompt: "Ce sont ses parents. → Ce sont ___ .",
    options: ["les siens", "les siennes", "le sien"],
    correct: "les siens",
    explanation: "‘Parents’ est masculin pluriel → les siens.",
  },
  {
    id: "q12",
    type: "Féminin pluriel",
    prompt: "Ce sont ses affaires. → Ce sont ___ .",
    options: ["les siennes", "les siens", "la sienne"],
    correct: "les siennes",
    explanation: "‘Affaires’ est féminin pluriel → les siennes.",
  },
  {
    id: "q13",
    type: "Nous",
    prompt: "C’est notre projet. → C’est ___ .",
    options: ["le nôtre", "le vôtre", "les nôtres"],
    correct: "le nôtre",
    explanation: "‘Projet’ est masculin singulier → le nôtre.",
    tip: "Avec nous : nôtre / nôtres",
  },
  {
    id: "q14",
    type: "Nous",
    prompt: "C’est notre maison. → C’est ___ .",
    options: ["la nôtre", "le nôtre", "les nôtres"],
    correct: "la nôtre",
    explanation: "‘Maison’ est féminin singulier → la nôtre.",
  },
  {
    id: "q15",
    type: "Nous",
    prompt: "Ce sont nos amis. → Ce sont ___ .",
    options: ["les nôtres", "les vôtres", "le nôtre"],
    correct: "les nôtres",
    explanation: "‘Amis’ est pluriel → les nôtres.",
  },
  {
    id: "q16",
    type: "Vous",
    prompt: "C’est votre travail. → C’est ___ .",
    options: ["le vôtre", "le nôtre", "les vôtres"],
    correct: "le vôtre",
    explanation: "‘Travail’ est masculin singulier → le vôtre.",
    tip: "Avec vous : vôtre / vôtres",
  },
  {
    id: "q17",
    type: "Vous",
    prompt: "C’est votre idée. → C’est ___ .",
    options: ["la vôtre", "le vôtre", "les vôtres"],
    correct: "la vôtre",
    explanation: "‘Idée’ est féminin singulier → la vôtre.",
  },
  {
    id: "q18",
    type: "Vous",
    prompt: "Ce sont vos documents. → Ce sont ___ .",
    options: ["les vôtres", "les nôtres", "le vôtre"],
    correct: "les vôtres",
    explanation: "‘Documents’ est pluriel → les vôtres.",
  },
  {
    id: "q19",
    type: "Leur / Leurs",
    prompt: "C’est leur appartement. → C’est ___ .",
    options: ["le leur", "la leur", "les leurs"],
    correct: "le leur",
    explanation: "‘Appartement’ est masculin singulier → le leur.",
    tip: "Leur(s) → le leur / la leur / les leurs",
  },
  {
    id: "q20",
    type: "Leur / Leurs",
    prompt: "Ce sont leurs clés. → Ce sont ___ .",
    options: ["les leurs", "les leur", "la leur"],
    correct: "les leurs",
    explanation: "Pluriel → les leurs. (On dit ‘les leurs’, jamais ‘les leur’.)",
  },
];

function buildQuiz(): Question[] {
  const qs = shuffle(QUESTIONS);
  return qs.map((q) => ({ ...q, options: shuffle(q.options) }));
}

function devAssertQuestions(questions: Question[]) {
  if (typeof window === "undefined") return;
  if (!Array.isArray(questions) || questions.length !== 20) {
    console.warn(`QUESTIONS devrait contenir 20 items (actuel: ${questions?.length}).`);
  }
  const ids = new Set<string>();
  for (const q of questions) {
    if (!q?.id || !q?.prompt || !Array.isArray(q?.options) || q.options.length < 2 || !q.correct) {
      console.warn("Question invalide:", q);
      continue;
    }
    if (ids.has(q.id)) console.warn("ID dupliqué:", q.id);
    ids.add(q.id);
    if (!q.options.includes(q.correct)) console.warn("Réponse correcte absente des options:", q.id);
    if (!String(q.prompt).includes("→")) console.warn("Prompt sans flèche (→):", q.id);
  }
}

devAssertQuestions(QUESTIONS);

// =====================
// Styles
// =====================
const S: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    padding: 12,
    margin: 0,
    boxSizing: "border-box",
    background: "linear-gradient(135deg, #0f172a 0%, #0b2a6d 45%, #312e81 100%)",
    color: "#e5e7eb",
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  },

  card: {
    width: "100%",
    maxWidth: "min(1100px, calc(100% - 24px))",
    maxHeight: "calc(100vh - 24px)",
    display: "flex",
    flexDirection: "column",
    borderRadius: 24,
    overflow: "hidden",
    background: "rgba(255,255,255,0.96)",
    color: "#0f172a",
    boxShadow: "0 20px 40px rgba(2,6,23,0.18)",
    border: "1px solid rgba(255,255,255,0.22)",
    margin: "0 auto",
  },

  header: {
    padding: "14px 18px",
    borderBottom: "1px solid rgba(15,23,42,0.12)",
    display: "flex",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },

  titleWrap: {
    display: "flex",
    gap: 12,
    alignItems: "center",
  },

  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    border: "1px solid rgba(15,23,42,0.18)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 950,
    flex: "0 0 auto",
  },

  title: {
    fontSize: 18,
    fontWeight: 900,
    lineHeight: 1.1,
  },

  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#475569",
    fontWeight: 600,
  },

  pillRow: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },

  pill: {
    border: "1px solid rgba(15,23,42,0.18)",
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 800,
    background: "rgba(255,255,255,0.75)",
    color: "#334155",
  },

  // Scroll interne si écran petit, barres cachées via CSS class
  body: {
    padding: 16,
    flex: 1,
    overflow: "auto",
    minHeight: 0,
  },

  grid3: {
    display: "grid",
    gap: 12,
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  },

  ruleCard: {
    borderRadius: 18,
    padding: 12,
    border: "1px solid rgba(59,130,246,0.28)",
    background: "linear-gradient(90deg, #f8fafc 0%, #dbeafe 100%)",
    boxShadow: "0 8px 18px rgba(2,6,23,0.08)",
    cursor: "pointer",
    textAlign: "left",
    color: "#0f172a",
    WebkitTextFillColor: "#0f172a",
    appearance: "none",
    WebkitAppearance: "none",
  },

  section: {
    borderRadius: 18,
    padding: 12,
    border: "1px solid rgba(59,130,246,0.28)",
    background: "linear-gradient(90deg, #f8fafc 0%, #dbeafe 100%)",
    boxShadow: "0 8px 18px rgba(2,6,23,0.08)",
  },

  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },

  h3: {
    fontWeight: 900,
    color: "#0f172a",
  },

  small: {
    fontSize: 13,
    color: "#334155",
    lineHeight: 1.45,
    fontWeight: 600,
  },

  exampleGrid: {
    marginTop: 10,
    display: "grid",
    gap: 10,
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },

  exampleBox: {
    borderRadius: 14,
    padding: 12,
    background: "linear-gradient(90deg,#ecfdf5 0%, #d1fae5 100%)",
    border: "1px solid rgba(16,185,129,0.35)",
    fontSize: 14,
    color: "#0f172a",
    fontWeight: 650,
  },

  btnRow: {
    marginTop: 12,
    display: "flex",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },

  btnBlue: {
    border: 0,
    borderRadius: 18,
    padding: "12px 16px",
    fontWeight: 900,
    color: "#fff",
    background: "linear-gradient(90deg, #1d4ed8 0%, #111827 100%)",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 10,
  },

  btnGreen: {
    border: 0,
    borderRadius: 18,
    padding: "12px 18px",
    fontWeight: 900,
    color: "#fff",
    background: "linear-gradient(90deg, #10b981 0%, #16a34a 100%)",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 10,
  },

  btnOrange: {
    border: 0,
    borderRadius: 18,
    padding: "12px 18px",
    fontWeight: 900,
    color: "#fff",
    background: "linear-gradient(90deg, #f59e0b 0%, #ea580c 100%)",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 10,
  },

  btnOutline: {
    border: "1px solid rgba(15,23,42,0.18)",
    borderRadius: 14,
    padding: "10px 14px",
    fontWeight: 900,
    fontSize: 14,
    lineHeight: 1,
    color: "#0f172a",
    background: "#ffffff",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  quizTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    flexWrap: "wrap",
  },

  promptBox: {
    borderRadius: 18,
    border: "1px solid rgba(16,185,129,0.45)",
    background: "linear-gradient(90deg,#ecfdf5 0%, #d1fae5 100%)",
    padding: 14,
  },

  promptBefore: {
    fontSize: 13,
    fontWeight: 900,
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },

  optionGrid: {
    display: "grid",
    gap: 10,
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },

  optBase: {
    borderRadius: 18,
    border: "1px solid rgba(29,78,216,0.55)",
    padding: "12px 10px",
    fontSize: 17,
    fontWeight: 950,
    color: "#fff",
    background: "linear-gradient(90deg, #1e40af 0%, #111827 100%)",
    cursor: "pointer",
    textAlign: "center",
  },

  optCorrect: {
    border: "1px solid rgba(16,185,129,0.9)",
    background: "linear-gradient(90deg, #10b981 0%, #16a34a 100%)",
  },

  optWrong: {
    border: "1px solid rgba(239,68,68,0.9)",
    background: "#dc2626",
  },

  feedbackBox: {
    borderRadius: 18,
    border: "1px solid rgba(15,23,42,0.12)",
    padding: 14,
    background: "#fff",
  },

  feedbackOk: {
    border: "1px solid rgba(16,185,129,0.55)",
    background: "linear-gradient(90deg, #ecfdf5 0%, #dcfce7 100%)",
  },

  feedbackKo: {
    border: "1px solid rgba(239,68,68,0.55)",
    background: "#fef2f2",
  },

  footer: {
    padding: "12px 18px",
    borderTop: "1px solid rgba(15,23,42,0.12)",
    color: "#64748b",
    fontSize: 12,
    textAlign: "center",
    fontWeight: 700,
  },
};

function Pill({ children }: { children: React.ReactNode }) {
  return <span style={S.pill}>{children}</span>;
}

function ProgressBar({ value, max }: { value: number; max: number }) {
  const denom = Math.max(1, max);
  const pct = Math.max(0, Math.min(100, (value / denom) * 100));
  return (
    <div style={{ width: 220, height: 8, borderRadius: 999, background: "#e2e8f0", overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${pct}%`, background: "#0f172a" }} />
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  variant,
}: {
  label: string;
  value: string;
  icon: string;
  variant?: "score" | "xp";
}) {
  const base: React.CSSProperties = {
    borderRadius: 18,
    border: "1px solid rgba(15,23,42,0.12)",
    background: "#fff",
    padding: 14,
    boxShadow: "0 10px 20px rgba(2,6,23,0.08)",
  };

  const colored: React.CSSProperties =
    variant === "score"
      ? {
          border: "1px solid rgba(16,185,129,0.7)",
          background: "linear-gradient(90deg,#ecfdf5 0%, #bbf7d0 100%)",
        }
      : variant === "xp"
      ? {
          border: "1px solid rgba(59,130,246,0.7)",
          background: "linear-gradient(90deg,#eff6ff 0%, #bfdbfe 100%)",
        }
      : {};

  return (
    <div style={{ ...base, ...colored }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#475569" }}>
        <span aria-hidden>{icon}</span>
        <span style={{ fontSize: 13, fontWeight: 800 }}>{label}</span>
      </div>
      <div style={{ marginTop: 8, fontSize: 28, fontWeight: 950, color: "#0f172a" }}>{value}</div>
    </div>
  );
}

export default function App() {
  // ✅ Fix “espacio a la derecha” (styles Vite par défaut)
  useEffect(() => {
    const root = document.getElementById("root");
    const html = document.documentElement;
    const body = document.body;

    const prev = {
      rootCssText: root?.style.cssText ?? "",
      htmlCssText: html.style.cssText,
      bodyCssText: body.style.cssText,
    };

    if (root) {
      root.style.maxWidth = "none";
      root.style.width = "100%";
      root.style.height = "100%";
      root.style.margin = "0";
      root.style.padding = "0";
      root.style.display = "block";
    }

    html.style.height = "100%";
    body.style.height = "100%";
    body.style.margin = "0";
    body.style.overflow = "hidden";

    window.scrollTo({ top: 0, left: 0, behavior: "instant" as any });

    return () => {
      if (root) root.style.cssText = prev.rootCssText;
      html.style.cssText = prev.htmlCssText;
      body.style.cssText = prev.bodyCssText;
    };
  }, []);

  const [screen, setScreen] = useState<"home" | "quiz" | "end">("home");

  const [quiz, setQuiz] = useState<Question[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildQuiz();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed?.quiz) && parsed.quiz.length === 20 ? parsed.quiz : buildQuiz();
    } catch {
      return buildQuiz();
    }
  });

  const [idx, setIdx] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      return typeof parsed?.idx === "number" ? parsed.idx : 0;
    } catch {
      return 0;
    }
  });

  const [answers, setAnswers] = useState<AnswersMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed?.answers && typeof parsed.answers === "object" ? parsed.answers : {};
    } catch {
      return {};
    }
  });

  const [selected, setSelected] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const q: Question | undefined = Array.isArray(parsed?.quiz) ? parsed.quiz[parsed?.idx ?? 0] : undefined;
      if (!q) return null;
      const a = parsed?.answers?.[q.id];
      return typeof a === "string" ? a : null;
    } catch {
      return null;
    }
  });

  const [locked, setLocked] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const q: Question | undefined = Array.isArray(parsed?.quiz) ? parsed.quiz[parsed?.idx ?? 0] : undefined;
      if (!q) return false;
      return Boolean(parsed?.answers?.[q.id]);
    } catch {
      return false;
    }
  });

  const [showRappel, setShowRappel] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showUse, setShowUse] = useState(false);
  const [showAccord, setShowAccord] = useState(false);
  const [hoveredOpt, setHoveredOpt] = useState<string | null>(null);

  const current = quiz[idx];
  const total = quiz.length;

  const score = useMemo(() => quiz.filter((q) => answers[q.id] === q.correct).length, [answers, quiz]);

  const xp = useMemo(() => {
    const base = score * 10;
    const bonus = score >= 16 ? 40 : score >= 12 ? 20 : 0;
    return base + bonus;
  }, [score]);

  const hasProgress = useMemo(() => idx > 0 || Object.keys(answers).length > 0, [idx, answers]);

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ quiz, idx, answers }));
    } catch {
      // ignore
    }
  }, [quiz, idx, answers]);

  function syncQuestionState(targetIdx: number) {
    const q = quiz[targetIdx];
    const a = answers[q.id];
    if (a) {
      setSelected(a);
      setLocked(true);
    } else {
      setSelected(null);
      setLocked(false);
    }
  }

  function goHome() {
    setScreen("home");
    setShowReview(false);
    setShowRappel(false);
  }

  function startOrResume() {
    if (!hasProgress) {
      const nextQuiz = buildQuiz();
      setQuiz(nextQuiz);
      setIdx(0);
      setAnswers({});
      setSelected(null);
      setLocked(false);
      setShowRappel(false);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ quiz: nextQuiz, idx: 0, answers: {} }));
      } catch {
        // ignore
      }
    }

    setScreen("quiz");
    syncQuestionState(hasProgress ? idx : 0);
  }

  function resetAll() {
    const nextQuiz = buildQuiz();
    setQuiz(nextQuiz);
    setIdx(0);
    setAnswers({});
    setSelected(null);
    setLocked(false);
    setShowRappel(false);
    setShowReview(false);
    setScreen("home");
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ quiz: nextQuiz, idx: 0, answers: {} }));
    } catch {
      // ignore
    }
  }

  function choose(option: string) {
    if (locked) return;
    setSelected(option);
    setAnswers((prev) => ({ ...prev, [current.id]: option }));
    setLocked(true);
  }

  function next() {
    if (!locked) return;
    if (idx >= total - 1) {
      setScreen("end");
      return;
    }
    const newIdx = idx + 1;
    setIdx(newIdx);
    syncQuestionState(newIdx);
  }

  function prev() {
    if (idx <= 0) return;
    const newIdx = idx - 1;
    setIdx(newIdx);
    syncQuestionState(newIdx);
  }

  return (
    <>
      <style>{`
        html, body, #root { width: 100%; height: 100%; margin: 0; padding: 0; }
        * { box-sizing: border-box; }
        .noScrollbars { -ms-overflow-style: none; scrollbar-width: none; }
        .noScrollbars::-webkit-scrollbar { display: none; }
      `}</style>

      <div style={S.page}>
        <div style={S.card}>
          <div style={S.header}>
            <div style={S.titleWrap}>
              <div style={S.iconBox}>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 7v13" />
                  <path d="M3 5h6a3 3 0 0 1 3 3v12a3 3 0 0 0-3-3H3z" />
                  <path d="M21 5h-6a3 3 0 0 0-3 3v12a3 3 0 0 1 3-3h6z" />
                </svg>
              </div>
              <div>
                <div style={S.title}>Les pronoms possessifs</div>
                <div style={S.subtitle}>À quoi ça sert : remplacer un nom et exprimer la possession (le mien, la tienne…)</div>
              </div>
            </div>
            <div style={S.pillRow}>
              <Pill>20 questions</Pill>
              <Pill>Feedback immédiat</Pill>
            </div>
          </div>

          <div style={S.body} className="noScrollbars">
            {screen === "home" && (
              <div style={{ display: "grid", gap: 12 }}>
                <div style={S.grid3}>
                  <button style={S.ruleCard} onClick={() => setShowUse(true)}>
                    <div style={{ fontWeight: 950, color: "#0f172a" }}>À quoi ça sert ?</div>
                    <div style={{ marginTop: 6, ...S.small }}>Fonction + exemples rapides (fenêtre)</div>
                  </button>

                  <button style={S.ruleCard} onClick={() => setShowAccord(true)}>
                    <div style={{ fontWeight: 950, color: "#0f172a" }}>Accord</div>
                    <div style={{ marginTop: 6, ...S.small }}>Genre + nombre (avec nôtre / vôtre)</div>
                  </button>
                </div>

                {/* MODAL : Fonction + Exemples rapides */}
                {showUse && (
                  <div
                    style={{
                      position: "fixed",
                      inset: 0,
                      background: "rgba(2,6,23,0.55)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 18,
                      zIndex: 50,
                    }}
                    onClick={() => setShowUse(false)}
                  >
                    <div
                      style={{
                        width: "min(860px, 100%)",
                        maxHeight: "80vh",
                        overflow: "auto",
                        borderRadius: 18,
                        border: "1px solid rgba(15,23,42,0.12)",
                        background: "#fff",
                        padding: 16,
                        boxShadow: "0 20px 40px rgba(2,6,23,0.25)",
                      }}
                      className="noScrollbars"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                        <div style={{ fontWeight: 950, color: "#1e3a8a" }}>À quoi ça sert ?</div>
                        <button style={S.btnOutline} onClick={() => setShowUse(false)}>
                          Fermer ▴
                        </button>
                      </div>

                      <div style={{ ...S.small, marginBottom: 8 }}>
                        <b>Fonction :</b> Remplacer un nom déjà connu pour éviter la répétition et exprimer la possession.
                      </div>

                      <div style={{ ...S.section, marginTop: 12 }}>
                        <div style={S.sectionHeader}>
                          <div style={S.h3}>Exemples rapides</div>
                        </div>

                        <div style={S.exampleGrid}>
                          <div style={S.exampleBox}>
                            C’est ma voiture → C’est <b>la mienne</b>.
                          </div>
                          <div style={S.exampleBox}>
                            Ce sont tes amis → Ce sont <b>les tiens</b>.
                          </div>
                          <div style={S.exampleBox}>
                            C’est votre idée → C’est <b>la vôtre</b>.
                          </div>
                          <div style={S.exampleBox}>
                            Ce sont leurs clés → Ce sont <b>les leurs</b>.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODAL : Accord */}
                {showAccord && (
                  <div
                    style={{
                      position: "fixed",
                      inset: 0,
                      background: "rgba(2,6,23,0.55)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 18,
                      zIndex: 50,
                    }}
                    onClick={() => setShowAccord(false)}
                  >
                    <div
                      style={{
                        width: "min(780px, 100%)",
                        borderRadius: 18,
                        border: "1px solid rgba(15,23,42,0.12)",
                        background: "#fff",
                        padding: 16,
                        boxShadow: "0 20px 40px rgba(2,6,23,0.25)",
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                        <div style={{ fontWeight: 950, color: "#1e3a8a" }}>Accord</div>
                        <button style={S.btnOutline} onClick={() => setShowAccord(false)}>
                          Fermer ▴
                        </button>
                      </div>
                      <div style={{ ...S.small }}>
                        Le pronom possessif s’accorde avec le <b>nom remplacé</b> (genre + nombre).
                        <br />
                        <br />
                        <b>Masculin singulier</b> → le mien / le tien / le sien / le nôtre / le vôtre / le leur
                        <br />
                        <b>Féminin singulier</b> → la mienne / la tienne / la sienne / la nôtre / la vôtre / la leur
                        <br />
                        <b>Masculin pluriel</b> → les miens / les tiens / les siens / les nôtres / les vôtres / les leurs
                        <br />
                        <b>Féminin pluriel</b> → les miennes / les tiennes / les siennes / les nôtres / les vôtres / les leurs
                      </div>
                    </div>
                  </div>
                )}

                {/* Table complète FIXE */}
                <div style={S.section}>
                  <div style={S.sectionHeader}>
                    <div style={S.h3}>Table complète</div>
                  </div>

                  <div style={{ marginTop: 10, overflowX: "auto" }} className="noScrollbars">
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 720 }}>
                      <thead>
                        <tr style={{ background: "#e0f2fe" }}>
                          <th style={{ textAlign: "left", padding: 10 }}> </th>
                          <th style={{ textAlign: "left", padding: 10 }}>m.s.</th>
                          <th style={{ textAlign: "left", padding: 10 }}>f.s.</th>
                          <th style={{ textAlign: "left", padding: 10 }}>m.pl.</th>
                          <th style={{ textAlign: "left", padding: 10 }}>f.pl.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["je", "le mien", "la mienne", "les miens", "les miennes"],
                          ["tu", "le tien", "la tienne", "les tiens", "les tiennes"],
                          ["il/elle", "le sien", "la sienne", "les siens", "les siennes"],
                          ["nous", "le nôtre", "la nôtre", "les nôtres", "les nôtres"],
                          ["vous", "le vôtre", "la vôtre", "les vôtres", "les vôtres"],
                          ["ils/elles", "le leur", "la leur", "les leurs", "les leurs"],
                        ].map((row) => (
                          <tr key={row[0]}>
                            <td style={{ padding: 10, borderTop: "1px solid rgba(15,23,42,0.08)", fontWeight: 900 }}>{row[0]}</td>
                            {row.slice(1).map((cell, i) => (
                              <td
                                key={i}
                                style={{
                                  padding: 10,
                                  borderTop: "1px solid rgba(15,23,42,0.08)",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                }}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div style={S.btnRow}>
                    <button style={S.btnBlue} onClick={resetAll}>
                      ⟲ Réinitialiser
                    </button>
                    <button style={S.btnGreen} onClick={startOrResume}>
                      {hasProgress ? "Reprendre" : "S’entraîner"} <span>➜</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {screen === "quiz" && (
              <div style={{ display: "grid", gap: 12, minHeight: 0 }}>
                <div style={S.quizTop}>
                  <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 10 }}>
                    <div style={S.pillRow}>
                      <Pill>
                        Question {idx + 1}/{total}
                      </Pill>
                    </div>

                    {(() => {
                      const p = splitPrompt(current.prompt);
                      return (
                        <div style={S.promptBox}>
                          <div style={S.promptBefore}>Complète avec le pronom possessif</div>
                          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                            <div
                              style={{
                                borderRadius: 14,
                                padding: 10,
                                background: "linear-gradient(90deg,#ecfdf5 0%, #d1fae5 100%)",
                                border: "1px solid rgba(16,185,129,0.35)",
                                fontSize: 14,
                                color: "#0f172a",
                                fontWeight: 700,
                              }}
                            >
                              {normalizeApostrophe(p.before)}
                            </div>
                            <div
                              style={{
                                borderRadius: 14,
                                padding: 12,
                                background: "linear-gradient(90deg,#ecfdf5 0%, #d1fae5 100%)",
                                border: "1px solid rgba(16,185,129,0.35)",
                                fontSize: 20,
                                color: "#0f172a",
                                fontWeight: 900,
                              }}
                            >
                              {normalizeApostrophe(p.after || current.prompt)}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div style={{ display: "grid", gap: 8, width: 240 }}>
                    <button style={S.btnOutline} onClick={() => setShowRappel(true)}>
                      Rappel
                    </button>
                    <div style={{ fontSize: 12, fontWeight: 800, color: "#475569" }}>Progression</div>
                    <ProgressBar value={idx} max={total - 1} />
                  </div>
                </div>

                <div style={S.optionGrid}>
                  {current.options.map((opt) => {
                    const chosen = selected === opt;
                    const isCorrect = opt === current.correct;
                    const showState = locked;

                    const style: React.CSSProperties = { ...S.optBase };

                    if (showState) {
                      if (isCorrect) Object.assign(style, S.optCorrect);
                      else if (chosen && !isCorrect) Object.assign(style, S.optWrong);
                      else style.opacity = 0.78;
                    } else if (chosen) {
                      style.boxShadow = "0 0 0 3px rgba(226,232,240,0.9)";
                    }

                    if (!locked && hoveredOpt === opt && !chosen) {
                      style.boxShadow = "0 0 0 3px rgba(226,232,240,0.9)";
                      style.transform = "translateY(-1px)";
                      style.transition = "all .12s ease";
                    }

                    return (
                      <button
                        key={opt}
                        style={style}
                        onMouseEnter={() => setHoveredOpt(opt)}
                        onMouseLeave={() => setHoveredOpt(null)}
                        onClick={() => choose(opt)}
                      >
                        {normalizeApostrophe(opt)}
                      </button>
                    );
                  })}
                </div>

                <div style={{ ...S.feedbackBox, ...(locked ? (selected === current.correct ? S.feedbackOk : S.feedbackKo) : {}) }}>
                  {!locked ? (
                    <div style={{ ...S.small }}>Choisis une réponse. Ensuite, tu verras l’explication.</div>
                  ) : (
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <span aria-hidden style={{ fontSize: 18 }}>
                        {selected === current.correct ? "✅" : "❌"}
                      </span>
                      <div style={{ display: "grid", gap: 6 }}>
                        <div style={{ fontWeight: 950 }}>{selected === current.correct ? "Bravo !" : "Attention !"}</div>
                        <div style={{ ...S.small }}>{normalizeApostrophe(current.explanation)}</div>
                        {current.tip && (
                          <div style={{ fontSize: 12, color: "#475569", fontWeight: 800 }}>💡 {normalizeApostrophe(current.tip)}</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {showRappel && (
                  <div
                    style={{
                      position: "fixed",
                      inset: 0,
                      background: "rgba(2,6,23,0.55)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 18,
                      zIndex: 50,
                    }}
                    onClick={() => setShowRappel(false)}
                  >
                    <div
                      style={{
                        width: "min(720px, 100%)",
                        maxHeight: "70vh",
                        overflow: "auto",
                        borderRadius: 18,
                        border: "1px solid rgba(15,23,42,0.12)",
                        background: "#fff",
                        padding: 16,
                        boxShadow: "0 20px 40px rgba(2,6,23,0.25)",
                      }}
                      className="noScrollbars"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                        <div style={{ fontWeight: 950, color: "#1e3a8a" }}>Rappel express</div>
                        <button style={S.btnOutline} onClick={() => setShowRappel(false)}>
                          Fermer ▴
                        </button>
                      </div>

                      {/* ✅ Fix: tout dans un seul wrapper (évite Adjacent JSX) */}
                      <div style={{ display: "grid", gap: 10, ...S.small }}>
                        <div style={{ marginTop: 4, overflowX: "auto" }} className="noScrollbars">
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                            <thead>
                              <tr style={{ background: "#e0f2fe" }}>
                                <th style={{ textAlign: "left", padding: 8 }}> </th>
                                <th style={{ textAlign: "left", padding: 8 }}>m.s.</th>
                                <th style={{ textAlign: "left", padding: 8 }}>f.s.</th>
                                <th style={{ textAlign: "left", padding: 8 }}>m.pl.</th>
                                <th style={{ textAlign: "left", padding: 8 }}>f.pl.</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[
                                ["je", "le mien", "la mienne", "les miens", "les miennes"],
                                ["tu", "le tien", "la tienne", "les tiens", "les tiennes"],
                                ["il/elle", "le sien", "la sienne", "les siens", "les siennes"],
                                ["nous", "le nôtre", "la nôtre", "les nôtres", "les nôtres"],
                                ["vous", "le vôtre", "la vôtre", "les vôtres", "les vôtres"],
                                ["ils/elles", "le leur", "la leur", "les leurs", "les leurs"],
                              ].map((row) => (
                                <tr key={row[0]}>
                                  <td style={{ padding: 8, borderTop: "1px solid rgba(15,23,42,0.08)", fontWeight: 900 }}>{row[0]}</td>
                                  {row.slice(1).map((cell, i) => (
                                    <td
                                      key={i}
                                      style={{
                                        padding: 8,
                                        borderTop: "1px solid rgba(15,23,42,0.08)",
                                        fontWeight: 700,
                                        color: "#0f172a",
                                      }}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", gap: 12 }}>
                    <button style={S.btnOutline} onClick={goHome}>
                      Accueil
                    </button>
                    <button
                      style={{ ...S.btnBlue, opacity: idx > 0 ? 1 : 0.45, cursor: idx > 0 ? "pointer" : "not-allowed" }}
                      onClick={prev}
                      disabled={idx === 0}
                    >
                      Précédent
                    </button>
                  </div>

                  <button
                    style={{ ...S.btnGreen, opacity: locked ? 1 : 0.45, cursor: locked ? "pointer" : "not-allowed" }}
                    onClick={next}
                    disabled={!locked}
                  >
                    Suivant <span>➜</span>
                  </button>
                </div>
              </div>
            )}

            {screen === "end" && (
              <div style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <span aria-hidden style={{ fontSize: 22 }}>
                        🏆
                      </span>
                      <div style={{ fontSize: 26, fontWeight: 950 }}>Résultat</div>
                    </div>
                    <div style={{ marginTop: 6, ...S.small, color: "#475569" }}>Score final sur {total} questions</div>
                  </div>

                  <button style={S.btnOutline} onClick={() => setShowReview((v) => !v)}>
                    {showReview ? "Fermer" : "Revoir les réponses"} {showReview ? "▴" : "▾"}
                  </button>
                </div>

                <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                  <StatCard label="Score" value={`${score}/${total}`} icon="✅" variant="score" />
                  <StatCard label="XP" value={`${xp}`} icon="⚡" variant="xp" />
                </div>

                {showReview && (
                  <div
                    style={{
                      position: "fixed",
                      inset: 0,
                      background: "rgba(2,6,23,0.55)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 18,
                      zIndex: 50,
                    }}
                    onClick={() => setShowReview(false)}
                  >
                    <div
                      style={{
                        width: "min(980px, 100%)",
                        maxHeight: "80vh",
                        overflow: "auto",
                        borderRadius: 18,
                        border: "1px solid rgba(15,23,42,0.12)",
                        background: "#fff",
                        padding: 14,
                        boxShadow: "0 20px 40px rgba(2,6,23,0.25)",
                      }}
                      className="noScrollbars"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 10 }}>
                        <div style={{ fontWeight: 950 }}>Revoir</div>
                        <button style={S.btnOutline} onClick={() => setShowReview(false)}>
                          Fermer ▴
                        </button>
                      </div>

                      <div style={{ display: "grid", gap: 12 }}>
                        {quiz.map((q, i) => {
                          const chosen = answers[q.id];
                          const ok = chosen === q.correct;
                          const p = splitPrompt(q.prompt);
                          return (
                            <div
                              key={q.id}
                              style={{
                                borderRadius: 18,
                                border: ok ? "1px solid rgba(16,185,129,0.55)" : "1px solid rgba(239,68,68,0.55)",
                                background: ok ? "linear-gradient(90deg,#ecfdf5 0%, #dcfce7 100%)" : "#fef2f2",
                                padding: 14,
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                                <div>
                                  <div style={{ fontSize: 12, color: "#475569", fontWeight: 800 }}>Q{i + 1}</div>
                                  <div style={{ marginTop: 6 }}>
                                    <div style={{ fontSize: 12, fontWeight: 900, color: "#475569" }}>Complète avec le pronom possessif</div>
                                    <div style={{ marginTop: 4, fontWeight: 800, color: "#0f172a" }}>{normalizeApostrophe(p.before)}</div>
                                    <div style={{ marginTop: 8, fontWeight: 950, color: "#0f172a" }}>{normalizeApostrophe(p.after || q.prompt)}</div>
                                  </div>
                                </div>
                                <div
                                  style={{
                                    borderRadius: 999,
                                    padding: "6px 10px",
                                    fontSize: 12,
                                    fontWeight: 950,
                                    color: "#fff",
                                    background: ok ? "linear-gradient(90deg,#10b981 0%, #16a34a 100%)" : "#dc2626",
                                    alignSelf: "flex-start",
                                  }}
                                >
                                  {ok ? "OK" : "À revoir"}
                                </div>
                              </div>

                              <div style={{ marginTop: 10, ...S.small }}>
                                <div>
                                  <b>Ta réponse :</b> {chosen ? normalizeApostrophe(chosen) : "—"}
                                </div>
                                <div>
                                  <b>Bonne réponse :</b> {normalizeApostrophe(q.correct)}
                                </div>
                                <div style={{ marginTop: 8, fontSize: 12, color: "#475569", fontWeight: 800 }}>{normalizeApostrophe(q.explanation)}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <button style={S.btnOrange} onClick={resetAll}>
                    ⟲ Recommencer
                  </button>
                  <button style={S.btnGreen} onClick={goHome}>
                    Accueil <span>➜</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div style={S.footer}>© Felipe VL- Produit Grammaire FLE</div>
        </div>
      </div>
    </>
  );
}
