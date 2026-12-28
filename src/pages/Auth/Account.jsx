import PrivateDraftReview from './PrivateDraftReview';
import SyncConflictReview from './SyncConflictReview';
import { mutableConflicts } from "../../lib/sync/mutableConflictReview";
import { useEffect, useRef, useState } from "react";
import UpdateService from "../../lib/update/UpdateService";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useSyncStatus } from "../../hooks/useSyncStatus";
import { supabase } from "../../lib/supabaseClient";
import { useConfirm } from "../../hooks/useDialog";
import { useToast } from "../../hooks/useToast";
import { buildCsv, exportPayload, clearLocalData, parseBackup, applyBackup, timeAgoAr, shouldShowMigrationRow } from "../../lib/profileLogic";
import Store from "../../lib/store/gymakStore";
import { DetailTopBar } from "../../components/layout/DetailShell";
import { tx, txf } from "../../lib/i18n/tx";
import { passwordResetCooldownLeft, MIN_PASSWORD } from "../../lib/authLogic";
import { translateAuthError } from "../../lib/authErrors";
import { AuthField, AuthError, PasswordMeter } from "./AuthShell";
import { finishAccountDeletion } from "../../lib/accountDeletion";
import { localISO } from "../../lib/dateKey";

/* Enabled 2026-11-22: edge function deployed and verified end to end with a disposable account (function, session invalidation, row cascade). */
const DELETE_ACCOUNT_ENABLED = true;

const STATUS_LABEL = {
  idle: { text: tx("جاهز"), color: "var(--text-dim)" },
  migrating: { text: tx("بننقل بياناتك القديمة..."), color: "var(--warn-text)" },
  syncing: { text: tx("جاري المزامنة..."), color: "var(--warn-text)" },
  synced: { text: tx("متزامن ✓"), color: "var(--success)" },
  offline: { text: tx("أوفلاين — هيتم المزامنة أول ما ترجع النت"), color: "var(--text-dim)" },
  error: { text: tx("فيه مشكلة في المزامنة"), color: "var(--danger)" },
  disabled: { text: tx("المزامنة مش متاحة دلوقتي"), color: "var(--text-dim)" },
};

export default function Account() {
  const { user, signOut, resetPasswordForEmail, changePassword } = useAuth();
  const { status, lastSyncAt, lastError, lastErrorKind, lastDroppedCount, pendingChangeCount, isMigrated, lastMigration, syncNow } = useSyncStatus();
  // Rows parked in "review sync differences" are unsynced too. The counter used
  // to show 0 next to a pending conflict, so the panel claimed everything had
  // gone up while the profile row was still waiting for a choice.
  const [conflictCount, setConflictCount] = useState(0);
  useEffect(() => { try { setConflictCount(user ? mutableConflicts(user.id).length : 0); } catch { setConflictCount(0); } }, [user, status, lastSyncAt]);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const importRef = useRef(null);
  const pwResetSentAt = useRef(0);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNext, setPwNext] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwError, setPwError] = useState("");
  const confirmAsync = useConfirm();
  const toast = useToast();

  async function handleDeleteAccount() {
    const ok = await confirmAsync({
      title: tx("هيتمسح حسابك وكل بياناتك من السيرفر نهائيًا ومفيش رجوع. متأكد؟"),
      danger: true, confirmLabel: tx("حذف حسابي"), cancelLabel: tx("إلغاء"),
    });
    if (!ok || !supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account", { body: {} });
      if (error) throw error;
      // Server copy is gone now: erase this device's copy too, then leave the
      // user on the login screen.
      const r = await finishAccountDeletion({
        wipe: clearLocalData,
        resetStore: () => Store.resetAllData(),
        signOut,
        signOutLocal: () => signOut({ scope: "local" }),
        navigate: (to) => navigate(to, { replace: true }),
      });
      toast(r.ok ? tx("اتمسح حسابك") : tx("اتمسح حسابك، بس معرفناش نمسح بيانات الجهاز. امسح بيانات التطبيق من إعدادات الموبايل."));
    } catch {
      toast(tx("معرفناش نحذف الحساب دلوقتي، جرب تاني أو ابعتلنا على الإيميل."));
    } finally { setBusy(false); }
  }

  function handleExportCsv() {
    try {
      const st = JSON.parse(localStorage.getItem("gymak_state_v1") || "null");
      const url = URL.createObjectURL(new Blob([buildCsv(st, (id) => (Store.getExerciseById(id)?.name) || id)], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url; a.download = `gymak-data-${localISO()}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { toast(tx("معرفناش نجهّز ملف الـCSV. جرّب تاني.")); }
  }
  function handleExport() {
    const blob = new Blob([JSON.stringify(exportPayload(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `gymak-data-${localISO()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(tx("اتحمّلت نسخة من بياناتك."));
  }

  async function handleImportFile(file) {
    if (!file) return;
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) { toast(parsed.error); return; }
    const ok = await confirmAsync({
      title: tx("هنستبدل بيانات الجهاز دلوقتي ببيانات النسخة اللي اخترتها. اللي على الجهاز هيتمسح. متأكد؟"),
      danger: true, confirmLabel: tx("استرجاع"), cancelLabel: tx("إلغاء"),
    });
    if (!ok) return;
    try {applyBackup(parsed.payload);} catch {toast(tx("الاسترجاع متحفظش. بياناتك الأصلية محفوظة، راجع مساحة الجهاز."));return;}
    toast(tx("اتسترجعت البيانات."));
    setTimeout(() => window.location.assign("/profile"), 600);
  }

  const PW_ERRORS = {
    need_current: tx("اكتب كلمة السر الحالية."),
    too_short: txf("كلمة السر الجديدة لازم تكون {0} حروف على الأقل.", [MIN_PASSWORD]),
    mismatch: tx("كلمتين السر الجديدتين مش متطابقتين."),
    same: tx("كلمة السر الجديدة لازم تختلف عن الحالية."),
    wrong_current: tx("كلمة السر الحالية غلط."),
  };

  async function handleChangePasswordForm(e) {
    e.preventDefault();
    if (busy) return;
    setPwError("");
    setBusy(true);
    let res;
    try { res = await changePassword({ current: pwCurrent, next: pwNext, confirm: pwConfirm }); } catch (err) { res = { ok: false, code: "other", error: err }; }
    setBusy(false);
    if (!res.ok) { setPwError(PW_ERRORS[res.code] || translateAuthError(res.error)); return; }
    setPwCurrent(""); setPwNext(""); setPwConfirm(""); setPwOpen(false);
    toast(tx("اتغيّرت كلمة السر بنجاح."));
  }

  async function handleChangePassword() {
    if (!user?.email || busy) return;
    const left = passwordResetCooldownLeft(pwResetSentAt.current);
    if (left > 0) { toast(txf(`استنى {0} ثانية قبل ما تطلب رسالة تانية.`, [left])); return; }
    setBusy(true);
    try {
      const { error } = await resetPasswordForEmail(user.email);
      if (error) { toast(tx("معرفناش نبعت الرسالة دلوقتي، جرب تاني.")); return; }
      pwResetSentAt.current = Date.now();
      toast(tx("بعتنالك رسالة على الإيميل لتغيير كلمة السر."));
    } catch {
      // resetPasswordForEmail rejects on the 15s client timeout and on network
      // failures — without this catch the tap failed silently with no feedback.
      toast(tx("معرفناش نبعت الرسالة دلوقتي، جرب تاني."));
    } finally { setBusy(false); }
  }

  async function handleSignOut() {
    const wipe = await confirmAsync({
      title: tx("هتسجّل خروج. تمسح بيانات التطبيق من الجهاز كمان؟ (بياناتك على حسابك مش هتتأثر)"),
      confirmLabel: tx("امسح واخرج"), cancelLabel: tx("اخرج وسيبها"),
    });
    setBusy(true);
    try {
      const result=await signOut();
      if(result?.error){toast(tx("تسجيل الخروج متعملش. بيانات الجهاز زي ما هي، جرّب تاني."));return;}
      if (wipe) { await clearLocalData(); Store.resetAllData(); }
      navigate("/profile", { replace: true });
    } catch { toast(tx("تسجيل الخروج متعملش بالكامل. جرّب تاني.")); }
    finally { setBusy(false); }
  }

  const statusInfo = STATUS_LABEL[status] || STATUS_LABEL.idle;
  const isMigrating = status === "migrating";

  return (
    <>
      <DetailTopBar title={tx("حسابي")} backTo="/profile" />
      <SyncConflictReview />
      <PrivateDraftReview />

      <div className="glass" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: "var(--text-dim)", fontWeight: 700, marginBottom: 4 }}>{tx("مسجّل دخول بـ")}</div>
        <div style={{ fontSize: 14, fontWeight: 800 }}>{user?.email}</div>
      </div>

      {isMigrating && (
        <div className="glass" style={{ padding: 16, marginBottom: 16, background: "linear-gradient(120deg, rgba(251,191,36,0.12), rgba(249,115,22,0.08))" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="sync-spinner" />
            <div>
              <div style={{ fontSize: 13, fontWeight: 800 }}>{tx("بننقل بياناتك القديمة للحساب")}</div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>{tx("ده بيحصل مرة واحدة بس. متقفلش الصفحة.")}</div>
            </div>
          </div>
        </div>
      )}

      <div className="glass" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 10 }}>{tx("مزامنة البيانات")}</div>

        <div className="inbody-row" style={{ padding: "8px 0" }}>
          <div className="ib-label"><span className="ib-dot" style={{ background: statusInfo.color, color: statusInfo.color }} />{tx("الحالة")}</div>
          <div><span className="ib-val" style={{ color: statusInfo.color, fontSize: 12 }}>{statusInfo.text}</span></div>
        </div>
        <div className="inbody-row" style={{ padding: "8px 0" }}>
          <div className="ib-label"><span className="ib-dot" style={{ background: "var(--info-text)", color: "var(--info-text)" }} />{tx("آخر مزامنة")}</div>
          <div><span className="ib-val" style={{ fontSize: 12 }}>{timeAgoAr(lastSyncAt)}</span></div>
        </div>
        {shouldShowMigrationRow({ lastMigration, isMigrating, hasLocalData: !Store.isLocalDataEmpty() }) && (
          <div className="inbody-row" style={{ padding: "8px 0" }}>
            <div className="ib-label"><span className="ib-dot" style={{ background: "var(--accent-text-soft)", color: "var(--accent-text-soft)" }} />{tx("نقل البيانات القديمة")}</div>
            <div>
              <span className="ib-val" style={{ fontSize: 12, color: lastMigration?.status === "failed" ? "var(--danger)" : undefined }}>
                {isMigrated ? tx("تم ✓") : lastMigration?.status === "failed" ? tx("فشل، هنعيد المحاولة") : tx("لسه")}
              </span>
            </div>
          </div>
        )}
        <div className="inbody-row" style={{ padding: "8px 0" }}>
          <div className="ib-label"><span className="ib-dot" style={{ background: "var(--purple-text)", color: "var(--purple-text)" }} />{tx("تغييرات لسه ماتزامنتش")}</div>
          <div><span className="ib-val" style={{ fontSize: 12 }}>{pendingChangeCount + conflictCount}</span></div>
        </div>
        <div className="inbody-row" style={{ padding: "8px 0" }}>
          <div className="ib-label"><span className="ib-dot" style={{ background: "var(--success)", color: "var(--success)" }} />{tx("الجهاز ده")}</div>
          <div><span className="ib-val" style={{ fontSize: 12 }}>{UpdateService.platform() === "apk" ? tx("تطبيق أندرويد") : tx("المتصفح")}</span></div>
        </div>
        {lastDroppedCount > 0 && (
          <div className="inbody-row" style={{ padding: "8px 0" }}>
            <div className="ib-label"><span className="ib-dot" style={{ background: "var(--warn-text)", color: "var(--warn-text)" }} />{tx("سجلات اتجاهلت")}</div>
            <div><span className="ib-val" style={{ fontSize: 12 }}>{lastDroppedCount}</span></div>
          </div>
        )}

        {status === "error" && lastError && (
          <div className="auth-error" style={{ marginTop: 10, marginBottom: 0 }}>
            {lastError}
            {lastErrorKind === "auth" && (
              <div style={{ marginTop: 8 }}>
                <button type="button" className="auth-link-sm" style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }} onClick={() => navigate("/auth/login")}>
                  {tx("سجّل دخولك تاني")}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button" onClick={syncNow} disabled={status === "syncing" || status === "migrating" || status === "disabled"}
          className="btn btn-primary" style={{ width: "100%", marginTop: 14 }}
        >
          {status === "syncing" || status === "migrating" ? tx("جاري المزامنة...") : tx("زامن دلوقتي")}
        </button>
      </div>

      <div className="glass" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 10 }}>{tx("الحساب والبيانات")}</div>
        <button type="button" className="btn" style={{ width: "100%", marginBottom: 8 }} onClick={() => { setPwOpen((o) => !o); setPwError(""); }} disabled={busy} aria-expanded={pwOpen}>{tx("تغيير كلمة السر")}</button>
        {pwOpen && (
          <form onSubmit={handleChangePasswordForm} style={{ marginBottom: 8 }} noValidate>
            <AuthField label={tx("كلمة السر الحالية")} icon="lock" type="password" autoComplete="current-password" value={pwCurrent} onChange={(e) => setPwCurrent(e.target.value)} />
            <AuthField label={tx("كلمة السر الجديدة")} icon="lock" type="password" autoComplete="new-password" value={pwNext} onChange={(e) => setPwNext(e.target.value)} placeholder={`${MIN_PASSWORD} حروف على الأقل`} hint={<PasswordMeter value={pwNext} />} />
            <AuthField label={tx("تأكيد كلمة السر الجديدة")} icon="lock" type="password" autoComplete="new-password" value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} />
            <AuthError message={pwError} />
            <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 6 }} disabled={busy}>{busy ? tx("ثواني...") : tx("احفظ كلمة السر الجديدة")}</button>
            <button type="button" className="btn" style={{ width: "100%", marginTop: 8 }} onClick={handleChangePassword} disabled={busy}>{tx("نسيت كلمة السر الحالية؟ ابعتلي رابط على الإيميل")}</button>
          </form>
        )}
        <button type="button" className="btn" style={{ width: "100%", marginBottom: 8 }} onClick={handleExport}>{tx("تحميل نسخة من بياناتي")}</button>
        <button type="button" className="btn" style={{ width: "100%", marginBottom: 8 }} onClick={handleExportCsv}>{tx("تصدير Excel (CSV)")}</button>
        <button type="button" className="btn" style={{ width: "100%" }} onClick={() => importRef.current?.click()}>{tx("استرجاع من نسخة")}</button>
        <input ref={importRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={(e) => { handleImportFile(e.target.files?.[0]); e.target.value = ""; }} />
      </div>

      <button
        type="button" className="btn" onClick={handleSignOut} disabled={busy}
        style={{ width: "100%", background: "rgba(244,63,94,0.12)", color: "var(--danger)", padding: 13, borderRadius: 14, border: "none", fontWeight: 800, fontSize: 13.5, cursor: "pointer" }}
      >
        {busy ? tx("جاري الخروج...") : tx("تسجيل الخروج")}
      </button>
      {DELETE_ACCOUNT_ENABLED && (
      <button
        type="button" className="btn" onClick={handleDeleteAccount} disabled={busy}
        style={{ width: "100%", marginTop: 10, background: "none", color: "var(--danger)", padding: 12, borderRadius: 14, border: "1px solid rgba(244,63,94,0.35)", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
      >
        {tx("حذف حسابي وبياناتي نهائيًا")}
      </button>
      )}
    </>
  );
}
