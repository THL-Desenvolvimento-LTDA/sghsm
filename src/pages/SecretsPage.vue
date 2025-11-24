<template>
  <q-page class="q-pa-md">
    <div class="row q-gutter-md q-mb-md">
      <div class="col">
        <q-input
          v-model="searchText"
          placeholder="Search secrets..."
          filled
          clearable
        >
          <template v-slot:prepend>
            <q-icon name="search" />
          </template>
        </q-input>
      </div>
      <div class="col-auto">
        <q-select
          v-model="selectedEnvironment"
          :options="environmentOptions"
          label="Environment"
          filled
          clearable
          style="min-width: 200px"
        />
      </div>
    </div>

    <div class="row q-gutter-md q-mb-md">
      <div class="col-auto">
        <q-btn
          color="primary"
          icon="refresh"
          label="Refresh"
          @click="refreshSecrets"
          :loading="loading"
        />
      </div>
      <div class="col-auto">
        <q-btn
          color="negative"
          icon="save"
          label="Save Changes"
          @click="saveAllChanges"
          :loading="saving"
          :disable="pendingChanges.length === 0"
        />
      </div>
      <div class="col-auto">
        <q-btn
          color="positive"
          icon="add"
          label="Add Secret"
          @click="showAddDialog = true"
        />
      </div>
    </div>

    <q-table
      :rows="filteredSecrets"
      :columns="columns"
      row-key="id"
      :loading="loading"
      :pagination="pagination"
      @request="onRequest"
      binary-state-sort
      flat
      bordered
    >
      <template v-slot:body-cell-name="props">
        <q-td :props="props">
          {{ props.value }}
        </q-td>
      </template>

      <template v-slot:body-cell-environment="props">
        <q-td :props="props">
          {{ props.value || 'Default' }}
        </q-td>
      </template>

      <template v-slot:body-cell-value="props">
        <q-td :props="props">
          <div v-if="props.row.isEditing">
            <q-input
              v-model="props.row.value"
              type="password"
              dense
              filled
              placeholder="Enter new secret value"
            />
          </div>
          <div v-else>
            ••••••••••••••••
          </div>
        </q-td>
      </template>

      <template v-slot:body-cell-actions="props">
        <q-td :props="props">
          <div v-if="props.row.isEditing">
            <q-btn
              size="sm"
              color="positive"
              icon="check"
              @click="saveRow(props.row)"
              class="q-mr-xs"
            />
            <q-btn
              size="sm"
              color="negative"
              icon="close"
              @click="cancelEdit(props.row)"
            />
          </div>
          <div v-else>
            <q-btn
              size="sm"
              color="primary"
              icon="edit"
              @click="editRow(props.row)"
              class="q-mr-xs"
            />
            <q-btn
              size="sm"
              color="negative"
              icon="delete"
              @click="deleteRow(props.row)"
            />
          </div>
        </q-td>
      </template>
    </q-table>

    <!-- Add Secret Dialog -->
    <q-dialog v-model="showAddDialog">
      <q-card style="min-width: 400px">
        <q-card-section>
          <div class="text-h6">Add New Secret</div>
        </q-card-section>

        <q-card-section>
          <q-form @submit="addSecret" class="q-gutter-md">
            <q-input
              v-model="newSecret.name"
              label="Secret Name"
              filled
              :rules="[val => !!val || 'Name is required']"
            />

            <q-input
              v-model="newSecret.value"
              label="Secret Value"
              type="password"
              filled
              :rules="[val => !!val || 'Value is required']"
            />

            <q-select
              v-model="newSecret.environment"
              :options="environmentOptions"
              label="Environment (optional)"
              filled
              clearable
            />

            <div class="row justify-end q-gutter-sm">
              <q-btn
                flat
                label="Cancel"
                @click="showAddDialog = false"
              />
              <q-btn
                type="submit"
                color="primary"
                label="Add"
                :loading="adding"
              />
            </div>
          </q-form>
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- Save Confirmation Dialog -->
    <q-dialog v-model="showSaveDialog">
      <q-card>
        <q-card-section>
          <div class="text-h6">Confirm Save</div>
        </q-card-section>

        <q-card-section>
          <div class="text-body1">
            You are about to save {{ pendingChanges.length }} changes to GitHub.
            This action cannot be undone.
          </div>
          <div class="q-mt-md">
            <div v-for="change in pendingChanges" :key="change.id" class="q-mb-xs">
              <q-chip
                :color="change.type === 'create' ? 'positive' : change.type === 'update' ? 'primary' : 'negative'"
                :label="`${change.type.toUpperCase()}: ${change.name}`"
                size="sm"
              />
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="showSaveDialog = false"
          />
          <q-btn
            color="negative"
            label="Save All"
            @click="confirmSave"
            :loading="saving"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {useQuasar} from 'quasar'
import githubAPI from '../services/github-api'

const $q = useQuasar()

const secrets = ref([])
const loading = ref(false)
const saving = ref(false)
const adding = ref(false)
const searchText = ref('')
const selectedEnvironment = ref(null)
const showAddDialog = ref(false)
const showSaveDialog = ref(false)

const newSecret = ref({
  name: '',
  value: '',
  environment: ''
})

const pendingChanges = ref([])

const columns = [
  {
    name: 'id',
    label: '#',
    field: 'id',
    sortable: true,
    style: 'width: 80px'
  },
  {
    name: 'name',
    label: 'Secret Name',
    field: 'name',
    sortable: true,
    align: 'left'
  },
  {
    name: 'environment',
    label: 'Environment',
    field: 'environment',
    sortable: true,
    align: 'left'
  },
  {
    name: 'value',
    label: 'Secret Value',
    field: 'value',
    align: 'left',
    style: 'width: 200px'
  },
  {
    name: 'actions',
    label: 'Actions',
    field: 'actions',
    align: 'center',
    style: 'width: 120px'
  }
]

const pagination = ref({
  sortBy: 'id',
  descending: false,
  page: 1,
  rowsPerPage: 10,
  rowsNumber: 0
})

const environmentOptions = ref([])

const filteredSecrets = computed(() => {
  let filtered = secrets.value

  // Filter by search text
  if (searchText.value) {
    const search = searchText.value.toLowerCase()
    filtered = filtered.filter(secret =>
      secret.name.toLowerCase().includes(search)
    )
  }

  // Filter by environment
  const env = selectedEnvironment.value
  if (env !== null && env !== undefined) {
    filtered = filtered.filter(secret => secret.environment === env.value)
  }

  return filtered
})

onMounted(() => {
  loadSettings()
})

const loadSettings = () => {
  const savedSettings = localStorage.getItem('github-settings')
  if (savedSettings) {
    try {
      const settings = JSON.parse(savedSettings)
      githubAPI.setAuth(settings.token)
    } catch (error) {
      console.error('Error loading settings:', error)
    }
  }
}

const refreshSecrets = async () => {
  secrets.value = []
  const savedSettings = localStorage.getItem('github-settings')
  if (!savedSettings) {
    $q.notify({
      type: 'negative',
      message: 'Please configure GitHub settings first',
      position: 'top'
    })
    return
  }

  loading.value = true

  try {
    const settings = JSON.parse(savedSettings)
    githubAPI.setAuth(settings.token)

    // Get all secrets from repository and environments
    const [repoSecrets, environments] = await Promise.all([
      githubAPI.getSecrets(settings.owner, settings.repo),
      githubAPI.getEnvironments(settings.owner, settings.repo)
    ])

    // Add environment info to repo secrets
    const secretsWithEnv = repoSecrets.map((secret, index) => ({
      id: index + 1,
      name: secret.name,
      environment: '',
      value: '', // Placeholder for existing secrets
      isEditing: false,
      originalData: secret
    }))

    // Get secrets from each environment
    const environmentSecrets = []
    for (const env of environments) {
      try {
        const envSecrets = await githubAPI.getEnvironmentSecrets(settings.owner, settings.repo, env.name)
        envSecrets.forEach((secret) => {
          environmentSecrets.push({
            id: secretsWithEnv.length + environmentSecrets.length + 1,
            name: secret.name,
            environment: env.name,
            value: '', // Placeholder for existing secrets
            isEditing: false,
            originalData: secret
          })
        })
      } catch (error) {
        console.warn(`Could not fetch secrets for environment ${env.name}:`, error)
      }
    }

    secrets.value = [...secretsWithEnv, ...environmentSecrets]

    // Update environment options
    environmentOptions.value = [
      { label: 'Default', value: '' },
      ...environments.map(env => ({ label: env.name, value: env.name }))
    ]

    $q.notify({
      type: 'positive',
      message: `Loaded ${secrets.value.length} secrets`,
      position: 'top'
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message,
      position: 'top'
    })
  } finally {
    loading.value = false
  }
}

const onRequest = (props) => {
  const { page, rowsPerPage, sortBy, descending } = props.pagination

  pagination.value.page = page
  pagination.value.rowsPerPage = rowsPerPage
  pagination.value.sortBy = sortBy
  pagination.value.descending = descending
}

const editRow = (row) => {
  row.isEditing = true
  // Initialize the value field for editing
  if (!row.value) {
    row.value = ''
  }
}

const saveRow = (row) => {
  row.isEditing = false

  // Add to pending changes if it's an update
  const existingChange = pendingChanges.value.find(change => change.id === row.id)
  if (existingChange) {
    existingChange.data = { ...row }
  } else {
    pendingChanges.value.push({
      id: row.id,
      type: 'update',
      name: row.name,
      data: { ...row }
    })
  }
}

const cancelEdit = (row) => {
  row.isEditing = false
  // Reset the value to original if it exists, or clear it
  if (row.originalData && row.originalData.value) {
    row.value = row.originalData.value
  } else {
    row.value = ''
  }
}

const deleteRow = (row) => {
  $q.dialog({
    title: 'Confirm Delete',
    message: `Are you sure you want to delete secret "${row.name}"?`,
    cancel: true,
    persistent: true
  }).onOk(() => {
    // Check if this secret is already in pending changes
    // Normalize environment values for comparison
    const rowEnv = typeof row.environment === 'object' && row.environment !== null
      ? row.environment.value || ''
      : row.environment || ''

    const existingChange = pendingChanges.value.find(
      change => {
        const changeEnv = typeof change.data.environment === 'object' && change.data.environment !== null
          ? change.data.environment.value || ''
          : change.data.environment || ''
        return change.name === row.name && changeEnv === rowEnv
      }
    )

    // If it's a create that hasn't been saved yet, just remove it completely
    if (existingChange && existingChange.type === 'create') {
      // Remove from pending changes
      const changeIndex = pendingChanges.value.findIndex(c => c.id === existingChange.id)
      if (changeIndex > -1) {
        pendingChanges.value.splice(changeIndex, 1)
      }
      // Remove from display
      const index = secrets.value.findIndex(s => s.id === row.id)
      if (index > -1) {
        secrets.value.splice(index, 1)
      }
      return
    }

    // Remove any existing update change for this secret
    if (existingChange && existingChange.type === 'update') {
      const changeIndex = pendingChanges.value.findIndex(c => c.id === existingChange.id)
      if (changeIndex > -1) {
        pendingChanges.value.splice(changeIndex, 1)
      }
    }

    // Add delete to pending changes
    // Use the normalized environment value
    pendingChanges.value.push({
      id: row.id,
      type: 'delete',
      name: row.name,
      data: {
        ...row,
        environment: rowEnv
      }
    })

    // Remove from display immediately (user expects this)
    const index = secrets.value.findIndex(s => s.id === row.id)
    if (index > -1) {
      secrets.value.splice(index, 1)
    }
  })
}

const addSecret = async () => {
  adding.value = true

  try {
    const newId = Math.max(...secrets.value.map(s => s.id), 0) + 1
    const envValue = typeof newSecret.value.environment === 'object' && newSecret.value.environment !== null
      ? newSecret.value.environment.value
      : newSecret.value.environment || ''
    const secret = {
      id: newId,
      name: newSecret.value.name,
      environment: envValue,
      value: newSecret.value.value,
      isEditing: false
    }

    secrets.value.push(secret)

    // Add to pending changes
    pendingChanges.value.push({
      id: newId,
      type: 'create',
      name: secret.name,
      data: secret
    })

    // Reset form
    newSecret.value = {
      name: '',
      value: '',
      environment: ''
    }

    showAddDialog.value = false

    $q.notify({
      type: 'positive',
      message: 'Secret added to pending changes',
      position: 'top'
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message,
      position: 'top'
    })
  } finally {
    adding.value = false
  }
}

const saveAllChanges = () => {
  if (pendingChanges.value.length === 0) {
    $q.notify({
      type: 'info',
      message: 'No changes to save',
      position: 'top'
    })
    return
  }

  showSaveDialog.value = true
}

const confirmSave = async () => {
  saving.value = true
  showSaveDialog.value = false

  try {
    const savedSettings = JSON.parse(localStorage.getItem('github-settings'))
    if (!savedSettings) {
      throw new Error('GitHub settings not found. Please configure settings first.')
    }

    if (!savedSettings.token || !savedSettings.owner || !savedSettings.repo) {
      throw new Error('GitHub settings incomplete. Please check token, owner, and repo.')
    }

    githubAPI.setAuth(savedSettings.token)

    const { owner, repo } = savedSettings

    // Process each change
    for (const change of pendingChanges.value) {
      const envValue = change.data.environment
      const environment = typeof envValue === 'object' && envValue !== null
        ? envValue.value || ''
        : envValue || ''
      const secretName = change.data.name

      try {
        if (change.type === 'create') {
          // Get the appropriate public key (repository or environment)
          let publicKeyData
          try {
            if (environment) {
              publicKeyData = await githubAPI.getEnvironmentPublicKey(owner, repo, environment)
            } else {
              publicKeyData = await githubAPI.getPublicKey(owner, repo)
            }
          } catch (keyError) {
            console.error('Error fetching public key:', keyError)
            throw new Error(`Failed to get public key for ${environment || 'repository'}: ${keyError.message}`)
          }

          // Encrypt the secret value
          const encryptedValue = await githubAPI.encryptSecretValue(
            change.data.value,
            publicKeyData.key
          )

          // Create the secret
          if (environment) {
            await githubAPI.createEnvironmentSecret(
              owner,
              repo,
              environment,
              secretName,
              encryptedValue,
              publicKeyData.key_id
            )
          } else {
            await githubAPI.createSecret(
              owner,
              repo,
              secretName,
              encryptedValue,
              publicKeyData.key_id
            )
          }
        } else if (change.type === 'update') {
          // Get the appropriate public key (repository or environment)
          let publicKeyData
          try {
            if (environment) {
              publicKeyData = await githubAPI.getEnvironmentPublicKey(owner, repo, environment)
            } else {
              publicKeyData = await githubAPI.getPublicKey(owner, repo)
            }
          } catch (keyError) {
            console.error('Error fetching public key:', keyError)
            throw new Error(`Failed to get public key for ${environment || 'repository'}: ${keyError.message}`)
          }

          // Encrypt the secret value
          const encryptedValue = await githubAPI.encryptSecretValue(
            change.data.value,
            publicKeyData.key
          )

          // Update the secret
          if (environment) {
            await githubAPI.updateEnvironmentSecret(
              owner,
              repo,
              environment,
              secretName,
              encryptedValue,
              publicKeyData.key_id
            )
          } else {
            await githubAPI.updateSecret(
              owner,
              repo,
              secretName,
              encryptedValue,
              publicKeyData.key_id
            )
          }
        } else if (change.type === 'delete') {
          // Delete the secret
          // environment is already extracted at the top of the loop
          if (environment) {
            await githubAPI.deleteEnvironmentSecret(owner, repo, environment, secretName)
          } else {
            await githubAPI.deleteSecret(owner, repo, secretName)
          }
        }
      } catch (error) {
        console.error(`Error processing ${change.type} for ${secretName}:`, error)
        throw new Error(`Failed to ${change.type} secret "${secretName}": ${error.message}`)
      }
    }

    // Clear pending changes
    pendingChanges.value = []

    $q.notify({
      type: 'positive',
      message: 'All changes saved successfully!',
      position: 'top'
    })

    // Refresh the secrets list to reflect the changes
    await refreshSecrets()
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message,
      position: 'top'
    })
  } finally {
    saving.value = false
  }
}
</script>
