import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  filesFolder,
  folderReadyMessage,
  withFileStorage,
  withSharedFileStorage,
} from '../utils'

const { InputSpec, Value, Variants } = sdk

export const inputSpec = InputSpec.of({
  service: Value.union({
    name: i18n('Storage location'),
    description: i18n(
      "Where Keila keeps its ${folder} folder for contact imports and exports. NextExplorer is recommended: its ${folder} location also shows up in Nextcloud through Nextcloud's External Storage action. A shared volume needs no other service: it can be a folder on the server, an attached drive or a network share.",
      { folder: filesFolder },
    ),
    default: 'nextexplorer',
    variants: Variants.of({
      none: { name: i18n('None'), spec: InputSpec.of({}) },
      nextexplorer: { name: 'NextExplorer', spec: InputSpec.of({}) },
      filebrowser: { name: 'FileBrowser Quantum', spec: InputSpec.of({}) },
      nextcloud: {
        name: 'Nextcloud',
        spec: InputSpec.of({
          user: Value.text({
            name: i18n('Nextcloud username'),
            description: i18n(
              'The login name of the Nextcloud user whose files hold the ${folder} folder.',
              { folder: filesFolder },
            ),
            required: true,
            default: null,
            patterns: [
              {
                regex: '^[A-Za-z0-9_.@-]+$',
                description: i18n(
                  'Letters, digits and the characters _ . @ - only',
                ),
              },
            ],
          }),
        }),
      },
      shared: {
        name: i18n('Shared volume'),
        spec: InputSpec.of({
          volume: Value.dynamicSelect(async ({ effects }) => {
            const grants = await sdk.getSharedVolumes(effects).once()
            const writable = grants.find((grant) => !grant.readonly)
            return {
              name: i18n('Volume'),
              description: i18n(
                'A shared volume granted to Keila with Read/write access. Keila keeps its ${folder} folder inside it.',
                { folder: filesFolder },
              ),
              default: writable?.id ?? null,
              values: Object.fromEntries(
                grants.map(({ id, name }) => [id, name]),
              ),
              disabled: writable
                ? grants.filter((grant) => grant.readonly).map(({ id }) => id)
                : i18n(
                    "No shared volume is granted to Keila with Read/write access. Grant one on Keila's Shared Volumes page in StartOS, then run this action again.",
                  ),
            }
          }),
        }),
      },
    }),
  }),
})

const ready = (location: string) => ({
  version: '1' as const,
  title: i18n('File Storage Ready'),
  message: folderReadyMessage(location),
  result: null,
})

export const fileStorage = sdk.Action.withInput(
  'file-storage',

  async () => ({
    name: i18n('File Storage'),
    description: i18n(
      'Choose where the ${folder} folder used by Import Contacts and Export Contacts lives: in NextExplorer, FileBrowser Quantum or Nextcloud, or in a shared volume. Keila reads and writes only inside that folder.',
      { folder: filesFolder },
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Contacts'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const fs = await storeJson.read((s) => s.fileStorage).once()
    if (fs?.service === 'shared') {
      return {
        service: {
          selection: 'shared' as const,
          value: { volume: fs.sharedVolumeId ?? undefined },
        },
      }
    }
    if (fs?.service === 'nextcloud') {
      return {
        service: {
          selection: 'nextcloud' as const,
          value: { user: fs.nextcloudUser ?? undefined },
        },
      }
    }
    return {
      service: {
        selection: fs?.service ?? 'nextexplorer',
        value: {},
      },
    }
  },

  async ({ effects, input }) => {
    const { selection, value } = input.service
    const storage = {
      service: selection,
      nextcloudUser: selection === 'nextcloud' ? value.user : null,
      sharedVolumeId: selection === 'shared' ? value.volume : null,
      sharedVolumeName: null,
    }
    const setup = 'file-storage-setup'
    if (selection === 'shared') {
      // Failed shared-volume setup leaves the previous selection unchanged.
      const { location, volumeName } = await withSharedFileStorage(
        effects,
        storage,
        setup,
        async (_sub, folder) => folder,
      )
      await storeJson.merge(effects, {
        fileStorage: { ...storage, sharedVolumeName: volumeName },
      })
      return ready(location)
    }

    // StartOS prompts to install the dependency only after it is selected.
    await storeJson.merge(effects, { fileStorage: storage })
    if (
      selection === 'none' ||
      !(await sdk.getInstalledPackages(effects)).includes(selection)
    ) {
      return null
    }
    const location = await withFileStorage(
      effects,
      storage,
      setup,
      async (_sub, folder) => folder.location,
    )
    return ready(location)
  },
)
