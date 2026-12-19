import Link from "next/link";

/** Wordmark: the name set in the reading serif, nothing else. */
export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="font-serif text-xl font-semibold tracking-tight">
      Polyglot <span className="font-normal italic">Elite</span>
    </Link>
  );
}
