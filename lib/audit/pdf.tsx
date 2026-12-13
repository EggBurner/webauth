import "server-only";
import sharp from "sharp";
import {
  Circle,
  Document,
  Font,
  Image,
  Link,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { brandTokens } from "@/lib/brand-colors";
import { sniffImage } from "@/lib/branding";
import { bandOf, verdictFor, type Category } from "@/lib/score";
import {
  CATEGORIES,
  CHECK_UNAVAILABLE,
  SEVERITY_LABELS,
  type AuditReport,
  type Finding,
  type Severity,
} from "@/lib/audit/types";

// The PDF export (GET /api/audits/:id/pdf). Same content as components/report/Report.tsx,
// laid out for print: every finding's fix is spelled out, since a PDF can't expand.
//
// No branding on the audit => WebAuth header and footer. Branding set =>
// the agency's logo/name and accent color, and "Made with WebAuth" in the
// footer unless they hid it; then the file carries no WebAuth name at all,
// metadata included.
//
// Fonts are the PDF built-ins (Helvetica, Courier), so nothing is fetched or
// bundled. They only cover Latin text.

export type PdfSize = "A4" | "LETTER";

const PAPER = "#ffffff"; // print on white, not the site's paper tone
const WASH = "#f3efe8";
const LINE = "#d5cdc0";
const MUTED = "#5c574d";
const INK = "#1d1b15";
const WEBAUTH_ACCENT = "#e65bc4";
const WEBAUTH_ACCENT_DEEP = "#a7218d";

const severityColor: Record<Severity, string> = {
  critical: "#ba1a1a",
  warning: "#8c4f00",
  minor: MUTED,
};

const METRICS: { key: string; label: string }[] = [
  { key: "LCP", label: "Largest paint" },
  { key: "FCP", label: "First paint" },
  { key: "TBT", label: "Blocking time" },
  { key: "CLS", label: "Layout shift" },
  { key: "Speed Index", label: "Speed Index" },
];

const TOP_FIXES = 5;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// No hyphenation. Very long tokens (URLs, header values) may still break,
// after a / ? & = . - or every 16 characters, so they wrap instead of running off
// the page; no hyphen is drawn at those breaks.
Font.registerHyphenationCallback((word) => {
  if (word.length <= 24) return [word];
  const parts = word.match(/[^/?&=.-]*[/?&=.-]+|[^/?&=.-]+$/g) ?? [word];
  return parts.flatMap((p) => p.match(/.{1,16}/g) ?? []).map((string) => ({ string, hyphen: null }));
});

const s = StyleSheet.create({
  page: {
    backgroundColor: PAPER,
    color: INK,
    fontFamily: "Helvetica",
    fontSize: 10,
    paddingTop: 40,
    paddingBottom: 56,
    paddingHorizontal: 44,
  },
  brandBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
    borderBottomWidth: 3,
    marginBottom: 18,
  },
  muted: { color: MUTED },
  // lineHeight is set on text styles only: on the Page it makes react-pdf
  // drop the footer's page-number text.
  small: { fontSize: 9, color: MUTED, lineHeight: 1.4 },
  mono: { fontFamily: "Courier" },
  h1: {
    fontFamily: "Courier-Bold",
    fontSize: 22,
    lineHeight: 1.2,
    marginTop: 4,
  },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 13, marginBottom: 8 },
  section: { marginTop: 20 },
  card: { borderWidth: 1, borderColor: LINE, borderRadius: 2 },
  row: { flexDirection: "row" },
  badge: {
    alignSelf: "flex-start",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 44,
    right: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingTop: 6,
    fontSize: 8,
    color: MUTED,
  },
});

type Brand = {
  branded: boolean;
  companyName: string | null;
  logo: { data: Buffer; format: "png" | "jpg" } | null;
  accent: string; // bars, rules
  accentDeep: string; // accent used as text on white
  hideWebauth: boolean;
};

// The agency's logo as PNG/JPEG bytes (react-pdf can't draw WebP). Null if it
// can't be fetched; the PDF then shows the company name instead.
async function loadLogo(url: string): Promise<Brand["logo"]> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind) return null;
    if (kind.ext === "webp") return { data: await sharp(bytes).png().toBuffer(), format: "png" };
    return { data: Buffer.from(bytes), format: kind.ext };
  } catch (err) {
    console.error("pdf: couldn't load logo:", err);
    return null;
  }
}

async function resolveBrand(report: AuditReport): Promise<Brand> {
  const b = report.branding;
  const branded = Boolean(b?.logoUrl || b?.companyName);
  const tokens = b?.accentColor ? brandTokens(b.accentColor) : null;
  return {
    branded,
    companyName: b?.companyName ?? null,
    logo: branded && b?.logoUrl ? await loadLogo(b.logoUrl) : null,
    accent: tokens?.accent ?? WEBAUTH_ACCENT,
    accentDeep: tokens?.accentDeep ?? WEBAUTH_ACCENT_DEEP,
    hideWebauth: branded && Boolean(b?.hideWebauth),
  };
}

function WebAuthMark({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path d="M16 5 A11 11 0 1 1 5 16" fill="none" stroke={INK} strokeWidth={4} />
      <Circle cx={8.2} cy={8.2} r={2.75} fill={WEBAUTH_ACCENT} />
    </Svg>
  );
}

function Header({ brand }: { brand: Brand }) {
  let mark;
  if (!brand.branded)
    mark = (
      <View style={[s.row, { alignItems: "center", gap: 6 }]}>
        <WebAuthMark />
        <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 15 }}>WebAuth</Text>
      </View>
    );
  else if (brand.logo)
    mark = (
      // react-pdf images have no alt text.
      // eslint-disable-next-line jsx-a11y/alt-text
      <Image
        src={brand.logo}
        style={{
          height: 36,
          maxWidth: 200,
          objectFit: "contain",
          objectPosition: "left",
        }}
      />
    );
  else mark = <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 16 }}>{brand.companyName}</Text>;

  return (
    <View style={[s.brandBar, { borderBottomColor: brand.accent }]}>
      {mark}
      <Text style={s.small}>
        {brand.branded && brand.companyName && brand.logo ? `Prepared by ${brand.companyName}` : "Website audit report"}
      </Text>
    </View>
  );
}

function Footer({ brand, domain }: { brand: Brand; domain: string }) {
  let left = `WebAuth · Website audit of ${domain}`;
  if (brand.branded) {
    left = brand.companyName ? `Prepared by ${brand.companyName}` : `Website audit of ${domain}`;
    if (!brand.hideWebauth) left += " · Made with WebAuth";
  }
  return (
    <View style={s.footer} fixed>
      <Text>{left}</Text>
      <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
}

// Arc from 12 o'clock, clockwise, for `pct` of the circle.
function arcPath(cx: number, cy: number, r: number, pct: number) {
  const p = Math.min(Math.max(pct, 0), 99.99) / 100;
  const a = p * 2 * Math.PI;
  const x = cx + r * Math.sin(a);
  const y = cy - r * Math.cos(a);
  return `M ${cx} ${cy - r} A ${r} ${r} 0 ${p > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
}

function ScoreRing({ score }: { score: number }) {
  const band = bandOf(score);
  return (
    <View style={{ width: 92, height: 92, position: "relative" }}>
      <Svg width={92} height={92} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={42} fill="none" stroke={LINE} strokeWidth={8} />
        {score > 0 && <Path d={arcPath(50, 50, 42, score)} fill="none" stroke={band.hex} strokeWidth={8} />}
      </Svg>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 92,
          height: 92,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text style={{ fontFamily: "Courier-Bold", fontSize: 26, color: band.hex }}>{score}</Text>
      </View>
    </View>
  );
}

function Badge({ severity }: { severity: Severity }) {
  return <Text style={[s.badge, { color: severityColor[severity] }]}>{SEVERITY_LABELS[severity]}</Text>;
}

function FindingItem({ f, first }: { f: Finding; first: boolean }) {
  return (
    <View
      wrap={false}
      style={{
        paddingVertical: 7,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: LINE,
      }}
    >
      <View style={[s.row, { justifyContent: "space-between", gap: 10 }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 10.5 }}>{f.title}</Text>
          {f.detail && <Text style={[s.mono, s.small, { marginTop: 1 }]}>{f.detail}</Text>}
        </View>
        <Badge severity={f.severity} />
      </View>
      {f.fix && (
        <Text style={[s.small, { marginTop: 3 }]}>
          <Text style={{ fontFamily: "Helvetica-Bold", color: INK }}>How to fix: </Text>
          {f.fix}
        </Text>
      )}
    </View>
  );
}

function ReportPdf({ report, brand, size }: { report: AuditReport; brand: Brand; size: PdfSize }) {
  const measured: Category[] = report.categories
    .filter((c) => c.score !== null)
    .map((c) => ({ name: c.name, weight: c.weight, score: c.score as number }));
  const score = report.score ?? 0;
  const band = bandOf(score);
  const metrics = METRICS.filter((m) => report.metrics[m.key]);
  const top = report.findings.slice(0, TOP_FIXES);
  const failed = report.checks.filter((c) => c.status === "failed");
  const author = brand.branded ? (brand.companyName ?? undefined) : "WebAuth";
  const maker = brand.hideWebauth ? (brand.companyName ?? " ") : "WebAuth";

  return (
    <Document
      title={`Website audit: ${report.domain}`}
      author={author}
      subject={`Website audit of ${report.url}`}
      creator={maker}
      producer={maker}
      language="en"
    >
      <Page size={size} style={s.page}>
        <Footer brand={brand} domain={report.domain} />
        <Header brand={brand} />

        <Text style={s.small}>Website audit · {dateFormat.format(new Date(report.createdAt))}</Text>
        <Text style={[s.h1, report.domain.length > 30 ? { fontSize: 16 } : {}]}>{report.domain}</Text>
        <Text style={[s.small, { marginTop: 4 }]}>
          <Link src={report.url} style={{ color: brand.accentDeep, textDecoration: "none" }}>
            {report.url}
          </Link>
        </Text>

        {/* Score and categories */}
        <View style={[s.card, s.row, s.section, { padding: 16, gap: 20, backgroundColor: WASH }]} wrap={false}>
          <View style={{ width: 190, gap: 8 }}>
            <ScoreRing score={score} />
            <Text
              style={{
                fontFamily: "Helvetica-Bold",
                fontSize: 11,
                color: band.hex,
              }}
            >
              {band.word}
            </Text>
            {measured.length > 0 && <Text style={s.small}>{verdictFor(measured)}</Text>}
          </View>
          <View style={{ flex: 1, justifyContent: "center", gap: 10 }}>
            {report.categories.map((c) => {
              const cb = c.score === null ? null : bandOf(c.score);
              return (
                <View key={c.key} style={{ gap: 3 }}>
                  <View style={[s.row, { justifyContent: "space-between" }]}>
                    <Text>
                      {c.name} <Text style={s.muted}>· weight {c.weight}%</Text>
                    </Text>
                    <Text
                      style={{
                        fontFamily: "Courier-Bold",
                        color: cb ? cb.hex : MUTED,
                      }}
                    >
                      {c.score ?? "Not measured"}
                    </Text>
                  </View>
                  <View style={{ height: 5, backgroundColor: LINE }}>
                    {cb && (
                      <View
                        style={{
                          height: 5,
                          width: `${c.score}%`,
                          backgroundColor: cb.hex,
                        }}
                      />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {metrics.length > 0 && (
          <View style={s.section} wrap={false}>
            <View style={[s.row, { justifyContent: "space-between", alignItems: "baseline" }]}>
              <Text style={s.h2}>Load speed on mobile</Text>
              <Text style={s.small}>Measured by Google PageSpeed Insights</Text>
            </View>
            <View style={[s.row, { gap: 8 }]}>
              {metrics.map((m) => (
                <View key={m.key} style={[s.card, { flex: 1, padding: 8, gap: 2 }]}>
                  <Text style={s.small}>{m.label}</Text>
                  <Text style={{ fontFamily: "Courier-Bold", fontSize: 13 }}>{report.metrics[m.key]}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={s.section}>
          <View style={[s.row, { justifyContent: "space-between", alignItems: "baseline" }]} minPresenceAhead={60}>
            <Text style={s.h2}>Top fixes</Text>
            <Text style={s.small}>Ranked by impact on the score</Text>
          </View>
          {top.length === 0 ? (
            <Text style={[s.card, { padding: 10 }]}>No problems found in the checks that ran.</Text>
          ) : (
            <View style={{ gap: 5 }}>
              {top.map((f, i) => (
                <View
                  key={f.id}
                  wrap={false}
                  style={[
                    s.row,
                    {
                      gap: 10,
                      padding: 8,
                      backgroundColor: WASH,
                      borderRadius: 2,
                      alignItems: "flex-start",
                    },
                  ]}
                >
                  <Text style={[s.mono, { color: brand.accentDeep, fontFamily: "Courier-Bold" }]}>
                    {String(i + 1).padStart(2, "0")}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10.5 }}>{f.title}</Text>
                    {f.detail && <Text style={[s.mono, s.small]}>{f.detail}</Text>}
                  </View>
                  <Badge severity={f.severity} />
                </View>
              ))}
            </View>
          )}
        </View>

        {report.findings.length > 0 && (
          <View style={s.section}>
            <Text style={s.h2} minPresenceAhead={120}>
              All findings
            </Text>
            {CATEGORIES.map((c) => {
              const items = report.findings.filter((f) => f.category === c.key);
              if (items.length === 0) return null;
              return (
                <View key={c.key} style={[s.card, { paddingHorizontal: 12, marginBottom: 10 }]}>
                  <View
                    style={[
                      s.row,
                      {
                        justifyContent: "space-between",
                        paddingVertical: 7,
                        borderBottomWidth: 1,
                        borderBottomColor: LINE,
                      },
                    ]}
                    minPresenceAhead={90}
                  >
                    <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 11 }}>{c.name}</Text>
                    <Text style={s.small}>
                      {items.length} {items.length === 1 ? "finding" : "findings"}
                    </Text>
                  </View>
                  {items.map((f, i) => (
                    <FindingItem key={f.id} f={f} first={i === 0} />
                  ))}
                </View>
              );
            })}
          </View>
        )}

        {failed.length > 0 && (
          <View
            style={[
              s.section,
              {
                borderTopWidth: 1,
                borderTopColor: LINE,
                paddingTop: 8,
                gap: 2,
              },
            ]}
            wrap={false}
          >
            {failed.map((c) => (
              <Text key={c.kind} style={s.small}>
                <Text style={{ fontFamily: "Helvetica-Bold", color: INK }}>{c.label}:</Text>{" "}
                {c.error ?? CHECK_UNAVAILABLE} Not counted in the score.
              </Text>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
}

export async function renderReportPdf(report: AuditReport, size: PdfSize = "A4"): Promise<Buffer> {
  const brand = await resolveBrand(report);
  return renderToBuffer(<ReportPdf report={report} brand={brand} size={size} />);
}
