-- Corrects the public wording of the seeded instruments to formal Iranian Persian:
-- replaces the loan abbreviation ADHD with the Persian term and removes colloquial forms from the item texts.
-- Every statement is idempotent; it does not change scoring or question identifiers.

update public.assessment_instruments
set questions = replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
  questions::text,
  'بچه‌های', 'کودکان'),
  'بچه‌ها', 'کودکان'),
  'خجالتی‌ام', 'خجالتی هستم'),
  'آن‌قدر', 'آن‌قدر'),
  'پیش کسانی', 'نزد کسانی'),
  'هم‌سن‌هایم', 'همسالانم'),
  'حالش بد باشد', 'حال او بد باشد'),
  'زود از کوره در می‌روم', 'زود عصبانی می‌شوم'),
  'قلبم تند می‌زند', 'ضربان قلبم تند می‌شود'),
  'سرشان شلوغ است', 'سرگرم کار خودشان هستند'),
  'برای دلخوش‌بودن', 'برای دلخوشی'),
  'کمکش می‌کند', 'به او کمک می‌کند')::jsonb
where is_active;

update public.assessment_instruments
set title = replace(title, 'ADHD', 'کم‌توجهی-بیش‌فعالی'),
    age_description = replace(age_description, 'ADHD', 'کم‌توجهی-بیش‌فعالی'),
    respondent_description = replace(respondent_description, 'ADHD', 'کم‌توجهی-بیش‌فعالی'),
    administration_method = replace(administration_method, 'ADHD', 'کم‌توجهی-بیش‌فعالی'),
    public_limitations = replace(public_limitations, 'ADHD', 'کم‌توجهی-بیش‌فعالی'),
    public_attribution = replace(public_attribution, 'ADHD', 'کم‌توجهی-بیش‌فعالی')
where title like '%ADHD%' or age_description like '%ADHD%' or respondent_description like '%ADHD%'
   or administration_method like '%ADHD%' or public_limitations like '%ADHD%'
   or coalesce(public_attribution, '') like '%ADHD%';
