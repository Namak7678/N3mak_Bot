export const metadata = {
  title: 'N3mak Radar — Cyber Exposure Watch',
  description: 'Request a company-level review of publicly reported cyber exposure signals. No credentials or sensitive incident data required.',
};

const TELEGRAM_INTAKE = 'https://t.me/N3mak_bot?start=cyber_report';

const styles = {
  page: { minHeight: '100vh', padding: '56px 20px 80px', color: '#F8FAFC', background: 'radial-gradient(circle at 15% 5%, rgba(0,217,165,.16), transparent 32%), #071528' },
  wrap: { maxWidth: 980, margin: '0 auto' },
  panel: { padding: 'clamp(24px,5vw,52px)', border: '1px solid rgba(0,217,165,.28)', borderRadius: 24, background: 'linear-gradient(145deg, rgba(15,35,58,.96), rgba(8,22,39,.96))' },
  eyebrow: { color: '#00D9A5', fontWeight: 800, letterSpacing: 1.5, fontSize: 13 },
  title: { fontSize: 'clamp(34px,6vw,58px)', lineHeight: 1.12, margin: '18px 0', fontWeight: 900 },
  lead: { color: '#C6D2E0', fontSize: 18, lineHeight: 1.85, maxWidth: 760 },
  cta: { display: 'inline-block', marginTop: 24, padding: '15px 24px', borderRadius: 12, background: '#00D9A5', color: '#071528', fontWeight: 900, textDecoration: 'none' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16, marginTop: 30 },
  card: { padding: 22, borderRadius: 16, border: '1px solid rgba(255,255,255,.1)', background: 'rgba(255,255,255,.035)' },
  muted: { color: '#A8B8CA', lineHeight: 1.8 },
  note: { marginTop: 28, padding: 18, borderRadius: 12, background: 'rgba(201,162,39,.09)', border: '1px solid rgba(201,162,39,.25)', color: '#E8D9A8', lineHeight: 1.8 },
};

export default function CyberReportPage() {
  return (
    <main style={styles.page}>
      <div style={styles.wrap}>
        <section style={styles.panel}>
          <span style={styles.eyebrow}>N3MAK RADAR24 · COMPANY CYBER EXPOSURE</span>
          <h1 style={styles.title}>اعرف ما يظهر عن شركتك على السطح العام للإنترنت</h1>
          <p style={styles.lead}>
            اطلب مراجعة أولية لإشارات التعرض السيبراني المنشورة علناً باسم شركتك أو نطاقها.
            يبدأ الطلب مجاناً، ولا تحتاج إلى مشاركة كلمات مرور أو ملفات داخلية أو بيانات حساسة.
          </p>
          <a href={TELEGRAM_INTAKE} target="_blank" rel="noreferrer" aria-label="ابدأ طلب مراجعة التعرض السيبراني عبر تيليجرام" style={styles.cta}>
            ابدأ طلب المراجعة المجانية عبر تيليجرام
          </a>
          <div style={styles.grid}>
            <article style={styles.card}>
              <h2>01 · تعريف الشركة</h2>
              <p style={styles.muted}>اسم الشركة، موقعها العام، والدولة — معلومات تعريفية عامة فقط.</p>
            </article>
            <article style={styles.card}>
              <h2>02 · تحديد المطلوب</h2>
              <p style={styles.muted}>اختر طلب مراجعة أولية مجانية أو استفساراً عن تقرير تفصيلي أو مراقبة دورية.</p>
            </article>
            <article style={styles.card}>
              <h2>03 · مراجعة الطلب</h2>
              <p style={styles.muted}>يُسجّل الطلب في مسار N3mak الحالي للمراجعة. أي خدمة مدفوعة تُعرض بسعر واضح قبل الالتزام.</p>
            </article>
          </div>
          <div style={styles.note}>
            تنبيه مهني: ظهور اسم شركة في مصدر تسريب لا يثبت وحده وقوع اختراق. تُعامل الإشارات كادعاءات أولية وتحتاج إلى تحقق مستقل. إرسال الطلب لا يعني تأكيد حادثة أو ضمان تقرير فوري.
          </div>
          <hr style={{ border: 0, borderTop: '1px solid rgba(255,255,255,.12)', margin: '36px 0 24px' }} />
          <div dir="ltr">
            <span style={styles.eyebrow}>ENGLISH</span>
            <h2 style={{ fontSize: 28, margin: '12px 0' }}>Request a public cyber-exposure review</h2>
            <p style={styles.muted}>
              Ask N3mak to review publicly reported exposure signals associated with your company name or public domain.
              The initial request is free. Do not submit passwords, internal files, stolen data, or sensitive incident details.
            </p>
            <a href={TELEGRAM_INTAKE} target="_blank" rel="noreferrer" style={styles.cta}>
              Request a free initial review
            </a>
            <p style={{ ...styles.muted, fontSize: 13, marginTop: 18 }}>
              A listing on a leak site is an allegation, not proof of compromise. Any detailed report or recurring monitoring offer will be quoted before purchase.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
