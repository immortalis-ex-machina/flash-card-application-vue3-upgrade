describe('Welcome Page', () => {
  const username = `cypress-welcome-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const password = `password-${username}`;
  const headers = { 'X-Requested-With': 'XMLHttpRequest' };
  let userId: string | undefined;

  beforeEach(() => {
    cy.request({ method: 'POST', url: 'http://localhost:5000/api/users', headers, body: { userName: username, userPassword: password } })
      .then(({ body }) => { userId = body._id; });
    cy.clearCookies();
  });

  afterEach(() => {
    if (!userId) return;
    cy.request({ method: 'POST', url: 'http://localhost:5000/api/users/login', headers, body: { userName: username, userPassword: password } });
    cy.request({ method: 'DELETE', url: `http://localhost:5000/api/users/${userId}`, headers, body: { password } });
  });

  it('logs in a user', () => {
    cy.visit('http://localhost:5000/');
    cy.get('[data-testid="login-username"]').type(username);
    cy.get('[data-testid="login-password"]').type(password);
    cy.get('[data-testid="login-button"]').click();
    cy.location('pathname').should('match', /^\/welcome\/?$/);
    cy.get('#hamburgerMenu').click();
    cy.get('#hamburgerDropdown').should('contain.text', username);
  });
});
