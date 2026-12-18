import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'

const currentUser = {
  _id: 'user-55',
  username: 'alice',
  fullname: 'Alice'
}

const progressItem = {
  _id: 'prog-101',
  caption: 'Completed week 1 running 5km',
  photo: ['https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400'],
  createdDate: new Date().toISOString()
}

const mockPost = {
  _id: 'post-55',
  userId: currentUser._id,
  userInfo: currentUser,
  categoryName: 'Fitness',
  caption: 'Run 5km every week',
  photo: [],
  progress: [progressItem],
  likedByCurrent: false,
  likeCount: 0,
  commentCount: 0,
  createdDate: new Date().toISOString()
}

let storedComments: any[] = []

Given('I am logged in on a post detail page with progress stories', () => {
  storedComments = []
  cy.intercept('GET', '**/users/history*', { statusCode: 200, body: { status: 'success', data: [] } })
  cy.intercept('GET', '**/posts/post-55', {
    statusCode: 200,
    body: { status: 'success', data: mockPost }
  })
  cy.intercept('GET', '**/comments/post-55', (req) => {
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: storedComments }
    })
  })
  cy.intercept('POST', '**/comments', (req) => {
    const newComment = {
      _id: 'comment-prog-1',
      postId: 'post-55',
      userId: currentUser._id,
      userInfo: [currentUser],
      message: req.body.message,
      progressId: req.body.progressId,
      progressInfo: progressItem,
      replyCount: 0,
      createdDate: new Date().toISOString()
    }
    storedComments = [newComment]
    req.reply({
      statusCode: 200,
      body: { status: 'success', data: newComment }
    })
  }).as('postProgressComment')

  cy.visit('/post/post-55', {
    onBeforeLoad(win) {
      win.localStorage.setItem('token', 'test-token')
      win.localStorage.setItem('auth.user', JSON.stringify(currentUser))
    }
  })
})

When('I open the progress story viewer', () => {
  cy.get('[data-cy="open-progress-story-btn"]').first().click()
  cy.get('[data-cy="progress-story-viewer"]').should('be.visible')
  cy.get('[data-cy="progress-caption"]').should('contain', 'Completed week 1 running 5km')
})

When('I submit a progress comment {string}', (message: string) => {
  cy.get('[data-cy="progress-story-viewer"] [data-cy="mention-textarea"]').type(message)
  cy.get('[data-cy="progress-comment-submit-btn"]').click()
})

Then('the comment API should receive the progressId', () => {
  cy.wait('@postProgressComment').then((interception) => {
    expect(interception.request.body.progressId).to.eq('prog-101')
    expect(interception.request.body.message).to.eq('Great milestone!')
  })
  cy.get('[data-cy="close-progress-viewer-btn"]').click()
})

Then('the comment list should display the linked progress badge', () => {
  cy.get('[data-cy="comment-item"]')
    .first()
    .find('[data-cy="comment-progress-badge"]')
    .should('be.visible')
    .and('contain', 'Completed week 1 running 5km')
})
