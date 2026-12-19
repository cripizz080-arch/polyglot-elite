import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { Wordmark } from "@/components/brand";
import { LinkButton } from "@/components/ui";

const LINES = [
  { code: "en", text: "Learn to think in another language." },
  { code: "es", text: "Aprende a pensar en otra lengua." },
  { code: "de", text: "Lerne, in einer anderen Sprache zu denken." },
  { code: "ru", text: "Научись думать на другом языке." },
];

const PILLARS = [
  { title: "Un percorso per ogni lingua", text: "Il russo comincia dal cirillico e dall'accento tonico, il tedesco dalle vocali lunghe e dai generi. Nessun corso è la traduzione di un altro." },
  { title: "Competenza, non completamento", text: "Una lezione si supera solo con il punteggio al primo tentativo. La Knowledge Map distingue ciò che hai visto da ciò che sai davvero usare." },
  { title: "Errori che insegnano", text: "Ogni risposta riceve una spiegazione del ragionamento. Gli errori ricorrenti tornano nei ripassi e nelle conversazioni con il tutor." },
  { title: "Ripasso al momento giusto", text: "Il lessico torna secondo l'algoritmo FSRS, quando stai per dimenticarlo, prima in riconoscimento e poi in produzione." },
];

export default async function Home() {
  if (await getCurrentUser()) redirect("/overview");
  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:px-10">
      <header className="flex items-center justify-between">
        <Wordmark />
        <nav className="flex gap-2">
          <LinkButton href="/login" variant="ghost">
            Accedi
          </LinkButton>
          <LinkButton href="/register">Inizia</LinkButton>
        </nav>
      </header>

      <main>
        <section className="grid gap-12 py-20 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:py-28">
          <div>
            <h1 className="sr-only">Polyglot Elite: inglese, spagnolo, tedesco e russo dal livello A0 al C2</h1>
            <ol className="space-y-3" aria-label="La stessa frase nelle quattro lingue del corso">
              {LINES.map((l, i) => (
                <li key={l.code} lang={l.code} className={`lang animate-reveal leading-[1.1] tracking-tight ${i === 0 ? "text-[clamp(2.25rem,5.5vw,4.25rem)] font-semibold" : "text-[clamp(1.5rem,3.4vw,2.6rem)] text-ink/70"}`} style={{ animationDelay: `${i * 90}ms` }}>
                  {l.text}
                </li>
              ))}
            </ol>
          </div>
          <div className="max-w-md">
            <p className="text-lg leading-relaxed">
              Inglese, spagnolo, tedesco e russo, dal principiante assoluto alla padronanza. Lezioni con teoria vera, esercizi corretti e spiegati, ripasso dilazionato e un tutor AI che ricorda i tuoi errori.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <LinkButton href="/register">Crea un account</LinkButton>
              <LinkButton href="/login" variant="secondary">
                Ho già un account
              </LinkButton>
            </div>
          </div>
        </section>

        <section className="grid gap-x-12 gap-y-10 border-t border-rule py-14 sm:grid-cols-2">
          {PILLARS.map((p) => (
            <div key={p.title} className="max-w-md">
              <h2 className="font-serif text-xl font-semibold">{p.title}</h2>
              <p className="mt-2 leading-relaxed text-muted">{p.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-rule py-8 text-sm text-muted">
        I livelli indicati sono stime didattiche basate sulle tue prestazioni, non certificazioni QCER ufficiali.{" "}
        <Link href="/register" className="underline underline-offset-4">
          Crea un account
        </Link>
      </footer>
    </div>
  );
}
