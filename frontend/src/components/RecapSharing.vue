<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/plugins/axios'
import BaseButton from '@/components/BaseButton.vue'
import ShareLink from '@/components/ShareLink.vue'
import { useSaving } from '@/composables/useSaving'
import { useConfirmStore } from '@/stores/confirmStore'
import { Link, Lock } from '@lucide/vue'

const props = defineProps<{
  year: number
}>()

// null while only its author can see the recap
const token = defineModel<string | null>('token', { required: true })

const router = useRouter()
const confirmStore = useConfirmStore()
const { saving, run } = useSaving()

const url = computed(() => `/recap/${props.year}/share`)
const link = computed(() => {
  if (!token.value) return null
  const { href } = router.resolve({ name: 'SharedRecap', params: { token: token.value } })
  return new URL(href, location.origin).href
})

const share = () =>
  run(async () => {
    token.value = (await api.put<{ shareToken: string }>(url.value)).data.shareToken
  }, 'Lien créé')

const stop = async () => {
  const confirmed = await confirmStore.ask({
    title: 'Ne plus partager ?',
    message: 'Le lien déjà donné ne fonctionnera plus. Un nouveau partage en créera un autre.',
    confirmLabel: 'Ne plus partager',
  })
  if (!confirmed) return
  await run(async () => {
    await api.delete(url.value)
    token.value = null
  }, 'Ce bilan est de nouveau privé')
}
</script>

<template>
  <section class="bg-surface flex flex-col items-start gap-5 rounded-xl p-5 md:p-7">
    <div>
      <h2 class="title text-3xl">{{ link ? 'Bilan partagé' : 'Partager ce bilan' }}</h2>
      <p class="text-muted mt-2 max-w-prose">
        <template v-if="link">
          Toute personne qui a ce lien voit cette page, tenue à jour avec votre journal.
        </template>
        <template v-else>Vous seul voyez cette page. </template>
        Le partage montre les chiffres, vos titres préférés avec leur note et votre pseudo, jamais
        votre email ni vos commentaires.
      </p>
    </div>
    <ShareLink v-if="link" :link="link" :title="`Mon année ${year} · Déjà vu`">
      <BaseButton variant="ghost" :icon="Lock" :loading="saving" @click="stop">
        Ne plus partager
      </BaseButton>
    </ShareLink>
    <BaseButton v-else :icon="Link" :loading="saving" @click="share">Créer un lien</BaseButton>
  </section>
</template>
