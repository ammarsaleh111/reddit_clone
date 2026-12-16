import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  Save,
  Shield,
  User,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import {
  confirmPasswordChange,
  getApiErrorMessage,
  requestPasswordChangeCode,
} from "../../../services/authservices";

export default function SettingsPage() {
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [username, setUsername] = useState(user?.username ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatar, setAvatar] = useState(user?.avatar ?? "");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [passwordOtpSent, setPasswordOtpSent] = useState(false);
  const [passwordCode, setPasswordCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      await updateProfile({
        username,
        bio,
        avatar: avatar.trim() || null,
      });
      setSaveSuccess(true);
    } catch (error) {
      setSaveError(getApiErrorMessage(error, "Unable to save profile changes."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(getApiErrorMessage(error, "Unable to sign out. Please try again."));
    }
  }

  async function handleRequestPasswordCode() {
    setPasswordBusy(true);
    setPasswordError(null);
    setPasswordMessage(null);
    try {
      await requestPasswordChangeCode();
      setPasswordOtpSent(true);
      setPasswordMessage(`A verification code was sent to ${user?.email}.`);
    } catch (error) {
      setPasswordError(getApiErrorMessage(error, "Unable to send a verification code."));
    } finally {
      setPasswordBusy(false);
    }
  }

  async function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);
    if (newPassword !== confirmNewPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    setPasswordBusy(true);
    try {
      await confirmPasswordChange(passwordCode, newPassword);
      setPasswordOtpSent(false);
      setPasswordCode("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordMessage("Your password has been changed.");
    } catch (error) {
      setPasswordError(getApiErrorMessage(error, "Unable to change your password."));
    } finally {
      setPasswordBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b0e16] text-[#e0e2ee] antialiased">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#474554]/30 bg-[#10131b]/85 px-6 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Link
            to="/profile"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#474554]/40 bg-[#181b24] text-[#c8c4d6] hover:border-[#c7bfff]"
          >
            <ArrowLeft size={16} />
          </Link>
          <span className="text-base font-semibold tracking-tight">Clauddit</span>
          <span className="rounded bg-[#484264] px-1.5 py-0.5 text-[10px] font-semibold text-[#b8b0d8]">
            SETTINGS
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg bg-[#1c1f28] px-3.5 py-1.5 text-xs text-[#c8c4d6] hover:text-[#ffb4ab]"
        >
          <LogOut size={14} /> Sign out
        </button>
      </header>
      {logoutError && (
        <p role="alert" className="mx-auto max-w-[1240px] px-4 pt-4 text-xs text-[#ffb4ab] lg:px-8">
          {logoutError}
        </p>
      )}

      <main className="mx-auto max-w-[1240px] px-4 py-8 lg:px-8">
        <div className="mb-8">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#c8c4d6]">
            Clauddit / Settings
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Profile & Security Parameters
          </h1>
          <p className="mt-2 text-sm text-[#c8c4d6]">
            Your profile is read from and saved to your account in the database.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <nav className="flex flex-col gap-1 rounded-xl bg-[#181b24] p-1.5 lg:sticky lg:top-20 lg:col-span-3 lg:self-start">
            {[
              ["#public-profile", "Public Profile", User],
              ["#account-info", "Account Info", BadgeCheck],
              ["#password-auth", "Account & Security", Shield],
              ["#privacy-data", "Preferences & Reading", Eye],
            ].map(([href, label, Icon]) => {
              const SectionIcon = Icon as typeof User;
              return (
                <a
                  key={href as string}
                  href={href as string}
                  className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-[#c8c4d6] hover:bg-[#272a32] hover:text-[#e0e2ee]"
                >
                  <SectionIcon size={16} /> {label as string}
                </a>
              );
            })}
          </nav>

          <div className="flex flex-col gap-8 lg:col-span-9">
            <section id="public-profile" className="rounded-xl bg-[#181b24] p-6">
              <div className="flex items-center gap-2">
                <User size={19} className="text-[#c7bfff]" />
                <h2 className="text-lg font-semibold">Public Profile Identity</h2>
              </div>
              <form onSubmit={handleSaveProfile}>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <label className="text-xs text-[#c8c4d6]">
                    Username
                    <input
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      minLength={3}
                      maxLength={30}
                      required
                      className="mt-2 w-full rounded-lg bg-[#1c1f28] px-3.5 py-2.5 font-mono text-sm text-[#e0e2ee] outline-none"
                    />
                  </label>
                  <label className="text-xs text-[#c8c4d6]">
                    Avatar URL
                    <input
                      type="url"
                      value={avatar}
                      onChange={(event) => setAvatar(event.target.value)}
                      maxLength={2048}
                      placeholder="https://example.com/avatar.png"
                      className="mt-2 w-full rounded-lg bg-[#1c1f28] px-3.5 py-2.5 text-sm text-[#e0e2ee] outline-none"
                    />
                  </label>
                  <label className="text-xs text-[#c8c4d6] md:col-span-2">
                    Bio
                    <textarea
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      rows={3}
                      maxLength={500}
                      className="mt-2 w-full resize-none rounded-lg bg-[#1c1f28] px-3.5 py-2.5 text-sm text-[#e0e2ee] outline-none"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="mt-5 flex items-center gap-2 rounded-lg bg-[#272a32] px-4 py-2 text-xs font-semibold text-[#928f9f]"
                >
                  <Save size={14} /> {isSaving ? "Saving..." : "Save Profile Changes"}
                </button>
                {saveError && (
                  <p role="alert" className="mt-3 text-xs text-[#ffb4ab]">
                    {saveError}
                  </p>
                )}
                {saveSuccess && (
                  <p role="status" className="mt-3 text-xs text-emerald-400">
                    Profile changes saved.
                  </p>
                )}
              </form>
            </section>

            <section id="account-info" className="rounded-xl bg-[#181b24] p-6">
              <div className="flex items-center gap-2">
                <BadgeCheck size={19} className="text-[#c7bfff]" />
                <h2 className="text-lg font-semibold">Account Information</h2>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-lg bg-[#1c1f28] p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#c8c4d6]">Email</p>
                  <p className="mt-2 text-sm text-[#e0e2ee]">{user?.email}</p>
                </div>
                <div className="rounded-lg bg-[#1c1f28] p-4">
                  <p className="text-[11px] uppercase tracking-wider text-[#c8c4d6]">Role</p>
                  <p className="mt-2 font-mono text-sm text-[#c7bfff]">{user?.role}</p>
                </div>
              </div>
            </section>

            <section id="password-auth" className="rounded-xl bg-[#181b24] p-6">
              <div className="flex items-center gap-2">
                <KeyRound size={19} className="text-[#c7bfff]" />
                <h2 className="text-lg font-semibold">Password & Authentication</h2>
              </div>
              <p className="mt-2 text-sm text-[#c8c4d6]">
                Verify your email address before choosing a new password.
              </p>
              <button
                type="button"
                onClick={handleRequestPasswordCode}
                disabled={passwordBusy}
                className="mt-5 flex items-center gap-2 rounded-lg bg-[#484264] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Lock size={14} />
                {passwordBusy ? "Sending..." : "Send code to account email"}
              </button>
              {passwordOtpSent && (
                <form onSubmit={handlePasswordChange} className="mt-5 grid gap-4 md:max-w-xl">
                  <label className="text-xs text-[#c8c4d6]">
                    Email verification code
                    <input
                      value={passwordCode}
                      onChange={(event) => setPasswordCode(event.target.value)}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      minLength={6}
                      maxLength={6}
                      required
                      className="mt-2 w-full rounded-lg bg-[#1c1f28] px-3.5 py-2.5 font-mono text-sm text-[#e0e2ee] outline-none"
                    />
                  </label>
                  <label className="text-xs text-[#c8c4d6]">
                    New password
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      className="mt-2 w-full rounded-lg bg-[#1c1f28] px-3.5 py-2.5 text-sm text-[#e0e2ee] outline-none"
                    />
                  </label>
                  <label className="text-xs text-[#c8c4d6]">
                    Confirm new password
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(event) => setConfirmNewPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      className="mt-2 w-full rounded-lg bg-[#1c1f28] px-3.5 py-2.5 text-sm text-[#e0e2ee] outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={passwordBusy}
                    className="flex items-center justify-center gap-2 rounded-lg bg-[#272a32] px-4 py-2 text-xs font-semibold text-[#e0e2ee] disabled:opacity-50"
                  >
                    {passwordBusy ? "Changing password..." : "Verify code and change password"}
                  </button>
                </form>
              )}
              {passwordError && (
                <p role="alert" className="mt-3 text-xs text-[#ffb4ab]">
                  {passwordError}
                </p>
              )}
              {passwordMessage && (
                <p role="status" className="mt-3 text-xs text-emerald-400">
                  {passwordMessage}
                </p>
              )}
            </section>

            <section id="privacy-data" className="rounded-xl bg-[#181b24] p-6">
              <div className="flex items-center gap-2">
                <Eye size={19} className="text-[#c7bfff]" />
                <h2 className="text-lg font-semibold">Privacy & Data</h2>
              </div>
              <p className="mt-2 text-sm text-[#c8c4d6]">
                Privacy preferences and activity data APIs are not implemented yet.
              </p>
              <div className="mt-5 rounded-lg bg-[#1c1f28] p-4 text-xs text-[#928f9f]">
                No preference changes are being saved locally or presented as persistent.
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
