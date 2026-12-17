Feature: Delete Comment (5.3)

  Scenario: 5.3F2 Post owner cannot delete another user's comment
    Given I am logged in as the post owner on a post detail page with comments from myself and another user
    Then I should not see a delete button on the other user's comment
    And I should see a delete button on my own comment

  Scenario: 5.3S1 Comment owner deletes their own comment with confirmation
    Given I am logged in as the post owner on a post detail page with comments from myself and another user
    When I click the delete button on my own comment and confirm deletion
    Then the delete comment API should be called
    And my comment should be removed from the page
