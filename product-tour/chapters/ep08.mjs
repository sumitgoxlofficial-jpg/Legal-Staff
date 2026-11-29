// Chapter 08 – Adding Clients and Cases. Fictional data only. Every action below is a real form in the app (checked against app-views.js).
export const id = 'ep08-adding-clients-and-cases', title = 'Adding Clients and Cases', number = 8;
const hearing = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
export const scenes = [
  { card: ['Adding Clients and Cases', 'Legal Staff · Chapter 08'], sub: 'Is chapter mein hum client aur case add karna seekhenge.',
    say: 'नमस्ते! इस chapter में हम सीखेंगे कि Legal Staff में client और case कैसे add करते हैं।' },
  { sub: 'Sabse pehle sidebar se Clients CRM kholiye, phir New client dabaiye.',
    say: 'सबसे पहले sidebar से Clients CRM खोलिए, और फिर New client दबाइए।',
    run: async (pg, h) => { await h.click(pg.getByText('Clients CRM').first()); await h.wait(600); await h.click(pg.getByRole('button', { name: '+ New client' })); } },
  { sub: 'Client ka naam, type, city, contact person, phone aur email bhariye. Yeh sab demo ke liye kaalpanik data hai.',
    say: 'Client का नाम, type, city, contact person, phone और email भरिए। यह सब demo के लिए काल्पनिक data है।',
    run: async (pg, h) => {
      const f = pg.locator('form');
      await h.type(f.locator('input[type=text]').first(), 'Anita Verma');
      await h.type(f.locator('input[type=text]').nth(1), 'Ranchi');
      await h.type(f.locator('input[type=text]').nth(2), 'Anita Verma');
      await h.type(f.locator('input[type=tel]'), '90000 00001');
      await h.type(f.locator('input[type=email]'), 'anita.verma@demo.invalid');
    } },
  { sub: 'Add client dabate hi client list mein aa jaata hai.',
    say: 'Add client दबाते ही client list में आ जाता है।',
    run: async (pg, h) => { await h.click(pg.getByRole('button', { name: 'Add client' })); await h.wait(1200); } },
  { sub: 'Ab New case dabaiye. Case ka title, case number aur court bhariye.',
    say: 'अब New case दबाइए। Case का title, case number और court भरिए।',
    run: async (pg, h) => {
      await h.click(pg.getByRole('button', { name: '+ New case' })); await h.wait(700);
      const f = pg.locator('form');
      await h.type(f.getByPlaceholder('Party A v. Party B'), 'Anita Verma v. Ranchi Housing Society');
      await h.type(f.getByPlaceholder('Case type and number'), 'Civil Suit 112/2026');
      await h.type(f.getByPlaceholder('Court and courtroom'), 'Civil Judge (Senior Division), Ranchi');
    } },
  { sub: 'Stage chuniye, client select kijiye, aur agli hearing ki date daaliye. Baaki fields optional hain, baad mein bhi bhar sakte hain.',
    say: 'Stage चुनिए, client select कीजिए, और अगली hearing की date डालिए। बाकी fields optional हैं, बाद में भी भर सकते हैं।',
    run: async (pg, h) => {
      const f = pg.locator('form');
      await h.select(f.locator('select').nth(1), 'Anita Verma');
      await h.wait(400); await f.locator('input[type=date]').scrollIntoViewIfNeeded(); await h.move(f.locator('input[type=date]')); await f.locator('input[type=date]').fill(hearing);
    } },
  { sub: 'Save karte hi case ban jaata hai, aur hearing aapke calendar mein jud jaati hai.',
    say: 'Save करते ही case बन जाता है, और hearing आपके calendar में जुड़ जाती है।',
    run: async (pg, h) => { const f = pg.locator('form'); await h.click(f.locator('button').last()); await h.wait(1500); await h.click(pg.getByText('Cases', { exact: true }).first()); await h.wait(1500); } },
  { sub: 'Dhyan rahe: case number aur court sahi bharein, kyunki orders aur hearings isi case se jude rehte hain.',
    say: 'ध्यान रहे: case number और court सही भरें, क्योंकि orders और hearings इसी case से जुड़े रहते हैं।' },
  { card: ['Next: reading a court order', 'Legal Staff · legalstaff.in'], sub: 'Agle chapter mein hum court order padhna seekhenge.',
    say: 'अगले chapter में हम court order पढ़ना सीखेंगे। धन्यवाद!' }
];
