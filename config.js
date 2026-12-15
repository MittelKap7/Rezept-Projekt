// Verbindung zur gemeinsamen Datenbank (Supabase).
// "url" und "key" (publishable / anon key) sind öffentlich und dürfen hier stehen.
// Den geheimen Key ("secret" bzw. "service_role") NIE hier eintragen!
// Bleiben url und key leer, speichert die App alles nur auf dem jeweiligen Gerät.
window.CONFIG = {
  url: '',
  key: '',
  // Interne Endung für die Benutzernamen. Es wird nie eine E-Mail verschickt.
  domain: 'rezepte-familie.de'
};
