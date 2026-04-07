part of waste_connect_app;

const String _envApiBaseUrl = String.fromEnvironment('API_BASE_URL');

String resolveApiBaseUrl() {
  if (_envApiBaseUrl.isNotEmpty) return _envApiBaseUrl;
  if (kIsWeb) return 'http://localhost:3000';
  switch (defaultTargetPlatform) {
    case TargetPlatform.android:
      return 'http://10.0.2.2:3000';
    case TargetPlatform.iOS:
    case TargetPlatform.macOS:
    case TargetPlatform.windows:
    case TargetPlatform.linux:
    case TargetPlatform.fuchsia:
      return 'http://localhost:3000';
  }
}

String _text(dynamic value, [String fallback = '']) {
  final next = value == null ? '' : value.toString().trim();
  return next.isEmpty ? fallback : next;
}

bool _bool(dynamic value, [bool fallback = false]) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  return fallback;
}

int _int(dynamic value, [int fallback = 0]) {
  if (value is int) return value;
  if (value is double) return value.round();
  return int.tryParse(_text(value)) ?? fallback;
}

Map<String, dynamic> _mapOf(dynamic value) {
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

List<Map<String, dynamic>> _listOfMaps(dynamic value) {
  if (value is List) {
    return value.whereType<Map>().map((item) => Map<String, dynamic>.from(item)).toList();
  }
  return const [];
}

String _formatDate(dynamic value) {
  final text = _text(value);
  if (text.isEmpty) return '-';
  return DateFormat('dd MMM yyyy, HH:mm').format(DateTime.parse(text).toLocal());
}

class ApiClient {
  ApiClient(this.baseUrl);

  final String baseUrl;
  String? token;

  Uri _uri(String path) => Uri.parse('${baseUrl.isEmpty ? '' : baseUrl}$path');

  Future<Map<String, dynamic>> request(
    String method,
    String path, {
    Map<String, dynamic>? body,
  }) async {
    final req = http.Request(method, _uri(path));
    req.headers['Content-Type'] = 'application/json';
    if (token != null && token!.isNotEmpty) {
      req.headers['Authorization'] = 'Bearer $token';
    }
    if (body != null) {
      req.body = jsonEncode(body);
    }
    final response = await http.Response.fromStream(await req.send());
    final decoded = response.body.isEmpty ? <String, dynamic>{} : jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(_text(decoded['error'], 'Request failed.'));
    }
    return decoded;
  }
}

class SessionData {
  const SessionData({required this.token, required this.role, required this.user});

  final String token;
  final String role;
  final Map<String, dynamic> user;
}

class WasteApp extends StatelessWidget {
  const WasteApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Waste Connect',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF1E6B5A),
          brightness: Brightness.light,
        ),
        scaffoldBackgroundColor: const Color(0xFFF3F6F2),
        useMaterial3: true,
      ),
      home: const AppGate(),
    );
  }
}

class AppGate extends StatefulWidget {
  const AppGate({super.key});

  @override
  State<AppGate> createState() => _AppGateState();
}

class _AppGateState extends State<AppGate> {
  late final ApiClient api = ApiClient(resolveApiBaseUrl());
  SessionData? session;
  Map<String, dynamic>? dashboard;
  bool loading = true;
  String error = '';

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('authToken');
      if (token != null && token.isNotEmpty) {
        api.token = token;
        final me = await api.request('GET', '/api/mobile/me');
        if (_bool(me['authenticated'])) {
          final role = _text(me['role']);
          final user = _mapOf(me['user']);
          session = SessionData(token: token, role: role, user: user);
          dashboard = await _loadDashboard(role);
        } else {
          await prefs.remove('authToken');
          api.token = null;
        }
      }
    } catch (e) {
      error = e.toString().replaceFirst('Exception: ', '');
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<Map<String, dynamic>> _loadDashboard(String role) async {
    if (role == 'merchant') {
      return api.request('GET', '/api/mobile/merchant/dashboard');
    }
    if (role == 'ramasseur') {
      return api.request('GET', '/api/mobile/ramasseur/dashboard');
    }
    return const {};
  }

  Future<void> _setSession(SessionData next) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('authToken', next.token);
    api.token = next.token;
    final nextDashboard = await _loadDashboard(next.role);
    if (mounted) {
      setState(() {
        session = next;
        dashboard = nextDashboard;
        error = '';
      });
    }
  }

  Future<void> _logout() async {
    try {
      await api.request('POST', '/api/auth/logout');
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('authToken');
    api.token = null;
    if (mounted) {
      setState(() {
        session = null;
        dashboard = null;
      });
    }
  }

  Future<void> _refresh() async {
    if (session == null) return;
    final nextDashboard = await _loadDashboard(session!.role);
    if (mounted) {
      setState(() => dashboard = nextDashboard);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const _LoadingScreen();
    }
    if (session == null) {
      return AuthScreen(
        api: api,
        errorText: error,
        onAuthed: _setSession,
      );
    }
    if (session!.role == 'merchant') {
      return MerchantHome(
        api: api,
        session: session!,
        dashboard: dashboard ?? const {},
        onLogout: _logout,
        onRefresh: _refresh,
      );
    }
    return RamasseurHome(
      api: api,
      session: session!,
      dashboard: dashboard ?? const {},
      onLogout: _logout,
      onRefresh: _refresh,
    );
  }
}

class _LoadingScreen extends StatelessWidget {
  const _LoadingScreen();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(child: CircularProgressIndicator()),
    );
  }
}
