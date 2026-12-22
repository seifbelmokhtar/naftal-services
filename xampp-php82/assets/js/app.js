/**
 * NAFTAL SERVICE — Validation Temps Réel, Formatage Intelligent & UX Formulaires (Bootstrap 5)
 */
(function () {
  'use strict';

  function collapseSpaces(val) {
    return String(val || '').replace(/\s+/g, ' ').trim();
  }

  function stripUnsafe(val) {
    return String(val || '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/[<>{}$\\^`~]/g, '');
  }

  function formatDzPhoneMask(raw) {
    let cleaned = String(raw || '').replace(/[^\d+\s]/g, '');
    const hasPlus = cleaned.trim().startsWith('+');
    const digitsOnly = cleaned.replace(/\D/g, '');

    if (hasPlus) {
      if (digitsOnly.startsWith('213')) {
        const nat = digitsOnly.slice(3, 12);
        if (nat.length >= 9 && /^[567]/.test(nat)) {
          return `+213 ${nat[0]}${nat.slice(1, 3)} ${nat.slice(3, 5)} ${nat.slice(5, 7)} ${nat.slice(7, 9)}`;
        }
        return `+213${nat ? ' ' + nat : ''}`;
      }
      return `+${digitsOnly.slice(0, 15)}`;
    }

    const d = digitsOnly.slice(0, 10);
    if (/^0[567]/.test(d)) {
      const p1 = d.slice(0, 4);
      const p2 = d.slice(4, 6);
      const p3 = d.slice(6, 8);
      const p4 = d.slice(8, 10);
      return [p1, p2, p3, p4].filter(Boolean).join(' ');
    }
    if (/^0[234]/.test(d)) {
      const p1 = d.slice(0, 3);
      const p2 = d.slice(3, 5);
      const p3 = d.slice(5, 7);
      const p4 = d.slice(7, 10);
      return [p1, p2, p3, p4].filter(Boolean).join(' ');
    }
    return d;
  }

  function formatDateMask(raw) {
    const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  }

  function sanitizeByRule(raw, rule) {
    const v = String(raw || '');
    switch (rule) {
      case 'phone':
        return formatDzPhoneMask(v);
      case 'email':
        return v.replace(/\s+/g, '').toLowerCase();
      case 'personName':
        return stripUnsafe(v).replace(/[0-9@#%^&*_=+|\/\[\]]/g, '');
      case 'entityName':
      case 'address':
      case 'requiredText':
        return stripUnsafe(v);
      case 'accountCode':
      case 'supplierCode':
      case 'productRef':
      case 'searchCmd':
        return v.toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9_\-\/|]/g, '');
      case 'identifier':
        return v.replace(/\s+/g, '');
      case 'integer':
        return v.replace(/\D/g, '');
      case 'amount': {
        const norm = v.replace(/,/g, '.').replace(/[^\d.]/g, '');
        const parts = norm.split('.');
        if (parts.length <= 1) return norm;
        return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
      }
      case 'dateFr':
        return formatDateMask(v);
      case 'otp':
        return v.replace(/\D/g, '').slice(0, 6);
      default:
        return v;
    }
  }

  function isValidDateFr(val) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(val.trim());
    if (!m) return { valid: false, error: 'Format de date attendu : JJ/MM/AAAA (ex. 25/05/2026).' };
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    if (year < 2020 || year > 2035) {
      return { valid: false, error: 'L’année doit être comprise entre 2020 et 2035.' };
    }
    if (month < 1 || month > 12 || day < 1) {
      return { valid: false, error: 'Jour ou mois invalide.' };
    }
    const maxDay = new Date(year, month, 0).getDate();
    if (day > maxDay) {
      return { valid: false, error: `Date calendaire impossible (${m[1]}/${m[2]}/${year}).` };
    }
    return { valid: true, error: null };
  }

  function evaluatePasswordStrength(pwd) {
    const v = String(pwd || '');
    const hasLength = v.length >= 8;
    const hasLetterAndDigit = /[A-Za-z]/.test(v) && /\d/.test(v);
    const hasUpperOrSymbol = /[A-Z]/.test(v) && /[^A-Za-z0-9]/.test(v);
    let score = 0;
    if (v.length >= 6) score += 1;
    if (hasLength) score += 1;
    if (hasLetterAndDigit) score += 1;
    if (hasUpperOrSymbol || v.length >= 12) score += 1;

    let label = 'Très faible';
    let tone = 'weak';
    if (score >= 4) {
      label = 'Fort';
      tone = 'strong';
    } else if (score === 3) {
      label = 'Bon';
      tone = 'medium';
    } else if (score === 2) {
      label = 'Moyen';
      tone = 'medium';
    }
    return { score, label, tone, hasLength, hasLetterAndDigit, hasUpperOrSymbol };
  }

  function validateInputElement(el) {
    const rule = el.getAttribute('data-validate');
    if (!rule || el.disabled || el.readOnly) {
      return { valid: true, error: null };
    }

    const raw = String(el.value || '');
    const trimmed = rule.startsWith('password') ? raw : collapseSpaces(raw);
    const required = el.hasAttribute('required') || el.getAttribute('data-required') === 'true';
    const label = el.getAttribute('data-label') || 'Ce champ';
    const min = el.hasAttribute('min') ? Number(el.getAttribute('min')) : undefined;
    const max = el.hasAttribute('max') ? Number(el.getAttribute('max')) : undefined;
    const minLen = el.getAttribute('data-minlen') ? Number(el.getAttribute('data-minlen')) : undefined;
    const maxLen = el.getAttribute('data-maxlen') ? Number(el.getAttribute('data-maxlen')) : undefined;

    if (!trimmed) {
      if (required) {
        return { valid: false, error: `${label} est obligatoire.` };
      }
      return { valid: true, error: null };
    }

    switch (rule) {
      case 'phone': {
        const compact = trimmed.replace(/\s+/g, '');
        if (compact.startsWith('+213')) {
          const nat = compact.slice(4);
          if (/^[567]\d{8}$/.test(nat) || /^[234]\d{7,8}$/.test(nat)) {
            return { valid: true, error: null };
          }
          return { valid: false, error: 'Numéro +213 incomplet ou invalide (ex. +213 550 88 12 00).' };
        }
        if (compact.startsWith('+')) {
          return /^\+\d{8,15}$/.test(compact)
            ? { valid: true, error: null }
            : { valid: false, error: 'Numéro international invalide (8 à 15 chiffres attendus après +).' };
        }
        if (/^0[567]/.test(compact)) {
          return /^0[567]\d{8}$/.test(compact)
            ? { valid: true, error: null }
            : { valid: false, error: 'Un numéro mobile algérien doit contenir exactement 10 chiffres (ex. 0550 88 12 00).' };
        }
        if (/^0[234]/.test(compact)) {
          return /^0[234]\d{7,8}$/.test(compact)
            ? { valid: true, error: null }
            : { valid: false, error: 'Un numéro fixe algérien doit contenir 9 ou 10 chiffres (ex. 045 21 44 80).' };
        }
        return { valid: false, error: 'Format algérien attendu : 05/06/07 (10 chiffres), 02/03/04 (9 chiffres) ou +213.' };
      }

      case 'email': {
        if (/\s/.test(trimmed)) {
          return { valid: false, error: 'Aucun espace autorisé dans un e-mail.' };
        }
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
          ? { valid: true, error: null }
          : { valid: false, error: 'Format e-mail invalide (ex. utilisateur@domaine.dz).' };
      }

      case 'personName': {
        if (trimmed.length < (minLen || 2)) {
          return { valid: false, error: `${label} trop court (${minLen || 2} caractères min.).` };
        }
        if (/\d/.test(trimmed)) {
          return { valid: false, error: 'Les chiffres ne sont pas autorisés dans un nom de personne.' };
        }
        const allowed = /^[\u0600-\u06FF\u0750-\u077Fa-zA-ZÀ-ÖØ-öø-ÿ\s'\-’.]+$/.test(trimmed);
        return allowed
          ? { valid: true, error: null }
          : { valid: false, error: 'Utilisez uniquement des lettres (arabe, français, anglais), espaces, apostrophes ou tirets.' };
      }

      case 'entityName': {
        if (trimmed.length < (minLen || 2)) {
          return { valid: false, error: `${label} trop court (${minLen || 2} caractères min.).` };
        }
        const alphaCount = trimmed.replace(/[^\u0600-\u06FF\u0750-\u077Fa-zA-ZÀ-ÖØ-öø-ÿ0-9]/g, '').length;
        return alphaCount >= 2
          ? { valid: true, error: null }
          : { valid: false, error: `${label} doit contenir des lettres ou chiffres valides.` };
      }

      case 'accountCode':
      case 'supplierCode':
      case 'productRef': {
        const minC = minLen || 2;
        const maxC = maxLen || 32;
        if (trimmed.length < minC || trimmed.length > maxC) {
          return { valid: false, error: `${label} : ${minC} à ${maxC} caractères requis.` };
        }
        return /^[A-Z0-9_\-\/]+$/.test(trimmed)
          ? { valid: true, error: null }
          : { valid: false, error: 'Utilisez uniquement des lettres majuscules, chiffres, (-) ou (_).' };
      }

      case 'identifier': {
        if (trimmed.length < 3) {
          return { valid: false, error: 'Saisissez un code compte (ex. N7619) ou un e-mail valide.' };
        }
        if (trimmed.includes('@')) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
            ? { valid: true, error: null }
            : { valid: false, error: 'E-mail invalide (ex. nom@naftal-service.dz).' };
        }
        return /^[A-Za-z0-9_\-.]{3,40}$/.test(trimmed)
          ? { valid: true, error: null }
          : { valid: false, error: 'Code compte invalide (lettres, chiffres, - ou _ uniquement).' };
      }

      case 'passwordLogin': {
        if (trimmed.length < 4) {
          return { valid: false, error: 'Mot de passe requis (4 caractères min.).' };
        }
        return { valid: true, error: null };
      }

      case 'passwordStrong': {
        if (trimmed.length < 8) {
          return { valid: false, error: 'Minimum 8 caractères requis.' };
        }
        if (!/[A-Za-z]/.test(trimmed) || !/\d/.test(trimmed)) {
          return { valid: false, error: 'Doit contenir au moins une lettre et un chiffre.' };
        }
        return { valid: true, error: null };
      }

      case 'confirmPassword': {
        const matchSelector = el.getAttribute('data-match-target');
        const target = matchSelector ? document.querySelector(matchSelector) : null;
        const expected = target ? String(target.value || '') : '';
        if (!expected || trimmed !== expected) {
          return { valid: false, error: 'Les deux mots de passe ne correspondent pas.' };
        }
        return { valid: true, error: null };
      }

      case 'integer': {
        if (!/^\d+$/.test(trimmed)) {
          return { valid: false, error: 'Saisissez un nombre entier positif.' };
        }
        const n = Number(trimmed);
        if (min !== undefined && !Number.isNaN(min) && n < min) {
          return { valid: false, error: `Valeur minimale : ${min}.` };
        }
        if (max !== undefined && !Number.isNaN(max) && n > max) {
          return { valid: false, error: `Valeur maximale : ${max}.` };
        }
        return { valid: true, error: null };
      }

      case 'amount': {
        if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
          return { valid: false, error: 'Montant invalide (ex. 1250.50).' };
        }
        const n = Number(trimmed);
        if (min !== undefined && !Number.isNaN(min) && n < min) {
          return { valid: false, error: `Montant minimum : ${min}.` };
        }
        if (max !== undefined && !Number.isNaN(max) && n > max) {
          return { valid: false, error: `Montant maximum : ${max}.` };
        }
        return { valid: true, error: null };
      }

      case 'dateFr':
        return isValidDateFr(trimmed);

      case 'otp':
        return /^\d{6}$/.test(trimmed)
          ? { valid: true, error: null }
          : { valid: false, error: 'Le code OTP doit contenir exactement 6 chiffres.' };

      case 'address':
      case 'requiredText': {
        const mn = minLen || (rule === 'address' ? 4 : 2);
        const mx = maxLen || 1000;
        if (trimmed.length < mn) {
          return { valid: false, error: `${label} trop court (${mn} caractères min.).` };
        }
        if (trimmed.length > mx) {
          return { valid: false, error: `${label} ne doit pas dépasser ${mx} caractères.` };
        }
        const hasContent = /[\u0600-\u06FF\u0750-\u077Fa-zA-ZÀ-ÖØ-öø-ÿ0-9]/.test(trimmed);
        return hasContent
          ? { valid: true, error: null }
          : { valid: false, error: `${label} doit contenir un texte descriptif valide.` };
      }

      default:
        return { valid: true, error: null };
    }
  }

  function applyInputHints(el) {
    const rule = el.getAttribute('data-validate');
    if (!rule) return;
    const modeMap = {
      phone: 'tel',
      email: 'email',
      integer: 'numeric',
      otp: 'numeric',
      dateFr: 'numeric',
      amount: 'decimal',
    };
    if (modeMap[rule] && !el.hasAttribute('inputmode')) {
      el.setAttribute('inputmode', modeMap[rule]);
    }
    if (['personName', 'entityName', 'address', 'requiredText'].includes(rule) && !el.hasAttribute('dir')) {
      el.setAttribute('dir', 'auto');
    }
  }

  function getOrCreateFeedbackEl(el) {
    const parentGroup = el.closest('.input-group');
    const anchor = parentGroup || el;
    let fb = anchor.nextElementSibling;
    if (!fb || !fb.hasAttribute('data-val-feedback')) {
      fb = document.createElement('div');
      fb.setAttribute('data-val-feedback', '1');
      fb.className = 'small mt-1 d-none';
      anchor.insertAdjacentElement('afterend', fb);
    }
    return fb;
  }

  function renderFieldState(el, forceShow) {
    const isTouched = el.dataset.touched === '1' || forceShow;
    const val = String(el.value || '').trim();
    const res = validateInputElement(el);
    const showCompactOnly = el.getAttribute('data-feedback') === 'compact';

    if (!isTouched) {
      el.classList.remove('is-invalid', 'is-valid');
      return res;
    }

    const fb = showCompactOnly ? null : getOrCreateFeedbackEl(el);

    if (!res.valid) {
      el.classList.add('is-invalid');
      el.classList.remove('is-valid');
      el.setAttribute('aria-invalid', 'true');
      if (fb) {
        fb.textContent = res.error || 'Valeur invalide.';
        fb.className = 'invalid-feedback d-block';
      } else {
        el.title = res.error || 'Valeur invalide.';
      }
    } else {
      el.classList.remove('is-invalid');
      el.removeAttribute('aria-invalid');
      if (val !== '') {
        el.classList.add('is-valid');
        if (fb) {
          const okHint = el.getAttribute('data-valid-hint');
          if (okHint) {
            fb.textContent = okHint;
            fb.className = 'valid-feedback d-block';
          } else {
            fb.className = 'small mt-1 d-none';
          }
        }
      } else {
        el.classList.remove('is-valid');
        if (fb) fb.className = 'small mt-1 d-none';
      }
    }
    return res;
  }

  function updatePasswordMeter(inputEl) {
    const form = inputEl.closest('form');
    if (!form) return;
    const meter = form.querySelector('[data-password-strength]');
    if (!meter) return;

    const val = String(inputEl.value || '');
    if (val.length === 0) {
      meter.classList.add('d-none');
      return;
    }
    meter.classList.remove('d-none');
    const st = evaluatePasswordStrength(val);
    const bars = meter.querySelectorAll('.pwd-strength-bar');
    bars.forEach((b, idx) => {
      b.classList.remove('active-weak', 'active-medium', 'active-strong');
      if (idx < st.score) {
        b.classList.add(`active-${st.tone}`);
      }
    });
    const labelEl = meter.querySelector('[data-pwd-label]');
    if (labelEl) {
      labelEl.textContent = st.label;
      labelEl.className =
        'fw-semibold ' +
        (st.tone === 'strong' ? 'text-success' : st.tone === 'medium' ? 'text-warning' : 'text-danger');
    }
    const checkMap = {
      len: st.hasLength,
      mix: st.hasLetterAndDigit,
      sym: st.hasUpperOrSymbol,
    };
    Object.keys(checkMap).forEach((key) => {
      const el = meter.querySelector(`[data-pwd-check="${key}"]`);
      if (el) {
        el.className = checkMap[key] ? 'text-success fw-semibold' : 'text-muted';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Live table / card search helper
    document.querySelectorAll('[data-filter-target]').forEach((input) => {
      input.addEventListener('input', () => {
        const targetSelector = input.getAttribute('data-filter-target');
        const query = input.value.trim().toLowerCase();
        document.querySelectorAll(targetSelector).forEach((el) => {
          const haystack = (el.getAttribute('data-search') || el.textContent || '').toLowerCase();
          el.classList.toggle('d-none', query !== '' && !haystack.includes(query));
        });
      });
    });

    // Server-side OTP request for order confirmation in panier.php
    const otpBtn = document.getElementById('btn-generate-otp');
    if (otpBtn) {
      otpBtn.addEventListener('click', async () => {
        const form = otpBtn.closest('form');
        const csrfInput = form ? form.querySelector('input[name="csrf_token"]') : null;
        const preview = document.getElementById('otp-preview-box');
        const submitBtn = document.getElementById('btn-confirm-order');
        if (!csrfInput || !preview || !submitBtn) return;

        otpBtn.disabled = true;
        try {
          const body = new URLSearchParams();
          body.set('action', 'request_otp');
          body.set('csrf_token', csrfInput.value);
          const res = await fetch('panier.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            body: body.toString(),
          });
          const data = await res.json();
          if (data && data.ok) {
            preview.textContent = data.previewCode
              ? 'Code OTP généré côté serveur (validité ' +
                (data.expiresInMinutes || 10) +
                ' min · mode développement) : ' +
                data.previewCode
              : (data.message || 'Code OTP généré et transmis à votre adresse e-mail (valide ' + (data.expiresInMinutes || 10) + ' min).');
            preview.className = data.previewCode ? 'alert alert-info mt-3 font-monospace' : 'alert alert-success mt-3 small';
            preview.classList.remove('d-none');
            submitBtn.disabled = false;
          } else {
            preview.textContent = (data && data.message) || 'Impossible de générer le code OTP.';
            preview.className = 'alert alert-danger mt-3 small';
            preview.classList.remove('d-none');
          }
        } catch {
          preview.textContent = 'Erreur réseau lors de la demande OTP.';
          preview.className = 'alert alert-danger mt-3 small';
          preview.classList.remove('d-none');
        } finally {
          otpBtn.disabled = false;
        }
      });
    }

    // Identifier-only prefill buttons (never bypasses password authentication)
    document.querySelectorAll('[data-fill-identifier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-fill-identifier') || '';
        const idInput = document.querySelector('input[name="identifier"]');
        const pwdInput = document.querySelector('input[name="password"]');
        if (idInput) {
          idInput.value = code;
          idInput.dataset.touched = '1';
          idInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (pwdInput) {
          pwdInput.value = '';
          pwdInput.focus();
        }
      });
    });

    // Dynamic profile -> name rule switch on inscription.php
    const profilSelect = document.querySelector('select[name="profil_type"][data-name-target]');
    if (profilSelect) {
      const targetName = document.querySelector(profilSelect.getAttribute('data-name-target'));
      const syncRule = () => {
        if (!targetName) return;
        const val = profilSelect.value;
        const isPerson = val === 'Agent Commercial' || val === 'Livreur' || val === 'Directeur';
        targetName.setAttribute('data-validate', isPerson ? 'personName' : 'entityName');
        if (targetName.dataset.touched === '1') {
          renderFieldState(targetName, false);
        }
      };
      profilSelect.addEventListener('change', syncRule);
      syncRule();
    }

    // Attach smart input formatting & real-time validation on all [data-validate] fields
    document.querySelectorAll('[data-validate]').forEach((el) => {
      applyInputHints(el);

      el.addEventListener('input', () => {
        const rule = el.getAttribute('data-validate');
        const nextVal = sanitizeByRule(el.value, rule);
        if (nextVal !== el.value) {
          el.value = nextVal;
        }
        if (rule === 'passwordStrong') {
          updatePasswordMeter(el);
          // Revalidate any matching confirmPassword input in same form
          const form = el.closest('form');
          if (form) {
            form.querySelectorAll('[data-validate="confirmPassword"]').forEach((c) => {
              if (c.dataset.touched === '1' || String(c.value || '').length > 0) {
                renderFieldState(c, true);
              }
            });
          }
        }
        if (rule === 'confirmPassword' && String(el.value || '').length > 0) {
          el.dataset.touched = '1';
        }
        if (el.dataset.touched === '1') {
          renderFieldState(el, false);
        }
      });

      el.addEventListener('blur', () => {
        const rule = el.getAttribute('data-validate');
        if (rule && !rule.startsWith('password') && el.value) {
          const collapsed = collapseSpaces(el.value);
          if (collapsed !== el.value) {
            el.value = collapsed;
          }
        }
        el.dataset.touched = '1';
        renderFieldState(el, false);
      });
    });

    // Form submit validation & double-submission protection
    document.querySelectorAll('form[data-smart-form]').forEach((form) => {
      form.setAttribute('novalidate', 'novalidate');
      form.addEventListener('submit', (ev) => {
        if (form.dataset.submitting === '1') {
          ev.preventDefault();
          return;
        }

        const fields = Array.from(form.querySelectorAll('[data-validate]'));
        let firstInvalid = null;

        fields.forEach((el) => {
          el.dataset.touched = '1';
          const res = renderFieldState(el, true);
          if (!res.valid && !firstInvalid) {
            firstInvalid = el;
          }
        });

        if (firstInvalid) {
          ev.preventDefault();
          firstInvalid.focus({ preventScroll: false });
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        form.dataset.submitting = '1';
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
        }
      });
    });
  });
})();
