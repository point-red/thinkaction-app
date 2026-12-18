import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'

const currentUser = {
  _id: 'user-54',
  username: 'alice',
  fullname: 'Alice'
}

const mockPost = {
  _id: 'post-54',
  userId: currentUser._id,
  userInfo: currentUser,
  categoryName: 'Learning',
  caption: 'Study TypeScript',
  photo: [],
  likedByCurrent: false,
  likeCount: 0,
  commentCount: 0,
  createdDate: new Date().toISOString()
}

let storedComments: any[] = []

Given('I am logged in on a post detail page for tagging tests', () => {
  storedComments = []
  cy.intercept('GET', '**/users/history*', { statusCode: 200, body: { status: 'success', data: [] } })
  cy.intercept('GET', '**/posts/post-54', {
    statusCode: 200,
    body: { status: 'success', data: mockPost }
  })
  cy.intercept('GET', '**/comments/post-54', (req) => {
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: storedComments }
    })
  })
  cy.intercept('GET', '**/users/search*', (req) => {
    const q = String(req.query.username ?? '').toLowerCase()
    const allUsers = [
      { _id: 'u-john', username: 'john.doe', fullname: 'John Doe' },
      { _id: 'u-jane', username: 'jane_smith', fullname: 'Jane Smith' }
    ]
    const matched = allUsers.filter((u) => u.username.toLowerCase().includes(q))
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: matched }
    })
  }).as('searchUsers')

  cy.intercept('POST', '**/comments', (req) => {
    const newComment = {
      _id: 'comment-tagged-1',
      postId: 'post-54',
      userId: currentUser._id,
      userInfo: [currentUser],
      message: req.body.message,
      mentions: [
        { userId: 'u-john', username: 'john.doe' },
        { userId: 'u-jane', username: 'jane_smith' }
      ],
      replyCount: 0,
      createdDate: new Date().toISOString()
    }
    storedComments = [newComment]
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: newComment }
    })
  }).as('postComment')

  cy.visit('/post/post-54', {
    onBeforeLoad(win) {
      win.localStorage.setItem('token', 'test-token')
      win.localStorage.setItem('auth.user', JSON.stringify(currentUser))
    }
  })
})

When(
  'I type a comment tagging {string} and {string} using the mention dropdown',
  (first: string, second: string) => {
    const firstQuery = first.slice(0, 5)
    const secondQuery = second.slice(0, 5)

    cy.get('[data-cy="mention-textarea"]').type(`Great job ${firstQuery}`)
    cy.wait('@searchUsers')
    cy.get('[data-cy="mention-dropdown"]').should('be.visible')
    cy.contains('[data-cy="mention-option"]', first).click()

    cy.get('[data-cy="mention-textarea"]').type(`and ${secondQuery}`)
    cy.wait('@searchUsers')
    cy.get('[data-cy="mention-dropdown"]').should('be.visible')
    cy.contains('[data-cy="mention-option"]', second).click()
  }
)

When('I submit the tagged comment', () => {
  cy.get('[data-cy="submit-comment-btn"]').click()
  cy.wait('@postComment').then((interception) => {
    expect(interception.request.body.mentions).to.deep.equal(['john.doe', 'jane_smith'])
  })
})

Then(
  'the posted comment should render active mention links for {string} and {string}',
  (first: string, second: string) => {
    cy.get('[data-cy="comment-item"]')
      .first()
      .within(() => {
        cy.contains('[data-cy="mention-link"]', first).should('have.attr', 'href', '/user/u-john')
        cy.contains('[data-cy="mention-link"]', second).should('have.attr', 'href', '/user/u-jane')
      })
  }
)
