import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'

const mockUser = {
  _id: 'user-1',
  username: 'alice',
  fullname: 'Alice Wonderland',
  categoryResolution: [
    { _id: 'cat-1', name: 'Health', resolution: 'Run 5k every week' }
  ]
}

Given('I am logged in and on the create weekly goals page', () => {
  cy.intercept('GET', '**/users/history*', { statusCode: 200, body: { status: 'success', data: [] } })
  cy.intercept('GET', '**/users/user-1', {
    statusCode: 200,
    body: { status: 'success', data: mockUser }
  })
  cy.intercept('GET', '**/images/unsplash/search*', {
    statusCode: 200,
    body: {
      status: 'success',
      data: {
        results: [
          {
            id: 'unsplash-1',
            alt_description: 'Morning run outdoors',
            urls: {
              small: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400',
              regular: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1080'
            },
            user: {
              name: 'John Photographer',
              links: { html: 'https://unsplash.com/@john' }
            },
            links: {
              download_location: 'https://api.unsplash.com/photos/unsplash-1/download'
            }
          }
        ]
      }
    }
  }).as('unsplashSearch')

  cy.intercept('POST', '**/images/unsplash/download*', {
    statusCode: 200,
    body: { status: 'success' }
  }).as('unsplashDownload')

  cy.visit('/create-weekly-goals', {
    onBeforeLoad(win) {
      win.localStorage.setItem('token', 'test-token')
      win.localStorage.setItem('auth.user', JSON.stringify(mockUser))
    }
  })
})

When('I open the Unsplash picker and search for {string}', (keyword: string) => {
  cy.get('[data-cy="open-unsplash-btn"]').click()
  cy.get('[data-cy="unsplash-modal"]').should('be.visible')
  cy.get('[data-cy="unsplash-search-input"]').type(keyword)
  cy.get('[data-cy="unsplash-search-btn"]').click()
  cy.wait('@unsplashSearch')
})

When('I select the first Unsplash photo and confirm', () => {
  cy.get('[data-cy="unsplash-photo-item"]').first().click()
  cy.get('[data-cy="unsplash-confirm-btn"]').click()
})

Then('I should see the Unsplash photo preview in the form', () => {
  cy.get('[data-cy="unsplash-preview"]').should('have.length', 1)
  cy.get('[data-cy="unsplash-preview"] img')
    .should('have.attr', 'src')
    .and('include', 'images.unsplash.com')
})

Then('the Unsplash download tracking endpoint should be called', () => {
  cy.wait('@unsplashDownload').its('request.body').should('deep.equal', {
    downloadLocation: 'https://api.unsplash.com/photos/unsplash-1/download'
  })
})
