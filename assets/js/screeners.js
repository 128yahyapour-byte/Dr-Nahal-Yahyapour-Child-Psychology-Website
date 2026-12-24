/*
 * The ten screening tools of this site in one place: the exact items,
 * response options, scoring rules and reference thresholds of each
 * instrument, and the renderer that turns them into the forms on
 * screening.html. Nothing here stores or sends an answer.
 */
(() => {
  "use strict";

  const mounts = document.querySelectorAll("[data-screener]");
  if (!mounts.length) return;

  const fa = (value) => new Intl.NumberFormat("fa-IR").format(value);
  const sum = (list) => list.reduce((total, value) => total + value, 0);
  const pad = (index) => String(index + 1).padStart(2, "0");
  const pick = (answers, numbers) => numbers.map((number) => answers[number - 1]);

  const neverEveryDay = [
    { label: "اصلاً", value: 0 },
    { label: "چند روز", value: 1 },
    { label: "بیشتر از نیمهٔ روزها", value: 2 },
    { label: "تقریباً هر روز", value: 3 },
  ];
  const whenBothered = [
    { label: "اصلاً", value: 0 },
    { label: "کمی", value: 1 },
    { label: "خیلی زیاد", value: 2 },
  ];
  const neverOften = [
    { label: "هرگز", value: 0 },
    { label: "گاهی", value: 1 },
    { label: "اغلب", value: 2 },
  ];
  const sdqScale = [
    { label: "درست نیست", value: 0 },
    { label: "تا حدی درست است", value: 1 },
    { label: "کاملاً درست است", value: 2 },
  ];
  const scaredScale = [
    { label: "درست نیست یا به‌ندرت درست است", value: 0 },
    { label: "تا حدی درست است یا گاهی درست است", value: 1 },
    { label: "کاملاً درست است یا اغلب درست است", value: 2 },
  ];
  const pssScale = [
    { label: "هرگز", value: 0 },
    { label: "به‌ندرت", value: 1 },
    { label: "گاهی اوقات", value: 2 },
    { label: "نسبتاً زیاد", value: 3 },
    { label: "بسیار زیاد", value: 4 },
  ];
  const asrsScale = [
    { label: "هیچ‌وقت", value: 0 },
    { label: "به‌ندرت", value: 1 },
    { label: "گاهی اوقات", value: 2 },
    { label: "اغلب", value: 3 },
    { label: "خیلی زیاد", value: 4 },
  ];
  const whoScale = [
    { label: "تمام اوقات", value: 5 },
    { label: "بیشتر اوقات", value: 4 },
    { label: "کمی بیشتر از نیمی از اوقات", value: 3 },
    { label: "کمی کمتر از نیمی از اوقات", value: 2 },
    { label: "بعضی از اوقات", value: 1 },
    { label: "هیچ‌وقت", value: 0 },
  ];

  const crisisAlert = {
    title: "اگر پاسخ سؤال ۹ نگران‌کننده است",
    body: "اگر در دو هفتهٔ اخیر حتی گاهی به آسیب‌زدن به خود یا نبودن فکر کرده‌اید، یا اکنون احساس خطر می‌کنید، تنها نمانید و همین حالا از فردی مورد اعتماد کمک بخواهید. در ایران با اورژانس پزشکی ۱۱۵ یا اورژانس اجتماعی ۱۲۳ تماس بگیرید، یا به نزدیک‌ترین مرکز درمانی بروید. سؤال ۹ به‌تنهایی ارزیابی خطر خودکشی نیست.",
  };

  const TOOLS = {
    phq9: {
      code: "PHQ‑9",
      summary: "شروع پرسش‌نامهٔ نُه‌موردی (حدود دو دقیقه)",
      instructions: "در دو هفتهٔ گذشته، چند وقت یک‌بار از مشکلات زیر آزار دیده‌اید؟ پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: neverEveryDay,
      items: [
        "علاقه یا لذت کم در انجام کارها",
        "احساس دلسردی، افسردگی یا ناامیدی",
        "مشکل در به‌خواب‌رفتن یا در خواب ماندن، یا خوابیدن بیش از حد",
        "احساس خستگی یا کمبود انرژی",
        "کم‌اشتها بودن یا پرخوری",
        "احساس بدی دربارهٔ خود، یا اینکه خود را فردی ناکارآمد بدانید یا احساس کنید خانواده‌تان را ناامید کرده‌اید",
        "مشکل در تمرکز روی کارها، مانند خواندن روزنامه یا تماشای تلویزیون",
        "حرکت یا صحبت‌کردن آن‌قدر کند که دیگران متوجه آن شوند، یا برعکس، بی‌قراری و تکان‌خوردن بیش از حد معمول",
        "فکرهایی دربارهٔ اینکه بهتر بود مرده بودید یا به خود آسیب برسانید",
      ],
      score(answers) {
        const total = sum(answers);
        let band = "حداقل یا هیچ (۰ تا ۴)";
        if (total >= 20) band = "شدید (۲۰ تا ۲۷)";
        else if (total >= 15) band = "نسبتاً شدید (۱۵ تا ۱۹)";
        else if (total >= 10) band = "متوسط (۱۰ تا ۱۴)";
        else if (total >= 5) band = "خفیف (۵ تا ۹)";
        return {
          score: `مجموع امتیاز: ${fa(total)} از ۲۷`,
          band,
          note: "این نتیجه غربالگری است، نه تشخیص. نمرهٔ PHQ‑9 شدت نشانه‌های افسردگی در دو هفتهٔ گذشته را نشان می‌دهد و دربارهٔ علت آن‌ها تصمیم نمی‌گیرد؛ تفسیر آن با متخصص واجد صلاحیت است.",
          source: "منبع: PHQ‑9 (Kroenke، Spitzer و Williams، ۲۰۰۱)؛ نسخهٔ فارسی: Dadfar و همکاران (۲۰۱۸).",
          alert: answers[8] > 0 ? crisisAlert : null,
        };
      },
    },

    gad7: {
      code: "GAD‑7",
      summary: "شروع پرسش‌نامهٔ هفت‌موردی (حدود یک دقیقه)",
      instructions: "در دو هفتهٔ گذشته، چند وقت یک‌بار از مشکلات زیر آزار دیده‌اید؟ پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: neverEveryDay,
      items: [
        "احساس دلشوره، اضطراب یا بی‌قراری",
        "نتوانستنِ متوقف‌کردن یا کنترل نگرانی",
        "نگرانی بیش از حد دربارهٔ چیزهای مختلف",
        "مشکل در آرام‌گرفتن",
        "بی‌قراری به‌گونه‌ای که نشستن آرام سخت است",
        "زودرنج یا زودعصبانی شدن",
        "احساس ترس، انگار که قرار است اتفاق بدی بیفتد",
      ],
      score(answers) {
        const total = sum(answers);
        let band = "حداقل (۰ تا ۴)";
        if (total >= 15) band = "شدید (۱۵ تا ۲۱)";
        else if (total >= 10) band = "متوسط (۱۰ تا ۱۴)";
        else if (total >= 5) band = "خفیف (۵ تا ۹)";
        return {
          score: `مجموع امتیاز: ${fa(total)} از ۲۱`,
          band,
          note: "این نتیجه غربالگری است، نه تشخیص. نمرهٔ ۱۰ یا بیشتر در راهنمای مرجع به‌عنوان نقطه‌ای برای بررسی بیشتر پیشنهاد شده است؛ GAD‑7 نشانه‌های اضطراب فراگیر را می‌سنجد و دربارهٔ نوع اختلال تصمیم نمی‌گیرد.",
          source: "منبع: GAD‑7 (Spitzer و همکاران، ۲۰۰۶)؛ نسخهٔ فارسی در جمعیت ایرانی اعتبارسنجی شده است.",
        };
      },
    },

    who5: {
      code: "WHO‑5",
      summary: "شروع پرسش‌نامهٔ پنج‌موردی (حدود یک دقیقه)",
      instructions: "در دو هفتهٔ گذشته حال خود را چگونه احساس کرده‌اید؟ برای هر جمله گزینه‌ای را انتخاب کنید که به بهترین وجه بیانگر احساس شماست. عدد بزرگ‌تر نشانگر تندرستی بهتر است. پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: whoScale,
      items: [
        "شاد و خوش‌خلق بوده‌ام",
        "احساس آرامش و راحتی داشته‌ام",
        "احساس می‌کنم که فعال و پرانرژی بوده‌ام",
        "شاداب و آسوده بیدار شده‌ام",
        "زندگی روزمره‌ام مملو از چیزهای مورد علاقهٔ من بوده است",
      ],
      score(answers) {
        const total = sum(answers);
        const percent = total * 4;
        const low = total < 13;
        return {
          score: `امتیاز خام: ${fa(total)} از ۲۵ · امتیاز نهایی: ${fa(percent)} از ۱۰۰`,
          band: low
            ? "بهزیستی نامطلوب (زیر ۵۰ از ۱۰۰)؛ بررسی بیشتر از نظر افسردگی توصیه می‌شود"
            : "بهزیستی مطلوب (۵۰ تا ۱۰۰)",
          note: "این شاخص غربالگری است، نه تشخیص. در راهنمای رسمی، امتیاز خام کمتر از ۱۳ (معادل زیر ۵۰ از ۱۰۰) نشانگر تندرستی نامطلوب است و استفاده از ابزار بررسی افسردگی را پیشنهاد می‌کند؛ تغییر ۱۰ درصدی در امتیاز هم نشانهٔ تغییر معنادار در نظر گرفته می‌شود.",
          source: "منبع: شاخص پنج‌موردی بهزیستی سازمان جهانی بهداشت (WHO‑5، نسخهٔ فارسی رسمی WHO).",
        };
      },
    },

    sdq: {
      code: "SDQ",
      summary: "شروع پرسش‌نامهٔ ۲۵‌موردی فرم والد/مراقب (حدود پنج دقیقه)",
      instructions: "دربارهٔ کودک ۴ تا ۱۷ ساله‌ای که مراقب او هستید، هر جمله را بر پایهٔ رفتار و حال او در شش ماه گذشته علامت بزنید. پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: sdqScale,
      items: [
        "به احساسات دیگران توجه دارد",
        "بی‌قرار است و نمی‌تواند مدت زیادی آرام بنشیند",
        "از سردرد، دل‌درد یا حالت تهوع شکایت دارد",
        "با بچه‌های دیگر به‌راحتی شریک می‌شود",
        "اغلب کج‌خلقی می‌کند یا بدخُلق است",
        "بیشتر دوست دارد تنها باشد و با خودش بازی کند",
        "معمولاً حرف بزرگ‌ترها را گوش می‌کند",
        "نگرانی‌های زیادی دارد؛ اغلب دلواپس است",
        "اگر کسی آسیب ببیند یا احساس بدی داشته باشد، کمکش می‌کند",
        "مدام تکان می‌خورد یا بی‌قرار است",
        "دست‌کم یک دوست خوب دارد",
        "غالباً با بچه‌های دیگر دعوا می‌کند یا آن‌ها را اذیت می‌کند",
        "اغلب غمگین، دلسرد یا اشک‌آلود است",
        "معمولاً بچه‌های دیگر دوستش دارند",
        "به‌راحتی حواسش پرت می‌شود و تمرکزش از دست می‌رود",
        "در موقعیت‌های تازه مضطرب است یا به بزرگ‌ترها می‌چسبد و به‌راحتی اعتماد به نفسش را از دست می‌دهد",
        "با بچه‌های کوچک‌تر از خودش مهربان است",
        "اغلب دروغ می‌گوید یا تقلب می‌کند",
        "بچه‌های دیگر اذیتش می‌کنند یا او را مسخره می‌کنند",
        "اغلب داوطلبانه به دیگران کمک می‌کند",
        "پیش از انجام‌دادن کارها فکر می‌کند",
        "از خانه، مدرسه یا جاهای دیگر چیزی برمی‌دارد",
        "با بزرگ‌ترها بهتر از بچه‌های هم‌سن خودش کنار می‌آید",
        "ترس‌های زیادی دارد و به‌راحتی می‌ترسد",
        "توجهش به کارها خوب است و کارها را تا آخر انجام می‌دهد",
      ],
      score(answers) {
        const reverse = new Set([7, 11, 14, 21, 23, 25]);
        const scored = answers.map((value, index) => (reverse.has(index + 1) ? 2 - value : value));
        const part = (numbers) => sum(pick(scored, numbers));
        const emotional = part([3, 8, 13, 16, 24]);
        const conduct = part([5, 7, 12, 18, 22]);
        const hyperactive = part([2, 10, 15, 21, 25]);
        const peer = part([6, 11, 14, 19, 23]);
        const prosocial = part([1, 4, 9, 17, 20]);
        const total = emotional + conduct + hyperactive + peer;
        const bandFor = (value, borderline, high) =>
          value >= high ? `بالا (${fa(high)} تا ۱۰)` : value >= borderline ? `مرزی (${fa(borderline)})` : `نزدیک به میانگین (۰ تا ${fa(borderline - 1)})`;
        let totalBand = "نزدیک به میانگین (۰ تا ۱۳)";
        if (total >= 20) totalBand = "خیلی بالا (۲۰ تا ۴۰)";
        else if (total >= 17) totalBand = "بالا (۱۷ تا ۱۹)";
        else if (total >= 14) totalBand = "کمی بالا (۱۴ تا ۱۶)";
        const prosocialBand = prosocial >= 6 ? "نزدیک به میانگین (۶ تا ۱۰)" : prosocial === 5 ? "کمی پایین (۵)" : "پایین (۰ تا ۴)";
        return {
          score: `نمرهٔ کل دشواری‌ها: ${fa(total)} از ۴۰`,
          band: totalBand,
          lines: [
            `نشانه‌های هیجانی: ${fa(emotional)} از ۱۰ — ${bandFor(emotional, 4, 5)}`,
            `مشکلات رفتاری: ${fa(conduct)} از ۱۰ — ${bandFor(conduct, 3, 4)}`,
            `بیش‌فعالی و بی‌توجهی: ${fa(hyperactive)} از ۱۰ — ${bandFor(hyperactive, 6, 7)}`,
            `مشکلات رابطه با همسالان: ${fa(peer)} از ۱۰ — ${bandFor(peer, 3, 4)}`,
            `رفتار اجتماعی مثبت: ${fa(prosocial)} از ۱۰ — ${prosocialBand}`,
          ],
          note: "این نتیجه غربالگری است، نه تشخیص. نمرهٔ کل از جمع چهار حوزهٔ نشانه‌ای به‌دست می‌آید و حوزهٔ رفتار اجتماعی جدا گزارش می‌شود. مرزهای بالا از نمونه‌های جمعیتی بریتانیا آمده و مرز ایرانی جداگانه‌ای برای همان‌ها تأیید نشده است؛ پاسخ والد، آموزگار و خود نوجوان می‌تواند متفاوت باشد.",
          source: "منبع: SDQ (Goodman، ۱۹۹۷)؛ نسخهٔ فارسی: Ghanizadeh و همکاران (۲۰۰۷)، Tehrani‑Doost و همکاران (۲۰۰۷) و Shahrivar و همکاران (۲۰۰۹).",
        };
      },
    },

    scared: {
      code: "SCARED",
      summary: "شروع پرسش‌نامهٔ ۴۱‌موردی فرم کودک/نوجوان (حدود هفت دقیقه)",
      instructions: "فهرست زیر جمله‌هایی است که حال آدم‌ها را توصیف می‌کند. برای هر جمله مشخص کنید که در سه ماه گذشته چقدر دربارهٔ شما درست است. برای ۸ تا ۱۱ سال بهتر است بزرگ‌تری همراه کودک پاسخ دهد. پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: scaredScale,
      items: [
        "وقتی می‌ترسم، نفس‌کشیدن برایم سخت می‌شود",
        "وقتی در مدرسه‌ام سردرد می‌گیرم",
        "دوست ندارم با کسانی که خوب نمی‌شناسمشان باشم",
        "اگر جایی دور از خانه بخوابم می‌ترسم",
        "نگرانم که دیگران مرا دوست داشته باشند",
        "وقتی می‌ترسم احساس می‌کنم دارم از حال می‌روم",
        "مضطرب و نگرانم",
        "هر جا مادر یا پدرم می‌روند دنبالشان می‌روم",
        "دیگران به من می‌گویند که مضطرب به نظر می‌رسم",
        "پیش کسانی که خوب نمی‌شناسمشان احساس اضطراب می‌کنم",
        "در مدرسه دل‌درد می‌گیرم",
        "وقتی می‌ترسم حس می‌کنم دارم دیوانه می‌شوم",
        "نگران خوابیدن تنها هستم",
        "نگران این هستم که به‌اندازهٔ بچه‌های دیگر خوب باشم",
        "وقتی می‌ترسم حس می‌کنم همه‌چیز واقعی نیست",
        "کابوس می‌بینم که اتفاق بدی برای پدر و مادرم می‌افتد",
        "نگران رفتن به مدرسه هستم",
        "وقتی می‌ترسم قلبم تند می‌زند",
        "می‌لرزم",
        "کابوس می‌بینم که اتفاق بدی برای خودم می‌افتد",
        "نگران این هستم که کارهایم خوب پیش برود",
        "وقتی می‌ترسم زیاد عرق می‌کنم",
        "اهل نگرانی هستم",
        "بی‌دلیل خیلی می‌ترسم",
        "می‌ترسم در خانه تنها باشم",
        "صحبت‌کردن با کسانی که خوب نمی‌شناسمشان برایم سخت است",
        "وقتی می‌ترسم احساس خفگی می‌کنم",
        "دیگران به من می‌گویند که زیادی نگرانم",
        "دوست ندارم از خانواده‌ام دور باشم",
        "از حملهٔ اضطراب یا وحشت‌زدگی می‌ترسم",
        "نگرانم که اتفاق بدی برای پدر و مادرم بیفتد",
        "پیش کسانی که خوب نمی‌شناسمشان خجالتی‌ام",
        "نگران آینده هستم",
        "وقتی می‌ترسم حس می‌کنم می‌خواهم استفراغ کنم",
        "نگران این هستم که کارهایم را چقدر خوب انجام می‌دهم",
        "از رفتن به مدرسه می‌ترسم",
        "نگران چیزهایی هستم که قبلاً اتفاق افتاده‌اند",
        "وقتی می‌ترسم احساس سرگیجه می‌کنم",
        "وقتی با بچه‌ها یا بزرگ‌سالان دیگر هستم و باید کاری انجام دهم که تماشایم می‌کنند (مثلاً بلندخواندن، حرف‌زدن یا بازی) مضطرب می‌شوم",
        "وقتی به مهمانی یا جایی می‌روم که آدم‌های ناآشنا دارد مضطرب می‌شوم",
        "خجالتی‌ام",
      ],
      score(answers) {
        const total = sum(answers);
        const part = (numbers) => sum(pick(answers, numbers));
        const panic = part([1, 6, 9, 12, 15, 18, 19, 22, 24, 27, 30, 34, 38]);
        const general = part([5, 7, 14, 21, 23, 28, 33, 35, 37]);
        const separation = part([4, 8, 13, 16, 20, 25, 29, 31]);
        const social = part([3, 10, 26, 32, 39, 40, 41]);
        const school = part([2, 11, 17, 36]);
        let band = "زیر آستانهٔ ۲۵";
        if (total > 30) band = "بالای ۳۰؛ نشانهٔ اختصاصی‌تر برای یک اختلال اضطرابی";
        else if (total >= 25) band = "۲۵ یا بیشتر؛ ممکن است نشانهٔ یک اختلال اضطرابی باشد";
        return {
          score: `نمرهٔ کل: ${fa(total)} از ۸۲`,
          band,
          lines: [
            `هراس و علائم جسمانی: ${fa(panic)} از ۲۶ — آستانهٔ ۷${panic >= 7 ? " ✓" : ""}`,
            `اضطراب فراگیر: ${fa(general)} از ۱۸ — آستانهٔ ۹${general >= 9 ? " ✓" : ""}`,
            `اضطراب جدایی: ${fa(separation)} از ۱۶ — آستانهٔ ۵${separation >= 5 ? " ✓" : ""}`,
            `اضطراب اجتماعی: ${fa(social)} از ۱۴ — آستانهٔ ۸${social >= 8 ? " ✓" : ""}`,
            `اجتناب از مدرسه: ${fa(school)} از ۸ — آستانهٔ ۳${school >= 3 ? " ✓" : ""}`,
          ],
          note: "این نتیجه غربالگری است، نه تشخیص؛ نمرهٔ بالاتر لزوماً به معنای یک اختلال نیست و نمرهٔ پایین هم آن را رد نمی‌کند. آستانه‌ها از راهنمای نسخهٔ اصلی انگلیسی‌اند و برای جمعیت ایرانی بازکالیبره نشده‌اند. پاسخ کودک و والد می‌تواند متفاوت باشد؛ تفسیر با متخصص واجد صلاحیت است.",
          source: "منبع: SCARED (Birmaher و همکاران، ۱۹۹۷)؛ نسخهٔ فارسی فرم کودک/نوجوان: Dehghani و همکاران (۲۰۱۳).",
        };
      },
    },

    psc17: {
      code: "PSC‑17",
      summary: "شروع چک‌لیست ۱۷‌موردی فرم والد/مراقب (حدود دو دقیقه)",
      instructions: "برای کودک یا نوجوانی که مراقب او هستید، هر مورد را بر پایهٔ آنچه در چند هفتهٔ گذشته دیده‌اید علامت بزنید. پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: neverOften,
      items: [
        "بی‌قرار است و نمی‌تواند آرام بنشیند",
        "غمگین است و ناراحت",
        "زیاد در خیال فرو می‌رود",
        "از شریک‌شدن یا قسمت‌کردن امتناع می‌کند",
        "احساس دیگران را درک نمی‌کند",
        "احساس ناامیدی می‌کند",
        "در تمرکز مشکل دارد",
        "با بچه‌های دیگر دعوا می‌کند",
        "حال خودش را بد می‌بیند و خودش را دست‌کم می‌گیرد",
        "دیگران را برای مشکلات خود سرزنش می‌کند",
        "به نظر می‌رسد کمتر از گذشته لذت می‌برد",
        "به قوانین گوش نمی‌دهد",
        "انگار موتوری او را به حرکت واداشته است",
        "دیگران را اذیت می‌کند",
        "زیاد نگران است",
        "چیزهایی که مال او نیست برمی‌دارد",
        "به‌راحتی حواسش پرت می‌شود",
      ],
      score(answers) {
        const part = (numbers) => sum(pick(answers, numbers));
        const inner = part([2, 6, 9, 11, 15]);
        const attention = part([1, 3, 7, 13, 17]);
        const outer = part([4, 5, 8, 10, 12, 14, 16]);
        const total = inner + attention + outer;
        return {
          score: `نمرهٔ کل: ${fa(total)} از ۳۴`,
          band: total >= 15 ? "۱۵ یا بیشتر؛ احتمال وجود یک اختلال بیشتر است" : "زیر آستانهٔ ۱۵",
          lines: [
            `درون‌سازی‌شده: ${fa(inner)} از ۱۰ — آستانهٔ ۵${inner >= 5 ? " ✓" : ""}`,
            `توجه: ${fa(attention)} از ۱۰ — آستانهٔ ۷${attention >= 7 ? " ✓" : ""}`,
            `برون‌سازی‌شده: ${fa(outer)} از ۱۴ — آستانهٔ ۷${outer >= 7 ? " ✓" : ""}`,
          ],
          note: "این نتیجه غربالگری است، نه تشخیص. آستانه‌های مرجع از نمونه‌های اصلی آمده و در مطالعهٔ ایرانی، نقطهٔ برش زیرمقیاس‌ها حساسیت بالا اما ویژگی پایین داشته است؛ یعنی احتمال مثبت کاذب زیاد است و تفسیر باید با ارزیابی تخصصی انجام شود.",
          source: "منبع: PSC‑17 (Gardner و Kelleher، ۱۹۹۹؛ بر پایهٔ PSC از Jellinek، ۱۹۸۸).",
        };
      },
    },

    crafft: {
      code: "CRAFFT 2.1",
      summary: "شروع پرسش‌نامهٔ نُه‌موردی (حدود دو دقیقه)",
      type: "crafft",
      instructions: "لطفاً همهٔ پرسش‌ها را صادقانه پاسخ دهید؛ پاسخ‌ها محرمانه می‌ماند. اگر به هر سه پرسش نخست «۰» دادید، فقط پرسش ۴ را پاسخ دهید و تمام. اگر به یکی از آن‌ها عدد ۱ یا بیشتر دادید، پرسش‌های ۴ تا ۹ را هم پاسخ دهید. پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      days: [
        "بیش از چند جرعه آبجو، شراب یا هر نوشیدنی الکلی نوشیده‌اید؟",
        "ماری‌جوانا (حشیش، گل، روغن، واکس یا صمغ؛ با کشیدن، ویپ، داب یا در خوراکی) یا ماری‌جوانای مصنوعی مصرف کرده‌اید؟",
        "هر چیز دیگری برای سرخوش‌شدن مصرف کرده‌اید (مانند مواد غیرقانونی، قرص‌ها، داروهای تجویزی یا بدون نسخه، یا چیزهایی که بو می‌کشید، استنشاق می‌کنید، ویپ یا تزریق می‌کنید)؟",
      ],
      yesNo: [
        "آیا هرگز سوار خودرویی شده‌اید که رانندهٔ آن (از جمله خودتان) سرخوش بود یا الکل یا مواد مصرف کرده بود؟",
        "آیا هرگز از الکل یا مواد برای آرام‌شدن، احساس بهتر دربارهٔ خود یا جا افتادن میان جمع استفاده کرده‌اید؟",
        "آیا هرگز الکل یا مواد را وقتی تنها بوده‌اید مصرف کرده‌اید؟",
        "آیا هرگز چیزهایی را که هنگام مصرف الکل یا مواد کرده‌اید فراموش کرده‌اید؟",
        "آیا خانواده یا دوستانتان هرگز به شما گفته‌اند که باید مصرف الکل یا موادتان را کمتر کنید؟",
        "آیا هرگز هنگام مصرف الکل یا مواد دچار دردسر شده‌اید؟",
      ],
      score(result) {
        const anyDays = result.days.some((value) => value > 0);
        const answered = anyDays ? result.yesNo : result.yesNo.slice(0, 1);
        const total = sum(answered);
        const band = total >= 2
          ? "دو امتیاز یا بیشتر؛ نشانهٔ خطر بالاتر که بررسی بیشتر لازم دارد"
          : "کمتر از دو امتیاز";
        return {
          score: `امتیاز CRAFFT: ${fa(total)} از ${fa(answered.length)}`,
          band,
          note: anyDays
            ? "این نتیجه غربالگری است، نه تشخیص. امتیاز ۲ یا بیشتر در راهنمای مرجع نشانهٔ خطر بالاتر است و باید با گفت‌وگوی بالینی و ارزیابی بیشتر سنجیده شود؛ CRAFFT دربارهٔ شدت مصرف یا تشخیص اختلال تصمیم نمی‌گیرد."
            : "این نتیجه غربالگری است، نه تشخیص. با پاسخ صفر به هر سه پرسش بخش الف، فقط پرسش ۴ پرسیده شد؛ اگر در این یک سال مصرفی بوده که در پرسش‌ها نیامده، همان را با متخصص مطرح کنید.",
          source: "منبع: CRAFFT 2.1 (© John R. Knight، MD، بیمارستان کودکان بوستون، ۲۰۲۰؛ CABHRe).",
        };
      },
    },

    asrs6: {
      code: "ASRS‑6",
      summary: "شروع پرسش‌نامهٔ شش‌موردی (حدود یک دقیقه)",
      instructions: "شش پرسش زیر دربارهٔ چگونگی احساس یا رفتار شما در شش ماه گذشته است. برای هر پرسش گزینه‌ای را انتخاب کنید که بیشتر با وضعیت شما در این بازه هم‌خوانی دارد. پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: asrsScale,
      items: [
        "در جمع‌بندی و به‌انجام‌رساندن جزئیات نهایی یک کار، وقتی بخش‌های سخت آن تمام شده، چقدر مشکل دارید؟",
        "وقتی کاری نیازمند نظم و ترتیب است، چقدر برایتان دشوار است که کارها را سر و سامان دهید؟",
        "چقدر در به‌یادآوردن قرارها یا تعهدهایتان مشکل دارید؟",
        "وقتی کاری نیازمند فکر و تمرکز زیاد است، چقدر از شروع‌کردن یا ادامه‌دادن آن پرهیز می‌کنید یا آن را به تعویق می‌اندازید؟",
        "وقتی باید مدت زیادی بنشینید، چقدر بی‌قرار می‌شوید و دست‌ها یا پاهایتان را تکان می‌دهید؟",
        "چقدر احساس می‌کنید بیش از حد فعال هستید یا مجبورید مدام کاری انجام دهید، انگار موتوری شما را به حرکت واداشته است؟",
      ],
      score(answers) {
        const positives = answers.reduce((count, value, index) => {
          const threshold = index < 3 ? 2 : 3;
          return value >= threshold ? count + 1 : count;
        }, 0);
        const high = positives >= 4;
        return {
          score: `موارد مثبت: ${fa(positives)} از ۶`,
          band: high
            ? "الگوی پاسخ‌ها با نشانه‌های ADHD در بزرگسالان سازگار است (۴ مورد مثبت یا بیشتر)"
            : "تعداد موارد مثبت به آستانهٔ ۴ نرسید",
          note: high
            ? "این نتیجه غربالگری است، نه تشخیص. برای بررسی بیشتر، ارزیابی تخصصی با مصاحبهٔ بالینی و بررسی سابقهٔ کودکی توصیه می‌شود؛ نشانه‌های توجه و تمرکز می‌توانند منشأ دیگری مانند خواب، اضطراب یا خلق پایین داشته باشند."
            : "این نتیجه غربالگری است، نه تشخیص. رسیدن نکردن به آستانه، ADHD را رد نمی‌کند؛ اگر نشانه‌ها در کار، درس یا روابط آزارتان می‌دهد، با متخصص مطرح کنید.",
          source: "منبع: ASRS‑v1.1 Screener سازمان جهانی بهداشت (Kessler و همکاران، ۲۰۰۷)؛ نسخهٔ فارسی: Mousavi و همکاران (۲۰۲۰).",
        };
      },
    },

    phq15: {
      code: "PHQ‑15",
      summary: "شروع پرسش‌نامهٔ پانزده‌موردی (حدود سه دقیقه)",
      instructions: "در چهار هفتهٔ گذشته، چقدر از مشکلات زیر آزارتان داده است؟ پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: whenBothered,
      items: [
        "درد معده",
        "درد پشت",
        "درد دست‌ها، پاها یا مفاصل (زانو، شانه و مانند آن)",
        "دردهای قاعدگی یا سایر مشکلات دورهٔ قاعدگی (تنها برای زنان؛ اگر موضوعیت ندارد «اصلاً» را انتخاب کنید)",
        "سردرد",
        "درد قفسهٔ سینه",
        "سرگیجه",
        "غش کردن یا از حال رفتن",
        "احساس تپش قلب یا ضربان سریع قلب",
        "تنگی نفس",
        "درد یا مشکل در رابطهٔ جنسی",
        "یبوست، اسهال یا دل‌روبه‌هم‌خوردگی",
        "تهوع، نفخ یا سوءهاضمه",
        "احساس خستگی یا کمبود انرژی",
        "مشکل در خواب",
      ],
      score(answers) {
        const total = sum(answers);
        let band = "شدت بالا (۱۵ تا ۳۰)";
        if (total <= 4) band = "زیر آستانهٔ خفیف (۰ تا ۴)";
        else if (total <= 9) band = "شدت خفیف (۵ تا ۹)";
        else if (total <= 14) band = "شدت متوسط (۱۰ تا ۱۴)";
        return {
          score: `مجموع امتیاز: ${fa(total)} از ۳۰`,
          band,
          note: "این نتیجه غربالگری است، نه تشخیص. این امتیاز شدت علائم جسمانی را نشان می‌دهد و دربارهٔ علت آن‌ها چیزی نمی‌گوید؛ علائم جسمانی می‌توانند علت پزشکی داشته باشند، پس بررسی پزشکی را کنار نگذارید.",
          source: "منبع: PHQ‑15 (Kroenke و همکاران، ۲۰۰۲)؛ نسخهٔ فارسی: Dadfar و همکاران (۲۰۲۰).",
        };
      },
    },

    pss10: {
      code: "PSS‑10",
      summary: "شروع پرسش‌نامهٔ ده‌موردی (حدود دو دقیقه)",
      instructions: "پرسش‌های زیر دربارهٔ احساس و فکر شما در یک ماه گذشته است. در هر پرسش گزینه‌ای را انتخاب کنید که نشان دهد چقدر آن تجربه را داشته‌اید. پاسخ‌ها در همین مرورگر محاسبه می‌شوند و جایی ذخیره یا ارسال نمی‌شوند.",
      options: pssScale,
      items: [
        "در یک ماه گذشته، چند بار به‌خاطر اتفاقی غیرمنتظره ناراحت یا آزرده شدید؟",
        "چند بار احساس کردید که نمی‌توانید بر چیزهای مهم زندگی خود کنترل داشته باشید؟",
        "چند بار احساس عصبی‌بودن و فشار روانی کردید؟",
        "چند بار از اینکه می‌توانید از عهدهٔ مشکلات شخصی خود برآیید، احساس اطمینان کردید؟",
        "چند بار احساس کردید که امور زندگی بر وفق مراد شما پیش می‌رود؟",
        "چند بار دیدید که نمی‌توانید از عهدهٔ همهٔ کارهایی که باید انجام دهید برآیید؟",
        "چند بار توانستید موارد آزاردهندهٔ زندگی خود را کنترل کنید؟",
        "چند بار احساس کردید که بر اوضاع مسلط هستید؟",
        "چند بار به‌خاطر چیزهایی که بیرون از کنترل شما بود، عصبانی شدید؟",
        "چند بار احساس کردید که مشکلات آن‌قدر روی هم انباشته شده‌اند که نمی‌توانید بر آن‌ها غلبه کنید؟",
      ],
      score(answers) {
        const reverse = [4, 5, 7, 8];
        const total = answers.reduce((acc, value, index) => acc + (reverse.includes(index + 1) ? 4 - value : value), 0);
        let band = "استرس ادراک‌شدهٔ بالا (۲۷ تا ۴۰)";
        if (total <= 13) band = "استرس ادراک‌شدهٔ پایین (۰ تا ۱۳)";
        else if (total <= 26) band = "استرس ادراک‌شدهٔ متوسط (۱۴ تا ۲۶)";
        return {
          score: `مجموع امتیاز: ${fa(total)} از ۴۰`,
          band,
          note: "این نتیجه غربالگری است، نه تشخیص. استرس ادراک‌شده به شرایط زندگی و رویدادهای اخیر وابسته است؛ امتیاز بالا نشانهٔ تشخیص اختلال اضطراب یا افسردگی نیست و امتیاز پایین هم به معنای نبود فشار روانی در همهٔ ابعاد زندگی نیست.",
          source: "منبع: مقیاس استرس ادراک‌شدهٔ کوهن (Cohen و همکاران، ۱۹۸۳)؛ نسخهٔ فارسی: Maroufizadeh و همکاران (۲۰۱۴).",
        };
      },
    },
  };

  const makeInput = (name, value, type) => {
    const input = document.createElement("input");
    input.type = type || "radio";
    input.name = name;
    input.value = String(value);
    return input;
  };

  const buildChoice = (toolId, index, option) => {
    const label = document.createElement("label");
    label.className = "screen-option";
    const input = makeInput(`${toolId}-${pad(index)}`, option.value);
    const text = document.createElement("span");
    text.textContent = option.label;
    label.append(input, text);
    return { label, input };
  };

  const buildStandardForm = (tool, toolId) => {
    const form = document.createElement("form");
    form.className = "screen-form";
    form.noValidate = true;

    const instructions = document.createElement("p");
    instructions.className = "screen-instructions";
    instructions.textContent = tool.instructions;
    form.append(instructions);

    tool.items.forEach((item, index) => {
      const fieldset = document.createElement("fieldset");
      fieldset.className = "screen-item";
      const legend = document.createElement("legend");
      legend.textContent = `${fa(index + 1)}. ${item}`;
      const options = document.createElement("div");
      options.className = "screen-options";
      tool.options.forEach((option) => {
        const { label } = buildChoice(toolId, index, option);
        options.append(label);
      });
      fieldset.append(legend, options);
      form.append(fieldset);
    });

    return form;
  };

  const buildCrafftForm = (tool, toolId) => {
    const form = document.createElement("form");
    form.className = "screen-form";
    form.noValidate = true;

    const instructions = document.createElement("p");
    instructions.className = "screen-instructions";
    instructions.textContent = tool.instructions;
    form.append(instructions);

    const daysWrap = document.createElement("div");
    daysWrap.className = "screen-days";
    tool.days.forEach((question, index) => {
      const fieldset = document.createElement("fieldset");
      fieldset.className = "screen-item";
      const legend = document.createElement("legend");
      legend.textContent = `${fa(index + 1)}. در دوازده ماه گذشته، ${question}`;
      const row = document.createElement("div");
      row.className = "screen-options screen-options--days";
      const input = makeInput(`${toolId}-days-${pad(index)}`, "");
      input.type = "number";
      input.min = "0";
      input.max = "365";
      input.inputMode = "numeric";
      input.placeholder = "۰";
      input.setAttribute("aria-label", "تعداد روزها؛ اگر هیچ، صفر");
      const unit = document.createElement("span");
      unit.className = "screen-days-unit";
      unit.textContent = "روز";
      row.append(input, unit);
      fieldset.append(legend, row);
      daysWrap.append(fieldset);
    });
    form.append(daysWrap);

    const yesNo = tool.yesNo.map((question, index) => {
      const fieldset = document.createElement("fieldset");
      fieldset.className = "screen-item";
      fieldset.dataset.crafftFollow = index === 0 ? "always" : "follow";
      const legend = document.createElement("legend");
      legend.textContent = `${fa(index + 4)}. ${question}`;
      const options = document.createElement("div");
      options.className = "screen-options";
      [{ label: "خیر", value: 0 }, { label: "بله", value: 1 }].forEach((option) => {
        const label = document.createElement("label");
        label.className = "screen-option";
        const input = makeInput(`${toolId}-q${index + 4}`, option.value);
        const text = document.createElement("span");
        text.textContent = option.label;
        label.append(input, text);
        options.append(label);
      });
      fieldset.append(legend, options);
      return fieldset;
    });
    yesNo.forEach((fieldset) => form.append(fieldset));
    form.dataset.crafft = "1";
    return form;
  };

  const buildResult = (result) => {
    const fragment = document.createDocumentFragment();

    const score = document.createElement("p");
    score.className = "screen-result-score";
    score.textContent = result.score;
    fragment.append(score);

    const band = document.createElement("p");
    band.className = "screen-result-band";
    band.textContent = result.band;
    fragment.append(band);

    if (result.lines) {
      const list = document.createElement("ul");
      list.className = "screen-result-list";
      result.lines.forEach((line) => {
        const item = document.createElement("li");
        item.textContent = line;
        list.append(item);
      });
      fragment.append(list);
    }

    if (result.alert) {
      const alert = document.createElement("div");
      alert.className = "screening-alert";
      const title = document.createElement("strong");
      title.textContent = result.alert.title;
      const body = document.createElement("p");
      body.textContent = result.alert.body;
      alert.append(title, body);
      fragment.append(alert);
    }

    const note = document.createElement("p");
    note.className = "screen-result-note";
    note.textContent = result.note;
    fragment.append(note);

    const source = document.createElement("p");
    source.className = "screen-result-source";
    source.textContent = result.source;
    fragment.append(source);

    return fragment;
  };

  const readStandard = (form, tool, toolId) => {
    const answers = [];
    let firstMissing = null;
    for (let index = 0; index < tool.items.length; index += 1) {
      const name = `${toolId}-${pad(index)}`;
      const checked = form.querySelector(`input[name="${name}"]:checked`);
      if (!checked && !firstMissing) firstMissing = form.querySelector(`input[name="${name}"]`);
      answers.push(checked ? Number(checked.value) : null);
    }
    return { answers, firstMissing };
  };

  const readDays = (form, toolId) => {
    const days = [];
    for (let index = 0; index < 3; index += 1) {
      const input = form.querySelector(`input[name="${toolId}-days-${pad(index)}"]`);
      const raw = input && input.value !== "" ? Number(input.value) : 0;
      days.push(Number.isFinite(raw) && raw > 0 ? raw : 0);
    }
    return days;
  };

  const readCrafft = (form, toolId) => {
    const days = readDays(form, toolId);
    const anyDays = days.some((value) => value > 0);
    const yesNo = [];
    let firstMissing = null;
    const count = anyDays ? 6 : 1;
    for (let index = 0; index < count; index += 1) {
      const name = `${toolId}-q${index + 4}`;
      const checked = form.querySelector(`input[name="${name}"]:checked`);
      if (!checked && !firstMissing) firstMissing = form.querySelector(`input[name="${name}"]`);
      yesNo.push(checked ? Number(checked.value) : null);
    }
    return { result: { days, yesNo }, firstMissing };
  };

  mounts.forEach((mount) => {
    const toolId = mount.dataset.screener;
    const tool = TOOLS[toolId];
    if (!tool) return;

    const summary = document.createElement("summary");
    summary.textContent = tool.summary;

    const form = tool.type === "crafft" ? buildCrafftForm(tool, toolId) : buildStandardForm(tool, toolId);

    const actions = document.createElement("div");
    actions.className = "screen-actions";
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "button button--primary";
    submit.textContent = "دیدن نتیجه";
    const reset = document.createElement("button");
    reset.type = "reset";
    reset.className = "button button--secondary";
    reset.textContent = "پاک‌کردن پاسخ‌ها";
    actions.append(submit, reset);

    const result = document.createElement("div");
    result.className = "screen-result";
    result.setAttribute("role", "status");
    result.setAttribute("aria-live", "polite");
    result.hidden = true;

    form.append(actions, result);

    const details = document.createElement("details");
    details.className = "screen-tool";
    details.append(summary, form);
    mount.append(details);

    const follow = form.querySelectorAll('[data-crafft-follow="follow"]');
    const toggleFollow = () => {
      const days = readDays(form, toolId);
      const anyDays = days.some((value) => value > 0);
      follow.forEach((fieldset) => {
        fieldset.hidden = !anyDays;
        if (!anyDays) {
          fieldset.querySelectorAll("input").forEach((input) => { input.checked = false; });
        }
      });
    };

    form.addEventListener("input", (event) => {
      if (tool.type === "crafft" && event.target && event.target.type === "number") toggleFollow();
    });
    form.addEventListener("change", () => {
      if (result.dataset.state !== "complete") {
        result.hidden = true;
        result.textContent = "";
        delete result.dataset.state;
      }
    });
    form.addEventListener("reset", () => {
      window.setTimeout(() => {
        result.hidden = true;
        result.textContent = "";
        delete result.dataset.state;
        if (tool.type === "crafft") toggleFollow();
      }, 0);
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const read = tool.type === "crafft" ? readCrafft(form, toolId) : readStandard(form, tool, toolId);
      if (read.firstMissing) {
        result.dataset.state = "incomplete";
        result.textContent = "برای دیدن نتیجه، به همهٔ پرسش‌ها پاسخ دهید.";
        result.hidden = false;
        read.firstMissing.focus();
        return;
      }
      const outcome = tool.type === "crafft" ? tool.score(read.result) : tool.score(read.answers);
      result.dataset.state = "complete";
      result.textContent = "";
      result.append(buildResult(outcome));
      result.hidden = false;
    });

    if (tool.type === "crafft") toggleFollow();
  });
})();
