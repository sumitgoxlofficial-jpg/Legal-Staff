// Practice-software chapters recorded in the real app with the fictional demo account + the app's own "Load demo data" sample records.
// Narration only describes what the screen shows or what the feature pages (features/*.html, README) state; no AI, WhatsApp, payment or
// server-only feature is demonstrated, because the browser-only demo mode has no server behind it.
export const nav = label => async (pg, h) => { await h.click(pg.getByText(label, { exact: true }).first()); await h.wait(1500); };
export const scroll = (px = 500) => async (pg, h) => { await pg.mouse.wheel(0, px); await h.wait(1200); };
const both = (...fs) => async (pg, h) => { for (const f of fs) await f(pg, h); };
const intro = (t, n) => ({ card: [t, `Legal Staff · Chapter ${String(n).padStart(2, '0')}`], sub: '', say: '' });
const outro = (say, sub) => ({ card: ['Thank you', 'legalstaff.in'], sub, say });
export const mk = (n, id, title, introSay, introSub, scenes, outroSay, outroSub, opts = {}) => ({
  id: `ep${String(n).padStart(2, '0')}-${id}`, title, number: n, demoData: opts.demoData !== false, plan: opts.plan,
  scenes: [{ card: [title, `Legal Staff · Chapter ${String(n).padStart(2, '0')}`], say: introSay, sub: introSub }, ...scenes, outro(outroSay, outroSub)]
});
export const S = (say, sub, run) => ({ say, sub, run });

export const chapters = [
  mk(3, 'platform-overview', 'Platform Overview',
    'नमस्ते! इस chapter में हम Legal Staff के सभी modules पर एक नज़र डालेंगे।', 'Namaste! Is chapter mein hum Legal Staff ke sabhi modules par ek nazar daalenge.',
    [S('Sidebar में सबसे ऊपर Overview है, जहाँ dashboard है। उसके नीचे case management के modules हैं: Cases, Hearings, Labels और Clients CRM।', 'Sidebar mein sabse upar Overview hai, jahan dashboard hai. Uske neeche case management ke modules hain: Cases, Hearings, Labels aur Clients CRM.', async (pg, h) => { await h.move(pg.getByText('Dashboard', { exact: true }).first()); await h.wait(2500); await h.move(pg.getByText('Clients CRM', { exact: true }).first()); await h.wait(1500); }),
     S('Court and orders में Court Orders, Court Intelligence, Daily Causelist और Display Board हैं। Records में Legal Deadlines, Documents और Evidence।', 'Court and orders mein Court Orders, Court Intelligence, Daily Causelist aur Display Board hain. Records mein Legal Deadlines, Documents aur Evidence.', async (pg, h) => { await h.move(pg.getByText('Court Orders', { exact: true }).first()); await h.wait(2500); await h.move(pg.getByText('Evidence', { exact: true }).first()); await h.wait(1500); }),
     S('AI section में Case Brain, Drafting Studio, Legal Research और AI Agents हैं। और Firm section में Team, Billing, Reports, Subscription और Settings।', 'AI section mein Case Brain, Drafting Studio, Legal Research aur AI Agents hain. Aur Firm section mein Team, Billing, Reports, Subscription aur Settings.', async (pg, h) => { await pg.locator('nav, aside').first().evaluate(e => e.scrollBy({ top: 700, behavior: 'smooth' })).catch(() => {}); await h.wait(3500); })],
    'हर module को हम अगले chapters में अलग से देखेंगे।', 'Har module ko hum agle chapters mein alag se dekhenge.'),

  mk(7, 'dashboard', 'Understanding Your Dashboard',
    'नमस्ते! Dashboard आपका रोज़ का starting point है। आइए देखें इसमें क्या-क्या है।', 'Namaste! Dashboard aapka roz ka starting point hai. Aaiye dekhein ismein kya-kya hai.',
    [S('सबसे ऊपर आपकी practice का नाम और greeting है, और Your plan में free trial के बचे हुए दिन, users और cases की limit दिखती है।', 'Sabse upar aapki practice ka naam aur greeting hai, aur Your plan mein free trial ke bache hue din, users aur cases ki limit dikhti hai.', async (pg, h) => { await h.wait(3000); await h.move(pg.getByText('Your plan').first()); await h.wait(2000); }),
     S('नीचे चार quick actions हैं: New case, Upload court order, Calculate limitation और Draft a document।', 'Neeche chaar quick actions hain: New case, Upload court order, Calculate limitation aur Draft a document.', async (pg, h) => { await pg.mouse.wheel(0, 350); await h.wait(800); await h.move(pg.getByText('Upload court order').first()); await h.wait(1500); await h.move(pg.getByText('Calculate limitation').first()); await h.wait(1500); }),
     S('इसके बाद Morning court intelligence है, जो आज की hearings दिखाती है, और briefing का preview भी।', 'Iske baad Morning court intelligence hai, jo aaj ki hearings dikhati hai, aur briefing ka preview bhi.', scroll(450))],
    'Dashboard से आप दिन की शुरुआत एक नज़र में कर सकते हैं।', 'Dashboard se aap din ki shuruaat ek nazar mein kar sakte hain.'),

  mk(9, 'court-orders', 'Court Orders',
    'नमस्ते! इस chapter में हम Court Orders section देखेंगे।', 'Namaste! Is chapter mein hum Court Orders section dekhenge.',
    [S('Sidebar से Court Orders खोलिए। यहाँ आपके case के सभी orders एक list में आते हैं।', 'Sidebar se Court Orders kholiye. Yahan aapke case ke sabhi orders ek list mein aate hain.', nav('Court Orders')),
     S('हर order के साथ उसका summary और अगली hearing की date दिखती है। Settings में तारीख अपने आप जोड़ना चालू हो तो वह सीधे calendar में जुड़ जाती है, और बंद हो तो आपके confirm करने पर।', 'Har order ke saath uska summary aur agli hearing ki date dikhti hai. Settings mein taareekh apne aap jodna chalu ho to woh seedhe calendar mein jud jaati hai, aur band ho to aapke confirm karne par.', scroll(400)),
     S('नया order जोड़ने के लिए Upload court order का option है, जहाँ आप text paste कर सकते हैं या file upload कर सकते हैं।', 'Naya order jodne ke liye Upload court order ka option hai, jahan aap text paste kar sakte hain ya file upload kar sakte hain.', async (pg, h) => { await pg.mouse.wheel(0, -800); await h.wait(1500); })],
    'याद रखिए, हर तारीख हमेशा मूल order से मिला लीजिए।', 'Yaad rakhiye, har taareekh hamesha mool order se mila lijiye.'),

  mk(10, 'hearings-causelist', 'Hearings Calendar and Daily Causelist',
    'नमस्ते! अब देखते हैं Hearings calendar और Daily Causelist।', 'Namaste! Ab dekhte hain Hearings calendar aur Daily Causelist.',
    [S('Hearings में आपकी confirmed dates calendar के रूप में दिखती हैं।', 'Hearings mein aapki confirmed dates calendar ke roop mein dikhti hain.', nav('Hearings')),
     S('Daily Causelist में आप अगले दिन की court list देख सकते हैं, ताकि एक से ज़्यादा court वाले दिन की planning आसान हो।', 'Daily Causelist mein aap agle din ki court list dekh sakte hain, taaki ek se zyada court wale din ki planning aasaan ho.', nav('Daily Causelist'))],
    'Calendar और causelist साथ में आपका court-day plan बनाते हैं।', 'Calendar aur causelist saath mein aapka court-day plan banate hain.'),

  mk(11, 'legal-deadlines', 'Legal Deadlines and Limitation',
    'नमस्ते! इस chapter में हम Legal Deadlines देखेंगे।', 'Namaste! Is chapter mein hum Legal Deadlines dekhenge.',
    [S('Records के नीचे Legal Deadlines खोलिए। यहाँ limitation और दूसरे deadlines track होते हैं।', 'Records ke neeche Legal Deadlines kholiye. Yahan limitation aur doosre deadlines track hote hain.', nav('Legal Deadlines')),
     S('Limitation का calculation rule-based है और review के लिए है। अंतिम date आप Act और court के rules से ज़रूर जाँच लें।', 'Limitation ka calculation rule-based hai aur review ke liye hai. Antim date aap Act aur court ke rules se zaroor jaanch lein.', scroll(350))],
    'Calculator मदद करता है, पर final जाँच हमेशा आपकी होती है।', 'Calculator madad karta hai, par final jaanch hamesha aapki hoti hai.'),

  mk(12, 'documents-evidence', 'Documents and Evidence',
    'नमस्ते! अब देखते हैं Documents और Evidence sections।', 'Namaste! Ab dekhte hain Documents aur Evidence sections.',
    [S('Documents में case के papers एक जगह रखे जाते हैं, case के हिसाब से।', 'Documents mein case ke papers ek jagah rakhe jaate hain, case ke hisaab se.', nav('Documents')),
     S('Evidence section में evidence की items अलग से संभाली जाती हैं।', 'Evidence section mein evidence ki items alag se sambhaali jaati hain.', nav('Evidence'))],
    'इससे हर case के papers ढूँढना आसान हो जाता है।', 'Isse har case ke papers dhoondhna aasaan ho jaata hai.'),

  mk(21, 'team', 'Team Management',
    'नमस्ते! इस chapter में हम Team section देखेंगे।', 'Namaste! Is chapter mein hum Team section dekhenge.',
    [S('Firm section में Team खोलिए। यहाँ firm के members की list है, और plan के हिसाब से members की limit होती है।', 'Firm section mein Team kholiye. Yahan firm ke members ki list hai, aur plan ke hisaab se members ki limit hoti hai.', nav('Team')),
     S('Members को invite करना firm के owner का काम है।', 'Members ko invite karna firm ke owner ka kaam hai.', scroll(300))],
    'Team chat इस demo mode में नहीं दिखा सकते, क्योंकि उसे server चाहिए।', 'Team chat is demo mode mein nahin dikha sakte, kyunki use server chahiye.'),

  mk(22, 'billing-finance', 'Billing and Finance',
    'नमस्ते! अब देखते हैं Billing and Finance।', 'Namaste! Ab dekhte hain Billing and Finance.',
    [S('Billing and Finance में आप अपने clients के invoices और finance का हिसाब रखते हैं।', 'Billing and Finance mein aap apne clients ke invoices aur finance ka hisaab rakhte hain.', nav('Billing & Finance')),
     S('नीचे scroll करके बाकी विकल्प देखिए।', 'Neeche scroll karke baaki vikalp dekhiye.', scroll(450))],
    'इससे पता रहता है कि किस case का कितना पैसा बाकी है।', 'Isse pata rehta hai ki kis case ka kitna paisa baaki hai.'),

  mk(23, 'subscription', 'Your Subscription',
    'नमस्ते! अब देखते हैं Subscription page, जहाँ आप अपना plan चुनते हैं।', 'Namaste! Ab dekhte hain Subscription page, jahan aap apna plan chunte hain.',
    [S('Firm section में Subscription खोलिए। यहाँ आपका मौजूदा free trial और तीनों plans दिखते हैं: Solo, Professional और Firm।', 'Firm section mein Subscription kholiye. Yahan aapka maujooda free trial aur teenon plans dikhte hain: Solo, Professional aur Firm.', nav('Subscription')),
     S('हर plan में users, cases और storage की limit अलग होती है। हम यहाँ payment नहीं करेंगे।', 'Har plan mein users, cases aur storage ki limit alag hoti hai. Hum yahan payment nahin karenge.', scroll(500))],
    'Trial के बाद plan लेने पर ही workspace आगे चलता है।', 'Trial ke baad plan lene par hi workspace aage chalta hai.'),

  mk(17, 'advocate-directory', 'Exploring the Advocate Directory',
    'नमस्ते! अब देखते हैं public Advocate Directory।', 'Namaste! Ab dekhte hain public Advocate Directory.',
    [S('यह directory का public page है। यहाँ कोई ranking, rating या paid placement नहीं है।', 'Yeh directory ka public page hai. Yahan koi ranking, rating ya paid placement nahin hai.', async (pg, h) => { await pg.goto('http://localhost:8128/directory.html', { waitUntil: 'networkidle' }); await h.wait(3000); }),
     S('Profile तभी publish होती है जब moderator advocate का enrolment verify कर ले। इस demo में कोई profile published नहीं है।', 'Profile tabhi publish hoti hai jab moderator advocate ka enrolment verify kar le. Is demo mein koi profile published nahin hai.', scroll(700)),
     S('आप city, court, practice area और language के हिसाब से खोज सकते हैं। और advocate खुद Apply for a profile से आवेदन करते हैं।', 'Aap city, court, practice area aur language ke hisaab se khoj sakte hain. Aur advocate khud Apply for a profile se aavedan karte hain.', async (pg, h) => { await pg.mouse.wheel(0, -1400); await h.wait(2500); })],
    'Directory एक factual listing है, यह clients या results की गारंटी नहीं देती।', 'Directory ek factual listing hai, yeh clients ya results ki guarantee nahin deti.', { demoData: false })
];
