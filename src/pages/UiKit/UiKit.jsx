/* Design-system reference screen (development only — the router sends
   production visitors home). Shows every primitive in the real composition
   the app will use, so the visual target can be reviewed in one place. */
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Icon from "../../components/ui/Icons";
import IconChip from "../../components/ui/IconChip";
import StatTile from "../../components/ui/StatTile";
import ProgressRing from "../../components/ui/ProgressRing";
import ProgressBar from "../../components/ui/ProgressBar";
import Chip from "../../components/ui/Chip";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Field from "../../components/ui/Field";
import ListRow from "../../components/ui/ListRow";
import SectionHeader from "../../components/ui/SectionHeader";
import Avatar from "../../components/ui/Avatar";
import { Skeleton, SkeletonText } from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import Sheet from "../../components/ui/Sheet";
import FilterChips from "../../components/ui/FilterChips";
import Banner from "../../components/ui/Banner";
import ExerciseCard from "../../components/ui/ExerciseCard";
import MuscleFigure from "../../components/ui/MuscleFigure";
import { useEffect, useState } from "react";
import "./uiKit.css";

const DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء"];
const GROUPS = [
  ["chest", "الصدر"], ["back", "الظهر"], ["shoulders", "الكتفين"],
  ["arms", "الذراعين"], ["legs", "الأرجل"], ["core", "البطن"],
];
const EXTHUMB = { "بنش برس بالبار": "chest", "سكوات بالبار": "legs", "سحب علوي بالبار": "back", "ضغط كتف بالدمبل": "shoulders" };
const GLOW = { chest: "34%", back: "40%", shoulders: "28%", arms: "42%", legs: "46%", core: "44%" };
const FILTERS = [{ key: "all", label: "الكل" }, { key: "chest", label: "الصدر" }, { key: "back", label: "الظهر" },
  { key: "legs", label: "الأرجل" }, { key: "arms", label: "الذراعين" }, { key: "core", label: "البطن" }];

function ExercisesSection() {
  const [filter, setFilter] = useState("all");
  return (
    <>
      <div className="kit-hero">
        <div className="kit-hero__text">
          <h1 className="kit-hi">التمارين</h1>
          <p className="kit-sub">اختار التمرين المناسب لتحقيق أهدافك</p>
        </div>
        <span className="kit-trend"><Icon name="dumbbell" size={20} /></span>
      </div>
      <FilterChips items={FILTERS} value={filter} onChange={setFilter} />
      <Banner
        badge="برنامج التدريب" badgeIcon="trophy"
        title="Arnold Split" line="برنامج احترافي لبناء العضلات"
        cta="ابدأ الآن"
        media={<img src="/media/banner-program.jpg" alt="" />}
      />
      <SectionHeader title="تمارين حسب العضلة" action="عرض الكل" />
      <div className="kit-muscles">
        {GROUPS.map(([g, label]) => (
          <Card key={g} tap className="kit-muscle">
            <span className="kit-muscle__art">
              <img src={`/media/muscle-${g}.jpg`} alt="" />
              <span className="kit-muscle__glow" style={{ "--gy": GLOW[g] }} />
            </span>
            <span className="kit-muscle__label">{label}</span>
          </Card>
        ))}
      </div>
      <SectionHeader title="جميع التمارين" />
      <div className="kit-exs">
        {[["بنش برس بالبار", "عضلات الصدر", "3-4", "8-12"], ["سكوات بالبار", "الأرجل", "3-4", "8-12"],
          ["سحب علوي بالبار", "الظهر", "3-4", "10-12"], ["ضغط كتف بالدمبل", "الكتفين", "3-4", "8-12"]].map(([n, m, s2, r]) => (
          <ExerciseCard key={n} name={n} muscle={m} sets={s2} reps={r}
            media={<img src={`/media/muscle-${EXTHUMB[n] || "chest"}.jpg`} alt="" />} />
        ))}
      </div>
    </>
  );
}

export default function UiKit() {
  const [tab, setTab] = useState("today");
  const [sheet, setSheet] = useState(false);

  // ?theme=dark|light pins the theme for review screenshots.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("theme");
    if (t === "dark" || t === "light") document.documentElement.setAttribute("data-theme", t);
  }, []);

  const onlyExercises = new URLSearchParams(window.location.search).get("screen") === "ex";

  return (
    <div className="kit">
      <header className="kit-top">
        <div className="kit-brand">
          <span className="kit-wordmark">GYMAK</span>
          <span className="kit-mark"><Icon name="dumbbell" size={18} /></span>
        </div>
        <button className="ui-btn ui-btn--icon" aria-label="إشعارات">
          <Icon name="bell" size={20} />
          <span className="kit-badge">2</span>
        </button>
      </header>

      {!onlyExercises && <Card className="kit-photohero">
        <img className="kit-photohero__img" src="/media/hero-dashboard.jpg" alt="" />
        <div className="kit-photohero__veil" />
        <div className="kit-photohero__body">
          <div>
            <h1 className="kit-hi">مرحبًا كريم محمد</h1>
            <p className="kit-sub">لنحقق أهدافك بأفضل شكل</p>
          </div>
          <Avatar name="كريم محمد" ring size={52} />
        </div>
      </Card>}



      {onlyExercises ? (
        <ExercisesSection />
      ) : (
      <>
      <Card pad glow className="kit-week">
        <div className="kit-week__head">
          <div>
            <div className="kit-eyebrow">تقدمك هذا الأسبوع</div>
            <div className="kit-strong">4 من 5 أيام</div>
          </div>
          <span className="kit-trend"><Icon name="chart" size={18} /></span>
        </div>
        <div className="kit-week__body">
          <ul className="kit-days">
            {DAYS.map((d, i) => (
              <li key={d} className={i < 4 ? "on" : ""}>
                <span className="kit-dot"><Icon name="check" size={13} stroke={2.6} /></span>
                <span className="kit-day">{d}</span>
              </li>
            ))}
          </ul>
          <ProgressRing value={72} caption="من هدفك" size={104} thickness={11} />
        </div>
      </Card>

      <div className="kit-stats">
        <StatTile icon="water" tone="water" label="الماء" value="2.0" unit="لتر" progress={2} max={3} hint="من 3 لتر" />
        <StatTile icon="flame" label="السعرات الحرارية" value="1850" unit="/ 2500" progress={1850} max={2500} />
        <StatTile icon="scale" tone="weight" label="الوزن الحالي" value="85" unit="كجم" />
      </div>

      <Card pad className="kit-session">
        <div className="kit-session__body">
          <Chip variant="accent"><Icon name="dumbbell" size={13} /> تمرين اليوم</Chip>
          <div className="kit-strong">صدر + تراي سيبس</div>
          <div className="kit-dim">4 تمارين • 3 مجموعات لكل تمرين</div>
          <Button block size="lg">ابدأ التمرين <Icon name="play" size={16} /></Button>
        </div>
      </Card>

      <SectionHeader title="التغذية اليومية" action="عرض الكل" />

      <Card className="kit-meal">
        <ListRow
          leading={<IconChip name="food" />}
          title="وجبة الغداء"
          sub="صدر دجاج + أرز بني + خضار سوتيه"
          end={<Chip variant="accent"><Icon name="flame" size={12} /> 650</Chip>}
        />
      </Card>

      <div className="kit-quick">
        {[
          ["dumbbell", "التمارين"],
          ["food", "وجبات وتغذية"],
          ["scale", "قياسات الجسم"],
          ["chat", "دردشة المدربين"],
        ].map(([icon, label]) => (
          <Card key={label} pad tap className="kit-tile">
            <IconChip name={icon} size={22} />
            <span>{label}</span>
          </Card>
        ))}
      </div>

      <SectionHeader title="عناصر التحكم" />
      <div className="kit-stack">
        <SegmentedTabs
          tabs={[{ key: "today", label: "النهاردة" }, { key: "week", label: "الأسبوع" }, { key: "month", label: "الشهر" }]}
          value={tab} onChange={setTab}
        />
        <div className="kit-row">
          <Button>أساسي</Button>
          <Button variant="soft">ناعم</Button>
          <Button variant="ghost">شفاف</Button>
          <Button variant="quiet">هادئ</Button>
        </div>
        <div className="kit-row">
          <Button variant="primary" size="sm">صغير</Button>
          <Button variant="soft" size="lg">كبير</Button>
          <Button variant="danger" size="sm">خطر</Button>
          <Button icon aria-label="إضافة"><Icon name="plus" size={18} /></Button>
        </div>
        <Field label="اسم التمرين" placeholder="مثال: بنش برس" hint="اكتب الاسم زي ما بتحبه" />
        <Field label="ملاحظة" textarea placeholder="أي تفاصيل تحب تضيفها" />
        <Field label="بريد" error="الإيميل مش صح" defaultValue="kareem@" />
        <div className="kit-row">
          <Chip>عادي</Chip>
          <Chip variant="accent">مميز</Chip>
          <Chip variant="solid">مضبوط</Chip>
        </div>
        <ProgressBar value={62} max={100} />
        <ProgressBar value={30} max={100} tone="water" />
        <ProgressBar value={85} max={100} tone="weight" />
        <Card flat className="kit-rows">
          <ListRow leading={<IconChip name="settings" tone="muted" />} title="الإعدادات" sub="الوضع، اللغة، الإشعارات" onClick={() => {}} />
          <ListRow leading={<IconChip name="trophy" tone="muted" />} title="إنجازاتي" sub="12 إنجاز مفتوح" onClick={() => {}} />
          <ListRow leading={<IconChip name="user" tone="muted" />} title="حسابي" onClick={() => {}} />
        </Card>
        <Button variant="ghost" block onClick={() => setSheet(true)}>افتح شيت</Button>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="سجل وزنك" footer={<Button block onClick={() => setSheet(false)}>حفظ</Button>}>
          <Field label="الوزن الحالي" defaultValue="85" inputMode="decimal" hint="كجم" />
        </Sheet>
      </div>

      <SectionHeader title="الحالات" />
      <Card pad><Skeleton variant="title" /><SkeletonText lines={3} /><Skeleton variant="block" style={{ marginTop: "var(--sp-3)" }} /></Card>
      <Card flat style={{ marginTop: "var(--sp-3)" }}><EmptyState title="لسه مسجلتش أي تمرين" subtitle="أول مجموعة تسجلها هتظهر هنا." ctaLabel="ابدأ من التمارين" onCta={() => {}} /></Card>

      </>
      )}

      <nav className="kit-nav">
        {[["user", "حسابي"], ["trophy", "إنجازاتي"], ["home", "الرئيسية"], ["chart", "التقارير"], ["settings", "الإعدادات"]].map(([icon, label]) => (
          <span key={label} className={label === "الرئيسية" ? "on" : ""}>
            <Icon name={icon} size={22} />
            <em>{label}</em>
          </span>
        ))}
      </nav>
    </div>
  );
}
