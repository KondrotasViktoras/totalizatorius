// Importuojame Firebase V10 modulius
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    onAuthStateChanged, 
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    setDoc,
    collection,
    getDocs,
    writeBatch,
    query,
    where,
    increment
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCSBNIdHPuxiq2JntnH-rJk1MY0QB39e9c",
  authDomain: "fifa-totalizatorius-2026.firebaseapp.com",
  projectId: "fifa-totalizatorius-2026",
  storageBucket: "fifa-totalizatorius-2026.firebasestorage.app",
  messagingSenderId: "134961816435",
  appId: "1:134961816435:web:c57d9d91a3a908b5d25b06"
};

// Inicializuojame Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// TODO: ĮRAŠYKITE SAVO EL. PAŠTĄ, KAD MATYTUMĖTE ADMIN ZONĄ
const ADMIN_EMAIL = "viktoras.kondrotas@gmail.com";

// DOM Elementai
const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const authForm = document.getElementById('auth-form');
const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const nameInput = document.getElementById('name-input');
const authBtn = document.getElementById('auth-btn');
const toggleAuthModeBtn = document.getElementById('toggle-auth-mode');
const authError = document.getElementById('auth-error');
const logoutBtn = document.getElementById('logout-btn');
const userDisplayName = document.getElementById('user-display-name');
const authModeText = document.getElementById('auth-mode-text');

// Būsenos kintamasis
let isLoginMode = true;

// UI keitimas tarp "Prisijungti" ir "Registruotis"
toggleAuthModeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    authError.classList.add('hidden'); // Paslepiame senas klaidas

    if (isLoginMode) {
        nameInput.classList.add('hidden');
        nameInput.required = false;
        authBtn.textContent = 'Prisijungti';
        authModeText.textContent = 'Neturite paskyros? ';
        toggleAuthModeBtn.textContent = 'Registruotis';
    } else {
        nameInput.classList.remove('hidden');
        nameInput.required = true;
        authBtn.textContent = 'Registruotis';
        authModeText.textContent = 'Jau turite paskyrą? ';
        toggleAuthModeBtn.textContent = 'Prisijungti';
    }
});

// Formos pateikimas (Registracija / Prisijungimas)
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.classList.add('hidden');
    
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    const name = nameInput.value.trim();

    try {
        if (isLoginMode) {
            // Vykdome prisijungimą
            await signInWithEmailAndPassword(auth, email, password);
        } else {
            // Vykdome registraciją
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Atnaujiname vartotojo profilį su įvestu vardu
            await updateProfile(user, { displayName: name });
            
            // Išsaugome vartotoją į Firestore duomenų bazę lyderių lentelei
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                displayName: name,
                totalPoints: 0 // Visi pradeda su 0 taškų
            });
        }
    } catch (error) {
        // Paprastas klaidų vertimas į lietuvių kalbą
        if(error.code === 'auth/email-already-in-use') authError.textContent = "Šis el. paštas jau naudojamas.";
        else if(error.code === 'auth/invalid-credential') authError.textContent = "Neteisingi prisijungimo duomenys.";
        else if(error.code === 'auth/weak-password') authError.textContent = "Slaptažodis per silpnas (turi būti bent 6 simboliai).";
        else authError.textContent = "Klaida: " + error.message;
        
        authError.classList.remove('hidden');
    }
});

// Atsijungimo logika
logoutBtn.addEventListener('click', () => {
    signOut(auth);
});

// Stebime vartotojo būseną (Ar jis prisijungęs ar atsijungęs)
onAuthStateChanged(auth, (user) => {
    if (user) {
        // Vartotojas prisijungęs - parodome aplikaciją
        authScreen.classList.add('hidden');
        appScreen.classList.remove('hidden');
        userDisplayName.textContent = user.displayName || "Žaidėjas";
        
        // Patikriname ar vartotojas yra adminas
        if (user.email === ADMIN_EMAIL) {
            document.getElementById('tab-admin-btn').classList.remove('hidden');
        } else {
            document.getElementById('tab-admin-btn').classList.add('hidden');
        }
        
        // Jei esame prisijungę, užkrauname varžybas
        if (typeof renderMatches === "function") {
            renderMatches();
        }
    } else {
        // Vartotojas neprisijungęs - parodome login ekraną
        authScreen.classList.remove('hidden');
        appScreen.classList.add('hidden');
        
        // Išvalome formos laukelius
        emailInput.value = '';
        passwordInput.value = '';
        nameInput.value = '';
    }
});

// --- VARŽYBŲ LOGIKA (PRASIDEDA NUO 2026-06-08) ---
const matchesContainer = document.getElementById('matches-container');

// Visas pilnas 104 varžybų sąrašas
const initialMatches = [
    { id: "match_001", teamA: "Mexico", teamB: "South Africa", datetime: "2026-06-11T22:00:00", stage: "group", group: "Group A", realScoreA: null, realScoreB: null },
    { id: "match_002", teamA: "Korea Republic", teamB: "Czechia", datetime: "2026-06-12T05:00:00", stage: "group", group: "Group A", realScoreA: null, realScoreB: null },
    { id: "match_003", teamA: "Canada", teamB: "Bosnia and Herzegovina", datetime: "2026-06-12T22:00:00", stage: "group", group: "Group B", realScoreA: null, realScoreB: null },
    { id: "match_004", teamA: "USA", teamB: "Paraguay", datetime: "2026-06-13T04:00:00", stage: "group", group: "Group D", realScoreA: null, realScoreB: null },
    { id: "match_005", teamA: "Qatar", teamB: "Switzerland", datetime: "2026-06-13T22:00:00", stage: "group", group: "Group B", realScoreA: null, realScoreB: null },
    { id: "match_006", teamA: "Brazil", teamB: "Morocco", datetime: "2026-06-14T01:00:00", stage: "group", group: "Group C", realScoreA: null, realScoreB: null },
    { id: "match_007", teamA: "Haiti", teamB: "Scotland", datetime: "2026-06-14T04:00:00", stage: "group", group: "Group C", realScoreA: null, realScoreB: null },
    { id: "match_008", teamA: "Australia", teamB: "Türkiye", datetime: "2026-06-14T07:00:00", stage: "group", group: "Group D", realScoreA: null, realScoreB: null },
    { id: "match_009", teamA: "Germany", teamB: "Curaçao", datetime: "2026-06-14T20:00:00", stage: "group", group: "Group E", realScoreA: null, realScoreB: null },
    { id: "match_010", teamA: "Netherlands", teamB: "Japan", datetime: "2026-06-14T23:00:00", stage: "group", group: "Group F", realScoreA: null, realScoreB: null },
    { id: "match_011", teamA: "Côte d'Ivoire", teamB: "Ecuador", datetime: "2026-06-15T02:00:00", stage: "group", group: "Group E", realScoreA: null, realScoreB: null },
    { id: "match_012", teamA: "Sweden", teamB: "Tunisia", datetime: "2026-06-15T05:00:00", stage: "group", group: "Group F", realScoreA: null, realScoreB: null },
    { id: "match_013", teamA: "Spain", teamB: "Cabo Verde", datetime: "2026-06-15T19:00:00", stage: "group", group: "Group H", realScoreA: null, realScoreB: null },
    { id: "match_014", teamA: "Belgium", teamB: "Egypt", datetime: "2026-06-15T22:00:00", stage: "group", group: "Group G", realScoreA: null, realScoreB: null },
    { id: "match_015", teamA: "Saudi Arabia", teamB: "Uruguay", datetime: "2026-06-16T01:00:00", stage: "group", group: "Group H", realScoreA: null, realScoreB: null },
    { id: "match_016", teamA: "IR Iran", teamB: "New Zealand", datetime: "2026-06-16T04:00:00", stage: "group", group: "Group G", realScoreA: null, realScoreB: null },
    { id: "match_017", teamA: "France", teamB: "Senegal", datetime: "2026-06-16T22:00:00", stage: "group", group: "Group I", realScoreA: null, realScoreB: null },
    { id: "match_018", teamA: "Iraq", teamB: "Norway", datetime: "2026-06-17T01:00:00", stage: "group", group: "Group I", realScoreA: null, realScoreB: null },
    { id: "match_019", teamA: "Argentina", teamB: "Algeria", datetime: "2026-06-17T04:00:00", stage: "group", group: "Group J", realScoreA: null, realScoreB: null },
    { id: "match_020", teamA: "Austria", teamB: "Jordan", datetime: "2026-06-17T07:00:00", stage: "group", group: "Group J", realScoreA: null, realScoreB: null },
    { id: "match_021", teamA: "Portugal", teamB: "Congo DR", datetime: "2026-06-17T20:00:00", stage: "group", group: "Group K", realScoreA: null, realScoreB: null },
    { id: "match_022", teamA: "England", teamB: "Croatia", datetime: "2026-06-17T23:00:00", stage: "group", group: "Group L", realScoreA: null, realScoreB: null },
    { id: "match_023", teamA: "Ghana", teamB: "Panama", datetime: "2026-06-18T02:00:00", stage: "group", group: "Group L", realScoreA: null, realScoreB: null },
    { id: "match_024", teamA: "Uzbekistan", teamB: "Colombia", datetime: "2026-06-18T05:00:00", stage: "group", group: "Group K", realScoreA: null, realScoreB: null },
    { id: "match_025", teamA: "Czechia", teamB: "South Africa", datetime: "2026-06-18T19:00:00", stage: "group", group: "Group A", realScoreA: null, realScoreB: null },
    { id: "match_026", teamA: "Switzerland", teamB: "Bosnia and Herzegovina", datetime: "2026-06-18T22:00:00", stage: "group", group: "Group B", realScoreA: null, realScoreB: null },
    { id: "match_027", teamA: "Canada", teamB: "Qatar", datetime: "2026-06-19T01:00:00", stage: "group", group: "Group B", realScoreA: null, realScoreB: null },
    { id: "match_028", teamA: "Mexico", teamB: "Korea Republic", datetime: "2026-06-19T04:00:00", stage: "group", group: "Group A", realScoreA: null, realScoreB: null },
    { id: "match_029", teamA: "USA", teamB: "Australia", datetime: "2026-06-19T22:00:00", stage: "group", group: "Group D", realScoreA: null, realScoreB: null },
    { id: "match_030", teamA: "Scotland", teamB: "Morocco", datetime: "2026-06-20T01:00:00", stage: "group", group: "Group C", realScoreA: null, realScoreB: null },
    { id: "match_031", teamA: "Brazil", teamB: "Haiti", datetime: "2026-06-20T03:30:00", stage: "group", group: "Group C", realScoreA: null, realScoreB: null },
    { id: "match_032", teamA: "Türkiye", teamB: "Paraguay", datetime: "2026-06-20T06:00:00", stage: "group", group: "Group D", realScoreA: null, realScoreB: null },
    { id: "match_033", teamA: "Netherlands", teamB: "Sweden", datetime: "2026-06-20T20:00:00", stage: "group", group: "Group F", realScoreA: null, realScoreB: null },
    { id: "match_034", teamA: "Germany", teamB: "Côte d'Ivoire", datetime: "2026-06-20T23:00:00", stage: "group", group: "Group E", realScoreA: null, realScoreB: null },
    { id: "match_035", teamA: "Ecuador", teamB: "Curaçao", datetime: "2026-06-21T03:00:00", stage: "group", group: "Group E", realScoreA: null, realScoreB: null },
    { id: "match_036", teamA: "Tunisia", teamB: "Japan", datetime: "2026-06-21T07:00:00", stage: "group", group: "Group F", realScoreA: null, realScoreB: null },
    { id: "match_037", teamA: "Spain", teamB: "Saudi Arabia", datetime: "2026-06-21T19:00:00", stage: "group", group: "Group H", realScoreA: null, realScoreB: null },
    { id: "match_038", teamA: "Belgium", teamB: "IR Iran", datetime: "2026-06-21T22:00:00", stage: "group", group: "Group G", realScoreA: null, realScoreB: null },
    { id: "match_039", teamA: "Uruguay", teamB: "Cabo Verde", datetime: "2026-06-22T01:00:00", stage: "group", group: "Group H", realScoreA: null, realScoreB: null },
    { id: "match_040", teamA: "New Zealand", teamB: "Egypt", datetime: "2026-06-22T04:00:00", stage: "group", group: "Group G", realScoreA: null, realScoreB: null },
    { id: "match_041", teamA: "Argentina", teamB: "Austria", datetime: "2026-06-22T20:00:00", stage: "group", group: "Group J", realScoreA: null, realScoreB: null },
    { id: "match_042", teamA: "France", teamB: "Iraq", datetime: "2026-06-23T00:00:00", stage: "group", group: "Group I", realScoreA: null, realScoreB: null },
    { id: "match_043", teamA: "Norway", teamB: "Senegal", datetime: "2026-06-23T03:00:00", stage: "group", group: "Group I", realScoreA: null, realScoreB: null },
    { id: "match_044", teamA: "Jordan", teamB: "Algeria", datetime: "2026-06-23T06:00:00", stage: "group", group: "Group J", realScoreA: null, realScoreB: null },
    { id: "match_045", teamA: "Portugal", teamB: "Uzbekistan", datetime: "2026-06-23T20:00:00", stage: "group", group: "Group K", realScoreA: null, realScoreB: null },
    { id: "match_046", teamA: "England", teamB: "Ghana", datetime: "2026-06-23T23:00:00", stage: "group", group: "Group L", realScoreA: null, realScoreB: null },
    { id: "match_047", teamA: "Panama", teamB: "Croatia", datetime: "2026-06-24T02:00:00", stage: "group", group: "Group L", realScoreA: null, realScoreB: null },
    { id: "match_048", teamA: "Colombia", teamB: "Congo DR", datetime: "2026-06-24T05:00:00", stage: "group", group: "Group K", realScoreA: null, realScoreB: null },
    { id: "match_049", teamA: "Switzerland", teamB: "Canada", datetime: "2026-06-24T22:00:00", stage: "group", group: "Group B", realScoreA: null, realScoreB: null },
    { id: "match_050", teamA: "Bosnia and Herzegovina", teamB: "Qatar", datetime: "2026-06-24T22:00:00", stage: "group", group: "Group B", realScoreA: null, realScoreB: null },
    { id: "match_051", teamA: "Scotland", teamB: "Brazil", datetime: "2026-06-25T01:00:00", stage: "group", group: "Group C", realScoreA: null, realScoreB: null },
    { id: "match_052", teamA: "Morocco", teamB: "Haiti", datetime: "2026-06-25T01:00:00", stage: "group", group: "Group C", realScoreA: null, realScoreB: null },
    { id: "match_053", teamA: "Czechia", teamB: "Mexico", datetime: "2026-06-25T04:00:00", stage: "group", group: "Group A", realScoreA: null, realScoreB: null },
    { id: "match_054", teamA: "South Africa", teamB: "Korea Republic", datetime: "2026-06-25T04:00:00", stage: "group", group: "Group A", realScoreA: null, realScoreB: null },
    { id: "match_055", teamA: "Curaçao", teamB: "Côte d'Ivoire", datetime: "2026-06-25T23:00:00", stage: "group", group: "Group E", realScoreA: null, realScoreB: null },
    { id: "match_056", teamA: "Ecuador", teamB: "Germany", datetime: "2026-06-25T23:00:00", stage: "group", group: "Group E", realScoreA: null, realScoreB: null },
    { id: "match_057", teamA: "Japan", teamB: "Sweden", datetime: "2026-06-26T02:00:00", stage: "group", group: "Group F", realScoreA: null, realScoreB: null },
    { id: "match_058", teamA: "Tunisia", teamB: "Netherlands", datetime: "2026-06-26T02:00:00", stage: "group", group: "Group F", realScoreA: null, realScoreB: null },
    { id: "match_059", teamA: "Türkiye", teamB: "USA", datetime: "2026-06-26T05:00:00", stage: "group", group: "Group D", realScoreA: null, realScoreB: null },
    { id: "match_060", teamA: "Paraguay", teamB: "Australia", datetime: "2026-06-26T05:00:00", stage: "group", group: "Group D", realScoreA: null, realScoreB: null },
    { id: "match_061", teamA: "Norway", teamB: "France", datetime: "2026-06-26T22:00:00", stage: "group", group: "Group I", realScoreA: null, realScoreB: null },
    { id: "match_062", teamA: "Senegal", teamB: "Iraq", datetime: "2026-06-26T22:00:00", stage: "group", group: "Group I", realScoreA: null, realScoreB: null },
    { id: "match_063", teamA: "Cabo Verde", teamB: "Saudi Arabia", datetime: "2026-06-27T03:00:00", stage: "group", group: "Group H", realScoreA: null, realScoreB: null },
    { id: "match_064", teamA: "Uruguay", teamB: "Spain", datetime: "2026-06-27T03:00:00", stage: "group", group: "Group H", realScoreA: null, realScoreB: null },
    { id: "match_065", teamA: "Egypt", teamB: "IR Iran", datetime: "2026-06-27T06:00:00", stage: "group", group: "Group G", realScoreA: null, realScoreB: null },
    { id: "match_066", teamA: "New Zealand", teamB: "Belgium", datetime: "2026-06-27T06:00:00", stage: "group", group: "Group G", realScoreA: null, realScoreB: null },
    { id: "match_067", teamA: "Panama", teamB: "England", datetime: "2026-06-28T00:00:00", stage: "group", group: "Group L", realScoreA: null, realScoreB: null },
    { id: "match_068", teamA: "Croatia", teamB: "Ghana", datetime: "2026-06-28T00:00:00", stage: "group", group: "Group L", realScoreA: null, realScoreB: null },
    { id: "match_069", teamA: "Colombia", teamB: "Portugal", datetime: "2026-06-28T02:30:00", stage: "group", group: "Group K", realScoreA: null, realScoreB: null },
    { id: "match_070", teamA: "Congo DR", teamB: "Uzbekistan", datetime: "2026-06-28T02:30:00", stage: "group", group: "Group K", realScoreA: null, realScoreB: null },
    { id: "match_071", teamA: "Algeria", teamB: "Austria", datetime: "2026-06-28T05:00:00", stage: "group", group: "Group J", realScoreA: null, realScoreB: null },
    { id: "match_072", teamA: "Jordan", teamB: "Argentina", datetime: "2026-06-28T05:00:00", stage: "group", group: "Group J", realScoreA: null, realScoreB: null },
    { id: "match_073", teamA: "2A", teamB: "2B", datetime: "2026-06-28T22:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_074", teamA: "1C", teamB: "2F", datetime: "2026-06-29T20:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_075", teamA: "1E", teamB: "3ABCDF", datetime: "2026-06-29T23:30:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_076", teamA: "1F", teamB: "2C", datetime: "2026-06-30T04:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_077", teamA: "2E", teamB: "2I", datetime: "2026-06-30T20:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_078", teamA: "1I", teamB: "3CDFGH", datetime: "2026-07-01T00:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_079", teamA: "1A", teamB: "3CEFHI", datetime: "2026-07-01T04:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_080", teamA: "1L", teamB: "3EHIJK", datetime: "2026-07-01T19:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_081", teamA: "1G", teamB: "3AEHIJ", datetime: "2026-07-01T23:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_082", teamA: "1D", teamB: "3BEFIJ", datetime: "2026-07-02T03:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_083", teamA: "1H", teamB: "2J", datetime: "2026-07-02T22:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_084", teamA: "2K", teamB: "2L", datetime: "2026-07-03T02:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_085", teamA: "1B", teamB: "3EFGIJ", datetime: "2026-07-03T06:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_086", teamA: "2D", teamB: "2G", datetime: "2026-07-03T21:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_087", teamA: "1J", teamB: "2H", datetime: "2026-07-04T01:00:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_088", teamA: "1K", teamB: "3DEIJL", datetime: "2026-07-04T04:30:00", stage: "round_32", group: "Round of 32", realScoreA: null, realScoreB: null },
    { id: "match_089", teamA: "W73", teamB: "W75", datetime: "2026-07-04T20:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_090", teamA: "W74", teamB: "W77", datetime: "2026-07-05T00:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_091", teamA: "W76", teamB: "W78", datetime: "2026-07-05T23:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_092", teamA: "W79", teamB: "W80", datetime: "2026-07-06T03:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_093", teamA: "W83", teamB: "W84", datetime: "2026-07-06T22:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_094", teamA: "W81", teamB: "W82", datetime: "2026-07-07T03:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_095", teamA: "W86", teamB: "W88", datetime: "2026-07-07T19:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_096", teamA: "W85", teamB: "W87", datetime: "2026-07-07T23:00:00", stage: "round_16", group: "Round of 16", realScoreA: null, realScoreB: null },
    { id: "match_097", teamA: "W89", teamB: "W90", datetime: "2026-07-09T23:00:00", stage: "quarter", group: "Quarter-final", realScoreA: null, realScoreB: null },
    { id: "match_098", teamA: "W93", teamB: "W94", datetime: "2026-07-10T22:00:00", stage: "quarter", group: "Quarter-final", realScoreA: null, realScoreB: null },
    { id: "match_099", teamA: "W91", teamB: "W92", datetime: "2026-07-12T00:00:00", stage: "quarter", group: "Quarter-final", realScoreA: null, realScoreB: null },
    { id: "match_100", teamA: "W95", teamB: "W96", datetime: "2026-07-12T04:00:00", stage: "quarter", group: "Quarter-final", realScoreA: null, realScoreB: null },
    { id: "match_101", teamA: "W97", teamB: "W98", datetime: "2026-07-14T22:00:00", stage: "semi", group: "Semi-final", realScoreA: null, realScoreB: null },
    { id: "match_102", teamA: "W99", teamB: "W100", datetime: "2026-07-15T22:00:00", stage: "semi", group: "Semi-final", realScoreA: null, realScoreB: null },
    { id: "match_103", teamA: "RU101", teamB: "RU102", datetime: "2026-07-19T00:00:00", stage: "final", group: "Play-off for 3rd", realScoreA: null, realScoreB: null },
    { id: "match_104", teamA: "W101", teamB: "W102", datetime: "2026-07-19T22:00:00", stage: "final", group: "Final", realScoreA: null, realScoreB: null }
];

// Valstybių vėliavų žodynas (ISO kodai, pritaikyti flagcdn.com)
const flags = {
    "Mexico": "mx", "South Africa": "za", "Korea Republic": "kr", "Czechia": "cz",
    "Canada": "ca", "Bosnia and Herzegovina": "ba", "USA": "us", "Paraguay": "py",
    "Qatar": "qa", "Switzerland": "ch", "Brazil": "br", "Morocco": "ma",
    "Haiti": "ht", "Scotland": "gb-sct", "Australia": "au", "Türkiye": "tr",
    "Germany": "de", "Curaçao": "cw", "Netherlands": "nl", "Japan": "jp",
    "Côte d'Ivoire": "ci", "Ecuador": "ec", "Sweden": "se", "Tunisia": "tn",
    "Spain": "es", "Cabo Verde": "cv", "Belgium": "be", "Egypt": "eg",
    "Saudi Arabia": "sa", "Uruguay": "uy", "IR Iran": "ir", "New Zealand": "nz",
    "France": "fr", "Senegal": "sn", "Iraq": "iq", "Norway": "no",
    "Argentina": "ar", "Algeria": "dz", "Austria": "at", "Jordan": "jo",
    "Portugal": "pt", "Congo DR": "cd", "England": "gb-eng", "Croatia": "hr",
    "Ghana": "gh", "Panama": "pa", "Uzbekistan": "uz", "Colombia": "co"
};

// Vėliavos atvaizdavimo funkcija
function getFlagHtml(teamName, marginClass) {
    const code = flags[teamName];
    if (!code) return ''; // Jei tai W73, 1A ir pan., vėliavos nerodome
    return `<img src="https://flagcdn.com/w20/${code}.png" srcset="https://flagcdn.com/w40/${code}.png 2x" alt="${teamName}" class="w-5 h-auto rounded-sm shadow-sm flex-shrink-0 ${marginClass}">`;
}

async function renderMatches() {
    const user = auth.currentUser;
    if (!user || !matchesContainer) return;

    matchesContainer.innerHTML = '<p class="text-slate-500 col-span-2 text-center">Kraunama...</p>';

    try {
        let matchesSnapshot = await getDocs(collection(db, "matches"));
        let matches = [];
        
        // PATOBULINTA APSAUGA: Užkrauname varžybas tik tada, jei duomenų bazė yra visiškai tuščia.
        // Tai apsaugo nuo atsitiktinio duomenų perrašymo ateityje.
        if (matchesSnapshot.empty) {
            try {
                const batch = writeBatch(db);
                initialMatches.forEach(match => {
                    const matchRef = doc(db, "matches", match.id);
                    batch.set(matchRef, match);
                });
                await batch.commit();
                console.log("Duomenų bazė buvo tuščia. Sėkmingai įrašytos visos 104 varžybos!");
                matchesSnapshot = await getDocs(collection(db, "matches")); // Perskaitome duomenis iš naujo
            } catch (e) { console.error("Kritinė klaida bandant įrašyti varžybas:", e); }
        } else {
            matchesSnapshot.forEach(doc => matches.push({ id: doc.id, ...doc.data() }));
        }
        
        matches.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

        const predictionsQ = query(collection(db, "predictions"), where("userId", "==", user.uid));
        const predictionsSnapshot = await getDocs(predictionsQ);
        let userPredictions = {};
        predictionsSnapshot.forEach(doc => {
            userPredictions[doc.data().matchId] = doc.data();
        });

        matchesContainer.innerHTML = ''; 

        matches.forEach(match => {
            const prediction = userPredictions[match.id];
            const predA = prediction ? prediction.predictedScoreA : '';
            const predB = prediction ? prediction.predictedScoreB : '';
            
            const matchDate = new Date(match.datetime);
            const dateString = matchDate.toLocaleString('lt-LT', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            
            const matchTimeMs = matchDate.getTime();
            let isLocked = false;
            // Užrakinama tik jei dabartinis laikas praėjo / liko mažiau nei 5 minutės iki varžybų
            if (!isNaN(matchTimeMs)) {
                isLocked = Date.now() >= (matchTimeMs - 5 * 60 * 1000);
            }
            
            const isCompleted = match.realScoreA !== null && match.realScoreB !== null;
            const disableInputs = isLocked || isCompleted ? 'disabled' : '';

            const card = document.createElement('div');
            card.className = "bg-white rounded-xl shadow-sm p-5 border border-slate-100 flex flex-col";
            card.innerHTML = `
                <div class="text-xs text-slate-400 font-bold mb-3 text-center uppercase tracking-wider">
                    ${dateString} • ${match.group}
                </div>
                <div class="flex justify-between items-center mb-4">
                    <div class="w-1/3 flex justify-end items-center text-right font-bold text-slate-700 pr-2">
                        <span class="truncate leading-tight" title="${match.teamA}">${match.teamA === "Bosnia and Herzegovina" ? "B&H" : match.teamA}</span>
                        ${getFlagHtml(match.teamA, 'ml-1 sm:ml-2')}
                    </div>
                    <div class="w-1/3 flex justify-center items-center gap-1 sm:gap-2">
                        <input type="number" min="0" id="predA_${match.id}" value="${predA}" ${disableInputs}
                            class="w-10 h-10 text-center border rounded font-bold focus:outline-none focus:border-emerald-500 ${isLocked ? 'bg-slate-50 text-slate-400' : ''}">
                        <span class="text-slate-300 font-bold">:</span>
                        <input type="number" min="0" id="predB_${match.id}" value="${predB}" ${disableInputs}
                            class="w-10 h-10 text-center border rounded font-bold focus:outline-none focus:border-emerald-500 ${isLocked ? 'bg-slate-50 text-slate-400' : ''}">
                    </div>
                    <div class="w-1/3 flex justify-start items-center text-left font-bold text-slate-700 pl-2">
                        ${getFlagHtml(match.teamB, 'mr-1 sm:mr-2')}
                        <span class="truncate leading-tight" title="${match.teamB}">${match.teamB === "Bosnia and Herzegovina" ? "B&H" : match.teamB}</span>
                    </div>
                </div>
                ${isCompleted ? 
                    `<div class="text-center text-sm font-bold text-emerald-600 bg-emerald-50 py-1.5 rounded mb-2 border border-emerald-100">Uždirbta taškų: ${prediction ? (prediction.pointsAwarded || 0) : 0}</div>
                     <div class="text-center text-xs font-bold text-slate-500">Tikras rezultatas: <span class="text-slate-800 text-sm">${match.realScoreA} : ${match.realScoreB}</span></div>` :
                 isLocked ? 
                    `<div class="text-center text-xs text-rose-500 font-bold bg-rose-50 py-2 rounded border border-rose-100">Spėjimai užrakinti</div>` : 
                    `<button onclick="savePrediction('${match.id}', this)" class="w-full bg-emerald-50 text-emerald-600 py-2 rounded-lg hover:bg-emerald-100 transition text-sm font-bold border border-emerald-100">
                        Išsaugoti spėjimą
                    </button>`
                }
            `;
            matchesContainer.appendChild(card);
        });
    } catch (error) {
        console.error(error);
        matchesContainer.innerHTML = '<p class="text-red-500 col-span-2">Nepavyko užkrauti varžybų.</p>';
    }
}

window.savePrediction = async function(matchId, btnElement) {
    const user = auth.currentUser;
    if (!user) return alert("Turite prisijungti!");

    const predA_input = document.getElementById(`predA_${matchId}`).value;
    const predB_input = document.getElementById(`predB_${matchId}`).value;

    if (predA_input === '' || predB_input === '') return alert("Įveskite abiejų komandų rezultatus!");

    const predictionId = `${user.uid}_${matchId}`;
    const originalText = btnElement.innerText;
    
    // Pakeičiame mygtuko tekstą vizualiam patogumui
    btnElement.innerText = "Saugoma...";
    btnElement.disabled = true;

    try {
        await setDoc(doc(db, "predictions", predictionId), {
            id: predictionId,
            userId: user.uid,
            matchId: matchId,
            predictedScoreA: parseInt(predA_input),
            predictedScoreB: parseInt(predB_input),
            pointsAwarded: 0
        });
        
        btnElement.innerText = "Išsaugota! ✓";
        btnElement.classList.replace("bg-emerald-50", "bg-emerald-500");
        btnElement.classList.replace("text-emerald-600", "text-white");
        
        setTimeout(() => {
            btnElement.innerText = originalText;
            btnElement.disabled = false;
            btnElement.classList.replace("bg-emerald-500", "bg-emerald-50");
            btnElement.classList.replace("text-white", "text-emerald-600");
        }, 2000);

    } catch (error) {
        console.error(error);
        alert("Nepavyko išsaugoti spėjimo.");
        btnElement.innerText = originalText;
        btnElement.disabled = false;
    }
};

// --- TABŲ LOGIKA (Meniu perjungimas) ---
const tabMatchesBtn = document.getElementById('tab-matches-btn');
const tabGroupsBtn = document.getElementById('tab-groups-btn');
const tabLeaderboardBtn = document.getElementById('tab-leaderboard-btn');
const tabRulesBtn = document.getElementById('tab-rules-btn');
const tabAdminBtn = document.getElementById('tab-admin-btn');

const viewMatches = document.getElementById('view-matches');
const viewGroups = document.getElementById('view-groups');
const viewLeaderboard = document.getElementById('view-leaderboard');
const viewRules = document.getElementById('view-rules');
const viewAdmin = document.getElementById('view-admin');

function switchTab(activeBtn, activeView) {
    const inactiveClasses = ['text-slate-500', 'font-medium'];
    const activeClasses = ['text-emerald-700', 'font-bold', 'border-b-2', 'border-emerald-600'];
    
    // Nuimame aktyvias klases nuo visų mygtukų
    [tabMatchesBtn, tabGroupsBtn, tabLeaderboardBtn, tabRulesBtn, tabAdminBtn].forEach(btn => {
        btn.classList.remove(...activeClasses);
        btn.classList.add(...inactiveClasses);
    });
    
    // Pridedame aktyvias klases pasirinktam mygtukui
    activeBtn.classList.remove(...inactiveClasses);
    if (activeBtn === tabAdminBtn) {
        activeBtn.classList.add('text-rose-700', 'font-bold', 'border-b-2', 'border-rose-600');
    } else {
        activeBtn.classList.add(...activeClasses);
    }
    
    // Paslepiame visus langus
    [viewMatches, viewGroups, viewLeaderboard, viewRules, viewAdmin].forEach(view => view.classList.add('hidden'));
    
    // Parodome pasirinktą langą
    activeView.classList.remove('hidden');
}

tabMatchesBtn.addEventListener('click', () => {
    switchTab(tabMatchesBtn, viewMatches);
    renderMatches();
});

tabGroupsBtn.addEventListener('click', () => {
    switchTab(tabGroupsBtn, viewGroups);
    renderGroups();
});

tabLeaderboardBtn.addEventListener('click', () => {
    switchTab(tabLeaderboardBtn, viewLeaderboard);
    renderLeaderboard();
});

tabRulesBtn.addEventListener('click', () => {
    switchTab(tabRulesBtn, viewRules);
});

tabAdminBtn.addEventListener('click', () => {
    switchTab(tabAdminBtn, viewAdmin);
    renderAdminMatches();
});

// --- GRUPIŲ LENTELIŲ LOGIKA ---
const groupsData = {
    "Group A": ["Mexico", "South Africa", "Korea Republic", "Czechia"],
    "Group B": ["Canada", "Bosnia and Herzegovina", "Qatar", "Switzerland"],
    "Group C": ["Brazil", "Morocco", "Haiti", "Scotland"],
    "Group D": ["USA", "Paraguay", "Australia", "Türkiye"],
    "Group E": ["Germany", "Curaçao", "Côte d'Ivoire", "Ecuador"],
    "Group F": ["Netherlands", "Japan", "Sweden", "Tunisia"],
    "Group G": ["Belgium", "Egypt", "IR Iran", "New Zealand"],
    "Group H": ["Spain", "Cabo Verde", "Saudi Arabia", "Uruguay"],
    "Group I": ["France", "Senegal", "Iraq", "Norway"],
    "Group J": ["Argentina", "Algeria", "Austria", "Jordan"],
    "Group K": ["Portugal", "Congo DR", "Uzbekistan", "Colombia"],
    "Group L": ["England", "Croatia", "Ghana", "Panama"]
};

async function renderGroups() {
    const groupsContainer = document.getElementById('groups-container');
    if (!groupsContainer) return; 
    
    // Parodome krovimo būseną
    groupsContainer.innerHTML = '<p class="text-slate-500 text-center col-span-full">Skaičiuojama statistika...</p>';

    try {
        // 1. Sukuriame tuščią statistiką kiekvienai komandai
        let stats = {};
        for (const teams of Object.values(groupsData)) {
            teams.forEach(t => stats[t] = { p: 0, w: 0, d: 0, l: 0, pts: 0 });
        }

        // 2. Paimame realius suvestus varžybų rezultatus
        const matchesSnap = await getDocs(collection(db, "matches"));
        matchesSnap.forEach(doc => {
            const m = doc.data();
            // Jeigu tai grupių etapas ir rezultatas įvestas
            if (m.stage === "group" && m.realScoreA !== null && m.realScoreB !== null) {
                const ta = m.teamA, tb = m.teamB;
                if (stats[ta] && stats[tb]) {
                    stats[ta].p += 1; stats[tb].p += 1; // Sužaista varžybų
                    if (m.realScoreA > m.realScoreB) { // Laimėjo A
                        stats[ta].w += 1; stats[ta].pts += 3;
                        stats[tb].l += 1;
                    } else if (m.realScoreA < m.realScoreB) { // Laimėjo B
                        stats[tb].w += 1; stats[tb].pts += 3;
                        stats[ta].l += 1;
                    } else { // Lygiosios
                        stats[ta].d += 1; stats[ta].pts += 1;
                        stats[tb].d += 1; stats[tb].pts += 1;
                    }
                }
            }
        });

        // 3. Generuojame lenteles
        groupsContainer.innerHTML = '';
        for (const [groupName, originalTeams] of Object.entries(groupsData)) {
            // Rūšiuojame komandas pagal taškus (nuo didžiausio), o jei taškai vienodi - pagal pergalių skaičių
            const sortedTeams = [...originalTeams].sort((a, b) => stats[b].pts - stats[a].pts || stats[b].w - stats[a].w);

            let tableRows = sortedTeams.map((team, index) => {
                const displayName = team === "Bosnia and Herzegovina" ? "B&H" : team;
                const s = stats[team];
                return `
                <tr class="hover:bg-slate-50 border-b border-slate-100 last:border-0 text-sm">
                    <td class="p-2 text-center text-slate-500 font-bold">${index + 1}</td>
                    <td class="p-2 font-medium flex items-center gap-2">
                        ${getFlagHtml(team, '')}
                        <span class="text-slate-700" title="${team}">${displayName}</span>
                    </td>
                    <td class="p-2 text-center text-slate-500">${s.p}</td>
                    <td class="p-2 text-center text-slate-500">${s.w}</td>
                    <td class="p-2 text-center text-slate-500">${s.d}</td>
                    <td class="p-2 text-center text-slate-500">${s.l}</td>
                    <td class="p-2 text-center font-bold text-emerald-600">${s.pts}</td>
                </tr>
                `;
            }).join('');

            groupsContainer.innerHTML += `
                <div class="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                    <div class="bg-emerald-700 text-white p-2 text-center font-bold text-sm tracking-wider uppercase">${groupName}</div>
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-slate-100 text-slate-500 text-xs uppercase">
                                <th class="p-2 font-bold w-8 text-center">#</th>
                                <th class="p-2 font-bold">Komanda</th>
                                <th class="p-2 font-bold text-center w-8" title="Žaista">P</th>
                                <th class="p-2 font-bold text-center w-8" title="Laimėta">W</th>
                                <th class="p-2 font-bold text-center w-8" title="Lygiosios">D</th>
                                <th class="p-2 font-bold text-center w-8" title="Pralaimėta">L</th>
                                <th class="p-2 font-bold text-center w-8" title="Taškai">Pts</th>
                            </tr>
                        </thead>
                        <tbody>${tableRows}</tbody>
                    </table>
                </div>
            `;
        }
    } catch (error) {
        console.error("Klaida kraunant grupes:", error);
        groupsContainer.innerHTML = '<p class="text-red-500 text-center col-span-full">Klaida užkraunant duomenis.</p>';
    }
}

// --- LYDERIŲ LENTELĖS LOGIKA ---
const leaderboardContainer = document.getElementById('leaderboard-container');

async function renderLeaderboard() {
    if (!leaderboardContainer) return;
    leaderboardContainer.innerHTML = '<tr><td colspan="3" class="text-center p-4 text-slate-500">Kraunama...</td></tr>';
    
    try {
        const q = query(collection(db, "users"));
        const snapshot = await getDocs(q);
        let users = [];
        snapshot.forEach(doc => users.push(doc.data()));
        
        // Rūšiuojame pagal taškus (nuo didžiausio iki mažiausio)
        users.sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0));
        
        leaderboardContainer.innerHTML = '';
        users.forEach((user, index) => {
            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 transition";
            tr.innerHTML = `
                <td class="p-4 border-b border-slate-100 font-bold ${index === 0 ? 'text-amber-500 text-lg' : 'text-slate-600'}">${index === 0 ? '🏆 1' : index + 1}</td>
                <td class="p-4 border-b border-slate-100 font-medium text-slate-800">${user.displayName || 'Nežinomas'}</td>
                <td class="p-4 border-b border-slate-100 font-bold text-center text-emerald-600">${user.totalPoints || 0}</td>
            `;
            leaderboardContainer.appendChild(tr);
        });
    } catch (error) {
        console.error("Klaida kraunant lyderius:", error);
        leaderboardContainer.innerHTML = '<tr><td colspan="3" class="text-center p-4 text-red-500">Klaida užkraunant duomenis.</td></tr>';
    }
}

// --- ADMINISTRATORIAUS LOGIKA IR TAŠKŲ SKAIČIAVIMAS ---
async function renderAdminMatches() {
    const container = document.getElementById('admin-matches-container');
    container.innerHTML = '<p class="text-slate-500">Kraunama...</p>';
    
    try {
        const snapshot = await getDocs(collection(db, "matches"));
        let matches = [];
        snapshot.forEach(doc => matches.push({ id: doc.id, ...doc.data() }));
        matches.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
        
        container.innerHTML = '';
        matches.forEach(match => {
            const matchDate = new Date(match.datetime);
            const dateString = matchDate.toLocaleString('lt-LT', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            
            const isCompleted = match.realScoreA !== null && match.realScoreB !== null;
            const valA = isCompleted ? match.realScoreA : '';
            const valB = isCompleted ? match.realScoreB : '';
            
            const card = document.createElement('div');
            card.className = `p-4 rounded-xl shadow-sm border ${isCompleted ? 'bg-slate-100 border-slate-200' : 'bg-rose-50 border-rose-100'}`;
            card.innerHTML = `
                <div class="text-xs text-slate-500 font-bold mb-2 text-center">${dateString} • ${match.group}</div>
                <div class="grid grid-cols-[1fr_auto_1fr] items-center mb-3 gap-2">
                    <input type="text" id="teamA_${match.id}" value="${match.teamA}" class="text-right font-bold text-slate-700 bg-transparent border-b border-transparent focus:border-rose-400 focus:outline-none min-w-0 w-full hover:border-rose-200 transition" title="Redaguoti komandą">
                    <div class="flex justify-center items-center gap-1 sm:gap-2">
                        <input type="number" min="0" id="realA_${match.id}" value="${valA}" class="w-10 h-10 text-center border border-rose-300 rounded font-bold focus:outline-none focus:border-rose-500" placeholder="-">
                        <span class="text-slate-400 font-bold">:</span>
                        <input type="number" min="0" id="realB_${match.id}" value="${valB}" class="w-10 h-10 text-center border border-rose-300 rounded font-bold focus:outline-none focus:border-rose-500" placeholder="-">
                    </div>
                    <input type="text" id="teamB_${match.id}" value="${match.teamB}" class="text-left font-bold text-slate-700 bg-transparent border-b border-transparent focus:border-rose-400 focus:outline-none min-w-0 w-full hover:border-rose-200 transition" title="Redaguoti komandą">
                </div>
                <button onclick="saveRealScore('${match.id}', '${match.stage}')" class="w-full bg-rose-600 text-white py-2 rounded-lg hover:bg-rose-700 transition font-bold text-sm">
                    ${isCompleted ? 'Atnaujinti rezultatą' : 'Išsaugoti pakeitimus'}
                </button>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error(error);
        container.innerHTML = '<p class="text-red-500">Klaida.</p>';
    }
}

window.saveRealScore = async function(matchId, stage) {
    const teamA = document.getElementById(`teamA_${matchId}`).value.trim();
    const teamB = document.getElementById(`teamB_${matchId}`).value.trim();
    const realA = parseInt(document.getElementById(`realA_${matchId}`).value);
    const realB = parseInt(document.getElementById(`realB_${matchId}`).value);
    
    const hasScores = !isNaN(realA) && !isNaN(realB);
    
    if (teamA === '' || teamB === '') return alert("Komandų pavadinimai negali būti tušti!");
    
    try {
        const batch = writeBatch(db);
        
        // 1. Išsaugome atnaujintus komandų pavadinimus ir varžybų rezultatą (jei suvestas)
        const matchRef = doc(db, "matches", matchId);
        let updateData = { teamA: teamA, teamB: teamB };
        if (hasScores) {
            updateData.realScoreA = realA;
            updateData.realScoreB = realB;
        }
        batch.update(matchRef, updateData);
        
        // Jeigu administratorius suvedė ir taškus, pradedame skaičiuoti
        if (hasScores) {
            // 2. Paimame visus šių varžybų spėjimus
            const predQ = query(collection(db, "predictions"), where("matchId", "==", matchId));
            const predSnap = await getDocs(predQ);
            
            // Taškų daugikliai pagal etapą (MVP taisyklės)
            const multipliers = { "group": 1, "round_32": 1, "round_16": 2, "quarter": 3, "semi": 4, "final": 5 };
            const multiplier = multipliers[stage] || 1;
            
            // Saugome kiekvieno vartotojo taškų pokytį
            const userPointsToAdd = {};
            
            predSnap.forEach(pDoc => {
                const p = pDoc.data();
                let points = 0;
                
                // Skaičiavimo algoritmas
                if (p.predictedScoreA === realA && p.predictedScoreB === realB) {
                    points = 3 * multiplier; // Atspėtas tikslus
                } else if ((p.predictedScoreA > p.predictedScoreB && realA > realB) || 
                           (p.predictedScoreA < p.predictedScoreB && realA < realB) || 
                           (p.predictedScoreA === p.predictedScoreB && realA === realB)) {
                    points = 1 * multiplier; // Atspėtas laimėtojas / lygiosios
                }
                
                // Apskaičiuojame skirtumą (jei adminas koreguoja rezultatą antrą kartą)
                const pointsDiff = points - (p.pointsAwarded || 0);
                batch.update(pDoc.ref, { pointsAwarded: points });
                
                if (!userPointsToAdd[p.userId]) userPointsToAdd[p.userId] = 0;
                userPointsToAdd[p.userId] += pointsDiff;
            });
            
            // 3. Atnaujiname vartotojų bendrus taškus
            for (const userId in userPointsToAdd) {
                batch.update(doc(db, "users", userId), { totalPoints: increment(userPointsToAdd[userId]) });
            }
        }
        
        await batch.commit();
        alert(hasScores ? "Rezultatas ir komandos išsaugotos! Žaidėjų taškai perskaičiuoti." : "Komandų pavadinimai sėkmingai atnaujinti!");
    } catch (e) {
        console.error(e);
        alert("Klaida išsaugant rezultatą.");
    }
}