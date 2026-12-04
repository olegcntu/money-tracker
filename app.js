/* Money Tracker: an offline-first personal finance PWA.
   Plain JavaScript with no dependencies and no build step. All data stays on the device (IndexedDB). */
'use strict';
(function () {
  /* ================= Constants ================= */
  // Storage identifiers come from the app's Russian name ("Uchet deneg"). Keep them stable:
  // saved data and backups depend on them.
  const APP_ID = 'uchet-deneg';
  const APP_VERSION = '1.5.0';
  const BACKUP_FORMAT = 1;
  const DB_NAME = 'uchet-deneg';
  const DB_STORE = 'kv';
  const DB_KEY = 'state';
  const LS_STATE = 'uchet-deneg-state';
  const LS_UI = 'uchet-deneg-ui';
  const CURRENCIES = ['EUR', 'UAH', 'USD'];
  const DEFAULT_RATES = { UAH: 49.63, USD: 0.911 };
  const DAY = 86400000;
  const NB = ' ';
  const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTHS_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
  const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  // Account and category palette: lively but not neon, with a white glyph readable on every color
  const PALETTE = [
    '#f25c70', '#f27e61', '#f19f4e', '#eeb532', '#a5cd48', '#50c75e', '#44b47c', '#34cda4', '#2ebfc9', '#45aaf0', '#5786f1', '#6868ec',
    '#9a6ee5', '#c469d6', '#da66af', '#f4739f', '#b46c44', '#d89b52', '#8494af', '#4774a6', '#4c5a75', '#a647a6', '#699e44', '#2e85aa'
  ];
  // Order of automatic color assignment, so that neighbouring colors are clearly distinct
  const ASSIGN_ORDER = [9, 0, 5, 2, 12, 8, 15, 3, 10, 1, 7, 13, 4, 19, 16, 11, 6, 14, 17, 23, 21, 22, 18, 20];
  // Colors from earlier versions are mapped to the current palette when data is loaded
  const PASTEL_1_1 = [
    '#de828e', '#e59480', '#e3a86d', '#d6b15c', '#a2b86f', '#74b47c', '#65a485', '#5fb49d', '#56adb3', '#70add7', '#7c9ade', '#8e8ed7',
    '#aa92d3', '#bc8bc6', '#c889b1', '#e396b0', '#a47c65', '#c3a179', '#919bac', '#637e9c', '#586174', '#9c639c', '#75955f', '#4d859d'
  ];
  const OLD_COLORS = new Map(PASTEL_1_1.map((c, i) => [c, PALETTE[i]]));
  [['#ef5350', 0], ['#f57c3a', 1], ['#f4b400', 3], ['#c0a24a', 17], ['#9ccc3d', 4], ['#3dbb6e', 5], ['#26866a', 6], ['#1fb0a2', 7],
    ['#29a3e0', 9], ['#4a7bf0', 10], ['#4c5bd4', 11], ['#7a5ce6', 12], ['#a55ad8', 13], ['#d2559f', 14], ['#f26d94', 15], ['#b0744e', 16],
    ['#d39352', 2], ['#7b8496', 18], ['#56698f', 19], ['#3b4252', 20]].forEach((p) => OLD_COLORS.set(p[0], PALETTE[p[1]]));
  const UNCAT = { id: null, name: 'Без категории', color: '#8e8e96', icon: 'question' };
  const GROUP_ORDER = { accounts: 0, savings: 1, hidden: 2 };

  /* Icons: 24×24 viewBox, 1.8 stroke width */
  const DOT = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 1) + '" fill="currentColor" stroke="none"/>';
  const ICONS = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    chevL: '<path d="m15 5-7 7 7 7"/>',
    chevR: '<path d="m9 5 7 7-7 7"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    chevU: '<path d="m6 15 6-6 6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    trash: '<path d="M4 7h16"/><path d="M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7"/><path d="m6 7 .9 12.6c.1.8.7 1.4 1.5 1.4h7.2c.8 0 1.4-.6 1.5-1.4L18 7"/><path d="M10 11v6M14 11v6"/>',
    pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/>' + DOT(4.75, 6.5, 1.1) + DOT(4.75, 12, 1.1) + DOT(4.75, 17.5, 1.1),
    pie: '<path d="M11 5a8 8 0 1 0 8 8h-8z"/><path d="M13.5 2.5a8 8 0 0 1 8 8h-8z"/>',
    upload: '<path d="M12 15V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M5 14v4.5c0 .8.7 1.5 1.5 1.5h11c.8 0 1.5-.7 1.5-1.5V14"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 14v4.5c0 .8.7 1.5 1.5 1.5h11c.8 0 1.5-.7 1.5-1.5V14"/>',
    fileIn: '<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v5h5"/><path d="M12 11v6M9.5 14.5 12 17l2.5-2.5"/>',
    alert: '<path d="M10.3 4.2 2.8 17.3a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5V14"/>' + DOT(12, 17, 1),
    transfer: '<path d="M4 8.5h14.5"/><path d="m15 5 3.5 3.5L15 12"/><path d="M20 15.5H5.5"/><path d="M9 12l-3.5 3.5L9 19"/>',
    arrowIn: '<path d="M17 7 7 17"/><path d="M7 9.5V17h7.5"/>',
    arrowOut: '<path d="M7 17 17 7"/><path d="M9.5 7H17v7.5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    // Accounts
    wallet: '<path d="M17.5 7V5.8A1.8 1.8 0 0 0 15.7 4H6.5a3 3 0 0 0-3 3"/><rect x="3.5" y="7" width="17" height="13" rx="3"/><path d="M20.5 11H17a2 2 0 0 0 0 4h3.5"/>',
    card: '<rect x="2.75" y="5" width="18.5" height="14" rx="3"/><path d="M2.75 10h18.5M6.5 15h4"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/>' + DOT(6.3, 9.3, 1) + DOT(17.7, 14.7, 1),
    coins: '<ellipse cx="12" cy="6.5" rx="7" ry="2.75"/><path d="M5 6.5V11c0 1.5 3.1 2.75 7 2.75S19 12.5 19 11V6.5"/><path d="M5 11v4.5c0 1.5 3.1 2.75 7 2.75s7-1.25 7-2.75V11"/>',
    safe: '<rect x="3.5" y="4" width="17" height="15" rx="2.5"/><circle cx="11" cy="11.5" r="3.2"/><path d="m11 11.5 1.7-1.7"/><path d="M17.5 9.5v4"/><path d="M6.5 19v1.5M17.5 19v1.5"/>',
    bank: '<path d="M3.5 9.5 12 4.5l8.5 5"/><path d="M4 20h16"/><path d="M6 12v5.5M10 12v5.5M14 12v5.5M18 12v5.5"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5C9 4.7 9.7 4 10.5 4h3c.8 0 1.5.7 1.5 1.5V7"/><path d="M3 12.5h18"/><path d="M12 11v3"/>',
    // Categories
    cart: '<path d="M3 4h2.2l2.1 10.3c.1.7.8 1.2 1.5 1.2h8.4c.7 0 1.3-.5 1.5-1.1L20.5 8H6"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    coffee: '<path d="M4.5 9.5H16v4.5a5 5 0 0 1-5 5H9.5a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5V6M11.5 3.5V6"/>',
    utensils: '<path d="M6.5 3v18"/><path d="M4 3v5.5a2.5 2.5 0 0 0 5 0V3"/><path d="M17.5 21V3c-2.2 1.2-3.5 3.8-3.5 7v3.5h3.5"/>',
    bus: '<rect x="5" y="3.5" width="14" height="14.5" rx="3"/><path d="M5 7.5h14M5 11.5h14"/>' + DOT(8.5, 14.75, 1) + DOT(15.5, 14.75, 1) + '<path d="M7.5 18v2M16.5 18v2"/>',
    car: '<path d="m5 11 1.6-4.3a2 2 0 0 1 1.9-1.2h7a2 2 0 0 1 1.9 1.2L19 11"/><rect x="3" y="11" width="18" height="6.5" rx="2"/>' + DOT(7.5, 14.25, 1.1) + DOT(16.5, 14.25, 1.1) + '<path d="M6 17.5v2M18 17.5v2"/>',
    fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8.5l-3-3"/>',
    plane: '<path d="M12 2.5c.8 0 1.5.7 1.5 1.5v5l7 4.5v2l-7-2v4l2 1.5v1.5l-3.5-1-3.5 1V19l2-1.5v-4l-7 2v-2l7-4.5V4c0-.8.7-1.5 1.5-1.5z"/>',
    home: '<path d="M4 10.5 12 4l8 6.5V19c0 .8-.7 1.5-1.5 1.5h-13C4.7 20.5 4 19.8 4 19z"/><path d="M10 20.5V15h4v5.5"/>',
    key: '<circle cx="7.5" cy="15.5" r="4"/><path d="m10.4 12.6 9.1-9.1"/><path d="m16.5 6.5 2.5 2.5M14 9l2 2"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
    drop: '<path d="M12 3.5s-6.5 7-6.5 11a6.5 6.5 0 0 0 13 0c0-4-6.5-11-6.5-11z"/>',
    wifi: '<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0"/><path d="M8.6 16a5 5 0 0 1 6.8 0"/>' + DOT(12, 19.2, 1.1),
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/>',
    repeat: '<path d="m17 3 3 3-3 3"/><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20"/><path d="m7 21-3-3 3-3"/><path d="M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4"/>',
    doc: '<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    receipt: '<path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    medical: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8v8M8 12h8"/>',
    pill: '<rect x="2.8" y="8.5" width="18.4" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/>',
    heart: '<path d="M12 20.5c-.4 0-8.5-4.8-8.5-10.6A4.6 4.6 0 0 1 12 7.4a4.6 4.6 0 0 1 8.5 2.5c0 5.8-8.1 10.6-8.5 10.6z"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M15.5 4.9a3.2 3.2 0 0 1 0 6.2"/><path d="M17.5 14.2c2.1.6 3.5 2.5 3.5 5.3"/>',
    gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v7.5c0 .8.7 1.5 1.5 1.5h11c.8 0 1.5-.7 1.5-1.5V12"/><path d="M12 8v13"/><path d="M12 8C10.6 4.3 6.6 4.6 7.5 7.1 7.9 8 10 8 12 8z"/><path d="M12 8c1.4-3.7 5.4-3.4 4.5-.9C16.1 8 14 8 12 8z"/>',
    bag: '<path d="M5.5 8h13l-.9 11.1c-.1.8-.7 1.4-1.5 1.4H7.9c-.8 0-1.4-.6-1.5-1.4z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>',
    shirt: '<path d="M8.5 3.5 4 6l-1.5 4.5 3 1V21h13v-9.5l3-1L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0z"/>',
    sofa: '<path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11"/><path d="M3 12.5a1.5 1.5 0 0 1 3 0V14h12v-1.5a1.5 1.5 0 0 1 3 0V17c0 .8-.7 1.5-1.5 1.5h-15C3.7 18.5 3 17.8 3 17z"/><path d="M6 18.5v2M18 18.5v2"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/>' + DOT(8.6, 8.6, 1.2) + DOT(15.4, 8.6, 1.2) + DOT(12, 12, 1.2) + DOT(8.6, 15.4, 1.2) + DOT(15.4, 15.4, 1.2),
    gamepad: '<path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 5.5l-.9 4a2.5 2.5 0 0 1-4.3 1.1L14 16h-4l-1.7 1.6A2.5 2.5 0 0 1 4 16.5l-.9-4A4.5 4.5 0 0 1 7.5 7z"/><path d="M8 10.5v3M6.5 12h3"/>' + DOT(15.5, 11, .9) + DOT(17, 13, .9),
    mountain: '<path d="M2.5 19.5 9 9l3.6 5.8L15 11l6.5 8.5z"/><circle cx="16.5" cy="5.5" r="2"/>',
    dumbbell: '<rect x="5" y="6" width="3" height="12" rx="1"/><rect x="16" y="6" width="3" height="12" rx="1"/><path d="M2.5 9.5v5M21.5 9.5v5M8 12h8"/>',
    ticket: '<path d="M4 7.5C4 6.7 4.7 6 5.5 6h13c.8 0 1.5.7 1.5 1.5V10a2 2 0 0 0 0 4v2.5c0 .8-.7 1.5-1.5 1.5h-13c-.8 0-1.5-.7-1.5-1.5V14a2 2 0 0 0 0-4z"/><path d="M14.5 6v2.5M14.5 10.75v2.5M14.5 15.5V18"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    book: '<path d="M20 3H6.5A2.5 2.5 0 0 0 4 5.5v13"/><path d="M20 3v14H6.5a2.5 2.5 0 0 0 0 5H20v-5"/>',
    cap: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11.2v4.3c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.3"/><path d="M21.5 9v5"/>',
    chart: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7"/>' + DOT(9, 11.5) + DOT(12, 11.5) + DOT(15, 11.5) + DOT(9, 14.75) + DOT(12, 14.75) + DOT(15, 14.75) + DOT(9, 18) + DOT(12, 18) + DOT(15, 18),
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
    tag: '<path d="M3.5 12.1V5c0-.8.7-1.5 1.5-1.5h7.1c.4 0 .8.2 1.1.4l7.4 7.4c.6.6.6 1.5 0 2.1l-7.1 7.1c-.6.6-1.5.6-2.1 0L4 13.2c-.3-.3-.5-.7-.5-1.1z"/><circle cx="8" cy="8" r="1.4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>',
    dots: DOT(6, 12, 1.6) + DOT(12, 12, 1.6) + DOT(18, 12, 1.6),
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4"/>' + DOT(12, 16.8, 1),
    // Added in 1.1.0
    piggy: '<path d="M4.5 12.5c0-3.6 3.4-6 7.5-6 1.5 0 2.9.3 4.1.9l2.4-1.4v3c.8.8 1.4 1.8 1.6 2.9h1.4v3.2h-1.6c-.5 1.1-1.3 2-2.4 2.7v2.2h-2.6v-1.4a10 10 0 0 1-3.8 0v1.4H8.5v-2.2c-2.5-1.2-4-3.3-4-5.3z"/>' + DOT(15.8, 11, 0.9) + '<path d="M10 9h3"/>',
    euro: '<path d="M17.5 7.4a6.5 6.5 0 1 0 0 9.2"/><path d="M4.5 10.2H13M4.5 13.8H13"/>',
    dollar: '<path d="M16.5 8c-.6-1.5-2.3-2.5-4.5-2.5-2.6 0-4.3 1.3-4.3 3.2 0 4.4 9 2.4 9 6.8 0 1.9-1.9 3.2-4.7 3.2-2.3 0-4.1-1-4.8-2.6"/><path d="M12 3v18"/>',
    hryvnia: '<path d="M7.5 8c.7-1.6 2.4-2.6 4.6-2.6 2.6 0 4.4 1.4 4.4 3.4 0 3.9-9 4-9 7.6 0 1.6 1.6 2.8 4 2.8 2.3 0 4-.9 4.8-2.4"/><path d="M5 10.5h14M5 14h14"/>',
    basket: '<path d="M3.5 10h17l-1.6 8.3a2 2 0 0 1-2 1.7H7.1a2 2 0 0 1-2-1.7z"/><path d="m8 10 3-6M16 10l-3-6M9.5 13.5v3M14.5 13.5v3"/>',
    pizza: '<path d="M12 21 3.5 5.5c5.3-2.7 11.7-2.7 17 0z"/><path d="M4.9 8.3c4.5-2 9.7-2 14.2 0"/>' + DOT(10, 11, 1.1) + DOT(14.2, 12.2, 1.1) + DOT(11.8, 15.6, 1.1),
    burger: '<path d="M4 10.5c0-3.6 3.6-6 8-6s8 2.4 8 6z"/><path d="M3.5 13.5h17"/><path d="M4.5 16.5h15v1a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5z"/>',
    wine: '<path d="M7.5 3.5h9c.3 4.4-1.4 7.5-4.5 7.5S7.2 7.9 7.5 3.5z"/><path d="M12 11v8.5M8.5 20h7"/>',
    train: '<rect x="5.5" y="3.5" width="13" height="14" rx="3"/><path d="M5.5 11h13M10 7h4"/>' + DOT(9, 14.25, 1) + DOT(15, 14.25, 1) + '<path d="m8 21 2-3.5M16 21l-2-3.5"/>',
    bike: '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16 9.5 9H15l3.5 7M9.5 9l3 7H5.5M15 9l-1-2.5h2.5"/><path d="M8 6.5h3"/>',
    bed: '<path d="M3 19V7M3 15h18v4M21 15v-2.5A2.5 2.5 0 0 0 18.5 10H11v5"/><circle cx="7" cy="12" r="1.8"/>',
    suitcase: '<rect x="4" y="7" width="16" height="12.5" rx="2.5"/><path d="M9 7V5.5c0-.8.7-1.5 1.5-1.5h3c.8 0 1.5.7 1.5 1.5V7M8.5 7v12.5M15.5 7v12.5"/>',
    umbrella: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6.5a2 2 0 0 1-4 0M12 3v1"/>',
    shield: '<path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    cloud: '<path d="M7.5 18.5H17a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.2 3.5 3.5 0 0 0 .7 6.8z"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 18.5h19"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8.5 21h7M12 17v4"/>',
    headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.5"/><rect x="16.5" y="14" width="4" height="6" rx="1.5"/>',
    camera: '<path d="M4 8.5h3L8.5 6h7L17 8.5h3a1 1 0 0 1 1 1V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    flower: '<path d="M12 21v-7"/><path d="M12 14c-3.5 0-5.5-2.5-5.5-6.5L9 9l3-5 3 5 2.5-1.5c0 4-2 6.5-5.5 6.5z"/><path d="M12 18c-1.5-1.8-3.5-2.5-5.5-2.5M12 18c1.5-1.8 3.5-2.5 5.5-2.5"/>',
    cake: '<path d="M4 20.5h16M5.5 20.5v-7A1.5 1.5 0 0 1 7 12h10a1.5 1.5 0 0 1 1.5 1.5v7"/><path d="M5.5 15.5c1.2 0 1.5 1 2.6 1s1.4-1 2.6-1 1.4 1 2.6 1 1.4-1 2.6-1 1.4 1 2.6 1"/><path d="M12 12V9.5M12 6.8c-.8-.8-.8-1.8 0-3 .8 1.2.8 2.2 0 3z"/>',
    sparkles: '<path d="M11 3.5c.5 3.8 2.2 5.5 6 6-3.8.5-5.5 2.2-6 6-.5-3.8-2.2-5.5-6-6 3.8-.5 5.5-2.2 6-6z"/><path d="M18.5 14.5c.2 1.6.9 2.3 2.5 2.5-1.6.2-2.3.9-2.5 2.5-.2-1.6-.9-2.3-2.5-2.5 1.6-.2 2.3-.9 2.5-2.5z"/>',
    flame: '<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 2.4-5 3.4-8 .9 1 1.4 2.2 1.6 3.4 1.4-1.6 2.4-4.2 2-7.3 3.4 2.2 5 5.9 5 9.6 0 4.7-2.6 7.9-6 7.9z"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2"/>' + DOT(9, 10, 1.1) + DOT(15, 10, 1.1),
    paw: '<ellipse cx="12" cy="15.5" rx="4" ry="3.5"/><ellipse cx="6.3" cy="10.3" rx="1.7" ry="2.2"/><ellipse cx="9.9" cy="6.6" rx="1.7" ry="2.2"/><ellipse cx="14.1" cy="6.6" rx="1.7" ry="2.2"/><ellipse cx="17.7" cy="10.3" rx="1.7" ry="2.2"/>',
    tooth: '<path d="M8 4c-2.5 0-4 1.9-4 4.4 0 2.2 1 3.6 1.6 5.4.6 1.9.7 4.2 1.4 5.6.4.8 1.4.8 1.7-.1.5-1.6.8-4.6 3.3-4.6s2.8 3 3.3 4.6c.3.9 1.3.9 1.7.1.7-1.4.8-3.7 1.4-5.6.6-1.8 1.6-3.2 1.6-5.4C20 5.9 18.5 4 16 4c-1.7 0-2.6.9-4 .9S9.7 4 8 4z"/>',
    scissors: '<circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="M8.3 15.7 18 4M15.7 15.7 6 4"/>',
    // Added in 1.4.0
    apple: '<path d="M12 7.5c-1-1.3-2.4-2-4-2-3 0-4.5 2.6-4.5 5.6 0 4.2 2.9 9.4 5.6 9.4 1 0 1.6-.6 2.9-.6s1.9.6 2.9.6c2.7 0 5.6-5.2 5.6-9.4 0-3-1.5-5.6-4.5-5.6-1.6 0-3 .7-4 2z"/><path d="M12 7.5c0-2 .8-3.6 2.5-4.5"/>',
    carrot: '<path d="M4 20 8.5 9a4.6 4.6 0 0 1 6.5 6.5z"/><path d="m15.8 8.2 3-3M14.3 6.7l.9-3.2M17.3 9.7l3.2-.9M7.6 15l1.6 1.4M9.6 11.6l1.4 1.4"/>',
    fish: '<path d="M20.5 12c-1.8-3.3-4.6-5.5-7.8-5.5-3 0-5.4 1.9-7.2 5.5 1.8 3.6 4.2 5.5 7.2 5.5 3.2 0 6-2.2 7.8-5.5z"/><path d="M5.5 12 2.5 8.5v7z"/>' + DOT(16, 10.8, 1),
    bread: '<path d="M5 20h14a1 1 0 0 0 1-1v-7.5a3 3 0 0 0 1-2.2C21 6.5 17 4.5 12 4.5S3 6.5 3 9.3c0 .9.4 1.7 1 2.2V19a1 1 0 0 0 1 1z"/><path d="m9 10.5 1.5-2M13 10.5l1.5-2"/>',
    bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M9.5 7.5c0-1 1-1.5 1-2.5S9.5 3.5 9.5 3.5M14 7.5c0-1 1-1.5 1-2.5S14 3.5 14 3.5"/>',
    icecream: '<path d="M8 11.5 12 21l4-9.5"/><path d="M7.5 11.5a4.5 4.5 0 1 1 9 0z"/>',
    beer: '<path d="M6 7h9v12.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 6 19.5z"/><path d="M15 9.5h1.5a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H15"/><path d="M6 7a2.5 2.5 0 0 1 2-3.4A3 3 0 0 1 13 4a2.5 2.5 0 0 1 2 3"/><path d="M9.5 11v6M12 11v6"/>',
    cocktail: '<path d="M4.5 4.5h15L12 12.5z"/><path d="M12 12.5V20M8.5 20.5h7M7.5 7.5h9"/>',
    bottle: '<path d="M10 3h4v3.5c0 .6.3 1.2.8 1.6a4 4 0 0 1 1.7 3.3v8.1a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5v-8.1a4 4 0 0 1 1.7-3.3c.5-.4.8-1 .8-1.6z"/><path d="M7.5 13.5h9"/>',
    taxi: '<path d="m5 11 1.6-4.3a2 2 0 0 1 1.9-1.2h7a2 2 0 0 1 1.9 1.2L19 11"/><rect x="3" y="11" width="18" height="6.5" rx="2"/>' + DOT(7.5, 14.25, 1.1) + DOT(16.5, 14.25, 1.1) + '<path d="M6 17.5v2M18 17.5v2M10 5.5l.5-2.5h3l.5 2.5"/>',
    metro: '<circle cx="12" cy="12" r="8.5"/><path d="M7.5 16V8.5l4.5 5 4.5-5V16"/>',
    parking: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M10 16.5v-9h3a2.75 2.75 0 0 1 0 5.5h-3"/>',
    wrench: '<path d="M14.6 12 6.8 19.8a1.8 1.8 0 0 1-2.6-2.6l7.9-7.8A4.2 4.2 0 0 1 16.7 3.9l-1.8 1.8 3.4 3.4 1.8-1.8A4.2 4.2 0 0 1 14.6 12z"/>',
    scooter: '<circle cx="5.5" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M8 18h8M17.5 15.7 14.5 4M12.5 4h4"/>',
    boat: '<path d="M3 15.5h18l-2.2 4a1.5 1.5 0 0 1-1.3.8H6.5a1.5 1.5 0 0 1-1.3-.8z"/><path d="M12 3v12.5M12 4.5 18.5 13H12"/>',
    mapPin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    lamp: '<path d="M8 3h8l3 7H5z"/><path d="M12 10v9M8 20.5h8"/>',
    shower: '<path d="M4 21V7.5A3.5 3.5 0 0 1 7.5 4h1A3.5 3.5 0 0 1 12 7.5V8M8.5 8h7"/>' + DOT(9.5, 11.5, .9) + DOT(12, 11.5, .9) + DOT(14.5, 11.5, .9) + DOT(10.8, 14.5, .9) + DOT(13.2, 14.5, .9) + DOT(12, 17.5, .9),
    washer: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><circle cx="12" cy="13.5" r="4"/><path d="M4.5 7h15"/>' + DOT(7.5, 5, .8) + DOT(10, 5, .8),
    broom: '<path d="m20 4-7.5 7.5"/><path d="M13.5 12.5 10.5 9.5c-3 1-5.5 4-6.5 10 6-1 9-3.5 10.5-6.5z"/><path d="m7.5 16.5 2-2"/>',
    hammer: '<path d="m14.5 3.5 6 6-3 3-6-6z"/><path d="M14.5 9.5 4.5 19.5"/>',
    roller: '<rect x="4" y="3.5" width="14" height="5" rx="1.5"/><path d="M18 6h1.5A1.5 1.5 0 0 1 21 7.5V11a1.5 1.5 0 0 1-1.5 1.5H11V15"/><rect x="9.5" y="15" width="3" height="6" rx="1"/>',
    plant: '<path d="M7 14h10l-1.3 6a1.5 1.5 0 0 1-1.5 1.2H9.8a1.5 1.5 0 0 1-1.5-1.2z"/><path d="M12 14V9"/><path d="M12 9c0-3 2-5 5.5-5 0 3.5-2 5-5.5 5zM12 11c0-2.5-1.7-4.5-5-4.5 0 3 1.7 4.5 5 4.5z"/>',
    watch: '<rect x="6.5" y="6.5" width="11" height="11" rx="3"/><path d="M9 6.5 9.5 3h5l.5 3.5M9 17.5l.5 3.5h5l.5-3.5M12 9.5V12l1.5 1"/>',
    plug: '<path d="M9 3v4M15 3v4"/><path d="M6.5 7h11v3.5a5.5 5.5 0 0 1-11 0z"/><path d="M12 16v5"/>',
    sim: '<path d="M7.5 3H14l4.5 4.5v12a1.5 1.5 0 0 1-1.5 1.5H7.5A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3z"/><rect x="9" y="11" width="6" height="6.5" rx="1"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    syringe: '<path d="M18.5 8.5 9 18l-3-3 9.5-9.5M17 7l3.5-3.5M18.5 2 22 5.5M7.5 16.5 3 21M11.5 12.5 13 14M13.5 10.5 15 12"/>',
    stethoscope: '<path d="M6 3.5v5a4.5 4.5 0 0 0 9 0v-5M5 3.5h2M14 3.5h2"/><path d="M10.5 13v2.5a4.5 4.5 0 0 0 9 0V13"/><circle cx="19.5" cy="11" r="2"/>',
    heartPulse: '<path d="M12 20.5c-.4 0-8.5-4.8-8.5-10.6A4.6 4.6 0 0 1 12 7.4a4.6 4.6 0 0 1 8.5 2.5c0 5.8-8.1 10.6-8.5 10.6z"/><path d="M5 12.5h3.5l1.5-2.5 2 4.5 1.5-2h5.5"/>',
    bandage: '<rect x="2.8" y="8.5" width="18.4" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.9 12 2.1-2.1 2.1 2.1-2.1 2.1z"/>',
    glasses: '<circle cx="6.5" cy="14.5" r="3.5"/><circle cx="17.5" cy="14.5" r="3.5"/><path d="M10 14.5c1.3-1 2.7-1 4 0M3 14.5 4.5 7.5M21 14.5l-1.5-7"/>',
    lipstick: '<path d="M9 21h6v-9H9zM9.5 12V8.5L14.5 4v8M8 15h8"/>',
    lotus: '<path d="M12 20c-3.5 0-7.5-2-9-6 2.5-.5 5 .3 6.5 1.8M12 20c3.5 0 7.5-2 9-6-2.5-.5-5 .3-6.5 1.8"/><path d="M12 20c-2.5-2-3.5-4.5-3.5-7.5S10 6.5 12 4.5c2 2 3.5 5 3.5 8s-1 5.5-3.5 7.5z"/>',
    handbag: '<rect x="3.5" y="9" width="17" height="11.5" rx="2.5"/><path d="M8 9V7a4 4 0 0 1 8 0v2M3.5 13.5h17"/>',
    dress: '<path d="M9.5 3v3L8 9 5 21h14L16 9l-1.5-3V3M8 9h8"/>',
    sneaker: '<path d="M3 17.5V11l3-4h3.5l2 3.5 4 1.5 3.5 1A3 3 0 0 1 21 16v1.5zM3 17.5h18M8.5 10.5h2M9.5 12.5h2"/>',
    hanger: '<path d="M12 9.5V8.2c0-.7.4-1.2 1-1.5a2 2 0 1 0-3-1.7"/><path d="M12 9.5 3.7 15.4A1.5 1.5 0 0 0 4.6 18h14.8a1.5 1.5 0 0 0 .9-2.6z"/>',
    diamond: '<path d="M6.5 4h11l3.5 5-9 11L3 9z"/><path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5"/>',
    ring: '<circle cx="12" cy="15" r="6"/><path d="M10 5.5h4l1 1.6-3 2.9-3-2.9z"/>',
    perfume: '<rect x="5.5" y="9" width="13" height="12" rx="3"/><path d="M9.5 9V6.5h5V9M10.5 6.5V4h3v2.5"/><circle cx="12" cy="15" r="2.5"/>',
    package: '<path d="M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9M7.8 5.3l8.4 4.5"/>',
    popcorn: '<path d="M6 9.5h12l-1.5 11h-9z"/><path d="m10 9.5.5 11M14 9.5l-.5 11"/><path d="M6.5 9.5a2.5 2.5 0 0 1 1.5-4 2.8 2.8 0 0 1 4-1.8 2.8 2.8 0 0 1 4 1.8 2.5 2.5 0 0 1 1.5 4"/>',
    guitar: '<path d="m20 4-6.5 6.5M18 2.5 21.5 6"/><path d="M13.5 10.5c-1-1-2.8-.8-3.9.4l-.7.8c-.4.4-1 .6-1.6.6-1.5 0-3 1-3.8 2.6-1 2.2-.4 4.6 1.5 5.9 1.9 1.3 4.4 1 5.9-.7.6-.7 1-1.6 1.1-2.5.1-.6.3-1.1.7-1.5l.8-.8c1.1-1.1 1.3-2.9 0-3.8z"/>' + DOT(9.3, 14.7, 1.1),
    palette: '<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 1.5-2.2-.6-1.4.2-2.8 1.7-2.8H17a4 4 0 0 0 4-4c0-5-4-9-9-9z"/>' + DOT(7.5, 11, 1.2) + DOT(10, 7.2, 1.2) + DOT(14.5, 7.2, 1.2) + DOT(17, 11, 1.2),
    ball: '<circle cx="12" cy="12" r="9"/><path d="m12 7.5 3.8 2.8-1.5 4.4H9.7l-1.5-4.4z"/><path d="M12 3v4.5M15.8 10.3l4.5-1.5M14.3 14.7l2.7 3.8M9.7 14.7 7 18.5M8.2 10.3 3.7 8.8"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5.5a2 2 0 0 0 0 4H8M16 5.5h2.5a2 2 0 0 1 0 4H16M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
    tent: '<path d="M2.5 20.5 12 4l9.5 16.5z"/><path d="m9 20.5 3-6 3 6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    balloon: '<path d="M12 15.5c-3.3 0-6-3-6-6.5a6 6 0 0 1 12 0c0 3.5-2.7 6.5-6 6.5z"/><path d="m11 17.5 1-2 1 2zM12 17.5c0 1.5-1.5 2-1.5 3.5"/>',
    stroller: '<path d="M12.5 3.5a7.5 7.5 0 0 1 7.5 7.5h-7.5z"/><path d="M3 6h2.2l1.4 5h13.4a5.5 5.5 0 0 1-5.5 5.5H10A3.5 3.5 0 0 1 6.6 11"/><circle cx="8.5" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    bone: '<path d="M7.5 13 13 7.5a2.5 2.5 0 1 1 3.5-3.5 2.5 2.5 0 1 1 3.5 3.5 2.5 2.5 0 0 1-3.5 3.5L11 16.5a2.5 2.5 0 1 1-3.5 3.5 2.5 2.5 0 1 1-3.5-3.5A2.5 2.5 0 0 1 7.5 13z"/>',
    tree: '<path d="M12 21v-4M12 3 6 11h3l-3.5 5.5h13L15 11h3z"/>',
    notebook: '<rect x="5.5" y="3" width="13" height="18" rx="2"/><path d="M9 3v18M3.5 7.5h3M3.5 12h3M3.5 16.5h3"/>',
    backpack: '<path d="M6 10a6 6 0 0 1 12 0v9.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5z"/><path d="M9.5 4.5v-1h5v1M9 14.5h6v3H9z"/>',
    scale: '<path d="M12 4v16M7 20.5h10M5 7h14"/><path d="M5 7 2.5 13a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
    trendDown: '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    flag: '<path d="M5 21V4M5 4.5h11l-2 4 2 4H5"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5v-3a3.5 3.5 0 0 1 7 0v3"/>',
    crown: '<path d="M4 18h16l1-11-5 4-4-6-4 6-5-4zM4.5 21h15"/>',
    rocket: '<path d="M12 2.5c3 2 4.5 5.5 4.5 9.5l-1.5 4H9l-1.5-4c0-4 1.5-7.5 4.5-9.5z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M7.5 13 5 16.5h3M16.5 13l2.5 3.5h-3M10 19.5l2 2 2-2"/>',
    leaf: '<path d="M5 19C5 10 10 5 20 4c-1 10-6 15-15 15zM5 19l8-8"/>',
    moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>'
  };
  const ACCOUNT_ICONS = ['wallet', 'card', 'cash', 'coins', 'piggy', 'safe', 'bank', 'briefcase', 'euro', 'dollar', 'hryvnia', 'chart',
    'shield', 'key', 'home', 'car', 'plane', 'suitcase', 'gift', 'star', 'tag', 'globe', 'phone', 'laptop'];
  // Category icons grouped into sections, as shown in the category form
  const CATEGORY_ICON_GROUPS = [
    ['Еда и напитки', ['cart', 'basket', 'apple', 'carrot', 'fish', 'bread', 'coffee', 'utensils', 'bowl', 'pizza', 'burger', 'icecream', 'cake', 'wine', 'beer', 'cocktail', 'bottle']],
    ['Транспорт и поездки', ['bus', 'metro', 'train', 'taxi', 'car', 'fuel', 'parking', 'wrench', 'bike', 'scooter', 'boat', 'plane', 'suitcase', 'mapPin']],
    ['Дом и быт', ['home', 'key', 'sofa', 'bed', 'lamp', 'bulb', 'bolt', 'flame', 'drop', 'shower', 'washer', 'broom', 'hammer', 'roller', 'plant']],
    ['Связь и техника', ['wifi', 'phone', 'sim', 'laptop', 'tv', 'headphones', 'camera', 'watch', 'plug', 'cloud', 'repeat', 'mail']],
    ['Здоровье и красота', ['medical', 'heartPulse', 'pill', 'syringe', 'stethoscope', 'tooth', 'bandage', 'glasses', 'scissors', 'lipstick', 'lotus', 'dumbbell']],
    ['Покупки и одежда', ['bag', 'handbag', 'shirt', 'dress', 'sneaker', 'hanger', 'diamond', 'ring', 'perfume', 'package', 'gift', 'tag']],
    ['Отдых и хобби', ['ticket', 'film', 'popcorn', 'music', 'guitar', 'palette', 'gamepad', 'dice', 'ball', 'trophy', 'mountain', 'tent', 'umbrella', 'sun', 'sparkles', 'balloon']],
    ['Семья и питомцы', ['users', 'heart', 'smile', 'stroller', 'paw', 'bone', 'flower', 'tree']],
    ['Учёба и работа', ['cap', 'book', 'notebook', 'backpack', 'pencil', 'briefcase', 'calendar', 'chart']],
    ['Финансы', ['cash', 'coins', 'piggy', 'wallet', 'card', 'bank', 'safe', 'euro', 'dollar', 'hryvnia', 'percent', 'receipt', 'calc', 'scale', 'trendDown', 'shield', 'doc']],
    ['Разное', ['star', 'flag', 'bell', 'clock', 'lock', 'crown', 'rocket', 'leaf', 'moon', 'globe', 'question', 'dots']]
  ];
  const CATEGORY_ICONS = [].concat.apply([], CATEGORY_ICON_GROUPS.map((g) => g[1]));

  /* ================= Utilities ================= */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const pad2 = (n) => String(n).padStart(2, '0');
  const norm = (s) => String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toLowerCase();
  const isInt = Number.isSafeInteger;
  const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
  const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8e8e96');
  const iconOf = (n) => (Object.prototype.hasOwnProperty.call(ICONS, n) ? n : 'tag');

  function svgIcon(name, cls) {
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[iconOf(name)] + '</svg>';
  }

  function todayISO() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  const curMonth = () => todayISO().slice(0, 7);
  function parseISO(iso) { const p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function isValidISO(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    const d = parseISO(iso);
    return d.getFullYear() === +iso.slice(0, 4) && d.getMonth() + 1 === +iso.slice(5, 7) && d.getDate() === +iso.slice(8, 10);
  }
  function addMonths(mk, n) {
    let y = +mk.slice(0, 4);
    let m = +mk.slice(5, 7) + n;
    y += Math.floor((m - 1) / 12);
    m = (((m - 1) % 12) + 12) % 12 + 1;
    return y + '-' + pad2(m);
  }
  const monthTitle = (mk) => MONTHS[+mk.slice(5, 7) - 1] + ' ' + mk.slice(0, 4);
  const monthPrep = (mk) => MONTHS_PREP[+mk.slice(5, 7) - 1] + ' ' + mk.slice(0, 4);
  const fmtDate = (iso) => (iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4) : '');
  function fmtDateTime(ts) {
    const d = new Date(ts);
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear() + ', ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function plural(n, one, few, many) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }
  const opsWord = (n) => n + ' ' + plural(n, 'операция', 'операции', 'операций');

  /* Money: every amount is stored as an integer number of minor units (cents) */
  function parseMoney(input, allowNegative) {
    let s = String(input == null ? '' : input).trim().replace(/[\s  ']/g, '').replace(/[−–]/g, '-');
    if (!s) return null;
    let neg = false;
    if (s[0] === '-' || s[0] === '+') { neg = s[0] === '-'; s = s.slice(1); }
    s = s.replace(',', '.');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const parts = s.split('.');
    const ip = parts[0] || '0';
    const fp = parts[1] || '';
    let v = Number(ip) * 100 + Number((fp + '00').slice(0, 2));
    if (fp.length > 2 && fp.charCodeAt(2) >= 53) v += 1;
    if (!isInt(v)) return null;
    if (neg) { if (!allowNegative) return null; v = -v; }
    return v;
  }
  function fmtNum(minor, mode) {
    const v = Math.round(minor || 0);
    let neg = v < 0;
    const a = Math.abs(v);
    let ip, fp;
    if (mode === 'int') { ip = Math.round(a / 100); fp = 0; } else { ip = Math.floor(a / 100); fp = a % 100; }
    if (!ip && !fp) neg = false;
    const s = String(ip).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
    return (neg ? '−' : '') + s + ((mode === 'always' || (mode !== 'int' && fp)) ? ',' + pad2(fp) : '');
  }
  const money = (minor, cur, mode) => fmtNum(minor, mode) + '<span class="cur">' + NB + esc(cur) + '</span>';
  const moneyText = (minor, cur, mode) => fmtNum(minor, mode) + NB + cur;
  function inputMoney(minor) {
    if (minor == null || !isFinite(minor)) return '';
    const a = Math.abs(minor);
    return (minor < 0 ? '-' : '') + Math.floor(a / 100) + (a % 100 ? ',' + pad2(a % 100) : '');
  }

  /* Rates: rates.UAH is UAH per 1 EUR, rates.USD is EUR per 1 USD */
  function eurPerUnit(cur) {
    const r = state.settings.rates;
    if (cur === 'EUR') return 1;
    if (cur === 'UAH') return 1 / r.UAH;
    if (cur === 'USD') return r.USD;
    return 0;
  }
  const toEur = (minor, cur) => (cur === 'EUR' ? minor : Math.round(minor * eurPerUnit(cur)));
  const fromEur = (minor, cur) => (cur === 'EUR' ? minor : Math.round(minor / eurPerUnit(cur)));
  const convert = (minor, from, to) => (from === to ? minor : fromEur(toEur(minor, from), to));
  const fmtRate = (x) => String(+(+x).toFixed(6)).replace('.', ',');
  function parseRate(s) {
    const v = Number(String(s == null ? '' : s).trim().replace(/\s/g, '').replace(',', '.'));
    return isFinite(v) && v > 0 && v < 1e7 ? v : null;
  }
  function rateHint(curs) {
    const r = state.settings.rates, out = [];
    if (curs.indexOf('UAH') >= 0) out.push('1 EUR = ' + fmtRate(r.UAH) + ' UAH');
    if (curs.indexOf('USD') >= 0) out.push('1 USD = ' + fmtRate(r.USD) + ' EUR');
    return out.length ? 'Курс из настроек: ' + out.join(', ') : '';
  }

  /* Icons for imported accounts and categories: matched by keywords in the name, avoiding repeats where possible */
  const ACC_HINTS = [
    [/бизнес|business|фоп/i, ['briefcase']],
    [/сбереж|копил|вклад|депозит|save|saving/i, ['piggy', 'safe', 'coins']],
    [/карт|card|visa|master/i, ['card', 'bank']],
    [/банк|bank/i, ['bank', 'card']],
    [/налич|кэш|кошел|cash|wallet/i, ['wallet', 'cash', 'coins']],
    [/инвест|брокер|invest|broker/i, ['chart']],
    [/крипт|crypto/i, ['coins']]
  ];
  const ACC_POOL = ['wallet', 'card', 'cash', 'coins', 'bank', 'piggy', 'safe', 'star', 'globe', 'gift', 'key', 'tag'];
  const CUR_ICON = { EUR: 'euro', USD: 'dollar', UAH: 'hryvnia' };
  const SAVINGS_HINT = /сбереж|копил|вклад|депозит|save|saving/i;
  const CAT_HINTS = [
    [/продукт|супермаркет|grocer/i, ['cart', 'basket']],
    [/кафе|ресторан|кофе|cafe|restaurant|coffee/i, ['coffee', 'utensils']],
    [/еда|обед|ужин|food|lunch/i, ['utensils', 'pizza']],
    [/пицц|pizza/i, ['pizza']],
    [/фастфуд|бургер|burger|fast ?food/i, ['burger']],
    [/(^|[^а-яё])бар([^а-яё]|$)|алкогол|вино|пиво|wine|beer|alcohol/i, ['wine']],
    [/такси|taxi/i, ['car']],
    [/поезд|электрич|train/i, ['train']],
    [/велосип|самокат|bike|scooter/i, ['bike']],
    [/транспорт|метро|автобус|проезд|transport|metro/i, ['bus', 'train']],
    [/машин|авто|бензин|топлив|парков|\bcar\b|fuel|parking/i, ['car', 'fuel']],
    [/путешеств|отпуск|поездк|перел[её]т|travel|trip|flight/i, ['plane', 'suitcase']],
    [/отел|гостиниц|hotel/i, ['bed']],
    [/аренд|квартир|жиль|ипотек|rent|mortgage/i, ['key', 'home']],
    [/комун|коммун|электр|utilit/i, ['bolt', 'bulb']],
    [/(^|[^а-яё])газ|отоплен|heating/i, ['flame']],
    [/вода|water/i, ['drop']],
    [/связь|интернет|мобил|телефон|internet|mobile|phone/i, ['wifi', 'phone']],
    [/подписк|стрим|subscri|stream/i, ['repeat', 'cloud', 'tv']],
    [/техник|электрон|гаджет|компьют|tech|gadget|computer/i, ['laptop']],
    [/документ|паспорт|виз[аы]|document/i, ['doc']],
    [/налог|податк|tax/i, ['receipt', 'percent']],
    [/страхов|insur/i, ['shield', 'umbrella']],
    [/стомат|зуб|dent/i, ['tooth']],
    [/здоров|аптек|врач|медиц|лекарств|health|pharm|doctor/i, ['medical', 'pill']],
    [/красот|салон|стрижк|парикмах|космет|beauty|barber|hair/i, ['scissors']],
    [/спорт|фитнес|трениров|sport|gym|fitness/i, ['dumbbell']],
    [/активн|поход|туризм|hiking/i, ['mountain']],
    [/развлеч|отдых|кино|театр|концерт|entertain|cinema/i, ['ticket', 'film']],
    [/игр|game/i, ['gamepad', 'dice']],
    [/музык|music/i, ['music', 'headphones']],
    [/фото|photo|camera/i, ['camera']],
    [/образов|уч[её]б|курс|школ|educat|school|course/i, ['cap', 'book']],
    [/книг|book/i, ['book']],
    [/инвест|акци|брокер|invest|stock/i, ['chart']],
    [/друз|friend/i, ['users']],
    [/девушк|любов|свидан|отношен|dating|love/i, ['heart']],
    [/сем[ьей]|дет[иея]|ребён|ребен|kids|family|baby/i, ['smile', 'users']],
    [/животн|питом|кошк|собак|pet/i, ['paw']],
    [/подар|gift/i, ['gift']],
    [/цвет[оы]|flower/i, ['flower']],
    [/праздн|рожден|birthday|party/i, ['cake', 'sparkles']],
    [/одежд|обув|cloth|shoes/i, ['shirt']],
    [/покупк|шопинг|shopping/i, ['bag']],
    [/быт|хозяйств|household/i, ['sofa']],
    [/ремонт|repair/i, ['home']],
    [/дурост|прихот|импульс|спонтан|whim/i, ['sparkles', 'dice']],
    [/переуч|корректир|adjust/i, ['calc']],
    [/зарплат|оклад|аванс|salary|wage/i, ['cash', 'briefcase']],
    [/преми|бонус|bonus/i, ['star']],
    [/кэшб[еэ]к|кешб[еэ]к|cashback|процент|interest/i, ['percent', 'coins']],
    [/долг|кредит|займ|loan|debt/i, ['coins']],
    [/другое|прочее|разное|other|misc/i, ['dots']]
  ];
  const CAT_POOL = ['tag', 'star', 'sparkles', 'smile', 'globe', 'gift', 'flower', 'ticket', 'music', 'camera', 'umbrella', 'cloud', 'book', 'heart', 'calc', 'dots'];
  // The first matching icon that is not taken yet; with no keyword match, the first free icon from the fallback pool
  function pickIcon(hints, name, used, pool, extra) {
    const cands = [];
    hints.forEach((h) => { if (h[0].test(name)) cands.push.apply(cands, h[1]); });
    if (extra) cands.push(extra);
    const free = cands.find((i) => !used.has(i));
    if (free) return free;
    return cands[0] || pool.find((i) => !used.has(i)) || pool[0];
  }

  /* ================= Data and storage ================= */
  function emptyState() {
    return {
      accounts: [], categories: [], transactions: [], debts: [],
      settings: {
        rates: { UAH: DEFAULT_RATES.UAH, USD: DEFAULT_RATES.USD }, lastBackup: null, lastAccountId: null,
        ratesAuto: true, ratesUpdatedAt: null, ratesSource: null
      }
    };
  }
  let state = emptyState();

  function normalizeState(raw) {
    const s = emptyState();
    if (!raw || typeof raw !== 'object') return s;
    ['accounts', 'categories', 'transactions', 'debts'].forEach((k) => {
      if (Array.isArray(raw[k])) s[k] = raw[k].filter((x) => x && typeof x === 'object');
    });
    const st = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    s.settings.lastBackup = typeof st.lastBackup === 'number' && st.lastBackup > 0 ? st.lastBackup : null;
    s.settings.lastAccountId = typeof st.lastAccountId === 'string' ? st.lastAccountId : null;
    const r = st.rates && typeof st.rates === 'object' ? st.rates : {};
    s.settings.rates.UAH = parseRate(r.UAH) || DEFAULT_RATES.UAH;
    s.settings.rates.USD = parseRate(r.USD) || DEFAULT_RATES.USD;
    s.settings.ratesAuto = st.ratesAuto !== false;
    s.settings.ratesUpdatedAt = typeof st.ratesUpdatedAt === 'number' && st.ratesUpdatedAt > 0 ? st.ratesUpdatedAt : null;
    s.settings.ratesSource = typeof st.ratesSource === 'string' ? st.ratesSource.slice(0, 40) : null;
    s.debts.forEach((d) => { if (!Array.isArray(d.payments)) d.payments = []; });
    // Map colors from earlier versions to the current palette
    const recolor = (x) => { const m = OLD_COLORS.get(String(x.color || '').toLowerCase()); if (m) x.color = m; };
    s.accounts.forEach(recolor);
    s.categories.forEach(recolor);
    return s;
  }

  let dbPromise = null;
  let useIDB = true;
  function openDB() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        if (!window.indexedDB) { reject(new Error('no indexedDB')); return; }
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        req.onblocked = () => reject(new Error('blocked'));
      });
    }
    return dbPromise;
  }
  function idbGet() {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const r = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(DB_KEY);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    }));
  }
  function idbPut(value) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, DB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }
  async function loadState() {
    let json = null;
    try { json = await idbGet(); } catch (e) { useIDB = false; }
    if (json == null) { try { json = localStorage.getItem(LS_STATE); } catch (e) { /* storage is unavailable */ } }
    if (typeof json === 'string' && json) {
      try { state = normalizeState(JSON.parse(json)); } catch (e) { state = emptyState(); }
    }
  }
  let saveQueued = false;
  function save() {
    if (saveQueued) return;
    saveQueued = true;
    Promise.resolve().then(async () => {
      saveQueued = false;
      const json = JSON.stringify(state);
      if (useIDB) {
        try { await idbPut(json); return; } catch (e) { useIDB = false; }
      }
      try { localStorage.setItem(LS_STATE, json); } catch (e) { toast('Не удалось сохранить данные на устройстве!'); }
    });
  }

  /* Derived data, recomputed after every change */
  let D = null;
  const txCmp = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.created || 0) - (a.created || 0));
  const byOrder = (a, b) => ((a.order || 0) - (b.order || 0)) || String(a.name).localeCompare(String(b.name), 'ru');
  const accCmp = (a, b) => ((GROUP_ORDER[a.group] == null ? 3 : GROUP_ORDER[a.group]) - (GROUP_ORDER[b.group] == null ? 3 : GROUP_ORDER[b.group])) || byOrder(a, b);
  function derived() {
    if (D) return D;
    const accById = new Map(), catById = new Map(), bal = new Map(), txCount = new Map(), catCount = new Map(), months = new Set();
    const inc = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    state.accounts.forEach((a) => { accById.set(a.id, a); bal.set(a.id, a.initial || 0); });
    state.categories.forEach((c) => catById.set(c.id, c));
    state.transactions.forEach((t) => {
      months.add(t.date.slice(0, 7));
      inc(txCount, t.accountId, 1);
      if (t.type === 'expense') inc(bal, t.accountId, -t.amount);
      else if (t.type === 'income') inc(bal, t.accountId, t.amount);
      else if (t.type === 'transfer') {
        inc(bal, t.accountId, -t.amount);
        inc(bal, t.toAccountId, t.toAmount);
        if (t.toAccountId !== t.accountId) inc(txCount, t.toAccountId, 1);
      }
      if (t.categoryId) inc(catCount, t.categoryId, 1);
    });
    D = { accById, catById, bal, txCount, catCount, months, sorted: state.transactions.slice().sort(txCmp) };
    return D;
  }
  function groupTotal(group) {
    const bal = derived().bal;
    let s = 0;
    state.accounts.forEach((a) => { if (a.group === group) s += toEur(bal.get(a.id) || 0, a.currency); });
    return s;
  }
  // Whether an account counts toward the header total and category statistics; by default only regular accounts do
  const inTotal = (a) => (typeof a.inTotal === 'boolean' ? a.inTotal : a.group === 'accounts');
  function headerTotal() {
    const bal = derived().bal;
    let s = 0;
    state.accounts.forEach((a) => { if (inTotal(a)) s += toEur(bal.get(a.id) || 0, a.currency); });
    return s;
  }
  const visibleAccounts = () => state.accounts.filter((a) => a.group !== 'hidden').sort(accCmp);
  const debtLeft = (d) => d.amount - (d.payments || []).reduce((s, p) => s + p.amount, 0);
  function monthStats(mk) {
    const dd = derived();
    const catById = dd.catById;
    const res = { expense: new Map(), income: new Map(), totalExpense: 0, totalIncome: 0, skipped: 0 };
    state.transactions.forEach((t) => {
      if (t.type === 'transfer' || t.date.slice(0, 7) !== mk) return;
      const acc = dd.accById.get(t.accountId);
      if (acc && !inTotal(acc)) { res.skipped++; return; }
      const v = t.amountEur || 0;
      const key = t.categoryId && catById.has(t.categoryId) ? t.categoryId : null;
      const m = res[t.type];
      m.set(key, (m.get(key) || 0) + v);
      if (t.type === 'expense') res.totalExpense += v; else res.totalIncome += v;
    });
    return res;
  }
  function defaultAccountId() {
    const vis = visibleAccounts();
    const last = state.settings.lastAccountId;
    if (last && vis.some((a) => a.id === last)) return last;
    return vis.length ? vis[0].id : null;
  }
  function nextColor(list) {
    const used = new Set(list.map((x) => x.color));
    const free = ASSIGN_ORDER.map((i) => PALETTE[i]).find((c) => !used.has(c));
    return free || PALETTE[ASSIGN_ORDER[list.length % ASSIGN_ORDER.length]];
  }
  const nextOrder = (list) => list.reduce((m, x) => Math.max(m, x.order || 0), -1) + 1;
  const hasData = () => state.transactions.length > 0 || state.debts.length > 0;
  function needsBackup() {
    if (!hasData()) return false;
    const lb = state.settings.lastBackup;
    return !lb || Date.now() - lb > 30 * DAY;
  }
  function backupDueText() {
    const lb = state.settings.lastBackup;
    if (!lb) return 'Резервная копия ещё не делалась';
    const days = Math.floor((Date.now() - lb) / DAY);
    return 'Копия не делалась ' + days + ' ' + plural(days, 'день', 'дня', 'дней');
  }

  function commit() { D = null; save(); render(); }

  /* ================= UI state ================= */
  const ui = { tab: 'accounts', accSeg: 'accounts', month: curMonth(), catMode: 'expense', catEdit: false, ringSel: null, closedOpen: false, hiddenOpen: false };
  function saveUi() { try { localStorage.setItem(LS_UI, JSON.stringify({ tab: ui.tab, accSeg: ui.accSeg })); } catch (e) { /* not critical */ } }
  function loadUi() {
    try { const v = JSON.parse(localStorage.getItem(LS_UI) || '{}'); if (v && typeof v === 'object') { ui.tab = v.tab; ui.accSeg = v.accSeg; } } catch (e) { /* not critical */ }
    if (['accounts', 'categories', 'transactions'].indexOf(ui.tab) < 0) ui.tab = 'accounts';
    if (ui.accSeg !== 'debts') ui.accSeg = 'accounts';
  }

  /* ================= Layers: sheets, dialogs, menus ================= */
  const layerStack = [];
  function pushLayer(el, opts) {
    $('#layers').appendChild(el);
    const layer = Object.assign({ el }, opts || {});
    layer.close = (v) => closeLayer(layer, v);
    layerStack.push(layer);
    void el.offsetWidth;
    el.classList.add('in');
    return layer;
  }
  function closeLayer(layer, value) {
    const i = layerStack.indexOf(layer);
    if (i < 0) return;
    layerStack.splice(i, 1);
    const ae = document.activeElement;
    if (ae && layer.el.contains(ae) && ae.blur) ae.blur();
    layer.el.classList.remove('in');
    layer.el.style.pointerEvents = 'none';
    setTimeout(() => layer.el.remove(), 260);
    if (layer.onClose) layer.onClose(value);
  }
  function openSheet(o) {
    const el = document.createElement('div');
    el.className = 'layer';
    el.innerHTML = '<div class="scrim"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">'
      + '<div class="sheet-head"><div class="sh-l">' + (o.cancel ? '<button class="link-btn" data-sh="cancel">' + esc(o.cancel) + '</button>' : '') + '</div>'
      + '<div class="sheet-title">' + esc(o.title) + '</div>'
      + '<div class="sh-r">' + (o.ok ? '<button class="link-btn strong" data-sh="ok">' + esc(o.ok) + '</button>' : '') + '</div></div>'
      + '<div class="sheet-body">' + (o.body || '') + '</div></div>';
    const layer = pushLayer(el, { onClose: o.onClose });
    layer.body = $('.sheet-body', el);
    if (o.refresh) layer.refresh = () => { layer.body.innerHTML = o.refresh(); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sh]');
      if (b) {
        if (b.dataset.sh === 'cancel') layer.close();
        else if (o.onOk) o.onOk(layer);
        return;
      }
      if (e.target.classList.contains('scrim') && o.closeOnScrim !== false) layer.close();
    });
    return layer;
  }
  function dialog(title, text, buttons) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'layer';
      el.innerHTML = '<div class="scrim"></div><div class="dialog" role="alertdialog" aria-modal="true">'
        + (title ? '<h3>' + esc(title) + '</h3>' : '') + (text ? '<p>' + esc(text) + '</p>' : '')
        + '<div class="dialog-actions">' + buttons.map((b, i) => '<button class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + esc(b.label) + '</button>').join('') + '</div></div>';
      const layer = pushLayer(el, { onClose: (v) => resolve(v) });
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-i]');
        if (b) layer.close(buttons[+b.dataset.i].value);
      });
    });
  }
  const confirmDlg = (title, text, okLabel, danger) => dialog(title, text, [
    { label: 'Отмена', value: false },
    { label: okLabel || 'Удалить', value: true, cls: danger === false ? 'primary' : 'danger-fill' }
  ]);
  const alertDlg = (title, text) => dialog(title, text, [{ label: 'Понятно', value: true, cls: 'primary' }]);
  function actionSheet(title, subHtml, actions) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'layer';
      el.innerHTML = '<div class="scrim"></div><div class="asheet" role="dialog" aria-modal="true"><div class="asheet-card">'
        + (title ? '<div class="asheet-head"><div class="asheet-title">' + esc(title) + '</div>' + (subHtml ? '<div class="asheet-sub">' + subHtml + '</div>' : '') + '</div>' : '')
        + actions.map((a, i) => '<button class="asheet-btn' + (a.danger ? ' danger' : '') + '" data-i="' + i + '">' + (a.icon ? svgIcon(a.icon) : '') + esc(a.label) + '</button>').join('')
        + '</div><button class="asheet-btn asheet-cancel" data-i="-1">Отмена</button></div>';
      const layer = pushLayer(el, { onClose: (v) => resolve(v == null ? null : v) });
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-i]');
        if (b) { const i = +b.dataset.i; layer.close(i >= 0 ? actions[i].value : null); }
        else if (e.target.classList.contains('scrim')) layer.close(null);
      });
    });
  }
  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ================= Rendering ================= */
  function render() {
    $$('.tab').forEach((b) => {
      const on = b.dataset.v === ui.tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $$('.view').forEach((v) => { v.hidden = v.dataset.tab !== ui.tab; });
    $('#fab').hidden = ui.tab !== 'transactions';
    renderTop();
    if (ui.tab === 'accounts') renderAccountsView();
    else if (ui.tab === 'categories') renderCategoriesView();
    else renderTransactionsView();
    layerStack.forEach((l) => { if (l.refresh) l.refresh(); });
  }

  function renderTop() {
    $('#headerTotal').innerHTML = money(headerTotal(), 'EUR', 'int');
    $('#menuDot').hidden = !needsBackup();
    let right = '';
    if (ui.tab === 'accounts') {
      right = (ui.accSeg === 'debts' || visibleAccounts().length < 2 ? ''
        : '<button class="icon-btn" data-action="transfer" aria-label="Перевод между счетами">' + svgIcon('transfer') + '</button>')
        + '<button class="icon-btn" data-action="add" aria-label="' + (ui.accSeg === 'debts' ? 'Добавить долг' : 'Добавить счёт') + '">' + svgIcon('plus') + '</button>';
    } else if (ui.tab === 'categories') {
      right = ui.catEdit
        ? '<button class="tb-text" data-action="cat-edit">Готово</button>'
        : '<button class="icon-btn" data-action="cat-edit" aria-label="Изменить категории">' + svgIcon('pencil') + '</button>';
    } else if (ui.tab === 'transactions') {
      right = '<button class="icon-btn" data-action="search" aria-label="Поиск">' + svgIcon('search') + '</button>';
    }
    $('#tbRight').innerHTML = right;
    if (ui.tab === 'accounts') {
      $('#subbar').innerHTML = '<div class="seg" role="tablist">' + [['accounts', 'Счета', 'wallet'], ['debts', 'Долги', 'users']].map((s) =>
        '<button role="tab" aria-selected="' + (ui.accSeg === s[0]) + '" class="' + (ui.accSeg === s[0] ? 'on' : '') + '" data-action="acc-seg" data-v="' + s[0] + '">'
        + svgIcon(s[2]) + s[1] + '</button>').join('') + '</div>';
    } else {
      $('#subbar').innerHTML = '<div class="month-bar">'
        + '<button class="icon-btn" data-action="month-prev" aria-label="Предыдущий месяц">' + svgIcon('chevL') + '</button>'
        + '<button class="month-title" data-action="month-pick" aria-label="Выбрать месяц">' + monthTitle(ui.month) + svgIcon('chevD') + '</button>'
        + '<button class="icon-btn" data-action="month-next" aria-label="Следующий месяц">' + svgIcon('chevR') + '</button></div>';
    }
  }

  function backupBanner() {
    return '<div class="banner">' + svgIcon('alert') + '<span class="grow">' + esc(backupDueText()) + '</span>'
      + '<button class="btn" data-action="backup">Сохранить</button></div>';
  }

  function renderAccountsView() {
    const el = $('#view-accounts');
    el.innerHTML = (needsBackup() ? backupBanner() : '') + (ui.accSeg === 'accounts' ? accountsHtml() : debtsHtml());
  }

  function accountsHtml() {
    const vis = visibleAccounts();
    if (!vis.length) {
      return '<div class="empty"><div class="empty-ico">' + svgIcon('wallet') + '</div><div class="empty-title">Счетов пока нет</div>Добавьте счёт вручную или перенесите данные из 2wallet.'
        + '<div class="empty-actions">'
        + '<button class="btn primary" data-action="new-account">' + svgIcon('plus') + 'Добавить счёт</button>'
        + '<label class="btn">' + svgIcon('fileIn') + 'Импорт из 2wallet (CSV)<input type="file" class="vh" data-file="csv" accept=".csv,text/csv"></label>'
        + '<label class="btn">' + svgIcon('download') + 'Восстановить из копии<input type="file" class="vh" data-file="restore" accept=".json,application/json"></label>'
        + '</div></div>';
    }
    const bal = derived().bal;
    let html = '';
    [['accounts', 'Счета'], ['savings', 'Сбережения']].forEach((g) => {
      const list = vis.filter((a) => a.group === g[0]);
      if (!list.length && g[0] === 'savings') return;
      html += '<section class="group"><div class="group-head"><h2 class="group-title">' + g[1] + '</h2>'
        + '<div class="group-total">' + money(groupTotal(g[0]), 'EUR') + '</div></div>'
        + '<div class="card">' + (list.length ? list.map((a) => accRow(a, bal.get(a.id) || 0)).join('') : '<div class="empty-row">Нет счетов</div>') + '</div></section>';
    });
    const hidden = state.accounts.filter((a) => a.group === 'hidden').sort(byOrder);
    if (hidden.length) {
      html += '<section class="group"><button class="closed-toggle" data-action="toggle-hidden" aria-expanded="' + ui.hiddenOpen + '">'
        + '<span>Скрытые (' + hidden.length + ')</span>' + svgIcon(ui.hiddenOpen ? 'chevU' : 'chevD') + '</button>'
        + (ui.hiddenOpen ? '<div class="card">' + hidden.map((a) => accRow(a, bal.get(a.id) || 0)).join('') + '</div>' : '') + '</section>';
    }
    return html;
  }
  function accRow(a, b) {
    const eq = a.currency !== 'EUR' ? '<span class="acc-eur">≈' + NB + money(toEur(b, a.currency), 'EUR', 'int') + '</span>' : '';
    return '<button class="row" data-action="acc" data-id="' + esc(a.id) + '">'
      + '<span class="ico" style="--c:' + safeColor(a.color) + '">' + svgIcon(a.icon) + '</span>'
      + '<span class="row-main"><span class="row-title">' + esc(a.name) + '</span></span>'
      + '<span class="row-amt"><span class="acc-bal' + (b < 0 ? ' neg' : '') + '">' + money(b, a.currency) + '</span>' + eq + '</span></button>';
  }

  function debtsHtml() {
    const open = state.debts.filter((d) => !d.closed);
    const closed = state.debts.filter((d) => d.closed);
    const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
    let html = '';
    [['toMe', 'Мне должны', 'pos'], ['fromMe', 'Я должен', 'neg']].forEach((g) => {
      const list = open.filter((d) => d.direction === g[0]).sort(byDate);
      const total = list.reduce((s, d) => s + toEur(debtLeft(d), d.currency), 0);
      html += '<section class="group"><div class="group-head"><h2 class="group-title">' + g[1] + '</h2>'
        + '<div class="group-total ' + (total ? g[2] : '') + '">' + money(total, 'EUR') + '</div></div>'
        + '<div class="card">' + (list.length ? list.map(debtRow).join('') : '<div class="empty-row">Нет записей</div>') + '</div></section>';
    });
    if (closed.length) {
      html += '<section class="group"><button class="closed-toggle" data-action="toggle-closed" aria-expanded="' + ui.closedOpen + '">'
        + '<span>Закрытые (' + closed.length + ')</span>' + svgIcon(ui.closedOpen ? 'chevU' : 'chevD') + '</button>'
        + (ui.closedOpen ? '<div class="card">' + closed.sort(byDate).map(debtRow).join('') + '</div>' : '') + '</section>';
    }
    return html;
  }
  function debtRow(d) {
    const left = debtLeft(d);
    const paid = d.amount - left;
    const sub = [fmtDate(d.date), d.note].filter(Boolean).map(esc).join(' · ');
    const toMe = d.direction === 'toMe';
    let amt;
    if (d.closed) amt = '<span class="muted">' + money(d.amount, d.currency) + '</span><small>закрыт</small>';
    else amt = money(left, d.currency) + (paid > 0 ? '<small>из ' + esc(moneyText(d.amount, d.currency)) + '</small>' : '');
    return '<button class="row" data-action="debt" data-id="' + esc(d.id) + '">'
      + '<span class="ico round" style="--c:' + (d.closed ? 'var(--transfer)' : toMe ? 'var(--green)' : 'var(--red)') + '">' + svgIcon(toMe ? 'arrowIn' : 'arrowOut') + '</span>'
      + '<span class="row-main"><span class="row-title">' + esc(d.person) + '</span><span class="row-sub"><span class="ell">' + sub + '</span></span></span>'
      + '<span class="row-amt">' + amt + '</span></button>';
  }

  let lastRing = { segs: [], total: 0 };
  function ringSvg(segs, selId) {
    const R = 84, W = 11, C = 2 * Math.PI * R;
    const total = segs.reduce((s, x) => s + x.v, 0);
    let out = '<svg viewBox="0 0 200 200" aria-hidden="true">';
    if (total <= 0) {
      out += '<circle cx="100" cy="100" r="' + R + '" fill="none" stroke="var(--track)" stroke-width="' + W + '"/>';
    } else {
      const gap = segs.length > 1 ? 2.6 : 0;
      let off = 0;
      out += '<g transform="rotate(-90 100 100)">';
      segs.forEach((s) => {
        const len = (s.v / total) * C;
        const dash = Math.max(Math.min(len, 1.2), len - gap);
        out += '<circle cx="100" cy="100" r="' + R + '" fill="none" stroke="' + s.color + '" stroke-width="' + W + '"'
          + (selId && s.id !== selId ? ' opacity=".22"' : '')
          + ' stroke-dasharray="' + dash.toFixed(3) + ' ' + (C - dash).toFixed(3) + '" stroke-dashoffset="' + (-(off + gap / 2)).toFixed(3) + '"/>';
        off += len;
      });
      out += '</g>';
    }
    return out + '</svg>';
  }

  function renderCategoriesView() {
    const el = $('#view-categories');
    const type = ui.catMode;
    const edit = ui.catEdit;
    const st = monthStats(ui.month);
    const sums = st[type];
    const items = state.categories.filter((c) => c.type === type).sort(byOrder).map((c) => ({ c, sum: sums.get(c.id) || 0 }));
    const uncat = sums.get(null) || 0;
    if (uncat && !edit) items.push({ c: UNCAT, sum: uncat });
    const total = type === 'expense' ? st.totalExpense : st.totalIncome;
    const other = type === 'expense' ? st.totalIncome : st.totalExpense;
    const segs = items.filter((i) => i.sum > 0).sort((a, b) => b.sum - a.sum).map((i) => ({ id: i.c.id || 'uncat', v: i.sum, color: safeColor(i.c.color) }));
    lastRing = { segs, total };
    const isExp = type === 'expense';
    const selItem = !edit && ui.ringSel ? items.find((i) => (i.c.id || 'uncat') === ui.ringSel && i.sum > 0) : null;
    if (!selItem) ui.ringSel = null;
    const pct = selItem && total ? selItem.sum / total * 100 : 0;
    const center = selItem
      ? '<span class="rc-label rc-name">' + esc(selItem.c.name) + '</span>'
        + '<span class="rc-main' + (fmtNum(selItem.sum).length > 8 ? ' long' : '') + '">' + money(selItem.sum, 'EUR') + '</span>'
        + '<span class="rc-sub muted">' + (pct < 1 ? '<1' : Math.round(pct)) + '% ' + (isExp ? 'расходов' : 'доходов') + '</span>'
      : '<span class="rc-label">' + (isExp ? 'Расходы' : 'Доходы') + '</span>'
        + '<span class="rc-main ' + (isExp ? 'neg' : 'pos') + (fmtNum(total).length > 8 ? ' long' : '') + '">' + money(total, 'EUR') + '</span>'
        + '<span class="rc-sub ' + (isExp ? 'pos' : 'neg') + '">' + money(other, 'EUR') + '</span>';
    el.innerHTML = '<div class="cat-grid' + (edit ? ' editing' : '') + (selItem ? ' has-sel' : '') + '">'
      + '<div class="ring-cell"><div class="ring" data-action="ring-tap">' + ringSvg(segs, selItem ? ui.ringSel : null)
      + '<button class="ring-center" data-action="cat-mode" aria-label="' + (selItem ? 'Показать все категории' : 'Переключить: расходы или доходы') + '">' + center
      + '</button></div></div>'
      + items.map((it) => catCell(it, edit, selItem ? ui.ringSel : null)).join('')
      + (edit ? '<button class="cat cat-add" data-action="cat-add"><span class="cat-name"><span>Новая категория</span></span>'
        + '<span class="cat-circle">' + svgIcon('plus') + '</span><span class="cat-sum">&nbsp;</span></button>' : '')
      + '</div>'
      + (st.skipped && !edit ? '<p class="hint">Не учтено ' + opsWord(st.skipped) + ' по счетам, выключенным в меню ≡ → «Учитывать в итогах».</p>' : '');
  }
  function catCell(it, edit, selId) {
    const c = it.c;
    const attrs = edit ? ' data-action="cat-open" data-reorder="1"' : ' data-action="cat"' + (c.id ? ' data-longpress="cat"' : '');
    return '<button class="cat' + (!edit && !it.sum ? ' zero' : '') + (selId && (c.id || 'uncat') === selId ? ' sel' : '') + '"' + attrs + ' data-id="' + esc(c.id || '') + '">'
      + '<span class="cat-name"><span>' + esc(c.name) + '</span></span>'
      + '<span class="cat-circle" style="--c:' + safeColor(c.color) + '">' + svgIcon(c.icon)
      + (edit ? '<span class="edit-badge">' + svgIcon('pencil') + '</span>' : '') + '</span>'
      + '<span class="cat-sum">' + money(it.sum, 'EUR') + '</span></button>';
  }

  function renderTransactionsView() {
    const el = $('#view-transactions');
    const list = derived().sorted.filter((t) => t.date.slice(0, 7) === ui.month);
    el.innerHTML = list.length ? dayGroupsHtml(list)
      : '<div class="empty"><div class="empty-ico">' + svgIcon('list') + '</div><div class="empty-title">Пока пусто</div>В ' + monthPrep(ui.month) + ' операций нет. Нажмите «+», чтобы добавить.</div>';
  }
  function dayGroupsHtml(list, opts) {
    const out = [];
    let i = 0;
    while (i < list.length) {
      const date = list[i].date;
      const items = [];
      while (i < list.length && list[i].date === date) items.push(list[i++]);
      const exp = items.reduce((s, t) => s + (t.type === 'expense' ? t.amountEur || 0 : 0), 0);
      const d = parseISO(date);
      out.push('<section class="day card"><div class="day-head"><div class="day-num">' + d.getDate() + '</div>'
        + '<div class="day-meta"><div class="day-wd">' + WEEKDAYS[d.getDay()] + '</div><div class="day-my">' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + '</div></div>'
        + (exp ? '<div class="day-total neg">' + money(exp, 'EUR') + '</div>' : '') + '</div>'
        + items.map((t) => txRow(t, opts)).join('') + '</section>');
    }
    return out.join('');
  }
  function txRow(t, opts) {
    const dd = derived();
    const acc = dd.accById.get(t.accountId);
    const cur = acc ? acc.currency : '';
    const forAcc = opts && opts.accountId;
    let icon, color, title, sub, amt, cls = '';
    if (t.type === 'transfer') {
      const to = dd.accById.get(t.toAccountId);
      icon = 'transfer';
      color = 'var(--transfer)';
      title = esc(acc ? acc.name : '—') + ' → ' + esc(to ? to.name : '—');
      const diff = acc && to && acc.currency !== to.currency;
      sub = '<span class="ell">Перевод' + (diff ? ' · ' + esc(moneyText(t.toAmount, to.currency)) : '') + (t.note ? ' · ' + esc(t.note) : '') + '</span>';
      if (forAcc && forAcc === t.toAccountId && forAcc !== t.accountId) amt = '+' + money(t.toAmount, to ? to.currency : '');
      else if (forAcc) amt = '−' + money(t.amount, cur);
      else amt = money(t.amount, cur);
    } else {
      const cat = (t.categoryId && dd.catById.get(t.categoryId)) || UNCAT;
      icon = cat.icon;
      color = safeColor(cat.color);
      title = esc(cat.name);
      sub = svgIcon(acc ? acc.icon : 'wallet') + '<span class="ell">' + esc(acc ? acc.name : '—') + (t.note ? ' · ' + esc(t.note) : '') + '</span>';
      amt = (t.type === 'expense' ? '−' : '+') + money(t.amount, cur);
      cls = t.type === 'expense' ? 'neg' : 'pos';
    }
    return '<button class="row" data-action="tx" data-id="' + esc(t.id) + '">'
      + '<span class="ico round" style="--c:' + color + '">' + svgIcon(icon) + '</span>'
      + '<span class="row-main"><span class="row-title">' + title + '</span><span class="row-sub">' + sub + '</span></span>'
      + '<span class="row-amt ' + cls + '">' + amt + '</span></button>';
  }

  /* ================= Forms ================= */
  const segHtml = (opts, cur, f, disabledFn) => opts.map((o) => '<button type="button" class="' + (o[0] === cur ? 'on' : '') + '" data-f="' + f + '" data-v="' + o[0] + '"'
    + (disabledFn && disabledFn(o[0]) ? ' disabled' : '') + '>' + o[1] + '</button>').join('');
  function swatchesHtml(sel) {
    return '<div class="swatches">' + PALETTE.map((c) => '<button type="button" class="swatch' + (c === sel ? ' on' : '') + '" data-f="color" data-v="' + c + '" aria-label="Цвет">'
      + '<i style="background:' + c + '"></i></button>').join('') + '</div>';
  }
  function iconsHtml(list, sel, color) {
    return '<div class="icons">' + list.map((n) => '<button type="button" class="icon-opt' + (n === sel ? ' on' : '') + '" data-f="icon" data-v="' + n + '"'
      + ' aria-label="Иконка">' + svgIcon(n) + '</button>').join('') + '</div>';
  }
  function iconGroupsHtml(groups, sel) {
    return groups.map((g) => '<div class="icon-group"><div class="icon-group-title">' + esc(g[0]) + '</div>' + iconsHtml(g[1], sel) + '</div>').join('');
  }
  function showErr(B, key, msg, input) {
    const el = $('[data-k="' + key + '"]', B);
    if (el) { el.textContent = msg; el.hidden = false; }
    if (input) input.classList.add('err');
  }
  function clearErr(B, key, input) {
    const el = $('[data-k="' + key + '"]', B);
    if (el) el.hidden = true;
    if (input) input.classList.remove('err');
  }

  /* ---------- Transaction ---------- */
  // A transfer needs a second visible account to send the money to
  const canTransferFrom = (id) => state.accounts.some((a) => a.id !== id && a.group !== 'hidden');
  function openTransfer(fromId) {
    const ok = fromId ? canTransferFrom(fromId) : visibleAccounts().length >= 2;
    if (!ok) {
      alertDlg('Нужен ещё один счёт', 'Перевод делается между двумя счетами. Добавьте счёт кнопкой «+» на вкладке «Счета».');
      return;
    }
    openTxForm({ type: 'transfer', accountId: fromId || null });
  }
  function openTxForm(o) {
    o = o || {};
    const tx = o.tx || null;
    const editing = !!tx;
    if (!visibleAccounts().length && !editing) {
      alertDlg('Сначала добавьте счёт', 'Операции записываются на счёт. Создайте счёт на вкладке «Счета» или импортируйте данные из 2wallet в меню ≡.');
      return;
    }
    const f = {
      type: editing ? tx.type : (o.type || 'expense'),
      amount: editing ? tx.amount : null,
      accountId: editing ? tx.accountId : (o.accountId || defaultAccountId()),
      categoryId: editing ? (tx.categoryId || null) : (o.categoryId || null),
      toAccountId: editing && tx.type === 'transfer' ? tx.toAccountId : null,
      toAmount: editing && tx.type === 'transfer' ? tx.toAmount : null,
      amountEur: editing && tx.type !== 'transfer' ? tx.amountEur : null,
      eurTouched: false,
      toTouched: false
    };
    const body = '<div class="seg tx-type" data-k="typeSeg"></div>'
      + '<div class="tx-amount"><div class="amount-wrap" data-k="amountWrap">'
      + '<input class="amount-input" data-k="amount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" aria-label="Сумма" value="' + esc(inputMoney(f.amount)) + '">'
      + '<span class="amount-cur" data-k="cur"></span></div><div class="ferr" data-k="amountErr" hidden></div></div>'
      + '<div class="fgroup"><div class="flabel" data-k="accLabel">Счёт</div><div class="chips" data-k="accounts"></div></div>'
      + '<div class="fgroup" data-k="target"></div>'
      + '<div data-k="extra"></div>'
      + '<label class="fgroup"><span class="flabel">Дата</span><input class="input" type="date" data-k="date" value="' + esc(editing ? tx.date : todayISO()) + '"></label>'
      + '<label class="fgroup"><span class="flabel">Заметка</span><input class="input" data-k="note" maxlength="300" autocomplete="off" enterkeyhint="done" placeholder="Необязательно" value="' + esc(editing ? tx.note || '' : '') + '"></label>'
      + (editing ? '<button type="button" class="btn block danger" data-f="delete">' + svgIcon('trash') + 'Удалить операцию</button>' : '');
    const sheet = openSheet({ title: editing ? 'Операция' : 'Новая операция', body, cancel: 'Отмена', ok: 'Сохранить', closeOnScrim: false, onOk: onSave });
    const B = sheet.body;
    const q = (k) => $('[data-k="' + k + '"]', B);
    const amountInput = q('amount');
    const curAcc = () => derived().accById.get(f.accountId) || null;
    const toAcc = () => derived().accById.get(f.toAccountId) || null;

    function suggestEur() {
      const a = curAcc();
      if (f.amount == null) return null;
      if (!a || a.currency === 'EUR') return f.amount;
      if (editing && tx.type !== 'transfer' && tx.accountId === f.accountId && tx.amount > 0 && tx.amountEur != null) return Math.round(f.amount * tx.amountEur / tx.amount);
      return toEur(f.amount, a.currency);
    }
    function suggestTo() {
      const a = curAcc(), to = toAcc();
      if (f.amount == null || !a || !to) return null;
      if (editing && tx.type === 'transfer' && tx.accountId === f.accountId && tx.toAccountId === f.toAccountId && tx.amount > 0) return Math.round(f.amount * tx.toAmount / tx.amount);
      return convert(f.amount, a.currency, to.currency);
    }
    function accChips(selectedId, excludeId, field) {
      return state.accounts.filter((a) => (a.group !== 'hidden' || a.id === selectedId) && a.id !== excludeId).sort(accCmp).map((a) =>
        '<button type="button" class="chip' + (a.id === selectedId ? ' on' : '') + '" data-f="' + field + '" data-v="' + esc(a.id) + '">'
        + '<span class="ico sm" style="--c:' + safeColor(a.color) + '">' + svgIcon(a.icon) + '</span><span class="chip-text">' + esc(a.name) + '</span></button>').join('');
    }
    function catPicker() {
      const cats = state.categories.filter((c) => c.type === f.type).sort(byOrder);
      let html = cats.map((c) => '<button type="button" class="' + (c.id === f.categoryId ? 'on' : '') + '" data-f="cat" data-v="' + esc(c.id) + '">'
        + '<span class="cat-circle" style="--c:' + safeColor(c.color) + '">' + svgIcon(c.icon) + '</span><span class="cp-name">' + esc(c.name) + '</span></button>').join('');
      if (editing && tx.type === f.type && !tx.categoryId) {
        html += '<button type="button" class="' + (f.categoryId ? '' : 'on') + '" data-f="cat" data-v=""><span class="cat-circle" style="--c:' + UNCAT.color + '">'
          + svgIcon(UNCAT.icon) + '</span><span class="cp-name">' + UNCAT.name + '</span></button>';
      }
      return '<div class="cpick">' + html + '</div><div class="ferr" data-k="catErr" hidden></div>';
    }
    function renderType() {
      q('typeSeg').innerHTML = segHtml([['expense', 'Расход'], ['income', 'Доход'], ['transfer', 'Перевод']], f.type, 'type');
      q('accLabel').textContent = f.type === 'transfer' ? 'Откуда' : 'Счёт';
      q('amountWrap').dataset.type = f.type;
    }
    function renderAccounts() {
      q('accounts').innerHTML = accChips(f.accountId, null, 'acc');
      const a = curAcc();
      q('cur').textContent = a ? a.currency : '';
    }
    function renderTarget() {
      const el = q('target');
      if (f.type === 'transfer') {
        if (f.toAccountId === f.accountId) f.toAccountId = null;
        const chips = accChips(f.toAccountId, f.accountId, 'to');
        el.innerHTML = '<div class="flabel">Куда</div>' + (chips ? '<div class="chips">' + chips + '</div>'
          : '<div class="fhint">Других счетов нет. Добавьте счёт на вкладке «Счета».</div>') + '<div class="ferr" data-k="toErr" hidden></div>';
      } else {
        const c = f.categoryId ? derived().catById.get(f.categoryId) : null;
        if (f.categoryId && (!c || c.type !== f.type)) f.categoryId = null;
        el.innerHTML = '<div class="flabel">Категория</div>' + catPicker();
      }
    }
    function renderExtra() {
      const el = q('extra');
      const a = curAcc();
      if (f.type === 'transfer') {
        const to = toAcc();
        if (a && to && a.currency !== to.currency) {
          if (!f.toTouched) f.toAmount = suggestTo();
          el.innerHTML = '<label class="fgroup"><span class="flabel">Сумма зачисления, ' + to.currency + '</span>'
            + '<input class="input" data-k="toAmount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" value="' + esc(inputMoney(f.toAmount)) + '">'
            + '<div class="ferr" data-k="toAmountErr" hidden></div><div class="fhint">' + esc(rateHint([a.currency, to.currency])) + '. Укажите точную сумму, которая пришла на счёт.</div></label>';
        } else el.innerHTML = '';
      } else if (a && a.currency !== 'EUR') {
        if (!f.eurTouched) f.amountEur = suggestEur();
        el.innerHTML = '<label class="fgroup"><span class="flabel">Эквивалент в EUR</span>'
          + '<input class="input" data-k="eur" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" value="' + esc(inputMoney(f.amountEur)) + '">'
          + '<div class="ferr" data-k="eurErr" hidden></div><div class="fhint">' + esc(rateHint([a.currency])) + '. Можно исправить вручную.</div></label>';
      } else el.innerHTML = '';
    }
    function renderAll() { renderType(); renderAccounts(); renderTarget(); renderExtra(); }

    amountInput.addEventListener('input', () => {
      f.amount = parseMoney(amountInput.value);
      clearErr(B, 'amountErr');
      q('amountWrap').classList.remove('err');
      const eurIn = q('eur');
      if (eurIn && !f.eurTouched) { f.amountEur = suggestEur(); eurIn.value = inputMoney(f.amountEur); }
      const toIn = q('toAmount');
      if (toIn && !f.toTouched) { f.toAmount = suggestTo(); toIn.value = inputMoney(f.toAmount); }
    });
    B.addEventListener('input', (e) => {
      const k = e.target.dataset.k;
      if (k === 'eur') { f.eurTouched = true; f.amountEur = parseMoney(e.target.value); clearErr(B, 'eurErr', e.target); }
      if (k === 'toAmount') { f.toTouched = true; f.toAmount = parseMoney(e.target.value); clearErr(B, 'toAmountErr', e.target); }
    });
    B.addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b || b.disabled) return;
      const v = b.dataset.v;
      switch (b.dataset.f) {
        case 'type':
          if (f.type !== v) { f.type = v; renderType(); renderTarget(); renderExtra(); }
          break;
        case 'acc':
          if (f.accountId !== v) { f.accountId = v; f.eurTouched = false; f.toTouched = false; renderAccounts(); renderTarget(); renderExtra(); }
          break;
        case 'to':
          f.toAccountId = v; f.toTouched = false;
          $$('[data-f="to"]', B).forEach((x) => x.classList.toggle('on', x.dataset.v === v));
          clearErr(B, 'toErr');
          renderExtra();
          break;
        case 'cat':
          f.categoryId = v || null;
          $$('[data-f="cat"]', B).forEach((x) => x.classList.toggle('on', x === b));
          clearErr(B, 'catErr');
          break;
        case 'delete':
          deleteTx();
          break;
      }
    });

    function onSave() {
      const a = curAcc();
      const date = q('date').value;
      const note = q('note').value.trim();
      let ok = true;
      if (!f.amount || f.amount <= 0) { showErr(B, 'amountErr', 'Введите сумму больше нуля'); q('amountWrap').classList.add('err'); ok = false; }
      if (!a) { toast('Выберите счёт'); ok = false; }
      if (!isValidISO(date)) { toast('Укажите дату'); ok = false; }
      const rec = { id: editing ? tx.id : uid(), type: f.type, date, accountId: f.accountId, amount: f.amount, note, created: editing ? tx.created || Date.now() : Date.now() };
      if (editing && tx.importKey) rec.importKey = tx.importKey;
      if (f.type === 'transfer') {
        const to = toAcc();
        if (!to || to.id === f.accountId) { showErr(B, 'toErr', 'Выберите счёт зачисления'); ok = false; }
        else {
          rec.toAccountId = to.id;
          rec.toAmount = a && to.currency === a.currency ? f.amount : f.toAmount;
          if (a && to.currency !== a.currency && (!rec.toAmount || rec.toAmount <= 0)) { showErr(B, 'toAmountErr', 'Введите сумму зачисления', q('toAmount')); ok = false; }
        }
      } else {
        const keepUncat = editing && tx.type === f.type && !tx.categoryId;
        if (!f.categoryId && !keepUncat) { showErr(B, 'catErr', 'Выберите категорию'); ok = false; }
        rec.categoryId = f.categoryId || null;
        if (a && a.currency !== 'EUR') {
          rec.amountEur = f.amountEur != null ? f.amountEur : suggestEur();
          if (rec.amountEur == null || rec.amountEur < 0) { showErr(B, 'eurErr', 'Введите сумму в EUR', q('eur')); ok = false; }
        } else rec.amountEur = f.amount;
      }
      if (!ok) return;
      if (editing) {
        const i = state.transactions.findIndex((x) => x.id === tx.id);
        if (i >= 0) state.transactions[i] = rec; else state.transactions.push(rec);
      } else state.transactions.push(rec);
      state.settings.lastAccountId = rec.accountId;
      commit();
      sheet.close();
      const mk = rec.date.slice(0, 7);
      toast(editing ? 'Изменения сохранены' : (ui.tab !== 'accounts' && mk !== ui.month ? 'Сохранено в ' + monthPrep(mk) : 'Сохранено'));
    }
    async function deleteTx() {
      if (!(await confirmDlg('Удалить операцию?', 'Это действие нельзя отменить.'))) return;
      state.transactions = state.transactions.filter((x) => x.id !== tx.id);
      commit();
      sheet.close();
      toast('Операция удалена');
    }

    renderAll();
    if (!editing) { try { amountInput.focus({ preventScroll: true }); } catch (e) { amountInput.focus(); } }
  }

  /* ---------- Account ---------- */
  function openAccountForm(acc) {
    const editing = !!acc;
    const used = editing ? derived().txCount.get(acc.id) || 0 : 0;
    // The form shows and edits the current balance; the initial balance is derived from it
    const now = editing ? derived().bal.get(acc.id) || 0 : 0;
    const flow = editing ? now - (acc.initial || 0) : 0;
    const f = {
      currency: editing ? acc.currency : 'EUR',
      group: editing ? acc.group : 'accounts',
      color: editing ? safeColor(acc.color) : nextColor(state.accounts),
      icon: editing ? iconOf(acc.icon) : 'wallet',
      neg: now < 0
    };
    const body = '<div class="preview"><span class="ico lg" data-k="pv"></span><div class="pv-name" data-k="pvName"></div></div>'
      + '<label class="fgroup"><span class="flabel">Название</span><input class="input" data-k="name" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Например, Наличные" value="' + esc(editing ? acc.name : '') + '">'
      + '<div class="ferr" data-k="nameErr" hidden></div></label>'
      + '<div class="fgroup"><div class="flabel">Остаток сейчас</div><div class="input-row"><button type="button" class="sign-btn" data-f="sign" aria-label="Знак: плюс или минус"></button>'
      + '<input class="input" data-k="balance" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" value="' + esc(now ? inputMoney(Math.abs(now)) : '') + '"></div>'
      + '<div class="ferr" data-k="balErr" hidden></div><div class="fhint">Сколько на счёте сейчас. Если не совпадает с реальностью — просто впишите верную сумму.</div></div>'
      + '<div class="fgroup"><div class="flabel">Иконка</div><div data-k="icons"></div></div>'
      + '<div class="fgroup"><div class="flabel">Цвет</div><div data-k="colors"></div></div>'
      + '<div class="fgroup"><div class="flabel">Валюта</div><div class="seg" data-k="curSeg"></div>'
      + (used ? '<div class="fhint">Валюту нельзя изменить: по счёту есть операции.</div>' : '') + '</div>'
      + '<div class="fgroup"><div class="flabel">Группа</div><div class="seg" data-k="grpSeg"></div>'
      + '<div class="fhint">Сбережения не входят в «Все счета». Скрытые счета не показываются в списке и не входят в итоги.</div></div>'
      + (editing ? '<button type="button" class="btn block danger" data-f="delete">' + svgIcon('trash') + 'Удалить счёт</button>' : '');
    const sheet = openSheet({ title: editing ? 'Счёт' : 'Новый счёт', body, cancel: 'Отмена', ok: 'Сохранить', closeOnScrim: false, onOk: onSave });
    const B = sheet.body;
    const q = (k) => $('[data-k="' + k + '"]', B);
    function paint() {
      const pv = q('pv');
      pv.style.setProperty('--c', f.color);
      pv.innerHTML = svgIcon(f.icon);
      q('pvName').textContent = q('name').value.trim() || 'Новый счёт';
      q('curSeg').innerHTML = segHtml(CURRENCIES.map((c) => [c, c]), f.currency, 'cur', (c) => used && c !== f.currency);
      q('grpSeg').innerHTML = segHtml([['accounts', 'Счета'], ['savings', 'Сбережения'], ['hidden', 'Скрытый']], f.group, 'grp');
      $('[data-f="sign"]', B).textContent = f.neg ? '−' : '+';
      q('colors').innerHTML = swatchesHtml(f.color);
      q('icons').innerHTML = iconsHtml(ACCOUNT_ICONS, f.icon, f.color);
    }
    q('name').addEventListener('input', () => { q('pvName').textContent = q('name').value.trim() || 'Новый счёт'; clearErr(B, 'nameErr', q('name')); });
    q('balance').addEventListener('input', () => clearErr(B, 'balErr', q('balance')));
    B.addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b || b.disabled) return;
      const v = b.dataset.v;
      switch (b.dataset.f) {
        case 'cur': f.currency = v; break;
        case 'grp': f.group = v; break;
        case 'sign': f.neg = !f.neg; break;
        case 'color': f.color = v; break;
        case 'icon': f.icon = v; break;
        case 'delete': deleteAccount(acc, sheet); return;
        default: return;
      }
      paint();
    });
    function onSave() {
      const name = q('name').value.trim().replace(/\s+/g, ' ');
      let ok = true;
      if (!name) { showErr(B, 'nameErr', 'Введите название', q('name')); ok = false; }
      else if (state.accounts.some((a) => a !== acc && norm(a.name) === norm(name))) { showErr(B, 'nameErr', 'Счёт с таким названием уже есть', q('name')); ok = false; }
      const raw = q('balance').value;
      let target = raw.trim() ? parseMoney(raw, true) : 0;
      if (target == null) { showErr(B, 'balErr', 'Неверная сумма', q('balance')); ok = false; }
      if (!ok) return;
      if (target < 0) { target = -target; f.neg = true; }
      if (f.neg) target = -target;
      const initial = target - flow;
      const group = ['accounts', 'savings', 'hidden'].indexOf(f.group) >= 0 ? f.group : 'accounts';
      if (editing) Object.assign(acc, { name, currency: f.currency, group, initial, color: f.color, icon: f.icon });
      else state.accounts.push({ id: uid(), name, currency: f.currency, group, initial, color: f.color, icon: f.icon, order: nextOrder(state.accounts) });
      commit();
      sheet.close();
      toast(editing ? 'Счёт сохранён' : 'Счёт добавлен');
    }
    paint();
  }
  async function deleteAccount(acc, formSheet) {
    const n = derived().txCount.get(acc.id) || 0;
    if (n > 0) {
      await alertDlg('Счёт нельзя удалить', 'По счёту «' + acc.name + '» есть ' + opsWord(n) + '. Сначала удалите их или перенесите на другой счёт.');
      return;
    }
    if (!(await confirmDlg('Удалить счёт «' + acc.name + '»?', 'Операций по этому счёту нет.'))) return;
    state.accounts = state.accounts.filter((a) => a.id !== acc.id);
    if (state.settings.lastAccountId === acc.id) state.settings.lastAccountId = null;
    commit();
    if (formSheet) formSheet.close();
    toast('Счёт удалён');
  }
  async function openAccountActions(id) {
    const a = derived().accById.get(id);
    if (!a) return;
    const v = await actionSheet(a.name, money(derived().bal.get(id) || 0, a.currency), [
      ...(canTransferFrom(id) ? [{ label: 'Перевести', value: 'transfer', icon: 'transfer' }] : []),
      { label: 'Транзакции счёта', value: 'tx', icon: 'list' },
      { label: 'Изменить', value: 'edit', icon: 'pencil' },
      { label: 'Удалить', value: 'del', icon: 'trash', danger: true }
    ]);
    if (v === 'transfer') openTransfer(id);
    else if (v === 'tx') openAccountTx(id);
    else if (v === 'edit') openAccountForm(a);
    else if (v === 'del') deleteAccount(a);
  }
  function openAccountTx(id) {
    const a0 = derived().accById.get(id);
    if (!a0) return;
    const build = () => {
      const dd = derived();
      const a = dd.accById.get(id);
      if (!a) return '<div class="empty">Счёт удалён</div>';
      const list = dd.sorted.filter((t) => t.accountId === id || t.toAccountId === id);
      const b = dd.bal.get(id) || 0;
      return '<div class="summary"><span class="ico lg" style="--c:' + safeColor(a.color) + '">' + svgIcon(a.icon) + '</span>'
        + '<div class="big' + (b < 0 ? ' neg' : '') + '">' + money(b, a.currency) + '</div>'
        + '<div class="meta">' + opsWord(list.length) + ' · начальный остаток ' + esc(moneyText(a.initial || 0, a.currency)) + '</div></div>'
        + (list.length ? dayGroupsHtml(list, { accountId: id }) : '<div class="empty">Операций пока нет</div>');
    };
    openSheet({ title: a0.name, body: build(), cancel: 'Закрыть', refresh: build });
  }

  /* ---------- Category ---------- */
  function openCategoryForm(o) {
    o = o || {};
    const cat = o.cat || null;
    const editing = !!cat;
    const used = editing ? derived().catCount.get(cat.id) || 0 : 0;
    const f = {
      type: editing ? cat.type : (o.type || 'expense'),
      color: editing ? safeColor(cat.color) : nextColor(state.categories.filter((c) => c.type === (o.type || 'expense'))),
      icon: editing ? iconOf(cat.icon) : 'tag'
    };
    const body = '<div class="preview"><span class="cat-circle lg" data-k="pv"></span><div class="pv-name" data-k="pvName"></div></div>'
      + '<label class="fgroup"><span class="flabel">Название</span><input class="input" data-k="name" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Например, Спорт" value="' + esc(editing ? cat.name : '') + '">'
      + '<div class="ferr" data-k="nameErr" hidden></div></label>'
      + '<div class="fgroup"><div class="flabel">Иконка — выберите любую</div><div data-k="icons"></div></div>'
      + '<div class="fgroup"><div class="flabel">Цвет</div><div data-k="colors"></div></div>'
      + '<div class="fgroup"><div class="flabel">Тип</div><div class="seg" data-k="typeSeg"></div>'
      + (used ? '<div class="fhint">Тип нельзя изменить: в категории есть операции.</div>' : '') + '</div>'
      + (editing ? '<button type="button" class="btn block danger" data-f="delete">' + svgIcon('trash') + 'Удалить категорию</button>' : '');
    const sheet = openSheet({ title: editing ? 'Категория' : 'Новая категория', body, cancel: 'Отмена', ok: 'Сохранить', closeOnScrim: false, onOk: onSave });
    const B = sheet.body;
    const q = (k) => $('[data-k="' + k + '"]', B);
    function paint() {
      const pv = q('pv');
      pv.style.setProperty('--c', f.color);
      pv.innerHTML = svgIcon(f.icon);
      q('pvName').textContent = q('name').value.trim() || 'Новая категория';
      q('typeSeg').innerHTML = segHtml([['expense', 'Расход'], ['income', 'Доход']], f.type, 'type', (t) => used && t !== f.type);
      q('colors').innerHTML = swatchesHtml(f.color);
      q('icons').innerHTML = iconGroupsHtml(CATEGORY_ICON_GROUPS, f.icon);
    }
    q('name').addEventListener('input', () => { q('pvName').textContent = q('name').value.trim() || 'Новая категория'; clearErr(B, 'nameErr', q('name')); });
    B.addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b || b.disabled) return;
      const v = b.dataset.v;
      switch (b.dataset.f) {
        case 'type': f.type = v; break;
        case 'color': f.color = v; break;
        case 'icon': f.icon = v; break;
        case 'delete': deleteCategory(cat, sheet); return;
        default: return;
      }
      paint();
    });
    function onSave() {
      const name = q('name').value.trim().replace(/\s+/g, ' ');
      if (!name) { showErr(B, 'nameErr', 'Введите название', q('name')); return; }
      if (state.categories.some((c) => c !== cat && c.type === f.type && norm(c.name) === norm(name))) { showErr(B, 'nameErr', 'Такая категория уже есть', q('name')); return; }
      let rec;
      if (editing) rec = Object.assign(cat, { name, type: f.type, color: f.color, icon: f.icon });
      else {
        rec = { id: uid(), name, type: f.type, color: f.color, icon: f.icon, order: nextOrder(state.categories) };
        state.categories.push(rec);
      }
      commit();
      sheet.close();
      toast(editing ? 'Категория сохранена' : 'Категория добавлена');
      if (o.onSaved) o.onSaved(rec);
    }
    paint();
  }
  async function deleteCategory(cat, formSheet) {
    const n = derived().catCount.get(cat.id) || 0;
    const text = n ? opsWord(n) + ' останутся в списке с пометкой «Без категории».' : 'Операций в этой категории нет.';
    if (!(await confirmDlg('Удалить категорию «' + cat.name + '»?', text))) return;
    state.categories = state.categories.filter((c) => c.id !== cat.id);
    state.transactions.forEach((t) => { if (t.categoryId === cat.id) t.categoryId = null; });
    commit();
    if (formSheet) formSheet.close();
    toast('Категория удалена');
  }

  /* ---------- Debts ---------- */
  function openDebtForm(debt) {
    const editing = !!debt;
    const paid = editing ? debt.amount - debtLeft(debt) : 0;
    const f = { direction: editing ? debt.direction : 'toMe', currency: editing ? debt.currency : 'EUR' };
    const body = '<div class="seg tx-type" data-k="dirSeg"></div>'
      + '<label class="fgroup"><span class="flabel">Кто</span><input class="input" data-k="person" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="Имя или за что" value="' + esc(editing ? debt.person : '') + '">'
      + '<div class="ferr" data-k="personErr" hidden></div></label>'
      + '<div class="fgroup"><div class="flabel">Сумма</div><div class="amount-wrap" data-k="amountWrap">'
      + '<input class="amount-input" data-k="amount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" aria-label="Сумма" value="' + esc(editing ? inputMoney(debt.amount) : '') + '">'
      + '<span class="amount-cur" data-k="cur"></span></div><div class="ferr" data-k="amountErr" hidden></div>'
      + (paid ? '<div class="fhint">Уже возвращено: ' + esc(moneyText(paid, debt.currency)) + '</div>' : '') + '</div>'
      + '<div class="fgroup"><div class="flabel">Валюта</div><div class="seg" data-k="curSeg"></div>'
      + (paid ? '<div class="fhint">Валюту нельзя изменить: есть записанные возвраты.</div>' : '') + '</div>'
      + '<label class="fgroup"><span class="flabel">Дата</span><input class="input" type="date" data-k="date" value="' + esc(editing ? debt.date : todayISO()) + '"></label>'
      + '<label class="fgroup"><span class="flabel">Заметка</span><input class="input" data-k="note" maxlength="300" autocomplete="off" enterkeyhint="done" placeholder="Необязательно" value="' + esc(editing ? debt.note || '' : '') + '"></label>';
    const sheet = openSheet({ title: editing ? 'Долг' : 'Новый долг', body, cancel: 'Отмена', ok: 'Сохранить', closeOnScrim: false, onOk: onSave });
    const B = sheet.body;
    const q = (k) => $('[data-k="' + k + '"]', B);
    function paint() {
      q('dirSeg').innerHTML = segHtml([['toMe', 'Мне должны'], ['fromMe', 'Я должен']], f.direction, 'dir');
      q('curSeg').innerHTML = segHtml(CURRENCIES.map((c) => [c, c]), f.currency, 'cur', (c) => paid > 0 && c !== f.currency);
      q('cur').textContent = f.currency;
    }
    q('person').addEventListener('input', () => clearErr(B, 'personErr', q('person')));
    q('amount').addEventListener('input', () => { clearErr(B, 'amountErr'); q('amountWrap').classList.remove('err'); });
    B.addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b || b.disabled) return;
      if (b.dataset.f === 'dir') f.direction = b.dataset.v;
      else if (b.dataset.f === 'cur') f.currency = b.dataset.v;
      else return;
      paint();
    });
    function onSave() {
      const person = q('person').value.trim().replace(/\s+/g, ' ');
      const amount = parseMoney(q('amount').value);
      const date = q('date').value;
      let ok = true;
      if (!person) { showErr(B, 'personErr', 'Укажите, кто должен или за что', q('person')); ok = false; }
      if (!amount || amount <= 0) { showErr(B, 'amountErr', 'Введите сумму больше нуля'); q('amountWrap').classList.add('err'); ok = false; }
      else if (amount < paid) { showErr(B, 'amountErr', 'Сумма меньше уже возвращённой (' + moneyText(paid, f.currency) + ')'); q('amountWrap').classList.add('err'); ok = false; }
      if (!isValidISO(date)) { toast('Укажите дату'); ok = false; }
      if (!ok) return;
      const note = q('note').value.trim();
      if (editing) {
        Object.assign(debt, { direction: f.direction, person, amount, currency: f.currency, date, note });
        if (debtLeft(debt) <= 0 && !debt.closed) { debt.closed = true; debt.closedAt = Date.now(); }
      } else {
        state.debts.push({ id: uid(), direction: f.direction, person, amount, currency: f.currency, date, note, payments: [], closed: false, closedAt: null, created: Date.now() });
      }
      commit();
      sheet.close();
      toast(editing ? 'Долг сохранён' : 'Долг добавлен');
    }
    paint();
  }
  function openDebtDetails(id) {
    const build = () => {
      const d = state.debts.find((x) => x.id === id);
      if (!d) return '<div class="empty">Запись удалена</div>';
      const left = debtLeft(d);
      const paid = d.amount - left;
      const pct = d.amount ? Math.max(0, Math.min(100, Math.round(paid / d.amount * 100))) : 0;
      const toMe = d.direction === 'toMe';
      const pays = (d.payments || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return '<div class="summary"><div class="meta">' + (toMe ? 'Мне должны' : 'Я должен') + (d.closed ? ' · закрыт' : '') + '</div>'
        + '<div class="pv-name">' + esc(d.person) + '</div>'
        + '<div class="big ' + (d.closed ? 'muted' : toMe ? 'pos' : 'neg') + '">' + money(left, d.currency) + '</div>'
        + '<div class="meta">' + (paid > 0 ? 'осталось из ' + esc(moneyText(d.amount, d.currency)) + ' · ' : '') + 'с ' + fmtDate(d.date) + '</div>'
        + (paid > 0 ? '<div class="progress"><i style="width:' + pct + '%"></i></div>' : '')
        + (d.note ? '<div class="note">' + esc(d.note) + '</div>' : '') + '</div>'
        + '<div class="btn-grid">'
        + (d.closed ? '' : '<button type="button" class="btn primary" data-f="repay">' + svgIcon('arrowIn') + 'Возврат</button>')
        + '<button type="button" class="btn" data-f="edit">' + svgIcon('pencil') + 'Изменить</button>'
        + '<button type="button" class="btn" data-f="close">' + svgIcon(d.closed ? 'repeat' : 'check') + (d.closed ? 'Открыть снова' : 'Закрыть долг') + '</button>'
        + '<button type="button" class="btn danger" data-f="delete">' + svgIcon('trash') + 'Удалить</button></div>'
        + (pays.length ? '<div class="flabel">Возвраты</div><div class="list">' + pays.map((p) => '<div class="list-row noico"><span class="lr-main"><span>' + money(p.amount, d.currency) + '</span>'
          + '<span class="lr-sub">' + fmtDate(p.date) + (p.note ? ' · ' + esc(p.note) : '') + '</span></span>'
          + '<button type="button" class="icon-btn danger" data-f="del-pay" data-v="' + esc(p.id) + '" aria-label="Удалить возврат">' + svgIcon('x') + '</button></div>').join('') + '</div>' : '');
    };
    const sheet = openSheet({ title: 'Долг', body: build(), cancel: 'Закрыть', refresh: build });
    sheet.body.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      const d = state.debts.find((x) => x.id === id);
      if (!d) return;
      switch (b.dataset.f) {
        case 'repay': openRepayForm(d); break;
        case 'edit': openDebtForm(d); break;
        case 'close':
          d.closed = !d.closed;
          d.closedAt = d.closed ? Date.now() : null;
          commit();
          toast(d.closed ? 'Долг закрыт' : 'Долг снова открыт');
          break;
        case 'delete':
          if (await confirmDlg('Удалить запись о долге?', 'Это действие нельзя отменить.')) {
            state.debts = state.debts.filter((x) => x.id !== id);
            commit();
            sheet.close();
            toast('Запись удалена');
          }
          break;
        case 'del-pay':
          if (await confirmDlg('Удалить возврат?', 'Остаток долга снова увеличится.')) {
            d.payments = d.payments.filter((p) => p.id !== b.dataset.v);
            commit();
          }
          break;
      }
    });
  }
  function openRepayForm(debt) {
    const left = debtLeft(debt);
    const body = '<div class="fgroup"><div class="flabel">Сумма возврата</div><div class="amount-wrap" data-k="amountWrap">'
      + '<input class="amount-input" data-k="amount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" aria-label="Сумма возврата" value="' + esc(inputMoney(left)) + '">'
      + '<span class="amount-cur">' + esc(debt.currency) + '</span></div><div class="ferr" data-k="amountErr" hidden></div>'
      + '<div class="fhint">Осталось вернуть: ' + esc(moneyText(left, debt.currency)) + '. Возврат уменьшает остаток долга, на счета не влияет.</div></div>'
      + '<label class="fgroup"><span class="flabel">Дата</span><input class="input" type="date" data-k="date" value="' + todayISO() + '"></label>'
      + '<label class="fgroup"><span class="flabel">Заметка</span><input class="input" data-k="note" maxlength="300" autocomplete="off" enterkeyhint="done" placeholder="Необязательно"></label>';
    const sheet = openSheet({ title: 'Возврат', body, cancel: 'Отмена', ok: 'Записать', closeOnScrim: false, onOk: onSave });
    const B = sheet.body;
    const q = (k) => $('[data-k="' + k + '"]', B);
    q('amount').addEventListener('input', () => { clearErr(B, 'amountErr'); q('amountWrap').classList.remove('err'); });
    function onSave() {
      const amount = parseMoney(q('amount').value);
      const date = q('date').value;
      const bad = (msg) => { showErr(B, 'amountErr', msg); q('amountWrap').classList.add('err'); };
      if (!amount || amount <= 0) return bad('Введите сумму больше нуля');
      if (amount > debtLeft(debt)) return bad('Больше остатка долга: ' + moneyText(debtLeft(debt), debt.currency));
      if (!isValidISO(date)) { toast('Укажите дату'); return; }
      debt.payments = debt.payments || [];
      debt.payments.push({ id: uid(), date, amount, note: q('note').value.trim() });
      const done = debtLeft(debt) <= 0;
      if (done) { debt.closed = true; debt.closedAt = Date.now(); }
      commit();
      sheet.close();
      toast(done ? 'Долг погашен и закрыт' : 'Возврат записан');
    }
  }

  /* ---------- Month picker ---------- */
  function openMonthPicker() {
    let year = +ui.month.slice(0, 4);
    const months = derived().months;
    const build = () => '<div class="mp-year"><button type="button" class="icon-btn" data-m="prev" aria-label="Предыдущий год">' + svgIcon('chevL') + '</button>'
      + '<div>' + year + '</div><button type="button" class="icon-btn" data-m="next" aria-label="Следующий год">' + svgIcon('chevR') + '</button></div>'
      + '<div class="mp-grid">' + MONTHS.map((m, i) => {
        const mk = year + '-' + pad2(i + 1);
        return '<button type="button" class="' + [mk === ui.month ? 'on' : '', months.has(mk) ? 'has' : '', mk === curMonth() ? 'now' : ''].join(' ').trim() + '" data-m="pick" data-v="' + mk + '">' + m.slice(0, 3) + '</button>';
      }).join('') + '</div><button type="button" class="btn block" data-m="today">' + svgIcon('calendar') + 'Текущий месяц</button>';
    const el = document.createElement('div');
    el.className = 'layer';
    el.innerHTML = '<div class="scrim"></div><div class="asheet" role="dialog" aria-modal="true" aria-label="Выбор месяца"><div class="asheet-card mp">' + build() + '</div></div>';
    const layer = pushLayer(el);
    el.addEventListener('click', (e) => {
      if (e.target.classList.contains('scrim')) { layer.close(); return; }
      const b = e.target.closest('[data-m]');
      if (!b) return;
      const m = b.dataset.m;
      if (m === 'prev' || m === 'next') { year += m === 'prev' ? -1 : 1; $('.mp', el).innerHTML = build(); return; }
      ui.month = m === 'today' ? curMonth() : b.dataset.v;
      layer.close();
      render();
    });
  }

  /* ---------- Search ---------- */
  function openSearch() {
    const results = (q) => {
      const s = norm(q);
      if (!s) return '<div class="empty">Поиск по названию категории, счёта и тексту заметки за все месяцы</div>';
      const dd = derived();
      const qm = parseMoney(q);
      const found = dd.sorted.filter((t) => {
        const acc = dd.accById.get(t.accountId);
        const hay = [acc && acc.name, t.note];
        if (t.type === 'transfer') { const to = dd.accById.get(t.toAccountId); hay.push(to && to.name, 'перевод'); }
        else { const c = t.categoryId && dd.catById.get(t.categoryId); hay.push(c ? c.name : UNCAT.name); }
        if (hay.some((h) => h && norm(h).indexOf(s) >= 0)) return true;
        return qm != null && qm > 0 && (t.amount === qm || t.amountEur === qm || t.toAmount === qm);
      });
      if (!found.length) return '<div class="empty">Ничего не найдено</div>';
      return '<div class="found">Найдено: ' + found.length + (found.length > 300 ? ' (показаны первые 300)' : '') + '</div>' + dayGroupsHtml(found.slice(0, 300));
    };
    const sheet = openSheet({
      title: 'Поиск', cancel: 'Закрыть',
      body: '<div class="search-box">' + svgIcon('search') + '<input class="input" type="search" data-k="q" placeholder="Категория, счёт или заметка" autocomplete="off" enterkeyhint="search" aria-label="Поиск"></div><div data-k="results"></div>'
    });
    const input = $('[data-k="q"]', sheet.body);
    const out = $('[data-k="results"]', sheet.body);
    const update = () => { out.innerHTML = results(input.value); };
    input.addEventListener('input', update);
    sheet.refresh = update;
    update();
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
  }

  /* ================= Settings ================= */
  function openSettings() {
    const s = state.settings;
    const body = '<div class="sect"><div class="flabel">Курсы валют</div><div class="list">'
      + '<label class="list-row noico"><span class="lr-main">1 EUR =</span><input class="input rate" data-k="rate-UAH" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="' + fmtRate(s.rates.UAH) + '" aria-label="Гривен за 1 евро"><span class="rate-cur">UAH</span></label>'
      + '<label class="list-row noico"><span class="lr-main">1 USD =</span><input class="input rate" data-k="rate-USD" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="' + fmtRate(s.rates.USD) + '" aria-label="Евро за 1 доллар"><span class="rate-cur">EUR</span></label>'
      + '<button type="button" class="list-row noico" data-f="rates-auto"><span class="lr-main">Обновлять автоматически<span class="lr-sub">Раз в неделю, официальный курс НБУ</span></span><span class="switch" data-k="ratesSwitch" role="switch"></span></button>'
      + '<button type="button" class="list-row noico" data-f="rates-now"><span class="lr-main"><span style="color:var(--accent)">Обновить сейчас</span><span class="lr-sub" data-k="ratesStatus"></span></span></button>'
      + '</div><p class="fhint">По курсам считаются итоги по счетам и долгам в EUR и подсказка эквивалента в новой операции. Уже записанные операции не пересчитываются. Курс можно поправить вручную — при автообновлении он заменится при следующем обновлении.</p></div>'
      + '<div class="sect"><div class="flabel">Учитывать в итогах</div><div class="list" data-k="totList"></div>'
      + '<p class="fhint">Сумма «Все счета» вверху и статистика на вкладке «Категории» считаются только по включённым счетам. Список операций и итоги групп на вкладке «Счета» это не меняет.</p></div>'
      + '<div class="sect"><div class="flabel">Резервная копия</div><div class="list">'
      + '<button type="button" class="list-row" data-f="backup"><span class="ico sm" style="--c:var(--accent)">' + svgIcon('upload') + '</span><span class="lr-main">Сохранить копию<span class="lr-sub" data-k="lastBackup"></span></span></button>'
      + '<label class="list-row"><input type="file" class="vh" data-file="restore" accept=".json,application/json"><span class="ico sm" style="--c:#8494af">' + svgIcon('download') + '</span><span class="lr-main">Восстановить из копии<span class="lr-sub">Заменит все данные на этом устройстве</span></span></label>'
      + '</div><p class="fhint">Копия — один JSON-файл со всеми данными. В меню «Поделиться» выберите «Сохранить в Файлы» → iCloud Drive.</p></div>'
      + '<div class="sect"><div class="flabel">Импорт</div><div class="list">'
      + '<label class="list-row"><input type="file" class="vh" data-file="csv" accept=".csv,text/csv"><span class="ico sm" style="--c:#50c75e">' + svgIcon('fileIn') + '</span><span class="lr-main">Импорт из 2wallet (CSV)<span class="lr-sub">Повторный импорт не создаёт дубликатов</span></span></label>'
      + '</div></div>'
      + '<div class="sect"><div class="flabel">Данные</div><div class="list">'
      + '<div class="list-row noico"><span class="lr-main">На этом устройстве<span class="lr-sub" data-k="counts"></span></span></div>'
      + '<button type="button" class="list-row danger" data-f="wipe"><span class="ico sm" style="--c:var(--red)">' + svgIcon('trash') + '</span><span class="lr-main">Удалить все данные</span></button>'
      + '</div><p class="fhint">Данные хранятся только на этом устройстве и никуда не отправляются. В интернет приложение обращается только за курсом валют.</p></div>'
      + '<p class="ver">Учёт денег · версия ' + APP_VERSION + '</p>';
    const sheet = openSheet({ title: 'Настройки', body, cancel: 'Готово' });
    const B = sheet.body;
    const q = (k) => $('[data-k="' + k + '"]', B);
    function refresh() {
      const lb = state.settings.lastBackup;
      const due = needsBackup();
      const el = q('lastBackup');
      el.textContent = lb ? 'Последняя: ' + fmtDateTime(lb) + (due ? ' — пора сделать новую' : '') : (hasData() ? 'Копия ещё не делалась' : 'Копий пока нет');
      el.classList.toggle('warn', due);
      const visAcc = state.accounts.filter((a) => a.group !== 'hidden').length;
      q('counts').textContent = 'Счетов: ' + visAcc + ', категорий: ' + state.categories.length + ', операций: ' + state.transactions.length + ', долгов: ' + state.debts.length;
      ['UAH', 'USD'].forEach((c) => { const inp = q('rate-' + c); if (document.activeElement !== inp) inp.value = fmtRate(state.settings.rates[c]); });
      const GROUP_NAMES = { accounts: 'Счета', savings: 'Сбережения', hidden: 'Скрытый' };
      const accs = state.accounts.slice().sort(accCmp);
      q('totList').innerHTML = accs.length ? accs.map((a) => '<button type="button" class="list-row" data-f="tot" data-v="' + esc(a.id) + '">'
        + '<span class="ico sm" style="--c:' + safeColor(a.color) + '">' + svgIcon(a.icon) + '</span>'
        + '<span class="lr-main"><span class="ell">' + esc(a.name) + '</span><span class="lr-sub">' + (GROUP_NAMES[a.group] || '') + '</span></span>'
        + '<span class="switch' + (inTotal(a) ? ' on' : '') + '" role="switch" aria-checked="' + inTotal(a) + '"></span></button>').join('')
        : '<div class="list-row noico"><span class="lr-main"><span class="lr-sub">Счетов пока нет</span></span></div>';
      const sw = q('ratesSwitch');
      sw.classList.toggle('on', state.settings.ratesAuto);
      sw.setAttribute('aria-checked', String(state.settings.ratesAuto));
      const ru = state.settings.ratesUpdatedAt;
      q('ratesStatus').textContent = ratesBusy ? 'Обновляю…'
        : ru ? 'Обновлено ' + fmtDateTime(ru) + (state.settings.ratesSource ? ' · ' + state.settings.ratesSource : '') : 'Курс ещё не обновлялся';
    }
    sheet.refresh = refresh;
    refresh();
    B.addEventListener('change', (e) => {
      const k = e.target.dataset.k;
      if (k !== 'rate-UAH' && k !== 'rate-USD') return;
      const cur = k.slice(5);
      const v = parseRate(e.target.value);
      if (!v) { toast('Некорректный курс'); e.target.value = fmtRate(state.settings.rates[cur]); return; }
      if (v === state.settings.rates[cur]) return;
      state.settings.rates[cur] = v;
      commit();
      toast('Курс сохранён');
    });
    B.addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      if (b.dataset.f === 'backup') doBackup();
      else if (b.dataset.f === 'wipe') wipeAll();
      else if (b.dataset.f === 'rates-now') updateRates(true);
      else if (b.dataset.f === 'tot') {
        const a = derived().accById.get(b.dataset.v);
        if (a) { a.inTotal = !inTotal(a); commit(); }
      }
      else if (b.dataset.f === 'rates-auto') {
        state.settings.ratesAuto = !state.settings.ratesAuto;
        commit();
        maybeAutoUpdateRates();
      }
    });
  }

  /* ================= Exchange rates: refreshed weekly from public sources ================= */
  // National Bank of Ukraine for the official UAH rate, with the open currency-api (jsDelivr) as a fallback
  const RATE_SOURCES = [
    {
      name: 'НБУ', url: 'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json',
      parse: (d) => {
        const m = {};
        if (Array.isArray(d)) d.forEach((x) => { if (x && x.cc) m[x.cc] = +x.rate; });
        return m.EUR && m.USD ? { UAH: m.EUR, USD: m.USD / m.EUR } : null;
      }
    },
    {
      name: 'currency-api', url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json',
      parse: (d) => (d && d.eur && +d.eur.uah && +d.eur.usd ? { UAH: +d.eur.uah, USD: 1 / +d.eur.usd } : null)
    }
  ];
  let ratesBusy = false;
  async function fetchRates() {
    for (const src of RATE_SOURCES) {
      let timer = 0;
      try {
        const ctrl = window.AbortController ? new AbortController() : null;
        if (ctrl) timer = setTimeout(() => ctrl.abort(), 10000);
        const res = await fetch(src.url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctrl ? ctrl.signal : undefined });
        if (!res.ok) continue;
        const r = src.parse(await res.json());
        if (r && r.UAH > 1 && r.UAH < 1000 && r.USD > 0.1 && r.USD < 10) {
          return { UAH: Math.round(r.UAH * 100) / 100, USD: Math.round(r.USD * 10000) / 10000, source: src.name };
        }
      } catch (e) { /* try the next source */ } finally { clearTimeout(timer); }
    }
    return null;
  }
  async function updateRates(manual) {
    if (ratesBusy) return;
    ratesBusy = true;
    render();
    let r = null;
    try { r = await fetchRates(); } finally { ratesBusy = false; }
    if (!r) {
      render();
      if (manual) toast('Не удалось получить курс. Проверьте интернет.');
      return;
    }
    const s = state.settings;
    s.rates.UAH = r.UAH;
    s.rates.USD = r.USD;
    s.ratesUpdatedAt = Date.now();
    s.ratesSource = r.source;
    commit();
    toast('Курс обновлён: 1 EUR = ' + fmtRate(r.UAH) + ' UAH, 1 USD = ' + fmtRate(r.USD) + ' EUR');
  }
  function maybeAutoUpdateRates() {
    const s = state.settings;
    if (!s.ratesAuto || navigator.onLine === false) return;
    if (s.ratesUpdatedAt && Date.now() - s.ratesUpdatedAt < 7 * DAY) return;
    updateRates(false);
  }

  /* ================= Backup ================= */
  function backupJson() {
    return JSON.stringify({ app: APP_ID, format: BACKUP_FORMAT, version: APP_VERSION, exportedAt: new Date().toISOString(), data: state });
  }
  function markBackup() {
    state.settings.lastBackup = Date.now();
    commit();
    toast('Копия сохранена');
  }
  function downloadText(text, name) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  async function doBackup() {
    // Must run directly in the click handler: share() requires a user gesture
    const json = backupJson();
    const name = 'uchet-deneg-' + todayISO() + '.json';
    let file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) { file = null; }
    if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Учёт денег — копия ' + fmtDate(todayISO()) });
        markBackup();
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') { toast('Копия не сохранена'); return; }
      }
    }
    downloadText(json, name);
    markBackup();
  }
  function validateBackup(o) {
    if (!o || typeof o !== 'object') return 'Неверный формат файла.';
    if (o.app !== APP_ID) return 'Это не копия приложения «Учёт денег».';
    if (typeof o.format !== 'number' || o.format > BACKUP_FORMAT) return 'Копия сделана в более новой версии приложения.';
    const d = o.data;
    if (!d || typeof d !== 'object') return 'В файле нет данных.';
    for (const k of ['accounts', 'categories', 'transactions', 'debts']) if (!Array.isArray(d[k])) return 'В копии нет раздела «' + k + '».';
    const accIds = new Set();
    for (const a of d.accounts) {
      if (!a || typeof a.id !== 'string' || typeof a.name !== 'string' || CURRENCIES.indexOf(a.currency) < 0 || !isInt(a.initial || 0)) return 'Повреждён список счетов.';
      accIds.add(a.id);
    }
    for (const c of d.categories) if (!c || typeof c.id !== 'string' || typeof c.name !== 'string' || (c.type !== 'expense' && c.type !== 'income')) return 'Повреждён список категорий.';
    for (const t of d.transactions) {
      if (!t || typeof t.id !== 'string' || ['expense', 'income', 'transfer'].indexOf(t.type) < 0 || !isValidISO(t.date) || !isInt(t.amount) || !accIds.has(t.accountId)) return 'Повреждён список операций.';
      if (t.type === 'transfer' ? (!accIds.has(t.toAccountId) || !isInt(t.toAmount)) : !isInt(t.amountEur)) return 'Повреждён список операций.';
    }
    for (const x of d.debts) if (!x || typeof x.id !== 'string' || !isInt(x.amount) || CURRENCIES.indexOf(x.currency) < 0) return 'Повреждён список долгов.';
    return null;
  }
  async function restoreFromFile(file) {
    let obj;
    try { obj = JSON.parse(await file.text()); } catch (e) { await alertDlg('Не удалось прочитать файл', 'Выберите JSON-файл копии, сохранённый этим приложением.'); return; }
    const err = validateBackup(obj);
    if (err) { await alertDlg('Файл не подходит', err); return; }
    const d = obj.data;
    const when = Date.parse(obj.exportedAt);
    const ok = await confirmDlg('Заменить данные?',
      'В копии' + (isFinite(when) ? ' от ' + fmtDateTime(when) : '') + ': ' + opsWord(d.transactions.length) + ', счетов — ' + d.accounts.filter((a) => a.group !== 'hidden').length
      + ', долгов — ' + d.debts.length + '.\n\nВсе текущие данные на этом устройстве (' + opsWord(state.transactions.length) + ') будут заменены.', 'Заменить');
    if (!ok) return;
    state = normalizeState(d);
    if (isFinite(when)) state.settings.lastBackup = Math.max(state.settings.lastBackup || 0, when);
    commit();
    toast('Данные восстановлены');
    maybeAutoUpdateRates();
  }
  async function wipeAll() {
    if (!(await confirmDlg('Удалить все данные?', 'Будут удалены счета, категории, операции, долги и настройки на этом устройстве.', 'Удалить'))) return;
    if (!(await confirmDlg('Точно удалить всё?', 'Отменить это нельзя. Вернуть данные можно будет только из резервной копии.', 'Удалить всё'))) return;
    state = emptyState();
    commit();
    toast('Все данные удалены');
  }

  /* ================= 2wallet CSV import ================= */
  function parseCsv(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    const firstLine = text.slice(0, text.indexOf('\n') >= 0 ? text.indexOf('\n') : text.length);
    const delim = firstLine.indexOf(',') < 0 && firstLine.indexOf(';') >= 0 ? ';' : ',';
    const rows = [];
    let row = [], field = '', quoted = false, i = 0;
    while (i < text.length) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
          quoted = false; i++; continue;
        }
        field += c; i++; continue;
      }
      if (c === '"') { quoted = true; i++; continue; }
      if (c === delim) { row.push(field); field = ''; i++; continue; }
      if (c === '\r') { i++; continue; }
      if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
      field += c; i++;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }
  function findAccount(name) {
    const n = norm(name);
    return state.accounts.find((a) => a.importName && norm(a.importName) === n) || state.accounts.find((a) => norm(a.name) === n) || null;
  }
  // Accounts created by import start with an initial balance of 0, which can be corrected in the account form
  function createAccount(name, currency, res) {
    const used = new Set(state.accounts.map((x) => x.icon));
    const a = {
      id: uid(), name, currency,
      group: SAVINGS_HINT.test(name) ? 'savings' : 'accounts',
      initial: 0,
      color: nextColor(state.accounts),
      icon: pickIcon(ACC_HINTS, name, used, ACC_POOL, CUR_ICON[currency]),
      order: nextOrder(state.accounts),
      importName: name
    };
    state.accounts.push(a);
    res.accounts++;
    res.newAccounts.push(a.id);
    return a;
  }
  function findCategory(name, type) {
    const n = norm(name);
    const list = state.categories.filter((c) => c.type === type);
    return list.find((c) => c.importName && norm(c.importName) === n) || list.find((c) => norm(c.name) === n) || null;
  }
  function createCategory(name, type, res) {
    const same = state.categories.filter((x) => x.type === type);
    const c = {
      id: uid(), name, type,
      color: nextColor(same),
      icon: pickIcon(CAT_HINTS, name, new Set(same.map((x) => x.icon)), CAT_POOL),
      order: nextOrder(state.categories),
      importName: name
    };
    state.categories.push(c);
    res.categories++;
    return c;
  }
  function importRow(v, key, created, res) {
    if (!isValidISO(v.date)) return 'неверная дата «' + v.date + '»';
    const type = { EXPENSE: 'expense', INCOME: 'income', TRANSFER: 'transfer' }[v.type];
    if (!type) return 'неизвестный тип «' + v.type + '»';
    if (!v.from) return 'не указан счёт';
    if (CURRENCIES.indexOf(v.cur) < 0) return 'валюта «' + v.cur + '» не поддерживается';
    const amount = parseMoney(v.amount);
    if (amount == null || amount <= 0) return 'неверная сумма «' + v.amount + '»';
    const accEx = findAccount(v.from);
    if (accEx && accEx.currency !== v.cur) return 'у счёта «' + v.from + '» другая валюта (' + accEx.currency + ')';
    const t = { id: uid(), type, date: v.date, accountId: null, amount, note: v.notes, created, importKey: key };
    if (type === 'transfer') {
      if (!v.to) return 'не указан счёт зачисления';
      const curTo = v.curTo || v.cur;
      if (CURRENCIES.indexOf(curTo) < 0) return 'валюта «' + curTo + '» не поддерживается';
      const toAmount = v.amountTo ? parseMoney(v.amountTo) : convert(amount, v.cur, curTo);
      if (toAmount == null || toAmount <= 0) return 'неверная сумма зачисления «' + v.amountTo + '»';
      if (norm(v.to) === norm(v.from)) return 'перевод на тот же счёт';
      const destEx = findAccount(v.to);
      if (destEx && destEx.currency !== curTo) return 'у счёта «' + v.to + '» другая валюта (' + destEx.currency + ')';
      const acc = accEx || createAccount(v.from, v.cur, res);
      const dest = destEx || createAccount(v.to, curTo, res);
      t.accountId = acc.id;
      t.toAccountId = dest.id;
      t.toAmount = toAmount;
    } else {
      let eur;
      if (v.amountTo) {
        const x = parseMoney(v.amountTo);
        const c = v.curTo || 'EUR';
        if (x == null || x < 0 || CURRENCIES.indexOf(c) < 0) return 'неверный эквивалент «' + v.amountTo + ' ' + v.curTo + '»';
        eur = toEur(x, c);
      } else eur = toEur(amount, v.cur);
      const acc = accEx || createAccount(v.from, v.cur, res);
      const cat = v.to ? (findCategory(v.to, type) || createCategory(v.to, type, res)) : null;
      t.accountId = acc.id;
      t.categoryId = cat ? cat.id : null;
      t.amountEur = eur;
    }
    state.transactions.push(t);
    return null;
  }
  function importCsv(text) {
    const rows = parseCsv(text);
    if (!rows.length) throw new Error('Файл пустой.');
    const head = rows[0].map((h) => h.trim().toUpperCase());
    const names = { date: 'DATE', type: 'TYPE', from: 'FROM ACCOUNT', to: 'TO ACCOUNT/TO CATEGORY', amount: 'AMOUNT', cur: 'CURRENCY', amountTo: 'AMOUNT TO', curTo: 'CURRENCY TO', notes: 'NOTES' };
    const idx = {};
    Object.keys(names).forEach((k) => { idx[k] = head.indexOf(names[k]); });
    if (['date', 'type', 'from', 'to', 'amount', 'cur'].some((k) => idx[k] < 0)) {
      throw new Error('Это не похоже на экспорт 2wallet. В первой строке должны быть колонки DATE, TYPE, FROM ACCOUNT, TO ACCOUNT/TO CATEGORY, AMOUNT, CURRENCY, AMOUNT TO, CURRENCY TO, NOTES.');
    }
    // A row is keyed by all of its fields: with N identical rows in the file and M already in the app, add N − M
    const have = new Map();
    state.transactions.forEach((t) => { if (t.importKey) have.set(t.importKey, (have.get(t.importKey) || 0) + 1); });
    const seen = new Map();
    const res = { rows: 0, added: 0, dup: 0, errors: [], accounts: 0, categories: 0, newAccounts: [] };
    const base = Date.now();
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r.some((x) => x.trim() !== '')) continue;
      res.rows++;
      const g = (k) => (idx[k] >= 0 && r[idx[k]] != null ? String(r[idx[k]]).trim() : '');
      const v = {
        date: g('date'), type: g('type').toUpperCase(), from: g('from').replace(/\s+/g, ' '), to: g('to').replace(/\s+/g, ' '),
        amount: g('amount'), cur: g('cur').toUpperCase(), amountTo: g('amountTo'), curTo: g('curTo').toUpperCase(), notes: g('notes')
      };
      const key = [v.date, v.type, v.from, v.to, v.amount, v.cur, v.amountTo, v.curTo, v.notes].join('␟');
      const n = (seen.get(key) || 0) + 1;
      seen.set(key, n);
      if (n <= (have.get(key) || 0)) { res.dup++; continue; }
      const err = importRow(v, key, base - i, res);
      if (err) res.errors.push('Строка ' + (i + 1) + ': ' + err);
      else res.added++;
    }
    return res;
  }
  async function importCsvFile(file) {
    let text;
    try { text = await file.text(); } catch (e) { await alertDlg('Не удалось прочитать файл', 'Попробуйте выбрать файл ещё раз.'); return; }
    const snapshot = JSON.stringify(state);
    let res;
    try { res = importCsv(text); } catch (e) {
      state = normalizeState(JSON.parse(snapshot));
      D = null;
      await alertDlg('Импорт не выполнен', e && e.message ? e.message : String(e));
      return;
    }
    commit();
    const lines = ['Добавлено операций: ' + res.added, 'Пропущено (уже были в приложении): ' + res.dup];
    if (res.errors.length) lines.push('Пропущено из-за ошибок: ' + res.errors.length);
    if (res.accounts || res.categories) lines.push('', 'Создано счетов: ' + res.accounts + ', категорий: ' + res.categories);
    if (res.errors.length) lines.push('', res.errors.slice(0, 5).join('\n') + (res.errors.length > 5 ? '\n…и ещё ' + (res.errors.length - 5) : ''));
    await alertDlg('Импорт завершён', lines.join('\n'));
    if (res.newAccounts.length) openBalanceCheck(res.newAccounts);
  }

  // Balance check: the export has no opening balances, so ask for the current balance of each new account
  function openBalanceCheck(ids) {
    const dd = derived();
    const accs = ids.map((id) => dd.accById.get(id)).filter(Boolean);
    if (!accs.length) return;
    const body = '<p class="fhint lead">В файле только операции, без начальных остатков, поэтому сейчас счета посчитаны с нуля. '
      + 'Впишите, сколько на каждом счёте на самом деле (например, как в 2wallet) — начальные остатки пересчитаются сами. Пустое поле — оставить как есть.</p>'
      + '<div class="list bc">' + accs.map((a) => {
        const b = dd.bal.get(a.id) || 0;
        return '<label class="list-row"><span class="ico sm" style="--c:' + safeColor(a.color) + '">' + svgIcon(a.icon) + '</span>'
          + '<span class="lr-main"><span class="ell">' + esc(a.name) + '</span><span class="lr-sub">посчитано ' + esc(moneyText(b, a.currency)) + '</span></span>'
          + '<input class="input rate" data-acc="' + esc(a.id) + '" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" aria-label="Остаток сейчас">'
          + '<span class="rate-cur">' + esc(a.currency) + '</span></label>';
      }).join('') + '</div>'
      + '<p class="fhint">Счёт, который на самом деле долг или залог, можно скрыть: нажмите на счёт → «Изменить» → группа «Скрытый».</p>';
    const sheet = openSheet({ title: 'Остатки счетов', body, cancel: 'Пропустить', ok: 'Сохранить', closeOnScrim: false, onOk: onSave });
    function onSave() {
      let bad = null;
      const changes = [];
      $$('[data-acc]', sheet.body).forEach((inp) => {
        const raw = inp.value.trim();
        inp.classList.remove('err');
        if (!raw) return;
        const v = parseMoney(raw, true);
        if (v == null) { inp.classList.add('err'); bad = bad || inp; return; }
        changes.push([inp.dataset.acc, v]);
      });
      if (bad) { toast('Проверьте выделенные суммы'); bad.focus(); return; }
      const d2 = derived();
      changes.forEach(([id, v]) => { const a = d2.accById.get(id); if (a) a.initial = (a.initial || 0) + v - (d2.bal.get(id) || 0); });
      commit();
      sheet.close();
      toast(changes.length ? 'Остатки сохранены' : 'Без изменений');
    }
  }

  /* ================= Events ================= */
  function setTab(t) {
    if (ui.tab === t) { const v = $('#view-' + t); if (v) v.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    ui.tab = t;
    ui.catEdit = false;
    ui.ringSel = null;
    saveUi();
    render();
  }
  const ACTIONS = {
    tab: (el) => setTab(el.dataset.v),
    'acc-seg': (el) => { ui.accSeg = el.dataset.v; saveUi(); render(); },
    add: () => (ui.accSeg === 'debts' ? openDebtForm() : openAccountForm()),
    transfer: () => openTransfer(),
    'new-account': () => openAccountForm(),
    search: () => openSearch(),
    menu: () => openSettings(),
    backup: () => doBackup(),
    'month-prev': () => { ui.month = addMonths(ui.month, -1); ui.ringSel = null; render(); },
    'month-next': () => { ui.month = addMonths(ui.month, 1); ui.ringSel = null; render(); },
    'month-pick': () => openMonthPicker(),
    acc: (el) => openAccountActions(el.dataset.id),
    debt: (el) => openDebtDetails(el.dataset.id),
    'toggle-closed': () => { ui.closedOpen = !ui.closedOpen; render(); },
    'toggle-hidden': () => { ui.hiddenOpen = !ui.hiddenOpen; render(); },
    cat: (el) => {
      const c = el.dataset.id ? derived().catById.get(el.dataset.id) : null;
      openTxForm({ type: c ? c.type : ui.catMode, categoryId: c ? c.id : null });
    },
    'cat-add': () => openCategoryForm({ type: ui.catMode }),
    'cat-edit': () => { ui.catEdit = !ui.catEdit; render(); },
    'cat-open': (el) => { const c = derived().catById.get(el.dataset.id); if (c) openCategoryForm({ cat: c }); },
    'cat-mode': () => {
      if (ui.ringSel) { ui.ringSel = null; render(); return; }
      ui.catMode = ui.catMode === 'expense' ? 'income' : 'expense';
      render();
    },
    'ring-tap': (el, e) => {
      // Find the tapped segment by its angle, clockwise from 12 o'clock
      if (ui.catEdit || !lastRing.total) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < r.width * 0.3) return;
      let a = Math.atan2(dx, -dy) / (2 * Math.PI);
      if (a < 0) a += 1;
      let acc = 0;
      const hit = lastRing.segs.find((s) => { acc += s.v / lastRing.total; return a <= acc; }) || lastRing.segs[lastRing.segs.length - 1];
      ui.ringSel = ui.ringSel === hit.id ? null : hit.id;
      render();
    },
    tx: (el) => { const t = state.transactions.find((x) => x.id === el.dataset.id); if (t) openTxForm({ tx: t }); },
    'new-tx': () => openTxForm({})
  };

  // Long press on a category opens edit / delete
  let lp = null;
  let swallowClick = false;
  function cancelLp() { if (lp) { clearTimeout(lp.timer); lp.el.classList.remove('pressing'); lp = null; } }
  function fireLongPress(el) {
    swallowClick = true;
    const c = el.dataset.longpress === 'cat' && el.dataset.id ? derived().catById.get(el.dataset.id) : null;
    if (c) openCategoryForm({ cat: c });
  }
  document.addEventListener('pointerdown', (e) => {
    swallowClick = false;
    cancelLp();
    const el = e.target.closest('[data-longpress]');
    if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
    lp = { el, x: e.clientX, y: e.clientY, timer: 0 };
    lp.timer = setTimeout(() => { if (!lp) return; const t = lp.el; cancelLp(); fireLongPress(t); }, 500);
    el.classList.add('pressing');
  }, true);
  document.addEventListener('pointermove', (e) => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) cancelLp(); }, true);
  document.addEventListener('pointerup', cancelLp, true);
  document.addEventListener('pointercancel', cancelLp, true);
  document.addEventListener('contextmenu', (e) => {
    const el = e.target.closest('[data-longpress]');
    if (!el) return;
    e.preventDefault();
    if (swallowClick) return;
    cancelLp();
    fireLongPress(el);
  });
  document.addEventListener('click', (e) => {
    if (swallowClick) { swallowClick = false; e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = ACTIONS[el.dataset.action];
    if (fn) fn(el, e);
  });
  // Reorder categories in edit mode: press, hold and drag
  let drag = null;
  function dragCleanup() {
    if (!drag) return;
    clearTimeout(drag.timer);
    cancelAnimationFrame(drag.raf);
    if (drag.ghost) drag.ghost.remove();
    drag.el.classList.remove('drag-src');
    drag = null;
  }
  function dragAutoScroll() {
    if (!drag || !drag.active) return;
    const view = $('#view-categories');
    const r = view.getBoundingClientRect();
    const edge = 70;
    if (drag.y < r.top + edge) view.scrollTop -= Math.ceil((r.top + edge - drag.y) / 6);
    else if (drag.y > r.bottom - edge) view.scrollTop += Math.ceil((drag.y - (r.bottom - edge)) / 6);
    drag.raf = requestAnimationFrame(dragAutoScroll);
  }
  function dragStart() {
    if (!drag) return;
    const r = drag.el.getBoundingClientRect();
    const g = drag.el.cloneNode(true);
    g.className = 'cat drag-ghost';
    g.removeAttribute('data-action');
    g.removeAttribute('data-reorder');
    g.style.width = r.width + 'px';
    g.style.left = drag.x + 'px';
    g.style.top = drag.y + 'px';
    document.body.appendChild(g);
    drag.ghost = g;
    drag.active = true;
    drag.before = $$('.cat[data-reorder]', drag.el.parentNode).map((x) => x.dataset.id).join(',');
    drag.el.classList.add('drag-src');
    swallowClick = true;
    dragAutoScroll();
  }
  function dragFinish() {
    if (!drag) return;
    const active = drag.active;
    const parent = drag.el.parentNode;
    const before = drag.before;
    dragCleanup();
    if (!active || !parent) return;
    setTimeout(() => { swallowClick = false; }, 400);
    const ids = $$('.cat[data-reorder]', parent).map((x) => x.dataset.id);
    if (ids.join(',') === before) return;
    const byId = derived().catById;
    ids.forEach((id, i) => { const c = byId.get(id); if (c) c.order = i; });
    commit();
  }
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.cat[data-reorder]');
    if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
    dragCleanup();
    drag = { el, x: e.clientX, y: e.clientY, pointerId: e.pointerId, active: false, ghost: null, raf: 0, timer: 0, before: '' };
    drag.timer = setTimeout(dragStart, 220);
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) dragCleanup();
      return;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.ghost.style.left = drag.x + 'px';
    drag.ghost.style.top = drag.y + 'px';
    const over = document.elementFromPoint(drag.x, drag.y);
    const target = over && over.closest('.cat[data-reorder]');
    if (target && target !== drag.el && target.parentNode === drag.el.parentNode) {
      const cells = $$('.cat[data-reorder]', drag.el.parentNode);
      if (cells.indexOf(drag.el) < cells.indexOf(target)) target.after(drag.el); else target.before(drag.el);
    }
  });
  document.addEventListener('pointerup', dragFinish);
  document.addEventListener('pointercancel', dragFinish);
  document.addEventListener('touchmove', (e) => { if (drag && drag.active) e.preventDefault(); }, { passive: false });

  document.addEventListener('change', (e) => {
    const k = e.target && e.target.dataset ? e.target.dataset.file : null;
    if (!k) return;
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (k === 'csv') importCsvFile(file);
    else if (k === 'restore') restoreFromFile(file);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && layerStack.length) { layerStack[layerStack.length - 1].close(); return; }
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'file') { e.preventDefault(); e.target.blur(); }
  });

  // iPhone keyboard: pad the bottom so the lower fields of a sheet can scroll above it
  if (window.visualViewport) {
    const vv = window.visualViewport;
    const upd = () => {
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty('--kb', kb + 'px');
    };
    vv.addEventListener('resize', upd);
    vv.addEventListener('scroll', upd);
    upd();
  }
  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT' || !el.closest('.sheet-body')) return;
    setTimeout(() => {
      if (document.activeElement !== el) return;
      const vv = window.visualViewport;
      const bottom = vv ? vv.height + vv.offsetTop : window.innerHeight;
      const r = el.getBoundingClientRect();
      if (r.bottom > bottom - 16) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 350);
  });

  /* ================= Startup ================= */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol !== 'https:' && !local) return;
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline mode is unavailable */ });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) toast('Приложение обновлено. Закройте и откройте его снова.');
    });
  }
  async function init() {
    $$('i[data-icon]').forEach((el) => { el.outerHTML = svgIcon(el.dataset.icon); });
    loadUi();
    await loadState();
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) { /* not supported */ }
    render();
    registerSW();
    maybeAutoUpdateRates();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { D = null; render(); maybeAutoUpdateRates(); }
    });
    window.addEventListener('online', maybeAutoUpdateRates);
  }
  init();
})();
