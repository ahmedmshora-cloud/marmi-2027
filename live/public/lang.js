// The public pages in English, beside the Arabic. The pages are written once, in Arabic, and every word passes through here on its way to the screen. Names of people and teams come from the committee's own list, as each is written on the identity card, and are kept on the server with the results, never in this file. A name that is not on the list, a ring and a bird stay as they were written.
// Used by the pages, by the server for the calendar file, and by the tests.
import { fold } from './seasons.js';
const root = globalThis.document?.documentElement;
export const EN = root?.lang === 'en', WAY = EN ? -1 : 1; // WAY: in which direction the pages and the rows go on. In Arabic the next one lies to the left.
const DAYS = { 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday' };
const MONTHS = { 'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May', 'يونيو': 'June', 'يوليو': 'July', 'أغسطس': 'August', 'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December' };

// The falcons, as they are written after the age. The longer names come first.
const BIRDS = [['جير شاهين وجير تبع', 'Gyr Shaheen & Gyr Taba'], ['الجير والقرموشة', 'Gyr & Qarmousha'], ['جير شاهين', 'Gyr Shaheen', 'gyrfalcon × peregrine'], ['جير قرموشة', 'Gyr Qarmousha'], ['جير تبع', 'Gyr Taba'], ['الجير', 'Gyr', 'gyrfalcon'], ['جير', 'Gyr', 'gyrfalcon'], ['شاهين', 'Shaheen', 'peregrine'], ['حر', 'Hurr', 'saker'], ['قرموشة', 'Qarmousha'], ['تبع', 'Taba']];
const AGES = { 'فرخ': ['Farkh', 'first-year'], 'قرناس': ['Qarnas', 'moulted adult'] };
const HOME = 'Locally Bred';
// «فرخ جير شاهين»: [Farkh Gyr Shaheen, first-year gyrfalcon × peregrine]. null: not a falcon.
function bird(s) {
  let age = ['', ''], home = false; s = s.replace(/^(فرخ|قرناس)(?: |$)/, (_, a) => { age = AGES[a]; return ''; }).replace(/ ?إنتاج محلي$/, () => { home = true; return ''; });
  const b = s ? BIRDS.find(x => x[0] === s) : ['', '', '']; if (!b || !s && !age[0]) return null;
  return [[age[0], b[1]].filter(Boolean).join(' ') + (home ? (s ? ', ' : ' ') + HOME : ''), [age[1], b[2] || (b[1] ? '' : 'falcon')].filter(Boolean).join(' ') + (home ? ', locally bred' : '')];
}
const LURE = 'speed race to the lure';
const COMPS = {
  'هدد التحدي': ['Hadad Al Tahaddi', 'Falcon vs pigeon challenge'], 'الطلع': ['Al Talaa', 'Falcon vs houbara hunt'], 'الدعو المحلي': ["Local Da'o", 'Falcon ' + LURE], 'الدعو الدولي': ["International Da'o", 'Falcon ' + LURE], 'الدعو الدولي والنخبة': ["International Da'o & Elite", 'Falcon ' + LURE], 'شوط النخبة': ['Elite Round', 'The best falcons of the ' + "Da'o"],
  'سباق السلوقي': ['Saluki Race'], 'سباق السلوقي ذكور': ['Saluki Race – Males'], 'سباق السلوقي إناث': ['Saluki Race – Females'], 'سباق السلوقي العربي': ['Saluki Race – Arabian Saluki'], 'الصقار الواعد': ['Promising Falconer', 'Young falconers'], 'المزاين': ['Al Mazayen', 'Falcon beauty contest'],
  'المزاين الحر الوحش الأبيض والأشقر': ['Al Mazayen – Wild Hurr, White & Blond', 'Beauty contest for wild saker falcons'], 'المزاين الحر الوحش الأسود والأدهم': ['Al Mazayen – Wild Hurr, Black & Dark', 'Beauty contest for wild saker falcons'],
  'دعو فرخ إنتاج محلي - كل الفئات': ["Da'o – Farkh Locally Bred, All Categories", 'First-year falcons, locally bred, ' + LURE], 'فرخ إنتاج محلي - كل الفئات': ['Farkh Locally Bred, All Categories'],
  // The parts of the programme, as the festival writes them.
  'تصفيات سباق السلوقي': ['Saluki Race – Qualifying Rounds'], 'نهائي سباق السلوقي': ['Saluki Race – Final'], 'نهائي الدعو دولي': ["International Da'o – Final"], 'نهائي الدعو الدولي': ["International Da'o – Final"], 'نهائي الدعو محلي (كل الفئات)': ["Local Da'o – Final, All Categories"], 'نهائي الدعو المحلي (كل الفئات)': ["Local Da'o – Final, All Categories"], 'شوط النخبة (محلي)': ['Elite Round (Local)'], 'نهائي هدد التحدي': ['Hadad Al Tahaddi – Final'], 'نهائي الطلع': ['Al Talaa – Final'], 'نصف نهائي الطلع': ['Al Talaa – Semi-final'],
};
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// [name, what it is], or null when it is not a competition.
function comp(s) {
  if (Object.hasOwn(COMPS, s)) return COMPS[s]; const m = s.match(/^(دعو|الدعو الدولي|الصقار الواعد) (.+)$/), b = m && bird(m[2]); if (!b) return null;
  return m[1] === 'الصقار الواعد' ? ['Promising Falconer – ' + b[0], 'Young falconers'] : [(m[1] === 'دعو' ? "Da'o – " : "International Da'o – ") + b[0], b[1] ? cap(b[1]) + ', ' + LURE : 'Falcon ' + LURE];
}

const nth = { 'الأول': '1st', 'الثاني': '2nd', 'الثالث': '3rd' }, s = n => +n === 1 ? '' : 's';
// Whole words and sentences. A space at either end belongs to a sentence that is put together from pieces.
const WORDS = {
  'مرمي': 'Marmi', 'مرمي، الصفحة الرئيسية': 'Marmi, home page', 'مرمي، مهرجان قطر الدولي للصقور والصيد': 'Marmi, The Qatar International Falcon & Hunting Festival', 'أقسام الموقع': 'Pages of the site', 'بتوقيت الدوحة': 'Doha time', 'مباشر': 'Live', 'جارٍ الاتصال': 'Connecting',
  'القرعة': 'Draw', 'النتائج': 'Results', 'الجدول': 'Schedule', 'الأبطال': 'Champions', 'الإحصائيات': 'Statistics', 'بث مباشر': 'Live',
  'الفترة الصباحية': 'Morning Session', 'الفترة المسائية': 'Evening Session', 'صباحية': 'Morning', 'مسائية': 'Evening', 'نهائي': 'Final', 'اليوم': 'Today', 'غدًا': 'Tomorrow', 'الساعة 5 فجرا': '5:00 AM', 'الساعة 11 صباحا': '11:00 AM',
  'أحد': 'Sun', 'اثنين': 'Mon', 'ثلاثاء': 'Tue', 'أربعاء': 'Wed', 'خميس': 'Thu', 'جمعة': 'Fri', 'سبت': 'Sat', 'يوم': 'Days', 'ساعة': 'Hours', 'دقيقة': 'Minutes', 'ثانية': 'sec', 'درجة': 'points',
  // The draw and the search
  'الحجل': 'Ring No.', 'الشريحة': 'Chip No.', 'اسم الطير': 'Falcon Name', 'المجموعة': 'Group', 'الترتيب': 'Order', 'المسابقة': 'Competition', 'كل المسابقات': 'All competitions', 'مجموعات اليوم': "Today's groups", 'ابحث عن موعدك': 'Find your turn', 'الاسم أو الحجل أو الشريحة': 'Name, ring or chip number',
  'يمكنك البحث أيضًا باسم الطير أو المسابقة أو المجموعة أو التاريخ، مثل: المجموعة 4، أو 2 يناير.': 'Names are written in Arabic. You can also search by falcon name, competition, group or date, for example: Group 4, or 2 January.', 'تظهر القرعة هنا بعد إعلانها.': 'The draw appears here once it is announced.', 'لا توجد نتيجة. جرّب جزءًا من الاسم أو آخر أرقام الشريحة.': 'No results found. Try part of the name in Arabic, or the last digits of the chip.', 'عدد النتائج: ': 'Results found: ', 'الانطلاق ': 'Starts ', 'متى دورك؟': 'My turn?', 'متى دورك؟ ابحث عن موعدك': 'When is your turn? Find it',
  // The kept names
  'موعدي': 'My Turn', 'مواعيدي': 'My Turns', 'احفظ موعدي': 'Save my turn', 'أضفه إلى مواعيدي': 'Add to my turns', 'محفوظ في موعدي': 'Saved in My Turn', 'حفظت 8 أسماء، أزل اسمًا لتضيف غيره': 'You have saved 8 names. Remove one to add another', 'الأسماء المحفوظة': 'Saved names', 'لا موعد': 'No turn', 'إضافة اسم آخر': 'Add another name', 'إزالة هذا الاسم': 'Remove this name', 'إزالة': 'Remove', 'دورك': 'Your turn', 'باقي على دورك': 'Time until your turn', 'أضفه إلى تقويم جوالك': 'Add to phone calendar', 'لك موعد آخر': 'You have 1 more turn', 'لك موعدان آخران': 'You have 2 more turns',
  'انتهت مواعيدك المعلنة. إذا تأهلت يظهر موعدك الجديد هنا.': 'Your announced turns are over. If you qualify, your new turn appears here.', 'لا يوجد موعد معلن بهذا الاسم الآن.': 'There is no announced turn under this name now.', 'يومان': '2 days',
  // The schedule
  'أيام المهرجان': 'Days of the festival', 'يظهر الجدول هنا بعد إعلانه.': 'The schedule appears here once it is announced.', 'يُعلن عن موعدي نصف نهائي الطلع ونهائي الطلع بعد انتهاء التصفيات.': 'The dates of the Al Talaa semi-final and final are announced after the qualifying rounds.', 'مسابقات اليوم': "Today's competitions", 'لا توجد مسابقات اليوم.': 'No competitions today.', 'آخر نتيجة': 'Latest result', 'تظهر هنا لحظة إعلانها.': 'It appears here the moment it is announced.', 'شاهد الأبطال': 'See the champions', 'اليوم ': 'Day ',
  // The results
  'متأهل': 'Qualified', 'انتهت': 'Finished', 'جارية الآن': 'In Progress', 'لا يوجد متأهلون في هذه المجموعة': 'Nobody qualified from this group', 'لم تُعلن نتائج بعد': 'No results announced yet', 'تظهر النتائج هنا لحظة إعلانها': 'Results appear here the moment they are announced', 'بانتظار أول نتيجة': 'Waiting for the first result', 'لم تُعلن نتائج لهذا اليوم': 'No results were announced for this day', 'نتائج اليوم حسب المسابقة': 'Results of the day by competition', 'لا توجد مسابقات في هذا اليوم.': 'No competitions on this day.', 'اختر اليوم لعرض نتائجه.': 'Choose a day to see its results.', 'جارٍ تحميل النتائج': 'Loading results', 'جارٍ التحميل': 'Loading',
  // The news
  'قريبًا': 'Coming soon', 'أخبار اليوم': "Today's News", 'أخبار مرمي': 'Marmi News', 'إيقاف الشريط': 'Stop the news', 'تشغيل الشريط': 'Play the news',
  // The champions
  'السنة': 'Year', 'نوع البطولة': 'Championship', 'كل البطولات': 'All championships', 'ابحث باسم المشارك أو الفريق': 'Search by participant or team, in Arabic', 'لا يوجد فائز بهذا الاسم في السنوات المسجلة.': 'No winner under this name in the recorded years.', 'سيارة لكزس': 'Lexus car', 'فائز في النهائي': 'Won in the final', 'فاز أيضًا في النهائي': 'Also won in the final', 'الفائز بسيارة لكزس': 'Lexus Car Winner', 'الفائزان بسيارتي لكزس': 'Lexus Car Winners', 'الفائزون بسيارات لكزس': 'Lexus Car Winners', 'المتأهلون للنهائي': 'Qualified for the Final',
  'مراكز تتويج': 'podium places', ' بطولة، و': ' championships and ', ' مركز تتويج': ' podium places', ' طيرًا مع ': ' falcons with ', ' مشاركًا': ' participants', ' مشاركين': ' participants', ' مجموعة': ' groups', ' مجموعات': ' groups', 'طير متأهل للنهائي': 'falcon qualified for the final',
  'تظهر أسماء الأبطال هنا مع إعلان النهائيات.': 'The champions appear here as the finals are announced.', 'الكؤوس في انتظار أصحابها. يظهر كل بطل هنا فور إعلان نتيجة النهائي.': 'The cups are waiting for their owners. Each champion appears here as soon as the final is announced.', 'لم تُسجَّل نتائج هذه السنة بعد.': 'The results of this year have not been recorded yet.',
  'لا توجد نتيجة بهذا الرمز': 'No result under this code', 'لم نجد هذه النتيجة على الموقع الرسمي، فلا تعتمد على البطاقة التي وصلتك.': 'This result is not on the official site, so do not rely on the card you received.', 'نتيجة رسمية من موقع مرمي': 'Official result from Marmi', 'قارن الاسم والمركز والنتيجة بالبطاقة التي وصلتك.': 'Compare the name, the place and the result with the card you received.', 'كل الأبطال': 'All champions',
  // The statistics
  'عدد الطيور المسجلة كل سنة': 'Falcons registered each year', 'مجموع الفئات السبع المشتركة كل سنة': 'Total of the seven shared categories each year', 'عدد المشاركات كل سنة': 'Entries each year', 'لا توجد إحصائيات كافية بعد.': 'There are not enough statistics yet.', 'مشاركة': 'entries', 'طيرًا مسجلًا': 'registered falcons', 'طيور مسجلة': 'registered falcons', 'جنسيات المشاركين': 'Participants by country', 'قطر': 'Qatar', 'الإمارات': 'UAE', 'السعودية': 'Saudi Arabia', 'الكويت': 'Kuwait', 'باقي الدول': 'Other countries', 'باقي الدول: ': 'Other countries: ', 'نسبة الحضور': 'Attendance rate', 'حضر ': 'Attended: ', ' من ': ' of ', 'مجموع البطولات المشتركة': 'Total of the shared championships', 'إجمالي المشاركات': 'Total entries', 'من المشاركات': 'of entries', 'إعادة العرض': 'Play again',
  'هدد التحدي، والطلع، والدعو المحلي بسبع فئات، والسلوقي. النسبة على البطولات الموجودة في كل السنوات.': "Hadad Al Tahaddi, Al Talaa, Local Da'o in seven categories, and Saluki. The rate covers the championships held in every year.", 'العربي': 'Arabian Saluki', 'ذكور': 'Males', 'إناث': 'Females',
  // The broadcast
  'برنامج اليوم': "Today's programme", 'البرنامج القادم': 'Next programme', 'المباشر': 'Stream', 'البث لم يبدأ': 'The stream has not started', 'يظهر البث هنا أول ما يبدأ.': 'The stream appears here as soon as it starts.', 'شاهد البث': 'Watch live', 'مباشر الآن': 'Live now', 'البث المباشر لمهرجان مرمي': 'Marmi Festival live stream', 'يفتح البث في صفحة المهرجان.': "The stream opens on the festival's page.", 'إنستجرام': 'Instagram', 'يوتيوب': 'YouTube', 'تيك توك': 'TikTok', 'فيسبوك': 'Facebook', 'إكس': 'X', 'سناب شات': 'Snapchat',
  // The moment of victory and the card
  'نتيجة الآن': 'Result just in', 'شارك الفوز على واتساب': 'Share the win on WhatsApp', 'إغلاق': 'Close', 'شارك': 'Share', 'بطاقة الفائز': 'Winner Card', 'جارٍ تجهيز البطاقة': 'Preparing the card', 'أرسل البطاقة': 'Send the card', 'اختر واتساب من القائمة التي تظهر.': 'Choose WhatsApp from the list that appears.', 'احفظ الصورة': 'Save image', 'أو أرسل النتيجة نصًا على واتساب': 'Or send the result as text on WhatsApp', 'أرسل النتيجة على واتساب': 'Send the result on WhatsApp', 'امسح الرمز لعرض النتيجة': 'Scan to view the result', 'امسح الرمز': 'Scan the code', 'لعرض النتيجة على الموقع': 'to view the result on the site',
  // The phone
  'أضف مرمي إلى شاشة جوالك': 'Add Marmi to your home screen', 'إضافة مرمي إلى شاشة الجوال': 'Add Marmi to your home screen', 'مرمي على شاشة جوالك': 'Marmi on your home screen', 'النتائج بلمسة واحدة': 'Results in one tap', 'إضافة': 'Add', 'اترك للتحديث': 'Release to refresh', 'اسحب للتحديث': 'Pull to refresh', 'جارٍ التحديث': 'Refreshing', 'أحدث البيانات أمامك': 'You have the latest', 'لا يوجد اتصال، حاول مرة أخرى': 'No connection, try again', 'التالي': 'Next', 'السابق': 'Previous',
  'قرعة مرمي 2027 ونتائجه لحظة إعلانها.': 'The Marmi 2027 draw, and its results the moment they are announced.', 'دخول اللجنة': 'Committee sign-in', 'تجربة خاصة: الموقع مغلق ولا يراه الجمهور. ': 'Private trial: the site is closed to the public. ', 'شاشة الإدخال': 'Entry screen', 'لا يوجد موعد قادم بهذا الاسم': 'No coming turn under this name',
};
const unit = { 'يوم': 'day', 'ساعة': 'hour', 'ساعات': 'hour', 'دقيقة': 'minute', 'دقائق': 'minute', 'أيام': 'day', 'يومًا': 'day' }, ONE = { 'يوم': '1 day', 'ساعة': '1 hour', 'دقيقة': '1 minute', 'يومان': '2 days', 'ساعتان': '2 hours', 'دقيقتان': '2 minutes' };
const span = x => ONE[x] || x.replace(/^(\d+) (\S+)$/, (_, n, u) => `${n} ${unit[u]}s`);
// Sentences with something in them. Each stands for the whole text, from beginning to end.
const day = Object.keys(DAYS).join('|'), month = Object.keys(MONTHS).join('|');
const FORMS = [
  [new RegExp(`^(${day})$`), d => DAYS[d]], [new RegExp(`^(\\d{1,2}) (${month})( \\d{4})?$`), (n, m, y = '') => `${n} ${MONTHS[m]}${y}`], [new RegExp(`^(${day}) (\\d{1,2}) (${month})( \\d{4})?$`), (d, n, m, y = '') => `${DAYS[d]} ${n} ${MONTHS[m]}${y}`], [new RegExp(`^(${month}) (\\d{4})$`), (m, y) => `${MONTHS[m]} ${y}`],
  [/^من (\d.*) إلى (\d.*)$/, (a, b) => `${en(a)} to ${en(b)}`], [/^الساعة (\d+)(?::(\d\d))? ?(?:صباحًا|صباحا|فجرًا|فجرا)$/, (h, m = '00') => `${h}:${m} AM`], [/^الساعة (\d+)(?::(\d\d))? ?(?:مساءً|مساء|عصرًا|عصرا|ظهرًا|ظهرا)$/, (h, m = '00') => `${h}:${m} PM`],
  [/^(.+) \(النهائي\)$/, c => comp(c) && `${en(c)} – Final`], [/^(.+) \(نصف النهائي\)$/, c => comp(c) && `${en(c)} – Semi-final`],
  [/^المجموعة (\d+)$/, n => `Group ${n}`], [/^المجموعتان (\d+) و(\d+)$/, (a, b) => `Groups ${a} & ${b}`], [/^المجموعات (\d+) إلى (\d+)$/, (a, b) => `Groups ${a} to ${b}`], [/^الترتيب (\d+)$/, n => `Order ${n}`], [/^ترتيب طيورك (.+)$/, n => `Order of your falcons: ${n.replaceAll('، ', ', ')}`], [/^التواجد (.+)$/, x => `Arrival ${en(x)}`], [/^تواجد (الفترة .+): $/, p => `${en(p)} arrival: `],
  [/^مشارك واحد$/, () => '1 participant'], [/^مشاركان$/, () => '2 participants'], [/^(\d+) مشارك(?:ين|ًا)$/, n => `${n} participants`], [/^(\d+) (?:أيام|يومًا)$/, n => `${n} days`], [/^باقي على الانطلاق: (.*)$/, x => `Time to the start: ${x.split(' و').map(span).join(', ')}`],
  [/^المركز (الأول|الثاني|الثالث)$/, w => `${nth[w]} Place`], [/^طير متأهل( للنهائي)?$/, f => f ? '1 falcon qualified for the final' : '1 falcon qualified'], [/^طيران متأهلان( للنهائي)?$/, f => `2 falcons qualified${f ? ' for the final' : ''}`], [/^(\d+ )?(?:طيور متأهلة|طيرًا متأهلًا)( للنهائي)?$/, (n = '', f) => `${n}falcons qualified${f ? ' for the final' : ''}`],
  [/^عرض كل النتائج \((\d+)\)$/, n => `Show all results (${n})`], [/^عرض المتأهلين للنهائي \((\d+) طيرًا\)$/, n => `Show the finalists (${n} falcons)`], [/^لا توجد نتيجة في (.+)\. جرّب «كل المسابقات»\.$/, c => `No results in ${en(c)}. Try “All competitions”.`], [/^لك (\d+) (?:مواعيد أخرى|موعدًا آخر)$/, n => `You have ${n} more turns`],
  [/^آخر نتيجة أُعلنت، (.+)$/, t => `Latest result announced, ${t}`], [/^كل أيام (\d+)$/, y => `All days of ${y}`], [/^(\d+) نتيجة$/, n => `${n} result${s(n)}`], [/^مرمي (\d+)$/, y => `Marmi ${y}`], [/^مرمي (\d+) في لمحة$/, y => `Marmi ${y} at a Glance`], [/^عن (\d+)$/, y => `vs ${y}`], [/^مشاركة في (\d+) فئات$/, n => `entries in ${n} categories`], [/^في (\d+) فئات$/, n => `in ${n} categories`],
  [/^ مشاركة في (\d+)، مقابل $/, y => ` entries in ${y}, against `], [/^ في (\d+)$/, y => ` in ${y}`], [/^ من (\d+)$/, n => ` of ${n}`], [/^الأكثر تتويجًا في (\d+)$/, y => `Most Titles in ${y}`], [/^منها الأول: (\d+)$/, n => `1st places: ${n}`], [/^أبطال (\d+)$/, y => `Champions of ${y}`], [/^كل أبطال مرمي (\d+)$/, y => `All champions of Marmi ${y}`],
  [/^قطر (\d+)$/, n => `Qatar ${n}`], [/^الإمارات (\d+)$/, n => `UAE ${n}`], [/^باقي الدول ([\d,]+)$/, n => `other countries ${n}`], [/^(ذكور|إناث|العربي) (\d+)$/, (k, n) => `${WORDS[k]} ${n}`], [/^إجمالي المشاركات: (.+)$/, n => `Total entries: ${n}`],
  [/^غدًا انطلاق مرمي (\d+)$/, y => `Marmi ${y} starts tomorrow`], [/^باقي يومان على انطلاق مرمي (\d+)$/, y => `2 days until Marmi ${y} starts`], [/^باقي (\d+) (?:أيام|يومًا) على انطلاق مرمي (\d+)$/, (n, y) => `${n} days until Marmi ${y} starts`], [/^اختُتم مهرجان مرمي (\d+)\. مبروك لكل الأبطال\.$/, y => `Marmi ${y} has ended. Congratulations to all the champions.`], [/^القادم، (.+)$/, d => `Next, ${en(d)}`],
  [/^شاهد البث على (.+)$/, a => `Watch live on ${en(a)}`], [/^مهرجان قطر الدولي للصقور والصيد - مرمي النسخة (\d+)$/, n => `The Qatar International Falcon & Hunting Festival – Marmi, ${n}th Edition`], [/^النسخة (\d+)، إعادة العرض$/, n => `${n}th Edition, play again`], [/^شارك بطاقة (.+)$/, n => `Share the card of ${n}`],
  [/^أرقام (\d+) هي المسجلون حتى (\d.*? \d{4})\.(?: (الدعو الدولي والمزاين يُضافان بعد اكتمال التسجيل)\.)?$/, (y, d, more) => `The numbers of ${y} are the entries up to ${en(d)}.${more ? " International Da'o and Al Mazayen are added when registration is complete." : ''}`],
];
const ARABIC = /[\u0600-\u06ff]/;
// The list of names: { the Arabic name, folded: the English one }. Asked for once, by ready.js, before anything is drawn. Without an answer the names are shown in Arabic.
let NAMES = {};
export const naming = list => { NAMES = list || {}; };
const named = x => { const k = fold(x); return Object.hasOwn(NAMES, k) ? NAMES[k] : null; };
if (EN && globalThis.marmiNames) naming(await Promise.race([globalThis.marmiNames, new Promise(ok => setTimeout(ok, 4000))]));
// What a name can be found by in English: «AL-KUWARI» by al-kuwari, al kuwari, alkuwari and kuwari.
export const spelled = x => { const n = (named(x) || '').toLowerCase(); return n && `${n} ${n.replace(/-/g, ' ')} ${n.replace(/-/g, '')}`; };
// One name is written in many ways, Khalid and Khaled, Mohammed and Mohamed. This makes them equal, and is asked only when the exact spelling finds nobody.
export const loose = s => s.toLowerCase().replace(/[aeiouy]+/g, 'a').replace(/(.)\1+/g, '$1');
const BOTH = {
  'يمكنك البحث أيضًا باسم الطير أو المسابقة أو المجموعة أو التاريخ، مثل: المجموعة 4، أو 2 يناير.': 'In English or Arabic. You can also search by falcon name, competition, group or date, for example: Group 4, or 2 January.',
  'ابحث باسم المشارك أو الفريق': 'Search by participant or team',
};
function one(x) {
  if (Object.hasOwn(BOTH, x) && Object.keys(NAMES).length) return BOTH[x];
  if (Object.hasOwn(WORDS, x)) return WORDS[x]; const c = comp(x) || bird(x); if (c) return c[0];
  for (const [is, say] of FORMS) { const m = x.match(is), y = m && say(...m.slice(1)); if (y) return y; } return named(x);
}
// The English of a text, or the text itself. A text of several parts is translated part by part, and a name among them stays as it is.
export function en(x) {
  if (typeof x !== 'string' || !ARABIC.test(x)) return x; const whole = one(x); if (whole !== null) return whole;
  const label = x.match(/^(.+): $/); if (label) { const y = one(label[1]); if (y !== null) return y + ': '; }
  if (!x.includes('، ')) return x; const parts = x.split('، '), said = parts.map(p => p && one(p)); if (!said.some(Boolean)) return x;
  // A name that runs from right to left must not pull the numbers after it to its side.
  return said.map((y, i) => y ?? (y === null && ARABIC.test(parts[i]) ? `\u2068${parts[i]}\u2069` : parts[i])).join(', ');
}
export const tr = EN ? en : x => x;
// What a competition is, in a few small words for whoever does not know it. Only in English.
export const about = c => EN ? comp(c)?.[1] || '' : '';
// The words of a heading. They come in one after the other, so they are given and returned one by one.
const HEADS = { 'قرعة مرمي': 'Marmi Draw', 'جدول مهرجان مرمي': 'Marmi Festival Schedule', 'نتائج مرمي': 'Marmi Results', 'أبطال مرمي': 'Marmi Champions', 'المشاركات في مرمي': 'Marmi Entries', 'البث': 'Live' };
export const heads = words => { if (!EN) return words; const s = words.join(' '); return (HEADS[s] || (words[0] === 'نتائج' ? `${en(words[1])} Results` : s)).split(' '); };
export const pick = to => { try { localStorage.setItem('lang', to); } catch { /* a private window */ } const u = new URL(location.href); u.searchParams.set('lang', to); location.replace(u); };
