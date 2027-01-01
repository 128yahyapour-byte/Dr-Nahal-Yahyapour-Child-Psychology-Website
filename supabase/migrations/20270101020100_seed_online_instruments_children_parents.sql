-- Seeds the child, adolescent and parent-report instruments with working Persian translations.
-- Same rules as the adult seed: versioned scoring guide stored privately, rights recorded on the site owner's statement.

with seed as (
  select * from jsonb_to_recordset($seed$[
  {
    "assessment_code": "crafft-21-fa",
    "instrument_version": "crafft21-fa-v1",
    "scoring_version": "crafft-total-v1",
    "title": "غربالگری مصرف مواد در نوجوانان (CRAFFT 2.1)",
    "audience_group": "children",
    "age_bands": ["12_17"],
    "age_description": "نوجوانان ۱۲ تا ۱۷ سال (نسخهٔ مرجع ۱۲ تا ۲۱ سال).",
    "respondent_description": "خود نوجوان؛ خودگزارش.",
    "administration_method": "شش پرسش بله/خیر بخش CRAFFT دربارهٔ رفتارهای مرتبط با مصرف الکل و مواد؛ بخش الف (روزهای مصرف) در این فرم آنلاین پرسیده نمی‌شود و در گفت‌وگوی بالینی بررسی می‌شود.",
    "estimated_duration": "حدود ۲ تا ۳ دقیقه.",
    "public_limitations": "ترجمهٔ کاری فارسی و اعتبارسنجی‌نشده؛ آستانهٔ ۲ امتیاز یا بیشتر از راهنمای مرجع آمده و برای جمعیت ایران بازکالیبره نشده است. این شش گویه بخش الف (روزهای مصرف) را شامل نمی‌شود و CRAFFT تشخیص یا ارزیابی کامل مصرف نیست.",
    "public_attribution": "CRAFFT 2.1 © John R. Knight، MD، Boston Children's Hospital (۲۰۲۰).",
    "source_url": "https://www.crafft.org/",
    "validation_reference": "Knight JR و همکاران؛ CRAFFT 2.1 (۲۰۲۰).",
    "option_set": [{"value": 0, "label": "خیر"}, {"value": 1, "label": "بله"}],
    "prompts": ["آیا هرگز سوار خودرویی شده‌اید که رانندهٔ آن (از جمله خودتان) سرخوش بود یا الکل یا مواد مصرف کرده بود؟", "آیا هرگز از الکل یا مواد برای آرام‌شدن، احساس بهتر دربارهٔ خود یا جا افتادن میان جمع استفاده کرده‌اید؟", "آیا هرگز الکل یا مواد را وقتی تنها بوده‌اید مصرف کرده‌اید؟", "آیا هرگز چیزهایی را که هنگام مصرف الکل یا مواد کرده‌اید فراموش کرده‌اید؟", "آیا خانواده یا دوستانتان هرگز به شما گفته‌اند که باید مصرف الکل یا موادتان را کمتر کنید؟", "آیا هرگز هنگام مصرف الکل یا مواد دچار دردسر شده‌اید؟"],
    "scoring_config": {"kind": "sum", "minimum": 0, "maximum": 1, "reverseQuestionIds": [], "questionIds": ["q1", "q2", "q3", "q4", "q5", "q6"], "bands": [{"minimum": 0, "maximum": 1, "label": "کمتر از دو امتیاز", "description": "در این غربالگری به آستانهٔ ۲ نرسید؛ CRAFFT تشخیص را رد نمی‌کند."}, {"minimum": 2, "maximum": 6, "label": "دو امتیاز یا بیشتر", "description": "نشانهٔ خطر بالاتر که بررسی بیشتر و گفت‌وگوی بالینی لازم دارد."}]}
  },
  {
    "assessment_code": "scared-child-fa",
    "instrument_version": "scared-child-fa-v1",
    "scoring_version": "scared-child-total-v1",
    "title": "مقیاس غربالگری اضطراب کودک (SCARED) — فرم کودک و نوجوان",
    "audience_group": "children",
    "age_bands": ["7_11", "12_17"],
    "age_description": "کودک و نوجوان ۸ تا ۱۸ سال (نسخهٔ مرجع)؛ در این سامانه بازه‌های ۷ تا ۱۱ و ۱۲ تا ۱۷ سال.",
    "respondent_description": "خود کودک یا نوجوان؛ برای سن پایین‌تر همراهی بزرگسال طبق راهنمای ابزار.",
    "administration_method": "چهل‌ویک گویه دربارهٔ سه ماه گذشته با سه گزینه؛ پنج زیرمقیاس هراس/علائم جسمانی، اضطراب فراگیر، اضطراب جدایی، اضطراب اجتماعی و اجتناب از مدرسه.",
    "estimated_duration": "حدود ۱۰ دقیقه.",
    "public_limitations": "ترجمهٔ کاری فارسی و اعتبارسنجی‌نشده؛ نقطه‌های برش نسخهٔ انگلیسی برای جمعیت ایران بازکالیبره نشده‌اند. پاسخ کودک و والد می‌تواند متفاوت باشد و نتیجه غربالگری است، نه تشخیص.",
    "public_attribution": "SCARED © Birmaher و همکاران (۱۹۹۷).",
    "source_url": "https://pubmed.ncbi.nlm.nih.gov/?term=SCARED+Birmaher+1997",
    "validation_reference": "Birmaher B و همکاران (1997)؛ نسخهٔ فارسی Dehghani و همکاران (۲۰۱۳).",
    "option_set": [{"value": 0, "label": "درست نیست یا به‌ندرت درست است"}, {"value": 1, "label": "تا حدی درست است یا گاهی درست است"}, {"value": 2, "label": "کاملاً درست است یا اغلب درست است"}],
    "prompts": ["وقتی می‌ترسم، نفس‌کشیدن برایم سخت می‌شود", "وقتی در مدرسه‌ام سردرد می‌گیرم", "دوست ندارم با کسانی که خوب نمی‌شناسمشان باشم", "اگر جایی دور از خانه بخوابم می‌ترسم", "نگرانم که دیگران مرا دوست داشته باشند", "وقتی می‌ترسم احساس می‌کنم دارم از حال می‌روم", "مضطرب و نگرانم", "هر جا مادر یا پدرم می‌روند دنبالشان می‌روم", "دیگران به من می‌گویند که مضطرب به نظر می‌رسم", "پیش کسانی که خوب نمی‌شناسمشان احساس اضطراب می‌کنم", "در مدرسه دل‌درد می‌گیرم", "وقتی می‌ترسم حس می‌کنم دارم دیوانه می‌شوم", "نگران خوابیدن تنها هستم", "نگران این هستم که به‌اندازهٔ بچه‌های دیگر خوب باشم", "وقتی می‌ترسم حس می‌کنم همه‌چیز واقعی نیست", "کابوس می‌بینم که اتفاق بدی برای پدر و مادرم می‌افتد", "نگران رفتن به مدرسه هستم", "وقتی می‌ترسم قلبم تند می‌زند", "می‌لرزم", "کابوس می‌بینم که اتفاق بدی برای خودم می‌افتد", "نگران این هستم که کارهایم خوب پیش برود", "وقتی می‌ترسم زیاد عرق می‌کنم", "اهل نگرانی هستم", "بی‌دلیل خیلی می‌ترسم", "می‌ترسم در خانه تنها باشم", "صحبت‌کردن با کسانی که خوب نمی‌شناسمشان برایم سخت است", "وقتی می‌ترسم احساس خفگی می‌کنم", "دیگران به من می‌گویند که زیادی نگرانم", "دوست ندارم از خانواده‌ام دور باشم", "از حملهٔ اضطراب یا وحشت‌زدگی می‌ترسم", "نگرانم که اتفاق بدی برای پدر و مادرم بیفتد", "پیش کسانی که خوب نمی‌شناسمشان خجالتی‌ام", "نگران آینده هستم", "وقتی می‌ترسم حس می‌کنم می‌خواهم استفراغ کنم", "نگران این هستم که کارهایم را چقدر خوب انجام می‌دهم", "از رفتن به مدرسه می‌ترسم", "نگران چیزهایی هستم که قبلاً اتفاق افتاده‌اند", "وقتی می‌ترسم احساس سرگیجه می‌کنم", "وقتی با بچه‌ها یا بزرگ‌سالان دیگر هستم و باید کاری انجام دهم که تماشایم می‌کنند (مثلاً بلندخواندن، حرف‌زدن یا بازی) مضطرب می‌شوم", "وقتی به مهمانی یا جایی می‌روم که آدم‌های ناآشنا دارد مضطرب می‌شوم", "خجالتی‌ام"],
    "scoring_config": {"kind": "sum", "minimum": 0, "maximum": 2, "reverseQuestionIds": [], "questionIds": ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12", "q13", "q14", "q15", "q16", "q17", "q18", "q19", "q20", "q21", "q22", "q23", "q24", "q25", "q26", "q27", "q28", "q29", "q30", "q31", "q32", "q33", "q34", "q35", "q36", "q37", "q38", "q39", "q40", "q41"], "bands": [{"minimum": 0, "maximum": 24, "label": "زیر آستانه", "description": "نمرهٔ کل کمتر از ۲۵؛ نمرهٔ پایین یک اختلال اضطرابی را رد نمی‌کند."}, {"minimum": 25, "maximum": 30, "label": "۲۵ یا بیشتر", "description": "ممکن است نشانهٔ یک اختلال اضطرابی باشد؛ ارزیابی تخصصی لازم است."}, {"minimum": 31, "maximum": 82, "label": "بالای ۳۰", "description": "نشانهٔ اختصاصی‌تر برای یک اختلال اضطرابی؛ ارزیابی تخصصی لازم است."}], "subscales": [
      {"id": "panic_somatic", "label": "هراس و علائم جسمانی", "questionIds": ["q1", "q6", "q9", "q12", "q15", "q18", "q19", "q22", "q24", "q27", "q30", "q34", "q38"], "bands": [{"minimum": 0, "maximum": 6, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۷."}, {"minimum": 7, "maximum": 26, "label": "بالای آستانه", "description": "۷ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "generalized", "label": "اضطراب فراگیر", "questionIds": ["q5", "q7", "q14", "q21", "q23", "q28", "q33", "q35", "q37"], "bands": [{"minimum": 0, "maximum": 8, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۹."}, {"minimum": 9, "maximum": 18, "label": "بالای آستانه", "description": "۹ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "separation", "label": "اضطراب جدایی", "questionIds": ["q4", "q8", "q13", "q16", "q20", "q25", "q29", "q31"], "bands": [{"minimum": 0, "maximum": 4, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۵."}, {"minimum": 5, "maximum": 16, "label": "بالای آستانه", "description": "۵ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "social", "label": "اضطراب اجتماعی", "questionIds": ["q3", "q10", "q26", "q32", "q39", "q40", "q41"], "bands": [{"minimum": 0, "maximum": 7, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۸."}, {"minimum": 8, "maximum": 14, "label": "بالای آستانه", "description": "۸ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "school_avoidance", "label": "اجتناب از مدرسه", "questionIds": ["q2", "q11", "q17", "q36"], "bands": [{"minimum": 0, "maximum": 2, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۳."}, {"minimum": 3, "maximum": 8, "label": "بالای آستانه", "description": "۳ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]}
    ]}
  },
  {
    "assessment_code": "scared-parent-fa",
    "instrument_version": "scared-parent-fa-v1",
    "scoring_version": "scared-parent-total-v1",
    "title": "مقیاس غربالگری اضطراب کودک (SCARED) — فرم والد",
    "audience_group": "parents",
    "age_bands": ["7_11", "12_17"],
    "age_description": "کودک و نوجوان ۸ تا ۱۸ سال (نسخهٔ مرجع)؛ در این سامانه بازه‌های ۷ تا ۱۱ و ۱۲ تا ۱۷ سال.",
    "respondent_description": "والد یا مراقب آگاه از وضعیت کودک.",
    "administration_method": "چهل‌ویک گویه دربارهٔ سه ماه گذشته با سه گزینه؛ پنج زیرمقیاس هراس/علائم جسمانی، اضطراب فراگیر، اضطراب جدایی، اضطراب اجتماعی و اجتناب از مدرسه.",
    "estimated_duration": "حدود ۱۰ دقیقه.",
    "public_limitations": "ترجمهٔ کاری فارسی و اعتبارسنجی‌نشده؛ نقطه‌های برش نسخهٔ انگلیسی برای جمعیت ایران بازکالیبره نشده‌اند. پاسخ والد و کودک می‌تواند متفاوت باشد و نتیجه غربالگری است، نه تشخیص.",
    "public_attribution": "SCARED © Birmaher و همکاران (۱۹۹۷).",
    "source_url": "https://pubmed.ncbi.nlm.nih.gov/?term=SCARED+Birmaher+1997",
    "validation_reference": "Birmaher B و همکاران (1997)؛ نسخهٔ فارسی Dehghani و همکاران (۲۰۱۳).",
    "option_set": [{"value": 0, "label": "درست نیست یا به‌ندرت درست است"}, {"value": 1, "label": "تا حدی درست است یا گاهی درست است"}, {"value": 2, "label": "کاملاً درست است یا اغلب درست است"}],
    "prompts": ["وقتی فرزندم می‌ترسد، نفس‌کشیدن برایش سخت می‌شود", "فرزندم در مدرسه سردرد می‌گیرد", "فرزندم دوست ندارد با کسانی که خوب نمی‌شناسدشان باشد", "اگر فرزندم جایی دور از خانه بخوابد می‌ترسد", "نگرانم که دیگران فرزندم را دوست نداشته باشند", "وقتی فرزندم می‌ترسد، احساس می‌کند دارد از حال می‌رود", "فرزندم مضطرب و نگران است", "فرزندم هر جا من یا پدرش می‌رویم دنبال ما می‌آید", "دیگران به فرزندم می‌گویند که مضطرب به نظر می‌رسد", "فرزندم پیش کسانی که خوب نمی‌شناسدشان احساس اضطراب می‌کند", "فرزندم در مدرسه دل‌درد می‌گیرد", "وقتی فرزندم می‌ترسد حس می‌کند دارد دیوانه می‌شود", "فرزندم نگران خوابیدن تنهاست", "فرزندم نگران است که به‌اندازهٔ بچه‌های دیگر خوب باشد", "وقتی فرزندم می‌ترسد حس می‌کند همه‌چیز واقعی نیست", "فرزندم کابوس می‌بیند که اتفاق بدی برای من یا پدرش می‌افتد", "فرزندم نگران رفتن به مدرسه است", "وقتی فرزندم می‌ترسد قلبش تند می‌زند", "فرزندم می‌لرزد", "فرزندم کابوس می‌بیند که اتفاق بدی برای خودش می‌افتد", "فرزندم نگران است که کارهایش خوب پیش برود", "وقتی فرزندم می‌ترسد زیاد عرق می‌کند", "فرزندم اهل نگرانی است", "فرزندم بی‌دلیل خیلی می‌ترسد", "فرزندم می‌ترسد در خانه تنها باشد", "صحبت‌کردن با کسانی که خوب نمی‌شناسدشان برای فرزندم سخت است", "وقتی فرزندم می‌ترسد احساس خفگی می‌کند", "دیگران به فرزندم می‌گویند که زیادی نگران است", "فرزندم دوست ندارد از خانواده‌اش دور باشد", "فرزندم از حملهٔ اضطراب یا وحشت‌زدگی می‌ترسد", "فرزندم نگران است که اتفاق بدی برای من یا پدرش بیفتد", "فرزندم پیش کسانی که خوب نمی‌شناسدشان خجالتی است", "فرزندم نگران آینده است", "وقتی فرزندم می‌ترسد حس می‌کند می‌خواهد استفراغ کند", "فرزندم نگران است که کارهایش را چقدر خوب انجام می‌دهد", "فرزندم از رفتن به مدرسه می‌ترسد", "فرزندم نگران چیزهایی است که قبلاً اتفاق افتاده‌اند", "وقتی فرزندم می‌ترسد احساس سرگیجه می‌کند", "وقتی فرزندم با بچه‌ها یا بزرگ‌سالان دیگر است و باید کاری انجام دهد که تماشایش می‌کنند (مثلاً بلندخواندن، حرف‌زدن یا بازی) مضطرب می‌شود", "وقتی فرزندم به مهمانی یا جایی می‌رود که آدم‌های ناآشنا دارد مضطرب می‌شود", "فرزندم خجالتی است"],
    "scoring_config": {"kind": "sum", "minimum": 0, "maximum": 2, "reverseQuestionIds": [], "questionIds": ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12", "q13", "q14", "q15", "q16", "q17", "q18", "q19", "q20", "q21", "q22", "q23", "q24", "q25", "q26", "q27", "q28", "q29", "q30", "q31", "q32", "q33", "q34", "q35", "q36", "q37", "q38", "q39", "q40", "q41"], "bands": [{"minimum": 0, "maximum": 24, "label": "زیر آستانه", "description": "نمرهٔ کل کمتر از ۲۵؛ نمرهٔ پایین یک اختلال اضطرابی را رد نمی‌کند."}, {"minimum": 25, "maximum": 30, "label": "۲۵ یا بیشتر", "description": "ممکن است نشانهٔ یک اختلال اضطرابی باشد؛ ارزیابی تخصصی لازم است."}, {"minimum": 31, "maximum": 82, "label": "بالای ۳۰", "description": "نشانهٔ اختصاصی‌تر برای یک اختلال اضطرابی؛ ارزیابی تخصصی لازم است."}], "subscales": [
      {"id": "panic_somatic", "label": "هراس و علائم جسمانی", "questionIds": ["q1", "q6", "q9", "q12", "q15", "q18", "q19", "q22", "q24", "q27", "q30", "q34", "q38"], "bands": [{"minimum": 0, "maximum": 6, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۷."}, {"minimum": 7, "maximum": 26, "label": "بالای آستانه", "description": "۷ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "generalized", "label": "اضطراب فراگیر", "questionIds": ["q5", "q7", "q14", "q21", "q23", "q28", "q33", "q35", "q37"], "bands": [{"minimum": 0, "maximum": 8, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۹."}, {"minimum": 9, "maximum": 18, "label": "بالای آستانه", "description": "۹ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "separation", "label": "اضطراب جدایی", "questionIds": ["q4", "q8", "q13", "q16", "q20", "q25", "q29", "q31"], "bands": [{"minimum": 0, "maximum": 4, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۵."}, {"minimum": 5, "maximum": 16, "label": "بالای آستانه", "description": "۵ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "social", "label": "اضطراب اجتماعی", "questionIds": ["q3", "q10", "q26", "q32", "q39", "q40", "q41"], "bands": [{"minimum": 0, "maximum": 7, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۸."}, {"minimum": 8, "maximum": 14, "label": "بالای آستانه", "description": "۸ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "school_avoidance", "label": "اجتناب از مدرسه", "questionIds": ["q2", "q11", "q17", "q36"], "bands": [{"minimum": 0, "maximum": 2, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۳."}, {"minimum": 3, "maximum": 8, "label": "بالای آستانه", "description": "۳ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]}
    ]}
  },
  {
    "assessment_code": "sdq-parent-fa",
    "instrument_version": "sdq-parent-fa-v1",
    "scoring_version": "sdq-parent-total-v1",
    "title": "پرسش‌نامهٔ نقاط قوت و دشواری‌ها (SDQ) — فرم والد",
    "audience_group": "parents",
    "age_bands": ["7_11", "12_17"],
    "age_description": "کودک و نوجوان ۴ تا ۱۷ سال (نسخهٔ مرجع)؛ در این سامانه بازه‌های ۷ تا ۱۱ و ۱۲ تا ۱۷ سال.",
    "respondent_description": "والد یا مراقب آگاه از رفتار کودک.",
    "administration_method": "بیست‌وپنج گویه دربارهٔ شش ماه گذشته با سه گزینه؛ پنج زیرمقیاس هیجانی، رفتاری، بیش‌فعالی/بی‌توجهی، رابطه با همسالان و رفتار اجتماعی مثبت.",
    "estimated_duration": "حدود ۵ دقیقه.",
    "public_limitations": "ترجمهٔ کاری فارسی و اعتبارسنجی‌نشده؛ هنجارهای بریتانیا نباید به‌جای هنجار ایرانی به‌کار رود و گزارش یک نفر کافی نیست. نمرهٔ کل این فرم جمع همهٔ ۲۵ گویه است و رفتار اجتماعی مثبت را هم دارد؛ تفسیر بر پایهٔ زیرمقیاس‌ها و گفت‌وگوی تخصصی است.",
    "public_attribution": "SDQ © Robert Goodman (۱۹۹۷)؛ Youth in Mind.",
    "source_url": "https://www.sdqinfo.org/",
    "validation_reference": "Goodman R (1997)؛ نسخهٔ فارسی Ghanizadeh و همکاران (۲۰۰۷).",
    "option_set": [{"value": 0, "label": "درست نیست"}, {"value": 1, "label": "تا حدی درست است"}, {"value": 2, "label": "کاملاً درست است"}],
    "prompts": ["به احساسات دیگران توجه دارد", "بی‌قرار است و نمی‌تواند مدت زیادی آرام بنشیند", "از سردرد، دل‌درد یا حالت تهوع شکایت دارد", "با بچه‌های دیگر به‌راحتی شریک می‌شود", "اغلب کج‌خلقی می‌کند یا بدخُلق است", "بیشتر دوست دارد تنها باشد و با خودش بازی کند", "معمولاً حرف بزرگ‌ترها را گوش می‌کند", "نگرانی‌های زیادی دارد؛ اغلب دلواپس است", "اگر کسی آسیب ببیند یا احساس بدی داشته باشد، کمکش می‌کند", "مدام تکان می‌خورد یا بی‌قرار است", "دست‌کم یک دوست خوب دارد", "غالباً با بچه‌های دیگر دعوا می‌کند یا آن‌ها را اذیت می‌کند", "اغلب غمگین، دلسرد یا اشک‌آلود است", "معمولاً بچه‌های دیگر دوستش دارند", "به‌راحتی حواسش پرت می‌شود و تمرکزش از دست می‌رود", "در موقعیت‌های تازه مضطرب است یا به بزرگ‌ترها می‌چسبد و به‌راحتی اعتماد به نفسش را از دست می‌دهد", "با بچه‌های کوچک‌تر از خودش مهربان است", "اغلب دروغ می‌گوید یا تقلب می‌کند", "بچه‌های دیگر اذیتش می‌کنند یا او را مسخره می‌کنند", "اغلب داوطلبانه به دیگران کمک می‌کند", "پیش از انجام‌دادن کارها فکر می‌کند", "از خانه، مدرسه یا جاهای دیگر چیزی برمی‌دارد", "با بزرگ‌ترها بهتر از بچه‌های هم‌سن خودش کنار می‌آید", "ترس‌های زیادی دارد و به‌راحتی می‌ترسد", "توجهش به کارها خوب است و کارها را تا آخر انجام می‌دهد"],
    "scoring_config": {"kind": "sum", "minimum": 0, "maximum": 2, "reverseQuestionIds": ["q7", "q11", "q14", "q21", "q25"], "questionIds": ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12", "q13", "q14", "q15", "q16", "q17", "q18", "q19", "q20", "q21", "q22", "q23", "q24", "q25"], "subscales": [
      {"id": "emotional", "label": "نشانه‌های هیجانی", "questionIds": ["q3", "q8", "q13", "q16", "q24"], "bands": [{"minimum": 0, "maximum": 3, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 4, "maximum": 4, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 5, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "conduct", "label": "مشکلات رفتاری", "questionIds": ["q5", "q7", "q12", "q18", "q22"], "reverseQuestionIds": ["q7"], "bands": [{"minimum": 0, "maximum": 2, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 3, "maximum": 3, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 4, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "hyperactivity", "label": "بیش‌فعالی و بی‌توجهی", "questionIds": ["q2", "q10", "q15", "q21", "q25"], "reverseQuestionIds": ["q21", "q25"], "bands": [{"minimum": 0, "maximum": 5, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 6, "maximum": 6, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 7, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "peer", "label": "مشکلات رابطه با همسالان", "questionIds": ["q6", "q11", "q14", "q19", "q23"], "reverseQuestionIds": ["q11", "q14"], "bands": [{"minimum": 0, "maximum": 2, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 3, "maximum": 3, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 4, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "prosocial", "label": "رفتار اجتماعی مثبت", "questionIds": ["q1", "q4", "q9", "q17", "q20"], "bands": [{"minimum": 0, "maximum": 4, "label": "پایین", "description": "رفتار اجتماعی مثبت پایین؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 5, "maximum": 5, "label": "مرزی", "description": "نمرهٔ مرزی."}, {"minimum": 6, "maximum": 10, "label": "نزدیک به میانگین", "description": "در محدودهٔ نزدیک به میانگین."}]}
    ]}
  },
  {
    "assessment_code": "sdq-self-fa",
    "instrument_version": "sdq-self-fa-v1",
    "scoring_version": "sdq-self-total-v1",
    "title": "پرسش‌نامهٔ نقاط قوت و دشواری‌ها (SDQ) — فرم خودگزارش نوجوان",
    "audience_group": "children",
    "age_bands": ["12_17"],
    "age_description": "نوجوان ۱۱ تا ۱۷ سال (نسخهٔ مرجع)؛ در این سامانه بازهٔ ۱۲ تا ۱۷ سال.",
    "respondent_description": "خود نوجوان؛ خودگزارش.",
    "administration_method": "بیست‌وپنج گویه دربارهٔ شش ماه گذشته با سه گزینه؛ پنج زیرمقیاس هیجانی، رفتاری، بیش‌فعالی/بی‌توجهی، رابطه با همسالان و رفتار اجتماعی مثبت.",
    "estimated_duration": "حدود ۵ دقیقه.",
    "public_limitations": "ترجمهٔ کاری فارسی و اعتبارسنجی‌نشده؛ هنجارهای بریتانیا نباید به‌جای هنجار ایرانی به‌کار رود و گزارش خود نوجوان با گزارش والد یا آموزگار متفاوت است. نمرهٔ کل این فرم جمع همهٔ ۲۵ گویه است و رفتار اجتماعی مثبت را هم دارد؛ تفسیر بر پایهٔ زیرمقیاس‌ها و گفت‌وگوی تخصصی است.",
    "public_attribution": "SDQ © Robert Goodman (۱۹۹۷)؛ Youth in Mind.",
    "source_url": "https://www.sdqinfo.org/",
    "validation_reference": "Goodman R (1997)؛ نسخهٔ فارسی Shahrivar و همکاران (۲۰۰۹).",
    "option_set": [{"value": 0, "label": "درست نیست"}, {"value": 1, "label": "تا حدی درست است"}, {"value": 2, "label": "کاملاً درست است"}],
    "prompts": ["سعی می‌کنم با دیگران مهربان باشم و به احساسشان توجه می‌کنم", "بی‌قرارم و نمی‌توانم مدت زیادی آرام بنشینم", "زیاد سردرد، دل‌درد یا حالت تهوع می‌گیرم", "معمولاً وسایلم را با دیگران قسمت می‌کنم", "خیلی عصبانی می‌شوم و زود از کوره در می‌روم", "بیشتر اوقات تنهایم و با خودم بازی می‌کنم یا سرم به کار خودم است", "معمولاً همان کاری را می‌کنم که به من گفته می‌شود", "زیاد نگران می‌شوم", "اگر کسی آسیب ببیند یا حالش بد باشد، کمکش می‌کنم", "مدام تکان می‌خورم یا بی‌قرارم", "یک دوست خوب یا بیشتر دارم", "زیاد دعوا می‌کنم و می‌توانم دیگران را به کار خودم وادار کنم", "اغلب ناراحتم، دلسردم یا اشک‌آلود", "معمولاً هم‌سن‌هایم دوستم دارند", "به‌راحتی حواسم پرت می‌شود و تمرکز کردن برایم دشوار است", "در موقعیت‌های تازه مضطرب می‌شوم و زود اعتماد به نفسم را از دست می‌دهم", "با بچه‌های کوچک‌تر از خودم مهربانم", "اغلب دروغ می‌گویم یا تقلب می‌کنم", "هم‌سن‌هایم اغلب اذیتم می‌کنند یا مسخره‌ام می‌کنند", "اغلب داوطلبانه به دیگران کمک می‌کنم", "پیش از انجام‌دادن کارها فکر می‌کنم", "چیزهایی را که مال من نیست از خانه، مدرسه یا جاهای دیگر برمی‌دارم", "با بزرگ‌ترها بهتر از هم‌سن‌های خودم کنار می‌آیم", "ترس‌های زیادی دارم و زود می‌ترسم", "کارهایی را که شروع می‌کنم تا آخر انجام می‌دهم و حواسم جمع است"],
    "scoring_config": {"kind": "sum", "minimum": 0, "maximum": 2, "reverseQuestionIds": ["q7", "q11", "q14", "q21", "q25"], "questionIds": ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12", "q13", "q14", "q15", "q16", "q17", "q18", "q19", "q20", "q21", "q22", "q23", "q24", "q25"], "subscales": [
      {"id": "emotional", "label": "نشانه‌های هیجانی", "questionIds": ["q3", "q8", "q13", "q16", "q24"], "bands": [{"minimum": 0, "maximum": 3, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 4, "maximum": 4, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 5, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "conduct", "label": "مشکلات رفتاری", "questionIds": ["q5", "q7", "q12", "q18", "q22"], "reverseQuestionIds": ["q7"], "bands": [{"minimum": 0, "maximum": 2, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 3, "maximum": 3, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 4, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "hyperactivity", "label": "بیش‌فعالی و بی‌توجهی", "questionIds": ["q2", "q10", "q15", "q21", "q25"], "reverseQuestionIds": ["q21", "q25"], "bands": [{"minimum": 0, "maximum": 5, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 6, "maximum": 6, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 7, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "peer", "label": "مشکلات رابطه با همسالان", "questionIds": ["q6", "q11", "q14", "q19", "q23"], "reverseQuestionIds": ["q11", "q14"], "bands": [{"minimum": 0, "maximum": 2, "label": "نزدیک به میانگین", "description": "کمتر از آستانهٔ مرزی."}, {"minimum": 3, "maximum": 3, "label": "مرزی", "description": "نمرهٔ مرزی؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 4, "maximum": 10, "label": "بالا", "description": "نمرهٔ بالا؛ ارزیابی تخصصی توصیه می‌شود."}]},
      {"id": "prosocial", "label": "رفتار اجتماعی مثبت", "questionIds": ["q1", "q4", "q9", "q17", "q20"], "bands": [{"minimum": 0, "maximum": 4, "label": "پایین", "description": "رفتار اجتماعی مثبت پایین؛ بررسی در گفت‌وگوی تخصصی."}, {"minimum": 5, "maximum": 5, "label": "مرزی", "description": "نمرهٔ مرزی."}, {"minimum": 6, "maximum": 10, "label": "نزدیک به میانگین", "description": "در محدودهٔ نزدیک به میانگین."}]}
    ]}
  },
  {
    "assessment_code": "psc17-parent-fa",
    "instrument_version": "psc17-parent-fa-v1",
    "scoring_version": "psc17-total-v1",
    "title": "چک‌لیست علائم کودکان و نوجوانان (PSC‑17) — فرم والد",
    "audience_group": "parents",
    "age_bands": ["7_11", "12_17"],
    "age_description": "کودک ۴ تا ۱۶ سال (نسخهٔ مرجع)؛ در این سامانه بازه‌های ۷ تا ۱۱ و ۱۲ تا ۱۷ سال.",
    "respondent_description": "والد یا مراقب آگاه از رفتار کودک.",
    "administration_method": "هفده گویه دربارهٔ چند هفتهٔ گذشته با سه گزینهٔ فراوانی؛ سه زیرمقیاس درون‌سازی‌شده، توجه و برون‌سازی‌شده.",
    "estimated_duration": "حدود ۲ تا ۳ دقیقه.",
    "public_limitations": "ترجمهٔ کاری فارسی و اعتبارسنجی‌نشده؛ آستانه‌های نسخهٔ مرجع برای جمعیت ایران بازکالیبره نشده‌اند و در مطالعهٔ ایرانی ویژگی پایین زیرمقیاس‌ها گزارش شده است. نتیجه فقط غربالگری است و تشخیص محسوب نمی‌شود.",
    "public_attribution": "PSC‑17 © Gardner و Kelleher (۱۹۹۹)؛ بر پایهٔ PSC از Jellinek (۱۹۸۸).",
    "source_url": "https://pubmed.ncbi.nlm.nih.gov/?term=PSC-17+Gardner+Kelleher",
    "validation_reference": "Gardner W و همکاران (1999)؛ اعتبارسنجی فارسیِ مستقل برای این ترجمه ثبت نشده است.",
    "option_set": [{"value": 0, "label": "هرگز"}, {"value": 1, "label": "گاهی"}, {"value": 2, "label": "اغلب"}],
    "prompts": ["بی‌قرار است و نمی‌تواند آرام بنشیند", "غمگین است و ناراحت", "زیاد در خیال فرو می‌رود", "از شریک‌شدن یا قسمت‌کردن امتناع می‌کند", "احساس دیگران را درک نمی‌کند", "احساس ناامیدی می‌کند", "در تمرکز مشکل دارد", "با بچه‌های دیگر دعوا می‌کند", "حال خودش را بد می‌بیند و خودش را دست‌کم می‌گیرد", "دیگران را برای مشکلات خود سرزنش می‌کند", "به نظر می‌رسد کمتر از گذشته لذت می‌برد", "به قوانین گوش نمی‌دهد", "انگار موتوری او را به حرکت واداشته است", "دیگران را اذیت می‌کند", "زیاد نگران است", "چیزهایی که مال او نیست برمی‌دارد", "به‌راحتی حواسش پرت می‌شود"],
    "scoring_config": {"kind": "sum", "minimum": 0, "maximum": 2, "reverseQuestionIds": [], "questionIds": ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12", "q13", "q14", "q15", "q16", "q17"], "bands": [{"minimum": 0, "maximum": 14, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۱۵؛ نمرهٔ پایین یک اختلال را رد نمی‌کند."}, {"minimum": 15, "maximum": 34, "label": "بالای آستانه", "description": "۱۵ یا بیشتر؛ احتمال وجود یک اختلال بیشتر است و بررسی تخصصی لازم دارد."}], "subscales": [
      {"id": "internalizing", "label": "درون‌سازی‌شده", "questionIds": ["q2", "q6", "q9", "q11", "q15"], "bands": [{"minimum": 0, "maximum": 4, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۵."}, {"minimum": 5, "maximum": 10, "label": "بالای آستانه", "description": "۵ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "attention", "label": "توجه", "questionIds": ["q1", "q3", "q7", "q13", "q17"], "bands": [{"minimum": 0, "maximum": 6, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۷."}, {"minimum": 7, "maximum": 10, "label": "بالای آستانه", "description": "۷ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]},
      {"id": "externalizing", "label": "برون‌سازی‌شده", "questionIds": ["q4", "q5", "q8", "q10", "q12", "q14", "q16"], "bands": [{"minimum": 0, "maximum": 6, "label": "زیر آستانه", "description": "کمتر از آستانهٔ ۷."}, {"minimum": 7, "maximum": 14, "label": "بالای آستانه", "description": "۷ یا بیشتر؛ بررسی بیشتر توصیه می‌شود."}]}
    ]}
  }
]$seed$::jsonb) as s(
    assessment_code text,
    instrument_version text,
    scoring_version text,
    title text,
    audience_group text,
    age_bands text[],
    age_description text,
    respondent_description text,
    administration_method text,
    estimated_duration text,
    public_limitations text,
    public_attribution text,
    source_url text,
    validation_reference text,
    option_set jsonb,
    prompts jsonb,
    item_options jsonb,
    scoring_config jsonb
  )
)
insert into public.assessment_instruments (
  assessment_code, instrument_version, scoring_version, title, audience_group,
  instrument_kind, age_bands, translation_status, translation_evidence, version_evidence,
  validation_evidence, validation_reference, age_fit_evidence, rights_status, rights_reference,
  rights_evidence, rights_confirmed, rights_confirmed_at, scoring_guide_reference,
  age_description, respondent_description, administration_method, estimated_duration,
  public_limitations, public_attribution, questions, scoring_config, source_url,
  disabled_reason, is_active
)
select
  s.assessment_code, s.instrument_version, s.scoring_version, s.title, s.audience_group,
  'standardized', s.age_bands,
  'working_unvalidated',
  'ترجمهٔ کاری فارسی از گویه‌های نسخهٔ اصلی برای اجرای آنلاین؛ همخوانی آن با نسخهٔ اعتبارسنجی‌شدهٔ فارسی به‌طور مستقل تأیید نشده است.',
  'گویه‌ها بر پایهٔ متن مرجع همان نسخه بازنویسی شده‌اند؛ سند نسخه در مخزن عمومی بارگذاری نشده است.',
  'شواهد اعتبارسنجی فارسی برای این ترجمهٔ کاری ثبت نشده است؛ نتیجه فقط غربالگری است و نه تشخیص.',
  s.validation_reference,
  'دامنهٔ سنی از راهنمای نسخهٔ مرجع آمده و بازه‌های سنی سامانه سبدهای درشت‌اند.',
  'permission_confirmed',
  'اقرار صاحب سایت به داشتن مجوز استفاده و اجرای آنلاین این ابزار؛ سند جداگانه در مخزن عمومی بارگذاری نشده است.',
  'به اعلام صاحب سایت، مدارک لازم برای استفاده از این ابزار نزد ایشان موجود است؛ سند حقوقی جداگانه‌ای در مخزن عمومی قرار ندارد.',
  true, now(),
  'راهنمای نمره‌گذاری نسخهٔ مرجع؛ آستانه‌ها برای جمعیت ایران بازکالیبره نشده‌اند.',
  s.age_description, s.respondent_description, s.administration_method, s.estimated_duration,
  s.public_limitations, s.public_attribution,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', 'q' || i,
        'prompt', p,
        'options', coalesce(s.item_options -> (i - 1)::int, s.option_set)
      ) order by i
    )
    from jsonb_array_elements_text(s.prompts) with ordinality as t(p, i)
  ), '[]'::jsonb),
  s.scoring_config, s.source_url,
  null, true
from seed s
on conflict (assessment_code, instrument_version, scoring_version) do update set
  title = excluded.title,
  audience_group = excluded.audience_group,
  instrument_kind = excluded.instrument_kind,
  age_bands = excluded.age_bands,
  translation_status = excluded.translation_status,
  translation_evidence = excluded.translation_evidence,
  version_evidence = excluded.version_evidence,
  validation_evidence = excluded.validation_evidence,
  validation_reference = excluded.validation_reference,
  age_fit_evidence = excluded.age_fit_evidence,
  rights_status = excluded.rights_status,
  rights_reference = excluded.rights_reference,
  rights_evidence = excluded.rights_evidence,
  rights_confirmed = excluded.rights_confirmed,
  rights_confirmed_at = excluded.rights_confirmed_at,
  scoring_guide_reference = excluded.scoring_guide_reference,
  age_description = excluded.age_description,
  respondent_description = excluded.respondent_description,
  administration_method = excluded.administration_method,
  estimated_duration = excluded.estimated_duration,
  public_limitations = excluded.public_limitations,
  public_attribution = excluded.public_attribution,
  questions = excluded.questions,
  scoring_config = excluded.scoring_config,
  source_url = excluded.source_url,
  disabled_reason = null,
  is_active = true;
