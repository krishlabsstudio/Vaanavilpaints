// Hand-written UI strings. Tamil is provided for core navigation/CTAs only; long-form content stays English until professionally translated.
const D = {
  en: { home: "Home", about: "About", products: "Products", colours: "Colour Ideas", services: "Painting Services", gallery: "Gallery", calculator: "Paint Calculator", blog: "Blog",
    contact: "Contact", cart: "Cart", login: "Login", account: "Account", whatsapp: "WhatsApp", viewProducts: "View products", getEstimate: "Painting enquiry",
    heroTitle: "Colour Your Dreams", heroSub: "Paint products and home painting services from Poolangulam, Tenkasi District.",
    addToCart: "Add to cart", enquire: "WhatsApp enquiry", packSize: "Pack size", featured: "Featured products", seeAll: "See all", ideas: "Colour ideas for your home",
    callUs: "Call us", visit: "Visit us", language: "தமிழ்" },
  ta: { home: "முகப்பு", about: "எங்களைப் பற்றி", products: "தயாரிப்புகள்", colours: "நிற யோசனைகள்", services: "பெயிண்டிங் சேவைகள்", gallery: "கேலரி", calculator: "பெயிண்ட் கணக்கீடு", blog: "வலைப்பதிவு",
    contact: "தொடர்புக்கு", cart: "கார்ட்", login: "உள்நுழை", account: "கணக்கு", whatsapp: "வாட்ஸ்அப்", viewProducts: "தயாரிப்புகளைப் பார்க்க", getEstimate: "பெயிண்டிங் விசாரணை",
    heroTitle: "நிறங்கள் மட்டும் இல்லை… உங்கள் கனவுகளுக்கு வாழ்க்கை தரும் வண்ணங்கள்!", heroSub: "பூலாங்குளம், தென்காசி மாவட்டத்தில் இருந்து பெயிண்ட் தயாரிப்புகள் மற்றும் வீட்டு பெயிண்டிங் சேவைகள்.",
    addToCart: "கார்ட்டில் சேர்", enquire: "வாட்ஸ்அப் விசாரணை", packSize: "பேக் அளவு", featured: "முக்கிய தயாரிப்புகள்", seeAll: "அனைத்தையும் பார்", ideas: "உங்கள் வீட்டிற்கான நிற யோசனைகள்",
    callUs: "அழைக்க", visit: "நேரில் வர", language: "English" },
};
export const t = (lang, k) => (D[lang] && D[lang][k]) || D.en[k] || k;
// Pages that have a real Tamil UI version (used for canonical/hreflang decisions)
export const TA_PATHS = new Set(["", "/products", "/services", "/colour-combinations", "/paint-calculator", "/contact"]);
