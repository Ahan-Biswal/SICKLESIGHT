"use client";

import React, { useState, useEffect } from "react";
import { X, Check, CheckCircle2, AlertCircle, User, Building2, Briefcase, Camera } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AVAILABLE_AVATARS, AvatarOption } from "@/lib/avatars";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileModal = ({ isOpen, onClose }: ProfileModalProps) => {
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarOption>(AVAILABLE_AVATARS[0]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Load existing session data when modal opens
  useEffect(() => {
    if (!isOpen) return;

    setMessage(null);
    const stored = localStorage.getItem("clinical_session");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.name) setName(parsed.name);
        if (parsed.organization) setOrganization(parsed.organization);
        if (parsed.role) setRole(parsed.role);
        if (parsed.avatar) {
          const match = AVAILABLE_AVATARS.find((a) => a.url === parsed.avatar);
          if (match) {
            setSelectedAvatar(match);
          } else {
            setSelectedAvatar({
              id: "custom",
              name: "Custom Avatar",
              url: parsed.avatar,
            });
          }
        }
      } catch (e) {
        // ignore
      }
    }
  }, [isOpen]);

  // Prevent background scroll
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const stored = localStorage.getItem("clinical_session");
      const existing = stored ? JSON.parse(stored) : {};

      const updatedSession = {
        ...existing,
        name: name.trim() || "Clinician",
        organization: organization.trim() || "SickleSight Lab",
        role: role.trim() || "Clinical Specialist",
        avatar: selectedAvatar.url,
      };

      // 1. Update Supabase User Metadata if signed in
      if (isSupabaseConfigured) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session) {
          await supabase.auth.updateUser({
            data: {
              full_name: updatedSession.name,
              organization: updatedSession.organization,
              clinical_role: updatedSession.role,
              avatar_url: updatedSession.avatar,
            },
          });
        }
      }

      // 2. Persist to localStorage and dispatch event for immediate UI update
      localStorage.setItem("clinical_session", JSON.stringify(updatedSession));
      window.dispatchEvent(new Event("storage"));

      setMessage({
        type: "success",
        text: "Profile updated successfully!",
      });

      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Failed to update profile.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative w-full max-w-[480px] z-10 animate-in fade-in zoom-in-95 duration-200">
        <Card className="relative w-full rounded-2xl border border-slate-300 dark:border-slate-800 shadow-2xl overflow-hidden bg-white dark:bg-[#0a0e17]">
          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <CardHeader className="text-center pb-3 pt-6">
            <CardTitle className="text-xl font-black uppercase tracking-tight text-slate-900 dark:text-white font-telemetry">
              Clinician Profile Settings
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
              Customize your display name, clinical affiliation &amp; profile avatar.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 px-6 pb-6">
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

            <form onSubmit={handleSave} className="space-y-4">
              {/* Current Avatar Showcase & Selection Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 font-telemetry">
                    Choose Profile Avatar
                  </Label>
                  <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold uppercase font-telemetry">
                    {selectedAvatar.name}
                  </span>
                </div>

                {/* Avatar Grid */}
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 max-h-48 overflow-y-auto">
                  {AVAILABLE_AVATARS.map((av) => {
                    const isSelected = selectedAvatar.url === av.url;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setSelectedAvatar(av)}
                        className={`relative group p-1 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? "bg-sky-500/20 ring-2 ring-sky-500 shadow-sm"
                            : "hover:bg-slate-200/60 dark:hover:bg-slate-800/80"
                        }`}
                        title={av.name}
                      >
                        <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-700 group-hover:border-sky-400 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                          <img
                            src={av.url}
                            alt={av.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {isSelected && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-xs">
                            <Check className="w-2.5 h-2.5" />
                          </div>
                        )}
                        <span className="text-[9px] font-bold text-slate-600 dark:text-slate-400 truncate w-full text-center mt-1">
                          {av.name.split(" ")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Name Input */}
              <div className="space-y-1">
                <Label htmlFor="profile-name" className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                  <User className="w-3.5 h-3.5 text-sky-500" />
                  <span>Display Name / Full Name</span>
                </Label>
                <Input
                  id="profile-name"
                  type="text"
                  required
                  placeholder="e.g. Dr. Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {/* Organization Input */}
              <div className="space-y-1">
                <Label htmlFor="profile-org" className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                  <Building2 className="w-3.5 h-3.5 text-sky-500" />
                  <span>Organization / Affiliation</span>
                </Label>
                <Input
                  id="profile-org"
                  type="text"
                  placeholder="e.g. BioLab, University, or Clinic"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {/* Clinical Role / Title */}
              <div className="space-y-1">
                <Label htmlFor="profile-role" className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-sky-500" />
                  <span>Clinical Role / Designation</span>
                </Label>
                <Input
                  id="profile-role"
                  type="text"
                  placeholder="e.g. Principal Hematologist, ML Lead"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-1/3 py-2.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-2/3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-sky-600 hover:bg-sky-500 text-white shadow-md shadow-sky-600/25 flex items-center justify-center space-x-2 transition-all cursor-pointer disabled:opacity-50 font-telemetry"
                >
                  {loading ? (
                    <span>Saving Changes...</span>
                  ) : (
                    <>
                      <span>Save Changes</span>
                      <Check className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
