import Link from "next/link";

export default function ShareNotFound() {
  return (
    <section className="mx-auto w-full max-w-[720px] px-5 pb-28 pt-16 text-center sm:px-8 sm:pt-24">
      <p className="eyebrow eyebrow-brass">Class card</p>
      <h1 className="font-display mt-4 text-[2.25rem] sm:text-[3rem]">This link has expired.</h1>
      <p className="mx-auto mt-5 max-w-md leading-7 text-ink-soft">
        The instructor may have stopped sharing this class, or the link was copied incorrectly.
      </p>
      <Link href="/" className="btn btn-outline mt-10">
        About Spring Notes
      </Link>
    </section>
  );
}
