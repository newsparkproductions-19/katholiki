import { getSettings } from './store';

export const LANGUAGES: { code: string; name: string; english: string }[] = [
  { code: 'en', name: 'English', english: 'English' },
  { code: 'sw', name: 'Kiswahili', english: 'Swahili' },
  { code: 'es', name: 'Español', english: 'Spanish' },
  { code: 'fr', name: 'Français', english: 'French' },
  { code: 'it', name: 'Italiano', english: 'Italian' },
  { code: 'pt', name: 'Português', english: 'Portuguese' },
];

type Dict = Record<string, string>;

const en: Dict = {
  today: 'Today', readings: 'Daily readings', bible: 'Bible', pray: 'Pray', plans: 'Plans', books: 'Books',
  meditate: 'Meditate', more: 'More', settings: 'Settings',
  welcome: 'Welcome to KATHOLIKI', tagline: 'Prayer · Scripture · Peace',
  welcomeIntro: 'A small, private companion for prayer and Scripture. Everything works offline, with no ads and no account.',
  chooseLanguage: 'Choose your language', chooseTheme: 'Choose a theme', accent: 'Accent colour',
  yourName: 'Your name for the welcome (optional)', next: 'Next', back: 'Back', start: 'Start', skip: 'Skip',
  yourTabs: 'Your tabs', yourTabsIntro: 'You start with four tabs. Plans, Books, Meditate, Settings and more are under ⋮ in the top bar. Hold any tab, or open Settings → Tabs, to show more.',
  light: 'Light', sepia: 'Sepia', dark: 'Dark', black: 'Black (AMOLED)', grey: 'Grey (e-ink)',
  peace: 'Peace be with you', customise: 'Customise this page', verseOfDay: 'Verse of the day',
  prayerToday: 'A prayer for today', massReadings: 'Daily Mass readings', season: 'Liturgical season',
  rosary: 'Holy Rosary', angelus: 'The Angelus', readingPlan: 'Reading plan', spiritual: 'Spiritual reading for today',
  fasting: 'Fast and abstinence', open: 'Open', search: 'Search', searchPrayers: 'Search prayers',
  allCategories: 'All categories', favourites: '★ Favourites', myPrayers: 'My prayers', addPrayer: 'Add a prayer',
  copy: 'Copy text', share: 'Share', copied: 'Copied', save: 'Save', cancel: 'Cancel', delete: 'Delete', done: 'Done',
  appearance: 'Appearance', theme: 'Theme', language: 'Language', tabs: 'Tabs', todayTab: 'Today tab',
  readingOptions: 'Reading options and eye comfort', biblesLanguages: 'Bibles and languages', reminders: 'Reminders',
  privacy: 'Privacy and disguise', help: 'Help', about: 'About', storage: 'Storage', personalise: 'Personalise',
  fromAndBible: 'Study settings (from AndBible)', previous: '‹ Previous', nextCh: 'Next ›', markRead: 'Mark as read',
  chapter: 'Chapter', commentary: 'Commentary', none: 'None', close: 'Close', library: 'My library', notes: 'Notes',
  bookmarks: 'Bookmarks', go: 'Go', textSize: 'Text size', font: 'Font', changeBible: 'Change Bible',
  readOnUsccb: 'Read on USCCB ›', reflection: "Today's Gospel reflection", goToDate: 'Go to date…',
  takeTour: 'Take the tour', resetTabs: 'Reset tabs', show: 'Show', hide: 'Hide', firstTab: 'First tab',
};

const sw: Dict = {
  today: 'Leo', readings: 'Masomo ya kila siku', bible: 'Biblia', pray: 'Sali', plans: 'Mipango', books: 'Vitabu',
  meditate: 'Tafakari', more: 'Zaidi', settings: 'Mipangilio',
  welcome: 'Karibu KATHOLIKI', tagline: 'Sala · Maandiko · Amani',
  welcomeIntro: 'Mwenzi mdogo na wa faragha kwa sala na Maandiko. Kila kitu kinafanya kazi bila mtandao, bila matangazo na bila akaunti.',
  chooseLanguage: 'Chagua lugha yako', chooseTheme: 'Chagua mandhari', accent: 'Rangi kuu',
  yourName: 'Jina lako kwa salamu (si lazima)', next: 'Endelea', back: 'Rudi', start: 'Anza', skip: 'Ruka',
  yourTabs: 'Vichupo vyako', yourTabsIntro: 'Unaanza na vichupo vinne. Mipango, Vitabu, Tafakari, Mipangilio na zaidi viko chini ya ⋮ juu. Shikilia kichupo, au fungua Mipangilio → Vichupo, kuonyesha zaidi.',
  light: 'Mwanga', sepia: 'Sepia', dark: 'Giza', black: 'Nyeusi (AMOLED)', grey: 'Kijivu (e-ink)',
  peace: 'Amani iwe nawe', customise: 'Badilisha ukurasa huu', verseOfDay: 'Aya ya siku',
  prayerToday: 'Sala ya leo', massReadings: 'Masomo ya Misa ya leo', season: 'Kipindi cha liturujia',
  rosary: 'Rozari Takatifu', angelus: 'Malaika wa Bwana', readingPlan: 'Mpango wa kusoma', spiritual: 'Somo la kiroho la leo',
  fasting: 'Mfungo na kujinyima', open: 'Fungua', search: 'Tafuta', searchPrayers: 'Tafuta sala',
  allCategories: 'Makundi yote', favourites: '★ Pendwa', myPrayers: 'Sala zangu', addPrayer: 'Ongeza sala',
  copy: 'Nakili', share: 'Shiriki', copied: 'Imenakiliwa', save: 'Hifadhi', cancel: 'Ghairi', delete: 'Futa', done: 'Tayari',
  appearance: 'Mwonekano', theme: 'Mandhari', language: 'Lugha', tabs: 'Vichupo', todayTab: 'Kichupo cha Leo',
  readingOptions: 'Chaguo za kusoma na faraja ya macho', biblesLanguages: 'Biblia na lugha', reminders: 'Vikumbusho',
  privacy: 'Faragha na kujificha', help: 'Msaada', about: 'Kuhusu', storage: 'Hifadhi', personalise: 'Binafsisha',
  fromAndBible: 'Mipangilio ya kujifunza (kutoka AndBible)', previous: '‹ Iliyopita', nextCh: 'Ijayo ›', markRead: 'Weka alama imesomwa',
  chapter: 'Sura', commentary: 'Maelezo', none: 'Hakuna', close: 'Funga', library: 'Maktaba yangu', notes: 'Maelezo binafsi',
  bookmarks: 'Alamisho', go: 'Nenda', textSize: 'Ukubwa wa maandishi', font: 'Fonti', changeBible: 'Badilisha Biblia',
  readOnUsccb: 'Soma kwenye USCCB ›', reflection: 'Tafakari ya Injili ya leo', goToDate: 'Nenda tarehe…',
  takeTour: 'Tembelea mwongozo', resetTabs: 'Rejesha vichupo', show: 'Onyesha', hide: 'Ficha', firstTab: 'Kichupo cha kwanza',
};

const es: Dict = {
  today: 'Hoy', readings: 'Lecturas del día', bible: 'Biblia', pray: 'Orar', plans: 'Planes', books: 'Libros',
  meditate: 'Meditar', more: 'Más', settings: 'Ajustes',
  welcome: 'Bienvenido a KATHOLIKI', tagline: 'Oración · Escritura · Paz',
  welcomeIntro: 'Un compañero pequeño y privado para la oración y la Escritura. Todo funciona sin conexión, sin anuncios y sin cuenta.',
  chooseLanguage: 'Elige tu idioma', chooseTheme: 'Elige un tema', accent: 'Color de acento',
  yourName: 'Tu nombre para el saludo (opcional)', next: 'Siguiente', back: 'Atrás', start: 'Empezar', skip: 'Omitir',
  yourTabs: 'Tus pestañas', yourTabsIntro: 'Empiezas con cuatro pestañas. Planes, Libros, Meditar, Ajustes y más están en ⋮ arriba. Mantén pulsada una pestaña, o abre Ajustes → Pestañas, para mostrar más.',
  light: 'Claro', sepia: 'Sepia', dark: 'Oscuro', black: 'Negro (AMOLED)', grey: 'Gris (e-ink)',
  peace: 'La paz esté contigo', customise: 'Personalizar esta página', verseOfDay: 'Versículo del día',
  prayerToday: 'Una oración para hoy', massReadings: 'Lecturas de la Misa', season: 'Tiempo litúrgico',
  rosary: 'Santo Rosario', angelus: 'El Ángelus', readingPlan: 'Plan de lectura', spiritual: 'Lectura espiritual de hoy',
  fasting: 'Ayuno y abstinencia', open: 'Abrir', search: 'Buscar', searchPrayers: 'Buscar oraciones',
  allCategories: 'Todas las categorías', favourites: '★ Favoritas', myPrayers: 'Mis oraciones', addPrayer: 'Añadir una oración',
  copy: 'Copiar texto', share: 'Compartir', copied: 'Copiado', save: 'Guardar', cancel: 'Cancelar', delete: 'Borrar', done: 'Hecho',
  appearance: 'Apariencia', theme: 'Tema', language: 'Idioma', tabs: 'Pestañas', todayTab: 'Pestaña Hoy',
  readingOptions: 'Lectura y descanso visual', biblesLanguages: 'Biblias e idiomas', reminders: 'Recordatorios',
  privacy: 'Privacidad y disfraz', help: 'Ayuda', about: 'Acerca de', storage: 'Almacenamiento', personalise: 'Personalizar',
  fromAndBible: 'Ajustes de estudio (de AndBible)', previous: '‹ Anterior', nextCh: 'Siguiente ›', markRead: 'Marcar como leído',
  chapter: 'Capítulo', commentary: 'Comentario', none: 'Ninguno', close: 'Cerrar', library: 'Mi biblioteca', notes: 'Notas',
  bookmarks: 'Marcadores', go: 'Ir', textSize: 'Tamaño del texto', font: 'Fuente', changeBible: 'Cambiar Biblia',
  readOnUsccb: 'Leer en USCCB ›', reflection: 'Reflexión del Evangelio de hoy', goToDate: 'Ir a fecha…',
  takeTour: 'Hacer el recorrido', resetTabs: 'Restablecer pestañas', show: 'Mostrar', hide: 'Ocultar', firstTab: 'Primera pestaña',
};

const fr: Dict = {
  today: "Aujourd'hui", readings: 'Lectures du jour', bible: 'Bible', pray: 'Prier', plans: 'Plans', books: 'Livres',
  meditate: 'Méditer', more: 'Plus', settings: 'Réglages',
  welcome: 'Bienvenue dans KATHOLIKI', tagline: 'Prière · Écriture · Paix',
  welcomeIntro: "Un petit compagnon discret pour la prière et l'Écriture. Tout fonctionne hors ligne, sans publicité et sans compte.",
  chooseLanguage: 'Choisissez votre langue', chooseTheme: 'Choisissez un thème', accent: "Couleur d'accent",
  yourName: "Votre prénom pour l'accueil (facultatif)", next: 'Suivant', back: 'Retour', start: 'Commencer', skip: 'Passer',
  yourTabs: 'Vos onglets', yourTabsIntro: 'Vous commencez avec quatre onglets. Plans, Livres, Méditer, Réglages et plus sont sous ⋮ en haut. Maintenez un onglet, ou ouvrez Réglages → Onglets, pour en afficher davantage.',
  light: 'Clair', sepia: 'Sépia', dark: 'Sombre', black: 'Noir (AMOLED)', grey: 'Gris (e-ink)',
  peace: 'La paix soit avec vous', customise: 'Personnaliser cette page', verseOfDay: 'Verset du jour',
  prayerToday: "Une prière pour aujourd'hui", massReadings: 'Lectures de la messe', season: 'Temps liturgique',
  rosary: 'Saint Rosaire', angelus: "L'Angélus", readingPlan: 'Plan de lecture', spiritual: 'Lecture spirituelle du jour',
  fasting: 'Jeûne et abstinence', open: 'Ouvrir', search: 'Rechercher', searchPrayers: 'Rechercher une prière',
  allCategories: 'Toutes les catégories', favourites: '★ Favoris', myPrayers: 'Mes prières', addPrayer: 'Ajouter une prière',
  copy: 'Copier le texte', share: 'Partager', copied: 'Copié', save: 'Enregistrer', cancel: 'Annuler', delete: 'Supprimer', done: 'Terminé',
  appearance: 'Apparence', theme: 'Thème', language: 'Langue', tabs: 'Onglets', todayTab: "Onglet Aujourd'hui",
  readingOptions: 'Lecture et confort des yeux', biblesLanguages: 'Bibles et langues', reminders: 'Rappels',
  privacy: 'Confidentialité et camouflage', help: 'Aide', about: 'À propos', storage: 'Stockage', personalise: 'Personnaliser',
  fromAndBible: "Réglages d'étude (d'AndBible)", previous: '‹ Précédent', nextCh: 'Suivant ›', markRead: 'Marquer comme lu',
  chapter: 'Chapitre', commentary: 'Commentaire', none: 'Aucun', close: 'Fermer', library: 'Ma bibliothèque', notes: 'Notes',
  bookmarks: 'Signets', go: 'Aller', textSize: 'Taille du texte', font: 'Police', changeBible: 'Changer de Bible',
  readOnUsccb: 'Lire sur USCCB ›', reflection: "Réflexion sur l'Évangile du jour", goToDate: 'Aller à la date…',
  takeTour: 'Faire la visite', resetTabs: 'Réinitialiser les onglets', show: 'Afficher', hide: 'Masquer', firstTab: 'Premier onglet',
};

const it: Dict = {
  today: 'Oggi', readings: 'Letture del giorno', bible: 'Bibbia', pray: 'Prega', plans: 'Piani', books: 'Libri',
  meditate: 'Medita', more: 'Altro', settings: 'Impostazioni',
  welcome: 'Benvenuto in KATHOLIKI', tagline: 'Preghiera · Scrittura · Pace',
  welcomeIntro: 'Un piccolo compagno riservato per la preghiera e la Scrittura. Tutto funziona offline, senza pubblicità e senza account.',
  chooseLanguage: 'Scegli la lingua', chooseTheme: 'Scegli un tema', accent: 'Colore principale',
  yourName: 'Il tuo nome per il saluto (facoltativo)', next: 'Avanti', back: 'Indietro', start: 'Inizia', skip: 'Salta',
  yourTabs: 'Le tue schede', yourTabsIntro: 'Inizi con quattro schede. Piani, Libri, Medita, Impostazioni e altro sono sotto ⋮ in alto. Tieni premuta una scheda, o apri Impostazioni → Schede, per mostrarne altre.',
  light: 'Chiaro', sepia: 'Seppia', dark: 'Scuro', black: 'Nero (AMOLED)', grey: 'Grigio (e-ink)',
  peace: 'La pace sia con te', customise: 'Personalizza questa pagina', verseOfDay: 'Versetto del giorno',
  prayerToday: 'Una preghiera per oggi', massReadings: 'Letture della Messa', season: 'Tempo liturgico',
  rosary: 'Santo Rosario', angelus: "L'Angelus", readingPlan: 'Piano di lettura', spiritual: 'Lettura spirituale di oggi',
  fasting: 'Digiuno e astinenza', open: 'Apri', search: 'Cerca', searchPrayers: 'Cerca preghiere',
  allCategories: 'Tutte le categorie', favourites: '★ Preferite', myPrayers: 'Le mie preghiere', addPrayer: 'Aggiungi una preghiera',
  copy: 'Copia testo', share: 'Condividi', copied: 'Copiato', save: 'Salva', cancel: 'Annulla', delete: 'Elimina', done: 'Fatto',
  appearance: 'Aspetto', theme: 'Tema', language: 'Lingua', tabs: 'Schede', todayTab: 'Scheda Oggi',
  readingOptions: 'Lettura e comfort visivo', biblesLanguages: 'Bibbie e lingue', reminders: 'Promemoria',
  privacy: 'Privacy e mimetizzazione', help: 'Aiuto', about: 'Informazioni', storage: 'Spazio', personalise: 'Personalizza',
  fromAndBible: 'Impostazioni di studio (da AndBible)', previous: '‹ Precedente', nextCh: 'Successivo ›', markRead: 'Segna come letto',
  chapter: 'Capitolo', commentary: 'Commento', none: 'Nessuno', close: 'Chiudi', library: 'La mia biblioteca', notes: 'Note',
  bookmarks: 'Segnalibri', go: 'Vai', textSize: 'Dimensione testo', font: 'Carattere', changeBible: 'Cambia Bibbia',
  readOnUsccb: 'Leggi su USCCB ›', reflection: 'Riflessione sul Vangelo di oggi', goToDate: 'Vai alla data…',
  takeTour: 'Fai il giro', resetTabs: 'Ripristina schede', show: 'Mostra', hide: 'Nascondi', firstTab: 'Prima scheda',
};

const pt: Dict = {
  today: 'Hoje', readings: 'Leituras do dia', bible: 'Bíblia', pray: 'Rezar', plans: 'Planos', books: 'Livros',
  meditate: 'Meditar', more: 'Mais', settings: 'Definições',
  welcome: 'Bem-vindo ao KATHOLIKI', tagline: 'Oração · Escritura · Paz',
  welcomeIntro: 'Um pequeno companheiro privado para a oração e a Escritura. Tudo funciona offline, sem anúncios e sem conta.',
  chooseLanguage: 'Escolha o idioma', chooseTheme: 'Escolha um tema', accent: 'Cor de destaque',
  yourName: 'O seu nome para a saudação (opcional)', next: 'Seguinte', back: 'Voltar', start: 'Começar', skip: 'Saltar',
  yourTabs: 'Os seus separadores', yourTabsIntro: 'Começa com quatro separadores. Planos, Livros, Meditar, Definições e mais estão em ⋮ no topo. Mantenha premido um separador, ou abra Definições → Separadores, para mostrar mais.',
  light: 'Claro', sepia: 'Sépia', dark: 'Escuro', black: 'Preto (AMOLED)', grey: 'Cinzento (e-ink)',
  peace: 'A paz esteja contigo', customise: 'Personalizar esta página', verseOfDay: 'Versículo do dia',
  prayerToday: 'Uma oração para hoje', massReadings: 'Leituras da Missa', season: 'Tempo litúrgico',
  rosary: 'Santo Rosário', angelus: 'O Angelus', readingPlan: 'Plano de leitura', spiritual: 'Leitura espiritual de hoje',
  fasting: 'Jejum e abstinência', open: 'Abrir', search: 'Pesquisar', searchPrayers: 'Pesquisar orações',
  allCategories: 'Todas as categorias', favourites: '★ Favoritas', myPrayers: 'As minhas orações', addPrayer: 'Adicionar oração',
  copy: 'Copiar texto', share: 'Partilhar', copied: 'Copiado', save: 'Guardar', cancel: 'Cancelar', delete: 'Apagar', done: 'Feito',
  appearance: 'Aparência', theme: 'Tema', language: 'Idioma', tabs: 'Separadores', todayTab: 'Separador Hoje',
  readingOptions: 'Leitura e conforto visual', biblesLanguages: 'Bíblias e idiomas', reminders: 'Lembretes',
  privacy: 'Privacidade e disfarce', help: 'Ajuda', about: 'Sobre', storage: 'Armazenamento', personalise: 'Personalizar',
  fromAndBible: 'Definições de estudo (do AndBible)', previous: '‹ Anterior', nextCh: 'Seguinte ›', markRead: 'Marcar como lido',
  chapter: 'Capítulo', commentary: 'Comentário', none: 'Nenhum', close: 'Fechar', library: 'A minha biblioteca', notes: 'Notas',
  bookmarks: 'Marcadores', go: 'Ir', textSize: 'Tamanho do texto', font: 'Tipo de letra', changeBible: 'Mudar Bíblia',
  readOnUsccb: 'Ler no USCCB ›', reflection: 'Reflexão do Evangelho de hoje', goToDate: 'Ir para a data…',
  takeTour: 'Fazer a visita', resetTabs: 'Repor separadores', show: 'Mostrar', hide: 'Ocultar', firstTab: 'Primeiro separador',
};

const ALL: Record<string, Dict> = { en, sw, es, fr, it, pt };

export function t(key: string): string {
  const lang = getSettings().language;
  return ALL[lang]?.[key] ?? en[key] ?? key;
}

export const LOCALES: Record<string, string> = { en: 'en-GB', sw: 'sw-KE', es: 'es-ES', fr: 'fr-FR', it: 'it-IT', pt: 'pt-PT' };
export function locale() {
  return LOCALES[getSettings().language] || 'en-GB';
}
