// Narration for the SaaS overview video. `say` is what the voice speaks (Devanagari, English product terms kept in Latin);
// `sub` is the Hinglish (Roman) subtitle shown on screen. Every claim comes from the landing page copy; WhatsApp is deliberately not mentioned.
export const SCENES = [
  { card: ['Legal Staff', 'Practice management for Indian advocates and law firms'], sub: 'Namaste! Legal Staff mein aapka swagat hai. Yeh Bharatiya advocates aur law firms ke liye practice management software hai.',
    say: 'नमस्ते! Legal Staff में आपका स्वागत है। यह भारतीय advocates और law firms के लिए बना practice management software है।' },
  { sel: '#top', sub: 'Har case, order aur hearing date ek hi jagah. Jab naya court order aata hai, Legal Staff use padhkar agli date nikalta hai.',
    say: 'हर case, order और hearing date एक ही जगह। जब कोई नया court order आता है, तो Legal Staff उसे पढ़कर अगली date निकालता है।' },
  { sel: '#platform', sub: 'Ek workspace mein aapki poori practice: cases, court orders, diary, documents, clients aur billing.',
    say: 'एक workspace में आपकी पूरी practice: cases, court orders, diary, documents, clients और billing।' },
  { sel: '#new', sub: 'Aapka chamber ek hi jagah par saath mein kaam aur baat kar sakta hai.',
    say: 'आपका chamber एक ही जगह पर साथ में काम और बात कर सकता है।' },
  { sel: '#workflow', sub: 'Naya order aane se reminder tak, kuch bhi do baar nahi bharna padta. Agli date settings ke hisaab se apne aap ya aapke confirm karne par diary mein jaati hai.',
    say: 'नया order आने से लेकर reminder तक, कुछ भी दो बार नहीं भरना पड़ता। अगली date settings के हिसाब से अपने आप, या आपके confirm करने पर, diary में जाती है।' },
  { sel: '#ai', sub: 'AI se apne case ke baare mein poochhiye, aur dekhiye ki har jawab kahaan se aaya hai.',
    say: 'AI से अपने case के बारे में पूछिए, और देखिए कि हर जवाब कहाँ से आया है।' },
  { sel: '#security', sub: 'Aapki firm ke records sirf aapki firm ke liye private rehte hain.',
    say: 'आपकी firm के records सिर्फ़ आपकी firm के लिए private रहते हैं।' },
  { sel: '#pricing', sub: 'Solo, Professional aur Firm, teen plans hain. Har plan saat din ke free trial se shuru hota hai, aur trial ke liye payment ki zaroorat nahi.',
    say: 'Solo, Professional और Firm, तीन plans हैं। हर plan सात दिन के free trial से शुरू होता है, और trial के लिए payment की ज़रूरत नहीं है।' },
  { card: ['Start your free trial', 'legalstaff.in'], sub: 'Apna free trial aaj hi shuru kijiye, legalstaff.in par.',
    say: 'अपना free trial आज ही शुरू कीजिए, legalstaff.in पर।' }
];
