Feature: Embed Photo from Unsplash (6.5)

  Scenario: 6.5S1 User searches and embeds an Unsplash photo when creating a weekly goal
    Given I am logged in and on the create weekly goals page
    When I open the Unsplash picker and search for "fitness"
    And I select the first Unsplash photo and confirm
    Then I should see the Unsplash photo preview in the form
    And the Unsplash download tracking endpoint should be called
