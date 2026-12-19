/** Renders a lesson's explanation blocks (theory). Server component; audio buttons are client islands. */
import type { ExplanationBlock } from "@/content/types";
import { SpeakButton } from "@/components/exercise";

const tr = (t: { it: string } & Record<string, string | undefined>, lang = "it") => t[lang] ?? t.it;

export function Theory({ blocks, langCode, locale }: { blocks: ExplanationBlock[]; langCode: string; locale: string }) {
  return (
    <div className="prose-read flex flex-col gap-6">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "paragraph":
            return (
              <p key={i}>
                {tr(b.text)}
              </p>
            );
          case "rule":
            return (
              <div key={i} className="border-l-[3px] border-accent pl-5">
                <h3 className="mb-1 font-semibold">{tr(b.title)}</h3>
                <p>
                  {tr(b.text)}
                </p>
              </div>
            );
          case "examples":
            return (
              <div key={i}>
                {b.title && <h3 className="mb-2 font-semibold">{tr(b.title)}</h3>}
                <ul className="divide-y divide-rule border-y border-rule">
                  {b.items.map((ex, j) => (
                    <li key={j} className="flex items-start justify-between gap-4 py-3">
                      <div>
                        <p lang={langCode} className="lang text-[1.3rem] leading-snug">
                          {ex.target}
                        </p>
                        {ex.reading && <p className="text-sm text-muted">{ex.reading}</p>}
                        <p className="text-[0.9375rem] text-muted">{tr(ex.translation)}</p>
                        {ex.note && (
                          <p className="mt-1 text-sm">
                            {tr(ex.note)}
                          </p>
                        )}
                      </div>
                      <SpeakButton text={ex.target} locale={locale} label="Ascolta" className="shrink-0" />
                    </li>
                  ))}
                </ul>
              </div>
            );
          case "table":
            return (
              <figure key={i} className="max-w-none overflow-x-auto">
                <table className="w-full border-collapse text-left text-[0.9375rem]">
                  <caption className="mb-2 text-left font-semibold">{tr(b.caption)}</caption>
                  <thead>
                    <tr>
                      {b.headers.map((h, j) => (
                        <th key={j} scope="col" className="border-b-2 border-ink/70 py-2 pr-4 font-semibold">
                          {tr(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-b border-rule">
                        {row.map((cell, c) => {
                          const target = b.speakColumns.includes(c);
                          return (
                            <td key={c} className={`py-2 pr-4 align-top ${target ? "lang text-[1.1rem]" : ""}`} lang={target ? langCode : undefined}>
                              <span className="inline-flex items-center gap-2">
                                {cell}
                                {target && cell && <SpeakButton text={cell} locale={locale} label="" className="h-7 px-1.5" />}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </figure>
            );
          case "tip":
            return (
              <aside key={i} className="rounded-md bg-surface-2 px-5 py-4 text-[0.9375rem]">
                <p className="mb-1 font-semibold">Da ricordare</p>
                {tr(b.text)}
              </aside>
            );
          case "culture":
            return (
              <aside key={i} className="rounded-md border border-rule px-5 py-4 text-[0.9375rem]">
                <p className="mb-1 font-semibold">Lingua e cultura</p>
                {tr(b.text)}
              </aside>
            );
        }
      })}
    </div>
  );
}
