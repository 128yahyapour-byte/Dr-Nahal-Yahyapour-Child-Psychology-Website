type Group = "children" | "parents" | "adults";
type AgeBand = "under_7" | "7_11" | "12_17" | "18_24" | "25_44" | "45_64" | "65_plus";
type RespondentRole = "self" | "parent_guardian";
type OptionValue = string | number | boolean;
type Question = { id: string; prompt: string; options: { value: OptionValue; label: string }[] };
type ScoreBand = { minimum: number; maximum: number; label: string; description: string };
type ScoreInterpretation = { label: string; description: string };
type SubscaleResult = {
  id: string;
  label: string;
  total: number;
  minimum: number;
  maximum: number;
  interpretation?: ScoreInterpretation;
};
type Instrument = {
  id: string;
  title: string;
  group: Group;
  available: boolean;
  ageBands: AgeBand[];
  instrumentVersion: string;
  scoringVersion: string;
  questions: Question[];
  scoringConfig: Record<string, unknown>;
  reason?: string;
  source?: string;
  ageDescription?: string;
  respondentDescription?: string;
  administrationMethod?: string;
  estimatedDuration?: string;
  publicLimitations?: string;
  publicAttribution?: string;
};
type SessionRow = {
  id: string;
  assessment_code: string;
  instrument_version: string;
  scoring_version: string;
  consent_version: string;
  audience_group: Group;
  age_band: AgeBand;
  respondent_role: RespondentRole;
  is_minor: boolean;
  guardian_relationship: string | null;
  current_step: number;
  revision: number;
  answers: Record<string, OptionValue>;
  score: Record<string, unknown> | null;
  status: "in_progress" | "completed";
  expires_at: string;
};
type ReportSessionRow = {
  id: string;
  assessment_code: string;
  instrument_version: string;
  scoring_version: string;
  audience_group: Group;
  age_band: AgeBand;
  status: "in_progress" | "completed";
  expires_at: string;
  updated_at: string;
  score: Record<string, unknown> | null;
  report_id: string | null;
  report_token_hash: string | null;
  report_expires_at: string | null;
  report_emailed_at: string | null;
};
type ReportPayload = {
  id: string;
  toolTitle: string;
  group: Group;
  groupLabel: string;
  ageBand: AgeBand;
  ageBandLabel: string;
  score: {
    total: number | null;
    maximum: number | null;
    interpretation?: ScoreInterpretation;
    subscales?: SubscaleResult[];
  };
  scoringVersion: string;
  completedAt: string;
  expiresAt: string;
  disclaimer: string;
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const CONSENT_VERSION = "assessment-consent-fa-v5";
const BOOKING_CONSENT_VERSION = "booking-consent-fa-v1";
const REPORT_TTL_DAYS = 7;
const REPORT_DISCLAIMER = "این گزارش نتیجهٔ یک ابزار غربالگری است، تشخیص قطعی نیست و جای ارزیابی تخصصی را نمی‌گیرد.";
// Email sending stays off until the sender address is verified, the provider is configured, and an end-to-end test passed.
const EMAIL_DELIVERY_ENABLED = (Deno.env.get("EMAIL_DELIVERY_ENABLED") || "").trim().toLowerCase() === "true";
const EMAIL_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") || "";
const EMAIL_API_URL = (Deno.env.get("EMAIL_API_URL") || "https://api.resend.com/emails").trim();
const ADMIN_NOTIFICATION_EMAIL = (Deno.env.get("ADMIN_NOTIFICATION_EMAIL") || "").trim();
const REPORT_SELECT = "id,assessment_code,instrument_version,scoring_version,audience_group,age_band,status,expires_at,updated_at,score,report_id,report_token_hash,report_expires_at,report_emailed_at";
const GROUP_LABELS: Record<Group, string> = {
  children: "کودک یا نوجوان پاسخ می‌دهد",
  parents: "والد یا سرپرست دربارهٔ کودک پاسخ می‌دهد",
  adults: "بزرگسالان",
};
const AGE_BAND_LABELS: Record<AgeBand, string> = {
  under_7: "کمتر از ۷ سال",
  "7_11": "۷ تا ۱۱ سال",
  "12_17": "۱۲ تا ۱۷ سال",
  "18_24": "۱۸ تا ۲۴ سال",
  "25_44": "۲۵ تا ۴۴ سال",
  "45_64": "۴۵ تا ۶۴ سال",
  "65_plus": "۶۵ سال و بیشتر",
};
const BODY_LIMIT = 32 * 1024;
const ALLOWED_ORIGINS = new Set([
  "https://drnahaly.ir",
  "https://www.drnahaly.ir",
  "https://dr-nahal-yahyapour-child-psychology-lu67--preview.freemilk.app",
  ...(Deno.env.get("ASSESSMENT_ALLOWED_ORIGINS") || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);

// Published instruments are read from the private, versioned catalog; inactive tools remain unavailable to participants.
// Never place raw responses, resume tokens, or secrets in logs or source files.

const responseHeaders = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "apikey, authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "600",
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
  Vary: "Origin",
  "X-Content-Type-Options": "nosniff",
});

const json = (origin: string, body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...responseHeaders(origin), "Content-Type": "application/json; charset=utf-8" },
  });

const fail = (message: string, status = 400) => Object.assign(new Error(message), { status });

function isGroup(value: unknown): value is Group {
  return value === "children" || value === "parents" || value === "adults";
}

function isScoringReady(instrument: Instrument): boolean {
  const ageBandSet = new Set<AgeBand>(["under_7", "7_11", "12_17", "18_24", "25_44", "45_64", "65_plus"]);
  const eligibleAgeBands = instrument.group === "adults"
    ? new Set<AgeBand>(["18_24", "25_44", "45_64", "65_plus"])
    : instrument.group === "children"
      ? new Set<AgeBand>(["7_11", "12_17"])
      : new Set<AgeBand>(["under_7", "7_11", "12_17"]);
  if (
    !isGroup(instrument.group) ||
    typeof instrument.title !== "string" || !instrument.title.trim() ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(instrument.instrumentVersion) ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(instrument.scoringVersion) ||
    !Array.isArray(instrument.ageBands) || instrument.ageBands.length === 0 ||
    instrument.ageBands.some((band) => !ageBandSet.has(band) || !eligibleAgeBands.has(band)) ||
    new Set(instrument.ageBands).size !== instrument.ageBands.length ||
    !Array.isArray(instrument.questions) || instrument.questions.length === 0 || instrument.questions.length > 100
  ) return false;

  const questionIds = new Set<string>();
  for (const rawQuestion of instrument.questions as unknown[]) {
    if (!rawQuestion || typeof rawQuestion !== "object" || Array.isArray(rawQuestion)) return false;
    const question = rawQuestion as Record<string, unknown>;
    const id = typeof question.id === "string" ? question.id : "";
    if (!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id) || questionIds.has(id)) return false;
    questionIds.add(id);
    if (typeof question.prompt !== "string" || !question.prompt.trim() || question.prompt.length > 1000) return false;
    if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 10) return false;
    const optionValues = new Set<number>();
    for (const rawOption of question.options) {
      if (!rawOption || typeof rawOption !== "object" || Array.isArray(rawOption)) return false;
      const option = rawOption as Record<string, unknown>;
      if (!Number.isInteger(option.value) || typeof option.label !== "string" || !option.label.trim() || option.label.length > 200) return false;
      if (optionValues.has(option.value as number)) return false;
      optionValues.add(option.value as number);
    }
  }

  const config = instrument.scoringConfig;
  const minimum = config.minimum;
  const maximum = config.maximum;
  const configuredIds = config.questionIds;
  const reverseIds = config.reverseQuestionIds;
  if (
    config.kind !== "sum" ||
    !Number.isInteger(minimum) || !Number.isInteger(maximum) || (maximum as number) <= (minimum as number) ||
    !Array.isArray(configuredIds) || configuredIds.length !== questionIds.size ||
    configuredIds.some((id) => typeof id !== "string" || !questionIds.has(id)) ||
    new Set(configuredIds).size !== questionIds.size ||
    !Array.isArray(reverseIds) || reverseIds.some((id) => typeof id !== "string" || !questionIds.has(id)) ||
    new Set(reverseIds).size !== reverseIds.length
  ) return false;

  return instrument.questions.every((question) =>
    question.options.every((option) =>
      typeof option.value === "number" && Number.isInteger(option.value) &&
      option.value >= (minimum as number) && option.value <= (maximum as number)
    )
  );
}

async function getInstrument(
  codeValue: unknown,
  instrumentVersion?: unknown,
  scoringVersion?: unknown,
  activeOnly = false,
): Promise<Instrument | undefined> {
  if (typeof codeValue !== "string" || !/^[a-z0-9][a-z0-9_-]{1,63}$/.test(codeValue)) return undefined;
  const params = new URLSearchParams({
    select: "assessment_code,title,audience_group,age_bands,questions,scoring_config,instrument_version,scoring_version,source_url,disabled_reason,is_active,age_description,respondent_description,administration_method,estimated_duration,public_limitations,public_attribution",
    assessment_code: `eq.${codeValue}`,
    limit: "1",
  });
  if (typeof instrumentVersion === "string") params.set("instrument_version", `eq.${instrumentVersion}`);
  if (typeof scoringVersion === "string") params.set("scoring_version", `eq.${scoringVersion}`);
  if (activeOnly) params.set("is_active", "eq.true");
  const records = await database(`assessment_instruments?${params}`) as Array<Record<string, unknown>>;
  const row = records[0];
  if (!row) return undefined;
  const textValue = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);
  const instrument: Instrument = {
    id: String(row.assessment_code),
    title: String(row.title),
    group: row.audience_group as Group,
    available: row.is_active === true,
    ageBands: Array.isArray(row.age_bands) ? row.age_bands as AgeBand[] : [],
    instrumentVersion: String(row.instrument_version),
    scoringVersion: String(row.scoring_version),
    questions: Array.isArray(row.questions) ? row.questions as Question[] : [],
    scoringConfig: row.scoring_config && typeof row.scoring_config === "object" && !Array.isArray(row.scoring_config) ? row.scoring_config as Record<string, unknown> : {},
    reason: typeof row.disabled_reason === "string" ? row.disabled_reason : undefined,
    source: typeof row.source_url === "string" ? row.source_url : undefined,
    ageDescription: textValue(row.age_description),
    respondentDescription: textValue(row.respondent_description),
    administrationMethod: textValue(row.administration_method),
    estimatedDuration: textValue(row.estimated_duration),
    publicLimitations: textValue(row.public_limitations),
    publicAttribution: textValue(row.public_attribution),
  };
  return isScoringReady(instrument) ? instrument : undefined;
}

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function createResumeToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function createReportId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashToken(token: unknown): Promise<string> {
  if (typeof token !== "string" || !/^[a-fA-F0-9]{64}$/.test(token)) throw fail("invalid_resume_code", 401);
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token.toLowerCase())));
}

async function hashReportToken(token: unknown): Promise<string> {
  if (typeof token !== "string" || !/^[a-fA-F0-9]{64}$/.test(token)) throw fail("report_unavailable", 404);
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token.toLowerCase())));
}

async function hashProtocolToken(token: unknown): Promise<string> {
  if (typeof token !== "string" || !/^[a-fA-F0-9]{64}$/.test(token)) throw fail("protocol_unavailable", 404);
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token.toLowerCase())));
}

function protocolText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function protocolList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

function emailDeliveryActive(): boolean {
  return EMAIL_DELIVERY_ENABLED && Boolean(EMAIL_API_KEY.trim() && EMAIL_FROM.trim() && EMAIL_API_URL);
}

async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  if (!emailDeliveryActive()) throw fail("email_delivery_not_active", 503);
  let response: Response;
  try {
    response = await fetch(EMAIL_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${EMAIL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, text }),
    });
  } catch {
    throw fail("email_delivery_failed", 502);
  }
  if (!response.ok) throw fail("email_delivery_failed", 502);
}

function formatReportDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function readScoreInterpretation(value: unknown): ScoreInterpretation | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.label !== "string" || !record.label.trim() || typeof record.description !== "string") return undefined;
  return { label: record.label, description: record.description };
}

function readScoreSubscales(value: unknown): SubscaleResult[] {
  if (!Array.isArray(value)) return [];
  const result: SubscaleResult[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    if (typeof item.label !== "string" || typeof item.total !== "number" || typeof item.maximum !== "number") continue;
    const interpretation = readScoreInterpretation(item.interpretation);
    result.push({
      id: typeof item.id === "string" ? item.id : `scale_${result.length + 1}`,
      label: item.label,
      total: item.total,
      minimum: typeof item.minimum === "number" ? item.minimum : 0,
      maximum: item.maximum,
      ...(interpretation ? { interpretation } : {}),
    });
  }
  return result;
}

function buildReport(session: ReportSessionRow, instrument: Instrument): ReportPayload {
  const score = session.score || {};
  const total = typeof score.total === "number" ? score.total : null;
  const maximum = typeof score.maximum === "number" ? score.maximum : null;
  const interpretation = readScoreInterpretation(score.interpretation);
  const subscales = readScoreSubscales(score.subscales);
  return {
    id: session.report_id || "",
    toolTitle: instrument.title,
    group: session.audience_group,
    groupLabel: GROUP_LABELS[session.audience_group],
    ageBand: session.age_band,
    ageBandLabel: AGE_BAND_LABELS[session.age_band],
    score: {
      total,
      maximum,
      ...(interpretation ? { interpretation } : {}),
      ...(subscales.length ? { subscales } : {}),
    },
    scoringVersion: session.scoring_version,
    completedAt: session.updated_at,
    expiresAt: session.report_expires_at || session.expires_at,
    disclaimer: REPORT_DISCLAIMER,
  };
}

function buildReportEmailText(report: ReportPayload): string {
  const scoreLine = report.score.total !== null && report.score.maximum !== null
    ? `نتیجهٔ خام: ${report.score.total} از ${report.score.maximum}`
    : "نتیجهٔ خام در این گزارش ثبت نشده است.";
  const interpretationLines = report.score.interpretation
    ? [
      `تفسیر غربالگری: ${report.score.interpretation.label}${report.score.interpretation.description ? ` — ${report.score.interpretation.description}` : ""}`,
    ]
    : [];
  return [
    "سلام،",
    "این گزارش بر اساس درخواست شما و با رضایت جداگانه برای دریافت آن به این ایمیل فرستاده شده است.",
    "",
    `شناسهٔ ارزیابی: ${report.id}`,
    `ابزار: ${report.toolTitle}`,
    `گروه: ${report.groupLabel} · بازهٔ سنی: ${report.ageBandLabel}`,
    `زمان تکمیل: ${formatReportDate(report.completedAt)}`,
    scoreLine,
    ...interpretationLines,
    `نسخهٔ نمره‌گذاری: ${report.scoringVersion}`,
    "",
    report.disclaimer,
    "این گزارش پاسخ‌های خام آزمون را شامل نمی‌شود؛ برای تفسیر آن می‌توانید با متخصص واجد صلاحیت گفت‌وگو کنید.",
  ].join("\n");
}

async function database(path: string, init: RequestInit = {}): Promise<unknown> {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw fail("backend_not_ready", 503);
  const headers = new Headers(init.headers);
  headers.set("apikey", SERVICE_ROLE_KEY);
  headers.set("Authorization", `Bearer ${SERVICE_ROLE_KEY}`);
  headers.set("Content-Type", "application/json");
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers, cache: "no-store" });
  const text = response.status === 204 ? "" : await response.text();
  if (!response.ok) throw fail("storage_request_failed", 503);
  return text ? JSON.parse(text) : null;
}

async function loadSession(token: unknown): Promise<SessionRow> {
  const tokenHash = await hashToken(token);
  const rows = await database(
    `assessment_sessions?select=id,assessment_code,instrument_version,scoring_version,consent_version,audience_group,age_band,respondent_role,is_minor,guardian_relationship,current_step,revision,answers,score,status,expires_at&resume_token_hash=eq.${tokenHash}&limit=1`,
  ) as SessionRow[];
  const session = rows[0];
  if (!session || session.status !== "in_progress" || new Date(session.expires_at).getTime() <= Date.now()) {
    throw fail("assessment_session_unavailable", 404);
  }
  return session;
}

function validateParticipant(payload: Record<string, unknown>, instrument: Instrument) {
  const rawAgeBand = payload.ageBand;
  const validAgeBands: AgeBand[] = ["under_7", "7_11", "12_17", "18_24", "25_44", "45_64", "65_plus"];
  if (typeof rawAgeBand !== "string" || !validAgeBands.includes(rawAgeBand as AgeBand)) throw fail("invalid_age_band");
  if (!isGroup(payload.group) || payload.group !== instrument.group) throw fail("invalid_group");
  const ageBand = rawAgeBand as AgeBand;
  const isMinor = ["under_7", "7_11", "12_17"].includes(ageBand);
  const isAdultGroup = instrument.group === "adults";
  if (isMinor === isAdultGroup) throw fail("age_group_mismatch", 403);
  if (instrument.group === "children" && ageBand === "under_7") throw fail("age_not_eligible", 403);
  if (!instrument.ageBands.includes(ageBand)) throw fail("age_not_eligible", 403);

  const expectedRole: RespondentRole = instrument.group === "parents" ? "parent_guardian" : "self";
  if (payload.respondentRole !== expectedRole) throw fail("invalid_respondent", 403);
  const relationship = payload.guardianRelationship;
  const guardianRelationship = relationship === "parent" || relationship === "legal_guardian" ? relationship : null;
  const guardianConsent = payload.guardianConsent === true;
  if (isMinor && (!guardianConsent || !guardianRelationship)) throw fail("legal_guardian_consent_required", 403);
  if (!isMinor && (guardianConsent || relationship)) throw fail("unexpected_guardian_consent", 400);

  const needsAssent = ["7_11", "12_17"].includes(ageBand);
  if (needsAssent && payload.participantAssent !== true) throw fail("participant_assent_required", 403);
  if (!needsAssent && payload.participantAssent === true) throw fail("unexpected_participant_assent", 400);

  return {
    ageBand,
    group: instrument.group,
    respondentRole: expectedRole,
    isMinor,
    guardianRelationship,
    guardianConsent,
    participantAssent: payload.participantAssent === true,
  };
}

function assertCurrentInstrument(session: SessionRow, instrument: Instrument | undefined): asserts instrument is Instrument {
  if (
    !instrument || instrument.questions.length === 0 ||
    session.instrument_version !== instrument.instrumentVersion ||
    session.scoring_version !== instrument.scoringVersion ||
    session.consent_version !== CONSENT_VERSION
  ) throw fail("instrument_unavailable", 410);
}

function findScoreBand(bands: unknown, value: number): ScoreInterpretation | undefined {
  if (!Array.isArray(bands)) return undefined;
  for (const raw of bands) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const band = raw as Partial<ScoreBand>;
    if (
      typeof band.minimum === "number" && typeof band.maximum === "number" &&
      typeof band.label === "string" && band.label.trim() &&
      typeof band.description === "string" &&
      value >= band.minimum && value <= band.maximum
    ) {
      return { label: band.label, description: band.description };
    }
  }
  return undefined;
}

function scoreAssessment(instrument: Instrument, answers: Record<string, OptionValue>) {
  if (!isScoringReady(instrument)) throw fail("scoring_version_unavailable", 409);
  const config = instrument.scoringConfig;
  const questionIds = config.questionIds as string[];
  const reverseIds = new Set(config.reverseQuestionIds as string[]);
  const minimum = config.minimum as number;
  const maximum = config.maximum as number;
  const values = questionIds.map((id) => answers[id]);
  const answerKeys = Object.keys(answers);
  if (
    answerKeys.length !== questionIds.length ||
    values.some((value, index) => {
      const question = instrument.questions.find((item) => item.id === questionIds[index]);
      return typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum ||
        !question?.options.some((option) => option.value === value);
    })
  ) throw fail("incomplete_or_invalid_answers");
  const adjusted = (id: string, reverse: Set<string>) => {
    const value = answers[id] as number;
    return reverse.has(id) ? minimum + maximum - value : value;
  };
  const total = questionIds.reduce((sum, id) => sum + adjusted(id, reverseIds), 0);
  const subscales: SubscaleResult[] = [];
  const rawSubscales = Array.isArray(config.subscales) ? config.subscales as unknown[] : [];
  for (const raw of rawSubscales) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const sub = raw as Record<string, unknown>;
    if (typeof sub.label !== "string" || !sub.label.trim() || !Array.isArray(sub.questionIds)) continue;
    const ids = sub.questionIds.filter((id): id is string => typeof id === "string" && questionIds.includes(id));
    if (ids.length === 0 || ids.length !== sub.questionIds.length) continue;
    const subReverse = new Set(
      Array.isArray(sub.reverseQuestionIds)
        ? sub.reverseQuestionIds.filter((id): id is string => typeof id === "string" && ids.includes(id))
        : [],
    );
    const subTotal = ids.reduce((sum, id) => sum + adjusted(id, subReverse), 0);
    const subMinimum = ids.length * minimum;
    const subMaximum = ids.length * maximum;
    const interpretation = findScoreBand(sub.bands, subTotal);
    subscales.push({
      id: typeof sub.id === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(sub.id) ? sub.id : `scale_${subscales.length + 1}`,
      label: sub.label,
      total: subTotal,
      minimum: subMinimum,
      maximum: subMaximum,
      ...(interpretation ? { interpretation } : {}),
    });
  }
  const interpretation = findScoreBand(config.bands, total);
  return {
    total,
    minimum: questionIds.length * minimum,
    maximum: questionIds.length * maximum,
    scoringVersion: instrument.scoringVersion,
    ...(interpretation ? { interpretation } : {}),
    ...(subscales.length ? { subscales } : {}),
  };
}

async function handleAction(payload: Record<string, unknown>, origin: string): Promise<Response> {
  const action = payload.action;
  if (action === "catalog") {
    const params = new URLSearchParams({
      select: "assessment_code,title,audience_group,age_bands,questions,scoring_config,instrument_version,scoring_version,source_url,is_active,age_description,respondent_description,administration_method,estimated_duration,public_limitations,public_attribution",
      is_active: "eq.true",
      order: "assessment_code.asc",
      limit: "100",
    });
    const records = await database(`assessment_instruments?${params}`) as Array<Record<string, unknown>>;
    const instruments = records.flatMap((row) => {
      const textValue = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);
      const instrument: Instrument = {
        id: String(row.assessment_code),
        title: typeof row.title === "string" ? row.title : "",
        group: row.audience_group as Group,
        available: row.is_active === true,
        ageBands: Array.isArray(row.age_bands) ? row.age_bands as AgeBand[] : [],
        instrumentVersion: typeof row.instrument_version === "string" ? row.instrument_version : "",
        scoringVersion: typeof row.scoring_version === "string" ? row.scoring_version : "",
        questions: Array.isArray(row.questions) ? row.questions as Question[] : [],
        scoringConfig: row.scoring_config && typeof row.scoring_config === "object" && !Array.isArray(row.scoring_config) ? row.scoring_config as Record<string, unknown> : {},
      };
      if (!instrument.available || !isScoringReady(instrument)) return [];
      return [{
        id: instrument.id,
        title: instrument.title,
        group: instrument.group,
        available: true,
        ageBands: instrument.ageBands,
        instrumentVersion: instrument.instrumentVersion,
        scoringVersion: instrument.scoringVersion,
        questionCount: instrument.questions.length,
        source: typeof row.source_url === "string" && /^https:\/\//i.test(row.source_url) ? row.source_url : undefined,
        ageDescription: textValue(row.age_description),
        respondentDescription: textValue(row.respondent_description),
        administrationMethod: textValue(row.administration_method),
        estimatedDuration: textValue(row.estimated_duration),
        publicLimitations: textValue(row.public_limitations),
        publicAttribution: textValue(row.public_attribution),
      }];
    });
    return json(origin, { groups: ["children", "parents", "adults"], instruments });
  }

  if (action === "booking") {
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const audienceGroup = payload.audienceGroup;
    const channel = payload.channel;
    const contactDetail = typeof payload.contactDetail === "string" ? payload.contactDetail.trim() : "";
    if (payload.bookingConsent !== true) throw fail("booking_consent_required", 403);
    if (payload.consentVersion !== BOOKING_CONSENT_VERSION) throw fail("booking_consent_version_mismatch", 400);
    if (name.length < 1 || name.length > 60 || /[\u0000-\u001f\u007f]/.test(name)) throw fail("invalid_booking_name", 400);
    if (audienceGroup !== "children" && audienceGroup !== "adults") throw fail("invalid_booking_audience", 400);
    if (channel !== "whatsapp" && channel !== "phone" && channel !== "instagram" && channel !== "telegram") throw fail("invalid_booking_channel", 400);
    if (contactDetail.length < 1 || contactDetail.length > 50 || /[\u0000-\u001f\u007f]/.test(contactDetail)) throw fail("invalid_booking_contact", 400);
    const policyRows = await database("assessment_retention_policy?select=booking_retention_days&singleton=eq.true&limit=1") as { booking_retention_days: number }[];
    const retentionDays = Math.max(1, Math.min(30, Number(policyRows[0]?.booking_retention_days) || 30));
    const expiresAt = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000).toISOString();
    await database("rpc/assessment_create_booking_request", {
      method: "POST",
      body: JSON.stringify({
        p_name: name,
        p_audience_group: audienceGroup,
        p_channel: channel,
        p_contact_detail: contactDetail,
        p_consent_version: BOOKING_CONSENT_VERSION,
        p_expires_at: expiresAt,
      }),
    });
    return json(origin, { stored: true });
  }

  if (action === "start") {
    const instrument = await getInstrument(payload.assessmentId, undefined, undefined, true);
    if (!instrument || !instrument.available || instrument.questions.length === 0) {
      throw fail("no_authorized_online_instrument", 409);
    }
    if (payload.explicitConsent !== true) throw fail("explicit_consent_required", 403);
    if (payload.consentVersion !== CONSENT_VERSION) throw fail("consent_version_mismatch", 400);
    const participant = validateParticipant(payload, instrument);

    const resumeToken = createResumeToken();
    const resumeTokenHash = await hashToken(resumeToken);
    const now = new Date();
    const policyRows = await database("assessment_retention_policy?select=assessment_retention_days&singleton=eq.true&limit=1") as { assessment_retention_days: number }[];
    const retentionDays = Math.max(1, Math.min(30, Number(policyRows[0]?.assessment_retention_days) || 30));
    const expiresAt = new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000);
    const rows = await database("assessment_sessions?select=id,expires_at", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        resume_token_hash: resumeTokenHash,
        assessment_code: instrument.id,
        instrument_version: instrument.instrumentVersion,
        scoring_version: instrument.scoringVersion,
        consent_version: CONSENT_VERSION,
        audience_group: participant.group,
        age_band: participant.ageBand,
        respondent_role: participant.respondentRole,
        is_minor: participant.isMinor,
        guardian_relationship: participant.guardianRelationship,
        guardian_consent: participant.guardianConsent,
        guardian_consented_at: participant.guardianConsent ? now.toISOString() : null,
        participant_assent: participant.participantAssent,
        consented_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      }),
    }) as { id: string; expires_at: string }[];
    return json(origin, {
      session: { id: rows[0].id, expires_at: rows[0].expires_at, currentStep: 0, revision: 0 },
      resumeToken,
      questions: instrument.questions,
      currentStep: 0,
      questionCount: instrument.questions.length,
    }, 201);
  }

  if (action === "resume") {
    const session = await loadSession(payload.resumeToken);
    const instrument = await getInstrument(session.assessment_code, session.instrument_version, session.scoring_version);
    assertCurrentInstrument(session, instrument);
    return json(origin, {
      session: { id: session.id, currentStep: session.current_step, revision: session.revision, expiresAt: session.expires_at },
      instrument: { id: instrument.id, title: instrument.title, group: instrument.group, questions: instrument.questions },
      questionCount: instrument.questions.length,
    });
  }

  if (action === "answer") {
    const session = await loadSession(payload.resumeToken);
    const instrument = await getInstrument(session.assessment_code, session.instrument_version, session.scoring_version);
    assertCurrentInstrument(session, instrument);
    if (!Number.isInteger(payload.revision) || payload.revision !== session.revision) throw fail("assessment_conflict_reload", 409);
    const question = instrument.questions[session.current_step];
    if (!question || payload.questionId !== question.id) throw fail("unexpected_question", 409);
    const option = question.options.find((item) => item.value === payload.answer);
    if (!option) throw fail("invalid_answer", 400);
    const answers = { ...session.answers, [question.id]: option.value };
    const rows = await database(
      `assessment_sessions?id=eq.${session.id}&revision=eq.${session.revision}&status=eq.in_progress&select=id,current_step,revision`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          answers,
          current_step: session.current_step + 1,
          revision: session.revision + 1,
          updated_at: new Date().toISOString(),
        }),
      },
    ) as { id: string; current_step: number; revision: number }[];
    if (!rows.length) throw fail("assessment_conflict_reload", 409);
    return json(origin, { currentStep: rows[0].current_step, revision: rows[0].revision, questionCount: instrument.questions.length });
  }

  if (action === "finish") {
    const session = await loadSession(payload.resumeToken);
    const instrument = await getInstrument(session.assessment_code, session.instrument_version, session.scoring_version);
    assertCurrentInstrument(session, instrument);
    if (session.current_step !== instrument.questions.length) throw fail("assessment_incomplete", 409);
    if (!Number.isInteger(payload.revision) || payload.revision !== session.revision) throw fail("assessment_conflict_reload", 409);
    const score = scoreAssessment(instrument, session.answers);
    const now = new Date();
    const nowIso = now.toISOString();
    const reportId = createReportId();
    const reportToken = createResumeToken();
    const reportTokenHash = await hashToken(reportToken);
    const reportExpiresAt = new Date(
      Math.min(now.getTime() + REPORT_TTL_DAYS * 24 * 60 * 60 * 1000, new Date(session.expires_at).getTime()),
    ).toISOString();
    const rows = await database(
      `assessment_sessions?id=eq.${session.id}&revision=eq.${session.revision}&status=eq.in_progress&select=id`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          score,
          status: "completed",
          revision: session.revision + 1,
          updated_at: nowIso,
          report_id: reportId,
          report_token_hash: reportTokenHash,
          report_expires_at: reportExpiresAt,
        }),
      },
    ) as { id: string }[];
    if (!rows.length) throw fail("assessment_conflict_reload", 409);

    if (emailDeliveryActive() && ADMIN_NOTIFICATION_EMAIL) {
      try {
        await sendEmail(
          ADMIN_NOTIFICATION_EMAIL,
          "اعلان ارزیابی تکمیل‌شده",
          [
            "یک ارزیابی در سامانه تکمیل شد.",
            `شناسهٔ ارزیابی: ${reportId}`,
            `ابزار: ${instrument.title}`,
            `زمان تکمیل: ${formatReportDate(nowIso)}`,
            "این اعلان فقط برای اطلاع است و شامل نمره یا پاسخ‌ها نیست.",
          ].join("\n"),
        );
        await database(`assessment_sessions?id=eq.${session.id}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ admin_notified_at: nowIso }),
        });
      } catch {
        // Admin notification is best-effort and never blocks a completed assessment.
      }
    }

    return json(origin, {
      score,
      scoringVersion: instrument.scoringVersion,
      interpretation: REPORT_DISCLAIMER,
      report: { id: reportId, token: reportToken, expiresAt: reportExpiresAt },
      emailDeliveryActive: emailDeliveryActive(),
    });
  }

  if (action === "report") {
    const reportId = typeof payload.reportId === "string" ? payload.reportId.trim().toLowerCase() : "";
    if (!/^[a-f0-9]{32}$/.test(reportId)) throw fail("report_unavailable", 404);
    const reportTokenHash = await hashReportToken(payload.reportToken);
    const rows = await database(
      `assessment_sessions?select=${REPORT_SELECT}&report_id=eq.${reportId}&report_token_hash=eq.${reportTokenHash}&status=eq.completed&limit=1`,
    ) as ReportSessionRow[];
    const session = rows[0];
    const nowMs = Date.now();
    if (
      !session || !session.report_id || !session.report_expires_at ||
      new Date(session.report_expires_at).getTime() <= nowMs ||
      new Date(session.expires_at).getTime() <= nowMs
    ) {
      throw fail("report_unavailable", 404);
    }
    const instrument = await getInstrument(session.assessment_code, session.instrument_version, session.scoring_version);
    if (!instrument) throw fail("report_unavailable", 404);
    return json(origin, { report: buildReport(session, instrument) });
  }

  if (action === "email-report") {
    if (payload.emailConsent !== true) throw fail("email_consent_required", 400);
    const email = typeof payload.email === "string" ? payload.email.trim() : "";
    if (email.length < 5 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw fail("invalid_email", 400);
    }
    const tokenHash = await hashToken(payload.resumeToken);
    const rows = await database(
      `assessment_sessions?select=${REPORT_SELECT}&resume_token_hash=eq.${tokenHash}&status=eq.completed&limit=1`,
    ) as ReportSessionRow[];
    const session = rows[0];
    const nowMs = Date.now();
    if (
      !session || !session.report_id || !session.report_expires_at ||
      new Date(session.report_expires_at).getTime() <= nowMs ||
      new Date(session.expires_at).getTime() <= nowMs
    ) {
      throw fail("completed_assessment_unavailable", 404);
    }
    if (session.report_emailed_at) {
      return json(origin, { sent: true, alreadySent: true, emailedAt: session.report_emailed_at });
    }
    if (!emailDeliveryActive()) throw fail("email_delivery_not_active", 503);
    const instrument = await getInstrument(session.assessment_code, session.instrument_version, session.scoring_version);
    if (!instrument) throw fail("completed_assessment_unavailable", 404);
    const report = buildReport(session, instrument);
    await sendEmail(email, `گزارش ارزیابی ${report.id}`, buildReportEmailText(report));
    const nowIso = new Date().toISOString();
    await database(`assessment_sessions?id=eq.${session.id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ email_consent: true, email_consented_at: nowIso, report_emailed_at: nowIso }),
    });
    return json(origin, { sent: true, alreadySent: false, emailedAt: nowIso });
  }

  if (action === "protocol") {
    const tokenHash = await hashProtocolToken(payload.token);
    const shareRows = await database(
      `assessment_cbt_protocol_shares?select=id,protocol_id,expires_at,revoked_at,created_at&token_hash=eq.${tokenHash}&limit=1`,
    ) as Array<{ id: string; protocol_id: string; expires_at: string; revoked_at: string | null }>;
    const share = shareRows[0];
    if (!share) throw fail("protocol_unavailable", 404);
    const logAccess = async (outcome: "allowed" | "denied") => {
      try {
        await database("assessment_access_events", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            actor_user_id: null,
            actor_role: null,
            action: "protocol.public_view",
            target_type: "cbt_protocol_share",
            target_id: share.id,
            outcome,
          }),
        });
      } catch {
        // A denied attempt still stays unavailable if the audit insert cannot be stored.
        if (outcome === "allowed") throw fail("storage_request_failed", 503);
      }
    };
    const nowMs = Date.now();
    if (share.revoked_at || new Date(share.expires_at).getTime() <= nowMs) {
      await logAccess("denied");
      throw fail("protocol_unavailable", 404);
    }
    const protocolRows = await database(
      `assessment_cbt_protocols?select=id,assessment_session_id,status,content,approved_at,review_due_date&id=eq.${share.protocol_id}&limit=1`,
    ) as Array<{
      id: string;
      assessment_session_id: string;
      status: string;
      content: Record<string, unknown> | null;
      approved_at: string | null;
      review_due_date: string;
    }>;
    const protocol = protocolRows[0];
    if (!protocol || protocol.status !== "approved" || !protocol.approved_at) {
      await logAccess("denied");
      throw fail("protocol_unavailable", 404);
    }
    const sessionRows = await database(
      `assessment_sessions?select=id,assessment_code,instrument_version,scoring_version,status,expires_at&id=eq.${protocol.assessment_session_id}&limit=1`,
    ) as Array<{
      id: string;
      assessment_code: string;
      instrument_version: string;
      scoring_version: string;
      status: string;
      expires_at: string;
    }>;
    const session = sessionRows[0];
    if (!session || session.status !== "completed" || new Date(session.expires_at).getTime() <= nowMs) {
      await logAccess("denied");
      throw fail("protocol_unavailable", 404);
    }
    let instrumentTitle = session.assessment_code;
    try {
      const instrumentParams = new URLSearchParams({
        select: "title",
        assessment_code: `eq.${session.assessment_code}`,
        instrument_version: `eq.${session.instrument_version}`,
        scoring_version: `eq.${session.scoring_version}`,
        limit: "1",
      });
      const instrumentRows = await database(`assessment_instruments?${instrumentParams}`) as Array<{ title?: string }>;
      if (typeof instrumentRows[0]?.title === "string" && instrumentRows[0].title) instrumentTitle = instrumentRows[0].title;
    } catch {
      // The assessment code remains a safe fallback label when the title cannot be loaded.
    }
    await logAccess("allowed");
    const content = protocol.content && typeof protocol.content === "object" && !Array.isArray(protocol.content)
      ? protocol.content
      : {};
    return json(origin, {
      protocol: {
        title: protocolText(content.title) || "پروتکل مداخلهٔ شناختی–رفتاری (CBT)",
        instrumentTitle,
        approvedAt: protocol.approved_at,
        reviewDate: protocol.review_due_date,
        assessmentSummary: protocolText(content.assessmentSummary),
        shortTermGoals: protocolList(content.shortTermGoals),
        longTermGoals: protocolList(content.longTermGoals),
        techniques: protocolList(content.techniques),
        homework: protocolList(content.homework),
        parentTraining: protocolList(content.parentTraining),
        progressIndicators: protocolList(content.progressIndicators),
        reviewTiming: protocolText(content.reviewTiming),
        expiresAt: share.expires_at,
      },
    });
  }

  if (action === "delete") {
    const tokenHash = await hashToken(payload.resumeToken);
    const rows = await database(
      `assessment_sessions?resume_token_hash=eq.${tokenHash}&select=id`,
      { method: "DELETE", headers: { Prefer: "return=representation" } },
    ) as { id: string }[];
    return json(origin, { deleted: rows.length > 0 });
  }

  throw fail("unknown_action", 404);
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin") || "";
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return new Response("Not allowed", { status: 403 });
  const headers = responseHeaders(origin);
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return json(origin, { error: "method_not_allowed" }, 405);
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return json(origin, { error: "json_required" }, 415);
  }
  const statedLength = Number(request.headers.get("content-length") || 0);
  if (statedLength > BODY_LIMIT) return json(origin, { error: "request_too_large" }, 413);

  try {
    const bodyText = await request.text();
    if (new TextEncoder().encode(bodyText).length > BODY_LIMIT) return json(origin, { error: "request_too_large" }, 413);
    const payload = JSON.parse(bodyText) as Record<string, unknown>;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw fail("invalid_request");
    return await handleAction(payload, origin);
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status: number }).status)
      : 400;
    const message = error instanceof Error ? error.message : "request_failed";
    return json(origin, { error: message }, status);
  }
});
