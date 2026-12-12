/* Envolia — prototype interactif (données locales au navigateur, aucun backend).
   Panier, compte, produits, commande, thème et choix de sortie sont conservés
   dans localStorage pour simuler le parcours complet. */
(function () {
  'use strict';
  var eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
  function lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch (e) { return defaut; } }
  function ecrire(cle, valeur) { localStorage.setItem(cle, JSON.stringify(valeur)); }
  function toast(message) {
    var zone = document.getElementById('zone-toast');
    if (!zone) {
      zone = document.createElement('div');
      zone.id = 'zone-toast';
      zone.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      document.body.appendChild(zone);
    }
    var el = document.createElement('div');
    el.className = 'toast align-items-center text-bg-primary border-0';
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="d-flex"><div class="toast-body"></div>' +
      '<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Fermer"></button></div>';
    el.querySelector('.toast-body').textContent = message;
    zone.appendChild(el);
    new bootstrap.Toast(el, { delay: 2600 }).show();
    el.addEventListener('hidden.bs.toast', function () { el.remove(); });
  }

  /* ---------- Panier ---------- */
  function panier() { return lire('envolia_panier', []); }
  function majBadge() {
    var n = panier().reduce(function (s, l) { return s + l.quantite; }, 0);
    document.querySelectorAll('[data-badge-panier]').forEach(function (b) { b.textContent = n; });
  }
  document.querySelectorAll('[data-ajouter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var lignes = panier();
      var ligne = lignes.find(function (l) { return l.id === btn.dataset.ajouter; });
      if (ligne) ligne.quantite += 1;
      else lignes.push({ id: btn.dataset.ajouter, nom: btn.dataset.nom, boutique: btn.dataset.boutique || 'Atelier Exemple', prix: parseFloat(btn.dataset.prix), quantite: 1 });
      ecrire('envolia_panier', lignes); majBadge();
      toast(btn.dataset.nom + ' ajouté au panier.');
    });
  });
  majBadge();

  /* ---------- Recherche accueil ---------- */
  var formRecherche = document.getElementById('form-recherche');
  if (formRecherche) {
    var champ = document.getElementById('champ-recherche');
    var cartes = document.querySelectorAll('#decouvrir .row .col');
    var vide = document.createElement('p');
    vide.className = 'text-body-secondary d-none'; vide.textContent = 'Aucune vitrine ne correspond à votre recherche.';
    document.querySelector('#decouvrir .container').appendChild(vide);
    function filtrer() {
      var q = champ.value.trim().toLowerCase(), visibles = 0;
      cartes.forEach(function (c) {
        var ok = !q || c.textContent.toLowerCase().includes(q);
        c.classList.toggle('d-none', !ok); if (ok) visibles++;
      });
      vide.classList.toggle('d-none', visibles > 0);
    }
    champ.addEventListener('input', filtrer);
    formRecherche.addEventListener('submit', function (e) { e.preventDefault(); filtrer(); });
  }

  /* ---------- Vitrine : catégories et tri ---------- */
  var grille = document.getElementById('grille-produits');
  if (grille) {
    document.querySelectorAll('[data-categorie]').forEach(function (lien) {
      lien.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelectorAll('[data-categorie]').forEach(function (l) { l.classList.remove('active'); l.removeAttribute('aria-current'); });
        lien.classList.add('active'); lien.setAttribute('aria-current', 'true');
        grille.querySelectorAll('.col').forEach(function (c) {
          c.classList.toggle('d-none', lien.dataset.categorie !== 'tout' && c.dataset.cat !== lien.dataset.categorie);
        });
      });
    });
    var tri = document.getElementById('tri');
    if (tri) tri.addEventListener('change', function () {
      var cols = Array.from(grille.querySelectorAll('.col'));
      if (tri.value.includes('croissant')) cols.sort(function (a, b) { return a.dataset.prix - b.dataset.prix; });
      if (tri.value.includes('décroissant')) cols.sort(function (a, b) { return b.dataset.prix - a.dataset.prix; });
      cols.forEach(function (c) { grille.appendChild(c); });
    });
  }

  /* ---------- Page panier ---------- */
  var corpsPanier = document.getElementById('lignes-panier');
  if (corpsPanier) {
    var promo = 0;
    function rendre() {
      var lignes = panier();
      corpsPanier.innerHTML = '';
      if (!lignes.length) {
        corpsPanier.innerHTML = '<tr><td colspan="4" class="text-center text-body-secondary py-4">Votre panier est vide. <a href="vitrine.html">Découvrir la vitrine</a></td></tr>';
      }
      lignes.forEach(function (l) {
        var tr = document.createElement('tr');
        tr.innerHTML = '<td><div class="fw-semibold"></div><small class="text-body-secondary"></small></td>' +
          '<td class="w-25"><input type="number" class="form-control" min="1" aria-label="Quantité"></td>' +
          '<td class="text-end"></td>' +
          '<td class="text-end"><button class="btn btn-sm btn-outline-danger">Retirer</button></td>';
        tr.querySelector('.fw-semibold').textContent = l.nom;
        tr.querySelector('small').textContent = l.boutique;
        var qte = tr.querySelector('input'); qte.value = l.quantite;
        tr.querySelector('.text-end').textContent = eur.format(l.prix * l.quantite);
        qte.addEventListener('change', function () {
          l.quantite = Math.max(1, parseInt(qte.value, 10) || 1);
          ecrire('envolia_panier', lignes); majBadge(); rendre();
        });
        tr.querySelector('button').addEventListener('click', function () {
          ecrire('envolia_panier', lignes.filter(function (x) { return x.id !== l.id; }));
          majBadge(); rendre(); toast(l.nom + ' retiré du panier.');
        });
        corpsPanier.appendChild(tr);
      });
      var sousTotal = lignes.reduce(function (s, l) { return s + l.prix * l.quantite; }, 0);
      var remise = sousTotal * promo;
      var livraison = lignes.length ? 4.90 : 0;
      document.getElementById('sous-total').textContent = eur.format(sousTotal);
      document.getElementById('remise').textContent = remise ? '−' + eur.format(remise) : eur.format(0);
      document.getElementById('livraison').textContent = eur.format(livraison);
      document.getElementById('total').textContent = eur.format(sousTotal - remise + livraison);
      document.getElementById('btn-payer').disabled = !lignes.length;
    }
    document.getElementById('btn-promo').addEventListener('click', function () {
      var code = document.getElementById('code-promo').value.trim().toUpperCase();
      promo = code === 'ENVOLIA10' ? 0.10 : 0;
      toast(promo ? 'Code ENVOLIA10 appliqué : −10 %.' : 'Code promo inconnu (essayez ENVOLIA10).');
      rendre();
    });
    document.getElementById('btn-payer').addEventListener('click', function () {
      var lignes = panier(); if (!lignes.length) return;
      var commandes = lire('envolia_commandes', []);
      var numero = 'ENV-' + Date.now().toString().slice(-6);
      commandes.push({ numero: numero, lignes: lignes, total: document.getElementById('total').textContent, date: new Date().toISOString() });
      ecrire('envolia_commandes', commandes);
      ecrire('envolia_panier', []); majBadge();
      document.getElementById('contenu-panier').classList.add('d-none');
      var ok = document.getElementById('commande-ok');
      ok.classList.remove('d-none');
      ok.querySelector('[data-numero]').textContent = numero;
    });
    rendre();
  }

  /* ---------- Inscription / connexion (simulation) ---------- */
  var formInscription = document.getElementById('form-inscription');
  if (formInscription) {
    var blocVendeur = document.getElementById('bloc-vendeur');
    function majProfil() {
      var vendeur = document.getElementById('profil-vendeur').checked;
      blocVendeur.classList.toggle('d-none', !vendeur);
      blocVendeur.querySelectorAll('input').forEach(function (i) { i.required = vendeur; });
    }
    document.querySelectorAll('input[name="profil"]').forEach(function (r) { r.addEventListener('change', majProfil); });
    majProfil();
    formInscription.addEventListener('submit', function (e) { e.preventDefault();
      if (!formInscription.checkValidity()) return;
      var vendeur = document.getElementById('profil-vendeur').checked;
      ecrire('envolia_utilisateur', {
        prenom: document.getElementById('prenom').value,
        email: document.getElementById('email').value,
        role: vendeur ? 'vendeur' : 'client',
        boutique: vendeur ? document.getElementById('boutique').value : null,
        siret: vendeur ? document.getElementById('siret').value : null
      });
      window.location.href = vendeur ? 'tableau-de-bord.html' : 'index.html';
    });
  }
  var formConnexion = document.getElementById('form-connexion');
  if (formConnexion) {
    formConnexion.addEventListener('submit', function (e) { e.preventDefault();
      if (!formConnexion.checkValidity()) return;
      var u = lire('envolia_utilisateur', null);
      window.location.href = u && u.role === 'vendeur' ? 'tableau-de-bord.html' : 'index.html';
    });
  }

  /* ---------- Tableau de bord vendeur ---------- */
  var formProduit = document.getElementById('form-produit');
  if (formProduit) {
    var corps = document.getElementById('lignes-produits');
    function ligneProduit(p) {
      var tr = document.createElement('tr');
      var etat = p.stock === 0 ? '<span class="badge text-bg-secondary">Épuisé</span>'
        : p.stock <= 10 ? '<span class="badge text-bg-warning">Stock faible</span>'
        : '<span class="badge text-bg-success">En ligne</span>';
      tr.innerHTML = '<td></td><td></td><td></td><td>' + etat + '</td><td class="text-end"><button class="btn btn-sm btn-outline-secondary">Modifier</button></td>';
      tr.children[0].textContent = p.nom;
      tr.children[1].textContent = eur.format(p.prix);
      tr.children[2].textContent = p.stock;
      corps.appendChild(tr);
    }
    lire('envolia_produits', []).forEach(ligneProduit);
    formProduit.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!formProduit.checkValidity()) { formProduit.classList.add('was-validated'); return; }
      var p = { nom: document.getElementById('p-nom').value, prix: parseFloat(document.getElementById('p-prix').value), stock: parseInt(document.getElementById('p-stock').value, 10) };
      var produits = lire('envolia_produits', []); produits.push(p); ecrire('envolia_produits', produits);
      ligneProduit(p);
      bootstrap.Modal.getInstance(document.getElementById('modal-produit')).hide();
      formProduit.reset(); formProduit.classList.remove('was-validated');
      toast('Produit « ' + p.nom + ' » ajouté à votre vitrine.');
    });
  }
  var btnTheme = document.getElementById('btn-theme');
  if (btnTheme) {
    var boutique = lire('envolia_boutique', null);
    if (boutique) { document.getElementById('theme').value = boutique.theme; document.getElementById('couleur').value = boutique.couleur; }
    btnTheme.addEventListener('click', function () {
      ecrire('envolia_boutique', { theme: document.getElementById('theme').value, couleur: document.getElementById('couleur').value });
      toast('Apparence de la vitrine enregistrée.');
    });
    document.getElementById('btn-domaine').addEventListener('click', function () {
      var d = document.getElementById('domaine').value.trim();
      toast(/^[\w-]+(\.[\w-]+)+$/.test(d) ? 'Domaine ' + d + ' : vérification DNS simulée, connexion en Phase 3.' : 'Saisissez un nom de domaine valide, ex. www.mon-atelier.fr');
    });
  }

  /* ---------- Sortie ---------- */
  var btnSortie = document.getElementById('btn-confirmer-sortie');
  if (btnSortie) {
    btnSortie.addEventListener('click', function () {
      var choisi = document.querySelector('input[name="sortie"]:checked');
      if (!choisi) return;
      ecrire('envolia_sortie', { option: choisi.value, date: new Date().toISOString() });
      bootstrap.Modal.getInstance(document.getElementById('modal-confirmation')).hide();
      var alerte = document.getElementById('sortie-ok');
      alerte.classList.remove('d-none');
      alerte.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ---------- Catalogue d'exemple, fiche produit, mes commandes ---------- */
  var CATALOGUE = {
    savon:   { nom: 'Savon artisanal à la lavande', prix: 8.50,  stock: 120, desc: 'Fabriqué à la main, 100 g. Huiles végétales et lavande.' },
    bougie:  { nom: 'Bougie parfumée',              prix: 15.00, stock: 8,   desc: 'Cire végétale, 180 g. Combustion lente.' },
    carnet:  { nom: 'Carnet en papier recyclé',     prix: 6.90,  stock: 60,  desc: 'A5, 96 pages, papier recyclé.' },
    coffret: { nom: 'Coffret découverte',           prix: 29.00, stock: 5,   desc: '3 savons et 1 bougie, prêt à offrir.' },
    sac:     { nom: 'Sac en toile recyclée',        prix: 24.00, stock: 40,  desc: 'Anses renforcées, toile recyclée.' },
    pochette:{ nom: 'Pochette cadeau',              prix: 4.00,  stock: 0,   desc: 'Tissu et ruban.' }
  };
  var pageProduit = document.getElementById('produit-nom');
  if (pageProduit) {
    var id = new URLSearchParams(location.search).get('id') || 'savon';
    var prod = CATALOGUE[id] || CATALOGUE.savon;
    document.title = prod.nom + ' — Envolia';
    pageProduit.textContent = prod.nom;
    document.getElementById('fil-produit').textContent = prod.nom;
    document.getElementById('produit-desc').textContent = prod.desc;
    document.getElementById('produit-prix').textContent = eur.format(prod.prix);
    document.getElementById('produit-stock').innerHTML = prod.stock === 0
      ? '<span class="badge text-bg-secondary">Épuisé</span>'
      : prod.stock <= 10 ? '<span class="badge text-bg-warning">Stock faible : ' + prod.stock + ' restants</span>'
      : '<span class="badge text-bg-success">En stock</span>';
    var btn = document.getElementById('btn-ajouter-produit');
    btn.disabled = prod.stock === 0;
    btn.addEventListener('click', function () {
      var qte = Math.max(1, parseInt(document.getElementById('produit-quantite').value, 10) || 1);
      var lignes = panier();
      var ligne = lignes.find(function (l) { return l.id === id; });
      if (ligne) ligne.quantite += qte;
      else lignes.push({ id: id, nom: prod.nom, boutique: 'Atelier Exemple', prix: prod.prix, quantite: qte });
      ecrire('envolia_panier', lignes); majBadge();
      toast(prod.nom + ' × ' + qte + ' ajouté au panier.');
    });
    var lies = document.getElementById('produits-lies');
    Object.keys(CATALOGUE).filter(function (k) { return k !== id; }).forEach(function (k) {
      var a = document.createElement('a');
      a.href = 'produit.html?id=' + k;
      a.className = 'btn btn-outline-primary';
      a.textContent = CATALOGUE[k].nom + ' · ' + eur.format(CATALOGUE[k].prix);
      lies.appendChild(a);
    });
  }
  var listeCommandes = document.getElementById('liste-commandes');
  if (listeCommandes) {
    var commandes = lire('envolia_commandes', []).slice().reverse();
    document.getElementById('aucune-commande').classList.toggle('d-none', commandes.length > 0);
    commandes.forEach(function (c) {
      var card = document.createElement('div');
      card.className = 'card border-0 shadow-sm';
      var lignes = c.lignes.map(function (l) {
        return '<li class="list-group-item d-flex justify-content-between"><span></span><span></span></li>';
      }).join('');
      card.innerHTML = '<div class="card-header bg-body d-flex flex-wrap justify-content-between gap-2">' +
        '<span class="fw-semibold">Commande ' + c.numero + '</span>' +
        '<span class="badge text-bg-success">Confirmée (simulation)</span></div>' +
        '<ul class="list-group list-group-flush">' + lignes + '</ul>' +
        '<div class="card-footer bg-body d-flex justify-content-between"><span class="text-body-secondary small"></span><strong></strong></div>';
      card.querySelectorAll('li').forEach(function (li, i) {
        li.children[0].textContent = c.lignes[i].nom + ' × ' + c.lignes[i].quantite;
        li.children[1].textContent = eur.format(c.lignes[i].prix * c.lignes[i].quantite);
      });
      card.querySelector('.card-footer .small').textContent =
        new Date(c.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
      card.querySelector('.card-footer strong').textContent = 'Total : ' + c.total;
      listeCommandes.appendChild(card);
    });
  }
})();
