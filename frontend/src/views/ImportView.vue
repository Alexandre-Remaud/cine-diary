<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '@/components/BaseButton.vue'
import FormError from '@/components/FormError.vue'
import RetryError from '@/components/RetryError.vue'
import { useImport } from '@/composables/useImport'
import { useUnsavedWarning } from '@/composables/useUnsavedWarning'
import type { LeftOut } from '@/utils/import/entries'
import { BookOpen, FileUp, Plus } from '@lucide/vue'

const { step, error, titles, matches, entries, result, choose, match, save, reset } = useImport()

useUnsavedWarning(() => ['matching', 'ready', 'saving'].includes(step.value))

const SERVICES = [
  {
    name: 'Letterboxd',
    href: 'https://letterboxd.com/settings/data/',
    steps: 'Réglages, onglet «\u00a0Data\u00a0», puis «\u00a0Export your data\u00a0».',
    content: 'Vos films vus, leurs dates, vos notes, vos critiques et votre watchlist.',
  },
  {
    name: 'Trakt',
    href: 'https://trakt.tv/settings/data',
    steps: 'Réglages, onglet «\u00a0Data\u00a0», puis «\u00a0Export now\u00a0».',
    content: 'Vos films et épisodes vus, leurs dates, vos notes et votre watchlist.',
  },
]

const REASONS: Record<LeftOut['reason'], string> = {
  unknown: 'Introuvable sur TMDB',
  specials: 'Épisodes spéciaux seulement',
  rating: 'Note non reprise, série ou saison pas terminée',
}

const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString('fr-FR')} ${count > 1 ? many : one}`

const percentage = computed(() => Math.round((matches.value.length / titles.value.length) * 100))

const found = computed(() => {
  const { diary, progress, watchlist } = entries.value.batch
  const movies = diary.filter(({ mediaType }) => mediaType === 'movie').length
  const abandoned = progress.filter((show) => show.abandoned).length
  return [
    { label: movies > 1 ? 'Films vus' : 'Film vu', value: movies },
    {
      label: diary.length - movies > 1 ? 'Séries et saisons vues' : 'Série ou saison vue',
      value: diary.length - movies,
    },
    {
      label: progress.length - abandoned > 1 ? 'Séries en cours' : 'Série en cours',
      value: progress.length - abandoned,
    },
    { label: abandoned > 1 ? 'Séries abandonnées' : 'Série abandonnée', value: abandoned },
    { label: watchlist.length > 1 ? 'Titres à voir' : 'Titre à voir', value: watchlist.length },
  ].filter(({ value }) => value)
})

const summary = computed(() => {
  if (!result.value) return ''
  const { diary, progress, watchlist, kept } = result.value
  const added = [
    diary && `${plural(diary, 'titre', 'titres')} dans votre journal`,
    progress && `${plural(progress, 'série suivie', 'séries suivies')}`,
    watchlist && `${plural(watchlist, 'titre', 'titres')} à voir`,
  ].filter(Boolean)
  const start = added.length ? `Ajouté\u00a0: ${added.join(', ')}.` : 'Rien de nouveau à ajouter.'
  return kept
    ? `${start} Déjà là et laissé tel quel\u00a0: ${kept.toLocaleString('fr-FR')}.`
    : start
})

const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  // So that the same file can be chosen again
  input.value = ''
  if (files.length) choose(files)
}
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-7xl md:text-9xl">Importer</h1>

    <template v-if="step === 'choose' || step === 'reading'">
      <p class="mt-6 max-w-prose text-lg">
        Retrouvez ici ce que vous avez noté sur Letterboxd ou Trakt. Demandez votre export, puis
        choisissez le fichier reçu, sans le décompresser.
      </p>
      <div class="mt-8 grid items-start gap-6 lg:grid-cols-2">
        <section
          v-for="{ name, href, steps, content } in SERVICES"
          :key="name"
          class="bg-surface flex flex-col items-start rounded-xl p-5 md:p-7"
        >
          <h2 class="title text-3xl">{{ name }}</h2>
          <p class="mt-3">{{ content }}</p>
          <p class="text-muted mt-2 mb-5">{{ steps }}</p>
          <BaseButton :href="href" variant="secondary">Obtenir mon export</BaseButton>
        </section>
      </div>

      <!-- The field covers the whole box, which also makes it accept a file dropped there -->
      <label
        class="border-line hover:border-muted focus-within:border-accent relative mt-6 flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-5 py-10 text-center transition-colors"
      >
        <FileUp class="text-accent size-9" aria-hidden="true" />
        <span class="text-lg font-semibold">
          {{ step === 'reading' ? 'Lecture du fichier...' : 'Choisir le fichier' }}
        </span>
        <span class="text-muted">
          Le .zip, ou tous les fichiers .csv ou .json s’il est déjà décompressé
        </span>
        <input
          type="file"
          multiple
          accept=".zip,.csv,.json"
          class="absolute inset-0 size-full cursor-pointer opacity-0"
          :disabled="step === 'reading'"
          @change="onFiles"
        />
      </label>
      <FormError :message="error" class="mt-5" />
      <p class="text-muted mt-5 max-w-prose">
        Le fichier reste sur votre appareil&nbsp;: seuls les titres, les dates, les notes et les
        critiques sont envoyés. Rien n’est ajouté sans votre accord, et ce qui est déjà dans votre
        journal ne change pas.
      </p>
    </template>

    <section v-else-if="step === 'matching'" class="mt-8 max-w-2xl">
      <p id="import-progress" class="text-lg" aria-live="polite">
        {{ plural(titles.length, 'titre trouvé', 'titres trouvés') }} dans votre export. Recherche
        sur TMDB...
      </p>
      <progress
        class="accent-accent mt-5 h-3 w-full"
        :value="matches.length"
        :max="titles.length"
        aria-labelledby="import-progress"
      ></progress>
      <p class="text-muted mt-2">{{ percentage }}&nbsp;%, gardez cette page ouverte</p>
      <RetryError v-if="error" :message="error" class="mt-6" @retry="match" />
      <BaseButton variant="text" class="mt-4 -ml-6" @click="reset">Annuler</BaseButton>
    </section>

    <section v-else-if="step === 'ready' || step === 'saving'" class="mt-8">
      <p v-if="!found.length" class="text-lg">Aucun de ces titres ne peut être ajouté.</p>
      <dl v-else class="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        <div
          v-for="{ label, value } in found"
          :key="label"
          class="flex flex-col-reverse justify-end"
        >
          <dt class="text-muted mt-1">{{ label }}</dt>
          <dd class="title text-6xl">{{ value.toLocaleString('fr-FR') }}</dd>
        </div>
      </dl>
      <p class="text-muted mt-6 max-w-prose">
        Ce qui est déjà dans votre journal ou dans vos listes ne changera pas. Une série commencée
        mais laissée depuis plus d’un an arrive dans les séries abandonnées, et vous pourrez la
        reprendre.
      </p>
      <FormError :message="error" class="mt-5 max-w-2xl" />
      <div class="mt-6 flex flex-wrap gap-3">
        <BaseButton v-if="found.length" :icon="Plus" :loading="step === 'saving'" @click="save">
          Tout ajouter
        </BaseButton>
        <BaseButton variant="text" :disabled="step === 'saving'" @click="reset">Annuler</BaseButton>
      </div>
    </section>

    <section v-else class="mt-8">
      <p class="max-w-prose text-lg" role="status">{{ summary }}</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <BaseButton to="/journal" :icon="BookOpen">Voir mon journal</BaseButton>
        <BaseButton variant="text" @click="reset">Importer un autre fichier</BaseButton>
      </div>
    </section>

    <details
      v-if="entries.leftOut.length && step !== 'matching'"
      class="bg-surface mt-10 max-w-3xl rounded-xl p-5 md:p-7"
    >
      <summary class="cursor-pointer font-semibold">
        {{ plural(entries.leftOut.length, 'élément laissé de côté', 'éléments laissés de côté') }}
      </summary>
      <ul class="divide-line mt-4 divide-y">
        <li
          v-for="({ title, year, reason }, index) in entries.leftOut"
          :key="index"
          class="flex flex-wrap justify-between gap-x-6 py-2.5"
        >
          <span
            >{{ title }}<template v-if="year"> ({{ year }})</template></span
          >
          <span class="text-muted">{{ REASONS[reason] }}</span>
        </li>
      </ul>
    </details>
  </div>
</template>
