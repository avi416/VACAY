import Link from "next/link";

export default function NotFound() {
  return (
    <section className="grid min-h-[90svh] place-items-center bg-ice text-center">
      <div className="shell pt-24">
        <p className="font-display text-teal-500 text-[clamp(6rem,22vw,14rem)] font-medium leading-none">404</p>
        <h1 className="mt-2 text-4xl font-medium text-navy-800 sm:text-5xl">העמוד הזה הפליג ליעד אחר</h1>
        <p className="mx-auto mt-4 max-w-md text-xl text-slate">לא מצאנו את העמוד שחיפשתם. אפשר לחזור לעמוד הבית ולהמשיך משם.</p>
        <Link href="/" className="btn btn-primary mt-9">חזרה לעמוד הבית</Link>
      </div>
    </section>
  );
}
