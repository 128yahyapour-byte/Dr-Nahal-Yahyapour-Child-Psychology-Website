import { validateScoringConfig } from "../_shared/assessment-scoring.ts";

type Role = "intake" | "clinician" | "administrator";
type AdminUser = { id: string; email: string; role: Role };
type InstrumentRow = {
  id: string;
  assessment_code: string;
  instrument_version: string;
  scoring_version: string;
  title: string;
  audience_group: "children" | "parents" | "adults";
  instrument_kind: "standardized" | "educational_activity";
  age_bands: string[];
  translation_status: string;
  translation_evidence: string | null;
  version_evidence: string | null;
  validation_evidence: string | null;
  age_fit_evidence: string | null;
  rights_status: string;
  rights_evidence: string | null;
  scoring_guide_reference: string | null;
  age_description: string;
  respondent_description: string;
  administration_method: string;
  estimated_duration: string;
  public_limitations: string;
  public_attribution: string | null;
  questions: Question[];
  scoring_config: Record<string, unknown>;
  source_url: string | null;
  validation_reference: string | null;
  rights_reference: string | null;
  rights_confirmed: boolean;
  rights_confirmed_at: string | null;
  disabled_reason: string | null;
  is_active: boolean;
  created_at: string;
};
type Question = { id: string; prompt: string; options: { value: number; label: string }[] };
type CbtProtocolRow = {
  id: string;
  assessment_session_id: string;
  status: "draft" | "approved" | "rejected";
  content: Record<string, unknown>;
  source_scoring_version: string;
  source_score: Record<string, unknown>;
  goal_codes: Record<string, unknown>;
  clinical_input: Record<string, unknown>;
  created_by: string;
  updated_by: string;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  review_due_date: string;
  created_at: string;
  updated_at: string;
};
type CbtGoalOption = { code: string; label: string };
type CbtShareRow = {
  id: string;
  protocol_id: string;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
};
type CbtProgressRow = {
  id: string;
  protocol_id: string;
  goal_key: string;
  goal_label: string;
  recorded_on: string;
  score: number;
  homework_status: string;
  note: string | null;
  created_by: string;
  created_at: string;
};
type CbtTemplateRow = {
  id: string;
  kind: string;
  target_group: string;
  title: string;
  body: string;
  is_active: boolean;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const BODY_LIMIT = 256 * 1024;
const ALLOWED_ORIGINS = new Set([
  "https://drnahaly.ir",
  "https://www.drnahaly.ir",
  "https://dr-nahal-yahyapour-child-psychology-lu67--preview.freemilk.app",
  ...(Deno.env.get("ASSESSMENT_ALLOWED_ORIGINS") || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);
const ROLE_VALUES = new Set<Role>(["intake", "clinician", "administrator"]);
const AGE_BANDS = new Set(["under_7", "7_11", "12_17", "18_24", "25_44", "45_64", "65_plus"]);
const TEMPLATE_KINDS = new Set(["homework", "parent_training"]);
const TEMPLATE_GROUPS = new Set(["child", "adolescent", "parent", "adult"]);
const PROGRESS_HOMEWORK_STATUSES = new Set(["done", "partial", "not_done"]);
const REVIEW_WINDOW_DAYS = 7;
const EMAIL_DELIVERY_ENABLED = (Deno.env.get("EMAIL_DELIVERY_ENABLED") || "").trim().toLowerCase() === "true";
const EMAIL_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") || "";
const EMAIL_API_URL = (Deno.env.get("EMAIL_API_URL") || "https://api.resend.com/emails").trim();
const STAFF_APP_URL = (Deno.env.get("ASSESSMENT_APP_URL") || "https://drnahaly.ir/assessment-admin.html").trim();
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REPORT_ID_PATTERN = /^[a-f0-9]{32}$/;
const CBT_TITLE = "پیش‌نویس پروتکل مداخلهٔ شناختی–رفتاری (CBT)";
const CBT_DISCLAIMER = "این سند یک پیش‌نویس حرفه‌ای برای بازبینی متخصص است؛ تشخیص قطعی نیست و تا تأیید متخصص نباید به مراجع ارائه شود.";
const CBT_SHORT_GOALS: CbtGoalOption[] = [
  { code: "st_psychoeducation", label: "آشنایی با رابطهٔ فکر، احساس و رفتار" },
  { code: "st_emotion_label", label: "شناسایی و نام‌گذاری هیجان‌ها و نشانه‌های بدنی" },
  { code: "st_thought_check", label: "مشاهده و ثبت فکرهای خودکار در موقعیت‌های روزمره" },
  { code: "st_activity", label: "افزودن فعالیت‌های کوچک و هدفمند به روز" },
  { code: "st_communication", label: "تمرین بیان نیاز و درخواست در رابطه‌های مهم" },
  { code: "st_boundaries", label: "تمرین مرزهای سالم در موقعیت‌های مشخص" },
  { code: "st_routine", label: "تنظیم گام‌به‌گام خواب و روال روزانه" },
  { code: "st_relaxation", label: "تمرین آرام‌سازی یا تنفس برای مدیریت برانگیختگی" },
];
const CBT_LONG_GOALS: CbtGoalOption[] = [
  { code: "lt_self_awareness", label: "افزایش خودآگاهی نسبت به الگوهای فکری، هیجانی و رفتاری" },
  { code: "lt_coping", label: "بهبود توانایی کنار آمدن با فشارها و موقعیت‌های دشوار" },
  { code: "lt_relationships", label: "بهبود کیفیت رابطه‌ها و مرزها" },
  { code: "lt_functioning", label: "بازگشت به سطح کارکرد روزمره و فعالیت‌های معنادار" },
  { code: "lt_problem_solving", label: "تقویت مهارت حل مسئله و تصمیم‌گیری" },
  { code: "lt_flexibility", label: "افزایش انعطاف‌پذیری شناختی و نگاه واقع‌بینانه" },
  { code: "lt_maintenance", label: "تدوین برنامهٔ نگهداری و پیشگیری از بازگشت" },
];
const CBT_TECHNIQUES_BY_GOAL: Record<string, string> = {
  st_psychoeducation: "روان‌آموزی ساختاریافته دربارهٔ چرخهٔ فکر، احساس و رفتار",
  st_emotion_label: "تمرین شناسایی هیجان و درجه‌بندی شدت آن از ۰ تا ۱۰",
  st_thought_check: "ثبت فکر خودکار و بررسی شواهد موافق و مخالف",
  st_activity: "فعال‌سازی رفتاری و برنامه‌ریزی گام‌های کوچک",
  st_communication: "تمرین مهارت ارتباطی و بیان درخواست",
  st_boundaries: "تمرین مرزگذاری و پاسخ آزمایشی در موقعیت کم‌ریسک",
  st_routine: "برنامهٔ رفتاری گام‌به‌گام برای خواب و روال روزانه",
  st_relaxation: "تمرین تنفس یا آرام‌سازی و مواجههٔ تدریجی با برانگیختگی",
  lt_self_awareness: "ثبت الگوهای تکرارشونده و بازبینی آن‌ها در جلسه",
  lt_coping: "برنامهٔ مقابلهٔ شخصی‌شده و تمرین در موقعیت‌های واقعی",
  lt_relationships: "تمرین مهارت‌های ارتباطی، مرزها و بازخورد سازنده",
  lt_functioning: "بازسازی تدریجی فعالیت‌های روزمره و معنادار",
  lt_problem_solving: "آموزش گام‌های حل مسئله و ارزیابی گزینه‌ها",
  lt_flexibility: "بازسازی شناختی و بررسی شواهد باورهای محدودکننده",
  lt_maintenance: "تدوین برنامهٔ نگهداری و شناسایی نشانه‌های هشدار اولیه",
};
const CBT_CORE_TECHNIQUES = [
  "تعیین دستور جلسه و مرور تکلیف خانه در ابتدای هر جلسه",
  "بازخورد و تنظیم برنامه بر اساس پیشرفت و شرایط مراجع",
];
const CBT_PROGRESS_INDICATORS = [
  "امتیاز خودگزارشی هدف اصلی از ۰ تا ۱۰ در آغاز هر جلسه",
  "میزان و کیفیت انجام تمرین خانه بین جلسه‌ها",
  "تغییر فراوانی یا شدت موقعیت‌های هدف بر اساس گزارش مراجع و مراقب",
  "بازبینی همکاری، موانع و تناسب ادامهٔ مسیر",
];

const fail = (message: string, status = 400, details?: Record<string, unknown>) =>
  Object.assign(new Error(message), { status, ...(details ? { details } : {}) });

function responseHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "apikey, authorization, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "600",
    "Cache-Control": "no-store, max-age=0",
    Pragma: "no-cache",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  };
}

function json(origin: string, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...responseHeaders(origin), "Content-Type": "application/json; charset=utf-8" },
  });
}

function serviceHeaders(initHeaders?: HeadersInit) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw fail("backend_not_ready", 503);
  const headers = new Headers(initHeaders);
  headers.set("apikey", SERVICE_ROLE_KEY);
  headers.set("Authorization", `Bearer ${SERVICE_ROLE_KEY}`);
  headers.set("Content-Type", "application/json");
  return headers;
}

async function database(path: string, init: RequestInit = {}): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      headers: serviceHeaders(init.headers),
      cache: "no-store",
    });
  } catch {
    throw fail("storage_unavailable", 503);
  }
  const text = response.status === 204 ? "" : await response.text();
  if (!response.ok) {
    const message = text.toLowerCase();
    if (message.includes("instrument_approval_requirements_missing")) throw fail("instrument_approval_requirements_missing", 409);
    if (message.includes("assessment_instruments") && (message.includes("duplicate key") || message.includes('"code":"23505"'))) throw fail("instrument_version_exists", 409);
    if (message.includes("assessment_cbt_protocols") && (message.includes("duplicate key") || message.includes('"code":"23505"'))) throw fail("protocol_conflict", 409);
    if (message.includes("assessment_cbt_progress") && (message.includes("duplicate key") || message.includes('"code":"23505"'))) throw fail("progress_conflict", 409);
    if (message.includes("assessment_cbt_protocol_shares") && (message.includes("duplicate key") || message.includes('"code":"23505"'))) throw fail("share_conflict", 409);
    if (message.includes("at_least_one_active_administrator_required")) throw fail("last_administrator_required", 409);
    if (message.includes("retention_policy_out_of_range")) throw fail("retention_policy_out_of_range", 400);
    if (message.includes("instrument_not_found")) throw fail("instrument_not_found", 404);
    throw fail("storage_request_failed", 503);
  }
  return text ? JSON.parse(text) : null;
}

async function countRows(path: string): Promise<number> {
  const headers = serviceHeaders();
  headers.set("Prefer", "count=exact");
  headers.set("Range", "0-0");
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { method: "GET", headers, cache: "no-store" });
  } catch {
    throw fail("storage_unavailable", 503);
  }
  if (!response.ok) throw fail("storage_request_failed", 503);
  const total = response.headers.get("content-range")?.split("/")[1];
  return total && total !== "*" ? Number(total) || 0 : 0;
}

function rows<T>(value: unknown): T[] {
  return Array.isArray(value) ? value as T[] : [];
}

async function recordAccess(
  actor: Pick<AdminUser, "id" | "role"> | null,
  action: string,
  outcome: "allowed" | "denied",
  targetType: string | null = null,
  targetId: string | null = null,
) {
  await database("assessment_access_events", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      actor_user_id: actor?.id || null,
      actor_role: actor?.role || null,
      action,
      target_type: targetType,
      target_id: targetId,
      outcome,
    }),
  });
}

async function authenticate(request: Request): Promise<AdminUser> {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.match(/^Bearer\s+([A-Za-z0-9._~-]{20,8192})$/i)?.[1];
  if (!token) throw fail("authentication_required", 401);

  let authResponse: Response;
  try {
    authResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    throw fail("authentication_unavailable", 503);
  }
  if (!authResponse.ok) throw fail("authentication_required", 401);
  const authUser = await authResponse.json().catch(() => null) as { id?: string; email?: string } | null;
  if (!authUser?.id || !authUser.email) throw fail("authentication_required", 401);

  const params = new URLSearchParams({
    select: "email,role",
    email: `eq.${authUser.email.toLowerCase().trim()}`,
    is_active: "eq.true",
    limit: "1",
  });
  const matches = rows<{ email: string; role: Role }>(await database(`assessment_admins?${params}`));
  const staff = matches[0];
  if (!staff || !ROLE_VALUES.has(staff.role)) {
    const actor = { id: authUser.id, role: null as unknown as Role };
    try {
      await recordAccess(actor, "auth.role_check", "denied", "staff", null);
    } catch {
      // Access remains denied even when the audit table is unavailable.
    }
    throw fail("staff_access_not_granted", 403);
  }
  return { id: authUser.id, email: staff.email, role: staff.role };
}

async function requireRoles(user: AdminUser, allowed: Role[], action: string, targetType: string | null = null, targetId: string | null = null) {
  if (!allowed.includes(user.role)) {
    await recordAccess(user, action, "denied", targetType, targetId);
    throw fail("role_not_permitted", 403);
  }
  await recordAccess(user, action, "allowed", targetType, targetId);
}

function validDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : value;
}

function mapInstrument(row: InstrumentRow) {
  return {
    id: row.id,
    assessmentCode: row.assessment_code,
    instrumentVersion: row.instrument_version,
    scoringVersion: row.scoring_version,
    title: row.title,
    group: row.audience_group,
    instrumentKind: row.instrument_kind,
    ageBands: row.age_bands,
    ageDescription: row.age_description,
    ageFitEvidence: row.age_fit_evidence,
    respondentDescription: row.respondent_description,
    administrationMethod: row.administration_method,
    estimatedDuration: row.estimated_duration,
    translationStatus: row.translation_status,
    translationEvidence: row.translation_evidence,
    versionEvidence: row.version_evidence,
    validationReference: row.validation_reference,
    validationEvidence: row.validation_evidence,
    rightsStatus: row.rights_status,
    rightsReference: row.rights_reference,
    rightsEvidence: row.rights_evidence,
    rightsConfirmed: row.rights_confirmed,
    rightsConfirmedAt: row.rights_confirmed_at,
    scoringGuideReference: row.scoring_guide_reference,
    publicLimitations: row.public_limitations,
    publicAttribution: row.public_attribution,
    questions: row.questions,
    scoringConfig: row.scoring_config,
    sourceUrl: row.source_url,
    disabledReason: row.disabled_reason,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

function validateInstrument(payload: Record<string, unknown>) {
  const code = typeof payload.assessmentCode === "string" ? payload.assessmentCode.trim() : "";
  const instrumentVersion = typeof payload.instrumentVersion === "string" ? payload.instrumentVersion.trim() : "";
  const scoringVersion = typeof payload.scoringVersion === "string" ? payload.scoringVersion.trim() : "";
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const group = payload.group;
  const kind = payload.instrumentKind;
  const translationStatus = payload.translationStatus;
  const rightsStatus = payload.rightsStatus;
  if (!/^[a-z0-9][a-z0-9_-]{1,63}$/.test(code)) throw fail("invalid_instrument_code");
  const validScoringVersion = kind === "educational_activity"
    ? scoringVersion === "not-applicable"
    : /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(scoringVersion);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(instrumentVersion) || !validScoringVersion) throw fail("invalid_version");
  if (title.length < 1 || title.length > 180) throw fail("invalid_title");
  if (group !== "children" && group !== "parents" && group !== "adults") throw fail("invalid_group");
  if (kind !== "standardized" && kind !== "educational_activity") throw fail("invalid_instrument_kind");
  if (!new Set(["validated_fa", "working_unvalidated", "original_only", "unknown", "unavailable", "not_applicable"]).has(String(translationStatus))) throw fail("invalid_translation_status");
  if (!new Set(["unknown", "permission_required", "permission_confirmed", "permission_not_required", "not_applicable"]).has(String(rightsStatus))) throw fail("invalid_rights_status");

  const ageBands = payload.ageBands;
  if (!Array.isArray(ageBands) || ageBands.some((item) => typeof item !== "string" || !AGE_BANDS.has(item))) throw fail("invalid_age_bands");
  if (new Set(ageBands).size !== ageBands.length) throw fail("invalid_age_bands");
  if (kind === "standardized" && ageBands.length === 0) throw fail("invalid_age_bands");
  if (kind === "educational_activity" && (ageBands.length > 0 || translationStatus !== "not_applicable")) throw fail("invalid_educational_activity");

  const questions = payload.questions;
  const rawScoring = payload.scoringConfig;
  let cleanQuestions: Question[] = [];
  let cleanScoring: Record<string, unknown> = {};
  if (kind === "standardized") {
    if (!Array.isArray(questions) || questions.length === 0 || questions.length > 100) throw fail("invalid_questions");
    const questionIds = new Set<string>();
    cleanQuestions = questions.map((raw) => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw fail("invalid_questions");
      const item = raw as Record<string, unknown>;
      const id = typeof item.id === "string" ? item.id.trim() : "";
      const prompt = typeof item.prompt === "string" ? item.prompt.trim() : "";
      if (!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id) || questionIds.has(id) || prompt.length < 1 || prompt.length > 1000) throw fail("invalid_questions");
      questionIds.add(id);
      if (!Array.isArray(item.options) || item.options.length < 2 || item.options.length > 10) throw fail("invalid_questions");
      const options = item.options.map((rawOption) => {
        if (!rawOption || typeof rawOption !== "object" || Array.isArray(rawOption)) throw fail("invalid_questions");
        const option = rawOption as Record<string, unknown>;
        const label = typeof option.label === "string" ? option.label.trim() : "";
        if (!Number.isInteger(option.value) || label.length < 1 || label.length > 200) throw fail("invalid_questions");
        return { value: option.value as number, label };
      });
      if (new Set(options.map((option) => option.value)).size !== options.length) throw fail("invalid_questions");
      return { id, prompt, options };
    });

    if (!rawScoring || typeof rawScoring !== "object" || Array.isArray(rawScoring)) throw fail("invalid_scoring_config");
    const config = rawScoring as Record<string, unknown>;
    const minimum = config.minimum;
    const maximum = config.maximum;
    const questionList = config.questionIds;
    const reverseIds = config.reverseQuestionIds ?? [];
    if (config.kind !== "sum" || !Number.isInteger(minimum) || !Number.isInteger(maximum) || (maximum as number) <= (minimum as number)) throw fail("invalid_scoring_config");
    if (!Array.isArray(questionList) || questionList.length !== cleanQuestions.length || questionList.some((id) => typeof id !== "string" || !questionIds.has(id)) || new Set(questionList).size !== cleanQuestions.length) throw fail("invalid_scoring_config");
    if (!Array.isArray(reverseIds) || reverseIds.some((id) => typeof id !== "string" || !questionIds.has(id))) throw fail("invalid_scoring_config");
    cleanScoring = { kind: "sum", questionIds: questionList, minimum, maximum, reverseQuestionIds: reverseIds };
    if (config.bands !== undefined) cleanScoring.bands = config.bands;
    if (config.subscales !== undefined) cleanScoring.subscales = config.subscales;
    if (!validateScoringConfig(cleanQuestions, cleanScoring)) throw fail("invalid_scoring_config");
  } else if (!Array.isArray(questions) || questions.length !== 0 || !rawScoring || typeof rawScoring !== "object" || Array.isArray(rawScoring) || Object.keys(rawScoring).length !== 0) {
    throw fail("invalid_educational_activity");
  }

  const text = (key: string, maximum: number, required = false) => {
    const value = payload[key];
    if (value === null || value === undefined || value === "") {
      if (required) throw fail("invalid_instrument_metadata");
      return null;
    }
    if (typeof value !== "string" || value.trim().length > maximum || required && !value.trim()) throw fail("invalid_instrument_metadata");
    return value.trim() || null;
  };
  const sourceUrl = text("sourceUrl", 500);
  if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) throw fail("invalid_reference");
  const validationReference = text("validationReference", 500);
  const rightsReference = text("rightsReference", 500);
  const rightsEvidence = text("rightsEvidence", 4000);
  const rightsConfirmed = rightsStatus === "permission_confirmed" || rightsStatus === "permission_not_required";
  if (rightsConfirmed && (!rightsReference || !rightsEvidence || kind === "standardized" && !validationReference)) throw fail("approval_references_required");
  const translationEvidence = text("translationEvidence", 4000);
  if (["validated_fa", "working_unvalidated"].includes(String(translationStatus)) && !translationEvidence) throw fail("translation_evidence_required");
  if (translationStatus === "working_unvalidated" && !rightsConfirmed) throw fail("working_translation_rights_required");
  const versionEvidence = text("versionEvidence", 4000);
  const validationEvidence = text("validationEvidence", 4000);
  const ageFitEvidence = text("ageFitEvidence", 4000);
  const scoringGuideReference = text("scoringGuideReference", 2000);
  const publicAttribution = text("publicAttribution", 1000);
  const disabledReason = text("disabledReason", 500);
  const ageDescription = text("ageDescription", 500, true) as string;
  const respondentDescription = text("respondentDescription", 500, true) as string;
  const administrationMethod = text("administrationMethod", 2000, true) as string;
  const estimatedDuration = text("estimatedDuration", 300, true) as string;
  const publicLimitations = text("publicLimitations", 2000, true) as string;

  const expectedAdult = group === "adults";
  for (const age of ageBands as string[]) {
    const isAdultAge = ["18_24", "25_44", "45_64", "65_plus"].includes(age);
    if (isAdultAge !== expectedAdult) throw fail("age_group_mismatch");
    if (kind === "standardized" && group === "children" && age === "under_7") throw fail("age_group_mismatch");
  }

  return {
    assessment_code: code,
    instrument_version: instrumentVersion,
    scoring_version: scoringVersion,
    title,
    audience_group: group,
    instrument_kind: kind,
    age_bands: ageBands,
    translation_status: translationStatus,
    translation_evidence: translationEvidence,
    version_evidence: versionEvidence,
    validation_evidence: validationEvidence,
    age_fit_evidence: ageFitEvidence,
    rights_status: rightsStatus,
    rights_evidence: rightsEvidence,
    scoring_guide_reference: scoringGuideReference,
    age_description: ageDescription,
    respondent_description: respondentDescription,
    administration_method: administrationMethod,
    estimated_duration: estimatedDuration,
    public_limitations: publicLimitations,
    public_attribution: publicAttribution,
    questions: cleanQuestions,
    scoring_config: cleanScoring,
    source_url: sourceUrl,
    validation_reference: validationReference,
    rights_reference: rightsReference,
    rights_confirmed: rightsConfirmed,
    rights_confirmed_at: rightsConfirmed ? new Date().toISOString() : null,
    disabled_reason: disabledReason,
    is_active: false,
  };
}

function cbtMeta() {
  return { shortTermGoals: CBT_SHORT_GOALS, longTermGoals: CBT_LONG_GOALS };
}

function formatCbtDateLabel(value: string): string {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium", timeZone: "Asia/Tehran" }).format(date);
  } catch {
    return value;
  }
}

function cbtHomeworkForAge(ageBand: unknown): string[] {
  if (ageBand === "under_7") return [
    "تمرین کوتاه روزانه با کمک والد: نام‌گذاری یک احساس با تصویر یا کارت هیجان",
    "تمرین تنفس یا آرام‌سازی کوتاه همراه والد و در قالب بازی",
    "یک فعالیت کوچک و لذت‌بخش روزانه با همراهی مراقب",
  ];
  if (ageBand === "7_11") return [
    "برگهٔ کوتاه ثبت موقعیت، احساس و فکر با زبان ساده",
    "یک تمرین کوچک رفتاری با هماهنگی والد و مدرسه",
    "تمرین آرام‌سازی یا تنفس روزانه به مدت کوتاه",
  ];
  if (ageBand === "12_17") return [
    "ثبت کوتاه فکر، هیجان و رفتار در یک موقعیت روزانه",
    "یک تمرین رفتاری کوچک با انتخاب و توافق نوجوان",
    "تمرین مهارت ارتباطی در یک موقعیت کم‌ریسک",
  ];
  return [
    "ثبت فکر خودکار و بررسی شواهد در یک موقعیت روزانه",
    "برنامه‌ریزی یک فعالیت کوچک و معنادار در هفته",
    "تمرین مهارت انتخاب‌شده در یک موقعیت واقعی",
  ];
}

function cbtParentTrainingForAge(ageBand: unknown): string[] {
  if (["under_7", "7_11", "12_17"].includes(String(ageBand))) return [
    "توضیح سادهٔ هدف تمرین‌ها و چرخهٔ فکر–احساس–رفتار به والد یا سرپرست",
    "هماهنگی برای همراهی در تمرین خانه بدون انجام‌دادن تمرین به‌جای کودک",
    "پایش آرام پیشرفت و پرهیز از برچسب‌زدن یا فشار",
    "زمان کوتاه بازخورد والدین در آغاز یا پایان جلسه",
  ];
  return [
    "در صورت تمایل مراجع، یک جلسهٔ کوتاه روان‌آموزی برای همراه یا خانواده",
  ];
}

function readCbtText(value: unknown, maxChars: number): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (trimmed.length > maxChars) throw fail("invalid_cbt_input");
  return trimmed;
}

function readCbtGoalList(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  const rawItems = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/\r?\n/)
      : null;
  if (!rawItems) throw fail("invalid_cbt_input");
  const items = rawItems.map((item) => {
    if (typeof item !== "string") throw fail("invalid_cbt_input");
    return item.trim();
  }).filter(Boolean);
  if (items.length > 10 || items.some((item) => item.length > 300)) throw fail("invalid_cbt_input");
  return items;
}

function readCbtGoalCodes(value: unknown, options: CbtGoalOption[]): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw fail("invalid_cbt_input");
  const allowed = new Set(options.map((item) => item.code));
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !allowed.has(item)) throw fail("invalid_cbt_input");
    if (!result.includes(item)) result.push(item);
  }
  return result;
}

function resolveCbtGoals(codes: string[], custom: string[], options: CbtGoalOption[]): string[] {
  const byCode = new Map(options.map((item) => [item.code, item.label]));
  return [...codes.map((code) => byCode.get(code) || "").filter(Boolean), ...custom];
}

function validateCbtContent(raw: unknown): { content: Record<string, unknown>; reviewDate: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw fail("invalid_protocol_content");
  const source = raw as Record<string, unknown>;
  const text = (key: string, maxChars: number, minChars = 1) => {
    const value = source[key];
    if (typeof value !== "string") throw fail("invalid_protocol_content");
    const trimmed = value.trim();
    if (trimmed.length < minChars || trimmed.length > maxChars) throw fail("invalid_protocol_content");
    return trimmed;
  };
  const list = (key: string, maxItems: number, maxChars: number) => {
    const value = source[key];
    if (!Array.isArray(value) || value.length < 1 || value.length > maxItems) throw fail("invalid_protocol_content");
    const items = value.map((item) => (typeof item === "string" ? item.trim() : ""));
    if (items.some((item) => item.length < 1 || item.length > maxChars)) throw fail("invalid_protocol_content");
    return items;
  };
  const reviewDate = validDate(source.reviewDate);
  if (!reviewDate) throw fail("invalid_review_date");
  if (reviewDate < new Date().toISOString().slice(0, 10)) throw fail("invalid_review_date");
  return {
    reviewDate,
    content: {
      title: CBT_TITLE,
      assessmentSummary: text("assessmentSummary", 4000),
      clinicalNotes: text("clinicalNotes", 6000, 10),
      shortTermGoals: list("shortTermGoals", 20, 300),
      longTermGoals: list("longTermGoals", 20, 300),
      techniques: list("techniques", 30, 400),
      homework: list("homework", 20, 400),
      parentTraining: list("parentTraining", 20, 400),
      progressIndicators: list("progressIndicators", 20, 400),
      reviewTiming: text("reviewTiming", 1000),
      reviewDate,
      disclaimer: CBT_DISCLAIMER,
    },
  };
}

async function loadCbtSession(sessionId: string): Promise<{ session: Record<string, unknown>; instrumentTitle: string } | null> {
  const params = new URLSearchParams({
    select: "id,report_id,assessment_code,instrument_version,scoring_version,audience_group,age_band,status,score,created_at,updated_at,expires_at",
    id: `eq.${sessionId}`,
    expires_at: `gt.${new Date().toISOString()}`,
    limit: "1",
  });
  const sessions = rows<Record<string, unknown>>(await database(`assessment_sessions?${params}`));
  const session = sessions[0];
  if (!session) return null;
  const instrumentParams = new URLSearchParams({
    select: "title",
    assessment_code: `eq.${session.assessment_code}`,
    instrument_version: `eq.${session.instrument_version}`,
    scoring_version: `eq.${session.scoring_version}`,
    limit: "1",
  });
  const instrument = rows<{ title: string }>(await database(`assessment_instruments?${instrumentParams}`))[0];
  return { session, instrumentTitle: instrument?.title || String(session.assessment_code) };
}

async function loadCbtProtocol(sessionId: string): Promise<CbtProtocolRow | null> {
  const params = new URLSearchParams({ select: "*", assessment_session_id: `eq.${sessionId}`, limit: "1" });
  return rows<CbtProtocolRow>(await database(`assessment_cbt_protocols?${params}`))[0] || null;
}

function mapCbtProtocol(row: CbtProtocolRow) {
  return {
    id: row.id,
    sessionId: row.assessment_session_id,
    status: row.status,
    content: row.content,
    reviewDate: row.review_due_date,
    sourceScoringVersion: row.source_scoring_version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    approvedAt: row.approved_at,
    rejectedAt: row.rejected_at,
    rejectionReason: row.rejection_reason,
  };
}

function createCbtShareToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashCbtShareToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function mapCbtShare(row: CbtShareRow) {
  return {
    id: row.id,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    status: row.revoked_at ? "revoked" : new Date(row.expires_at).getTime() <= Date.now() ? "expired" : "active",
  };
}

async function loadCbtShares(protocolId: string) {
  const params = new URLSearchParams({
    select: "id,protocol_id,expires_at,revoked_at,created_at",
    protocol_id: `eq.${protocolId}`,
    order: "created_at.desc",
    limit: "50",
  });
  return rows<CbtShareRow>(await database(`assessment_cbt_protocol_shares?${params}`));
}

function mapCbtProgress(row: CbtProgressRow) {
  return {
    id: row.id,
    goalKey: row.goal_key,
    goalLabel: row.goal_label,
    recordedOn: row.recorded_on,
    score: row.score,
    homeworkStatus: row.homework_status,
    note: row.note,
    createdAt: row.created_at,
  };
}

function mapCbtTemplate(row: CbtTemplateRow) {
  return {
    id: row.id,
    kind: row.kind,
    targetGroup: row.target_group,
    title: row.title,
    body: row.body,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function cbtTargetGroup(kind: "homework" | "parent_training", ageBand: unknown): string {
  const isMinor = ["under_7", "7_11", "12_17"].includes(String(ageBand));
  if (kind === "parent_training") return isMinor ? "parent" : "adult";
  if (ageBand === "under_7" || ageBand === "7_11") return "child";
  if (ageBand === "12_17") return "adolescent";
  return "adult";
}

function readCbtList(value: unknown, maxItems: number, maxChars: number): string[] {
  if (value === undefined || value === null) return [];
  const rawItems = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/\r?\n/)
      : null;
  if (!rawItems) throw fail("invalid_cbt_input");
  const items = rawItems.map((item) => {
    if (typeof item !== "string") throw fail("invalid_cbt_input");
    return item.trim();
  }).filter(Boolean);
  if (items.length > maxItems || items.some((item) => item.length > maxChars)) throw fail("invalid_cbt_input");
  return items;
}

function cbtGoalsFromProtocol(protocol: CbtProtocolRow) {
  const content = protocol.content && typeof protocol.content === "object" && !Array.isArray(protocol.content)
    ? protocol.content as Record<string, unknown>
    : {};
  const extract = (key: string) => (Array.isArray(content[key]) ? content[key] as unknown[] : [])
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
  return [
    ...extract("shortTermGoals").map((label, index) => ({ goalKey: `short:${index}`, goalLabel: label, kind: "short" })),
    ...extract("longTermGoals").map((label, index) => ({ goalKey: `long:${index}`, goalLabel: label, kind: "long" })),
  ];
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

async function authUserEmail(userId: string): Promise<string | null> {
  if (!UUID_PATTERN.test(userId)) return null;
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      headers: serviceHeaders(),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json().catch(() => null) as { email?: unknown } | null;
    return typeof data?.email === "string" ? data.email.toLowerCase().trim() : null;
  } catch {
    return null;
  }
}

async function instrumentTitleMapForSessions(sessions: Array<Record<string, unknown>>) {
  const codes = Array.from(new Set(
    sessions
      .map((session) => typeof session.assessment_code === "string" ? session.assessment_code : "")
      .filter((code) => /^[a-z0-9][a-z0-9_-]{1,63}$/.test(code)),
  ));
  const titleMap = new Map<string, string>();
  if (!codes.length) return titleMap;
  const params = new URLSearchParams({
    select: "assessment_code,instrument_version,scoring_version,title",
    assessment_code: `in.(${codes.join(",")})`,
    limit: "200",
  });
  const instruments = rows<Record<string, unknown>>(await database(`assessment_instruments?${params}`));
  instruments.forEach((item) => {
    titleMap.set(
      `${item.assessment_code}|${item.instrument_version}|${item.scoring_version}`,
      typeof item.title === "string" ? item.title : String(item.assessment_code),
    );
  });
  return titleMap;
}

async function loadCbtReviewReminders() {
  const now = new Date();
  const nowIso = now.toISOString();
  const today = nowIso.slice(0, 10);
  const soon = new Date(now.getTime() + REVIEW_WINDOW_DAYS * 86400000).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    select: "id,assessment_session_id,review_due_date,approved_by,approved_at",
    status: "eq.approved",
    review_due_date: `lte.${soon}`,
    order: "review_due_date.asc,updated_at.desc",
    limit: "50",
  });
  const protocols = rows<Record<string, unknown>>(await database(`assessment_cbt_protocols?${params}`));
  if (!protocols.length) return [];
  const sessionIds = protocols
    .map((protocol) => typeof protocol.assessment_session_id === "string" ? protocol.assessment_session_id : "")
    .filter((id) => UUID_PATTERN.test(id));
  if (!sessionIds.length) return [];
  const sessionParams = new URLSearchParams({
    select: "id,report_id,assessment_code,instrument_version,scoring_version,expires_at,status",
    id: `in.(${sessionIds.join(",")})`,
    expires_at: `gt.${nowIso}`,
    limit: "100",
  });
  const sessions = rows<Record<string, unknown>>(await database(`assessment_sessions?${sessionParams}`));
  const sessionMap = new Map<string, Record<string, unknown>>();
  sessions.forEach((session) => sessionMap.set(String(session.id), session));
  const titleMap = await instrumentTitleMapForSessions(sessions);
  const emailCache = new Map<string, string | null>();
  const userIds = Array.from(new Set(
    protocols
      .map((protocol) => typeof protocol.approved_by === "string" ? protocol.approved_by : "")
      .filter((id) => UUID_PATTERN.test(id)),
  ));
  await Promise.all(userIds.map(async (id) => {
    emailCache.set(id, await authUserEmail(id));
  }));
  const items: Array<Record<string, unknown>> = [];
  for (const protocol of protocols) {
    const session = sessionMap.get(String(protocol.assessment_session_id));
    if (!session) continue;
    const reviewDate = String(protocol.review_due_date || "");
    const daysUntil = Math.round((Date.parse(`${reviewDate}T00:00:00.000Z`) - Date.parse(`${today}T00:00:00.000Z`)) / 86400000);
    items.push({
      protocolId: protocol.id,
      sessionId: session.id,
      reportId: session.report_id || null,
      instrumentTitle: titleMap.get(`${session.assessment_code}|${session.instrument_version}|${session.scoring_version}`) || session.assessment_code,
      reviewDate,
      daysUntil: Number.isFinite(daysUntil) ? daysUntil : 0,
      status: daysUntil < 0 ? "overdue" : "due_soon",
      approvedAt: protocol.approved_at,
      responsibleEmail: typeof protocol.approved_by === "string" ? emailCache.get(protocol.approved_by) || null : null,
    });
  }
  return items;
}

async function handleAction(payload: Record<string, unknown>, user: AdminUser): Promise<Record<string, unknown>> {
  const action = typeof payload.action === "string" ? payload.action : "";

  if (action === "whoami") {
    await requireRoles(user, ["intake", "clinician", "administrator"], "auth.whoami", "staff");
    return { user: { id: user.id, email: user.email, role: user.role } };
  }

  if (action === "dashboard") {
    await requireRoles(user, ["intake", "clinician", "administrator"], "dashboard.view", "dashboard");
    if (user.role === "intake") {
      const [newBookings, allBookings] = await Promise.all([
        countRows("assessment_booking_requests?select=id&status=eq.new&expires_at=gt." + encodeURIComponent(new Date().toISOString())),
        countRows("assessment_booking_requests?select=id&expires_at=gt." + encodeURIComponent(new Date().toISOString())),
      ]);
      return { metrics: [{ label: "درخواست‌های تازه", value: newBookings }, { label: "درخواست‌های فعال", value: allBookings }] };
    }
    if (user.role === "clinician") {
      const [allCases, completed, reviews] = await Promise.all([
        countRows("assessment_sessions?select=id&expires_at=gt." + encodeURIComponent(new Date().toISOString())),
        countRows("assessment_sessions?select=id&status=eq.completed&expires_at=gt." + encodeURIComponent(new Date().toISOString())),
        loadCbtReviewReminders(),
      ]);
      return {
        metrics: [{ label: "ارزیابی‌های قابل مشاهده", value: allCases }, { label: "تکمیل‌شده", value: completed }],
        reviews,
        reminderEmailActive: emailDeliveryActive(),
      };
    }
    const [newBookings, activeInstruments, staffCount] = await Promise.all([
      countRows("assessment_booking_requests?select=id&status=eq.new&expires_at=gt." + encodeURIComponent(new Date().toISOString())),
      countRows("assessment_instruments?select=id&is_active=eq.true"),
      countRows("assessment_admins?select=email&is_active=eq.true"),
    ]);
    return { metrics: [{ label: "درخواست‌های تازه", value: newBookings }, { label: "ابزارهای فعال", value: activeInstruments }, { label: "کارکنان فعال", value: staffCount }] };
  }

  if (action === "assessments.search") {
    const filters = payload.filters && typeof payload.filters === "object" && !Array.isArray(payload.filters)
      ? payload.filters as Record<string, unknown> : {};
    const rawId = typeof filters.id === "string" ? filters.id.trim() : "";
    const idIsUuid = UUID_PATTERN.test(rawId);
    const idIsReport = REPORT_ID_PATTERN.test(rawId.toLowerCase());
    if (rawId && !idIsUuid && !idIsReport) throw fail("invalid_assessment_id");
    const code = typeof filters.instrumentCode === "string" ? filters.instrumentCode.trim() : "";
    if (code && !/^[a-z0-9][a-z0-9_-]{1,63}$/.test(code)) throw fail("invalid_instrument_code");
    const from = validDate(filters.fromDate);
    const to = validDate(filters.toDate);
    if (filters.fromDate && !from || filters.toDate && !to) throw fail("invalid_date");
    if (from && to && from > to) throw fail("invalid_date_range");
    await requireRoles(user, ["clinician", "administrator"], "assessment.search", "assessment", rawId || null);
    if (!rawId && !code && !from && !to) throw fail("assessment_filter_required");

    const params = new URLSearchParams({
      select: "id,report_id,assessment_code,instrument_version,scoring_version,audience_group,age_band,status,current_step,created_at,updated_at,expires_at",
      order: "created_at.desc",
      limit: "50",
    });
    if (idIsUuid) params.set("id", `eq.${rawId}`);
    else if (idIsReport) params.set("report_id", `eq.${rawId.toLowerCase()}`);
    if (code) params.set("assessment_code", `eq.${code}`);
    const fromTimestamp = from ? `${from}T00:00:00.000Z` : "";
    const toTimestamp = to ? new Date(Date.parse(`${to}T00:00:00.000Z`) + 86400000).toISOString() : "";
    if (fromTimestamp && toTimestamp) params.set("and", `(created_at.gte.${fromTimestamp},created_at.lt.${toTimestamp})`);
    else if (fromTimestamp) params.set("created_at", `gte.${fromTimestamp}`);
    else if (toTimestamp) params.set("created_at", `lt.${toTimestamp}`);
    params.set("expires_at", `gt.${new Date().toISOString()}`);
    const data = rows<Record<string, unknown>>(await database(`assessment_sessions?${params}`));
    return { assessments: data };
  }

  if (action === "assessments.get") {
    const rawId = typeof payload.id === "string" ? payload.id.trim() : "";
    const idIsUuid = UUID_PATTERN.test(rawId);
    const idIsReport = REPORT_ID_PATTERN.test(rawId.toLowerCase());
    if (!idIsUuid && !idIsReport) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician", "administrator"], "assessment.view", "assessment", rawId);
    const params = new URLSearchParams({
      select: "id,report_id,assessment_code,instrument_version,scoring_version,consent_version,audience_group,age_band,respondent_role,is_minor,guardian_relationship,guardian_consent,guardian_consented_at,participant_assent,consented_at,email_consent,email_consented_at,report_emailed_at,current_step,revision,answers,score,status,created_at,updated_at,expires_at",
      expires_at: `gt.${new Date().toISOString()}`,
      limit: "1",
    });
    if (idIsUuid) params.set("id", `eq.${rawId}`);
    else params.set("report_id", `eq.${rawId.toLowerCase()}`);
    const sessions = rows<Record<string, unknown>>(await database(`assessment_sessions?${params}`));
    const session = sessions[0];
    if (!session) throw fail("assessment_not_found", 404);
    const instrumentParams = new URLSearchParams({
      select: "title,questions",
      assessment_code: `eq.${session.assessment_code}`,
      instrument_version: `eq.${session.instrument_version}`,
      scoring_version: `eq.${session.scoring_version}`,
      limit: "1",
    });
    const instrument = rows<{ title: string; questions: Question[] }>(await database(`assessment_instruments?${instrumentParams}`))[0];
    const answers = session.answers && typeof session.answers === "object" ? session.answers as Record<string, unknown> : {};
    const visibleAnswers = (instrument?.questions || []).map((question) => {
      const value = answers[question.id];
      const option = question.options?.find((item) => item.value === value);
      return { questionId: question.id, prompt: question.prompt, answer: option?.label || "پاسخی ثبت نشده است" };
    });
    return {
      assessment: {
        id: session.id,
        reportId: session.report_id,
        instrumentTitle: instrument?.title || session.assessment_code,
        assessmentCode: session.assessment_code,
        instrumentVersion: session.instrument_version,
        scoringVersion: session.scoring_version,
        consentVersion: session.consent_version,
        group: session.audience_group,
        ageBand: session.age_band,
        respondentRole: session.respondent_role,
        isMinor: session.is_minor,
        guardianRelationship: session.guardian_relationship,
        guardianConsent: session.guardian_consent,
        guardianConsentedAt: session.guardian_consented_at,
        participantAssent: session.participant_assent,
        consentedAt: session.consented_at,
        emailConsent: session.email_consent,
        emailConsentedAt: session.email_consented_at,
        reportEmailedAt: session.report_emailed_at,
        currentStep: session.current_step,
        score: session.score,
        status: session.status,
        createdAt: session.created_at,
        updatedAt: session.updated_at,
        expiresAt: session.expires_at,
        answers: visibleAnswers,
      },
    };
  }

  if (action === "assessments.delete") {
    const id = typeof payload.id === "string" ? payload.id.trim() : "";
    if (!UUID_PATTERN.test(id)) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician", "administrator"], "assessment.delete", "assessment", id);
    const params = new URLSearchParams({ id: `eq.${id}`, select: "id" });
    const deleted = rows<{ id: string }>(await database(`assessment_sessions?${params}`, {
      method: "DELETE",
      headers: { Prefer: "return=representation" },
    }));
    return { deleted: deleted.length > 0 };
  }

  if (action === "notes.list") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician"], "case_notes.view", "assessment", sessionId);
    const active = rows<{ id: string }>(await database(`assessment_sessions?${new URLSearchParams({ select: "id", id: `eq.${sessionId}`, expires_at: `gt.${new Date().toISOString()}`, limit: "1" })}`));
    if (!active.length) throw fail("assessment_not_found", 404);
    const params = new URLSearchParams({
      select: "id,assessment_session_id,note_text,created_by,created_at",
      assessment_session_id: `eq.${sessionId}`,
      order: "created_at.desc",
      limit: "100",
    });
    const notes = rows<Record<string, unknown>>(await database(`assessment_case_notes?${params}`));
    return { notes };
  }

  if (action === "notes.add") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    const note = typeof payload.note === "string" ? payload.note.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    if (note.length < 1 || note.length > 6000) throw fail("invalid_note");
    await requireRoles(user, ["clinician"], "case_notes.add", "assessment", sessionId);
    const active = rows<{ id: string }>(await database(`assessment_sessions?${new URLSearchParams({ select: "id", id: `eq.${sessionId}`, expires_at: `gt.${new Date().toISOString()}`, limit: "1" })}`));
    if (!active.length) throw fail("assessment_not_found", 404);
    const created = rows<Record<string, unknown>>(await database("assessment_case_notes?select=id,assessment_session_id,note_text,created_by,created_at", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ assessment_session_id: sessionId, note_text: note, created_by: user.id }),
    }));
    return { note: created[0] };
  }

  if (action === "bookings.list") {
    await requireRoles(user, ["intake", "administrator"], "booking.search", "booking");
    const params = new URLSearchParams({
      select: "id,name,audience_group,channel,contact_detail,status,consent_version,consented_at,created_at,updated_at,expires_at",
      expires_at: `gt.${new Date().toISOString()}`,
      order: "created_at.desc",
      limit: "100",
    });
    return { bookings: rows<Record<string, unknown>>(await database(`assessment_booking_requests?${params}`)) };
  }

  if (action === "bookings.update") {
    const id = typeof payload.id === "string" ? payload.id.trim() : "";
    const status = payload.status;
    if (!UUID_PATTERN.test(id)) throw fail("invalid_booking_id");
    if (status !== "new" && status !== "contacted" && status !== "booked" && status !== "closed") throw fail("invalid_booking_status");
    await requireRoles(user, ["intake", "administrator"], "booking.update", "booking", id);
    const params = new URLSearchParams({ id: `eq.${id}`, expires_at: `gt.${new Date().toISOString()}`, select: "id,status,updated_at" });
    const updated = rows<Record<string, unknown>>(await database(`assessment_booking_requests?${params}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status, updated_at: new Date().toISOString(), updated_by: user.id }),
    }));
    if (!updated.length) throw fail("booking_not_found", 404);
    return { booking: updated[0] };
  }

  if (action === "bookings.delete") {
    const id = typeof payload.id === "string" ? payload.id.trim() : "";
    if (!UUID_PATTERN.test(id)) throw fail("invalid_booking_id");
    await requireRoles(user, ["intake", "administrator"], "booking.delete", "booking", id);
    const params = new URLSearchParams({ id: `eq.${id}`, select: "id" });
    const deleted = rows<{ id: string }>(await database(`assessment_booking_requests?${params}`, {
      method: "DELETE",
      headers: { Prefer: "return=representation" },
    }));
    return { deleted: deleted.length > 0 };
  }

  if (action === "instruments.options") {
    await requireRoles(user, ["clinician", "administrator"], "instrument.options", "instrument");
    const params = new URLSearchParams({ select: "assessment_code,title,instrument_version,is_active", order: "assessment_code.asc,created_at.desc", limit: "200" });
    return { instruments: rows<Record<string, unknown>>(await database(`assessment_instruments?${params}`)) };
  }

  if (action === "instruments.list") {
    await requireRoles(user, ["administrator"], "instrument.list", "instrument");
    const params = new URLSearchParams({ select: "*", order: "assessment_code.asc,created_at.desc", limit: "200" });
    return { instruments: rows<InstrumentRow>(await database(`assessment_instruments?${params}`)).map(mapInstrument) };
  }

  if (action === "instruments.create") {
    await requireRoles(user, ["administrator"], "instrument.create", "instrument");
    const instrument = validateInstrument(payload);
    const created = rows<InstrumentRow>(await database("assessment_instruments?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ ...instrument, created_by: user.id }),
    }));
    return { instrument: created[0] ? mapInstrument(created[0]) : null };
  }

  if (action === "instruments.set-active") {
    const id = typeof payload.id === "string" ? payload.id.trim() : "";
    if (!UUID_PATTERN.test(id) || typeof payload.active !== "boolean") throw fail("invalid_instrument_action");
    await requireRoles(user, ["administrator"], "instrument.set_active", "instrument", id);
    await database("rpc/assessment_set_instrument_active", {
      method: "POST",
      body: JSON.stringify({ p_instrument_id: id, p_active: payload.active, p_actor_id: user.id }),
    });
    return { updated: true };
  }

  if (action === "retention.get") {
    await requireRoles(user, ["administrator"], "retention.view", "retention_policy");
    const params = new URLSearchParams({ select: "assessment_retention_days,booking_retention_days,audit_retention_days,updated_at", singleton: "eq.true", limit: "1" });
    const policy = rows<Record<string, unknown>>(await database(`assessment_retention_policy?${params}`))[0];
    if (!policy) throw fail("retention_policy_missing", 503);
    return { policy };
  }

  if (action === "retention.set") {
    const assessmentDays = Number(payload.assessmentDays);
    const bookingDays = Number(payload.bookingDays);
    const auditDays = Number(payload.auditDays);
    if (!Number.isInteger(assessmentDays) || !Number.isInteger(bookingDays) || !Number.isInteger(auditDays)) throw fail("invalid_retention_policy");
    await requireRoles(user, ["administrator"], "retention.update", "retention_policy");
    await database("rpc/assessment_set_retention_policy", {
      method: "POST",
      body: JSON.stringify({ p_assessment_days: assessmentDays, p_booking_days: bookingDays, p_audit_days: auditDays, p_actor_id: user.id }),
    });
    return { updated: true };
  }

  if (action === "audit.list") {
    await requireRoles(user, ["administrator"], "audit.list", "audit_log");
    const params = new URLSearchParams({ select: "id,actor_user_id,actor_role,action,target_type,target_id,outcome,created_at", order: "created_at.desc", limit: "200" });
    return { events: rows<Record<string, unknown>>(await database(`assessment_access_events?${params}`)) };
  }

  if (action === "staff.list") {
    await requireRoles(user, ["administrator"], "staff.list", "staff");
    const params = new URLSearchParams({ select: "email,role,is_active,created_by,created_at,updated_at", order: "email.asc", limit: "200" });
    return { staff: rows<Record<string, unknown>>(await database(`assessment_admins?${params}`)) };
  }

  if (action === "staff.set") {
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const role = payload.role;
    const isActive = payload.isActive;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !ROLE_VALUES.has(role as Role) || typeof isActive !== "boolean") throw fail("invalid_staff_entry");
    await requireRoles(user, ["administrator"], "staff.update", "staff");
    await database("rpc/assessment_set_admin_role", {
      method: "POST",
      body: JSON.stringify({ p_email: email, p_role: role, p_is_active: isActive, p_actor_id: user.id }),
    });
    return { updated: true };
  }

  if (action === "cbt.get") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician"], "cbt.view", "assessment", sessionId);
    const loaded = await loadCbtSession(sessionId);
    if (!loaded) throw fail("assessment_not_found", 404);
    const { session, instrumentTitle } = loaded;
    const protocol = await loadCbtProtocol(sessionId);
    const homeworkGroup = cbtTargetGroup("homework", session.age_band);
    const parentGroup = cbtTargetGroup("parent_training", session.age_band);
    const allTemplates = rows<CbtTemplateRow>(await database(
      "assessment_cbt_templates?select=*&is_active=eq.true&order=kind.asc,target_group.asc,title.asc&limit=200",
    ));
    const templates = allTemplates
      .filter((template) =>
        (template.kind === "homework" && template.target_group === homeworkGroup) ||
        (template.kind === "parent_training" && template.target_group === parentGroup)
      )
      .map((template) => ({
        id: template.id,
        kind: template.kind,
        targetGroup: template.target_group,
        title: template.title,
        body: template.body,
      }));
    const shares = protocol ? await loadCbtShares(protocol.id) : [];
    return {
      session: {
        id: session.id,
        reportId: session.report_id,
        assessmentCode: session.assessment_code,
        instrumentTitle,
        instrumentVersion: session.instrument_version,
        scoringVersion: session.scoring_version,
        group: session.audience_group,
        ageBand: session.age_band,
        status: session.status,
        score: session.score,
        completedAt: session.status === "completed" ? session.updated_at : null,
        expiresAt: session.expires_at,
      },
      protocol: protocol ? mapCbtProtocol(protocol) : null,
      shares: shares.map(mapCbtShare),
      meta: cbtMeta(),
      defaults: {
        homework: cbtHomeworkForAge(session.age_band),
        parentTraining: cbtParentTrainingForAge(session.age_band),
      },
      templateGroups: { homework: homeworkGroup, parentTraining: parentGroup },
      templates,
    };
  }

  if (action === "cbt.generate") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician"], "cbt.generate", "assessment", sessionId);
    const loaded = await loadCbtSession(sessionId);
    if (!loaded) throw fail("assessment_not_found", 404);
    const { session, instrumentTitle } = loaded;

    const clinicalNotes = readCbtText(payload.clinicalNotes, 6000);
    const homeworkInput = readCbtList(payload.homework, 20, 400);
    const parentTrainingInput = readCbtList(payload.parentTraining, 20, 400);
    const shortCodes = readCbtGoalCodes(payload.shortTermGoalCodes, CBT_SHORT_GOALS);
    const longCodes = readCbtGoalCodes(payload.longTermGoalCodes, CBT_LONG_GOALS);
    const shortCustom = readCbtGoalList(payload.customShortTermGoals);
    const longCustom = readCbtGoalList(payload.customLongTermGoals);
    const reviewDateRaw = typeof payload.reviewDate === "string" ? payload.reviewDate.trim() : "";
    const reviewDate = validDate(reviewDateRaw);
    const today = new Date().toISOString().slice(0, 10);

    const scoreCandidate = session.score && typeof session.score === "object" && !Array.isArray(session.score)
      ? session.score as Record<string, unknown>
      : null;
    const total = scoreCandidate && typeof scoreCandidate.total === "number" && Number.isFinite(scoreCandidate.total)
      ? scoreCandidate.total
      : null;
    const maximum = scoreCandidate && typeof scoreCandidate.maximum === "number" && Number.isFinite(scoreCandidate.maximum)
      ? scoreCandidate.maximum
      : null;
    const scoringVersion = typeof session.scoring_version === "string" ? session.scoring_version.trim() : "";
    const instrumentVersion = typeof session.instrument_version === "string" ? session.instrument_version.trim() : "";
    const versionMatches = !scoreCandidate || typeof scoreCandidate.scoringVersion !== "string" || scoreCandidate.scoringVersion === scoringVersion;
    const shortGoals = Array.from(new Set(resolveCbtGoals(shortCodes, shortCustom, CBT_SHORT_GOALS)));
    const longGoals = Array.from(new Set(resolveCbtGoals(longCodes, longCustom, CBT_LONG_GOALS)));

    const missing: string[] = [];
    if (session.status !== "completed") missing.push("ارزیابی هنوز تکمیل نشده است.");
    if (!scoreCandidate || total === null || maximum === null || !scoringVersion || !instrumentVersion || !versionMatches) {
      missing.push("نتیجهٔ نسخه‌بندی‌شدهٔ ارزیابی در دسترس نیست.");
    }
    if (clinicalNotes.length < 10) missing.push("اطلاعات بالینی تکمیلی (حداقل ۱۰ نویسه) وارد نشده است.");
    if (shortGoals.length === 0) missing.push("دست‌کم یک هدف کوتاه‌مدت انتخاب یا وارد کنید.");
    if (longGoals.length === 0) missing.push("دست‌کم یک هدف بلندمدت انتخاب یا وارد کنید.");
    if (!reviewDate || reviewDate < today) missing.push("زمان بازبینی معتبر و مربوط به امروز یا آینده وارد کنید.");
    if (missing.length > 0) throw fail("insufficient_data", 422, { missing });

    const existing = await loadCbtProtocol(sessionId);
    if (existing?.status === "approved") throw fail("protocol_approved_locked", 409);

    const groupLabels: Record<string, string> = { children: "کودک یا نوجوان", parents: "والد یا سرپرست", adults: "بزرگسال" };
    const ageLabels: Record<string, string> = {
      under_7: "کمتر از ۷ سال", "7_11": "۷ تا ۱۱ سال", "12_17": "۱۲ تا ۱۷ سال",
      "18_24": "۱۸ تا ۲۴ سال", "25_44": "۲۵ تا ۴۴ سال", "45_64": "۴۵ تا ۶۴ سال", "65_plus": "۶۵ سال و بیشتر",
    };
    const assessmentSummary = [
      `ابزار: ${instrumentTitle} (${String(session.assessment_code)})`,
      `نسخهٔ پرسش‌نامه: ${instrumentVersion} · نسخهٔ نمره‌گذاری: ${scoringVersion}`,
      `گروه: ${groupLabels[String(session.audience_group)] || String(session.audience_group)} · بازهٔ سنی: ${ageLabels[String(session.age_band)] || String(session.age_band)}`,
      `نتیجهٔ خام ثبت‌شده: ${total} از ${maximum}`,
      session.report_id ? `شناسهٔ ارزیابی: ${String(session.report_id)}` : "",
      `زمان تکمیل: ${formatCbtDateLabel(String(session.updated_at || ""))}`,
      "این خلاصه بازتاب نتیجهٔ ثبت‌شده و نسخهٔ ابزار است و تشخیص محسوب نمی‌شود.",
    ].filter(Boolean).join("\n");
    const techniques: string[] = [];
    const addTechnique = (value: string) => {
      if (value && !techniques.includes(value)) techniques.push(value);
    };
    [...shortCodes, ...longCodes].forEach((code) => addTechnique(CBT_TECHNIQUES_BY_GOAL[code] || ""));
    CBT_CORE_TECHNIQUES.forEach(addTechnique);
    const reviewTiming = `بازبینی پیشرفت، مرور تمرین‌های خانه و بازنگری برنامه در تاریخ ${formatCbtDateLabel(reviewDate || "")}.`;
    const content = {
      title: CBT_TITLE,
      assessmentSummary,
      clinicalNotes,
      shortTermGoals: shortGoals,
      longTermGoals: longGoals,
      techniques,
      homework: homeworkInput.length ? homeworkInput : cbtHomeworkForAge(session.age_band),
      parentTraining: parentTrainingInput.length ? parentTrainingInput : cbtParentTrainingForAge(session.age_band),
      progressIndicators: [...CBT_PROGRESS_INDICATORS],
      reviewTiming,
      reviewDate,
      disclaimer: CBT_DISCLAIMER,
    };
    const nowIso = new Date().toISOString();
    const fields = {
      status: "draft",
      content,
      source_scoring_version: scoringVersion,
      source_score: scoreCandidate,
      goal_codes: { shortTerm: shortCodes, longTerm: longCodes },
      clinical_input: { clinicalNotes },
      review_due_date: reviewDate,
      updated_by: user.id,
      updated_at: nowIso,
      approved_by: null,
      approved_at: null,
      rejected_by: null,
      rejected_at: null,
      rejection_reason: null,
    };
    let saved: CbtProtocolRow | undefined;
    if (existing) {
      const updated = rows<CbtProtocolRow>(await database(`assessment_cbt_protocols?id=eq.${existing.id}&select=*`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(fields),
      }));
      saved = updated[0];
    } else {
      const created = rows<CbtProtocolRow>(await database("assessment_cbt_protocols?select=*", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ assessment_session_id: sessionId, ...fields, created_by: user.id, created_at: nowIso }),
      }));
      saved = created[0];
    }
    if (!saved) throw fail("storage_request_failed", 503);
    return { protocol: mapCbtProtocol(saved) };
  }

  if (action === "cbt.update") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician"], "cbt.update", "assessment", sessionId);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    if (protocol.status === "approved") throw fail("protocol_approved_locked", 409);
    const { content, reviewDate } = validateCbtContent(payload.content);
    const nowIso = new Date().toISOString();
    const updated = rows<CbtProtocolRow>(await database(`assessment_cbt_protocols?id=eq.${protocol.id}&select=*`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        content,
        review_due_date: reviewDate,
        status: "draft",
        approved_by: null,
        approved_at: null,
        rejected_by: null,
        rejected_at: null,
        rejection_reason: null,
        updated_by: user.id,
        updated_at: nowIso,
      }),
    }));
    if (!updated[0]) throw fail("storage_request_failed", 503);
    return { protocol: mapCbtProtocol(updated[0]) };
  }

  if (action === "cbt.approve") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician"], "cbt.approve", "assessment", sessionId);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    if (protocol.status === "approved") return { protocol: mapCbtProtocol(protocol) };
    const nowIso = new Date().toISOString();
    const updated = rows<CbtProtocolRow>(await database(`assessment_cbt_protocols?id=eq.${protocol.id}&select=*`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        status: "approved",
        approved_by: user.id,
        approved_at: nowIso,
        rejected_by: null,
        rejected_at: null,
        rejection_reason: null,
        updated_by: user.id,
        updated_at: nowIso,
      }),
    }));
    if (!updated[0]) throw fail("storage_request_failed", 503);
    return { protocol: mapCbtProtocol(updated[0]) };
  }

  if (action === "cbt.reject") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    const reason = typeof payload.reason === "string" ? payload.reason.trim() : "";
    if (reason.length > 1000) throw fail("invalid_cbt_input");
    await requireRoles(user, ["clinician"], "cbt.reject", "assessment", sessionId);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    if (protocol.status === "approved") throw fail("protocol_approved_locked", 409);
    const nowIso = new Date().toISOString();
    const updated = rows<CbtProtocolRow>(await database(`assessment_cbt_protocols?id=eq.${protocol.id}&select=*`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        status: "rejected",
        approved_by: null,
        approved_at: null,
        rejected_by: user.id,
        rejected_at: nowIso,
        rejection_reason: reason || null,
        updated_by: user.id,
        updated_at: nowIso,
      }),
    }));
    if (!updated[0]) throw fail("storage_request_failed", 503);
    return { protocol: mapCbtProtocol(updated[0]) };
  }

  if (action === "cbt.share.create") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    const days = Number(payload.expiresInDays);
    if (!Number.isInteger(days) || days < 1 || days > 30) throw fail("invalid_share_expiry");
    await requireRoles(user, ["clinician"], "cbt.share.create", "assessment", sessionId);
    const loaded = await loadCbtSession(sessionId);
    if (!loaded) throw fail("assessment_not_found", 404);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    if (protocol.status !== "approved") throw fail("protocol_not_approved", 409);
    const now = new Date();
    const sessionExpiry = new Date(String(loaded.session.expires_at));
    const requested = new Date(now.getTime() + days * 86400000);
    const expiresAt = new Date(Math.min(requested.getTime(), sessionExpiry.getTime()));
    if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime()) throw fail("assessment_not_found", 404);
    const token = createCbtShareToken();
    const tokenHash = await hashCbtShareToken(token);
    const created = rows<CbtShareRow>(await database(
      "assessment_cbt_protocol_shares?select=id,protocol_id,expires_at,revoked_at,created_at",
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          protocol_id: protocol.id,
          token_hash: tokenHash,
          expires_at: expiresAt.toISOString(),
          created_by: user.id,
        }),
      },
    ));
    if (!created[0]) throw fail("storage_request_failed", 503);
    return { share: mapCbtShare(created[0]), token };
  }

  if (action === "cbt.share.revoke") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    const shareId = typeof payload.shareId === "string" ? payload.shareId.trim() : "";
    if (!UUID_PATTERN.test(sessionId) || !UUID_PATTERN.test(shareId)) throw fail("invalid_share");
    await requireRoles(user, ["clinician"], "cbt.share.revoke", "assessment", sessionId);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    const updated = rows<CbtShareRow>(await database(
      `assessment_cbt_protocol_shares?id=eq.${shareId}&protocol_id=eq.${protocol.id}&revoked_at=is.null&select=id,protocol_id,expires_at,revoked_at,created_at`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ revoked_at: new Date().toISOString() }),
      },
    ));
    if (updated[0]) return { share: mapCbtShare(updated[0]) };
    const existing = rows<CbtShareRow>(await database(
      `assessment_cbt_protocol_shares?id=eq.${shareId}&protocol_id=eq.${protocol.id}&select=id,protocol_id,expires_at,revoked_at,created_at&limit=1`,
    ))[0];
    if (!existing) throw fail("share_not_found", 404);
    return { share: mapCbtShare(existing) };
  }

  if (action === "cbt.progress.cases") {
    await requireRoles(user, ["clinician"], "cbt.progress.cases", "assessment");
    const nowIso = new Date().toISOString();
    const params = new URLSearchParams({
      select: "id,assessment_session_id,review_due_date,approved_at",
      status: "eq.approved",
      order: "updated_at.desc",
      limit: "100",
    });
    const protocols = rows<CbtProtocolRow>(await database(`assessment_cbt_protocols?${params}`));
    if (!protocols.length) return { cases: [] };
    const sessionIds = protocols.map((protocol) => protocol.assessment_session_id).filter((id) => UUID_PATTERN.test(id));
    if (!sessionIds.length) return { cases: [] };
    const sessions = rows<Record<string, unknown>>(await database(
      `assessment_sessions?${new URLSearchParams({
        select: "id,report_id,assessment_code,instrument_version,scoring_version,audience_group,age_band,status,expires_at",
        id: `in.(${sessionIds.join(",")})`,
        expires_at: `gt.${nowIso}`,
        limit: "100",
      })}`,
    ));
    const sessionMap = new Map<string, Record<string, unknown>>();
    sessions.forEach((session) => sessionMap.set(String(session.id), session));
    const titleMap = await instrumentTitleMapForSessions(sessions);
    const cases: Array<Record<string, unknown>> = [];
    for (const protocol of protocols) {
      const session = sessionMap.get(protocol.assessment_session_id);
      if (!session || session.status !== "completed") continue;
      cases.push({
        protocolId: protocol.id,
        sessionId: session.id,
        reportId: session.report_id || null,
        instrumentTitle: titleMap.get(`${session.assessment_code}|${session.instrument_version}|${session.scoring_version}`) || session.assessment_code,
        assessmentCode: session.assessment_code,
        group: session.audience_group,
        ageBand: session.age_band,
        reviewDate: protocol.review_due_date,
        approvedAt: protocol.approved_at,
      });
    }
    return { cases };
  }

  if (action === "cbt.progress.list") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    await requireRoles(user, ["clinician"], "cbt.progress.view", "assessment", sessionId);
    const loaded = await loadCbtSession(sessionId);
    if (!loaded) throw fail("assessment_not_found", 404);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    if (protocol.status !== "approved") throw fail("protocol_not_approved", 409);
    const goals = cbtGoalsFromProtocol(protocol);
    const entryParams = new URLSearchParams({
      select: "id,protocol_id,goal_key,goal_label,recorded_on,score,homework_status,note,created_by,created_at",
      protocol_id: `eq.${protocol.id}`,
      order: "recorded_on.asc,created_at.asc",
      limit: "500",
    });
    const entries = rows<CbtProgressRow>(await database(`assessment_cbt_progress?${entryParams}`)).map(mapCbtProgress);
    return {
      case: {
        protocolId: protocol.id,
        sessionId: loaded.session.id,
        reportId: loaded.session.report_id || null,
        instrumentTitle: loaded.instrumentTitle,
        assessmentCode: loaded.session.assessment_code,
        group: loaded.session.audience_group,
        ageBand: loaded.session.age_band,
        reviewDate: protocol.review_due_date,
        approvedAt: protocol.approved_at,
      },
      goals,
      entries,
    };
  }

  if (action === "cbt.progress.add") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    if (!UUID_PATTERN.test(sessionId)) throw fail("invalid_assessment_id");
    const goalKey = typeof payload.goalKey === "string" ? payload.goalKey.trim() : "";
    const recordedOn = validDate(payload.recordedOn);
    const score = Number(payload.score);
    const homeworkStatus = typeof payload.homeworkStatus === "string" ? payload.homeworkStatus : "";
    const note = typeof payload.note === "string" ? payload.note.trim() : "";
    if (!recordedOn || recordedOn > new Date().toISOString().slice(0, 10)) throw fail("invalid_progress_entry");
    if (!Number.isInteger(score) || score < 0 || score > 10) throw fail("invalid_progress_entry");
    if (!PROGRESS_HOMEWORK_STATUSES.has(homeworkStatus)) throw fail("invalid_progress_entry");
    if (note.length > 1000) throw fail("invalid_progress_entry");
    await requireRoles(user, ["clinician"], "cbt.progress.add", "assessment", sessionId);
    const loaded = await loadCbtSession(sessionId);
    if (!loaded) throw fail("assessment_not_found", 404);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    if (protocol.status !== "approved") throw fail("protocol_not_approved", 409);
    const goal = cbtGoalsFromProtocol(protocol).find((item) => item.goalKey === goalKey);
    if (!goal) throw fail("invalid_progress_goal");
    const created = rows<CbtProgressRow>(await database("assessment_cbt_progress?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        protocol_id: protocol.id,
        goal_key: goal.goalKey,
        goal_label: goal.goalLabel,
        recorded_on: recordedOn,
        score,
        homework_status: homeworkStatus,
        note: note || null,
        created_by: user.id,
      }),
    }));
    if (!created[0]) throw fail("storage_request_failed", 503);
    return { entry: mapCbtProgress(created[0]) };
  }

  if (action === "cbt.progress.delete") {
    const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
    const entryId = typeof payload.entryId === "string" ? payload.entryId.trim() : "";
    if (!UUID_PATTERN.test(sessionId) || !UUID_PATTERN.test(entryId)) throw fail("invalid_progress_entry");
    await requireRoles(user, ["clinician"], "cbt.progress.delete", "assessment", sessionId);
    const protocol = await loadCbtProtocol(sessionId);
    if (!protocol) throw fail("protocol_not_found", 404);
    const deleted = rows<{ id: string }>(await database(
      `assessment_cbt_progress?id=eq.${entryId}&protocol_id=eq.${protocol.id}&select=id`,
      { method: "DELETE", headers: { Prefer: "return=representation" } },
    ));
    return { deleted: deleted.length > 0 };
  }

  if (action === "templates.list") {
    await requireRoles(user, ["clinician", "administrator"], "template.list", "cbt_template");
    const params = new URLSearchParams({
      select: "id,kind,target_group,title,body,is_active,created_by,updated_by,created_at,updated_at",
      order: "kind.asc,target_group.asc,title.asc",
      limit: "300",
    });
    return { templates: rows<CbtTemplateRow>(await database(`assessment_cbt_templates?${params}`)).map(mapCbtTemplate) };
  }

  if (action === "templates.save") {
    const id = typeof payload.id === "string" ? payload.id.trim() : "";
    if (id && !UUID_PATTERN.test(id)) throw fail("invalid_template");
    const kind = typeof payload.kind === "string" ? payload.kind.trim() : "";
    const targetGroup = typeof payload.targetGroup === "string" ? payload.targetGroup.trim() : "";
    const title = typeof payload.title === "string" ? payload.title.trim() : "";
    const bodyLines = readCbtList(payload.body, 20, 400);
    if (!TEMPLATE_KINDS.has(kind) || !TEMPLATE_GROUPS.has(targetGroup) || title.length < 1 || title.length > 200 || bodyLines.length < 1) {
      throw fail("invalid_template");
    }
    const body = bodyLines.join("\n");
    if (body.length > 4000) throw fail("invalid_template");
    await requireRoles(user, ["clinician", "administrator"], id ? "template.update" : "template.create", "cbt_template", id || null);
    const nowIso = new Date().toISOString();
    if (id) {
      const updated = rows<CbtTemplateRow>(await database(`assessment_cbt_templates?id=eq.${id}&select=*`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          kind,
          target_group: targetGroup,
          title,
          body,
          updated_by: user.id,
          updated_at: nowIso,
        }),
      }));
      if (!updated[0]) throw fail("template_not_found", 404);
      return { template: mapCbtTemplate(updated[0]) };
    }
    const created = rows<CbtTemplateRow>(await database("assessment_cbt_templates?select=*", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        kind,
        target_group: targetGroup,
        title,
        body,
        is_active: true,
        created_by: user.id,
        updated_by: user.id,
        created_at: nowIso,
        updated_at: nowIso,
      }),
    }));
    if (!created[0]) throw fail("storage_request_failed", 503);
    return { template: mapCbtTemplate(created[0]) };
  }

  if (action === "templates.set-active") {
    const id = typeof payload.id === "string" ? payload.id.trim() : "";
    if (!UUID_PATTERN.test(id) || typeof payload.active !== "boolean") throw fail("invalid_template");
    await requireRoles(user, ["clinician", "administrator"], "template.set_active", "cbt_template", id);
    const updated = rows<CbtTemplateRow>(await database(`assessment_cbt_templates?id=eq.${id}&select=*`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        is_active: payload.active,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      }),
    }));
    if (!updated[0]) throw fail("template_not_found", 404);
    return { template: mapCbtTemplate(updated[0]) };
  }

  if (action === "cbt.reminder.send") {
    const protocolId = typeof payload.protocolId === "string" ? payload.protocolId.trim() : "";
    if (!UUID_PATTERN.test(protocolId)) throw fail("invalid_protocol_id");
    await requireRoles(user, ["clinician"], "cbt.reminder.send", "cbt_protocol", protocolId);
    if (!emailDeliveryActive()) throw fail("email_delivery_not_active", 503);
    const protocols = rows<Record<string, unknown>>(await database(
      `assessment_cbt_protocols?select=id,assessment_session_id,status,approved_by,review_due_date&id=eq.${protocolId}&limit=1`,
    ));
    const protocol = protocols[0];
    if (!protocol) throw fail("protocol_not_found", 404);
    if (protocol.status !== "approved") throw fail("protocol_not_approved", 409);
    const sessions = rows<Record<string, unknown>>(await database(
      `assessment_sessions?select=id,report_id,status,expires_at&id=eq.${String(protocol.assessment_session_id)}&limit=1`,
    ));
    const session = sessions[0];
    if (
      !session || session.status !== "completed" ||
      new Date(String(session.expires_at)).getTime() <= Date.now()
    ) throw fail("assessment_not_found", 404);
    const approvedBy = typeof protocol.approved_by === "string" ? protocol.approved_by : "";
    const recipient = await authUserEmail(approvedBy);
    if (!recipient) throw fail("reminder_recipient_unavailable", 409);
    const reviewLabel = formatCbtDateLabel(String(protocol.review_due_date || ""));
    await sendEmail(
      recipient,
      "یادآوری بازبینی پروتکل CBT",
      [
        "سلام،",
        "موعد بازبینی یک پروتکل تأییدشدهٔ CBT نزدیک یا سررسید شده است.",
        `تاریخ بازبینی: ${reviewLabel}`,
        session.report_id ? `شناسهٔ ارزیابی: ${String(session.report_id)}` : `شناسهٔ داخلی پرونده: ${String(session.id)}`,
        `برای مشاهده و بازبینی پرونده وارد پنل کارکنان شوید: ${STAFF_APP_URL}`,
        "این پیام فقط یادآور است و محتوای بالینی ندارد.",
      ].join("\n"),
    );
    return { sent: true, sentAt: new Date().toISOString() };
  }

  throw fail("unknown_action", 404);
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin") || "";
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return new Response("Not allowed", { status: 403 });
  const headers = responseHeaders(origin);
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return json(origin, { error: "method_not_allowed" }, 405);
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) return json(origin, { error: "json_required" }, 415);
  if (Number(request.headers.get("content-length") || 0) > BODY_LIMIT) return json(origin, { error: "request_too_large" }, 413);

  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).length > BODY_LIMIT) return json(origin, { error: "request_too_large" }, 413);
    const payload = JSON.parse(body) as Record<string, unknown>;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw fail("invalid_request");
    const user = await authenticate(request);
    return json(origin, await handleAction(payload, user));
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error ? Number((error as { status: number }).status) : 400;
    const message = error instanceof Error ? error.message : "request_failed";
    const details = typeof error === "object" && error !== null && "details" in error
      ? (error as { details?: unknown }).details
      : undefined;
    return json(origin, { error: message, ...(details ? { details } : {}) }, status);
  }
});
