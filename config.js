/**
 * Configuration globale du portfolio & Firebase
 * Remplacez les valeurs ci-dessous par celles de votre projet Firebase Console
 * (Paramètres du projet > Vos applications > Configuration SDK).
 * IMPORTANT : Ne jamais stocker de mot de passe ou de clé privée ici.
 */
window.APP_CONFIG = {
    siteUrl: "https://bousserouelmohamed.netlify.app",
    dataJsonPath: "./data.json",
    localStorageKey: "portfolio_profile_override_v1",
    webAuthnStorageKey: "portfolio_webauthn_cred_v1",

    firebase: {
        apiKey: "YOUR_FIREBASE_API_KEY",
        authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
        projectId: "YOUR_PROJECT_ID",
        storageBucket: "YOUR_PROJECT_ID.appspot.com",
        messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
        appId: "YOUR_APP_ID"
    },

    firestoreCollection: "portfolio",
    firestoreDocId: "profile",

    isFirebaseConfigured: function () {
        const fb = this.firebase;
        return Boolean(
            fb &&
            fb.apiKey &&
            !fb.apiKey.startsWith("YOUR_") &&
            fb.projectId &&
            !fb.projectId.startsWith("YOUR_")
        );
    }
};
