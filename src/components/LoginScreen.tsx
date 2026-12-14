import React, { useState, useEffect } from 'react';
import {
  KeyRound,
  Lock,
  UserCheck,
  Crown,
  Eye,
  EyeOff,
  ArrowRight,
  Globe,
  Mail,
  Users,
  Sun,
  Moon,
} from 'lucide-react';
import {
  validateMasterGoogleSignInEmail,
  type TeamUserAccount,
  type ActiveTeamUserSession,
} from '../utils/studioLogic';

interface LoginScreenProps {
  studioName: string;
  createdTeamUsers: TeamUserAccount[];
  activeWorkspaceKey: string;
  prefillUserId?: string;
  prefillAccessKey?: string;
  initialMode?: 'team' | 'master';
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  isGoogleLoggingIn: boolean;
  onTeamUserLogin: (input: {
    userId: string;
    password: string;
    accessKey: string;
    accessKeyAutoFilled?: boolean;
  }) =>
    | { valid: boolean; error: string; session?: ActiveTeamUserSession }
    | Promise<{ valid: boolean; error: string; session?: ActiveTeamUserSession }>;
  onMasterCredentialsLogin: (input: {
    email: string;
    accessKeyOrPassword: string;
  }) => { valid: boolean; error: string; session?: ActiveTeamUserSession };
  onMasterGoogleLogin: () => Promise<boolean | { valid: boolean; error?: string }>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  studioName,
  createdTeamUsers,
  activeWorkspaceKey,
  prefillUserId = '',
  prefillAccessKey = '',
  initialMode = 'team',
  darkMode = true,
  onToggleDarkMode,
  isGoogleLoggingIn,
  onTeamUserLogin,
  onMasterCredentialsLogin,
  onMasterGoogleLogin,
}) => {
  const [loginTab, setLoginTab] = useState<'team' | 'master'>(initialMode);

  // Team User Login fields (User ID + Password + optional Team Access Key created by Master)
  const [userId, setUserId] = useState<string>(prefillUserId || '');
  const [password, setPassword] = useState<string>('');
  const [teamAccessKey, setTeamAccessKey] = useState<string>(prefillAccessKey || '');
  const [accessKeyAutoFilled, setAccessKeyAutoFilled] = useState<boolean>(false);
  const [isTeamSubmitting, setIsTeamSubmitting] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [teamError, setTeamError] = useState<string>('');

  // Master Account Login fields (Strictly empty — never prefilled)
  const [masterEmail, setMasterEmail] = useState<string>('');
  const [masterKey, setMasterKey] = useState<string>('');
  const [showMasterKey, setShowMasterKey] = useState<boolean>(false);
  const [masterError, setMasterError] = useState<string>('');

  useEffect(() => {
    if (prefillUserId) {
      setLoginTab('team');
      setUserId(prefillUserId);
    }
    if (prefillAccessKey) {
      setTeamAccessKey(prefillAccessKey);
      setAccessKeyAutoFilled(false);
    }
  }, [prefillUserId, prefillAccessKey]);

  const handleUserIdInputChange = (rawVal: string) => {
    const upperId = rawVal.toUpperCase();
    setUserId(upperId);
    setTeamError('');
    const matched = (createdTeamUsers || []).find(
      (u) => (u.userId || '').trim().toUpperCase() === upperId.trim()
    );
    if (matched && matched.accessKey) {
      setTeamAccessKey(matched.accessKey.toUpperCase());
      setAccessKeyAutoFilled(true);
    } else if (accessKeyAutoFilled) {
      setTeamAccessKey('');
      setAccessKeyAutoFilled(false);
    }
  };

  const handleSubmitTeamLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTeamSubmitting) return;
    setTeamError('');
    setIsTeamSubmitting(true);
    try {
      const cleanId = userId.trim().toUpperCase();
      const enteredKey = teamAccessKey.trim().toUpperCase();
      const res = await onTeamUserLogin({
        userId: cleanId,
        password,
        accessKey: enteredKey,
        accessKeyAutoFilled: Boolean(enteredKey && accessKeyAutoFilled),
      });
      if (!res.valid) {
        setTeamError(res.error);
      }
    } finally {
      setIsTeamSubmitting(false);
    }
  };

  const handleSubmitMasterLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setMasterError('');
    const res = onMasterCredentialsLogin({
      email: masterEmail,
      accessKeyOrPassword: masterKey,
    });
    if (!res.valid) {
      setMasterError(res.error);
    }
  };

  const isDark = darkMode;

  return (
    <div
      className={`fixed inset-0 z-50 overflow-y-auto flex flex-col justify-start sm:justify-between p-3 sm:p-6 select-none transition-colors ${
        isDark ? 'bg-[#070C14] text-white' : 'bg-[#FAFBFC] text-[#091E42]'
      }`}
    >
      {/* Ambient Glows */}
      <div
        className="fixed w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{ background: '#0052CC', top: '-80px', right: '-60px' }}
      />
      <div
        className="fixed w-80 h-80 rounded-full blur-3xl opacity-10 pointer-events-none"
        style={{ background: '#2684FF', bottom: '-60px', left: '-40px' }}
      />

      {/* Top Brand Header with Dark / Light Mode Action */}
      <header
        className={`relative z-10 w-full max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 py-2.5 border-b ${
          isDark ? 'border-[rgba(0,82,204,0.2)]' : 'border-[#DFE1E6]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center p-1 shadow-sm transition-colors shrink-0 overflow-hidden ${
              isDark
                ? 'bg-[#0E1726] border-[rgba(0,82,204,0.2)]'
                : 'bg-white border-[#DFE1E6]'
            }`}
          >
            <img
              src="/favicon.ico"
              alt="Film Studio Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span
              className={`font-display font-extrabold text-sm sm:text-base tracking-tight ${
                isDark ? 'text-white' : 'text-[#091E42]'
              }`}
            >
              FILM <span className="text-[#2684FF]">STUDIO</span>
            </span>
            <span
              className={`hidden sm:inline-block text-xs ml-2 ${
                isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
              }`}
            >
              &middot; {studioName || 'End to End Film Workspace'}
            </span>
          </div>
        </div>

        {/* Dark / Light Mode Toggle Action (Icon-only) */}
        {onToggleDarkMode && (
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`flex items-center justify-center w-9 h-9 rounded-lg border shadow-xs transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'bg-[#0E1726] border-[rgba(0,82,204,0.3)] text-white hover:bg-[#162444]'
                : 'bg-white border-[#DFE1E6] text-[#091E42] hover:bg-[#F4F5F7]'
            }`}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[#FFAB00]" />
            ) : (
              <Moon className="w-4 h-4 text-[#0052CC]" />
            )}
          </button>
        )}
      </header>

      {/* Main Single Centered Login Card */}
      <main className="relative z-10 w-full max-w-lg mx-auto mt-5 mb-6 sm:my-auto py-1 sm:py-6">
        <div
          className={`rounded-2xl shadow-2xl p-4 sm:p-7 border transition-colors ${
            isDark
              ? 'bg-[#0E1726] text-white border-[rgba(0,82,204,0.2)]'
              : 'bg-white text-[#091E42] border-[#DFE1E6]'
          }`}
        >
          {/* Mode Switcher Tabs */}
          <div
            className={`grid grid-cols-2 gap-1.5 p-1 border rounded-xl mb-4 sm:mb-5 ${
              isDark
                ? 'bg-[#0B132B] border-[rgba(0,82,204,0.2)]'
                : 'bg-[#F4F5F7] border-[#DFE1E6]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setLoginTab('team');
                setTeamError('');
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                loginTab === 'team'
                  ? 'bg-[#2684FF] text-white shadow-xs'
                  : isDark
                  ? 'text-[#8C9BAE] hover:text-white'
                  : 'text-[#5E6C84] hover:text-[#091E42]'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Team / Guest</span>
              <span className="hidden sm:inline">Team / Guest Login</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginTab('master');
                setMasterError('');
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                loginTab === 'master'
                  ? 'bg-[#2684FF] text-white shadow-xs'
                  : isDark
                  ? 'text-[#8C9BAE] hover:text-white'
                  : 'text-[#5E6C84] hover:text-[#091E42]'
              }`}
            >
              <Crown className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Master</span>
              <span className="hidden sm:inline">Master Account</span>
            </button>
          </div>

          {loginTab === 'team' ? (
            /* ───────── TAB 1: TEAM / GUEST LOGIN (User ID + Password + • Team Access Key) ───────── */
            <form onSubmit={handleSubmitTeamLogin} className="space-y-4">
              <div>
                <h1 className="font-display text-base sm:text-lg font-extrabold">
                  Team / Guest Login
                </h1>
                <p
                  className={`text-xs mt-0.5 ${
                    isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                  }`}
                >
                  Enter your Team or Guest User ID
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-user-id"
                  className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                  }`}
                >
                  Team or Guest User ID (Created by Master)
                </label>
                <div
                  className={`flex items-center gap-2 border focus-within:border-[#2684FF] rounded-lg px-3 py-2.5 ${
                    isDark
                      ? 'bg-[#0B132B] border-[rgba(0,82,204,0.2)]'
                      : 'bg-[#FAFBFC] border-[#DFE1E6]'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-[#2684FF] shrink-0" />
                  <input
                    id="login-user-id"
                    type="text"
                    value={userId}
                    onChange={(e) => handleUserIdInputChange(e.target.value)}
                    placeholder="Enter your User ID"
                    autoComplete="username"
                    className="w-full bg-transparent border-none outline-none text-sm font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-user-password"
                  className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                  }`}
                >
                  Password (Created by Master)
                </label>
                <div
                  className={`flex items-center gap-2 border focus-within:border-[#2684FF] rounded-lg px-3 py-2.5 ${
                    isDark
                      ? 'bg-[#0B132B] border-[rgba(0,82,204,0.2)]'
                      : 'bg-[#FAFBFC] border-[#DFE1E6]'
                  }`}
                >
                  <Lock className="w-4 h-4 text-[#2684FF] shrink-0" />
                  <input
                    id="login-user-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setTeamError('');
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full min-w-0 bg-transparent border-none outline-none text-sm font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className={`cursor-pointer shrink-0 ${
                      isDark
                        ? 'text-[#8C9BAE] hover:text-white'
                        : 'text-[#5E6C84] hover:text-[#091E42]'
                    }`}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-team-access-key"
                  className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                  }`}
                >
                  Team Access Key
                </label>
                <div
                  className={`flex items-center gap-2 border focus-within:border-[#2684FF] rounded-lg px-3 py-2.5 ${
                    isDark
                      ? 'bg-[#0B132B] border-[rgba(0,82,204,0.2)]'
                      : 'bg-[#FAFBFC] border-[#DFE1E6]'
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-[#2684FF] shrink-0" />
                  <input
                    id="login-team-access-key"
                    type="text"
                    value={teamAccessKey}
                    onChange={(e) => {
                      setTeamAccessKey(e.target.value.toUpperCase());
                      setAccessKeyAutoFilled(false);
                      setTeamError('');
                    }}
                    placeholder="Enter Team Access Key (or leave blank)"
                    className="w-full min-w-0 bg-transparent border-none outline-none text-sm font-mono font-bold"
                  />
                </div>
              </div>

              {teamError && (
                <div className="p-3 rounded-lg bg-[#DE350B]/15 border border-[#DE350B]/30 text-xs font-semibold text-[#FF7452]">
                  {teamError}
                </div>
              )}

              <button
                type="submit"
                disabled={isTeamSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-[#2684FF] hover:bg-[#0052CC] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{isTeamSubmitting ? 'Verifying Login…' : 'Login as Team / Guest User'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* ───────── TAB 2: MASTER ACCOUNT LOGIN ───────── */
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-base sm:text-lg font-extrabold">
                  Master Producer Sign In
                </h1>
                <p
                  className={`text-xs mt-0.5 ${
                    isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                  }`}
                >
                  Sign in with your Master Google account so users, keys, and backups sync live across Mobile &amp; Desktop.
                </p>
              </div>

              <button
                type="button"
                data-testid="master-google-signin-primary"
                disabled={isGoogleLoggingIn}
                onClick={async () => {
                  setMasterError('');
                  if (masterEmail.trim()) {
                    const emailCheck = validateMasterGoogleSignInEmail(masterEmail);
                    if (!emailCheck.valid) {
                      setMasterError(emailCheck.error);
                      return;
                    }
                  }
                  const res = await onMasterGoogleLogin();
                  if (res && typeof res === 'object' && !res.valid && res.error) {
                    setMasterError(res.error);
                  }
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Globe className="w-4 h-4 text-white shrink-0" />
                {isGoogleLoggingIn ? (
                  <span>Connecting Google Account…</span>
                ) : (
                  <>
                    <span className="sm:hidden">Sign in with Google (Sync Mobile &amp; Desktop)</span>
                    <span className="hidden sm:inline">Sign in with Google (Sync Mobile, Desktop &amp; Drive)</span>
                  </>
                )}
              </button>
              <p
                className={`text-[11px] text-center ${
                  isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                }`}
              >
                Recommended · Authorized Master Account only
              </p>

              <div className="relative flex py-1 items-center">
                <div
                  className={`flex-grow border-t ${
                    isDark ? 'border-[rgba(0,82,204,0.2)]' : 'border-[#DFE1E6]'
                  }`}
                />
                <span
                  className={`flex-shrink mx-3 text-[10px] font-semibold uppercase ${
                    isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                  }`}
                >
                  or local login (offline — no cloud sync)
                </span>
                <div
                  className={`flex-grow border-t ${
                    isDark ? 'border-[rgba(0,82,204,0.2)]' : 'border-[#DFE1E6]'
                  }`}
                />
              </div>

              <form onSubmit={handleSubmitMasterLogin} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="master-email-input"
                    className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                    }`}
                  >
                    Master Account Email
                  </label>
                  <div
                    className={`flex items-center gap-2 border focus-within:border-[#2684FF] rounded-lg px-3 py-2.5 ${
                      isDark
                        ? 'bg-[#0B132B] border-[rgba(0,82,204,0.2)]'
                        : 'bg-[#FAFBFC] border-[#DFE1E6]'
                    }`}
                  >
                    <Mail className="w-4 h-4 text-[#2684FF] shrink-0" />
                    <input
                      id="master-email-input"
                      type="email"
                      value={masterEmail}
                      onChange={(e) => {
                        setMasterEmail(e.target.value);
                        setMasterError('');
                      }}
                      placeholder="Enter master admin email"
                      autoComplete="off"
                      className="w-full bg-transparent border-none outline-none text-sm font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="master-key-input"
                    className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDark ? 'text-[#8C9BAE]' : 'text-[#5E6C84]'
                    }`}
                  >
                    Master Access Key
                  </label>
                  <div
                    className={`flex items-center gap-2 border focus-within:border-[#2684FF] rounded-lg px-3 py-2.5 ${
                      isDark
                        ? 'bg-[#0B132B] border-[rgba(0,82,204,0.2)]'
                        : 'bg-[#FAFBFC] border-[#DFE1E6]'
                    }`}
                  >
                    <KeyRound className="w-4 h-4 text-[#2684FF] shrink-0" />
                    <input
                      id="master-key-input"
                      type={showMasterKey ? 'text' : 'password'}
                      value={masterKey}
                      onChange={(e) => {
                        setMasterKey(e.target.value);
                        setMasterError('');
                      }}
                      placeholder="Enter master access key"
                      autoComplete="off"
                      className="w-full bg-transparent border-none outline-none text-sm font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMasterKey((s) => !s)}
                      aria-label={showMasterKey ? 'Hide master key' : 'Show master key'}
                      className={`cursor-pointer ${
                        isDark
                          ? 'text-[#8C9BAE] hover:text-white'
                          : 'text-[#5E6C84] hover:text-[#091E42]'
                      }`}
                    >
                      {showMasterKey ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {masterError && (
                  <div className="p-3 rounded-lg bg-[#DE350B]/15 border border-[#DE350B]/30 text-xs font-semibold text-[#FF7452]">
                    {masterError}
                  </div>
                )}

                <button
                  type="submit"
                  className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isDark
                      ? 'border-[rgba(0,82,204,0.25)] bg-[#0B132B] hover:bg-[#162444] text-white'
                      : 'border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#F4F5F7] text-[#091E42]'
                  }`}
                >
                  <Crown className="w-4 h-4 text-[#2684FF]" />
                  <span>Login as Master Account (Local)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
