import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Lock, Mail, MailCheck, Flame, Palette, GitBranch, Inbox, Plus } from "lucide-react";

type MoodKey = "Romantic" | "Funny" | "Serious" | "Sad" | "Minimal";

// Full class strings, so Tailwind can find them at build time.
const MOODS: Record<MoodKey, { surface: string; button: string; question: string; note: string }> = {
  Romantic: { surface: "bg-[#FBE4EC] text-[#4A1230]", button: "bg-[#A8285A] text-white", question: "When did you first notice me?", note: "For the thing you’ve rehearsed a hundred times." },
  Funny: { surface: "bg-[#FFF0B8] text-[#3D2E00]", button: "bg-[#3D2E00] text-[#FFF0B8]", question: "Be honest: was my joke on Tuesday any good?", note: "For teasing, dares and low-stakes truths." },
  Serious: { surface: "bg-[#1F2A44] text-[#EEF1F8]", button: "bg-[#EEF1F8] text-[#1F2A44]", question: "Can we talk about what happened between us?", note: "For conversations that deserve full attention." },
  Sad: { surface: "bg-[#C9D6E3] text-[#1C2E40]", button: "bg-[#1C2E40] text-white", question: "Do you miss how things used to be?", note: "Bittersweet, for goodbyes and missing someone." },
  Minimal: { surface: "bg-white text-[#1D1D1F]", button: "bg-[#1D1D1F] text-white", question: "Is there something you’ve wanted to tell me?", note: "Just the words, nothing around them." },
};

const serif = "font-['Newsreader',Georgia,serif]";
const focus = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8285A] focus-visible:ring-offset-2";
const primary = `rounded-full bg-[#2A1B38] px-6 py-3 font-semibold text-white transition hover:bg-[#A8285A] ${focus}`;

function DemoCard() {
  const [step, setStep] = useState<"name" | "question" | "sealed">("name");
  const [name, setName] = useState("");
  const [error, setError] = useState(false);
  const [answer, setAnswer] = useState("");
  const mood = step === "name" ? MOODS.Minimal : MOODS.Romantic;

  const unlock = (e: FormEvent) => {
    e.preventDefault();
    const match = name.trim().toLowerCase() === "maya";
    setError(!match);
    if (match) setStep("question");
  };

  const seal = (choice: string) => {
    setAnswer(choice);
    setStep("sealed");
  };

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div aria-hidden className="absolute inset-0 rotate-3 rounded-[2rem] bg-[#E9DDF0]" />
      <div className={`relative flex min-h-[25rem] flex-col rounded-[2rem] p-8 shadow-2xl shadow-[#2A1B38]/15 transition-colors duration-1000 ${mood.surface}`}>
        <div className="flex items-center justify-between text-sm opacity-70">
          <span>A private note for you</span>
          <Lock className="h-4 w-4" aria-hidden />
        </div>

        <div aria-live="polite" className="flex flex-1 flex-col justify-center py-6">
          {step === "name" && (
            <form onSubmit={unlock}>
              <label htmlFor="demo-name" className={`${serif} block text-3xl leading-snug`}>
                Before we begin, could you tell me your first name?
              </label>
              <input id="demo-name" value={name} onChange={(e) => { setName(e.target.value); setError(false); }} placeholder="Your first name" autoComplete="off" className={`mt-6 w-full border-b border-current bg-transparent py-2 text-lg ${focus}`} />
              <p className="mt-2 text-sm">
                {error ? "That name doesn’t match this note. In this demo, try Maya." : "Demo: you’re Maya."}
              </p>
              <button className={`mt-5 w-full rounded-full py-3 font-semibold ${mood.button} ${focus}`}>Open my note</button>
            </form>
          )}

          {step === "question" && (
            <div>
              <p className={`${serif} text-3xl leading-snug`}>Maya, would you like to get coffee with me, just the two of us?</p>
              <div className="mt-8 space-y-3">
                <button onClick={() => seal("Yes, I’d like that")} className={`w-full rounded-full py-3 font-semibold ${mood.button} ${focus}`}>Yes, I’d like that</button>
                {["Not right now", "Prefer not to say"].map((choice) => (
                  <button key={choice} onClick={() => seal(choice)} className={`w-full rounded-full border border-current py-3 ${focus}`}>{choice}</button>
                ))}
              </div>
            </div>
          )}

          {step === "sealed" && (
            <div className="text-center">
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#A8285A] text-white ring-8 ring-[#A8285A]/20">
                <MailCheck className="h-8 w-8" aria-hidden />
              </div>
              <p className={`${serif} mt-6 text-3xl`}>Sealed.</p>
              <p className="mt-2">You answered “{answer}”. That’s a complete answer, and this link is now closed.</p>
              <button onClick={() => { setStep("name"); setName(""); }} className={`mt-6 text-sm underline ${focus}`}>Replay the demo</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { title: "Write your questions and pick a mood", text: "Ask one thing or a few. Add gentle branches so every answer has somewhere kind to go." },
  { title: "Share one private, name-locked link", text: "Send it however you like. They type their first name to open it, with no account." },
  { title: "Get their answer privately", text: "It lands in your dashboard, with an email notification if you want one." },
];

const REASONS = [
  { icon: Mail, before: "A wall of text sitting in their chat", after: "One question at a time, on a page made for it." },
  { icon: Flame, before: "Watching them read it and typing back under pressure", after: "They answer when they’re ready. The link works once, then seals." },
  { icon: GitBranch, before: "Yes or no, right now, to your face", after: "“Not right now” and “Prefer not to say” are real options." },
  { icon: Inbox, before: "A confession anyone glancing at their phone can read", after: "Only a matching first name opens it, and replies come to you." },
];

const FAQS = [
  ["Does the person need an account?", "No. They open your link and enter their first name."],
  ["Is a first name a secure password?", "No. It’s a gentle gate that stops accidental opens. Anyone who has the link and knows the name could open it, so send it only to the person it’s for."],
  ["Can they answer twice?", "No. Once they submit, the link seals for good."],
  ["Do they have to answer everything?", "You design the paths. We recommend always offering a graceful way to decline."],
];

export default function LandingPage() {
  const [active, setActive] = useState<MoodKey>("Romantic");
  const mood = MOODS[active];
  const h2 = `${serif} text-4xl leading-tight sm:text-5xl`;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF8FC] font-['Figtree',system-ui,sans-serif] text-[#2A1B38] antialiased">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&family=Newsreader:opsz,wght@6..72,400;6..72,500&display=swap');
        @media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }`}</style>

      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <a href="#top" className={`${serif} flex shrink-0 items-center gap-2 text-2xl ${focus}`}>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#A8285A] text-white"><Lock className="h-4 w-4" aria-hidden /></span>
          SealedLink
        </a>
        <nav aria-label="Main" className="hidden gap-8 md:flex">
          {[["How it works", "#how"], ["Moods", "#moods"], ["FAQ", "#faq"]].map(([label, href]) => (
            <a key={href} href={href} className={`whitespace-nowrap hover:text-[#A8285A] ${focus}`}>{label}</a>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-4">
          <Link to="/admin/login" className={`whitespace-nowrap ${focus}`}>Sign In</Link>
          <Link to="/admin/login" className={`${primary} hidden whitespace-nowrap sm:inline-block`}>Create a Private Link</Link>
        </div>
      </header>

      <main id="top">
        <section className="relative mx-auto grid max-w-6xl items-center gap-16 px-5 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div aria-hidden className="pointer-events-none absolute -left-32 top-0 h-[30rem] w-[30rem] rounded-full bg-[#F3B9D0]/40 blur-3xl" />
          <div className="relative">
            <h1 className={`${serif} text-5xl leading-[1.05] tracking-tight sm:text-6xl`}>
              Say what you’ve been holding back, without putting them on the spot.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#5C4D6B]">
              For people who find the words later, on their own. Send one private, single-use link. They open it when they’re ready and answer at their own pace.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link to="/admin/login" className={`${primary} inline-block`}>Create a Private Link</Link>
              <a href="#how" className={`underline underline-offset-4 ${focus}`}>See how it works</a>
            </div>
          </div>
          <DemoCard />
        </section>

        <section id="how" className="border-y border-[#E6DEEC] bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className={h2}>Three quiet steps</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="border-t border-[#2A1B38] pt-5">
                  <span className={`${serif} text-5xl text-[#A8285A]`}>{i + 1}</span>
                  <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-[#5C4D6B]">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="moods" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className={h2}>Set the room before you ask</h2>
          <p className="mt-4 flex max-w-xl gap-3 text-[#5C4D6B]">
            <Palette className="mt-1 h-5 w-5 shrink-0" aria-hidden />
            Choose a mood, and let it shift softly when they reach the big question.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(Object.keys(MOODS) as MoodKey[]).map((key) => (
              <button key={key} onClick={() => setActive(key)} aria-pressed={active === key} className={`rounded-2xl border p-4 text-left transition ${MOODS[key].surface} ${active === key ? "border-[#2A1B38] shadow-lg" : "border-transparent opacity-75 hover:opacity-100"} ${focus}`}>
                <span className="font-semibold">{key}</span>
                <span className={`${serif} mt-3 block text-sm leading-snug`}>{MOODS[key].question}</span>
              </button>
            ))}
          </div>
          <div className={`mt-4 rounded-[2rem] border border-[#E6DEEC] px-6 py-16 text-center transition-colors duration-700 ${mood.surface}`}>
            <p className={`${serif} mx-auto max-w-2xl text-3xl sm:text-4xl`}>{mood.question}</p>
            <p className="mt-4">{mood.note}</p>
          </div>
        </section>

        <section className="bg-[#2A1B38] text-[#F6F0FA]">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className={`${h2} max-w-2xl`}>Why introverts love it</h2>
            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              {REASONS.map(({ icon: Icon, before, after }) => (
                <article key={before} className="rounded-2xl bg-white/5 p-7">
                  <Icon className="h-6 w-6 text-[#F3B9D0]" aria-hidden />
                  <p className="mt-5 text-[#B9AAC8] line-through decoration-[#F3B9D0]/60">{before}</p>
                  <p className={`${serif} mt-3 text-2xl leading-snug`}>{after}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-5 py-20">
          <h2 className={h2}>Before you send one</h2>
          <div className="mt-8 divide-y divide-[#E6DEEC]">
            {FAQS.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className={`flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold ${focus}`}>
                  {q}
                  <Plus className="h-5 w-5 shrink-0 transition group-open:rotate-45" aria-hidden />
                </summary>
                <p className="mt-3 leading-relaxed text-[#5C4D6B]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-5 pb-24 text-center">
          <h2 className={`${h2} mx-auto max-w-2xl`}>Take your time writing it. They can take theirs answering.</h2>
          <Link to="/admin/login" className={`${primary} mt-8 inline-block`}>Create a Private Link</Link>
        </section>
      </main>

      <footer className="border-t border-[#E6DEEC]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-[#5C4D6B] sm:flex-row">
          <p>Built with care by <strong>Arjun</strong></p>
          <p>Still being made, in the open. #buildinpublic</p>
          <Link to="/admin/login" className={`underline ${focus}`}>Creator sign in</Link>
        </div>
      </footer>
    </div>
  );
}
