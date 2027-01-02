/* Galilou — page d'une liste de mots partagée (GAL-262).
   Lit le code du lien (/l/?c=code), demande la liste à la fonction shared-list
   de Galilou et l'affiche. Sans cookie, sans stockage local, sans script tiers.
   Les mots viennent d'autres utilisateurs : toujours textContent, jamais innerHTML. */
(function () {
  'use strict';

  var ADRESSE = 'https://vaunrwazcljnerpwvlqd.supabase.co/functions/v1/shared-list';
  var DELAI_MAX = 20000;
  var NATURES = ['nom', 'adjectif', 'verbe', 'invariable'];

  // reessayer : un nouvel essai peut aboutir, le bouton est montré.
  // lienUtile : le lien peut encore s'ouvrir dans l'application. Sinon la phrase
  // « touchez de nouveau le lien » n'a pas de sens : elle est masquée.
  var ETATS = {
    chargement: { texte: 'Ouverture de la liste…', lienUtile: true },
    incomplet: {
      texte: "Ce lien est incomplet. Touchez-le directement dans le message que vous avez reçu, ou demandez à la personne qui vous l'a envoyé de partager la liste à nouveau."
    },
    indisponible: {
      texte: "Cette liste n'est pas disponible. Le lien a peut-être expiré, ou le partage a été arrêté. Demandez à la personne qui vous l'a envoyé de partager la liste à nouveau."
    },
    attente: {
      texte: 'Beaucoup de listes ont été ouvertes en peu de temps. Patientez quelques minutes, puis réessayez.',
      reessayer: true,
      lienUtile: true
    },
    oups: {
      texte: "Oups, la liste n'a pas pu s'ouvrir. Vérifiez votre connexion internet, puis réessayez.",
      reessayer: true,
      lienUtile: true
    },
    navigateur: {
      texte: 'Ce navigateur est trop ancien pour afficher la liste. Ouvrez le lien dans un autre navigateur ou sur un autre appareil.',
      lienUtile: true
    }
  };

  var etat = document.getElementById('partage-etat');
  var message = document.getElementById('partage-message');
  var reessayer = document.getElementById('partage-reessayer');
  var suite = document.getElementById('partage-suite');
  var liste = document.getElementById('partage-liste');
  var titre = document.getElementById('partage-titre');
  var annonce = document.getElementById('partage-annonce');

  function montrerEtat(nom) {
    message.textContent = ETATS[nom].texte;
    reessayer.hidden = !ETATS[nom].reessayer;
    suite.hidden = !ETATS[nom].lienUtile;
    liste.hidden = true;
    etat.hidden = false;
  }

  function remplir(id, etiquette, valeur) {
    var ligne = document.getElementById(id);
    ligne.textContent = valeur ? etiquette + valeur : '';
    ligne.hidden = !valeur;
  }

  function creerMot(mot) {
    var element = document.createElement('li');
    var balise = { bold: 'strong', highlighted: 'mark' }[mot.emphasis] || 'span';
    var texte = document.createElement(balise);
    texte.textContent = mot.word;
    element.appendChild(texte);

    if (NATURES.indexOf(mot.category) !== -1) {
      var nature = document.createElement('span');
      nature.className = 'lp-nature';
      nature.textContent = mot.category;
      element.appendChild(nature);
    }
    return element;
  }

  function montrerListe(donnees) {
    titre.textContent = donnees.title || 'Liste de mots';
    remplir('partage-niveau', 'Niveau : ', donnees.grade_level);
    remplir('partage-theme', 'Thème : ', donnees.theme);
    remplir('partage-consigne', 'Consigne : ', donnees.instructions);

    var mots = document.getElementById('partage-mots');
    mots.textContent = '';
    donnees.words.forEach(function (mot) {
      mots.appendChild(creerMot(mot));
    });

    // Après « Réessayer », le focus est sur le message qui disparaît : il passe au
    // titre, que le lecteur d'écran lit. Sinon le focus ne bouge pas, on annonce.
    var focusSurMessage = document.activeElement === message;
    etat.hidden = true;
    suite.hidden = false;
    liste.hidden = false;
    if (focusSurMessage) titre.focus();
    else annonce.textContent = 'La liste est affichée : ' + titre.textContent;
  }

  function charger() {
    if (!window.fetch || !window.URLSearchParams || !window.AbortController) {
      montrerEtat('navigateur');
      return;
    }

    var code = (new URLSearchParams(window.location.search).get('c') || '').trim();
    if (!code) {
      montrerEtat('incomplet');
      return;
    }

    montrerEtat('chargement');
    var arret = new AbortController();
    var minuterie = setTimeout(function () { arret.abort(); }, DELAI_MAX);

    fetch(ADRESSE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      signal: arret.signal,
      body: JSON.stringify({ code: code, from: 'site' })
    })
      .then(function (reponse) {
        if (reponse.status === 404) return montrerEtat('indisponible');
        if (reponse.status === 429) return montrerEtat('attente');
        if (!reponse.ok) return montrerEtat('oups');
        return reponse.json().then(function (corps) { montrerListe(corps.list); });
      })
      .catch(function () {
        montrerEtat('oups');
      })
      .then(function () {
        clearTimeout(minuterie);
      });
  }

  reessayer.querySelector('button').addEventListener('click', function () {
    message.focus(); // le bouton va disparaître
    charger();
  });
  charger();
})();
