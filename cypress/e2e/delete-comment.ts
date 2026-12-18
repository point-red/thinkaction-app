import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'

const postOwner = {
  _id: 'owner-1',
  username: 'post.owner',
  fullname: 'Post Owner'
}

const otherUser = {
  _id: 'other-2',
  username: 'other.user',
  fullname: 'Other User'
}

const mockPost = {
  _id: 'post-53',
  userId: postOwner._id,
  userInfo: postOwner,
  categoryName: 'Fitness',
  caption: 'My weekly running goal',
  photo: [],
  likedByCurrent: false,
  likeCount: 1,
  commentCount: 2,
  createdDate: new Date().toISOString()
}

const mockComments = [
  {
    _id: 'comment-other',
    postId: 'post-53',
    userId: otherUser._id,
    userInfo: [otherUser],
    message: 'Comment from another user',
    replyCount: 0,
    createdDate: new Date().toISOString()
  },
  {
    _id: 'comment-own',
    postId: 'post-53',
    userId: postOwner._id,
    userInfo: [postOwner],
    message: 'My own comment on my post',
    replyCount: 0,
    createdDate: new Date().toISOString()
  }
]

Given(
  'I am logged in as the post owner on a post detail page with comments from myself and another user',
  () => {
    cy.intercept('GET', '**/users/history*', { statusCode: 200, body: { status: 'success', data: [] } })
    cy.intercept('GET', '**/posts/post-53', {
      statusCode: 200,
      body: { status: 'success', data: mockPost }
    })
    cy.intercept('GET', '**/comments/post-53', {
      statusCode: 200,
      body: { status: 'success', data: mockComments }
    })
    cy.intercept('DELETE', '**/comments/comment-own', {
      statusCode: 200,
      body: { status: 'success' }
    }).as('deleteComment')

    cy.visit('/post/post-53', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'test-token')
        win.localStorage.setItem('auth.user', JSON.stringify(postOwner))
      }
    })
  }
)

Then("I should not see a delete button on the other user's comment", () => {
  cy.contains('[data-cy="comment-item"]', 'Comment from another user')
    .find('[data-cy="delete-comment-btn"]')
    .should('not.exist')
})

Then('I should see a delete button on my own comment', () => {
  cy.contains('[data-cy="comment-item"]', 'My own comment on my post')
    .find('[data-cy="delete-comment-btn"]')
    .should('be.visible')
})

When('I click the delete button on my own comment and confirm deletion', () => {
  cy.contains('[data-cy="comment-item"]', 'My own comment on my post')
    .find('[data-cy="delete-comment-btn"]')
    .click()
  cy.get('[data-cy="delete-comment-modal"]').should('be.visible')
  cy.get('[data-cy="confirm-delete-comment-btn"]').click()
})

Then('the delete comment API should be called', () => {
  cy.wait('@deleteComment').its('response.statusCode').should('eq', 200)
})

Then('my comment should be removed from the page', () => {
  cy.contains('[data-cy="comment-item"]', 'My own comment on my post').should('not.exist')
  cy.contains('[data-cy="comment-item"]', 'Comment from another user').should('be.visible')
})
