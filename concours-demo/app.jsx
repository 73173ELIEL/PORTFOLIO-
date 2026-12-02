/*
 * Concours PIGIER CI — version démo (HTML, CSS, JavaScript, React, Tailwind CSS)
 *
 * Réécriture fidèle de l'application PHP / MySQL d'origine :
 * mêmes pages, mêmes textes, mêmes règles de calcul.
 * La base MySQL est remplacée par le stockage du navigateur (localStorage)
 * et la session PHP par sessionStorage.
 *
 * Correspondance des pages :
 *   premierepage.php  -> <PremierePage />      admin.php          -> <Admin />
 *   ajoutcandidat.php -> <AjoutCandidat />     saisiedenote.php   -> <SaisieDeNote />
 *   listecandidats.php-> <ListeCandidats />    modification.php   -> <Modification />
 *   resultat.php      -> <Resultat />          detailsnote.php    -> <DetailsNote />
 *   sortie.php        -> <Sortie />
 */

const { useState, useEffect } = React;

/* =====================================================================
 *  "Base de données" : tables candidtas et note (même structure que MySQL)
 * ===================================================================== */

const DB_KEY = 'concours-pigier-demo';

// Données de démonstration (fictives)
const DONNEES_DEMO = {
    candidtas: [
        { MatCandidat: '0076601', NomCandidat: 'KOUASSI',  PrenCandidat: 'JEAN-MARC',  DateNaissCandidat: '2004-07-21', FiliereCandidat: 'RGL' },
        { MatCandidat: '0076602', NomCandidat: 'KONE',     PrenCandidat: 'AWA',        DateNaissCandidat: '2005-03-14', FiliereCandidat: 'RGL' },
        { MatCandidat: '0076603', NomCandidat: 'DIALLO',   PrenCandidat: 'FATOUMATA',  DateNaissCandidat: '2006-01-30', FiliereCandidat: 'RHCOM' },
        { MatCandidat: '0076604', NomCandidat: 'AKA',      PrenCandidat: 'SERGE',      DateNaissCandidat: '2005-08-18', FiliereCandidat: 'IDA' },
        { MatCandidat: '0076605', NomCandidat: 'TRAORE',   PrenCandidat: 'MARIAM',     DateNaissCandidat: '2004-05-06', FiliereCandidat: 'RGL' },
        { MatCandidat: '0076606', NomCandidat: 'BROU',     PrenCandidat: 'KEVIN',      DateNaissCandidat: '2005-02-09', FiliereCandidat: 'IDA' },
        { MatCandidat: '0076607', NomCandidat: 'YAPI',     PrenCandidat: 'CHRISTELLE', DateNaissCandidat: '2006-09-12', FiliereCandidat: 'RHCOM' },
        { MatCandidat: '0076608', NomCandidat: 'OUATTARA', PrenCandidat: 'SALIMATA',   DateNaissCandidat: '2006-04-03', FiliereCandidat: 'IDA' },
    ],
    note: [
        { idNote: 1, infooralNote: 16, infoecritNote: 16, AnglecritNote: 17, AngloralNote: 19, MatCandidat: '0076601' },
        { idNote: 2, infooralNote: 12, infoecritNote: 14.5, AnglecritNote: 11, AngloralNote: 9.5, MatCandidat: '0076602' },
        { idNote: 3, infooralNote: 11, infoecritNote: 9, AnglecritNote: 14, AngloralNote: 15.5, MatCandidat: '0076603' },
        { idNote: 4, infooralNote: 7.5, infoecritNote: 6, AnglecritNote: 12, AngloralNote: 10, MatCandidat: '0076604' },
        { idNote: 5, infooralNote: 18.5, infoecritNote: 19, AnglecritNote: 16, AngloralNote: 17, MatCandidat: '0076605' },
        { idNote: 6, infooralNote: 9, infoecritNote: 5, AnglecritNote: 9, AngloralNote: 9, MatCandidat: '0076606' },
        { idNote: 7, infooralNote: 7, infoecritNote: 8.5, AnglecritNote: 6, AngloralNote: 8, MatCandidat: '0076607' },
    ],
    autoIncrement: 8,
};

// Taille maximale des colonnes VARCHAR (comme dans vericationresultat.sql)
const TAILLES = { MatCandidat: 7, NomCandidat: 10, PrenCandidat: 20, FiliereCandidat: 10 };

function lireBase() {
    try {
        const brut = localStorage.getItem(DB_KEY);
        if (brut) return JSON.parse(brut);
    } catch (e) { /* stockage indisponible : on repart des données de démo */ }
    return JSON.parse(JSON.stringify(DONNEES_DEMO));
}

function ecrireBase(base) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(base)); } catch (e) { /* ignoré */ }
}

// Erreur au format PDO / MySQL, pour afficher les mêmes messages que l'original
class ErreurSQL extends Error {}

function verifierTailles(ligne) {
    for (const [col, max] of Object.entries(TAILLES)) {
        if (ligne[col] !== undefined && String(ligne[col]).length > max) {
            throw new ErreurSQL(`SQLSTATE[22001]: String data, right truncated: 1406 Data too long for column '${col}' at row 1`);
        }
    }
}

const db = {
    candidats() {
        return lireBase().candidtas;
    },
    candidat(mat) {
        return lireBase().candidtas.find(c => c.MatCandidat === mat) || null;
    },
    insererCandidat(ligne) {
        const base = lireBase();
        verifierTailles(ligne);
        if (base.candidtas.some(c => c.MatCandidat === ligne.MatCandidat)) {
            throw new ErreurSQL(`SQLSTATE[23000]: Integrity constraint violation: 1062 Duplicate entry '${ligne.MatCandidat}' for key 'candidtas.PRIMARY'`);
        }
        base.candidtas.push(ligne);
        ecrireBase(base);
    },
    // Retourne le nombre de lignes modifiées (comme rowCount())
    modifierCandidat(mat, nom, pren) {
        const base = lireBase();
        verifierTailles({ NomCandidat: nom, PrenCandidat: pren });
        const c = base.candidtas.find(x => x.MatCandidat === mat);
        if (!c || (c.NomCandidat === nom && c.PrenCandidat === pren)) return 0;
        c.NomCandidat = nom;
        c.PrenCandidat = pren;
        ecrireBase(base);
        return 1;
    },
    supprimerCandidat(mat) {
        const base = lireBase();
        const avant = base.candidtas.length;
        base.note = base.note.filter(n => n.MatCandidat !== mat);
        base.candidtas = base.candidtas.filter(c => c.MatCandidat !== mat);
        ecrireBase(base);
        return avant - base.candidtas.length;
    },
    notes() {
        return lireBase().note;
    },
    insererNote(ligne) {
        const base = lireBase();
        base.note.push({ idNote: base.autoIncrement++, ...ligne });
        ecrireBase(base);
        return 1;
    },
    // SELECT * FROM candidtas INNER JOIN note ... WHERE MatCandidat = ?  (première ligne)
    resultat(mat) {
        const base = lireBase();
        const c = base.candidtas.find(x => x.MatCandidat === mat);
        const n = base.note.find(x => x.MatCandidat === mat);
        return c && n ? { ...c, ...n } : null;
    },
    reinitialiser() {
        ecrireBase(JSON.parse(JSON.stringify(DONNEES_DEMO)));
    },
};

/* =====================================================================
 *  Session (équivalent de $_SESSION)
 * ===================================================================== */

const SESSION_KEY = 'concours-pigier-session';
const session = {
    lire() {
        try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || {}; } catch (e) { return {}; }
    },
    ecrire(valeurs) {
        try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...session.lire(), ...valeurs })); } catch (e) { /* ignoré */ }
    },
    detruire() {
        try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignoré */ }
    },
};

/* =====================================================================
 *  Règles de calcul (identiques à resultat.php)
 * ===================================================================== */

// Moyenne Informatique = (Ecrit + Oral) / 2
// Moyenne Anglais      = (Ecrit + Oral) / 2
// Moyenne Générale     = (Moyenne Info * 2 + Moyenne Anglais) / 3
function calculerMoyennes(d) {
    const moyInfo = (Number(d.infoecritNote) + Number(d.infooralNote)) / 2;
    const moyAng = (Number(d.AnglecritNote) + Number(d.AngloralNote)) / 2;
    const moyenneGenerale = ((moyInfo * 2) + moyAng) / 3;
    return { moyInfo, moyAng, moyenneGenerale };
}

// Équivalent de number_format($n, 2)
const nf = n => Number(n).toFixed(2);

/* =====================================================================
 *  Navigation (une "page" = une ancienne page PHP)
 * ===================================================================== */

function lireRoute() {
    const [chemin, requete] = window.location.hash.replace(/^#\/?/, '').split('?');
    return { page: chemin || 'premierepage.php', params: new URLSearchParams(requete || '') };
}

function aller(page) {
    window.location.hash = '/' + page;
}

// header('Location: ...') : remplace la page courante sans ajouter d'historique
function rediriger(page) {
    window.location.replace('#/' + page);
}

function Lien({ href, className, children }) {
    return <a href={'#/' + href} className={className}>{children}</a>;
}

/* =====================================================================
 *  Composants d'interface (reprennent le style Bootstrap d'origine)
 * ===================================================================== */

const CONTAINER = 'mx-auto w-full px-3 sm:max-w-[540px] md:max-w-[720px] lg:max-w-[960px] xl:max-w-[1140px] 2xl:max-w-[1320px]';
const OMBRE_SM = 'shadow-[0_.125rem_.25rem_rgba(0,0,0,.075)]';
const OMBRE = 'shadow-[0_.5rem_1rem_rgba(0,0,0,.15)]';
const OMBRE_LG = 'shadow-[0_1rem_3rem_rgba(0,0,0,.175)]';

const BOUTONS = {
    primary: 'bg-primary border-primary text-white hover:bg-primary-dark hover:border-primary-dark',
    secondary: 'bg-secondary border-secondary text-white hover:bg-secondary-dark hover:border-secondary-dark',
    warning: 'bg-warning border-warning text-black hover:bg-[#ffca2c]',
    danger: 'bg-danger border-danger text-white hover:bg-[#bb2d3b]',
    success: 'bg-success border-success text-white hover:bg-[#157347]',
    'outline-light': 'border-[#f8f9fa] text-[#f8f9fa] hover:bg-[#f8f9fa] hover:text-black',
    'outline-danger': 'border-danger text-danger hover:bg-danger hover:text-white',
};

function btn(variante, petit = false, extra = '') {
    const taille = petit ? 'px-2 py-1 text-sm rounded' : 'px-3 py-1.5 text-base rounded-md';
    return `inline-block text-center align-middle border cursor-pointer select-none transition-colors ${taille} ${BOUTONS[variante]} ${extra}`;
}

const ALERTES = {
    success: 'bg-[#d1e7dd] text-[#0a3622] border-[#a3cfbb]',
    danger: 'bg-[#f8d7da] text-[#58151c] border-[#f1aeb5]',
    info: 'bg-[#cff4fc] text-[#055160] border-[#9eeaf9]',
    warning: 'bg-[#fff3cd] text-[#664d03] border-[#ffe69c]',
};

function Alerte({ type, className = '', children }) {
    return <div className={`relative p-4 mb-4 border rounded-md ${ALERTES[type]} ${className}`}>{children}</div>;
}

function Label({ children, className = '' }) {
    return <label className={`inline-block mb-2 ${className}`}>{children}</label>;
}

/* =====================================================================
 *  premierepage.php — Connexion
 * ===================================================================== */

function PremierePage() {
    const [erreur, setErreur] = useState('');
    const [login, setLogin] = useState('');

    function soumettre(e) {
        e.preventDefault();
        const f = new FormData(e.target);
        const l = String(f.get('login')).trim();
        const mdp = String(f.get('mdp')).trim();

        if (l === 'admin' && mdp === 'admin') {
            session.ecrire({ admin: true });
            aller('admin.php');
        } else if (l !== '' && mdp !== '') {
            session.ecrire({ matricule: l.toUpperCase() });
            aller('resultat.php');
        } else {
            setErreur('Veuillez remplir tous les champs.');
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-light p-3">
            <div className={`w-full max-w-[420px] bg-white rounded-2xl overflow-hidden ${OMBRE_LG}`}>
                <div className="bg-primary text-white text-center py-6 px-4">
                    <div className="text-[calc(1.375rem+1.5vw)] xl:text-[2.5rem] mb-2">🎓</div>
                    <h4 className="font-bold text-2xl mb-0">PIGIER CI</h4>
                    <small className="opacity-75 text-sm">Résultats de Concours</small><br />
                    <span className="inline-block bg-warning text-dark text-xs font-bold px-2 py-1 rounded mt-2">Année 2025–2026</span>
                </div>

                <div className="p-6">
                    {erreur && <Alerte type="danger">{erreur}</Alerte>}

                    <form onSubmit={soumettre}>
                        <div className="mb-4">
                            <Label className="font-semibold">Identifiant / Matricule</Label>
                            <input type="text" className="form-control" name="login" placeholder="Entrez votre identifiant"
                                   value={login} onChange={e => setLogin(e.target.value)} required />
                        </div>

                        <div className="mb-6">
                            <Label className="font-semibold">Mot de passe</Label>
                            <input type="password" className="form-control" name="mdp" placeholder="Entrez votre mot de passe" required />
                        </div>

                        <button type="submit" className={btn('primary', false, 'w-full font-semibold')}>
                            Se connecter
                        </button>
                    </form>

                    <Alerte type="info" className="mt-6 !mb-0 text-sm">
                        <strong>Admin :</strong> login <code className="text-[#d63384]">admin</code> / mdp <code className="text-[#d63384]">admin</code><br />
                        <strong>Candidat :</strong> entrez votre matricule
                    </Alerte>
                </div>
            </div>
        </div>
    );
}

/* =====================================================================
 *  admin.php — Tableau de bord
 * ===================================================================== */

function Admin() {
    const candidats = db.candidats();
    const notes = db.notes();

    // Candidats enregistrés
    const totalCandidats = candidats.length;
    // Notes saisies = nombre de CANDIDATS distincts ayant au moins une note
    const totalNotes = new Set(notes.map(n => n.MatCandidat)).size;
    // Admis : candidats distincts avec moyenne >= 10
    const totalAdmis = new Set(notes.filter(n => calculerMoyennes(n).moyenneGenerale >= 10).map(n => n.MatCandidat)).size;

    const raccourcis = [
        ['👤', 'Nouveau Candidat', 'Enregistrer un candidat au concours', 'ajoutcandidat.php', btn('primary', true), 'Accéder'],
        ['📝', 'Saisie des Notes', "Saisir les notes d'informatique et d'anglais", 'saisiedenote.php', btn('primary', true), 'Accéder'],
        ['⚙️', 'Gestion Candidats', 'Modifier ou supprimer un candidat inscrit', 'listecandidats.php', btn('warning', true, 'font-bold'), 'Modifier / Supprimer'],
    ];

    return (
        <div className="min-h-screen bg-light">
            <nav className={`bg-primary px-6 py-2 flex items-center justify-between flex-wrap gap-2 ${OMBRE_SM}`}>
                <span className="text-white font-bold text-xl py-1">🎓 PIGIER CI — Administration</span>
                <Lien href="sortie.php" className={btn('outline-light', true)}>Déconnexion</Lien>
            </nav>

            <div className={`${CONTAINER} mt-12`}>
                <div className="mb-6">
                    <h4 className="font-bold text-primary text-2xl mb-2">Tableau de bord</h4>
                    <p className="text-muted mb-4">Bienvenue, Administrateur</p>
                </div>

                <div className="grid grid-cols-3 gap-6 text-center mb-12">
                    {[
                        [totalCandidats, 'text-primary', 'Candidats enregistrés'],
                        [totalNotes, 'text-warning', 'Notes saisies'],
                        [totalAdmis, 'text-success', 'Admis (moy ≥ 10)'],
                    ].map(([valeur, couleur, libelle]) => (
                        <div key={libelle} className={`bg-white border border-black/[.175] rounded-md p-4 ${OMBRE_SM}`}>
                            <div className={`text-[calc(1.375rem+1.5vw)] xl:text-[2.5rem] font-bold ${couleur}`}>{valeur}</div>
                            <p className="text-muted mb-0 font-semibold">{libelle}</p>
                        </div>
                    ))}
                </div>

                <div className="grid md:grid-cols-3 gap-6 pb-12">
                    {raccourcis.map(([icone, titre, texte, href, classe, action]) => (
                        <div key={titre} className={`bg-white rounded-md text-center p-6 ${OMBRE_SM}`}>
                            <div className="text-[calc(1.375rem+1.5vw)] xl:text-[2.5rem] mb-2">{icone}</div>
                            <h5 className="font-bold text-primary text-xl mb-2">{titre}</h5>
                            <p className="text-muted text-sm mb-4">{texte}</p>
                            <Lien href={href} className={classe}>{action}</Lien>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* =====================================================================
 *  ajoutcandidat.php — Nouveau candidat
 * ===================================================================== */

function AjoutCandidat() {
    const [message, setMessage] = useState(null);

    function soumettre(e) {
        e.preventDefault();
        const f = new FormData(e.target);
        const ligne = {
            MatCandidat: String(f.get('matricule')).trim().toUpperCase(),
            NomCandidat: String(f.get('nom')).trim().toUpperCase(),
            PrenCandidat: String(f.get('prenoms')).trim(),
            DateNaissCandidat: String(f.get('date_naiss')),
            FiliereCandidat: String(f.get('filiere')),
        };
        try {
            db.insererCandidat(ligne);
            setMessage(<Alerte type="success" className="font-bold">✅ Candidat ajouté avec succès !</Alerte>);
        } catch (err) {
            setMessage(<Alerte type="danger">❌ Erreur SQL : {err.message}</Alerte>);
        }
        e.target.reset();
    }

    return (
        <div className="min-h-screen bg-light">
            <nav className={`bg-primary py-2 mb-6 ${OMBRE_SM}`}>
                <div className={CONTAINER}>
                    <Lien href="admin.php" className="text-white font-bold text-xl inline-block py-1">⬅ Retour au Tableau de bord</Lien>
                </div>
            </nav>

            <div className={CONTAINER}>
                <div className="flex justify-center pb-12">
                    <div className="w-full md:w-7/12">
                        <div className={`bg-white rounded-lg ${OMBRE}`}>
                            <div className="bg-white py-4 px-4 border-b border-black/[.175] rounded-t-lg">
                                <h5 className="mb-0 font-bold text-primary text-xl">Enregistrer un nouveau candidat</h5>
                            </div>
                            <div className="p-6">
                                {message}

                                <form onSubmit={soumettre}>
                                    <div className="mb-4">
                                        <Label className="font-bold">Matricule</Label>
                                        <input type="text" name="matricule" className="form-control" placeholder="Ex: PIG-2026-001" required />
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-x-6">
                                        <div className="mb-4">
                                            <Label className="font-bold">Nom</Label>
                                            <input type="text" name="nom" className="form-control" required />
                                        </div>
                                        <div className="mb-4">
                                            <Label className="font-bold">Prénoms</Label>
                                            <input type="text" name="prenoms" className="form-control" required />
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <Label className="font-bold">Date de naissance</Label>
                                        <input type="date" name="date_naiss" className="form-control" required />
                                    </div>

                                    <div className="mb-4">
                                        <Label className="font-bold">Filière</Label>
                                        <select name="filiere" className="form-control">
                                            <option value="RGL">RGL (Génie Logiciel)</option>
                                            <option value="IDA">IDA</option>
                                            <option value="RHCOM">RHCOM</option>
                                        </select>
                                    </div>

                                    <div className="grid gap-2 mt-6">
                                        <button type="submit" className={btn('primary', false, '!px-4 !py-2 !text-xl !rounded-lg')}>Enregistrer le candidat</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* =====================================================================
 *  saisiedenote.php — Saisie des notes
 * ===================================================================== */

function SaisieDeNote() {
    const [message, setMessage] = useState(null);
    const liste = db.candidats();

    function soumettre(e) {
        e.preventDefault();
        const f = new FormData(e.target);
        const mat = String(f.get('mat'));
        const io = String(f.get('infooral'));
        const ie = String(f.get('infoecrit'));
        const ae = String(f.get('angecrit'));
        const ao = String(f.get('angoral'));

        // Sécurité A : On vérifie que les champs ne sont pas vides
        if (mat !== '' && ie !== '' && io !== '' && ae !== '' && ao !== '') {
            const notes = [ie, io, ae, ao].map(Number);
            // Sécurité B : On bloque si une note est < 0 ou > 20
            if (notes.every(n => n >= 0 && n <= 20)) {
                const arrondi = v => Math.round(Number(v) * 100) / 100; // DECIMAL(4,2)
                const ok = db.insererNote({
                    infooralNote: arrondi(io), infoecritNote: arrondi(ie),
                    AnglecritNote: arrondi(ae), AngloralNote: arrondi(ao), MatCandidat: mat,
                });
                setMessage(ok
                    ? <Alerte type="success"> Opération réussie avec succès ! </Alerte>
                    : <Alerte type="danger"> Échec de l'opération. </Alerte>);
            } else {
                setMessage(<Alerte type="danger"> Échec : Les notes doivent obligatoirement être comprises entre 0 et 20 ! </Alerte>);
            }
        } else {
            setMessage(<Alerte type="danger"> Veuillez remplir tous les champs. </Alerte>);
        }
        e.target.reset();
    }

    return (
        <div className="min-h-screen bg-light">
            <div className={`${CONTAINER} pt-12 pb-12`}>
                <div className="grid grid-cols-12">
                    <div className="col-span-2"></div>

                    <div className="col-span-8">
                        <div className={`bg-white border border-black/[.175] rounded-md ${OMBRE}`}>
                            <div className="text-center bg-primary text-white py-2 px-4 rounded-t-md">
                                <h3 className="text-[calc(1.3rem+.6vw)] xl:text-[1.75rem] font-medium">SAISIE DES NOTES</h3>
                            </div>
                            <div className="p-4">
                                {message}

                                <form onSubmit={soumettre}>
                                    <Label className="font-bold">Choisir le candidat :</Label>
                                    <select name="mat" className="form-control form-control-sm mb-4" required defaultValue="">
                                        <option value="">-- Sélectionner --</option>
                                        {liste.map(c => (
                                            <option key={c.MatCandidat} value={c.MatCandidat}>
                                                {c.MatCandidat} - {c.NomCandidat} {c.PrenCandidat}
                                            </option>
                                        ))}
                                    </select>

                                    <div className="grid grid-cols-2 gap-6">
                                        {[['💻 Informatique', 'infoecrit', 'infooral'], ['🇬🇧 Anglais', 'angecrit', 'angoral']].map(([titre, ecrit, oral]) => (
                                            <div key={titre}>
                                                <h5 className="text-secondary border-b border-[#dee2e6] pb-1 text-xl font-medium mb-2">{titre}</h5>
                                                <Label>Note Écrit :</Label>
                                                <input type="number" name={ecrit} min="0" max="20" step="0.01" className="form-control form-control-sm mb-2" required />
                                                <Label>Note Oral :</Label>
                                                <input type="number" name={oral} min="0" max="20" step="0.01" className="form-control form-control-sm mb-2" required />
                                            </div>
                                        ))}
                                    </div>

                                    <div className="text-center mt-6 space-x-1">
                                        <input value="Enregistrer les notes" type="submit" className={btn('primary', true, '!px-6')} />
                                        <Lien href="admin.php" className={btn('secondary', true)}>Retour</Lien>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>

                    <div className="col-span-2"></div>
                </div>
            </div>
        </div>
    );
}

/* =====================================================================
 *  listecandidats.php — Liste des candidats
 * ===================================================================== */

function ListeCandidats() {
    const liste = db.candidats();
    const cellule = 'border border-[#dee2e6] px-2 py-2';

    return (
        <div className={`${CONTAINER} mt-12 pb-12`}>
            <h3 className="text-primary text-[calc(1.3rem+.6vw)] xl:text-[1.75rem] font-medium mb-2">Liste des Candidats</h3>
            <div className="overflow-x-auto">
                <table className="w-full mb-4 border-collapse">
                    <tbody>
                        <tr className="bg-primary text-white text-left">
                            <th className={cellule}>Matricule</th> <th className={cellule}>Nom</th> <th className={cellule}>Prénoms</th> <th className={cellule}>Action</th>
                        </tr>
                        {liste.map((res, i) => (
                            <tr key={res.MatCandidat} className={i % 2 === 0 ? 'bg-black/[.05]' : ''}>
                                <td className={cellule}>{res.MatCandidat}</td>
                                <td className={cellule}>{res.NomCandidat}</td>
                                <td className={cellule}>{res.PrenCandidat}</td>
                                <td className={cellule}>
                                    {/* On passe le matricule dans l'URL */}
                                    <Lien href={'modification.php?mat=' + encodeURIComponent(res.MatCandidat)} className={btn('warning', true)}>Modifier</Lien>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Lien href="admin.php" className={btn('secondary')}>Retour</Lien>
        </div>
    );
}

/* =====================================================================
 *  modification.php — Gestion d'un candidat (modifier / supprimer)
 * ===================================================================== */

function Modification({ params }) {
    const mat = params.get('mat');
    const [donnees, setDonnees] = useState(() => (mat && db.candidat(mat)) || { MatCandidat: '', NomCandidat: '', PrenCandidat: '' });
    const [afficherConfirmation, setAfficherConfirmation] = useState(false);
    const [message, setMessage] = useState(null);

    function soumettre(e) {
        e.preventDefault();
        const action = e.nativeEvent.submitter && e.nativeEvent.submitter.name;
        const f = new FormData(e.target);

        if (action === 'clic_supprimer') {
            setAfficherConfirmation(true);
            return;
        }
        if (action === 'modifier') {
            const m = String(f.get('mat'));
            const n = String(f.get('nom'));
            const p = String(f.get('pre'));
            if (m !== '' && n !== '') {
                try {
                    if (db.modifierCandidat(m, n, p)) {
                        setMessage(<Alerte type="success" className="mt-2">Modification réussie !</Alerte>);
                        setDonnees(db.candidat(m));
                    } else {
                        setMessage(null);
                    }
                } catch (err) {
                    setMessage(<Alerte type="danger" className="mt-2">Erreur SQL : {err.message}</Alerte>);
                }
            }
        }
    }

    function confirmerSuppression(e) {
        e.preventDefault();
        const m = donnees.MatCandidat;
        if (m !== '' && db.supprimerCandidat(m)) {
            rediriger('listecandidats.php');
        }
    }

    return (
        <div className={`${CONTAINER} mt-12 pb-12`}>
            <div className="grid grid-cols-12">
                <div className="col-span-3"></div>

                <div className="col-span-6">
                    {afficherConfirmation && (
                        <Alerte type="danger" className={`${OMBRE} text-center !mb-6`}>
                            <h5 className="font-bold text-xl mb-2">⚠️ ATTENTION</h5>
                            <p className="mb-4">Voulez-vous vraiment supprimer le candidat <strong>{donnees.NomCandidat} {donnees.PrenCandidat}</strong> ?</p>
                            <form onSubmit={confirmerSuppression}>
                                <input type="submit" value="Oui, Supprimer" className={btn('danger', true, 'mr-2')} />
                                <a href={window.location.hash} onClick={e => { e.preventDefault(); setAfficherConfirmation(false); }}
                                   className={btn('secondary', true)}>Annuler</a>
                            </form>
                        </Alerte>
                    )}

                    <div className={`bg-white border border-black/[.175] rounded-md ${OMBRE}`}>
                        <div className="bg-warning text-dark font-bold text-center py-2 px-4 rounded-t-md">
                            <h3 className="text-[calc(1.3rem+.6vw)] xl:text-[1.75rem]">GESTION DU CANDIDAT</h3>
                        </div>
                        <div className="p-4">
                            <form onSubmit={soumettre} key={donnees.MatCandidat + donnees.NomCandidat + donnees.PrenCandidat}>
                                <Label>Matricule (non modifiable) :</Label>
                                <input type="text" name="mat" defaultValue={donnees.MatCandidat} className="form-control form-control-sm mb-2" readOnly />

                                <Label>Nom :</Label>
                                <input type="text" name="nom" defaultValue={donnees.NomCandidat} className="form-control form-control-sm mb-2" />

                                <Label>Prénoms :</Label>
                                <input type="text" name="pre" defaultValue={donnees.PrenCandidat} className="form-control form-control-sm mb-4" />

                                <div className="flex justify-between">
                                    <input type="submit" name="modifier" value="Modifier" className={btn('success', true, 'w-[45%]')} />
                                    <input type="submit" name="clic_supprimer" value="Supprimer" className={btn('danger', true, 'w-[45%]')} />
                                </div>

                                <div className="text-center mt-4">
                                    <Lien href="listecandidats.php" className={btn('secondary', true, 'w-full')}>Retour à la liste</Lien>
                                </div>
                            </form>
                        </div>
                    </div>

                    {message}
                </div>

                <div className="col-span-3"></div>
            </div>
        </div>
    );
}

/* =====================================================================
 *  resultat.php — Résultat du candidat
 * ===================================================================== */

function Resultat() {
    const mat = session.lire().matricule;
    const data = db.resultat(mat);

    if (!data) {
        return (
            <div style={{ textAlign: 'center', marginTop: 50 }}>
                <h3 className="text-[1.75rem] font-medium mb-2">Aucun résultat trouvé pour le matricule : {mat}</h3>
                <Lien href="premierepage.php" className="text-primary underline">Retour</Lien>
            </div>
        );
    }

    const { moyenneGenerale } = calculerMoyennes(data);
    const estAdmis = moyenneGenerale >= 10;

    return (
        <div className="bg-light flex items-center justify-center min-h-screen p-3">
            <div className={`w-full max-w-[500px] bg-white rounded-2xl overflow-hidden ${OMBRE_LG}`}>
                <div className="bg-white pt-6 px-4 text-center">
                    <h5 className="text-muted mb-1 text-xl font-medium">Candidat : {data.MatCandidat}</h5>
                    <h4 className="font-bold text-primary text-2xl mb-2">{data.NomCandidat + ' ' + data.PrenCandidat}</h4>
                </div>

                <div className="p-12 text-center">
                    <div className="mb-6">
                        {estAdmis ? (
                            <>
                                {/* Cas d'admission : On ne montre pas les notes */}
                                <div className="text-[calc(1.625rem+4.5vw)] xl:text-[5rem] mb-4">🎉</div>
                                <h2 className="text-success font-bold text-[calc(1.325rem+.9vw)] xl:text-[2rem] mb-2">ADMIS(E)</h2>
                                <p className="text-muted">Félicitations ! Vous avez réussi le concours.</p>
                            </>
                        ) : (
                            <>
                                {/* Cas de refus : Un lien devient visible pour voir les notes */}
                                <div className="text-[calc(1.625rem+4.5vw)] xl:text-[5rem] mb-4">😞</div>
                                <h2 className="text-danger font-bold text-[calc(1.325rem+.9vw)] xl:text-[2rem] mb-2">REFUSÉ(E)</h2>
                                <p className="text-muted">Malheureusement, votre moyenne est insuffisante.</p>

                                <div className="mt-6">
                                    <Lien href="detailsnote.php" className={btn('outline-danger', false, '!px-6')}>Consulter mes notes</Lien>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <div className="bg-light py-4 text-center">
                    <Lien href="sortie.php" className="text-secondary text-sm">Quitter la session</Lien>
                </div>
            </div>
        </div>
    );
}

/* =====================================================================
 *  detailsnote.php — Relevé de notes détaillé
 * ===================================================================== */

function DetailsNote() {
    const mat = session.lire().matricule;
    const data = db.resultat(mat);

    if (!data) {
        // Si aucune note n'est trouvée pour ce matricule
        return <div className="p-2">Aucun résultat disponible pour ce matricule. Vérifiez que les notes ont été saisies.</div>;
    }

    const { moyInfo, moyAng, moyenneGenerale } = calculerMoyennes(data);
    const cellule = 'border border-[#dee2e6] px-2 py-2';

    return (
        <div className="bg-light min-h-screen p-4 sm:p-12">
            <div className={CONTAINER}>
                <div className="flex justify-center">
                    <div className="w-full md:w-8/12">
                        <div className={`bg-white rounded-2xl overflow-hidden ${OMBRE}`}>
                            <div className="bg-danger text-white py-4 px-4">
                                <h5 className="mb-0 font-bold text-xl">Relevé de notes détaillé</h5>
                            </div>
                            <div className="p-6">
                                <p className="mb-4"><strong>Candidat :</strong> {data.NomCandidat + ' ' + data.PrenCandidat}</p>
                                <p className="mb-4"><strong>Matricule :</strong> {data.MatCandidat}</p>
                                <hr className="my-4 opacity-25" />

                                <div className="overflow-x-auto">
                                    <table className="w-full mb-4 border-collapse text-center">
                                        <thead className="bg-[#e2e3e5]">
                                            <tr>
                                                <th className={cellule}>Épreuve</th>
                                                <th className={cellule}>Note Écrit</th>
                                                <th className={cellule}>Note Oral</th>
                                                <th className={cellule}>Moyenne /20</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td className={`${cellule} font-bold`}>Informatique</td>
                                                <td className={cellule}>{nf(data.infoecritNote)}</td>
                                                <td className={cellule}>{nf(data.infooralNote)}</td>
                                                <td className={`${cellule} bg-[#cff4fc]`}>{nf(moyInfo)}</td>
                                            </tr>
                                            <tr>
                                                <td className={`${cellule} font-bold`}>Anglais</td>
                                                <td className={cellule}>{nf(data.AnglecritNote)}</td>
                                                <td className={cellule}>{nf(data.AngloralNote)}</td>
                                                <td className={`${cellule} bg-[#cff4fc]`}>{nf(moyAng)}</td>
                                            </tr>
                                        </tbody>
                                        <tfoot>
                                            <tr className="bg-dark text-white">
                                                <td colSpan="3" className={`${cellule} border-[#373b3e] text-right font-bold`}>MOYENNE GÉNÉRALE</td>
                                                <td className={`${cellule} border-[#373b3e] font-bold`}>{nf(moyenneGenerale)}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                                <Alerte type="warning" className="mt-6">
                                    <strong>Note :</strong> La moyenne générale est calculée avec un coefficient 2 pour l'informatique.
                                </Alerte>

                                <div className="text-center mt-6 space-x-1">
                                    <Lien href="resultat.php" className={btn('secondary')}>Retour au statut</Lien>
                                    <Lien href="sortie.php" className={btn('outline-danger')}>Déconnexion</Lien>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* =====================================================================
 *  Bandeau "mode démo" (propre à cette version)
 * ===================================================================== */

function BandeauDemo() {
    const [ouvert, setOuvert] = useState(true);
    if (!ouvert) {
        return (
            <button onClick={() => setOuvert(true)} title="Mode démo"
                    className="fixed bottom-3 right-3 z-50 bg-dark text-white text-xs rounded-full px-3 py-2 opacity-80 hover:opacity-100">
                Démo ⓘ
            </button>
        );
    }
    return (
        <div className="fixed bottom-3 right-3 left-3 sm:left-auto sm:max-w-sm z-50 bg-dark text-white text-xs rounded-lg p-3 shadow-lg">
            <div className="flex justify-between items-start gap-2">
                <p className="mb-2 leading-relaxed">
                    <strong>Mode démo</strong> — version React + Tailwind CSS de l'application PHP / MySQL.
                    Les données (fictives) sont enregistrées dans votre navigateur.
                    <br />Candidats de test : <code>0076601</code> (admis), <code>0076606</code> (refusé), avec n'importe quel mot de passe.
                </p>
                <button onClick={() => setOuvert(false)} className="text-white/70 hover:text-white text-base leading-none" aria-label="Réduire">×</button>
            </div>
            <div className="flex gap-3">
                <button className="underline text-warning"
                        onClick={() => { if (confirm('Remettre les données de démonstration à zéro ?')) { db.reinitialiser(); session.detruire(); window.location.replace('#/premierepage.php'); window.location.reload(); } }}>
                    Réinitialiser les données
                </button>
                <a className="underline text-white/80" href="https://github.com/73173ELIEL/concours-pigier-resultats" target="_blank" rel="noopener">Code PHP d'origine ↗</a>
            </div>
        </div>
    );
}

/* =====================================================================
 *  Application : contrôle d'accès + choix de la page
 * ===================================================================== */

function Sortie() {
    useEffect(() => {
        // Détruire toutes les variables de session puis retour à la connexion
        session.detruire();
        rediriger('premierepage.php');
    }, []);
    return null;
}

// Pages réservées à l'administrateur (if (!isset($_SESSION['admin'])) ...)
const PAGES_ADMIN = ['admin.php', 'ajoutcandidat.php', 'saisiedenote.php', 'modification.php'];
// Pages réservées au candidat connecté (if (!isset($_SESSION['matricule'])) header('Location: admin.php'))
const PAGES_CANDIDAT = ['resultat.php', 'detailsnote.php'];

const PAGES = {
    'premierepage.php': PremierePage,
    'admin.php': Admin,
    'ajoutcandidat.php': AjoutCandidat,
    'saisiedenote.php': SaisieDeNote,
    'listecandidats.php': ListeCandidats,
    'modification.php': Modification,
    'resultat.php': Resultat,
    'detailsnote.php': DetailsNote,
    'sortie.php': Sortie,
};

function App() {
    const [route, setRoute] = useState(lireRoute);

    useEffect(() => {
        const maj = () => { setRoute(lireRoute()); window.scrollTo(0, 0); };
        window.addEventListener('hashchange', maj);
        return () => window.removeEventListener('hashchange', maj);
    }, []);

    const s = session.lire();
    let page = route.page;
    let redirection = null;

    if (!PAGES[page]) {
        redirection = 'premierepage.php';
    } else if (PAGES_ADMIN.includes(page) && !s.admin) {
        redirection = 'premierepage.php';
    } else if (PAGES_CANDIDAT.includes(page) && !s.matricule) {
        redirection = s.admin ? 'admin.php' : 'premierepage.php';
    } else if (page === 'detailsnote.php') {
        // Sécurité supplémentaire : un candidat admis ne voit pas le détail
        const data = db.resultat(s.matricule);
        if (data && calculerMoyennes(data).moyenneGenerale >= 10) redirection = 'resultat.php';
    }

    useEffect(() => {
        if (redirection) rediriger(redirection);
    }, [redirection]);

    if (redirection) return null;

    const Page = PAGES[page];
    const cle = page + '?' + route.params.toString();
    return (
        <>
            <Page key={cle} params={route.params} />
            <BandeauDemo />
        </>
    );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
