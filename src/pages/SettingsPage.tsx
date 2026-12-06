import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  Palette,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  authApi,
  filesApi,
  formatBytes,
  type UserProfile,
} from '../services/platformApi';
import { BlurReveal } from '../components/motion/BlurReveal';
import { usePageMeta } from '../hooks/usePageMeta';

const THEME_OPTIONS: Array<{
  id: UserProfile['themePreference'];
  label: string;
  description: string;
}> = [
  {
    id: 'obsidian',
    label: 'Obsidian Black',
    description: 'Signature pure-black AxiomMap contrast with electric-blue highlights.',
  },
  {
    id: 'midnight',
    label: 'Midnight Indigo',
    description: 'Deep navy-black ambient canvas tuned for extended reading.',
  },
  {
    id: 'deep-slate',
    label: 'Deep Slate',
    description: 'Charcoal dark surfaces with softer border separation.',
  },
];

export default function SettingsPage() {
  usePageMeta(
    'Settings — AxiomMap',
    'Manage your AxiomMap profile, password, private storage usage, and dark theme preferences.'
  );

  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [organization, setOrganization] = useState(user?.organization ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [themePreference, setThemePreference] = useState<
    UserProfile['themePreference']
  >(user?.themePreference ?? 'obsidian');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [storageUsed, setStorageUsed] = useState(0);
  const [storageQuota, setStorageQuota] = useState(500 * 1024 * 1024);
  const [fileCount, setFileCount] = useState(0);

  useEffect(() => {
    filesApi
      .list()
      .then((res) => {
        setStorageUsed(res.storageUsedBytes);
        setStorageQuota(res.storageQuotaBytes);
        setFileCount(res.files.length);
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage(null);
    setProfileError(null);
    try {
      await updateProfile({ name, organization, bio, themePreference });
      setProfileMessage('Profile and preferences saved.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Unable to save settings.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (event: FormEvent) => {
    event.preventDefault();
    setSavingPassword(true);
    setPasswordMessage(null);
    setPasswordError(null);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPasswordMessage('Password updated successfully.');
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to update password.'
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const storagePercent = Math.min(
    100,
    Math.round((storageUsed / Math.max(1, storageQuota)) * 100)
  );

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24 px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <BlurReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-sky-300/80 text-xs uppercase tracking-widest mb-3">
              Account &amp; Workspace Preferences
            </p>
            <h1
              className="text-4xl sm:text-6xl text-white tracking-tight"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Workspace <em className="italic text-white/65">Settings</em>
            </h1>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="liquid-glass rounded-full px-5 py-2.5 text-xs text-white/80 hover:text-white inline-flex items-center gap-2 w-fit"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </BlurReveal>

        {/* Profile & Theme Form */}
        <form
          onSubmit={handleSaveProfile}
          className="liquid-glass rounded-3xl p-6 sm:p-8 bg-white/[0.015] space-y-6"
        >
          <div className="flex items-center gap-2.5 text-white font-medium text-lg">
            <User className="w-5 h-5 text-sky-300" />
            <h2>Profile &amp; Theme</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-widest text-white/45">
                Full Name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400/60"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-widest text-white/45">
                Email Address
              </span>
              <input
                type="email"
                disabled
                value={user?.email ?? ''}
                className="w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm text-white/50 cursor-not-allowed"
              />
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-widest text-white/45">
              Institution / Organization
            </span>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="University, lab, or company (optional)"
              className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-widest text-white/45">
              Research Focus / Bio
            </span>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Briefly describe your research areas..."
              className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
            />
          </label>

          {/* Theme Preferences */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/50">
              <Palette className="w-4 h-4 text-sky-300" />
              <span>Dark Theme Preference</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemePreference(opt.id)}
                  className={`rounded-2xl p-4 text-left transition-all border ${
                    themePreference === opt.id
                      ? 'bg-sky-500/15 border-sky-400/50 text-white'
                      : 'bg-black/45 border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  <p className="text-sm font-medium">{opt.label}</p>
                  <p className="text-[11px] text-white/50 mt-1 leading-relaxed">
                    {opt.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {profileMessage && (
            <p className="text-xs text-emerald-300 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{profileMessage}</span>
            </p>
          )}
          {profileError && (
            <p className="text-xs text-rose-300">{profileError}</p>
          )}

          <div>
            <button
              type="submit"
              disabled={savingProfile}
              className="bg-white text-black rounded-full px-7 py-2.5 text-xs sm:text-sm font-medium hover:bg-white/90 disabled:opacity-60 inline-flex items-center gap-2"
            >
              {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Profile &amp; Preferences</span>
            </button>
          </div>
        </form>

        {/* Storage Information */}
        <div className="liquid-glass rounded-3xl p-6 sm:p-8 bg-white/[0.015] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-white font-medium text-lg">
              <HardDrive className="w-5 h-5 text-sky-300" />
              <h2>Private Storage Usage</h2>
            </div>
            <span className="text-xs text-white/60">
              {fileCount} uploaded file{fileCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/55">Used</span>
              <span className="text-white font-medium">
                {formatBytes(storageUsed)} of {formatBytes(storageQuota)} (
                {storagePercent}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-300 transition-all"
                style={{
                  width: `${Math.max(storageUsed > 0 ? 2 : 0, storagePercent)}%`,
                }}
              />
            </div>
            <p className="text-[11px] text-white/45">
              Per-file upload limit: 25 MB · Strictly isolated per user account.
            </p>
          </div>
        </div>

        {/* Password Change */}
        <form
          onSubmit={handlePasswordChange}
          className="liquid-glass rounded-3xl p-6 sm:p-8 bg-white/[0.015] space-y-5"
        >
          <div className="flex items-center gap-2.5 text-white font-medium text-lg">
            <KeyRound className="w-5 h-5 text-sky-300" />
            <h2>Account Security</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="rounded-2xl bg-black/70 border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="rounded-2xl bg-black/70 border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
            />
          </div>

          {passwordMessage && (
            <p className="text-xs text-emerald-300">{passwordMessage}</p>
          )}
          {passwordError && (
            <p className="text-xs text-rose-300">{passwordError}</p>
          )}

          <button
            type="submit"
            disabled={savingPassword}
            className="liquid-glass rounded-full px-6 py-2.5 text-xs sm:text-sm text-white hover:bg-white/10 inline-flex items-center gap-2"
          >
            {savingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Update Password</span>
          </button>
        </form>
      </div>
    </div>
  );
}
