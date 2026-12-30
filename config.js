// Public Firebase web config. The apiKey identifies the project in the browser
// and is expected to be public. Protect data with Auth + security rules.
export const firebaseConfig = {
  apiKey: 'AIzaSyDpeESFaWpWtFIJTQUcaSBQ9osOI_m6WRA',
  authDomain: 'my-business-1350.firebaseapp.com',
  projectId: 'my-business-1350',
  storageBucket: 'my-business-1350.appspot.com',
  messagingSenderId: '488357749474',
  appId: '1:488357749474:web:0a7d18c3640d40b465b4bb',
};

export const FIRESTORE_PROJECTS_URL =
  'https://firestore.googleapis.com/v1/projects/my-business-1350/databases/(default)/documents/projects';

// TODO(Toby): confirm this is the Google account that should manage the portfolio.
export const ADMIN_EMAILS = ['tobybennett22@gmail.com'];

export function isAdminEmail(email) {
  return Boolean(email) && ADMIN_EMAILS.includes(String(email).toLowerCase());
}
