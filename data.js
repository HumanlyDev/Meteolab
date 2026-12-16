(function (global) {
  'use strict';

  const GREECE_CENTER = [38.35, 24.0];
  const GREECE_ZOOM = 7;
  const GREECE_FIT_BOUNDS = [
    [34.30, 18.80],
    [42.10, 29.80]
  ];
  const GREECE_MAX_BOUNDS = [
    [34.30, 18.80],
    [42.10, 29.80]
  ];

  const ATTICA_CENTER = [37.9838, 23.7275];

  const KNOTS_TO_KMH = 1.852;
  const KNOTS_TO_MS = 0.514444;
  const KNOTS_TO_MPH = 1.150779;
  const FORECAST_STEPS = 49; // 0..48 -> Now to +48h in 1-hour steps

  const FIELD_CONFIG = {
    latMin: 33.60,
    latMax: 43.00,
    lonMin: 17.00,
    lonMax: 31.50,
    anchorRows: 12,
    anchorCols: 14
  };

  const REGIONS = {
    greece: { center: [38.35, 24.0], zoom: 6.75, labelKey: 'regionGreece' },
    attica: { center: [37.94, 23.78], zoom: 10.25, labelKey: 'regionAttica' },
    aegean: { center: [37.35, 25.40], zoom: 8.0, labelKey: 'regionAegean' },
    crete: { center: [35.25, 24.90], zoom: 8.5, labelKey: 'regionCrete' },
    ionian: { center: [38.65, 20.55], zoom: 8.25, labelKey: 'regionIonian' },
    north: { center: [40.65, 23.35], zoom: 7.75, labelKey: 'regionNorth' }
  };

  // 64 Weather Stations across Greece
  const GREECE_STATIONS = [
    // Attica
    { id: 'athens', name: 'Athens (Thissio)', nameEl: 'Αθήνα (Θησείο)', region: 'Attica', lat: 37.9755, lon: 23.7180, elevation: 107 },
    { id: 'piraeus', name: 'Piraeus', nameEl: 'Πειραιάς', region: 'Attica', lat: 37.9420, lon: 23.6465, elevation: 8 },
    { id: 'vouliagmeni', name: 'Vouliagmeni', nameEl: 'Βουλιαγμένη', region: 'Attica Riviera', lat: 37.8130, lon: 23.7820, elevation: 12 },
    { id: 'sounio', name: 'Cape Sounio', nameEl: 'Σούνιο', region: 'Attica', lat: 37.6502, lon: 24.0246, elevation: 45 },
    { id: 'rafina', name: 'Rafina', nameEl: 'Ραφήνα', region: 'East Attica', lat: 38.0228, lon: 24.0095, elevation: 18 },
    { id: 'parnitha', name: 'Mt. Parnitha', nameEl: 'Πάρνηθα', region: 'Attica', lat: 38.1730, lon: 23.7175, elevation: 1180 },
    { id: 'elefsina', name: 'Elefsina', nameEl: 'Ελευσίνα', region: 'West Attica', lat: 38.0413, lon: 23.5416, elevation: 20 },
    { id: 'marathon', name: 'Marathon', nameEl: 'Μαραθώνας', region: 'East Attica', lat: 38.1536, lon: 23.9620, elevation: 35 },
    { id: 'aegina', name: 'Aegina', nameEl: 'Αίγινα', region: 'Saronic Gulf', lat: 37.7460, lon: 23.4275, elevation: 15 },
    { id: 'hydra', name: 'Hydra', nameEl: 'Ύδρα', region: 'Saronic Gulf', lat: 37.3490, lon: 23.4660, elevation: 22 },

    // Northern Greece (Macedonia, Thrace, Epirus)
    { id: 'thessaloniki', name: 'Thessaloniki', nameEl: 'Θεσσαλονίκη', region: 'Central Macedonia', lat: 40.6401, lon: 22.9444, elevation: 25 },
    { id: 'kavala', name: 'Kavala', nameEl: 'Καβάλα', region: 'Eastern Macedonia', lat: 40.9396, lon: 24.4069, elevation: 32 },
    { id: 'alexandroupoli', name: 'Alexandroupoli', nameEl: 'Αλεξανδρούπολη', region: 'Thrace', lat: 40.8457, lon: 25.8740, elevation: 15 },
    { id: 'ioannina', name: 'Ioannina', nameEl: 'Ιωάννινα', region: 'Epirus', lat: 39.6650, lon: 20.8537, elevation: 480 },
    { id: 'florina', name: 'Florina', nameEl: 'Φλώρινα', region: 'Western Macedonia', lat: 40.7820, lon: 21.4098, elevation: 660 },
    { id: 'olympus', name: 'Mt. Olympus (Spilios)', nameEl: 'Όλυμπος', region: 'Central Macedonia', lat: 40.0750, lon: 22.3710, elevation: 2100 },
    { id: 'metsovo', name: 'Metsovo', nameEl: 'Μέτσοβο', region: 'Epirus', lat: 39.7700, lon: 21.1820, elevation: 1160 },
    { id: 'kastoria', name: 'Kastoria', nameEl: 'Καστοριά', region: 'Western Macedonia', lat: 40.5193, lon: 21.2687, elevation: 630 },
    { id: 'kozani', name: 'Kozani', nameEl: 'Κοζάνη', region: 'Western Macedonia', lat: 40.3006, lon: 21.7889, elevation: 710 },
    { id: 'serres', name: 'Serres', nameEl: 'Σέρρες', region: 'Central Macedonia', lat: 41.0850, lon: 23.5476, elevation: 70 },
    { id: 'drama', name: 'Drama', nameEl: 'Δράμα', region: 'Eastern Macedonia', lat: 41.1503, lon: 24.1471, elevation: 115 },
    { id: 'xanthi', name: 'Xanthi', nameEl: 'Ξάνθη', region: 'Thrace', lat: 41.1350, lon: 24.8880, elevation: 85 },
    { id: 'komotini', name: 'Komotini', nameEl: 'Κομοτηνή', region: 'Thrace', lat: 41.1225, lon: 25.4066, elevation: 45 },
    { id: 'thassos', name: 'Thassos', nameEl: 'Θάσος', region: 'North Aegean', lat: 40.7780, lon: 24.7090, elevation: 18 },

    // Thessaly & Central Greece
    { id: 'larissa', name: 'Larissa', nameEl: 'Λάρισα', region: 'Thessaly', lat: 39.6390, lon: 22.4191, elevation: 75 },
    { id: 'volos', name: 'Volos', nameEl: 'Βόλος', region: 'Thessaly', lat: 39.3622, lon: 22.9422, elevation: 12 },
    { id: 'trikala', name: 'Trikala', nameEl: 'Τρίκαλα', region: 'Thessaly', lat: 39.5557, lon: 21.7679, elevation: 115 },
    { id: 'karditsa', name: 'Karditsa', nameEl: 'Καρδίτσα', region: 'Thessaly', lat: 39.3640, lon: 21.9219, elevation: 108 },
    { id: 'lamia', name: 'Lamia', nameEl: 'Λαμία', region: 'Central Greece', lat: 38.8995, lon: 22.4342, elevation: 85 },
    { id: 'chalkida', name: 'Chalkida', nameEl: 'Χαλκίδα', region: 'Evia', lat: 38.4636, lon: 23.5994, elevation: 14 },
    { id: 'skyros', name: 'Skyros', nameEl: 'Σκύρος', region: 'Sporades', lat: 38.9040, lon: 24.5630, elevation: 35 },
    { id: 'agrinio', name: 'Agrinio', nameEl: 'Αγρίνιο', region: 'Western Greece', lat: 38.6216, lon: 21.4077, elevation: 90 },

    // Peloponnese & Western Greece
    { id: 'patras', name: 'Patras', nameEl: 'Πάτρα', region: 'Western Greece', lat: 38.2466, lon: 21.7346, elevation: 18 },
    { id: 'corinth', name: 'Corinth', nameEl: 'Κόρινθος', region: 'Peloponnese', lat: 37.9407, lon: 22.9322, elevation: 15 },
    { id: 'nafplio', name: 'Nafplio', nameEl: 'Ναύπλιο', region: 'Peloponnese', lat: 37.5673, lon: 22.8016, elevation: 12 },
    { id: 'tripoli', name: 'Tripoli', nameEl: 'Τρίπολη', region: 'Peloponnese', lat: 37.5089, lon: 22.3794, elevation: 655 },
    { id: 'pyrgos', name: 'Pyrgos', nameEl: 'Πύργος', region: 'Peloponnese', lat: 37.6751, lon: 21.4410, elevation: 25 },
    { id: 'kalamata', name: 'Kalamata', nameEl: 'Καλαμάτα', region: 'Peloponnese', lat: 37.0389, lon: 22.1142, elevation: 22 },
    { id: 'sparta', name: 'Sparta', nameEl: 'Σπάρτη', region: 'Peloponnese', lat: 37.0745, lon: 22.4303, elevation: 210 },
    { id: 'monemvasia', name: 'Monemvasia', nameEl: 'Μονεμβασιά', region: 'Peloponnese', lat: 36.6875, lon: 23.0558, elevation: 18 },
    { id: 'kythira', name: 'Kythira', nameEl: 'Κύθηρα', region: 'Attica Islands', lat: 36.1460, lon: 22.9880, elevation: 180 },

    // Ionian Sea
    { id: 'corfu', name: 'Corfu', nameEl: 'Κέρκυρα', region: 'Ionian Islands', lat: 39.6243, lon: 19.9217, elevation: 14 },
    { id: 'igoumenitsa', name: 'Igoumenitsa', nameEl: 'Ηγουμενίτσα', region: 'Epirus', lat: 39.5034, lon: 20.2655, elevation: 15 },
    { id: 'preveza', name: 'Preveza', nameEl: 'Πρέβεζα', region: 'Epirus', lat: 38.9593, lon: 20.7517, elevation: 12 },
    { id: 'lefkada', name: 'Lefkada', nameEl: 'Λευκάδα', region: 'Ionian Islands', lat: 38.8334, lon: 20.7069, elevation: 10 },
    { id: 'kefalonia', name: 'Kefalonia (Argostoli)', nameEl: 'Κεφαλονιά', region: 'Ionian Islands', lat: 38.1794, lon: 20.4892, elevation: 20 },
    { id: 'zakynthos', name: 'Zakynthos', nameEl: 'Ζάκυνθος', region: 'Ionian Islands', lat: 37.7870, lon: 20.8979, elevation: 12 },

    // Crete
    { id: 'chania', name: 'Chania', nameEl: 'Χανιά', region: 'Crete', lat: 35.5138, lon: 24.0180, elevation: 22 },
    { id: 'rethymno', name: 'Rethymno', nameEl: 'Ρέθυμνο', region: 'Crete', lat: 35.3693, lon: 24.4737, elevation: 18 },
    { id: 'heraklion', name: 'Heraklion', nameEl: 'Ηράκλειο', region: 'Crete', lat: 35.3387, lon: 25.1442, elevation: 28 },
    { id: 'agios_nikolaos', name: 'Agios Nikolaos', nameEl: 'Άγιος Νικόλαος', region: 'Crete', lat: 35.1896, lon: 25.7174, elevation: 16 },
    { id: 'ierapetra', name: 'Ierapetra', nameEl: 'Ιεράπετρα', region: 'Crete', lat: 35.0080, lon: 25.7370, elevation: 12 },
    { id: 'sitia', name: 'Sitia', nameEl: 'Σητεία', region: 'Crete', lat: 35.2072, lon: 26.1030, elevation: 20 },

    // Aegean, Cyclades, Dodecanese, Sporades
    { id: 'skiathos', name: 'Skiathos', nameEl: 'Σκιάθος', region: 'Sporades', lat: 39.1623, lon: 23.4906, elevation: 12 },
    { id: 'limnos', name: 'Limnos', nameEl: 'Λήμνος', region: 'North Aegean', lat: 39.8748, lon: 25.0596, elevation: 15 },
    { id: 'lesvos', name: 'Mytilene (Lesvos)', nameEl: 'Μυτιλήνη', region: 'North Aegean', lat: 39.1072, lon: 26.5546, elevation: 18 },
    { id: 'chios', name: 'Chios', nameEl: 'Χίος', region: 'North Aegean', lat: 38.3679, lon: 26.1358, elevation: 14 },
    { id: 'samos', name: 'Samos', nameEl: 'Σάμος', region: 'North Aegean', lat: 37.7570, lon: 26.9765, elevation: 20 },
    { id: 'ikaria', name: 'Ikaria', nameEl: 'Ικαρία', region: 'North Aegean', lat: 37.6140, lon: 26.2920, elevation: 28 },
    { id: 'andros', name: 'Andros', nameEl: 'Άνδρος', region: 'Cyclades', lat: 37.8370, lon: 24.9360, elevation: 25 },
    { id: 'syros', name: 'Syros', nameEl: 'Σύρος', region: 'Cyclades', lat: 37.4446, lon: 24.9428, elevation: 20 },
    { id: 'mykonos', name: 'Mykonos', nameEl: 'Μύκονος', region: 'Cyclades', lat: 37.4467, lon: 25.3289, elevation: 25 },
    { id: 'paros', name: 'Paros', nameEl: 'Πάρος', region: 'Cyclades', lat: 37.0856, lon: 25.1496, elevation: 18 },
    { id: 'naxos', name: 'Naxos', nameEl: 'Νάξος', region: 'Cyclades', lat: 37.1036, lon: 25.3764, elevation: 16 },
    { id: 'milos', name: 'Milos', nameEl: 'Μήλος', region: 'Cyclades', lat: 36.7453, lon: 24.4272, elevation: 22 },
    { id: 'santorini', name: 'Santorini (Thira)', nameEl: 'Σαντορίνη', region: 'Cyclades', lat: 36.4166, lon: 25.4324, elevation: 210 },
    { id: 'kalymnos', name: 'Kalymnos', nameEl: 'Κάλυμνος', region: 'Dodecanese', lat: 36.9480, lon: 26.9820, elevation: 18 },
    { id: 'kos', name: 'Kos', nameEl: 'Κως', region: 'Dodecanese', lat: 36.8933, lon: 27.2877, elevation: 14 },
    { id: 'rhodes', name: 'Rhodes', nameEl: 'Ρόδος', region: 'Dodecanese', lat: 36.4341, lon: 28.2176, elevation: 18 },
    { id: 'karpathos', name: 'Karpathos', nameEl: 'Κάρπαθος', region: 'Dodecanese', lat: 35.5070, lon: 27.2130, elevation: 32 }
  ];

  // 85+ Curated Schools, Universities, Landmarks, Marinas, Airports, Mountains & Beaches
  const GREECE_PLACES = [
    // DES School Campuses
    { name: 'DES School — Primary Campus', category: 'School', area: 'Varkiza, Barakos Hill (above Ribas)', lat: 37.8215, lon: 23.8235, aliases: ['des', 'des school', 'deschool', 'diadrastiko', 'interactive european school', 'varkiza', 'barakos', 'ribas', 'δεσ', 'διαδραστικο', 'βαρκιζα'] },
    { name: 'DES School — Middle & High School', category: 'School', area: 'Agia Marina Koropiou, 50A Ithakis', lat: 37.8292, lon: 23.8819, aliases: ['des', 'des school', 'deschool', 'des high school', 'des middle school', 'diadrastiko', 'agia marina', 'koropi', 'ithakis', 'δεσ', 'αγια μαρινα', 'κορωπι'] },
    { name: 'DES School — Kindergarten', category: 'School', area: 'Varkiza, 4 Demesticha St', lat: 37.8208, lon: 23.8035, aliases: ['des', 'des school', 'des kindergarten', 'deschool', 'diadrastiko', 'varkiza', 'demesticha', 'δεσ', 'νηπιαγωγειο'] },
    { name: 'DES School — Nursery', category: 'School', area: 'Vari, 9A Kalymnou St', lat: 37.8372, lon: 23.7872, aliases: ['des', 'des school', 'des nursery', 'deschool', 'diadrastiko', 'vari', 'kalymnou', 'δεσ', 'βαρη'] },

    // Schools & Universities
    { name: 'ACS Athens (American Community Schools)', category: 'School', area: 'Halandri, Athens', lat: 38.0155, lon: 23.8162, aliases: ['acs', 'american community school', 'halandri', 'chalandri', 'χαλανδρι'] },
    { name: "St. Catherine's British School", category: 'School', area: 'Lykovrysi, Athens', lat: 38.0694, lon: 23.7885, aliases: ['st catherines', 'saint catherine', 'british school', 'lykovrysi', 'λυκοβρυση'] },
    { name: 'Campion School', category: 'School', area: 'Pallini, Attica', lat: 38.0056, lon: 23.8685, aliases: ['campion', 'campion school', 'pallini', 'παλληνη'] },
    { name: 'ISA — International School of Athens', category: 'School', area: 'Kifisia, Athens', lat: 38.0762, lon: 23.8154, aliases: ['isa', 'international school of athens', 'kifisia', 'κηφισια'] },
    { name: 'Athens College (Psychiko)', category: 'School', area: 'Psychiko, Athens', lat: 38.0108, lon: 23.7765, aliases: ['athens college', 'psychiko', 'kollegio', 'κολλεγιο αθηνων', 'ψυχικο'] },
    { name: 'Pierce — American College of Greece', category: 'School', area: 'Agia Paraskevi, Athens', lat: 38.0038, lon: 23.8315, aliases: ['pierce', 'derree', 'acg', 'american college of greece', 'agia paraskevi', 'αγια παρασκευη'] },
    { name: 'Moraitis School', category: 'School', area: 'Psychiko, Athens', lat: 38.0072, lon: 23.7735, aliases: ['moraitis', 'psychiko', 'μωραιτης'] },
    { name: 'Doukas School', category: 'School', area: 'Marousi, Athens', lat: 38.0375, lon: 23.8058, aliases: ['doukas', 'marousi', 'δουκας', 'μαρουσι'] },
    { name: 'Costeas-Geitonas School (CGS)', category: 'School', area: 'Pallini, Attica', lat: 38.0076, lon: 23.8648, aliases: ['cgs', 'costeas geitonas', 'pallini', 'κωστεα γειτονα'] },
    { name: 'Ellinogermaniki Agogi', category: 'School', area: 'Pallini, Attica', lat: 37.9970, lon: 23.8925, aliases: ['ellinogermaniki', 'agoyi', 'pallini', 'ελληνογερμανικη'] },
    { name: 'Byron College', category: 'School', area: 'Gerakas, Attica', lat: 38.0205, lon: 23.8355, aliases: ['byron', 'byron college', 'gerakas', 'γερακας'] },
    { name: 'Pinewood American International School', category: 'School', area: 'Thermi, Thessaloniki', lat: 40.5535, lon: 23.0252, aliases: ['pinewood', 'thessaloniki', 'thermi', 'θεσσαλονικη'] },
    { name: 'Anatolia College', category: 'School', area: 'Pylaia, Thessaloniki', lat: 40.6003, lon: 23.0005, aliases: ['anatolia', 'pylaia', 'thessaloniki', 'ανατολια'] },
    { name: 'National & Kapodistrian University (NKUA)', category: 'School', area: 'Zografou Campus, Athens', lat: 37.9681, lon: 23.7785, aliases: ['ekpa', 'nkua', 'university of athens', 'zografou', 'εκπα', 'πανεπιστημιο'] },
    { name: 'National Technical University (NTUA)', category: 'School', area: 'Zografou, Athens', lat: 37.9775, lon: 23.7829, aliases: ['emp', 'ntua', 'polytechneio', 'εμπ', 'πολυτεχνειο'] },
    { name: 'Aristotle University of Thessaloniki', category: 'School', area: 'Central Thessaloniki', lat: 40.6308, lon: 22.9591, aliases: ['auth', 'aristotle', 'apth', 'απθ', 'θεσσαλονικη'] },

    // Landmarks & Cities
    { name: 'Acropolis of Athens', category: 'Landmark', area: 'Central Athens', lat: 37.9715, lon: 23.7267, aliases: ['acropolis', 'parthenon', 'plaka', 'athens', 'ακροπολη', 'αθηνα'] },
    { name: 'Syntagma Square', category: 'Landmark', area: 'Central Athens', lat: 37.9755, lon: 23.7348, aliases: ['syntagma', 'parliament', 'athens', 'συνταγμα'] },
    { name: 'Stavros Niarchos Foundation (SNFCC)', category: 'Landmark', area: 'Kallithea / Faliro', lat: 37.9396, lon: 23.6915, aliases: ['snfcc', 'niarchos', 'kallithea', 'faliro', 'νιαρχος', 'καλλιθεα'] },
    { name: 'Lake Vouliagmeni', category: 'Landmark', area: 'Vouliagmeni, Attica', lat: 37.8078, lon: 23.7852, aliases: ['lake vouliagmeni', 'limni vouliagmenis', 'λιμνη βουλιαγμενης'] },
    { name: 'Temple of Poseidon (Sounio)', category: 'Landmark', area: 'Cape Sounio, Attica', lat: 37.6502, lon: 24.0246, aliases: ['poseidon', 'sounio', 'sounion', 'σουνιο', 'ποσειδωνας'] },
    { name: 'Glyfada Center', category: 'Landmark', area: 'Glyfada, Attica Riviera', lat: 37.8617, lon: 23.7532, aliases: ['glyfada', 'γλυφαδα'] },
    { name: 'Kifisia Center', category: 'Landmark', area: 'North Athens', lat: 38.0745, lon: 23.8110, aliases: ['kifisia', 'κηφισια'] },
    { name: 'White Tower of Thessaloniki', category: 'Landmark', area: 'Thessaloniki', lat: 40.6264, lon: 22.9484, aliases: ['white tower', 'thessaloniki', 'lefkos pyrgos', 'λευκος πυργος', 'θεσσαλονικη'] },
    { name: 'Meteora Monasteries', category: 'Landmark', area: 'Kalabaka, Thessaly', lat: 39.7217, lon: 21.6306, aliases: ['meteora', 'kalabaka', 'μετεωρα', 'καλαμπακα'] },
    { name: 'Ancient Delphi', category: 'Landmark', area: 'Phocis, Central Greece', lat: 38.4824, lon: 22.5010, aliases: ['delphi', 'δελφοι'] },
    { name: 'Ancient Olympia', category: 'Landmark', area: 'Elis, Peloponnese', lat: 37.6386, lon: 21.6300, aliases: ['olympia', 'ολυμπια'] },
    { name: 'Epidaurus Ancient Theatre', category: 'Landmark', area: 'Argolis, Peloponnese', lat: 37.5961, lon: 23.0792, aliases: ['epidaurus', 'epidavros', 'επιδαυρος'] },
    { name: 'Mycenae Archaeological Site', category: 'Landmark', area: 'Argolis, Peloponnese', lat: 37.7308, lon: 22.7561, aliases: ['mycenae', 'μυκηνες'] },
    { name: 'Knossos Palace', category: 'Landmark', area: 'Heraklion, Crete', lat: 35.2980, lon: 25.1631, aliases: ['knossos', 'heraklion', 'κνωσος', 'ηρακλειο'] },
    { name: 'Oia, Santorini', category: 'Landmark', area: 'Santorini, Cyclades', lat: 36.4618, lon: 25.3753, aliases: ['oia', 'santorini', 'thira', 'οια', 'σαντορινη'] },
    { name: 'Fira, Santorini', category: 'Landmark', area: 'Santorini, Cyclades', lat: 36.4166, lon: 25.4324, aliases: ['fira', 'santorini', 'φηρα', 'σαντορινη'] },
    { name: 'Rhodes Old Town', category: 'Landmark', area: 'Rhodes, Dodecanese', lat: 36.4441, lon: 28.2270, aliases: ['rhodes', 'rodos', 'old town', 'ροδος'] },
    { name: 'Lindos Acropolis', category: 'Landmark', area: 'Rhodes, Dodecanese', lat: 36.0913, lon: 28.0882, aliases: ['lindos', 'rhodes', 'λινδος'] },
    { name: 'Corfu Old Town', category: 'Landmark', area: 'Corfu, Ionian Islands', lat: 39.6243, lon: 19.9217, aliases: ['corfu', 'kerkyra', 'κερκυρα'] },
    { name: 'Nafplio Palamidi Fortress', category: 'Landmark', area: 'Nafplio, Peloponnese', lat: 37.5619, lon: 22.8042, aliases: ['nafplio', 'palamidi', 'ναυπλιο'] },
    { name: 'Monemvasia Castle', category: 'Landmark', area: 'Laconia, Peloponnese', lat: 36.6875, lon: 23.0558, aliases: ['monemvasia', 'μονεμβασια'] },

    // Marinas & Ports
    { name: 'Flisvos Marina', category: 'Marina', area: 'Palaio Faliro, Athens', lat: 37.9321, lon: 23.6811, aliases: ['flisvos', 'marina', 'palaio faliro', 'φλοισβος'] },
    { name: 'Alimos Marina', category: 'Marina', area: 'Alimos, Athens', lat: 37.9125, lon: 23.7020, aliases: ['alimos', 'marina', 'kalamaki', 'αλιμος'] },
    { name: 'Astir Marina Vouliagmeni', category: 'Marina', area: 'Vouliagmeni, Attica', lat: 37.8124, lon: 23.7707, aliases: ['astir marina', 'vouliagmeni', 'βουλιαγμενη'] },
    { name: 'Lavrion Port & Marina', category: 'Marina', area: 'Lavrion, East Attica', lat: 37.7130, lon: 24.0590, aliases: ['lavrio', 'lavrion', 'olympic marine', 'λαυριο'] },
    { name: 'Rafina Port', category: 'Marina', area: 'Rafina, East Attica', lat: 38.0228, lon: 24.0095, aliases: ['rafina', 'port', 'ραφηνα'] },
    { name: 'Piraeus Passenger Port', category: 'Marina', area: 'Piraeus, Attica', lat: 37.9430, lon: 23.6380, aliases: ['piraeus', 'port', 'πειραιας'] },
    { name: 'Chania Old Venetian Harbor', category: 'Marina', area: 'Chania, Crete', lat: 35.5177, lon: 24.0179, aliases: ['chania', 'crete', 'harbor', 'port', 'χανια'] },
    { name: 'Ermoupoli Port, Syros', category: 'Marina', area: 'Syros, Cyclades', lat: 37.4417, lon: 24.9437, aliases: ['syros', 'ermoupoli', 'συρος'] },
    { name: 'Naoussa Harbor, Paros', category: 'Marina', area: 'Paros, Cyclades', lat: 37.1235, lon: 25.2375, aliases: ['paros', 'naoussa', 'παρος', 'ναουσα'] },
    { name: 'Mykonos Old Port', category: 'Marina', area: 'Mykonos, Cyclades', lat: 37.4485, lon: 25.3270, aliases: ['mykonos', 'μυκονος'] },
    { name: 'Gouvia Marina', category: 'Marina', area: 'Corfu, Ionian Islands', lat: 39.6502, lon: 19.8520, aliases: ['gouvia', 'corfu', 'marina', 'γουβια'] },
    { name: 'Lefkas Marina', category: 'Marina', area: 'Lefkada, Ionian Islands', lat: 38.8295, lon: 20.7135, aliases: ['lefkada', 'lefkas', 'marina', 'λευκαδα'] },

    // Airports
    { name: 'Athens International Airport (ATH)', category: 'Airport', area: 'Spata, Attica', lat: 37.9364, lon: 23.9445, aliases: ['airport', 'ath', 'eleftherios venizelos', 'spata', 'αεροδρομιο', 'σπατα'] },
    { name: 'Thessaloniki Airport (SKG)', category: 'Airport', area: 'Makedonia, Thessaloniki', lat: 40.5197, lon: 22.9709, aliases: ['skg', 'makedonia airport', 'thessaloniki airport', 'αεροδρομιο θεσσαλονικης'] },
    { name: 'Heraklion Airport (HER)', category: 'Airport', area: 'Heraklion, Crete', lat: 35.3397, lon: 25.1803, aliases: ['her', 'heraklion airport', 'kazantzakis'] },
    { name: 'Chania Airport (CHQ)', category: 'Airport', area: 'Akrotiri, Crete', lat: 35.5317, lon: 24.1497, aliases: ['chq', 'chania airport'] },
    { name: 'Rhodes Airport (RHO)', category: 'Airport', area: 'Diagoras, Rhodes', lat: 36.4054, lon: 28.0862, aliases: ['rho', 'rhodes airport', 'diagoras'] },
    { name: 'Corfu Airport (CFU)', category: 'Airport', area: 'Corfu, Ionian Islands', lat: 39.6019, lon: 19.9117, aliases: ['cfu', 'corfu airport'] },
    { name: 'Santorini Airport (JTR)', category: 'Airport', area: 'Kamari, Santorini', lat: 36.3992, lon: 25.4793, aliases: ['jtr', 'santorini airport'] },
    { name: 'Mykonos Airport (JMK)', category: 'Airport', area: 'Mykonos, Cyclades', lat: 37.4351, lon: 25.3481, aliases: ['jmk', 'mykonos airport'] },

    // Beaches & Coastal Spots
    { name: 'Astir Beach Vouliagmeni', category: 'Beach', area: 'Vouliagmeni, Attica', lat: 37.8105, lon: 23.7745, aliases: ['astir', 'vouliagmeni', 'beach', 'αστηρ', 'βουλιαγμενη'] },
    { name: 'Varkiza Resort / Yabanaki Beach', category: 'Beach', area: 'Varkiza, Attica', lat: 37.8200, lon: 23.8068, aliases: ['varkiza', 'yabanaki', 'beach', 'βαρκιζα'] },
    { name: 'Kavouri Beach', category: 'Beach', area: 'Vouliagmeni, Attica', lat: 37.8194, lon: 23.7689, aliases: ['kavouri', 'καβουρι'] },
    { name: 'Schinias Beach', category: 'Beach', area: 'Marathon, East Attica', lat: 38.1445, lon: 24.0410, aliases: ['schinias', 'σχινιας'] },
    { name: 'Elafonissi Beach', category: 'Beach', area: 'SW Crete', lat: 35.2715, lon: 23.5416, aliases: ['elafonissi', 'elafonisi', 'crete', 'ελαφονησι'] },
    { name: 'Balos Lagoon', category: 'Beach', area: 'Gramvousa, Crete', lat: 35.5792, lon: 23.5885, aliases: ['balos', 'gramvousa', 'crete', 'μπαλος'] },
    { name: 'Vai Palm Beach', category: 'Beach', area: 'Lasithi, Crete', lat: 35.2544, lon: 26.2651, aliases: ['vai', 'crete', 'βαι'] },
    { name: 'Navagio (Shipwreck) Beach', category: 'Beach', area: 'Zakynthos, Ionian', lat: 37.8595, lon: 20.6249, aliases: ['navagio', 'shipwreck', 'zakynthos', 'ναυαγιο'] },
    { name: 'Myrtos Beach', category: 'Beach', area: 'Kefalonia, Ionian', lat: 38.3422, lon: 20.5364, aliases: ['myrtos', 'kefalonia', 'μυρτος'] },
    { name: 'Porto Katsiki', category: 'Beach', area: 'Lefkada, Ionian', lat: 38.6024, lon: 20.5499, aliases: ['porto katsiki', 'lefkada', 'πορτο κατσικι'] },
    { name: 'Sarakiniko Beach', category: 'Beach', area: 'Milos, Cyclades', lat: 36.7429, lon: 24.4586, aliases: ['sarakiniko', 'milos', 'σαρακινικο', 'μηλος'] },
    { name: 'Prasonisi Surf Spot', category: 'Beach', area: 'South Rhodes, Dodecanese', lat: 35.8842, lon: 27.7675, aliases: ['prasonisi', 'rhodes', 'kitesurf', 'windsurf', 'πρασονησι'] },
    { name: 'Koukounaries Beach', category: 'Beach', area: 'Skiathos, Sporades', lat: 39.1494, lon: 23.4005, aliases: ['koukounaries', 'skiathos', 'κουκουναριες'] },
    { name: 'Kavourotrypes / Sithonia', category: 'Beach', area: 'Halkidiki', lat: 40.1292, lon: 23.9722, aliases: ['halkidiki', 'chalkidiki', 'sithonia', 'χαλκιδικη', 'σιθωνια'] },

    // Mountains & Ski Peaks
    { name: 'Mt. Olympus — Mytikas Peak (2918m)', category: 'Mountain', area: 'Olympus Range', lat: 40.0856, lon: 22.3586, aliases: ['olympus', 'mytikas', 'ολυμπoς', 'μυτικας'] },
    { name: 'Mt. Parnassos Ski Center', category: 'Mountain', area: 'Arachova / Boeotia', lat: 38.5553, lon: 22.5835, aliases: ['parnassos', 'arachova', 'ski', 'παρνασσος', 'αραχωβα'] },
    { name: 'Kalavryta Ski Center (Helmos)', category: 'Mountain', area: 'Achaea, Peloponnese', lat: 38.0069, lon: 22.1965, aliases: ['kalavryta', 'helmos', 'chelmos', 'καλαβρυτα', 'χελμος'] },
    { name: 'Kaimaktsalan (Mt. Voras)', category: 'Mountain', area: 'Pella, Macedonia', lat: 40.9167, lon: 21.7917, aliases: ['kaimaktsalan', 'voras', 'καιμακτσαλαν'] },
    { name: 'Mt. Taygetos (Profitis Ilias)', category: 'Mountain', area: 'Laconia, Peloponnese', lat: 36.9536, lon: 22.3522, aliases: ['taygetos', 'ταυγετος'] },
    { name: 'Samaria Gorge Entrance', category: 'Mountain', area: 'Omalos, Crete', lat: 35.3080, lon: 23.9182, aliases: ['samaria', 'omalos', 'crete', 'σαμαρια'] },
    { name: 'Vikos Gorge Viewpoint', category: 'Mountain', area: 'Zagori, Epirus', lat: 39.9061, lon: 20.7519, aliases: ['vikos', 'zagori', 'βικος', 'ζαγορι'] },
    { name: 'Mt. Hymettus (Ymittos)', category: 'Mountain', area: 'East Athens', lat: 37.9465, lon: 23.8165, aliases: ['ymittos', 'hymettus', 'υμηττος'] },
    { name: 'Mt. Penteli', category: 'Mountain', area: 'NE Attica', lat: 38.0815, lon: 23.8825, aliases: ['penteli', 'πεντελη'] }
  ];

  // Backward-compatible alias
  const ATTICA_PLACES = GREECE_PLACES;

  function generateAnchorPoints() {
    const points = [];
    const latStep = (FIELD_CONFIG.latMax - FIELD_CONFIG.latMin) / (FIELD_CONFIG.anchorRows - 1);
    const lonStep = (FIELD_CONFIG.lonMax - FIELD_CONFIG.lonMin) / (FIELD_CONFIG.anchorCols - 1);

    for (let r = 0; r < FIELD_CONFIG.anchorRows; r++) {
      const lat = Number((FIELD_CONFIG.latMin + r * latStep).toFixed(4));
      for (let c = 0; c < FIELD_CONFIG.anchorCols; c++) {
        const lon = Number((FIELD_CONFIG.lonMin + c * lonStep).toFixed(4));
        points.push({ row: r, col: c, lat, lon, series: null });
      }
    }
    return points;
  }

  // Bilinear scalar lookup with optional fractional time blending
  function interpolateScalarField(anchorMatrix, lat, lon, timeFloat, getVal) {
    if (!anchorMatrix || !anchorMatrix.length) return null;
    const maxR = FIELD_CONFIG.anchorRows - 1;
    const maxC = FIELD_CONFIG.anchorCols - 1;
    const normR = Math.max(0, Math.min(maxR, ((lat - FIELD_CONFIG.latMin) / (FIELD_CONFIG.latMax - FIELD_CONFIG.latMin)) * maxR));
    const normC = Math.max(0, Math.min(maxC, ((lon - FIELD_CONFIG.lonMin) / (FIELD_CONFIG.lonMax - FIELD_CONFIG.lonMin)) * maxC));

    const r0 = Math.floor(normR);
    const c0 = Math.floor(normC);
    const r1 = Math.min(maxR, r0 + 1);
    const c1 = Math.min(maxC, c0 + 1);
    const ty = normR - r0;
    const tx = normC - c0;

    const t0 = Math.max(0, Math.min(FORECAST_STEPS - 1, Math.floor(timeFloat)));
    const t1 = Math.max(0, Math.min(FORECAST_STEPS - 1, Math.ceil(timeFloat)));
    const tf = timeFloat - t0;

    const sampleAt = (tIdx) => {
      const p00 = anchorMatrix[r0]?.[c0]?.series?.[tIdx];
      const p01 = anchorMatrix[r0]?.[c1]?.series?.[tIdx];
      const p10 = anchorMatrix[r1]?.[c0]?.series?.[tIdx];
      const p11 = anchorMatrix[r1]?.[c1]?.series?.[tIdx];
      if (!p00 || !p01 || !p10 || !p11) return null;

      const v00 = getVal(p00);
      const v01 = getVal(p01);
      const v10 = getVal(p10);
      const v11 = getVal(p11);
      if (
        v00 == null || Number.isNaN(v00) ||
        v01 == null || Number.isNaN(v01) ||
        v10 == null || Number.isNaN(v10) ||
        v11 == null || Number.isNaN(v11)
      ) {
        return null;
      }
      const w00 = (1 - tx) * (1 - ty);
      const w01 = tx * (1 - ty);
      const w10 = (1 - tx) * ty;
      const w11 = tx * ty;
      return v00 * w00 + v01 * w01 + v10 * w10 + v11 * w11;
    };

    const a = sampleAt(t0);
    if (a == null) return null;
    if (t1 === t0 || tf <= 0.001) return a;
    const b = sampleAt(t1);
    if (b == null) return a;
    return a + (b - a) * tf;
  }

  function interpolateTempOnly(anchorMatrix, lat, lon, timeIdx) {
    return interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.temperature_2m);
  }

  function interpolatePressureOnly(anchorMatrix, lat, lon, timeIdx) {
    return interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.pressure_msl ?? p.surface_pressure);
  }

  function interpolateCloudOnly(anchorMatrix, lat, lon, timeIdx) {
    const val = interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.cloud_cover);
    return val == null ? null : Math.max(0, Math.min(100, val));
  }

  function interpolateRainOnly(anchorMatrix, lat, lon, timeIdx) {
    const val = interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.precipitation);
    return val == null ? null : Math.max(0, val);
  }

  function interpolateFieldValue(anchorMatrix, fieldMode, lat, lon, timeFloat) {
    if (fieldMode === 'temp') return interpolateScalarField(anchorMatrix, lat, lon, timeFloat, (p) => p.temperature_2m);
    if (fieldMode === 'feels') return interpolateScalarField(anchorMatrix, lat, lon, timeFloat, (p) => p.apparent_temperature ?? p.temperature_2m);
    if (fieldMode === 'gusts') return interpolateScalarField(anchorMatrix, lat, lon, timeFloat, (p) => p.wind_gusts_10m ?? p.wind_speed_10m);
    if (fieldMode === 'humidity') return interpolateScalarField(anchorMatrix, lat, lon, timeFloat, (p) => p.relative_humidity_2m);
    if (fieldMode === 'fire') {
      const S = global.METEOLAB_SCIENCE;
      return interpolateScalarField(anchorMatrix, lat, lon, timeFloat, (p) =>
        S ? S.calcFireRisk(p.temperature_2m, p.relative_humidity_2m, p.wind_speed_10m, p.wind_gusts_10m, p.precipitation).score : 1
      );
    }
    return null;
  }

  // Bilinear scalar + (u, v) vector wind interpolation across the 12x14 Greece anchor lattice
  function interpolateAnchorGrid(anchorMatrix, lat, lon, timeIdx) {
    if (!anchorMatrix || !anchorMatrix.length) return null;

    const clampedIdx = Math.max(0, Math.min(FORECAST_STEPS - 1, Math.round(timeIdx)));
    const maxR = FIELD_CONFIG.anchorRows - 1;
    const maxC = FIELD_CONFIG.anchorCols - 1;
    const normR = Math.max(0, Math.min(maxR, ((lat - FIELD_CONFIG.latMin) / (FIELD_CONFIG.latMax - FIELD_CONFIG.latMin)) * maxR));
    const normC = Math.max(0, Math.min(maxC, ((lon - FIELD_CONFIG.lonMin) / (FIELD_CONFIG.lonMax - FIELD_CONFIG.lonMin)) * maxC));

    const r0 = Math.floor(normR);
    const c0 = Math.floor(normC);
    const r1 = Math.min(maxR, r0 + 1);
    const c1 = Math.min(maxC, c0 + 1);
    const ty = normR - r0;
    const tx = normC - c0;

    const p00 = anchorMatrix[r0]?.[c0]?.series?.[clampedIdx];
    const p01 = anchorMatrix[r0]?.[c1]?.series?.[clampedIdx];
    const p10 = anchorMatrix[r1]?.[c0]?.series?.[clampedIdx];
    const p11 = anchorMatrix[r1]?.[c1]?.series?.[clampedIdx];

    if (!p00 || !p01 || !p10 || !p11) {
      return p00 || p01 || p10 || p11 || null;
    }

    const w00 = (1 - tx) * (1 - ty);
    const w01 = tx * (1 - ty);
    const w10 = (1 - tx) * ty;
    const w11 = tx * ty;

    const bilerp = (k) => p00[k] * w00 + p01[k] * w01 + p10[k] * w10 + p11[k] * w11;

    const toVec = (pt) => {
      const rad = (pt.wind_direction_10m * Math.PI) / 180;
      return { u: pt.wind_speed_10m * Math.sin(rad), v: pt.wind_speed_10m * Math.cos(rad) };
    };
    const v00 = toVec(p00);
    const v01 = toVec(p01);
    const v10 = toVec(p10);
    const v11 = toVec(p11);

    const u = v00.u * w00 + v01.u * w01 + v10.u * w10 + v11.u * w11;
    const v = v00.v * w00 + v01.v * w01 + v10.v * w10 + v11.v * w11;
    const windSpeed = Math.hypot(u, v);
    const windDir = ((Math.atan2(u, v) * 180) / Math.PI + 360) % 360;

    const nearest = ty < 0.5 ? (tx < 0.5 ? p00 : p01) : tx < 0.5 ? p10 : p11;

    const hasMsl =
      Number.isFinite(p00.pressure_msl) &&
      Number.isFinite(p01.pressure_msl) &&
      Number.isFinite(p10.pressure_msl) &&
      Number.isFinite(p11.pressure_msl);
    const pressureMsl = hasMsl ? bilerp('pressure_msl') : bilerp('surface_pressure');

    const hasClouds =
      Number.isFinite(p00.cloud_cover) &&
      Number.isFinite(p01.cloud_cover) &&
      Number.isFinite(p10.cloud_cover) &&
      Number.isFinite(p11.cloud_cover);
    const cloudCover = hasClouds ? Math.max(0, Math.min(100, bilerp('cloud_cover'))) : 0;

    const hasRain =
      Number.isFinite(p00.precipitation) &&
      Number.isFinite(p01.precipitation) &&
      Number.isFinite(p10.precipitation) &&
      Number.isFinite(p11.precipitation);
    const precipitation = hasRain ? Math.max(0, bilerp('precipitation')) : 0;

    return {
      temperature_2m: bilerp('temperature_2m'),
      apparent_temperature: bilerp('apparent_temperature'),
      relative_humidity_2m: Math.round(bilerp('relative_humidity_2m')),
      wind_speed_10m: windSpeed,
      wind_direction_10m: Math.round(windDir),
      wind_gusts_10m: bilerp('wind_gusts_10m'),
      surface_pressure: bilerp('surface_pressure'),
      pressure_msl: pressureMsl,
      cloud_cover: cloudCover,
      precipitation,
      weather_code: nearest.weather_code,
      time: nearest.time
    };
  }

  // ==================== COLOR STOPS & PRECOMPUTED LUTS ====================
  const TEMP_STOPS = [
    [-5, [49, 46, 129]],
    [0, [37, 99, 235]],
    [6, [2, 132, 199]],
    [12, [13, 148, 136]],
    [18, [101, 163, 13]],
    [24, [234, 179, 8]],
    [30, [234, 88, 12]],
    [36, [220, 38, 38]]
  ];

  // Colorblind-safe thermal palette (Cividis / Viridis-inspired monotonic luminance)
  const TEMP_STOPS_CB = [
    [-5, [30, 34, 96]],
    [0, [48, 72, 138]],
    [6, [58, 114, 142]],
    [12, [68, 154, 134]],
    [18, [136, 182, 92]],
    [24, [218, 198, 62]],
    [30, [242, 150, 56]],
    [36, [216, 78, 72]]
  ];

  const GUST_STOPS = [
    [0, [37, 99, 235]],
    [10, [13, 148, 136]],
    [18, [101, 163, 13]],
    [26, [234, 179, 8]],
    [34, [234, 88, 12]],
    [45, [219, 39, 119]]
  ];

  const HUMID_STOPS = [
    [15, [217, 119, 6]],
    [35, [234, 179, 8]],
    [55, [22, 163, 74]],
    [75, [2, 132, 199]],
    [95, [67, 56, 202]]
  ];

  const FIRE_STOPS = [
    [1.0, [22, 163, 74]],
    [2.0, [234, 179, 8]],
    [3.0, [249, 115, 22]],
    [4.0, [220, 38, 38]],
    [5.0, [147, 51, 234]]
  ];

  const RAIN_STOPS = [
    [0.08, [56, 189, 248, 0]],
    [0.25, [56, 189, 248, 130]],
    [0.8, [37, 99, 235, 175]],
    [2.5, [79, 70, 229, 205]],
    [6.0, [147, 51, 234, 225]],
    [12.0, [219, 39, 119, 240]]
  ];

  function interpStops(stops, val, channels = 3) {
    if (val <= stops[0][0]) return stops[0][1];
    const last = stops[stops.length - 1];
    if (val >= last[0]) return last[1];
    for (let i = 0; i < stops.length - 1; i++) {
      const [x0, c0] = stops[i];
      const [x1, c1] = stops[i + 1];
      if (val >= x0 && val <= x1) {
        const f = (val - x0) / (x1 - x0);
        const out = new Array(channels);
        for (let k = 0; k < channels; k++) {
          out[k] = Math.round(c0[k] + (c1[k] - c0[k]) * f);
        }
        return out;
      }
    }
    return last[1];
  }

  function buildLut(stops, minV, maxV, steps, channels = 3) {
    const arr = new Uint8ClampedArray(steps * channels);
    for (let i = 0; i < steps; i++) {
      const val = minV + (i / (steps - 1)) * (maxV - minV);
      const col = interpStops(stops, val, channels);
      for (let k = 0; k < channels; k++) {
        arr[i * channels + k] = col[k];
      }
    }
    return { arr, minV, maxV, steps, channels };
  }

  const LUTS = {
    temp_std: buildLut(TEMP_STOPS, -10, 44, 541, 3),
    temp_cb: buildLut(TEMP_STOPS_CB, -10, 44, 541, 3),
    gusts: buildLut(GUST_STOPS, 0, 55, 276, 3),
    humidity: buildLut(HUMID_STOPS, 0, 100, 201, 3),
    fire: buildLut(FIRE_STOPS, 1, 5, 81, 3),
    rain: buildLut(RAIN_STOPS, 0, 15, 301, 4)
  };

  function sampleLut(lut, val) {
    const norm = Math.max(0, Math.min(1, (val - lut.minV) / (lut.maxV - lut.minV)));
    const idx = Math.round(norm * (lut.steps - 1)) * lut.channels;
    if (lut.channels === 4) {
      return [lut.arr[idx], lut.arr[idx + 1], lut.arr[idx + 2], lut.arr[idx + 3]];
    }
    return [lut.arr[idx], lut.arr[idx + 1], lut.arr[idx + 2]];
  }

  function sampleScalarLut(fieldMode, val, paletteMode = 'standard') {
    if (val == null || Number.isNaN(val)) return null;
    if (fieldMode === 'temp' || fieldMode === 'feels') {
      return sampleLut(paletteMode === 'colorblind' ? LUTS.temp_cb : LUTS.temp_std, val);
    }
    if (fieldMode === 'gusts') return sampleLut(LUTS.gusts, val);
    if (fieldMode === 'humidity') return sampleLut(LUTS.humidity, val);
    if (fieldMode === 'fire') return sampleLut(LUTS.fire, val);
    return null;
  }

  function tempToRgb(tempC, paletteMode = 'standard') {
    if (tempC == null || Number.isNaN(tempC)) return [107, 114, 128];
    return sampleLut(paletteMode === 'colorblind' ? LUTS.temp_cb : LUTS.temp_std, tempC);
  }

  function getTempColor(tempC, paletteMode = 'standard') {
    const [r, g, b] = tempToRgb(tempC, paletteMode);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function rainToRgba(mm) {
    if (mm == null || !Number.isFinite(mm) || mm < RAIN_STOPS[0][0]) return [0, 0, 0, 0];
    return sampleLut(LUTS.rain, mm);
  }

  const FIELD_LEGENDS = {
    temp: {
      titleKey: 'fieldTemp',
      gradient: 'linear-gradient(90deg, #2563eb 0%, #0284c7 20%, #0d9488 40%, #65a30d 60%, #eab308 78%, #ea580c 90%, #dc2626 100%)',
      gradientCb: 'linear-gradient(90deg, #30488a 0%, #3a728e 20%, #449a86 40%, #88b65c 60%, #dac63e 78%, #f29638 90%, #d84e48 100%)',
      ticksC: ['0°', '10°', '20°', '30°+'],
      ticksF: ['32°', '50°', '68°', '86°+']
    },
    feels: {
      titleKey: 'fieldFeels',
      gradient: 'linear-gradient(90deg, #2563eb 0%, #0284c7 20%, #0d9488 40%, #65a30d 60%, #eab308 78%, #ea580c 90%, #dc2626 100%)',
      gradientCb: 'linear-gradient(90deg, #30488a 0%, #3a728e 20%, #449a86 40%, #88b65c 60%, #dac63e 78%, #f29638 90%, #d84e48 100%)',
      ticksC: ['0°', '10°', '20°', '30°+'],
      ticksF: ['32°', '50°', '68°', '86°+']
    },
    gusts: {
      titleKey: 'fieldGusts',
      gradient: 'linear-gradient(90deg, #2563eb 0%, #0d9488 22%, #65a30d 42%, #eab308 62%, #ea580c 80%, #db2777 100%)',
      ticksKt: ['0', '15', '30', '45+']
    },
    humidity: {
      titleKey: 'fieldHumidity',
      gradient: 'linear-gradient(90deg, #d97706 0%, #eab308 25%, #16a34a 50%, #0284c7 75%, #4338ca 100%)',
      ticksRaw: ['15%', '40%', '65%', '95%']
    },
    fire: {
      titleKey: 'fieldFire',
      gradient: 'linear-gradient(90deg, #16a34a 0%, #eab308 25%, #f97316 50%, #dc2626 75%, #9333ea 100%)',
      ticksRaw: ['1 Low', '2', '3', '4', '5 Ext']
    }
  };

  const WIND_TIERS_LIGHT = [
    { maxKt: 5, color: '#0284c7', label: 'Calm' },
    { maxKt: 10, color: '#0d9488', label: 'Gentle' },
    { maxKt: 16, color: '#16a34a', label: 'Moderate' },
    { maxKt: 22, color: '#d97706', label: 'Fresh' },
    { maxKt: 30, color: '#ea580c', label: 'Strong' },
    { maxKt: Infinity, color: '#dc2626', label: 'Gale' }
  ];

  const WIND_TIERS_DARK = [
    { maxKt: 5, color: '#38bdf8', label: 'Calm' },
    { maxKt: 10, color: '#2dd4bf', label: 'Gentle' },
    { maxKt: 16, color: '#4ade80', label: 'Moderate' },
    { maxKt: 22, color: '#facc15', label: 'Fresh' },
    { maxKt: 30, color: '#fb923c', label: 'Strong' },
    { maxKt: Infinity, color: '#f87171', label: 'Gale' }
  ];

  const WIND_TIERS_CB = [
    { maxKt: 5, color: '#3b82f6', label: 'Calm' },
    { maxKt: 10, color: '#06b6d4', label: 'Gentle' },
    { maxKt: 16, color: '#eab308', label: 'Moderate' },
    { maxKt: 22, color: '#f97316', label: 'Fresh' },
    { maxKt: 30, color: '#ec4899', label: 'Strong' },
    { maxKt: Infinity, color: '#a855f7', label: 'Gale' }
  ];

  function getWindPalette(theme, paletteMode = 'standard') {
    if (paletteMode === 'colorblind') return WIND_TIERS_CB;
    return theme === 'dark' ? WIND_TIERS_DARK : WIND_TIERS_LIGHT;
  }

  function getWindColor(knots, theme = 'light', paletteMode = 'standard') {
    const palette = getWindPalette(theme, paletteMode);
    if (knots == null || Number.isNaN(knots)) return '#6b7280';
    const tier = palette.find((t) => knots < t.maxKt);
    return tier ? tier.color : palette[palette.length - 1].color;
  }

  // ==================== SEARCH, COORDS & NEAREST STATION ====================
  function _normText(str) {
    const I = global.METEOLAB_I18N;
    if (I && typeof I.greekToLatin === 'function') {
      return I.greekToLatin(str);
    }
    return String(str || '').toLowerCase();
  }

  function parseCoordinateQuery(q) {
    const str = String(q || '').trim();
    if (!str) return null;

    // Decimal: 37.8292, 23.8819 or 37.8292 23.8819
    const decMatch = str.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (decMatch) {
      const lat = Number(decMatch[1]);
      const lon = Number(decMatch[2]);
      if (lat >= 33 && lat <= 44 && lon >= 17 && lon <= 32) {
        return { lat, lon };
      }
    }

    // DMS: 37°49'N 23°52'E
    const dmsRe = /(\d{1,2})\s*[°\s]\s*(\d{1,2})(?:['′\s]+(\d{1,2}(?:\.\d+)?)["″]?)?\s*([NS])[\s,;]+(\d{1,3})\s*[°\s]\s*(\d{1,2})(?:['′\s]+(\d{1,2}(?:\.\d+)?)["″]?)?\s*([EW])/i;
    const dms = str.match(dmsRe);
    if (dms) {
      let lat = Number(dms[1]) + Number(dms[2]) / 60 + (dms[3] ? Number(dms[3]) / 3600 : 0);
      let lon = Number(dms[5]) + Number(dms[6]) / 60 + (dms[7] ? Number(dms[7]) / 3600 : 0);
      if (dms[4].toUpperCase() === 'S') lat = -lat;
      if (dms[8].toUpperCase() === 'W') lon = -lon;
      if (lat >= 33 && lat <= 44 && lon >= 17 && lon <= 32) {
        return { lat, lon };
      }
    }
    return null;
  }

  function _fuzzySubsequence(needle, haystack) {
    if (needle.length < 3) return false;
    let ni = 0;
    for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
      if (haystack[hi] === needle[ni]) ni++;
    }
    return ni === needle.length;
  }

  function searchLocalPlaces(query, stations = GREECE_STATIONS, lang = 'en') {
    const qNorm = _normText(query.trim());
    if (qNorm.length < 2) return [];
    const tokens = qNorm.split(/\s+/).filter(Boolean);

    const results = [];

    // 1. Curated places
    GREECE_PLACES.forEach((place) => {
      const haystack = _normText(`${place.name} ${place.area} ${place.category} ${place.aliases.join(' ')}`);
      const exactMatch = tokens.every((t) => haystack.includes(t));
      const fuzzyMatch = !exactMatch && tokens.length === 1 && _fuzzySubsequence(qNorm, _normText(place.name));
      if (!exactMatch && !fuzzyMatch) return;

      let score = exactMatch ? 3 : 1;
      if (_normText(place.name).startsWith(qNorm)) score += 5;
      if (place.aliases.some((a) => _normText(a) === qNorm || _normText(a).startsWith(qNorm))) score += 4;
      results.push({
        name: place.name,
        subtitle: place.area,
        category: place.category,
        lat: place.lat,
        lon: place.lon,
        source: 'local',
        score
      });
    });

    // 2. Weather stations
    (stations || GREECE_STATIONS).forEach((st) => {
      const displayName = lang === 'el' && st.nameEl ? st.nameEl : st.name;
      const haystack = _normText(`${st.name} ${st.nameEl || ''} ${st.region} station`);
      if (!tokens.every((t) => haystack.includes(t))) return;
      let score = 2.5;
      if (_normText(displayName).startsWith(qNorm) || _normText(st.name).startsWith(qNorm)) score += 4;
      results.push({
        name: displayName,
        subtitle: `${st.region} · ${st.elevation}m`,
        category: 'Station',
        stationId: st.id,
        lat: st.lat,
        lon: st.lon,
        source: 'station',
        score
      });
    });

    return results.sort((a, b) => b.score - a.score).slice(0, 7);
  }

  function findNearestStation(lat, lon, stations = GREECE_STATIONS) {
    let best = null;
    let bestDist = Infinity;
    stations.forEach((st) => {
      const d = haversineKm(lat, lon, st.lat, st.lon);
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    });
    if (!best) return null;
    const brg = bearingDeg(lat, lon, best.lat, best.lon);
    return {
      station: best,
      distKm: bestDist,
      bearing: Math.round(brg),
      compass: degreesToCompass(brg)
    };
  }

  // ==================== UNIT CONVERTERS & FORMATTERS ====================
  function formatForecastOffset(stepIndex) {
    if (stepIndex <= 0) return 'Now';
    return `+${stepIndex}h`;
  }

  function convertTemp(tempC, unit = 'C') {
    if (tempC == null || Number.isNaN(tempC)) return null;
    return unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
  }

  function formatTemp(tempC, unit = 'C', decimals = 1) {
    const v = convertTemp(tempC, unit);
    if (v == null) return '--';
    return `${v.toFixed(decimals)}°${unit}`;
  }

  function convertWind(knots, unit) {
    if (knots == null || Number.isNaN(knots)) return null;
    if (unit === 'kmh') return knots * KNOTS_TO_KMH;
    if (unit === 'ms') return knots * KNOTS_TO_MS;
    if (unit === 'mph') return knots * KNOTS_TO_MPH;
    if (unit === 'bf') return getBeaufort(knots).scale;
    return knots;
  }

  function getWindUnitLabel(unit) {
    if (unit === 'kmh') return 'km/h';
    if (unit === 'ms') return 'm/s';
    if (unit === 'mph') return 'mph';
    if (unit === 'bf') return 'Bf';
    return 'kt';
  }

  function formatWind(knots, unit, includeUnit = true) {
    if (knots == null || Number.isNaN(knots)) return '--';
    if (unit === 'bf') {
      const bf = getBeaufort(knots).scale;
      return includeUnit ? `${bf} Bf` : String(bf);
    }
    const value = convertWind(knots, unit);
    const numStr = value.toFixed(1);
    if (!includeUnit) return numStr;
    return `${numStr} ${getWindUnitLabel(unit)}`;
  }

  function formatPressure(hpa, unit = 'hpa') {
    if (hpa == null || Number.isNaN(hpa)) return '--';
    if (unit === 'inhg') return `${(hpa * 0.02953).toFixed(2)} inHg`;
    if (unit === 'mmhg') return `${Math.round(hpa * 0.750062)} mmHg`;
    return `${Math.round(hpa)} hPa`;
  }

  function formatRain(mm, unit = 'mm') {
    if (mm == null || Number.isNaN(mm)) return '--';
    if (unit === 'in') return `${(mm / 25.4).toFixed(2)} in/h`;
    return `${mm.toFixed(1)} mm/h`;
  }

  function formatDistance(km, unit = 'km') {
    if (km == null || Number.isNaN(km)) return '--';
    if (unit === 'nm') return `${(km * 0.539957).toFixed(1)} nm`;
    return `${km.toFixed(1)} km`;
  }

  function degreesToCompass(deg) {
    if (deg == null || Number.isNaN(deg)) return '--';
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
    return dirs[idx];
  }

  function getFlowAngle(fromDeg) {
    if (fromDeg == null || Number.isNaN(fromDeg)) return 0;
    return (fromDeg + 180) % 360;
  }

  function getBeaufort(knots) {
    if (knots == null || Number.isNaN(knots)) return { scale: '--', label: '--', key: 'bf0' };
    const table = [
      [1, 0, 'Calm', 'bf0'],
      [4, 1, 'Light Air', 'bf1'],
      [7, 2, 'Light Breeze', 'bf2'],
      [11, 3, 'Gentle Breeze', 'bf3'],
      [17, 4, 'Moderate Breeze', 'bf4'],
      [22, 5, 'Fresh Breeze', 'bf5'],
      [28, 6, 'Strong Breeze', 'bf6'],
      [34, 7, 'Near Gale', 'bf7'],
      [41, 8, 'Gale', 'bf8'],
      [48, 9, 'Strong Gale', 'bf9'],
      [56, 10, 'Storm', 'bf10'],
      [64, 11, 'Violent Storm', 'bf11'],
      [Infinity, 12, 'Hurricane Force', 'bf12']
    ];
    const row = table.find((r) => knots < r[0]);
    return { scale: row[1], label: row[2], key: row[3] };
  }

  function getWmoInfo(code, lang = 'en') {
    const I = global.METEOLAB_I18N;
    const t = (k, v) => (I ? I.t(lang, k, v) : k);
    if (code == null) return { label: t('wmoUnknown', { code: '?' }), icon: '•' };
    if (code === 0) return { label: t('wmo0'), icon: '☀' };
    if (code === 1) return { label: t('wmo1'), icon: '🌤' };
    if (code === 2) return { label: t('wmo2'), icon: '⛅' };
    if (code === 3) return { label: t('wmo3'), icon: '☁' };
    if (code === 45 || code === 48) return { label: t('wmo45'), icon: '🌫' };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: t('wmo51'), icon: '🌦' };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: t('wmo61'), icon: '🌧' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: t('wmo71'), icon: '❄' };
    if ([95, 96, 99].includes(code)) return { label: t('wmo95'), icon: '⛈' };
    return { label: t('wmoUnknown', { code }), icon: '•' };
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function bearingDeg(lat1, lon1, lat2, lon2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
    const x =
      Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  // ==================== OFFLINE SYNOPTIC MELTEMI DEMO GENERATOR ====================
  function synthesizePointSeries(lat, lon, elevation = 20, baseDate = new Date()) {
    const series = [];
    const baseMs = baseDate.getTime();
    for (let h = 0; h < FORECAST_STEPS; h++) {
      const dt = new Date(baseMs + h * 3600000);
      const localHour = (dt.getUTCHours() + 2) % 24;
      const diurnal = Math.sin(((localHour - 9) / 24) * Math.PI * 2);

      // North-South thermal gradient + altitude cooling
      const baseTemp = 26.5 - (lat - 35.0) * 0.72 + diurnal * 4.6 - (elevation * 0.0062);
      const temp = Number(baseTemp.toFixed(1));

      // Aegean Meltemi wind channeling (strongest around Cyclades 36.5-38N, 24.5-26.5E)
      const aegeanJet = Math.exp(-Math.pow((lon - 25.3) / 1.9, 2)) * Math.exp(-Math.pow((lat - 37.3) / 2.2, 2));
      const windKt = Number(Math.max(3, 8.5 + aegeanJet * 18.5 + Math.sin(h * 0.35 + lon) * 2.2).toFixed(1));
      const gustKt = Number((windKt * 1.38 + 2.1).toFixed(1));
      const windDir = Math.round((18 + (lon - 24.0) * 4.5 + Math.sin(lat + h * 0.15) * 9 + 360) % 360);

      // Synoptic Balkans High (NW) to Anatolian Low (SE) pressure gradient
      const pressureMsl = Number(
        (1015.5 + (lat - 38.0) * 1.15 - (lon - 24.0) * 0.85 + Math.sin(h * 0.25) * 1.1).toFixed(1)
      );
      const surfacePressure = Number((pressureMsl * Math.exp(-elevation / 8400)).toFixed(1));

      // Dry Aegean vs moister Ionian / NW mountains
      const rh = Math.round(Math.max(24, Math.min(92, 54 - (lon - 22.0) * 2.1 - diurnal * 13 + (lat > 39.5 ? 10 : 0))));
      const feels = Number((temp + (windKt > 16 ? -1.4 : 0.6) + (rh > 68 ? 1.2 : 0)).toFixed(1));

      // Localized afternoon convective clouds/rain in NW mountains
      const nwCell = Math.exp(-Math.pow((lat - 40.3) / 1.3, 2) - Math.pow((lon - 21.3) / 1.4, 2));
      const afternoonBoost = localHour >= 13 && localHour <= 19 ? 1.0 : 0.25;
      const cloudCover = Math.round(Math.max(0, Math.min(100, 10 + nwCell * 72 * afternoonBoost + Math.sin(lat * 2 + h * 0.2) * 10)));
      const precip = nwCell > 0.45 && afternoonBoost > 0.5 && (h % 24 >= 14 && h % 24 <= 18) ? Number((nwCell * 3.4).toFixed(1)) : 0;

      const wmo = precip >= 1.5 ? 80 : precip > 0.1 ? 51 : cloudCover > 75 ? 3 : cloudCover > 40 ? 2 : cloudCover > 18 ? 1 : 0;

      const athensIso = new Date(dt.getTime() + 2 * 3600000).toISOString().slice(0, 16);
      series.push({
        time: athensIso,
        temperature_2m: temp,
        apparent_temperature: feels,
        relative_humidity_2m: rh,
        wind_speed_10m: windKt,
        wind_direction_10m: windDir,
        wind_gusts_10m: gustKt,
        surface_pressure: surfacePressure,
        pressure_msl: pressureMsl,
        cloud_cover: cloudCover,
        precipitation: precip,
        weather_code: wmo
      });
    }
    return series;
  }

  function populateDemoDataset(anchorPoints, stations, baseDate = new Date()) {
    anchorPoints.forEach((pt) => {
      pt.series = synthesizePointSeries(pt.lat, pt.lon, 25, baseDate);
    });
    stations.forEach((st) => {
      st.series = synthesizePointSeries(st.lat, st.lon, st.elevation || 20, baseDate);
    });
  }

  global.METEOLAB_DATA = {
    GREECE_CENTER,
    GREECE_ZOOM,
    GREECE_FIT_BOUNDS,
    GREECE_MAX_BOUNDS,
    ATTICA_CENTER,
    REGIONS,
    KNOTS_TO_KMH,
    KNOTS_TO_MS,
    KNOTS_TO_MPH,
    FORECAST_STEPS,
    FIELD_CONFIG,
    GREECE_STATIONS,
    GREECE_PLACES,
    ATTICA_PLACES,
    WIND_TIERS_LIGHT,
    WIND_TIERS_DARK,
    WIND_TIERS_CB,
    FIELD_LEGENDS,
    generateAnchorPoints,
    interpolateScalarField,
    interpolateTempOnly,
    interpolatePressureOnly,
    interpolateCloudOnly,
    interpolateRainOnly,
    interpolateFieldValue,
    interpolateAnchorGrid,
    sampleScalarLut,
    tempToRgb,
    getTempColor,
    rainToRgba,
    getWindPalette,
    getWindColor,
    parseCoordinateQuery,
    searchLocalPlaces,
    findNearestStation,
    formatForecastOffset,
    convertTemp,
    formatTemp,
    convertWind,
    getWindUnitLabel,
    formatWind,
    formatPressure,
    formatRain,
    formatDistance,
    degreesToCompass,
    getFlowAngle,
    getBeaufort,
    getWmoInfo,
    haversineKm,
    bearingDeg,
    synthesizePointSeries,
    populateDemoDataset
  };
})(window);
