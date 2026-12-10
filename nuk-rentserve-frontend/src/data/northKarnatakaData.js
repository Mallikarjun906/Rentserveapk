// UK RentServe — North Karnataka Domain Data & Copy

export const NORTH_KARNATAKA_CITIES = [
  { name: 'Bagalkot', kannada: 'ಬಾಗಲಕೋಟೆ', district: 'Bagalkot', tag: 'Headquarters' },
  { name: 'Hubballi–Dharwad', kannada: 'ಹುಬ್ಬಳ್ಳಿ–ಧಾರವಾಡ', district: 'Dharwad', tag: 'Commercial Hub' },
  { name: 'Belagavi', kannada: 'ಬೆಳಗಾವಿ', district: 'Belagavi', tag: 'Education & Trade' },
  { name: 'Vijayapura', kannada: 'ವಿಜಯಪುರ', district: 'Vijayapura', tag: 'Heritage City' },
  { name: 'Kalaburagi', kannada: 'ಕಲಬುರಗಿ', district: 'Kalaburagi', tag: 'Regional Center' },
  { name: 'Ballari', kannada: 'ಬಳ್ಳಾರಿ', district: 'Ballari', tag: 'Industrial Hub' },
  { name: 'Hampi / Hosapete', kannada: 'ಹಂಪಿ / ಹೊಸಪೇಟೆ', district: 'Vijayanagara', tag: 'Tourism & Stays' },
  { name: 'Gadag', kannada: 'ಗದಗ', district: 'Gadag', tag: 'Township' },
  { name: 'Koppal', kannada: 'ಕೊಪ್ಪಳ', district: 'Koppal', tag: 'Growing Hub' },
  { name: 'Raichur', kannada: 'ರಾಯಚೂರು', district: 'Raichur', tag: 'Education & Agri' },
  { name: 'Bidar', kannada: 'ಬೀದರ್', district: 'Bidar', tag: 'North Frontier' },
  { name: 'Haveri', kannada: 'ಹಾವೇರಿ', district: 'Haveri', tag: 'Transit Hub' },
  { name: 'Jamkhandi', kannada: 'ಜಮಖಂಡಿ', district: 'Bagalkot', tag: 'Taluk Hub' },
  { name: 'Mudhol', kannada: 'ಮುಧೋಳ', district: 'Bagalkot', tag: 'Taluk Hub' },
];

export const RENTAL_CATEGORIES = [
  { id: 'all', label: 'All Rentals', backendType: '', desc: 'Every verified space' },
  { id: 'house', label: 'Houses', backendType: 'house', desc: 'Independent homes & villas' },
  { id: 'apartment', label: 'Apartments', backendType: 'house', keyword: 'apartment', desc: '1BHK, 2BHK & 3BHK flats' },
  { id: 'room', label: 'Rooms', backendType: 'room', desc: 'Single & shared rooms' },
  { id: 'PG', label: 'PGs & Hostels', backendType: 'PG', desc: 'Student & working PGs' },
  { id: 'shop', label: 'Shops', backendType: 'shop', desc: 'Retail & showroom spaces' },
  { id: 'commercial', label: 'Commercial', backendType: 'shop', keyword: 'commercial', desc: 'Offices & godowns' },
];

export const SERVICE_CATEGORIES_META = [
  { name: 'Electrician', kannada: 'ವಿದ್ಯುತ್ ತಜ್ಞ', slug: 'electrician', desc: 'Wiring, MCBs, fans & inverter setup', img: '/assets/images/service-electrician.webp' },
  { name: 'Plumber', kannada: 'ಪ್ಲಂಬರ್', slug: 'plumber', desc: 'Tap leaks, pipelines & tank fitting', img: '/assets/images/cat-plumber.webp' },
  { name: 'Carpenter', kannada: 'ಬಡಗಿ', slug: 'carpenter', desc: 'Doors, locks, furniture & woodwork', img: '/assets/images/cat-carpenter.webp' },
  { name: 'Painter', kannada: 'ಪೇಂಟರ್', slug: 'painter', desc: 'Interior, exterior & waterproofing', img: '/assets/images/service-painter.webp' },
  { name: 'Cleaning', kannada: 'ಸ್ವಚ್ಛತೆ', slug: 'cleaning', desc: 'Deep home, kitchen & tank cleaning', img: '/assets/images/apartment-interior2.webp' },
  { name: 'AC Repair', kannada: 'ಎಸಿ ದುರಸ್ತಿ', slug: 'ac-repair', desc: 'AC servicing, gas refill & installation', img: '/assets/images/cat-ac-service.webp' },
  { name: 'Appliance Repair', kannada: 'ಉಪಕರಣ ದುರಸ್ತಿ', slug: 'appliance-repair', desc: 'Fridge, washing machine & geyser', img: '/assets/images/service-painting.webp' },
  { name: 'Home Maintenance', kannada: 'ಮನೆ ನಿರ್ವಹಣೆ', slug: 'home-maintenance', desc: 'General handyman & society upkeep', img: '/assets/images/hero-indian-home.webp' },
];

export const TRANSPORT_MODES = [
  {
    id: 'auto',
    apiType: 'auto',
    tag: 'AUTO',
    title: 'Auto Rickshaw',
    kannada: 'ಆಟೋ ರಿಕ್ಷಾ',
    capacity: 'Up to 3 passengers',
    rateLabel: 'Local metered & fixed town trips',
    desc: 'Quick doorstep pickups for daily market, college and station commutes across town.',
    img: '/assets/images/auto-rickshaw2.webp',
  },
  {
    id: 'car',
    apiType: 'car',
    tag: 'CAB',
    title: 'City & Outstation Cab',
    kannada: 'ಪ್ರಯಾಣಿಕರ ಕಾರು',
    capacity: '4–7 passengers + luggage',
    rateLabel: 'AC Sedans & SUVs',
    desc: 'Comfortable point-to-point cabs for family visits, railway/airport drops and inter-city trips.',
    img: '/assets/images/taxi-india.webp',
  },
  {
    id: 'car-rental',
    apiType: 'car',
    tag: 'CAR RENTAL',
    title: 'Scheduled Car Rental',
    kannada: 'ಬಾಡಿಗೆ ಕಾರು',
    capacity: 'Full-day / half-day hire',
    rateLabel: 'Flexible hourly & daily packages',
    desc: 'Pre-book a chauffeur-driven car for weddings, business travel, or temple & heritage tours.',
    img: '/assets/images/car-india.webp',
  },
  {
    id: 'goods-van',
    apiType: 'goods-van',
    tag: 'GOODS VAN',
    title: 'Goods & Shifting Van',
    kannada: 'ಸರಕು ವಾಹನ',
    capacity: 'Up to 750 kg payload',
    rateLabel: 'House shifting & shop deliveries',
    desc: 'Reliable carriers for shifting PG luggage, furniture, appliances, and commercial stock.',
    img: '/assets/images/goods-van.webp',
  },
];

export const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose Your Location & Need',
    desc: 'Pick your city or taluk across North Karnataka and search rentals, local trades, or transport.',
  },
  {
    step: '02',
    title: 'Compare Verified Local Listings',
    desc: 'View real photos, transparent pricing, and admin-verified service providers and drivers.',
  },
  {
    step: '03',
    title: 'Connect & Track Directly',
    desc: 'Send booking requests, chat in real time, and track live GPS trips with zero hidden commission.',
  },
];

export const WHY_CHOOSE_ITEMS = [
  {
    title: 'Admin-Verified Providers & Drivers',
    desc: 'Every service technician and driver submits government ID, licence, and address proof before going live.',
  },
  {
    title: 'Zero Brokerage Rentals',
    desc: 'Connect directly with property owners and verified student rental partners across North Karnataka.',
  },
  {
    title: 'Live GPS Dispatch & Private Chat',
    desc: 'Nearby drivers are matched automatically by distance with live trip tracking and in-app chat.',
  },
  {
    title: 'Built for North Karnataka',
    desc: 'Bilingual Kannada-friendly interface tailored for Bagalkot, Hubballi–Dharwad, Belagavi, Vijayapura, Kalaburagi & beyond.',
  },
];

export const LANDING_FAQS = [
  {
    q: 'Can I browse rentals and services without an account?',
    a: 'Yes. You can browse all public rental properties and service provider listings freely on the website. Signing in with your mobile OTP or password is required to submit bookings, save favourites, or chat with owners and providers.',
  },
  {
    q: 'How do I book an auto, cab, or goods van?',
    a: 'To access UK RentServe transport services, please download our mobile application. Customer transport booking is exclusively available in our Android mobile app, while drivers can register and upload verification documents on the website.',
  },
  {
    q: 'How are service providers and drivers verified on UK RentServe?',
    a: 'Every service provider and transport driver submits profile photos, government ID (Aadhaar/address proof), and driving licence / vehicle RC documents. Accounts go live only after administrator verification.',
  },
  {
    q: 'How does driver registration and verification work?',
    a: 'Independent auto, car, and goods-van drivers can register on the website by completing mobile OTP verification and uploading their photo, Driving Licence, Vehicle RC, and address proof for administrator review.',
  },
  {
    q: 'Is there any brokerage for renting a house, room, PG or shop?',
    a: 'No. UK RentServe connects tenants directly with property owners and verified student partners with zero brokerage charges.',
  },
  {
    q: 'How can property owners, technicians or drivers join UK RentServe?',
    a: 'Visit the registration hub to create a Property Owner, Service Provider, Transport Driver, or Student Partner account. Owners can list properties immediately, while providers and drivers unlock live requests after verification.',
  },
  {
    q: 'Which regions does UK RentServe currently cover?',
    a: 'UK RentServe focuses on North Karnataka — including Bagalkot, Hubballi–Dharwad, Belagavi, Vijayapura, Kalaburagi, Ballari, Hampi–Hosapete, Gadag, Koppal, Raichur, Bidar, and Haveri.',
  },
];

export const AMENITIES = [
  ['Wi-Fi', 'High-Speed Wi-Fi'],
  ['Parking', 'Two/Four-Wheeler Parking'],
  ['Water', '24/7 Water Supply'],
  ['Power', 'Power Backup'],
  ['Security', 'CCTV / Security'],
  ['Furnished', 'Furnished Options'],
];
