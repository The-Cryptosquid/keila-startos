import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.40.2:1',
  releaseNotes: {
    en_US: `Packaging update; Keila itself stays at 0.40.2.

- Requires StartOS 0.4.3 or later
- Contact import and export errors are shown in your language
- Stopping the service no longer waits for a health check in progress`,
    es_ES: `Actualización del paquete; Keila sigue en la versión 0.40.2.

- Requiere StartOS 0.4.3 o posterior
- Los errores al importar y exportar contactos se muestran en tu idioma
- Detener el servicio ya no espera a que termine una comprobación de estado en curso`,
    de_DE: `Paketaktualisierung; Keila selbst bleibt bei 0.40.2.

- Erfordert StartOS 0.4.3 oder neuer
- Fehler beim Import und Export von Kontakten werden in Ihrer Sprache angezeigt
- Das Stoppen des Dienstes wartet nicht mehr auf eine laufende Zustandsprüfung`,
    pl_PL: `Aktualizacja pakietu; sam Keila pozostaje w wersji 0.40.2.

- Wymaga StartOS 0.4.3 lub nowszego
- Błędy importu i eksportu kontaktów są wyświetlane w Twoim języku
- Zatrzymanie usługi nie czeka już na trwające sprawdzanie stanu`,
    fr_FR: `Mise à jour du paquet ; Keila reste en version 0.40.2.

- Nécessite StartOS 0.4.3 ou version ultérieure
- Les erreurs d'importation et d'exportation des contacts s'affichent dans votre langue
- L'arrêt du service n'attend plus la fin d'une vérification d'état en cours`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
