"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { LockKeyhole, Mail, ArrowRight, LoaderCircle } from "lucide-react";
import { clearBgValidity, setBgValidity } from "@/lib/form-validation";

export function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const result = await authClient.signIn.email({ email, password });
    setBusy(false);
    if (result.error) {
      setError("Невалиден имейл или парола.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }
  return (
    <form className="login-card" onSubmit={submit}>
      <div className="login-icon">
        <LockKeyhole size={22} />
      </div>
      <span className="eyebrow">АДМИНИСТРАТИВЕН ДОСТЪП</span>
      <h1>
        Добре дошли
        <br />
        <em>отново.</em>
      </h1>
      <p>Влезте, за да управлявате домашните работи.</p>
      <label className="field-label">
        Имейл адрес
        <div className="input-wrap">
          <Mail size={17} />
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => {
              clearBgValidity(e);
              setEmail(e.target.value);
            }}
            onInvalid={(e) =>
              setBgValidity(e, {
                valueMissing: "Моля, въведете имейл адрес.",
                typeMismatch: "Моля, въведете валиден имейл адрес.",
              })
            }
            placeholder="admin@school.bg"
          />
        </div>
      </label>
      <label className="field-label">
        Парола
        <div className="input-wrap">
          <LockKeyhole size={17} />
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => {
              clearBgValidity(e);
              setPassword(e.target.value);
            }}
            onInvalid={(e) =>
              setBgValidity(e, {
                valueMissing: "Моля, въведете парола.",
              })
            }
            placeholder="Въведете паролата"
          />
        </div>
      </label>
      {error && <div className="form-error">{error}</div>}
      <button className="primary-button" disabled={busy}>
        {busy ? (
          <LoaderCircle className="spin" size={18} />
        ) : (
          <>
            Вход в панела <ArrowRight size={17} />
          </>
        )}
      </button>
      <Link className="back-link" href="/">
        ← Обратно към домашните
      </Link>
    </form>
  );
}