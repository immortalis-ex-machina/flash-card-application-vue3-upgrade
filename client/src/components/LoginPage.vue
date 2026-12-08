<template>
  <div id="loginPage_css">
    <h1 data-testid="login-h1">Welcome to the Flash Card App!</h1>
    <div id="logoANDkeys"><AppLogo /></div>
    <svg class="study-illustration" viewBox="0 0 320 168" role="img" aria-label="A stack of flash cards">
      <ellipse cx="160" cy="142" rx="126" ry="13" fill="var(--primary-color)" opacity=".09" />
      <g transform="rotate(-12 111 78)">
        <rect x="44" y="26" width="136" height="96" rx="11" fill="var(--quaternary-color)" stroke="var(--primary-color)" stroke-width="2" />
        <path d="M62 55h70M62 68h86M62 81h58" stroke="var(--primary-color)" stroke-width="4" stroke-linecap="round" opacity=".35" />
      </g>
      <g transform="rotate(10 208 82)">
        <rect x="139" y="31" width="136" height="96" rx="11" fill="var(--quaternary-color)" stroke="var(--primary-color)" stroke-width="2" />
        <circle cx="230" cy="63" r="13" fill="var(--button-color)" opacity=".85" />
        <path d="M157 87h80M157 99h56" stroke="var(--primary-color)" stroke-width="4" stroke-linecap="round" opacity=".35" />
      </g>
      <rect x="88" y="33" width="144" height="100" rx="11" fill="var(--tertiary-color)" stroke="var(--primary-color)" stroke-width="2.5" />
      <rect x="102" y="48" width="30" height="30" rx="8" fill="var(--button-color)" />
      <path d="M119 52l-8 11h6l-2 10 9-13h-6l2-8z" fill="#fff" />
      <path d="M143 55h68M143 67h51M103 94h103M103 106h74" stroke="var(--primary-color)" stroke-width="4" stroke-linecap="round" opacity=".7" />
    </svg>
    <br />

    <div id="overarchingLoginDiv">
      <div id="loginSignupSelectDiv">
        <p class="loginSignupText" id="loginParagraph" v-if="showLogin">
          Log In
        </p>
        <button
          class="loginSignupButton_css"
          id="logInButton"
          v-if="!showLogin"
          v-on:click="activateShowLogin()"
        >
          Log In
        </button>
        <button
          class="loginSignupButton_css"
          id="signUpButton"
          v-if="showLogin"
          v-on:click="deActivateShowLogin()"
        >
          Sign Up
        </button>
        <p class="loginSignupText" id="signupParagraph" v-if="!showLogin">
          Sign Up
        </p>
      </div>

      <div id="loginSignupDiv1" v-if="showLogin">
        <input
          data-testid="login-username"
          type="text"
          placeholder="Type your username:"
          v-if="showLogin"
          v-model="userNameInput"
        />
        <br v-if="showLogin" />
        <input
          data-testid="login-password"
          type="password"
          placeholder="Type your password:"
          v-if="showLogin"
          v-model="passwordInput"
          @keyup.enter="logIn"
        />
        <br v-if="showLogin" />
        <button
          data-testid="login-button"
          class="submitButton_css"
          v-if="showLogin"
          v-on:click="logIn()"
        >
          Submit
        </button>
      </div>

      <div id="loginSignupDiv2" v-if="!showLogin">
        <input
          type="text"
          placeholder="Type a new username:"
          v-if="!showLogin"
          v-model="userNameInputNew"
        />
        <br v-if="!showLogin" />
        <input
          type="password"
          placeholder="Type a new password:"
          v-if="!showLogin"
          v-model="passwordInputNew"
          @keyup.enter="signUp"
        />
        <br v-if="!showLogin" />
        <button
          class="submitButton_css"
          v-if="!showLogin"
          v-on:click="signUp()"
        >
          Submit
        </button>
      </div>
    </div>

    <div id="notificationPopup" v-if="!boxAcknowledged">
      <p>This app uses a sign-in cookie and browser storage to remember settings and help it work.</p>
      <button id="notificationButton" type="button" @click="notificationButtonClicked">Dismiss</button>
    </div>
    <div class="storage-details"><StorageInfo /></div>
    <div class="snackbar" id="snackbar1">Incorrect username or password.</div>
    <div class="snackbar" id="snackbar2">UserName Already Taken</div>
    <div class="snackbar" id="snackbar3">Too many attempts. Please try again later.</div>
    <div class="snackbar" id="snackbar5">Unable to log in. Please try again.</div>
    <div class="snackbar" id="snackbar4">
      Please enter a valid username or password.
    </div>
  </div>
</template>

<!-- <script setup lang="ts"></script> -->

<script lang="ts">
import axios from 'axios';
import AppLogo from './AppLogo.vue';
import StorageInfo from './StorageInfo.vue';
const url = '/api/users/';

export default {
  name: 'LoginPage',
  components: { AppLogo, StorageInfo },
  props: {},
  data() {
    return {
      userNameInput: '',
      passwordInput: '',
      userNameInputNew: '',
      passwordInputNew: '',
      showLogin: true,
      boxAcknowledged: false,
    };
  },
  methods: {
    notificationButtonClicked() {
      this.boxAcknowledged = true;
      try { localStorage.setItem('storageNoticeDismissedV1', 'true'); } catch { /* The notice may reappear if storage is unavailable. */ }
    },
    activateShowLogin() {
      this.showLogin = true;
    },
    deActivateShowLogin() {
      this.showLogin = false;
    },
    async logIn() {
      if (this.userNameInput == '' || this.passwordInput == '') {
        this.showSnackBar('snackbar4');
        this.clearLogInInputs();
        return;
      }
      try {
      const responseFromUsers = await axios.post(url + 'login', {
        userName: this.userNameInput,
        userPassword: this.passwordInput,
      });
      const user = responseFromUsers.data;

      this.$emit('emitUser', user);
      this.clearLogInInputs();
      this.$router.push({ path: '/welcome/' });
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        this.showSnackBar(status === 401 ? 'snackbar1' : status === 429 ? 'snackbar3' : 'snackbar5');
        this.passwordInput = '';
      }
    },
    async signUp() {
      if (this.userNameInputNew == '' || this.passwordInputNew == '') {
        this.showSnackBar('snackbar4');
        this.clearSignUpInputs();
        return;
      }
      try {
      const response = await axios.post(url, {
        userName: this.userNameInputNew,
        userPassword: this.passwordInputNew,
      });
      if (response.status == 205) {
        this.showSnackBar('snackbar2');
        this.clearSignUpInputs();
        return;
      }
      const userObj = response.data;
      this.clearSignUpInputs();
      this.$emit('emitUser', userObj);
      this.$router.push({ path: '/welcome/' });
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        this.showSnackBar(status === 429 ? 'snackbar3' : 'snackbar5');
        this.passwordInputNew = '';
      }
    },
    showSnackBar(snackBarNum: string) {
      // Get the snackbar DIV
      let snackBarElement = document.getElementById(snackBarNum);
      // Add the "show" class to DIV
      if (snackBarElement != null) {
        snackBarElement.classList.add('show');
      }
      // After 3 seconds, remove the show class from DIV
      setTimeout(function () {
        if (snackBarElement != null) {
          snackBarElement.classList.remove('show');
        }
      }, 3000);
    },
    clearLogInInputs() {
      this.userNameInput = '';
      this.passwordInput = '';
    },
    clearSignUpInputs() {
      this.userNameInputNew = '';
      this.passwordInputNew = '';
    },
  },
  created() {
    try { this.boxAcknowledged = localStorage.getItem('storageNoticeDismissedV1') === 'true'; } catch { /* Show the notice when storage is unavailable. */ }
  },
};
</script>

<!-- Add "scoped" attribute to limit CSS to this component only -->
<style scoped>
#loginPage_css {
  background-color: var(--tertiary-color);
  color: var(--primary-color);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  /* this extends the background color when you scroll */
  overflow-y: auto;
}

#notificationPopup {
  border: solid var(--primary-color);
  background-color: var(--tertiary-color);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  width: 90%;
  max-width: 30em;
  margin: auto;
  border-radius: 8px;
  padding: 0.75rem;
  text-align: left;
}
#notificationPopup p { flex: 1 1 14rem; margin: 0; }
.storage-details { margin: 0.5rem auto 1rem; }

#logoANDkeys { display: flex; justify-content: center; margin: 1rem 0; }

.study-illustration { display: block; width: min(320px, 80vw); height: auto; margin: 0 auto; }
#notificationButton { background: var(--button-color); color: #fff; cursor: pointer; }
#notificationButton:hover { background: var(--button-hover-color); }
#notificationButton:focus-visible { outline: 3px solid var(--primary-color); outline-offset: 2px; }

#overarchingLoginDiv {
  width: 80%;
  max-width: 30em;
  margin: auto;
}

#loginSignupDiv1 {
  border-bottom: solid var(--primary-color);
  border-left: solid var(--primary-color);
  border-right: solid var(--primary-color);
  margin: auto;
  background-color: var(--primary-color);
  color: var(--tertiary-color);
  border-radius: 0px 15px 15px 15px;
  padding: 0.7em 0em 0.7em 0em;
  margin-bottom: 0.5em;
}

#loginSignupDiv2 {
  border-bottom: solid var(--primary-color);
  border-left: solid var(--primary-color);
  border-right: solid var(--primary-color);
  margin: auto;
  background-color: var(--secondary-color);
  color: var(--tertiary-color);
  border-radius: 0px 15px 15px 15px;
  padding: 0.7em 0em 0.7em 0em;
  margin-bottom: 0.5em;
}

.loginSignupText {
  color: var(--primary-color);
  background-color: var(--quaternary-color);
  width: 30%;
  margin: 0%;
}

.loginSignupButton_css {
  color: var(--primary-color);
  background-color: var(--quaternary-color);
  border-radius: 0%;
  margin: 0%;
  width: 30%;
}

#loginSignupSelectDiv {
  margin: auto;
  display: flex;
}

#logInButton {
  border-bottom: solid var(--primary-color);
  border-radius: 15px 0px 0px 0px;
  background-color: var(--primary-color);
  color: var(--tertiary-color);
  padding: 0.3em;
}

#loginParagraph {
  background-color: var(--primary-color);
  border-top: solid var(--primary-color);
  border-right: solid var(--primary-color);
  border-left: solid var(--primary-color);
  box-shadow: 0px;
  border-radius: 15px 0px 0px 0px;
  color: var(--tertiary-color);
  padding: 0.3em;
}

#signUpButton {
  border-bottom: solid var(--primary-color);
  border-radius: 0px 15px 0px 0px;
  background-color: var(--secondary-color);
  color: var(--tertiary-color);
  padding: 0.3em;
}

#signupParagraph {
  background-color: var(--secondary-color);
  border-top: solid var(--primary-color);
  border-right: solid var(--primary-color);
  border-left: solid var(--primary-color);
  box-shadow: 0px;
  border-radius: 0px 15px 0px 0px;
  color: var(--tertiary-color);
  padding: 0.3em;
}

.submitButton_css {
  color: white;
  background-color: var(--button-color);
}
</style>
