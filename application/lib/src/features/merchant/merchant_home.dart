part of waste_connect_app;

class MerchantHome extends StatefulWidget {
  const MerchantHome({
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
  State<MerchantHome> createState() => _MerchantHomeState();
}

class _MerchantHomeState extends State<MerchantHome> {
  int index = 0;
  final _basketName = TextEditingController();
  String material = 'plastic';
  bool full = false;
  bool busy = false;
  String status = '';

  @override
  void dispose() {
    _basketName.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    await widget.onRefresh();
    if (mounted) setState(() {});
  }

  Future<void> _addBasket() async {
    setState(() {
      busy = true;
      status = '';
    });
    try {
      final result = await widget.api.request('POST', '/api/mobile/merchant/baskets', body: {
        'name': _basketName.text.trim(),
        'material': material,
        'full': full,
      });
      final basket = _mapOf(result['basket']);
      final basketId = _text(basket['id']);
      _basketName.clear();
      await _refresh();
      if (full && basketId.isNotEmpty) {
        await _sendReclamationFor([basketId]);
      }
      setState(() => status = 'Basket added.');
    } catch (e) {
      setState(() => status = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> _toggleBasket(String basketId, bool nextValue) async {
    try {
      await widget.api.request('PATCH', '/api/mobile/merchant/baskets/$basketId', body: {'full': nextValue});
      await _refresh();
    } catch (e) {
      setState(() => status = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _sendAllFull() async {
    final baskets = _listOfMaps(widget.dashboard['baskets']).where((item) => _bool(item['full'])).toList();
    final basketIds = baskets.map((item) => _text(item['id'])).where((item) => item.isNotEmpty).toList();
    if (basketIds.isEmpty) {
      setState(() => status = 'Select at least one full basket first.');
      return;
    }
    await _sendReclamationFor(basketIds);
  }

  Future<void> _sendReclamationFor(List<String> basketIds) async {
    setState(() {
      busy = true;
      status = '';
    });
    try {
      await widget.api.request('POST', '/api/mobile/merchant/reclamations', body: {'basketIds': basketIds});
      await _refresh();
      setState(() => status = 'Reclamation sent. QR generated for the ramasseur.');
    } catch (e) {
      setState(() => status = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final baskets = _listOfMaps(widget.dashboard['baskets']);
    final reclamations = _listOfMaps(widget.dashboard['reclamations']);
    final pendingQr = _text(widget.dashboard['qrCode']);
    final profile = _mapOf(widget.dashboard['profile']);
    final points = _int(widget.dashboard['points']);

    final pages = [
      _MerchantBasketsPage(
        basketName: _basketName,
        material: material,
        onMaterialChanged: (next) => setState(() => material = next),
        full: full,
        onFullChanged: (next) => setState(() => full = next),
        busy: busy,
        onAddBasket: _addBasket,
        onSendAllFull: _sendAllFull,
        onToggleBasket: _toggleBasket,
        baskets: baskets,
        qrPayload: pendingQr,
        status: status,
      ),
      _MerchantHistoryPage(reclamations: reclamations),
      _MerchantPointsPage(points: points),
      _ProfilePage(profile: profile, title: 'Merchant profile', points: points),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Merchant dashboard'),
        actions: [
          IconButton(onPressed: widget.onLogout, icon: const Icon(Icons.logout), tooltip: 'Logout'),
        ],
      ),
      body: AnimatedSwitcher(duration: const Duration(milliseconds: 250), child: pages[index]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (next) => setState(() => index = next),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.list_alt), label: 'Baskets'),
          NavigationDestination(icon: Icon(Icons.history), label: 'History'),
          NavigationDestination(icon: Icon(Icons.stars), label: 'Points'),
          NavigationDestination(icon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }
}

class _MerchantBasketsPage extends StatelessWidget {
  const _MerchantBasketsPage({
    required this.basketName,
    required this.material,
    required this.onMaterialChanged,
    required this.full,
    required this.onFullChanged,
    required this.busy,
    required this.onAddBasket,
    required this.onSendAllFull,
    required this.onToggleBasket,
    required this.baskets,
    required this.qrPayload,
    required this.status,
  });

  final TextEditingController basketName;
  final String material;
  final ValueChanged<String> onMaterialChanged;
  final bool full;
  final ValueChanged<bool> onFullChanged;
  final bool busy;
  final VoidCallback onAddBasket;
  final VoidCallback onSendAllFull;
  final Future<void> Function(String basketId, bool nextValue) onToggleBasket;
  final List<Map<String, dynamic>> baskets;
  final String qrPayload;
  final String status;

  static const _materials = [
    {'value': 'plastic', 'label': 'P1 Plastic', 'points': 10},
    {'value': 'organic', 'label': 'P2 Organic food', 'points': 16},
    {'value': 'paper', 'label': 'P3 Paper', 'points': 8},
    {'value': 'aluminium', 'label': 'P4 Aluminium', 'points': 14},
    {'value': 'glass', 'label': 'P5 Glass', 'points': 9},
    {'value': 'sponge', 'label': 'P6 Sponge', 'points': 5},
  ];

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      key: const ValueKey('baskets'),
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SectionCard(
            title: 'Add new basket',
            subtitle: 'Create the basket checklist for your cafe or restaurant.',
            child: Column(
              children: [
                TextField(
                  controller: basketName,
                  decoration: const InputDecoration(labelText: 'Basket name', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: material,
                  decoration: const InputDecoration(labelText: 'Material', border: OutlineInputBorder()),
                  items: _materials
                      .map(
                        (item) => DropdownMenuItem<String>(
                          value: item['value'] as String,
                          child: Text('${item['label']} (${item['points']} pts)'),
                        ),
                      )
                      .toList(),
                  onChanged: (value) {
                    if (value != null) onMaterialChanged(value);
                  },
                ),
                const SizedBox(height: 12),
                SwitchListTile.adaptive(
                  value: full,
                  onChanged: onFullChanged,
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Basket is full'),
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: busy ? null : onAddBasket,
                  child: Text(busy ? 'Saving...' : 'Add basket'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          _SectionCard(
            title: 'Your baskets',
            subtitle: 'Mark baskets as full, then send a reclamation to the admin and ramasseur.',
            child: Column(
              children: [
                for (final basket in baskets) ...[
                  Card(
                    child: SwitchListTile(
                      value: _bool(basket['full']),
                      onChanged: busy ? null : (next) => onToggleBasket(_text(basket['id']), next),
                      title: Text(_text(basket['name'], 'Basket')),
                      subtitle: Text('${_text(basket['materialCode'])} - ${_text(basket['material'])} - ${_bool(basket['full']) ? 'Full' : 'Open'}'),
                    ),
                  ),
                  const SizedBox(height: 8),
                ],
                if (baskets.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 24),
                    child: Text('No basket yet. Add your first one above.'),
                  ),
                FilledButton.icon(
                  onPressed: busy ? null : onSendAllFull,
                  icon: const Icon(Icons.send),
                  label: const Text('Send reclamation for full baskets'),
                ),
              ],
            ),
          ),
          if (qrPayload.isNotEmpty) ...[
            const SizedBox(height: 16),
            _SectionCard(
              title: 'Generated QR code',
              subtitle: 'Saved in the interface and ready for the ramasseur scan.',
              child: Column(
                children: [
                  QrImageView(data: qrPayload, size: 220, backgroundColor: Colors.white),
                  const SizedBox(height: 12),
                  SelectableText(qrPayload),
                ],
              ),
            ),
          ],
          if (status.isNotEmpty) ...[
            const SizedBox(height: 16),
            _InfoBanner(text: status),
          ],
        ],
      ),
    );
  }
}

class _MerchantHistoryPage extends StatelessWidget {
  const _MerchantHistoryPage({required this.reclamations});

  final List<Map<String, dynamic>> reclamations;

  @override
  Widget build(BuildContext context) {
    return ListView(
      key: const ValueKey('history'),
      padding: const EdgeInsets.all(16),
      children: [
        _SectionCard(
          title: 'History',
          subtitle: 'All reclamations created from this account.',
          child: Column(
            children: [
              for (final reclamation in reclamations) ...[
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(
                    _text(reclamation['status']) == 'completed' ? Icons.check_circle : Icons.pending_actions,
                    color: _text(reclamation['status']) == 'completed' ? Colors.green : Colors.orange,
                  ),
                  title: Text(_text(reclamation['id'])),
                  subtitle: Text('${_text(reclamation['basketName'], 'Basket')} | ${_text(reclamation['status'])} | ${_formatDate(reclamation['requestedAt'])}'),
                  trailing: Text('${_int(reclamation['points'])} pts'),
                ),
                const Divider(height: 1),
              ],
              if (reclamations.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 24),
                  child: Text('No reclamation history yet.'),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _MerchantPointsPage extends StatelessWidget {
  const _MerchantPointsPage({required this.points});

  final int points;

  @override
  Widget build(BuildContext context) {
    return ListView(
      key: const ValueKey('points'),
      padding: const EdgeInsets.all(16),
      children: [
        _SectionCard(
          title: 'Reward points',
          subtitle: 'Points are awarded after the ramasseur scans the QR code.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('$points', style: Theme.of(context).textTheme.displayLarge?.copyWith(fontWeight: FontWeight.w900)),
              const SizedBox(height: 8),
              const Text('Plastic baskets earn different points than organic or mixed baskets.'),
            ],
          ),
        ),
      ],
    );
  }
}

class _ProfilePage extends StatelessWidget {
  const _ProfilePage({
    required this.profile,
    required this.title,
    required this.points,
  });

  final Map<String, dynamic> profile;
  final String title;
  final int points;

  @override
  Widget build(BuildContext context) {
    return ListView(
      key: ValueKey(title),
      padding: const EdgeInsets.all(16),
      children: [
        _SectionCard(
          title: title,
          subtitle: 'Account details and location.',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _DetailRow(label: 'Name', value: _text(profile['name'])),
              _DetailRow(label: 'CIN', value: _text(profile['cin'])),
              _DetailRow(label: 'Location', value: _text(profile['location'])),
              _DetailRow(label: 'Username', value: _text(profile['username'])),
              _DetailRow(label: 'Points', value: points.toString()),
            ],
          ),
        ),
      ],
    );
  }
}
