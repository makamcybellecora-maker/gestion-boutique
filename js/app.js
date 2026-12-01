
document.addEventListener("DOMContentLoaded", function () {

    // =========================================
    // 1. RECUPERATION DES ELEMENTS HTML
    // =========================================

    const dashboard = document.querySelector(
        ".dashboard:not(#pageProduits):not(#pageCategories)"
    );

    const pageProduits = document.getElementById("pageProduits");
    const pageCategories = document.getElementById("pageCategories");
const pageAchats = document.getElementById("pageAchats");
const pageClients = document.getElementById("pageClients");
const pageFournisseurs = document.getElementById("pageFournisseurs");
    const titrePage = document.querySelector(".topbar h1");
    const sousTitre = document.querySelector(".topbar-left p");

    const formProduit = document.getElementById("formProduit");
    const listeProduits = document.getElementById("listeProduits");
    const rechercheProduit = document.getElementById("rechercheProduit");

    const formCategorie = document.getElementById("formCategorie");
    const listeCategories = document.getElementById("listeCategories");
    const rechercheCategorie = document.getElementById("rechercheCategorie");

    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");

    // =========================================
    // 2. RECUPERATION DES DONNEES
    // =========================================

    function lireDonnees(cle) {
        try {
            const donnees = JSON.parse(localStorage.getItem(cle) || "[]");
            return Array.isArray(donnees) ? donnees : [];
        } catch (erreur) {
            console.error("Erreur de lecture :", cle, erreur);
            return [];
        }
    }

    let produits = lireDonnees("produits");
    const ventes = lireDonnees("ventes");
    const clients = lireDonnees("clients");
    let categories = lireDonnees("categories");
    let fournisseurs = lireDonnees("fournisseurs");

    // Donner un identifiant aux anciens produits
    let produitsModifies = false;

    produits.forEach(function (produit) {
        if (!produit.id) {
            produit.id = String(Date.now()) +
                Math.random().toString(16).slice(2);
            produitsModifies = true;
        }
    });

    if (produitsModifies) {
        localStorage.setItem("produits", JSON.stringify(produits));
    }

    // Donner un identifiant aux anciennes catégories
    categories.forEach(function (categorie) {
        if (!categorie.id) {
            categorie.id = String(Date.now()) +
                Math.random().toString(16).slice(2);
        }
    });

    // Récupérer les catégories déjà utilisées par les produits
    produits.forEach(function (produit) {

        const ancienNom = String(produit.categorie || "").trim();

        if (!ancienNom) return;

        const existe = categories.some(function (categorie) {
            return categorie.nom.toLowerCase() === ancienNom.toLowerCase();
        });

        if (!existe) {
            categories.push({
                id: String(Date.now()) + Math.random().toString(16).slice(2),
                nom: ancienNom,
                description: "Catégorie existante"
            });
        }
    });

    localStorage.setItem("categories", JSON.stringify(categories));

    // =========================================
    // 3. FONCTIONS GENERALES
    // =========================================

    function formaterMontant(montant) {
        return Number(montant || 0).toLocaleString("fr-FR") + " FCFA";
    }

    function echapper(texte) {
        return String(texte ?? "").replace(/[&<>"']/g, function (caractere) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[caractere];
        });
    }

    function montantVente(vente) {
        return Number(vente.montant ?? vente.montantTotal ?? 0);
    }

    function dateVente(vente) {
        const valeur = vente.dateVente ?? vente.date;

        if (!valeur) return null;

        const date = new Date(valeur);
        return isNaN(date.getTime()) ? null : date;
    }

    function sauvegarderProduits() {
        localStorage.setItem("produits", JSON.stringify(produits));
    }

    function sauvegarderCategories() {
        localStorage.setItem("categories", JSON.stringify(categories));
    }

    // =========================================
    // 4. GESTION DES CATEGORIES
    // =========================================

    function actualiserListeDeroulanteCategorie(nomSelectionne = "") {

        const selectCategorie = document.getElementById("categorieProduit");

        if (!selectCategorie) return;

        selectCategorie.innerHTML = `
            <option value="">Choisir une catégorie</option>
        `;

        categories.forEach(function (categorie) {

            const option = document.createElement("option");

            option.value = categorie.nom;
            option.textContent = categorie.nom;

            selectCategorie.appendChild(option);
        });

        if (nomSelectionne) {
            selectCategorie.value = nomSelectionne;
        }
    }

    function afficherCategories(filtre = "") {

        if (!listeCategories) return;

        const recherche = filtre.toLowerCase().trim();

        const categoriesFiltrees = categories.filter(function (categorie) {
            return (
                String(categorie.nom || "").toLowerCase().includes(recherche) ||
                String(categorie.description || "").toLowerCase().includes(recherche)
            );
        });

        if (categoriesFiltrees.length === 0) {

            listeCategories.innerHTML = `
                <tr>
                    <td colspan="3" class="empty-table">
                        Aucune catégorie trouvée.
                    </td>
                </tr>
            `;

            return;
        }

        listeCategories.innerHTML = categoriesFiltrees.map(function (categorie) {

            return `
                <tr>
                    <td><strong>${echapper(categorie.nom)}</strong></td>

                    <td>${echapper(categorie.description || "-")}</td>

                    <td>
                        <div class="action-buttons">

                            <button type="button" class="btn-edit"
                                data-action="modifier-categorie"
                                data-id="${echapper(categorie.id)}">
                                Modifier
                            </button>

                            <button type="button" class="btn-delete"
                                data-action="supprimer-categorie"
                                data-id="${echapper(categorie.id)}">
                                Supprimer
                            </button>

                        </div>
                    </td>
                </tr>
            `;
        }).join("");
    }

    // Ajouter ou modifier une catégorie
    if (formCategorie) {

        formCategorie.addEventListener("submit", function (e) {

            e.preventDefault();

            const id = document.getElementById("categorieId").value;
            const nom = document.getElementById("nomCategorie").value.trim();
            const description = document.getElementById("descriptionCategorie").value.trim();

            if (!nom) {
                alert("Veuillez saisir le nom de la catégorie.");
                return;
            }

            const doublon = categories.some(function (categorie) {
                return (
                    categorie.nom.toLowerCase() === nom.toLowerCase() &&
                    String(categorie.id) !== String(id)
                );
            });

            if (doublon) {
                alert("Cette catégorie existe déjà.");
                return;
            }

            if (id) {

                const ancienneCategorie = categories.find(function (categorie) {
                    return String(categorie.id) === String(id);
                });

                const ancienNom = ancienneCategorie
                    ? ancienneCategorie.nom
                    : "";

                categories = categories.map(function (categorie) {

                    if (String(categorie.id) === String(id)) {
                        return {
                            id: id,
                            nom: nom,
                            description: description
                        };
                    }

                    return categorie;
                });

                // Mettre à jour les produits concernés
                if (ancienNom !== nom) {

                    produits.forEach(function (produit) {

                        if (produit.categorie === ancienNom) {
                            produit.categorie = nom;
                        }
                    });

                    sauvegarderProduits();
                    afficherProduits();
                }

                alert("Catégorie modifiée avec succès !");

            } else {

                categories.push({
                    id: String(Date.now()) + Math.random().toString(16).slice(2),
                    nom: nom,
                    description: description
                });

                alert("Catégorie ajoutée avec succès !");
            }

            sauvegarderCategories();
            afficherCategories();
            actualiserListeDeroulanteCategorie();

            formCategorie.reset();
            document.getElementById("categorieId").value = "";

            document.getElementById("btnEnregistrerCategorie").textContent =
                "Enregistrer la catégorie";
        });
    }

    // Modifier ou supprimer une catégorie
    if (listeCategories) {

        listeCategories.addEventListener("click", function (e) {

            const bouton = e.target.closest("button[data-action]");

            if (!bouton) return;

            const id = bouton.dataset.id;
            const action = bouton.dataset.action;

            const categorie = categories.find(function (element) {
                return String(element.id) === String(id);
            });

            if (!categorie) return;

            if (action === "modifier-categorie") {

                document.getElementById("categorieId").value = categorie.id;
                document.getElementById("nomCategorie").value = categorie.nom;
                document.getElementById("descriptionCategorie").value =
                    categorie.description || "";

                document.getElementById("btnEnregistrerCategorie").textContent =
                    "Enregistrer les modifications";

                formCategorie.scrollIntoView({ behavior: "smooth" });
            }

            if (action === "supprimer-categorie") {

                const categorieUtilisee = produits.some(function (produit) {
                    return produit.categorie === categorie.nom;
                });

                if (categorieUtilisee) {
                    alert(
                        "Impossible de supprimer cette catégorie : " +
                        "elle est utilisée par un ou plusieurs produits."
                    );
                    return;
                }

                const confirmation = confirm(
                    "Voulez-vous vraiment supprimer cette catégorie ?"
                );

                if (confirmation) {

                    categories = categories.filter(function (element) {
                        return String(element.id) !== String(id);
                    });

                    sauvegarderCategories();
                    afficherCategories();
                    actualiserListeDeroulanteCategorie();

                    alert("Catégorie supprimée avec succès !");
                }
            }
        });
    }

    // Recherche des catégories
    if (rechercheCategorie) {

        rechercheCategorie.addEventListener("input", function () {
            afficherCategories(this.value);
        });
    }

    // Bouton annuler catégorie
    const btnAnnulerCategorie = document.getElementById("btnAnnulerCategorie");

    if (btnAnnulerCategorie) {

        btnAnnulerCategorie.addEventListener("click", function () {

            document.getElementById("categorieId").value = "";

            document.getElementById("btnEnregistrerCategorie").textContent =
                "Enregistrer la catégorie";
        });
    }

    // =========================================
    // 5. TABLEAU DE BORD
    // =========================================

    function actualiserTableauBord() {

        const elementDate = document.getElementById("currentDate");

        if (elementDate) {
            elementDate.textContent = new Date().toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });
        }

        const chiffreAffaires = ventes.reduce(function (total, vente) {
            return total + montantVente(vente);
        }, 0);

        const totalProduits = document.getElementById("totalProduits");
        const totalVentes = document.getElementById("totalVentes");
        const totalClients = document.getElementById("totalClients");
        const chiffreElement = document.getElementById("chiffreAffaires");
        if (totalProduits) totalProduits.textContent = produits.length;
        if (totalVentes) totalVentes.textContent = ventes.length;
        if (totalClients) totalClients.textContent = clients.length;

        if (chiffreElement) {
            chiffreElement.textContent = formaterMontant(chiffreAffaires);
        }

        // Graphique des ventes sur 7 jours
        const jours = [];

        for (let i = 6; i >= 0; i--) {

            const jour = new Date();

            jour.setHours(0, 0, 0, 0);
            jour.setDate(jour.getDate() - i);

            jours.push({
                date: jour,
                montant: 0,
                nom: jour.toLocaleDateString("fr-FR", {
                    weekday: "short"
                })
            });
        }

        ventes.forEach(function (vente) {

            const date = dateVente(vente);
            if (!date) return;

            const jourTrouve = jours.find(function (jour) {
                return jour.date.toDateString() === date.toDateString();
            });

            if (jourTrouve) {
                jourTrouve.montant += montantVente(vente);
            }
        });

        const maximum = Math.max(...jours.map(jour => jour.montant), 1);

        const totalSemaine = jours.reduce(function (total, jour) {
            return total + jour.montant;
        }, 0);

        const weeklyRevenue = document.getElementById("weeklyRevenue");

        if (weeklyRevenue) {
            weeklyRevenue.textContent = formaterMontant(totalSemaine);
        }

        const graphique = document.getElementById("chartBars");

        if (graphique) {

            graphique.innerHTML = jours.map(function (jour) {

                const hauteur = jour.montant > 0
                    ? Math.max((jour.montant / maximum) * 100, 5)
                    : 0;

                return `
                    <div class="chart-bar-item">
                        <div class="bar-track">
                            <div class="bar" style="height:${hauteur}%"
                                 title="${echapper(formaterMontant(jour.montant))}">
                            </div>
                        </div>
                        <small>${echapper(jour.nom)}</small>
                    </div>
                `;
            }).join("");
        }

        // Alertes de stock
        const alertes = produits.filter(function (produit) {

            const quantite = Number(produit.quantite ?? produit.stock ?? 0);
            const minimum = Number(produit.stockMinimum ?? 0);

            return quantite <= minimum;
        });

        const zoneAlertes = document.getElementById("stockAlerts");

        if (zoneAlertes) {

            if (alertes.length === 0) {

                zoneAlertes.innerHTML = `
                    <div class="empty-alert">
                        <div>✓</div>
                        <strong>Aucune alerte</strong>
                        <p>Les alertes de stock apparaîtront ici.</p>
                    </div>
                `;

            } else {

                zoneAlertes.innerHTML = alertes.slice(0, 5).map(function (produit) {

                    const quantite = Number(produit.quantite ?? produit.stock ?? 0);

                    return `
                        <div class="stock-alert-item">
                            <div>
                                <strong>${echapper(produit.nom ?? produit.nomProduit)}</strong>
                                <small>Quantité disponible : ${quantite}</small>
                            </div>
                            <span class="stock-warning">Stock faible</span>
                        </div>
                    `;
                }).join("");
            }
        }

        // Dernières ventes
        const listeVentes = document.getElementById("listeVentes");

        if (listeVentes) {

            const ventesRecentes = [...ventes].reverse().slice(0, 5);

            if (ventesRecentes.length === 0) {

                listeVentes.innerHTML = `
                    <tr>
                        <td colspan="5" class="empty-table">
                            Aucune vente enregistrée pour le moment.
                        </td>
                    </tr>
                `;

            } else {

                listeVentes.innerHTML = ventesRecentes.map(function (vente, index) {

                    const date = dateVente(vente);

                    const dateFormatee = date
                        ? date.toLocaleDateString("fr-FR")
                        : "Non renseignée";

                    const reference = vente.reference ?? vente.id ?? `VTE-${index + 1}`;
                    const client = vente.client ?? vente.nomClient ?? "Client divers";
                    const statut = vente.statut ?? "Terminée";

                    return `
                        <tr>
                            <td><strong>${echapper(reference)}</strong></td>
                            <td>${echapper(client)}</td>
                            <td>${echapper(dateFormatee)}</td>
                            <td><strong>${echapper(formaterMontant(montantVente(vente)))}</strong></td>
                            <td><span class="status-completed">${echapper(statut)}</span></td>
                        </tr>
                    `;
                }).join("");
            }
        }
    }

    // =========================================
    // 6. AFFICHAGE DES PRODUITS
    // =========================================

    function afficherProduits(filtre = "") {

        if (!listeProduits) return;

        const recherche = filtre.toLowerCase().trim();

        const produitsFiltres = produits.filter(function (produit) {

            return (
                String(produit.nom || "").toLowerCase().includes(recherche) ||
                String(produit.categorie || "").toLowerCase().includes(recherche) ||
                String(produit.reference || "").toLowerCase().includes(recherche)
            );
        });

        if (produitsFiltres.length === 0) {

            listeProduits.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-table">
                        Aucun produit trouvé.
                    </td>
                </tr>
            `;

            return;
        }

        listeProduits.innerHTML = produitsFiltres.map(function (produit) {

            const quantite = Number(produit.quantite ?? produit.stock ?? 0);
            const minimum = Number(produit.stockMinimum ?? 0);

            const etatStock = quantite <= minimum
                ? "stock-faible"
                : "stock-normal";

            return `
                <tr>
                    <td><strong>${echapper(produit.nom)}</strong></td>
                    <td>${echapper(produit.categorie)}</td>
                    <td>${echapper(produit.reference || "-")}</td>
                    <td>${formaterMontant(produit.prixAchat)}</td>
                    <td>${formaterMontant(produit.prixVente)}</td>
                    <td class="${etatStock}">${quantite}</td>
                    <td>
                        <div class="action-buttons">

                            <button type="button" class="btn-edit"
                                data-action="modifier"
                                data-id="${echapper(produit.id)}">
                                Modifier
                            </button>

                            <button type="button" class="btn-delete"
                                data-action="supprimer"
                                data-id="${echapper(produit.id)}">
                                Supprimer
                            </button>

                        </div>
                    </td>
                </tr>
            `;
        }).join("");
    }

    // =========================================
    // 7. AJOUTER OU MODIFIER UN PRODUIT
    // =========================================

    if (formProduit) {

        formProduit.addEventListener("submit", function (e) {

            e.preventDefault();

            const id = document.getElementById("produitId").value;

            const nom = document.getElementById("nomProduit").value.trim();
            const categorie = document.getElementById("categorieProduit").value.trim();
            const reference = document.getElementById("referenceProduit").value.trim();

            const prixAchat = Number(document.getElementById("prixAchatProduit").value);
            const prixVente = Number(document.getElementById("prixVenteProduit").value);
            const quantite = Number(document.getElementById("quantiteProduit").value);
            const stockMinimum = Number(document.getElementById("stockMinimumProduit").value);

            if (
                !nom ||
                !categorie ||
                prixAchat < 0 ||
                prixVente < 0 ||
                quantite < 0 ||
                stockMinimum < 0
            ) {
                alert("Veuillez vérifier les informations saisies.");
                return;
            }

            const produit = {
                id: id || String(Date.now()) + Math.random().toString(16).slice(2),
                nom: nom,
                categorie: categorie,
                reference: reference,
                prixAchat: prixAchat,
                prixVente: prixVente,
                quantite: quantite,
                stockMinimum: stockMinimum
            };

            if (id) {

                produits = produits.map(function (ancienProduit) {

                    return String(ancienProduit.id) === String(id)
                        ? produit
                        : ancienProduit;
                });

                alert("Produit modifié avec succès !");

            } else {

                produits.push(produit);

                alert("Produit ajouté avec succès !");
            }

            sauvegarderProduits();
            afficherProduits();
            actualiserTableauBord();

            formProduit.reset();

            document.getElementById("produitId").value = "";

            document.getElementById("btnEnregistrer").textContent =
                "Enregistrer le produit";
        });
    }

    // =========================================
    // 8. MODIFIER OU SUPPRIMER UN PRODUIT
    // =========================================

    if (listeProduits) {

        listeProduits.addEventListener("click", function (e) {

            const bouton = e.target.closest("button[data-action]");

            if (!bouton) return;

            const id = bouton.dataset.id;
            const action = bouton.dataset.action;

            const produit = produits.find(function (p) {
                return String(p.id) === String(id);
            });

            if (!produit) return;

            if (action === "modifier") {

                actualiserListeDeroulanteCategorie(produit.categorie || "");

                document.getElementById("produitId").value = produit.id;
                document.getElementById("nomProduit").value = produit.nom || "";
                document.getElementById("categorieProduit").value = produit.categorie || "";
                document.getElementById("referenceProduit").value = produit.reference || "";
                document.getElementById("prixAchatProduit").value = produit.prixAchat ?? 0;
                document.getElementById("prixVenteProduit").value = produit.prixVente ?? 0;
                document.getElementById("quantiteProduit").value = produit.quantite ?? produit.stock ?? 0;
                document.getElementById("stockMinimumProduit").value = produit.stockMinimum ?? 0;

                document.getElementById("btnEnregistrer").textContent =
                    "Enregistrer les modifications";

                formProduit.scrollIntoView({ behavior: "smooth" });
            }

            if (action === "supprimer") {

                const confirmation = confirm(
                    "Voulez-vous vraiment supprimer ce produit ?"
                );

                if (confirmation) {

                    produits = produits.filter(function (p) {
                        return String(p.id) !== String(id);
                    });

                    sauvegarderProduits();
                    afficherProduits();
                    actualiserTableauBord();

                    alert("Produit supprimé.");
                }
            }
        });
    }

    // =========================================
    // 9. RECHERCHE DES PRODUITS
    // =========================================

    if (rechercheProduit) {

        rechercheProduit.addEventListener("input", function () {
            afficherProduits(this.value);
        });
    }

    // =========================================
    // 10. BOUTON ANNULER PRODUIT
    // =========================================

    const btnAnnuler = document.getElementById("btnAnnuler");

    if (btnAnnuler) {

        btnAnnuler.addEventListener("click", function () {

            document.getElementById("produitId").value = "";

            document.getElementById("btnEnregistrer").textContent =
                "Enregistrer le produit";
        });
    }
    // =========================================
// GESTION DES FOURNISSEURS
// =========================================

const formFournisseur = document.getElementById("formFournisseur");
const listeFournisseurs = document.getElementById("listeFournisseurs");
const rechercheFournisseur = document.getElementById("rechercheFournisseur");

function sauvegarderFournisseurs() {
    localStorage.setItem("fournisseurs", JSON.stringify(fournisseurs));
}

function afficherFournisseurs(filtre = "") {
    if (!listeFournisseurs) return;

    const recherche = filtre.toLowerCase().trim();

    const fournisseursFiltres = fournisseurs.filter(function (fournisseur) {
        return (
            String(fournisseur.nom || "").toLowerCase().includes(recherche) ||
            String(fournisseur.telephone || "").toLowerCase().includes(recherche) ||
            String(fournisseur.email || "").toLowerCase().includes(recherche) ||
            String(fournisseur.adresse || "").toLowerCase().includes(recherche) ||
            String(fournisseur.produits || "").toLowerCase().includes(recherche)
        );
    });

    if (fournisseursFiltres.length === 0) {
        listeFournisseurs.innerHTML = `
            <tr>
                <td colspan="6" class="empty-table">
                    Aucun fournisseur trouvé.
                </td>
            </tr>
        `;
        return;
    }

    listeFournisseurs.innerHTML = fournisseursFiltres.map(function (fournisseur) {
        return `
            <tr>
                <td><strong>${echapper(fournisseur.nom)}</strong></td>
                <td>${echapper(fournisseur.telephone)}</td>
                <td>${echapper(fournisseur.email || "-")}</td>
                <td>${echapper(fournisseur.adresse || "-")}</td>
                <td>${echapper(fournisseur.produits || "-")}</td>
                <td>
                    <div class="action-buttons">
                        <button type="button" class="btn-edit"
                            data-action="modifier-fournisseur"
                            data-id="${echapper(fournisseur.id)}">
                            Modifier
                        </button>

                        <button type="button" class="btn-delete"
                            data-action="supprimer-fournisseur"
                            data-id="${echapper(fournisseur.id)}">
                            Supprimer
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// Ajouter ou modifier un fournisseur
if (formFournisseur) {
    formFournisseur.addEventListener("submit", function (e) {
        e.preventDefault();

        const id = document.getElementById("fournisseurId").value;
        const nom = document.getElementById("nomFournisseur").value.trim();
        const telephone = document.getElementById("telephoneFournisseur").value.trim();
        const email = document.getElementById("emailFournisseur").value.trim();
        const adresse = document.getElementById("adresseFournisseur").value.trim();
        const produitsFournis = document.getElementById("produitsFournisseur").value.trim();

        if (!nom || !telephone) {
            alert("Veuillez saisir le nom et le téléphone du fournisseur.");
            return;
        }

        const fournisseur = {
            id: id || String(Date.now()) + Math.random().toString(16).slice(2),
            nom: nom,
            telephone: telephone,
            email: email,
            adresse: adresse,
            produits: produitsFournis
        };

        if (id) {
            fournisseurs = fournisseurs.map(function (ancienFournisseur) {
                return String(ancienFournisseur.id) === String(id)
                    ? fournisseur
                    : ancienFournisseur;
            });

            alert("Fournisseur modifié avec succès !");
        } else {
            fournisseurs.push(fournisseur);
            alert("Fournisseur ajouté avec succès !");
        }

        sauvegarderFournisseurs();
        afficherFournisseurs();

        formFournisseur.reset();
        document.getElementById("fournisseurId").value = "";
        document.getElementById("btnEnregistrerFournisseur").textContent =
            "Enregistrer le fournisseur";
    });
}

// Modifier ou supprimer un fournisseur
if (listeFournisseurs) {
    listeFournisseurs.addEventListener("click", function (e) {
        const bouton = e.target.closest("button[data-action]");
        if (!bouton) return;

        const id = bouton.dataset.id;
        const action = bouton.dataset.action;

        const fournisseur = fournisseurs.find(function (element) {
            return String(element.id) === String(id);
        });

        if (!fournisseur) return;

        if (action === "modifier-fournisseur") {
            document.getElementById("fournisseurId").value = fournisseur.id;
            document.getElementById("nomFournisseur").value = fournisseur.nom || "";
            document.getElementById("telephoneFournisseur").value = fournisseur.telephone || "";
            document.getElementById("emailFournisseur").value = fournisseur.email || "";
            document.getElementById("adresseFournisseur").value = fournisseur.adresse || "";
            document.getElementById("produitsFournisseur").value = fournisseur.produits || "";

            document.getElementById("btnEnregistrerFournisseur").textContent =
                "Enregistrer les modifications";

            formFournisseur.scrollIntoView({ behavior: "smooth" });
        }

        if (action === "supprimer-fournisseur") {
            const confirmation = confirm(
                "Voulez-vous vraiment supprimer ce fournisseur ?"
            );

            if (confirmation) {
                fournisseurs = fournisseurs.filter(function (element) {
                    return String(element.id) !== String(id);
                });

                sauvegarderFournisseurs();
                afficherFournisseurs();
                alert("Fournisseur supprimé.");
            }
        }
    });
}

// Rechercher un fournisseur
if (rechercheFournisseur) {
    rechercheFournisseur.addEventListener("input", function () {
        afficherFournisseurs(this.value);
    });
}

// Réinitialiser le formulaire
const btnAnnulerFournisseur = document.getElementById("btnAnnulerFournisseur");
if (btnAnnulerFournisseur) {
    btnAnnulerFournisseur.addEventListener("click", function () {
        document.getElementById("fournisseurId").value = "";
        document.getElementById("btnEnregistrerFournisseur").textContent =
            "Enregistrer le fournisseur";
    });
    // =========================================
// 10. GESTION DES VENTES
// =========================================

const pageVentes = document.getElementById("pageVentes");

const formVente = document.getElementById("formVente");
const clientVenteSelect = document.getElementById("clientVente");
const dateVenteInput = document.getElementById("dateVente");
const produitVenteSelect = document.getElementById("produitVente");
const quantiteVenteInput = document.getElementById("quantiteVente");
const prixVenteUnitaireInput = document.getElementById("prixVenteUnitaire");
const montantVenteProduit = document.getElementById("montantVenteProduit");

const listePanierVente = document.getElementById("listePanierVente");
const montantTotalVente = document.getElementById("montantTotalVente");
const modePaiementVente = document.getElementById("modePaiementVente");

const rechercheVente = document.getElementById("rechercheVente");
const historiqueVentes = document.getElementById("historiqueVentes");

let panierVente = [];

function actualiserClientsVente() {
    if (!clientVenteSelect) return;

    clientVenteSelect.innerHTML = `
        <option value="">Client divers</option>
    `;

    clients.forEach(function (client) {
        const option = document.createElement("option");
        option.value = client.id;
        option.textContent = client.nom || client.nomClient || "Client";
        clientVenteSelect.appendChild(option);
    });
}

function actualiserProduitsVente() {
    if (!produitVenteSelect) return;

    produitVenteSelect.innerHTML = `
        <option value="">Choisir un produit</option>
    `;

    produits.forEach(function (produit) {
        const stock = Number(produit.quantite ?? produit.stock ?? 0);

        if (stock <= 0) return;

        const option = document.createElement("option");
        option.value = produit.id;
        option.textContent =
            `${produit.nom || produit.nomProduit} — ${formaterMontant(produit.prixVente)} — Stock : ${stock}`;

        produitVenteSelect.appendChild(option);
    });
}

function afficherMontantLigneVente() {
    if (!montantVenteProduit) return;

    const quantite = Number(quantiteVenteInput?.value || 0);
    const prix = Number(prixVenteUnitaireInput?.value || 0);

    montantVenteProduit.textContent = formaterMontant(quantite * prix);
}

function afficherPanierVente() {
    if (!listePanierVente || !montantTotalVente) return;

    if (panierVente.length === 0) {
        listePanierVente.innerHTML = `
            <tr>
                <td colspan="5" class="empty-table">Le panier est vide.</td>
            </tr>
        `;
        montantTotalVente.textContent = formaterMontant(0);
        return;
    }

    listePanierVente.innerHTML = panierVente.map(function (ligne, index) {
        return `
            <tr>
                <td>${echapper(ligne.nom)}</td>
                <td>${ligne.quantite}</td>
                <td>${echapper(formaterMontant(ligne.prixUnitaire))}</td>
                <td>${echapper(formaterMontant(ligne.sousTotal))}</td>
                <td>
                    <button type="button" class="btn-delete"
                        data-action="retirer-ligne-vente"
                        data-index="${index}">
                        Retirer
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    const total = panierVente.reduce(function (somme, ligne) {
        return somme + ligne.sousTotal;
    }, 0);

    montantTotalVente.textContent = formaterMontant(total);
}

if (produitVenteSelect) {
    produitVenteSelect.addEventListener("change", function () {
        const produit = produits.find(function (element) {
            return String(element.id) === String(this.value);
        }.bind(this));

        if (produit && prixVenteUnitaireInput) {
            prixVenteUnitaireInput.value = Number(produit.prixVente || 0);
        } else if (prixVenteUnitaireInput) {
            prixVenteUnitaireInput.value = "";
        }

        afficherMontantLigneVente();
    });
}

if (quantiteVenteInput) {
    quantiteVenteInput.addEventListener("input", afficherMontantLigneVente);
}

if (prixVenteUnitaireInput) {
    prixVenteUnitaireInput.addEventListener("input", afficherMontantLigneVente);
}

const btnAjouterPanier = document.getElementById("btnAjouterPanier");

if (btnAjouterPanier) {
    btnAjouterPanier.addEventListener("click", function () {
        const produitId = produitVenteSelect?.value;
        const quantite = Number(quantiteVenteInput?.value || 0);
        const prixUnitaire = Number(prixVenteUnitaireInput?.value || 0);

        const produit = produits.find(function (element) {
            return String(element.id) === String(produitId);
        });

        if (!produit) {
            alert("Veuillez choisir un produit.");
            return;
        }

        const stockDisponible = Number(produit.quantite ?? produit.stock ?? 0);

        if (quantite <= 0 || !Number.isInteger(quantite)) {
            alert("Saisissez une quantité entière supérieure à zéro.");
            return;
        }

        const dejaDansPanier = panierVente
            .filter(function (ligne) {
                return String(ligne.produitId) === String(produitId);
            })
            .reduce(function (total, ligne) {
                return total + ligne.quantite;
            }, 0);

        if (dejaDansPanier + quantite > stockDisponible) {
            alert("La quantité demandée dépasse le stock disponible.");
            return;
        }

        if (prixUnitaire < 0) {
            alert("Le prix ne peut pas être négatif.");
            return;
        }

        panierVente.push({
            produitId: produit.id,
            nom: produit.nom || produit.nomProduit,
            quantite: quantite,
            prixUnitaire: prixUnitaire,
            sousTotal: quantite * prixUnitaire
        });

        afficherPanierVente();

        if (quantiteVenteInput) quantiteVenteInput.value = 1;
        afficherMontantLigneVente();
    });
}

if (listePanierVente) {
    listePanierVente.addEventListener("click", function (e) {
        const bouton = e.target.closest('[data-action="retirer-ligne-vente"]');
        if (!bouton) return;

        panierVente.splice(Number(bouton.dataset.index), 1);
        afficherPanierVente();
    });
}

function afficherHistoriqueVentes(filtre = "") {
    if (!historiqueVentes) return;

    const recherche = filtre.toLowerCase().trim();

    const ventesFiltrees = [...ventes].reverse().filter(function (vente) {
        return (
            String(vente.reference || "").toLowerCase().includes(recherche) ||
            String(vente.client || "").toLowerCase().includes(recherche) ||
            String(vente.modePaiement || "").toLowerCase().includes(recherche)
        );
    });

    if (ventesFiltrees.length === 0) {
        historiqueVentes.innerHTML = `
            <tr>
                <td colspan="5" class="empty-table">Aucune vente trouvée.</td>
            </tr>
        `;
        return;
    }

    historiqueVentes.innerHTML = ventesFiltrees.map(function (vente) {
        const date = dateVente(vente);

        return `
            <tr>
                <td>${echapper(vente.reference || "-")}</td>
                <td>${echapper(vente.client || "Client divers")}</td>
                <td>${date ? date.toLocaleDateString("fr-FR") : "-"}</td>
                <td>${echapper(formaterMontant(montantVente(vente)))}</td>
                <td>${echapper(vente.modePaiement || "-")}</td>
            </tr>
        `;
    }).join("");
}

if (rechercheVente) {
    rechercheVente.addEventListener("input", function () {
        afficherHistoriqueVentes(this.value);
    });
}

if (formVente) {
    formVente.addEventListener("submit", function (e) {
        e.preventDefault();

        if (panierVente.length === 0) {
            alert("Ajoutez au moins un produit au panier.");
            return;
        }

        // Vérifier à nouveau le stock avant de valider
        for (const ligne of panierVente) {
            const produit = produits.find(function (element) {
                return String(element.id) === String(ligne.produitId);
            });

            const stock = Number(produit?.quantite ?? produit?.stock ?? 0);

            if (!produit || ligne.quantite > stock) {
                alert(`Stock insuffisant pour le produit : ${ligne.nom}`);
                return;
            }
        }

        const clientChoisi = clients.find(function (client) {
            return String(client.id) === String(clientVenteSelect?.value);
        });

        const total = panierVente.reduce(function (somme, ligne) {
            return somme + ligne.sousTotal;
        }, 0);

        const vente = {
            id: String(Date.now()),
            reference: "VTE-" + Date.now(),
            client: clientChoisi
                ? (clientChoisi.nom || clientChoisi.nomClient || "Client")
                : "Client divers",
            dateVente: dateVenteInput?.value || new Date().toISOString().slice(0, 10),
            produits: panierVente.map(function (ligne) {
                return { ...ligne };
            }),
            montant: total,
            modePaiement: modePaiementVente?.value || "Non précisé",
            statut: "Terminée"
        };

        // Déduire les quantités du stock
        panierVente.forEach(function (ligne) {
            const produit = produits.find(function (element) {
                return String(element.id) === String(ligne.produitId);
            });

            if (produit) {
                if (produit.quantite !== undefined) {
                    produit.quantite = Number(produit.quantite) - ligne.quantite;
                } else {
                    produit.stock = Number(produit.stock || 0) - ligne.quantite;
                }
            }
        });

        ventes.push(vente);

        localStorage.setItem("ventes", JSON.stringify(ventes));
        sauvegarderProduits();

        panierVente = [];
        formVente.reset();

        if (dateVenteInput) {
            dateVenteInput.value = new Date().toISOString().slice(0, 10);
        }

        afficherPanierVente();
        afficherHistoriqueVentes();
        actualiserProduitsVente();
        afficherProduits();
        actualiserTableauBord();

        alert("Vente enregistrée avec succès !");
    });
}

const btnAnnulerVente = document.getElementById("btnAnnulerVente");

if (btnAnnulerVente) {
    btnAnnulerVente.addEventListener("click", function () {
        formVente?.reset();
        panierVente = [];
        afficherPanierVente();
        afficherMontantLigneVente();
    });
}

// Initialisation de la page Vente
actualiserClientsVente();
actualiserProduitsVente();
afficherPanierVente();
afficherHistoriqueVentes();

if (dateVenteInput) {
    dateVenteInput.value = new Date().toISOString().slice(0, 10);
}
}
// ======// =========================================
// 11. NAVIGATION ENTRE LES PAGES
// =========================================

document.querySelectorAll(".nav-link").forEach(function (lien) {

    lien.addEventListener("click", function (e) {

        const texte = this.querySelector("span:last-child")?.textContent.trim();

        if (
            texte !== "Produits" &&
            texte !== "Tableau de bord" &&
            texte !== "Catégories" &&
            texte !== "Achats" &&
            texte !== "Clients" &&
            texte !== "Fournisseurs"
        ) {
            return;
        }

        e.preventDefault();

        document.querySelectorAll(".nav-link").forEach(function (element) {
            element.classList.remove("active");
        });

        this.classList.add("active");

        // Masquer toutes les pages
        if (dashboard) dashboard.style.display = "none";
        if (pageProduits) pageProduits.style.display = "none";
        if (pageCategories) pageCategories.style.display = "none";
        if (pageAchats) pageAchats.style.display = "none";
        if (pageClients) pageClients.style.display = "none";
        if (pageFournisseurs) pageFournisseurs.style.display = "none";

        if (texte === "Produits") {

            if (pageProduits) pageProduits.style.display = "block";

            if (titrePage) titrePage.textContent = "Produits";
            if (sousTitre) {
                sousTitre.textContent = "Gérez le catalogue de votre boutique.";
            }

            actualiserListeDeroulanteCategorie();
            afficherProduits();

        } else if (texte === "Catégories") {

            if (pageCategories) pageCategories.style.display = "block";

            if (titrePage) titrePage.textContent = "Catégories";
            if (sousTitre) {
                sousTitre.textContent = "Organisez les produits de votre boutique.";
            }

            afficherCategories();

        } else if (texte === "Achats") {

            if (pageAchats) pageAchats.style.display = "block";

            if (titrePage) titrePage.textContent = "Achats";
            if (sousTitre) {
                sousTitre.textContent =
                    "Gérez les achats et les approvisionnements de votre boutique.";
            }

        } else if (texte === "Clients") {

            if (pageClients) pageClients.style.display = "block";

            if (titrePage) titrePage.textContent = "Gestion des clients";
            if (sousTitre) {
                sousTitre.textContent =
                    "Enregistrez et retrouvez les informations de vos clients.";
            }

        } else if (texte === "Fournisseurs") {

            if (pageFournisseurs) pageFournisseurs.style.display = "block";

            if (titrePage) titrePage.textContent = "Fournisseurs";
            if (sousTitre) {
                sousTitre.textContent =
                    "Gérez les fournisseurs de votre boutique.";
            }

            afficherFournisseurs();

        } else {

            if (dashboard) dashboard.style.display = "block";

            if (titrePage) titrePage.textContent = "Tableau de bord";
            if (sousTitre) {
                sousTitre.textContent = "Bienvenue sur votre espace de gestion.";
            }

            actualiserTableauBord();
        }

        if (sidebar) sidebar.classList.remove("open");
    });
});

    // =========================================
    // 12. MENU MOBILE
    // =========================================

    if (menuToggle && sidebar) {

        menuToggle.addEventListener("click", function () {
            sidebar.classList.toggle("open");
        });
    }

    // =========================================
    // 13. CHARGEMENT INITIAL
    // =========================================

    actualiserListeDeroulanteCategorie();
    afficherCategories();
    actualiserTableauBord();
    afficherProduits();
    afficherFournisseurs();

    console.log("EasyCommerce chargé correctement !");

});
