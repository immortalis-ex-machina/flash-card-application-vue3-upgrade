// Run against a local app connected to a disposable MongoDB database.
describe('account security', () => {
  const base = 'http://localhost:5000/api';
  const headers = { 'X-Requested-With': 'XMLHttpRequest' };
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const password = `test-${suffix}`;
  const accounts: Array<{ id: string; cookie: string }> = [];

  afterEach(() => {
    for (const account of accounts) {
      cy.setCookie('flashcard_session', account.cookie);
      cy.request({ method: 'DELETE', url: `${base}/users/${account.id}`, headers, body: { password }, failOnStatusCode: false });
    }
    cy.clearCookies();
  });

  it('enforces sessions, ownership, reauthentication and logout', () => {
    cy.visit('http://localhost:5000/');
    cy.clearCookies();
    cy.request({ url: `${base}/users/me`, failOnStatusCode: false }).its('status').should('eq', 401);

    cy.request({ method: 'POST', url: `${base}/users`, headers, body: { userName: `security-a-${suffix}`, userPassword: password } }).then((user) => {
      expect(user.body).not.to.have.property('userPassword');
      cy.getCookie('flashcard_session').then((cookie) => accounts.push({ id: user.body._id, cookie: cookie!.value }));
      cy.request({ method: 'POST', url: `${base}/decks`, headers, body: { deckName: 'Security test deck' } }).then((deck) => {
        cy.clearCookies();
        cy.request({ method: 'POST', url: `${base}/users`, headers, body: { userName: `security-b-${suffix}`, userPassword: password } }).then((other) => {
          cy.getCookie('flashcard_session').then((cookie) => accounts.push({ id: other.body._id, cookie: cookie!.value }));
          cy.request({ url: `${base}/decks/deck/${deck.body._id}`, failOnStatusCode: false }).its('status').should('eq', 404);
          cy.request({ method: 'DELETE', url: `${base}/decks/${deck.body._id}/deckName`, headers, failOnStatusCode: false }).its('status').should('eq', 404);
          cy.request({ method: 'DELETE', url: `${base}/users/${other.body._id}`, headers, body: { password: 'wrong' }, failOnStatusCode: false }).its('status').should('eq', 403);
          cy.request({ method: 'POST', url: `${base}/users/logout`, headers }).its('status').should('eq', 204);
          cy.request({ url: `${base}/users/me`, failOnStatusCode: false }).its('status').should('eq', 401);
        });
      });
    });

    const login = (userName: string) => cy.request({ method: 'POST', url: `${base}/users/login`, headers, body: { userName, userPassword: 'wrong' }, failOnStatusCode: false });
    login(`security-a-${suffix}`).then((wrong) => {
      login(`missing-${suffix}`).then((unknown) => {
        expect(wrong.status).to.equal(401);
        expect(unknown.status).to.equal(wrong.status);
        expect(unknown.body).to.equal(wrong.body);
      });
    });
    cy.get('[data-testid="login-username"]').type(`security-a-${suffix}`);
    cy.get('[data-testid="login-password"]').type(password);
    cy.get('[data-testid="login-button"]').click();
    cy.location('pathname').should('match', /\/welcome\/?$/);
    cy.contains('Security test deck').should('be.visible');
  });
});
