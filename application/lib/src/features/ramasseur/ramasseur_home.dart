part of waste_connect_app;

class RamasseurHome extends StatefulWidget {
  const RamasseurHome({
    super.key,
    required this.api,
    required this.session,
    required this.dashboard,
    required this.onLogout,
    required this.onRefresh,
  });

  final ApiClient api;
  final SessionData session;
  final Map<String, dynamic> dashboard;
  final Future<void> Function() onLogout;
  final Future<void> Function() onRefresh;

  @override
  State<RamasseurHome> createState() => _RamasseurHomeState();
}

class _RamasseurHomeState extends State<RamasseurHome> {
  int index = 0;
  bool busy = false;
  String status = '';
  final MobileScannerController scannerController = MobileScannerController();
  final TextEditingController manualQrController = TextEditingController();

  @override
  void dispose() {
    scannerController.dispose();
    manualQrController.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    await widget.onRefresh();
    if (mounted) setState(() {});
  }

  Future<void> _scanPayload(String payload) async {
    if (payload.trim().isEmpty) return;
    setState(() {
      busy = true;
      status = '';
    });
    try {
      await widget.api.request('POST', '/api/mobile/ramasseur/scan', body: {'qrPayload': payload.trim()});
      manualQrController.clear();
      await _refresh();
      setState(() => status = 'Reclamation collected and points added to the merchant account.');
    } catch (e) {
      setState(() => status = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final profile = _mapOf(widget.dashboard['profile']);
    final declarations = _listOfMaps(widget.dashboard['declarations']);
    final pages = [
      _RamasseurDeclarationsPage(declarations: declarations, status: status, busy: busy),
      _RamasseurScannerPage(
        controller: scannerController,
        manualQrController: manualQrController,
        busy: busy,
        onScan: _scanPayload,
      ),
      _ProfilePage(profile: profile, title: 'Ramasseur profile', points: 0),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Ramasseur dashboard'),
        actions: [
          IconButton(onPressed: widget.onLogout, icon: const Icon(Icons.logout), tooltip: 'Logout'),
        ],
      ),
      body: AnimatedSwitcher(duration: const Duration(milliseconds: 250), child: pages[index]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (next) => setState(() => index = next),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.inbox), label: 'Declarations'),
          NavigationDestination(icon: Icon(Icons.qr_code_scanner), label: 'Scanner'),
          NavigationDestination(icon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }
}

class _RamasseurDeclarationsPage extends StatelessWidget {
  const _RamasseurDeclarationsPage({
    required this.declarations,
    required this.status,
    required this.busy,
  });

  final List<Map<String, dynamic>> declarations;
  final String status;
  final bool busy;

  @override
  Widget build(BuildContext context) {
    return ListView(
      key: const ValueKey('declarations'),
      padding: const EdgeInsets.all(16),
      children: [
        _SectionCard(
          title: 'Pending declarations',
          subtitle: 'These reclamations wait for QR scan confirmation.',
          child: Column(
            children: [
              for (final reclamation in declarations) ...[
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.inventory_2_outlined),
                    title: Text('${_text(reclamation['merchantName'], 'Merchant')} - ${_text(reclamation['id'])}'),
                    subtitle: Text('${_text(reclamation['basketName'])} | ${_int(reclamation['points'])} pts | ${_formatDate(reclamation['requestedAt'])}'),
                  ),
                ),
                const SizedBox(height: 8),
              ],
              if (declarations.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 24),
                  child: Text('No pending declarations right now.'),
                ),
            ],
          ),
        ),
        if (status.isNotEmpty) ...[
          const SizedBox(height: 16),
          _InfoBanner(text: status),
        ],
        if (busy) ...[
          const SizedBox(height: 16),
          const LinearProgressIndicator(),
        ],
      ],
    );
  }
}

class _RamasseurScannerPage extends StatefulWidget {
  const _RamasseurScannerPage({
    required this.controller,
    required this.manualQrController,
    required this.busy,
    required this.onScan,
  });

  final MobileScannerController controller;
  final TextEditingController manualQrController;
  final bool busy;
  final Future<void> Function(String payload) onScan;

  @override
  State<_RamasseurScannerPage> createState() => _RamasseurScannerPageState();
}

class _RamasseurScannerPageState extends State<_RamasseurScannerPage> {
  bool locked = false;

  @override
  Widget build(BuildContext context) {
    return ListView(
      key: const ValueKey('scanner'),
      padding: const EdgeInsets.all(16),
      children: [
        _SectionCard(
          title: 'QR scanner',
          subtitle: 'Scan the QR code generated by the merchant app.',
          child: SizedBox(
            height: 280,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(20),
              child: MobileScanner(
                controller: widget.controller,
                onDetect: (capture) async {
                  if (locked || widget.busy) return;
                  final barcodes = capture.barcodes;
                  if (barcodes.isEmpty) return;
                  final raw = barcodes.first.rawValue;
                  if (raw == null || raw.isEmpty) return;
                  locked = true;
                  await widget.onScan(raw);
                  if (mounted) setState(() => locked = false);
                },
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        _SectionCard(
          title: 'Manual fallback',
          subtitle: 'Paste the QR payload here if you are testing without the camera.',
          child: Column(
            children: [
              TextField(
                controller: widget.manualQrController,
                decoration: const InputDecoration(labelText: 'QR payload', border: OutlineInputBorder()),
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: widget.busy ? null : () => widget.onScan(widget.manualQrController.text.trim()),
                child: const Text('Validate QR'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
