import Image from "next/image";

export default function Home() {
  return (
    <main className="mx-auto min-h-full w-full max-w-220 bg-background p-6 text-foreground  md:p-10">
      <h1 className="text-4xl font-bold">
        Welcome to Wryta 2.0
      </h1>

      <p className="mt-4 text-muted">
        Your theme system is working!
      </p>
    </main>
  );
}


// export const instant = false