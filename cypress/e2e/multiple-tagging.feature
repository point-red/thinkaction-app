Feature: Multiple Tagging in Comments (5.4)

  Scenario: 5.4S1 User tags multiple users including a username with a dot
    Given I am logged in on a post detail page for tagging tests
    When I type a comment tagging "@john.doe" and "@jane_smith" using the mention dropdown
    And I submit the tagged comment
    Then the posted comment should render active mention links for "@john.doe" and "@jane_smith"
