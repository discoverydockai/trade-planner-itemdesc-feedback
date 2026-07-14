import type { Metadata } from "next";
import { GateForm } from "./gate-form";

export const metadata: Metadata = {
  title: "Private research environment",
  robots: { index: false, follow: false },
};

export default function GatePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center text-base text-neutral-700">
          This is a private research environment.
        </p>
        <GateForm />
      </div>
    </main>
  );
}
