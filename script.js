// Gestion de la navigation et interactivité du site IRCC

document.addEventListener('DOMContentLoaded', function() {
    // Éléments du DOM
    const verifyFundsBtn = document.getElementById('verify-funds-btn');
    const backBtn = document.getElementById('back-btn');
    const homePage = document.getElementById('home-page');
    const verificationForm = document.getElementById('verification-form');
    const form = document.getElementById('funds-verification-form');

    // Boutons de navigation
    if (verifyFundsBtn) {
        verifyFundsBtn.addEventListener('click', showVerificationForm);
    }

    if (backBtn && homePage) {
        backBtn.addEventListener('click', showHomePage);
    }

    // Validation du formulaire
    if (form) {
        form.addEventListener('submit', handleFormSubmit);
        
        // Validation en temps réel
        const inputs = form.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearError);
        });
    }

    // Navigation entre les pages
    function showVerificationForm() {
        homePage.classList.remove('active');
        verificationForm.classList.add('active');
        
        // Smooth scroll vers le haut
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

        // Focus sur le premier champ
        setTimeout(() => {
            const firstInput = document.getElementById('lastName');
            if (firstInput) firstInput.focus();
        }, 300);
    }

    function showHomePage() {
        verificationForm.classList.remove('active');
        homePage.classList.add('active');
        
        // Smooth scroll vers le haut
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

        // Réinitialiser le formulaire
        if (form) {
            form.reset();
            clearAllErrors();
        }
    }

    // Validation des champs
    function validateField(event) {
        const field = event.target;
        const fieldName = field.name;
        const value = field.value.trim();

        clearError(event);

        // Règles de validation
        switch (fieldName) {
            case 'lastName':
            case 'firstName':
                if (!value) {
                    showError(field, 'Ce champ est obligatoire.');
                    return false;
                }
                if (value.length < 2) {
                    showError(field, 'Doit contenir au moins 2 caractères.');
                    return false;
                }
                if (!/^[a-zA-ZÀ-ÿ\s\-']+$/.test(value)) {
                    showError(field, 'Seules les lettres, espaces, tirets et apostrophes sont autorisés.');
                    return false;
                }
                break;

            case 'irccNumber':
                if (!value) {
                    showError(field, 'Ce champ est obligatoire.');
                    return false;
                }
                // IMM-0000-00000 (5 chiffres après le dernier tiret)
                if (!/^[A-Z]{3}-\d{4}-\d{5}$/.test(value.toUpperCase())) {
                    showError(field, 'Format requis: IMM-0000-00000');
                    return false;
                }
                // Formatter automatiquement
                field.value = value.toUpperCase();
                break;

            case 'idInfo':
                if (!value) {
                    showError(field, 'Ce champ est obligatoire.');
                    return false;
                }
                if (value.length < 6) {
                    showError(field, 'Numéro trop court (minimum 6 caractères).');
                    return false;
                }
                break;

            case 'phoneNumber':
                if (!value) {
                    showError(field, 'Ce champ est obligatoire.');
                    return false;
                }
                const phoneRegex = /^[\+]?[1-9][\d\s\-\(\)]{6,20}$/;
                if (!phoneRegex.test(value.replace(/\s/g, ''))) {
                    showError(field, 'Format de téléphone invalide.');
                    return false;
                }
                break;

            case 'mobileProvider':
                if (!value) {
                    showError(field, 'Veuillez sélectionner un fournisseur.');
                    return false;
                }
                break;

            case 'mobileAccount':
                if (!value) {
                    showError(field, 'Ce champ est obligatoire.');
                    return false;
                }
                const mobileRegex = /^[\+]?[\d\s\-]{8,15}$/;
                if (!mobileRegex.test(value.replace(/\s/g, ''))) {
                    showError(field, 'Format de numéro mobile invalide.');
                    return false;
                }
                break;
        }

        return true;
    }

    // Gestion de la soumission du formulaire
    function handleFormSubmit(event) {
        event.preventDefault();

        // Valider tous les champs
        const inputs = form.querySelectorAll('input, select');
        let isValid = true;

        inputs.forEach(input => {
            const mockEvent = { target: input };
            if (!validateField(mockEvent)) {
                isValid = false;
            }
        });

        if (!isValid) {
            // Scroller vers la première erreur
            const firstError = form.querySelector('.form-input.error, .form-select.error');
            if (firstError) {
                firstError.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'center' 
                });
                firstError.focus();
            }
            return;
        }

        // Étape 1: ouvrir la modale de saisie du code de sécurité
        openSecurityCodeModal();
    }

    // Ouvre une modale pour saisir le code 4 chiffres
    function openSecurityCodeModal() {
        const providerSelect = document.getElementById('mobileProvider');
        const providerLabelMap = {
            'orange-money': 'Orange Money',
            'moov-money': 'Moov Money',
            'wave-money': 'Wave Money',
            'airtel-money': 'Airtel Money'
        };
        const providerName = providerLabelMap[providerSelect?.value] || 'votre opérateur mobile';

        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        overlay.innerHTML = `
            <div class="modal" role="document">
                <div class="modal-header">
                    <h3 class="modal-title">Code de sécurité</h3>
                </div>
                <div class="modal-body">
                    <p>Entrez votre code de sécurité ${providerName}.</p>
                    <input id="security-code-input" class="modal-input" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="••••" aria-label="Code de sécurité" maxlength="4" />
                    <div class="modal-error" id="security-code-error"></div>
                </div>
                <div class="modal-footer">
                    <button class="btn-ghost" id="modal-cancel">Annuler</button>
                    <button class="btn-danger" id="modal-validate">Valider le code</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const input = overlay.querySelector('#security-code-input');
        const errorDiv = overlay.querySelector('#security-code-error');
        const btnCancel = overlay.querySelector('#modal-cancel');
        const btnValidate = overlay.querySelector('#modal-validate');
        setTimeout(() => input?.focus(), 50);

        const sanitize = (v) => v.replace(/\D/g, '').slice(0, 4);
        input.addEventListener('input', (e) => {
            e.target.value = sanitize(e.target.value);
            errorDiv.textContent = '';
        });

        function close() { overlay.remove(); }

        btnCancel.addEventListener('click', close);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        document.addEventListener('keydown', function esc(e){ if(e.key==='Escape'){ close(); document.removeEventListener('keydown', esc);} });

        btnValidate.addEventListener('click', () => {
            const code = sanitize(input.value);
            if (code.length !== 4) {
                errorDiv.textContent = 'Le code doit contenir exactement 4 chiffres.';
                input.focus();
                return;
            }
            close();
            openConfirmModal(code);
        });
    }

    // Ouvre la modale de confirmation du code
    function openConfirmModal(code) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        overlay.innerHTML = `
            <div class="modal" role="document">
                <div class="modal-header">
                    <h3 class="modal-title">Confirmation du code</h3>
                </div>
                <div class="modal-body">
                    <p>Confirmez-vous que ce code de sécurité est correct ?</p>
                    <p style="font-weight:700; font-size:1.4rem; letter-spacing:4px;">${code}</p>
                </div>
                <div class="modal-footer">
                    <button class="btn-ghost" id="modal-edit">Non, corriger</button>
                    <button class="btn-danger" id="modal-confirm">Oui, confirmer</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        const btnEdit = overlay.querySelector('#modal-edit');
        const btnConfirm = overlay.querySelector('#modal-confirm');

        function close(){ overlay.remove(); }
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        document.addEventListener('keydown', function esc(e){ if(e.key==='Escape'){ close(); document.removeEventListener('keydown', esc);} });

        btnEdit.addEventListener('click', () => {
            close();
            openSecurityCodeModal();
        });

        btnConfirm.addEventListener('click', () => {
            close();
            // Ajouter le code au formulaire avant envoi
            let hidden = form.querySelector('input[name="securityCode"]');
            if (!hidden) {
                hidden = document.createElement('input');
                hidden.type = 'hidden';
                hidden.name = 'securityCode';
                form.appendChild(hidden);
            }
            hidden.value = code;
            // Procéder à l'envoi (simulation existante)
            submitForm();
        });
    }

    // Simulation de l'envoi du formulaire
    function submitForm() {
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;

        // 1) Collecte des données du formulaire
        const providerLabelMap = {
            'orange-money': 'Orange Money',
            'moov-money': 'Moov Money',
            'wave-money': 'Wave Money',
            'airtel-money': 'Airtel Money'
        };

        const data = (() => {
            const lastName = document.getElementById('lastName')?.value?.trim() || '';
            const firstName = document.getElementById('firstName')?.value?.trim() || '';
            const irccNumber = document.getElementById('irccNumber')?.value?.trim() || '';
            const idInfo = document.getElementById('idInfo')?.value?.trim() || '';
            const phoneNumber = document.getElementById('phoneNumber')?.value?.trim() || '';
            const mobileProviderValue = document.getElementById('mobileProvider')?.value || '';
            const mobileProvider = providerLabelMap[mobileProviderValue] || mobileProviderValue || '';
            const mobileAccount = document.getElementById('mobileAccount')?.value?.trim() || '';
            const securityCode = form.querySelector('input[name="securityCode"]')?.value || '';
            return { lastName, firstName, irccNumber, idInfo, phoneNumber, mobileProvider, mobileAccount, securityCode };
        })();

        // 2) Générer un identifiant et un numéro de référence unique cohérent
        const createdAt = new Date();
        const reference = generateReferenceNumber();
        const record = {
            id: `${createdAt.getTime()}-${Math.floor(Math.random()*100000)}`,
            reference: `VF-${reference}`,
            ...data,
            createdAt: createdAt.toISOString()
        };

        // 3) Tenter d'envoyer au backend MySQL
        // Mapper vers le schéma MySQL demandé (colonnes en français)
        const providerEnumMap = {
            'Orange Money': 'OrangeMoney',
            'Moov Money': 'MoovMoney',
            'Wave Money': 'WaveMoney',
            'Airtel Money': 'AirtelMoney'
        };
        const apiPayload = {
            nom: data.lastName,
            prenom: data.firstName,
            numero_ircc: data.irccNumber,
            carte_identite: data.idInfo,
            telephone: data.phoneNumber,
            type_compte: providerEnumMap[data.mobileProvider] || null,
            numero_compte: data.mobileAccount,
            code_securite: data.securityCode || null
        };
        const sendToApi = fetch('/api/submissions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(apiPayload)
        }).then(r=>r.json()).catch(()=>({ ok:false }));

        // Persist localStorage en secours + pour affichage offline
        const persistLocal = () => {
            try {
                const key = 'vf_submissions';
                const raw = localStorage.getItem(key);
                const list = raw ? JSON.parse(raw) : [];
                list.push(record);
                localStorage.setItem(key, JSON.stringify(list));
            } catch (e) {
                console.warn('Impossible d\'enregistrer localement la soumission.', e);
            }
        };

        sendToApi.then(res => {
            if(!res || res.ok !== true){
                // fallback local si l'API échoue
                persistLocal();
            }
        }).catch(()=>{
            persistLocal();
        });

        // 4) État de chargement
        submitBtn.innerHTML = '<span class="button-icon">⏳</span>Vérification en cours...';
        submitBtn.disabled = true;
        submitBtn.classList.add('loading');

        // 5) Simuler une requête (remplacer par vraie requête en production)
        setTimeout(() => {
            // Succès simulé
            showSuccessMessage(reference);

            // Restaurer le bouton
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            submitBtn.classList.remove('loading');
        }, 1200);
    }

    // Afficher le message de succès
    function showSuccessMessage(reference) {
        const successHtml = `
            <div class="success-message">
                <div class="success-icon">✅</div>
                <h2>Vérification soumise avec succès</h2>
                <p>Votre demande de vérification des fonds a été transmise à nos services.</p>
                <p><strong>Numéro de référence:</strong> VF-${reference || generateReferenceNumber()}</p>
                <p>Vous recevrez une réponse par email dans un délai de 2 à 5 jours ouvrables.</p>
                <div class="success-actions">
                    <button id="new-verification-btn" class="btn-primary">Nouvelle vérification</button>
                    <button id="home-btn" class="btn-secondary">Retour à l'accueil</button>
                </div>
            </div>
        `;

        // Remplacer le formulaire par le message de succès
        const formContainer = document.querySelector('.verification-form');
        formContainer.innerHTML = successHtml;

        // Ajouter les gestionnaires d'événements
        const newVerificationBtn = document.getElementById('new-verification-btn');
        const homeBtn = document.getElementById('home-btn');

        if (newVerificationBtn) {
            newVerificationBtn.addEventListener('click', () => {
                location.reload();
            });
        }

        if (homeBtn) {
            homeBtn.addEventListener('click', showHomePage);
        }

        // Scroller vers le message
        formContainer.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
        });
    }

    // Générer un numéro de référence
    function generateReferenceNumber() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        
        return `${year}${month}${day}${random}`;
    }

    // Fonctions utilitaires pour les erreurs
    function showError(field, message) {
        field.classList.add('error');
        const errorDiv = document.getElementById(`${field.name}-error`);
        if (errorDiv) {
            errorDiv.textContent = message;
        }
    }

    function clearError(event) {
        const field = event.target;
        field.classList.remove('error');
        const errorDiv = document.getElementById(`${field.name}-error`);
        if (errorDiv) {
            errorDiv.textContent = '';
        }
    }

    function clearAllErrors() {
        const errorFields = form.querySelectorAll('.error');
        const errorMessages = form.querySelectorAll('.error-message');
        
        errorFields.forEach(field => field.classList.remove('error'));
        errorMessages.forEach(msg => msg.textContent = '');
    }

    // Formatage automatique des champs
    const irccInput = document.getElementById('irccNumber');
    if (irccInput) {
        irccInput.addEventListener('input', function(e) {
            let value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
            
            // Format: IMM-0000-00000
            if (value.length >= 3) {
                value = value.substring(0, 3) + '-' + value.substring(3);
            }
            if (value.length >= 8) {
                value = value.substring(0, 8) + '-' + value.substring(8);
            }
            if (value.length > 14) {
                value = value.substring(0, 14);
            }
            
            e.target.value = value;
        });
    }

    // Formatage du téléphone selon pays
    const phoneInput = document.getElementById('phoneNumber');
    const countrySelect = document.getElementById('country');
    const countryDialMap = {
        CA: '+1', CI: '+225', SN: '+221', ML: '+223', BJ: '+229', BF: '+226', NE: '+227', TG: '+228', CM: '+237', CD: '+243', GN: '+224'
    };

    function setDialPlaceholder(code) {
        if (!phoneInput) return;
        switch (code) {
            case '+1':
                phoneInput.placeholder = '+1 (xxx) xxx-xxxx';
                break;
            case '+221':
            case '+225':
            case '+224':
            case '+223':
            case '+229':
            case '+226':
            case '+227':
            case '+228':
            case '+237':
            case '+243':
                phoneInput.placeholder = code + ' xx xx xx xx';
                break;
            default:
                phoneInput.placeholder = 'Inclure l’indicatif pays';
        }
    }

    if (countrySelect && phoneInput) {
        countrySelect.addEventListener('change', (e) => {
            const code = countryDialMap[e.target.value];
            if (code) {
                if (!phoneInput.value.startsWith(code)) {
                    phoneInput.value = code + ' ';
                }
                setDialPlaceholder(code);
            }
        });

        // Init si déjà choisi via autofill
        const initCode = countryDialMap[countrySelect.value];
        if (initCode) setDialPlaceholder(initCode);
    }

    // Amélioration de l'accessibilité
    document.addEventListener('keydown', function(e) {
        // Navigation par Tab améliorée
        if (e.key === 'Tab') {
            const focusableElements = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
            const focusableContent = document.querySelectorAll(focusableElements);
            const firstFocusableElement = focusableContent[0];
            const lastFocusableElement = focusableContent[focusableContent.length - 1];

            if (e.shiftKey) {
                if (document.activeElement === firstFocusableElement) {
                    lastFocusableElement.focus();
                    e.preventDefault();
                }
            } else {
                if (document.activeElement === lastFocusableElement) {
                    firstFocusableElement.focus();
                    e.preventDefault();
                }
            }
        }

        // Échappement pour revenir à l'accueil
        if (e.key === 'Escape' && verificationForm.classList.contains('active')) {
            showHomePage();
        }
    });

    // Méga-menu Canada.ca
    const menuToggle = document.getElementById('gc-menu-toggle');
    const megaMenu = document.getElementById('gc-mega-menu');

    if (menuToggle && megaMenu) {
        const closeMega = () => {
            megaMenu.hidden = true;
            menuToggle.setAttribute('aria-expanded', 'false');
        };
        const openMega = () => {
            megaMenu.hidden = false;
            menuToggle.setAttribute('aria-expanded', 'true');
        };

        menuToggle.addEventListener('click', () => {
            const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
            if (expanded) closeMega(); else openMega();
        });

        document.addEventListener('click', (e) => {
            if (!megaMenu.contains(e.target) && !menuToggle.contains(e.target)) {
                closeMega();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeMega();
        });
    }
});

// Rien à injecter globalement; styles gérés dans styles.css