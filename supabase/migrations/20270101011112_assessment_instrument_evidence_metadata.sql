alter table public.assessment_instruments
  add column if not exists instrument_kind text not null default 'standardized',
  add column if not exists translation_status text not null default 'unknown',
  add column if not exists translation_evidence text,
  add column if not exists version_evidence text,
  add column if not exists validation_evidence text,
  add column if not exists age_fit_evidence text,
  add column if not exists rights_status text not null default 'unknown',
  add column if not exists rights_evidence text,
  add column if not exists scoring_guide_reference text,
  add column if not exists age_description text not null default '',
  add column if not exists respondent_description text not null default '',
  add column if not exists administration_method text not null default '',
  add column if not exists estimated_duration text not null default '',
  add column if not exists public_limitations text not null default '',
  add column if not exists public_attribution text;

update public.assessment_instruments
set rights_status = 'unknown',
    rights_evidence = null,
    rights_confirmed = false,
    rights_confirmed_at = null,
    is_active = false;

alter table public.assessment_instruments
  drop constraint if exists assessment_instrument_age_bands,
  drop constraint if exists assessment_instrument_rights_check,
  drop constraint if exists assessment_instrument_active_check;

alter table public.assessment_instruments
  drop constraint if exists assessment_instrument_kind_check,
  drop constraint if exists assessment_instrument_translation_status_check,
  drop constraint if exists assessment_instrument_rights_status_check,
  drop constraint if exists assessment_instrument_metadata_lengths_check,
  add constraint assessment_instrument_kind_check check (
    instrument_kind in ('standardized', 'educational_activity')
  ),
  add constraint assessment_instrument_translation_status_check check (
    translation_status in ('validated_fa', 'working_unvalidated', 'original_only', 'unknown', 'unavailable', 'not_applicable')
  ),
  add constraint assessment_instrument_rights_status_check check (
    rights_status in ('unknown', 'permission_required', 'permission_confirmed', 'permission_not_required', 'not_applicable')
  ),
  add constraint assessment_instrument_metadata_lengths_check check (
    length(age_description) <= 500
    and length(respondent_description) <= 500
    and length(administration_method) <= 2000
    and length(estimated_duration) <= 300
    and length(public_limitations) <= 2000
    and length(coalesce(public_attribution, '')) <= 1000
    and length(coalesce(translation_evidence, '')) <= 4000
    and length(coalesce(version_evidence, '')) <= 4000
    and length(coalesce(validation_evidence, '')) <= 4000
    and length(coalesce(age_fit_evidence, '')) <= 4000
    and length(coalesce(rights_evidence, '')) <= 4000
    and length(coalesce(scoring_guide_reference, '')) <= 2000
  ),
  add constraint assessment_instrument_age_bands check (
    age_bands <@ array['under_7', '7_11', '12_17', '18_24', '25_44', '45_64', '65_plus']::text[]
    and (instrument_kind = 'educational_activity' or cardinality(age_bands) > 0)
  ),
  add constraint assessment_instrument_rights_check check (
    rights_confirmed = (rights_status in ('permission_confirmed', 'permission_not_required'))
    and rights_confirmed = (rights_confirmed_at is not null)
    and (
      not rights_confirmed
      or (
        length(btrim(coalesce(rights_reference, ''))) > 0
        and length(btrim(coalesce(rights_evidence, ''))) > 0
        and (instrument_kind = 'educational_activity' or length(btrim(coalesce(validation_reference, ''))) > 0)
      )
    )
    and (translation_status <> 'working_unvalidated' or rights_confirmed)
    and (
      translation_status not in ('validated_fa', 'working_unvalidated')
      or length(btrim(coalesce(translation_evidence, ''))) > 0
    )
  ),
  add constraint assessment_instrument_nonstandard_not_scored check (
    instrument_kind <> 'educational_activity'
    or (
      questions = '[]'::jsonb
      and scoring_config = '{}'::jsonb
      and scoring_version = 'not-applicable'
      and not is_active
      and translation_status = 'not_applicable'
    )
  ),
  add constraint assessment_instrument_active_check check (
    not is_active or (
      instrument_kind = 'standardized'
      and translation_status in ('validated_fa', 'working_unvalidated')
      and rights_confirmed
      and rights_confirmed_at is not null
      and length(btrim(coalesce(rights_reference, ''))) > 0
      and length(btrim(coalesce(rights_evidence, ''))) > 0
      and length(btrim(coalesce(version_evidence, ''))) > 0
      and length(btrim(coalesce(validation_reference, ''))) > 0
      and length(btrim(coalesce(validation_evidence, ''))) > 0
      and length(btrim(coalesce(translation_evidence, ''))) > 0
      and length(btrim(coalesce(age_fit_evidence, ''))) > 0
      and length(btrim(coalesce(scoring_guide_reference, ''))) > 0
      and length(btrim(age_description)) > 0
      and length(btrim(respondent_description)) > 0
      and length(btrim(administration_method)) > 0
      and length(btrim(estimated_duration)) > 0
      and length(btrim(public_limitations)) > 0
      and jsonb_array_length(questions) > 0
      and scoring_config <> '{}'::jsonb
    )
  );

create or replace function public.assessment_set_instrument_active(
  p_instrument_id uuid,
  p_active boolean,
  p_actor_id uuid
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text;
  v_kind text;
  v_translation_status text;
  v_rights_confirmed boolean;
  v_rights_reference text;
  v_rights_evidence text;
  v_version_evidence text;
  v_validation_reference text;
  v_validation_evidence text;
  v_translation_evidence text;
  v_age_fit_evidence text;
  v_scoring_guide_reference text;
  v_age_description text;
  v_respondent_description text;
  v_administration_method text;
  v_estimated_duration text;
  v_public_limitations text;
  v_questions jsonb;
  v_scoring jsonb;
begin
  select assessment_code into v_code
    from public.assessment_instruments
    where id = p_instrument_id;

  if not found then
    raise exception 'instrument_not_found';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('assessment-instrument:' || v_code, 0));

  select instrument_kind, translation_status, rights_confirmed, rights_reference,
         rights_evidence, version_evidence, validation_reference, validation_evidence,
         translation_evidence, age_fit_evidence, scoring_guide_reference,
         age_description, respondent_description, administration_method,
         estimated_duration, public_limitations, questions, scoring_config
    into v_kind, v_translation_status, v_rights_confirmed, v_rights_reference,
         v_rights_evidence, v_version_evidence, v_validation_reference, v_validation_evidence,
         v_translation_evidence, v_age_fit_evidence, v_scoring_guide_reference,
         v_age_description, v_respondent_description, v_administration_method,
         v_estimated_duration, v_public_limitations, v_questions, v_scoring
    from public.assessment_instruments
    where id = p_instrument_id
    for update;

  if not found then
    raise exception 'instrument_not_found';
  end if;

  if p_active and (
    v_kind <> 'standardized'
    or v_translation_status not in ('validated_fa', 'working_unvalidated')
    or not v_rights_confirmed
    or length(btrim(coalesce(v_rights_reference, ''))) = 0
    or length(btrim(coalesce(v_rights_evidence, ''))) = 0
    or length(btrim(coalesce(v_version_evidence, ''))) = 0
    or length(btrim(coalesce(v_validation_reference, ''))) = 0
    or length(btrim(coalesce(v_validation_evidence, ''))) = 0
    or length(btrim(coalesce(v_translation_evidence, ''))) = 0
    or length(btrim(coalesce(v_age_fit_evidence, ''))) = 0
    or length(btrim(coalesce(v_scoring_guide_reference, ''))) = 0
    or length(btrim(coalesce(v_age_description, ''))) = 0
    or length(btrim(coalesce(v_respondent_description, ''))) = 0
    or length(btrim(coalesce(v_administration_method, ''))) = 0
    or length(btrim(coalesce(v_estimated_duration, ''))) = 0
    or length(btrim(coalesce(v_public_limitations, ''))) = 0
    or jsonb_typeof(v_questions) <> 'array'
    or jsonb_array_length(v_questions) = 0
    or jsonb_typeof(v_scoring) <> 'object'
    or v_scoring = '{}'::jsonb
  ) then
    raise exception 'instrument_approval_requirements_missing';
  end if;

  if p_active then
    update public.assessment_instruments
      set is_active = false
      where assessment_code = v_code and is_active and id <> p_instrument_id;
  end if;

  update public.assessment_instruments
    set is_active = p_active
    where id = p_instrument_id;
end;
$$;
