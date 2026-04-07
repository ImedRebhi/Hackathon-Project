part of waste_connect_app;

class AuthScreen extends StatefulWidget {
  const AuthScreen({
    super.key,
    required this.api,
    required this.onAuthed,
    required this.errorText,
  });

  final ApiClient api;
  final Future<void> Function(SessionData session) onAuthed;
  final String errorText;

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _nameController = TextEditingController();
  final _cinController = TextEditingController();
  final _locationController = TextEditingController();
  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();
  bool merchantMode = true;
  bool signupMode = true;
  bool busy = false;
  String error = '';

  @override
  void dispose() {
    _nameController.dispose();
    _cinController.dispose();
    _locationController.dispose();
    _usernameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      busy = true;
      error = '';
    });
    try {
      final payload = <String, dynamic>{
        'username': _usernameController.text.trim(),
        'password': _passwordController.text.trim(),
      };
      if (merchantMode) {
        payload.addAll({
          'role': 'merchant',
          'name': _nameController.text.trim(),
          'cin': _cinController.text.trim(),
          'location': _locationController.text.trim(),
        });
      } else {
        payload['role'] = 'ramasseur';
      }

      final result = signupMode && merchantMode
          ? await widget.api.request('POST', '/api/auth/signup', body: payload)
          : await widget.api.request('POST', '/api/mobile/login', body: payload);

      final session = SessionData(
        token: _text(result['token']),
        role: _text(result['role']),
        user: _mapOf(result['user']),
      );
      if (session.token.isEmpty) {
        throw Exception('Authentication failed.');
      }
      await widget.onAuthed(session);
    } catch (e) {
      setState(() {
        error = e.toString().replaceFirst('Exception: ', '');
      });
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF16352E), Color(0xFF2E6B5B), Color(0xFFF3F6F2)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 520),
                child: Card(
                  elevation: 18,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Icon(Icons.recycling, size: 56, color: Color(0xFF1E6B5A)),
                        const SizedBox(height: 12),
                        Text('Waste Connect', style: theme.textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
                        const SizedBox(height: 6),
                        Text(
                          'Merchant and ramasseur workflows connected to the same Node backend.',
                          style: theme.textTheme.bodyMedium?.copyWith(color: Colors.black54),
                        ),
                        const SizedBox(height: 20),
                        SegmentedButton<bool>(
                          segments: const [
                            ButtonSegment(value: true, label: Text('Merchant')),
                            ButtonSegment(value: false, label: Text('Ramasseur')),
                          ],
                          selected: {merchantMode},
                          onSelectionChanged: (value) {
                            setState(() {
                              merchantMode = value.first;
                              if (!merchantMode) signupMode = false;
                            });
                          },
                        ),
                        const SizedBox(height: 12),
                        if (merchantMode)
                          SegmentedButton<bool>(
                            segments: const [
                              ButtonSegment(value: true, label: Text('Sign up')),
                              ButtonSegment(value: false, label: Text('Login')),
                            ],
                            selected: {signupMode},
                            onSelectionChanged: (value) => setState(() => signupMode = value.first),
                          ),
                        const SizedBox(height: 20),
                        if (merchantMode && signupMode) ...[
                          TextField(
                            controller: _nameController,
                            decoration: const InputDecoration(labelText: 'Name', border: OutlineInputBorder()),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _cinController,
                            decoration: const InputDecoration(labelText: 'CIN number', border: OutlineInputBorder()),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _locationController,
                            decoration: const InputDecoration(labelText: 'Location', border: OutlineInputBorder()),
                          ),
                          const SizedBox(height: 12),
                        ],
                        TextField(
                          controller: _usernameController,
                          decoration: InputDecoration(
                            labelText: 'Username',
                            border: const OutlineInputBorder(),
                            hintText: merchantMode ? 'restaurant01' : 'ramasseur01',
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _passwordController,
                          obscureText: true,
                          decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder()),
                        ),
                        const SizedBox(height: 16),
                        FilledButton(
                          onPressed: busy ? null : _submit,
                          child: Text(
                            busy ? 'Please wait...' : (merchantMode ? (signupMode ? 'Create account' : 'Login') : 'Login'),
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          merchantMode
                              ? 'Merchant accounts can create basket checklists, send reclamations, and see QR codes.'
                              : 'Ramasseur accounts are created by admin and can scan QR codes to confirm pickup.',
                          style: theme.textTheme.bodySmall?.copyWith(color: Colors.black54),
                        ),
                        if (widget.errorText.isNotEmpty) ...[
                          const SizedBox(height: 12),
                          _ErrorBanner(text: widget.errorText),
                        ],
                        if (error.isNotEmpty) ...[
                          const SizedBox(height: 12),
                          _ErrorBanner(text: error),
                        ],
                        const SizedBox(height: 8),
                        Text(
                          'Backend: ${widget.api.baseUrl.isEmpty ? 'same origin' : widget.api.baseUrl}',
                          style: theme.textTheme.labelSmall?.copyWith(color: Colors.black45),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
