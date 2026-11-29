import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLang, L } from "../components/shared";
import { useAuth, useSettings } from "../store";
import { useSeo } from "../seo";

function useNoIndex(path, title) {
const lang = useLang();
useSeo({
lang,
path,
title: "${title} | Vaanavil Paints",
noindex: true,
translated: false
});
}

export function Login() {
const lang = useLang();
const nav = useNavigate();
const location = useLocation();
const auth = useAuth();

useNoIndex("/login", "Login");

const [f, setF] = useState({
email: "",
password: ""
});

const [err, setErr] = useState("");
const [busy, setBusy] = useState(false);
const [showPassword, setShowPassword] = useState(false);

const go = async (e) => {
e.preventDefault();
setBusy(true);
setErr("");

try {
  const r = await api.post("/api/auth/login", f);

  auth.login(r.token, r.name);

  nav(location.state?.from || L(lang, "/account"), {
    replace: true
  });
} catch (x) {
  setErr(x.message);
}

setBusy(false);

};

return (
<div className="container s">
<form className="form" onSubmit={go}>
<h1>Login</h1>

    <label>
      Email
      <input
        type="email"
        required
        value={f.email}
        onChange={(e) =>
          setF({ ...f, email: e.target.value })
        }
        autoComplete="email"
      />
    </label>

    <label>
      Password
      <div className="password-toggle-wrap">
  <input
    type={showPassword ? "text" : "password"}
    required
    value={f.password}
    onChange={(e) =>
      setF({ ...f, password: e.target.value })
    }
    autoComplete="current-password"
  />

  <button
    type="button"
    className="password-toggle-btn"
    onClick={() => setShowPassword((prev) => !prev)}
    aria-label={showPassword ? "Hide password" : "Show password"}
  >
    {showPassword ? "Hide" : "Show"}
  </button>
</div>
    </label>

    {err && (
      <div className="msg" role="alert">
        {err}
      </div>
    )}

    <button className="btn" disabled={busy}>
      {busy ? "Logging in..." : "Login"}
    </button>

    <p>
      New here?{" "}
      <Link to={L(lang, "/register")}>
        Create an account
      </Link>
    </p>
  </form>
</div>

);
}

export function Register() {
const lang = useLang();
const nav = useNavigate();
const auth = useAuth();
const s = useSettings();

useNoIndex("/register", "Register");

const [f, setF] = useState({
name: "",
email: "",
phone: "",
password: ""
});

const [err, setErr] = useState("");
const [busy, setBusy] = useState(false);
const [showPassword, setShowPassword] = useState(false);

const set = (k) => (e) =>
setF({ ...f, [k]: e.target.value });

const go = async (e) => {
e.preventDefault();
setBusy(true);
setErr("");

try {
  const r = await api.post("/api/auth/register", f);

  if (r.otp_required) {
    nav(L(lang, "/verify-otp"), {
      state: { email: r.email }
    });
  } else {
    auth.login(r.token, r.name);
    nav(L(lang, "/account"));
  }
} catch (x) {
  setErr(x.message);
}

setBusy(false);

};

return (
<div className="container s">
<form className="form" onSubmit={go}>
<h1>Create account</h1>

    <label>
      Name
      <input
        required
        minLength={2}
        value={f.name}
        onChange={set("name")}
        autoComplete="name"
      />
    </label>

    <label>
      Email
      <input
        type="email"
        required
        value={f.email}
        onChange={set("email")}
        autoComplete="email"
      />
    </label>

    <label>
      Phone
      <input
        type="tel"
        required
        value={f.phone}
        onChange={set("phone")}
        autoComplete="tel"
      />
    </label>

    <label>
      Password (min 8 characters)
      <div className="password-toggle-wrap">
  <input
    type={showPassword ? "text" : "password"}
    required
    minLength={8}
    maxLength={72}
    value={f.password}
    onChange={set("password")}
    autoComplete="new-password"
  />

  <button
    type="button"
    className="password-toggle-btn"
    onClick={() => setShowPassword((prev) => !prev)}
    aria-label={showPassword ? "Hide password" : "Show password"}
  >
    {showPassword ? "Hide" : "Show"}
  </button>
</div>
    </label>

    {s.otp_enabled && (
      <p className="note">
        We will email a verification code to confirm your address.
      </p>
    )}

    {err && (
      <div className="msg" role="alert">
        {err}
      </div>
    )}

    <button className="btn" disabled={busy}>
      {busy ? "Creating account..." : "Register"}
    </button>

    <p>
      Already registered?{" "}
      <Link to={L(lang, "/login")}>
        Login
      </Link>
    </p>
  </form>
</div>

);
}

export function VerifyOtp() {
const lang = useLang();
const nav = useNavigate();
const auth = useAuth();
const { state } = useLocation();

useNoIndex("/verify-otp", "Verify");

const [email, setEmail] = useState(state?.email || "");
const [code, setCode] = useState("");
const [err, setErr] = useState("");
const [info, setInfo] = useState("");
const [busy, setBusy] = useState(false);

const go = async (e) => {
e.preventDefault();
setErr("");
setBusy(true);

try {
  const r = await api.post("/api/auth/verify-otp", {
    email,
    code
  });

  auth.login(r.token, r.name);
  nav(L(lang, "/account"));
} catch (x) {
  setErr(x.message);
}

setBusy(false);

};

const resend = async () => {
setErr("");
setInfo("");

try {
  await api.post("/api/auth/resend-otp", { email });

  setInfo(
    "If the email is registered, a new code has been sent."
  );
} catch (x) {
  setErr(x.message);
}

};

return (
<div className="container s">
<form className="form" onSubmit={go}>
<h1>Verify your email</h1>

    <label>
      Email
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </label>

    <label>
      6-digit code
      <input
        required
        inputMode="numeric"
        pattern="[0-9]{6}"
        maxLength={6}
        value={code}
        onChange={(e) =>
          setCode(e.target.value.replace(/\D/g, ""))
        }
        autoComplete="one-time-code"
      />
    </label>

    {err && (
      <div className="msg" role="alert">
        {err}
      </div>
    )}

    {info && (
      <div className="msg ok">
        {info}
      </div>
    )}

    <button className="btn" disabled={busy}>
      {busy ? "Verifying..." : "Verify"}
    </button>

    <button
      type="button"
      className="btn ghost"
      onClick={resend}
    >
      Resend code
    </button>
  </form>
</div>

);
}