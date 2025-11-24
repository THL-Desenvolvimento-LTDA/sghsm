<template>
  <q-page>
    <q-tabs
      v-model="tab"
      dense
      class="text-grey"
      active-color="primary"
      indicator-color="primary"
      align="justify"
      narrow-indicator
    >
      <q-tab name="secrets" label="Secrets" icon="security" />
      <q-tab name="settings" label="Settings" icon="settings" />
    </q-tabs>

    <q-separator />

    <q-tab-panels v-model="tab" animated>
      <q-tab-panel name="settings">
        <SettingsPage />
      </q-tab-panel>

      <q-tab-panel name="secrets">
        <SecretsPage />
      </q-tab-panel>
    </q-tab-panels>
  </q-page>
</template>

<script setup>
import {ref} from 'vue'
import SettingsPage from './SettingsPage.vue'
import SecretsPage from './SecretsPage.vue'

const tab = ref('secrets')
</script>
