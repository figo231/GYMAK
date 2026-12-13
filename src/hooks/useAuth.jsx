import { purgeThreadCacheExcept } from "../lib/chatCache";
import DefaultChatAvatarSync from '../components/DefaultChatAvatarSync';
import { tx } from "../lib/i18n/tx";
import {savePrivateAge,syncPrivateAge,validAge} from '../lib/privateAge';
import {termsPendingFor,clearTermsPending} from '../lib/termsPending';
import {acceptTerms} from '../lib/moderation';
import {markGuestData,hasGuestImport,inspectGuestImport,finishGuestImport,dataOwner,bindDataOwner} from "../lib/guestImport";
import {clearSignupFailure,takeSignupFailure} from "../lib/authFailureProbe";
import {findAccountStash,restoreAccountData,startFreshForAccount} from "../lib/accountSwitch";
import {flushPushPreferences} from "../lib/push/serverPreferences";
import { flushEncouragementStop } from "../lib/encouragement";
import { recordAppActivity,resetActivitySession } from '../lib/appActivity';
import { createContext, useContext, useEffect, useState } from "react";
import { supabase, supabaseConfig } from "../lib/supabaseClient";
import { createClient } from "@supabase/supabase-js";
import { syncManager } from "../lib/sync/syncManager";
import { registerForPush, removePushToken } from "../lib/push/pushService";
import { isOwnerAdmin } from "../lib/push/ownerBroadcast";
import { isDeveloperContentUser } from "../lib/developerContent";
import { setActiveOwner } from "../lib/guidedTarget";
import Store from "../lib/store/gymakStore";
import { parseAuthUrl, isDuplicateSignup, recoveryActive, setRecovery, withTimeout, runChangePassword } from "../lib/authLogic";

// Captured at load, before supabase-js strips the fragment, so a reload or late mount still knows.
const BOOT = typeof window !== "undefined" ? parseAuthUrl(window.location.hash, window.location.search) : {};
if (BOOT.type === "recovery" && typeof sessionStorage !== "undefined") setRecovery(sessionStorage, true);

const AuthContext = createContext(null);

const NO_CLIENT_ERROR = { message: tx("لسه معملناش ربط مع Supabase (متغيرات البيئة ناقصة). راجع .env.example.") };

// The session Supabase already persisted on this device, read without the network.
// Offline the client cannot refresh an expired access token, so getSession() ends up
// answering "no session" after a long retry; without this the app opens signed out
// (and, while the retry runs, the shell has nothing to render).
function storedSession(){
  try{
    if(!supabaseConfig?.url)return null;
    const ref=new URL(supabaseConfig.url).hostname.split('.')[0];
    const raw=localStorage.getItem('sb-'+ref+'-auth-token');
    if(!raw)return null;
    const parsed=JSON.parse(raw);
    return parsed&&parsed.user?parsed:null;
  }catch{return null;}
}

/**
 * Session persistence: supabase-js already persists the session to
 * localStorage under its own key and refreshes it silently in the
 * background — we don't need to hand-roll any of that. This provider's job
 * is just to (a) read the session once on mount so the UI doesn't flash a
 * "logged out" state while that lookup is in flight, and (b) subscribe to
 * onAuthStateChange so login/logout/token-refresh in *any* tab updates
 * every component reading useAuth() immediately.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guestImport,setGuestImport]=useState({status:"checking"});
  const [isPasswordRecovery, setIsPasswordRecoveryRaw] = useState(() => typeof sessionStorage !== "undefined" && recoveryActive(sessionStorage));
  const [linkError] = useState(BOOT.error || "");
  const setIsPasswordRecovery = (on) => { if (typeof sessionStorage !== "undefined") setRecovery(sessionStorage, on); setIsPasswordRecoveryRaw(on); };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    // Show the stored account at once, so a cold start with no network renders the
    // app instead of an empty screen while the token refresh is still failing.
    const cached = storedSession();
    if (cached) { setSession(cached); setLoading(false); }
    withTimeout(supabase.auth.getSession(), 1500).then(({ data }) => {
      if (data.session) { setSession(data.session); }
      else if (!cached || navigator.onLine !== false) { markGuestData(); setSession(null); }
      setLoading(false);
    }).catch(() => { setLoading(false); });

    // Cached chat threads belong to one account only. Whenever the account on
    // this device changes, every other account's cached rows are deleted, not
    // just hidden, and a sign-out leaves nothing behind.
    purgeThreadCacheExcept(session?.user?.id).catch(() => {});

    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Supabase fires this when the user lands back on the app via the
      // password-reset email link — it establishes a real (temporary)
      // session for the sole purpose of letting them set a new password.
      // We flag it so ResetPassword.jsx can tell "logged in normally"
      // apart from "here to set a new password", since both look like
      // a truthy `session` otherwise.
      if (event === "PASSWORD_RECOVERY") setIsPasswordRecovery(true);
      if (event === "SIGNED_OUT") { setIsPasswordRecovery(false); markGuestData(); }
      setSession(newSession);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  // Drive the sync engine off the same session state, rather than having
  // every screen that cares about sync re-derive "are we logged in" itself.
  // Skipped during a password-recovery session — that's a temporary session
  // for setting a new password, not a real "signed in, start syncing" state.
  // Owner view: the owner account sees all built-in content (checked server side).
  useEffect(() => {
    const userId = session?.user?.id;
    setActiveOwner(userId && !isPasswordRecovery ? userId : null);
    if (!userId || isPasswordRecovery) { Store.setOwnerView(false); return undefined; }
    const developerContent = isDeveloperContentUser(userId);
    Store.setOwnerView(developerContent);
    let cancelled = false;
    // The developer's bundled content never depends on a second network request.
    // Keep server authorization separate from this local display exception.
    if (!developerContent) isOwnerAdmin(userId).then((ok) => { if (!cancelled) Store.setOwnerView(ok); });
    return () => { cancelled = true; Store.setOwnerView(false); };
  }, [session?.user?.id, isPasswordRecovery]);

  useEffect(()=>{
    const id=session?.user?.id;let active=true;
    if(loading)return;
    if(!id||isPasswordRecovery){setGuestImport({status:"ready"});return;}
    const owner=dataOwner();
    if(owner&&owner!==id){
      // This account has its own saved copy on this device: swap it back in (the other account's data is stashed, never deleted).
      if(findAccountStash(id)){try{if(restoreAccountData(id)){setGuestImport({status:"ready",userId:id});return;}}catch{}}
      setGuestImport({status:"accountMismatch",userId:id});return;}
    if(!hasGuestImport()){bindDataOwner(id);setGuestImport({status:"ready",userId:id});return;}
    setGuestImport({status:"checking",userId:id});
    inspectGuestImport(id,supabase).then(review=>{if(active)setGuestImport({status:"review",userId:id,review});}).catch(error=>{if(active)setGuestImport({status:"error",userId:id,error});});
    return()=>{active=false;};
  },[session?.user?.id,isPasswordRecovery,loading]);
  function continueFreshOnDevice(){
    const id=session?.user?.id;if(!id||guestImport.userId!==id||guestImport.status!=="accountMismatch")throw Error("session_changed");
    startFreshForAccount(id);setGuestImport({status:"ready",userId:id});
  }
  async function completeGuestImport(choices){
    const id=session?.user?.id;if(!id||guestImport.userId!==id)throw Error("session_changed");
    await finishGuestImport(guestImport.review,choices,supabase);
    setGuestImport({status:"ready",userId:id});
  }

  useEffect(() => {
    const userId = session?.user?.id;
    if (userId && !isPasswordRecovery && guestImport.status==="ready" && guestImport.userId===userId) {
      syncManager.start(userId);
    } else {
      syncManager.stop();
    }
  }, [session?.user?.id, isPasswordRecovery,guestImport.status,guestImport.userId]);

  // Push notification token lifecycle, driven off the same session state —
  // kept as its own effect (not merged into the one above) so this and the
  // sync engine remain independently failing/succeeding: a push-setup
  // error can never affect sync starting, and vice versa.
  useEffect(() => {
    const userId = session?.user?.id;
    if (userId && !isPasswordRecovery) {
      flushPushPreferences(userId).catch(()=>{});
      registerForPush(userId);
    } else {
      removePushToken();
    }
  }, [session?.user?.id, isPasswordRecovery]);

  useEffect(() => {
    const id=session?.user?.id;
    if(!id || isPasswordRecovery){resetActivitySession();return;}
    const tick=()=>{recordAppActivity(id);flushPushPreferences(id).catch(()=>{});};tick();
    document.addEventListener('visibilitychange',tick);
    window.addEventListener('online',tick);
    const timer=setInterval(tick,15*60*1000);
    return ()=>{document.removeEventListener('visibilitychange',tick);window.removeEventListener('online',tick);clearInterval(timer);};
  },[session?.user?.id,isPasswordRecovery]);

  useEffect(()=>{
    const id=session?.user?.id;if(!id||isPasswordRecovery)return;
    const tick=()=>{flushEncouragementStop(id).catch(()=>{});};tick();
    window.addEventListener('online',tick);document.addEventListener('visibilitychange',tick);
    return()=>{window.removeEventListener('online',tick);document.removeEventListener('visibilitychange',tick);};
  },[session?.user?.id,isPasswordRecovery]);

  useEffect(()=>{const email=session?.user?.email;if(!session?.user?.id||isPasswordRecovery||!supabase||!termsPendingFor(email))return;let live=true;acceptTerms(supabase).then(()=>{if(live)clearTermsPending();}).catch(()=>{});return()=>{live=false;};},[session?.user?.id,session?.user?.email,isPasswordRecovery]);
  useEffect(()=>{const id=session?.user?.id;if(!id||isPasswordRecovery)return;const tick=()=>syncPrivateAge(id,supabase).catch(()=>{});tick();window.addEventListener('online',tick);window.addEventListener('gymak-private-age',tick);return()=>{window.removeEventListener('online',tick);window.removeEventListener('gymak-private-age',tick);};},[session?.user?.id,isPasswordRecovery]);

  async function signUp(email, password, identity) {
    if (!supabase) return { error: NO_CLIENT_ERROR };
    clearSignupFailure();
    const { data, error } = await withTimeout(supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/login`, ...(identity ? {data:{identity_version:"v1",display_name:identity.name.trim(),gender:identity.gender,username:identity.username.trim().toLowerCase(),private_age:Number(identity.age),private_age_recorded_at:Date.now()}} : {}) },
    }));
    if(!error&&!isDuplicateSignup(data)&&data?.user?.id&&validAge(identity?.age)){try{savePrivateAge(data.user.id,identity.age);}catch{}}
    const detail = takeSignupFailure();
    return { error, data, detail: error ? detail : null, duplicate: !error && isDuplicateSignup(data) };
  }

  async function signIn(email, password) {
    if (!supabase) return { error: NO_CLIENT_ERROR };
    const { error } = await withTimeout(supabase.auth.signInWithPassword({ email, password }));
    if (!error) {
      setIsPasswordRecovery(false);
      // A new password should end sessions on other devices; this one stays signed in. Best effort.
      try { await withTimeout(supabase.auth.signOut({ scope: "others" })); } catch { /* password already changed */ }
    }
    return { error };
  }

  async function signOut(options) {
    if (!supabase) return { error: NO_CLIENT_ERROR };
    // scope:"local" drops the session on this device without a server call, for
    // when the network revoke cannot go through (offline forgot-PIN recovery).
    const localOnly = options?.scope === "local";
    if (!localOnly) {
      // Sign-out must work offline: a failed token revoke is queued for retry inside removePushToken.
      try { await removePushToken({explicit:true}); } catch { /* never block sign-out */ }
      if (!window.Capacitor?.isNativePlatform?.()) { try { const {stopWebPush}=await import("../lib/push/webPush"); await stopWebPush(); } catch { /* offline: never block sign-out */ } }
    }
    const { error } = await supabase.auth.signOut(localOnly ? { scope: "local" } : undefined);
    return { error };
  }

  async function resetPasswordForEmail(email) {
    if (!supabase) return { error: NO_CLIENT_ERROR };
    const { error } = await withTimeout(supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    }));
    return { error };
  }

  async function resendConfirmation(email) {
    if (!supabase) return { error: NO_CLIENT_ERROR };
    const { error } = await withTimeout(supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/auth/login` } }));
    return { error };
  }

  async function updatePassword(newPassword) {
    if (!supabase) return { error: NO_CLIENT_ERROR };
    const { error } = await withTimeout(supabase.auth.updateUser({ password: newPassword }));
    if (!error) setIsPasswordRecovery(false);
    return { error };
  }

  // Verify the current password on a throwaway client (no storage, no session events), then set the new
  // one on the real session. Same user, so nothing else in the app reacts.
  async function changePassword({ current, next, confirm }) {
    const email = session?.user?.email;
    if (!supabase || !email) return { ok: false, code: "other", error: NO_CLIENT_ERROR };
    return runChangePassword({
      verify: (pw) => {
        const probe = createClient(supabaseConfig.url, supabaseConfig.anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "gymak-pw-verify-probe" } });
        return withTimeout(probe.auth.signInWithPassword({ email, password: pw }));
      },
      update: (pw) => withTimeout(supabase.auth.updateUser({ password: pw })),
    }, { current, next, confirm });
  }

  const value = {
    session,
    guestImport,completeGuestImport,
    user: session?.user ?? null,
    loading,
    isPasswordRecovery,
    linkError,
    resendConfirmation,
    isConfigured: !!supabase,
    signUp,
    signIn,
    signOut,
    continueFreshOnDevice,
    resetPasswordForEmail,
    updatePassword,
    changePassword,
  };

  return <AuthContext.Provider value={value}><DefaultChatAvatarSync userId={!isPasswordRecovery&&guestImport.status==='ready'?session?.user?.id:null}/>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
