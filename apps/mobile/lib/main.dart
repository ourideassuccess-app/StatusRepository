import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

// Use localhost for Chrome/Windows; switch to 10.0.2.2 only for an Android emulator
const api = 'http://localhost:4000/api';

void main() => runApp(const StatusApp());

class StatusApp extends StatelessWidget {
  const StatusApp({super.key});

  @override
  Widget build(BuildContext c) => MaterialApp(
        title: 'Status Studio',
        debugShowCheckedModeBanner: false,
        theme: ThemeData.dark(useMaterial3: true),
        home: const LoginPage(),
      );
}

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final phone = TextEditingController();

  @override
  Widget build(BuildContext c) => Scaffold(
        body: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'STATUS STUDIO',
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'Your status library',
                    style: TextStyle(fontSize: 30, fontWeight: FontWeight.bold),
                  ),
                  const Text('Sign in to browse Telugu and Hindi status content.'),
                  const SizedBox(height: 20),
                  TextField(
                    controller: phone,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: 'Mobile number',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: () => phone.text.trim().length >= 8
                        ? Navigator.pushReplacement(
                            c,
                            MaterialPageRoute(
                              builder: (_) => LibraryPage(phone: phone.text),
                            ),
                          )
                        : null,
                    child: const Text('Continue with test login'),
                  ),
                  const Text(
                    'Demo login only. Firebase OTP is required before production.',
                    style: TextStyle(fontSize: 11),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
}

class LibraryPage extends StatefulWidget {
  final String phone;
  const LibraryPage({super.key, required this.phone});

  @override
  State<LibraryPage> createState() => _LibraryPageState();
}

class _LibraryPageState extends State<LibraryPage> {
  String lang = 'TE';
  List items = [];
  bool loading = true;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final r = await http.get(Uri.parse('$api/content?language=$lang'));
      if (r.statusCode == 200) items = jsonDecode(r.body);
    } catch (_) {
      items = [
        {
          'titleTe': 'శుభోదయం',
          'titleHi': 'सुप्रभात',
          'category': 'Good Morning',
          'language': 'TE',
          'isFree': true,
        },
        {
          'titleTe': 'ప్రేరణ',
          'titleHi': 'प्रेरणा',
          'category': 'Motivation',
          'language': 'HI',
          'isFree': false,
        },
      ].where((e) => e['language'] == lang).toList();
    }
    if (mounted) setState(() => loading = false);
  }

  @override
  Widget build(BuildContext c) => Scaffold(
        appBar: AppBar(
          title: const Text('Status Studio'),
          actions: [
            DropdownButton<String>(
              value: lang,
              items: const [
                DropdownMenuItem(value: 'TE', child: Text('తెలుగు')),
                DropdownMenuItem(value: 'HI', child: Text('हिन्दी')),
              ],
              onChanged: (v) {
                if (v != null) {
                  setState(() {
                    lang = v;
                    loading = true;
                  });
                }
                load();
              },
            ),
          ],
        ),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Text('Welcome ${widget.phone}'),
                  const Text(
                    'Choose a status → Add your photo or name → Save in HD → Share',
                  ),
                  for (final x in items)
                    Card(
                      child: ListTile(
                        leading: const CircleAvatar(child: Icon(Icons.play_arrow)),
                        title: Text(
                          lang == 'TE'
                              ? (x['titleTe'] ?? 'Status')
                              : (x['titleHi'] ?? 'Status'),
                        ),
                        subtitle: Text(
                          '${x['category']} · ${(x['isFree'] ?? false) ? 'FREE' : 'PREMIUM'}',
                        ),
                        onTap: () => showDialog(
                          context: c,
                          builder: (_) => AlertDialog(
                            title: const Text('Personalisation'),
                            content: const Text(
                              'Photo/text overlay and full-duration video rendering are editor milestones.',
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(c),
                                child: const Text('Close'),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
      );
}