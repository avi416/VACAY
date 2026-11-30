import Link from "next/link";
import { getContent } from "@/lib/content/get";

export default async function NotFound() {
  const { notFound } = (await getContent()).ui;
  return (
    <section className="grid min-h-[90svh] place-items-center bg-ice text-center">
      <div className="shell pt-24">
        <p className="font-display text-[clamp(6rem,22vw,14rem)] leading-none text-teal-500">404</p>
        <h1 className="mt-2 text-4xl text-navy-800 sm:text-5xl">{notFound.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-xl text-slate">{notFound.text}</p>
        {notFound.button ? <Link href="/" className="btn btn-primary mt-9">{notFound.button}</Link> : null}
      </div>
    </section>
  );
}
