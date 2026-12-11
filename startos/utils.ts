import { manifest as filebrowserManifest } from 'filebrowser-quantum-startos/startos/manifest'
import { manifest as nextcloudManifest } from 'nextcloud-startos/startos/manifest'
import { manifest as nextexplorerManifest } from 'nextexplorer-startos/startos/manifest'
import { T } from '@start9labs/start-sdk'
import { execFile } from 'node:child_process'
import { createHash } from 'crypto'
import { promisify } from 'node:util'
import { FileService, Store } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'

export const uiPort = 4000
export const uiHostId = 'ui'
export const uiInterfaceId = 'ui'

export const postgresPort = 5432
export const postgresUser = 'keila'
export const postgresDb = 'keila'
export const postgresMount = '/var/lib/postgresql'

export const keilaBin = '/opt/app/bin/keila'
export const uploadsPath = '/opt/app/uploads'
export const assetsPath = '/opt/startos'
const filesMount = '/mnt/files'

// The folder Keila keeps in the selected file service. In NextExplorer it is a
// location of its own, so Nextcloud's External Storage shows it too.
export const filesFolder = 'Keila'
const sharedFolder = `${filesMount}/${filesFolder}`
// Matches NextExplorer and FileBrowser Quantum.
const sharedOwner = 1000
const runFile = promisify(execFile)

export const keilaMounts = sdk.Mounts.of()
  .mountVolume({
    volume: sdk.volumes.uploads,
    subpath: null,
    mountpoint: uploadsPath,
    readonly: false,
  })
  .mountAssets({ subpath: null, mountpoint: assetsPath })

/**
 * Environment every `bin/keila` invocation needs. Keila's runtime config halts
 * without a database, a secret key and a system mailer, even for `eval`, so the
 * mailer here is a placeholder; main.ts replaces it with the real one.
 */
export const baseEnv = (store: Store): Record<string, string> => {
  if (!store.postgresPassword || !store.secretKeyBase) {
    throw new Error(i18n('Internal secrets are missing from store.json'))
  }
  return {
    DB_URL: `postgres://${postgresUser}:${store.postgresPassword}@127.0.0.1:${postgresPort}/${postgresDb}`,
    SECRET_KEY_BASE: store.secretKeyBase,
    USER_CONTENT_DIR: uploadsPath,
    HASHID_SALT: hashidSalt(store.secretKeyBase),
    DISABLE_UPDATE_CHECKS: 'true',
    ...placeholderMailer(store.adminEmail),
  }
}

/**
 * Exactly the salt Keila derives when HASHID_SALT is unset
 * (`:crypto.hash(:sha256, SECRET_KEY_BASE <> "hashid_salt") |> Base.url_encode64()`,
 * padded), set explicitly only to silence its startup warning. Any other value
 * would change every project and form id, breaking embedded forms.
 */
export const hashidSalt = (secretKeyBase: string) =>
  createHash('sha256')
    .update(secretKeyBase + 'hashid_salt')
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

/** A mailer that accepts the config and delivers nothing (nothing listens on port 25). */
export const placeholderMailer = (from: string): Record<string, string> => ({
  MAILER_SMTP_HOST: '127.0.0.1',
  MAILER_SMTP_PORT: '25',
  MAILER_SMTP_AUTH_METHOD: 'none',
  MAILER_SMTP_TLS_MODE: 'none',
  MAILER_SMTP_FROM_EMAIL: from,
})

/** `Name <user@example.com>` → `user@example.com`; Keila wants a bare address. */
export const bareEmail = (from: string) =>
  (from.match(/<([^>]+)>/)?.[1] ?? from).trim()

export const evalScript = (script: string): [string, ...string[]] => [
  keilaBin,
  'eval',
  `Code.eval_file("${assetsPath}/${script}")`,
]

type PackageService = Exclude<FileService, 'none' | 'shared'>
type FileStorage = Store['fileStorage']
type SharedSelection = Pick<FileStorage, 'sharedVolumeId' | 'sharedVolumeName'>
type TempContainer = Parameters<
  Parameters<typeof sdk.SubContainer.withTemp>[4]
>[0]

type ContactsFolder = {
  path: string
  location: string
  /** Exported files must use this UID. Null leaves metadata unchanged. */
  owner: number | null
}

const owners: Record<PackageService, number> = {
  // NextExplorer and FileBrowser Quantum own their data as uid 1000,
  // Nextcloud as www-data (uid 33 in its Debian-based image).
  nextexplorer: 1000,
  filebrowser: 1000,
  nextcloud: 33,
}

const fileServiceNames: Record<PackageService, string> = {
  nextexplorer: 'NextExplorer',
  filebrowser: 'FileBrowser Quantum',
  nextcloud: 'Nextcloud',
}

const folderLocation = (
  service: PackageService,
  nextcloudUser: string | null,
) => {
  if (service === 'nextexplorer')
    return i18n('the ${folder} location in NextExplorer', {
      folder: filesFolder,
    })
  if (service === 'filebrowser')
    return i18n('the ${folder} folder in FileBrowser Quantum', {
      folder: filesFolder,
    })
  return i18n("the ${folder} folder in ${user}'s Nextcloud files", {
    folder: filesFolder,
    user: nextcloudUser ?? '',
  })
}

const sharedFolderLocation = (volume: string) =>
  i18n('the ${folder} folder in the shared volume ${volume}', {
    folder: filesFolder,
    volume,
  })

async function sharedVolumeGrant(
  effects: T.Effects,
  { sharedVolumeId, sharedVolumeName }: SharedSelection,
): Promise<{ grant: T.GrantedSharedVolume } | { problem: string }> {
  if (!sharedVolumeId) {
    return {
      problem: i18n('Run the File Storage action and choose a shared volume.'),
    }
  }
  const grant = (await sdk.getSharedVolumes(effects).once()).find(
    (v) => v.id === sharedVolumeId,
  )
  if (!grant) {
    return {
      problem: i18n(
        "The shared volume ${volume} is no longer granted to Keila. Grant it again on Keila's Shared Volumes page in StartOS, or choose another place with the File Storage action.",
        { volume: sharedVolumeName ?? sharedVolumeId },
      ),
    }
  }
  if (grant.readonly) {
    return {
      problem: i18n(
        "Keila has read-only access to the shared volume ${volume}, but exports need to write to it. Grant it Read/write access on Keila's Shared Volumes page in StartOS.",
        { volume: grant.name },
      ),
    }
  }
  return { grant }
}

const offlineMessage = (volume: string) =>
  i18n(
    'The shared volume ${volume} is offline. Reconnect its drive or network share; imports and exports work again once it is back.',
    { volume },
  )

// Shared-volume checks and actions must not traverse symlinks on the volume.
async function mountSharedFiles(
  sub: TempContainer,
  grant: T.GrantedSharedVolume,
  readonly: boolean,
): Promise<boolean> {
  const mounted = await sub.tryMountSharedVolume({
    id: grant.id,
    mountpoint: filesMount,
    subpath: null,
    readonly,
  })
  if (mounted.kind === 'unavailable') return false

  const target = sub.subpath(filesMount)
  const options = readonly
    ? 'remount,bind,ro=recursive,nosymfollow=recursive'
    : 'remount,bind,nosymfollow=recursive'
  await runFile('mount', ['--internal-only', '-o', options, '--target', target])
  const { stdout } = await runFile('findmnt', [
    '--uniq',
    '--noheadings',
    '--raw',
    '--output',
    'VFS-OPTIONS',
    '--mountpoint',
    target,
  ])
  const flags = stdout.trim().split(',')
  if (
    !flags.includes('nosymfollow') ||
    !flags.includes(readonly ? 'ro' : 'rw')
  ) {
    throw new Error(`Unexpected shared volume mount flags at ${target}`)
  }
  return true
}

/** Prepares the shared contacts folder before running the callback. */
export async function withSharedFileStorage<R>(
  effects: T.Effects,
  storage: SharedSelection,
  name: string,
  fn: (
    sub: TempContainer,
    folder: ContactsFolder & { volumeName: string },
  ) => Promise<R>,
): Promise<R> {
  const found = await sharedVolumeGrant(effects, storage)
  if ('problem' in found) throw new Error(found.problem)
  const { grant } = found
  const owner = grant.kind === 'network' ? null : sharedOwner
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'keila' },
    keilaMounts,
    name,
    async (sub) => {
      if (!(await mountSharedFiles(sub, grant, false))) {
        throw new Error(offlineMessage(grant.name))
      }
      await sub.execFail(['mkdir', '-p', sharedFolder], { user: 'root' })
      if (owner !== null) {
        await sub.execFail(['chown', `${owner}:${owner}`, sharedFolder], {
          user: 'root',
        })
      }
      return fn(sub, {
        path: sharedFolder,
        location: sharedFolderLocation(grant.name),
        owner,
        volumeName: grant.name,
      })
    },
  )
}

/** Prepares the selected contacts folder in a temporary Keila container. */
export async function withFileStorage<R>(
  effects: T.Effects,
  storage: FileStorage,
  name: string,
  fn: (sub: TempContainer, folder: ContactsFolder) => Promise<R>,
): Promise<R> {
  const { service, nextcloudUser } = storage
  if (service === 'none') {
    throw new Error(
      i18n(
        'No file storage is selected. Run the File Storage action to choose where to keep the Keila folder.',
      ),
    )
  }
  if (service === 'shared') {
    return withSharedFileStorage(effects, storage, name, fn)
  }
  if (!(await sdk.getInstalledPackages(effects)).includes(service)) {
    throw new Error(
      i18n(
        '${service} is not installed. Install it, or choose another service with the File Storage action.',
        { service: fileServiceNames[service] },
      ),
    )
  }

  let mounts = keilaMounts
  if (service === 'nextexplorer') {
    // NextExplorer's own action creates the location (owned by uid 1000), and
    // treats an existing one as success when a dependent asks.
    await sdk.action.run({
      effects,
      packageId: 'nextexplorer',
      actionId: 'add-location',
      input: ({ value }: { value: Record<string, unknown> | null }) => ({
        ...value,
        name: filesFolder,
      }),
    })
    mounts = mounts.mountDependency<typeof nextexplorerManifest>({
      dependencyId: 'nextexplorer',
      volumeId: 'data',
      subpath: filesFolder,
      mountpoint: filesMount,
      readonly: false,
    })
  } else if (service === 'filebrowser') {
    mounts = mounts.mountDependency<typeof filebrowserManifest>({
      dependencyId: 'filebrowser',
      volumeId: 'data',
      subpath: filesFolder,
      mountpoint: filesMount,
      readonly: false,
    })
  } else {
    if (!nextcloudUser) {
      throw new Error(
        i18n('Run the File Storage action and enter your Nextcloud username.'),
      )
    }
    const userFiles = `data/${nextcloudUser}/files`
    // A read-only mount of a missing subpath fails, so this proves the user
    // exists before the read-write mount below could create a stray folder.
    await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'keila' },
      sdk.Mounts.of().mountDependency<typeof nextcloudManifest>({
        dependencyId: 'nextcloud',
        volumeId: 'nextcloud',
        subpath: userFiles,
        mountpoint: filesMount,
        readonly: true,
      }),
      'nextcloud-user-check',
      async () => null,
    ).catch(() => {
      throw new Error(
        i18n(
          'Nextcloud has no files for a user named ${user}. Check the username in the File Storage action; it is the login name, not the display name.',
          { user: nextcloudUser },
        ),
      )
    })
    mounts = mounts.mountDependency<typeof nextcloudManifest>({
      dependencyId: 'nextcloud',
      volumeId: 'nextcloud',
      subpath: `${userFiles}/${filesFolder}`,
      mountpoint: filesMount,
      readonly: false,
    })
  }

  const owner = owners[service]
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'keila' },
    mounts,
    name,
    async (sub) => {
      await sub.execFail(['chown', `${owner}:${owner}`, filesMount], {
        user: 'root',
      })
      return fn(sub, {
        path: filesMount,
        location: folderLocation(service, nextcloudUser),
        owner,
      })
    },
  )
}

/** Run `fn` with `subpath` of a file service's volume mounted read-only; `null` if it does not exist. */
async function peekFolder<R>(
  effects: T.Effects,
  service: PackageService,
  subpath: string,
  fn: (sub: TempContainer) => Promise<R>,
): Promise<R | null> {
  // A read-only mount of a missing subpath fails instead of creating it, so
  // looking never leaves a folder behind.
  const mounts =
    service === 'nextexplorer'
      ? sdk.Mounts.of().mountDependency<typeof nextexplorerManifest>({
          dependencyId: 'nextexplorer',
          volumeId: 'data',
          subpath,
          mountpoint: filesMount,
          readonly: true,
        })
      : service === 'filebrowser'
        ? sdk.Mounts.of().mountDependency<typeof filebrowserManifest>({
            dependencyId: 'filebrowser',
            volumeId: 'data',
            subpath,
            mountpoint: filesMount,
            readonly: true,
          })
        : sdk.Mounts.of().mountDependency<typeof nextcloudManifest>({
            dependencyId: 'nextcloud',
            volumeId: 'nextcloud',
            subpath,
            mountpoint: filesMount,
            readonly: true,
          })
  let mounted = false
  try {
    return await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'keila' },
      mounts,
      'file-storage-check',
      async (sub) => {
        mounted = true
        return fn(sub)
      },
    )
  } catch (e) {
    if (!mounted) return null
    throw e
  }
}

export const folderReadyMessage = (location: string) =>
  i18n('Imports and exports use ${location}', { location })

const missingFolderFailure = (
  location: string,
  service: string,
): T.NamedHealthCheckResultKindInput => ({
  result: 'failure',
  message: i18n(
    'Keila cannot find ${location}. Run the File Storage action again to create it.',
    { location, folder: filesFolder, service },
  ),
})

const invalidFolderFailure = (
  location: string,
  service: string,
): T.NamedHealthCheckResultKindInput => ({
  result: 'failure',
  message: i18n(
    'Keila expected ${location} to be a directory. Move the file or link in ${service}, then run the File Storage action again.',
    { location, folder: filesFolder, service },
  ),
})

/** Read-only check of the selected contacts folder. */
export async function checkFileStorage(
  effects: T.Effects,
  store: Store,
): Promise<T.NamedHealthCheckResultKindInput> {
  const { service, nextcloudUser } = store.fileStorage
  if (service === 'none') {
    return {
      result: 'disabled',
      message: i18n(
        'No file storage is selected, so Import Contacts and Export Contacts cannot run. Choose a location with the File Storage action.',
      ),
    }
  }
  if (service === 'shared') return checkSharedVolume(effects, store.fileStorage)
  const name = fileServiceNames[service]
  if (!(await sdk.getInstalledPackages(effects)).includes(service)) {
    return {
      result: 'failure',
      message: i18n(
        '${service} is not installed. Install it, or choose another service with the File Storage action.',
        { service: name },
      ),
    }
  }
  if (service === 'nextcloud' && !nextcloudUser) {
    return {
      result: 'failure',
      message: i18n(
        'Run the File Storage action and enter your Nextcloud username.',
      ),
    }
  }

  const userFiles = `data/${nextcloudUser}/files`
  const subpath =
    service === 'nextcloud' ? `${userFiles}/${filesFolder}` : filesFolder
  const location = folderLocation(service, nextcloudUser)
  const found = await peekFolder(effects, service, subpath, async (sub) => {
    const { exitCode, stdout } = await sub.exec(
      ['sh', '-c', `test -d ${filesMount} && stat -c %u ${filesMount}`],
      { user: 'root' },
    )
    return exitCode === 0 ? Number(stdout.toString().trim()) : NaN
  })

  if (found === null) {
    if (
      service === 'nextcloud' &&
      (await peekFolder(effects, service, userFiles, async () => true)) === null
    ) {
      return {
        result: 'failure',
        message: i18n(
          'Nextcloud has no files for a user named ${user}. Check the username in the File Storage action; it is the login name, not the display name.',
          { user: nextcloudUser ?? '' },
        ),
      }
    }
    return missingFolderFailure(location, name)
  }
  if (Number.isNaN(found)) return invalidFolderFailure(location, name)
  if (found !== owners[service]) {
    return {
      result: 'failure',
      message: i18n(
        'Keila can reach ${location}, but it has the wrong owner, so ${service} may not be able to change the files Keila writes there. Run the File Storage action again to repair it.',
        { location, folder: filesFolder, service: name },
      ),
    }
  }
  return { result: 'success', message: folderReadyMessage(location) }
}

async function checkSharedVolume(
  effects: T.Effects,
  storage: SharedSelection,
): Promise<T.NamedHealthCheckResultKindInput> {
  const found = await sharedVolumeGrant(effects, storage)
  if ('problem' in found) return { result: 'failure', message: found.problem }
  const { grant } = found
  const location = sharedFolderLocation(grant.name)
  return sdk.SubContainer.withTemp<T.NamedHealthCheckResultKindInput>(
    effects,
    { imageId: 'keila' },
    sdk.Mounts.of(),
    'file-storage-check',
    async (sub) => {
      if (!(await mountSharedFiles(sub, grant, true))) {
        return { result: 'failure', message: offlineMessage(grant.name) }
      }
      const { stdout } = await sub.execFail(
        [
          'sh',
          '-c',
          'if [ -d "$1" ]; then echo directory; elif [ -L "$1" ] || [ -e "$1" ]; then echo invalid; else echo missing; fi',
          'file-storage-check',
          sharedFolder,
        ],
        { user: 'root' },
      )
      const state = stdout.toString().trim()
      if (state === 'missing') return missingFolderFailure(location, grant.name)
      if (state !== 'directory')
        return invalidFolderFailure(location, grant.name)
      return { result: 'success', message: folderReadyMessage(location) }
    },
  )
}

type ScriptResult =
  | { ok: true; project: string; count: number; total?: number }
  | {
      ok: false
      code:
        | 'no_projects'
        | 'several_projects'
        | 'no_such_project'
        | 'ambiguous_project'
        | 'import_failed'
      project?: string
      projects?: string
      reason?: string
    }

/** The `STARTOS_RESULT {json}` line contacts.exs prints; a failure is thrown, translated. */
export const parseScriptResult = (stdout: string | Buffer) => {
  const line = stdout
    .toString()
    .split('\n')
    .find((l) => l.startsWith('STARTOS_RESULT '))
  if (!line) {
    throw new Error(
      i18n('Keila did not report a result. Check the service logs.'),
    )
  }
  const r: ScriptResult = JSON.parse(line.slice('STARTOS_RESULT '.length))
  if (r.ok) return r
  const params = {
    project: r.project ?? '',
    projects: r.projects ?? '',
    reason: r.reason ?? '',
  }
  throw new Error(
    {
      no_projects: i18n(
        'Keila has no projects yet. Create one in the Keila web interface first.',
      ),
      several_projects: i18n(
        'Keila has several projects. Enter the name of one: ${projects}',
        params,
      ),
      no_such_project: i18n(
        'No project named "${project}". Projects: ${projects}',
        params,
      ),
      ambiguous_project: i18n(
        'Several projects are named "${project}". Use the project ID instead.',
        params,
      ),
      import_failed: i18n('Keila rejected the file: ${reason}', params),
    }[r.code],
  )
}
