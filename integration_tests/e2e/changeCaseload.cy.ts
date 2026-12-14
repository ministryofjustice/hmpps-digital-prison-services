import ChangeCaseloadPage from '../pages/changeCaseload'
import Page from '../pages/page'
import { mockCaseload } from '../../server/mocks/caseloadMock'

context('Change Caseload Page', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.setupUserAuth({ roles: ['ROLE_PRISON'] })
    const caseLoads = [mockCaseload('KMI', 'Kirkham (KMI)'), mockCaseload('MDI', 'Moorland (MDI)', false)]
    cy.setupComponentsData({ caseLoads })
    cy.task('stubSetActiveCaseload')
    cy.signIn({ redirectPath: '/change-caseload' })
  })

  it('should successfully change caseload', () => {
    const page = Page.verifyOnPage(ChangeCaseloadPage)
    page.select().select('MDI')
    page.submitButton().click()
    cy.url().should('not.include', '/change-caseload')
    cy.url().should('eq', `${Cypress.config().baseUrl}/`)
  })

  it('should show error if user somehow inputs invalid data', () => {
    const page = Page.verifyOnPage(ChangeCaseloadPage)
    page.select().then($select => {
      $select.val('INVALID_CASELOAD')
      $select.trigger('change')
    })
    page.submitButton().click()
    cy.get('h1').should('contain.text', 'Sorry, there is a problem with the service')
  })
})
