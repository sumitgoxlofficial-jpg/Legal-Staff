// Third batch: features that work fully inside the browser-only demo (rule-based order reading, limitation calculator, drafting templates,
// built-in reference notes, local agents) plus the public plans section and the directory application form. Fictional data only.
import { mk, S, nav, scroll } from './practice.mjs';
const clickText = (t, o = {}) => async (pg, h) => { await h.click(pg.getByText(t, { exact: o.exact !== false }).first()); await h.wait(o.wait || 1500); };
const btn = (name, wait = 1500) => async (pg, h) => { await h.click(pg.getByRole('button', { name }).first()); await h.wait(wait); };
const seq = (...fs) => async (pg, h) => { for (const f of fs) await f(pg, h); };
const today = new Date().toISOString().slice(0, 10), next = new Date(Date.now() + 16 * 864e5), nextDmy = `${String(next.getDate()).padStart(2, '0')}.${String(next.getMonth() + 1).padStart(2, '0')}.${next.getFullYear()}`;
const ORDER = `IN THE COURT OF THE CIVIL JUDGE (SENIOR DIVISION), RANCHI. Comm. Suit 214/2025. Sharma Traders v. Apex Logistics. Order dated ${today}.
1. Present: learned counsel for the plaintiff and learned counsel for the defendant.
2. PW-1 was cross-examined in part by learned counsel for the defendant. The cross-examination could not be completed for want of time.
3. List for further cross-examination of PW-1 on ${nextDmy}.`;

export const chapters = [
  mk(25, 'reading-a-court-order', 'Reading a Court Order and Confirming the Next Date',
    'नमस्ते! अब हम Legal Staff का सबसे ख़ास हिस्सा देखेंगे: court order पढ़ना और अगली तारीख confirm करना।', 'Namaste! Ab hum Legal Staff ka sabse khaas hissa dekhenge: court order padhna aur agli taareekh confirm karna.',
    [S('Court Orders खोलकर Add court order दबाइए। Case चुनिए, order की तारीख और order का text paste कीजिए। यह order काल्पनिक है।', 'Court Orders kholkar Add court order dabaiye. Case chuniye, order ki taareekh aur order ka text paste kijiye. Yeh order kaalpanik hai.', seq(nav('Court Orders'), btn('Add court order', 1200), async (pg, h) => { const ta = pg.locator('textarea').first(); await h.click(ta); await ta.fill(ORDER); await h.wait(1500); })),
     S('अब Read order दबाइए। Legal Staff नियमों के आधार पर order के मुख्य बिंदु और अगली तारीख निकालता है।', 'Ab Read order dabaiye. Legal Staff niyamon ke aadhar par order ke mukhya bindu aur agli taareekh nikalta hai.', btn('Read order', 2500)),
     S('आपके सामने order के मुख्य बिंदु और निकाली गई अगली तारीख आती है। नीचे लिखा है कि तारीख calendar में जुड़ गई है, और Undo से आप इसे वापस ले सकते हैं।', 'Aapke saamne order ke mukhya bindu aur nikaali gayi agli taareekh aati hai. Neeche likha hai ki taareekh calendar mein jud gayi hai, aur Undo se aap ise waapas le sakte hain.', scroll(300)),
     S('यह इसलिए हुआ क्योंकि Settings में अपने आप जोड़ना चालू है। उसे बंद करने पर हर तारीख आपके confirm करने पर ही जुड़ती है। हमेशा मूल order से तारीख मिला लें।', 'Yeh isliye hua kyonki Settings mein apne aap jodna chalu hai. Use band karne par har taareekh aapke confirm karne par hi judti hai. Hamesha mool order se taareekh mila lein.', async (pg, h) => { const c = pg.getByRole('button', { name: /Confirm/ }).first(); if (await c.count()) { await h.click(c); await h.wait(1800); } })],
    'इस तरह अगली तारीख बिना दोबारा लिखे diary में आ जाती है।', 'Is tarah agli taareekh bina dobara likhe diary mein aa jaati hai.'),

  mk(26, 'limitation-calculator', 'Limitation Tracker and Calculator',
    'नमस्ते! अब देखते हैं कि Legal Staff में limitation की तारीख कैसे निकलती है।', 'Namaste! Ab dekhte hain ki Legal Staff mein limitation ki taareekh kaise nikalti hai.',
    [S('Legal Deadlines में आपकी पिछली calculations की list है, हर एक के आगे आख़िरी तारीख और बचे हुए दिन।', 'Legal Deadlines mein aapki pichhli calculations ki list hai, har ek ke aage aakhiri taareekh aur bache hue din.', nav('Legal Deadlines')),
     S('किसी calculation को खोलिए। दाईं तरफ क्रम से दिखता है कि तारीख कैसे बनी: शुरुआती घटना, अवधि, और बाकी जोड़-घटाव।', 'Kisi calculation ko kholiye. Daayin taraf kram se dikhta hai ki taareekh kaise bani: shuruaati ghatna, avadhi, aur baaki jod-ghatav.', scroll(250)),
     S('नई तारीख निकालने के लिए New calculation दबाइए, proceeding का प्रकार चुनिए और शुरुआती तारीख डालिए।', 'Nayi taareekh nikaalne ke liye New calculation dabaiye, proceeding ka prakaar chuniye aur shuruaati taareekh daaliye.', async (pg, h) => { await pg.mouse.wheel(0, -400); await h.wait(500); await btn('New calculation', 1800)(pg, h); })],
    'यह calculator मदद है। अंतिम तारीख हमेशा Act और court के नियमों से जाँचिए।', 'Yeh calculator madad hai. Antim taareekh hamesha Act aur court ke niyamon se jaanchiye.'),

  mk(27, 'drafting-studio', 'AI Drafting Studio',
    'नमस्ते! अब देखते हैं Drafting Studio।', 'Namaste! Ab dekhte hain Drafting Studio.',
    [S('Drafting Studio में बाईं तरफ templates की library है, notices, civil suits, criminal, family और बहुत कुछ।', 'Drafting Studio mein baayin taraf templates ki library hai, notices, civil suits, criminal, family aur bahut kuch.', nav('AI Drafting Studio')),
     S('कोई template चुनिए, जैसे legal notice का जवाब। बीच में letterhead के साथ draft खुलता है, और दाईं तरफ उस template की जानकारी और filing से पहले की जाँच की list।', 'Koi template chuniye, jaise legal notice ka jawab. Beech mein letterhead ke saath draft khulta hai, aur daayin taraf us template ki jaankari aur filing se pehle ki jaanch ki list.', clickText('Reply to a legal notice', { wait: 2500 })),
     S('ऊपर Dictation, Save version, Export DOCX और Export PDF के विकल्प हैं। Draft हमेशा आपको जाँचकर ही इस्तेमाल करना है।', 'Upar Dictation, Save version, Export DOCX aur Export PDF ke vikalp hain. Draft hamesha aapko jaanchkar hi istemaal karna hai.', async (pg, h) => { await h.move(pg.getByRole('button', { name: 'Save version' })); await h.wait(1200); await h.move(pg.getByRole('button', { name: 'Export DOCX' })); await h.wait(1200); await h.move(pg.getByRole('button', { name: 'Export PDF' })); await h.wait(1200); })],
    'Template एक शुरुआत है। Final draft आपकी समझ और जाँच से बनता है।', 'Template ek shuruaat hai. Final draft aapki samajh aur jaanch se banta hai.'),

  mk(28, 'legal-research', 'AI Legal Research',
    'नमस्ते! अब देखते हैं Legal Research।', 'Namaste! Ab dekhte hain Legal Research.',
    [S('Legal Research में built-in reference notes हैं, जैसे Limitation Act की धाराएँ। यह case-law का database नहीं है, सिर्फ़ छोटे reference notes हैं।', 'Legal Research mein built-in reference notes hain, jaise Limitation Act ki dhaaraayein. Yeh case-law ka database nahin hai, sirf chhote reference notes hain.', nav('AI Legal Research')),
     S('ऊपर search box में कोई शब्द लिखिए, जैसे condonation या certified copy, और नतीजे छँट जाते हैं।', 'Upar search box mein koi shabd likhiye, jaise condonation ya certified copy, aur nateeje chhant jaate hain.', async (pg, h) => { await h.type(pg.getByPlaceholder(/reference notes/), 'condonation'); await h.wait(1800); }),
     S('हर note को Copy कर सकते हैं या Save कर सकते हैं। Saved notes ऊपर Saved में जमा होते हैं। Act और ताज़ा संशोधन हमेशा मूल स्रोत से जाँचिए।', 'Har note ko Copy kar sakte hain ya Save kar sakte hain. Saved notes upar Saved mein jama hote hain. Act aur taaza sanshodhan hamesha mool srot se jaanchiye.', async (pg, h) => { await h.click(pg.getByRole('button', { name: /^Save/ }).first()); await h.wait(1500); })],
    'यह जल्दी याद दिलाने का साधन है, अंतिम स्रोत नहीं।', 'Yeh jaldi yaad dilaane ka saadhan hai, antim srot nahin.'),

  Object.assign(mk(29, 'ai-agents', 'AI Agents',
    'नमस्ते! अब देखते हैं AI Agents। यह Firm plan में मिलता है।', 'Namaste! Ab dekhte hain AI Agents. Yeh Firm plan mein milta hai.',
    [S('AI Agents में चार तैयार agents हैं: Daily briefing, Deadline sentinel, Client update drafter और Cause-list watcher।', 'AI Agents mein chaar taiyaar agents hain: Daily briefing, Deadline sentinel, Client update drafter aur Cause-list watcher.', nav('AI Agents')),
     S('हर agent के आगे उसका काम लिखा है, और उसे चालू या बंद करने का switch है। इस browser copy में agents तब चलते हैं जब आप Run now दबाते हैं।', 'Har agent ke aage uska kaam likha hai, aur use chalu ya band karne ka switch hai. Is browser copy mein agents tab chalte hain jab aap Run now dabate hain.', scroll(250)),
     S('Run now दबाइए और नतीजा देखिए। निर्धारित समय पर अपने आप चलना और ईमेल भेजना server से जुड़ने पर होता है।', 'Run now dabaiye aur nateeja dekhiye. Nirdharit samay par apne aap chalna aur email bhejna server se judne par hota hai.', async (pg, h) => { const r = pg.getByRole('button', { name: /Run now/ }).first(); if (await r.count()) { await h.click(r); await h.wait(2500); } })],
    'Agents आपका रोज़ का दोहराव वाला काम हल्का करते हैं।', 'Agents aapka roz ka dohraav wala kaam halka karte hain.'), { plan: 'Firm' }),

  mk(30, 'adding-a-hearing', 'Adding a Hearing to a Case',
    'नमस्ते! अब देखते हैं कि किसी case में hearing कैसे जोड़ते हैं।', 'Namaste! Ab dekhte hain ki kisi case mein hearing kaise jodte hain.',
    [S('Cases में कोई case खोलिए, और plus Hearing दबाइए।', 'Cases mein koi case kholiye, aur plus Hearing dabaiye.', seq(nav('Cases'), clickText('Sharma Traders v. Apex Logistics', { wait: 2000 }), btn('+ Hearing', 1500))),
     S('तारीख, समय और hearing का उद्देश्य भरिए। Court, case से अपने आप आ जाता है।', 'Taareekh, samay aur hearing ka uddeshya bharie. Court, case se apne aap aa jaata hai.', async (pg, h) => { const f = pg.locator('form'); await h.move(f.locator('input[type=date]').first()); await f.locator('input[type=date]').first().fill(new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10)); await h.wait(1500); }),
     S('Save करते ही hearing case की Hearings tab और आपके calendar में दिखने लगती है।', 'Save karte hi hearing case ki Hearings tab aur aapke calendar mein dikhne lagti hai.', async (pg, h) => { await h.click(pg.locator('form button').last()); await h.wait(1800); await h.click(pg.getByRole('button', { name: 'Hearings', exact: true }).last()); await h.wait(2000); })],
    'हर hearing एक जगह दर्ज रहती है, और वही आपके reminders का आधार बनती है।', 'Har hearing ek jagah darj rehti hai, aur wahi aapke reminders ka aadhar banti hai.'),

  mk(4, 'plans-and-free-trial', 'Choose a Plan and Start Your Free Trial',
    'नमस्ते! अब देखते हैं कि Legal Staff शुरू कैसे करें।', 'Namaste! Ab dekhte hain ki Legal Staff shuru kaise karein.',
    [S('Legal Staff के home page पर Pricing section में तीन plans हैं: Solo, Professional और Firm।', 'Legal Staff ke home page par Pricing section mein teen plans hain: Solo, Professional aur Firm.', async (pg, h) => { await pg.goto('http://localhost:8128/', { waitUntil: 'networkidle' }); await pg.evaluate(() => document.getElementById('pricing').scrollIntoView({ behavior: 'smooth' })); await h.wait(3500); }),
     S('हर plan सात दिन के free trial से शुरू होता है, और trial के लिए payment की ज़रूरत नहीं है। कीमतें रुपये में हैं।', 'Har plan saat din ke free trial se shuru hota hai, aur trial ke liye payment ki zaroorat nahin hai. Keematein rupaye mein hain.', scroll(400)),
     S('Plan चुनकर Start दबाइए, फिर Google account या work email से sign in कीजिए, और अपनी firm की जानकारी भरिए।', 'Plan chunkar Start dabaiye, phir Google account ya work email se sign in kijiye, aur apni firm ki jaankari bhariye.', async (pg, h) => { await pg.mouse.wheel(0, 300); await h.wait(3000); })],
    'Trial के बाद plan लेने पर ही workspace आगे चलता है, और आपका data सुरक्षित रहता है।', 'Trial ke baad plan lene par hi workspace aage chalta hai, aur aapka data surakshit rehta hai.', { demoData: false }),

  mk(31, 'directory-application', 'Applying for a Directory Profile',
    'नमस्ते! अब देखते हैं कि advocate directory में profile के लिए आवेदन कैसे होता है।', 'Namaste! Ab dekhte hain ki advocate directory mein profile ke liye aavedan kaise hota hai.',
    [S('Directory के page पर Apply for a profile दबाइए। आवेदन कई चरणों में होता है।', 'Directory ke page par Apply for a profile dabaiye. Aavedan kai charanon mein hota hai.', async (pg, h) => { await pg.goto('http://localhost:8128/directory.html', { waitUntil: 'networkidle' }); await h.wait(1500); await h.click(pg.getByText('Apply for a profile').first()); await h.wait(2500); }),
     S('ऊपर चरण दिखते हैं: Personal, Enrolment, Practice, Documents और Review। हर चरण में उस हिस्से की जानकारी भरनी होती है।', 'Upar charan dikhte hain: Personal, Enrolment, Practice, Documents aur Review. Har charan mein us hisse ki jaankari bharni hoti hai.', scroll(250)),
     S('आपकी profile तभी publish होती है जब moderator आपका enrolment verify कर ले। Directory profile practice software से अलग है। हम यहाँ आवेदन submit नहीं कर रहे।', 'Aapki profile tabhi publish hoti hai jab moderator aapka enrolment verify kar le. Directory profile practice software se alag hai. Hum yahan aavedan submit nahin kar rahe.', scroll(300))],
    'जानकारी सही और अपनी भरिए, क्योंकि verification उसी पर होता है।', 'Jaankari sahi aur apni bhariye, kyunki verification usi par hota hai.', { demoData: false })
];
