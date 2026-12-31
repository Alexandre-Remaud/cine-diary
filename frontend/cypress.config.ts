import { defineConfig } from 'cypress'

// The address of the app comes from cypress/run.sh
export default defineConfig({
  e2e: {
    specPattern: 'cypress/e2e/**/*.cy.ts',
    viewportWidth: 1280,
    viewportHeight: 800,
    // Else Cypress removes the policy of the app, and what it blocks would go unseen
    experimentalCspAllowList: ['default-src', 'form-action'],
  },
})
