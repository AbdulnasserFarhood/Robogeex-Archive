// ================================================
//  إنجازاتنا: كل سطر إنجاز مربوط بالمنشور الذي يوثّقه
//  post  = رقم المنشور (آخر رقم في رابطه داخل الموقع). السنة والصورة تأتيان منه
//  type  = gold | silver | bronze | award | record | patent | nominee
//  star  = true لبطاقة كبيرة.   photo = رقم الصورة داخل المنشور (1 افتراضياً)
//  focus = الجزء الظاهر من الصورة، مثل `100% 50%` لليمين و `0% 50%` لليسار
//  لحذف إنجاز: احذف سطره. لإضافة إنجاز: انسخ سطراً وعدّله
// ================================================
globalThis.ACHIEVEMENTS = [
  { post: `1611389017679399`, type: `nominee`, title: `مرشّح لبنان الوطني لجوائز القمة العالمية WSA 2026`, text: `عن RGX Emulator في فئة التعلّم والتعليم.` },
  { post: `1545368980948070`, type: `bronze`, star: true, title: `برونزية جائزة لجنة التحكيم في FIRST Global Challenge 2026`, text: `كوريا الجنوبية. الفريق العربي الوحيد ضمن أفضل خمس فرق في فئة البحث التكنولوجي.` },
  { post: `1451478233670479`, type: `gold`, title: `ثلاثة مراكز أولى في Make:able Challenge 2026`, text: `فريق Innovaaxis عن التصميم التكراري والطباعة ثلاثية الأبعاد، وفريق BHM عن أفضل عرض للتعاطف.` },

  { post: `1260097399475231`, type: `nominee`, title: `RoboGeex AI Challenge ضمن أفضل 10 في جوائز GESS 2025`, text: `من بين أكثر من 1000 مشاركة، في فئة Best Wellbeing Initiative for Students or Staff.` },
  { post: `1251809410304030`, focus: `100% 60%`, type: `bronze`, star: true, title: `برونزية جائزة ألبرت أينشتاين للتميّز الدولي`, text: `فريق لبنان TechnoGeex في FIRST Global Challenge 2025، باناما.` },
  { post: `1158840486267590`, type: `award`, title: `خمس جوائز في Make:able Challenge 2025`, text: `ثلاث لفرق روبوغيكس: VIVID وTALKABOO وH&T Innovation، واثنتان لفرق الشركاء: Creovate وHope Builder.` },

  { post: `1000468145438159`, type: `award`, star: true, title: `ضمن أفضل 5% من مؤسسات STEM في العالم`, text: `تصنيف Best in STEM للعام 2024-2025 من STEM.org Accreditation.` },
  { post: `966125918872382`, type: `gold`, title: `ذهبية جائزة رجاء الشرقاوي للإنجاز الشجاع`, text: `FIRST Global Challenge 2024، أثينا. تمثيل لبنان رغم الظروف الصعبة.` },
  { post: `919123720239269`, type: `gold`, title: `ثلاث جوائز في Make:able Challenge 2024`, text: `أفضل عرض للتعاطف وأفضل فكرة إبداعية لفريقَي TechnoGeex، وجائزة لفريق الشريك ATIC. من بين أكثر من 500 فريق.` },
  { post: `902696441881997`, photo: 5, type: `gold`, title: `ذهب وفضة وبرونز في WRO 2024`, text: `المركز الأول في RoboSports، والثاني في RoboMission Junior، والثالث في RoboMission Senior.` },
  { post: `850229380462037`, type: `gold`, title: `المركز الأول في البرمجة في ARC 9، وفضية المعرض الوطني للعلوم`, text: `فئة سباق الروبوت في ARC 9، وفئة علوم الصحة والحياة في المعرض الوطني الحادي والعشرين.` },
  { post: `820148140136828`, photo: 2, type: `patent`, title: `براءتا اختراع لمنتجَين من البقاع`, text: `مجموعة RGX Electronics والروبوت السلحفاة Ziggy.` },

  { post: `725563026262007`, type: `gold`, star: true, title: `المركز الأول عالمياً في تجربة التكنولوجيا الجديدة`, text: `FIRST Global Challenge 2023، سنغافورة. الميدالية الذهبية من بين 190 فريقاً.` },
  { post: `725125692972407`, type: `gold`, title: `ذهبيتان في معرض بيروت الدولي للابتكار BIIS`, text: `الروبوت السلحفاة Ziggy من فريق الأكاديمية، وآلة تغليف الشوكولا من Ammar Machinery، راعي الأكاديمية.` },
  { post: `681926057292371`, type: `bronze`, title: `المركز الثالث في WRO 2023`, text: `فريق TechnoGeex في فئة Senior، جامعة الروح القدس الكسليك.` },
  { post: `636009418550702`, photo: 3, type: `record`, title: `مشاركة في رقم قياسي عالمي`, text: `أكثر من 150 روبوتاً رفعت العلم اللبناني معاً، بالتعاون مع 3Poli Robotics وفرق من مختلف المناطق.` },
  { post: `631297322355245`, photo: 2, type: `award`, title: `جائزة أفضل تصميم في ARC 8`, text: `فريق Tech Taktix.` },
  { post: `590316179786693`, type: `gold`, star: true, title: `أبطال العالم في FIRST Global RoboCo Challenge 2023`, text: `الميدالية الذهبية والمركز الأول على العالم لفريق TechnoGeex.` },

  { post: `630050368785790`, type: `award`, star: true, title: `جائزتان دوليتان من أول مشاركة عالمية`, text: `جائزة السلامة وجائزة التواصل الاجتماعي في FIRST Global Challenge 2022، جنيف.` }
];
