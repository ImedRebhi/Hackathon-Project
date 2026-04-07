import { h } from '../ui.js';

export function LoginPage({ role, username, password, busy, error, onChangeRole, onChangeUsername, onChangePassword, onSubmit }) {
  return h(
    'div',
    { className: 'login-shell' },
    h(
      'div',
      { className: 'login-card' },
      h(
        'div',
        { className: 'login-brand' },
        h('div', { className: 'login-mark' }, 'S'),
        h(
          'div',
          null,
          h('p', { className: 'eyebrow' }, 'Plateforme dechets Sfax'),
          h('h1', null, 'Connexion'),
          h('p', null, "Connectez-vous en tant qu'administrateur ou en tant qu'entreprise.")
        )
      ),
      h(
        'div',
        { className: 'login-tabs' },
        h('button', { className: role === 'admin' ? 'tab active' : 'tab', type: 'button', onClick: () => onChangeRole('admin') }, 'Administrateur'),
        h('button', { className: role === 'company' ? 'tab active' : 'tab', type: 'button', onClick: () => onChangeRole('company') }, 'Entreprise')
      ),
      h(
        'form',
        {
          className: 'login-form',
          onSubmit: (event) => {
            event.preventDefault();
            onSubmit();
          },
        },
        h('label', null, "Nom d'utilisateur", h('input', { value: username, onChange: (event) => onChangeUsername(event.target.value), placeholder: role === 'admin' ? 'admin' : "nom d'entreprise", autoComplete: 'username' })),
        h('label', null, 'Mot de passe', h('input', { type: 'password', value: password, onChange: (event) => onChangePassword(event.target.value), placeholder: role === 'admin' ? 'admin123' : 'mot de passe entreprise', autoComplete: 'current-password' })),
        h('button', { className: 'primary login-button', type: 'submit', disabled: busy }, busy ? 'Connexion en cours...' : 'Se connecter')
      ),
      error ? h('div', { className: 'login-error' }, error) : null,
      h(
        'div',
        { className: 'login-note' },
        h('strong', null, 'Identifiants administrateur'),
        h('p', null, "Nom d'utilisateur : admin | mot de passe : admin123"),
        h('p', null, "Les comptes entreprise sont crees par l'administrateur municipal.")
      )
    )
  );
}
