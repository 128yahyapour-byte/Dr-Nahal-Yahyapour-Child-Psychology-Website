import { isInstrumentApprovalReady, isScoringReady, scoreAssessment, validateScoringConfig, type ScoringInstrument } from "./assessment-scoring.ts";

function assertEquals(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

function assertThrows(action: () => unknown, expectedMessage: string) {
  try {
    action();
  } catch (error) {
    if (error instanceof Error && error.message === expectedMessage) return;
    throw error;
  }
  throw new Error(`Expected ${expectedMessage} to be thrown`);
}

const instrument: ScoringInstrument = {
  id: "sample-tool",
  title: "نمونهٔ ساختگی برای آزمون فنی",
  group: "adults",
  available: false,
  ageBands: ["18_24"],
  instrumentVersion: "fixture-v1",
  scoringVersion: "fixture-score-v1",
  questions: [
    { id: "q1", prompt: "پرسش ساختگی یک", options: [{ value: 0, label: "۰" }, { value: 1, label: "۱" }, { value: 2, label: "۲" }] },
    { id: "q2", prompt: "پرسش ساختگی دو", options: [{ value: 0, label: "۰" }, { value: 1, label: "۱" }, { value: 2, label: "۲" }] },
    { id: "q3", prompt: "پرسش ساختگی سه", options: [{ value: 0, label: "۰" }, { value: 1, label: "۱" }, { value: 2, label: "۲" }] },
    { id: "q4", prompt: "پرسش ساختگی چهار", options: [{ value: 0, label: "۰" }, { value: 1, label: "۱" }, { value: 2, label: "۲" }] },
  ],
  scoringConfig: {
    kind: "sum",
    questionIds: ["q1", "q2", "q3", "q4"],
    minimum: 0,
    maximum: 2,
    reverseQuestionIds: ["q2"],
    bands: [
      { minimum: 0, maximum: 6, label: "بازهٔ ساختگی پایین", description: "توصیف ساختگی برای آزمون نرم‌افزار؛ تفسیر بالینی نیست." },
      { minimum: 7, maximum: 8, label: "بازهٔ ساختگی بالا", description: "توصیف ساختگی برای آزمون نرم‌افزار؛ تفسیر بالینی نیست." },
    ],
    subscales: [
      { id: "domain-a", label: "حوزهٔ ساختگی الف", questionIds: ["q1", "q2"], reverseQuestionIds: ["q2"], bands: [{ minimum: 0, maximum: 4, label: "بازهٔ ساختگی", description: "فقط دادهٔ آزمون فنی." }] },
      { id: "domain-b", label: "حوزهٔ ساختگی ب", questionIds: ["q3", "q4"] },
    ],
  },
};

Deno.test("scoreAssessment computes reverse-coded totals, configured subscales, and sourced bands", () => {
  assertEquals(isScoringReady(instrument), true, "fixture is scoring-ready");
  const score = scoreAssessment(instrument, { q1: 1, q2: 0, q3: 2, q4: 2 });
  assertEquals(score.total, 7, "reverse-coded total");
  assertEquals(score.minimum, 0, "total minimum");
  assertEquals(score.maximum, 8, "total maximum");
  assertEquals(score.interpretation?.label, "بازهٔ ساختگی بالا", "total band");
  assertEquals(score.subscales.map((item) => item.total), [3, 4], "subscale totals");
  assertEquals(score.subscales[0].interpretation?.label, "بازهٔ ساختگی", "subscale band");
  assertEquals(score.subscales[1].interpretation, undefined, "no unconfigured interpretation");
});

Deno.test("scoreAssessment rejects missing, unexpected, and out-of-range responses", () => {
  assertThrows(() => scoreAssessment(instrument, { q1: 1, q2: 0, q3: 2 }), "incomplete_or_invalid_answers");
  assertThrows(() => scoreAssessment(instrument, { q1: 1, q2: 0, q3: 2, q4: 2, extra: 0 }), "incomplete_or_invalid_answers");
  assertThrows(() => scoreAssessment(instrument, { q1: 1, q2: 0, q3: 2, q4: 3 }), "incomplete_or_invalid_answers");
});

Deno.test("validateScoringConfig rejects overlapping bands and unknown subscale items", () => {
  const overlapping = {
    ...instrument.scoringConfig,
    bands: [
      { minimum: 0, maximum: 5, label: "الف", description: "آزمون" },
      { minimum: 5, maximum: 8, label: "ب", description: "آزمون" },
    ],
  };
  assertEquals(validateScoringConfig(instrument.questions, overlapping), false, "overlapping bands are rejected");

  const unknownSubscale = {
    ...instrument.scoringConfig,
    subscales: [{ id: "unknown", label: "حوزه", questionIds: ["not-a-question"] }],
  };
  assertEquals(validateScoringConfig(instrument.questions, unknownSubscale), false, "unknown item references are rejected");
});

Deno.test("scoreAssessment never invents interpretation bands", () => {
  const withoutBands: ScoringInstrument = {
    ...instrument,
    scoringConfig: { ...instrument.scoringConfig, bands: undefined, subscales: undefined },
  };
  const score = scoreAssessment(withoutBands, { q1: 1, q2: 0, q3: 2, q4: 2 });
  assertEquals(score.interpretation, undefined, "no configured total interpretation");
  assertEquals(score.subscales, [], "no configured subscale scores");
});



const approvalEvidence = {
  instrumentKind: "standardized",
  translationStatus: "validated_fa",
  rightsStatus: "permission_confirmed",
  rightsConfirmed: true,
  versionEvidence: "مرجع دقیق ویرایش ابزار",
  validationReference: "مقالهٔ اعتبارسنجی",
  validationEvidence: "جمعیت، نمونه و نتیجهٔ اعتبارسنجی مستند است.",
  translationEvidence: "تطبیق متن فارسی با نسخهٔ مرجع ثبت شده است.",
  rightsReference: "مجوز صاحب حق",
  rightsEvidence: "مجوز اجرای آنلاین همین نسخه ثبت شده است.",
  scoringGuideReference: "راهنمای نمره‌گذاری نسخهٔ ثبت‌شده",
  ageDescription: "بزرگسالان",
  ageFitEvidence: "شواهد تناسب سنی برای همین بازه ثبت شده است.",
  respondentDescription: "خودگزارش فرد بزرگسال",
  administrationMethod: "فرم خودگزارش مطابق راهنما",
  estimatedDuration: "حدود ۵ دقیقه",
  publicLimitations: "غربالگری است و تشخیص نیست.",
};

Deno.test("instrument activation requires complete evidence and keeps educational activities out of scoring", () => {
  assertEquals(isInstrumentApprovalReady(instrument, approvalEvidence), true, "complete standardized record may be reviewed");
  assertEquals(isInstrumentApprovalReady(instrument, { ...approvalEvidence, versionEvidence: " " }), false, "exact version evidence is required");
  assertEquals(isInstrumentApprovalReady(instrument, { ...approvalEvidence, ageFitEvidence: "" }), false, "age-fit evidence is required");
  assertEquals(isInstrumentApprovalReady(instrument, { ...approvalEvidence, translationStatus: "working_unvalidated", rightsConfirmed: false, rightsStatus: "permission_required" }), false, "working translation requires confirmed rights");
  assertEquals(isInstrumentApprovalReady(instrument, { ...approvalEvidence, instrumentKind: "educational_activity" }), false, "educational activities cannot be activated as scored instruments");
  assertEquals(isScoringReady({ ...instrument, questions: [], scoringConfig: { ...instrument.scoringConfig, questionIds: [] } }), false, "an unscored activity is never scoring-ready");
});
