const EMAIL = 'spectateur@example.com'
const PASSWORD = 'motdepasse-1'

const fill = (label: string | RegExp, value: string) => {
  cy.contains('label', label).click()
  cy.focused().type(value)
}

const openFromSearch = (title: string) => {
  cy.contains('a', 'Rechercher').click()
  cy.get('input[type=search]').type('le')
  cy.contains('main a', title).click()
  cy.contains('h1', title)
}

it('sends a guest to the login page', () => {
  cy.visit('/journal')
  cy.location('pathname').should('eq', '/login')
  cy.contains('button', 'Se connecter')
  cy.contains('S’inscrire').should('not.exist')
})

it('follows a user from the invitation to the diary', () => {
  cy.env(['INVITATION']).then(({ INVITATION }) => cy.visit(INVITATION))
  fill('Email', EMAIL)
  fill(/^\s*Mot de passe/, PASSWORD)
  fill('Confirmer le mot de passe', PASSWORD)
  cy.contains('button', 'S’inscrire').click()
  cy.contains('Films tendances')

  openFromSearch('Le Film')
  cy.contains('button', 'À voir plus tard').click()
  cy.contains('button', 'Dans ma liste à voir')
  cy.contains('nav a', 'À voir').click()
  cy.contains('main a', 'Le Film').click()

  cy.contains('button', 'Marquer comme vu').click()
  cy.contains('label', /^\s*8\s*$/).click()
  cy.get('textarea').type('Très bien')
  cy.contains('button', 'Enregistrer').click()
  cy.contains('Journal mis à jour')
  cy.contains('nav a', 'À voir').click()
  cy.contains('Rien pour l’instant')

  openFromSearch('La Série')
  cy.contains('button', 'Saison 1').click()
  cy.get('button[aria-label="Épisode 1 vu"]').click()
  cy.get('button[aria-label="Épisode 1 vu"]').should('have.attr', 'aria-pressed', 'true')
  cy.contains('nav a', 'Déjà vu').click()
  cy.contains('Saison 1, épisode 2')
  cy.contains('button', 'Épisode vu').click()
  cy.contains('Saison 1, épisode 3')

  cy.contains('nav a', 'Journal').click()
  cy.contains('main a', 'Bilan').click()
  cy.contains('main a', 'Mon année').click()
  cy.contains('dl div', 'Heures').should('contain', '2')
  cy.contains('button', 'Créer un lien').click()
  cy.contains('main p', '/bilan/')
    .invoke('text')
    .then((link) => cy.wrap(link).as('recap'))

  // A guest opens the recap that was shared, without the comment
  cy.contains('button', 'Déconnexion').click()
  cy.contains('nav a', 'Se connecter')
  cy.get<string>('@recap').then((link) => cy.visit(link))
  cy.contains('main li', 'Le Film').should('contain', '8 / 10')
  cy.contains('Très bien').should('not.exist')
  cy.contains(EMAIL).should('not.exist')

  // What was saved is still there in a new session
  cy.visit('/journal')
  fill('Email', EMAIL)
  fill('Mot de passe', PASSWORD)
  cy.contains('button', 'Se connecter').click()
  cy.contains('h1', 'Mon journal')
  cy.contains('main a', 'Le Film').should('contain', '8 / 10').and('contain', 'Très bien')

  // An export of Letterboxd, with a movie already in the diary and a new one
  cy.visit('/profile')
  cy.contains('a', 'Importer mon historique').click()
  cy.get('input[type=file]').selectFile(
    {
      contents: Cypress.Buffer.from(
        'Date,Name,Year,Letterboxd URI,Rating\n' +
          '2024-01-01,Le Film,2020,https://boxd.it/a,2\n' +
          '2024-01-01,Another Movie,2020,https://boxd.it/b,4.5\n',
      ),
      fileName: 'ratings.csv',
    },
    { force: true },
  )
  cy.contains('button', 'Tout ajouter').click()
  cy.contains('1 titre dans votre journal')
  cy.contains('a', 'Voir mon journal').click()
  cy.contains('main a', 'Un Autre Film').should('contain', '9 / 10')
  cy.contains('main a', 'Le Film').should('contain', '8 / 10')
})
