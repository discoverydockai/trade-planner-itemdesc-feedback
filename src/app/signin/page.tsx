"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { track } from "@/lib/track";

const FIELD_LABEL = "text-sm font-medium text-text-primary mb-1.5 block";

export default function SignInPage() {
  const { signIn } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Demo auth — accept anything, just require an email-ish value for realism.
    if (!email.trim()) {
      setError("Please enter your email to continue.");
      return;
    }
    signIn({
      email: email.trim(),
      name: name.trim() || undefined,
      company: company.trim() || undefined,
    });
    track("sign_in", { email: email.trim() });
    router.push("/estimate");
  };

  return (
    <main className="min-h-screen flex flex-col">
      <Header />

      <section className="flex-1 bg-surface-secondary">
        <div className="max-w-md mx-auto px-4 sm:px-6 py-12 md:py-16">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-light text-text-primary">
              Sign in to FedEx
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              Access your Duty &amp; Tax estimator and more accurate landed-cost
              insights.
            </p>
          </div>

          <div className="rounded-lg border border-surface-border bg-white p-6 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className={FIELD_LABEL}>
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@company.com"
                />
              </div>

              <div>
                <label htmlFor="password" className={FIELD_LABEL}>
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className={FIELD_LABEL}>
                    Name
                  </label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label htmlFor="company" className={FIELD_LABEL}>
                    Company
                  </label>
                  <Input
                    id="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-sm text-confidence-weak">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                variant="orange"
                className="w-full h-12 font-bold uppercase tracking-wide"
              >
                Sign in
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-xs text-text-muted">
                <Lock className="h-3.5 w-3.5" />
                Demo sign-in — enter anything to continue.
              </p>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-text-secondary">
            New to FedEx?{" "}
            <button className="text-text-link hover:underline">
              Create an account
            </button>
          </p>
        </div>
      </section>

      <Footer />
    </main>
  );
}
