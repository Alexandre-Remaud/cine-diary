// https://on.cypress.io/api

describe('Accueil', () => {
  it('visits the app root url', () => {
    cy.visit('/')
    cy.contains('nav a', 'CineDiary')
  })
})
