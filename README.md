# flash-card-app

## Description

This code base creates a general-purpose flash card app. The tech stack is Vue 3, Node, TypeScript, Vite, Axios, Express, Mongoose, and MongoDB. Testing suites used include Vitest and Cypress. Users can sign up for accounts (with password hashing using Argon2id) in order to create decks with cards that can then be read aloud to them in the language of their choice. Users can also test their pronunciation by speaking the contents of the card and receiving assessment feedback on how well their pronunciation matched the native speaker's pronunciation.

## Check Out the App Yourself
You can create a free account and log in to try out the flashcard app. It is hosted in the cloud at https://vast-citadel-56213.herokuapp.com/

## Designed for Both Mobile and Desktop
Using responsive styling, the webpage looks great on both large and small screens.

## A Note About the Project's Early Days
Note: the first two months of this project's code can be found at https://github.com/immortalis-ex-machina/flash-card-application-early-days (at the time, I wanted a clean slate, so I moved my code into this current repository).

## Upgraded to Vue 3
This project has been upgraded from Vue 2 to Vue 3 and uses TypeScript. You can view the original Vue 2 project (before the upgrade) at https://github.com/immortalis-ex-machina/flash-card-application

## :arrow_right: Setting up

- This project was updated to be able to run on Heroku in the cloud. If you would like to run it locally there are a few lines that need to be updated:
- create a .env file
- Inside of the .env file, add the following line of code:

```
mongoURL='mongodb://localhost:27017/flash-card-app'
clientDIST = "/../../client/dist/"
```

- and set up your mongodb to use that url.
- Once those are updated **cd** into the client and run `npm install` and `npm run build`. This will generate a dist folder to be served. Then open a new terminal tab and **cd** to the server folder and run `npm install` and `npm run start`. Open localhost:5000 in web browser.
- Use Node 22.12 or later in the 22.x line, Node 24.x, or Node 26 or later. These versions satisfy both the installed Vite and Vitest requirements.

### Local development with Vite

Set up MongoDB and the server `.env` as described above, then start the server with `npm run dev` in the `server` directory and Vite with `npm run dev` in the `client` directory. Open the URL printed by Vite (normally `http://localhost:5173`). Vite forwards `/api` requests to the Express server on port 5000. If the Vite configuration changes, restart Vite.

Authentication uses server-managed sessions stored in MongoDB and an HTTP-only cookie. In production the cookie requires HTTPS. Existing users will need to sign in again after sessions are introduced.

Login, signup, and account-deletion attempts are limited per account and per IP address in MongoDB (10 per account and 100 per IP within a 15-minute window). Configure HTTPS at the hosting provider, redirect HTTP to HTTPS, and use a protected MongoDB connection with TLS where appropriate. If running behind a trusted reverse proxy, set `TRUST_PROXY_HOPS` to the exact number of trusted proxy hops; leave it unset for direct connections. An incorrect value can make IP-based limits ineffective or group users under the same IP.

### Server security tests

Run `npm test` in the `server` directory to check session handling and account and deck access controls. These tests mock database operations and do not replace testing against a running MongoDB instance.

For an integration check, run the server and client against a disposable local MongoDB database and run the `account-security.cy.ts` Cypress spec. It creates temporary accounts and attempts to delete them afterwards; use a disposable database in case a failed test interrupts cleanup.

## Vitest Testing (Unit Tests)

There is a Vitest browser testing suite in the client folder. Run `npm test` in the client directory for watch mode, or `npx vitest run` for a single run. The configured Playwright browser provider uses Chrome and connects to a local test server.

## Cypress Testing (End-to-End and Integration Testing)

There is also a Cypress testing suite in the client folder. **cd** into the client folder and run `npx cypress open` to open Cypress and see the tests that are available to be run.

## :white_check_mark: Completed Goals

- :white_check_mark: Create Users
- :white_check_mark: Add CSS
- :white_check_mark: Add a way to shuffle the cards
- :white_check_mark: Review cards in a self-rated session, see a summary, and retry cards not remembered
- :white_check_mark: Allow cards to be reordered
- :white_check_mark: Add language support for audio output so that the cards can be read to the user in the specified language
- :white_check_mark: Add a Search Deck Button
- :white_check_mark: Add an Edit Card Button
- :white_check_mark: Add the ability to exit out of the Add Card Process.
- :white_check_mark: Display the card number on each card / the total number of cards in the Deck
- :white_check_mark: Remove language selector on mobile or make the language selector work on mobile
- :white_check_mark: Move the buttons pertaining to the Decks above the card
- :white_check_mark: Fix a bug where a card temporarily displays the front on the back when a card is deleted while viewing the back.
- :white_check_mark: prompt the user to make sure they are certain before deleting a card
- :white_check_mark: Log the user out if the local Storage no longer knows who the user is anymore
- :white_check_mark: Add some UI/UX design
  - :white_check_mark: Design a logo for the website
  - :white_check_mark: New Color Scheme
  - :white_check_mark: Condensed Login/Signup views
  - :white_check_mark: Three bar dropdowns for logout and return to decks functionality
- :white_check_mark: Add a cookies disclaimer
- :white_check_mark: Fix indexing issues when manipulating cards in decks that have been shuffled
- :white_check_mark: Allow the backs of the cards to be shown by default instead of always the fronts
- :white_check_mark: Add a Dark Mode Option
- :white_check_mark: Add the ability to navigate to the desired card number
- :white_check_mark: Give the user the option to delete their account
- :white_check_mark: Add a disclaimer about the use of localStorage
- :white_check_mark: Make the Decks look like more than just buttons (perhaps they could look like notebooks with a background image)
- :white_check_mark: Give the notebooks some colors
- :white_check_mark: Add a little piece of tape to each notebook and change the font to look handwritten (this will make it look more realistic)
- :white_check_mark: The problem with Microsoft Edge having limited language options has been fixed by Microsoft and there are now several hundred language options to choose from for voice in Microsoft Edge. This is way more than before, so the app functionality has been greatly improved.
- :white_check_mark: I made it so the card to be added is shown with more information so that the user better understands the details of the new card that they are creating.
- :white_check_mark: I allowed the dropdown menu to disappear when somewhere else on the page is clicked
- :white_check_mark: I added Cypress testing to verify that a specific user can log in to their account, see their specific library of decks, and use a specific deck.
- :white_check_mark: I added Speech Recognition to test user pronunciation and give a score on how well the pronunciation was understood.
- :white_check_mark: I improved upon the searchDeck function. Partial matches are now found using an algorithm that determines the percentage of similarity for two strings.
- :white_check_mark: I converted the project to TypeScript for better type-safety when compared with Vanilla JavaScript
- :white_check_mark: I migrated the project from Vue 2 to Vue 3
- :white_check_mark: I upgraded from Node 16 to Node 20
- :white_check_mark: I upgraded from the Jest unit testing framework to the Vitest unit testing framework
- :white_check_mark: Upgrade client and server dependencies and update the password hashing implementation to Argon2id
- :white_check_mark: Add human pronunciation recordings from Wikimedia Commons when an exact recording is available, with source and licence information
- :white_check_mark: Simplify language and voice selection with a language dropdown and optional voice settings
- :white_check_mark: Add optional card hints, individual deck cover colors, and browser-storage controls
- :white_check_mark: Add local development support with Vite and proxy API requests to the Express server

## Future Work

- Add voice control of the buttons
- Add a backup for the database
- Save each user's preference for dark or light mode in the database and load that preference the next time that they log in.

### Reviewing a deck

Open a non-empty deck and select the **Review cards** icon. New cards and cards whose review time has arrived appear in the session. Reveal each answer, then choose **Didn't remember**, **Remembered with difficulty**, or **Remembered easily**. Each rating is saved immediately. Cards you didn't remember are due again in 10 minutes and can also be retried at the end of the session. A difficult card is due after at least one day; an easily remembered card starts at one day and its interval grows with subsequent successful reviews. A retry updates the card's schedule too. The summary covers the current round, and the **Show fronts first** / **Show backs first** menu setting determines which side appears first. If nothing is due, the next review time is shown.

### Working with decks and cards

Use the plus button beside the library menu to create a deck and choose its cover color. Each notebook's three-dot menu contains options to rename or delete the deck. On a deck page, use the plus button to add a card, the magnifying glass to search its fronts and backs, and the card's three-dot menu to edit, delete, or move a card. Shuffling is temporary and does not change the saved order.

Cards can include an optional hint. Enter it while adding or editing a card, then use the lightbulb button to reveal or hide it in the deck or during a review session. The globe button opens language settings; computer voices are selected automatically unless you choose one under **Voice settings**. Human recordings are looked up on Wikimedia Commons when requested and may not be available for every card.

### Cookies and browser storage

The sign-in session uses an HTTP-only cookie. The app also uses browser storage for navigation, appearance and language preferences, and a cache of human-recording searches. Choose **Storage details** on the login page or in the menu to review the uses and turn off saved preferences and the persistent recording cache. Turning them off removes those optional browser entries; it does not delete your account, decks, or cards. The app remembers the opt-out in the browser and keeps the sign-in and navigation data it needs for the session. Clearing site data also removes the opt-out and saved notice dismissal.

Storage and privacy requirements depend on the deployment and jurisdiction. Review the app's use of cookies and local storage, including third-party recording requests, before deploying it.

## Videos
https://github.com/immortalis-ex-machina/flash-card-application-vue3-upgrade/assets/59401762/d25a2c87-f0c1-48b2-9ba8-a83e711802cd

https://github.com/immortalis-ex-machina/flash-card-application-vue3-upgrade/assets/59401762/d3ea631d-ea92-4a20-9699-ca5749442e0b

## :camera_flash: Screenshots

![login_page](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/login_page.PNG?raw=true)
![sign_up_page](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/sign_up_page.PNG?raw=true)
![welcome_page](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/welcome_page.PNG?raw=true)
![spanish_el_libro_front](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/spanish_el_libro_front.PNG?raw=true)
![spanish_el_libro_back](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/spanish_el_libro_back.PNG?raw=true)
![showing_off_hamburger_menu](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/showing_off_hamburger_menu.PNG?raw=true)
![JavaScript_deck_new](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/JavaScript_deck_new.PNG?raw=true)
![JavaScript_comment_card_front](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/JavaScript_comment_card_front.PNG?raw=true)
![JavaScript_comment_card_back](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/JavaScript_comment_card_back.PNG?raw=true)
![decks_showing_off_dark_mode_hamburger_menu](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/decks_showing_off_dark_mode_hamburger_menu.PNG?raw=true)
![decks_showing_off_light_mode](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/decks_showing_off_light_mode.PNG?raw=true)
![iphone12_decks](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/iphone12_decks.PNG?raw=true)
![iphone12_hamburger_menu](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/iphone12_hamburger_menu.PNG?raw=true)
![iphone12_login_light](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/iphone12_login_light.PNG?raw=true)
![iphone12_spanish](https://github.com/immortalis-ex-machina/flash-card-application/blob/main/screenshots/iphone12_spanish.PNG?raw=true)
