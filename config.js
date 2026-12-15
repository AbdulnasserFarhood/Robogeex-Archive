// ================================================
//  ملف الإعدادات: هذا هو الملف الذي تعدّله عادةً
//  عدّل النصوص بين علامات ` `
// ================================================
globalThis.CONFIG = {

  title: `ذاكرة روبوغيكس -RoboGeex Memory`,
  subtitle: `ذاكرة الأكاديمية: فعالياتنا وإنجازاتنا ومشاريع طلابنا منذ 2020`,
  footer: `RoboGeex Academy`,

  // التاريخ يُحسب بتوقيت لبنان
  timeZone: `Asia/Beirut`,

  // التصنيف تلقائي: أول تصنيف يجد إحدى كلماته في نص المنشور يأخذه
  // أضف كلمات أو تصنيفات كما تريد، والترتيب مهم
  categories: [
    { id: `contest`, label: `مسابقات`,          icon: `trophy`, words: [`first global`, `fgc`, `fgcincheon2026`, `technogeex`, `تكنوغيكس`, `teamlebanon`, `team lebanon`, `مسابقة`, `مسابقات`, `بطولة`, `كأس العرب`, `كأس_العرب`, `اولمبياد`, `سومو`, `تحدي الذكاء`, `challenge`, `robogeexaichallenge2025`, `competition`, `olympiad`, `hackathon`, `arc 8`, `arc 9`, `make:able`, `makeable`, `world record`] },
    { id: `fusion`,  label: `Fusion 360`,       icon: `cube`,   words: [`fusion 360`, `fusion`, `فيوجن`] },
    { id: `clubs`,   label: `نوادي ومخيمات`,    icon: `people`, words: [`نادي`, `مخيم`, `innovation club`, `innovation lab`, `bootcamp`, `robolingo`, `روبولينغو`, `summer club`, `صيف الابتكار`, `camp`] },
    { id: `talks`,   label: `محاضرات ولقاءات`,  icon: `note`,   words: [`محاضرة`, `محاضرتي`, `ندوة`, `ويبينار`, `جلسة حوارية`, `الجلسة الحوارية`, `جلسة مجانية`, `مقابلة`, `لقاء أكاديمية`, `webinar`, `seminar`, `lecture`] },
    { id: `events`,  label: `فعاليات وشراكات`,  icon: `horn`,   words: [`معرض`, `مؤتمر`, `مهرجان`, `ريادة الأعمال`, `شراكة`, `من البقاع إلى العالمية`, `تشرف`, `بزيارة`, `texpo`, `10xict`, `gew`, `gew2026`, `wsa`, `world summit`, `web summit`, `conference`, `exhibition`, `gess`, `bett`, `schooltec`, `job fair`, `technology fair`, `partnership`, `sponsor`, `delighted to participate`, `honored to welcome`] },
    { id: `courses`, label: `دورات وورش`,       icon: `book`,   words: [`دورة`, `دورات`, `ورشة`, `ورش`, `الحصة التجريبية`, `workshop`, `course`, `training`, `diploma`] },
    { id: `facts`,   label: `معلومات واقتباسات`, icon: `bulb`,  words: [`هل تعلم`, `did you know`, `do you know`, `facts`, `fact`, `quotes`, `quote`] },
    { id: `robots`,  label: `روبوتات ومشاريع`,  icon: `robot`,  words: [`rgx`, `روبوت`, `مشروع`, `مشاريع`, `طباعة ثلاثية`, `arduino`, `micro:bit`, `robot`, `project`, `makerspace`] },
    { id: `days`,    label: `مناسبات`,          icon: `star`,   words: [`الاستقلال`, `رمضان`, `مبارك`, `عيد الأم`, `عيد المعلم`, `المولد النبوي`, `كل عام`, `independence day`, `teachersday`, `happy new`] }
  ],
  otherLabel: `منشورات أخرى`,

  // لإخفاء منشور من الأرشيف: ضع رقمه هنا (postId من ملف Apify)
  // مثال: hidden: [`123456789`, `987654321`]
  hidden: [],

  // عدد الصور المحفوظة لكل منشور، وعرض الصورة بالبكسل
  maxImages: 6,
  imageWidth: 1000,

  // أقصى حجم لكل الفيديوهات المحفوظة معاً (MB). الأقصر يُحفظ أولاً
  maxVideoMB: 750
};
