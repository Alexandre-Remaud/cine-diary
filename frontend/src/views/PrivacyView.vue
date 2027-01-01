<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import api from '@/plugins/axios'

const contact = ref<{ owner: string | null; email: string | null }>({ owner: null, email: null })

onMounted(async () => {
  try {
    contact.value = (await api.get('/legal')).data
  } catch {
    // The axios plugin shows it, and the rest of the page does not depend on it
  }
})
</script>

<template>
  <div class="gutter flex flex-1 flex-col pt-10 pb-8 md:pt-14">
    <h1 class="title text-6xl md:text-8xl">Données personnelles</h1>
    <p class="mt-6 max-w-prose text-lg">
      Ni publicité, ni mesure d’audience, ni revente. Déjà vu ne garde que ce qu’il faut pour tenir
      votre journal.
    </p>

    <div class="mt-10 grid items-start gap-6 lg:grid-cols-2">
      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h2 class="title mb-3 text-3xl">Ce qui est gardé</h2>
        <ul class="flex list-disc flex-col gap-2 pl-5">
          <li>Votre email, votre pseudo, et votre mot de passe sous une forme illisible.</li>
          <li>Votre journal, vos notes, vos commentaires, votre liste à voir et vos séries.</li>
          <li>La date de votre inscription et celle de votre dernier jour de visite.</li>
          <li>
            Un seul cookie, qui vous garde connecté. Il s’efface après 30&nbsp;jours sans visite.
          </li>
        </ul>
        <p class="text-muted mt-4">
          Ces données servent à fournir le service que vous demandez en créant un compte. Votre
          adresse IP sert à limiter les abus et à comprendre les pannes, sans historique de vos
          visites.
        </p>
      </section>

      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h2 class="title mb-3 text-3xl">Qui y a accès</h2>
        <ul class="flex list-disc flex-col gap-2 pl-5">
          <li>
            Le responsable du site. Sa page de suivi montre votre email, vos dates et des nombres de
            titres, pas vos titres ni vos commentaires.
          </li>
          <li>
            Les personnes à qui vous donnez le lien d’un bilan annuel, si vous choisissez de le
            partager&nbsp;: elles voient ses chiffres, vos titres préférés avec leur note et votre
            pseudo, jamais votre email ni vos commentaires.
          </li>
          <li>OVHcloud, qui héberge le site au Royaume-Uni et envoie les e-mails.</li>
          <li>
            Backblaze, qui garde les sauvegardes dans l’Union européenne, chiffrées avant leur
            envoi.
          </li>
          <li>
            TMDB, aux États-Unis&nbsp;: votre navigateur y charge les affiches, et lui donne donc
            votre adresse IP.
          </li>
        </ul>
      </section>

      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h2 class="title mb-3 text-3xl">Combien de temps</h2>
        <p>
          Tant que votre compte existe. Vous pouvez le supprimer depuis votre
          <RouterLink to="/profile" class="font-semibold underline underline-offset-4">
            profil</RouterLink
          >&nbsp;: tout est effacé aussitôt, puis disparaît des sauvegardes en 12&nbsp;mois environ.
        </p>
      </section>

      <section class="bg-surface rounded-xl p-5 md:p-7">
        <h2 class="title mb-3 text-3xl">Vos droits</h2>
        <p>
          Vous pouvez demander à voir, corriger, récupérer ou effacer vos données, ou vous opposer à
          leur usage.
          <template v-if="contact.email">
            <template v-if="contact.owner"
              >Le responsable du site est {{ contact.owner }}&nbsp;: écrivez à
            </template>
            <template v-else>Écrivez à </template>
            <a
              :href="`mailto:${contact.email}`"
              class="font-semibold break-all underline underline-offset-4"
              >{{ contact.email }}</a
            >. Les messages y sont lus avec Gmail, un service de Google.
          </template>
        </p>
        <p class="mt-3">
          En cas de désaccord, vous pouvez vous adresser à la
          <a
            href="https://www.cnil.fr/fr/plaintes"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold underline underline-offset-4"
            >CNIL</a
          >.
        </p>
      </section>
    </div>
  </div>
</template>
