import * as React from "react";
import { createRoot } from "react-dom/client";
import { ConvexHttpClient } from "convex/browser";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { anyApi as api, getFunctionName } from "convex/server";
import { ConvexAuthProvider, useAuthActions } from "@convex-dev/auth/react";
import { CircleNotch } from "@phosphor-icons/react/dist/csr/CircleNotch";
import { Lock } from "@phosphor-icons/react/dist/csr/Lock";
import Dashboard from "./Dashboard";

function Spinner() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-muted-foreground">
      <span role="status"><CircleNotch className="size-6 animate-spin" aria-hidden /><span className="sr-only">Checking your session…</span></span>
    </div>
  );
}

const inputCls =
  "h-10 w-full rounded-md border border-border-strong bg-background px-3 text-sm outline-none focus:border-primary";

function LoginForm() {
  const { signIn } = useAuthActions();
  const status: { hasAdmin: boolean } | undefined = useQuery(api.setup.status);
  const firstRun = status?.hasAdmin === false;
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || status === undefined) return;
    setBusy(true);
    setErr(null);
    const fd = new FormData(e.currentTarget);
    fd.set("flow", firstRun ? "signUp" : "signIn");
    try {
      await signIn("password", fd);
    } catch {
      setErr(firstRun ? "Could not create the owner account." : "Wrong email or password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[70vh] place-items-center px-5">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-xl border border-border bg-background p-7 shadow-[var(--shadow-card)]"
      >
        <div className="mb-5 flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-md bg-muted text-muted-foreground">
            <Lock weight="bold" className="size-4" />
          </span>
          <div>
            <h1 className="text-[15px] font-semibold tracking-[-0.01em]">
              {firstRun ? "Create the owner account" : "Admin sign in"}
            </h1>
            <p className="text-[13px] text-faint">
              {firstRun ? "First signup claims ownership." : "Manage the template catalogue."}
            </p>
          </div>
        </div>
        <div className="space-y-3">
          {firstRun ? (
            <>
              <input name="name" aria-label="Name" placeholder="Name" autoComplete="name" className={inputCls} />
              <input name="signupKey" type="password" aria-label="Setup key, if configured"
                placeholder="Setup key (if configured)" autoComplete="off" className={inputCls} />
            </>
          ) : null}
          <input
            name="email"
            aria-label="Email"
            type="email"
            required
            placeholder="Email"
            autoComplete="email"
            className={inputCls}
          />
          <input
            name="password"
            aria-label="Password"
            type="password"
            required
            placeholder="Password"
            autoComplete={firstRun ? "new-password" : "current-password"}
            className={inputCls}
          />
          {err ? (
            <p role="alert" className="text-[13px] text-[#f13242]">
              {err}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy || status === undefined}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-primary text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <CircleNotch className="size-4 animate-spin" /> : null}
            {firstRun ? "Create account" : "Sign in"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Gate() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return <Spinner />;
  if (!isAuthenticated) return <LoginForm />;
  return <Dashboard />;
}

// Only called by the Svelte page after the server has supplied an approved URL.
export function mountAdmin(target: HTMLElement, url: string, failed: () => void) {
  if (!url.trim()) throw new Error("Admin service unavailable");

  const http = new ConvexHttpClient(url);
  const client = new ConvexReactClient(url);
  const action: typeof client.action = client.action.bind(client);
  // Preserve HTTP password sign-in before the socket is ready. Authenticated
  // actions, including sign-out, use the client that owns the session.
  client.action = (ref, ...args) =>
    getFunctionName(ref) === "auth:signIn"
      ? http.action(ref, ...args)
      : action(ref, ...args);

  const root = createRoot(target, { onUncaughtError: failed });
  root.render(
    <ConvexAuthProvider client={client}>
      <Gate />
    </ConvexAuthProvider>
  );

  return () => {
    root.unmount();
    void client.close();
  };
}
