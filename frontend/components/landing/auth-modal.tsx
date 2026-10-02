"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, CheckCircle2, AlertCircle, ArrowRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShineBorder } from "@/registry/magicui/shine-border";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export interface AvatarOption {
  id: string;
  name: string;
  url: string;
}

export const AVAILABLE_AVATARS: AvatarOption[] = [
  { id: "scientist", name: "Scientist", url: "/avatars/scientist.jpg" },
  { id: "clinician", name: "Clinician", url: "/avatars/nurse.jpg" },
  { id: "ai_bot", name: "AI Specialist", url: "/avatars/robot.jpg" },
  { id: "panda", name: "Panda", url: "/avatars/panda.jpg" },
  { id: "cat", name: "Cat", url: "/avatars/cat.jpg" },
  { id: "alien", name: "Alien", url: "/avatars/alien.jpg" },
];

// Backward-compatible aliases
export const AVATARS = AVAILABLE_AVATARS;
export const CLINICAL_ROLES = AVAILABLE_AVATARS;

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: "login" | "register";
}

export const AuthModal = ({
  isOpen,
  onClose,
  defaultMode = "login",
}: AuthModalProps) => {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">(defaultMode);
  const [selectedAvatar, setSelectedAvatar] = useState(AVAILABLE_AVATARS[0]);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [clinicalRole, setClinicalRole] = useState("Principal Hematologist");

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  // Prevent background scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (isSupabaseConfigured) {
        if (mode === "register") {
          const redirectUrl = typeof window !== "undefined"
            ? `${window.location.origin}/studio`
            : "https://sicklesight.vercel.app/studio";

          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: redirectUrl,
              data: {
                full_name: fullName,
                organization: organization,
                avatar_url: selectedAvatar.url,
                avatar_id: selectedAvatar.id,
                clinical_role: clinicalRole,
              },
            },
          });
          if (error) throw error;
          if (data.session && data.user) {
            localStorage.setItem(
              "clinical_session",
              JSON.stringify({
                id: data.user.id,
                email: data.user.email || email,
                name: fullName || email.split("@")[0],
                organization: organization || "SickleSight Clinical Lab",
                avatar: selectedAvatar.url,
                role: clinicalRole,
              })
            );
            window.dispatchEvent(new Event("storage"));
            onClose();
            router.push("/studio");
            return;
          }
          setMessage({
            type: "success",
            text: "Account registered! Please check your email to confirm your address before signing in.",
          });
          setMode("login");
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
          const meta = data.user?.user_metadata || {};
          localStorage.setItem(
            "clinical_session",
            JSON.stringify({
              id: data.user?.id,
              email: data.user?.email || email,
              name: meta.full_name || email.split("@")[0],
              organization: meta.organization || "SickleSight Clinical Lab",
              avatar: meta.avatar_url || selectedAvatar.url,
              role: meta.clinical_role || clinicalRole,
            })
          );
          window.dispatchEvent(new Event("storage"));
          onClose();
          router.push("/studio");
        }
      } else {
        // Guest / Demo Mode fallback
        localStorage.setItem(
          "clinical_session",
          JSON.stringify({
            name: fullName || "Guest Clinician",
            organization: organization || "Clinical Pathology Suite",
            avatar: selectedAvatar.url,
            role: clinicalRole,
          })
        );
        onClose();
        router.push("/studio");
      }
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Authentication failed. Please verify credentials.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGuestEntry = () => {
    localStorage.setItem(
      "clinical_session",
      JSON.stringify({
        name: "Clinical Operator (Demo)",
        organization: "SickleSight Diagnostic Lab",
        avatar: selectedAvatar.url,
        role: "Clinical Operator",
      })
    );
    onClose();
    router.push("/studio");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop overlay with blur */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog Container */}
      <div className="relative w-full max-w-[440px] z-10 animate-in fade-in zoom-in-95 duration-200">
        <Card className="relative w-full rounded-2xl border border-slate-300 dark:border-slate-800 shadow-2xl overflow-hidden bg-white dark:bg-slate-900">
          <ShineBorder
            borderRadius={16}
            borderWidth={1.5}
            duration={12}
            shineColor={["#A07CFE", "#FE8FB5", "#FFBE7B"]}
          />

          {/* Close button (curved) */}
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Tab Switcher: Sign In vs Register (Curved) */}
          <div className="px-6 pt-6 pr-14 pb-0">
            <div className="flex rounded-full bg-slate-100 dark:bg-slate-800/80 p-1 border border-slate-300 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMessage(null);
                }}
                className={`flex-1 py-1.5 text-xs font-black uppercase tracking-wider rounded-full transition-all cursor-pointer ${
                  mode === "login"
                    ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 border border-slate-300 dark:border-slate-700 shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setMessage(null);
                }}
                className={`flex-1 py-1.5 text-xs font-black uppercase tracking-wider rounded-full transition-all cursor-pointer ${
                  mode === "register"
                    ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 border border-slate-300 dark:border-slate-700 shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Register
              </button>
            </div>
          </div>

          <CardHeader className="text-center pb-3 pt-4">
            <CardTitle className="text-lg font-black uppercase tracking-tight">
              {mode === "login" ? "Sign In" : "Create Account"}
            </CardTitle>
            <CardDescription className="text-xs">
              {mode === "login"
                ? "Sign in to access the diagnostic studio & analyze blood smears."
                : "Create your account & choose your avatar below."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {message && (
              <div
                className={`p-2.5 rounded-lg text-xs font-medium flex items-center space-x-2 border ${
                  message.type === "success"
                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                    : "bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                }`}
              >
                {message.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            <form id="modal-auth-form" onSubmit={handleSubmit}>
              <div className="grid gap-3">
                {/* Avatar Selection Dropdown (Registration Only) */}
                {mode === "register" && (
                  <div className="relative grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Profile Avatar
                      </Label>
                      <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold uppercase font-telemetry">
                        Click to change
                      </span>
                    </div>

                    {/* Trigger Button */}
                    <button
                      type="button"
                      onClick={() => setIsAvatarMenuOpen(!isAvatarMenuOpen)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between transition-all cursor-pointer shadow-xs"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-sky-500 shadow-sm flex items-center justify-center bg-slate-200 dark:bg-slate-700 shrink-0">
                          <img
                            src={selectedAvatar.url}
                            alt={selectedAvatar.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="text-left">
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {selectedAvatar.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            Click to select from avatar library
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1 text-xs text-sky-600 dark:text-sky-400 font-bold">
                        <span>Change</span>
                        <ChevronDown className={`w-4 h-4 transition-transform ${isAvatarMenuOpen ? "rotate-180" : ""}`} />
                      </div>
                    </button>

                    {/* Dropdown Menu Popup */}
                    {isAvatarMenuOpen && (
                      <div className="absolute top-full left-0 right-0 z-30 mt-1.5 p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl animate-in fade-in zoom-in-95">
                        <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider font-telemetry">
                          Choose an Avatar
                        </div>
                        <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                          {AVAILABLE_AVATARS.map((av) => {
                            const isSelected = selectedAvatar.id === av.id;
                            return (
                              <button
                                key={av.id}
                                type="button"
                                onClick={() => {
                                  setSelectedAvatar(av);
                                  setIsAvatarMenuOpen(false);
                                }}
                                className={`p-2 rounded-xl flex flex-col items-center space-y-1.5 border transition-all cursor-pointer ${
                                  isSelected
                                    ? "border-sky-500 bg-sky-500/15 ring-1 ring-sky-500"
                                    : "border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 bg-slate-50/60 dark:bg-slate-800/40"
                                }`}
                              >
                                <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-300 dark:border-slate-600 bg-slate-200 dark:bg-slate-700 shrink-0">
                                  <img
                                    src={av.url}
                                    alt={av.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 truncate max-w-full">
                                  {av.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {mode === "register" && (
                  <>
                    <div className="grid gap-1">
                      <Label htmlFor="m-fullname" className="text-xs font-bold">
                        Full Name
                      </Label>
                      <Input
                        id="m-fullname"
                        type="text"
                        required
                        placeholder="e.g. Alex Morgan"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="rounded-lg"
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor="m-org" className="text-xs font-bold">
                        Organization / Affiliation
                      </Label>
                      <Input
                        id="m-org"
                        type="text"
                        required
                        placeholder="e.g. BioLab, University, or Clinic"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        className="rounded-lg"
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor="m-role" className="text-xs font-bold">
                        Clinical Role / Title
                      </Label>
                      <Input
                        id="m-role"
                        type="text"
                        placeholder="e.g. Hematologist, Pathologist, ML Lead"
                        value={clinicalRole}
                        onChange={(e) => setClinicalRole(e.target.value)}
                        className="rounded-lg"
                      />
                    </div>
                  </>
                )}

                <div className="grid gap-1">
                  <Label htmlFor="m-email" className="text-xs font-bold">
                    Email Address
                  </Label>
                  <Input
                    id="m-email"
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-lg"
                  />
                </div>

                <div className="grid gap-1">
                  <Label htmlFor="m-password" className="text-xs font-bold">
                    Password
                  </Label>
                  <Input
                    id="m-password"
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-lg"
                  />
                </div>
              </div>
            </form>
          </CardContent>

          <CardFooter className="flex-col gap-2.5 pb-6">
            <Button
              type="submit"
              form="modal-auth-form"
              disabled={loading}
              className="w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              {loading ? "Processing..." : mode === "login" ? "Sign In & Enter Studio" : "Create Account & Enter Studio"}
            </Button>

            <button
              type="button"
              onClick={handleGuestEntry}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 font-semibold inline-flex items-center space-x-1 cursor-pointer transition-colors pt-1"
            >
              <span>Or continue as Guest</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </CardFooter>

        </Card>
      </div>
    </div>
  );
};
