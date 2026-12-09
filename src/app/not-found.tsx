import Image from "next/image";
import Link from "next/link";
import Button from "@cloudscape-design/components/button";

export default function NotFound() {
  return (
    <main className="relative flex min-h-svh flex-col bg-neutral px-6 text-base-content sm:px-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-base-100/30 to-base-300/10" />
      <header className="relative mx-auto flex h-20 w-full max-w-7xl items-center">
        <Link href="/" aria-label="Dashtop home" className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <Image src="/dashtop-logo.png" alt="" width={606} height={132} className="dashtop-wordmark h-auto w-36" />
        </Link>
      </header>
      <section className="relative flex flex-1 flex-col items-center justify-center pb-20 text-center">
        <p aria-hidden="true" className="font-mono text-8xl font-medium tracking-tight text-base-content/15 sm:text-9xl">404</p>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">
          <span className="sr-only">404 — </span>Page not found
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-base-content/60">
          This page doesn’t exist or has been moved.
        </p>
        <div className="mt-8">
          <Button href="/" iconName="arrow-left" variant="primary">Back to dashboard</Button>
        </div>
      </section>
    </main>
  );
}
