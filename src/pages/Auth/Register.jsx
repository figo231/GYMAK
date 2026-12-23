import {validAge,validSignupAge,MIN_SIGNUP_AGE} from '../../lib/privateAge';
import {REVIEW_BACKEND_GATED,reviewBackendMessage} from "../../lib/reviewBuild";
import IdentityFields from "../../components/IdentityFields";
import {useI18n} from "../../hooks/useI18n";
import { tx, txf } from "../../lib/i18n/tx";
import {identityText,validateIdentity} from "../../lib/accountIdentity";
import { useRef, useState } from "react";
import { markTermsPending } from "../../lib/termsPending";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { translateAuthError, signupFailureMessage } from "../../lib/authErrors";
import { MIN_PASSWORD, normalizeEmail, signupLandsIn, validEmail } from "../../lib/authLogic";
import { AuthField, AuthError, AuthNotice, AuthStatus, PasswordMeter, Spinner, useCooldown } from "./AuthShell";

export default function Register() {
  const { signUp, resendConfirmation, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Where to go back to once there is a real session (the page that sent them here).
  const from = location.state?.from;
  const {lang}=useI18n();const it=identityText[lang==='en'?'en':'ar'];
  const [identity,setIdentity]=useState({name:"",gender:"",username:"",age:""});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [sent, setSent] = useState(false);
  const [duplicate, setDuplicate] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [wait, startWait] = useCooldown();

  async function handleSubmit(e) {
    e.preventDefault();
    if (inFlight.current || sent) return;
    setError(""); setDuplicate(false);
    if(!validAge(identity.age)){setError(lang==='en'?'Enter your age in whole years (1–120).':'اكتب سنك بالسنين من 1 لـ 120.');return;}if(!validSignupAge(identity.age)){setError(lang==='en'?`You must be at least ${MIN_SIGNUP_AGE} to create an account.`:`لازم يكون سنك ${MIN_SIGNUP_AGE} سنة على الأقل عشان تعمل حساب.`);return;}const invalid=validateIdentity(identity);if(invalid){setError(it[invalid]);return;}
    const mail = normalizeEmail(email);
    if (!agreed) { setError(tx("لازم توافق على شروط الاستخدام وسياسة الخصوصية عشان تكمل.")); return; }
    if (!mail || !password) { setError(tx("املا الإيميل والباسورد.")); return; }
    if (!validEmail(mail)) { setError(tx("صيغة الإيميل مش صحيحة.")); return; }
    if (password.length < MIN_PASSWORD) { setError(txf("الباسورد لازم يكون {0} حروف على الأقل.",[MIN_PASSWORD])); return; }
    if (password !== confirm) { setError(tx("الباسوردين مش متطابقين.")); return; }
    inFlight.current = true;
    setBusy(true);
    let res;
    try { res = await signUp(mail, password,identity); } catch (err) { res = { error: err }; }
    inFlight.current = false;
    setBusy(false);
    if (res.error) { setError(signupFailureMessage(res.error,res.detail)); return; }
    if (res.duplicate) { setDuplicate(true); setError(tx("الإيميل ده مسجل قبل كده.")); return; }
    try { markTermsPending(mail); } catch { /* storage unavailable: acceptance is still asked later where required */ }
    // With email confirmation off, signup already returns a live session:
    // go straight in, back to the page that asked for an account.
    if (signupLandsIn(res)) { navigate(typeof from === "string" && from.startsWith("/") ? from : "/", { replace: true }); return; }
    setEmail(mail);
    setSent(true);
    startWait(60);
  }

  async function handleResend() {
    if (wait > 0 || inFlight.current) return;
    inFlight.current = true;
    setError(""); setInfo("");
    let res;
    try { res = await resendConfirmation(normalizeEmail(email)); } catch (err) { res = { error: err }; }
    inFlight.current = false;
    startWait(60);
    if (res.error) setError(translateAuthError(res.error)); else setInfo(tx("بعتناه تاني. شوف الوارد والسبام."));
  }

  if(REVIEW_BACKEND_GATED)return <p role="status">{reviewBackendMessage(lang)}</p>;
  if (sent) {
    return (
      <>
        <AuthStatus icon="mail" />
        <h1 className="auth-title">{tx("تحقق من إيميلك")}</h1>
        <p className="auth-sub">
          {tx("بعتنالك رابط تأكيد على")} <b dir="ltr">{email}</b>{tx(". دوس عليه عشان تفعّل حسابك، وبعدها سجّل دخول.")}
        </p>
        <p className="auth-sub">{tx("لو الرسالة مش في الوارد، افتح Spam أو الرسائل غير المرغوب فيها. اختار الرسالة واضغط \"ليست رسالة غير مرغوب فيها\"، وبعدها افتح رابط التأكيد.")}</p>
        <AuthNotice message={info} />
        <AuthError message={error} />
        <button type="button" className="btn btn-primary auth-submit" onClick={() => navigate("/auth/login")}>
          {tx("روح لتسجيل الدخول")}
        </button>
        <div className="auth-actions-2">
          <button type="button" className="auth-text-btn" onClick={handleResend} disabled={wait > 0}>{wait > 0 ? `${tx("ابعت تاني")} (${wait})` : tx("ابعت تاني")}</button>
          <button type="button" className="auth-text-btn" onClick={() => { setSent(false); setInfo(""); setError(""); }}>{tx("غيّر الإيميل")}</button>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="auth-title">{tx("إنشاء حساب")}</h1>
      <p className="auth-sub">{tx("احفظ تقدمك وزامنه على كل أجهزتك.")}</p>

      {!isConfigured && <AuthError message={tx("الربط مع الخادم لسه متظبطش. التطبيق شغال أوفلاين عادي.")} />}

      <form onSubmit={handleSubmit} noValidate>
        <IdentityFields value={identity} onChange={setIdentity} lang={lang} disabled={busy}/>
        <AuthField label={lang==='en'?'Age, private':'السن بالسنين، خاص بيك'} type="number" min="1" max="120" step="1" value={identity.age} onChange={e=>setIdentity({...identity,age:e.target.value})} hint={lang==='en'?'Not shown to members. Used in food planning.':'مش بيظهر للأعضاء. بنستخدمه في إعداد الأكل.'}/><AuthField label={tx("الإيميل")} icon="mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <AuthField label={tx("الباسورد")} icon="lock" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={`${MIN_PASSWORD} حروف على الأقل`} hint={<PasswordMeter value={password} />} />
        <AuthField label={tx("تأكيد الباسورد")} icon="lock" type="password" autoComplete="new-password" enterKeyHint="go" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" />
        <AuthError message={error}>
          {duplicate && <span className="auth-inline-links"><Link to="/auth/login">{tx("سجّل دخول")}</Link><Link to="/auth/forgot-password">{tx("نسيت الباسورد؟")}</Link></span>}
        </AuthError>
        <label className="auth-legal auth-terms-check" style={{display:"flex",gap:8,alignItems:"flex-start"}}><input type="checkbox" checked={agreed} onChange={(e)=>setAgreed(e.target.checked)} aria-required="true" style={{marginTop:3}} /><span>{tx("أوافق على")} <a href="/terms.html" target="_blank" rel="noopener noreferrer">{tx("شروط الاستخدام")}</a> {tx("و")}<a href="/privacy.html" target="_blank" rel="noopener noreferrer">{tx("سياسة الخصوصية")}</a></span></label>
        <button type="submit" className="btn btn-primary auth-submit" disabled={busy || !isConfigured}>
          {busy ? <><Spinner />{tx("جاري الإنشاء...")}</> : tx("إنشاء حساب")}
        </button>
        <p className="auth-legal">{tx("بالتسجيل أنت موافق على")} <a href="/terms.html" target="_blank" rel="noopener noreferrer">{tx("شروط الاستخدام")}</a> {tx("و")}<a href="/privacy.html" target="_blank" rel="noopener noreferrer">{tx("سياسة الخصوصية")}</a>.</p>
      </form>

      <p className="auth-footer">
        {tx("عندك حساب بالفعل؟")} <Link to="/auth/login">{tx("سجّل دخولك")}</Link>
      </p>
    </>
  );
}
