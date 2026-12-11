import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.40.2:4',
  releaseNotes: {
    en_US: `Keila itself stays at 0.40.2.

- **File Storage** can now keep the Keila folder for contact imports and exports in a shared volume: a folder on the server, an attached drive or a network share, with no file-manager service needed. Grant the volume to Keila with Read/write access on Keila's **Shared Volumes** page, then choose it in **File Storage**. NextExplorer, FileBrowser Quantum and Nextcloud work as before.
- Safer shared volumes, after Start9's review: choosing a volume that is offline no longer replaces your working File Storage choice; links on the volume are not followed; and an export never overwrites an existing file.`,
    es_ES: `Keila sigue en la versión 0.40.2.

- **Almacenamiento de archivos** ahora puede guardar la carpeta Keila para importar y exportar contactos en un volumen compartido: una carpeta del servidor, una unidad conectada o una carpeta compartida en red, sin necesidad de un servicio de gestión de archivos. Concede el volumen a Keila con acceso de Lectura/escritura en la página **Volúmenes compartidos** de Keila y elígelo en **Almacenamiento de archivos**. NextExplorer, FileBrowser Quantum y Nextcloud funcionan como antes.
- Volúmenes compartidos más seguros, tras la revisión de Start9: elegir un volumen desconectado ya no sustituye la opción de **Almacenamiento de archivos** que funcionaba; no se siguen los enlaces del volumen, y una exportación nunca sobrescribe un archivo existente.`,
    de_DE: `Keila selbst bleibt bei 0.40.2.

- **Dateispeicher** kann den Keila-Ordner für Kontaktimporte und -exporte jetzt in einem freigegebenen Volume ablegen: einem Ordner auf dem Server, einem angeschlossenen Laufwerk oder einer Netzwerkfreigabe, ganz ohne Dateiverwaltungsdienst. Gib das Volume auf Keilas Seite **Freigegebene Volumes** mit Lesen/Schreiben für Keila frei und wähle es dann in **Dateispeicher**. NextExplorer, FileBrowser Quantum und Nextcloud funktionieren wie bisher.
- Sicherere freigegebene Volumes nach dem Review von Start9: Die Wahl eines Volumes, das offline ist, ersetzt die funktionierende Einstellung in **Dateispeicher** nicht mehr; Links auf dem Volume werden nicht verfolgt, und ein Export überschreibt nie eine vorhandene Datei.`,
    pl_PL: `Sam Keila pozostaje w wersji 0.40.2.

- **Przechowywanie plików** może teraz trzymać folder Keila do importu i eksportu kontaktów w woluminie współdzielonym: folderze na serwerze, podłączonym dysku lub udziale sieciowym, bez usługi do zarządzania plikami. Udostępnij wolumin usłudze Keila z dostępem Odczyt/zapis na stronie **Woluminy współdzielone** usługi Keila, a potem wybierz go w **Przechowywanie plików**. NextExplorer, FileBrowser Quantum i Nextcloud działają jak dotąd.
- Bezpieczniejsze woluminy współdzielone po przeglądzie Start9: wybranie woluminu, który jest offline, nie zastępuje już działającego ustawienia **Przechowywanie plików**; linki na woluminie nie są śledzone, a eksport nigdy nie nadpisuje istniejącego pliku.`,
    fr_FR: `Keila reste en version 0.40.2.

- **Stockage de fichiers** peut désormais placer le dossier Keila des imports et exports de contacts dans un volume partagé : un dossier du serveur, un disque connecté ou un partage réseau, sans service de gestion de fichiers. Accordez le volume à Keila avec l'accès Lecture/écriture sur la page **Volumes partagés** de Keila, puis choisissez-le dans **Stockage de fichiers**. NextExplorer, FileBrowser Quantum et Nextcloud fonctionnent comme avant.
- Volumes partagés plus sûrs, après la revue de Start9 : choisir un volume hors ligne ne remplace plus le choix de **Stockage de fichiers** qui fonctionnait ; les liens du volume ne sont pas suivis, et un export n'écrase jamais un fichier existant.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
