<template>
  <q-page class="q-pa-md">
    <div class="row justify-center">
      <div class="col-12 col-md-8 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6">GitHub Settings</div>
            <div class="text-subtitle2 text-grey-6">Configure your GitHub repository settings</div>
          </q-card-section>

          <q-card-section>
            <q-form @submit="onSubmit" class="q-gutter-md">
              <q-input
                v-model="settings.token"
                label="GitHub API Token"
                type="password"
                filled
                :rules="[val => !!val || 'Token is required']"
                hint="Personal access token with repo scope"
              />

              <q-input
                v-model="settings.owner"
                label="Repository Owner"
                filled
                :rules="[val => !!val || 'Owner is required']"
                hint="GitHub username or organization name"
              />

              <q-input
                v-model="settings.repo"
                label="Repository Name"
                filled
                :rules="[val => !!val || 'Repository name is required']"
                hint="Name of the GitHub repository"
              />

              <div class="row justify-end">
                <q-btn
                  type="submit"
                  color="primary"
                  label="Save Settings"
                  :loading="saving"
                />
              </div>
            </q-form>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import {onMounted, ref} from 'vue'
import {useQuasar} from 'quasar'

const $q = useQuasar()

const settings = ref({
  token: '',
  owner: '',
  repo: ''
})

const saving = ref(false)

// Load settings from localStorage on component mount
onMounted(() => {
  const savedSettings = localStorage.getItem('github-settings')
  if (savedSettings) {
    try {
      settings.value = JSON.parse(savedSettings)
    } catch (error) {
      console.error('Error loading settings from localStorage:', error)
    }
  }
})

const onSubmit = async () => {
  saving.value = true

  try {
    // Save to localStorage
    localStorage.setItem('github-settings', JSON.stringify(settings.value))

    $q.notify({
      type: 'positive',
      message: 'Settings saved successfully!',
      position: 'top'
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: 'Error saving settings: ' + error.message,
      position: 'top'
    })
  } finally {
    saving.value = false
  }
}
</script>

