Feature: Comment on Progress (5.5)

  Scenario: 5.5S1 User comments on a specific progress story
    Given I am logged in on a post detail page with progress stories
    When I open the progress story viewer
    And I submit a progress comment "Great milestone!"
    Then the comment API should receive the progressId
    And the comment list should display the linked progress badge
