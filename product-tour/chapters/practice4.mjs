// Fourth batch: more browser-only features with real clicks and typing (fictional data). The narration says where something needs the server.
import { mk, S, nav, scroll } from './practice.mjs';
const clickText = (t, o = {}) => async (pg, h) => { await h.click(pg.getByText(t, { exact: o.exact !== false }).first()); await h.wait(o.wait || 1500); };
const btn = (name, wait = 1500) => async (pg, h) => { await h.click(pg.getByRole('button', { name }).first()); await h.wait(wait); };
const seq = (...fs) => async (pg, h) => { for (const f of fs) await f(pg, h); };
const today = new Date().toISOString().slice(0, 10), nx = new Date(Date.now() + 16 * 864e5), nxDmy = `${String(nx.getDate()).padStart(2, '0')}.${String(nx.getMonth() + 1).padStart(2, '0')}.${nx.getFullYear()}`;
const ORDER = `IN THE COURT OF THE CIVIL JUDGE (SENIOR DIVISION), RANCHI. Comm. Suit 214/2025. Sharma Traders v. Apex Logistics. Order dated ${today}.
1. Present: learned counsel for both sides.
2. Arguments on the application under Order XXXIX Rules 1 and 2 CPC were heard in part.
3. List for further arguments on ${nxDmy}.`;
const plus = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

export const chapters = [
  mk(32, 'confirming-the-next-date', 'Confirming the Next Date Yourself',
    'नमस्ते! अगर आप चाहते हैं कि हर अगली तारीख आपके confirm करने के बाद ही calendar में जाए, तो यह chapter आपके लिए है।', 'Namaste! Agar aap chahte hain ki har agli taareekh aapke confirm karne ke baad hi calendar mein jaaye, to yeh chapter aapke liye hai.',
    [S('Settings खोलकर Court orders वाले हिस्से में Add the next date automatically का switch बंद कीजिए।', 'Settings kholkar Court orders wale hisse mein Add the next date automatically ka switch band kijiye.', seq(nav('Settings'), async (pg, h) => { await pg.getByText('Add the next date automatically').first().scrollIntoViewIfNeeded(); await h.wait(600); const sw = pg.getByText('Add the next date automatically').first().locator('xpath=ancestor::div[2]').locator('input, [role=switch], button').last(); await h.click(sw); await h.wait(1200); })),
     S('अब Court Orders में जाकर वही order फिर से पढ़ाइए। Add court order दबाइए और order का text paste कीजिए।', 'Ab Court Orders mein jaakar order padhaiye. Add court order dabaiye aur order ka text paste kijiye.', seq(nav('Court Orders'), btn('Add court order', 1200), async (pg, h) => { const ta = pg.locator('textarea').first(); await h.click(ta); await ta.fill(ORDER); await h.wait(1200); })),
     S('Read order दबाइए। इस बार तारीख अपने आप calendar में नहीं जुड़ती, वह आपकी confirmation का इंतज़ार करती है।', 'Read order dabaiye. Is baar taareekh apne aap calendar mein nahin judti, woh aapki confirmation ka intezaar karti hai.', btn('Read order', 2500)),
     S('तारीख मूल order से मिलाइए, और सही हो तो confirm कीजिए। तब वह calendar और diary में जुड़ती है।', 'Taareekh mool order se milaiye, aur sahi ho to confirm kijiye. Tab woh calendar aur diary mein judti hai.', async (pg, h) => { const c = pg.getByRole('button', { name: /Confirm|Add to calendar/ }).first(); if (await c.count()) { await h.click(c); await h.wait(2000); } else await h.wait(2500); })],
    'यह setting बदलकर आप तय करते हैं कि तारीखें अपने आप जुड़ें या आपके confirm करने पर।', 'Yeh setting badalkar aap tay karte hain ki taareekhein apne aap judein ya aapke confirm karne par.'),

  mk(33, 'hearings-week-and-clashes', 'Hearings Week View and Clash Warnings',
    'नमस्ते! अब देखते हैं Hearings का हफ़्ते वाला view, और जब दो hearings एक ही समय पर हों।', 'Namaste! Ab dekhte hain Hearings ka hafte wala view, aur jab do hearings ek hi samay par hon.',
    [S('Hearings में हफ़्ते का view खुलता है, हर दिन की hearings समय और court के साथ।', 'Hearings mein hafte ka view khulta hai, har din ki hearings samay aur court ke saath.', nav('Hearings')),
     S('अगर एक ही समय पर दो अलग courts में hearings हैं, तो ऊपर लाल रंग में Conflict की चेतावनी आती है, और उन hearings पर निशान लग जाता है।', 'Agar ek hi samay par do alag courts mein hearings hain, to upar laal rang mein Conflict ki chetavni aati hai, aur un hearings par nishaan lag jaata hai.', async (pg, h) => { await h.move(pg.getByText(/Conflict/).first()); await h.wait(3500); }),
     S('Week और Day के बटन से view बदलिए। नई hearing के लिए Add hearing, और calendar में ले जाने के लिए Export ics है।', 'Week aur Day ke button se view badaliye. Nayi hearing ke liye Add hearing, aur calendar mein le jaane ke liye Export ics hai.', seq(btn('Day', 1800), btn('Week', 1500), async (pg, h) => { await h.move(pg.getByRole('button', { name: /Export/ }).first()); await h.wait(1500); await h.move(pg.getByRole('button', { name: /Add hearing/ }).first()); await h.wait(1500); }))],
    'Clash की चेतावनी से आप पहले ही किसी साथी को वह hearing सौंप सकते हैं।', 'Clash ki chetavni se aap pehle hi kisi saathi ko woh hearing saunp sakte hain.'),

  mk(34, 'creating-an-invoice', 'Creating an Invoice',
    'नमस्ते! अब देखते हैं कि अपने client के लिए invoice कैसे बनाते हैं।', 'Namaste! Ab dekhte hain ki apne client ke liye invoice kaise banate hain.',
    [S('Billing and Finance में ऊपर तीन आँकड़े हैं: इस महीने की वसूली, बकाया, और तीस दिन से ज़्यादा पुराना बकाया। नीचे सारे invoices की list है।', 'Billing and Finance mein upar teen aankde hain: is mahine ki vasooli, bakaaya, aur tees din se zyada purana bakaaya. Neeche saare invoices ki list hai.', nav('Billing & Finance')),
     S('New invoice दबाइए। Case चुनिए, विवरण लिखिए और GST से पहले की रकम डालिए।', 'New invoice dabaiye. Case chuniye, vivaran likhiye aur GST se pehle ki rakam daaliye.', async (pg, h) => { await h.click(pg.getByRole('button', { name: /New invoice/ }).first()); await h.wait(800); const f = pg.locator('form'); await h.type(f.getByPlaceholder(/Professional fees/), 'Drafting and appearance, November'); await h.type(f.locator('input').nth(1), '25000'); }),
     S('अगर आपका GST registration है तो GST चुनिए। फिर Create invoice दबाइए, और invoice list में जुड़ जाता है।', 'Agar aapka GST registration hai to GST chuniye. Phir Create invoice dabaiye, aur invoice list mein jud jaata hai.', async (pg, h) => { await h.click(pg.getByRole('button', { name: 'Create invoice' })); await h.wait(2200); })],
    'Invoice बनते ही उसकी स्थिति, यानी Paid, Unpaid या Overdue, list में दिखती है।', 'Invoice bante hi uski sthiti, yaani Paid, Unpaid ya Overdue, list mein dikhti hai.'),

  mk(35, 'tasks-and-labels', 'Adding a Task and a Label',
    'नमस्ते! इस chapter में हम नया task और नया label जोड़ना सीखेंगे।', 'Namaste! Is chapter mein hum naya task aur naya label jodna seekhenge.',
    [S('My Workspace में New task दबाइए। काम लिखिए, case चुनिए, किसे सौंपना है और कब तक, यह भरिए।', 'My Workspace mein New task dabaiye. Kaam likhiye, case chuniye, kise saunpna hai aur kab tak, yeh bhariye.', seq(nav('My Workspace'), btn('New task', 900), async (pg, h) => { const f = pg.locator('form'); await h.type(f.getByPlaceholder(/What needs/), 'Prepare list of documents for next hearing'); await h.wait(500); await f.locator('input[type=date]').fill(plus(5)); await h.wait(600); })),
     S('Add task दबाते ही काम आपकी list में जुड़ जाता है।', 'Add task dabate hi kaam aapki list mein jud jaata hai.', async (pg, h) => { await h.click(pg.getByRole('button', { name: 'Add task' })); await h.wait(2000); }),
     S('अब Labels में जाकर Add label दबाइए। एक छोटा code, रंग और पूरा नाम डालिए।', 'Ab Labels mein jaakar Add label dabaiye. Ek chhota code, rang aur poora naam daaliye.', seq(nav('Labels'), btn('Add label', 900), async (pg, h) => { const f = pg.locator('form'); await h.type(f.locator('input[type=text]').first(), 'TAX'); await h.type(f.locator('input[type=text]').nth(1), 'Tax matters'); })),
     S('Add label दबाइए, और नया label list में आ जाता है, जिससे आप cases को tag कर सकते हैं।', 'Add label dabaiye, aur naya label list mein aa jaata hai, jisse aap cases ko tag kar sakte hain.', async (pg, h) => { await h.click(pg.getByRole('button', { name: 'Add label' }).last()); await h.wait(2000); })],
    'छोटे-छोटे काम और labels से पूरी practice व्यवस्थित रहती है।', 'Chhote-chhote kaam aur labels se poori practice vyavasthit rehti hai.'),

  mk(36, 'copilot', 'Copilot',
    'नमस्ते! ऊपर Copilot का बटन है। देखते हैं यह क्या दिखाता है।', 'Namaste! Upar Copilot ka button hai. Dekhte hain yeh kya dikhata hai.',
    [S('Copilot दबाइए। दाईं तरफ एक panel खुलता है, जिसमें आपके अपने records से सुझाव आते हैं।', 'Copilot dabaiye. Daayin taraf ek panel khulta hai, jisme aapke apne records se sujhaav aate hain.', btn('Copilot', 2500)),
     S('जैसे: किस order की अगली तारीख confirm करनी है, कौन सी दो hearings एक ही समय पर हैं, और किस limitation की तारीख़ पास है।', 'Jaise: kis order ki agli taareekh confirm karni hai, kaun si do hearings ek hi samay par hain, aur kis limitation ki taareekh paas hai.', async (pg, h) => { await h.wait(4500); }),
     S('नीचे आपके खुले काम और limitation की चेतावनियाँ भी हैं। Ask में आप अपना सवाल भी लिख सकते हैं।', 'Neeche aapke khule kaam aur limitation ki chetavniyaan bhi hain. Ask mein aap apna sawaal bhi likh sakte hain.', async (pg, h) => { await h.move(pg.getByPlaceholder(/Ask Copilot/)); await h.wait(3500); })],
    'Copilot आपकी अपनी list को एक जगह जोड़कर दिखाता है।', 'Copilot aapki apni list ko ek jagah jodkar dikhata hai.'),

  mk(37, 'case-brain-question', 'Asking AI Case Brain a Question',
    'नमस्ते! अब AI Case Brain में सवाल पूछकर देखते हैं।', 'Namaste! Ab AI Case Brain mein sawaal poochkar dekhte hain.',
    [S('AI Case Brain खोलिए और ऊपर से वह case चुनिए जिसके बारे में पूछना है।', 'AI Case Brain kholiye aur upar se woh case chuniye jiske baare mein poochna hai.', async (pg, h) => { await h.click(pg.getByText('AI Case Brain', { exact: true }).first()); await h.wait(1500); const sel = pg.locator('select').last(); if (await sel.count()) { await h.select(sel, 'Sharma Traders v. Apex Logistics').catch(() => {}); } await h.wait(800); }),
     S('नीचे message box में सवाल लिखिए, जैसे: इस case की अगली hearing कब है।', 'Neeche message box mein sawaal likhiye, jaise: is case ki agli hearing kab hai.', async (pg, h) => { await h.type(pg.getByPlaceholder(/Message AI Case Brain/), 'When is the next hearing in this case?'); await pg.keyboard.press('Enter'); await h.wait(3500); }),
     S('इस browser वाली demo copy में जवाब case के अपने records से बनता है। असली AI जवाब server से जुड़ने पर आते हैं, और हर जवाब अपने records से ज़रूर जाँचिए।', 'Is browser wali demo copy mein jawab case ke apne records se banta hai. Asli AI jawab server se judne par aate hain, aur har jawab apne records se zaroor jaanchiye.', scroll(200))],
    'AI एक सहायक है, आपके फ़ैसले की जगह नहीं।', 'AI ek sahayak hai, aapke faisle ki jagah nahin.'),

  mk(38, 'uploading-a-document', 'Uploading a Document to a Case',
    'नमस्ते! अब देखते हैं कि case में document कैसे जोड़ते हैं।', 'Namaste! Ab dekhte hain ki case mein document kaise jodte hain.',
    [S('Case खोलिए और plus Document दबाइए। यहाँ लिखा है कि file इसी browser में रहती है, server पर नहीं जाती।', 'Case kholiye aur plus Document dabaiye. Yahan likha hai ki file isi browser mein rehti hai, server par nahin jaati.', seq(nav('Cases'), clickText('Sharma Traders v. Apex Logistics', { wait: 2000 }), btn('+ Document', 1500))),
     S('Case और document का प्रकार चुनिए, चाहें तो शीर्षक लिखिए, और Choose file दबाकर file चुनिए। यह काल्पनिक text file है।', 'Case aur document ka prakaar chuniye, chaahein to sheershak likhiye, aur Choose file dabakar file chuniye. Yeh kaalpanik text file hai.', async (pg, h) => { const f = pg.locator('form, [role=dialog]').first(); await h.type(pg.getByPlaceholder(/Defaults to the file name/), 'Demo note on cross-examination'); const [fc] = await Promise.all([pg.waitForEvent('filechooser'), h.click(pg.getByRole('button', { name: /Choose file/ }))]); await fc.setFiles({ name: 'demo-note.txt', mimeType: 'text/plain', buffer: Buffer.from('Synthetic demo document for the Legal Staff product tour. Not a real record.') }); await h.wait(2500); }),
     S('अब Documents tab खोलिए, और नया document case की list में दिखता है।', 'Ab Documents tab kholiye, aur naya document case ki list mein dikhta hai.', async (pg, h) => { await h.click(pg.getByRole('button', { name: 'Documents', exact: true }).last()); await h.wait(2200); })],
    'हर case के papers उसी case के साथ जुड़े रहते हैं।', 'Har case ke papers usi case ke saath jude rehte hain.'),

  mk(39, 'new-limitation-calculation', 'Starting a New Limitation Calculation',
    'नमस्ते! अब अपनी एक नई limitation calculation शुरू करते हैं।', 'Namaste! Ab apni ek nayi limitation calculation shuru karte hain.',
    [S('Legal Deadlines में New calculation दबाइए। मामले का नाम लिखिए और नीचे से लागू होने वाला नियम चुनिए।', 'Legal Deadlines mein New calculation dabaiye. Maamle ka naam likhiye aur neeche se laagu hone wala niyam chuniye.', seq(nav('Legal Deadlines'), btn('New calculation', 1200), async (pg, h) => { await h.type(pg.getByPlaceholder(/Appeal against decree/), 'Appeal against decree in a demo money suit'); await h.wait(600); })),
     S('जिस फ़ैसले या decree से गिनती शुरू होती है, उसकी तारीख डालिए। Certified copy की अर्ज़ी की तारीख हो तो वह भी, वरना खाली छोड़ दीजिए।', 'Jis faisle ya decree se ginti shuru hoti hai, uski taareekh daaliye. Certified copy ki arzi ki taareekh ho to woh bhi, warna khaali chhod dijiye.', async (pg, h) => { const d = pg.locator('input[type=date]').first(); await h.move(d); await d.fill(plus(-20)); await h.wait(1200); }),
     S('Start calculation दबाइए। नीचे हर कदम दिखता है, और नतीजा समीक्षा के लिए रुकता है। आपके approve करने से पहले कुछ भी भेजा या alert नहीं किया जाता।', 'Start calculation dabaiye. Neeche har kadam dikhta hai, aur nateeja sameeksha ke liye rukta hai. Aapke approve karne se pehle kuch bhi bheja ya alert nahin kiya jaata.', async (pg, h) => { await h.click(pg.getByRole('button', { name: 'Start calculation' })); await h.wait(2500); await pg.mouse.wheel(0, 250); await h.wait(1500); })],
    'याद रखिए, अंतिम तारीख हमेशा Act और court के नियमों से जाँचिए।', 'Yaad rakhiye, antim taareekh hamesha Act aur court ke niyamon se jaanchiye.')
];
