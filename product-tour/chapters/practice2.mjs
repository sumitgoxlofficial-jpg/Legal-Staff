// Second batch: the remaining browser-only sections, recorded with real clicks on the app's own sample records.
import { mk, S, nav, scroll } from './practice.mjs';
const clickText = (t, opts = {}) => async (pg, h) => { await h.click(pg.getByText(t, { exact: opts.exact !== false }).first()); await h.wait(opts.wait || 1500); };
const tab = name => async (pg, h) => { await h.click(pg.getByRole('button', { name, exact: true }).last()); await h.wait(1800); };
const seq = (...fs) => async (pg, h) => { for (const f of fs) await f(pg, h); };

export const chapters = [
  mk(5, 'my-workspace', 'My Workspace',
    'नमस्ते! इस chapter में हम My Workspace देखेंगे, जो आपके अपने काम का एक पन्ना है।', 'Namaste! Is chapter mein hum My Workspace dekhenge, jo aapke apne kaam ka ek panna hai.',
    [S('My Workspace में बाईं तरफ My tasks हैं, यानी खुले हुए काम, और हर task के साथ उसका case खोलने का button।', 'My Workspace mein baayin taraf My tasks hain, yaani khule hue kaam, aur har task ke saath uska case kholne ka button.', seq(nav('My Workspace'), scroll(250))),
     S('दाईं तरफ अगले सात दिनों की आपकी hearings हैं, तारीख, समय और court के साथ।', 'Daayin taraf agle saat dinon ki aapki hearings hain, taareekh, samay aur court ke saath.', async (pg, h) => { await pg.mouse.wheel(0, -250); await h.wait(2500); }),
     S('नीचे आप अपने निजी notes भी रख सकते हैं। नया काम जोड़ने के लिए New task दबाइए।', 'Neeche aap apne nijee notes bhi rakh sakte hain. Naya kaam jodne ke liye New task dabaiye.', scroll(600))],
    'यह पन्ना आपका रोज़ का काम एक जगह दिखाता है।', 'Yeh panna aapka roz ka kaam ek jagah dikhata hai.'),

  mk(6, 'cases', 'Cases and the Case Workspace',
    'नमस्ते! अब देखते हैं Cases, जो Legal Staff का सबसे ज़रूरी हिस्सा है।', 'Namaste! Ab dekhte hain Cases, jo Legal Staff ka sabse zaroori hissa hai.',
    [S('Cases की list में हर case का court, अगली hearing, stage और status दिखता है। ऊपर Active, Pending, Disposed और Archived से filter कर सकते हैं।', 'Cases ki list mein har case ka court, agli hearing, stage aur status dikhta hai. Upar Active, Pending, Disposed aur Archived se filter kar sakte hain.', seq(nav('Cases'), clickText('Pending', { exact: false }), clickText('Active', { exact: false }))),
     S('किसी भी case पर click कीजिए। Case का पूरा workspace खुलता है: अगली hearing, case summary और case details।', 'Kisi bhi case par click kijiye. Case ka poora workspace khulta hai: agli hearing, case summary aur case details.', clickText('Sharma Traders v. Apex Logistics', { wait: 2500 })),
     S('ऊपर के tabs में Orders, Hearings, Documents और Timeline हैं। हर tab में उसी case की चीज़ें दिखती हैं।', 'Upar ke tabs mein Orders, Hearings, Documents aur Timeline hain. Har tab mein usi case ki cheezein dikhti hain.', seq(tab('Orders'), tab('Hearings'), tab('Documents'), tab('Timeline'))),
     S('यहीं से आप plus Hearing, plus Order या plus Document दबाकर इस case में नई चीज़ जोड़ सकते हैं।', 'Yahin se aap plus Hearing, plus Order ya plus Document dabakar is case mein nayi cheez jod sakte hain.', async (pg, h) => { await pg.mouse.wheel(0, -2000); await h.wait(400); await h.move(pg.getByRole('button', { name: '+ Hearing' })); await h.wait(1200); await h.move(pg.getByRole('button', { name: '+ Order' })); await h.wait(1200); await h.move(pg.getByRole('button', { name: '+ Document' })); await h.wait(1200); })],
    'एक case, एक workspace: orders, hearings और documents सब एक जगह।', 'Ek case, ek workspace: orders, hearings aur documents sab ek jagah.'),

  mk(13, 'labels', 'Labels',
    'नमस्ते! इस chapter में हम Labels देखेंगे।', 'Namaste! Is chapter mein hum Labels dekhenge.',
    [S('Labels से आप cases को अपने तरीके से tag कर सकते हैं, जैसे Commercial, Criminal, Family या किसी bank या client group के नाम से।', 'Labels se aap cases ko apne tareeke se tag kar sakte hain, jaise Commercial, Criminal, Family ya kisi bank ya client group ke naam se.', nav('Labels')),
     S('हर label का एक code, नाम और उसमें जुड़े cases की गिनती दिखती है। View cases से उस label के सारे cases खुल जाते हैं।', 'Har label ka ek code, naam aur usmein jude cases ki ginti dikhti hai. View cases se us label ke saare cases khul jaate hain.', clickText('View cases', { exact: false, wait: 2000 })),
     S('नया label जोड़ने के लिए Add label दबाइए।', 'Naya label jodne ke liye Add label dabaiye.', async (pg, h) => { await h.click(pg.getByText('Labels', { exact: true }).first()); await h.wait(1200); await h.move(pg.getByRole('button', { name: 'Add label' })); await h.wait(1500); })],
    'Labels से बड़ी list में भी सही case जल्दी मिल जाता है।', 'Labels se badi list mein bhi sahi case jaldi mil jaata hai.'),

  mk(14, 'court-intelligence', 'Court Intelligence',
    'नमस्ते! अब देखते हैं Court Intelligence।', 'Namaste! Ab dekhte hain Court Intelligence.',
    [S('Court Intelligence आपके अपने cases, hearings और दर्ज किए गए outcomes से हर court का हिसाब निकालता है।', 'Court Intelligence aapke apne cases, hearings aur darj kiye gaye outcomes se har court ka hisaab nikalta hai.', nav('Court Intelligence')),
     S('ऊपर outcomes की गिनती और adjournments दिखते हैं। नीचे हर court की table में खुले matters और अगली listing की तारीख है।', 'Upar outcomes ki ginti aur adjournments dikhte hain. Neeche har court ki table mein khule matters aur agli listing ki taareekh hai.', scroll(450)),
     S('Court-record की automatic जाँच server पर चलती है, इसलिए इस browser वाली demo copy में वह नहीं दिखेगी। Official portals के links यहाँ मौजूद हैं।', 'Court-record ki automatic jaanch server par chalti hai, isliye is browser wali demo copy mein woh nahin dikhegi. Official portals ke links yahan maujood hain.', async (pg, h) => { await pg.mouse.wheel(0, -900); await h.wait(2500); })],
    'ये आँकड़े आपके अपने रिकॉर्ड से बनते हैं, किसी बाहरी database से नहीं।', 'Ye aankde aapke apne record se bante hain, kisi baahari database se nahin.'),

  mk(15, 'orders-by-date-and-notification', 'Orders by Date and by Notification',
    'नमस्ते! इस chapter में हम दो और order screens देखेंगे।', 'Namaste! Is chapter mein hum do aur order screens dekhenge.',
    [S('Orders by Date में दिन चुनकर देखिए कि उस दिन कौन से orders आए। ऊपर की पट्टी में अगले दिनों की तारीखें हैं।', 'Orders by Date mein din chunkar dekhiye ki us din kaun se orders aaye. Upar ki patti mein agle dinon ki taareekhein hain.', seq(nav('Orders by Date'), clickText('30 Nov', { exact: false, wait: 1500 }), clickText('29 Nov', { exact: false, wait: 1500 }))),
     S('Orders by Notification में नए orders की स्थिति के हिसाब से तीन हिस्से हैं: नई तारीख confirm करनी है, confirmed, और जिसमें अगली तारीख नहीं मिली।', 'Orders by Notification mein naye orders ki sthiti ke hisaab se teen hisse hain: nayi taareekh confirm karni hai, confirmed, aur jismein agli taareekh nahin mili.', nav('Orders by Notification')),
     S('हर order के साथ summary और प्रस्तावित अगली तारीख दिखती है। अगर Settings में अपने आप जोड़ना बंद है, तो तारीख आपके confirm करने पर ही diary में जाती है।', 'Har order ke saath summary aur prastavit agli taareekh dikhti hai. Agar Settings mein apne aap jodna band hai, to taareekh aapke confirm karne par hi diary mein jaati hai.', clickText('Confirmed', { exact: false, wait: 1800 }))],
    'हर तारीख को मूल order से मिलाना आपकी ज़िम्मेदारी है।', 'Har taareekh ko mool order se milaana aapki zimmedari hai.'),

  mk(16, 'display-board', 'Display Board',
    'नमस्ते! अब देखते हैं Display Board।', 'Namaste! Ab dekhte hain Display Board.',
    [S('Display Board हर court के लिए आज की matters की स्थिति दिखाता है: कौन सा item अभी चल रहा है, कौन सा अगला है।', 'Display Board har court ke liye aaj ki matters ki sthiti dikhata hai: kaun sa item abhi chal raha hai, kaun sa agla hai.', nav('Display Board')),
     S('यह screen लगभग हर तीस सेकंड में अपने आप refresh होती है, ताकि आप court के बाहर भी नज़र रख सकें।', 'Yeh screen lagbhag har tees second mein apne aap refresh hoti hai, taaki aap court ke baahar bhi nazar rakh sakein.', scroll(300))],
    'Court-day पर इसे खुला रखिए, और हर court की स्थिति एक नज़र में देखिए।', 'Court-day par ise khula rakhiye, aur har court ki sthiti ek nazar mein dekhiye.'),

  mk(18, 'client-portal', 'Client Portal',
    'नमस्ते! अब देखते हैं Client Portal।', 'Namaste! Ab dekhte hain Client Portal.',
    [S('Client Portal में आप तय करते हैं कि कौन सा client अपने case की क्या जानकारी देख सकता है।', 'Client Portal mein aap tay karte hain ki kaun sa client apne case ki kya jaankari dekh sakta hai.', nav('Client Portal')),
     S('हर client के आगे access का switch है, और तीन चीज़ें चुनी जा सकती हैं: Hearing dates, Order summaries और Invoices।', 'Har client ke aage access ka switch hai, aur teen cheezein chuni ja sakti hain: Hearing dates, Order summaries aur Invoices.', scroll(200)),
     S('Preview दबाकर आप ठीक वही देख सकते हैं जो client को दिखेगा, और उसे भेजने से पहले जाँच सकते हैं।', 'Preview dabakar aap theek wahi dekh sakte hain jo client ko dikhega, aur use bhejne se pehle jaanch sakte hain.', async (pg, h) => { await h.click(pg.getByText('Preview', { exact: true }).first()); await h.wait(3000); })],
    'Client को सिर्फ़ वही दिखता है जो आप चुनते हैं।', 'Client ko sirf wahi dikhta hai jo aap chunte hain.'),

  Object.assign(mk(19, 'reports', 'Reports',
    'नमस्ते! अब देखते हैं Reports। यह Firm plan में मिलता है, इसलिए हमने demo को Firm plan पर रखा है।', 'Namaste! Ab dekhte hain Reports. Yeh Firm plan mein milta hai, isliye humne demo ko Firm plan par rakha hai.',
    [S('Reports आपके cases, hearings, tasks और invoices से live गिना जाता है। ऊपर खुले cases, अगले तीस दिनों की hearings, पूरे हुए tasks और collection का प्रतिशत दिखता है।', 'Reports aapke cases, hearings, tasks aur invoices se live ginta jaata hai. Upar khule cases, agle tees dinon ki hearings, poore hue tasks aur collection ka pratishat dikhta hai.', nav('Reports')),
     S('नीचे status और stage के हिसाब से cases, court के हिसाब से खुले cases, और हर advocate की hearings के chart हैं।', 'Neeche status aur stage ke hisaab se cases, court ke hisaab se khule cases, aur har advocate ki hearings ke chart hain.', scroll(550)),
     S('ज़रूरत हो तो Export CSV या Print से report बाहर निकाल सकते हैं।', 'Zaroorat ho to Export CSV ya Print se report baahar nikal sakte hain.', async (pg, h) => { await pg.mouse.wheel(0, -1200); await h.wait(400); await h.move(pg.getByRole('button', { name: 'Export CSV' })); await h.wait(1500); })],
    'आँकड़े वही हैं जो आपके अपने records में हैं।', 'Aankde wahi hain jo aapke apne records mein hain.'), { plan: 'Firm' }),

  mk(20, 'settings', 'Settings',
    'नमस्ते! अब देखते हैं Settings।', 'Namaste! Ab dekhte hain Settings.',
    [S('Settings में Firm profile है: firm का नाम, practice का प्रकार, area of practice, शहर और पता। Area of practice बदलने से dashboard भी उसके हिसाब से बदलता है।', 'Settings mein Firm profile hai: firm ka naam, practice ka prakaar, area of practice, shehar aur pata. Area of practice badalne se dashboard bhi uske hisaab se badalta hai.', nav('Settings')),
     S('साथ में firm की picture और आपकी अपनी profile भी यहीं से बदली जा सकती है।', 'Saath mein firm ki picture aur aapki apni profile bhi yahin se badli ja sakti hai.', scroll(500)),
     S('और नीचे notifications, briefing का समय और दिखावट की settings हैं।', 'Aur neeche notifications, briefing ka samay aur dikhaavat ki settings hain.', scroll(900))],
    'ये सारी settings इस browser copy में इसी device पर save होती हैं।', 'Ye saari settings is browser copy mein isi device par save hoti hain.'),

  mk(24, 'ai-case-brain', 'AI Case Brain',
    'नमस्ते! अब देखते हैं AI Case Brain की screen।', 'Namaste! Ab dekhte hain AI Case Brain ki screen.',
    [S('AI Case Brain एक chat है, जहाँ आप किसी case के बारे में सवाल पूछ सकते हैं। ऊपर से आप case चुन सकते हैं, या general chat भी रख सकते हैं।', 'AI Case Brain ek chat hai, jahan aap kisi case ke baare mein sawaal pooch sakte hain. Upar se aap case chun sakte hain, ya general chat bhi rakh sakte hain.', nav('AI Case Brain')),
     S('नीचे सुझाए गए काम हैं: document का summary, तारीखें और deadlines निकालना, notice का draft, और Hindi में translation।', 'Neeche sujhaaye gaye kaam hain: document ka summary, taareekhein aur deadlines nikaalna, notice ka draft, aur Hindi mein translation.', scroll(200)),
     S('ध्यान दीजिए, live AI जवाब server से जुड़ने पर आते हैं। इस browser वाली demo copy में server नहीं जुड़ा है, इसलिए हम यहाँ AI का जवाब नहीं दिखा रहे। AI के जवाब को हमेशा अपने records से जाँचिए।', 'Dhyan dijiye, live AI jawab server se judne par aate hain. Is browser wali demo copy mein server nahin juda hai, isliye hum yahan AI ka jawab nahin dikha rahe. AI ke jawab ko hamesha apne records se jaanchiye.', async (pg, h) => { await pg.mouse.wheel(0, -300); await h.wait(3500); })],
    'AI एक सहायक है, आपके फ़ैसले की जगह नहीं।', 'AI ek sahayak hai, aapke faisle ki jagah nahin.')
];
