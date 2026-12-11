import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.40.2:3',
  releaseNotes: {
    en_US: `Keila itself stays at 0.40.2.

- **File Storage** can now keep the Keila folder for contact imports and exports in a shared volume: a folder on the server, an attached drive or a network share, with no file-manager service needed. Grant the volume to Keila with Read/write access on Keila's **Shared Volumes** page, then choose it in **File Storage**. NextExplorer, FileBrowser Quantum and Nextcloud work as before.`,
    es_ES: `Keila sigue en la versión 0.40.2.

- **Almacenamiento de archivos** ahora puede guardar la carpeta Keila para importar y exportar contactos en un volumen compartido: una carpeta del servidor, una unidad conectada o una carpeta compartida en red, sin necesidad de un servicio de gestión de archivos. Concede el volumen a Keila con acceso de Lectura/escritura en la página **Volúmenes compartidos** de Keila y elígelo en **Almacenamiento de archivos**. NextExplorer, FileBrowser Quantum y Nextcloud funcionan como antes.`,
    de_DE: `Keila selbst bleibt bei 0.40.2.

- **Dateispeicher** kann den Keila-Ordner für Kontaktimporte und -exporte jetzt in einem freigegebenen Volume ablegen: einem Ordner auf dem Server, einem angeschlossenen Laufwerk oder einer Netzwerkfreigabe, ganz ohne Dateiverwaltungsdienst. Gib das Volume auf Keilas Seite **Freigegebene Volumes** mit Lesen/Schreiben für Keila frei und wähle es dann in **Dateispeicher**. NextExplorer, FileBrowser Quantum und Nextcloud funktionieren wie bisher.`,
    pl_PL: `Sam Keila pozostaje w wersji 0.40.2.

- **Przechowywanie plików** może teraz trzymać folder Keila do importu i eksportu kontaktów w woluminie współdzielonym: folderze na serwerze, podłączonym dysku lub udziale sieciowym, bez usługi do zarządzania plikami. Udostępnij wolumin usłudze Keila z dostępem Odczyt/zapis na stronie **Woluminy współdzielone** usługi Keila, a potem wybierz go w **Przechowywanie plików**. NextExplorer, FileBrowser Quantum i Nextcloud działają jak dotąd.`,
    fr_FR: `Keila reste en version 0.40.2.

- **Stockage de fichiers** peut désormais placer le dossier Keila des imports et exports de contacts dans un volume partagé : un dossier du serveur, un disque connecté ou un partage réseau, sans service de gestion de fichiers. Accordez le volume à Keila avec l'accès Lecture/écriture sur la page **Volumes partagés** de Keila, puis choisissez-le dans **Stockage de fichiers**. NextExplorer, FileBrowser Quantum et Nextcloud fonctionnent comme avant.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
