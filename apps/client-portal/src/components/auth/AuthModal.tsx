import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import {
  Cpu,
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  X,
  AlertCircle,
  Loader2,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { FortunaLogo } from "@/components/common/FortunaLogo";

export function AuthModal({
  isOpen,
  onClose,
  initialMode = "signin",
  onAuthSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "signin" | "signup";
  onAuthSuccess?: () => void;
}) {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    setError(null);

    try {
      if (mode === "signin") {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password, displayName.trim());
      }
      onAuthSuccess?.();
      onClose();
    } catch (err: any) {
      console.error("Auth error:", err);
      let msg = err.message || "Authentication failed. Please check your credentials.";
      if (err.code === "auth/invalid-credential" || err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        msg = "Invalid email or password. Please try again.";
      } else if (err.code === "auth/email-already-in-use") {
        msg = "An account with this email already exists. Please sign in instead.";
      } else if (err.code === "auth/weak-password") {
        msg = "Password should be at least 6 characters.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      onAuthSuccess?.();
      onClose();
    } catch (err: any) {
      console.error("Google Auth error:", err);
      if (err.code !== "auth/popup-closed-by-user") {
        setError(err.message || "Google sign-in failed.");
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-fade-in font-['Google_Sans',sans-serif]">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#090a0f] p-8 shadow-2xl space-y-6 relative animate-scale-in">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#12141c] transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#050608] border border-[#ccff00]/30 flex items-center justify-center mx-auto shadow-[0_0_18px_rgba(204,255,0,0.25)]">
            <FortunaLogo size={22} glow />
          </div>
          <h2 className="text-xl font-extrabold text-white font-mono">
            {mode === "signin" ? "Sign In to PARS FORTUNA" : "Create Enterprise Account"}
          </h2>
          <p className="text-xs text-zinc-400">
            {mode === "signin"
              ? "Access your isolated business intelligence workspace"
              : "Provision your business chatbot and attached knowledge base"}
          </p>
        </div>

        {/* Auth Mode Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-[#050608] border border-white/10 text-xs font-semibold font-mono">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={cn(
              "py-2 rounded-lg transition-all cursor-pointer",
              mode === "signin"
                ? "bg-[#12141c] text-white shadow-xs border border-white/10"
                : "text-zinc-400 hover:text-white"
            )}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={cn(
              "py-2 rounded-lg transition-all cursor-pointer",
              mode === "signup"
                ? "bg-[#12141c] text-white shadow-xs border border-white/10"
                : "text-zinc-400 hover:text-white"
            )}
          >
            Create Account
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800 text-red-300 text-xs flex items-start gap-2.5 font-mono">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-400" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* Google / Gmail SSO Button */}
        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={googleLoading || loading}
          className="w-full py-2.5 px-4 rounded-xl bg-[#050608] hover:bg-[#12141c] border border-white/10 hover:border-white/20 text-xs font-semibold text-white transition-all cursor-pointer flex items-center justify-center gap-3 disabled:opacity-50 font-mono"
        >
          {googleLoading ? (
            <Loader2 size={15} className="animate-spin text-[#ccff00]" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>Continue with Google / Gmail</span>
        </button>

        <div className="flex items-center gap-3 font-mono">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-[10px] uppercase text-zinc-500 font-semibold">
            Or with email
          </span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Manual Email/Password Form */}
        <form onSubmit={handleEmailAuth} className="space-y-4 text-xs font-mono">
          {mode === "signup" && (
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Your Full Name</label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] font-medium transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block font-semibold text-zinc-300 mb-1">Corporate Email Address</label>
            <div className="relative">
              <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] font-medium transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-zinc-300 mb-1">Password</label>
            <div className="relative">
              <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-9 py-2 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] font-medium transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-2.5 rounded-xl bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold text-xs transition-all duration-300 shadow-[0_0_20px_rgba(204,255,0,0.25)] hover:shadow-[0_0_28px_rgba(204,255,0,0.45)] hover:scale-[1.01] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 mt-2 font-mono"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            <span>
              {mode === "signin"
                ? loading ? "Signing in..." : "Sign In to Workspace"
                : loading ? "Creating Account..." : "Create Account & Continue"}
            </span>
            {!loading && <ArrowRight size={14} />}
          </button>
        </form>

        <div className="pt-2 text-center text-[11px] text-zinc-500 font-mono">
          By continuing, you agree to PARS FORTUNA's Enterprise Cloud Terms of Service.
        </div>
      </div>
    </div>
  );
}
