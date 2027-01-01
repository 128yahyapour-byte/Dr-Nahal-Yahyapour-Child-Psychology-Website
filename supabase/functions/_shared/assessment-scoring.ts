export type Question = {
  id: string;
  prompt: string;
  options: { value: number; label: string }[];
};

export type ScoreBand = {
  minimum: number;
  maximum: number;
  label: string;
  description: string;
};

export type SubscaleConfig = {
  id: string;
  label: string;
  questionIds: string[];
  reverseQuestionIds?: string[];
  bands?: ScoreBand[];
};

export type ScoringConfig = {
  kind: "sum";
  questionIds: string[];
  minimum: number;
  maximum: number;
  reverseQuestionIds: string[];
  bands?: ScoreBand[];
  subscales?: SubscaleConfig[];
};

export type ScoringInstrument = {
  id: string;
  title: string;
  group: "children" | "parents" | "adults";
  available: boolean;
  ageBands: string[];
  instrumentVersion: string;
  scoringVersion: string;
  questions: Question[];
  scoringConfig: ScoringConfig;
};

export type ScoreInterpretation = { label: string; description: string };

export type AssessmentScore = {
  total: number;
  minimum: number;
  maximum: number;
  scoringVersion: string;
  interpretation?: ScoreInterpretation;
  subscales: Array<{
    id: string;
    label: string;
    total: number;
    minimum: number;
    maximum: number;
    interpretation?: ScoreInterpretation;
  }>;
};

const AGE_BANDS = new Set(["under_7", "7_11", "12_17", "18_24", "25_44", "45_64", "65_plus"]);
const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

function validBands(value: unknown, minimum: number, maximum: number): value is ScoreBand[] {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  const ordered = [...value].sort((a, b) => a.minimum - b.minimum);
  let previousMaximum = minimum - 1;
  for (const band of ordered) {
    if (
      !band || typeof band !== "object" ||
      !Number.isInteger(band.minimum) || !Number.isInteger(band.maximum) ||
      band.minimum < minimum || band.maximum > maximum || band.minimum > band.maximum ||
      band.minimum <= previousMaximum ||
      typeof band.label !== "string" || !band.label.trim() || band.label.length > 120 ||
      typeof band.description !== "string" || !band.description.trim() || band.description.length > 500
    ) return false;
    previousMaximum = band.maximum;
  }
  return true;
}

export function validateScoringConfig(questions: Question[], rawConfig: unknown): rawConfig is ScoringConfig {
  if (!rawConfig || typeof rawConfig !== "object" || Array.isArray(rawConfig)) return false;
  const config = rawConfig as Record<string, unknown>;
  const ids = new Set(questions.map((question) => question.id));
  const questionIds = config.questionIds;
  const reverseIds = config.reverseQuestionIds;
  const minimum = config.minimum;
  const maximum = config.maximum;

  if (
    config.kind !== "sum" ||
    !Number.isInteger(minimum) || !Number.isInteger(maximum) || (maximum as number) <= (minimum as number) ||
    !Array.isArray(questionIds) || questionIds.length !== questions.length ||
    questionIds.some((id) => typeof id !== "string" || !ids.has(id)) ||
    new Set(questionIds).size !== questions.length ||
    !Array.isArray(reverseIds) || reverseIds.some((id) => typeof id !== "string" || !ids.has(id)) ||
    new Set(reverseIds).size !== reverseIds.length
  ) return false;

  const low = questions.length * (minimum as number);
  const high = questions.length * (maximum as number);
  if (!validBands(config.bands, low, high)) return false;

  const subscales = config.subscales;
  if (subscales !== undefined && (!Array.isArray(subscales) || subscales.length > 20)) return false;
  const subscaleIds = new Set<string>();
  for (const rawSubscale of (subscales || []) as unknown[]) {
    if (!rawSubscale || typeof rawSubscale !== "object" || Array.isArray(rawSubscale)) return false;
    const subscale = rawSubscale as Record<string, unknown>;
    const id = typeof subscale.id === "string" ? subscale.id : "";
    const label = typeof subscale.label === "string" ? subscale.label.trim() : "";
    const subscaleQuestionIds = subscale.questionIds;
    const subscaleReverseIds = subscale.reverseQuestionIds ?? [];
    if (
      !ID_PATTERN.test(id) || subscaleIds.has(id) || !label || label.length > 120 ||
      !Array.isArray(subscaleQuestionIds) || subscaleQuestionIds.length === 0 ||
      subscaleQuestionIds.some((questionId) => typeof questionId !== "string" || !ids.has(questionId)) ||
      new Set(subscaleQuestionIds).size !== subscaleQuestionIds.length ||
      !Array.isArray(subscaleReverseIds) ||
      subscaleReverseIds.some((questionId) => typeof questionId !== "string" || !subscaleQuestionIds.includes(questionId)) ||
      new Set(subscaleReverseIds).size !== subscaleReverseIds.length
    ) return false;
    const subscaleMinimum = subscaleQuestionIds.length * (minimum as number);
    const subscaleMaximum = subscaleQuestionIds.length * (maximum as number);
    if (!validBands(subscale.bands, subscaleMinimum, subscaleMaximum)) return false;
    subscaleIds.add(id);
  }

  return questions.every((question) =>
    question && ID_PATTERN.test(question.id) &&
    typeof question.prompt === "string" && Boolean(question.prompt.trim()) && question.prompt.length <= 1000 &&
    Array.isArray(question.options) && question.options.length >= 2 && question.options.length <= 10 &&
    question.options.every((option) =>
      option && Number.isInteger(option.value) && option.value >= (minimum as number) && option.value <= (maximum as number) &&
      typeof option.label === "string" && Boolean(option.label.trim()) && option.label.length <= 200
    ) && new Set(question.options.map((option) => option.value)).size === question.options.length
  );
}

export function isScoringReady(instrument: ScoringInstrument): boolean {
  if (
    !instrument ||
    !ID_PATTERN.test(instrument.id) ||
    typeof instrument.title !== "string" || !instrument.title.trim() ||
    !["children", "parents", "adults"].includes(instrument.group) ||
    !VERSION_PATTERN.test(instrument.instrumentVersion) || !VERSION_PATTERN.test(instrument.scoringVersion) ||
    !Array.isArray(instrument.ageBands) || instrument.ageBands.length === 0 ||
    instrument.ageBands.some((band) => !AGE_BANDS.has(band)) ||
    new Set(instrument.ageBands).size !== instrument.ageBands.length ||
    (instrument.group === "adults" && instrument.ageBands.some((band) => !["18_24", "25_44", "45_64", "65_plus"].includes(band))) ||
    (instrument.group === "children" && instrument.ageBands.some((band) => !["7_11", "12_17"].includes(band))) ||
    (instrument.group === "parents" && instrument.ageBands.some((band) => !["under_7", "7_11", "12_17"].includes(band))) ||
    !Array.isArray(instrument.questions) || instrument.questions.length === 0 || instrument.questions.length > 100
  ) return false;
  const questionIds = instrument.questions.map((question) => question?.id);
  if (questionIds.some((id) => typeof id !== "string") || new Set(questionIds).size !== questionIds.length) return false;
  return validateScoringConfig(instrument.questions, instrument.scoringConfig);
}

function matchingBand(value: number, bands: ScoreBand[] | undefined): ScoreInterpretation | undefined {
  const band = bands?.find((item) => value >= item.minimum && value <= item.maximum);
  return band ? { label: band.label, description: band.description } : undefined;
}

export function scoreAssessment(
  instrument: ScoringInstrument,
  answers: Record<string, unknown>,
): AssessmentScore {
  if (!isScoringReady(instrument)) throw new Error("scoring_version_unavailable");
  const config = instrument.scoringConfig;
  const expectedIds = config.questionIds;
  const answerIds = Object.keys(answers);
  if (
    answerIds.length !== expectedIds.length ||
    answerIds.some((id) => !expectedIds.includes(id)) ||
    expectedIds.some((id) => {
      const answer = answers[id];
      const question = instrument.questions.find((item) => item.id === id);
      return typeof answer !== "number" || !Number.isInteger(answer) ||
        answer < config.minimum || answer > config.maximum ||
        !question?.options.some((option) => option.value === answer);
    })
  ) throw new Error("incomplete_or_invalid_answers");

  const reverseIds = new Set(config.reverseQuestionIds);
  const adjustedValue = (id: string) => {
    const value = answers[id] as number;
    return reverseIds.has(id) ? config.minimum + config.maximum - value : value;
  };
  const total = expectedIds.reduce((sum, id) => sum + adjustedValue(id), 0);
  const subscales = (config.subscales || []).map((subscale) => {
    const subscaleReverseIds = new Set(subscale.reverseQuestionIds || []);
    const subscaleTotal = subscale.questionIds.reduce((sum, id) => {
      const value = answers[id] as number;
      return sum + (subscaleReverseIds.has(id) ? config.minimum + config.maximum - value : value);
    }, 0);
    const minimum = subscale.questionIds.length * config.minimum;
    const maximum = subscale.questionIds.length * config.maximum;
    return {
      id: subscale.id,
      label: subscale.label,
      total: subscaleTotal,
      minimum,
      maximum,
      interpretation: matchingBand(subscaleTotal, subscale.bands),
    };
  });
  const minimum = expectedIds.length * config.minimum;
  const maximum = expectedIds.length * config.maximum;
  return {
    total,
    minimum,
    maximum,
    scoringVersion: instrument.scoringVersion,
    interpretation: matchingBand(total, config.bands),
    subscales,
  };
}



export type InstrumentApprovalEvidence = {
  instrumentKind: unknown;
  translationStatus: unknown;
  rightsStatus: unknown;
  rightsConfirmed: unknown;
  versionEvidence: unknown;
  validationReference: unknown;
  validationEvidence: unknown;
  translationEvidence: unknown;
  rightsReference: unknown;
  rightsEvidence: unknown;
  scoringGuideReference: unknown;
  ageDescription: unknown;
  ageFitEvidence: unknown;
  respondentDescription: unknown;
  administrationMethod: unknown;
  estimatedDuration: unknown;
  publicLimitations: unknown;
};

const hasEvidence = (value: unknown) => typeof value === "string" && value.trim().length > 0;

export function isInstrumentApprovalReady(
  instrument: ScoringInstrument,
  evidence: InstrumentApprovalEvidence,
): boolean {
  if (
    evidence.instrumentKind !== "standardized" ||
    !["validated_fa", "working_unvalidated"].includes(String(evidence.translationStatus)) ||
    !["permission_confirmed", "permission_not_required"].includes(String(evidence.rightsStatus)) ||
    evidence.rightsConfirmed !== true ||
    !hasEvidence(evidence.versionEvidence) ||
    !hasEvidence(evidence.validationReference) ||
    !hasEvidence(evidence.validationEvidence) ||
    !hasEvidence(evidence.translationEvidence) ||
    !hasEvidence(evidence.rightsReference) ||
    !hasEvidence(evidence.rightsEvidence) ||
    !hasEvidence(evidence.scoringGuideReference) ||
    !hasEvidence(evidence.ageDescription) ||
    !hasEvidence(evidence.ageFitEvidence) ||
    !hasEvidence(evidence.respondentDescription) ||
    !hasEvidence(evidence.administrationMethod) ||
    !hasEvidence(evidence.estimatedDuration) ||
    !hasEvidence(evidence.publicLimitations)
  ) return false;
  return isScoringReady(instrument);
}
